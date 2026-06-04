import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

/** The signed-in user's own row (null if signed out / not onboarded). */
export const getCurrentUserProfile = query({
  args: {},
  handler: async (ctx) => {
    return getCurrentUser(ctx);
  },
});

/**
 * Create the signed-in user's row (idempotent) and bootstrap default settings.
 * Identity is taken from the verified JWT — the client cannot spoof another user.
 */
export const upsertUser = mutation({
  args: {
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    country: v.string(),
    language: v.union(
      v.literal('ar-DZ'),
      v.literal('ar-MA'),
      v.literal('fr'),
      v.literal('en'),
    ),
    calculationMethod: v.string(),
    madhab: v.union(v.literal('hanafi'), v.literal('shafi')),
    city: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    theme: v.union(v.literal('dark'), v.literal('light')),
    athanSoundId: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error('Not authenticated');

    const existing = await ctx.db
      .query('users')
      .withIndex('by_token', (q) => q.eq('tokenIdentifier', identity.tokenIdentifier))
      .unique();

    if (existing) return existing._id;

    const userId = await ctx.db.insert('users', {
      tokenIdentifier: identity.tokenIdentifier,
      clerkId:         identity.subject,
      name:            args.name ?? identity.name,
      email:           args.email ?? identity.email,
      country:         args.country,
      language:        args.language,
      calculationMethod: args.calculationMethod,
      madhab:          args.madhab,
      city:            args.city,
      latitude:        args.latitude,
      longitude:       args.longitude,
      theme:           args.theme,
      athanSoundId:    args.athanSoundId,
      createdAt:       Date.now(),
    });

    // Bootstrap default settings alongside the user
    await ctx.db.insert('userSettings', {
      userId,
      notifications: {
        fajr: { enabled: true, reminderMinutes: 10 },
        dhuhr: { enabled: true, reminderMinutes: 0 },
        asr: { enabled: true, reminderMinutes: 0 },
        maghrib: { enabled: true, reminderMinutes: 0 },
        isha: { enabled: true, reminderMinutes: 0 },
      },
      athanEnabled: true,
      athanSoundId: args.athanSoundId,
      iqamaOffsets: {
        fajr: 20,
        dhuhr: 15,
        asr: 10,
        maghrib: 5,
        isha: 15,
      },
    });

    // Bootstrap an empty reading goal
    await ctx.db.insert('readingGoals', {
      userId,
      dailyTarget: 1,
      pagesReadToday: 0,
      lastReadDate: '',
      streak: 0,
      totalPagesRead: 0,
    });

    return userId;
  },
});

/** Update the signed-in user's own profile. */
export const updateProfile = mutation({
  args: {
    updates: v.object({
      name: v.optional(v.string()),
      country: v.optional(v.string()),
      language: v.optional(
        v.union(
          v.literal('ar-DZ'),
          v.literal('ar-MA'),
          v.literal('fr'),
          v.literal('en'),
        ),
      ),
      calculationMethod: v.optional(v.string()),
      madhab: v.optional(v.union(v.literal('hanafi'), v.literal('shafi'))),
      city: v.optional(v.string()),
      latitude: v.optional(v.number()),
      longitude: v.optional(v.number()),
      theme: v.optional(v.union(v.literal('dark'), v.literal('light'))),
      athanSoundId: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, args.updates);
  },
});
