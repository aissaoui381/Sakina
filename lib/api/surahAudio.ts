/**
 * Full-surah Quran audio (quranicaudio.com).
 *
 * Streams the complete surah recitation, caching to Expo FileSystem so the
 * second listen works offline. quranicaudio.com explicitly licenses its
 * recordings free for everyone to listen, download, and distribute.
 *
 * For verse-by-verse audio (reader highlighting) see lib/api/everyayah.ts.
 */

import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

import { getReciterById } from '@/constants/reciters';

const QURANIC_AUDIO_BASE = 'https://download.quranicaudio.com/quran';
const SURAH_DIR = `${FileSystem.documentDirectory ?? ''}surah_audio/`;

const MIN_BYTES = 10_000;

/** Remote full-surah URL for a reciter. */
export function getSurahAudioUrl(surahId: number, reciterId: string): string {
  const reciter = getReciterById(reciterId);
  const s = String(surahId).padStart(3, '0');
  return `${QURANIC_AUDIO_BASE}/${reciter.quranicAudioPath}/${s}.mp3`;
}

function localPath(surahId: number, reciterId: string): string {
  const s = String(surahId).padStart(3, '0');
  // reciterId is a safe slug; folder-per-reciter keeps the cache tidy
  return `${SURAH_DIR}${reciterId}/${s}.mp3`;
}

async function ensureDir(reciterId: string): Promise<void> {
  const dir = `${SURAH_DIR}${reciterId}/`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

/**
 * Returns a source for expo-audio's `createAudioPlayer`:
 *  - a cached local file:// URI when available
 *  - otherwise downloads + caches, falling back to streaming the CDN URL
 */
export async function resolveSurahAudio(
  surahId: number,
  reciterId: string,
): Promise<{ uri: string }> {
  const cdnUrl = getSurahAudioUrl(surahId, reciterId);

  // Web can't use FileSystem — stream directly.
  if (Platform.OS === 'web') return { uri: cdnUrl };

  const dest = localPath(surahId, reciterId);

  try {
    const info = await FileSystem.getInfoAsync(dest);
    if (info.exists && info.size && info.size > MIN_BYTES) {
      return { uri: dest };
    }

    await ensureDir(reciterId);
    const result = await FileSystem.downloadAsync(cdnUrl, dest);
    if (result.status === 200) return { uri: dest };
  } catch {
    // fall through to streaming
  }

  return { uri: cdnUrl };
}

/** Whether a surah is already downloaded for offline play. */
export async function isSurahCached(surahId: number, reciterId: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const info = await FileSystem.getInfoAsync(localPath(surahId, reciterId));
    return !!(info.exists && info.size && info.size > MIN_BYTES);
  } catch {
    return false;
  }
}

/** Delete cached surah audio (free storage). */
export async function clearSurahCache(reciterId?: string): Promise<void> {
  try {
    const target = reciterId ? `${SURAH_DIR}${reciterId}/` : SURAH_DIR;
    await FileSystem.deleteAsync(target, { idempotent: true });
  } catch {}
}
