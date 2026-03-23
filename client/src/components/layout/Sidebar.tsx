import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { getInitials } from '../../utils/formatters';
import { authApi } from '../../api/auth';

interface SidebarProps {
  isPinned?: boolean;
  onTogglePin?: () => void;
}

/**
 * Sidebar component (220px) — navigation rendering based on SPARS_DESIGN_SKILL §6.2
 */
export default function Sidebar({ isPinned = true, onTogglePin }: SidebarProps) {
  const location = useLocation();
  const { user, clearAuth } = useAuthStore();

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearAuth();
      window.location.href = '/login';
    }
  };

  type NavRole = 'SUPER_ADMIN' | 'ADMIN' | 'FACULTY';
  type NavItem = {
    label: string;
    icon: string;
    path: string;
    roles?: NavRole[];
  };
  type NavGroup = {
    label: string;
    roles?: NavRole[];
    items: NavItem[];
  };

  const navGroups: NavGroup[] = [
    {
      label: 'Main',
      items: [
        { label: 'Dashboard', icon: 'space_dashboard', path: '/dashboard' },
        { label: 'My Offerings', icon: 'book_4', path: '/offerings', roles: ['FACULTY'] },
        { label: 'All Offerings', icon: 'library_books', path: '/admin/offerings', roles: ['ADMIN', 'SUPER_ADMIN'] },
        { label: 'Students', icon: 'groups', path: '/students' },
      ],
    },
    {
      label: 'Analytics',
      items: [
        { label: 'CO Attainment', icon: 'insights', path: '/analysis/co-attainment' },
        { label: 'Reports', icon: 'assessment', path: '/reports' },
      ],
    },
    {
      label: 'Admin',
      roles: ['ADMIN', 'SUPER_ADMIN'],
      items: [
        { label: 'Programs', icon: 'account_tree', path: '/admin/programs' },
        { label: 'Subjects', icon: 'menu_book', path: '/admin/subjects' },
        { label: 'Faculty', icon: 'badge', path: '/admin/users' },
        { label: 'Data Upload', icon: 'upload_file', path: '/admin/upload' },
        { label: 'Settings', icon: 'settings', path: '/admin/settings' },
      ],
    },
  ];

  return (
    <aside
      style={{
        width: 220, flexShrink: 0, background: '#fff',
        borderRight: '1px solid rgba(171,183,183,.2)',
        display: 'flex', flexDirection: 'column', height: '100%',
      }}
    >
      {/* Nav List */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {navGroups.map((group, groupIndex) => {
          if (group.roles && (!user || !group.roles.includes(user.role))) return null;

          return (
            <div key={group.label} style={{ marginBottom: 12 }}>
              <div style={{ padding: '6px 16px 4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="font-label text-sm uppercase tracking-widest text-outline-var font-bold">
                  {group.label}
                </span>
                {/* Pin toggle inline with first group only */}
                {groupIndex === 0 && onTogglePin && (
                  <button
                    onClick={onTogglePin}
                    style={{ background: 'transparent', border: '1px solid rgba(171,183,183,.3)', borderRadius: '3px', padding: '2px 4px', cursor: 'pointer', display: 'flex', alignItems: 'center', color: isPinned ? '#586064' : '#737c7f' }}
                    title={isPinned ? 'Unpin Sidebar' : 'Pin Sidebar'}
                  >
                    <span className="msf" style={{ fontSize: 14 }}>{isPinned ? 'push_pin' : 'menu_open'}</span>
                  </button>
                )}
              </div>
              <div>
                {group.items.map((item) => {
                  if (item.roles && (!user || !item.roles.includes(user.role))) return null;
                  
                  // Active state check handles sub-routes e.g. /students/123 matches /students
                  const isActive = location.pathname.startsWith(item.path) && 
                    (item.path !== '/' || location.pathname === '/');

                  return (
                    <Link
                      key={item.label}
                      to={item.path}
                      className={`flex items-center gap-2.5 px-4 py-2.5 no-underline font-label text-base uppercase tracking-wider transition-colors border-l-[3px] ${isActive ? 'bg-primary-bg text-primary border-primary font-bold' : 'bg-transparent text-outline border-transparent font-semibold hover:bg-surface hover:text-on-surface'}`}
                    >
                      <span className="msf" style={{ fontSize: 16, fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24" }}>
                        {item.icon}
                      </span>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* User Bottom slot */}
      <div className="p-4 px-5 border-t border-[rgba(171,183,183,.15)] flex items-center gap-2.5">
        <div className="w-[30px] h-[30px] rounded-full bg-dark-slate flex items-center justify-center text-white font-label text-sm font-bold">
          {getInitials(user?.name || '?')}
        </div>
        <div className="flex flex-col">
          <span className="font-label text-sm font-bold text-on-surface">{user?.name || 'User'}</span>
          <span className="font-label text-2xs uppercase tracking-widest text-[#737c7f]">{user?.role || 'Guest'}</span>
        </div>
        <button
          onClick={handleLogout}
          title="Logout"
          style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex' }}
        >
          <span className="msf" style={{ fontSize: 16, color: '#737c7f' }}>logout</span>
        </button>
      </div>
    </aside>
  );
}
