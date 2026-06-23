/**
 * Background reschedule backstop.
 *
 * expo-notifications only holds a rolling 7-day window of exact athan alarms
 * (see lib/notifications.ts). The app normally re-extends that window every time
 * it's foregrounded. This task covers the case where the user doesn't open the
 * app for several days: the OS wakes us (roughly daily, throttled by Android
 * WorkManager / iOS BGTaskScheduler) and we recompute + reschedule.
 *
 * Headless context: the React tree and Zustand stores are NOT mounted here, so
 * we read the persisted store snapshots straight out of AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import type { CalculationMethodKey } from '@/constants/prayerMethods';
import type { PrayerName } from '@/lib/prayerTimes';
import {
  scheduleAllNotifications,
  setupNotificationChannels,
  type PrayerNotificationSettings,
  type ReminderNotificationSettings,
} from '@/lib/notifications';
import type { Madhab, OnboardingData } from '@/stores/useAppStore';

export const RESCHEDULE_TASK = 'sakina-reschedule-athan';

// Persisted zustand keys (see stores/useAppStore.ts, stores/useSettingsStore.ts).
const APP_STORE_KEY      = 'sakina-app-store';
const SETTINGS_STORE_KEY = 'sakina-settings-store';

const ALL_PRAYERS: PrayerName[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

function prayerBool(val: boolean): Record<PrayerName, boolean> {
  return Object.fromEntries(ALL_PRAYERS.map((p) => [p, val])) as Record<PrayerName, boolean>;
}
function prayerNum(): Record<PrayerName, number> {
  return Object.fromEntries(ALL_PRAYERS.map((p) => [p, 0])) as Record<PrayerName, number>;
}

/** zustand/persist wraps state as `{ state, version }`. Read and return `.state`. */
async function readPersisted<T>(key: string): Promise<Partial<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: Partial<T> };
    return parsed?.state ?? null;
  } catch {
    return null;
  }
}

interface SettingsSnapshot
  extends PrayerNotificationSettings,
    ReminderNotificationSettings {}

/** Recompute and re-extend the 7-day schedule from persisted state. */
export async function runReschedule(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const app = await readPersisted<{ onboarding: Partial<OnboardingData> }>(APP_STORE_KEY);
  const onboarding = app?.onboarding;
  if (
    !onboarding ||
    typeof onboarding.latitude !== 'number' ||
    typeof onboarding.longitude !== 'number' ||
    !onboarding.calculationMethod ||
    !onboarding.madhab
  ) {
    return false; // not onboarded yet — nothing to schedule
  }

  const s = (await readPersisted<SettingsSnapshot>(SETTINGS_STORE_KEY)) ?? {};

  const prayerSettings: PrayerNotificationSettings = {
    masterAthanEnabled:    s.masterAthanEnabled ?? true,
    prayerAthanEnabled:    s.prayerAthanEnabled ?? prayerBool(true),
    athanSoundId:          s.athanSoundId ?? 'makkah',
    fajrSoundId:           s.fajrSoundId ?? 'fajr_special',
    silentModeOverride:    s.silentModeOverride ?? true,
    prayerReminderMinutes: s.prayerReminderMinutes ?? prayerNum(),
    iqamaOffsets:          s.iqamaOffsets ?? prayerNum(),
    manualOffsets:         s.manualOffsets ?? prayerNum(),
  };

  const reminderSettings: ReminderNotificationSettings = {
    adhkarMorningEnabled:   s.adhkarMorningEnabled ?? false,
    adhkarMorningTime:      s.adhkarMorningTime ?? '05:30',
    adhkarEveningEnabled:   s.adhkarEveningEnabled ?? false,
    adhkarEveningTime:      s.adhkarEveningTime ?? '17:00',
    dailyVerseEnabled:      s.dailyVerseEnabled ?? false,
    dailyVerseTime:         s.dailyVerseTime ?? '08:00',
    readingReminderEnabled: s.readingReminderEnabled ?? false,
    readingReminderTime:    s.readingReminderTime ?? '21:00',
  };

  // Channels may have been dropped by the OS while the app was dormant.
  await setupNotificationChannels();

  await scheduleAllNotifications(
    onboarding.latitude,
    onboarding.longitude,
    onboarding.calculationMethod as CalculationMethodKey,
    onboarding.madhab as Madhab,
    prayerSettings,
    reminderSettings,
    true, // force: always re-extend the rolling window when the OS wakes us
  );
  return true;
}

// Task must be defined at module-evaluation time so it's resolvable in the
// headless JS context that the OS spins up. This file is imported from the root
// layout, which runs before any background invocation.
if (!TaskManager.isTaskDefined(RESCHEDULE_TASK)) {
  TaskManager.defineTask(RESCHEDULE_TASK, async () => {
    try {
      await runReschedule();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch (e) {
      console.warn('[backgroundReschedule] task failed', e);
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

/** Register the daily backstop. Idempotent; safe to call on every app start. */
export async function registerRescheduleTask(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status === BackgroundTask.BackgroundTaskStatus.Restricted) return;
    // 24h in minutes. Android clamps to its own minimum; treated as a hint.
    await BackgroundTask.registerTaskAsync(RESCHEDULE_TASK, { minimumInterval: 24 * 60 });
  } catch (e) {
    console.warn('[backgroundReschedule] register failed', e);
  }
}

export async function unregisterRescheduleTask(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (await TaskManager.isTaskRegisteredAsync(RESCHEDULE_TASK)) {
      await BackgroundTask.unregisterTaskAsync(RESCHEDULE_TASK);
    }
  } catch (e) {
    console.warn('[backgroundReschedule] unregister failed', e);
  }
}
