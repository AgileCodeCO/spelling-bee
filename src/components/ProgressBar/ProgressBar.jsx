import styles from './ProgressBar.module.css';

export function ProgressBar({ current, total }) {
  const pct = total > 0 ? (current / total) * 100 : 0;
  return (
    <div className={styles.track} role="progressbar" aria-valuenow={current} aria-valuemin={0} aria-valuemax={total}>
      <div className={styles.fill} style={{ width: `${pct}%` }} />
    </div>
  );
}
