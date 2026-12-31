import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import styles from './PasswordInput.module.css';

const PasswordInput = forwardRef(function PasswordInput(
  { label, error, hint, required = false, className = '', id: propId, ...props },
  ref
) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = propId || generatedId;

  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}
      <div className={styles.group}>
        <input
          id={inputId}
          ref={ref}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          className={[styles.control, error ? styles.invalid : '', className]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className={styles.toggle}
        >
          {visible ? <EyeOff className={styles.icon} /> : <Eye className={styles.icon} />}
        </button>
      </div>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className={styles.hint}>{hint}</p>
      ) : null}
    </div>
  );
});

export default PasswordInput;
