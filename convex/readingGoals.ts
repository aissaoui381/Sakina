import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

export const getGoal = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    return ctx.db
      .query('readingGoals')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .first();
  },
});

export const updateGoal = mutation({
  args: { dailyTarget: v.number() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const existing = await ctx.db
      .query('readingGoals')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { dailyTarget: args.dailyTarget });
      return existing._id;
    }

    return ctx.db.insert('readingGoals', {
      userId: user._id,
      dailyTarget: args.dailyTarget,
      pagesReadToday: 0,
      lastReadDate: '',
      streak: 0,
      totalPagesRead: 0,
    });
  },
});

export const incrementPages = mutation({
  args: {
    pagesRead: v.number(),
    date: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const goal = await ctx.db
      .query('readingGoals')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .first();

    if (!goal) {
      await ctx.db.insert('readingGoals', {
        userId: user._id,
        dailyTarget: 1,
        pagesReadToday: args.pagesRead,
        lastReadDate: args.date,
        streak: 1,
        totalPagesRead: args.pagesRead,
      });
      return;
    }

    const isNewDay = goal.lastReadDate !== args.date;
    let newStreak = goal.streak;
    let newPagesReadToday = goal.pagesReadToday + args.pagesRead;

    if (isNewDay) {
      newPagesReadToday = args.pagesRead;

      if (goal.lastReadDate) {
        const last = new Date(goal.lastReadDate);
        const current = new Date(args.date);
        const diffDays = Math.round(
          (current.getTime() - last.getTime()) / 86_400_000,
        );
        newStreak = diffDays === 1 ? goal.streak + 1 : 1;
      } else {
        newStreak = 1;
      }
    }

    await ctx.db.patch(goal._id, {
      pagesReadToday: newPagesReadToday,
      lastReadDate: args.date,
      streak: newStreak,
      totalPagesRead: goal.totalPagesRead + args.pagesRead,
    });
  },
});
