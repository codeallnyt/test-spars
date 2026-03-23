import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export default function RequirePasswordChange() {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const isChangePasswordPage = location.pathname === '/change-password';

  if (user.mustChangePassword && !isChangePasswordPage) {
    return <Navigate to="/change-password" replace />;
  }

  if (!user.mustChangePassword && isChangePasswordPage) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
