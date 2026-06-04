import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

const notificationConfig = v.object({ enabled: v.boolean(), reminderMinutes: v.number() });
const perPrayerNumber = v.object({
  fajr: v.number(),
  dhuhr: v.number(),
  asr: v.number(),
  maghrib: v.number(),
  isha: v.number(),
});

export const getSettings = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;

    return ctx.db
      .query('userSettings')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .first();
  },
});

export const updateSettings = mutation({
  args: {
    updates: v.object({
      notifications: v.optional(
        v.object({
          fajr:    notificationConfig,
          dhuhr:   notificationConfig,
          asr:     notificationConfig,
          maghrib: notificationConfig,
          isha:    notificationConfig,
        }),
      ),
      athanEnabled:           v.optional(v.boolean()),
      athanSoundId:           v.optional(v.string()),
      iqamaOffsets:           v.optional(perPrayerNumber),
      fajrSoundId:            v.optional(v.string()),
      silentModeOverride:     v.optional(v.boolean()),
      showSunrise:            v.optional(v.boolean()),
      manualOffsets:          v.optional(perPrayerNumber),
      timeFormat:             v.optional(v.union(v.literal('12h'), v.literal('24h'))),
      arabicFontSize:         v.optional(v.number()),
      adhkarMorningEnabled:   v.optional(v.boolean()),
      adhkarMorningTime:      v.optional(v.string()),
      adhkarEveningEnabled:   v.optional(v.boolean()),
      adhkarEveningTime:      v.optional(v.string()),
      dailyVerseEnabled:      v.optional(v.boolean()),
      dailyVerseTime:         v.optional(v.string()),
      readingReminderEnabled: v.optional(v.boolean()),
      readingReminderTime:    v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const settings = await ctx.db
      .query('userSettings')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .first();

    if (!settings) throw new Error('User settings not found');

    await ctx.db.patch(settings._id, args.updates);
  },
});
