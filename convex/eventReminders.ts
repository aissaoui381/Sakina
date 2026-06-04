import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { getCurrentUser, requireUser } from './lib/auth';

export const getReminders = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return {};

    const rows = await ctx.db
      .query('eventReminders')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .collect();

    const map: Record<string, { enabled: boolean; daysBeforeReminder: number }> = {};
    for (const row of rows) {
      map[row.eventKey] = {
        enabled:            row.enabled,
        daysBeforeReminder: row.daysBeforeReminder,
      };
    }
    return map;
  },
});

export const toggleReminder = mutation({
  args: {
    eventKey:           v.string(),
    enabled:            v.boolean(),
    daysBeforeReminder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const existing = await ctx.db
      .query('eventReminders')
      .withIndex('by_user_event', (q) =>
        q.eq('userId', user._id).eq('eventKey', args.eventKey),
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        enabled:            args.enabled,
        daysBeforeReminder: args.daysBeforeReminder ?? existing.daysBeforeReminder,
      });
      return existing._id;
    }

    return ctx.db.insert('eventReminders', {
      userId:             user._id,
      eventKey:           args.eventKey,
      enabled:            args.enabled,
      daysBeforeReminder: args.daysBeforeReminder ?? 1,
    });
  },
});
