import { useState, useEffect, useCallback, useRef } from 'react';
import { WORDS } from './data/words.js';
import { shuffle } from './utils/shuffle.js';
import { useSpeech } from './hooks/useSpeech.js';
import { useProgress } from './hooks/useProgress.js';
import { ProgressBar } from './components/ProgressBar/ProgressBar.jsx';
import { ModeToggle } from './components/ModeToggle/ModeToggle.jsx';
import { WordCard } from './components/WordCard/WordCard.jsx';
import { SpeechControls } from './components/SpeechControls/SpeechControls.jsx';
import { NavigationBar } from './components/NavigationBar/NavigationBar.jsx';
import { Toast } from './components/Toast/Toast.jsx';
import styles from './App.module.css';

export default function App() {
  const [mode, setMode] = useState('all');
  const [wordQueue, setWordQueue] = useState(() => shuffle(WORDS));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [highlightedLetterIndex, setHighlightedLetterIndex] = useState(-1);
  const [toast, setToast] = useState(null);

  const { speakWord, spellWord, stop, isSpeaking, isSupported } = useSpeech();
  const { practiceList, toggleWord, isInPracticeList, clearPracticeList } = useProgress();

  const currentWord = wordQueue[currentIndex] ?? '';

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  const handleNext = useCallback(() => {
    stop();
    setHighlightedLetterIndex(-1);
    setCurrentIndex(prev => {
      const next = prev + 1;
      if (next >= wordQueue.length) {
        setWordQueue(shuffle(mode === 'practice' ? practiceList : WORDS));
        showToast('Great job! Starting over 🎉');
        return 0;
      }
      return next;
    });
  }, [wordQueue.length, mode, practiceList, stop, showToast]);

  const handlePrev = useCallback(() => {
    stop();
    setHighlightedLetterIndex(-1);
    setCurrentIndex(prev => Math.max(0, prev - 1));
  }, [stop]);

  const handleHearWord = useCallback(() => {
    if (isSpeaking) return;
    speakWord(currentWord);
  }, [isSpeaking, speakWord, currentWord]);

  const handleHearSpelling = useCallback(() => {
    if (isSpeaking) return;
    spellWord(
      currentWord,
      (idx) => setHighlightedLetterIndex(idx),
      () => setHighlightedLetterIndex(-1)
    );
  }, [isSpeaking, spellWord, currentWord]);

  const handleStop = useCallback(() => {
    stop();
    setHighlightedLetterIndex(-1);
  }, [stop]);

  const handleTogglePractice = useCallback(() => {
    toggleWord(currentWord);
  }, [toggleWord, currentWord]);

  const handleModeToggle = useCallback((newMode) => {
    if (newMode === mode) return;
    if (newMode === 'practice') {
      if (practiceList.length === 0) {
        showToast('No words marked yet — add some with ⭐');
        return;
      }
      setWordQueue(shuffle(practiceList));
    } else {
      setWordQueue(shuffle(WORDS));
    }
    stop();
    setHighlightedLetterIndex(-1);
    setCurrentIndex(0);
    setMode(newMode);
  }, [mode, practiceList, stop, showToast]);

  // Keep practice queue in sync when practiceList changes while in practice mode
  const practiceListRef = useRef(practiceList);
  useEffect(() => {
    practiceListRef.current = practiceList;
  }, [practiceList]);

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      switch (e.key) {
        case 'ArrowRight':
        case ' ':
          e.preventDefault();
          handleNext();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          handlePrev();
          break;
        case 'h':
        case 'H':
          handleHearWord();
          break;
        case 's':
        case 'S':
          handleHearSpelling();
          break;
        case 'p':
        case 'P':
          handleTogglePractice();
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleNext, handlePrev, handleHearWord, handleHearSpelling, handleTogglePractice]);

  return (
    <>
      <ProgressBar current={currentIndex + 1} total={wordQueue.length} />
      <main className={styles.main}>
        <ModeToggle
          mode={mode}
          practiceCount={practiceList.length}
          onToggle={handleModeToggle}
        />
        <WordCard
          word={currentWord}
          highlightedIndex={highlightedLetterIndex}
          wordNumber={currentIndex + 1}
          totalWords={wordQueue.length}
        />
        <SpeechControls
          onHearWord={handleHearWord}
          onHearSpelling={handleHearSpelling}
          onStop={handleStop}
          isSpeaking={isSpeaking}
          isSupported={isSupported}
        />
        <NavigationBar
          onPrev={handlePrev}
          onNext={handleNext}
          canGoPrev={currentIndex > 0}
          isWordInPractice={isInPracticeList(currentWord)}
          onTogglePractice={handleTogglePractice}
        />
      </main>
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
