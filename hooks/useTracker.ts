import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import {
  useConvexAuth,
  useMutation as useConvexMutation,
  useQuery as useConvexQuery,
} from 'convex/react';
import { useCallback, useMemo, useState } from 'react';

import { api } from '../convex/_generated/api';

// ─── Types ────────────────────────────────────────────────────────────────────

export type PrayerName   = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerStatus = 'on_time' | 'late' | 'missed' | 'congregation';
export type FastingType  = 'voluntary' | 'ramadan' | 'qada';

export interface DayData {
  date:     string;
  dayLabel: string;
  logs:     Partial<Record<PrayerName, PrayerStatus>>;
}

export interface ReadingGoal {
  dailyTarget:    number;
  pagesReadToday: number;
  lastReadDate:   string;
  streak:         number;
  totalPagesRead: number;
}

export interface MonthlyStats {
  onTimePercent:    number;
  congregationCount: number;
  totalLogged:      number;
}

export interface TrackerData {
  loading:        boolean;
  todayLogs:      Partial<Record<PrayerName, PrayerStatus>>;
  weeklyData:     DayData[];
  streak:         number;
  longestStreak:  number;
  monthlyStats:   MonthlyStats;
  readingGoal:    ReadingGoal | null;
  fastingToday:   boolean;
  fastingMonth:   Record<string, boolean>;
  logPrayer:      (prayer: PrayerName, status: PrayerStatus) => Promise<void>;
  toggleFasting:  () => Promise<void>;
  updateGoal:     (dailyTarget: number) => Promise<void>;
  addPages:       (pages: number) => Promise<void>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const DAY_LABELS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س']; // Sun–Sat

function isoDate(daysAgo = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0]!;
}

function getDayLabel(dateStr: string): string {
  return DAY_LABELS[new Date(`${dateStr}T00:00:00`).getDay()] ?? '';
}

function currentYearMonth(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
}

function monthDateRange(): { start: string; end: string } {
  const n = new Date();
  const y = n.getFullYear();
  const m = n.getMonth();
  const start = `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const end   = `${y}-${String(m + 1).padStart(2, '0')}-${new Date(y, m + 1, 0).getDate()}`;
  return { start, end };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useTracker(): TrackerData {
  // Identity is derived server-side from the Clerk JWT; the client only needs to
  // know whether a verified session exists to decide local-only vs. Convex sync.
  const { isAuthenticated } = useConvexAuth();

  // ── Local state (AsyncStorage fallback) ───────────────────────────────────
  const [localLoading,     setLocalLoading]     = useState(true);
  const [localTodayLogs,   setLocalTodayLogs]   = useState<Partial<Record<PrayerName, PrayerStatus>>>({});
  const [localWeeklyData,  setLocalWeeklyData]  = useState<DayData[]>([]);
  const [localStreak,      setLocalStreak]      = useState(0);
  const [longestStreak,    setLongestStreak]    = useState(0);
  const [localGoal,        setLocalGoal]        = useState<ReadingGoal | null>(null);
  const [localFastingToday, setLocalFastingToday] = useState(false);
  const [localFastingMonth, setLocalFastingMonth] = useState<Record<string, boolean>>({});

  // ── Convex queries (skipped when not authenticated) ───────────────────────
  const convexWeekly  = useConvexQuery(
    api.prayerLogs.getWeeklyStats,
    isAuthenticated ? {} : 'skip',
  );
  const convexStreak  = useConvexQuery(
    api.prayerLogs.getStreak,
    isAuthenticated ? {} : 'skip',
  );
  const convexMonthly = useConvexQuery(
    api.prayerLogs.getMonthlyStats,
    isAuthenticated ? { yearMonth: currentYearMonth() } : 'skip',
  );
  const convexGoal    = useConvexQuery(
    api.readingGoals.getGoal,
    isAuthenticated ? {} : 'skip',
  );
  const { start: monthStart, end: monthEnd } = monthDateRange();
  const convexFasting = useConvexQuery(
    api.fastingLogs.getFastingHistory,
    isAuthenticated ? { startDate: monthStart, endDate: monthEnd } : 'skip',
  );

  // ── Convex mutations ──────────────────────────────────────────────────────
  const convexLogPrayer        = useConvexMutation(api.prayerLogs.logPrayer);
  const convexLogFast          = useConvexMutation(api.fastingLogs.logFast);
  const convexUpdateGoal       = useConvexMutation(api.readingGoals.updateGoal);
  const convexIncrementPages   = useConvexMutation(api.readingGoals.incrementPages);

  // ── AsyncStorage loader (used when not authenticated) ─────────────────────
  const loadLocal = useCallback(async () => {
    setLocalLoading(true);
    try {
      const todayStr   = isoDate(0);
      const weekDates  = Array.from({ length: 7 }, (_, i) => isoDate(6 - i));
      const weekKeys   = weekDates.map((d) => `prayer_log_${d}`);
      const streakDates = Array.from({ length: 90 }, (_, i) => isoDate(i));
      const streakKeys = streakDates.map((d) => `prayer_log_${d}`);
      const n          = new Date();
      const y          = n.getFullYear();
      const mp         = String(n.getMonth() + 1).padStart(2, '0');
      const dim        = new Date(y, n.getMonth() + 1, 0).getDate();
      const fastKeys   = Array.from({ length: dim }, (_, i) =>
        `fasting_${y}-${mp}-${String(i + 1).padStart(2, '0')}`,
      );

      const [weekPairs, streakPairs, fastPairs, fastTodayRaw, goalRaw, recordRaw] =
        await Promise.all([
          AsyncStorage.multiGet(weekKeys),
          AsyncStorage.multiGet(streakKeys),
          AsyncStorage.multiGet(fastKeys),
          AsyncStorage.getItem(`fasting_${todayStr}`),
          AsyncStorage.getItem('quran_reading_goal_v1'),
          AsyncStorage.getItem('streak_record_v1'),
        ]);

      const week: DayData[] = weekPairs.map(([, val], i) => ({
        date:     weekDates[i]!,
        dayLabel: getDayLabel(weekDates[i]!),
        logs:     val ? (JSON.parse(val) as Partial<Record<PrayerName, PrayerStatus>>) : {},
      }));
      setLocalWeeklyData(week);
      setLocalTodayLogs(week[week.length - 1]?.logs ?? {});

      let cur = 0;
      for (let i = 0; i < streakPairs.length; i++) {
        const val = streakPairs[i]![1];
        if (!val) { if (i === 0) continue; break; }
        const dayLogs = JSON.parse(val) as Record<string, string>;
        const good = Object.values(dayLogs).filter(
          (s) => s === 'on_time' || s === 'congregation',
        ).length;
        if (good >= 4) cur++;
        else if (i > 0) break;
      }
      setLocalStreak(cur);

      const prev   = recordRaw ? parseInt(recordRaw, 10) : 0;
      const newRec = Math.max(prev, cur);
      setLongestStreak(newRec);
      if (newRec > prev) await AsyncStorage.setItem('streak_record_v1', String(newRec));

      setLocalGoal(goalRaw ? (JSON.parse(goalRaw) as ReadingGoal) : null);
      setLocalFastingToday(
        fastTodayRaw
          ? (JSON.parse(fastTodayRaw) as { completed: boolean }).completed
          : false,
      );

      const monthMap: Record<string, boolean> = {};
      fastPairs.forEach(([key, val]) => {
        if (val) monthMap[key.replace('fasting_', '')] =
          (JSON.parse(val) as { completed: boolean }).completed;
      });
      setLocalFastingMonth(monthMap);
    } finally {
      setLocalLoading(false);
    }
  }, []);

  // Refresh local data on focus when not using Convex
  useFocusEffect(useCallback(() => {
    if (!isAuthenticated) void loadLocal();
    else         setLocalLoading(false);
  }, [isAuthenticated, loadLocal]));

  // ── Derive final values (Convex preferred, local fallback) ─────────────────

  const loading = isAuthenticated
    ? convexWeekly === undefined
    : localLoading;

  const weeklyData = useMemo<DayData[]>(() => {
    if (isAuthenticated && convexWeekly !== undefined) {
      return convexWeekly.map((d) => ({
        date:     d.date,
        dayLabel: getDayLabel(d.date),
        logs:     d.prayers as Partial<Record<PrayerName, PrayerStatus>>,
      }));
    }
    return localWeeklyData;
  }, [isAuthenticated, convexWeekly, localWeeklyData]);

  const todayStr   = isoDate(0);
  const todayLogs  = useMemo<Partial<Record<PrayerName, PrayerStatus>>>(() => {
    if (isAuthenticated && convexWeekly !== undefined) {
      const today = convexWeekly.find((d) => d.date === todayStr);
      return (today?.prayers ?? {}) as Partial<Record<PrayerName, PrayerStatus>>;
    }
    return localTodayLogs;
  }, [isAuthenticated, convexWeekly, todayStr, localTodayLogs]);

  const streak = isAuthenticated && convexStreak !== undefined ? convexStreak : localStreak;

  const monthlyStats = useMemo<MonthlyStats>(() => {
    if (isAuthenticated && convexMonthly !== undefined) return convexMonthly;
    // Compute from local weekly as fallback
    let total = 0, onTime = 0, congregation = 0;
    for (const d of localWeeklyData) {
      for (const s of Object.values(d.logs)) {
        if (!s) continue;
        total++;
        if (s === 'on_time') onTime++;
        if (s === 'congregation') { onTime++; congregation++; }
      }
    }
    return {
      totalLogged:       total,
      onTimePercent:     total > 0 ? Math.round((onTime / total) * 100) : 0,
      congregationCount: congregation,
    };
  }, [isAuthenticated, convexMonthly, localWeeklyData]);

  const readingGoal = useMemo<ReadingGoal | null>(() => {
    if (isAuthenticated && convexGoal !== undefined) {
      if (!convexGoal) return null;
      return {
        dailyTarget:    convexGoal.dailyTarget,
        pagesReadToday: convexGoal.pagesReadToday,
        lastReadDate:   convexGoal.lastReadDate,
        streak:         convexGoal.streak,
        totalPagesRead: convexGoal.totalPagesRead,
      };
    }
    return localGoal;
  }, [isAuthenticated, convexGoal, localGoal]);

  const fastingMonth = useMemo<Record<string, boolean>>(() => {
    if (isAuthenticated && convexFasting !== undefined) {
      const map: Record<string, boolean> = {};
      for (const f of convexFasting) map[f.date] = f.completed;
      return map;
    }
    return localFastingMonth;
  }, [isAuthenticated, convexFasting, localFastingMonth]);

  const fastingToday = fastingMonth[todayStr] ?? localFastingToday;

  // ── Mutations ─────────────────────────────────────────────────────────────

  const logPrayer = useCallback(async (prayer: PrayerName, status: PrayerStatus) => {
    const date = isoDate(0);

    // AsyncStorage write (offline support)
    const nextLogs = { ...todayLogs, [prayer]: status };
    setLocalTodayLogs(nextLogs);
    await AsyncStorage.setItem(`prayer_log_${date}`, JSON.stringify(nextLogs));
    setLocalWeeklyData((prev) =>
      prev.map((d) =>
        d.date === date ? { ...d, logs: { ...d.logs, [prayer]: status } } : d,
      ),
    );

    // Convex write (when authenticated)
    if (isAuthenticated) {
      await convexLogPrayer({ date, prayer, status });
    }
  }, [isAuthenticated, todayLogs, convexLogPrayer]);

  const toggleFasting = useCallback(async () => {
    const date = isoDate(0);
    const next = !fastingToday;
    const type: FastingType = 'voluntary';

    // AsyncStorage
    setLocalFastingToday(next);
    await AsyncStorage.setItem(`fasting_${date}`, JSON.stringify({ type, completed: next }));
    setLocalFastingMonth((prev) => ({ ...prev, [date]: next }));

    // Convex
    if (isAuthenticated) {
      await convexLogFast({ date, type, completed: next });
    }
  }, [isAuthenticated, fastingToday, convexLogFast]);

  const updateGoal = useCallback(async (dailyTarget: number) => {
    // AsyncStorage
    const base: ReadingGoal = localGoal ?? {
      dailyTarget, pagesReadToday: 0, lastReadDate: '', streak: 0, totalPagesRead: 0,
    };
    const updated = { ...base, dailyTarget };
    setLocalGoal(updated);
    await AsyncStorage.setItem('quran_reading_goal_v1', JSON.stringify(updated));

    // Convex
    if (isAuthenticated) {
      await convexUpdateGoal({ dailyTarget });
    }
  }, [isAuthenticated, localGoal, convexUpdateGoal]);

  const addPages = useCallback(async (pages: number) => {
    const date = isoDate(0);

    // AsyncStorage
    const base: ReadingGoal = localGoal ?? {
      dailyTarget: 1, pagesReadToday: 0, lastReadDate: '', streak: 0, totalPagesRead: 0,
    };
    const isNewDay  = base.lastReadDate !== date;
    const yesterday = isoDate(1);
    const newPages  = isNewDay ? pages : base.pagesReadToday + pages;
    const newStreak = isNewDay
      ? (base.lastReadDate === yesterday ? base.streak + 1 : 1)
      : base.streak;
    const updated: ReadingGoal = {
      ...base,
      pagesReadToday: newPages,
      lastReadDate:   date,
      streak:         newStreak,
      totalPagesRead: base.totalPagesRead + pages,
    };
    setLocalGoal(updated);
    await AsyncStorage.setItem('quran_reading_goal_v1', JSON.stringify(updated));

    // Convex
    if (isAuthenticated) {
      await convexIncrementPages({ pagesRead: pages, date });
    }
  }, [isAuthenticated, localGoal, convexIncrementPages]);

  return {
    loading,
    todayLogs,
    weeklyData,
    streak,
    longestStreak,
    monthlyStats,
    readingGoal,
    fastingToday,
    fastingMonth,
    logPrayer,
    toggleFasting,
    updateGoal,
    addPages,
  };
}

