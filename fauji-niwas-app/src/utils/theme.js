/**
 * DOM Theme, Font-Size, and Accessibility Synchronizers
 *
 * Single source of truth for applying dark/light classes, font scale,
 * elderly veteran UI mode, and Google Translate cookie state.
 */
import { STORAGE_KEYS } from '../config/constants.js';
import { savePrivacyConsent } from './consent.js';
import { writeStorage, removeStorage } from './storage.js';

/**
 * Applies `'light'` or `'dark'` theme classes and dispatches `'theme-change'`.
 *
 * @param {'light' | 'dark'} mode
 */
export function applyDomTheme(mode) {
  if (typeof document === 'undefined') return;
  const resolved = mode === 'dark' ? 'dark' : 'light';
  writeStorage(STORAGE_KEYS.THEME, resolved);

  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (colorSchemeMeta) colorSchemeMeta.content = resolved;

  if (resolved === 'dark') {
    document.documentElement.classList.add('dark', 'dark-theme');
    document.body.classList.add('dark', 'dark-theme');
    document.documentElement.classList.remove('light-theme');
    document.body.classList.remove('light-theme');
  } else {
    document.documentElement.classList.remove('dark', 'dark-theme');
    document.body.classList.remove('dark', 'dark-theme');
    document.documentElement.classList.add('light-theme');
    document.body.classList.add('light-theme');
  }

  document.documentElement.style.colorScheme = resolved;
  window.dispatchEvent(new CustomEvent('theme-change', { detail: resolved }));
}

/**
 * Applies root font size and senior/elderly accessibility mode.
 *
 * @param {string} size - e.g. `'14px' | '16px' | '18px' | '20px'`
 */
export function applyDomFontSize(size) {
  if (typeof document === 'undefined') return;
  document.documentElement.style.fontSize = size;
  writeStorage(STORAGE_KEYS.FONT_SIZE, size);
  const isSenior = size === '20px';
  applyElderlyMode(isSenior);
}

/**
 * Toggles elderly veteran high-contrast/large-hit-area UI class.
 *
 * @param {boolean} enabled
 */
export function applyElderlyMode(enabled) {
  if (typeof document === 'undefined') return;
  if (enabled) {
    document.documentElement.classList.add('is-elderly-mode');
    document.body.classList.add('is-elderly-mode');
    writeStorage(STORAGE_KEYS.SENIOR_MODE, 'true');
    writeStorage(STORAGE_KEYS.ELDERLY_MODE, 'true');
  } else {
    document.documentElement.classList.remove('is-elderly-mode');
    document.body.classList.remove('is-elderly-mode');
    writeStorage(STORAGE_KEYS.SENIOR_MODE, 'false');
    removeStorage(STORAGE_KEYS.ELDERLY_MODE);
  }
}

/**
 * Applies Google Translate language preference.
 *
 * @param {string} code
 */
export function applyDomLanguage(code) {
  if (typeof document === 'undefined') return;
  writeStorage(STORAGE_KEYS.LANGUAGE, code);
  const domain = window.location.hostname;
  document.cookie = `googtrans=/auto/${code}; path=/; domain=${domain}`;
  document.cookie = `googtrans=/auto/${code}; path=/;`;

  if (code !== 'en') {
    savePrivacyConsent({ translationWidget: true });
    if (typeof window.loadGoogleTranslateScript === 'function') {
      window.loadGoogleTranslateScript();
    }
  }

  if (typeof window.setLang === 'function') {
    window.setLang(code);
    return;
  }

  const combo = document.querySelector('.goog-te-combo');
  if (combo) {
    combo.value = code;
    combo.dispatchEvent(new Event('change'));
  }
}
