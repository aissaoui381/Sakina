import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { AppIcon } from '@/components/ui/Icon';
import { searchVerses, getTranslationId, type SearchResult } from '@/lib/api/quran';
import { useAppStore } from '@/stores/useAppStore';

// ─── Result item ──────────────────────────────────────────────────────────────

interface ResultItemProps {
  item: SearchResult;
  onPress: (item: SearchResult) => void;
}

const ResultItem = ({ item, onPress }: ResultItemProps) => {
  const [surahId] = item.verse_key.split(':');
  const translationText = item.translations?.[0]?.text ?? '';
  const cleanTranslation = translationText.replace(/<[^>]+>/g, '').trim();

  return (
    <Pressable
      style={({ pressed }) => [styles.resultItem, pressed && styles.resultItemPressed]}
      onPress={() => onPress(item)}
    >
      <View style={styles.resultHeader}>
        <View style={styles.verseKeyChip}>
          <Text style={styles.verseKeyText}>{item.verse_key}</Text>
        </View>
        <Text style={styles.surahNumber}>{surahId}</Text>
      </View>
      <Text style={styles.arabicSnippet} numberOfLines={2}>
        {item.text}
      </Text>
      {cleanTranslation.length > 0 && (
        <Text style={styles.translationSnippet} numberOfLines={2}>
          {cleanTranslation}
        </Text>
      )}
    </Pressable>
  );
};

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function QuranSearchScreen() {
  const router = useRouter();
  const language = useAppStore((s) => s.language);
  const translationId = getTranslationId(language);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const runSearch = useCallback(
    async (q: string) => {
      const trimmed = q.trim();
      if (trimmed.length < 2) {
        setResults([]);
        setSearched(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await searchVerses(trimmed, translationId);
        setResults(data);
        setSearched(true);
      } catch {
        setError('فشل البحث — تحقق من اتصالك بالإنترنت');
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [translationId],
  );

  const handleChangeText = useCallback(
    (text: string) => {
      setQuery(text);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => void runSearch(text), 500);
    },
    [runSearch],
  );

  const handleResultPress = useCallback(
    (item: SearchResult) => {
      const [surahIdStr, ayahStr] = item.verse_key.split(':');
      router.push({
        pathname: '/(tabs)/quran/[surahId]',
        params: { surahId: surahIdStr, initialAyah: ayahStr },
      });
    },
    [router],
  );

  const renderItem = useCallback(
    ({ item }: { item: SearchResult }) => (
      <ResultItem item={item} onPress={handleResultPress} />
    ),
    [handleResultPress],
  );

  const renderEmpty = () => {
    if (loading) return null;
    if (error) {
      return (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }
    if (searched && results.length === 0) {
      return (
        <View style={styles.centerBox}>
          <View style={styles.emptyIcon}>
            <AppIcon name="search" size={40} color={colors.text.muted} />
          </View>
          <Text style={styles.emptyTitle}>لا نتائج</Text>
          <Text style={styles.emptyBody}>حاول بكلمة أخرى</Text>
        </View>
      );
    }
    if (!searched && query.trim().length === 0) {
      return (
        <View style={styles.centerBox}>
          <Text style={styles.hintText}>ابحث في القرآن الكريم</Text>
          <Text style={styles.hintSub}>بالعربية أو الفرنسية</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={query}
          onChangeText={handleChangeText}
          placeholder="بحث في القرآن..."
          placeholderTextColor={colors.text.muted}
          returnKeyType="search"
          onSubmitEditing={() => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
            void runSearch(query);
          }}
          autoCorrect={false}
          autoCapitalize="none"
          textAlign="right"
        />
        {loading && (
          <ActivityIndicator size="small" color={colors.teal.bright} style={styles.spinner} />
        )}
        {query.length > 0 && !loading && (
          <Pressable
            style={styles.clearBtn}
            onPress={() => {
              setQuery('');
              setResults([]);
              setSearched(false);
              inputRef.current?.focus();
            }}
          >
            <AppIcon name="close" size={18} color={colors.text.muted} />
          </Pressable>
        )}
      </View>

      {/* Result count */}
      {searched && results.length > 0 && (
        <Text style={styles.resultCount}>
          {results.length} نتيجة
        </Text>
      )}

      {/* Results */}
      <FlashList
        data={results}
        renderItem={renderItem}

        keyExtractor={(item) => item.verse_key}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmpty}
        keyboardShouldPersistTaps="handled"
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 12,
    backgroundColor: colors.bg.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    height: 48,
  },
  backBtn: {
    paddingRight: 8,
  },
  backIcon: {
    color: colors.text.secondary,
    fontSize: 20,
  },
  input: {
    flex: 1,
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 17,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  spinner: {
    marginLeft: 8,
  },
  clearBtn: {
    marginLeft: 8,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearIcon: {
    color: colors.text.muted,
    fontSize: 13,
  },
  resultCount: {
    color: colors.text.muted,
    fontSize: 13,
    fontFamily: 'Amiri',
    textAlign: 'right',
    marginHorizontal: 20,
    marginBottom: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  resultItem: {
    backgroundColor: colors.bg.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultItemPressed: {
    backgroundColor: colors.bg.cardHover,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  verseKeyChip: {
    backgroundColor: `${colors.teal.bright}22`,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  verseKeyText: {
    color: colors.teal.bright,
    fontSize: 12,
    fontFamily: 'Inter',
  },
  surahNumber: {
    color: colors.text.muted,
    fontSize: 12,
    fontFamily: 'Inter',
  },
  arabicSnippet: {
    color: colors.text.arabic,
    fontFamily: 'KFGQPC-Hafs',
    fontSize: 20,
    lineHeight: 36,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 6,
  },
  translationSnippet: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'right',
  },
  centerBox: {
    alignItems: 'center',
    marginTop: 80,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 20,
    marginBottom: 6,
  },
  emptyBody: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 15,
    textAlign: 'center',
  },
  errorText: {
    color: colors.error,
    fontFamily: 'Amiri',
    fontSize: 15,
    textAlign: 'center',
  },
  hintText: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 18,
    marginBottom: 6,
  },
  hintSub: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 14,
  },
});
