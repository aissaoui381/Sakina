import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useEffect, useRef, useState } from 'react';

import { colors } from '@/constants/colors';

// ─── Constants ────────────────────────────────────────────────────────────────

const TASBIH_KEY = 'tasbih_sessions_v1';
const RING_R     = 120;
const RING_SIZE  = (RING_R + 18) * 2;
const CIRCUMFERENCE = 2 * Math.PI * RING_R;

const TARGETS = [33, 99, 100, Infinity] as const;
type Target = (typeof TARGETS)[number];

const DHIKR_OPTIONS = [
  { text: 'سُبْحَانَ اللَّهِ',          label: 'سبحان الله',    defaultTarget: 33  },
  { text: 'الْحَمْدُ لِلَّهِ',          label: 'الحمد لله',     defaultTarget: 33  },
  { text: 'اللَّهُ أَكْبَرُ',           label: 'الله أكبر',     defaultTarget: 33  },
  { text: 'لَا إِلَهَ إِلَّا اللَّهُ', label: 'لا إله إلا الله', defaultTarget: 100 },
  { text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', label: 'الصلاة على النبي', defaultTarget: 100 },
  { text: 'أَسْتَغْفِرُ اللَّهَ',       label: 'أستغفر الله',   defaultTarget: 100 },
] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

interface TasbihSession {
  dhikrText: string;
  count: number;
  target: number;
  completedAt: number;
}

// ─── Circular progress ring ───────────────────────────────────────────────────

interface RingProps {
  count: number;
  target: Target;
}

function CountRing({ count, target }: RingProps) {
  const isInfinite = target === Infinity;
  const cycles     = isInfinite ? 0 : Math.floor(count / target);
  const position   = isInfinite ? count % 100 : count % target;
  const max        = isInfinite ? 100 : target;
  const progress   = max === 0 ? 0 : position / max;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <Svg width={RING_SIZE} height={RING_SIZE}>
      {/* Track */}
      <Circle
        cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
        stroke={`${colors.teal.bright}18`}
        strokeWidth={10}
        fill="none"
      />
      {/* Progress */}
      {!isInfinite && (
        <Circle
          cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
          stroke={colors.teal.bright}
          strokeWidth={10}
          fill="none"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          rotation={-90}
          originX={RING_SIZE / 2}
          originY={RING_SIZE / 2}
        />
      )}
      {/* Cycle counter dots (up to 5) */}
      {cycles > 0 && cycles <= 5 &&
        Array.from({ length: cycles }).map((_, i) => {
          const dotAngle = (i * 72 - 90) * (Math.PI / 180);
          const dotR = RING_R + 14;
          return (
            <Circle
              key={i}
              cx={RING_SIZE / 2 + dotR * Math.cos(dotAngle)}
              cy={RING_SIZE / 2 + dotR * Math.sin(dotAngle)}
              r={4}
              fill={colors.gold}
            />
          );
        })
      }
    </Svg>
  );
}

// ─── Dhikr selector modal ─────────────────────────────────────────────────────

interface SelectorProps {
  visible: boolean;
  currentIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}

function DhikrSelector({ visible, currentIndex, onSelect, onClose }: SelectorProps) {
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
                {i === currentIndex && (
                  <Text style={styles.dhikrOptionCheck}>✓</Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Pressable>
    </Modal>
  );
}

// ─── History modal ─────────────────────────────────────────────────────────────

interface HistoryProps {
  visible: boolean;
  sessions: TasbihSession[];
  onClose: () => void;
}

function HistoryModal({ visible, sessions, onClose }: HistoryProps) {
  const todaySessions = sessions.filter((s) => {
    const d = new Date(s.completedAt);
    const t = new Date();
    return d.getDate() === t.getDate() && d.getMonth() === t.getMonth();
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
  const router = useRouter();

  const [count, setCount] = useState(0);
  const [dhikrIndex, setDhikrIndex] = useState(0);
  const [target, setTarget] = useState<Target>(33);
  const [showSelector, setShowSelector] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [sessions, setSessions] = useState<TasbihSession[]>([]);

  const numberScale  = useSharedValue(1);
  const flashOpacity = useSharedValue(0);
  const ringProgress = useSharedValue(0); // cosmetic, for glow effect

  const dhikr = DHIKR_OPTIONS[dhikrIndex];

  // Load sessions from AsyncStorage
  useEffect(() => {
    void AsyncStorage.getItem(TASBIH_KEY).then((raw) => {
      if (raw) setSessions(JSON.parse(raw) as TasbihSession[]);
    });
  }, []);

  const saveSession = useCallback(async (finalCount: number) => {
    if (finalCount === 0) return;
    const session: TasbihSession = {
      dhikrText: dhikr.label,
      count: finalCount,
      target: target === Infinity ? 0 : target,
      completedAt: Date.now(),
    };
    const updated = [session, ...sessions].slice(0, 100);
    setSessions(updated);
    await AsyncStorage.setItem(TASBIH_KEY, JSON.stringify(updated));
    // TODO: sync to Convex tasbihSessions when auth is set up
  }, [dhikr, target, sessions]);

  const handleTap = useCallback(() => {
    const newCount = count + 1;
    setCount(newCount);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Disney squash & stretch: squash down → overshoot stretch → settle
    numberScale.value = withSequence(
      withTiming(0.88, { duration: 55, easing: Easing.out(Easing.quad) }),  // squash
      withSpring(1.12, { damping: 9,  stiffness: 420, mass: 0.5 }),          // stretch
      withSpring(1,    { damping: 13, stiffness: 300 }),                     // settle
    );

    // Handle target completion
    if (target !== Infinity && newCount >= target) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      flashOpacity.value = withSequence(
        withTiming(0.35, { duration: 80 }),
        withTiming(0,    { duration: 500, easing: Easing.out(Easing.quad) }),
      );
      void saveSession(newCount);
    }
  }, [count, target, numberScale, flashOpacity, saveSession]);

  const handleReset = useCallback(() => {
    if (count > 0) void saveSession(count);
    setCount(0);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [count, saveSession]);

  const cycleTarget = useCallback(() => {
    const idx = TARGETS.indexOf(target);
    const next = TARGETS[(idx + 1) % TARGETS.length] as Target;
    setTarget(next);
    setCount(0);
    void Haptics.selectionAsync();
  }, [target]);

  const handleDhikrSelect = useCallback((index: number) => {
    if (count > 0) void saveSession(count);
    setDhikrIndex(index);
    setTarget(DHIKR_OPTIONS[index].defaultTarget as Target);
    setCount(0);
  }, [count, saveSession]);

  const isComplete = target !== Infinity && count > 0 && count % target === 0;

  const numberStyle = useAnimatedStyle(() => ({
    transform: [{ scale: numberScale.value }],
  }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: colors.teal.bright,
    pointerEvents: 'none' as const,
  }));

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Flash overlay */}
      <Animated.View style={flashStyle} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => { void saveSession(count); router.back(); }}>
          <Text style={styles.backBtnText}>← رجوع</Text>
        </Pressable>
        <Text style={styles.headerTitle}>السبحة</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Main tap area */}
      <Pressable style={styles.tapArea} onPress={handleTap}>
        {/* Ring */}
        <View style={styles.ringWrapper}>
          <CountRing count={count} target={target} />

          {/* Count number */}
          <View style={styles.ringCenter}>
            <Animated.Text style={[styles.countNumber, numberStyle, isComplete && styles.countComplete]}>
              {count}
            </Animated.Text>
            {target !== Infinity && (
              <Text style={styles.targetLabel}>/ {target}</Text>
            )}
            {isComplete && (
              <Text style={styles.completedMark}>✓</Text>
            )}
          </View>
        </View>

        {/* Dhikr text */}
        <Text style={styles.dhikrText}>{dhikr.text}</Text>
        <Text style={styles.dhikrLabel}>{dhikr.label}</Text>

        {/* Target badge */}
        <Pressable style={styles.targetBadge} onPress={cycleTarget}>
          <Text style={styles.targetBadgeText}>
            {target === Infinity ? '∞' : `الهدف: ${target}`}
          </Text>
        </Pressable>

        <Text style={styles.tapHint}>اضغط أينما كان للتسبيح</Text>
      </Pressable>

      {/* Bottom bar */}
      <View style={styles.bottomBar}>
        <Pressable style={styles.barBtn} onPress={() => setShowSelector(true)}>
          <Text style={styles.barBtnIcon}>📿</Text>
          <Text style={styles.barBtnLabel}>اختيار</Text>
        </Pressable>
        <Pressable style={styles.barBtnCenter} onPress={handleReset}>
          <Text style={styles.resetIcon}>↺</Text>
          <Text style={styles.barBtnLabel}>إعادة</Text>
        </Pressable>
        <Pressable style={styles.barBtn} onPress={() => setShowHistory(true)}>
          <Text style={styles.barBtnIcon}>📊</Text>
          <Text style={styles.barBtnLabel}>السجل</Text>
        </Pressable>
      </View>

      <DhikrSelector
        visible={showSelector}
        currentIndex={dhikrIndex}
        onSelect={handleDhikrSelect}
        onClose={() => setShowSelector(false)}
      />

      <HistoryModal
        visible={showHistory}
        sessions={sessions}
        onClose={() => setShowHistory(false)}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.overlay,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'space-between',
  },
  backBtn: { padding: 8 },
  backBtnText: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 15,
  },
  headerTitle: {
    color: colors.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerRight: { width: 60 },

  // Tap area
  tapArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 24,
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  countNumber: {
    color: colors.text.primary,
    fontFamily: 'Inter',
    fontSize: 68,
    fontWeight: '200',
    lineHeight: 80,
  },
  countComplete: {
    color: colors.teal.bright,
  },
  targetLabel: {
    color: colors.text.muted,
    fontFamily: 'Inter',
    fontSize: 16,
  },
  completedMark: {
    color: colors.teal.bright,
    fontSize: 24,
    marginTop: 4,
  },
  dhikrText: {
    color: colors.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 26,
    lineHeight: 44,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  dhikrLabel: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 14,
  },
  targetBadge: {
    backgroundColor: `${colors.teal.bright}18`,
    borderWidth: 1,
    borderColor: `${colors.teal.bright}44`,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  targetBadgeText: {
    color: colors.teal.bright,
    fontFamily: 'Amiri',
    fontSize: 14,
  },
  tapHint: {
    color: `${colors.text.muted}66`,
    fontFamily: 'Amiri',
    fontSize: 12,
  },

  // Bottom bar
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.bg.card,
  },
  barBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barBtnCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barBtnIcon: { fontSize: 22 },
  barBtnLabel: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
  },
  resetIcon: {
    color: colors.text.secondary,
    fontSize: 24,
    lineHeight: 26,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.bg.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: 32,
    maxHeight: '70%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: colors.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  dhikrOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dhikrOptionActive: {
    backgroundColor: `${colors.teal.bright}12`,
  },
  dhikrOptionText: {
    color: colors.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 18,
    writingDirection: 'rtl',
  },
  dhikrOptionCheck: {
    color: colors.teal.bright,
    fontSize: 18,
  },

  // History
  historyTotal: {
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 8,
  },
  historyTotalNum: {
    color: colors.teal.bright,
    fontFamily: 'Inter',
    fontSize: 40,
    fontWeight: 'bold',
  },
  historyTotalLabel: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 14,
    marginTop: 4,
  },
  historyList: { maxHeight: 300 },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: `${colors.border}88`,
  },
  historyDhikr: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 15,
    flex: 1,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  historyCount: {
    color: colors.gold,
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  historyEmpty: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 15,
    textAlign: 'center',
    paddingVertical: 24,
  },
});
