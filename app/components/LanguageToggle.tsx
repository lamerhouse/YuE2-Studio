import React from 'react';
import { Languages } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { LANGUAGE_NAMES, type Language } from '../i18n/translations';

/** One click flips the whole window between English and Italian; any other language goes to Italian first. */
export const LanguageToggle: React.FC = () => {
  const { language, setLanguage } = useI18n();
  const next: Language = language === 'it' ? 'en' : 'it';
  const label = `${LANGUAGE_NAMES[language]} → ${LANGUAGE_NAMES[next]}`;
  return (
    <button
      type="button"
      onClick={() => setLanguage(next)}
      title={label}
      aria-label={label}
      data-language-toggle={language}
      className="flex h-6 shrink-0 items-center justify-center gap-1 rounded-md px-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
    >
      <Languages size={16} aria-hidden="true" />
      <span className="text-[10px] font-bold uppercase leading-none">{language}</span>
    </button>
  );
};
