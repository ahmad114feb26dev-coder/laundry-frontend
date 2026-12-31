import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Sparkles,
  Tag,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath, getProfilePath, ROLES } from '../utils/roles';
import { RoleBadge } from './Badge';
import Button from './Button';
import styles from './Navbar.module.css';

export function getNavItemsForRole(role, { includeAddRider = false } = {}) {
  if (role === ROLES.ADMIN) {
    const items = [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
      { to: '/admin/services', label: 'Services', icon: Tag },
      { to: '/admin/users', label: 'Users', icon: Users },
    ];
    if (includeAddRider) {
      items.push({ to: '/admin/riders/new', label: 'Add Rider', icon: UserPlus });
    }
    items.push({ to: '/admin/profile', label: 'Profile', icon: User });
    return items;
  }

  if (role === ROLES.RIDER) {
    return [
      { to: '/rider/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/rates', label: 'Rates', icon: Tag },
      { to: '/rider/profile', label: 'Profile', icon: User },
    ];
  }

  return [
    { to: '/customer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/customer/order/new', label: 'New Order', icon: PlusCircle },
    { to: '/customer/orders', label: 'Orders', icon: Package },
    { to: '/rates', label: 'Rates', icon: Tag },
    { to: '/customer/profile', label: 'Profile', icon: User },
  ];
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const isAdmin = user?.role === ROLES.ADMIN;
  const profilePath = user ? getProfilePath(user.role) : '/login';
  const navItems = user ? getNavItemsForRole(user.role, { includeAddRider: isAdmin }) : [];
  const barNavItems = navItems.filter((item) => item.to !== profilePath);

  useEffect(() => {
    setDrawerOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    const onPointerDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [profileOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setDrawerOpen(false);
      setProfileOpen(false);
      toast.success('Logged out successfully');
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <header
        className={[
          styles.header,
          isAdmin ? styles.admin : styles.horizontal,
        ].join(' ')}
      >
        <div className={styles.inner}>
          <div className={styles.left}>
            {user && (
              <button
                type="button"
                className={styles.menu}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
              >
                <Menu className={styles.icon} />
              </button>
            )}

            <Link
              to={user ? getDashboardPath(user.role) : '/'}
              className={styles.brand}
            >
              <span className={styles.mark}>
                <Sparkles className={styles.icon} />
              </span>
              <span className={styles.brandtext}>
                <span className={styles.brandname}>DHA Laundry</span>
                <span className={styles.brandsub}>Phases 1–4 Service</span>
              </span>
            </Link>
          </div>

          <nav className={styles.nav} aria-label="Main navigation">
            {barNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    [styles.link, isActive ? styles.active : ''].filter(Boolean).join(' ')
                  }
                >
                  <Icon className={styles.icon} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {user && (
            <>
              <div className={styles.mobilebadge}>
                <RoleBadge role={user.role} />
              </div>

              <div className={styles.account} ref={profileRef}>
                <button
                  type="button"
                  aria-label="Open profile menu"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  onClick={() => setProfileOpen((prev) => !prev)}
                  className={[
                    styles.profilebtn,
                    profileOpen || location.pathname === profilePath ? styles.active : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span className={styles.avatar}>
                    <User className={styles.icon} />
                  </span>
                  <ChevronDown
                    className={[styles.chevron, profileOpen ? styles.chevronopen : '']
                      .filter(Boolean)
                      .join(' ')}
                  />
                </button>

                {profileOpen && (
                  <div className={styles.dropdown} role="menu" aria-label="Profile menu">
                    <div className={styles.drophead}>
                      <div className={styles.dropuser}>
                        <span className={styles.dropavatar}>
                          <User className={styles.icon} />
                        </span>
                        <div className={styles.dropmeta}>
                          <p className={styles.dropname}>{user.name}</p>
                          <p className={styles.dropphone}>{user.phone}</p>
                        </div>
                      </div>
                      <RoleBadge role={user.role} />
                    </div>

                    <div className={styles.dropbody}>
                      <Link
                        to={profilePath}
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className={styles.droplink}
                      >
                        <span className={styles.droplinkleft}>
                          <User className={styles.smallicon} />
                          <span>My Profile &amp; Password</span>
                        </span>
                        <ChevronRight className={styles.smallicon} />
                      </Link>

                      <Button
                        variant="dangerOutline"
                        size="sm"
                        fullWidth
                        loading={loggingOut}
                        onClick={handleLogout}
                      >
                        <LogOut className={styles.smallicon} />
                        <span>Logout</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      {drawerOpen && user && (
        <div
          className={styles.backdrop}
          onClick={() => setDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <aside className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerhead}>
              <span className={styles.brandname}>DHA Laundry</span>
              <button
                type="button"
                className={styles.menu}
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
              >
                <X className={styles.icon} />
              </button>
            </div>

            <div className={styles.draweruser}>
              <div className={styles.drawerinfo}>
                <p className={styles.drawername}>{user.name}</p>
                <p className={styles.drawerphone}>{user.phone}</p>
              </div>
              <RoleBadge role={user.role} />
            </div>

            <nav className={styles.drawerlinks} aria-label="Drawer navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      [styles.drawerlink, isActive ? styles.active : ''].filter(Boolean).join(' ')
                    }
                  >
                    <Icon className={styles.icon} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className={styles.drawerfoot}>
              <Button
                variant="dangerOutline"
                fullWidth
                loading={loggingOut}
                onClick={handleLogout}
              >
                <LogOut className={styles.icon} />
                <span>Logout</span>
              </Button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
