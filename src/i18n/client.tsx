'use client';

import { createContext, useContext, ReactNode, useMemo } from 'react';
import { messages, Locale, defaultLocale } from '@/i18n/request';

const I18nContext = createContext<Locale>(defaultLocale);

export function I18nProvider({ 
  children, 
  locale 
}: { 
  children: ReactNode; 
  locale: Locale;
}) {
  const value = useMemo(() => locale, [locale]);
  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export function useLocale(): Locale {
  return useContext(I18nContext);
}

export function useTranslation() {
  const locale = useContext(I18nContext);
  
  const t = useMemo(() => {
    return (namespace: string, key: string): string => {
      const ns = messages[locale]?.[namespace];
      if (!ns) return key;
      const keys = key.split('.');
      let value: any = ns;
      for (const k of keys) {
        value = value?.[k];
      }
      return typeof value === 'string' ? value : key;
    };
  }, [locale]);
  
  return useMemo(() => ({
    t,
    locale,
  }), [t, locale]);
}
