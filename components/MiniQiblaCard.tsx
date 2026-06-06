/**
 * MiniQiblaCard — a compact live Qibla compass for the home screen.
 *
 * Small SVG dial with an animated needle pointing to the Kaaba, using the OS
 * sensor-fused `trueHeading` (same accurate source as the full Qibla screen).
 * Tapping opens the full Qibla compass. Fully language-driven.
 */

import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { memo, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { calculateQibla } from '@/lib/qibla';
import { useAppStore } from '@/stores/useAppStore';

const SIZE = 84;
const C = SIZE / 2;

interface MiniQiblaCardProps {
  label:       string;  // "القبلة" translated
  hint:        string;  // "اتجاه الكعبة" / "Direction de la Kaaba"
  alignedText: string;  // "أنت تواجه القبلة" / "Aligné"
}

function MiniQiblaCardBase({ label, hint, alignedText }: MiniQiblaCardProps) {
  const onboarding = useAppStore((s) => s.onboarding);
  const [qibla, setQibla]     = useState<number | null>(null);
  const [heading, setHeading] = useState(0);

  // Qibla bearing from stored coordinates
  useEffect(() => {
    const lat = onboarding.latitude;
    const lng = onboarding.longitude;
    if (lat && lng) setQibla(calculateQibla(lat, lng));
  }, [onboarding.latitude, onboarding.longitude]);

  // Live heading (true north) — lightweight subscription
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) return;
      sub = await Location.watchHeadingAsync((h) => {
        if (cancelled) return;
        const raw = (h.trueHeading != null && h.trueHeading >= 0) ? h.trueHeading : h.magHeading;
        setHeading(((raw % 360) + 360) % 360);
      });
    })();
    return () => { cancelled = true; sub?.remove(); };
  }, []);

  // Needle angle = qibla − heading, smoothed & unwrapped
  const needle = useSharedValue(0);
  const unwrap = useRef(0);
  useEffect(() => {
    if (qibla == null) return;
    const target = qibla - heading;
    const prev = unwrap.current;
    let diff = ((target - (prev % 360)) % 360 + 360) % 360;
    if (diff > 180) diff -= 360;
    unwrap.current = prev + diff;
    needle.value = withTiming(unwrap.current, { duration: 220, easing: Easing.out(Easing.quad) });
  }, [qibla, heading, needle]);

  const needleStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${needle.value}deg` }] }));

  const offset = qibla == null ? 999 : Math.abs(((heading - qibla + 540) % 360) - 180);
  const aligned = offset <= 5;

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push('/(tabs)/qibla' as never);
      }}
      style={({ pressed }) => [
        styles.card,
        aligned && styles.cardAligned,
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
      ]}
    >
      {/* Compass dial */}
      <View style={{ width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={C} cy={C} r={C - 3} fill={colors.bg.input}
            stroke={aligned ? colors.success : `${colors.teal.bright}55`} strokeWidth={1.5} />
          {/* N marker */}
          <SvgText x={C} y={12} fill={colors.text.muted} fontSize={9}
            textAnchor="middle" fontFamily="Inter">N</SvgText>
        </Svg>
        {/* Rotating needle */}
        <Reanimated.View style={[StyleSheet.absoluteFill, needleStyle]}>
          <Svg width={SIZE} height={SIZE}>
            <G>
              {/* Kaaba-pointing tip */}
              <Path d={`M ${C} 16 L ${C + 6} ${C} L ${C} ${C + 6} L ${C - 6} ${C} Z`}
                fill={aligned ? colors.success : colors.gold} />
              {/* tail */}
              <Path d={`M ${C} ${C - 6} L ${C + 4} ${C + 4} L ${C} ${SIZE - 16} L ${C - 4} ${C + 4} Z`}
                fill={colors.text.muted} opacity={0.6} />
            </G>
          </Svg>
        </Reanimated.View>
        {/* center pivot */}
        <View style={styles.pivot} pointerEvents="none" />
      </View>

      {/* Text side */}
      <View style={styles.textCol}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.hint} numberOfLines={1}>
          {aligned ? alignedText : (qibla != null ? `${Math.round(qibla)}° · ${hint}` : hint)}
        </Text>
        <Text style={styles.cta}>›</Text>
      </View>
    </Pressable>
  );
}

export const MiniQiblaCard = memo(MiniQiblaCardBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardAligned: {
    borderColor: `${colors.success}66`,
    backgroundColor: `${colors.success}11`,
  },
  pivot: {
    position: 'absolute',
    top: C - 3, left: C - 3,
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: colors.teal.bright,
  },
  textCol: { flex: 1 },
  label: { fontFamily: fonts.arabic, fontSize: 16, color: colors.text.arabic, lineHeight: 26 },
  hint:  { fontFamily: fonts.arabic, fontSize: 12, color: colors.text.secondary, lineHeight: 20, marginTop: 1 },
  cta:   { position: 'absolute', right: 0, top: '50%', fontSize: 22, color: colors.text.muted },
});
