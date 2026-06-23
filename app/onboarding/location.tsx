import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { useAppStore } from '@/stores/useAppStore';
import { colors } from '@/constants/colors';
import { AppIcon } from '@/components/ui/Icon';

type PermissionState = 'idle' | 'loading' | 'denied' | 'error';

export default function LocationScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const setOnboardingData = useAppStore((s) => s.setOnboardingData);
  const [state, setState] = useState<PermissionState>('idle');
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromSettings = from === 'settings';

  async function handleAllowLocation() {
    if (Platform.OS === 'web') {
      router.push('/onboarding/city-search');
      return;
    }
    setState('loading');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        setState('denied');
        return;
      }

      // Race against a 15-second timeout — GPS can hang on some Android devices
      const TIMEOUT_MS = 15_000;
      const position = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS),
        ),
      ]);

      // Geocoding is best-effort — if it fails, continue with empty city
      let city = '';
      let country = 'DZ';
      try {
        const [place] = await Location.reverseGeocodeAsync({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        city =
          place?.city ??
          place?.district ??
          place?.subregion ??
          place?.region ??
          '';
        country = place?.isoCountryCode ?? 'DZ';
      } catch {
        // Geocoding failed (no network or unavailable) — coords are still valid
      }

      setOnboardingData({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        city,
        country,
      });

      if (fromSettings) {
        router.back();
      } else {
        router.push('/onboarding/calculation');
      }
    } catch {
      setState('error');
    }
  }

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}
    >
      {/* Back */}
      <Pressable
        onPress={() => router.back()}
        style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
      >
        <Text style={styles.backText}>{'←'}</Text>
      </Pressable>

      {/* Illustration */}
      <View style={styles.center}>
        <Animated.View entering={ZoomIn.delay(60).springify().damping(14)} style={styles.pinCircle}>
          <AppIcon name="location" size={52} color={colors.teal.bright} strokeWidth={1.5} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify().damping(18)} style={styles.copyBlock}>
          <Text style={[styles.title, { writingDirection: 'rtl' }]}>
            {t('onboarding.locationTitle')}
          </Text>
          <Text style={styles.subtitle}>{t('onboarding.locationDesc')}</Text>
        </Animated.View>

        {/* Denied / error feedback */}
        {state === 'denied' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              تم رفض الإذن. يمكنك إدخال مدينتك يدوياً.
            </Text>
          </View>
        )}
        {state === 'error' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>حدث خطأ. حاول مرة أخرى.</Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <Animated.View entering={FadeInDown.delay(340).springify().damping(18)} style={{ gap: 12 }}>
        <Pressable
          onPress={handleAllowLocation}
          disabled={state === 'loading'}
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.8 }]}
        >
          {state === 'loading' ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>{t('onboarding.allowLocation')}</Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => router.push(
            fromSettings
              ? { pathname: '/onboarding/city-search', params: { from: 'settings' } }
              : '/onboarding/city-search'
          )}
          style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.secondaryBtnText}>{t('onboarding.enterManually')}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    paddingHorizontal: 20,
  },
  backBtn: {
    marginTop: 16,
    marginBottom: 8,
    alignSelf: 'flex-start',
    padding: 8,
  },
  backText: { color: colors.text.secondary, fontSize: 16 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  pinCircle: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: colors.bg.card,
    borderWidth: 2,
    borderColor: colors.teal.bright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBlock: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  title: {
    color: colors.text.primary,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.text.secondary,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 4,
  },
  errorBox: {
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: `${colors.error}66`,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    textAlign: 'center',
  },
  primaryBtn: {
    backgroundColor: colors.teal.bright,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  secondaryBtn: { paddingVertical: 12, alignItems: 'center' },
  secondaryBtnText: { color: colors.teal.bright, fontSize: 16 },
});
