import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { useAppStore } from '@/stores/useAppStore';
import { colors } from '@/constants/colors';

type PermissionState = 'idle' | 'loading' | 'denied' | 'error';

export default function LocationScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const setOnboardingData = useAppStore((s) => s.setOnboardingData);
  const [state, setState] = useState<PermissionState>('idle');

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

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const [place] = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });

      const city =
        place?.city ??
        place?.district ??
        place?.subregion ??
        place?.region ??
        '';

      const country = place?.isoCountryCode ?? 'DZ';

      setOnboardingData({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        city,
        country,
      });

      router.push('/onboarding/calculation');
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
        <View style={styles.pinCircle}>
          <Text style={{ fontSize: 56 }}>📍</Text>
        </View>

        <View style={styles.copyBlock}>
          <Text style={[styles.title, { writingDirection: 'rtl' }]}>
            {t('onboarding.locationTitle')}
          </Text>
          <Text style={styles.subtitle}>{t('onboarding.locationDesc')}</Text>
        </View>

        {/* Denied / error feedback */}
        {state === 'denied' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {'⚠️ '} تم رفض الإذن. يمكنك إدخال مدينتك يدوياً.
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
      <View style={{ gap: 12 }}>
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
          onPress={() => router.push('/onboarding/city-search')}
          style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.secondaryBtnText}>{t('onboarding.enterManually')}</Text>
        </Pressable>
      </View>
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
