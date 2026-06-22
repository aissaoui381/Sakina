import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import type { PrayerName } from '@/lib/prayerTimes';
import { resolveAthanSource, prefetchAthan, ATHAN_RECITERS } from '@/lib/athanAudio';
import {
  scheduleAllNotifications,
  setupNotificationChannels,
} from '@/lib/notifications';
import { useAppStore, type Madhab } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { CalculationMethodKey } from '@/constants/prayerMethods';
import {
  ATHAN_ACTION_DISMISS,
  ATHAN_ACTION_SNOOZE,
  ATHAN_CATEGORY_ID,
  ATHAN_CHANNEL_ID,
  type AthanNotificationData,
} from '@/components/AthanLockScreen';

// ─── Sound key type ───────────────────────────────────────────────────────────

type SoundKey = string; // any reciter id from ATHAN_RECITERS

const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr:    'الفجر',
  sunrise: 'الشروق',
  dhuhr:   'الظهر',
  asr:     'العصر',
  maghrib: 'المغرب',
  isha:    'العشاء',
};

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AthanState {
  isVisible: boolean;
  prayer:    PrayerName | null;
  soundKey:  SoundKey;
}

export interface UseAthanReturn {
  athanState:               AthanState;
  dismissAthan:             () => Promise<void>;
  initNotifications:        () => Promise<boolean>;
  scheduleAthanNotifications: () => Promise<void>;
  permissionGranted:        boolean;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAthan(): UseAthanReturn {
  const onboarding = useAppStore((s) => s.onboarding);
  const settings   = useSettingsStore();

  const [permissionGranted, setPermissionGranted] = useState(false);
  const [athanState, setAthanState] = useState<AthanState>({
    isVisible: false,
    prayer: null,
    soundKey: 'makkah',
  });

  const soundRef    = useRef<AudioPlayer | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const dismissRef  = useRef<() => Promise<void>>(async () => {});

  // ── Audio ─────────────────────────────────────────────────────────────────

  async function playAthan(key: SoundKey) {
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        allowsRecording: false,
      });

      if (soundRef.current) {
        soundRef.current.remove();
        soundRef.current = null;
      }

      // resolveAthanSource: tries cache → CDN download → bundled fallback
      const source = await resolveAthanSource(key);
      const player = createAudioPlayer(source);
      player.volume = 1.0;
      // Auto-dismiss when the Athan finishes
      player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) void dismissRef.current();
      });
      player.play();
      soundRef.current = player;
    } catch (err) {
      console.warn('[useAthan] audio playback failed', err);
    }
  }

  async function stopAthan() {
    if (!soundRef.current) return;
    try {
      soundRef.current.pause();
      soundRef.current.remove();
    } catch {}
    soundRef.current = null;
  }

  // ── Dismiss ───────────────────────────────────────────────────────────────

  const dismissAthan = useCallback(async () => {
    await stopAthan();
    setAthanState({ isVisible: false, prayer: null, soundKey: 'makkah' });
  }, []);

  dismissRef.current = dismissAthan;

  // ── Permission + channel setup ────────────────────────────────────────────

  const initNotifications = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') return false;
    const { status: existing } = await Notifications.getPermissionsAsync();
    let granted = existing === 'granted';

    if (!granted) {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: false,
          allowSound: true,
          allowCriticalAlerts: true,
        },
      });
      granted = status === 'granted';
    }

    setPermissionGranted(granted);
    if (!granted) return false;

    try {
      await setupNotificationChannels();
      await Notifications.setNotificationCategoryAsync(ATHAN_CATEGORY_ID, [
        { identifier: 'DISMISS', buttonTitle: 'تم', options: { isDestructive: false, isAuthenticationRequired: false } },
        { identifier: 'SNOOZE_5', buttonTitle: 'تذكيرني', options: { isDestructive: false, isAuthenticationRequired: false } },
      ]);
    } catch (e) {
      // Channel/category setup must never crash startup with an unhandled rejection
      console.warn('[Athan] notification setup failed', e);
    }

    return true;
  }, []);

  // ── Schedule 7 days of notifications ─────────────────────────────────────

  const scheduleAthanNotifications = useCallback(async () => {
    if (Platform.OS === 'web') return;
    const { latitude, longitude, calculationMethod, madhab } = onboarding as {
      latitude?: number;
      longitude?: number;
      calculationMethod?: string;
      madhab?: Madhab;
    };

    if (!latitude || !longitude || !calculationMethod || !madhab) return;
    if (!permissionGranted) return;

    await scheduleAllNotifications(
      latitude,
      longitude,
      calculationMethod as CalculationMethodKey,
      madhab,
      {
        masterAthanEnabled:    settings.masterAthanEnabled,
        prayerAthanEnabled:    settings.prayerAthanEnabled,
        athanSoundId:          settings.athanSoundId,
        fajrSoundId:           settings.fajrSoundId,
        silentModeOverride:    settings.silentModeOverride,
        prayerReminderMinutes: settings.prayerReminderMinutes,
        iqamaOffsets:          settings.iqamaOffsets,
        manualOffsets:         settings.manualOffsets,
      },
      {
        adhkarMorningEnabled:   settings.adhkarMorningEnabled,
        adhkarMorningTime:      settings.adhkarMorningTime,
        adhkarEveningEnabled:   settings.adhkarEveningEnabled,
        adhkarEveningTime:      settings.adhkarEveningTime,
        dailyVerseEnabled:      settings.dailyVerseEnabled,
        dailyVerseTime:         settings.dailyVerseTime,
        readingReminderEnabled: settings.readingReminderEnabled,
        readingReminderTime:    settings.readingReminderTime,
      },
    );
  }, [onboarding, permissionGranted, settings]);

  // ── Pre-warm audio cache on startup ──────────────────────────────────────

  useEffect(() => {
    // Fire-and-forget: ensures bundled fallback is ready and CDN cache is hot
    void prefetchAthan(settings.athanSoundId);
    void prefetchAthan(settings.fajrSoundId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Cold-start handler ────────────────────────────────────────────────────

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      const ageMs = Date.now() - response.notification.date * 1_000;
      if (ageMs > 25_000) return;

      const data = response.notification.request.content.data as Partial<AthanNotificationData>;
      if (data?.type !== 'athan' || !data.prayer) return;

      const soundKey  = (data.soundId ?? 'makkah') as SoundKey;
      const validKey: SoundKey = ATHAN_RECITERS.some((r) => r.id === soundKey) ? soundKey : 'makkah';
      setAthanState({ isVisible: true, prayer: data.prayer, soundKey: validKey });
      void playAthan(validKey);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Foreground notification listener ─────────────────────────────────────

  useEffect(() => {
    if (Platform.OS === 'web') return;
    Notifications.setNotificationHandler({
      handleNotification: async (notification): Promise<Notifications.NotificationBehavior> => {
        const data = notification.request.content.data as { type?: string };
        if (data?.type === 'athan' && appStateRef.current === 'active') {
          return { shouldShowAlert: false, shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: false, shouldShowList: false };
        }
        return { shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true };
      },
    });

    const receivedSub = Notifications.addNotificationReceivedListener(async (notification) => {
      if (appStateRef.current !== 'active') return;
      const data = notification.request.content.data as Partial<AthanNotificationData>;
      if (data?.type !== 'athan' || !data.prayer) return;

      const soundKey  = (data.soundId ?? 'makkah') as SoundKey;
      const validKey: SoundKey = ATHAN_RECITERS.some((r) => r.id === soundKey) ? soundKey : 'makkah';
      setAthanState({ isVisible: true, prayer: data.prayer, soundKey: validKey });
      await playAthan(validKey);
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const data = response.notification.request.content.data as Partial<AthanNotificationData>;
      if (data?.type !== 'athan') return;

      if (response.actionIdentifier === ATHAN_ACTION_SNOOZE) {
        const snoozeTime = new Date(Date.now() + 5 * 60_000);
        const prayer     = (data.prayer ?? 'fajr') as PrayerName;
        const soundId    = data.soundId ?? 'makkah';

        await Notifications.scheduleNotificationAsync({
          identifier: `snooze_${prayer}_${Date.now()}`,
          content: {
            title: PRAYER_LABELS[prayer],
            body: `${formatTime(snoozeTime)} — تذكير`,
            sound: `${soundId}.m4a`,
            data: { ...data, type: 'athan' } as unknown as Record<string, unknown>,
            categoryIdentifier: ATHAN_CATEGORY_ID,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: snoozeTime,
            channelId: ATHAN_CHANNEL_ID,
          },
        });
      }

      if (
        response.actionIdentifier === ATHAN_ACTION_DISMISS ||
        response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
      ) {
        await dismissAthan();
      }
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [dismissAthan]);

  // ── Re-schedule when app comes to foreground ─────────────────────────────

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      appStateRef.current = nextState;
      if (nextState === 'active') void scheduleAthanNotifications();
    });
    return () => sub.remove();
  }, [scheduleAthanNotifications]);

  // ── Cleanup audio on unmount ──────────────────────────────────────────────

  useEffect(() => { return () => { void stopAthan(); }; }, []);

  return { athanState, dismissAthan, initNotifications, scheduleAthanNotifications, permissionGranted };
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatTime(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
