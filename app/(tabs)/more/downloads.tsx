/**
 * Quran Offline Download Manager
 *
 * Pre-fetches all 114 surahs into AsyncStorage so the Quran works fully offline.
 * Uses the same cache keys as lib/api/quran.ts — once downloaded, the Quran
 * reader reads from cache and never hits the network.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon } from '@/components/ui/Icon';
import { fetchChapters, fetchVerses } from '@/lib/api/quran';
import { useAppStore } from '@/stores/useAppStore';

// ─── Constants ─────────────────────────────────────────────────────────────────

const TOTAL_SURAHS = 114;

interface DownloadPack {
  id:          string;
  nameAr:      string;
  nameFr:      string;
  langCode:    string;
  translationId: number;
  sizeApprox:  string;
}

const PACKS_BASE = [
  { id: 'fr', langCode: 'fr', translationId: 131, sizeApprox: '~8 MB'  },
  { id: 'en', langCode: 'en', translationId: 20,  sizeApprox: '~7 MB'  },
  { id: 'ar', langCode: 'ar', translationId: 169, sizeApprox: '~12 MB' },
] as const;

// ─── Cache key helpers ─────────────────────────────────────────────────────────

function verseKey(surahId: number, translationId: number): string {
  return `quran_ch${surahId}_tr${translationId}_v1`;
}

async function countCachedSurahs(translationId: number): Promise<number> {
  let count = 0;
  for (let i = 1; i <= TOTAL_SURAHS; i++) {
    const val = await AsyncStorage.getItem(verseKey(i, translationId));
    if (val !== null) count++;
  }
  return count;
}

async function deletePackCache(translationId: number): Promise<void> {
  const keys: string[] = [];
  for (let i = 1; i <= TOTAL_SURAHS; i++) {
    keys.push(verseKey(i, translationId));
  }
  await AsyncStorage.multiRemove(keys);
}

// ─── Main screen ────────────────────────────────────────────────────────────────

export default function DownloadsScreen() {
  const insets   = useSafeAreaInsets();
  const { t }    = useTranslation();
  const language = useAppStore((s) => s.language);
  const isFr     = language === 'fr';

  const PACKS = [
    { ...PACKS_BASE[0], nameAr: t('downloads.packFr'), nameFr: 'Traduction française' },
    { ...PACKS_BASE[1], nameAr: t('downloads.packEn'), nameFr: 'Traduction anglaise'  },
    { ...PACKS_BASE[2], nameAr: t('downloads.packAr'), nameFr: 'Tafsir arabe'         },
  ];

  const [packStatus, setPackStatus] = useState<Record<string, { cached: number; loading: boolean }>>({});
  const abortRef = useRef<boolean>(false);

  // Load initial cache status for all packs
  const refreshStatus = useCallback(async () => {
    for (const pack of PACKS) {
      setPackStatus((prev) => ({ ...prev, [pack.id]: { cached: 0, loading: true } }));
      const count = await countCachedSurahs(pack.translationId);
      setPackStatus((prev) => ({ ...prev, [pack.id]: { cached: count, loading: false } }));
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
    return () => { abortRef.current = true; };
  }, [refreshStatus]);

  // Download a full pack
  const downloadPack = useCallback(async (pack: DownloadPack) => {
    abortRef.current = false;
    let downloaded = 0;
    let failed = 0;

    // Ensure chapters list is cached first
    try { await fetchChapters(); } catch { /* ignore */ }

    for (let surahId = 1; surahId <= TOTAL_SURAHS; surahId++) {
      if (abortRef.current) return;

      const key = verseKey(surahId, pack.translationId);
      const existing = await AsyncStorage.getItem(key);
      if (existing !== null) {
        downloaded++;
        setPackStatus((prev) => ({
          ...prev,
          [pack.id]: { cached: downloaded, loading: true },
        }));
        continue;
      }

      try {
        await fetchVerses(surahId, pack.translationId);
        downloaded++;
      } catch {
        failed++;
      }

      setPackStatus((prev) => ({
        ...prev,
        [pack.id]: { cached: downloaded, loading: true },
      }));
    }

    // Final exact count from storage
    const finalCount = await countCachedSurahs(pack.translationId);
    setPackStatus((prev) => ({
      ...prev,
      [pack.id]: { cached: finalCount, loading: false },
    }));

    if (abortRef.current) return;

    if (failed > 0 && finalCount < TOTAL_SURAHS) {
      Alert.alert(
        'تحميل جزئي',
        `تم تحميل ${finalCount} من ${TOTAL_SURAHS} سورة.\nفشل ${failed} — تحقق من الاتصال وأعد المحاولة.`,
        [{ text: 'حسناً', style: 'default' }],
      );
    }
  }, []);

  // Delete a pack
  const deletePack = useCallback((pack: { id: string; translationId: number; nameAr: string; nameFr: string }) => {
    Alert.alert(
      t('downloads.deleteTitle'),
      t('downloads.deleteMsg', { name: isFr ? pack.nameFr : pack.nameAr }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            setPackStatus((prev) => ({ ...prev, [pack.id]: { cached: 0, loading: true } }));
            await deletePackCache(pack.translationId);
            setPackStatus((prev) => ({ ...prev, [pack.id]: { cached: 0, loading: false } }));
          },
        },
      ],
    );
  }, [t, isFr]);

  // Cancel ongoing download
  const cancelDownload = useCallback(() => {
    abortRef.current = true;
    void refreshStatus();
  }, [refreshStatus]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>

      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{t('downloads.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Info card */}
        <Animated.View entering={FadeInDown.delay(80).springify().damping(18)} style={styles.infoCard}>
          <View style={styles.infoEmoji}>
            <AppIcon name="phone" size={30} color={colors.teal.bright} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>{t('downloads.infoTitle')}</Text>
            <Text style={styles.infoBody}>{t('downloads.infoBody')}</Text>
          </View>
        </Animated.View>

        {/* Pack list */}
        <Text style={styles.sectionLabel}>{t('downloads.packs')}</Text>

        {PACKS.map((pack, packIdx) => {
          const status = packStatus[pack.id] ?? { cached: 0, loading: true };
          const isDownloaded  = status.cached >= TOTAL_SURAHS;
          const isDownloading = status.loading && status.cached > 0 && !isDownloaded;
          const progress      = status.cached / TOTAL_SURAHS;

          return (
            <Animated.View key={pack.id} entering={FadeInDown.delay(160 + packIdx * 80).springify().damping(18)} style={styles.packCard}>
              <View style={styles.packTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.packNameAr}>{pack.nameAr}</Text>
                  <Text style={styles.packNameFr}>{pack.nameFr}</Text>
                  <Text style={styles.packSize}>{pack.sizeApprox}</Text>
                </View>

                <PackStatusChip
                  isFr={isFr}
                  isDownloaded={isDownloaded}
                  isDownloading={isDownloading}
                  initialLoading={status.loading && status.cached === 0}
                  onDownload={() => void downloadPack(pack)}
                  onDelete={() => deletePack(pack)}
                  onCancel={cancelDownload}
                />
              </View>

              {/* Progress bar — visible during download or when partial */}
              {(status.cached > 0 || isDownloading) && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.round(progress * 100)}%` as `${number}%` },
                        isDownloaded && styles.progressFillDone,
                      ]}
                    />
                  </View>
                  <Text style={styles.progressLabel}>
                    {status.cached}/{TOTAL_SURAHS} {t('downloads.surahs')}
                    {isDownloaded ? ` ${t('downloads.complete')}` : ''}
                  </Text>
                </View>
              )}
            </Animated.View>
          );
        })}

        {/* Storage info */}
        <Animated.View entering={FadeInDown.delay(400).springify().damping(18)} style={styles.storageNote}>
          <Text style={styles.storageNoteText}>{t('downloads.storage')}</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ─── Pack status chip ──────────────────────────────────────────────────────────

function PackStatusChip({
  isDownloaded, isDownloading, initialLoading, onDownload, onDelete, onCancel,
}: {
  isFr: boolean;
  isDownloaded: boolean;
  isDownloading: boolean;
  initialLoading: boolean;
  onDownload: () => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();

  if (initialLoading) {
    return <Text style={styles.statusLabel}>...</Text>;
  }

  if (isDownloading) {
    return (
      <Pressable onPress={onCancel} style={[styles.chip, styles.chipCancel]}>
        <Text style={styles.chipText}>{t('downloads.cancel')}</Text>
      </Pressable>
    );
  }

  if (isDownloaded) {
    return (
      <Pressable onPress={onDelete} style={[styles.chip, styles.chipDelete]}>
        <AppIcon name="trash" size={15} color={colors.error} />
        <Text style={[styles.chipText, styles.chipTextDelete]}>{t('downloads.delete')}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onDownload} style={[styles.chip, styles.chipDownload]}>
      <AppIcon name="downloads" size={15} color={colors.teal.bright} />
      <Text style={styles.chipText}>{t('downloads.download')}</Text>
    </Pressable>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: 16,
    paddingVertical:  12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn:     { width: 40, alignItems: 'flex-start' },
  backText:    { fontFamily: fonts.latin, fontSize: 20, color: colors.text.secondary },
  headerTitle: { fontFamily: fonts.arabic, fontSize: 18, color: colors.text.arabic, lineHeight: 28 },
  scroll:      { padding: 16, gap: 12 },

  infoCard: {
    backgroundColor: `${colors.teal.DEFAULT}33`,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     colors.teal.DEFAULT,
    padding:         16,
    flexDirection:   'row',
    alignItems:      'flex-start',
    gap:             12,
    marginBottom:    8,
  },
  infoEmoji: { alignItems: 'center', justifyContent: 'center' },
  infoTitle: { fontFamily: fonts.arabic, fontSize: 16, color: colors.teal.bright, lineHeight: 26 },
  infoBody:  { fontFamily: fonts.arabic, fontSize: 13, color: colors.text.secondary, lineHeight: 20, marginTop: 2 },

  sectionLabel: {
    fontFamily:    fonts.arabic,
    fontSize:      12,
    color:         colors.text.muted,
    letterSpacing: 0.5,
    marginBottom:  8,
    marginLeft:    4,
    lineHeight:    18,
  },

  packCard: {
    backgroundColor: colors.bg.card,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     colors.border,
    padding:         16,
    gap:             10,
    marginBottom:    8,
  },
  packTop:   { flexDirection: 'row', alignItems: 'center', gap: 12 },
  packNameAr: { fontFamily: fonts.arabic, fontSize: 16, color: colors.text.arabic, lineHeight: 26 },
  packNameFr: { fontFamily: fonts.latin, fontSize: 13, color: colors.text.secondary },
  packSize:   { fontFamily: fonts.latin, fontSize: 11, color: colors.text.muted, marginTop: 2 },

  statusLabel: { fontFamily: fonts.latin, fontSize: 12, color: colors.text.muted },

  chip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               6,
    paddingHorizontal: 14,
    paddingVertical:    8,
    borderRadius:      10,
    borderWidth:        1,
  },
  chipDownload: { borderColor: colors.teal.bright, backgroundColor: `${colors.teal.DEFAULT}44` },
  chipDelete:   { borderColor: colors.error + '66', backgroundColor: `${colors.error}15` },
  chipCancel:   { borderColor: colors.warning + '66', backgroundColor: `${colors.warning}15` },
  chipText:     { fontFamily: fonts.arabic, fontSize: 13, color: colors.teal.bright, lineHeight: 20 },
  chipTextDelete: { color: colors.error },

  progressContainer: { gap: 4 },
  progressTrack: {
    height:       6,
    borderRadius: 3,
    backgroundColor: colors.border,
    overflow:     'hidden',
  },
  progressFill: {
    height:       6,
    borderRadius: 3,
    backgroundColor: colors.teal.light,
  },
  progressFillDone: { backgroundColor: colors.success },
  progressLabel: {
    fontFamily: fonts.latin,
    fontSize:   11,
    color:      colors.text.muted,
    textAlign:  'right',
  },

  storageNote: {
    marginTop:   8,
    padding:     14,
    borderRadius: 12,
    backgroundColor: colors.bg.card,
    borderWidth:  1,
    borderColor:  colors.border,
  },
  storageNoteText: {
    fontFamily: fonts.arabic,
    fontSize:   12,
    color:      colors.text.muted,
    lineHeight: 20,
    textAlign:  'center',
  },
});
