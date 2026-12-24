import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function PrivateRoute({ children }) {
  const { user } = useAuth();

  // Not authenticated -> send to login
  if (!user) return <Navigate to="/login" replace />;

  return children;
}
