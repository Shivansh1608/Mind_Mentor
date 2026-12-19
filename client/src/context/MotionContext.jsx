import { createContext, useContext, useEffect, useState } from 'react';

const MotionContext = createContext(null);

export function MotionProvider({ children }) {
  const [motionEnabled, setMotionEnabled] = useState(() => {
    const saved = localStorage.getItem('mm_motion');
    if (saved !== null) return saved === 'true';
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-motion', motionEnabled ? 'on' : 'off');
    localStorage.setItem('mm_motion', String(motionEnabled));
  }, [motionEnabled]);

  function toggleMotion() {
    setMotionEnabled((prev) => !prev);
  }

  return (
    <MotionContext.Provider value={{ motionEnabled, setMotionEnabled, toggleMotion }}>
      {children}
    </MotionContext.Provider>
  );
}

export function useMotion() {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error('useMotion must be used inside MotionProvider');
  return ctx;
}
