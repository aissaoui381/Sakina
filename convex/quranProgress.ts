import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

export const updateProgress = mutation({
  args: {
    surahNumber: v.number(),
    ayahNumber: v.number(),
    pageNumber: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const existing = await ctx.db
      .query('quranProgress')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        surahNumber: args.surahNumber,
        ayahNumber: args.ayahNumber,
        pageNumber: args.pageNumber,
        updatedAt: Date.now(),
      });
      return existing._id;
    }

    return ctx.db.insert('quranProgress', {
      userId: user._id,
      surahNumber: args.surahNumber,
      ayahNumber: args.ayahNumber,
      pageNumber: args.pageNumber,
      updatedAt: Date.now(),
    });
  },
});

export const getProgress = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    return ctx.db
      .query('quranProgress')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .first();
  },
});
