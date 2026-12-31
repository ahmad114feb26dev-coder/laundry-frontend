import { Link } from 'react-router-dom';
import Card from './Card';
import styles from './StatCard.module.css';

const ACCENT_MAP = {
  teal: styles.teal,
  amber: styles.amber,
  indigo: styles.indigo,
  emerald: styles.emerald,
  rose: styles.rose,
};

export default function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'teal',
  hint,
  actionTo,
  actionLabel,
}) {
  return (
    <Card className={styles.card}>
      <div className={styles.top}>
        <div className={styles.info}>
          <p className={styles.label}>{label}</p>
          <p className={styles.value}>{value}</p>
          {hint && <p className={styles.hint}>{hint}</p>}
        </div>
        {Icon && (
          <div className={[styles.badge, ACCENT_MAP[accent] || styles.teal].join(' ')}>
            <Icon className={styles.icon} />
          </div>
        )}
      </div>
      {actionTo && actionLabel && (
        <Link to={actionTo} className={styles.action}>
          {actionLabel}
        </Link>
      )}
    </Card>
  );
}
