import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

export const addBookmark = mutation({
  args: {
    surahNumber: v.number(),
    ayahNumber: v.number(),
    pageNumber: v.number(),
    note: v.optional(v.string()),
    highlightColor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    // Prevent duplicate bookmarks for the same ayah
    const existing = await ctx.db
      .query('quranBookmarks')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .filter(q =>
        q.and(
          q.eq(q.field('surahNumber'), args.surahNumber),
          q.eq(q.field('ayahNumber'), args.ayahNumber),
        ),
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        note: args.note,
        highlightColor: args.highlightColor,
      });
      return existing._id;
    }

    return ctx.db.insert('quranBookmarks', {
      userId: user._id,
      surahNumber: args.surahNumber,
      ayahNumber: args.ayahNumber,
      pageNumber: args.pageNumber,
      note: args.note,
      highlightColor: args.highlightColor,
      createdAt: Date.now(),
    });
  },
});

export const removeBookmark = mutation({
  args: { bookmarkId: v.id('quranBookmarks') },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const bookmark = await ctx.db.get(args.bookmarkId);
    // Ownership check — never let a user delete someone else's bookmark.
    if (!bookmark || bookmark.userId !== user._id) {
      throw new Error('Bookmark not found');
    }

    await ctx.db.delete(args.bookmarkId);
  },
});

export const getBookmarks = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];

    return ctx.db
      .query('quranBookmarks')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .order('desc')
      .take(500);
  },
});
