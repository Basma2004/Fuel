'use client';

import React, { useEffect } from 'react';
import { DICTIONARY, LANGUAGE_STORAGE_KEY, type Language } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  // Hydrate saved language from localStorage on client mount (defaults to 'en')
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') {
        setLanguage(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [setLanguage]);

  // Synchronize <html lang> and <html dir> and persist selection
  useEffect(() => {
    const dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  return <>{children}</>;
}

export function useTranslation() {
  const lang = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const toggleLanguage = useAppStore((s) => s.toggleLanguage);

  return {
    lang: lang as Language,
    isRTL: lang === 'ar',
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    setLanguage,
    toggleLanguage,
    t: DICTIONARY[lang],
  };
}
