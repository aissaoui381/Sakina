/**
 * PrayerHeroCard — the premium "next prayer" hero.
 *
 * Inspired by top Muslim apps (المصلي etc.) but on Sakina's dark navy + teal
 * palette. SVG-only (no new native deps): dawn→night gradient backdrop, a faint
 * geometric mosque-arch motif, and an animated circular countdown ring.
 *
 * Fully language-driven — all text is passed in already-translated, so DZ/MA
 * Darija, Fusha, and French all work.
 */

import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon } from '@/components/ui/Icon';

const AnimatedCircle = Reanimated.createAnimatedComponent(Circle);

const SIZE      = 230;          // hero ring viewport
const STROKE    = 8;
const R         = (SIZE - STROKE) / 2 - 6;
const CIRC      = 2 * Math.PI * R;
const CX        = SIZE / 2;
const CY        = SIZE / 2;

interface PrayerHeroCardProps {
  prayerName:   string;   // already translated
  nextLabel:    string;   // "الصلاة الجاية" / "Prochaine prière"
  countdown:    string;   // "1:23:45"
  timeLabel:    string;   // "16:45"
  progress:     number;   // 0..1 elapsed through current period
  athanOn:      boolean;
  athanLabel:   string;
  onToggleAthan: () => void;
  loading:      boolean;
}

function PrayerHeroCardBase({
  prayerName, nextLabel, countdown, timeLabel, progress,
  athanOn, athanLabel, onToggleAthan, loading,
}: PrayerHeroCardProps) {
  const ring = useSharedValue(0);

  useEffect(() => {
    ring.value = withTiming(Math.min(Math.max(progress, 0), 1), {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, ring]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRC * (1 - ring.value),
  }));

  return (
    <View style={styles.card}>
      {/* ── Gradient + motif backdrop ── */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0"   stopColor="#0E3A4A" stopOpacity="1" />
            <Stop offset="0.55" stopColor="#11243F" stopOpacity="1" />
            <Stop offset="1"   stopColor={colors.bg.card} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Path d="M0 0 H400 V400 H0 Z" fill="url(#dawn)" />
        {/* Faint geometric mosque arch motif, bottom-center */}
        <Path
          d="M60 230 q0 -70 70 -70 q70 0 70 70"
          stroke={colors.teal.bright}
          strokeOpacity={0.08}
          strokeWidth={2}
          fill="none"
          transform="translate(80 30)"
        />
        <Path
          d="M40 230 q0 -100 100 -100 q100 0 100 100"
          stroke={colors.teal.bright}
          strokeOpacity={0.05}
          strokeWidth={2}
          fill="none"
          transform="translate(40 20)"
        />
      </Svg>

      {/* ── Countdown ring ── */}
      <View style={styles.ringWrap}>
        <Svg width={SIZE} height={SIZE}>
          {/* track */}
          <Circle
            cx={CX} cy={CY} r={R}
            stroke={colors.teal.bright}
            strokeOpacity={0.12}
            strokeWidth={STROKE}
            fill="none"
          />
          {/* progress (rotated so it starts at top) */}
          <AnimatedCircle
            cx={CX} cy={CY} r={R}
            stroke={colors.teal.bright}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={CIRC}
            animatedProps={ringProps}
            transform={`rotate(-90 ${CX} ${CY})`}
          />
        </Svg>

        {/* Center stack */}
        <View style={styles.ringCenter} pointerEvents="none">
          <Text style={styles.nextLabel}>{nextLabel}</Text>
          <Text style={styles.prayerName} allowFontScaling={false}>
            {loading ? '—' : prayerName}
          </Text>
          <Text style={styles.countdown} allowFontScaling={false}>
            {loading ? '--:--' : countdown}
          </Text>
          <View style={styles.timePill}>
            <Text style={styles.timeText}>{timeLabel}</Text>
          </View>
        </View>
      </View>

      {/* ── Athan toggle ── */}
      <Pressable
        onPress={onToggleAthan}
        hitSlop={10}
        style={({ pressed }) => [
          styles.athanPill,
          athanOn && styles.athanPillOn,
          pressed && { transform: [{ scale: 0.95 }], opacity: 0.85 },
        ]}
      >
        <AppIcon name={athanOn ? 'bell' : 'bellOff'} size={13} color={athanOn ? colors.teal.bright : colors.text.secondary} />
        <Text style={[styles.athanText, athanOn && { color: colors.teal.bright }]}>
          {athanLabel}
        </Text>
      </Pressable>
    </View>
  );
}

export const PrayerHeroCard = memo(PrayerHeroCardBase);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop:        8,
    borderRadius:     24,
    overflow:         'hidden',
    borderWidth:      1,
    borderColor:      `${colors.teal.bright}22`,
    paddingTop:       24,
    paddingBottom:    18,
    alignItems:       'center',
    // soft outer depth
    boxShadow:        '0px 8px 24px rgba(15, 76, 76, 0.18)',
  },
  ringWrap: {
    width:          SIZE,
    height:         SIZE,
    alignItems:     'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position:       'absolute',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            2,
  },
  nextLabel: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      colors.text.secondary,
    lineHeight: 22,
  },
  prayerName: {
    fontFamily: fonts.arabic,
    fontSize:   44,
    color:      colors.text.arabic,
    lineHeight: 60,
    textAlign:  'center',
  },
  countdown: {
    fontFamily:    fonts.latin,
    fontSize:      26,
    color:         colors.teal.bright,
    letterSpacing: 2,
    marginTop:     2,
  },
  timePill: {
    marginTop:         8,
    backgroundColor:   `${colors.teal.DEFAULT}40`,
    borderRadius:      12,
    paddingHorizontal: 12,
    paddingVertical:   3,
  },
  timeText: {
    fontFamily: fonts.latin,
    fontSize:   13,
    color:      colors.text.primary,
  },
  athanPill: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               8,
    marginTop:         18,
    paddingHorizontal: 16,
    paddingVertical:   8,
    borderRadius:      20,
    borderWidth:       1,
    borderColor:       colors.border,
    backgroundColor:   colors.bg.input,
  },
  athanPillOn: {
    borderColor:     `${colors.teal.bright}66`,
    backgroundColor: `${colors.teal.DEFAULT}33`,
  },
  athanText: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      colors.text.muted,
    lineHeight: 22,
  },
});
