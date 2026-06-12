/**
 * Athan Audio Manager
 *
 * Priority order for resolving audio source:
 *   1. Bundled M4A/AAC (ships with the app — always offline-ready; AAC at the
 *      sources' native sample rates keeps the bundle small)
 *   2. Locally cached file downloaded from CDN on first use (CDN serves .mp3,
 *      cached verbatim as .mp3 — see cacheUri for why the extension stays)
 *   3. Fallback to bundled Makkah
 *
 * Uses expo-file-system legacy API (stable, fully typed).
 */

import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

// ─── Reciter catalogue ────────────────────────────────────────────────────────

export interface AthanReciter {
  id:      string;
  nameAr:  string;
  nameFr:  string;
  cdnUrl:  string;
  bundled: boolean;
}

export const ATHAN_RECITERS: AthanReciter[] = [
  {
    id:      'makkah',
    nameAr:  'أذان مكة المكرمة',
    nameFr:  'Adhan Makkah',
    cdnUrl:  'https://www.islamcan.com/audio/adhan/azan1.mp3',
    bundled: true,
  },
  {
    id:      'madinah',
    nameAr:  'أذان المدينة المنورة',
    nameFr:  'Adhan Madinah',
    cdnUrl:  'https://www.islamcan.com/audio/adhan/azan2.mp3',
    bundled: true,
  },
  {
    id:      'fajr_special',
    nameAr:  'أذان الفجر',
    nameFr:  'Adhan Fajr',
    cdnUrl:  'https://www.islamcan.com/audio/adhan/azan5.mp3',
    bundled: true,
  },
  {
    id:      'classic',
    nameAr:  'أذان كلاسيكي',
    nameFr:  'Adhan classique',
    cdnUrl:  'https://www.islamcan.com/audio/adhan/azan4.mp3',
    bundled: false,
  },
  {
    id:      'short',
    nameAr:  'أذان قصير',
    nameFr:  'Adhan court',
    cdnUrl:  'https://www.islamcan.com/audio/adhan/azan6.mp3',
    bundled: false,
  },
];

// ─── Bundled assets ───────────────────────────────────────────────────────────

const BUNDLED: Record<string, number> = {
  makkah:       require('../assets/sounds/makkah.m4a'),
  madinah:      require('../assets/sounds/madinah.m4a'),
  fajr_special: require('../assets/sounds/fajr_special.m4a'),
};

// ─── Cache helpers ────────────────────────────────────────────────────────────

const MIN_BYTES = 10_000;

function cacheUri(id: string): string {
  const base = FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? '';
  // Cache keeps the .mp3 extension on purpose: the CDN serves MP3 bytes and
  // iOS AVPlayer resolves local file format FROM the extension — naming MP3
  // bytes ".m4a" can fail to play on iOS. Only bundled assets moved to M4A.
  return `${base}athan_cache/${id}.mp3`;
}

async function ensureCacheDir(id: string): Promise<void> {
  const base = FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? '';
  const dir  = `${base}athan_cache/`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Returns the audio source for expo-audio's `createAudioPlayer`.
 * Bundled reciters resolve instantly; extras are cached on first use.
 * Always falls back to bundled Makkah.
 */
export async function resolveAthanSource(
  id: string,
): Promise<number | { uri: string }> {
  // 1. Bundled — instant, no I/O
  const bundled = BUNDLED[id];
  if (bundled !== undefined) return bundled;

  // 2. FileSystem only on native
  if (Platform.OS === 'web') return BUNDLED.makkah!;

  const reciter = ATHAN_RECITERS.find((r) => r.id === id);
  if (!reciter) {
    console.warn(`[athanAudio] unknown reciter "${id}", falling back to makkah`);
    return BUNDLED.makkah!;
  }

  try {
    await ensureCacheDir(id);
    const uri  = cacheUri(id);
    const info = await FileSystem.getInfoAsync(uri);

    if (info.exists && info.size && info.size > MIN_BYTES) {
      return { uri };
    }

    // Download & cache
    console.log(`[athanAudio] downloading "${id}"...`);
    const result = await FileSystem.downloadAsync(reciter.cdnUrl, uri);
    if (result.status === 200) {
      return { uri };
    }
  } catch (e) {
    console.warn(`[athanAudio] cache/download failed for "${id}"`, e);
  }

  // 3. Hard fallback
  return BUNDLED.makkah!;
}

/**
 * Pre-warm cache for a reciter silently in the background.
 * Call this when the user picks a new reciter in Settings.
 */
export async function prefetchAthan(id: string): Promise<void> {
  if (BUNDLED[id] !== undefined) return;
  try { await resolveAthanSource(id); } catch { /* silent */ }
}

/**
 * Delete cached file(s) to free storage.
 */
export async function clearAthanCache(id?: string): Promise<void> {
  try {
    if (id) {
      await FileSystem.deleteAsync(cacheUri(id), { idempotent: true });
    } else {
      const base = FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? '';
      await FileSystem.deleteAsync(`${base}athan_cache/`, { idempotent: true });
    }
  } catch {}
}

/**
 * Sync, instant bundled source — use for Settings preview (no waiting).
 */
export function getBundledSource(id: string): number {
  return BUNDLED[id] ?? BUNDLED.makkah!;
}
