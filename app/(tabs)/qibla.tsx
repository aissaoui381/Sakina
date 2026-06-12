import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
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
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MapView, { Marker, Polyline } from 'react-native-maps';

import { GeometricDial, MinimalDial } from '@/components/compass/dials';
import { colors } from '@/constants/colors';
import { calculateQibla, distanceToKaabaKm, KAABA } from '@/lib/qibla';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore, type CompassDialStyle } from '@/stores/useSettingsStore';

// ─── Constants ────────────────────────────────────────────────────────────────

const COMPASS_SIZE = 280;
const CX = COMPASS_SIZE / 2;   // 140
const CY = COMPASS_SIZE / 2;   // 140
const OUTER_R = 128;

// ─── Pure math ────────────────────────────────────────────────────────────────

function getCardinalAr(angle: number): string {
  const dirs = ['ش', 'ش.ش', 'ش', 'ش.ج', 'ج', 'ج.غ', 'غ', 'ش.غ'];
  // N, NNE, NE, SE, S, SW, W, NW in Arabic shorthand
  const full = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
  void dirs; // suppress unused warning
  return full[Math.round((angle % 360) / 45) % 8];
}

// ─── Hook: compass heading + accuracy ─────────────────────────────────────────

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
    heading: 0,
    qiblaAngle: 0,
    distanceKm: 0,
    accuracy: 'calibrate',
    hasLocation: false,
    locationLoading: true,
  });

  // Resolve location: prefer stored coords, fall back to live GPS
  useEffect(() => {
    async function resolveLocation() {
      let lat = onboarding.latitude ?? 0;
      let lng = onboarding.longitude ?? 0;

      if (!lat || !lng) {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            lat = pos.coords.latitude;
            lng = pos.coords.longitude;
          }
        } catch (e) {
          // GPS off / native failure — fall through to the no-location state
          console.warn('[Qibla] location unavailable', e);
        }
      }

      if (lat && lng) {
        const qiblaAngle = calculateQibla(lat, lng);
        const km = distanceToKaabaKm(lat, lng);
        setState((prev) => ({
          ...prev,
          qiblaAngle,
          distanceKm: km,
          hasLocation: true,
          locationLoading: false,
        }));
      } else {
        setState((prev) => ({ ...prev, locationLoading: false }));
      }
    }
    void resolveLocation();
  }, [onboarding.latitude, onboarding.longitude]);

  // Compass heading via OS sensor fusion (magnetometer + accelerometer + gyro).
  // We use `trueHeading` — relative to geographic north — which is the SAME
  // reference frame as the Qibla bearing, and is already corrected for local
  // magnetic declination by the OS. This is what makes the direction exact.
  // useFocusEffect: tab screens never unmount, so a mount-only useEffect
  // leaves a stale/dead subscription after navigating away and back.
  // Re-subscribe on focus, tear down on blur (battery win too).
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

          // Prefer true north; fall back to magnetic if true isn't available yet.
          const raw = (h.trueHeading != null && h.trueHeading >= 0)
            ? h.trueHeading
            : h.magHeading;
          const sample = ((raw % 360) + 360) % 360;

          // Circular low-pass filter: blend along the shortest arc so the
          // needle doesn't jitter with micro-movements or spin at 359°→1°.
          const prev = lpRef.current;
          let heading = sample;
          if (prev != null) {
            const delta = ((sample - prev + 540) % 360) - 180;
            heading = (prev + 0.22 * delta + 360) % 360;
          }
          lpRef.current = heading;

          // OS calibration level: 3 high · 2 medium · 1 low · 0 none
          let accuracy: Accuracy = 'accurate';
          if (h.accuracy <= 0)      accuracy = 'unreliable';
          else if (h.accuracy === 1) accuracy = 'calibrate';

          setState((prev) => ({ ...prev, heading, accuracy }));
        });
      } catch (e) {
        // Compass sensor unavailable or native call failed — keep the screen
        // alive in the 'unreliable' state instead of an unhandled rejection.
        if (!cancelled) {
          console.warn('[Qibla] heading unavailable', e);
          setState((prev) => ({ ...prev, accuracy: 'unreliable' }));
        }
      }
    }

    void startHeading();
    // Blur cleanup: sensor off the moment the user leaves this tab
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []));

  return state;
}

// ─── CalibrationAnimation ────────────────────────────────────────────────────

function CalibrationAnimation() {
  const rotate = useSharedValue(0);

  useEffect(() => {
    rotate.value = withRepeat(
      withSequence(
        withTiming(40, { duration: 700, easing: Easing.inOut(Easing.sin) }),
        withTiming(-40, { duration: 700, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [rotate]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  return (
    <View style={styles.calibrationWrap}>
      <Animated.View style={animStyle}>
        <Text style={styles.calibrationPhone}>📱</Text>
      </Animated.View>
      <Text style={styles.calibrationText}>حرّك هاتفك على شكل رقم 8 للمعايرة</Text>
    </View>
  );
}

// ─── CompassDial (SVG) ───────────────────────────────────────────────────────

interface CompassDialProps {
  qiblaAngle: number;
  aligned:    boolean;
}

function dialPolar(deg: number, r: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.sin(rad), y: CY - r * Math.cos(rad) };
}

const DIAL_KNURLS = Array.from({ length: 96 }, (_, i) => (i * 360) / 96);
const DIAL_TICKS  = Array.from({ length: 72 }, (_, i) => i * 5);

// Letters only — the Arabic direction words were removed for a cleaner,
// more spacious dial face (minimalist premium look).
const DIAL_CARDINALS: { deg: number; en: string; major: boolean }[] = [
  { deg: 0,   en: 'N', major: true  },
  { deg: 90,  en: 'E', major: false },
  { deg: 180, en: 'S', major: false },
  { deg: 270, en: 'W', major: false },
];

/**
 * Premium physical compass: knurled brass casing → gunmetal bezel → ivory
 * printed dial, with a weighted brass needle carrying a miniature Kaaba at
 * the Qibla tip and a jeweled (ruby) pivot. The whole dial rotates with
 * −heading (handled by the caller); the needle is fixed at qiblaAngle inside.
 */
function CompassDial({ qiblaAngle, aligned }: CompassDialProps) {
  const brassLight = aligned ? '#9FE3A8' : '#EBCD80';
  const brassDark  = aligned ? '#3E9A52' : '#8F6E2F';

  return (
    <Svg width={COMPASS_SIZE} height={COMPASS_SIZE}>
      <Defs>
        <LinearGradient id="qs-brass" x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0"    stopColor="#EBCD80" />
          <Stop offset="0.35" stopColor="#B08D45" />
          <Stop offset="0.7"  stopColor="#7A5E2A" />
          <Stop offset="1"    stopColor="#4A3817" />
        </LinearGradient>
        <LinearGradient id="qs-gunmetal" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#4C5A64" />
          <Stop offset="0.5" stopColor="#252E34" />
          <Stop offset="1" stopColor="#11171B" />
        </LinearGradient>
        <RadialGradient id="qs-face" cx="40%" cy="32%" r="85%">
          <Stop offset="0"   stopColor="#FAF5E6" />
          <Stop offset="0.6" stopColor="#EFE6CC" />
          <Stop offset="1"   stopColor="#D9CCAA" />
        </RadialGradient>
        <RadialGradient id="qs-cap" cx="38%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#F2DC9A" />
          <Stop offset="0.55" stopColor="#B08D45" />
          <Stop offset="1" stopColor="#5C4520" />
        </RadialGradient>
      </Defs>

      {/* Qibla-aligned halo */}
      {aligned && (
        <Circle cx={CX} cy={CY} r={OUTER_R + 6} stroke={colors.success} strokeOpacity={0.6} strokeWidth={3} fill="none" />
      )}

      {/* Case shadow — the compass has weight */}
      <Ellipse cx={CX} cy={CY + 6} rx={OUTER_R - 2} ry={OUTER_R - 4} fill="#000" fillOpacity={0.35} />

      {/* Knurled brass casing */}
      <Circle cx={CX} cy={CY} r={OUTER_R} fill="url(#qs-brass)" />
      {DIAL_KNURLS.map((deg, i) => {
        const a = dialPolar(deg, OUTER_R);
        const b = dialPolar(deg, OUTER_R - 7);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={i % 2 === 0 ? 'rgba(0,0,0,0.38)' : 'rgba(255,236,180,0.30)'}
            strokeWidth={1.6}
          />
        );
      })}

      {/* Gunmetal inner bezel */}
      <Circle cx={CX} cy={CY} r={OUTER_R - 9} fill="url(#qs-gunmetal)" stroke="rgba(0,0,0,0.5)" strokeWidth={1} />

      {/* Ivory printed dial face */}
      <Circle cx={CX} cy={CY} r={OUTER_R - 20} fill="url(#qs-face)" stroke="rgba(60,45,20,0.35)" strokeWidth={1.2} />

      {/* Degree ring: minor every 5°, major every 30° */}
      {DIAL_TICKS.map((deg) => {
        const major = deg % 30 === 0;
        const a = dialPolar(deg, OUTER_R - 22);
        const b = dialPolar(deg, major ? OUTER_R - 33 : OUTER_R - 27);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={major ? '#5C4A2E' : '#8A7A55'}
            strokeWidth={major ? 2 : 1}
            strokeLinecap="round"
          />
        );
      })}

      {/* Degree numerals every 30° (cardinals get letters) */}
      {DIAL_TICKS.filter((d) => d % 30 === 0 && d % 90 !== 0).map((deg) => {
        const p = dialPolar(deg, OUTER_R - 43);
        return (
          <SvgText
            key={deg}
            x={p.x} y={p.y + 3.5}
            fill="#7A6A45" fontSize={10} fontFamily="Inter"
            textAnchor="middle"
          >
            {deg}
          </SvgText>
        );
      })}

      {/* Cardinals — letters only, clean dial face */}
      {DIAL_CARDINALS.map(({ deg, en, major }) => {
        const p = dialPolar(deg, OUTER_R - 46);
        return (
          <SvgText
            key={en}
            x={p.x} y={p.y + 6}
            fill={major ? '#C0392B' : '#4A3B22'}
            fontSize={major ? 20 : 16} fontWeight="bold"
            textAnchor="middle" fontFamily="Inter"
          >
            {en}
          </SvgText>
        );
      })}

      {/* North index triangle on the bezel */}
      <Path
        d={`M ${CX} ${CY - OUTER_R + 9} L ${CX - 6} ${CY - OUTER_R + 19} L ${CX + 6} ${CY - OUTER_R + 19} Z`}
        fill="#C0392B"
      />

      {/* Hairline + faint 8-point rose */}
      <Circle cx={CX} cy={CY} r={56} fill="none" stroke="rgba(92,74,46,0.4)" strokeWidth={0.8} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const tip = dialPolar(deg, 54);
        const l = dialPolar(deg - 8, 15);
        const r = dialPolar(deg + 8, 15);
        return (
          <Path
            key={deg}
            d={`M ${tip.x} ${tip.y} L ${l.x} ${l.y} L ${r.x} ${r.y} Z`}
            fill={deg % 90 === 0 ? 'rgba(15,76,76,0.14)' : 'rgba(92,74,46,0.10)'}
          />
        );
      })}

      {/* Qibla needle — fixed at qiblaAngle inside the rotating dial */}
      <G rotation={qiblaAngle} originX={CX} originY={CY}>
        {/* needle shadow */}
        <Path
          d={`M ${CX + 4} ${CY - 92} L ${CX + 12} ${CY} L ${CX + 4} ${CY + 84} L ${CX - 4} ${CY} Z`}
          fill="#000" fillOpacity={0.22}
        />
        {/* Qibla half: weighted brass kite, light/dark halves */}
        <Path d={`M ${CX} ${CY - 94} L ${CX - 9} ${CY - 10} L ${CX} ${CY} Z`} fill={brassDark} />
        <Path d={`M ${CX} ${CY - 94} L ${CX + 9} ${CY - 10} L ${CX} ${CY} Z`} fill={brassLight} />
        {/* tail half: blued steel, brass counterweight */}
        <Path d={`M ${CX} ${CY} L ${CX - 5} ${CY + 16} L ${CX} ${CY + 86} Z`} fill="#23343F" />
        <Path d={`M ${CX} ${CY} L ${CX + 5} ${CY + 16} L ${CX} ${CY + 86}  Z`} fill="#3C5566" />
        <Circle cx={CX} cy={CY + 84} r={7} fill="url(#qs-cap)" stroke="rgba(0,0,0,0.3)" strokeWidth={1} />

        {/* Miniature Kaaba at the Qibla tip */}
        <Rect x={CX - 9} y={CY - 116} width={18} height={18} rx={2.4}
          fill="#171210" stroke={colors.gold} strokeWidth={1.6} />
        {/* gold kiswah band */}
        <Rect x={CX - 9} y={CY - 110.5} width={18} height={3.2} fill={colors.gold} />
        {/* door hint */}
        <Rect x={CX + 1.6} y={CY - 105.5} width={4} height={6.5} rx={0.8} fill="#C9A84C" fillOpacity={0.85} />
      </G>

      {/* Jeweled bearing: brass cap + ruby pivot */}
      <Circle cx={CX} cy={CY} r={12.5} fill="url(#qs-cap)" stroke="rgba(0,0,0,0.4)" strokeWidth={1.2} />
      <Circle cx={CX} cy={CY} r={5} fill="#B3122E" />
      <Circle cx={CX - 1.6} cy={CY - 1.8} r={1.6} fill="#FF9FB0" fillOpacity={0.9} />
    </Svg>
  );
}

/** Domed-glass overlay — does NOT rotate with the dial, like real lighting. */
function CompassGlass() {
  return (
    <Svg width={COMPASS_SIZE} height={COMPASS_SIZE} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Ellipse
        cx={CX - 34} cy={CY - 44} rx={54} ry={29}
        fill="#FFFFFF" fillOpacity={0.12}
        transform={`rotate(-18 ${CX - 34} ${CY - 44})`}
      />
      <Path
        d={`M ${CX + 78} ${CY + 32} A 88 88 0 0 1 ${CX + 22} ${CY + 86}`}
        stroke="#FFFFFF" strokeOpacity={0.10} strokeWidth={6} fill="none" strokeLinecap="round"
      />
      <Circle cx={CX} cy={CY} r={OUTER_R - 22} stroke="#000" strokeOpacity={0.10} strokeWidth={5} fill="none" />
    </Svg>
  );
}

// ─── ActiveDial — switches dial by compassStyle ──────────────────────────────

interface ActiveDialProps extends CompassDialProps {
  style: CompassDialStyle;
}

function ActiveDial({ style, qiblaAngle, aligned }: ActiveDialProps) {
  if (style === 'minimal')   return <MinimalDial size={COMPASS_SIZE} qiblaAngle={qiblaAngle} aligned={aligned} />;
  if (style === 'geometric') return <GeometricDial size={COMPASS_SIZE} qiblaAngle={qiblaAngle} aligned={aligned} />;
  return <CompassDial qiblaAngle={qiblaAngle} aligned={aligned} />;
}

// ─── CompassRoseIcon (top-bar toggle) ────────────────────────────────────────

interface CompassRoseIconProps {
  active: boolean;
}

/** Small 4-point compass rose for the compass/map toggle button. */
function CompassRoseIcon({ active }: CompassRoseIconProps) {
  const tint = active ? colors.text.primary : colors.teal.bright;
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Path
        d="M11 1 L13.2 8.8 L21 11 L13.2 13.2 L11 21 L8.8 13.2 L1 11 L8.8 8.8 Z"
        fill={tint}
        fillOpacity={0.9}
      />
      <Circle cx={11} cy={11} r={2.2} fill={active ? colors.teal.bright : colors.bg.card} />
    </Svg>
  );
}

// ─── QiblaCompassTab ──────────────────────────────────────────────────────────

interface CompassTabProps {
  compassState: QiblaState;
  compassStyle: CompassDialStyle;
}

function QiblaCompassTab({ compassState, compassStyle }: CompassTabProps) {
  const { heading, qiblaAngle, distanceKm: km, accuracy, hasLocation, locationLoading } = compassState;

  // Angular distance between where the phone points and the Qibla bearing.
  const offset = Math.abs(((heading - qiblaAngle + 540) % 360) - 180);
  const isAligned = hasLocation && accuracy !== 'unreliable' && offset <= 4;

  // Haptic pulse the moment the user lines up with the Qibla
  const wasAlignedRef = useRef(false);
  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  // Smooth compass rotation (unwrapped to avoid 0↔360 jump)
  const compassRotation = useSharedValue(0);
  const unwrappedRef = useRef(0);

  useEffect(() => {
    const raw = heading;
    const prev = unwrappedRef.current;
    const prevNorm = ((prev % 360) + 360) % 360;
    let diff = ((raw - prevNorm) + 360) % 360;
    if (diff > 180) diff -= 360;
    const next = prev + diff;
    unwrappedRef.current = next;
    compassRotation.value = withTiming(-next, {
      duration: 160,
      easing: Easing.out(Easing.quad),
    });
  }, [heading, compassRotation]);

  const dialStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${compassRotation.value}deg` }],
  }));

  const accuracyColor =
    accuracy === 'accurate' ? colors.success :
    accuracy === 'calibrate' ? colors.warning : colors.error;

  const accuracyLabel =
    accuracy === 'accurate' ? 'دقيق' :
    accuracy === 'calibrate' ? 'يحتاج معايرة' : 'غير موثوق';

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
        <Text style={styles.stateIcon}>📍</Text>
        <Text style={styles.stateText}>لم يتم تحديد موقعك</Text>
        <Text style={styles.stateSubtext}>فعّل الموقع من الإعدادات</Text>
      </View>
    );
  }

  return (
    <View style={styles.compassTab}>
      {/* Compass wrapper */}
      <View style={styles.compassWrapper}>
        {/* Rotating dial — variant chosen by the top-bar style picker */}
        <Animated.View style={dialStyle}>
          <ActiveDial style={compassStyle} qiblaAngle={qiblaAngle} aligned={isAligned} />
        </Animated.View>

        {/* Static glass dome — physical-compass effect, classic style only */}
        {compassStyle === 'classic' && <CompassGlass />}
      </View>

      {/* Bearing readout chip (moved off the dial so the needle stays clean) */}
      <View style={styles.bearingChip} pointerEvents="none">
        <Text style={[styles.degreesText, isAligned && { color: colors.success }]}>
          {Math.round(qiblaAngle)}°
        </Text>
        <Text style={styles.directionText}>{getCardinalAr(qiblaAngle)}</Text>
      </View>

      {/* Alignment banner — appears when facing the Qibla */}
      {isAligned ? (
        <View style={styles.alignedBanner}>
          <Text style={styles.alignedText}>✓ أنت تواجه القبلة</Text>
        </View>
      ) : (
        accuracy !== 'accurate' && <CalibrationAnimation />
      )}

      {/* Bottom stats */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <View style={[styles.accuracyDot, { backgroundColor: accuracyColor }]} />
          <Text style={styles.statLabel}>{accuracyLabel}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.kaabaIcon}>🕋</Text>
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

// ─── QiblaMapTab ──────────────────────────────────────────────────────────────

// Google dark style matched to the Sakina palette
const DARK_MAP_STYLE = [
  { elementType: 'geometry',           stylers: [{ color: '#0A1628' }] },
  { elementType: 'labels.text.fill',   stylers: [{ color: '#8FAAB3' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0A1628' }] },
  { featureType: 'water',   elementType: 'geometry', stylers: [{ color: '#0F2A4A' }] },
  { featureType: 'road',    elementType: 'geometry', stylers: [{ color: '#1a3054' }] },
  { featureType: 'poi',     stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

const KAABA_COORD = { latitude: KAABA.lat, longitude: KAABA.lng };

interface MapTabProps {
  userLat: number;
  userLng: number;
  hasLocation: boolean;
  distanceKm: number;
  qiblaAngle: number;
}

function QiblaMapTab({ userLat, userLng, hasLocation, distanceKm, qiblaAngle }: MapTabProps) {
  const mapRef = useRef<MapView>(null);

  const fitBoth = useCallback(() => {
    mapRef.current?.fitToCoordinates(
      [{ latitude: userLat, longitude: userLng }, KAABA_COORD],
      { edgePadding: { top: 60, bottom: 60, left: 40, right: 40 }, animated: true },
    );
  }, [userLat, userLng]);

  // Re-fit whenever location becomes available / changes
  useEffect(() => {
    if (hasLocation) fitBoth();
  }, [hasLocation, fitBoth]);

  if (!hasLocation) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.stateIcon}>🗺️</Text>
        <Text style={styles.stateText}>فعّل الموقع للاستمرار</Text>
      </View>
    );
  }

  const userCoord = { latitude: userLat, longitude: userLng };

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        mapType="standard"
        customMapStyle={DARK_MAP_STYLE}
        onMapReady={fitBoth}
        initialRegion={{
          latitude:       (userLat + KAABA.lat) / 2,
          longitude:      (userLng + KAABA.lng) / 2,
          latitudeDelta:  Math.max(Math.abs(userLat - KAABA.lat) * 1.6, 8),
          longitudeDelta: Math.max(Math.abs(userLng - KAABA.lng) * 1.6, 8),
        }}
      >
        {/* User location — teal pin */}
        <Marker coordinate={userCoord} title="موقعك" pinColor={colors.teal.bright} />

        {/* Kaaba — gold marker with 🕋 */}
        <Marker coordinate={KAABA_COORD} title="الكعبة المشرفة">
          <View style={styles.kaabaMarker}>
            <Text style={{ fontSize: 18 }}>🕋</Text>
          </View>
        </Marker>

        {/* Great-circle Qibla line (dashed teal) */}
        <Polyline
          coordinates={[userCoord, KAABA_COORD]}
          strokeColor={colors.teal.bright}
          strokeWidth={2}
          geodesic
          lineDashPattern={[8, 6]}
        />
      </MapView>

      {/* Bottom info card */}
      <View style={styles.mapInfoCard}>
        <View style={styles.mapInfoItem}>
          <Text style={styles.mapInfoValue}>
            {Math.round(distanceKm).toLocaleString()} كم
          </Text>
          <Text style={styles.mapInfoLabel}>المسافة إلى الكعبة</Text>
        </View>
        <View style={styles.mapInfoDivider} />
        <View style={styles.mapInfoItem}>
          <Text style={styles.mapInfoValue}>{Math.round(qiblaAngle)}°</Text>
          <Text style={styles.mapInfoLabel}>اتجاه القبلة</Text>
        </View>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

type TabKey = 'compass' | 'map';

const COMPASS_STYLES: { key: CompassDialStyle; icon: string }[] = [
  { key: 'classic',   icon: '⚙️' },
  { key: 'minimal',   icon: '○' },
  { key: 'geometric', icon: '✦' },
];

export default function QiblaScreen() {
  const [activeTab, setActiveTab] = useState<TabKey>('compass');
  const compassStyle    = useSettingsStore((s) => s.compassDialStyle);
  const setCompassStyle = useSettingsStore((s) => s.setCompassDialStyle);
  const onboarding = useAppStore((s) => s.onboarding);
  const compassState = useQiblaCompass();

  const handleTab = useCallback((tab: TabKey) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTab(tab);
  }, []);

  const handleStyle = useCallback((style: CompassDialStyle) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCompassStyle(style);
  }, [setCompassStyle]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>القبلة</Text>
        <Text style={styles.headerSub}>
          {compassState.hasLocation && onboarding.city ? onboarding.city : ''}
        </Text>
      </View>

      {/* Top control bar: compass/map toggle (left) + style picker (right) */}
      <View style={styles.topBar}>
        <View style={styles.tabGroup}>
          <Pressable
            style={[styles.iconBtn, activeTab === 'compass' && styles.iconBtnActive]}
            onPress={() => handleTab('compass')}
            accessibilityRole="button"
            accessibilityLabel="بوصلة"
          >
            <CompassRoseIcon active={activeTab === 'compass'} />
          </Pressable>
          <Pressable
            style={[styles.iconBtn, activeTab === 'map' && styles.iconBtnActive]}
            onPress={() => handleTab('map')}
            accessibilityRole="button"
            accessibilityLabel="خريطة"
          >
            <Text style={styles.iconBtnEmoji}>🗺️</Text>
          </Pressable>
        </View>

        {activeTab === 'compass' && (
          <Animated.View
            style={styles.styleGroup}
            entering={FadeIn.duration(200)}
            exiting={FadeOut.duration(150)}
          >
            {COMPASS_STYLES.map(({ key, icon }) => {
              const active = compassStyle === key;
              return (
                <Pressable
                  key={key}
                  style={[styles.styleBtn, active && styles.styleBtnActive]}
                  onPress={() => handleStyle(key)}
                  accessibilityRole="button"
                  accessibilityLabel={key}
                >
                  <Text style={[styles.styleBtnIcon, active && styles.styleBtnIconActive]}>
                    {icon}
                  </Text>
                </Pressable>
              );
            })}
          </Animated.View>
        )}
      </View>

      {/* Content */}
      {activeTab === 'compass' ? (
        <QiblaCompassTab compassState={compassState} compassStyle={compassStyle} />
      ) : (
        <QiblaMapTab
          userLat={compassState.hasLocation ? (onboarding.latitude ?? 0) : 0}
          userLng={compassState.hasLocation ? (onboarding.longitude ?? 0) : 0}
          hasLocation={compassState.hasLocation}
          distanceKm={compassState.distanceKm}
          qiblaAngle={compassState.qiblaAngle}
        />
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  headerTitle: {
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 22,
    fontWeight: 'bold',
  },
  headerSub: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 13,
    marginTop: 2,
  },
  // Top control bar
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  tabGroup: {
    flexDirection: 'row',
    gap: 10,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: colors.teal.DEFAULT,
    borderColor: colors.teal.bright,
    shadowColor: colors.teal.bright,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  iconBtnEmoji: {
    fontSize: 20,
  },
  styleGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  styleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.text.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  styleBtnActive: {
    backgroundColor: colors.teal.DEFAULT,
    borderColor: colors.teal.bright,
  },
  styleBtnIcon: {
    color: colors.teal.bright,
    fontSize: 15,
    fontWeight: '600',
  },
  styleBtnIconActive: {
    color: colors.text.primary,
  },

  // Compass tab
  compassTab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 8,
  },
  compassWrapper: {
    width: COMPASS_SIZE,
    height: COMPASS_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bearingChip: {
    flexDirection: 'row-reverse',  // RTL: Arabic direction reads right of the °
    alignItems: 'baseline',
    gap: 8,
    marginTop: 14,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  degreesText: {
    color: colors.teal.bright,
    fontFamily: 'Inter',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  directionText: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 14,
    textAlign: 'center',
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 24,
    paddingVertical: 14,
    marginTop: 20,
    marginHorizontal: 24,
    gap: 16,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border,
  },
  accuracyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  kaabaIcon: {
    fontSize: 22,
  },
  statLabel: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 13,
  },
  statValue: {
    color: colors.text.primary,
    fontFamily: 'Inter',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 1,
  },
  qiblaLabel: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 14,
    marginTop: 12,
    letterSpacing: 1,
  },

  // Aligned banner
  alignedBanner: {
    marginTop: 14,
    backgroundColor: `${colors.success}22`,
    borderWidth: 1,
    borderColor: colors.success,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  alignedText: {
    color: colors.success,
    fontFamily: 'Amiri',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  // Calibration
  calibrationWrap: {
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  calibrationPhone: {
    fontSize: 36,
  },
  calibrationText: {
    color: colors.warning,
    fontFamily: 'Amiri',
    fontSize: 13,
    textAlign: 'center',
  },

  // Map placeholder
  kaabaMarker: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(10,22,40,0.9)',
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapInfoCard: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  mapInfoItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  mapInfoValue: {
    color: colors.teal.bright,
    fontFamily: 'Inter',
    fontSize: 17,
    fontWeight: '700',
  },
  mapInfoLabel: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
  },
  mapInfoDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },

  // States
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stateIcon: {
    fontSize: 48,
    marginBottom: 4,
  },
  stateText: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 18,
    textAlign: 'center',
  },
  stateSubtext: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 14,
    textAlign: 'center',
  },
});
