import styles from './ModeToggle.module.css';

export function ModeToggle({ mode, practiceCount, onToggle }) {
  return (
    <div className={styles.container}>
      <button
        className={`${styles.pill} ${mode === 'all' ? styles.active : ''}`}
        onClick={() => onToggle('all')}
        aria-label="Show all words"
        aria-pressed={mode === 'all'}
      >
        All Words
      </button>
      <button
        className={`${styles.pill} ${mode === 'practice' ? styles.active : ''}`}
        onClick={() => onToggle('practice')}
        aria-label={`Show practice list with ${practiceCount} words`}
        aria-pressed={mode === 'practice'}
      >
        ⭐ Practice ({practiceCount})
      </button>
    </div>
  );
}
