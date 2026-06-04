import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const prayerName = () =>
  v.union(
    v.literal('fajr'),
    v.literal('dhuhr'),
    v.literal('asr'),
    v.literal('maghrib'),
    v.literal('isha'),
  );

const perPrayerNumber = () =>
  v.object({
    fajr: v.number(),
    dhuhr: v.number(),
    asr: v.number(),
    maghrib: v.number(),
    isha: v.number(),
  });

export default defineSchema({
  users: defineTable({
    // Canonical identity key — Clerk JWT `tokenIdentifier` (issuer + subject).
    tokenIdentifier: v.string(),
    // Clerk user id (identity.subject) kept for reference / support lookups.
    clerkId: v.optional(v.string()),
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
    createdAt: v.number(),
  }).index('by_token', ['tokenIdentifier']),

  prayerLogs: defineTable({
    userId: v.id('users'),
    date: v.string(),
    prayer: prayerName(),
    status: v.union(
      v.literal('on_time'),
      v.literal('late'),
      v.literal('missed'),
      v.literal('congregation'),
    ),
    loggedAt: v.number(),
  })
    .index('by_user_date', ['userId', 'date'])
    .index('by_user_date_prayer', ['userId', 'date', 'prayer'])
    .index('by_user', ['userId']),

  quranBookmarks: defineTable({
    userId: v.id('users'),
    surahNumber: v.number(),
    ayahNumber: v.number(),
    pageNumber: v.number(),
    note: v.optional(v.string()),
    highlightColor: v.optional(v.string()),
    createdAt: v.number(),
  }).index('by_user', ['userId']),

  quranProgress: defineTable({
    userId: v.id('users'),
    surahNumber: v.number(),
    ayahNumber: v.number(),
    pageNumber: v.number(),
    updatedAt: v.number(),
  }).index('by_user', ['userId']),

  readingGoals: defineTable({
    userId: v.id('users'),
    dailyTarget: v.number(),
    pagesReadToday: v.number(),
    lastReadDate: v.string(),
    streak: v.number(),
    totalPagesRead: v.number(),
  }).index('by_user', ['userId']),

  fastingLogs: defineTable({
    userId: v.id('users'),
    date: v.string(),
    type: v.union(
      v.literal('ramadan'),
      v.literal('voluntary'),
      v.literal('qada'),
    ),
    completed: v.boolean(),
  })
    .index('by_user_date', ['userId', 'date'])
    .index('by_user', ['userId']),

  tasbihSessions: defineTable({
    userId: v.id('users'),
    dhikrText: v.string(),
    count: v.number(),
    target: v.number(),
    completedAt: v.number(),
  }).index('by_user', ['userId']),

  eventReminders: defineTable({
    userId:              v.id('users'),
    eventKey:            v.string(),
    enabled:             v.boolean(),
    daysBeforeReminder:  v.number(), // 0 = day of, 1 = day before, etc.
  })
    .index('by_user',       ['userId'])
    .index('by_user_event', ['userId', 'eventKey']),

  userSettings: defineTable({
    userId: v.id('users'),
    notifications: v.object({
      fajr: v.object({ enabled: v.boolean(), reminderMinutes: v.number() }),
      dhuhr: v.object({ enabled: v.boolean(), reminderMinutes: v.number() }),
      asr: v.object({ enabled: v.boolean(), reminderMinutes: v.number() }),
      maghrib: v.object({ enabled: v.boolean(), reminderMinutes: v.number() }),
      isha: v.object({ enabled: v.boolean(), reminderMinutes: v.number() }),
    }),
    athanEnabled: v.boolean(),
    athanSoundId: v.string(),
    iqamaOffsets: perPrayerNumber(),
    // Extended settings
    fajrSoundId:           v.optional(v.string()),
    silentModeOverride:    v.optional(v.boolean()),
    showSunrise:           v.optional(v.boolean()),
    manualOffsets:         v.optional(perPrayerNumber()),
    timeFormat:            v.optional(v.union(v.literal('12h'), v.literal('24h'))),
    arabicFontSize:        v.optional(v.number()),
    adhkarMorningEnabled:  v.optional(v.boolean()),
    adhkarMorningTime:     v.optional(v.string()),
    adhkarEveningEnabled:  v.optional(v.boolean()),
    adhkarEveningTime:     v.optional(v.string()),
    dailyVerseEnabled:     v.optional(v.boolean()),
    dailyVerseTime:        v.optional(v.string()),
    readingReminderEnabled: v.optional(v.boolean()),
    readingReminderTime:   v.optional(v.string()),
  }).index('by_user', ['userId']),
});
