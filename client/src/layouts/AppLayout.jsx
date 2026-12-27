import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  Users,
  CalendarDays,
  GraduationCap,
  BarChart3,
  Settings,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  User,
  LogOut,
} from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';
import { Dropdown } from '../components/ui/Dropdown';
import { useToastStore } from '../stores/toastStore';

const navItems = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/focus', label: 'Focus Timer', icon: Clock },
  { to: '/app/rooms', label: 'Study Rooms', icon: Users },
  { to: '/app/planner', label: 'Planner', icon: CalendarDays },
  { to: '/app/exams', label: 'Exams', icon: GraduationCap },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/social', label: 'Community', icon: Users },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { theme, toggleTheme } = useThemeStore();
  const { user, clearAuth } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore network error on logout
    } finally {
      clearAuth();
      navigate('/login', { replace: true });
    }
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-sage-50 text-sage-700 dark:bg-sage-700/20 dark:text-sage-200'
        : 'text-ink-muted hover:bg-surface-muted hover:text-ink dark:text-ink-darkMuted dark:hover:bg-surface-darkMuted dark:hover:text-ink-dark'
    }`;

  return (
    <div className="flex min-h-screen bg-canvas text-ink dark:bg-canvas-dark dark:text-ink-dark">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark lg:flex">
        <Link to="/" className="mb-6 flex items-center gap-2.5 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage-600 font-semibold text-white">
            S
          </div>
          <span className="text-base font-semibold tracking-tight">Study With Me</span>
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="flex h-full w-64 flex-col border-r border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between px-2">
              <span className="text-base font-semibold">Study With Me</span>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted dark:text-ink-darkMuted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={linkClass}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-4 dark:border-border-dark dark:bg-surface-dark sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-xl border border-border p-2 text-ink-muted lg:hidden dark:border-border-dark dark:text-ink-darkMuted"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-ink-muted dark:text-ink-darkMuted">
              Workspace
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() =>
                addToast({
                  type: 'info',
                  title: 'Notifications (Phase 6)',
                  description: 'Real-time notifications will be connected in Phase 6.',
                })
              }
              aria-label="Notifications"
              className="rounded-xl border border-border p-2 text-ink-muted hover:bg-surface-muted dark:border-border-dark dark:text-ink-darkMuted dark:hover:bg-surface-darkMuted"
            >
              <Bell className="h-4 w-4" />
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-border p-2 text-ink-muted hover:bg-surface-muted dark:border-border-dark dark:text-ink-darkMuted dark:hover:bg-surface-darkMuted"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <Dropdown
              trigger={
                <button
                  aria-label="User menu"
                  className="flex items-center gap-2 rounded-xl border border-border px-2.5 py-1.5 text-sm hover:bg-surface-muted dark:border-border-dark dark:hover:bg-surface-darkMuted"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-sage-600 text-xs font-medium text-white">
                    {user?.fullName?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <span className="hidden sm:inline">{user?.fullName || 'Student'}</span>
                </button>
              }
              items={[
                {
                  label: 'Profile & Settings',
                  icon: User,
                  onClick: () => navigate('/app/settings'),
                },
                {
                  label: 'Sign out',
                  icon: LogOut,
                  onClick: handleLogout,
                },
              ]}
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
