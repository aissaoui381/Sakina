import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  AstrolabeDial,
  GeometricDial,
  MarbleDial,
  MinimalDial,
  type ComposedDialProps,
} from '@/components/compass/dials';
import { AppIcon } from '@/components/ui/Icon';
import { type AppColors } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { calculateQibla, distanceToKaabaKm } from '@/lib/qibla';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore, type CompassDialStyle } from '@/stores/useSettingsStore';

// ─── Responsive sizing ─────────────────────────────────────────────────────────

const { width: SCREEN_W } = Dimensions.get('window');
const COMPASS_SIZE = Math.min(SCREEN_W - 48, 300);
const CX = COMPASS_SIZE / 2;
const CY = COMPASS_SIZE / 2;
const OUTER_R = COMPASS_SIZE * 0.453;  // outer bezel edge  ≈ 136 @ 300px
const BEZEL_W = COMPASS_SIZE * 0.067;  // bezel ring width  ≈  20 @ 300px
const FACE_R  = OUTER_R - BEZEL_W;     // rotating face radius ≈ 116

// ─── Pure helpers ──────────────────────────────────────────────────────────────

function polar(deg: number, r: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.sin(rad), y: CY - r * Math.cos(rad) };
}

function getCardinalAr(angle: number): string {
  const dirs = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
  return dirs[Math.round((angle % 360) / 45) % 8];
}

// Cardinal markers on the dial face
const CARDINALS = [
  { deg: 0,   label: 'N',  isN: true,  major: true  },
  { deg: 45,  label: 'NE', isN: false, major: false },
  { deg: 90,  label: 'E',  isN: false, major: false },
  { deg: 135, label: 'SE', isN: false, major: false },
  { deg: 180, label: 'S',  isN: false, major: false },
  { deg: 225, label: 'SW', isN: false, major: false },
  { deg: 270, label: 'W',  isN: false, major: false },
  { deg: 315, label: 'NW', isN: false, major: false },
];

// Ticks at every 5° — labeled / major / minor determined inside
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);

// ─── Sensor + Qibla hook ──────────────────────────────────────────────────────

type Accuracy = 'accurate' | 'calibrate' | 'unreliable';

interface QiblaState {
  heading: number;
  qiblaAngle: number;
  distanceKm: number;
  accuracy: Accuracy;
  hasLocation: boolean;
  locationLoading: boolean;
}

function useQiblaCompass(): QiblaState {
  const onboarding = useAppStore((s) => s.onboarding);

  const [state, setState] = useState<QiblaState>({
    heading: 0, qiblaAngle: 0, distanceKm: 0,
    accuracy: 'calibrate', hasLocation: false, locationLoading: true,
  });

  useEffect(() => {
    async function resolveLocation() {
      let lat = onboarding.latitude  ?? 0;
      let lng = onboarding.longitude ?? 0;
      if (!lat || !lng) {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            lat = pos.coords.latitude;
            lng = pos.coords.longitude;
          }
        } catch (e) { console.warn('[Qibla] location unavailable', e); }
      }
      if (lat && lng) {
        setState((p) => ({
          ...p,
          qiblaAngle: calculateQibla(lat, lng),
          distanceKm: distanceToKaabaKm(lat, lng),
          hasLocation: true,
          locationLoading: false,
        }));
      } else {
        setState((p) => ({ ...p, locationLoading: false }));
      }
    }
    void resolveLocation();
  }, [onboarding.latitude, onboarding.longitude]);

  const lpRef = useRef<number | null>(null);
  useFocusEffect(useCallback(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    async function startHeading() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted' || cancelled) return;
        sub = await Location.watchHeadingAsync((h) => {
          if (cancelled) return;
          const raw   = (h.trueHeading != null && h.trueHeading >= 0) ? h.trueHeading : h.magHeading;
          const sample = ((raw % 360) + 360) % 360;
          // Circular low-pass — blends along shortest arc to kill jitter
          const prev = lpRef.current;
          let heading = sample;
          if (prev != null) {
            const delta = ((sample - prev + 540) % 360) - 180;
            heading = (prev + 0.22 * delta + 360) % 360;
          }
          lpRef.current = heading;
          let accuracy: Accuracy = 'accurate';
          if (h.accuracy <= 0)       accuracy = 'unreliable';
          else if (h.accuracy === 1) accuracy = 'calibrate';
          setState((p) => ({ ...p, heading, accuracy }));
        });
      } catch (e) {
        if (!cancelled) {
          console.warn('[Qibla] heading unavailable', e);
          setState((p) => ({ ...p, accuracy: 'unreliable' }));
        }
      }
    }
    void startHeading();
    return () => { cancelled = true; sub?.remove(); };
  }, []));

  return state;
}

// ─── CalibrationAnimation ─────────────────────────────────────────────────────

function CalibrationAnimation({ colors, styles }: { colors: AppColors; styles: ReturnType<typeof makeStyles> }) {
  const rotate = useSharedValue(0);
  useEffect(() => {
    rotate.value = withRepeat(
      withSequence(
        withTiming( 40, { duration: 700, easing: Easing.inOut(Easing.sin) }),
        withTiming(-40, { duration: 700, easing: Easing.inOut(Easing.sin) }),
      ),
      -1, false,
    );
  }, [rotate]);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotate.value}deg` }] }));
  return (
    <View style={styles.calibrationWrap}>
      <Animated.View style={animStyle}>
        <AppIcon name="phone" size={36} color={colors.warning} />
      </Animated.View>
      <Text style={styles.calibrationText}>حرّك هاتفك على شكل رقم 8 للمعايرة</Text>
    </View>
  );
}

// ─── Layer 1: Silver Metallic Bezel (static, never rotates) ──────────────────

function SilverBezel() {
  const R  = OUTER_R;
  const r  = FACE_R;
  const KNURLS = Array.from({ length: 96 }, (_, i) => (i * 360) / 96);

  // Ring shape: outer CW arc + inner CCW arc with evenodd fill
  const ringPath = [
    `M ${CX - R} ${CY}`,
    `A ${R} ${R} 0 1 1 ${CX + R} ${CY}`,
    `A ${R} ${R} 0 1 1 ${CX - R} ${CY}`,
    `M ${CX - r} ${CY}`,
    `A ${r} ${r} 0 1 0 ${CX + r} ${CY}`,
    `A ${r} ${r} 0 1 0 ${CX - r} ${CY}`,
    'Z',
  ].join(' ');

  return (
    <Svg width={COMPASS_SIZE} height={COMPASS_SIZE} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="sv-silver" x1="0.1" y1="0" x2="0.9" y2="1">
          <Stop offset="0"    stopColor="#F8F8F8" />
          <Stop offset="0.10" stopColor="#E2E2E2" />
          <Stop offset="0.25" stopColor="#C8C8C8" />
          <Stop offset="0.40" stopColor="#EBEBEB" />
          <Stop offset="0.55" stopColor="#B8B8B8" />
          <Stop offset="0.70" stopColor="#D6D6D6" />
          <Stop offset="0.85" stopColor="#A4A4A4" />
          <Stop offset="1"    stopColor="#CACACA" />
        </LinearGradient>
      </Defs>

      {/* Drop shadow */}
      <Ellipse cx={CX} cy={CY + 9} rx={R} ry={R * 0.96} fill="rgba(0,0,0,0.45)" />

      {/* Silver ring body */}
      <Path d={ringPath} fill="url(#sv-silver)" fillRule="evenodd" />

      {/* Knurling texture — alternating dark/light lines across bezel width */}
      {KNURLS.map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        const ax  = CX + R       * Math.sin(rad);
        const ay  = CY - R       * Math.cos(rad);
        const bx  = CX + (R - 11) * Math.sin(rad);
        const by  = CY - (R - 11) * Math.cos(rad);
        return (
          <Line
            key={i} x1={ax} y1={ay} x2={bx} y2={by}
            stroke={i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.28)'}
            strokeWidth={1.3}
          />
        );
      })}

      {/* Inner bevel — highlight then shadow */}
      <Circle cx={CX} cy={CY} r={r + 1.5} fill="none" stroke="rgba(255,255,255,0.60)" strokeWidth={2} />
      <Circle cx={CX} cy={CY} r={r - 0.5} fill="none" stroke="rgba(0,0,0,0.32)"       strokeWidth={1.5} />

      {/* Signature gold accent ring — premium two-tone seam */}
      <Circle cx={CX} cy={CY} r={r + 0.4} fill="none" stroke="#C9A84C" strokeOpacity={0.55} strokeWidth={1} />

      {/* Outer rim highlight (top-left arc) */}
      <Circle cx={CX} cy={CY} r={R - 0.5} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={1} />

      {/* Fixed North triangle on bezel — red reference notch */}
      <Path
        d={`M ${CX} ${CY - R + 3} L ${CX - 6} ${CY - R + 15} L ${CX + 6} ${CY - R + 15} Z`}
        fill="#CC2222"
        stroke="rgba(0,0,0,0.35)"
        strokeWidth={0.8}
      />
    </Svg>
  );
}

// ─── Layer 2: Rotating Dial Face ─────────────────────────────────────────────

function DialFace() {
  const R = FACE_R;
  // Needle proportions
  const nLen = R * 0.73;    // north (red) arm length
  const sLen = R * 0.56;    // south (blue) arm length
  const nWid = R * 0.068;   // half-width at pivot
  // Center cap radius
  const capR = R * 0.092;

  return (
    <Svg width={COMPASS_SIZE} height={COMPASS_SIZE}>
      <Defs>
        <RadialGradient id="df-ivory" cx="40%" cy="32%" r="82%">
          <Stop offset="0"   stopColor="#FFFFFF" />
          <Stop offset="0.55" stopColor="#F6F4EE" />
          <Stop offset="1"    stopColor="#E8E3D6" />
        </RadialGradient>
        <LinearGradient id="df-red-l" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#881111" />
          <Stop offset="1" stopColor="#CC2222" />
        </LinearGradient>
        <LinearGradient id="df-red-r" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#CC2222" />
          <Stop offset="1" stopColor="#EE3333" />
        </LinearGradient>
        <LinearGradient id="df-blue-l" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#1033AA" />
          <Stop offset="1" stopColor="#2255CC" />
        </LinearGradient>
        <LinearGradient id="df-blue-r" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#2255CC" />
          <Stop offset="1" stopColor="#3366DD" />
        </LinearGradient>
        <RadialGradient id="df-cap" cx="38%" cy="35%" r="78%">
          <Stop offset="0"   stopColor="#FFFFFF" />
          <Stop offset="0.6" stopColor="#E8E8E8" />
          <Stop offset="1"   stopColor="#C8C8C8" />
        </RadialGradient>
      </Defs>

      {/* Ivory face */}
      <Circle cx={CX} cy={CY} r={R} fill="url(#df-ivory)" />
      <Circle cx={CX} cy={CY} r={R - 1} fill="none" stroke="rgba(0,0,0,0.10)" strokeWidth={1} />
      {/* Carved inner shadow for depth + faint gold hairline */}
      <Circle cx={CX} cy={CY} r={R - 2.4} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth={2.2} />
      <Circle cx={CX} cy={CY} r={R - 5} fill="none" stroke="#C9A84C" strokeOpacity={0.30} strokeWidth={0.7} />

      {/* ── Degree ticks ── */}
      {TICKS.map((deg) => {
        const is20 = deg % 20 === 0;
        const is90 = deg % 90 === 0;
        const is45 = deg % 45 === 0;
        const len  = is90 ? 13 : is45 ? 10 : is20 ? 7 : 4;
        const sw   = is90 ? 2.0 : is20 ? 1.5 : 0.8;
        const col  = is90 ? '#222222' : is20 ? '#555555' : '#BBBBBB';
        const outerPt = polar(deg, R - 4);
        const innerPt = polar(deg, R - 4 - len);
        return (
          <Line key={deg}
            x1={outerPt.x} y1={outerPt.y}
            x2={innerPt.x} y2={innerPt.y}
            stroke={col} strokeWidth={sw} strokeLinecap="round"
          />
        );
      })}

      {/* ── Degree numerals every 20°, skip cardinal positions ── */}
      {TICKS.filter((d) => d % 20 === 0 && d % 45 !== 0).map((deg) => {
        const p = polar(deg, R - 25);
        return (
          <SvgText key={deg}
            x={p.x} y={p.y + 4}
            fill="#666666"
            fontSize={COMPASS_SIZE * 0.033}
            fontFamily="Inter"
            textAnchor="middle"
          >
            {deg}
          </SvgText>
        );
      })}

      {/* ── Cardinal labels ── */}
      {CARDINALS.map(({ deg, label, isN, major }) => {
        const labelR = major ? R - 32 : R - 28;
        const p      = polar(deg, labelR);
        return (
          <SvgText key={label}
            x={p.x} y={p.y + (major ? 8 : 5.5)}
            fill={isN ? '#CC2222' : '#1A1A1A'}
            fontSize={major ? COMPASS_SIZE * 0.075 : COMPASS_SIZE * 0.047}
            fontWeight={major ? 'bold' : '700'}
            fontFamily="Inter"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}

      {/* Hairline reference circle */}
      <Circle cx={CX} cy={CY} r={nLen * 0.34} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth={0.8} />

      {/* 8-point rose lines (subtle) */}
      {[0, 45, 90, 135].map((deg) => {
        const a = polar(deg, nLen * 0.33);
        const b = polar(deg + 180, nLen * 0.33);
        return <Line key={deg} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
          stroke="rgba(0,0,0,0.06)" strokeWidth={0.8} />;
      })}

      {/* ── Compass needle shadow ── */}
      <Path
        d={[
          `M ${CX}        ${CY - nLen}`,
          `L ${CX + nWid} ${CY}`,
          `L ${CX}        ${CY + sLen}`,
          `L ${CX - nWid} ${CY} Z`,
        ].join(' ')}
        fill="rgba(0,0,0,0.18)"
        transform="translate(3, 5)"
      />

      {/* ── North (red) half — two triangular facets for 3D effect ── */}
      <Path
        d={`M ${CX} ${CY - nLen} L ${CX - nWid} ${CY} L ${CX} ${CY} Z`}
        fill="url(#df-red-l)"
      />
      <Path
        d={`M ${CX} ${CY - nLen} L ${CX + nWid} ${CY} L ${CX} ${CY} Z`}
        fill="url(#df-red-r)"
      />
      {/* sheen line on north half */}
      <Line
        x1={CX - nWid * 0.15} y1={CY - nLen + 4}
        x2={CX - nWid * 0.6}  y2={CY - 6}
        stroke="rgba(255,255,255,0.35)" strokeWidth={1} strokeLinecap="round"
      />

      {/* ── South (blue) half ── */}
      <Path
        d={`M ${CX} ${CY} L ${CX - nWid} ${CY} L ${CX} ${CY + sLen} Z`}
        fill="url(#df-blue-l)"
      />
      <Path
        d={`M ${CX} ${CY} L ${CX + nWid} ${CY} L ${CX} ${CY + sLen} Z`}
        fill="url(#df-blue-r)"
      />

      {/* ── Center cap ── */}
      <Circle cx={CX} cy={CY} r={capR}          fill="url(#df-cap)" stroke="#BBBBBB" strokeWidth={1.5} />
      <Circle cx={CX} cy={CY} r={capR * 0.45}   fill="#DEDEDE" />
      {/* specular highlight */}
      <Circle
        cx={CX - capR * 0.28} cy={CY - capR * 0.30}
        r={capR * 0.28}
        fill="rgba(255,255,255,0.80)"
      />
    </Svg>
  );
}

// ─── Layer 3: Kaaba Overlay (independent Qibla rotation) ─────────────────────

function KaabaOverlay({ aligned }: { aligned: boolean }) {
  const R   = FACE_R;
  const ksz = COMPASS_SIZE * 0.12;       // Kaaba icon size ≈ 36
  const ky  = CY - R - ksz * 0.15;      // icon center Y (just above face rim)
  const kaabaColor = aligned ? '#4CAF50' : '#C9A84C';
  const glowOpacity = aligned ? 0.45 : 0.28;

  return (
    <Svg width={COMPASS_SIZE} height={COMPASS_SIZE} style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Alignment glow ring */}
      {aligned && (
        <Circle cx={CX} cy={CY} r={R + 5}
          stroke="#4CAF50" strokeOpacity={0.65} strokeWidth={2.5} fill="none" />
      )}

      {/* Dashed arm from center to Kaaba */}
      <Line
        x1={CX} y1={CY}
        x2={CX} y2={CY - R + 6}
        stroke={kaabaColor} strokeOpacity={0.38} strokeWidth={1.4}
        strokeDasharray="5 4"
      />

      {/* Icon backing circle */}
      <Circle
        cx={CX} cy={ky}
        r={ksz * 0.58}
        fill={kaabaColor} fillOpacity={glowOpacity}
        stroke={kaabaColor} strokeWidth={1.8}
      />

      {/* Kaaba body */}
      <Rect
        x={CX - ksz * 0.29} y={ky - ksz * 0.44}
        width={ksz * 0.58}  height={ksz * 0.52}
        rx={2.5}
        fill="#1A1008"
        stroke={kaabaColor} strokeWidth={1.6}
      />
      {/* Kiswah gold band */}
      <Rect
        x={CX - ksz * 0.29} y={ky - ksz * 0.28}
        width={ksz * 0.58}  height={ksz * 0.10}
        fill={kaabaColor}
      />
      {/* Door */}
      <Rect
        x={CX + ksz * 0.03} y={ky - ksz * 0.14}
        width={ksz * 0.14}  height={ksz * 0.22}
        rx={1.5}
        fill={kaabaColor} fillOpacity={0.80}
      />

      {/* Pointer triangle at rim */}
      <Path
        d={`M ${CX} ${CY - R + 7} L ${CX - 6} ${CY - R - 5} L ${CX + 6} ${CY - R - 5} Z`}
        fill={kaabaColor}
        fillOpacity={0.90}
      />
    </Svg>
  );
}

// ─── Glass dome (static, mimics convex glass reflection) ─────────────────────

function GlassDome() {
  const R  = FACE_R;
  const ox = CX - COMPASS_SIZE * 0.11;
  const oy = CY - COMPASS_SIZE * 0.15;
  return (
    <Svg width={COMPASS_SIZE} height={COMPASS_SIZE} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Ellipse
        cx={ox} cy={oy}
        rx={COMPASS_SIZE * 0.18} ry={COMPASS_SIZE * 0.096}
        fill="#FFFFFF" fillOpacity={0.11}
        transform={`rotate(-22 ${ox} ${oy})`}
      />
      <Path
        d={`M ${CX + R * 0.74} ${CY + R * 0.30} A ${R} ${R} 0 0 1 ${CX + R * 0.20} ${CY + R}`}
        stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={5}
        fill="none" strokeLinecap="round"
      />
      <Circle cx={CX} cy={CY} r={R} stroke="rgba(0,0,0,0.08)" strokeWidth={4} fill="none" />
    </Svg>
  );
}

// ─── Compass tab ──────────────────────────────────────────────────────────────

interface CompassTabProps {
  compassState: QiblaState;
  compassStyle: CompassDialStyle;
  colors: AppColors;
  styles: ReturnType<typeof makeStyles>;
}

function QiblaCompassTab({ compassState, compassStyle, colors, styles }: CompassTabProps) {
  const { heading, qiblaAngle, distanceKm: km, accuracy, hasLocation, locationLoading } = compassState;

  const offset    = Math.abs(((heading - qiblaAngle + 540) % 360) - 180);
  const isAligned = hasLocation && accuracy !== 'unreliable' && offset <= 4;

  const wasAlignedRef = useRef(false);
  useEffect(() => {
    if (isAligned && !wasAlignedRef.current)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  // ── Dial rotation: -heading ────────────────────────────────────────────────
  const compassRot   = useSharedValue(0);
  const dialUnwrap   = useRef(0);

  // ── Kaaba overlay rotation: qiblaAngle - heading ──────────────────────────
  const kaabaRot     = useSharedValue(0);
  const kaabaUnwrap  = useRef(0);

  useEffect(() => {
    // Dial (-heading) — unwrap to avoid 0↔360 spin
    const prevD    = dialUnwrap.current;
    const prevDNrm = ((prevD % 360) + 360) % 360;
    let diffD      = ((heading - prevDNrm) + 360) % 360;
    if (diffD > 180) diffD -= 360;
    const nextD    = prevD + diffD;
    dialUnwrap.current = nextD;
    compassRot.value   = withTiming(-nextD, { duration: 150, easing: Easing.out(Easing.quad) });

    // Kaaba (qiblaAngle - heading)
    const rawK     = qiblaAngle - heading;
    const prevK    = kaabaUnwrap.current;
    const prevKNrm = ((prevK % 360) + 360) % 360;
    let diffK      = ((rawK - prevKNrm) + 360) % 360;
    if (diffK > 180) diffK -= 360;
    const nextK    = prevK + diffK;
    kaabaUnwrap.current = nextK;
    kaabaRot.value      = withTiming(nextK, { duration: 150, easing: Easing.out(Easing.quad) });
  }, [heading, qiblaAngle, compassRot, kaabaRot]);

  const dialStyle  = useAnimatedStyle(() => ({ transform: [{ rotate: `${compassRot.value}deg` }] }));
  const kaabaStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${kaabaRot.value}deg`  }] }));

  const accuracyColor = accuracy === 'accurate' ? colors.success
    : accuracy === 'calibrate' ? colors.warning : colors.error;
  const accuracyLabel = accuracy === 'accurate' ? 'دقيق'
    : accuracy === 'calibrate' ? 'يحتاج معايرة' : 'غير موثوق';

  if (locationLoading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color={colors.teal.bright} />
        <Text style={styles.stateText}>تحديد الموقع...</Text>
      </View>
    );
  }

  if (!hasLocation) {
    return (
      <View style={styles.centerState}>
        <AppIcon name="location" size={48} color={colors.text.muted} />
        <Text style={styles.stateText}>لم يتم تحديد موقعك</Text>
        <Text style={styles.stateSubtext}>فعّل الموقع من الإعدادات</Text>
      </View>
    );
  }

  return (
    <View style={styles.compassTab}>

      {/* ── Compass wrapper — 3-layer stack for classic, single for others ── */}
      <View style={styles.compassWrapper}>
        {compassStyle === 'classic' ? (
          <>
            {/* Layer 1: Static silver bezel */}
            <SilverBezel />

            {/* Layer 2: Rotating dial face (-heading) */}
            <Animated.View style={[StyleSheet.absoluteFill, dialStyle]}>
              <DialFace />
            </Animated.View>

            {/* Layer 3: Kaaba overlay (qibla - heading) */}
            <Animated.View style={[StyleSheet.absoluteFill, kaabaStyle]}>
              <KaabaOverlay aligned={isAligned} />
            </Animated.View>

            {/* Static glass dome reflection */}
            <GlassDome />
          </>
        ) : (
          // Minimal / Geometric / Astrolabe / Marble: needle embedded in SVG, single animated layer
          <Animated.View style={dialStyle}>
            {(() => {
              const Dial = NON_CLASSIC_DIALS[compassStyle as Exclude<CompassDialStyle, 'classic'>];
              return <Dial size={COMPASS_SIZE} qiblaAngle={qiblaAngle} aligned={isAligned} />;
            })()}
          </Animated.View>
        )}
      </View>

      {/* Bearing readout chip */}
      <View style={styles.bearingChip} pointerEvents="none">
        <Text style={[styles.degreesText, isAligned && { color: colors.success }]}>
          {Math.round(qiblaAngle)}°
        </Text>
        <Text style={styles.directionText}>{getCardinalAr(qiblaAngle)}</Text>
      </View>

      {/* Alignment banner / calibration hint */}
      {isAligned ? (
        <View style={[styles.alignedBanner, { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }]}>
          <AppIcon name="check" size={18} color={colors.success} strokeWidth={2.5} />
          <Text style={styles.alignedText}>أنت تواجه القبلة</Text>
        </View>
      ) : (
        accuracy !== 'accurate' && <CalibrationAnimation colors={colors} styles={styles} />
      )}

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <View style={[styles.accuracyDot, { backgroundColor: accuracyColor }]} />
          <Text style={styles.statLabel}>{accuracyLabel}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <AppIcon name="kaaba" size={20} color={colors.gold} />
          <View>
            <Text style={styles.statLabel}>مكة المكرمة</Text>
            <Text style={styles.statValue}>{Math.round(km).toLocaleString()} كم</Text>
          </View>
        </View>
      </View>

      <Text style={styles.qiblaLabel}>اتجاه القبلة</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

const COMPASS_STYLES: { key: CompassDialStyle; label: string }[] = [
  { key: 'classic',   label: 'كلاسيك'    },
  { key: 'minimal',   label: 'بسيط'      },
  { key: 'geometric', label: 'هندسي'     },
  { key: 'astrolabe', label: 'الأسطرلاب' },
  { key: 'marble',    label: 'رخام'      },
];

// Full-size composed dial for every non-classic style (classic uses a 3-layer stack)
const NON_CLASSIC_DIALS: Record<
  Exclude<CompassDialStyle, 'classic'>,
  ComponentType<ComposedDialProps>
> = {
  minimal:   MinimalDial,
  geometric: GeometricDial,
  astrolabe: AstrolabeDial,
  marble:    MarbleDial,
};

export default function QiblaScreen() {
  const colors       = useTheme();
  const styles       = useMemo(() => makeStyles(colors), [colors]);
  const compassStyle    = useSettingsStore((s) => s.compassDialStyle);
  const setCompassStyle = useSettingsStore((s) => s.setCompassDialStyle);
  const onboarding   = useAppStore((s) => s.onboarding);
  const compassState = useQiblaCompass();

  const handleStyle = useCallback((style: CompassDialStyle) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCompassStyle(style);
  }, [setCompassStyle]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>القبلة</Text>
        <Text style={styles.headerSub}>
          {compassState.hasLocation && onboarding.city ? onboarding.city : ''}
        </Text>
      </View>

      {/* Style picker — horizontal scroll keeps all 5 chips reachable */}
      <Animated.View style={styles.pickerWrap} entering={FadeIn.duration(200)}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.styleGroup}
        >
          {COMPASS_STYLES.map(({ key, label }) => {
            const active = compassStyle === key;
            return (
              <Pressable
                key={key}
                style={[styles.styleBtn, active && styles.styleBtnActive]}
                onPress={() => handleStyle(key)}
                accessibilityRole="button"
                accessibilityLabel={label}
              >
                <Text style={[styles.styleBtnLabel, active && styles.styleBtnLabelActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </Animated.View>

      <QiblaCompassTab
        compassState={compassState}
        compassStyle={compassStyle}
        colors={colors}
        styles={styles}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: AppColors) { return StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg.primary },

  header: { alignItems: 'center', paddingVertical: 12 },
  headerTitle: { color: c.text.primary, fontFamily: 'Amiri', fontSize: 22, fontWeight: 'bold' },
  headerSub:   { color: c.text.muted,   fontFamily: 'Amiri', fontSize: 13, marginTop: 2 },

  pickerWrap: { marginBottom: 16 },
  styleGroup: {
    flexDirection: 'row', gap: 8,
    paddingHorizontal: 20, flexGrow: 1, justifyContent: 'center',
  },
  styleBtn: {
    height: 32, paddingHorizontal: 14, borderRadius: 16,
    backgroundColor: c.bg.card, borderWidth: 1, borderColor: c.text.muted,
    alignItems: 'center', justifyContent: 'center',
  },
  styleBtnActive: { backgroundColor: c.teal.DEFAULT, borderColor: c.teal.bright },
  styleBtnLabel:       { color: c.teal.bright,    fontFamily: 'Amiri', fontSize: 13, fontWeight: '600' },
  styleBtnLabelActive: { color: c.text.primary },

  compassTab: { flex: 1, alignItems: 'center', paddingTop: 8 },
  compassWrapper: {
    width: COMPASS_SIZE, height: COMPASS_SIZE,
    alignItems: 'center', justifyContent: 'center',
  },

  bearingChip: {
    flexDirection: 'row-reverse', alignItems: 'baseline', gap: 8, marginTop: 14,
    backgroundColor: c.bg.card, borderWidth: 1, borderColor: c.border,
    borderRadius: 999, paddingHorizontal: 18, paddingVertical: 6,
  },
  degreesText:  { color: c.teal.bright,    fontFamily: 'Inter', fontSize: 22, fontWeight: 'bold' },
  directionText:{ color: c.text.secondary, fontFamily: 'Amiri', fontSize: 14 },

  statsRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: c.bg.card, borderRadius: 14, borderWidth: 1, borderColor: c.border,
    paddingHorizontal: 24, paddingVertical: 14,
    marginTop: 20, marginHorizontal: 24, gap: 16,
  },
  statItem:    { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statDivider: { width: 1, height: 36, backgroundColor: c.border },
  accuracyDot: { width: 10, height: 10, borderRadius: 5 },
  kaabaIcon:   { fontSize: 22 },
  statLabel:   { color: c.text.secondary, fontFamily: 'Amiri', fontSize: 13 },
  statValue:   { color: c.text.primary,   fontFamily: 'Inter', fontSize: 15, fontWeight: '600', marginTop: 1 },
  qiblaLabel:  { color: c.text.muted, fontFamily: 'Amiri', fontSize: 14, marginTop: 12 },

  alignedBanner: {
    marginTop: 14,
    backgroundColor: `${c.success}22`, borderWidth: 1, borderColor: c.success,
    borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10,
  },
  alignedText: { color: c.success, fontFamily: 'Amiri', fontSize: 16, fontWeight: 'bold', textAlign: 'center' },

  calibrationWrap: { alignItems: 'center', marginTop: 12, gap: 6 },
  calibrationPhone: { fontSize: 36 },
  calibrationText:  { color: c.warning, fontFamily: 'Amiri', fontSize: 13, textAlign: 'center' },

  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  stateIcon:    { fontSize: 48, marginBottom: 4 },
  stateText:    { color: c.text.secondary, fontFamily: 'Amiri', fontSize: 18, textAlign: 'center' },
  stateSubtext: { color: c.text.muted,     fontFamily: 'Amiri', fontSize: 14, textAlign: 'center' },
}); }
