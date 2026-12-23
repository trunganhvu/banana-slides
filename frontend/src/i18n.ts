import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import vi from './locales/vi.json';
import en from './locales/en.json';

const STORAGE_KEY = 'banana-slides-language';

// Migrate legacy 'zh' localStorage preference (historically used for Vietnamese) to 'vi'
// so real Chinese browser locales (zh-CN / zh-TW) cleanly fall back to English.
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && stored.toLowerCase().startsWith('zh')) {
      window.localStorage.setItem(STORAGE_KEY, 'vi');
    }
  }
} catch {
  // Ignore storage access errors in restricted contexts
}

export function normalizeDetectedLocale(lng: string): string {
  const lower = (lng || '').toLowerCase();
  if (lower.startsWith('vi')) return 'vi';
  return 'en';
}

function syncDocumentLang(lang?: string) {
  if (typeof document === 'undefined') return;
  const resolved = (lang || i18n.resolvedLanguage || i18n.language || 'en').toLowerCase();
  const isVi = resolved.startsWith('vi') || resolved.startsWith('zh');
  document.documentElement.lang = isVi ? 'vi' : 'en';
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      vi: { translation: vi },
      zh: { translation: vi },
      en: { translation: en },
    },
    supportedLngs: ['en', 'vi', 'zh'],
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['querystring', 'localStorage', 'navigator'],
      lookupQuerystring: 'lang',
      lookupLocalStorage: STORAGE_KEY,
      caches: ['localStorage'],
      convertDetectedLanguage: normalizeDetectedLocale,
    },
  });

// Normalize unsupported locales (e.g., fr-FR, de-DE) to English cleanly
const initialResolved = (i18n.resolvedLanguage || i18n.language || 'en').toLowerCase();
if (!initialResolved.startsWith('vi') && !initialResolved.startsWith('zh') && !initialResolved.startsWith('en')) {
  void i18n.changeLanguage('en');
}
syncDocumentLang(initialResolved);

i18n.on('languageChanged', (lng) => {
  syncDocumentLang(lng);
});

export default i18n;
