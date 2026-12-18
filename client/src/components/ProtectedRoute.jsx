// Route guard that redirects unauthenticated users away from protected pages.

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Renders children only when a user is authenticated; otherwise redirects to /login.
function ProtectedRoute({ children }) {
  // Token flow: while AuthContext is verifying a saved token via GET /auth/me,
  // wait before deciding whether to redirect so page refreshes keep the user signed in.
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <p className="app-container">Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;
