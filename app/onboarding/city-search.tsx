import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { useAppStore } from '@/stores/useAppStore';
import { useTranslation } from 'react-i18next';

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

function cityName(result: NominatimResult): string {
  const a = result.address;
  return a.city ?? a.town ?? a.village ?? a.county ?? a.state ?? result.display_name.split(',')[0];
}

function shortDisplay(result: NominatimResult): string {
  const a = result.address;
  const parts = [
    cityName(result),
    a.state,
    a.country,
  ].filter(Boolean);
  return parts.join(', ');
}

export default function CitySearchScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const setOnboardingData = useAppStore((s) => s.setOnboardingData);
  const language = useAppStore((s) => s.language);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setError(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setError(false);
      try {
        const lang = language === 'fr' ? 'fr' : 'ar';
        const url =
          `https://nominatim.openstreetmap.org/search` +
          `?q=${encodeURIComponent(query.trim())}` +
          `&format=json&limit=10&addressdetails=1` +
          `&accept-language=${lang},en`;

        const res = await fetch(url, {
          headers: { 'User-Agent': 'SakinaApp/1.0' },
        });
        if (!res.ok) throw new Error('Network error');
        const data: NominatimResult[] = await res.json();
        setResults(data);
      } catch {
        setError(true);
      } finally {
        setSearching(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [query, language]);

  function handleSelect(result: NominatimResult) {
    Keyboard.dismiss();
    setOnboardingData({
      city: cityName(result),
      country: (result.address.country_code ?? 'dz').toUpperCase(),
      latitude: parseFloat(result.lat),
      longitude: parseFloat(result.lon),
    });
    router.push('/onboarding/calculation');
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-bg-primary"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ paddingTop: insets.top }}
    >
      {/* Header */}
      <View className="flex-row items-center gap-3 px-4 py-3">
        <Pressable onPress={() => router.back()} className="p-2">
          <Text className="text-text-secondary text-xl">{'←'}</Text>
        </Pressable>
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث عن مدينتك... / Cherche ta ville..."
          placeholderTextColor={colors.text.muted}
          className="flex-1 text-text-primary text-base py-3 px-4 bg-bg-card rounded-xl border border-app-border"
          style={{ fontFamily: 'Amiri', fontSize: 16, lineHeight: 24 }}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {searching && <ActivityIndicator size="small" color={colors.teal.bright} />}
      </View>

      {/* Results */}
      {error ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <Text className="text-text-secondary text-base text-center">
            {t('common.error')}
          </Text>
          <Pressable onPress={() => setQuery((q) => q + ' ')}>
            <Text className="text-teal-bright text-base">{t('common.retry')}</Text>
          </Pressable>
        </View>
      ) : results.length === 0 && query.trim().length >= 2 && !searching ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-text-muted text-base text-center">
            ما كاين والو. عاود الكتابة.
          </Text>
        </View>
      ) : (
        <FlashList
          data={results}

          keyExtractor={(item) => String(item.place_id)}
          contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleSelect(item)}
              className="flex-row items-center px-5 py-4 border-b border-app-border active:bg-bg-card"
            >
              <Text className="text-2xl mr-3">📍</Text>
              <View className="flex-1">
                <Text
                  className="text-text-primary text-base font-medium"
                  numberOfLines={1}
                >
                  {cityName(item)}
                </Text>
                <Text
                  className="text-text-secondary text-sm mt-0.5"
                  numberOfLines={1}
                >
                  {shortDisplay(item)}
                </Text>
              </View>
              <Text className="text-text-muted text-sm ml-2">
                {(item.address.country_code ?? '').toUpperCase()}
              </Text>
            </Pressable>
          )}
        />
      )}
    </KeyboardAvoidingView>
  );
}
