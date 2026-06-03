import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-noir-bg flex items-center justify-center">
        <div
          className="w-8 h-8 rounded-full border-2 border-neon-cyan border-t-transparent animate-spin"
          aria-label="Carregando…"
        />
      </div>
    );
  }

  if (!user) {
    // Preserve the requested location so Login can redirect back after auth
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
