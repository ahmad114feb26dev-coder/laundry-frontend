import { Loader2 } from 'lucide-react';
import styles from './Button.module.css';

const VARIANT_MAP = {
  primary: styles.primary,
  secondary: styles.secondary,
  outline: styles.outline,
  danger: styles.danger,
  dangerOutline: styles.dangeroutline,
  ghost: styles.ghost,
};

const SIZE_MAP = {
  sm: styles.small,
  md: styles.medium,
  lg: styles.large,
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={[
        styles.button,
        VARIANT_MAP[variant] || styles.primary,
        SIZE_MAP[size] || styles.medium,
        fullWidth ? styles.full : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading && <Loader2 className={styles.spinner} aria-hidden="true" />}
      <span className={styles.label}>{children}</span>
    </button>
  );
}
