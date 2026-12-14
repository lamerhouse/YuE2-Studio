import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { I18nProvider, useI18n } from '../context/I18nContext';
import { LanguageToggle } from './LanguageToggle';

const Probe: React.FC = () => {
  const { t } = useI18n();
  return <p data-probe>{t('settings')}</p>;
};

afterEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
});

it.each([
  ['en', 'it'],
  ['de', 'it'],
])('flips the whole window from %s to Italian and back to English', (start, first) => {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.setItem('language', start);
  act(() => root.render(<I18nProvider><LanguageToggle /><Probe /></I18nProvider>));
  const button = host.querySelector<HTMLButtonElement>('[data-language-toggle]')!;
  const probe = () => host.querySelector('[data-probe]')!.textContent;
  const startText = probe();

  act(() => button.click());
  expect(button.dataset.languageToggle).toBe(first);
  expect(localStorage.getItem('language')).toBe('it');
  expect(document.documentElement.lang).toBe('it');
  expect(probe()).toBe('Impostazioni');
  expect(probe()).not.toBe(startText);

  act(() => button.click());
  expect(button.dataset.languageToggle).toBe('en');
  expect(probe()).toBe('Settings');
  act(() => root.unmount());
});
