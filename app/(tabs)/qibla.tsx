import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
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

import { colors } from '@/constants/colors';
import { useAppStore } from '@/stores/useAppStore';

// ─── Constants ────────────────────────────────────────────────────────────────

const KAABA = { lat: 21.4225, lng: 39.8262 };
const COMPASS_SIZE = 280;
const CX = COMPASS_SIZE / 2;   // 140
const CY = COMPASS_SIZE / 2;   // 140
const OUTER_R = 128;
const TICK_R  = 125;
const LABEL_R = 107;

// ─── Pure math ────────────────────────────────────────────────────────────────

function calculateQibla(userLat: number, userLng: number): number {
  const kaabaLat = KAABA.lat;
  const kaabaLng = KAABA.lng;
  const dLng = (kaabaLng - userLng) * (Math.PI / 180);
  const lat1 = userLat * (Math.PI / 180);
  const lat2 = kaabaLat * (Math.PI / 180);
  const x = Math.sin(dLng) * Math.cos(lat2);
  const y = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (Math.atan2(x, y) * (180 / Math.PI) + 360) % 360;
}

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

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
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        }
      }

      if (lat && lng) {
        const qiblaAngle = calculateQibla(lat, lng);
        const km = distanceKm(lat, lng, KAABA.lat, KAABA.lng);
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
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    async function startHeading() {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) return;

      sub = await Location.watchHeadingAsync((h) => {
        if (cancelled) return;

        // Prefer true north; fall back to magnetic if true isn't available yet.
        const raw = (h.trueHeading != null && h.trueHeading >= 0)
          ? h.trueHeading
          : h.magHeading;
        const heading = ((raw % 360) + 360) % 360;

        // OS calibration level: 3 high · 2 medium · 1 low · 0 none
        let accuracy: Accuracy = 'accurate';
        if (h.accuracy <= 0)      accuracy = 'unreliable';
        else if (h.accuracy === 1) accuracy = 'calibrate';

        setState((prev) => ({ ...prev, heading, accuracy }));
      });
    }

    void startHeading();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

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
}

function CompassDial({ qiblaAngle }: CompassDialProps) {
  // Tick marks every 10°
  const ticks = Array.from({ length: 36 }, (_, i) => {
    const deg = i * 10;
    const rad = (deg * Math.PI) / 180;
    const isCardinal = deg % 90 === 0;
    const isMajor    = deg % 30 === 0;
    const len    = isCardinal ? 14 : isMajor ? 9 : 6;
    const stroke = isCardinal ? colors.teal.bright : isMajor ? colors.text.secondary : colors.text.muted;
    const sw     = isCardinal ? 2.5 : 1;
    const x1 = CX + TICK_R * Math.sin(rad);
    const y1 = CY - TICK_R * Math.cos(rad);
    const x2 = CX + (TICK_R - len) * Math.sin(rad);
    const y2 = CY - (TICK_R - len) * Math.cos(rad);
    return (
      <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth={sw} />
    );
  });

  // Cardinal text positions (angle from North)
  const cardinals = [
    { label: 'N', angle: 0,   fill: colors.error },
    { label: 'E', angle: 90,  fill: colors.text.secondary },
    { label: 'S', angle: 180, fill: colors.text.secondary },
    { label: 'W', angle: 270, fill: colors.text.secondary },
  ];

  return (
    <Svg width={COMPASS_SIZE} height={COMPASS_SIZE}>
      {/* Outer decorative ring */}
      <Circle
        cx={CX} cy={CY} r={OUTER_R}
        stroke={`${colors.teal.bright}40`}
        strokeWidth={1}
        fill={`${colors.bg.card}CC`}
      />
      {/* Tick marks */}
      {ticks}
      {/* Cardinal labels */}
      {cardinals.map(({ label, angle, fill }) => {
        const rad = (angle * Math.PI) / 180;
        const x = CX + LABEL_R * Math.sin(rad);
        const y = CY - LABEL_R * Math.cos(rad);
        return (
          <SvgText
            key={label}
            x={x} y={y}
            textAnchor="middle"
            alignmentBaseline="central"
            fill={fill}
            fontSize={13}
            fontWeight="bold"
            fontFamily="Inter"
          >
            {label}
          </SvgText>
        );
      })}
      {/* Qibla needle group — rotated to point at qiblaAngle from North */}
      <G rotation={qiblaAngle} originX={CX} originY={CY}>
        {/* Shadow under needle */}
        <Path
          d={`M ${CX} ${CY - 82} L ${CX + 10} ${CY + 8} L ${CX} ${CY + 18} L ${CX - 10} ${CY + 8} Z`}
          fill="rgba(0,0,0,0.25)"
          translateX={2}
          translateY={2}
        />
        {/* Gold tip (toward Qibla) */}
        <Path
          d={`M ${CX} ${CY - 82} L ${CX + 10} ${CY + 8} L ${CX} ${CY + 18} L ${CX - 10} ${CY + 8} Z`}
          fill={colors.gold}
        />
        {/* Muted tail (away from Qibla) */}
        <Path
          d={`M ${CX} ${CY + 18} L ${CX + 7} ${CY + 28} L ${CX} ${CY + 72} L ${CX - 7} ${CY + 28} Z`}
          fill={colors.text.muted}
          opacity={0.7}
        />
        {/* Kaaba marker at tip */}
        <Rect
          x={CX - 6}  y={CY - 94}
          width={12}  height={12}
          fill={colors.gold}
          rx={2}
        />
        {/* Inner gold square (Kaaba detail) */}
        <Rect
          x={CX - 3}  y={CY - 91}
          width={6}   height={6}
          fill={colors.bg.overlay}
          rx={1}
        />
      </G>
      {/* Center pivot */}
      <Circle cx={CX} cy={CY} r={12} fill={colors.bg.primary} />
      <Circle cx={CX} cy={CY} r={8}  fill={colors.teal.bright} />
      <Circle cx={CX} cy={CY} r={3}  fill={colors.bg.primary} />
    </Svg>
  );
}

// ─── QiblaCompassTab ──────────────────────────────────────────────────────────

interface CompassTabProps {
  compassState: QiblaState;
}

function QiblaCompassTab({ compassState }: CompassTabProps) {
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
        {/* Rotating dial */}
        <Animated.View style={dialStyle}>
          <CompassDial qiblaAngle={qiblaAngle} />
        </Animated.View>

        {/* Fixed center text overlay */}
        <View style={styles.centerOverlay} pointerEvents="none">
          <Text style={[styles.degreesText, isAligned && { color: colors.success }]}>
            {Math.round(qiblaAngle)}°
          </Text>
          <Text style={styles.directionText}>{getCardinalAr(qiblaAngle)}</Text>
        </View>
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

interface MapTabProps {
  userLat: number;
  userLng: number;
  hasLocation: boolean;
}

function QiblaMapTab({ userLat, userLng, hasLocation }: MapTabProps) {
  if (!hasLocation) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.stateIcon}>🗺️</Text>
        <Text style={styles.stateText}>الموقع غير متاح</Text>
      </View>
    );
  }

  return (
    <View style={styles.mapPlaceholder}>
      <Text style={styles.mapIcon}>🗺️</Text>
      <Text style={styles.mapTitle}>اتجاه الكعبة المشرفة</Text>
      <View style={styles.coordsCard}>
        <View style={styles.coordRow}>
          <Text style={styles.coordLabel}>موقعك</Text>
          <Text style={styles.coordValue}>
            {userLat.toFixed(4)}°، {userLng.toFixed(4)}°
          </Text>
        </View>
        <View style={styles.coordDivider} />
        <View style={styles.coordRow}>
          <Text style={styles.coordLabel}>الكعبة المشرفة</Text>
          <Text style={styles.coordValue}>21.4225°، 39.8262°</Text>
        </View>
      </View>
      <Text style={styles.mapHint}>استخدم البوصلة لتحديد اتجاه القبلة بدقة</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

type TabKey = 'compass' | 'map';

export default function QiblaScreen() {
  const [activeTab, setActiveTab] = useState<TabKey>('compass');
  const onboarding = useAppStore((s) => s.onboarding);
  const compassState = useQiblaCompass();

  const handleTab = useCallback((tab: TabKey) => setActiveTab(tab), []);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>القبلة</Text>
        <Text style={styles.headerSub}>
          {compassState.hasLocation && onboarding.city ? onboarding.city : ''}
        </Text>
      </View>

      {/* Tab toggle */}
      <View style={styles.tabToggle}>
        <Pressable
          style={[styles.tabBtn, activeTab === 'compass' && styles.tabBtnActive]}
          onPress={() => handleTab('compass')}
        >
          <Text style={[styles.tabBtnText, activeTab === 'compass' && styles.tabBtnTextActive]}>
            🧭 بوصلة
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, activeTab === 'map' && styles.tabBtnActive]}
          onPress={() => handleTab('map')}
        >
          <Text style={[styles.tabBtnText, activeTab === 'map' && styles.tabBtnTextActive]}>
            🗺️ خريطة
          </Text>
        </Pressable>
      </View>

      {/* Content */}
      {activeTab === 'compass' ? (
        <QiblaCompassTab compassState={compassState} />
      ) : (
        <QiblaMapTab
          userLat={compassState.hasLocation ? (onboarding.latitude ?? 0) : 0}
          userLng={compassState.hasLocation ? (onboarding.longitude ?? 0) : 0}
          hasLocation={compassState.hasLocation}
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
  tabToggle: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 16,
    backgroundColor: colors.bg.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.teal.DEFAULT,
  },
  tabBtnText: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 15,
  },
  tabBtnTextActive: {
    color: colors.teal.bright,
    fontWeight: 'bold',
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
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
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
    marginTop: 2,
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
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  mapIcon: {
    fontSize: 56,
  },
  mapTitle: {
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 20,
    fontWeight: 'bold',
  },
  coordsCard: {
    width: '100%',
    backgroundColor: colors.bg.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  coordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coordDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  coordLabel: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 14,
  },
  coordValue: {
    color: colors.teal.bright,
    fontFamily: 'Inter',
    fontSize: 13,
    fontWeight: '600',
  },
  mapHint: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 13,
    textAlign: 'center',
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
