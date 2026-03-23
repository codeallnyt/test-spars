import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

/**
 * RequireAdmin — route guard for ADMIN / SUPER_ADMIN only pages.
 * - Redirects to /login if no user (should be used inside RequireAuth).
 * - Redirects to /dashboard if role === 'FACULTY'.
 */
export default function RequireAdmin() {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'FACULTY') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
