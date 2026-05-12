import { useEffect, useRef, useState } from 'react';
import styles from './WordCard.module.css';

export function WordCard({ word, highlightedIndex, wordNumber, totalWords }) {
  const [animKey, setAnimKey] = useState(0);
  const prevWordRef = useRef(word);

  useEffect(() => {
    if (prevWordRef.current !== word) {
      setAnimKey(k => k + 1);
      prevWordRef.current = word;
    }
  }, [word]);

  return (
    <div className={styles.container}>
      <div key={animKey} className={styles.wordWrapper}>
        {word.split('').map((char, i) => (
          <span
            key={i}
            className={`${styles.letter} ${i === highlightedIndex ? styles.highlighted : ''} ${char === ' ' ? styles.space : ''}`}
          >
            {char === ' ' ? ' ' : char}
          </span>
        ))}
      </div>
      <p className={styles.counter}>{wordNumber} of {totalWords}</p>
    </div>
  );
}
