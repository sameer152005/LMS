import { Navigate } from 'react-router-dom';

export const ProtectedRoute = ({ user, children, requireAdmin = false }) => {
  // Check if user is logged in
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  // Check admin access
  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

export default ProtectedRoute;
