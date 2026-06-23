/**
 * QiblaDial — live, premium physical Qibla compass (brass + gunmetal).
 *
 * Functional layer
 *  - Heading from `Location.watchHeadingAsync`: OS sensor fusion of the
 *    magnetometer + gyroscope + accelerometer, already corrected for local
 *    magnetic declination (trueHeading). Strictly more accurate and less
 *    jittery than reading the raw Magnetometer from expo-sensors.
 *  - Circular low-pass filter on incoming samples kills residual jitter.
 *  - Needle animates with a weighted spring: slight lag while turning, small
 *    overshoot and settle when the device stops — like a real damped needle.
 *  - Qibla bearing = great-circle bearing to the Kaaba (lib/qibla); falls
 *    back to Annaba, Algeria when no location has been stored (offline-first).
 *  - Sensor failure / missing permission never throws: the dial stays static
 *    at the Qibla bearing. Low OS calibration accuracy shows a small amber
 *    "∞" figure-8 hint on the dial.
 *
 * Visual layer (pure SVG, scales via viewBox)
 *  - Knurled brass outer rim → gunmetal inner bezel → ivory printed dial
 *  - Degree ring (5° minors, 30° majors + numerals), cardinal N/E/S/W
 *  - Weighted brass needle with a miniature Kaaba at the Qibla tip and a
 *    jeweled (ruby) center bearing on a brass cap
 *  - Domed-glass overlay: top-left specular highlight + soft vignette
 */

import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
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

import {
  AstrolabeFace,
  AstrolabeNeedle,
  DIAL_VB,
  GeometricFace,
  GeometricNeedle,
  MarbleFace,
  MarbleNeedle,
  MinimalFace,
  MinimalNeedle,
} from '@/components/compass/dials';
import { colors } from '@/constants/colors';
import { calculateQibla } from '@/lib/qibla';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

// Internal coordinate space — rendering scales via viewBox
const VB = 104;
const C  = VB / 2;

// Offline default: Annaba, Algeria — used until onboarding stores real coords
const FALLBACK = { lat: 36.9, lng: 7.7667 };

// Low-pass smoothing factor: 0 = frozen, 1 = raw sensor. 0.22 ≈ smooth but live.
const LPF_ALPHA = 0.22;

interface QiblaDialProps {
  size:      number;
  /** Backdrop mode dims the dial so overlaid text stays readable. */
  backdrop?: boolean;
  /** Static mode — skips heading subscription (no permission request). */
  static?:   boolean;
}

// ─── Static dial face ──────────────────────────────────────────────────────────

const KNURLS = Array.from({ length: 72 }, (_, i) => (i * 360) / 72);

const DEGREE_TICKS = Array.from({ length: 72 }, (_, i) => i * 5);

const CARDINALS: { deg: number; label: string; major: boolean }[] = [
  { deg: 0,   label: 'N', major: true  },
  { deg: 90,  label: 'E', major: false },
  { deg: 180, label: 'S', major: false },
  { deg: 270, label: 'W', major: false },
];

function polar(deg: number, r: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: C + r * Math.sin(rad), y: C - r * Math.cos(rad) };
}

function Dial({ aligned }: { aligned: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      <Defs>
        {/* Brushed-brass rim: light catches the top, falls dark below */}
        <LinearGradient id="qd-brass" x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0"    stopColor="#EBCD80" />
          <Stop offset="0.35" stopColor="#B08D45" />
          <Stop offset="0.7"  stopColor="#7A5E2A" />
          <Stop offset="1"    stopColor="#4A3817" />
        </LinearGradient>
        {/* Gunmetal inner bezel */}
        <LinearGradient id="qd-gunmetal" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#4C5A64" />
          <Stop offset="0.5" stopColor="#252E34" />
          <Stop offset="1" stopColor="#11171B" />
        </LinearGradient>
        {/* Ivory printed dial face, aged toward the edge */}
        <RadialGradient id="qd-face" cx="40%" cy="32%" r="85%">
          <Stop offset="0"   stopColor="#FAF5E6" />
          <Stop offset="0.6" stopColor="#EFE6CC" />
          <Stop offset="1"   stopColor="#D9CCAA" />
        </RadialGradient>
        {/* Brass center bearing cap */}
        <RadialGradient id="qd-cap" cx="38%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#F2DC9A" />
          <Stop offset="0.55" stopColor="#B08D45" />
          <Stop offset="1" stopColor="#5C4520" />
        </RadialGradient>
      </Defs>

      {/* Qibla-aligned halo */}
      {aligned && (
        <Circle cx={C} cy={C} r={C - 1} stroke={colors.success} strokeOpacity={0.6} strokeWidth={2} fill="none" />
      )}

      {/* Drop shadow gives the case weight */}
      <Ellipse cx={C} cy={C + 2.5} rx={C - 3} ry={C - 3.5} fill="#000" fillOpacity={0.35} />

      {/* Knurled brass casing */}
      <Circle cx={C} cy={C} r={C - 2.5} fill="url(#qd-brass)" />
      {KNURLS.map((deg, i) => {
        const a = polar(deg, C - 2.6);
        const b = polar(deg, C - 5.2);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={i % 2 === 0 ? 'rgba(0,0,0,0.38)' : 'rgba(255,236,180,0.30)'}
            strokeWidth={0.7}
          />
        );
      })}

      {/* Gunmetal inner bezel */}
      <Circle cx={C} cy={C} r={C - 5.5} fill="url(#qd-gunmetal)" stroke="rgba(0,0,0,0.5)" strokeWidth={0.5} />

      {/* Printed dial face */}
      <Circle cx={C} cy={C} r={C - 9} fill="url(#qd-face)" stroke="rgba(60,45,20,0.35)" strokeWidth={0.6} />
      {/* Carved inner shadow + signature gold hairline */}
      <Circle cx={C} cy={C} r={C - 9.8} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth={1.4} />
      <Circle cx={C} cy={C} r={C - 11.4} fill="none" stroke={colors.gold} strokeOpacity={0.35} strokeWidth={0.5} />

      {/* Degree ring: minor every 5°, major every 30° */}
      {DEGREE_TICKS.map((deg) => {
        const major = deg % 30 === 0;
        const a = polar(deg, C - 10);
        const b = polar(deg, major ? C - 14.5 : C - 12.2);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={major ? '#5C4A2E' : '#8A7A55'}
            strokeWidth={major ? 1 : 0.45}
            strokeLinecap="round"
          />
        );
      })}

      {/* Degree numerals every 30° (cardinals get letters instead) */}
      {DEGREE_TICKS.filter((d) => d % 30 === 0 && d % 90 !== 0).map((deg) => {
        const p = polar(deg, C - 19);
        return (
          <SvgText
            key={deg}
            x={p.x} y={p.y + 1.4}
            fill="#7A6A45" fontSize={3.8} fontFamily="Inter"
            textAnchor="middle"
          >
            {deg}
          </SvgText>
        );
      })}

      {/* Cardinals */}
      {CARDINALS.map(({ deg, label, major }) => {
        const p = polar(deg, C - 19.5);
        return (
          <SvgText
            key={label}
            x={p.x} y={p.y + 2.6}
            fill={major ? colors.teal.DEFAULT : '#4A3B22'}
            fontSize={major ? 8 : 6.5} fontWeight="bold"
            textAnchor="middle" fontFamily="Inter"
          >
            {label}
          </SvgText>
        );
      })}

      {/* North index triangle on the bezel */}
      <Path d={`M ${C} 6.8 L ${C - 2.2} 10.4 L ${C + 2.2} 10.4 Z`} fill="#C0392B" />

      {/* Inner hairline circle framing the rose */}
      <Circle cx={C} cy={C} r={26} fill="none" stroke="rgba(92,74,46,0.4)" strokeWidth={0.4} />

      {/* Faint 8-point rose */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const tip = polar(deg, 25);
        const l = polar(deg - 8, 7);
        const r = polar(deg + 8, 7);
        return (
          <Path
            key={deg}
            d={`M ${tip.x} ${tip.y} L ${l.x} ${l.y} L ${r.x} ${r.y} Z`}
            fill={deg % 90 === 0 ? 'rgba(15,76,76,0.14)' : 'rgba(92,74,46,0.10)'}
          />
        );
      })}

      {/* Brass center bearing (under the needle) */}
      <Circle cx={C} cy={C} r={6.2} fill="url(#qd-cap)" stroke="rgba(0,0,0,0.35)" strokeWidth={0.5} />
    </Svg>
  );
}

// ─── Needle (rotating layer) ───────────────────────────────────────────────────

function Needle({ aligned }: { aligned: boolean }) {
  const brassLight = aligned ? '#9FE3A8' : '#EBCD80';
  const brassDark  = aligned ? '#3E9A52' : '#8F6E2F';

  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      <Defs>
        <RadialGradient id="qd-jewelcap" cx="38%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#F2DC9A" />
          <Stop offset="0.6" stopColor="#A8862F" />
          <Stop offset="1" stopColor="#4A3817" />
        </RadialGradient>
      </Defs>

      {/* Needle shadow — offset to sell depth under the glass */}
      <Path
        d={`M ${C + 1.6} 18 L ${C + 4.6} ${C} L ${C + 1.6} ${VB - 23} L ${C - 1.4} ${C} Z`}
        fill="#000" fillOpacity={0.25}
      />

      {/* Qibla half: weighted brass kite, light/dark halves */}
      <Path d={`M ${C} 17 L ${C - 3.4} ${C - 4} L ${C} ${C} Z`} fill={brassDark} />
      <Path d={`M ${C} 17 L ${C + 3.4} ${C - 4} L ${C} ${C} Z`} fill={brassLight} />

      {/* Tail half: slim, ends in a round brass counterweight */}
      <Path d={`M ${C} ${C} L ${C - 2} ${C + 6} L ${C} ${VB - 24} Z`} fill="#23343F" />
      <Path d={`M ${C} ${C} L ${C + 2} ${C + 6} L ${C} ${VB - 24} Z`} fill="#3C5566" />
      <Circle cx={C} cy={VB - 23} r={2.6} fill="url(#qd-jewelcap)" stroke="rgba(0,0,0,0.3)" strokeWidth={0.4} />

      {/* Miniature Kaaba at the Qibla tip */}
      <Rect x={C - 3.4} y={9.2} width={6.8} height={6.8} rx={0.9}
        fill="#171210" stroke={colors.gold} strokeWidth={0.65} />
      {/* gold band (kiswah hizam) */}
      <Rect x={C - 3.4} y={11.4} width={6.8} height={1.3} fill={colors.gold} />
      {/* door hint */}
      <Rect x={C + 0.6} y={13.2} width={1.5} height={2.4} rx={0.3} fill="#C9A84C" fillOpacity={0.85} />

      {/* Jeweled bearing: brass cap + ruby pivot */}
      <Circle cx={C} cy={C} r={4.6} fill="url(#qd-jewelcap)" stroke="rgba(0,0,0,0.4)" strokeWidth={0.5} />
      <Circle cx={C} cy={C} r={1.9} fill="#B3122E" />
      <Circle cx={C - 0.6} cy={C - 0.7} r={0.6} fill="#FF9FB0" fillOpacity={0.9} />
    </Svg>
  );
}

// ─── Domed glass overlay (static, above the needle) ────────────────────────────

function Glass() {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${VB} ${VB}`}>
      {/* main specular highlight, top-left of the dome */}
      <Ellipse cx={C - 13} cy={C - 17} rx={21} ry={11.5}
        fill="#FFFFFF" fillOpacity={0.13} transform={`rotate(-18 ${C - 13} ${C - 17})`} />
      {/* thin counter-reflection, lower right */}
      <Path
        d={`M ${C + 30} ${C + 12} A 34 34 0 0 1 ${C + 8} ${C + 33}`}
        stroke="#FFFFFF" strokeOpacity={0.10} strokeWidth={2.4} fill="none" strokeLinecap="round"
      />
      {/* dome vignette: edge of the glass darkens slightly */}
      <Circle cx={C} cy={C} r={C - 9.8} stroke="#000" strokeOpacity={0.10} strokeWidth={2} fill="none" />
    </Svg>
  );
}

// ─── Component ─────────────────────────────────────────────────────────────────

function QiblaDialBase({ size, backdrop = false, static: isStatic = false }: QiblaDialProps) {
  const onboarding   = useAppStore((s) => s.onboarding);
  const compassStyle = useSettingsStore((s) => s.compassDialStyle);
  const [qibla, setQibla]       = useState<number | null>(null);
  const [heading, setHeading]   = useState(0);
  const [needsCal, setNeedsCal] = useState(false);

  // Qibla bearing — stored coords, else Annaba offline default
  useEffect(() => {
    const lat = onboarding.latitude ?? FALLBACK.lat;
    const lng = onboarding.longitude ?? FALLBACK.lng;
    setQibla(calculateQibla(lat, lng));
  }, [onboarding.latitude, onboarding.longitude]);

  // Heading subscription with circular low-pass filtering.
  // useFocusEffect (not useEffect): tab screens never unmount, so a mount-only
  // effect goes stale after navigating away and back — the compass would
  // freeze. This re-subscribes on every focus and tears the sensor down on
  // blur (also saves battery while the user is on other tabs).
  const lpRef = useRef<number | null>(null);
  useFocusEffect(useCallback(() => {
    if (isStatic || Platform.OS === 'web') return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      try {
        // Only read the existing permission — never pop a dialog from a dial.
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) return;
        sub = await Location.watchHeadingAsync((h) => {
          if (cancelled) return;
          const raw = (h.trueHeading != null && h.trueHeading >= 0) ? h.trueHeading : h.magHeading;
          const sample = ((raw % 360) + 360) % 360;

          // Circular low-pass: blend along the shortest arc so 359°→1°
          // doesn't spin the needle the long way round.
          const prev = lpRef.current;
          let next = sample;
          if (prev != null) {
            const delta = ((sample - prev + 540) % 360) - 180;
            next = (prev + LPF_ALPHA * delta + 360) % 360;
          }
          lpRef.current = next;
          setHeading(next);

          // OS calibration level: 3 high · 2 medium · 1 low · ≤0 unreliable.
          // Low levels → prompt the figure-8 motion.
          setNeedsCal(h.accuracy <= 1);
        });
      } catch (e) {
        // Sensor unavailable / native failure — dial stays static at the
        // Qibla bearing instead of crashing with an unhandled rejection.
        if (!cancelled) console.warn('[QiblaDial] heading unavailable', e);
      }
    })();
    // Blur cleanup: stop the sensor the moment the screen loses focus
    return () => { cancelled = true; sub?.remove(); };
  }, [isStatic]));

  // Needle = qibla − heading, unwrapped so it never spins the long way,
  // driven by a weighted spring: real lag while moving, overshoot + settle.
  const needle = useSharedValue(0);
  const unwrap = useRef(0);
  useEffect(() => {
    if (qibla == null) return;
    const target = qibla - heading;
    const prev = unwrap.current;
    let diff = ((target - (prev % 360)) % 360 + 360) % 360;
    if (diff > 180) diff -= 360;
    unwrap.current = prev + diff;
    needle.value = withSpring(unwrap.current, {
      damping: 14,       // under-damped: small realistic overshoot
      stiffness: 110,
      mass: 0.7,         // the needle has weight
    });
  }, [qibla, heading, needle]);

  const needleStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${needle.value}deg` }] }));

  const offset  = qibla == null ? 999 : Math.abs(((heading - qibla + 540) % 360) - 180);
  const aligned = !isStatic && offset <= 5;

  return (
    <View
      style={{
        width: size,
        height: size,
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: backdrop ? 0.55 : 1,
      }}
    >
      {/* Static face layer — dial variant follows the settings store */}
      <View style={StyleSheet.absoluteFill}>
        {compassStyle === 'classic' && <Dial aligned={aligned} />}
        {compassStyle === 'minimal' && (
          <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
            <MinimalFace aligned={aligned} />
          </Svg>
        )}
        {compassStyle === 'geometric' && (
          <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
            <GeometricFace aligned={aligned} />
          </Svg>
        )}
        {compassStyle === 'astrolabe' && (
          <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
            <AstrolabeFace aligned={aligned} />
          </Svg>
        )}
        {compassStyle === 'marble' && (
          <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
            <MarbleFace aligned={aligned} />
          </Svg>
        )}
      </View>

      {/* Rotating needle layer — style-matched needle, same spring physics */}
      <Reanimated.View style={[StyleSheet.absoluteFill, needleStyle]}>
        {compassStyle === 'classic' && <Needle aligned={aligned} />}
        {compassStyle === 'minimal' && (
          <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
            <MinimalNeedle aligned={aligned} />
          </Svg>
        )}
        {compassStyle === 'geometric' && (
          <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
            <GeometricNeedle aligned={aligned} />
          </Svg>
        )}
        {compassStyle === 'astrolabe' && (
          <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
            <AstrolabeNeedle aligned={aligned} />
          </Svg>
        )}
        {compassStyle === 'marble' && (
          <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
            <MarbleNeedle aligned={aligned} />
          </Svg>
        )}
      </Reanimated.View>

      {/* Domed glass — physical-compass effect, classic only */}
      {compassStyle === 'classic' && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Glass />
        </View>
      )}

      {/* Calibration hint: figure-8 the device when the OS reports low accuracy */}
      {needsCal && !isStatic && (
        <View
          style={{
            position: 'absolute',
            bottom: size * 0.1,
            alignSelf: 'center',
            backgroundColor: 'rgba(0,0,0,0.55)',
            borderRadius: 999,
            paddingHorizontal: size * 0.06,
            paddingVertical: 1,
          }}
        >
          <Text style={{ color: colors.warning, fontSize: Math.max(9, size * 0.1), fontWeight: '700' }}>
            ∞
          </Text>
        </View>
      )}
    </View>
  );
}

export const QiblaDial = memo(QiblaDialBase);
