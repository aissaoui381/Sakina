import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab as AdhanMadhab,
  Prayer,
  PrayerTimes as AdhanPrayerTimes,
  SunnahTimes,
} from 'adhan';

import type { CalculationMethodKey } from '@/constants/prayerMethods';
import type { Madhab } from '@/stores/useAppStore';
import { cacheGet, cacheSet } from './cache';

// ─── Types ────────────────────────────────────────────────────────────────────

export type PrayerName =
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'asr'
  | 'maghrib'
  | 'isha';

export interface PrayerTimesResult {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  /** Start of last third of the night (optimal Tahajjud window) */
  lastThirdOfNight: Date;
  /** Alias — same as lastThirdOfNight, shown as "Tahajjud" in UI */
  tahajjud: Date;
  date: string; // YYYY-MM-DD
}

export interface NextPrayerInfo {
  name: PrayerName;
  time: Date;
  minutesUntil: number;
  secondsUntil: number;
}

// ─── adhan-js helpers ─────────────────────────────────────────────────────────

function buildParams(method: CalculationMethodKey, madhab: Madhab, lat: number) {
  const params = (() => {
    switch (method) {
      case 'muslimWorldLeague': return CalculationMethod.MuslimWorldLeague();
      case 'isna':              return CalculationMethod.NorthAmerica();
      case 'egyptian':          return CalculationMethod.Egyptian();
      case 'ummAlQura':
      default:                  return CalculationMethod.UmmAlQura();
    }
  })();

  params.madhab = madhab === 'hanafi' ? AdhanMadhab.Hanafi : AdhanMadhab.Shafi;

  // High-latitude correction: above ~48° (Canada, UK, Scandinavia, northern EU)
  // Without this, Fajr/Isha angles never reach the sun and adhan returns NaN.
  if (Math.abs(lat) >= 48) {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }

  return params;
}

// Use LOCAL calendar date — never toISOString() which is UTC and shifts the date
// for UTC+ users near midnight (Algeria 11 PM = next UTC day).
function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ─── Cache ────────────────────────────────────────────────────────────────────

interface Serialised {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  lastThirdOfNight: string;
  date: string;
}

function cacheKey(
  lat: number,
  lng: number,
  method: CalculationMethodKey,
  madhab: Madhab,
  dateStr: string,
): string {
  // v2: local-date fix + high-latitude rule — busts old UTC-keyed cache entries
  return `pt2_${lat.toFixed(3)}_${lng.toFixed(3)}_${method}_${madhab}_${dateStr}`;
}

function deserialise(s: Serialised): PrayerTimesResult {
  const ltn = new Date(s.lastThirdOfNight);
  return {
    fajr:             new Date(s.fajr),
    sunrise:          new Date(s.sunrise),
    dhuhr:            new Date(s.dhuhr),
    asr:              new Date(s.asr),
    maghrib:          new Date(s.maghrib),
    isha:             new Date(s.isha),
    lastThirdOfNight: ltn,
    tahajjud:         ltn,
    date:             s.date,
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Calculate prayer times for a given date + location.
 * Results are cached in AsyncStorage by date — calling this twice for the
 * same inputs is free after the first call.
 */
export async function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  method: CalculationMethodKey,
  madhab: Madhab,
): Promise<PrayerTimesResult> {
  const dateStr = toDateStr(date);
  const key = cacheKey(lat, lng, method, madhab, dateStr);

  const cached = await cacheGet<Serialised>(key);
  if (cached) return deserialise(cached);

  const coords = new Coordinates(lat, lng);
  const params = buildParams(method, madhab, lat);

  // adhan works with plain JS Date — pass midnight of the requested day
  const adhanDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const pt = new AdhanPrayerTimes(coords, adhanDate, params);

  // Tomorrow's Fajr is needed to bound the night correctly
  const nextDay = new Date(adhanDate);
  nextDay.setDate(nextDay.getDate() + 1);
  const ptNext = new AdhanPrayerTimes(coords, nextDay, params);

  const sunnah = new SunnahTimes(pt);
  // SunnahTimes.lastThirdOfTheNight is between current Isha and next Fajr
  // If the built-in calc is off we fall back to manual: isha + 2/3 * (fajrTomorrow - isha)
  const nightDuration = ptNext.fajr.getTime() - pt.isha.getTime();
  const ltn = new Date(pt.isha.getTime() + (nightDuration * 2) / 3);
  const lastThirdOfNight =
    sunnah.lastThirdOfTheNight instanceof Date && !isNaN(sunnah.lastThirdOfTheNight.getTime())
      ? sunnah.lastThirdOfTheNight
      : ltn;

  const result: Serialised = {
    fajr:             pt.fajr.toISOString(),
    sunrise:          pt.sunrise.toISOString(),
    dhuhr:            pt.dhuhr.toISOString(),
    asr:              pt.asr.toISOString(),
    maghrib:          pt.maghrib.toISOString(),
    isha:             pt.isha.toISOString(),
    lastThirdOfNight: lastThirdOfNight.toISOString(),
    date:             dateStr,
  };

  // Cache forever — prayer times for a fixed date never change
  await cacheSet(key, result);

  return deserialise(result);
}

/**
 * Returns the next upcoming prayer and how far away it is.
 * Returns null only if all prayers have passed (hand the caller tomorrow's
 * times to handle the overnight Fajr case).
 */
export function getNextPrayer(
  times: PrayerTimesResult,
  now: Date = new Date(),
): NextPrayerInfo | null {
  const ordered: { name: PrayerName; time: Date }[] = [
    { name: 'fajr',    time: times.fajr },
    { name: 'sunrise', time: times.sunrise },
    { name: 'dhuhr',   time: times.dhuhr },
    { name: 'asr',     time: times.asr },
    { name: 'maghrib', time: times.maghrib },
    { name: 'isha',    time: times.isha },
  ];

  const upcoming = ordered.find((p) => p.time > now);
  if (!upcoming) return null;

  const msUntil = upcoming.time.getTime() - now.getTime();
  return {
    name:          upcoming.name,
    time:          upcoming.time,
    minutesUntil:  Math.floor(msUntil / 60_000),
    secondsUntil:  Math.floor(msUntil / 1_000),
  };
}

/**
 * Returns which prayer window is currently active, e.g. "asr" between
 * Asr and Maghrib time. Returns null before Fajr.
 */
export function getCurrentPrayer(
  times: PrayerTimesResult,
  now: Date = new Date(),
): PrayerName | null {
  const ordered: { name: PrayerName; time: Date }[] = [
    { name: 'fajr',    time: times.fajr },
    { name: 'sunrise', time: times.sunrise },
    { name: 'dhuhr',   time: times.dhuhr },
    { name: 'asr',     time: times.asr },
    { name: 'maghrib', time: times.maghrib },
    { name: 'isha',    time: times.isha },
  ];

  let current: PrayerName | null = null;
  for (const p of ordered) {
    if (p.time <= now) current = p.name;
    else break;
  }
  return current;
}

/**
 * Format a prayer time Date as "05:12" (24 h) or "5:12 AM" (12 h).
 */
export function getPrayerTimeFormatted(date: Date, use24h = true): string {
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  if (use24h) return `${String(h).padStart(2, '0')}:${m}`;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${period}`;
}

/**
 * Format seconds into a live countdown string.
 * < 1 h  → "MM:SS"
 * ≥ 1 h  → "H:MM:SS"
 */
export function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00';
  const h = Math.floor(totalSeconds / 3_600);
  const m = Math.floor((totalSeconds % 3_600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
