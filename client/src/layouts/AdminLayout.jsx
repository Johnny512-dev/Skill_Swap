import AppearanceControl from '../components/Appearance';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookMarked,
  CalendarRange,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  ShieldCheck,
  Users,
  X
} from 'lucide-react';
import Logo from '../components/Logo';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Manage Students', icon: Users },
  { to: '/admin/tutors', label: 'Manage Tutors', icon: GraduationCap },
  { to: '/admin/subjects', label: 'Manage Subjects', icon: BookMarked },
  { to: '/admin/bookings', label: 'Manage Bookings', icon: CalendarRange },
  { to: '/admin/reviews', label: 'Manage Reviews', icon: MessageSquareWarning }
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between px-3.5 py-5">
      <div>
        <div className="mb-4 flex items-center justify-between px-2">
          <Logo to="/" size="sm" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 mx-2 flex items-center gap-2 rounded-lg border border-indigo-100 bg-[#EEF2FF] px-3 py-2 text-xs font-semibold text-[#4F46E5]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Admin Control Panel</span>
        </div>

        <nav className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EEF2FF] text-[#4F46E5]'
                      : 'text-[#64748B] hover:bg-slate-50 hover:text-[#111827]'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E2E8F0] pt-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-[#F8FAFC] px-3 py-2.5">
          <Avatar name={user?.fullName} src={user?.profileImage} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#111827]">{user?.fullName}</p>
            <p className="truncate text-[11px] text-[#64748B]">Administrator</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#64748B] transition-colors hover:bg-red-50 hover:text-[#EF4444]"
        >
          <LogOut className="h-4.5 w-4.5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-shell flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-white bg-white/60 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebarContent()}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] border-r border-[#E2E8F0] bg-white shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/65 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#64748B] hover:bg-slate-50 hover:text-[#111827] lg:hidden"
              aria-label="Open admin sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium text-[#64748B]">University Administration</p>
              <p className="text-sm font-semibold text-[#111827]">SkillSwap Governance</p>
            </div>
          </div>

          <div className="flex items-center gap-2"><AppearanceControl />
          <div className="flex items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5">
            <Avatar name={user?.fullName} src={user?.profileImage} size="xs" />
            <span className="hidden sm:block text-xs font-medium text-[#111827]">{user?.fullName}</span>
          </div></div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
