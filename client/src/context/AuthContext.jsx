import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('mm_token') || '');
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('mm_token')));

  const refreshMe = useCallback(async () => {
    const stored = localStorage.getItem('mm_token');
    if (!stored) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('mm_token');
      setToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  function loginSuccess(newToken, userData) {
    localStorage.setItem('mm_token', newToken);
    setToken(newToken);
    setUser(userData);
  }

  function logout() {
    localStorage.removeItem('mm_token');
    setToken('');
    setUser(null);
  }

  function updateUserGamification(gamification) {
    if (!gamification) return;
    setUser((prev) =>
      prev
        ? {
            ...prev,
            xp: gamification.levelInfo?.xp ?? prev.xp,
            level: gamification.levelInfo?.level ?? prev.level,
            levelInfo: gamification.levelInfo ?? prev.levelInfo,
            streak: gamification.streak ?? prev.streak,
            badges: gamification.badges ?? prev.badges,
          }
        : prev
    );
  }

  return (
    <AuthContext.Provider
      value={{ user, setUser, token, loading, loginSuccess, logout, refreshMe, updateUserGamification }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
