import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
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
      className="flex-1 bg-bg-primary px-5"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}
    >
      {/* Back */}
      <Pressable onPress={() => router.back()} className="mt-4 mb-2 self-start p-2">
        <Text className="text-text-secondary text-base">{'←'}</Text>
      </Pressable>

      {/* Illustration */}
      <View className="flex-1 items-center justify-center gap-6">
        <View className="w-32 h-32 rounded-full bg-bg-card border-2 border-teal-bright items-center justify-center">
          <Text style={{ fontSize: 56 }}>📍</Text>
        </View>

        <View className="items-center gap-2 px-4">
          <Text
            className="text-text-primary text-2xl font-bold text-center"
            style={{ writingDirection: 'rtl' }}
          >
            {t('onboarding.locationTitle')}
          </Text>
          <Text className="text-text-secondary text-base text-center leading-6 mt-1">
            {t('onboarding.locationDesc')}
          </Text>
        </View>

        {/* Denied / error feedback */}
        {state === 'denied' && (
          <View className="bg-bg-card border border-app-error/40 rounded-xl px-4 py-3">
            <Text className="text-app-error text-sm text-center">
              {'⚠️ '} تم رفض الإذن. يمكنك إدخال مدينتك يدوياً.
            </Text>
          </View>
        )}
        {state === 'error' && (
          <View className="bg-bg-card border border-app-error/40 rounded-xl px-4 py-3">
            <Text className="text-app-error text-sm text-center">
              حدث خطأ. حاول مرة أخرى.
            </Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <View className="gap-3">
        <Pressable
          onPress={handleAllowLocation}
          disabled={state === 'loading'}
          className="bg-teal-bright rounded-xl py-4 items-center active:opacity-80"
        >
          {state === 'loading' ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-base">
              {t('onboarding.allowLocation')}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => router.push('/onboarding/city-search')}
          className="py-3 items-center"
        >
          <Text className="text-teal-bright text-base">
            {t('onboarding.enterManually')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
