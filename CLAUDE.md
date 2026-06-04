# Muslim App — Claude Code Instructions

## What This App Is
A Muslim lifestyle mobile app targeting Algerian and Moroccan users (diaspora + home).
Differentiated by: zero ads, Darija-first language, offline Athan, premium dark UI.
Direct competitor to Muslim Pro (too many ads) and WeMuslim (ugly UI).

Stack: React Native + Expo (SDK 52+) + Convex backend + TypeScript + NativeWind

---

## CRITICAL: Always Read First
Before writing any Convex code, read:
→ convex/_generated/ai/guidelines.md

This file overrides everything you know about Convex from training data.
Do not skip this step. Ever.

---

## Project Structure
/app → Expo Router screens (file-based routing)
/(tabs) → Main tab screens
/home → Home / Dashboard
/quran → Quran reader
/qibla → Qibla compass
/adhkar → Adhkar & Tasbih
/tracker → Prayer & habit tracker
/more → More hub + sub-screens
/onboarding → First-run flow
/_layout.tsx → Root layout

/components → Reusable UI components
/ui → Primitive components (Button, Card, Text, Icon)
/prayer → Prayer-specific components
/quran → Quran-specific components
/adhkar → Adhkar-specific components

/convex → ALL backend code lives here
/schema.ts → Database schema (source of truth)
/users.ts → User queries + mutations
/prayerLogs.ts → Prayer tracking
/quranProgress.ts → Reading progress, bookmarks
/fastingLogs.ts → Fasting tracker
/tasbihSessions.ts → Tasbih history
/_generated/ → Auto-generated (never edit)

/hooks → Custom React hooks
/usePrayerTimes.ts → Prayer time calculation + countdown
/useAthan.ts → Athan scheduling + playback
/useQuran.ts → Quran data fetching + caching
/useHijriDate.ts → Hijri date conversion
/useLocation.ts → Location permission + coords

/lib → Pure utility functions (no React)
/prayerCalculation.ts → adhan-js wrapper
/hijriConversion.ts → Hijri/Gregorian math
/qiblaCalculation.ts → Qibla bearing calculation
/notifications.ts → Expo notifications scheduler
/cache.ts → AsyncStorage helpers
/api/
/quran.ts → Quran.com API client
/everyayah.ts → Audio URL builder

/constants
/colors.ts → Design system colors
/fonts.ts → Font names
/strings/ → i18n strings
/ar-DZ.ts → Algerian Darija
/ar-MA.ts → Moroccan Darija
/ar.ts → Modern Standard Arabic
/fr.ts → French
/adhkarData.ts → All adhkar content (hardcoded)
/islamicDates.ts → Important Islamic dates
/prayerMethods.ts → Calculation method configs
/reciters.ts → Quran reciters list

/assets
/fonts/ → Amiri.ttf, KFGQPC-Hafs.ttf, Inter.ttf
/sounds/ → makkah.mp3, madinah.mp3, fajr.mp3, local-dz.mp3
/images/ → App icon, splash, illustrations

---
## Tech Stack Reference
| Purpose | Library | Notes |
|---|---|---|
| Framework | Expo SDK 52 + React Native | Use Expo managed workflow |
| Routing | Expo Router v3 | File-based, like Next.js |
| Backend | Convex | Real-time, offline-capable |
| Styling | NativeWind v4 | Tailwind for RN |
| Animation | React Native Reanimated v3 | All animations |
| Lists | @shopify/flash-list | Replace ALL FlatList usage |
| State | Zustand | Local UI state only |
| Storage | @react-native-async-storage | Caching API responses |
| Location | expo-location | GPS for prayer times + Qibla |
| Sensors | expo-sensors | Magnetometer for compass |
| Notifications | expo-notifications | Athan scheduling |
| Audio | expo-av | Athan playback |
| Haptics | expo-haptics | Tasbih, prayer log taps |
| i18n | i18next + react-i18next | Multi-language |
| Prayer math | adhan (npm: adhan) | Offline prayer calculation |
| Hijri dates | hijri-js | Offline Hijri conversion |
| SVG | react-native-svg | Qibla compass dial |
| Maps | react-native-maps | Qibla map view |
| Auth | Clerk (expo) | User accounts |
---
## Design System
### Colors (always use constants, never hardcode hex)
```typescript
// /constants/colors.ts
export const colors = {
  // Backgrounds
  bg: {
    primary: '#0A1628',      // Main screen background (deep navy)
    card: '#112240',          // Card background
    cardHover: '#1a3054',     // Card pressed state
    overlay: '#050D1A',       // Full-screen overlays (Athan)
  },
  // Brand
  teal: {
    DEFAULT: '#0F4C4C',
    light: '#1a6b6b',
    bright: '#20B2AA',        // Accent, CTAs, highlights
  },
  // Status
  prayer: {
    onTime: '#4CAF50',        // Green — prayed on time
    late: '#FFA726',          // Amber — prayed late
    missed: '#EF5350',        // Red — missed
    future: '#37474F',        // Grey — not yet
    current: '#20B2AA',       // Teal — current/next prayer
  },
  // Text
  text: {
    primary: '#E8F4F4',       // Main text (near white, warm)
    secondary: '#8FAAB3',     // Secondary text
    arabic: '#F0E6D3',        // Arabic text (warm cream)
    muted: '#4A6670',         // Muted / placeholder
  },
  // Accents
  gold: '#C9A84C',            // Ramadan, achievements, special
  error: '#EF5350',
  success: '#4CAF50',
}
```

### Typography Rules
- Arabic UI text: `fontFamily: 'Amiri'`, minimum size 16
- Quran text: `fontFamily: 'KFGQPC-Hafs'`, minimum size 22
- Latin/French text: `fontFamily: 'Inter'`
- NEVER use system default font for Arabic
- Line height for Arabic: always 1.8x the font size
- Quran ayahs: text-align center on mobile

### Dark Mode
- Dark mode is DEFAULT and primary
- Design all screens dark first
- Light mode is secondary (users can switch in settings)
- Background gradient: from `#0A1628` to `#050D1A` (top to bottom, subtle)

### RTL Rules
- All Arabic/Darija UI: `writingDirection: 'rtl'`, `textAlign: 'right'`
- When user language is Arabic: flip flex directions (`row` → `row-reverse`)
- Use `I18nManager.isRTL` for conditional layout logic
- RTL affects: navigation drawer direction, back button side, icon placement
- Prayer time cards: always RTL (prayer names are Arabic even in French UI)

### Spacing Scale
- Use multiples of 4: 4, 8, 12, 16, 20, 24, 32, 40, 48
- Screen padding: 16 (horizontal), 20 (top below status bar)
- Card padding: 16
- Between sections: 24
- Between list items: 12

---

## Language System

### Language Keys
- `ar-DZ` — Algerian Darija (default for Algerian users)
- `ar-MA` — Moroccan Darija
- `ar` — Modern Standard Arabic (Fusha)
- `fr` — French

### How to Use i18n in Components
```typescript
import { useTranslation } from 'react-i18next'

const { t } = useTranslation()
// Always use t() for any user-visible string
// NEVER hardcode Arabic/French strings in components
<Text>{t('prayer.fajr')}</Text>
```

### Darija Tone Guidelines (for string files)
- Warm, conversational, not formal
- Use Algerian spelling for DZ, Moroccan spelling for MA
- Examples:
  - NOT: "حان وقت صلاة الفجر" (formal MSA)
  - YES DZ: "وقت الفجر دخل 🤲"
  - YES MA: "جا وقت الفجر 🤲"
- Notifications especially: sound like a friend reminding you, not a robot

---

## External APIs

### 1. Quran.com API (for Quran content)
- Base URL: `https://api.quran.com/api/v4`
- No API key needed for basic usage
- Rate limit: be respectful, cache aggressively
- Key endpoints:
  - `GET /chapters` — 114 surahs
  - `GET /verses/by_chapter/{id}?translations=131&fields=text_uthmani` — verses
  - `GET /resources/translations` — available translations
- Translation IDs: 131 (French Hamidullah), 20 (English Sahih Intl), 169 (Arabic tafsir)
- Cache strategy: cache in AsyncStorage with key `quran_chapter_{id}_{lang}`
- After first fetch, always serve from cache (Quran text never changes)

### 2. EveryAyah.com (for Quran audio)
- URL pattern: `https://everyayah.com/data/{reciter}/{surah3digit}{ayah3digit}.mp3`
- Example: `https://everyayah.com/data/Mishary_Rashid_Alafasy_128kbps/001001.mp3`
- Download to Expo FileSystem for offline use
- Key reciters in `constants/reciters.ts`

### 3. Prayer Times (NO external API)
- Use adhan-js library ONLY — 100% offline
- Never call Aladhan API or any prayer time API
- Prayer times must work without internet

### 4. Qibla (NO external API)
- Calculate bearing with trigonometry — offline only
- Kaaba coordinates: `{ lat: 21.4225, lng: 39.8262 }`

### 5. Hijri Dates (NO external API)
- Use hijri-js library — offline only

---

## Convex Rules

### Always Read Guidelines First
`convex/_generated/ai/guidelines.md`

### Schema is the Source of Truth
- All data shapes defined in `convex/schema.ts`
- Never create ad-hoc objects that don't match schema
- Use `Id<"tableName">` types for all document references

### Function Organization
- One file per domain: `users.ts`, `prayerLogs.ts`, etc.
- Queries: use `query` (cached, reactive)
- Mutations: use `mutation` (writes, not cached)
- Internal: use `internalMutation`/`internalQuery` for server-side only

### Loading States
- Every Convex query can return `undefined` (loading) or `null` (not found) or data
- Always handle all 3 states in UI
- Use skeleton components while loading, never blank screens

### Optimistic Updates
- For prayer log toggles: update UI immediately, sync to Convex in background
- Use `useMutation` with optimistic update helpers where UX needs it

---

## Offline Strategy

| Feature | Offline Method |
|---|---|
| Prayer times | adhan-js (pure JS) — always offline |
| Athan audio | Bundled in `/assets/sounds/` — always offline |
| Qibla direction | Math only — always offline |
| Adhkar content | Hardcoded in constants — always offline |
| Quran text | AsyncStorage cache after first load |
| Quran audio | Expo FileSystem download |
| Hijri calendar | hijri-js — always offline |
| Prayer logs | Convex (syncs when online, stores locally when offline) |
| User settings | AsyncStorage + Convex (dual write) |

Show offline banner (⚠️ غير متصل) at top when `NetInfo.isConnected === false`.
Do NOT disable features when offline — serve from cache.

---

## Notification Rules
- NEVER show ads in notifications. Ever.
- NEVER interrupt Athan playback with other notifications.

### Scheduling Logic (in `/lib/notifications.ts`)
- On app open: cancel old, schedule next 7 days of prayers
- Each prayer = 1 notification at prayer time
- Each pre-prayer reminder = separate notification with different ID
- Notification IDs: `athan_fajr_2024-01-15`, `reminder_dhuhr_2024-01-15`

### Athan Notification Content
- Title: prayer name in Arabic (based on user's language setting)
- Body: dialect-appropriate message (see Language Guidelines)
- Category: has "Dismiss" and "Snooze 5 min" action buttons
- Sound: use the user's selected Athan sound

---

## Performance Rules
- FlashList over FlatList — always, no exceptions
- `React.memo` on every list item component
- `useMemo` on expensive calculations (prayer times, Qibla bearing)
- `useCallback` on all event handlers passed as props
- No inline styles — use NativeWind classes or `StyleSheet.create`
- Images: always use `resizeMode="contain"`, provide width + height
- Reanimated: all animations must use worklets (`'worklet'` directive)
- Avoid re-renders: Zustand selectors must be granular (don't subscribe to whole store)

---

## File Naming Conventions
- Screens: `kebab-case.tsx` (Expo Router convention)
- Components: `PascalCase.tsx`
- Hooks: `useCamelCase.ts`
- Utilities: `camelCase.ts`
- Constants: `SCREAMING_SNAKE` for values, `camelCase` for the file
- Convex functions: `camelCase` (as they become the API)

---

## Component Rules

Every component must:
- Accept `style` prop (for NativeWind overrides)
- Have TypeScript props interface defined above the component
- Handle loading state if it fetches data
- Support RTL layout if it contains Arabic text

### Standard Card Component Pattern
```typescript
interface CardProps {
  children: React.ReactNode
  style?: ViewStyle
  onPress?: () => void
}

export function Card({ children, style, onPress }: CardProps) {
  // Use Pressable (not TouchableOpacity) for cards
  // bg-card from NativeWind = colors.bg.card
  // Rounded-2xl, padding-4
  // Shadow: shadowColor teal, shadowOpacity 0.2
}
```

### Arabic Text Component
```typescript
// Always use this for Arabic text, never raw <Text>
export function ArabicText({ children, size = 'md', style }) {
  // fontFamily: Amiri
  // writingDirection: 'rtl'
  // textAlign: 'right'
  // color: colors.text.arabic
  // lineHeight: size * 1.8
}

// For Quran text specifically:
export function QuranText({ children, size = 'xl' }) {
  // fontFamily: KFGQPC-Hafs
  // textAlign: 'center'
  // size minimum 22
}
```

---

## What NOT To Do
- ❌ Never use FlatList — always use FlashList
- ❌ Never hardcode color hex values in components — use colors constant
- ❌ Never call any external API for prayer times — use adhan-js
- ❌ Never show ads anywhere — ever
- ❌ Never use the default system font for Arabic
- ❌ Never break the Athan experience with popups, banners, or dialogs
- ❌ Never commit API keys or secrets
- ❌ Never write Convex queries without reading guidelines.md first
- ❌ Never use `any` type in TypeScript
- ❌ Never use TouchableOpacity — use Pressable instead
- ❌ Never skip loading states (no flash of empty content)
- ❌ Never create a new screen without RTL support considered
- ❌ Never cache Quran audio in memory — use Expo FileSystem
- ❌ Never schedule notifications without checking permission first

---

## Key Business Rules (Non-Negotiable)
- Athan plays on silent mode (configurable, default ON for all 5 prayers)
- No network required for core features (prayer times, Qibla, Athan, Adhkar)
- Fajr Athan has unique audio ("الصلاة خير من النوم")
- Zero ads anywhere in the app — ever, under any circumstance
- Prayer time accuracy over speed — double-check math, test edge cases
- Darija is a first-class language — not an afterthought translation

---

## Environment Variables
See `.env.local` for keys. Required:
- `EXPO_PUBLIC_CONVEX_URL` — Convex deployment URL
- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` — Clerk auth

Never expose secret keys in client code. Convex actions handle server-side secrets.

---

## Testing Checklist (run before marking any step done)
- [ ] Works in airplane mode (prayer times, Athan, Qibla, Adhkar)
- [ ] Arabic text renders with correct font
- [ ] RTL layout is correct when language = Arabic
- [ ] Dark mode looks correct on the screen
- [ ] Loading state shown while Convex data loads
- [ ] Empty state shown when no data
- [ ] Haptic feedback works
- [ ] No console errors or warnings
- [ ] TypeScript strict mode passes (no `any`, no red squiggles)

---

## Starter Files

### `.env.local`
```bash
# Convex
EXPO_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
# Clerk Auth
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
# Only needed in Convex dashboard env (not client):
# CLERK_SECRET_KEY=sk_test_your_key_here
```

### `tsconfig.json`
```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "paths": {
      "@/*": ["./*"],
      "@components/*": ["./components/*"],
      "@hooks/*": ["./hooks/*"],
      "@lib/*": ["./lib/*"],
      "@constants/*": ["./constants/*"],
      "@convex/*": ["./convex/*"]
    }
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.d.ts",
    "expo-env.d.ts"
  ]
}
```

### `app.config.ts`
```typescript
import { ExpoConfig, ConfigContext } from 'expo/config'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'MuslimApp',
  slug: 'muslim-app',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'muslimapp',
  userInterfaceStyle: 'dark',
  splash: {
    image: './assets/images/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#0A1628',
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.yourname.muslimapp',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'نحتاج لموقعك لحساب أوقات الصلاة والقبلة بدقة',
      NSLocationAlwaysUsageDescription:
        'نحتاج لموقعك لإرسال إشعارات أوقات الصلاة',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#0A1628',
    },
    package: 'com.yourname.muslimapp',
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'RECEIVE_BOOT_COMPLETED',
      'VIBRATE',
      'SCHEDULE_EXACT_ALARM',
    ],
  },
  plugins: [
    'expo-router',
    'expo-notifications',
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'نحتاج لموقعك لحساب أوقات الصلاة والقبلة',
      },
    ],
    [
      'expo-av',
      {
        microphonePermission: false,
      },
    ],
  ],
  extra: {
    eas: {
      projectId: 'your-eas-project-id',
    },
  },
})
```

### `convex/schema.ts` (starter)
```typescript
import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  // Paste the full schema from Step 2 prompt here
  // This file is the source of truth for all data
})
```

### `constants/colors.ts`
```typescript
export const colors = {
  bg: {
    primary: '#0A1628',
    card: '#112240',
    cardHover: '#1a3054',
    overlay: '#050D1A',
    input: '#0D1B2E',
  },
  teal: {
    DEFAULT: '#0F4C4C',
    light: '#1a6b6b',
    bright: '#20B2AA',
    muted: '#0F4C4C55',
  },
  prayer: {
    onTime: '#4CAF50',
    late: '#FFA726',
    missed: '#EF5350',
    future: '#37474F',
    current: '#20B2AA',
  },
  text: {
    primary: '#E8F4F4',
    secondary: '#8FAAB3',
    arabic: '#F0E6D3',
    muted: '#4A6670',
  },
  gold: '#C9A84C',
  white: '#FFFFFF',
  error: '#EF5350',
  success: '#4CAF50',
  warning: '#FFA726',
  border: '#1a3054',
  transparent: 'transparent',
} as const

export type ColorKey = keyof typeof colors
```

### `constants/strings/ar-DZ.ts` (starter)
```typescript
export const arDZ = {
  prayer: {
    fajr: 'الفجر',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
    sunrise: 'الشروق',
  },
  notifications: {
    fajr: 'وقت الفجر دخل — صحّي 🌙',
    dhuhr: 'ما تفوتش صلاة الظهر 🤲',
    asr: 'جا وقت العصر 🤲',
    maghrib: 'وقت المغرب دخل 🌅',
    isha: 'وقت العشاء — ما تنساش 🌙',
    reminder: 'باقي {minutes} دقائق على وقت {prayer}',
  },
  home: {
    nextPrayer: 'الصلاة الجاية',
    in: 'في',
    prayedToday: 'صلّيت {count} من 5 اليوم',
    verseOfDay: 'آية اليوم',
    quickActions: 'وصول سريع',
  },
  tracker: {
    streak: '{count} أيام متتالية 🔥',
    onTime: 'في وقتها',
    late: 'قضاء',
    missed: 'فايتة',
    congregation: 'جماعة',
  },
  nav: {
    home: 'الرئيسية',
    quran: 'القرآن',
    qibla: 'القبلة',
    adhkar: 'الأذكار',
    tracker: 'المتابعة',
    more: 'المزيد',
  },
  onboarding: {
    chooseLanguage: 'اختار لغتك',
    locationTitle: 'نحتاجو لموقعك',
    locationDesc: 'باش نحسبوا لك أوقات الصلاة والقبلة بدقة',
    allowLocation: 'سمح بالموقع',
    enterManually: 'داخل المدينة بيدك',
    chooseMethod: 'طريقة حساب أوقات الصلاة',
    continue: 'متابعة',
  },
  common: {
    loading: 'تحميل...',
    error: 'كاين مشكلة',
    retry: 'عاود',
    save: 'حفظ',
    cancel: 'إلغاء',
    done: 'تم',
    settings: 'الإعدادات',
    offline: 'غير متصل بالإنترنت',
  },
} as const
```

### `.gitignore` additions
```
# Secrets
.env.local
.env.*.local
# Expo
.expo/
dist/
# Convex
convex/_generated/
# OS
.DS_Store
Thumbs.db
# Audio (large files — deliver separately)
assets/sounds/*.mp3
```

---

## Setup Order
```bash
# 1. Create project
npx create-expo-app@latest muslim-app --template blank-typescript
cd muslim-app

# 2. Install Convex
npx convex dev
# → creates convex/ folder, gives you CONVEX_URL

# 3. Install all dependencies
npx expo install \
  convex \
  @convex-dev/react-query \
  nativewind \
  tailwindcss \
  react-native-reanimated \
  expo-router \
  expo-location \
  expo-sensors \
  expo-notifications \
  expo-av \
  expo-haptics \
  expo-file-system \
  expo-sqlite \
  @react-native-async-storage/async-storage \
  @shopify/flash-list \
  react-native-svg \
  react-native-maps \
  zustand \
  i18next \
  react-i18next \
  adhan \
  hijri-js \
  @clerk/clerk-expo

# 4. Copy all config files from above into project root
# 5. Add CLAUDE.md to project root
# 6. Start building — paste Step 1 prompt into Claude Code
```

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->
