import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';
import gu from './locales/gu.json';
import ta from './locales/ta.json';
import te from './locales/te.json';
import kn from './locales/kn.json';
import bn from './locales/bn.json';
import es from './locales/es.json';
import fr from './locales/fr.json';

export const LANGUAGE_STORAGE_KEY = 'privora_lang';

export interface LanguageOption {
  code: string;
  nativeName: string;
  englishName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish' },
  { code: 'fr', nativeName: 'Français', englishName: 'French' },
];

const SUPPORTED_CODES = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

/**
 * Resolves the initial UI language on first load:
 * 1) Persisted preference in localStorage (`privora_lang`)
 * 2) Browser language list (`navigator.languages` / `navigator.language`)
 * 3) English (`en`) default fallback
 */
export function resolveInitialLanguage(): string {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved && SUPPORTED_CODES.has(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access restriction and fall back to browser detection
    }

    const candidates = Array.isArray(window.navigator?.languages) && window.navigator.languages.length > 0
      ? window.navigator.languages
      : window.navigator?.language
        ? [window.navigator.language]
        : [];

    for (const raw of candidates) {
      const base = raw.toLowerCase().split(/[-_]/)[0];
      if (SUPPORTED_CODES.has(base)) {
        return base;
      }
    }
  }
  return 'en';
}

export function persistLanguagePreference(langCode: string): void {
  if (typeof window !== 'undefined' && SUPPORTED_CODES.has(langCode)) {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, langCode);
    } catch {
      // Ignore storage quota/privacy mode failures
    }
  }
}

export const resources = {
  en: { translation: en },
  hi: { translation: hi },
  mr: { translation: mr },
  gu: { translation: gu },
  ta: { translation: ta },
  te: { translation: te },
  kn: { translation: kn },
  bn: { translation: bn },
  es: { translation: es },
  fr: { translation: fr },
};

i18n.use(initReactI18next).init({
  resources,
  lng: resolveInitialLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false, // React already escapes interpolated text safely
  },
  returnNull: false,
});

export default i18n;
