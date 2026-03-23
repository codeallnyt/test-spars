import { Link } from 'react-router-dom';
import Breadcrumb from './Breadcrumb';
import { useAuthStore } from '../../store/authStore';
import { getInitials } from '../../utils/formatters';
import { useToast } from '../ui/Toast';

interface HeaderProps {
  backArrow?: boolean;
}

/**
 * Sticky top header — SPARS wordmark, Breadcrumb, and Avatar slot.
 * Designed per SPARS_DESIGN_SKILL §6.1.
 */
export default function Header({ backArrow = false }: HeaderProps) {
  const user = useAuthStore((s) => s.user);
  const { toast } = useToast();

  return (
    <header
      className="sticky top-0 z-50 bg-white/92 backdrop-blur-md border-b border-outline/20 px-5 h-[52px] flex items-center justify-between shrink-0"
    >
      <div className="flex items-center gap-5">
        {/* SPARS Wordmark — only hide if FocusedLayout and we want a super clean look, but spec says to keep it or just rely on backArrow */}
        <Link to="/dashboard" style={{ textDecoration: 'none' }}>
          <span className="font-label text-xl font-bold text-inverse-surface tracking-tight">
            SPARS
          </span>
        </Link>
        <div className="w-[1px] h-4 bg-outline/30" />
        <Breadcrumb backArrow={backArrow} />
      </div>

      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <button 
          onClick={() => toast('Notifications coming soon', 'info')}
          className="bg-transparent border-none cursor-pointer p-0 flex text-on-surface-var hover:text-primary transition-colors"
          title="Notifications"
        >
          <span className="msf text-[20px]">
            notifications
          </span>
        </button>

        {/* User Avatar */}
        <div
          title={user?.name}
          className="w-7 h-7 rounded-full bg-dark-slate flex items-center justify-center text-white font-label text-xs font-bold cursor-default"
        >
          {getInitials(user?.name || '?')}
        </div>
      </div>
    </header>
  );
}
