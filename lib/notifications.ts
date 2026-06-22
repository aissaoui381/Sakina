/**
 * Centralized notification scheduling for Sakina.
 *
 * Call scheduleAllNotifications() on app open, on settings change, and on location change.
 * It is idempotent — skips re-scheduling unless force=true or the date changed.
 */

import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { CalculationMethodKey } from '@/constants/prayerMethods';
import { calculatePrayerTimes, type PrayerName } from '@/lib/prayerTimes';
import { cacheGet, cacheSet } from '@/lib/cache';
import type { Madhab } from '@/stores/useAppStore';
import {
  ATHAN_ACTIONS,
  ATHAN_CATEGORY_ID,
  ATHAN_CHANNEL_ID,
} from '@/components/AthanLockScreen';

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface PrayerNotificationSettings {
  masterAthanEnabled:    boolean;
  prayerAthanEnabled:    Record<PrayerName, boolean>;
  athanSoundId:          string;
  fajrSoundId:           string;
  silentModeOverride:    boolean;
  prayerReminderMinutes: Record<PrayerName, number>;
  iqamaOffsets:          Record<PrayerName, number>;
  manualOffsets:         Record<PrayerName, number>;
}

export interface ReminderNotificationSettings {
  adhkarMorningEnabled:   boolean;
  adhkarMorningTime:      string; // "HH:MM"
  adhkarEveningEnabled:   boolean;
  adhkarEveningTime:      string;
  dailyVerseEnabled:      boolean;
  dailyVerseTime:         string;
  readingReminderEnabled: boolean;
  readingReminderTime:    string;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

// Expo Go cannot play custom notification sounds (they're bundled at build
// time). Fall back to the system default there to avoid "sound not found".
const IS_EXPO_GO = Constants.appOwnership === 'expo';

// .m4a matches the bundled AAC assets registered with the expo-notifications
// config plugin (android res/raw). Only bundled reciters have a raw resource.
function athanSound(soundId: string): string {
  return IS_EXPO_GO ? 'default' : `${soundId}.m4a`;
}

const SCHEDULE_CACHE_KEY = 'notifications_last_scheduled';
const REMINDER_CHANNEL_ID = 'reminders';
const ADHKAR_CHANNEL_ID   = 'adhkar';

const PRAYERS_5: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr:    'الفجر',
  sunrise: 'الشروق',
  dhuhr:   'الظهر',
  asr:     'العصر',
  maghrib: 'المغرب',
  isha:    'العشاء',
};

// ─── Channel setup ─────────────────────────────────────────────────────────────

export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Promise.all([
    Notifications.setNotificationChannelAsync(ATHAN_CHANNEL_ID, {
      name: 'أوقات الصلاة',
      importance: Notifications.AndroidImportance.MAX,
      sound: athanSound('makkah'),
      vibrationPattern: [0, 400, 200, 400],
      enableVibrate: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: true,
    }),
    Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'تذكيرات الصلاة',
      importance: Notifications.AndroidImportance.HIGH,
      enableVibrate: true,
    }),
    Notifications.setNotificationChannelAsync(ADHKAR_CHANNEL_ID, {
      name: 'أذكار وتذكيرات',
      importance: Notifications.AndroidImportance.DEFAULT,
      enableVibrate: false,
    }),
  ]);
}

// ─── Main scheduling function ───────────────────────────────────────────────────

export async function scheduleAllNotifications(
  lat: number,
  lng: number,
  method: CalculationMethodKey,
  madhab: Madhab,
  prayerSettings: PrayerNotificationSettings,
  reminderSettings: ReminderNotificationSettings,
  force = false,
): Promise<void> {
  if (Platform.OS === 'web') return;
  // Use LOCAL date so UTC+1/+2 users get the right date near midnight
  const now   = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const lastDate = await cacheGet<string>(SCHEDULE_CACHE_KEY);
  if (!force && lastDate === today) return;

  try {
    // Only the athan category carries action buttons. Registering a category
    // with an empty actions array throws InvalidArgumentException on Android
    // ("Must provide at least one action"), so reminders use no category.
    await Notifications.setNotificationCategoryAsync(ATHAN_CATEGORY_ID, ATHAN_ACTIONS);
  } catch (e) {
    console.warn('[Notifications] category setup failed', e);
  }
  await Notifications.cancelAllScheduledNotificationsAsync();

  for (let day = 0; day < 7; day++) {
    const date = new Date(now);
    date.setDate(now.getDate() + day);

    let times: Awaited<ReturnType<typeof calculatePrayerTimes>>;
    try {
      times = await calculatePrayerTimes(date, lat, lng, method, madhab);
    } catch {
      continue;
    }

    const dateStr = times.date;

    // ── Athan, reminders, iqama per prayer ─────────────────────────────────

    if (prayerSettings.masterAthanEnabled) {
      for (const prayer of PRAYERS_5) {
        if (!prayerSettings.prayerAthanEnabled[prayer]) continue;

        const manualMs   = (prayerSettings.manualOffsets?.[prayer] ?? 0) * 60_000;
        const prayerTime = new Date(times[prayer].getTime() + manualMs);
        if (prayerTime <= now) continue;

        const isFajr  = prayer === 'fajr';
        const soundId = isFajr ? prayerSettings.fajrSoundId : prayerSettings.athanSoundId;
        const label   = PRAYER_LABELS[prayer];
        const body    = buildAthanBody(prayer, prayerTime);

        await Notifications.scheduleNotificationAsync({
          identifier: `athan_${prayer}_${dateStr}`,
          content: {
            title: label,
            body,
            sound: athanSound(soundId),
            data: { type: 'athan', prayer, soundId, date: prayerTime.toISOString() },
            categoryIdentifier: ATHAN_CATEGORY_ID,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: prayerTime,
            channelId: ATHAN_CHANNEL_ID,
          },
        });

        // ── Iqama notification ──────────────────────────────────────────
        const iqamaOffset = prayerSettings.iqamaOffsets[prayer];
        if (iqamaOffset > 0) {
          const iqamaTime = new Date(prayerTime.getTime() + iqamaOffset * 60_000);
          if (iqamaTime > now) {
            await Notifications.scheduleNotificationAsync({
              identifier: `iqama_${prayer}_${dateStr}`,
              content: {
                title: `${label} — الإقامة`,
                body: formatTime(iqamaTime),
                sound: 'default',
                data: { type: 'iqama', prayer },
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: iqamaTime,
                channelId: REMINDER_CHANNEL_ID,
              },
            });
          }
        }
      }
    }

    // ── Pre-prayer reminders ──────────────────────────────────────────────────

    for (const prayer of PRAYERS_5) {
      const mins = prayerSettings.prayerReminderMinutes[prayer];
      if (!mins || mins <= 0) continue;

      const manualMs     = (prayerSettings.manualOffsets?.[prayer] ?? 0) * 60_000;
      const prayerTime   = new Date(times[prayer].getTime() + manualMs);
      const reminderTime = new Date(prayerTime.getTime() - mins * 60_000);
      if (reminderTime <= now) continue;

      const label = PRAYER_LABELS[prayer];

      await Notifications.scheduleNotificationAsync({
        identifier: `reminder_${prayer}_${dateStr}`,
        content: {
          title: label,
          body: `باقي ${mins} دقائق على وقت ${label}`,
          sound: 'default',
          data: { type: 'reminder', prayer, minutes: mins },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminderTime,
          channelId: REMINDER_CHANNEL_ID,
        },
      });
    }

    // ── Daily reminders (adhkar, verse, reading) ──────────────────────────────

    const dayDate = new Date(date);
    dayDate.setHours(0, 0, 0, 0);

    if (reminderSettings.adhkarMorningEnabled) {
      const t = parseTime(reminderSettings.adhkarMorningTime, dayDate);
      if (t > now) {
        await Notifications.scheduleNotificationAsync({
          identifier: `adhkar_morning_${dateStr}`,
          content: {
            title: 'أذكار الصباح',
            body: 'ابدأ يومك بذكر الله',
            sound: 'default',
            data: { type: 'adhkar_morning' },          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: t,
            channelId: ADHKAR_CHANNEL_ID,
          },
        });
      }
    }

    if (reminderSettings.adhkarEveningEnabled) {
      const t = parseTime(reminderSettings.adhkarEveningTime, dayDate);
      if (t > now) {
        await Notifications.scheduleNotificationAsync({
          identifier: `adhkar_evening_${dateStr}`,
          content: {
            title: 'أذكار المساء',
            body: 'لا تنسى أذكار المساء',
            sound: 'default',
            data: { type: 'adhkar_evening' },          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: t,
            channelId: ADHKAR_CHANNEL_ID,
          },
        });
      }
    }

    if (reminderSettings.dailyVerseEnabled) {
      const t = parseTime(reminderSettings.dailyVerseTime, dayDate);
      if (t > now) {
        await Notifications.scheduleNotificationAsync({
          identifier: `verse_daily_${dateStr}`,
          content: {
            title: 'آية اليوم',
            body: 'افتح التطبيق لقراءة آية اليوم',
            sound: 'default',
            data: { type: 'daily_verse' },          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: t,
            channelId: ADHKAR_CHANNEL_ID,
          },
        });
      }
    }

    if (reminderSettings.readingReminderEnabled) {
      const t = parseTime(reminderSettings.readingReminderTime, dayDate);
      if (t > now) {
        await Notifications.scheduleNotificationAsync({
          identifier: `reading_reminder_${dateStr}`,
          content: {
            title: 'وقت القرآن',
            body: 'ما تنساش تقرأ ورد القرآن ديالك اليوم',
            sound: 'default',
            data: { type: 'reading_reminder' },          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: t,
            channelId: ADHKAR_CHANNEL_ID,
          },
        });
      }
    }
  }

  await cacheSet(SCHEDULE_CACHE_KEY, today);
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function buildAthanBody(prayer: PrayerName, prayerTime: Date): string {
  const timeStr = formatTime(prayerTime);
  if (prayer === 'fajr') return `${timeStr} — الصلاة خير من النوم`;
  return `${timeStr} — حان وقت الصلاة`;
}

function formatTime(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function parseTime(hhmm: string, baseDate: Date): Date {
  const [hh, mm] = hhmm.split(':').map(Number);
  const d = new Date(baseDate);
  d.setHours(hh ?? 0, mm ?? 0, 0, 0);
  return d;
}
