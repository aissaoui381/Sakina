import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import {
  fetchChapter,
  fetchChapters,
  fetchVerses,
  getTranslationId,
  type Chapter,
  type Verse,
} from '@/lib/api/quran';
import { useAppStore } from '@/stores/useAppStore';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface QuranProgress {
  surahId: number;
  ayahNum: number;
  surahNameAr: string;
  lastReadAt: number;
}

export interface QuranBookmark {
  id: string;        // `${surahId}:${ayahNum}`
  surahId: number;
  ayahNum: number;
  verseKey: string;
  surahNameAr: string;
  arabicText: string;
  savedAt: number;
}

const PROGRESS_KEY  = 'quran_progress_v1';
const BOOKMARKS_KEY = 'quran_bookmarks_v1';

// ─── Chapters hook ────────────────────────────────────────────────────────────

export function useChapters() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setChapters(await fetchChapters());
    } catch (e) {
      setError('فشل تحميل السور');
      console.error('[useChapters]', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return { chapters, loading, error, refresh: load };
}

// ─── Single surah (verses) hook ───────────────────────────────────────────────

export function useSurah(surahId: number, tajweed = false) {
  const language      = useAppStore((s) => s.language);
  const translationId = getTranslationId(language);

  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [verses,  setVerses]  = useState<Verse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ch, vs] = await Promise.all([
        fetchChapter(surahId),
        fetchVerses(surahId, translationId, tajweed),
      ]);
      setChapter(ch);
      setVerses(vs);
    } catch (e) {
      setError('فشل تحميل الآيات');
      console.error('[useSurah]', e);
    } finally {
      setLoading(false);
    }
  }, [surahId, translationId, tajweed]);

  useEffect(() => { void load(); }, [load]);

  return { chapter, verses, loading, error, refresh: load };
}

// ─── Progress ─────────────────────────────────────────────────────────────────

export function useQuranProgress() {
  const [progress, setProgress] = useState<QuranProgress | null>(null);

  useEffect(() => {
    void AsyncStorage.getItem(PROGRESS_KEY).then((raw) => {
      if (raw) setProgress(JSON.parse(raw) as QuranProgress);
    });
  }, []);

  const saveProgress = useCallback(async (p: QuranProgress) => {
    setProgress(p);
    await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    // TODO: also upsert to Convex quranProgress table once `npx convex dev` is run
  }, []);

  return { progress, saveProgress };
}

// ─── Bookmarks ────────────────────────────────────────────────────────────────

export function useQuranBookmarks() {
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);

  const load = useCallback(async () => {
    const raw = await AsyncStorage.getItem(BOOKMARKS_KEY);
    setBookmarks(raw ? (JSON.parse(raw) as QuranBookmark[]) : []);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const toggleBookmark = useCallback(async (bm: Omit<QuranBookmark, 'savedAt' | 'id'>) => {
    const id = `${bm.surahId}:${bm.ayahNum}`;
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === id);
      const next = exists
        ? prev.filter((b) => b.id !== id)
        : [{ ...bm, id, savedAt: Date.now() }, ...prev];
      void AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      // TODO: sync to Convex quranBookmarks once initialized
      return next;
    });
  }, []);

  const isBookmarked = useCallback(
    (surahId: number, ayahNum: number) =>
      bookmarks.some((b) => b.surahId === surahId && b.ayahNum === ayahNum),
    [bookmarks],
  );

  return { bookmarks, toggleBookmark, isBookmarked, reload: load };
}
