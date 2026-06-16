import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { GreenhousesPage } from './pages/GreenhousesPage';
import { GreenhouseDetailsPage } from './pages/GreenhouseDetailsPage';
import { SensorMeasurementsPage } from './pages/SensorMeasurementsPage';
import { AlertsPage } from './pages/AlertsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminLogsPage } from './pages/admin/AdminLogsPage';
import { AdminBackupsPage } from './pages/admin/AdminBackupsPage';
import { useLocale } from './hooks/useLocale';
import { useAuth } from './state/AuthContext';

function RoleHomeRedirect() {
  const auth = useAuth();
  return <Navigate to={auth.role === 'admin' ? '/admin/users' : '/dashboard'} replace />;
}

export function App() {
  const { i18n } = useTranslation();
  const { dir } = useLocale();

  useEffect(() => {
    document.documentElement.lang = i18n.language;
    document.documentElement.dir = dir;
  }, [dir, i18n.language]);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<RoleHomeRedirect />} />
          <Route
            path="dashboard"
            element={
              <ProtectedRoute role="user">
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="greenhouses"
            element={
              <ProtectedRoute role="user">
                <GreenhousesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="greenhouses/:id"
            element={
              <ProtectedRoute role="user">
                <GreenhouseDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="sensors/:id/measurements"
            element={
              <ProtectedRoute role="user">
                <SensorMeasurementsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="alerts"
            element={
              <ProtectedRoute role="user">
                <AlertsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/users"
            element={
              <ProtectedRoute role="admin">
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/logs"
            element={
              <ProtectedRoute role="admin">
                <AdminLogsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/backups"
            element={
              <ProtectedRoute role="admin">
                <AdminBackupsPage />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<RoleHomeRedirect />} />
      </Routes>
    </Router>
  );
}
