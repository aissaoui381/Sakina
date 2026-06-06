# Design

## Color

Primary palette — dark-first, deep navy base:

| Token | Value | Usage |
|---|---|---|
| `bg.primary` | `#0A1628` | Main screen background |
| `bg.card` | `#112240` | Card surfaces |
| `bg.cardHover` | `#1a3054` | Card pressed state |
| `bg.overlay` | `#050D1A` | Full-screen overlays (Athan) |
| `bg.input` | `#0D1B2E` | Input fields |
| `teal.DEFAULT` | `#0F4C4C` | Brand primary |
| `teal.light` | `#1a6b6b` | Secondary teal |
| `teal.bright` | `#20B2AA` | CTAs, highlights, accent |
| `text.primary` | `#E8F4F4` | Main text |
| `text.secondary` | `#8FAAB3` | Secondary text |
| `text.arabic` | `#F0E6D3` | Arabic/Darija text (warm cream) |
| `text.muted` | `#4A6670` | Muted, placeholders |
| `gold` | `#C9A84C` | Ramadan, achievements, Fajr special |
| `border` | `#1a3054` | Card borders |
| `prayer.onTime` | `#4CAF50` | Prayed on time |
| `prayer.late` | `#FFA726` | Prayed late |
| `prayer.missed` | `#EF5350` | Missed |
| `prayer.current` | `#20B2AA` | Next/current prayer |

Background uses a subtle radial gradient from `#0A1628` at top to `#050D1A` at bottom on full-screen overlays.

## Typography

Three fonts only:

| Role | Font | Notes |
|---|---|---|
| Arabic UI | Amiri | All Darija/Arabic interface text. Min 16px, line-height 1.8× |
| Quran text | KFGQPC Uthmanic Hafs | Quran-only. Min 22px, centered, generous line-height |
| Latin / French | Inter | Navigation, numbers, French copy |

Never use system default font for Arabic. Never mix Arabic and Latin font families on the same label.

## Spacing

Multiples of 4. Core scale:
- `4, 8, 12, 16, 20, 24, 32, 40, 48`
- Screen horizontal padding: 16px
- Card padding: 16px
- Between sections: 24px
- Between list items: 12px
- Bottom nav height: 60px + safe area

## Components

### Cards
- `borderRadius: 16` (rounded-2xl)
- `borderWidth: 1`, `borderColor: #1a3054`
- `backgroundColor: #112240`
- Pressed state: `#1a3054` + subtle scale 0.98
- Shadow: `boxShadow: 0 2px 8px rgba(32, 178, 170, 0.08)`

### Hero Prayer Card
- Larger radius: 20px
- Subtle geometric Islamic star pattern as background texture (same hue, 5% opacity)
- Live countdown with Reanimated number transitions
- Progress bar from 0→100% across current prayer period
- Glow effect: radial gradient behind the card in `teal.bright` at 8% opacity

### Buttons (Primary)
- `backgroundColor: teal.bright (#20B2AA)`
- `borderRadius: 14`
- `paddingVertical: 16, paddingHorizontal: 24`
- `fontFamily: Amiri, fontSize: 17`
- Pressed: `scale(0.97), opacity: 0.85` — 150ms ease-out
- NO `transition: all` — specify exact properties

### Bottom Navigation
- Background: `#0A1628` with top border `#1a3054`
- Active: `teal.bright` icon + label
- Inactive: `text.muted`
- Tab press: scale 0.92 → 1.0 with spring (damping 15, stiffness 200)

### Athan Overlay
- Full screen, `#050D1A` background
- Three concentric glow rings in `teal.bright`: 420px (5.5% opacity), 270px (8%), 155px (12%)
- Prayer name: Amiri 76px, `text.arabic`, letter-spacing 6
- Clock: Inter 54px, `teal.bright`, letter-spacing 8
- Single button at bottom — no other UI
- Fade-in: bg 450ms, content 550ms delayed 220ms
- Dismiss: scale 0.94 + fade 300ms

## Motion

Principles from Emil Kowalski's philosophy:
- Nothing appears from nothing: always `scale(0.95) + opacity: 0` as entry, never `scale(0)` alone
- `ease-out` for elements entering, `ease-in` for elements leaving
- Specify exact CSS properties — never `transition: all`
- `:active` states on every interactive element: `scale(0.97)` minimum
- Haptic feedback as parallel channel to visual feedback
- Spring animations for tab switching and modal entry (Reanimated `withSpring`)
- Countdown number transitions: `withTiming` 300ms ease-out on each digit change

## Layout

- RTL for Arabic/Darija (swap flex row direction, text alignment, icon placement)
- `writingDirection: 'rtl'` on all Arabic text containers
- Prayer time rows: always RTL regardless of UI language (names are Arabic)
- Safe area insets on all screens
- FlashList for all scrolling lists (never FlatList)

## Iconography

- No stock mosque/crescent/star clipart
- Use emoji sparingly and authentically: 🤲 🌙 🌅 🔥 (never 🕌 🕋)
- Custom geometric Islamic star pattern as texture (not decoration) — monochromatic, same hue as surface, 5% opacity
