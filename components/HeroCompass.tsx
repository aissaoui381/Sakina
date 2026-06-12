/**
 * HeroCompass — the hero-card compass per the premium reference spec.
 *
 *  - Metallic silver bezel with embedded degree ticks and numerals (0–340)
 *  - Classic compass-rose needle: red half points North, blue half South —
 *    the needle layer rotates by −heading
 *  - 3D mini-Kaaba attached to the OUTER RIM, positioned at the Qibla
 *    bearing — its layer rotates by (qibla − heading), so when the Kaaba
 *    sits at 12 o'clock the user is facing the Qibla (green glow)
 *  - Expand glyph at the bottom-right corner → opens the full Qibla screen
 *
 * Heading: OS sensor-fused trueHeading via watchHeadingAsync, circular
 * low-pass filtered, subscribed with useFocusEffect so it survives tab
 * navigation and powers down on blur.
 */

import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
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

const VB = 120;
const C  = VB / 2;

const FALLBACK = { lat: 36.9, lng: 7.7667 }; // Annaba — offline default
const LPF_ALPHA = 0.22;

function polar(deg: number, r: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: C + r * Math.sin(rad), y: C - r * Math.cos(rad) };
}

const TICKS = Array.from({ length: 36 }, (_, i) => i * 10);

// ─── Static dial: silver bezel + degree ring + face ────────────────────────────

function SilverDial({ aligned }: { aligned: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      <Defs>
        {/* machined silver: bright top-left, smoky bottom-right */}
        <LinearGradient id="hc-silver" x1="0" y1="0" x2="0.7" y2="1">
          <Stop offset="0"   stopColor="#F4F6F8" />
          <Stop offset="0.4" stopColor="#C3CAD1" />
          <Stop offset="0.75" stopColor="#8A929B" />
          <Stop offset="1"   stopColor="#5C636B" />
        </LinearGradient>
        <RadialGradient id="hc-face" cx="40%" cy="32%" r="85%">
          <Stop offset="0"   stopColor="#FFFFFF" />
          <Stop offset="0.65" stopColor="#EFF3F4" />
          <Stop offset="1"   stopColor="#D6DEE1" />
        </RadialGradient>
        <RadialGradient id="hc-hub" cx="38%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.6" stopColor="#AEB6BE" />
          <Stop offset="1" stopColor="#646C75" />
        </RadialGradient>
      </Defs>

      {aligned && (
        <Circle cx={C} cy={C} r={C - 1} stroke={colors.success} strokeOpacity={0.65} strokeWidth={2} fill="none" />
      )}

      {/* depth shadow */}
      <Circle cx={C} cy={C + 2} r={C - 4} fill="#000" fillOpacity={0.30} />

      {/* silver bezel */}
      <Circle cx={C} cy={C} r={C - 3} fill="url(#hc-silver)" />
      <Circle cx={C} cy={C} r={C - 3} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={0.6} />

      {/* degree ticks embedded in the bezel */}
      {TICKS.map((deg) => {
        const major = deg % 30 === 0;
        const a = polar(deg, C - 4);
        const b = polar(deg, major ? C - 8.5 : C - 6.5);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke="#3A4148" strokeOpacity={major ? 0.85 : 0.5}
            strokeWidth={major ? 1.1 : 0.6}
            strokeLinecap="round"
          />
        );
      })}

      {/* bezel numerals 0–340 every 20° */}
      {TICKS.filter((d) => d % 20 === 0).map((deg) => {
        const p = polar(deg, C - 12.5);
        return (
          <SvgText
            key={deg}
            x={p.x} y={p.y + 1.6}
            fill="#2E353C" fontSize={4} fontFamily="Inter"
            textAnchor="middle"
          >
            {deg}
          </SvgText>
        );
      })}

      {/* dial face */}
      <Circle cx={C} cy={C} r={C - 17} fill="url(#hc-face)" stroke="rgba(0,0,0,0.18)" strokeWidth={0.6} />

      {/* faint rose */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const tip = polar(deg, C - 22);
        const l = polar(deg - 9, 8);
        const r = polar(deg + 9, 8);
        return (
          <Path
            key={deg}
            d={`M ${tip.x} ${tip.y} L ${l.x} ${l.y} L ${r.x} ${r.y} Z`}
            fill={deg % 90 === 0 ? 'rgba(15,76,76,0.13)' : 'rgba(60,70,80,0.08)'}
          />
        );
      })}

      {/* hub under the needle */}
      <Circle cx={C} cy={C} r={5.5} fill="url(#hc-hub)" stroke="rgba(0,0,0,0.3)" strokeWidth={0.5} />
    </Svg>
  );
}

// ─── Needle: classic rose arrow — red North, blue South ────────────────────────

function RoseNeedle() {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      <Path
        d={`M ${C + 1.5} 24 L ${C + 5.5} ${C + 2} L ${C + 1.5} ${VB - 26} L ${C - 2.5} ${C + 2} Z`}
        fill="#000" fillOpacity={0.18}
      />
      {/* North: red, two facets */}
      <Path d={`M ${C} 22 L ${C - 5} ${C} L ${C} ${C} Z`} fill="#9E2B25" />
      <Path d={`M ${C} 22 L ${C + 5} ${C} L ${C} ${C} Z`} fill="#D6453D" />
      {/* South: blue, two facets */}
      <Path d={`M ${C} ${VB - 24} L ${C - 5} ${C} L ${C} ${C} Z`} fill="#1F4E79" />
      <Path d={`M ${C} ${VB - 24} L ${C + 5} ${C} L ${C} ${C} Z`} fill="#3A77B5" />
      {/* pivot cap */}
      <Circle cx={C} cy={C} r={3.4} fill="#2E353C" stroke="rgba(255,255,255,0.4)" strokeWidth={0.6} />
      <Circle cx={C - 1} cy={C - 1.1} r={0.9} fill="#FFFFFF" fillOpacity={0.7} />
    </Svg>
  );
}

// ─── Rim Kaaba: 3D mini cube clipped onto the bezel at 12 o'clock ──────────────

function RimKaaba({ aligned }: { aligned: boolean }) {
  // Drawn at the top of its layer; the layer itself rotates to the Qibla.
  const cx = C;
  const top = 1.5;
  const s = 11; // cube footprint
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      {/* soft mount */}
      <Circle cx={cx} cy={top + s / 2 + 1} r={s * 0.78}
        fill={aligned ? colors.success : '#0B3D2E'} fillOpacity={0.9}
        stroke="rgba(255,255,255,0.35)" strokeWidth={0.7}
      />
      {/* cube: front face */}
      <Rect x={cx - s / 2} y={top + 2.5} width={s} height={s - 2}
        rx={1} fill="#15110D" stroke={colors.gold} strokeWidth={0.7} />
      {/* top face for the 3D read */}
      <Path
        d={`M ${cx - s / 2} ${top + 2.5} L ${cx - s / 2 + 2} ${top} L ${cx + s / 2 + 2} ${top} L ${cx + s / 2} ${top + 2.5} Z`}
        fill="#2B2117"
      />
      {/* kiswah gold band */}
      <Rect x={cx - s / 2} y={top + 5} width={s} height={1.8} fill={colors.gold} />
      {/* door */}
      <Rect x={cx + 1} y={top + 7.6} width={2.2} height={3.4} rx={0.5} fill="#C9A84C" fillOpacity={0.9} />
    </Svg>
  );
}

// ─── Component ─────────────────────────────────────────────────────────────────

interface HeroCompassProps {
  size: number;
}

function HeroCompassBase({ size }: HeroCompassProps) {
  const onboarding = useAppStore((s) => s.onboarding);
  const [qibla, setQibla]     = useState<number | null>(null);
  const [heading, setHeading] = useState(0);

  useEffect(() => {
    const lat = onboarding.latitude ?? FALLBACK.lat;
    const lng = onboarding.longitude ?? FALLBACK.lng;
    setQibla(calculateQibla(lat, lng));
  }, [onboarding.latitude, onboarding.longitude]);

  // Focus-scoped heading subscription (survives tab switches, off on blur)
  const lpRef = useRef<number | null>(null);
  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'web') return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) return;
        sub = await Location.watchHeadingAsync((h) => {
          if (cancelled) return;
          const raw = (h.trueHeading != null && h.trueHeading >= 0) ? h.trueHeading : h.magHeading;
          const sample = ((raw % 360) + 360) % 360;
          const prev = lpRef.current;
          let next = sample;
          if (prev != null) {
            const delta = ((sample - prev + 540) % 360) - 180;
            next = (prev + LPF_ALPHA * delta + 360) % 360;
          }
          lpRef.current = next;
          setHeading(next);
        });
      } catch (e) {
        if (!cancelled) console.warn('[HeroCompass] heading unavailable', e);
      }
    })();
    return () => { cancelled = true; sub?.remove(); };
  }, []));

  // Two rotating layers, both unwrapped + spring-damped:
  //  needle → −heading (red stays on North)
  //  kaaba  → qibla − heading (Kaaba rides the rim at the Qibla bearing)
  const needleRot = useSharedValue(0);
  const kaabaRot  = useSharedValue(0);
  const needleUnwrap = useRef(0);
  const kaabaUnwrap  = useRef(0);

  useEffect(() => {
    const spin = (target: number, unwrap: { current: number }) => {
      const prev = unwrap.current;
      let diff = ((target - (prev % 360)) % 360 + 360) % 360;
      if (diff > 180) diff -= 360;
      unwrap.current = prev + diff;
      return unwrap.current;
    };
    needleRot.value = withSpring(spin(-heading, needleUnwrap), { damping: 14, stiffness: 110, mass: 0.7 });
    if (qibla != null) {
      kaabaRot.value = withSpring(spin(qibla - heading, kaabaUnwrap), { damping: 14, stiffness: 110, mass: 0.7 });
    }
  }, [heading, qibla, needleRot, kaabaRot]);

  const needleStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${needleRot.value}deg` }] }));
  const kaabaStyle  = useAnimatedStyle(() => ({ transform: [{ rotate: `${kaabaRot.value}deg` }] }));

  const offset  = qibla == null ? 999 : Math.abs(((heading - qibla + 540) % 360) - 180);
  const aligned = offset <= 5;

  return (
    <View style={{ width: size, height: size }}>
      <View style={StyleSheet.absoluteFill}>
        <SilverDial aligned={aligned} />
      </View>
      <Reanimated.View style={[StyleSheet.absoluteFill, needleStyle]}>
        <RoseNeedle />
      </Reanimated.View>
      <Reanimated.View style={[StyleSheet.absoluteFill, kaabaStyle]}>
        <RimKaaba aligned={aligned} />
      </Reanimated.View>

      {/* glass glint — static above everything */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
          <Path
            d={`M ${C - 32} ${C - 24} A 38 38 0 0 1 ${C + 6} ${C - 40}`}
            stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={3} fill="none" strokeLinecap="round"
          />
        </Svg>
      </View>

      {/* expand → full Qibla screen */}
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push('/(tabs)/qibla' as never);
        }}
        hitSlop={10}
        style={({ pressed }) => [styles.expandBtn, pressed && { opacity: 0.6 }]}
      >
        <Svg width={13} height={13} viewBox="0 0 14 14">
          <Path
            d="M 8.5 1 L 13 1 L 13 5.5 M 13 1 L 8 6 M 5.5 13 L 1 13 L 1 8.5 M 1 13 L 6 8"
            stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" fill="none"
          />
        </Svg>
      </Pressable>
    </View>
  );
}

export const HeroCompass = memo(HeroCompassBase);

const styles = StyleSheet.create({
  expandBtn: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
