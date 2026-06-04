import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

export const saveSession = mutation({
  args: {
    dhikrText: v.string(),
    count: v.number(),
    target: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    return ctx.db.insert('tasbihSessions', {
      userId: user._id,
      dhikrText: args.dhikrText,
      count: args.count,
      target: args.target,
      completedAt: Date.now(),
    });
  },
});

export const getSessions = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    const q = ctx.db
      .query('tasbihSessions')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .order('desc');

    return args.limit ? q.take(args.limit) : q.take(100);
  },
});
