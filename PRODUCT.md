# Product

## Register

product

## Users

Algerian and Moroccan Muslims aged 18–35, home country and diaspora (France, Belgium, Canada). Smartphone-native, high design standards from daily use of Instagram and TikTok. Frustrated by Muslim Pro ads and WeMuslim's outdated UI. Use the app multiple times a day — at Fajr (4am), during work breaks, at Maghrib. Often in low-light environments. Speak Darija (Algerian or Moroccan dialect) as their primary language but navigate French and MSA daily.

## Product Purpose

Sakina is a Muslim lifestyle app — prayer times, Quran, Qibla, Adhkar, habit tracker — built specifically for Algerian and Moroccan users. It exists because every existing Islamic app is either drowning in ads (Muslim Pro), visually stuck in 2016 (WeMuslim), or speaks formal Arabic that feels foreign to Darija speakers. Success means: opens at Fajr without blinding the user, plays Adhan without buffering, never shows an ad during prayer, speaks the user's actual dialect.

## Brand Personality

Trustworthy, warm, precise. Like a close friend who happens to know the prayer times perfectly.

Anti-generic: not the standard "Islamic green + crescent" aesthetic. Not corporate. Not formal. Feels like it was made by someone from Bab El Oued or Hay Mohammadi, not a Singapore startup.

## Anti-references

- Muslim Pro: ads everywhere, especially during Quran and prayer times. Data scandal. Cold, generic UI.
- WeMuslim: green-and-white 2016 Material Design. Feels like a utility, not a companion.
- Generic "Islamic app" aesthetic: gold arabesque borders, stock mosque photos, crescent-and-star icons. Tacky and impersonal.
- Any app that uses MSA Arabic when the user speaks Darija.

## Design Principles

1. **The Athan moment is sacred** — when prayer time arrives, nothing else exists. No chrome, no ads, no dialogs. Full screen, one button to stop, silence everything else.
2. **Offline first, always** — prayer times, Adhan, Qibla, and Adhkar must work with zero internet. Users in rural Algeria and during government shutdowns cannot be failed.
3. **Darija is not a translation, it's a personality** — UI copy should sound like a friend texting you, not a government announcement. "وقت الفجر دخل — صحّي 🤲" not "حان وقت صلاة الفجر".
4. **Dark by default** — most interactions happen at dawn or dusk. A white screen at Fajr is an assault. Dark is functional, not a trend.
5. **Speed over features** — cold launch under 1.5 seconds. Prayer times load instantly. No loading spinner where a cached value could live.

## Accessibility & Inclusion

- Arabic text rendered at minimum 16sp UI / 22sp Quran, never system default font
- RTL layout for all Arabic/Darija text
- High contrast dark mode as primary (not an option, the default)
- Large tap targets on prayer tracking (users tap half-asleep at Fajr)
- WCAG AA minimum contrast ratios
- Haptic feedback as primary feedback channel (Tasbih, prayer logging)

## Monetization Decision (decided 2026-06)

**Model: Freemium via RevenueCat — "Sakina+" (سكينة+)**

Free forever (never paywalled): prayer times, Athan, Qibla, full Quran reading,
Adhkar, Tasbih, tracker basics. Zero ads remains absolute.

Sakina+ premium tier:
- Monthly: €1.49 · Annual: €9.99 (positioned as "2 months free") · Lifetime: €24.99 one-time
- Features: multi-device cloud sync (Clerk+Convex, already built), exclusive Athan
  voices & reciter packs, premium themes (Ramadan gold, light mode), advanced
  tracker statistics & home widgets, offline tafsir packs.

Why RevenueCat:
- Free until $2.5k/month revenue — zero cost at launch scale
- First-class Expo/React Native SDK, no custom billing server
- Wraps Google Play Billing → carrier billing works in Algeria (Djezzy/Mobilis/Ooredoo)
- One dashboard for Play + App Store; webhooks into Convex later for entitlements

Regional strategy (from the market analysis):
- Algeria/Morocco home users: app is effectively free; lifetime IAP via carrier
  billing for those who want it; Sadaqah-framed support button.
- Diaspora (France/Belgium/Canada): primary subscription market — annual plan
  is the hero offer.
