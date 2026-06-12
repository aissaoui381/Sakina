/**
 * HomeHero — premium emerald hero card (reference-spec layout).
 *
 *  ┌──────────────────────────────────────────────┐
 *  │ [📍 pill]                  ☾  🔔  ♛  ⚙       │  top nav
 *  │   ┌ mosque silhouette behind text            │
 *  │   🛐 mat                                      │
 *  │   الصلاة القادمة - الفجر          (compass)   │  split content
 *  │   ٠٣:٢٠  (Eastern Arabic)        silver bezel │
 *  │   ‹ عرض الوقت                     rim Kaaba   │
 *  │                                               │
 *  │ ١٠ يونيو، ٢٠٢٦            ٢٤ ذو الحجة ١٤٤٧   │  footer dates
 *  └──────────────────────────────────────────────┘
 *
 * All copy arrives pre-translated. The crescent doubles as the light/dark
 * toggle (sun shown while in dark mode). Numerals render as Eastern Arabic.
 */

import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { toWesternDigits } from '@/lib/arabicNumerals';
import { QiblaDial } from '@/components/QiblaDial';

interface HomeHeroProps {
  insetTop:    number;
  greeting:    string;
  city:        string;
  hijriText:   string;
  gregText:    string;
  prayerName:  string;   // translated next-prayer name
  bigTime:     string;   // "04:45"
  nextLabel:   string;   // "الصلاة الجاية"
  inLabel:     string;   // "في" / "dans"
  countdown:   string;   // "1:23:45"
  athanOn:     boolean;
  onToggleAthan: () => void;
  loading:     boolean;
}

// ─── Small vector icons ─────────────────────────────────────────────────────────

function BellIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      <Path
        d="M 8 1.5 C 5.4 1.5 3.8 3.5 3.8 6 L 3.8 9.2 L 2.6 11.4 L 13.4 11.4 L 12.2 9.2 L 12.2 6 C 12.2 3.5 10.6 1.5 8 1.5 Z"
        fill="#FFFFFF" fillOpacity={0.92}
      />
      <Circle cx={8} cy={13.4} r={1.5} fill="#FFFFFF" fillOpacity={0.92} />
    </Svg>
  );
}

function BellOffIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      <Path
        d="M 8 1.5 C 5.4 1.5 3.8 3.5 3.8 6 L 3.8 9.2 L 2.6 11.4 L 13.4 11.4 L 12.2 9.2 L 12.2 6 C 12.2 3.5 10.6 1.5 8 1.5 Z"
        fill="#FFFFFF" fillOpacity={0.45}
      />
      <Line x1={2.5} y1={2.5} x2={13.5} y2={13.5} stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

function CrownIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      <Path
        d="M 2 11 L 2.9 4.6 L 5.8 7.4 L 8 3.4 L 10.2 7.4 L 13.1 4.6 L 14 11 Z"
        fill={colors.gold}
      />
      <Rect x={2.6} y={12} width={10.8} height={1.8} rx={0.9} fill={colors.gold} />
    </Svg>
  );
}

function CogIcon() {
  // 8 teeth + ring
  const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {teeth.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <Line
            key={deg}
            x1={8 + 4.6 * Math.sin(rad)} y1={8 - 4.6 * Math.cos(rad)}
            x2={8 + 6.8 * Math.sin(rad)} y2={8 - 6.8 * Math.cos(rad)}
            stroke="#FFFFFF" strokeOpacity={0.92} strokeWidth={2.2} strokeLinecap="round"
          />
        );
      })}
      <Circle cx={8} cy={8} r={4.4} fill="#FFFFFF" fillOpacity={0.92} />
      <Circle cx={8} cy={8} r={1.9} fill="#0B4A37" />
    </Svg>
  );
}

function PrayerMatIcon() {
  return (
    <Svg width={22} height={26} viewBox="0 0 22 26">
      <Rect x={2} y={1.5} width={18} height={23} rx={2.5}
        fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.55)" strokeWidth={1.2} />
      {/* mihrab arch */}
      <Path
        d="M 6 19 L 6 11 Q 6 6 11 5 Q 16 6 16 11 L 16 19"
        stroke="rgba(255,255,255,0.75)" strokeWidth={1.2} fill="none" strokeLinecap="round"
      />
      <Circle cx={11} cy={11.5} r={1.2} fill={colors.gold} />
    </Svg>
  );
}

// ─── Background: emerald gradient + mosque silhouette ──────────────────────────

function HeroBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Solid midnight-navy base on a plain View — a View ALWAYS fills its
          parent, so the card can never show gaps even if SVG sizing
          misbehaves on a device (the bug from the marked screenshot). */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg.card }]} />

      {/* Decorative artwork in ONE fixed viewBox, preserveAspectRatio "slice"
          = SVG's resizeMode 'cover': scales to fill, crops overflow. */}
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 360 250"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <LinearGradient id="hero-navy" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#16294A" />
            <Stop offset="0.55" stopColor="#112240" />
            <Stop offset="1"    stopColor="#0B1830" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={360} height={250} fill="url(#hero-navy)" />

        {/* soft glow orbs */}
        <Circle cx={320} cy={16} r={70} fill="#FFFFFF" fillOpacity={0.04} />
        <Circle cx={16}  cy={234} r={60} fill={colors.gold} fillOpacity={0.05} />

        {/* decorative crescent, top-right */}
        <Path
          d="M 322 34 A 26 26 0 1 0 322 86 A 21 21 0 1 1 322 34 Z"
          fill="#F5E9B8" fillOpacity={0.14}
        />

        {/* mosque silhouette: minaret + dome behind the left text column */}
        <G transform="translate(0, 60)">
          {/* minaret */}
          <Rect x={28} y={46} width={13} height={154} fill="#FFFFFF" fillOpacity={0.06} />
          <Rect x={24} y={64} width={21} height={7} rx={2} fill="#FFFFFF" fillOpacity={0.06} />
          <Path d="M 34.5 18 L 26 48 L 43 48 Z" fill="#FFFFFF" fillOpacity={0.06} />
          <Circle cx={34.5} cy={15} r={3.4} fill="#FFFFFF" fillOpacity={0.06} />
          {/* main dome */}
          <Path d="M 60 200 L 60 130 Q 60 84 116 78 Q 172 84 172 130 L 172 200 Z" fill="#FFFFFF" fillOpacity={0.06} />
          <Path d="M 116 78 L 116 62" stroke="#FFFFFF" strokeOpacity={0.06} strokeWidth={4} />
          <Circle cx={116} cy={58} r={4} fill="#FFFFFF" fillOpacity={0.06} />
          {/* side cupola */}
          <Path d="M 176 200 L 176 160 Q 176 138 200 134 Q 220 138 220 160 L 220 200 Z" fill="#FFFFFF" fillOpacity={0.05} />
        </G>
      </Svg>
    </View>
  );
}

// ─── Hero ───────────────────────────────────────────────────────────────────────

function HomeHeroBase({
  insetTop, greeting, city, hijriText, gregText,
  prayerName, bigTime, nextLabel, inLabel, countdown,
  athanOn, onToggleAthan, loading,
}: HomeHeroProps) {
  // Toggle the big display: remaining countdown ⇄ actual prayer time
  const [showTime, setShowTime] = useState(false);

  void greeting; // greeting lives in the nav header per the reference layout
  void inLabel;

  // Force Western digits (0-9) on every displayed number — locale formatting
  // and upstream strings may carry Arabic-Indic digits (٠١٢٣).
  const formatNumber = (value: string) => toWesternDigits(value);

  const bigValue = loading
    ? '--:--'
    : formatNumber(showTime ? bigTime : countdown);

  return (
    <View style={[styles.card, { marginTop: insetTop + 8 }]}>
      <HeroBackdrop />

      {/* ── Top navigation row ── */}
      <View style={styles.topRow}>
        <View style={styles.locationPill}>
          <Text style={{ fontSize: 11 }}>📍</Text>
          <Text style={styles.locationText} numberOfLines={1}>{city || '—'}</Text>
        </View>

        <View style={styles.iconRow}>
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onToggleAthan();
            }}
            hitSlop={8}
            style={({ pressed }) => [styles.iconBtn, athanOn && styles.iconBtnActive, pressed && styles.pressed]}
          >
            {athanOn ? <BellIcon /> : <BellOffIcon />}
          </Pressable>

          {/* crown → Sakina+ (More hub for now) */}
          <Pressable
            onPress={() => router.push('/(tabs)/more' as never)}
            hitSlop={8}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <CrownIcon />
          </Pressable>

          <Pressable
            onPress={() => router.push('/settings' as never)}
            hitSlop={8}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <CogIcon />
          </Pressable>
        </View>
      </View>

      {/* ── Split content: prayer info · compass ── */}
      <View style={styles.splitRow}>
        <View style={styles.infoCol}>
          <PrayerMatIcon />

          <Text style={styles.subHeading} allowFontScaling={false}>
            {nextLabel} - {loading ? '—' : prayerName}
          </Text>

          <Text style={styles.bigTime} allowFontScaling={false}>
            {bigValue}
          </Text>

          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowTime((v) => !v);
            }}
            hitSlop={6}
            style={({ pressed }) => [pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.toggleLink} allowFontScaling={false}>
              ‹ {showTime ? 'عرض المتبقي' : 'عرض الوقت'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.compassCol}>
          {/* Our premium brass compass — live heading via its internal
              useFocusEffect subscription (re-subscribes on focus, removes
              the listener on blur, so it never freezes after navigation). */}
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/(tabs)/qibla' as never);
            }}
            style={({ pressed }) => [pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] }]}
          >
            {/* 112 fits the 0.4 column on 360dp screens without spilling */}
            <QiblaDial size={112} />

            {/* expand glyph → full Qibla screen */}
            <View style={styles.expandBadge} pointerEvents="none">
              <Svg width={12} height={12} viewBox="0 0 14 14">
                <Path
                  d="M 8.5 1 L 13 1 L 13 5.5 M 13 1 L 8 6 M 5.5 13 L 1 13 L 1 8.5 M 1 13 L 6 8"
                  stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" fill="none"
                />
              </Svg>
            </View>
          </Pressable>
        </View>
      </View>

      {/* ── Footer date bar ── */}
      <View style={styles.footerRow}>
        <Text style={styles.footerDate} numberOfLines={1}>
          {formatNumber(gregText)}
        </Text>
        <Text style={[styles.footerDate, { color: '#F0DFA0' }]} numberOfLines={1}>
          {formatNumber(hijriText)}
        </Text>
      </View>
    </View>
  );
}

export const HomeHero = memo(HomeHeroBase);

const styles = StyleSheet.create({
  card: {
    width:            'auto',     // stretches full width minus the side margins
    alignSelf:        'stretch',
    marginHorizontal: 12,
    // radius + clipping live on the container itself, so the backdrop is
    // clipped neatly inside the rounded corners (the SVG backdrop fills it
    // edge-to-edge — same behavior as ImageBackground resizeMode 'cover')
    borderRadius:     24,
    overflow:         'hidden',
    padding:          20,
  },

  // top nav
  topRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
  },
  locationPill: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               6,
    maxWidth:          '46%',
    backgroundColor:   'rgba(255,255,255,0.12)',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.18)',
    borderRadius:      999,
    paddingHorizontal: 12,
    paddingVertical:   6,
  },
  locationText: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      '#FFFFFF',
    lineHeight: 20,
    flexShrink: 1,
  },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  iconBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center', justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderColor:     'rgba(255,255,255,0.4)',
  },
  pressed: { transform: [{ scale: 0.9 }], opacity: 0.85 },

  // split content
  splitRow: {
    flexDirection: 'row',
    alignItems:    'center',
    marginTop:     16,
    gap:           10,
  },
  // explicit 60/40 split — the columns can never overlap
  infoCol: {
    flex:       0.6,
    minWidth:   0,            // lets flexShrink work on the text inside
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap:        4,
  },
  compassCol: {
    flex:           0.4,
    maxWidth:       140,
    alignItems:     'center',
    justifyContent: 'center',
  },
  expandBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.40)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subHeading: {
    fontFamily: fonts.arabic,
    fontSize:   13.5,
    color:      '#FFFFFF',
    lineHeight: 24,
    writingDirection: 'rtl',
    flexShrink: 1,
    flexWrap:   'wrap',
    // keeps the heading legible over the mosque silhouette
    textShadowColor:  'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  bigTime: {
    fontFamily:    fonts.latin,
    fontSize:      44,
    fontWeight:    'bold',
    color:         '#FFFFFF',
    letterSpacing: 1,
    lineHeight:    52,
    flexShrink:    1,
    flexWrap:      'wrap',
    // crisp numerals against the silhouette layer
    textShadowColor:  'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
  toggleLink: {
    fontFamily: fonts.arabic,
    fontSize:   12.5,
    color:      'rgba(245,233,184,0.98)',
    lineHeight: 20,
    marginTop:  2,
    flexShrink: 1,
    textShadowColor:  'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  // footer dates
  footerRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginTop:      16,
    paddingTop:     11,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
    gap: 12,
  },
  footerDate: {
    fontFamily: fonts.arabic,
    fontSize:   12.5,
    color:      'rgba(255,255,255,0.9)',
    lineHeight: 21,
    flexShrink: 1,
    flexWrap:   'wrap',
    textShadowColor:  'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
