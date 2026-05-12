import { useState, useEffect, useRef, useCallback } from 'react';

const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!isSupported) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
  }, []);

  function getVoice() {
    return voices.find(v => v.lang.startsWith('en-US')) || voices[0] || null;
  }

  function speak(text, options = {}) {
    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = getVoice();
      if (voice) utterance.voice = voice;
      utterance.rate = options.rate ?? 0.9;
      utterance.onend = () => resolve();
      utterance.onerror = (e) => reject(e);
      window.speechSynthesis.speak(utterance);
    });
  }

  const stop = useCallback(() => {
    cancelledRef.current = true;
    if (isSupported) window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const speakWord = useCallback(async (word) => {
    if (!isSupported) return;
    cancelledRef.current = false;
    setIsSpeaking(true);
    try {
      await speak(word, { rate: 0.85 });
    } catch (_) {}
    if (!cancelledRef.current) setIsSpeaking(false);
  }, [voices]); // eslint-disable-line react-hooks/exhaustive-deps

  const spellWord = useCallback(async (word, onLetter, onDone) => {
    if (!isSupported) return;
    cancelledRef.current = false;
    setIsSpeaking(true);

    try {
      await speak(word, { rate: 0.85 });
      await delay(600);

      for (let i = 0; i < word.length; i++) {
        if (cancelledRef.current) break;
        onLetter(i);
        await speak(word[i], { rate: 0.75 });
        await delay(400);
      }
    } catch (_) {}

    if (!cancelledRef.current) {
      onLetter(-1);
      onDone();
      setIsSpeaking(false);
    }
  }, [voices]); // eslint-disable-line react-hooks/exhaustive-deps

  return { speakWord, spellWord, stop, isSpeaking, isSupported };
}
