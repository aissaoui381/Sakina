import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SupportedLanguage } from '@/lib/i18n';

export type Madhab = 'hanafi' | 'shafi';
export type Theme = 'dark' | 'green';

export interface OnboardingData {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  calculationMethod: string;
  madhab: Madhab;
}

interface AppState {
  language: SupportedLanguage;
  theme: Theme;
  isOnboarded: boolean;
  onboarding: Partial<OnboardingData>;

  setLanguage: (lang: SupportedLanguage) => void;
  setTheme: (theme: Theme) => void;
  setOnboarded: (value: boolean) => void;
  setOnboardingData: (data: Partial<OnboardingData>) => void;
  resetOnboarding: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      language: 'ar-DZ',
      theme: 'dark',
      isOnboarded: false,
      onboarding: {},

      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setOnboarded: (isOnboarded) => set({ isOnboarded }),
      setOnboardingData: (data) =>
        set((s) => ({ onboarding: { ...s.onboarding, ...data } })),
      resetOnboarding: () => set({ onboarding: {}, isOnboarded: false }),
    }),
    {
      name: 'sakina-app-store',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
