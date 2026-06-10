/**
 * HomeHero — full-bleed gradient hero (WeMuslim-style structure, Sakina identity).
 *
 * Edge-to-edge teal→navy gradient with rounded bottom, location pill, big prayer
 * time as the focal point, countdown pill, athan + settings controls, and the
 * Hijri date row. All copy arrives pre-translated (DZ/MA/Fusha/FR).
 */

import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  Easing as RnEasing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { QiblaDial } from '@/components/QiblaDial';

interface HomeHeroProps {
  insetTop:    number;
  greeting:    string;
  city:        string;
  hijriText:   string;
  gregText:    string;
  prayerName:  string;   // translated next-prayer name
  bigTime:     string;   // "04:45" / "03:29 PM"
  nextLabel:   string;   // "الصلاة الجاية"
  inLabel:     string;   // "في" / "dans"
  countdown:   string;   // "1:23:45"
  athanOn:     boolean;
  onToggleAthan: () => void;
  loading:     boolean;
}

function HomeHeroBase({
  insetTop, greeting, city, hijriText, gregText,
  prayerName, bigTime, nextLabel, inLabel, countdown,
  athanOn, onToggleAthan, loading,
}: HomeHeroProps) {
  // Countdown pill breathe: opacity 1 → 0.45 → 1 (repeat)
  const pillOpacity = useSharedValue(1);

  useEffect(() => {
    pillOpacity.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 900, easing: RnEasing.inOut(RnEasing.ease) }),
        withTiming(1,    { duration: 900, easing: RnEasing.inOut(RnEasing.ease) }),
      ),
      -1,
    );
  }, [pillOpacity]);

  const pillAnimStyle = useAnimatedStyle(() => ({ opacity: pillOpacity.value }));

  return (
    <View style={[styles.hero, { paddingTop: insetTop + 10 }]}>
      {/* ── Gradient + glow backdrop ── */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"    stopColor="#0F4C4C" />
            <Stop offset="0.45" stopColor="#0C3344" />
            <Stop offset="1"    stopColor="#0A1F33" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroGrad)" />
        {/* soft glow orbs */}
        <Circle cx="85%" cy="8%"  r="90" fill={colors.teal.bright} fillOpacity="0.07" />
        <Circle cx="8%"  cy="55%" r="70" fill={colors.gold}        fillOpacity="0.05" />
        {/* faint mosque-arch line */}
        <Path
          d="M 70 190 q 0 -64 64 -64 q 64 0 64 64"
          stroke="#FFFFFF" strokeOpacity="0.05" strokeWidth="1.5" fill="none"
        />
      </Svg>

      {/* ── Row 1: location pill · athan + settings ── */}
      <View style={styles.topRow}>
        <View style={styles.locationPill}>
          <Text style={{ fontSize: 11 }}>📍</Text>
          <Text style={styles.locationText} numberOfLines={1}>{city || '—'}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onToggleAthan();
            }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.circleBtn,
              athanOn && styles.circleBtnActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={{ fontSize: 14 }}>{athanOn ? '🔔' : '🔕'}</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/settings' as never)}
            hitSlop={8}
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          >
            <Text style={{ fontSize: 14, color: colors.text.primary }}>⚙</Text>
          </Pressable>
        </View>
      </View>

      {/* ── Greeting ── */}
      <Text style={styles.greeting}>{greeting}</Text>

      {/* ── Focal card: framed, animated entrance ── */}
      <Reanimated.View
        entering={FadeInDown.delay(80).duration(500).springify().damping(20)}
        style={styles.focalCard}
      >
        {/* Left: prayer label + name + big time + countdown — takes all available space */}
        <Reanimated.View
          entering={FadeInDown.delay(160).duration(420).springify().damping(22)}
          style={styles.focalLeft}
        >
          <Text style={styles.nextLabelText} allowFontScaling={false}>
            {nextLabel}
          </Text>
          <Text style={styles.prayerName} allowFontScaling={false}>
            {loading ? '—' : prayerName}
          </Text>
          <Text style={styles.bigTime} allowFontScaling={false}>
            {loading ? '--:--' : bigTime}
          </Text>
          <Reanimated.View style={[styles.countdownPill, pillAnimStyle]}>
            <Text style={styles.countdownText} allowFontScaling={false}>
              {inLabel} {loading ? '--:--' : countdown}
            </Text>
          </Reanimated.View>
        </Reanimated.View>

        {/* Right: small static bosla — taps through to Qibla screen. Static = no permission on home. */}
        <Reanimated.View entering={FadeInDown.delay(240).duration(420).springify().damping(22)}>
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push('/(tabs)/qibla' as never);
            }}
            style={({ pressed }) => [styles.focalRight, pressed && { opacity: 0.75, transform: [{ scale: 0.95 }] }]}
          >
            <QiblaDial size={90} static />
          </Pressable>
        </Reanimated.View>
      </Reanimated.View>

      {/* ── Hijri date row (taps to calendar) ── */}
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push('/(tabs)/more/calendar' as never);
        }}
        style={({ pressed }) => [styles.hijriRow, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.hijriChevron}>‹</Text>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.hijriText}>{hijriText}</Text>
          <Text style={styles.gregText}>{gregText}</Text>
        </View>
        <Text style={styles.hijriChevron}>›</Text>
      </Pressable>
    </View>
  );
}

export const HomeHero = memo(HomeHeroBase);

const styles = StyleSheet.create({
  hero: {
    overflow: 'hidden',
    borderBottomLeftRadius:  32,
    borderBottomRightRadius: 32,
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  topRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
  },
  locationPill: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               6,
    maxWidth:          '60%',
    backgroundColor:   'rgba(255,255,255,0.10)',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.14)',
    borderRadius:      999,
    paddingHorizontal: 12,
    paddingVertical:   6,
  },
  locationText: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      colors.text.primary,
    lineHeight: 20,
  },
  circleBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center', justifyContent: 'center',
  },
  circleBtnActive: {
    backgroundColor: 'rgba(32,178,170,0.25)',
    borderColor:     'rgba(32,178,170,0.5)',
  },
  pressed: { transform: [{ scale: 0.92 }], opacity: 0.85 },

  greeting: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      'rgba(240,230,211,0.75)',
    lineHeight: 22,
    textAlign:  'center',
    marginTop:  14,
  },

  focalCard: {
    flexDirection:     'row',
    alignItems:        'center',
    marginTop:         12,
    borderRadius:      20,
    backgroundColor:   'rgba(255,255,255,0.07)',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.13)',
    paddingHorizontal: 16,
    paddingVertical:   14,
    gap:               12,
  },
  focalLeft: {
    flex:           1,
    alignItems:     'flex-start',
    justifyContent: 'center',
    minWidth:        0,   // flex shrink works correctly with minWidth 0
  },
  focalRight: {
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:     0,
  },
  nextLabelText: {
    fontFamily: fonts.arabic,
    fontSize:   11,
    color:      'rgba(240,230,211,0.55)',
    lineHeight: 18,
    marginBottom: 1,
  },
  prayerName: {
    fontFamily: fonts.arabic,
    fontSize:   17,
    color:      colors.text.arabic,
    lineHeight: 28,
  },
  bigTime: {
    fontFamily:    fonts.latin,
    fontSize:      34,
    fontWeight:    '800',
    color:         '#FFFFFF',
    letterSpacing: 0.5,
    marginTop:     2,
    flexShrink:    1,      // won't overflow its flex container
  },
  countdownPill: {
    marginTop:         8,
    alignSelf:         'flex-start',
    backgroundColor:   'rgba(5,13,26,0.40)',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.10)',
    borderRadius:      999,
    paddingHorizontal: 10,
    paddingVertical:   4,
  },
  countdownText: {
    fontFamily: fonts.arabic,
    fontSize:   12,
    color:      colors.teal.bright,
    lineHeight: 18,
  },

  hijriRow: {
    marginTop:      18,
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            18,
  },
  hijriChevron: {
    fontSize: 20,
    color:    'rgba(255,255,255,0.35)',
    marginTop: -8,
  },
  hijriText: {
    fontFamily: fonts.arabic,
    fontSize:   14,
    color:      colors.gold,
    lineHeight: 24,
  },
  gregText: {
    fontFamily: fonts.latin,
    fontSize:   11,
    color:      'rgba(255,255,255,0.40)',
    marginTop:  1,
  },
});
