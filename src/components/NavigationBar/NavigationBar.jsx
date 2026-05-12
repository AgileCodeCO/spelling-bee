import styles from './NavigationBar.module.css';

export function NavigationBar({ onPrev, onNext, canGoPrev, isWordInPractice, onTogglePractice }) {
  return (
    <div className={styles.container}>
      <button
        className={styles.navBtn}
        onClick={onPrev}
        disabled={!canGoPrev}
        aria-label="Go to previous word"
      >
        ← Previous
      </button>
      <button
        className={`${styles.starBtn} ${isWordInPractice ? styles.starred : ''}`}
        onClick={onTogglePractice}
        aria-label={isWordInPractice ? 'Remove from practice list' : 'Add to practice list'}
        aria-pressed={isWordInPractice}
      >
        {isWordInPractice ? '⭐' : '☆'}
      </button>
      <button
        className={`${styles.navBtn} ${styles.next}`}
        onClick={onNext}
        aria-label="Go to next word"
      >
        Next →
      </button>
    </div>
  );
}
