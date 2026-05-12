import styles from './SpeechControls.module.css';

export function SpeechControls({ onHearWord, onHearSpelling, onStop, isSpeaking, isSupported }) {
  if (!isSupported) {
    return (
      <div className={styles.warning} role="alert">
        Speech synthesis is not supported in this browser. Try Chrome, Edge, or Safari.
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {isSpeaking ? (
        <button className={`${styles.btn} ${styles.stop}`} onClick={onStop} aria-label="Stop speech">
          ⏹ Stop
        </button>
      ) : (
        <>
          <button className={`${styles.btn} ${styles.hear}`} onClick={onHearWord} aria-label="Hear word spoken aloud">
            🔊 Hear Word
          </button>
          <button className={`${styles.btn} ${styles.spell}`} onClick={onHearSpelling} aria-label="Hear word spelled letter by letter">
            🔤 Hear Spelling
          </button>
        </>
      )}
    </div>
  );
}
