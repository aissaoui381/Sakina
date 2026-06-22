import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { AppIcon, type IconName } from '@/components/ui/Icon';
import { fonts } from '@/constants/fonts';
import { useSurah, useQuranProgress, useQuranBookmarks } from '@/hooks/useQuran';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import {
  parseTajweedText,
  stripHtml,
  type TajweedSegment,
  type Verse,
} from '@/lib/api/quran';

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ReaderScreen() {
  const { surahId: surahIdParam, initialAyah } = useLocalSearchParams<{
    surahId: string;
    initialAyah?: string;
  }>();
  const surahId = Number(surahIdParam ?? '1');

  const insets = useSafeAreaInsets();

  // State
  const [tajweedOn,        setTajweedOn]        = useState(false);
  const [translationOn,    setTranslationOn]    = useState(true);
  const [selectedVerse,    setSelectedVerse]    = useState<Verse | null>(null);
  const [actionSheetOpen,  setActionSheetOpen]  = useState(false);

  // Data + audio
  const { chapter, verses, loading, error } = useSurah(surahId, tajweedOn);
  const audio = useQuranAudio();
  const { saveProgress }  = useQuranProgress();
  const { isBookmarked, toggleBookmark } = useQuranBookmarks();

  const listRef = useRef<FlashListRef<Verse>>(null);
  const ayahsRead = useRef(0);

  // ── Initial scroll ────────────────────────────────────────────────────────

  useEffect(() => {
    if (!verses.length || !initialAyah) return;
    const idx = Number(initialAyah) - 1;
    if (idx > 0) {
      setTimeout(() => listRef.current?.scrollToIndex({ index: idx, animated: false }), 300);
    }
  }, [verses, initialAyah]);

  // ── Auto-scroll to active verse during audio playback ────────────────────

  useEffect(() => {
    const ayah = audio.audioState.currentAyah;
    if (!ayah || !verses.length) return;
    const idx = ayah - 1;
    if (idx >= 0 && idx < verses.length) {
      listRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0.3 });
    }
  }, [audio.audioState.currentAyah, verses.length]);

  // ── Progress tracking ─────────────────────────────────────────────────────

  const handleViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: { item: Verse }[] }) => {
      if (!viewableItems.length || !chapter) return;
      const lastVisible = viewableItems[viewableItems.length - 1];
      ayahsRead.current = lastVisible.item.verse_number;

      // Save every 10 ayahs
      if (lastVisible.item.verse_number % 10 === 0) {
        void saveProgress({
          surahId,
          ayahNum:    lastVisible.item.verse_number,
          surahNameAr: chapter.name_arabic,
          lastReadAt: Date.now(),
        });
      }
    },
    [chapter, surahId, saveProgress],
  );

  // Save progress when leaving
  useEffect(() => {
    return () => {
      if (!chapter || ayahsRead.current === 0) return;
      void saveProgress({
        surahId,
        ayahNum:    ayahsRead.current,
        surahNameAr: chapter.name_arabic,
        lastReadAt: Date.now(),
      });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Action sheet handlers ─────────────────────────────────────────────────

  const openActionSheet = useCallback((verse: Verse) => {
    setSelectedVerse(verse);
    setActionSheetOpen(true);
  }, []);

  const handlePlayFrom = useCallback((verse: Verse) => {
    setActionSheetOpen(false);
    void audio.playAyah(surahId, verse.verse_number, verses.length);
  }, [audio, surahId, verses.length]);

  const handleBookmark = useCallback((verse: Verse) => {
    if (!chapter) return;
    void toggleBookmark({
      surahId,
      ayahNum:    verse.verse_number,
      verseKey:   verse.verse_key,
      surahNameAr: chapter.name_arabic,
      arabicText: verse.text_uthmani,
    });
    setActionSheetOpen(false);
  }, [chapter, surahId, toggleBookmark]);

  const handleShare = useCallback((verse: Verse) => {
    const text = `${verse.text_uthmani}\n— ${verse.verse_key}`;
    void Share.share({ message: text });
    setActionSheetOpen(false);
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────

  const renderItem = useCallback(
    ({ item }: { item: Verse }) => (
      <AyahBlock
        verse={item}
        isActive={audio.audioState.currentAyah === item.verse_number}
        showTranslation={translationOn}
        tajweedOn={tajweedOn}
        onPressVerse={openActionSheet}
        bookmarked={isBookmarked(surahId, item.verse_number)}
      />
    ),
    [
      audio.audioState.currentAyah,
      translationOn,
      tajweedOn,
      openActionSheet,
      isBookmarked,
      surahId,
    ],
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.headerBtn}>
          <Text style={styles.headerBtnText}>→</Text>
        </Pressable>

        <Text style={styles.surahTitle} numberOfLines={1}>
          {chapter?.name_arabic ?? ''}
        </Text>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => setTajweedOn((v) => !v)}
            style={[styles.headerBtn, tajweedOn && styles.headerBtnActive]}
            hitSlop={8}
          >
            <Text style={[styles.headerBtnText, tajweedOn && styles.headerBtnTextActive]}>
              تجويد
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTranslationOn((v) => !v)}
            style={[styles.headerBtn, translationOn && styles.headerBtnActive]}
            hitSlop={8}
          >
            <Text style={[styles.headerBtnText, translationOn && styles.headerBtnTextActive]}>
              ترجمة
            </Text>
          </Pressable>
        </View>
      </View>

      {/* ── Bismillah ── */}
      {chapter?.bismillah_pre && (
        <View style={styles.bismillah}>
          <Text style={styles.bismillahText}>
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </Text>
        </View>
      )}

      {/* ── Verse list ── */}
      {loading && !verses.length ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.teal.bright} size="large" />
        </View>
      ) : error && !verses.length ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlashList
          ref={listRef}
          data={verses}
          renderItem={renderItem}

          keyExtractor={(item) => item.verse_key}
          onViewableItemsChanged={handleViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
          contentContainerStyle={{ paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* ── Audio player ── */}
      <AudioPlayer
        surahId={surahId}
        totalAyahs={verses.length}
        audio={audio}
        insetBottom={insets.bottom}
      />

      {/* ── Action sheet ── */}
      {selectedVerse && (
        <AyahActionSheet
          open={actionSheetOpen}
          verse={selectedVerse}
          isBookmarked={isBookmarked(surahId, selectedVerse.verse_number)}
          onClose={() => setActionSheetOpen(false)}
          onPlay={() => handlePlayFrom(selectedVerse)}
          onBookmark={() => handleBookmark(selectedVerse)}
          onShare={() => handleShare(selectedVerse)}
        />
      )}
    </View>
  );
}

// ─── Ayah Block ───────────────────────────────────────────────────────────────

const AyahBlock = memo(function AyahBlock({
  verse,
  isActive,
  showTranslation,
  tajweedOn,
  onPressVerse,
  bookmarked,
}: {
  verse: Verse;
  isActive: boolean;
  showTranslation: boolean;
  tajweedOn: boolean;
  /** Stable handler — receives the verse, so memo'd rows skip re-renders */
  onPressVerse: (verse: Verse) => void;
  bookmarked: boolean;
}) {
  const translation = verse.translations?.[0];
  const tajweedSegments = useMemo<TajweedSegment[]>(
    () =>
      tajweedOn && verse.text_uthmani_tajweed
        ? parseTajweedText(verse.text_uthmani_tajweed)
        : [],
    [tajweedOn, verse.text_uthmani_tajweed],
  );

  return (
    <Pressable
      onPress={() => onPressVerse(verse)}
      style={({ pressed }) => [
        styles.ayahBlock,
        isActive && styles.ayahBlockActive,
        pressed && !isActive && styles.ayahBlockPressed,
      ]}
    >
      {/* Verse key row */}
      <View style={styles.ayahKeyRow}>
        <View style={[styles.ayahChip, isActive && styles.ayahChipActive]}>
          <Text style={[styles.ayahChipText, isActive && styles.ayahChipTextActive]}>
            {verse.verse_number}
          </Text>
        </View>
        {bookmarked && <AppIcon name="bookmark" size={13} color={colors.gold} fill={colors.gold} />}
        <Text style={styles.verseKey}>{verse.verse_key}</Text>
      </View>

      {/* Arabic text */}
      <View style={styles.arabicContainer}>
        {tajweedOn && tajweedSegments.length > 0 ? (
          <Text style={styles.arabicText}>
            {tajweedSegments.map((seg, i) => (
              <Text key={i} style={seg.color ? { color: seg.color } : undefined}>
                {seg.text}
              </Text>
            ))}
          </Text>
        ) : (
          <Text style={styles.arabicText}>{verse.text_uthmani}</Text>
        )}
      </View>

      {/* Translation */}
      {showTranslation && translation && (
        <Text style={styles.translationText}>
          {stripHtml(translation.text)}
        </Text>
      )}
    </Pressable>
  );
});

// ─── Audio Player ─────────────────────────────────────────────────────────────

function AudioPlayer({
  surahId,
  totalAyahs,
  audio,
  insetBottom,
}: {
  surahId: number;
  totalAyahs: number;
  audio: ReturnType<typeof useQuranAudio>;
  insetBottom: number;
}) {
  const { audioState, reciter, pause, resume, playNext, playPrev, playAyah } = audio;
  const isActive = audioState.currentAyah > 0;
  const progress =
    audioState.durationMs > 0 ? audioState.positionMs / audioState.durationMs : 0;

  return (
    <View style={[styles.player, { paddingBottom: insetBottom + 8 }]}>
      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` as `${number}%` }]} />
      </View>

      <View style={styles.playerControls}>
        {/* Reciter + current ayah */}
        <View style={{ flex: 1 }}>
          <Text style={styles.reciterName} numberOfLines={1}>{reciter.nameAr}</Text>
          {isActive && (
            <Text style={styles.currentAyahLabel}>
              آية {audioState.currentAyah}
            </Text>
          )}
        </View>

        {/* Prev */}
        <Pressable
          onPress={() => void playPrev()}
          style={styles.playerBtn}
          disabled={!isActive}
        >
          <Text style={[styles.playerBtnText, !isActive && styles.playerBtnDisabled]}>⏮</Text>
        </Pressable>

        {/* Play / Pause / Loading */}
        <Pressable
          onPress={() => {
            if (audioState.isLoading) return;
            if (!isActive) { void playAyah(surahId, 1, totalAyahs); return; }
            audioState.isPlaying ? void pause() : void resume();
          }}
          style={styles.playBtn}
        >
          {audioState.isLoading ? (
            <ActivityIndicator color={colors.white} size="small" />
          ) : (
            <Text style={styles.playBtnText}>
              {audioState.isPlaying ? '⏸' : '▶'}
            </Text>
          )}
        </Pressable>

        {/* Next */}
        <Pressable
          onPress={() => void playNext(totalAyahs)}
          style={styles.playerBtn}
          disabled={!isActive}
        >
          <Text style={[styles.playerBtnText, !isActive && styles.playerBtnDisabled]}>⏭</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Ayah Action Sheet ────────────────────────────────────────────────────────

function AyahActionSheet({
  open,
  verse,
  isBookmarked: bm,
  onClose,
  onPlay,
  onBookmark,
  onShare,
}: {
  open: boolean;
  verse: Verse;
  isBookmarked: boolean;
  onClose: () => void;
  onPlay: () => void;
  onBookmark: () => void;
  onShare: () => void;
}) {
  const slideAnim = useRef(new Animated.Value(300)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (open) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 80,
        friction: 12,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 300,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [open, slideAnim]);

  const ACTIONS: { icon: IconName; label: string; onPress: () => void }[] = [
    { icon: 'play',     label: 'تشغيل من هنا',                              onPress: onPlay },
    { icon: 'bookmark', label: bm ? 'إزالة من المفضلة' : 'إضافة للمفضلة', onPress: onBookmark },
    { icon: 'share',    label: 'مشاركة',                                    onPress: onShare },
  ];

  return (
    <Modal
      transparent
      animationType="none"
      visible={open}
      onRequestClose={onClose}
    >
      <Pressable onPress={onClose} style={styles.sheetBackdrop}>
        <Animated.View
          style={[
            styles.sheetContainer,
            { paddingBottom: insets.bottom + 16 },
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          <Pressable>
            {/* Handle */}
            <View style={styles.sheetHandle} />

            {/* Verse preview */}
            <Text style={styles.sheetVersePreview} numberOfLines={2}>
              {verse.text_uthmani}
            </Text>
            <Text style={styles.sheetVerseKey}>{verse.verse_key}</Text>

            {/* Actions */}
            {ACTIONS.map((action) => (
              <Pressable
                key={action.label}
                onPress={action.onPress}
                style={({ pressed }) => [
                  styles.sheetAction,
                  pressed && styles.sheetActionPressed,
                ]}
              >
                <View style={{ marginLeft: 8 }}>
                  <AppIcon name={action.icon} size={20} color={colors.teal.bright} />
                </View>
                <Text style={styles.sheetActionText}>{action.label}</Text>
              </Pressable>
            ))}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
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
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  surahTitle: {
    flex: 1,
    fontFamily: fonts.arabic,
    fontSize: 18,
    color: colors.text.arabic,
    lineHeight: 28,
    textAlign: 'center',
  },
  headerActions: { flexDirection: 'row', gap: 6 },
  headerBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerBtnActive: {
    backgroundColor: colors.teal.DEFAULT,
    borderColor: colors.teal.bright,
  },
  headerBtnText: {
    fontFamily: fonts.arabic,
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  headerBtnTextActive: {
    color: colors.teal.bright,
  },

  // Bismillah
  bismillah: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  bismillahText: {
    fontFamily: fonts.quran,
    fontSize: 22,
    color: colors.text.arabic,
    textAlign: 'center',
    lineHeight: 40,
  },

  // Ayah block
  ayahBlock: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  ayahBlockActive: {
    backgroundColor: `${colors.teal.bright}14`,
  },
  ayahBlockPressed: {
    backgroundColor: colors.bg.cardHover,
  },

  // Verse key row
  ayahKeyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  ayahChip: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.teal.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahChipActive: {
    backgroundColor: colors.teal.bright,
  },
  ayahChipText: {
    fontFamily: fonts.latin,
    fontSize: 11,
    color: colors.teal.bright,
    fontWeight: '700',
  },
  ayahChipTextActive: {
    color: colors.white,
  },
  verseKey: {
    fontFamily: fonts.latin,
    fontSize: 11,
    color: colors.text.muted,
    marginLeft: 'auto',
  },

  // Arabic text
  arabicContainer: {
    alignItems: 'flex-end',
  },
  arabicText: {
    fontFamily: fonts.quran,
    fontSize: 24,
    color: colors.text.arabic,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 44,
  },

  // Translation
  translationText: {
    fontFamily: fonts.latin,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 22,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },

  // Audio player
  player: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.bg.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  progressTrack: {
    height: 3,
    backgroundColor: colors.border,
    borderRadius: 2,
    marginBottom: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: 3,
    backgroundColor: colors.teal.bright,
    borderRadius: 2,
  },
  playerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reciterName: {
    fontFamily: fonts.arabic,
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  currentAyahLabel: {
    fontFamily: fonts.arabic,
    fontSize: 11,
    color: colors.teal.bright,
    lineHeight: 18,
  },
  playerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerBtnText: {
    fontSize: 16,
    color: colors.text.primary,
  },
  playerBtnDisabled: {
    opacity: 0.3,
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.teal.bright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnText: {
    fontSize: 18,
    color: colors.white,
  },

  // Action sheet
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,13,26,0.7)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: colors.bg.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetVersePreview: {
    fontFamily: fonts.quran,
    fontSize: 18,
    color: colors.text.arabic,
    textAlign: 'right',
    lineHeight: 32,
    marginBottom: 4,
  },
  sheetVerseKey: {
    fontFamily: fonts.latin,
    fontSize: 12,
    color: colors.text.muted,
    marginBottom: 16,
    textAlign: 'right',
  },
  sheetAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  sheetActionPressed: {
    backgroundColor: colors.bg.cardHover,
  },
  sheetActionText: {
    fontFamily: fonts.arabic,
    fontSize: 16,
    color: colors.text.primary,
    flex: 1,
    textAlign: 'right',
    lineHeight: 26,
  },

  errorText: {
    fontFamily: fonts.arabic,
    fontSize: 15,
    color: colors.error,
    textAlign: 'center',
    lineHeight: 24,
  },
});
