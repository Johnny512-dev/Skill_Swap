import AppearanceControl from '../components/Appearance';
import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hash, pathname]);

  const dashboardPath = isAdmin ? '/admin' : '/dashboard';

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#4F46E5]' : 'text-[#64748B] hover:text-[#111827]'
    }`;

  return (
    <div className="public-shell flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo to="/" />

          <nav className="hidden items-center gap-7 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/tutors" className={navLinkClass}>
              Find Tutors
            </NavLink>
            <a
              href="/#how-it-works"
              className="text-sm font-medium text-[#64748B] transition-colors hover:text-[#111827]"
            >
              How It Works
            </a>
            <a
              href="/#about"
              className="text-sm font-medium text-[#64748B] transition-colors hover:text-[#111827]"
            >
              About
            </a>
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {isAuthenticated ? (
              <>
                <Link to={dashboardPath} className="btn-primary py-2">
                  {isAdmin ? 'Admin Console' : 'Dashboard'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary py-2"
                  title={`Logged in as ${user?.fullName}`}
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#111827] transition-colors hover:bg-slate-100"
                >
                  Login
                </Link>
                <Link to="/register" className="btn-primary py-2">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <AppearanceControl />
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-lg p-2 text-[#64748B] hover:bg-slate-100 hover:text-[#111827] lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <Link to="/" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#111827]">
                Home
              </Link>
              <Link to="/tutors" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-[#111827]">
                Find Tutors
              </Link>
              <a
                href="/#how-it-works"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#64748B]"
              >
                How It Works
              </a>
              <a
                href="/#about"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#64748B]"
              >
                About
              </a>
              <div className="mt-2 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3">
                {isAuthenticated ? (
                  <>
                    <Link
                      to={dashboardPath}
                      onClick={() => setMobileOpen(false)}
                      className="btn-primary w-full"
                    >
                      Go to Dashboard
                    </Link>
                    <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                      Login
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <Logo to="/" />
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#64748B]">
                SkillSwap is a free, voluntary university peer tutoring platform connecting students
                who want to share academic expertise with peers seeking structured study support.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827]">
                Navigation
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
                <li>
                  <Link to="/" className="hover:text-[#4F46E5]">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/tutors" className="hover:text-[#4F46E5]">
                    Find Tutors
                  </Link>
                </li>
                <li>
                  <a href="/#how-it-works" className="hover:text-[#4F46E5]">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="/#about" className="hover:text-[#4F46E5]">
                    About SkillSwap
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827]">
                Contact
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
                <li>Peer Learning Center, Main Campus</li>
                <li>support@skillswap.edu</li>
                <li>Mon – Sat: 9:00 AM – 6:00 PM</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#E2E8F0] pt-6 text-xs text-[#64748B] sm:flex-row">
            <p>&copy; {new Date().getFullYear()} SkillSwap University Peer Tutoring Platform. All rights reserved.</p>
            <p>Built for collaborative academic excellence.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
