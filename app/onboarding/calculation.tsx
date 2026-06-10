import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { colors } from '@/constants/colors';
import {
  getDefaultMethod,
  PRAYER_METHODS,
  type CalculationMethodKey,
} from '@/constants/prayerMethods';
import { type Madhab, useAppStore } from '@/stores/useAppStore';

export default function CalculationScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const onboarding = useAppStore((s) => s.onboarding);
  const setOnboardingData = useAppStore((s) => s.setOnboardingData);
  const setOnboarded = useAppStore((s) => s.setOnboarded);

  const country = onboarding.country ?? 'DZ';

  const [method, setMethod] = useState<CalculationMethodKey>(
    getDefaultMethod(country),
  );
  const [madhab, setMadhab] = useState<Madhab>('hanafi');

  function getMethodLabel(key: CalculationMethodKey): string {
    const m = PRAYER_METHODS.find((p) => p.key === key);
    if (!m) return key;
    if (language === 'fr') return m.nameFr;
    if (language === 'ar' || language === 'ar-DZ' || language === 'ar-MA') return m.nameAr;
    return m.nameEn;
  }

  function handleSave() {
    setOnboardingData({ calculationMethod: method, madhab });
    setOnboarded(true);
    router.replace('/(tabs)/home');
  }

  return (
    <View
      className="flex-1 bg-bg-primary"
      style={{ paddingTop: insets.top }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 100,
        }}
      >
        {/* Header */}
        <Pressable onPress={() => router.back()} className="mt-4 mb-6 self-start p-2">
          <Text className="text-text-secondary text-base">{'←'}</Text>
        </Pressable>

        <Text
          className="text-text-primary text-2xl font-bold mb-2"
          style={{ writingDirection: 'rtl', textAlign: language !== 'fr' ? 'right' : 'left' }}
        >
          {t('onboarding.chooseMethod')}
        </Text>
        <Text className="text-text-secondary text-sm mb-8">
          {country === 'DZ' || country === 'MA'
            ? 'رابطة العالم الإسلامي مُوصى بها للجزائر والمغرب ✓'
            : 'Choose the method used in your region'}
        </Text>

        {/* Method list */}
        <View className="gap-3 mb-8">
          {PRAYER_METHODS.map((m) => {
            const selected = method === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setMethod(m.key)}
                className={`flex-row items-center gap-4 p-4 rounded-2xl border ${
                  selected ? 'border-teal-bright bg-bg-card' : 'border-app-border bg-bg-card'
                } active:opacity-80`}
              >
                {/* Radio dot */}
                <View
                  className={`w-6 h-6 rounded-full border-2 items-center justify-center shrink-0 ${
                    selected ? 'border-teal-bright' : 'border-text-muted'
                  }`}
                >
                  {selected && (
                    <View className="w-3 h-3 rounded-full bg-teal-bright" />
                  )}
                </View>

                <View className="flex-1">
                  <Text
                    className="text-text-primary font-semibold text-base"
                    style={
                      language !== 'fr'
                        ? { fontFamily: 'Amiri', fontSize: 17, lineHeight: 28, textAlign: 'right', writingDirection: 'rtl' }
                        : undefined
                    }
                  >
                    {getMethodLabel(m.key)}
                  </Text>
                  <Text className="text-text-muted text-xs mt-0.5">{m.region}</Text>
                </View>

                {selected && (
                  <Text className="text-teal-bright text-xl shrink-0">✓</Text>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Madhab toggle */}
        <View className="mb-2">
          <Text
            className="text-text-secondary text-sm mb-3"
            style={{ writingDirection: 'rtl', textAlign: language !== 'fr' ? 'right' : 'left' }}
          >
            المذهب الفقهي / Madhab
          </Text>
          <View className="flex-row bg-bg-card rounded-xl border border-app-border overflow-hidden">
            {(['hanafi', 'shafi'] as Madhab[]).map((m) => (
              <Pressable
                key={m}
                onPress={() => setMadhab(m)}
                className={`flex-1 py-3.5 items-center ${
                  madhab === m ? 'bg-teal-bright' : ''
                } active:opacity-80`}
              >
                <Text
                  className={`font-semibold text-base ${
                    madhab === m ? 'text-white' : 'text-text-secondary'
                  }`}
                  style={{ fontFamily: 'Amiri', lineHeight: 26 }}
                >
                  {m === 'hanafi' ? 'حنفي' : 'شافعي'}
                </Text>
                <Text
                  className={`text-xs mt-0.5 ${
                    madhab === m ? 'text-white/80' : 'text-text-muted'
                  }`}
                >
                  {m === 'hanafi' ? 'Hanafi' : "Shafi'i"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Sticky save button */}
      <View
        className="absolute bottom-0 left-0 right-0 px-5 bg-bg-primary border-t border-app-border"
        style={{ paddingBottom: insets.bottom + 12, paddingTop: 12 }}
      >
        <Pressable
          onPress={handleSave}
          className="bg-teal-bright rounded-xl py-4 items-center active:opacity-80"
        >
          <Text className="text-white font-bold text-base">
            {t('onboarding.continue')} ←
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
