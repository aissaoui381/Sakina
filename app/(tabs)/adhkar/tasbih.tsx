import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import Reanimated, {
  Easing,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { type AppColors } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { AppIcon } from '@/components/ui/Icon';
import { fonts } from '@/constants/fonts';

// ─── Misbaha geometry ─────────────────────────────────────────────────────────
// 33 beads on a circle. CY is shifted down 5px from SVG center to leave
// more room at the top for the tassel decoration.

const N_BEADS  = 33;
const SVG_SIZE = 300;
const CX       = 150;
const CY       = 155;
const RING_R   = 115;
const BEAD_R   = 8;
const IMAM_R   = 11;
const IMAM_IDX = new Set([10, 21, 32]); // 11th, 22nd, 33rd beads (0-indexed)

// Outer minimalist progress ring (animated stroke-dashoffset toward target)
const PROG_R = RING_R + 22;
const PROG_C = 2 * Math.PI * PROG_R;

interface BeadDatum { x: number; y: number; isImam: boolean; r: number }

const BEAD_DATA: BeadDatum[] = Array.from({ length: N_BEADS }, (_, i) => {
  const angle = (i / N_BEADS) * 2 * Math.PI - Math.PI / 2;
  return {
    x: CX + RING_R * Math.cos(angle),
    y: CY + RING_R * Math.sin(angle),
    isImam: IMAM_IDX.has(i),
    r: IMAM_IDX.has(i) ? IMAM_R : BEAD_R,
  };
});

const AnimatedCircle = Reanimated.createAnimatedComponent(Circle);

// ─── Constants ────────────────────────────────────────────────────────────────

const TASBIH_KEY = 'tasbih_sessions_v1';
const TARGETS    = [33, 99, 100, Infinity] as const;
type Target      = (typeof TARGETS)[number];

const DHIKR_OPTIONS = [
  { text: 'سُبْحَانَ اللَّهِ',                   label: 'سبحان الله',        defaultTarget: 33  },
  { text: 'الْحَمْدُ لِلَّهِ',                   label: 'الحمد لله',          defaultTarget: 33  },
  { text: 'اللَّهُ أَكْبَرُ',                    label: 'الله أكبر',          defaultTarget: 33  },
  { text: 'لَا إِلَهَ إِلَّا اللَّهُ',           label: 'لا إله إلا الله',   defaultTarget: 100 },
  { text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',   label: 'الصلاة على النبي',  defaultTarget: 100 },
  { text: 'أَسْتَغْفِرُ اللَّهَ',                label: 'أستغفر الله',        defaultTarget: 100 },
] as const;

interface TasbihSession {
  dhikrText:   string;
  count:       number;
  target:      number;
  completedAt: number;
}

// ─── Misbaha ring SVG ─────────────────────────────────────────────────────────

interface MisbahaRingProps {
  count:        number;
  pulseCX:      SharedValue<number>;
  pulseCY:      SharedValue<number>;
  pulseScale:   SharedValue<number>;
  pulseOpacity: SharedValue<number>;
  progress:     SharedValue<number>;
  colors:       AppColors;
}

function MisbahaRing({
  count, pulseCX, pulseCY, pulseScale, pulseOpacity, progress, colors,
}: MisbahaRingProps) {
  const pos    = count % N_BEADS;
  const allLit = pos === 0 && count > 0;

  const pulseProps = useAnimatedProps(() => ({
    cx:      pulseCX.value,
    cy:      pulseCY.value,
    r:       BEAD_R * 2.8 * pulseScale.value,
    opacity: pulseOpacity.value,
  }));

  // Outer progress arc — fills smoothly as the count approaches the target
  const progressProps = useAnimatedProps(() => ({
    strokeDashoffset: PROG_C * (1 - progress.value),
  }));

  return (
    <Svg width={SVG_SIZE} height={SVG_SIZE}>
      {/* Progress ring track */}
      <Circle
        cx={CX} cy={CY} r={PROG_R}
        stroke={colors.border}
        strokeWidth={2} fill="none"
      />
      {/* Animated progress arc */}
      <AnimatedCircle
        cx={CX} cy={CY} r={PROG_R}
        stroke={colors.teal.bright}
        strokeWidth={2.5} fill="none"
        strokeLinecap="round"
        strokeDasharray={PROG_C}
        animatedProps={progressProps}
        rotation={-90}
        originX={CX}
        originY={CY}
      />

      {/* Thread */}
      <Circle
        cx={CX} cy={CY} r={RING_R}
        stroke={`${colors.teal.bright}10`}
        strokeWidth={3} fill="none"
      />

      {/* Beads */}
      {BEAD_DATA.map((b, i) => {
        const lit    = allLit || i < pos;
        const fill   = b.isImam
          ? (lit ? '#7B5115' : '#0C1820')
          : (lit ? '#0F5A5A' : '#0A1828');
        const stroke = b.isImam
          ? (lit ? colors.gold         : '#243550')
          : (lit ? colors.teal.bright  : '#1C3256');
        return (
          <Circle
            key={i} cx={b.x} cy={b.y} r={b.r}
            fill={fill} stroke={stroke} strokeWidth={1.5}
          />
        );
      })}

      {/* Tassel — decorative hanging above bead[0] at the top of the ring */}
      <Line
        x1={CX} y1={CY - RING_R - BEAD_R}
        x2={CX} y2={CY - RING_R - BEAD_R - 8}
        stroke={colors.gold} strokeWidth={1.5} opacity={0.5}
      />
      <Circle cx={CX} cy={CY - RING_R - BEAD_R - 12} r={4.5} fill={colors.gold} opacity={0.85} />
      <Circle cx={CX} cy={CY - RING_R - BEAD_R - 20} r={3}   fill={colors.gold} opacity={0.6}  />
      <Circle cx={CX} cy={CY - RING_R - BEAD_R - 26} r={1.8} fill={colors.gold} opacity={0.4}  />

      {/* Ripple pulse on the last-tapped bead */}
      <AnimatedCircle animatedProps={pulseProps} fill={colors.teal.bright} />
    </Svg>
  );
}

// ─── Dhikr selector ───────────────────────────────────────────────────────────

interface SelectorProps {
  visible:      boolean;
  currentIndex: number;
  onSelect:     (index: number) => void;
  onClose:      () => void;
}

function DhikrSelector({ visible, currentIndex, onSelect, onClose, styles }: SelectorProps & { styles: ReturnType<typeof makeStyles> }) {
  const colorsRef = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>اختر الذكر</Text>
          <ScrollView>
            {DHIKR_OPTIONS.map((d, i) => (
              <Pressable
                key={i}
                style={[styles.dhikrOption, i === currentIndex && styles.dhikrOptionActive]}
                onPress={() => { onSelect(i); onClose(); }}
              >
                <Text style={styles.dhikrOptionText}>{d.label}</Text>
                {i === currentIndex && <AppIcon name="check" size={18} color={colorsRef.teal.bright} strokeWidth={2.5} />}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  );
}

// ─── History modal ────────────────────────────────────────────────────────────

interface HistoryProps {
  visible:  boolean;
  sessions: TasbihSession[];
  onClose:  () => void;
}

function HistoryModal({ visible, sessions, onClose, styles }: HistoryProps & { styles: ReturnType<typeof makeStyles> }) {
  const today = new Date();
  const todaySessions = sessions.filter((s) => {
    const d = new Date(s.completedAt);
    return d.getDate() === today.getDate() && d.getMonth() === today.getMonth();
  });
  const todayTotal = todaySessions.reduce((acc, s) => acc + s.count, 0);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>السجل</Text>
          <View style={styles.historyTotal}>
            <Text style={styles.historyTotalNum}>{todayTotal.toLocaleString()}</Text>
            <Text style={styles.historyTotalLabel}>تسبيحة اليوم</Text>
          </View>
          <ScrollView style={styles.historyList}>
            {todaySessions.length === 0 ? (
              <Text style={styles.historyEmpty}>لا جلسات اليوم</Text>
            ) : (
              todaySessions.map((s, i) => (
                <View key={i} style={styles.historyItem}>
                  <Text style={styles.historyDhikr}>{s.dhikrText}</Text>
                  <Text style={styles.historyCount}>{s.count}×</Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TasbihScreen() {
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const router = useRouter();

  const [count,        setCount]        = useState(0);
  const [dhikrIndex,   setDhikrIndex]   = useState(0);
  const [target,       setTarget]       = useState<Target>(33);
  const [showSelector, setShowSelector] = useState(false);
  const [showHistory,  setShowHistory]  = useState(false);
  const [sessions,     setSessions]     = useState<TasbihSession[]>([]);

  // Animation shared values
  const numberScale  = useSharedValue(1);
  const flashOpacity = useSharedValue(0);
  const pulseCX      = useSharedValue(BEAD_DATA[0]?.x ?? CX);
  const pulseCY      = useSharedValue(BEAD_DATA[0]?.y ?? CY);
  const pulseScale   = useSharedValue(0);
  const pulseOpacity = useSharedValue(0);
  const progress     = useSharedValue(0);

  const dhikr = DHIKR_OPTIONS[dhikrIndex];

  // Smoothly animate the outer progress ring toward the target fraction
  useEffect(() => {
    const frac =
      target === Infinity
        ? (count % N_BEADS) / N_BEADS
        : count > 0 && count % target === 0
          ? 1
          : (count % target) / target;
    progress.value = withTiming(frac, { duration: 280, easing: Easing.out(Easing.quad) });
  }, [count, target, progress]);

  useEffect(() => {
    void AsyncStorage.getItem(TASBIH_KEY).then((raw) => {
      if (raw) setSessions(JSON.parse(raw) as TasbihSession[]);
    });
  }, []);

  const saveSession = useCallback(async (finalCount: number) => {
    if (finalCount === 0) return;
    const session: TasbihSession = {
      dhikrText:   dhikr.label,
      count:       finalCount,
      target:      target === Infinity ? 0 : target,
      completedAt: Date.now(),
    };
    const updated = [session, ...sessions].slice(0, 100);
    setSessions(updated);
    await AsyncStorage.setItem(TASBIH_KEY, JSON.stringify(updated));
  }, [dhikr, target, sessions]);

  const handleTap = useCallback(() => {
    const newCount = count + 1;
    const beadIdx  = (newCount - 1) % N_BEADS;
    setCount(newCount);

    // Aim pulse at the bead that just lit up
    pulseCX.value = BEAD_DATA[beadIdx]?.x ?? CX;
    pulseCY.value = BEAD_DATA[beadIdx]?.y ?? CY;

    // Ripple: start at 0, expand & fade
    pulseScale.value = withSequence(
      withTiming(0,   { duration: 0 }),
      withSpring(1,   { damping: 5, stiffness: 150, mass: 0.5 }),
    );
    pulseOpacity.value = withSequence(
      withTiming(0.5, { duration: 0 }),
      withTiming(0,   { duration: 600, easing: Easing.out(Easing.quad) }),
    );

    // Counter squash & stretch
    numberScale.value = withSequence(
      withTiming(0.88,  { duration: 55, easing: Easing.out(Easing.quad) }),
      withSpring(1.12,  { damping: 9,  stiffness: 420, mass: 0.5 }),
      withSpring(1,     { damping: 13, stiffness: 300 }),
    );

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (target !== Infinity && newCount % target === 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      flashOpacity.value = withSequence(
        withTiming(0.28, { duration: 80 }),
        withTiming(0,    { duration: 700, easing: Easing.out(Easing.quad) }),
      );
      void saveSession(newCount);
    }
  }, [count, target, pulseCX, pulseCY, pulseScale, pulseOpacity, numberScale, flashOpacity, saveSession]);

  const handleReset = useCallback(() => {
    if (count > 0) void saveSession(count);
    setCount(0);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [count, saveSession]);

  const cycleTarget = useCallback(() => {
    const idx  = TARGETS.indexOf(target);
    const next = TARGETS[(idx + 1) % TARGETS.length] as Target;
    setTarget(next);
    setCount(0);
    void Haptics.selectionAsync();
  }, [target]);

  const handleDhikrSelect = useCallback((index: number) => {
    if (count > 0) void saveSession(count);
    setDhikrIndex(index);
    setTarget(DHIKR_OPTIONS[index]?.defaultTarget as Target ?? 33);
    setCount(0);
  }, [count, saveSession]);

  const cycles     = target !== Infinity ? Math.floor(count / target) : 0;
  const isComplete = target !== Infinity && count > 0 && count % target === 0;

  const numberStyle = useAnimatedStyle(() => ({
    transform: [{ scale: numberScale.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({
    opacity:       flashOpacity.value,
    position:      'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: colors.teal.bright,
    pointerEvents: 'none' as const,
  }));

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <Reanimated.View style={flashStyle} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          style={styles.backBtn}
          onPress={() => { void saveSession(count); router.back(); }}
        >
          <AppIcon name="back" size={18} color={colors.text.secondary} />
          <Text style={styles.backBtnText}>رجوع</Text>
        </Pressable>
        <Text style={styles.headerTitle}>السبحة</Text>
        <Pressable style={styles.historyBtn} onPress={() => setShowHistory(true)}>
          <AppIcon name="tracker" size={20} color={colors.text.secondary} />
        </Pressable>
      </View>

      {/* Main tap zone — anywhere triggers a count */}
      <Pressable style={styles.tapArea} onPress={handleTap}>

        {/* Ring + count overlay */}
        <View style={styles.ringContainer}>
          <MisbahaRing
            count={count}
            pulseCX={pulseCX}
            pulseCY={pulseCY}
            pulseScale={pulseScale}
            pulseOpacity={pulseOpacity}
            progress={progress}
            colors={colors}
          />

          {/* Count centered inside the bead ring */}
          <View style={styles.ringCenter} pointerEvents="none">
            {cycles > 0 && (
              <Text style={styles.cyclesBadge}>{cycles} ×</Text>
            )}
            <Reanimated.Text
              style={[
                styles.countNumber,
                numberStyle,
                isComplete && styles.countComplete,
              ]}
            >
              {count}
            </Reanimated.Text>
            <Text style={styles.targetSub}>
              {target === Infinity ? '∞' : `/ ${target}`}
            </Text>
            {isComplete && (
              <View style={styles.checkMark}>
                <AppIcon name="check" size={24} color={colors.teal.bright} strokeWidth={2.5} />
              </View>
            )}
          </View>
        </View>

        {/* Dhikr text */}
        <Text style={styles.dhikrText}>{dhikr?.text}</Text>
        <Text style={styles.dhikrLabel}>{dhikr?.label}</Text>

        {/* Target toggle badge */}
        <Pressable style={styles.targetBadge} onPress={cycleTarget}>
          <Text style={styles.targetBadgeText}>
            {target === Infinity ? 'بدون هدف' : `الهدف: ${target}`}
          </Text>
        </Pressable>

        <Text style={styles.tapHint}>اضغط أينما كان للتسبيح</Text>
      </Pressable>

      {/* Bottom bar */}
      <View style={styles.bottomBar}>
        <Pressable style={styles.barBtn} onPress={() => setShowSelector(true)}>
          <AppIcon name="tasbih" size={22} color={colors.text.secondary} />
          <Text style={styles.barBtnLabel}>اختيار</Text>
        </Pressable>
        <Pressable style={styles.barBtnCenter} onPress={handleReset}>
          <AppIcon name="reset" size={22} color={colors.text.secondary} />
          <Text style={styles.barBtnLabel}>إعادة</Text>
        </Pressable>
        <Pressable style={styles.barBtn} onPress={() => setShowHistory(true)}>
          <AppIcon name="tracker" size={22} color={colors.text.secondary} />
          <Text style={styles.barBtnLabel}>السجل</Text>
        </Pressable>
      </View>

      <DhikrSelector
        visible={showSelector}
        currentIndex={dhikrIndex}
        onSelect={handleDhikrSelect}
        onClose={() => setShowSelector(false)}
        styles={styles}
      />
      <HistoryModal
        visible={showHistory}
        sessions={sessions}
        onClose={() => setShowHistory(false)}
        styles={styles}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: AppColors) { return StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.bg.overlay,
  },

  // Header
  header: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: 16,
    paddingVertical:   10,
  },
  backBtn:      { padding: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  backBtnText:  {
    fontFamily: fonts.arabic,
    fontSize:   15,
    color:      c.text.secondary,
  },
  headerTitle:  {
    fontFamily: fonts.arabic,
    fontSize:   20,
    fontWeight: 'bold',
    color:      c.text.arabic,
  },
  historyBtn:     { padding: 8 },
  historyBtnIcon: { fontSize: 20 },

  // Tap area
  tapArea: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    gap:            12,
    paddingHorizontal: 24,
  },

  // Ring
  ringContainer: {
    width:          SVG_SIZE,
    height:         SVG_SIZE,
    alignItems:     'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position:       'absolute',
    alignItems:     'center',
    justifyContent: 'center',
  },
  cyclesBadge: {
    fontFamily:  fonts.latin,
    fontSize:    14,
    color:       c.gold,
    fontWeight:  '600',
    marginBottom: 2,
  },
  countNumber: {
    fontFamily: fonts.latin,
    fontSize:   64,
    fontWeight: '200',
    color:      c.text.primary,
    lineHeight: 72,
  },
  countComplete: {
    color: c.teal.bright,
  },
  targetSub: {
    fontFamily: fonts.latin,
    fontSize:   16,
    color:      c.text.muted,
    marginTop:  2,
  },
  checkMark: {
    marginTop: 4,
    alignItems: 'center',
  },

  // Dhikr
  dhikrText: {
    fontFamily:      fonts.arabic,
    fontSize:        24,
    lineHeight:      42,
    color:           c.text.arabic,
    textAlign:       'center',
    writingDirection: 'rtl',
  },
  dhikrLabel: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      c.text.muted,
  },

  // Target badge
  targetBadge: {
    backgroundColor: `${c.teal.bright}15`,
    borderWidth:     1,
    borderColor:     `${c.teal.bright}40`,
    borderRadius:    20,
    paddingHorizontal: 16,
    paddingVertical:   6,
  },
  targetBadgeText: {
    fontFamily: fonts.arabic,
    fontSize:   14,
    color:      c.teal.bright,
  },
  tapHint: {
    fontFamily: fonts.arabic,
    fontSize:   12,
    color:      `${c.text.muted}66`,
  },

  // Bottom bar
  bottomBar: {
    flexDirection:   'row',
    borderTopWidth:  1,
    borderTopColor:  c.border,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: c.bg.card,
  },
  barBtn: {
    flex:       1,
    alignItems: 'center',
    gap:        4,
  },
  barBtnCenter: {
    flex:       1,
    alignItems: 'center',
    gap:        4,
  },
  barBtnIcon:  { fontSize: 22 },
  barBtnLabel: {
    fontFamily: fonts.arabic,
    fontSize:   12,
    color:      c.text.muted,
  },
  resetIcon: {
    fontFamily: fonts.latin,
    fontSize:   24,
    color:      c.text.secondary,
    lineHeight: 28,
  },

  // Modals
  modalBackdrop: {
    flex:            1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent:  'flex-end',
  },
  modalSheet: {
    backgroundColor:    c.bg.card,
    borderTopLeftRadius:  20,
    borderTopRightRadius: 20,
    paddingTop:   12,
    paddingBottom: 32,
    maxHeight:    '70%',
  },
  modalHandle: {
    width:        40,
    height:       4,
    borderRadius: 2,
    backgroundColor: c.border,
    alignSelf:    'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontFamily:  fonts.arabic,
    fontSize:    20,
    fontWeight:  'bold',
    color:       c.text.arabic,
    textAlign:   'center',
    marginBottom: 12,
  },
  dhikrOption: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'space-between',
    paddingHorizontal: 24,
    paddingVertical:   14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  dhikrOptionActive: {
    backgroundColor: `${c.teal.bright}12`,
  },
  dhikrOptionText: {
    fontFamily:      fonts.arabic,
    fontSize:        18,
    color:           c.text.arabic,
    writingDirection: 'rtl',
  },
  dhikrOptionCheck: {
    fontSize: 18,
    color:    c.teal.bright,
  },

  // History
  historyTotal: {
    alignItems:       'center',
    paddingVertical:  16,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    marginBottom:      8,
  },
  historyTotalNum: {
    fontFamily: fonts.latin,
    fontSize:   40,
    fontWeight: 'bold',
    color:      c.teal.bright,
  },
  historyTotalLabel: {
    fontFamily: fonts.arabic,
    fontSize:   14,
    color:      c.text.muted,
    marginTop:  4,
  },
  historyList:  { maxHeight: 300 },
  historyItem: {
    flexDirection:   'row',
    justifyContent:  'space-between',
    alignItems:      'center',
    paddingHorizontal: 24,
    paddingVertical:   10,
    borderBottomWidth: 1,
    borderBottomColor: `${c.border}88`,
  },
  historyDhikr: {
    fontFamily:      fonts.arabic,
    fontSize:        15,
    color:           c.text.secondary,
    flex:            1,
    textAlign:       'right',
    writingDirection: 'rtl',
  },
  historyCount: {
    fontFamily: fonts.latin,
    fontSize:   14,
    fontWeight: 'bold',
    color:      c.gold,
    marginLeft: 12,
  },
  historyEmpty: {
    fontFamily:    fonts.arabic,
    fontSize:      15,
    color:         c.text.muted,
    textAlign:     'center',
    paddingVertical: 24,
  },
}); }
