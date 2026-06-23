/**
 * AthanLockScreen — notification configuration + cold-start handling.
 *
 * When the app is in the background, the OS shows a notification on the lock
 * screen.  The visual appearance is controlled by the content we pass to
 * expo-notifications (title, body, sound, action buttons).
 *
 * This module centralises:
 *   1. Shared constants used by useAthan.ts
 *   2. useAthanLaunchHandler — detects when the app is cold-started by tapping
 *      an Athan notification and fires a callback so the overlay can be shown.
 *   3. AthanNotificationPreview — a mock component for design review.
 */

import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon } from '@/components/ui/Icon';
import type { PrayerName } from '@/lib/prayerTimes';

// ─── Shared constants ──────────────────────────────────────────────────────────

export const ATHAN_CATEGORY_ID = 'athan' as const;
// v2: Android notification channels are immutable after creation — the old
// 'athan' channel was frozen with makkah.mp3. A new ID creates a fresh
// channel that picks up the bundled .m4a sound without reinstalling the app.
export const ATHAN_CHANNEL_ID  = 'athan_v2' as const;

export const ATHAN_ACTION_DISMISS = 'DISMISS' as const;
export const ATHAN_ACTION_SNOOZE  = 'SNOOZE_5' as const;

/** Category actions applied to every Athan notification */
export const ATHAN_ACTIONS: Notifications.NotificationAction[] = [
  {
    identifier: ATHAN_ACTION_DISMISS,
    buttonTitle: 'تم',
    options: { isDestructive: false, isAuthenticationRequired: false },
  },
  {
    identifier: ATHAN_ACTION_SNOOZE,
    buttonTitle: 'تذكيرني',
    options: { isDestructive: false, isAuthenticationRequired: false },
  },
];

/** Notification data shape stored in `content.data` of every Athan notification */
export interface AthanNotificationData {
  type: 'athan';
  prayer: PrayerName;
  soundId: string;
  date: string; // ISO string of prayer time
}

// ─── Cold-start handler ────────────────────────────────────────────────────────

/**
 * Call this hook once in the root layout (inside ConvexProvider + I18nextProvider).
 * It checks whether the app was opened by tapping an Athan notification and
 * fires `onAthan` so the overlay can be shown.
 *
 * Only fires if the notification is recent (≤ 25 s old) to avoid re-triggering
 * stale responses when the user restarts the app later.
 */
export function useAthanLaunchHandler(
  onAthan: (prayer: PrayerName, soundId: string) => void,
): void {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;

      // response.notification.date is seconds since epoch
      const ageMs = Date.now() - response.notification.date * 1_000;
      if (ageMs > 25_000) return;

      const data = response.notification.request.content.data as Partial<AthanNotificationData>;
      if (data?.type !== 'athan' || !data.prayer) return;

      onAthan(data.prayer, data.soundId ?? 'makkah');
    });
  // Run once on mount; onAthan is stable (wrapped in useCallback at call site)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

// ─── Design-review preview ────────────────────────────────────────────────────

const PRAYER_LABEL: Record<PrayerName, string> = {
  fajr:    'الفجر',
  sunrise: 'الشروق',
  dhuhr:   'الظهر',
  asr:     'العصر',
  maghrib: 'المغرب',
  isha:    'العشاء',
};

interface PreviewProps {
  prayer: PrayerName;
  time: string; // "05:23"
}

/**
 * Renders a mock of what the lock-screen notification looks like.
 * Use in Storybook / dev screens only.
 */
export function AthanNotificationPreview({ prayer, time }: PreviewProps) {
  const isFajr = prayer === 'fajr';
  const body = isFajr
    ? `${time} — الصلاة خير من النوم`
    : `${time} — حان وقت الصلاة`;

  return (
    <View style={styles.card}>
      {/* App icon row */}
      <View style={styles.appRow}>
        <View style={styles.appIcon}>
          <AppIcon name="moon" size={15} color={colors.white} />
        </View>
        <Text style={styles.appName}>سكينة</Text>
        <Text style={styles.appTime}>الآن</Text>
      </View>

      {/* Notification content */}
      <Text style={styles.title}>{PRAYER_LABEL[prayer]}</Text>
      <Text style={styles.body}>{body}</Text>

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        {ATHAN_ACTIONS.map((action) => (
          <View key={action.identifier} style={styles.actionBtn}>
            <Text style={styles.actionText}>{action.buttonTitle}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Preview styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bg.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  appIcon: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: colors.teal.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontFamily: fonts.arabic,
    fontSize: 12,
    color: colors.text.secondary,
    flex: 1,
    lineHeight: 20,
  },
  appTime: {
    fontFamily: fonts.latin,
    fontSize: 11,
    color: colors.text.muted,
  },
  title: {
    fontFamily: fonts.arabic,
    fontSize: 18,
    color: colors.text.arabic,
    lineHeight: 28,
    textAlign: 'right',
  },
  body: {
    fontFamily: fonts.arabic,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 22,
    textAlign: 'right',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionText: {
    fontFamily: fonts.arabic,
    fontSize: 13,
    color: colors.teal.bright,
    lineHeight: 20,
  },
});
