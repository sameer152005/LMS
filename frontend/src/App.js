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
          {user ? (
            <>
              <Route 
                path="/" 
                element={
                  user.role === 'admin' ? 
                    <AdminDashboard user={user} onLogout={handleLogout} /> : 
                    <UserDashboard user={user} onLogout={handleLogout} />
                } 
              />
              
              {/* Admin Only Routes */}
              {user.role === 'admin' && (
                <>
                  <Route path="/maintenance/add-membership" element={<AddMembership user={user} onLogout={handleLogout} />} />
                  <Route path="/maintenance/update-membership" element={<UpdateMembership user={user} onLogout={handleLogout} />} />
                  <Route path="/maintenance/add-user" element={<AddUser user={user} onLogout={handleLogout} />} />
                  <Route path="/maintenance/update-user" element={<UpdateUser user={user} onLogout={handleLogout} />} />
                  <Route path="/transactions/issue-book" element={<IssueBook user={user} onLogout={handleLogout} />} />
                </>
              )}
              
              {/* Common Routes */}
              <Route path="/transactions/return-book" element={<ReturnBook user={user} onLogout={handleLogout} />} />
              <Route path="/transactions/request-book" element={<RequestBook user={user} onLogout={handleLogout} />} />
              <Route path="/transactions/view-issued" element={<ViewIssuedBooks user={user} onLogout={handleLogout} />} />
              <Route path="/reports/membership" element={<MembershipReport user={user} onLogout={handleLogout} />} />
              <Route path="/reports/books" element={<BookReport user={user} onLogout={handleLogout} />} />
              
              {/* Catch unauthorized access to admin routes */}
              <Route path="/maintenance/*" element={<Navigate to="/" />} />
              {user.role !== 'admin' && <Route path="/transactions/issue-book" element={<Navigate to="/" />} />}
              
              {/* Catch all other routes */}
              <Route path="*" element={<Navigate to="/" />} />
            </>
          ) : (
            <Route path="*" element={<Navigate to="/login" />} />
          )}
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;