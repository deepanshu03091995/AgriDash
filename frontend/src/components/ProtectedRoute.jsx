import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Spinner } from './ui.jsx';

export default function ProtectedRoute({ children }) {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-primary-50">
        <Spinner className="h-10 w-10 text-primary-600" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return children ? children : <Outlet />;
}
