import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole = null }) {
  const { user, loading, isAuthenticated, sessionError, refreshUser, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#4F46E5] border-t-transparent" />
          <p className="text-sm text-[#64748B]">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && sessionError) return <main className="min-h-screen grid place-items-center p-6"><section className="card p-6 max-w-md space-y-3" role="alert"><h1 className="text-xl font-bold">Unable to verify your session</h1><p className="text-sm text-slate-600">Check your internet connection or server availability. Your saved session has not been cleared.</p><button className="btn-primary" onClick={refreshUser}>Retry connection</button><button className="btn-secondary ml-2" onClick={logout}>Sign out</button></section></main>;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'Admin' ? '/admin' : '/dashboard'} replace />;
  }

  return children;
}
