import { useState, useCallback } from 'react';

const STORAGE_KEY = 'spellingbee_practice_list';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveToStorage(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function useProgress() {
  const [practiceList, setPracticeList] = useState(() => loadFromStorage());

  const toggleWord = useCallback((word) => {
    setPracticeList(prev => {
      const next = prev.includes(word)
        ? prev.filter(w => w !== word)
        : [...prev, word];
      saveToStorage(next);
      return next;
    });
  }, []);

  const clearPracticeList = useCallback(() => {
    setPracticeList([]);
    saveToStorage([]);
  }, []);

  const isInPracticeList = useCallback((word) => {
    return practiceList.includes(word);
  }, [practiceList]);

  return { practiceList, toggleWord, isInPracticeList, clearPracticeList };
}
