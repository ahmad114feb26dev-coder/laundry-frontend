import styles from './Card.module.css';

export default function Card({ children, className = '', ...props }) {
  return (
    <div className={[styles.card, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  );
}
