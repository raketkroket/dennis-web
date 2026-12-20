import { useLanguage } from '../i18n/useLanguage';

// Two quiet words that take the colour of the header around them. The language in use is underlined;
// the other is a shade quieter (see .st-lang).
export default function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();
  const option = (code: 'nl' | 'en') => (
    <button
      type="button"
      onClick={() => setLanguage(code)}
      aria-pressed={language === code}
      className={`min-h-11 min-w-8 px-1 text-[11px] font-medium uppercase tracking-[0.16em] ${language === code ? 'underline decoration-1 underline-offset-[6px]' : ''}`}
    >
      {code}
    </button>
  );
  return (
    <div className="st-lang flex items-center gap-1" role="group" aria-label={t('common.language')}>
      {option('nl')}
      <span aria-hidden="true" className="opacity-40">/</span>
      {option('en')}
    </div>
  );
}
