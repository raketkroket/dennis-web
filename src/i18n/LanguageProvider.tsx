import { startTransition, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { translations, type Language, type TranslationKey } from './translations';
import { LanguageContext } from './languageContext';
import { useSiteContent } from '../content/SiteContentProvider';
import { startedFromPrerender } from '../lib/hydration';

const storageKey = 'denra-language';

function savedLanguage(): Language {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(storageKey) === 'en' ? 'en' : 'nl';
  } catch {
    return 'nl';
  }
}

function lookup(language: Language, key: string): string | undefined {
  const [section, entry] = key.split('.');
  const group = (translations[language] as Record<string, Record<string, string>>)[section];
  return group?.[entry];
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Prerendered pages are Dutch; a saved English choice is applied right after.
  const [language, setLanguage] = useState<Language>(() => (startedFromPrerender ? 'nl' : savedLanguage()));
  const { texts } = useSiteContent();

  // React takes the page itself over a moment after this provider (the page sits in a Suspense
  // boundary, which is hydrated in a later pass). As a plain update the saved language would reach
  // the page while it is still the Dutch HTML, and React would take it over with English text: a
  // hydration error (#418). As a transition, React first takes the page over in Dutch, then switches.
  useEffect(() => {
    if (startedFromPrerender && savedLanguage() === 'en') startTransition(() => setLanguage('en'));
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Only a visitor's own choice is remembered, so the Dutch first render never overwrites a saved
  // English choice while the switch above is still on its way.
  const chooseLanguage = useCallback((next: Language) => {
    setLanguage(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // Language choice simply is not remembered.
    }
  }, []);

  // Texts edited in the admin win. When Dennis rewrote the Dutch text and
  // left the English empty, English visitors see his Dutch text rather than
  // the outdated built-in English.
  const t = useCallback((key: TranslationKey) => {
    const override = texts[key];
    if (language === 'nl' && override?.nl) return override.nl;
    if (language === 'en' && override?.en) return override.en;
    if (language === 'en' && override?.nl) return override.nl;
    return lookup(language, key) ?? lookup('nl', key) ?? key;
  }, [language, texts]);

  const value = useMemo(() => ({ language, setLanguage: chooseLanguage, t }), [language, chooseLanguage, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
