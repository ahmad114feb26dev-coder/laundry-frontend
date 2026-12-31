import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/roles';
import Card from '../components/Card';
import styles from './NotFoundPage.module.css';

export default function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className={styles.page}>
      <Card className={styles.card}>
        <div className={styles.badge}>
          <FileQuestion className={styles.icon} />
        </div>
        <p className={styles.code}>Error 404</p>
        <h1 className={styles.title}>Page Not Found</h1>
        <p className={styles.copy}>
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>

        <div className={styles.actions}>
          <Link to={user ? getDashboardPath(user.role) : '/'} className={styles.primary}>
            {user ? 'Go to My Dashboard' : 'Back to Home'}
          </Link>
        </div>
      </Card>
    </div>
  );
}
