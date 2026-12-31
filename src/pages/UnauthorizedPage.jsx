import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/roles';
import Card from '../components/Card';
import styles from './UnauthorizedPage.module.css';

export default function UnauthorizedPage() {
  const { user } = useAuth();

  return (
    <div className={styles.page}>
      <Card className={styles.card}>
        <div className={styles.badge}>
          <ShieldAlert className={styles.icon} />
        </div>
        <p className={styles.code}>Error 403</p>
        <h1 className={styles.title}>Access Denied</h1>
        <p className={styles.copy}>
          You don&apos;t have permission to open this page with your current role.
        </p>

        <div className={styles.actions}>
          <Link to={user ? getDashboardPath(user.role) : '/login'} className={styles.primary}>
            {user ? 'Go to My Dashboard' : 'Go to Login'}
          </Link>
          <Link to="/" className={styles.outline}>
            Home
          </Link>
        </div>
      </Card>
    </div>
  );
}
