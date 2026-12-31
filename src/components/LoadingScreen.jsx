import { Loader2, Sparkles } from 'lucide-react';
import styles from './LoadingScreen.module.css';

export default function LoadingScreen({ label = 'Loading...' }) {
  return (
    <div className={styles.screen}>
      <div className={styles.inner}>
        <div className={styles.mark}>
          <Sparkles className={styles.spark} />
        </div>
        <div className={styles.row}>
          <Loader2 className={styles.spinner} />
          <span>{label}</span>
        </div>
      </div>
    </div>
  );
}
