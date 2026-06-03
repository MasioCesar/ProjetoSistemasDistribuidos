import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import Login        from './pages/Login';
import SignUp       from './pages/SignUp';
import ConfirmSignUp from './pages/ConfirmSignUp';
import Dashboard    from './pages/Dashboard';
import Sessions     from './pages/Sessions';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* ── Public ────────────────────────────────────────────── */}
          <Route path="/login"          element={<Login />} />
          <Route path="/signup"         element={<SignUp />} />
          <Route path="/confirm-signup" element={<ConfirmSignUp />} />

          {/* ── Private (all children share the Layout sidebar) ───── */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="sessions"  element={<Sessions />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
