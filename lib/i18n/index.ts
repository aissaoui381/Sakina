import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { arDZ } from './locales/ar-DZ';
import { arMA } from './locales/ar-MA';
import { ar } from './locales/ar';
import { fr } from './locales/fr';

export type SupportedLanguage = 'ar-DZ' | 'ar-MA' | 'ar' | 'fr';

export const RTL_LANGUAGES: SupportedLanguage[] = ['ar-DZ', 'ar-MA', 'ar'];

i18n.use(initReactI18next).init({
  resources: {
    'ar-DZ': { translation: arDZ },
    'ar-MA': { translation: arMA },
    ar: { translation: ar },
    fr: { translation: fr },
  },
  lng: 'ar-DZ',
  fallbackLng: 'ar',
  interpolation: {
    escapeValue: false,
  },
  compatibilityJSON: 'v4',
});

export default i18n;
