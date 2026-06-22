import { FlashList } from '@shopify/flash-list';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type AppColors } from '@/constants/colors';
import { AppIcon } from '@/components/ui/Icon';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/hooks/useTheme';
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
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromSettings = from === 'settings';
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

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
    if (fromSettings) {
      router.back();
      router.back();
    } else {
      router.push('/onboarding/calculation');
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { paddingTop: insets.top }]}
    >
      {/* Header — animates in once; search input needs to feel instant after */}
      <Animated.View entering={FadeInDown.delay(0).springify().damping(18)} style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [{ padding: 8 }, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.backText}>{'←'}</Text>
        </Pressable>
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث عن مدينتك... / Cherche ta ville..."
          placeholderTextColor={colors.text.muted}
          style={styles.input}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {searching && <ActivityIndicator size="small" color={colors.teal.bright} />}
      </Animated.View>

      {/* Results */}
      {error ? (
        <View style={styles.centerBox}>
          <Text style={styles.centerText}>{t('common.error')}</Text>
          <Pressable onPress={() => setQuery((q) => q + ' ')}>
            <Text style={{ color: colors.teal.bright, fontSize: 16 }}>
              {t('common.retry')}
            </Text>
          </Pressable>
        </View>
      ) : results.length === 0 && query.trim().length >= 2 && !searching ? (
        <View style={styles.centerBox}>
          <Text style={[styles.centerText, { color: colors.text.muted }]}>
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
              style={({ pressed }) => [
                styles.resultRow,
                pressed && { backgroundColor: colors.bg.card },
              ]}
            >
              <View style={{ marginRight: 12 }}>
                <AppIcon name="location" size={22} color={colors.teal.bright} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultName} numberOfLines={1}>
                  {cityName(item)}
                </Text>
                <Text style={styles.resultDetail} numberOfLines={1}>
                  {shortDisplay(item)}
                </Text>
              </View>
              <Text style={styles.resultCountry}>
                {(item.address.country_code ?? '').toUpperCase()}
              </Text>
            </Pressable>
          )}
        />
      )}
    </KeyboardAvoidingView>
  );
}

function makeStyles(c: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg.primary },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    backText: { color: c.text.secondary, fontSize: 20 },
    input: {
      flex: 1,
      color: c.text.primary,
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: c.bg.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      fontFamily: 'Amiri',
      fontSize: 16,
      lineHeight: 24,
    },
    centerBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 24,
    },
    centerText: {
      color: c.text.secondary,
      fontSize: 16,
      textAlign: 'center',
    },
    resultRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    resultName: {
      color: c.text.primary,
      fontSize: 16,
      fontWeight: '500',
    },
    resultDetail: {
      color: c.text.secondary,
      fontSize: 14,
      marginTop: 2,
    },
    resultCountry: {
      color: c.text.muted,
      fontSize: 14,
      marginLeft: 8,
    },
  });
}
