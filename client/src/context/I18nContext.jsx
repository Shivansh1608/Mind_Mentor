import { createContext, useContext, useState } from 'react';
import { LANGUAGES, TRANSLATIONS } from '../i18n/translations';

const I18nContext = createContext(null);

function resolveKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(() => localStorage.getItem('mm_lang') || 'en');

  function setLanguage(code) {
    const valid = LANGUAGES.some((l) => l.code === code) ? code : 'en';
    setLanguageState(valid);
    localStorage.setItem('mm_lang', valid);
  }

  function t(key, vars = {}) {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
    let value = resolveKey(dict, key) ?? resolveKey(TRANSLATIONS.en, key) ?? key;
    if (typeof value === 'string') {
      for (const [k, v] of Object.entries(vars)) {
        value = value.replaceAll(`{${k}}`, String(v));
      }
    }
    return value;
  }

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, languages: LANGUAGES }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
