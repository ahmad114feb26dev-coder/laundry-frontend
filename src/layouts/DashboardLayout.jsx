import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ChevronRight, LogOut, Sparkles, User as UserIcon } from 'lucide-react';
import Navbar, { getNavItemsForRole } from '../components/Navbar';
import { RoleBadge } from '../components/Badge';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath, getProfilePath, ROLES } from '../utils/roles';
import styles from './DashboardLayout.module.css';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = user?.role === ROLES.ADMIN;
  const mobileNavItems = user ? getNavItemsForRole(user.role, { includeAddRider: false }) : [];
  const sidebarNavItems = user ? getNavItemsForRole(user.role, { includeAddRider: true }) : [];
  const profilePath = user ? getProfilePath(user.role) : '/login';

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [profileMenuOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setProfileMenuOpen(false);
      toast.success('Logged out successfully');
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className={[styles.shell, isAdmin ? styles.admin : ''].filter(Boolean).join(' ')}>
      <Navbar />

      <div className={styles.body}>
        {isAdmin && user && (
          <aside className={styles.sidebar} aria-label="Admin sidebar">
            <Link to={getDashboardPath(user.role)} className={styles.sidehead}>
              <span className={styles.sidemark}>
                <Sparkles className={styles.bottomicon} />
              </span>
              <span>
                <span className={styles.sidebrand}>DHA Laundry</span>
                <span className={styles.sidesub}>Admin Panel</span>
              </span>
            </Link>

            <nav className={styles.sidenav} aria-label="Admin navigation">
              {sidebarNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      [styles.sidelink, isActive ? styles.sideactive : ''].filter(Boolean).join(' ')
                    }
                  >
                    <Icon className={styles.bottomicon} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className={styles.sidefoot}>
              <div className={styles.sideuser}>
                <div className={styles.sheetmeta}>
                  <p className={styles.sheetname}>{user.name}</p>
                  <p className={styles.sheetphone}>{user.phone}</p>
                </div>
                <RoleBadge role={user.role} />
              </div>

              <Button
                variant="outline"
                size="sm"
                fullWidth
                loading={loggingOut}
                onClick={handleLogout}
              >
                <LogOut className={styles.smallicon} />
                <span>Logout</span>
              </Button>
            </div>
          </aside>
        )}

        <div className={styles.content}>
          <main className={styles.main}>
            <Outlet />
          </main>
        </div>
      </div>

      {profileMenuOpen && user && (
        <div
          className={styles.sheetbackdrop}
          onClick={() => setProfileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Account menu"
        >
          <div className={styles.sheet} onClick={(e) => e.stopPropagation()}>
            <div className={styles.sheettop}>
              <div className={styles.sheetuser}>
                <div className={styles.avatar}>
                  <UserIcon className={styles.bottomicon} />
                </div>
                <div className={styles.sheetmeta}>
                  <p className={styles.sheetname}>{user.name}</p>
                  <p className={styles.sheetphone}>{user.phone}</p>
                </div>
              </div>
              <RoleBadge role={user.role} />
            </div>

            <div className={styles.sheetactions}>
              <Link
                to={profilePath}
                onClick={() => setProfileMenuOpen(false)}
                className={styles.sheetlink}
              >
                <span className={styles.sheetlinkleft}>
                  <UserIcon className={styles.smallicon} />
                  <span>My Profile &amp; Password</span>
                </span>
                <ChevronRight className={styles.smallicon} />
              </Link>

              <Button
                variant="dangerOutline"
                fullWidth
                loading={loggingOut}
                onClick={handleLogout}
              >
                <LogOut className={styles.smallicon} />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {mobileNavItems.length > 0 && (
        <nav aria-label="Bottom navigation" className={styles.bottomnav}>
          <div
            className={styles.bottomgrid}
            style={{ gridTemplateColumns: `repeat(${mobileNavItems.length}, minmax(0, 1fr))` }}
          >
            {mobileNavItems.map((item) => {
              const Icon = item.icon;
              const isProfileItem = item.to === profilePath;

              if (isProfileItem) {
                const isProfileActive =
                  profileMenuOpen || location.pathname === profilePath;
                return (
                  <button
                    key={item.to}
                    type="button"
                    aria-expanded={profileMenuOpen}
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    className={[
                      styles.bottomitem,
                      isProfileActive ? styles.bottomactive : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <Icon className={styles.bottomicon} />
                    <span className={styles.bottomlabel}>{item.label}</span>
                  </button>
                );
              }

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setProfileMenuOpen(false)}
                  className={({ isActive }) =>
                    [styles.bottomitem, isActive ? styles.bottomactive : '']
                      .filter(Boolean)
                      .join(' ')
                  }
                >
                  <Icon className={styles.bottomicon} />
                  <span className={styles.bottomlabel}>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
