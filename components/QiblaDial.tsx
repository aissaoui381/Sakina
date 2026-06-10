/**
 * QiblaDial — self-contained live 3D Qibla compass dial (no card, no labels).
 *
 * Used as the watch-face backdrop behind the hero's prayer timer. Scales via
 * viewBox so any `size` renders crisply. Needle tracks the OS sensor-fused
 * `trueHeading`; the bezel halo turns green when facing the Qibla.
 */

import * as Location from 'expo-location';
import { memo, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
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
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { colors } from '@/constants/colors';
import { calculateQibla } from '@/lib/qibla';
import { useAppStore } from '@/stores/useAppStore';

// Internal coordinate space — rendering scales via viewBox
const VB = 104;
const C  = VB / 2;

interface QiblaDialProps {
  size:      number;
  /** Backdrop mode dims the dial so overlaid text stays readable. */
  backdrop?: boolean;
  /** Static mode — skips heading subscription (no permission request). Use on home screen. */
  static?:   boolean;
}

function Dial({ aligned }: { aligned: boolean }) {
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
        stroke={isN ? colors.teal.DEFAULT : 'rgba(0,0,0,0.25)'}
        strokeWidth={isN ? 2.5 : 1}
        strokeLinecap="round"
      />
    );
  });

  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      <Defs>
        <LinearGradient id="qd-bezel" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0"   stopColor="#56B8AE" />
          <Stop offset="0.5" stopColor="#15323F" />
          <Stop offset="1"   stopColor="#081A28" />
        </LinearGradient>
        <RadialGradient id="qd-dial" cx="38%" cy="30%" r="80%">
          <Stop offset="0"   stopColor="#FFFFFF" />
          <Stop offset="0.6" stopColor="#F2F5F7" />
          <Stop offset="1"   stopColor="#DDE4E9" />
        </RadialGradient>
      </Defs>

      {aligned && (
        <Circle cx={C} cy={C} r={C - 1.5} stroke={colors.success} strokeOpacity={0.55} strokeWidth={2.5} fill="none" />
      )}

      <Circle cx={C} cy={C} r={C - 3}  fill="url(#qd-bezel)" />
      <Circle cx={C} cy={C} r={C - 8}  fill="#FFFFFF" />
      <Circle cx={C} cy={C} r={C - 10} fill="url(#qd-dial)" stroke="rgba(0,0,0,0.06)" strokeWidth={0.75} />

      {ticks}

      <SvgText
        x={C} y={22}
        fill={colors.teal.DEFAULT}
        fontSize={9} fontWeight="bold"
        textAnchor="middle" fontFamily="Inter"
      >
        N
      </SvgText>

      <Ellipse cx={C - 6} cy={C - 16} rx={26} ry={13} fill={colors.teal.bright} fillOpacity={0.06} />
    </Svg>
  );
}

function Needle({ aligned }: { aligned: boolean }) {
  const tipLight = aligned ? '#7FE08F' : '#F0D386';
  const tipDark  = aligned ? '#3E9A52' : '#A8862F';

  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      <Path
        d={`M ${C + 2} 21 L ${C + 8} ${C + 3} L ${C + 2} ${C + 9} L ${C - 4} ${C + 3} Z`}
        fill="#000" fillOpacity={0.30}
      />
      <Path d={`M ${C} 18 L ${C} ${C + 6} L ${C - 6} ${C} Z`} fill={tipDark} />
      <Path d={`M ${C} 18 L ${C + 6} ${C} L ${C} ${C + 6} Z`} fill={tipLight} />
      <Path d={`M ${C} ${C + 6} L ${C - 4} ${C + 10} L ${C} ${VB - 22} Z`} fill="#1D3346" />
      <Path d={`M ${C} ${C + 6} L ${C + 4} ${C + 10} L ${C} ${VB - 22} Z`} fill="#2F4D63" />
      <Rect x={C - 5} y={9} width={10} height={10} rx={2} fill="#141414" stroke={colors.gold} strokeWidth={1} />
      <Rect x={C - 5} y={12.5} width={10} height={2.2} fill={colors.gold} />
      <Defs>
        <RadialGradient id="qd-cap" cx="38%" cy="32%" r="75%">
          <Stop offset="0" stopColor="#7FE0D8" />
          <Stop offset="1" stopColor="#0F4C4C" />
        </RadialGradient>
      </Defs>
      <Circle cx={C} cy={C} r={7.5} fill="url(#qd-cap)" stroke="rgba(255,255,255,0.25)" strokeWidth={0.75} />
      <Circle cx={C - 2} cy={C - 2.5} r={2} fill="#FFFFFF" fillOpacity={0.45} />
    </Svg>
  );
}

function QiblaDialBase({ size, backdrop = false, static: isStatic = false }: QiblaDialProps) {
  const onboarding = useAppStore((s) => s.onboarding);
  const [qibla, setQibla]     = useState<number | null>(null);
  const [heading, setHeading] = useState(0);

  useEffect(() => {
    const lat = onboarding.latitude;
    const lng = onboarding.longitude;
    if (lat && lng) setQibla(calculateQibla(lat, lng));
  }, [onboarding.latitude, onboarding.longitude]);

  useEffect(() => {
    // Static mode: skip heading subscription — no permission prompt, needle stays at Qibla bearing.
    if (isStatic || Platform.OS === 'web') return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) return;
      sub = await Location.watchHeadingAsync((h) => {
        if (cancelled) return;
        const raw = (h.trueHeading != null && h.trueHeading >= 0) ? h.trueHeading : h.magHeading;
        setHeading(((raw % 360) + 360) % 360);
      });
    })();
    return () => { cancelled = true; sub?.remove(); };
  }, [isStatic]);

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

  const offset  = qibla == null ? 999 : Math.abs(((heading - qibla + 540) % 360) - 180);
  const aligned = offset <= 5;

  return (
    <View style={{ width: size, height: size, opacity: backdrop ? 0.55 : 1 }}>
      <Dial aligned={aligned} />
      <Reanimated.View style={[StyleSheet.absoluteFill, needleStyle]}>
        <Needle aligned={aligned} />
      </Reanimated.View>
    </View>
  );
}

export const QiblaDial = memo(QiblaDialBase);
