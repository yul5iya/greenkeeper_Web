import { Navigate, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';
import { Role } from '../types';
import { useAuth } from '../state/AuthContext';

export function ProtectedRoute({ children, role }: { children: ReactNode; role?: Role }) {
  const auth = useAuth();
  const location = useLocation();

  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (role && auth.role !== role) {
    return <Navigate to={auth.role === 'admin' ? '/admin/users' : '/dashboard'} replace />;
  }

  return <>{children}</>;
}
