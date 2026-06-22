import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { AppIcon } from '@/components/ui/Icon';
import { fonts } from '@/constants/fonts';
import { useChapters, useQuranBookmarks, useQuranProgress } from '@/hooks/useQuran';
import type { Chapter } from '@/lib/api/quran';
import { entryFadeUp, pressIn, pressOut, staggerDelay } from '@/lib/animations';

// ─── Tab helpers ──────────────────────────────────────────────────────────────

type TabKey = 'suwar' | 'ajzaa' | 'mufaddala' | 'safha';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'suwar',     label: 'سور'      },
  { key: 'ajzaa',     label: 'أجزاء'    },
  { key: 'mufaddala', label: 'المفضلة' },
  { key: 'safha',     label: 'صفحة'     },
];

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function QuranIndex() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<TabKey>('suwar');
  const [query,     setQuery]     = useState('');

  const { chapters, loading, error, refresh } = useChapters();
  const { progress }  = useQuranProgress();
  const { bookmarks } = useQuranBookmarks();

  const filtered = useMemo(() => {
    if (!query.trim()) return chapters;
    const q = query.trim().toLowerCase();
    return chapters.filter(
      (c) =>
        c.name_arabic.includes(query.trim()) ||
        c.name_simple.toLowerCase().includes(q) ||
        String(c.id).includes(q),
    );
  }, [chapters, query]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.title}>القرآن الكريم</Text>
        <Pressable onPress={() => router.push('/(tabs)/quran/search')} hitSlop={12}>
          <AppIcon name="search" size={22} color={colors.text.secondary} />
        </Pressable>
      </View>

      {/* ── Resume card ── */}
      {progress && (
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/(tabs)/quran/[surahId]',
              params: { surahId: String(progress.surahId), initialAyah: String(progress.ayahNum) },
            })
          }
          style={({ pressed }) => [styles.resumeCard, pressed && styles.resumeCardPressed]}
        >
          <View>
            <Text style={styles.resumeLabel}>متابعة القراءة</Text>
            <Text style={styles.resumeSurah}>{progress.surahNameAr}</Text>
            <Text style={styles.resumeAyah}>الآية {progress.ayahNum}</Text>
          </View>
          <AppIcon name="reading" size={28} color={colors.teal.bright} />
        </Pressable>
      )}

      {/* ── Tab strip ── */}
      <View style={styles.tabStrip}>
        {TABS.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
          >
            <Text
              style={[
                styles.tabLabel,
                activeTab === tab.key && styles.tabLabelActive,
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* ── Tab content ── */}
      {activeTab === 'suwar' && (
        <SuwarTab
          chapters={filtered}
          loading={loading}
          error={error}
          onRefresh={refresh}
        />
      )}

      {activeTab === 'ajzaa' && <AjzaaTab chapters={chapters} />}

      {activeTab === 'mufaddala' && (
        <BookmarksTab
          bookmarks={bookmarks.map((b) => ({
            id: b.id,
            surahId: b.surahId,
            surahNameAr: b.surahNameAr,
            ayahNum: b.ayahNum,
            verseKey: b.verseKey,
          }))}
        />
      )}

      {activeTab === 'safha' && <ComingSoonTab />}
    </View>
  );
}

// ─── Suwar Tab ────────────────────────────────────────────────────────────────

function SuwarTab({
  chapters,
  loading,
  error,
  onRefresh,
}: {
  chapters: Chapter[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  const renderItem = useCallback(
    ({ item, index }: { item: Chapter; index: number }) => (
      <SurahRow chapter={item} index={index} />
    ),
    [],
  );

  if (loading && chapters.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.teal.bright} size="large" />
      </View>
    );
  }

  if (error && chapters.length === 0) {
    return (
      <View style={styles.center}>
        <View style={{ marginBottom: 12 }}>
          <AppIcon name="offline" size={40} color={colors.text.muted} />
        </View>
        <Text style={styles.errorText}>{error}</Text>
        <Text style={{ fontFamily: fonts.arabic, fontSize: 13, color: colors.text.muted, textAlign: 'center', lineHeight: 22, marginTop: 6, paddingHorizontal: 24 }}>
          حمّل القرآن للاستخدام بدون انترنت
        </Text>
        <Pressable onPress={onRefresh} style={styles.retryBtn}>
          <Text style={styles.retryText}>إعادة المحاولة</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/(tabs)/more/downloads' as never)}
          style={[styles.retryBtn, { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: `${colors.teal.bright}22`, borderWidth: 1, borderColor: colors.teal.bright }]}
        >
          <AppIcon name="downloads" size={16} color={colors.teal.bright} />
          <Text style={[styles.retryText, { color: colors.teal.bright }]}>تحميل للاستخدام بلا انترنت</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlashList
      data={chapters}
      renderItem={renderItem}

      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={{ paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
    />
  );
}

const SurahRow = memo(function SurahRow({ chapter, index }: { chapter: Chapter; index: number }) {
  const isMakki = chapter.revelation_place === 'makkah';

  const opacity    = useSharedValue(0);
  const translateY = useSharedValue(18);
  const scale      = useSharedValue(1);

  // Staggered fade-up entry (only first ~8 rows stagger; rest appear instantly)
  useEffect(() => {
    entryFadeUp(opacity, translateY, index < 8 ? staggerDelay(index, 45) : 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rowStyle = useAnimatedStyle(() => ({
    opacity:   opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={() => {
        pressIn(scale);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }}
      onPressOut={() => pressOut(scale)}
      onPress={() =>
        router.push({
          pathname: '/(tabs)/quran/[surahId]',
          params: { surahId: String(chapter.id) },
        })
      }
    >
      <Reanimated.View style={[styles.surahRow, rowStyle]}>
        {/* Number chip */}
        <View style={styles.numChip}>
          <Text style={styles.numChipText}>{chapter.id}</Text>
        </View>

        {/* Names */}
        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <Text style={styles.surahAr}>{chapter.name_arabic}</Text>
          <Text style={styles.surahEn}>{chapter.name_simple}</Text>
        </View>

        {/* Right: badge + ayah count */}
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <View style={[styles.badge, isMakki ? styles.badgeMakki : styles.badgeMadani]}>
            <Text style={styles.badgeText}>{isMakki ? 'مكية' : 'مدنية'}</Text>
          </View>
          <Text style={styles.ayahCount}>{chapter.verses_count} آية</Text>
        </View>
      </Reanimated.View>
    </Pressable>
  );
});

// ─── Ajzaa Tab ────────────────────────────────────────────────────────────────

const JUZ_TABLE: { juz: number; surahId: number; ayah: number; name: string }[] = [
  { juz:  1, surahId:  1, ayah: 1,   name: 'الفاتحة – البقرة' },
  { juz:  2, surahId:  2, ayah: 142, name: 'البقرة' },
  { juz:  3, surahId:  2, ayah: 253, name: 'البقرة – آل عمران' },
  { juz:  4, surahId:  3, ayah: 93,  name: 'آل عمران – النساء' },
  { juz:  5, surahId:  4, ayah: 24,  name: 'النساء' },
  { juz:  6, surahId:  4, ayah: 148, name: 'النساء – المائدة' },
  { juz:  7, surahId:  5, ayah: 82,  name: 'المائدة – الأنعام' },
  { juz:  8, surahId:  6, ayah: 111, name: 'الأنعام – الأعراف' },
  { juz:  9, surahId:  7, ayah: 88,  name: 'الأعراف – الأنفال' },
  { juz: 10, surahId:  8, ayah: 41,  name: 'الأنفال – التوبة' },
  { juz: 11, surahId:  9, ayah: 93,  name: 'التوبة – هود' },
  { juz: 12, surahId: 11, ayah: 6,   name: 'هود – يوسف' },
  { juz: 13, surahId: 12, ayah: 53,  name: 'يوسف – إبراهيم' },
  { juz: 14, surahId: 15, ayah: 1,   name: 'الحجر – النحل' },
  { juz: 15, surahId: 17, ayah: 1,   name: 'الإسراء – الكهف' },
  { juz: 16, surahId: 18, ayah: 75,  name: 'الكهف – طه' },
  { juz: 17, surahId: 21, ayah: 1,   name: 'الأنبياء – الحج' },
  { juz: 18, surahId: 23, ayah: 1,   name: 'المؤمنون – الفرقان' },
  { juz: 19, surahId: 25, ayah: 21,  name: 'الفرقان – النمل' },
  { juz: 20, surahId: 27, ayah: 56,  name: 'النمل – العنكبوت' },
  { juz: 21, surahId: 29, ayah: 46,  name: 'العنكبوت – الأحزاب' },
  { juz: 22, surahId: 33, ayah: 31,  name: 'الأحزاب – يس' },
  { juz: 23, surahId: 36, ayah: 28,  name: 'يس – الزمر' },
  { juz: 24, surahId: 39, ayah: 32,  name: 'الزمر – فصلت' },
  { juz: 25, surahId: 41, ayah: 47,  name: 'فصلت – الجاثية' },
  { juz: 26, surahId: 46, ayah: 1,   name: 'الأحقاف – الذاريات' },
  { juz: 27, surahId: 51, ayah: 31,  name: 'الذاريات – الحديد' },
  { juz: 28, surahId: 58, ayah: 1,   name: 'المجادلة – التحريم' },
  { juz: 29, surahId: 67, ayah: 1,   name: 'الملك – المرسلات' },
  { juz: 30, surahId: 78, ayah: 1,   name: 'النبأ – الناس' },
];

function AjzaaTab({ chapters }: { chapters: Chapter[] }) {
  const chapterMap = useMemo(
    () => new Map(chapters.map((c) => [c.id, c])),
    [chapters],
  );

  return (
    <FlashList
      data={JUZ_TABLE}

      keyExtractor={(item) => String(item.juz)}
      contentContainerStyle={{ paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => {
        const ch = chapterMap.get(item.surahId);
        return (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/(tabs)/quran/[surahId]',
                params: { surahId: String(item.surahId), initialAyah: String(item.ayah) },
              })
            }
            style={({ pressed }) => [styles.surahRow, pressed && styles.surahRowPressed]}
          >
            <View style={[styles.numChip, { backgroundColor: colors.gold + '22' }]}>
              <Text style={[styles.numChipText, { color: colors.gold }]}>{item.juz}</Text>
            </View>
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={styles.surahAr}>{item.name}</Text>
              {ch && (
                <Text style={styles.surahEn}>
                  {ch.name_simple} {item.ayah > 1 ? `${item.ayah}:` : ''}
                </Text>
              )}
            </View>
            <Text style={styles.ayahCount}>جزء {item.juz}</Text>
          </Pressable>
        );
      }}
    />
  );
}

// ─── Bookmarks Tab ────────────────────────────────────────────────────────────

function BookmarksTab({
  bookmarks,
}: {
  bookmarks: { id: string; surahId: number; surahNameAr: string; ayahNum: number; verseKey: string }[];
}) {
  if (bookmarks.length === 0) {
    return (
      <View style={styles.center}>
        <View style={{ marginBottom: 12 }}>
          <AppIcon name="bookmark" size={40} color={colors.text.muted} />
        </View>
        <Text style={styles.emptyText}>لا توجد مفضلة بعد</Text>
        <Text style={styles.emptyHint}>اضغط على ⋮ في القارئ للإضافة</Text>
      </View>
    );
  }

  return (
    <FlashList
      data={bookmarks}

      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => (
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/(tabs)/quran/[surahId]',
              params: { surahId: String(item.surahId), initialAyah: String(item.ayahNum) },
            })
          }
          style={({ pressed }) => [styles.surahRow, pressed && styles.surahRowPressed]}
        >
          <View style={{ marginLeft: 8 }}>
            <AppIcon name="bookmark" size={20} color={colors.gold} fill={colors.gold} />
          </View>
          <View style={{ flex: 1, marginHorizontal: 12 }}>
            <Text style={styles.surahAr}>{item.surahNameAr}</Text>
            <Text style={styles.surahEn}>{item.verseKey}</Text>
          </View>
          <Text style={styles.ayahCount}>آية {item.ayahNum}</Text>
        </Pressable>
      )}
    />
  );
}

// ─── Coming Soon placeholder ──────────────────────────────────────────────────

function ComingSoonTab() {
  return (
    <View style={styles.center}>
      <Text style={styles.emptyText}>قادماً قريباً</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: {
    fontFamily: fonts.arabic,
    fontSize: 24,
    color: colors.text.arabic,
    lineHeight: 36,
  },

  // Resume card
  resumeCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: colors.teal.DEFAULT,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.teal.light,
  },
  resumeCardPressed: { opacity: 0.85 },
  resumeLabel: {
    fontFamily: fonts.arabic,
    fontSize: 11,
    color: colors.teal.bright,
    lineHeight: 18,
    letterSpacing: 0.5,
  },
  resumeSurah: {
    fontFamily: fonts.arabic,
    fontSize: 18,
    color: colors.text.arabic,
    lineHeight: 28,
  },
  resumeAyah: {
    fontFamily: fonts.arabic,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 20,
  },

  // Tab strip
  tabStrip: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.bg.card,
    borderRadius: 10,
    padding: 3,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: colors.teal.DEFAULT,
  },
  tabLabel: {
    fontFamily: fonts.arabic,
    fontSize: 13,
    color: colors.text.muted,
    lineHeight: 20,
  },
  tabLabelActive: {
    color: colors.teal.bright,
  },

  // Surah rows
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  surahRowPressed: {
    backgroundColor: colors.bg.cardHover,
  },
  numChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.teal.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numChipText: {
    fontFamily: fonts.latin,
    fontSize: 13,
    color: colors.teal.bright,
    fontWeight: '700',
  },
  surahAr: {
    fontFamily: fonts.arabic,
    fontSize: 17,
    color: colors.text.arabic,
    lineHeight: 26,
    textAlign: 'right',
  },
  surahEn: {
    fontFamily: fonts.latin,
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 1,
  },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeMakki:  { backgroundColor: `${colors.gold}22` },
  badgeMadani: { backgroundColor: `${colors.teal.bright}22` },
  badgeText: {
    fontFamily: fonts.arabic,
    fontSize: 11,
    lineHeight: 18,
  },
  ayahCount: {
    fontFamily: fonts.arabic,
    fontSize: 12,
    color: colors.text.muted,
    lineHeight: 20,
  },

  // Empty / error states
  errorText: {
    fontFamily: fonts.arabic,
    fontSize: 15,
    color: colors.error,
    lineHeight: 24,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 8,
    backgroundColor: colors.teal.DEFAULT,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    fontFamily: fonts.arabic,
    fontSize: 14,
    color: colors.teal.bright,
    lineHeight: 22,
  },
  emptyText: {
    fontFamily: fonts.arabic,
    fontSize: 18,
    color: colors.text.secondary,
    lineHeight: 28,
  },
  emptyHint: {
    fontFamily: fonts.arabic,
    fontSize: 13,
    color: colors.text.muted,
    lineHeight: 22,
  },
});
