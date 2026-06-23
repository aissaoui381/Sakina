import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { colors } from '@/constants/colors';
import { AppIcon } from '@/components/ui/Icon';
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
    router.push('/onboarding/athan-sound');
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 100,
        }}
      >
        {/* Header */}
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.backText}>{'←'}</Text>
        </Pressable>

        <Animated.View entering={FadeInDown.delay(0).springify().damping(18)}>
        <Text
          style={[
            styles.title,
            { writingDirection: 'rtl', textAlign: language !== 'fr' ? 'right' : 'left' },
          ]}
        >
          {t('onboarding.chooseMethod')}
        </Text>
        <Text style={styles.subtitle}>
          {country === 'DZ' || country === 'MA'
            ? 'رابطة العالم الإسلامي مُوصى بها للجزائر والمغرب'
            : 'Choose the method used in your region'}
        </Text>
        </Animated.View>

        {/* Method list */}
        <View style={{ gap: 12, marginBottom: 32 }}>
          {PRAYER_METHODS.map((m, mi) => {
            const selected = method === m.key;
            return (
              <Animated.View key={m.key} entering={FadeInDown.delay(80 + mi * 55).springify().damping(18)}>
              <Pressable
                onPress={() => setMethod(m.key)}
                style={({ pressed }) => [
                  styles.methodRow,
                  { borderColor: selected ? colors.teal.bright : colors.border },
                  pressed && { opacity: 0.8 },
                ]}
              >
                {/* Radio dot */}
                <View
                  style={[
                    styles.radio,
                    { borderColor: selected ? colors.teal.bright : colors.text.muted },
                  ]}
                >
                  {selected && <View style={styles.radioDot} />}
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.methodName,
                      language !== 'fr' && {
                        fontFamily: 'Amiri',
                        fontSize: 17,
                        lineHeight: 28,
                        textAlign: 'right',
                        writingDirection: 'rtl',
                      },
                    ]}
                  >
                    {getMethodLabel(m.key)}
                  </Text>
                  <Text style={styles.methodRegion}>{m.region}</Text>
                </View>

                {selected && <AppIcon name="check" size={18} color={colors.teal.bright} strokeWidth={2.5} />}
              </Pressable>
              </Animated.View>
            );
          })}
        </View>

        {/* Madhab toggle */}
        <Animated.View entering={FadeInDown.delay(500).springify().damping(18)} style={{ marginBottom: 8 }}>
          <Text
            style={[
              styles.madhabLabel,
              { writingDirection: 'rtl', textAlign: language !== 'fr' ? 'right' : 'left' },
            ]}
          >
            المذهب الفقهي / Madhab
          </Text>
          <View style={styles.madhabRow}>
            {(['hanafi', 'shafi'] as Madhab[]).map((m) => (
              <Pressable
                key={m}
                onPress={() => setMadhab(m)}
                style={({ pressed }) => [
                  styles.madhabBtn,
                  madhab === m && { backgroundColor: colors.teal.bright },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text
                  style={{
                    fontFamily: 'Amiri',
                    lineHeight: 26,
                    fontWeight: '600',
                    fontSize: 16,
                    color: madhab === m ? '#FFFFFF' : colors.text.secondary,
                  }}
                >
                  {m === 'hanafi' ? 'حنفي' : 'شافعي'}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    marginTop: 2,
                    color: madhab === m ? 'rgba(255,255,255,0.8)' : colors.text.muted,
                  }}
                >
                  {m === 'hanafi' ? 'Hanafi' : "Shafi'i"}
                </Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      </ScrollView>

      {/* Sticky save button */}
      <View
        style={[styles.footer, { paddingBottom: insets.bottom + 12, paddingTop: 12 }]}
      >
        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.saveBtnText}>{t('onboarding.continue')} ←</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.primary },
  backBtn: {
    marginTop: 16,
    marginBottom: 24,
    alignSelf: 'flex-start',
    padding: 8,
  },
  backText: { color: colors.text.secondary, fontSize: 16 },
  title: {
    color: colors.text.primary,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: colors.text.secondary,
    fontSize: 14,
    marginBottom: 32,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: colors.bg.card,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.teal.bright,
  },
  methodName: {
    color: colors.text.primary,
    fontWeight: '600',
    fontSize: 16,
  },
  methodRegion: {
    color: colors.text.muted,
    fontSize: 12,
    marginTop: 2,
  },
  checkMark: {
    color: colors.teal.bright,
    fontSize: 20,
    flexShrink: 0,
  },
  madhabLabel: {
    color: colors.text.secondary,
    fontSize: 14,
    marginBottom: 12,
  },
  madhabRow: {
    flexDirection: 'row',
    backgroundColor: colors.bg.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  madhabBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    backgroundColor: colors.bg.primary,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveBtn: {
    backgroundColor: colors.teal.bright,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
