import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { PrayerName } from '@/lib/prayerTimes';

export type TimeFormat = '12h' | '24h';
export type CompassDialStyle   = 'classic' | 'minimal' | 'geometric' | 'astrolabe' | 'marble';
export type AthanGlowColor    = 'teal' | 'gold' | 'green' | 'purple';
export type AthanTextAnimation = 'fade' | 'slide';

const ALL_PRAYERS: PrayerName[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

function defaultPrayerBool(val: boolean): Record<PrayerName, boolean> {
  return Object.fromEntries(ALL_PRAYERS.map((p) => [p, val])) as Record<PrayerName, boolean>;
}
function defaultPrayerNum(vals: Partial<Record<PrayerName, number>>): Record<PrayerName, number> {
  const defaults: Record<PrayerName, number> = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
  return { ...defaults, ...vals };
}

interface SettingsState {
  // Athan & notifications
  masterAthanEnabled:    boolean;
  prayerAthanEnabled:    Record<PrayerName, boolean>;
  athanSoundId:          string;
  fajrSoundId:           string;
  silentModeOverride:    boolean;
  prayerReminderMinutes: Record<PrayerName, number>;
  iqamaOffsets:          Record<PrayerName, number>;

  // Prayer times
  manualOffsets: Record<PrayerName, number>;
  showSunrise:   boolean;

  // Display
  timeFormat:       TimeFormat;
  arabicFontSize:   number;
  compassDialStyle: CompassDialStyle;

  // Reminder notifications
  adhkarMorningEnabled:  boolean;
  adhkarMorningTime:     string;
  adhkarEveningEnabled:  boolean;
  adhkarEveningTime:     string;
  dailyVerseEnabled:     boolean;
  dailyVerseTime:        string;
  readingReminderEnabled: boolean;
  readingReminderTime:   string;

  // Athan screen customization
  athanGlowColor:      AthanGlowColor;
  athanAutoDismissSec: number;
  athanTextAnimation:  AthanTextAnimation;

  // Setters
  setMasterAthanEnabled:     (v: boolean) => void;
  setPrayerAthanEnabled:     (prayer: PrayerName, v: boolean) => void;
  setAthanSoundId:           (id: string) => void;
  setFajrSoundId:            (id: string) => void;
  setSilentModeOverride:     (v: boolean) => void;
  setPrayerReminderMinutes:  (prayer: PrayerName, mins: number) => void;
  setIqamaOffset:            (prayer: PrayerName, offset: number) => void;
  setManualOffset:           (prayer: PrayerName, offset: number) => void;
  setShowSunrise:            (v: boolean) => void;
  setTimeFormat:             (f: TimeFormat) => void;
  setArabicFontSize:         (size: number) => void;
  setCompassDialStyle:       (style: CompassDialStyle) => void;
  setAthanGlowColor:         (c: AthanGlowColor) => void;
  setAthanAutoDismissSec:    (s: number) => void;
  setAthanTextAnimation:     (a: AthanTextAnimation) => void;
  setAdhkarMorningEnabled:   (v: boolean) => void;
  setAdhkarMorningTime:      (t: string) => void;
  setAdhkarEveningEnabled:   (v: boolean) => void;
  setAdhkarEveningTime:      (t: string) => void;
  setDailyVerseEnabled:      (v: boolean) => void;
  setDailyVerseTime:         (t: string) => void;
  setReadingReminderEnabled: (v: boolean) => void;
  setReadingReminderTime:    (t: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      masterAthanEnabled:    true,
      prayerAthanEnabled:    defaultPrayerBool(true),
      athanSoundId:          'makkah',
      fajrSoundId:           'fajr_special',
      silentModeOverride:    true,
      prayerReminderMinutes: defaultPrayerNum({}),
      iqamaOffsets:          defaultPrayerNum({ fajr: 20, dhuhr: 15, asr: 10, maghrib: 5, isha: 15 }),
      manualOffsets:         defaultPrayerNum({}),
      showSunrise:           false,
      timeFormat:            '24h',
      arabicFontSize:        22,
      compassDialStyle:      'minimal',
      athanGlowColor:        'teal',
      athanAutoDismissSec:   0,
      athanTextAnimation:    'fade',
      adhkarMorningEnabled:  true,
      adhkarMorningTime:     '05:30',
      adhkarEveningEnabled:  true,
      adhkarEveningTime:     '17:00',
      dailyVerseEnabled:     true,
      dailyVerseTime:        '08:00',
      readingReminderEnabled: false,
      readingReminderTime:   '21:00',

      setMasterAthanEnabled: (masterAthanEnabled) => set({ masterAthanEnabled }),
      setPrayerAthanEnabled: (prayer, v) =>
        set((s) => ({ prayerAthanEnabled: { ...s.prayerAthanEnabled, [prayer]: v } })),
      setAthanSoundId:       (athanSoundId) => set({ athanSoundId }),
      setFajrSoundId:        (fajrSoundId) => set({ fajrSoundId }),
      setSilentModeOverride: (silentModeOverride) => set({ silentModeOverride }),
      setPrayerReminderMinutes: (prayer, mins) =>
        set((s) => ({ prayerReminderMinutes: { ...s.prayerReminderMinutes, [prayer]: mins } })),
      setIqamaOffset: (prayer, offset) =>
        set((s) => ({ iqamaOffsets: { ...s.iqamaOffsets, [prayer]: offset } })),
      setManualOffset: (prayer, offset) =>
        set((s) => ({ manualOffsets: { ...s.manualOffsets, [prayer]: offset } })),
      setShowSunrise:            (showSunrise) => set({ showSunrise }),
      setTimeFormat:             (timeFormat) => set({ timeFormat }),
      setArabicFontSize:         (arabicFontSize) => set({ arabicFontSize }),
      setCompassDialStyle:       (compassDialStyle) => set({ compassDialStyle }),
      setAthanGlowColor:         (athanGlowColor) => set({ athanGlowColor }),
      setAthanAutoDismissSec:    (athanAutoDismissSec) => set({ athanAutoDismissSec }),
      setAthanTextAnimation:     (athanTextAnimation) => set({ athanTextAnimation }),
      setAdhkarMorningEnabled:   (adhkarMorningEnabled) => set({ adhkarMorningEnabled }),
      setAdhkarMorningTime:      (adhkarMorningTime) => set({ adhkarMorningTime }),
      setAdhkarEveningEnabled:   (adhkarEveningEnabled) => set({ adhkarEveningEnabled }),
      setAdhkarEveningTime:      (adhkarEveningTime) => set({ adhkarEveningTime }),
      setDailyVerseEnabled:      (dailyVerseEnabled) => set({ dailyVerseEnabled }),
      setDailyVerseTime:         (dailyVerseTime) => set({ dailyVerseTime }),
      setReadingReminderEnabled: (readingReminderEnabled) => set({ readingReminderEnabled }),
      setReadingReminderTime:    (readingReminderTime) => set({ readingReminderTime }),
    }),
    {
      name: 'sakina-settings-store',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
