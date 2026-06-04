import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { colors } from '@/constants/colors';
import { getCategoryById, type AdhkarCategory } from '@/lib/adhkar';

// ─── Circular progress ring ───────────────────────────────────────────────────

const RING_R  = 36;
const RING_SIZE = (RING_R + 8) * 2;
const CIRCUMFERENCE = 2 * Math.PI * RING_R;

interface ProgressRingProps {
  count: number;
  target: number;
  color: string;
}

function ProgressRing({ count, target, color }: ProgressRingProps) {
  const progress = Math.min(count / target, 1);
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  return (
    <Svg width={RING_SIZE} height={RING_SIZE}>
      {/* Track */}
      <Circle
        cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
        stroke={`${color}22`}
        strokeWidth={5}
        fill="none"
      />
      {/* Progress arc */}
      <Circle
        cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_R}
        stroke={color}
        strokeWidth={5}
        fill="none"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
        rotation={-90}
        originX={RING_SIZE / 2}
        originY={RING_SIZE / 2}
      />
    </Svg>
  );
}

// ─── Completion overlay ───────────────────────────────────────────────────────

function CompletionOverlay({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={styles.completionOverlay} onPress={onPress}>
      <Text style={styles.completionIcon}>✓</Text>
      <Text style={styles.completionTitle}>أحسنت!</Text>
      <Text style={styles.completionSub}>اكتملت جميع الأذكار</Text>
      <View style={styles.completionBtn}>
        <Text style={styles.completionBtnText}>العودة</Text>
      </View>
    </Pressable>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function DhikrReaderScreen() {
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();
  const router = useRouter();

  const category = getCategoryById(categoryId ?? '') as AdhkarCategory | undefined;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [showTranslit, setShowTranslit] = useState(false);
  const [isAllDone, setIsAllDone] = useState(false);

  // Reanimated values
  const counterScale  = useSharedValue(1);
  const textOpacity   = useSharedValue(1);
  const flashOpacity  = useSharedValue(0);

  const dhikr = category?.adhkar[currentIndex];

  // Stable callback refs so PanResponder doesn't go stale
  const handleTapRef = useRef<() => void>(() => {});
  const goNextRef    = useRef<() => void>(() => {});
  const goPrevRef    = useRef<() => void>(() => {});

  const transitionTo = useCallback((nextIndex: number) => {
    textOpacity.value = withTiming(0, { duration: 120 }, () => {
      textOpacity.value = withTiming(1, { duration: 200 });
    });
    setCurrentIndex(nextIndex);
    setCount(0);
  }, [textOpacity]);

  const goNext = useCallback(() => {
    if (!category) return;
    if (currentIndex < category.adhkar.length - 1) {
      transitionTo(currentIndex + 1);
    }
  }, [category, currentIndex, transitionTo]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) transitionTo(currentIndex - 1);
  }, [currentIndex, transitionTo]);

  const handleTap = useCallback(() => {
    if (!dhikr || isAllDone) return;
    const newCount = count + 1;
    setCount(newCount);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Bounce the counter
    counterScale.value = withSequence(
      withSpring(1.3, { damping: 6, stiffness: 300 }),
      withSpring(1,   { damping: 10, stiffness: 250 }),
    );

    // Flash on completion
    if (newCount >= dhikr.repeatCount) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      flashOpacity.value = withSequence(
        withTiming(1, { duration: 80 }),
        withTiming(0, { duration: 400, easing: Easing.out(Easing.quad) }),
      );
    }
  }, [dhikr, count, isAllDone, counterScale, flashOpacity]);

  // Auto-advance after hitting target
  useEffect(() => {
    if (!dhikr || count < dhikr.repeatCount) return;
    const timer = setTimeout(() => {
      if (!category) return;
      if (currentIndex < category.adhkar.length - 1) {
        transitionTo(currentIndex + 1);
      } else {
        setIsAllDone(true);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [count, dhikr, category, currentIndex, transitionTo]);

  // Keep stable refs in sync
  handleTapRef.current = handleTap;
  goNextRef.current    = goNext;
  goPrevRef.current    = goPrev;

  // PanResponder: tap = count, horizontal swipe = navigate
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 8,
      onMoveShouldSetPanResponderCapture: () => false,
      onPanResponderRelease: (_, gs) => {
        if (Math.abs(gs.dx) < 12 && Math.abs(gs.dy) < 12) {
          handleTapRef.current();
        } else if (gs.dx < -55) {
          goNextRef.current();
        } else if (gs.dx > 55) {
          goPrevRef.current();
        }
      },
    })
  ).current;

  const counterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: counterScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({ opacity: textOpacity.value }));

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: colors.teal.bright,
    pointerEvents: 'none' as const,
  }));

  if (!category || !dhikr) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>← رجوع</Text>
        </Pressable>
        <View style={styles.centerState}>
          <Text style={styles.errorText}>فئة غير موجودة</Text>
        </View>
      </SafeAreaView>
    );
  }

  const categoryColor = category.color;
  const isCompleted = count >= dhikr.repeatCount;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Flash overlay (non-interactive) */}
      <Animated.View style={flashStyle} />

      {/* Gesture capture layer — fills whole screen minus the header row */}
      <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers} />

      {/* All UI — pointerEvents box-none so non-button areas fall through to PanResponder */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">

        {/* Header */}
        <View style={styles.header} pointerEvents="box-none">
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>← رجوع</Text>
          </Pressable>
          <View style={styles.headerCenter} pointerEvents="none">
            <Text style={styles.headerTitle}>{category.nameAr}</Text>
            <Text style={styles.progressText}>
              {currentIndex + 1} / {category.adhkar.length}
            </Text>
          </View>
          <Pressable
            style={styles.translitBtn}
            onPress={() => setShowTranslit((v) => !v)}
          >
            <Text style={[styles.translitBtnText, showTranslit && styles.translitBtnActive]}>
              A
            </Text>
          </Pressable>
        </View>

        {/* Progress dots */}
        <View style={styles.dotsRow} pointerEvents="none">
          {category.adhkar.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === currentIndex && { backgroundColor: categoryColor },
                i < currentIndex && { backgroundColor: `${categoryColor}66` },
              ]}
            />
          ))}
        </View>

        {/* Main dhikr content */}
        <View style={styles.dhikrArea} pointerEvents="none">
          <Animated.View style={textStyle}>
            <Text style={styles.arabicText}>{dhikr.arabicText}</Text>
            {showTranslit && (
              <Text style={styles.translitText}>{dhikr.transliteration}</Text>
            )}
            <Text style={styles.translationText}>{dhikr.translationFr}</Text>
          </Animated.View>
        </View>

        {/* Counter + ring */}
        <View style={styles.counterSection} pointerEvents="none">
          <View style={styles.counterWrapper}>
            <ProgressRing count={count} target={dhikr.repeatCount} color={categoryColor} />
            <Animated.View style={[styles.counterInner, counterStyle]}>
              <Text style={[styles.countCurrent, isCompleted && { color: categoryColor }]}>
                {count}
              </Text>
              <Text style={styles.countSeparator}>/</Text>
              <Text style={styles.countTarget}>{dhikr.repeatCount}</Text>
            </Animated.View>
          </View>
          {isCompleted && (
            <Text style={[styles.completedBadge, { color: categoryColor }]}>✓</Text>
          )}
        </View>

        {/* Reference + translation name */}
        <View style={styles.footer} pointerEvents="none">
          <Text style={styles.translationAr}>{dhikr.translationAr}</Text>
          <Text style={styles.referenceText}>{dhikr.reference}</Text>
          <Text style={styles.swipeHint}>اضغط للعد • اسحب للتنقل</Text>
        </View>

      </View>

      {/* All-done overlay */}
      {isAllDone && <CompletionOverlay onPress={() => router.back()} />}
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
    paddingTop: 8,
    paddingBottom: 8,
    justifyContent: 'space-between',
  },
  backBtn: {
    padding: 8,
  },
  backBtnText: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 15,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    color: colors.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 17,
    fontWeight: 'bold',
  },
  progressText: {
    color: colors.text.muted,
    fontFamily: 'Inter',
    fontSize: 12,
    marginTop: 2,
  },
  translitBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  translitBtnText: {
    color: colors.text.muted,
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: 'bold',
  },
  translitBtnActive: {
    color: colors.teal.bright,
  },

  // Progress dots
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.bg.card,
  },

  // Dhikr area
  dhikrArea: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 16,
  },
  arabicText: {
    color: colors.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 26,
    lineHeight: 50,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 20,
  },
  translitText: {
    color: colors.text.muted,
    fontFamily: 'Inter',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 14,
    paddingHorizontal: 8,
  },
  translationText: {
    color: colors.text.secondary,
    fontFamily: 'Inter',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    paddingHorizontal: 8,
  },

  // Counter
  counterSection: {
    alignItems: 'center',
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  counterWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterInner: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  countCurrent: {
    color: colors.text.primary,
    fontFamily: 'Inter',
    fontSize: 22,
    fontWeight: 'bold',
  },
  countSeparator: {
    color: colors.text.muted,
    fontFamily: 'Inter',
    fontSize: 14,
  },
  countTarget: {
    color: colors.text.muted,
    fontFamily: 'Inter',
    fontSize: 14,
  },
  completedBadge: {
    fontSize: 28,
    fontWeight: 'bold',
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 4,
  },
  translationAr: {
    color: colors.gold,
    fontFamily: 'Amiri',
    fontSize: 14,
    textAlign: 'center',
  },
  referenceText: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
    textAlign: 'center',
  },
  swipeHint: {
    color: `${colors.text.muted}88`,
    fontFamily: 'Amiri',
    fontSize: 11,
    marginTop: 6,
    textAlign: 'center',
  },

  // Completion
  completionOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: `${colors.bg.overlay}EE`,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  completionIcon: {
    fontSize: 64,
    color: colors.teal.bright,
  },
  completionTitle: {
    color: colors.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 32,
    fontWeight: 'bold',
  },
  completionSub: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 17,
  },
  completionBtn: {
    marginTop: 16,
    backgroundColor: colors.teal.DEFAULT,
    paddingHorizontal: 40,
    paddingVertical: 12,
    borderRadius: 12,
  },
  completionBtnText: {
    color: colors.teal.bright,
    fontFamily: 'Amiri',
    fontSize: 18,
    fontWeight: 'bold',
  },

  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 16,
  },
});
