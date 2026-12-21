import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { AppSettingsProvider } from '@/src/contexts/AppSettingsContext';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { AccountStatusPage } from '@/src/pages/AccountStatusPage';
import { AdminDashboardPage } from '@/src/pages/AdminDashboardPage';
import { HomePage } from '@/src/pages/HomePage';
import { LoginPage } from '@/src/pages/LoginPage';
import { PembinaDashboardPage } from '@/src/pages/PembinaDashboardPage';
import { PengurusDashboardPage } from '@/src/pages/PengurusDashboardPage';
import { RegisterPage } from '@/src/pages/RegisterPage';
import { ProtectedRoute } from '@/src/routes/ProtectedRoute';

export default function App() {
  return (
    <ErrorBoundary>
      <AppSettingsProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route
                path="/status"
                element={
                  <ProtectedRoute requireActive={false}>
                    <AccountStatusPage />
                  </ProtectedRoute>
                }
              />

              <Route path="/admin" element={<Navigate to="/dashboard/admin" replace />} />
              <Route
                path="/dashboard/admin"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/pembina"
                element={
                  <ProtectedRoute allowedRoles={['PEMBINA', 'ADMIN']}>
                    <PembinaDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/pengurus"
                element={
                  <ProtectedRoute allowedRoles={['PENGURUS', 'ADMIN']}>
                    <PengurusDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </AppSettingsProvider>
    </ErrorBoundary>
  );
}
