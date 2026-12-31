import { forwardRef, useId } from 'react';
import styles from './FormInput.module.css';

const FormInput = forwardRef(function FormInput(
  { label, error, hint, required = false, className = '', id: propId, ...props },
  ref
) {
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
      <input
        id={inputId}
        ref={ref}
        aria-invalid={Boolean(error)}
        className={[styles.control, error ? styles.invalid : '', className]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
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

export default FormInput;
