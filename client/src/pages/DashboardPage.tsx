import { useAuthStore } from '../store/authStore';
import AdminDashboard from './dashboard/AdminDashboard';
import TeacherDashboard from './dashboard/TeacherDashboard';
import FocusedLayout from '../components/layout/FocusedLayout';

/**
 * Controller page determining which Dashboard to paint based on RBAC.
 */
export default function DashboardPage() {
  const { user } = useAuthStore();

  if (!user) return <FocusedLayout />; // Fallback handled by RequireAuth typically.

  if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
    return <AdminDashboard />;
  }
  
  return <TeacherDashboard />;
}
