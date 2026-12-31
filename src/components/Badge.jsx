import styles from './Badge.module.css';

const COLOR_MAP = {
  teal: styles.teal,
  sky: styles.sky,
  indigo: styles.indigo,
  emerald: styles.emerald,
  rose: styles.rose,
  amber: styles.amber,
  slate: styles.slate,
};

export default function Badge({ children, color = 'slate', className = '' }) {
  return (
    <span
      className={[styles.badge, COLOR_MAP[color] || styles.slate, className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  );
}

export function RoleBadge({ role }) {
  const map = {
    admin: { color: 'indigo', label: 'Admin' },
    rider: { color: 'amber', label: 'Rider' },
    customer: { color: 'teal', label: 'Customer' },
  };
  const cfg = map[role] || { color: 'slate', label: role };
  return <Badge color={cfg.color}>{cfg.label}</Badge>;
}

export function StatusBadge({ isActive }) {
  return (
    <Badge color={isActive ? 'emerald' : 'rose'}>
      {isActive ? 'Active' : 'Inactive'}
    </Badge>
  );
}
