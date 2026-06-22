import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Reanimated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import type { PrayerName } from '@/lib/prayerTimes';

// ─── Prayer labels ─────────────────────────────────────────────────────────────

const PRAYER_LABEL: Record<PrayerName, string> = {
  fajr:    'الفجر',
  sunrise: 'الشروق',
  dhuhr:   'الظهر',
  asr:     'العصر',
  maghrib: 'المغرب',
  isha:    'العشاء',
};

// ─── Component ─────────────────────────────────────────────────────────────────

interface AthanOverlayProps {
  prayer:          PrayerName;
  onDismiss:       () => void;
  glowColor?:      string;
  autoDismissSec?: number;
  textAnimation?:  'fade' | 'slide';
}

/**
 * Full-screen Athan modal. Covers everything including the navigation bar.
 * Audio is managed by the caller (useAthan hook); this component is pure UI.
 * Calls onDismiss once the fade-out animation finishes.
 */
export function AthanOverlay({ prayer, onDismiss, glowColor, autoDismissSec, textAnimation = 'fade' }: AthanOverlayProps) {
  const insets        = useSafeAreaInsets();
  const dismissingRef = useRef(false);
  const effectiveGlow = glowColor ?? colors.teal.bright;

  // Live clock — HH:MM, updates every second
  const [time, setTime] = useState(() => formatHHMM(new Date()));

  useEffect(() => {
    const id = setInterval(() => setTime(formatHHMM(new Date())), 1_000);
    return () => clearInterval(id);
  }, []);

  // ── Animation shared values ─────────────────────────────────────────────────

  const bgOpacity      = useSharedValue(0);
  const contentOpacity = useSharedValue(0);
  const contentScale   = useSharedValue(0.88);
  const glowScale      = useSharedValue(0.4);
  const nameTY         = useSharedValue(textAnimation === 'slide' ? -40 : 0);

  useEffect(() => {
    bgOpacity.value      = withTiming(1, { duration: 450 });
    contentOpacity.value = withDelay(220, withTiming(1, { duration: 550 }));
    contentScale.value   = withDelay(220, withSpring(1, { damping: 15, stiffness: 90 }));
    glowScale.value      = withDelay(120, withSpring(1, { damping: 8, stiffness: 45 }));
    if (textAnimation === 'slide') {
      nameTY.value = withDelay(220, withSpring(0, { damping: 14, stiffness: 70 }));
    }
  }, [bgOpacity, contentOpacity, contentScale, glowScale, nameTY, textAnimation]);

  // ── Dismiss with fade-out ───────────────────────────────────────────────────

  const handleDismiss = useCallback(() => {
    if (dismissingRef.current) return;
    dismissingRef.current = true;

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    contentOpacity.value = withTiming(0, { duration: 300 });
    contentScale.value   = withTiming(0.94, { duration: 280 });
    bgOpacity.value      = withTiming(0, { duration: 380 }, () => {
      runOnJS(onDismiss)();
    });
  }, [onDismiss, bgOpacity, contentOpacity, contentScale]);

  // ── Auto-dismiss timer ─────────────────────────────────────────────────────

  useEffect(() => {
    if (!autoDismissSec || autoDismissSec <= 0) return;
    // Start countdown after entry animations finish (~800 ms)
    const id = setTimeout(handleDismiss, autoDismissSec * 1_000 + 800);
    return () => clearTimeout(id);
  }, [autoDismissSec, handleDismiss]);

  // ── Animated styles ─────────────────────────────────────────────────────────

  const bgStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity:   contentOpacity.value,
    transform: [{ scale: contentScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
  }));

  const nameStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: nameTY.value }],
  }));

  const isFajr = prayer === 'fajr';

  return (
    <Modal
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      {/* Hidden status bar while overlay is showing */}
      <StatusBar hidden />

      {/* ── Animated wrapper ── */}
      <Reanimated.View style={[StyleSheet.absoluteFill, bgStyle]}>

        {/* Dark background */}
        <View style={[StyleSheet.absoluteFill, styles.background]} />

        {/* Glow rings — behind everything, non-interactive */}
        <View
          style={[StyleSheet.absoluteFill, styles.glowContainer]}
          pointerEvents="none"
        >
          <Reanimated.View style={[styles.glowOuter, glowStyle, { backgroundColor: effectiveGlow }]} />
          <View style={[styles.glowMid, { backgroundColor: effectiveGlow }]} />
          <View style={[styles.glowInner, { backgroundColor: effectiveGlow }]} />
        </View>

        {/* Tap-anywhere-to-dismiss backdrop */}
        <Pressable onPress={handleDismiss} style={StyleSheet.absoluteFill} />

        {/* ── Main content (box-none so tap passes through to backdrop above) ── */}
        <Reanimated.View
          style={[StyleSheet.absoluteFill, styles.content, contentStyle]}
          pointerEvents="box-none"
        >
          {/* ── Prayer name section ── */}
          <Reanimated.View style={[styles.nameSection, nameStyle]} pointerEvents="none">
            <Text
              style={styles.prayerName}
              allowFontScaling={false}
            >
              {PRAYER_LABEL[prayer]}
            </Text>

            {isFajr && (
              <Text style={styles.fajrText}>
                الصلاة خير من النوم
              </Text>
            )}
          </Reanimated.View>

          {/* ── Clock ── */}
          <Text style={[styles.clock, { color: effectiveGlow }]} pointerEvents="none">
            {time}
          </Text>

          {/* ── Bottom controls ── */}
          <View style={[styles.bottomSection, { paddingBottom: insets.bottom + 32 }]}>
            <Text style={styles.tapHint}>اضغط في أي مكان للإيقاف</Text>

            <Pressable
              onPress={handleDismiss}
              style={({ pressed }) => [
                styles.stopButton,
                { backgroundColor: effectiveGlow },
                pressed && styles.stopButtonActive,
              ]}
            >
              <Text style={styles.stopButtonText}>إيقاف الأذان</Text>
            </Pressable>
          </View>
        </Reanimated.View>
      </Reanimated.View>
    </Modal>
  );
}

// ─── Helper ────────────────────────────────────────────────────────────────────

function formatHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  background: {
    backgroundColor: colors.bg.overlay,
  },

  // Glow rings — centered using absolute + negative margins
  glowContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowOuter: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: colors.teal.bright,
    opacity: 0.055,
  },
  glowMid: {
    position: 'absolute',
    width: 270,
    height: 270,
    borderRadius: 135,
    backgroundColor: colors.teal.bright,
    opacity: 0.08,
  },
  glowInner: {
    position: 'absolute',
    width: 155,
    height: 155,
    borderRadius: 78,
    backgroundColor: colors.teal.bright,
    opacity: 0.12,
  },

  // Main content layout
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 80,
  },

  // Prayer name + fajr text
  nameSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerName: {
    fontFamily: fonts.arabic,
    fontSize: 76,
    color: colors.text.arabic,
    lineHeight: 108,
    textAlign: 'center',
    letterSpacing: 6,
  },
  fajrText: {
    fontFamily: fonts.arabic,
    fontSize: 22,
    color: colors.gold,
    lineHeight: 36,
    textAlign: 'center',
    marginTop: 10,
    letterSpacing: 1,
  },

  // Live clock
  clock: {
    fontFamily: fonts.latin,
    fontSize: 54,
    color: colors.teal.bright,
    letterSpacing: 8,
    marginBottom: 4,
  },

  // Bottom controls
  bottomSection: {
    alignItems: 'center',
    gap: 16,
    paddingTop: 8,
  },
  tapHint: {
    fontFamily: fonts.arabic,
    fontSize: 13,
    color: colors.text.muted,
    lineHeight: 22,
    textAlign: 'center',
  },
  stopButton: {
    backgroundColor: colors.teal.bright,
    paddingHorizontal: 56,
    paddingVertical: 18,
    borderRadius: 18,
  },
  stopButtonActive: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  stopButtonText: {
    fontFamily: fonts.arabic,
    fontSize: 18,
    color: colors.white,
    lineHeight: 28,
    textAlign: 'center',
  },
});
