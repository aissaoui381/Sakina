import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

const prayerName = v.union(
  v.literal('fajr'),
  v.literal('dhuhr'),
  v.literal('asr'),
  v.literal('maghrib'),
  v.literal('isha'),
);

const prayerStatus = v.union(
  v.literal('on_time'),
  v.literal('late'),
  v.literal('missed'),
  v.literal('congregation'),
);

export const logPrayer = mutation({
  args: {
    date: v.string(),
    prayer: prayerName,
    status: prayerStatus,
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const existing = await ctx.db
      .query('prayerLogs')
      .withIndex('by_user_date_prayer', q =>
        q.eq('userId', user._id).eq('date', args.date).eq('prayer', args.prayer),
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        loggedAt: Date.now(),
      });
      return existing._id;
    }

    return ctx.db.insert('prayerLogs', {
      userId: user._id,
      date: args.date,
      prayer: args.prayer,
      status: args.status,
      loggedAt: Date.now(),
    });
  },
});

export const getPrayerLogsForDate = query({
  args: { date: v.string() },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return {};

    const logs = await ctx.db
      .query('prayerLogs')
      .withIndex('by_user_date', q =>
        q.eq('userId', user._id).eq('date', args.date),
      )
      .collect();

    const result: Record<string, (typeof logs)[number] | undefined> = {};
    for (const log of logs) {
      result[log.prayer] = log;
    }
    return result;
  },
});

export const getStreak = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return 0;

    const startDate = (() => {
      const d = new Date();
      d.setDate(d.getDate() - 90);
      return d.toISOString().split('T')[0];
    })();

    const logs = await ctx.db
      .query('prayerLogs')
      .withIndex('by_user_date', (q) =>
        q.eq('userId', user._id).gte('date', startDate),
      )
      .collect();

    const byDate: Record<string, string[]> = {};
    for (const log of logs) {
      (byDate[log.date] ??= []).push(log.status);
    }

    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 90; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const statuses = byDate[dateStr] ?? [];
      const good = statuses.filter(
        (s) => s === 'on_time' || s === 'congregation',
      ).length;
      if (good >= 4) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }
    return streak;
  },
});

export const getMonthlyStats = query({
  args: { yearMonth: v.string() }, // "YYYY-MM"
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return { totalLogged: 0, onTimePercent: 0, congregationCount: 0 };

    const startDate = `${args.yearMonth}-01`;
    const endDate   = `${args.yearMonth}-31`;

    const logs = await ctx.db
      .query('prayerLogs')
      .withIndex('by_user_date', (q) =>
        q.eq('userId', user._id).gte('date', startDate),
      )
      .filter((q) => q.lte(q.field('date'), endDate))
      .collect();

    const total       = logs.length;
    const onTimeCount = logs.filter(
      (l) => l.status === 'on_time' || l.status === 'congregation',
    ).length;
    const congregation = logs.filter((l) => l.status === 'congregation').length;

    return {
      totalLogged:      total,
      onTimePercent:    total > 0 ? Math.round((onTimeCount / total) * 100) : 0,
      congregationCount: congregation,
    };
  },
});

export const getWeeklyStats = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);

    const today = new Date();
    const dates: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    if (!user) {
      return dates.map((date) => ({ date, prayers: {}, completedCount: 0, total: 0 }));
    }

    const sevenDaysAgo = dates[0];

    const logs = await ctx.db
      .query('prayerLogs')
      .withIndex('by_user_date', q =>
        q.eq('userId', user._id).gte('date', sevenDaysAgo),
      )
      .collect();

    return dates.map(date => {
      const dayLogs = logs.filter(l => l.date === date);
      const byPrayer: Record<string, string> = {};
      for (const log of dayLogs) {
        byPrayer[log.prayer] = log.status;
      }
      return {
        date,
        prayers: byPrayer,
        completedCount: dayLogs.filter(
          l => l.status === 'on_time' || l.status === 'congregation',
        ).length,
        total: dayLogs.length,
      };
    });
  },
});
