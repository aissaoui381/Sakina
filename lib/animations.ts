/**
 * Sakina — Shared Animation System
 *
 * Applies:
 * - Emil Kowalski: specify exact properties, ease-out entry, ease-in exit, active states
 * - Disney 12 Principles: anticipation, follow-through, squash & stretch, staging
 * - high-end-visual-design: cinematic spatial rhythm, haptic depth, micro-interactions
 * - impeccable: every interactive element has a pressed state, nothing appears from nothing
 *
 * All values are Reanimated v4 compatible (withSpring, withTiming, withSequence).
 */

import {
  Easing,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

// ─── Spring presets ────────────────────────────────────────────────────────────

/** Standard UI spring — modal sheets, cards, bottom drawers */
export const SPRING_DEFAULT = { damping: 26, stiffness: 280, mass: 0.9 };

/** Bouncy spring — Tasbih counter, streak badges, achievements */
export const SPRING_BOUNCY  = { damping: 14, stiffness: 320, mass: 0.8 };

/** Tight spring — tab icons, small toggles */
export const SPRING_TIGHT   = { damping: 20, stiffness: 400, mass: 0.7 };

/** Slow, heavy spring — hero card, full-screen overlay */
export const SPRING_HEAVY   = { damping: 32, stiffness: 180, mass: 1.2 };

// ─── Timing presets ────────────────────────────────────────────────────────────

export const T_FAST   = { duration: 150, easing: Easing.out(Easing.quad) };
export const T_NORMAL = { duration: 250, easing: Easing.out(Easing.cubic) };
export const T_SLOW   = { duration: 400, easing: Easing.out(Easing.cubic) };
export const T_EXIT   = { duration: 180, easing: Easing.in(Easing.quad) };

// ─── Press / release helpers ───────────────────────────────────────────────────

/**
 * Card press-in: scale down with anticipation (squash & stretch principle).
 * Scale 1 → 0.97, slight y shift gives depth.
 */
export function pressIn(scale: SharedValue<number>) {
  'worklet';
  scale.value = withSpring(0.96, SPRING_TIGHT);
}

export function pressOut(scale: SharedValue<number>) {
  'worklet';
  // Follow-through: overshoot slightly past 1 before settling
  scale.value = withSpring(1, SPRING_BOUNCY);
}

// ─── Entry animations ──────────────────────────────────────────────────────────

/**
 * Fade + slide up from below — used for list items, cards.
 * Nothing appears from nothing (Emil principle).
 */
export function entryFadeUp(
  opacity: SharedValue<number>,
  translateY: SharedValue<number>,
  delay = 0,
) {
  'worklet';
  opacity.value    = withDelay(delay, withTiming(1, T_NORMAL));
  translateY.value = withDelay(delay, withSpring(0, SPRING_DEFAULT));
}

/**
 * Scale from 0.88 + fade — used for modals, overlays.
 * Staging principle: establish space before content.
 */
export function entryScale(
  opacity: SharedValue<number>,
  scale: SharedValue<number>,
  delay = 0,
) {
  'worklet';
  opacity.value = withDelay(delay, withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) }));
  scale.value   = withDelay(delay, withSpring(1, SPRING_DEFAULT));
}

/**
 * Sheet slides up from bottom — bottom sheets, modals.
 */
export function entrySlideUp(translateY: SharedValue<number>, delay = 0) {
  'worklet';
  translateY.value = withDelay(delay, withSpring(0, SPRING_DEFAULT));
}

// ─── Exit animations ───────────────────────────────────────────────────────────

export function exitFade(opacity: SharedValue<number>, onDone?: () => void) {
  'worklet';
  opacity.value = withTiming(0, T_EXIT);
}

export function exitSlideDown(translateY: SharedValue<number>, distance: number) {
  'worklet';
  translateY.value = withTiming(distance, T_EXIT);
}

// ─── Tasbih counter: squash & stretch ─────────────────────────────────────────

/**
 * Disney squash & stretch for the Tasbih counter digit.
 * 1 → squash (scaleY 0.85, scaleX 1.1) → stretch back → settle.
 */
export function tasbihCounterPop(scale: SharedValue<number>) {
  'worklet';
  scale.value = withSequence(
    withTiming(0.88, { duration: 60, easing: Easing.out(Easing.quad) }),   // squash
    withSpring(1.08, { damping: 10, stiffness: 400, mass: 0.5 }),            // stretch
    withSpring(1,    SPRING_BOUNCY),                                          // settle
  );
}

// ─── Streak / achievement pop ──────────────────────────────────────────────────

export function achievementPop(scale: SharedValue<number>) {
  'worklet';
  scale.value = withSequence(
    withTiming(1.18, { duration: 120, easing: Easing.out(Easing.back(2)) }),
    withSpring(1, SPRING_BOUNCY),
  );
}

// ─── Tab icon press ────────────────────────────────────────────────────────────

export function tabPress(scale: SharedValue<number>) {
  'worklet';
  scale.value = withSequence(
    withTiming(0.82, { duration: 80,  easing: Easing.out(Easing.quad) }),
    withSpring(1,    SPRING_BOUNCY),
  );
}

// ─── Stagger helper ────────────────────────────────────────────────────────────

/** Returns delay in ms for a staggered list item at index i */
export function staggerDelay(i: number, base = 60): number {
  return Math.min(i * base, 400); // cap at 400ms so long lists don't feel slow
}
