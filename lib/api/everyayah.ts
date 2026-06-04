import * as FileSystem from 'expo-file-system/legacy';

const EVERYAYAH_BASE = 'https://everyayah.com/data';
const AUDIO_DIR = `${FileSystem.documentDirectory ?? ''}quran_audio/`;

export function getAyahAudioUrl(surahId: number, ayahNum: number, reciterId: string): string {
  const s = String(surahId).padStart(3, '0');
  const a = String(ayahNum).padStart(3, '0');
  return `${EVERYAYAH_BASE}/${reciterId}/${s}${a}.mp3`;
}

function getLocalPath(surahId: number, ayahNum: number, reciterId: string): string {
  const s = String(surahId).padStart(3, '0');
  const a = String(ayahNum).padStart(3, '0');
  return `${AUDIO_DIR}${reciterId}/${s}${a}.mp3`;
}

async function ensureDir(reciterId: string): Promise<void> {
  const dir = `${AUDIO_DIR}${reciterId}/`;
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

/**
 * Returns a local file:// URI if cached, otherwise downloads and caches first.
 * Falls back to the CDN URL if the download fails.
 */
export async function resolveAyahAudio(
  surahId: number,
  ayahNum: number,
  reciterId: string,
): Promise<string> {
  const localPath = getLocalPath(surahId, ayahNum, reciterId);
  const info = await FileSystem.getInfoAsync(localPath);

  if (info.exists) return localPath;

  const cdnUrl = getAyahAudioUrl(surahId, ayahNum, reciterId);

  try {
    await ensureDir(reciterId);
    const result = await FileSystem.downloadAsync(cdnUrl, localPath);
    return result.status === 200 ? localPath : cdnUrl;
  } catch {
    return cdnUrl; // stream directly if download fails
  }
}
