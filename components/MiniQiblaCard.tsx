/**
 * MiniQiblaCard — premium 3D Qibla compass for the home screen.
 *
 * Sits directly under the hero (overlapping its bottom curve). The dial is a
 * fully vector "machined" instrument: metallic bezel, domed dial lit from the
 * upper-left, faceted two-tone gold needle with a Kaaba marker, glossy
 * highlight and soft needle shadow — all SVG, so it renders identically on
 * web and native. Needle uses the OS sensor-fused `trueHeading`.
 */

import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { memo, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { calculateQibla } from '@/lib/qibla';
import { useAppStore } from '@/stores/useAppStore';

const SIZE = 104;
const C = SIZE / 2;

interface MiniQiblaCardProps {
  label:       string;  // "القبلة"
  hint:        string;  // "اتجاه الكعبة"
  alignedText: string;  // "راك قبالة القبلة ✓"
}

/** Static 3D dial (everything that doesn't rotate). */
function Dial({ aligned }: { aligned: boolean }) {
  // 12 tick marks, North tick emphasized
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const deg = i * 30;
    const rad = (deg * Math.PI) / 180;
    const isN = deg === 0;
    const r1 = 38, r2 = isN ? 31 : 34;
    return (
      <Line
        key={deg}
        x1={C + r1 * Math.sin(rad)} y1={C - r1 * Math.cos(rad)}
        x2={C + r2 * Math.sin(rad)} y2={C - r2 * Math.cos(rad)}
        stroke={isN ? colors.teal.bright : 'rgba(255,255,255,0.22)'}
        strokeWidth={isN ? 2.5 : 1}
        strokeLinecap="round"
      />
    );
  });

  return (
    <Svg width={SIZE} height={SIZE}>
      <Defs>
        {/* metallic bezel — lit top, dark bottom */}
        <LinearGradient id="bezel" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0"   stopColor="#56B8AE" />
          <Stop offset="0.5" stopColor="#15323F" />
          <Stop offset="1"   stopColor="#081A28" />
        </LinearGradient>
        {/* domed dial — light source upper-left */}
        <RadialGradient id="dial" cx="38%" cy="30%" r="80%">
          <Stop offset="0"   stopColor="#1C3B54" />
          <Stop offset="0.6" stopColor="#0E2336" />
          <Stop offset="1"   stopColor="#071322" />
        </RadialGradient>
      </Defs>

      {/* aligned glow halo */}
      {aligned && (
        <Circle cx={C} cy={C} r={C - 1.5} stroke={colors.success} strokeOpacity={0.55} strokeWidth={2.5} fill="none" />
      )}

      {/* bezel → groove → dial */}
      <Circle cx={C} cy={C} r={C - 3}  fill="url(#bezel)" />
      <Circle cx={C} cy={C} r={C - 8}  fill="#05101C" />
      <Circle cx={C} cy={C} r={C - 10} fill="url(#dial)" stroke="rgba(255,255,255,0.08)" strokeWidth={0.75} />

      {ticks}

      <SvgText
        x={C} y={22}
        fill={colors.teal.bright}
        fontSize={9} fontWeight="bold"
        textAnchor="middle" fontFamily="Inter"
      >
        N
      </SvgText>

      {/* glossy dome highlight */}
      <Ellipse cx={C - 6} cy={C - 16} rx={26} ry={13} fill="#FFFFFF" fillOpacity={0.055} />
    </Svg>
  );
}

/** Rotating faceted needle + Kaaba marker. */
function Needle({ aligned }: { aligned: boolean }) {
  const tipLight = aligned ? '#7FE08F' : '#F0D386';
  const tipDark  = aligned ? '#3E9A52' : '#A8862F';

  return (
    <Svg width={SIZE} height={SIZE}>
      {/* soft shadow under the needle (offset toward lower-right) */}
      <Path
        d={`M ${C + 2} 21 L ${C + 8} ${C + 3} L ${C + 2} ${C + 9} L ${C - 4} ${C + 3} Z`}
        fill="#000" fillOpacity={0.30}
      />
      {/* north tip — two facets for the 3D edge */}
      <Path d={`M ${C} 18 L ${C} ${C + 6} L ${C - 6} ${C} Z`} fill={tipDark} />
      <Path d={`M ${C} 18 L ${C + 6} ${C} L ${C} ${C + 6} Z`} fill={tipLight} />
      {/* tail — two muted facets */}
      <Path d={`M ${C} ${C + 6} L ${C - 4} ${C + 10} L ${C} ${SIZE - 22} Z`} fill="#1D3346" />
      <Path d={`M ${C} ${C + 6} L ${C + 4} ${C + 10} L ${C} ${SIZE - 22} Z`} fill="#2F4D63" />
      {/* Kaaba marker at the tip */}
      <Rect x={C - 5} y={9} width={10} height={10} rx={2} fill="#141414" stroke={colors.gold} strokeWidth={1} />
      <Rect x={C - 5} y={12.5} width={10} height={2.2} fill={colors.gold} />
      {/* center cap */}
      <Defs>
        <RadialGradient id="cap" cx="38%" cy="32%" r="75%">
          <Stop offset="0" stopColor="#7FE0D8" />
          <Stop offset="1" stopColor="#0F4C4C" />
        </RadialGradient>
      </Defs>
      <Circle cx={C} cy={C} r={7.5} fill="url(#cap)" stroke="rgba(255,255,255,0.25)" strokeWidth={0.75} />
      <Circle cx={C - 2} cy={C - 2.5} r={2} fill="#FFFFFF" fillOpacity={0.45} />
    </Svg>
  );
}

function MiniQiblaCardBase({ label, hint, alignedText }: MiniQiblaCardProps) {
  const onboarding = useAppStore((s) => s.onboarding);
  const [qibla, setQibla]     = useState<number | null>(null);
  const [heading, setHeading] = useState(0);

  // Qibla bearing from stored coordinates
  useEffect(() => {
    const lat = onboarding.latitude;
    const lng = onboarding.longitude;
    if (lat && lng) setQibla(calculateQibla(lat, lng));
  }, [onboarding.latitude, onboarding.longitude]);

  // Live heading (true north) — lightweight subscription
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) return;
        sub = await Location.watchHeadingAsync((h) => {
          if (cancelled) return;
          const raw = (h.trueHeading != null && h.trueHeading >= 0) ? h.trueHeading : h.magHeading;
          setHeading(((raw % 360) + 360) % 360);
        });
      } catch (e) {
        // Sensor/native failure — card stays static instead of crashing
        if (!cancelled) console.warn('[MiniQibla] heading unavailable', e);
      }
    })();
    return () => { cancelled = true; sub?.remove(); };
  }, []);

  // Needle angle = qibla − heading, smoothed & unwrapped
  const needle = useSharedValue(0);
  const unwrap = useRef(0);
  useEffect(() => {
    if (qibla == null) return;
    const target = qibla - heading;
    const prev = unwrap.current;
    let diff = ((target - (prev % 360)) % 360 + 360) % 360;
    if (diff > 180) diff -= 360;
    unwrap.current = prev + diff;
    needle.value = withTiming(unwrap.current, { duration: 220, easing: Easing.out(Easing.quad) });
  }, [qibla, heading, needle]);

  const needleStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${needle.value}deg` }] }));

  const offset = qibla == null ? 999 : Math.abs(((heading - qibla + 540) % 360) - 180);
  const aligned = offset <= 5;

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push('/(tabs)/qibla' as never);
      }}
      style={({ pressed }) => [
        styles.card,
        aligned && styles.cardAligned,
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
      ]}
    >
      {/* 3D compass — static dial + rotating needle overlay */}
      <View style={{ width: SIZE, height: SIZE }}>
        <Dial aligned={aligned} />
        <Reanimated.View style={[StyleSheet.absoluteFill, needleStyle]}>
          <Needle aligned={aligned} />
        </Reanimated.View>
      </View>

      {/* Text side */}
      <View style={styles.textCol}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.hint, aligned && { color: colors.success }]} numberOfLines={1}>
          {aligned ? alignedText : (qibla != null ? `${Math.round(qibla)}° · ${hint}` : hint)}
        </Text>
        <Text style={styles.cta}>›</Text>
      </View>
    </Pressable>
  );
}

export const MiniQiblaCard = memo(MiniQiblaCardBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginHorizontal: 16,
    // Overlaps the hero's bottom curve (Z-cascade)
    marginTop: -30,
    padding: 14,
    borderRadius: 26,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    boxShadow: '0px 12px 32px rgba(4, 10, 20, 0.5)',
  },
  cardAligned: {
    borderColor: `${colors.success}55`,
    boxShadow: '0px 12px 32px rgba(76, 175, 80, 0.18)',
  },
  textCol: { flex: 1 },
  label: {
    fontFamily: fonts.arabic,
    fontSize:   17,
    color:      colors.text.arabic,
    lineHeight: 28,
  },
  hint: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      colors.text.secondary,
    lineHeight: 22,
    marginTop:  1,
  },
  cta: {
    position: 'absolute',
    right: 0,
    top: '50%',
    fontSize: 22,
    color: colors.text.muted,
  },
});
