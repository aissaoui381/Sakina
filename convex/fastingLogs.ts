import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

export const logFast = mutation({
  args: {
    date: v.string(),
    type: v.union(v.literal('ramadan'), v.literal('voluntary'), v.literal('qada')),
    completed: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const existing = await ctx.db
      .query('fastingLogs')
      .withIndex('by_user_date', q =>
        q.eq('userId', user._id).eq('date', args.date),
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        type: args.type,
        completed: args.completed,
      });
      return existing._id;
    }

    return ctx.db.insert('fastingLogs', {
      userId: user._id,
      date: args.date,
      type: args.type,
      completed: args.completed,
    });
  },
});

export const getFastingHistory = query({
  args: {
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    return ctx.db
      .query('fastingLogs')
      .withIndex('by_user_date', q =>
        q.eq('userId', user._id).gte('date', args.startDate),
      )
      .filter(q => q.lte(q.field('date'), args.endDate))
      .collect();
  },
});
