import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import UserDashboard from "./pages/UserDashboard";
import AddMembership from "./pages/maintenance/AddMembership";
import UpdateMembership from "./pages/maintenance/UpdateMembership";
import AddUser from "./pages/maintenance/AddUser";
import UpdateUser from "./pages/maintenance/UpdateUser";
import IssueBook from "./pages/transactions/IssueBook";
import ReturnBook from "./pages/transactions/ReturnBook";
import RequestBook from "./pages/transactions/RequestBook";
import ViewIssuedBooks from "./pages/transactions/ViewIssuedBooks";
import MembershipReport from "./pages/reports/MembershipReport";
import BookReport from "./pages/reports/BookReport";
import { Toaster } from "./components/ui/sonner";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route 
            path="/login" 
            element={!user ? <Login onLogin={handleLogin} /> : <Navigate to="/" />} 
          />
          
          {/* Protected Routes */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute user={user}>
                {user?.role === 'admin' ? 
                  <AdminDashboard user={user} onLogout={handleLogout} /> : 
                  <UserDashboard user={user} onLogout={handleLogout} />}
              </ProtectedRoute>
            } 
          />
          
          {/* Admin Only Routes */}
          <Route 
            path="/maintenance/add-membership" 
            element={
              <ProtectedRoute user={user} requireAdmin>
                <AddMembership user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/maintenance/update-membership" 
            element={
              <ProtectedRoute user={user} requireAdmin>
                <UpdateMembership user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/maintenance/add-user" 
            element={
              <ProtectedRoute user={user} requireAdmin>
                <AddUser user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/maintenance/update-user" 
            element={
              <ProtectedRoute user={user} requireAdmin>
                <UpdateUser user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/transactions/issue-book" 
            element={
              <ProtectedRoute user={user} requireAdmin>
                <IssueBook user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          
          {/* Common Protected Routes */}
          <Route 
            path="/transactions/return-book" 
            element={
              <ProtectedRoute user={user}>
                <ReturnBook user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/transactions/request-book" 
            element={
              <ProtectedRoute user={user}>
                <RequestBook user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/transactions/view-issued" 
            element={
              <ProtectedRoute user={user}>
                <ViewIssuedBooks user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/reports/membership" 
            element={
              <ProtectedRoute user={user}>
                <MembershipReport user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/reports/books" 
            element={
              <ProtectedRoute user={user}>
                <BookReport user={user} onLogout={handleLogout} />
              </ProtectedRoute>
            } 
          />
          
          {/* Catch all - redirect to login if not authenticated, else home */}
          <Route path="*" element={user ? <Navigate to="/" replace /> : <Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;