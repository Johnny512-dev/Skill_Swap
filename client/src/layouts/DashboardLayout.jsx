import AppearanceControl from '../components/Appearance';
import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ListTodo,
  Layers,
  Bookmark,
  CalendarClock,
  CalendarDays,
  Video,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Settings,
  Star,
  UserRound,
  X,
  Plus, Sparkles
} from 'lucide-react';
import Logo from '../components/Logo';
import QuickNavigation from '../components/QuickNavigation';
import Avatar from '../components/Avatar';
import NotificationBell from '../components/NotificationBell';
import { useAuth } from '../context/AuthContext';
import '../dashboard.css';

const groups = [
  [
    'Workspace',
    [
      ['', 'Overview', LayoutGrid],
      ['tutors', 'Find tutors', Search],
      ['bookings', 'My bookings', CalendarDays],
      ['sessions', 'Study sessions', Video],
      ['reviews', 'Reviews', Star]
    ]
  ],
  [
    'Learning tools',
    [
      ['ai', 'AI study coach', Sparkles],
      ['planner', 'Study planner', ListTodo],
      ['flashcards', 'Flashcards', Layers],
      ['resources', 'Study resources', Bookmark],
      ['toolkit', 'Learning toolkit', BookOpen]
    ]
  ],
  [
    'Teaching',
    [
      ['teaching', 'My subjects', BookOpen],
      ['availability', 'Availability', CalendarClock]
    ]
  ],
  [
    'Account',
    [
      ['profile', 'My profile', UserRound],
      ['settings', 'Settings', Settings]
    ]
  ]
];

export default function DashboardLayout() {
  const drawer = useRef(null);
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = groups.flatMap(([,items]) => items).find(([path]) => path && pathname === '/dashboard/' + path);
  const home = pathname.replace(/\/$/, '') === '/dashboard';
  useEffect(() => {
    drawer.current?.close();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  const sidebar = (
    <div className="rail-body">
      <div className="rail-brand">
        <Logo />
        <button
          className="lg:hidden"
          aria-label="Close menu"
          onClick={() => drawer.current.close()}
        >
          <X size={20} />
        </button>
      </div>
      <nav aria-label="Student portal">
        {groups.map(([title, items]) => (
          <div key={title}>
            <h2>{title}</h2>
            {items.map(([path, label, Icon]) => (
              <NavLink
                className="rail-item"
                key={label}
                to={path ? '/dashboard/' + path : '/dashboard'}
                onClick={() => drawer.current?.close()}
                end={!path}
              >
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="rail-account"><Avatar name={user?.fullName} src={user?.profileImage} size="sm"/><div className="min-w-0"><strong className="block truncate">{user?.fullName}</strong><small>Student workspace</small></div></div>
      <button
        className="rail-item signout"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        <LogOut size={18} /> Log out
      </button>
    </div>
  );
  return (
    <div className="portal">
      <a className="skip-link" href="#workspace-main">Skip to content</a>
      <aside className="rail glass hidden lg:block">{sidebar}</aside>
      <dialog
        className="drawer"
        ref={drawer}
        onClick={(e) => {
          if (e.target === drawer.current) drawer.current.close();
        }}
      >
        {sidebar}
      </dialog>
      <div className="portal-main">
        <header className="portal-top">
          <button
            className="round-control lg:hidden"
            aria-label="Open menu"
            onClick={() => drawer.current.showModal()}
          >
            <Menu size={20} />
          </button>
          {home && (
            <div className="mobile-brand">
              <Logo size="sm" />
            </div>
          )}
          <div className="portal-title">
            {home ? (
              <>
                <h1>Welcome back, {user?.fullName?.trim().split(/\s+/)[0] || 'student'}!</h1>
                <p>
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              </>
            ) : (
              <Link to="/dashboard" className="portal-crumb">
                <LayoutGrid size={17} /> Overview {current && <><span aria-hidden="true">/</span><span className="crumb-current">{current[1]}</span></>}
              </Link>
            )}
          </div>
          {home && (
            <Link
              className="btn-primary book-cta"
              to="/dashboard/tutors"
              aria-label="Book a session"
            >
              <Plus size={18} /> <span>Book a session</span>
            </Link>
          )}
          <QuickNavigation groups={groups} />
          <AppearanceControl />
          <NotificationBell />
          <Link to="/dashboard/profile" className="profile-link" aria-label="View your profile">
            <Avatar name={user?.fullName} src={user?.profileImage} size="md" />
          </Link>
        </header>
        <main id="workspace-main" tabIndex={-1}>
          <Outlet key={user?.userId} />
        </main>
      </div>
    </div>
  );
}
