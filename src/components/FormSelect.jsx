import { forwardRef, useId } from 'react';
import styles from './FormSelect.module.css';

const FormSelect = forwardRef(function FormSelect(
  { label, error, hint, required = false, options = [], placeholder, className = '', id: propId, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = propId || generatedId;

  return (
    <div className={styles.field}>
      {label && (
        <label htmlFor={selectId} className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}
      <select
        id={selectId}
        ref={ref}
        aria-invalid={Boolean(error)}
        className={[styles.control, error ? styles.invalid : '', className]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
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

export default FormSelect;
