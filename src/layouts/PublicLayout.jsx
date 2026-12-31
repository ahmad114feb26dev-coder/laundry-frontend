import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/roles';
import styles from './PublicLayout.module.css';

export default function PublicLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link to="/" className={styles.brand}>
            <span className={styles.mark}>
              <Sparkles className={styles.icon} />
            </span>
            <span className={styles.brandname}>DHA Laundry</span>
          </Link>

          <nav className={styles.actions} aria-label="Public navigation">
            <Link to="/rates" className={styles.link}>
              Rate List
            </Link>
            {!loading && user ? (
              <Link to={getDashboardPath(user.role)} className={styles.cta}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className={styles.link}>
                  Login
                </Link>
                <Link to="/signup" className={styles.cta}>
                  Sign Up
                </Link>
              </>
            )}
          </nav>

          <button
            type="button"
            className={styles.menu}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu className={styles.icon} />
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          className={styles.backdrop}
          onClick={() => setMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Public navigation menu"
        >
          <aside className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerhead}>
              <span className={styles.brandname}>Menu</span>
              <button
                type="button"
                className={styles.menu}
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              >
                <X className={styles.icon} />
              </button>
            </div>

            <nav className={styles.drawerlinks}>
              <Link to="/" className={styles.drawerlink} onClick={() => setMenuOpen(false)}>
                Home
              </Link>
              <Link to="/rates" className={styles.drawerlink} onClick={() => setMenuOpen(false)}>
                Rate List
              </Link>
              {!loading && user ? (
                <Link
                  to={getDashboardPath(user.role)}
                  className={styles.cta}
                  onClick={() => setMenuOpen(false)}
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className={styles.drawerlink}
                    onClick={() => setMenuOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    className={styles.cta}
                    onClick={() => setMenuOpen(false)}
                  >
                    Create Account
                  </Link>
                </>
              )}
            </nav>
          </aside>
        </div>
      )}

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerinner}>
          <p>&copy; {new Date().getFullYear()} DHA Laundry. Serving DHA Phases 1–4.</p>
          <p>Need a password reset? Contact DHA Laundry Admin.</p>
        </div>
      </footer>
    </div>
  );
}
