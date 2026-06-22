import { useCallback, useEffect, useRef, useState } from 'react';

import type { CalculationMethodKey } from '@/constants/prayerMethods';
import {
  calculatePrayerTimes,
  formatCountdown,
  getCurrentPrayer,
  getNextPrayer,
  getPrayerTimeFormatted,
  type NextPrayerInfo,
  type PrayerName,
  type PrayerTimesResult,
} from '@/lib/prayerTimes';
import { useAppStore, type Madhab } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UsePrayerTimesReturn {
  /** Today's complete set of prayer times, null while loading */
  today: PrayerTimesResult | null;
  /** Tomorrow's times — used for the overnight Fajr countdown display */
  tomorrow: PrayerTimesResult | null;
  /** Next upcoming prayer with live countdown data */
  nextPrayer: NextPrayerInfo | null;
  /** Live "MM:SS" or "H:MM:SS" countdown string — updates every second */
  countdown: string;
  /** Which prayer window is active right now, e.g. "asr" */
  currentPrayer: PrayerName | null;
  /** Helper: format any prayer time Date as "05:12" */
  formatTime: (date: Date) => string;
  loading: boolean;
  error: string | null;
  /** Manually trigger a recalculation (e.g. after location change) */
  refresh: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function applyManualOffsets(
  times: PrayerTimesResult,
  offsets: Record<PrayerName, number>,
): PrayerTimesResult {
  return {
    ...times,
    fajr:    new Date(times.fajr.getTime()    + (offsets.fajr    ?? 0) * 60_000),
    dhuhr:   new Date(times.dhuhr.getTime()   + (offsets.dhuhr   ?? 0) * 60_000),
    asr:     new Date(times.asr.getTime()     + (offsets.asr     ?? 0) * 60_000),
    maghrib: new Date(times.maghrib.getTime() + (offsets.maghrib ?? 0) * 60_000),
    isha:    new Date(times.isha.getTime()    + (offsets.isha    ?? 0) * 60_000),
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePrayerTimes(): UsePrayerTimesReturn {
  const onboarding    = useAppStore((s) => s.onboarding);
  const manualOffsets = useSettingsStore((s) => s.manualOffsets);
  const { latitude, longitude, calculationMethod, madhab } = onboarding;

  const [today, setToday] = useState<PrayerTimesResult | null>(null);
  const [tomorrow, setTomorrow] = useState<PrayerTimesResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Live state — updated every second by the interval
  const [nextPrayer, setNextPrayer] = useState<NextPrayerInfo | null>(null);
  const [countdown, setCountdown] = useState('');
  const [currentPrayer, setCurrentPrayer] = useState<PrayerName | null>(null);

  // Stable refs so the interval closure always has fresh times without
  // being re-created on every render
  const todayRef  = useRef<PrayerTimesResult | null>(null);
  const tomorrowRef = useRef<PrayerTimesResult | null>(null);
  todayRef.current    = today;
  tomorrowRef.current = tomorrow;

  // ── Calculation ─────────────────────────────────────────────────────────────

  const calculate = useCallback(async () => {
    if (latitude == null || longitude == null) {
      setLoading(false);
      return;
    }

    // MWL is the correct default for DZ/MA latitudes — UmmAlQura's fixed
    // 90-min Isha is Saudi-specific and wrong for North Africa.
    const methodKey  = (calculationMethod ?? 'muslimWorldLeague') as CalculationMethodKey;
    const madhabKey  = (madhab ?? 'hanafi') as Madhab;

    setLoading(true);
    setError(null);

    try {
      const now  = new Date();
      const next = new Date(now);
      next.setDate(now.getDate() + 1);

      const [todayTimes, tomorrowTimes] = await Promise.all([
        calculatePrayerTimes(now,  latitude, longitude, methodKey, madhabKey),
        calculatePrayerTimes(next, latitude, longitude, methodKey, madhabKey),
      ]);

      setToday(applyManualOffsets(todayTimes, manualOffsets));
      setTomorrow(applyManualOffsets(tomorrowTimes, manualOffsets));
    } catch (err) {
      setError('فشل حساب أوقات الصلاة. تحقق من موقعك.');
      console.error('[usePrayerTimes]', err);
    } finally {
      setLoading(false);
    }
  }, [latitude, longitude, calculationMethod, madhab, manualOffsets]);

  // Recalculate whenever location / method changes
  useEffect(() => { void calculate(); }, [calculate]);

  // Recalculate at midnight so today/tomorrow stay current
  useEffect(() => {
    const msUntilMidnight = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 5, 0); // 12:00:05 AM next day
      return midnight.getTime() - now.getTime();
    };

    const timeout = setTimeout(() => void calculate(), msUntilMidnight());
    return () => clearTimeout(timeout);
  }, [calculate]);

  // ── Live countdown ──────────────────────────────────────────────────────────

  useEffect(() => {
    function tick() {
      const t = todayRef.current;
      const tm = tomorrowRef.current;
      if (!t) return;

      const now = new Date();
      let next = getNextPrayer(t, now);

      // After Isha, show tomorrow's Fajr
      if (!next && tm) {
        const msUntil = tm.fajr.getTime() - now.getTime();
        next = {
          name:          'fajr',
          time:          tm.fajr,
          minutesUntil:  Math.floor(msUntil / 60_000),
          secondsUntil:  Math.floor(msUntil / 1_000),
        };
      }

      setNextPrayer(next);
      setCountdown(next ? formatCountdown(next.secondsUntil) : '');
      setCurrentPrayer(getCurrentPrayer(t, now));
    }

    tick(); // run immediately on mount / data change
    const id = setInterval(tick, 1_000);
    return () => clearInterval(id);
  }, [today, tomorrow]); // restarts the interval when times are (re)loaded

  // ── Helpers ─────────────────────────────────────────────────────────────────

  const formatTime = useCallback((date: Date) => getPrayerTimeFormatted(date), []);

  return {
    today,
    tomorrow,
    nextPrayer,
    countdown,
    currentPrayer,
    formatTime,
    loading,
    error,
    refresh: calculate,
  };
}
