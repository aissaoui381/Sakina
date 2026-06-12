import { cacheGet, cacheSet } from '@/lib/cache';

const BASE = 'https://api.quran.com/api/v4';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Chapter {
  id: number;
  revelation_place: 'makkah' | 'madinah';
  revelation_order: number;
  bismillah_pre: boolean;
  name_simple: string;     // English transliteration e.g. "Al-Fatihah"
  name_complex: string;
  name_arabic: string;     // Arabic name e.g. "الفاتحة"
  verses_count: number;
  pages: [number, number];
  translated_name: { language_name: string; name: string };
}

export interface Translation {
  id: number;
  text: string;
  resource_id: number;
}

export interface Verse {
  id: number;
  verse_number: number;
  verse_key: string;        // "1:1"
  juz_number: number;
  page_number: number;
  text_uthmani: string;             // Arabic Uthmani script
  text_uthmani_tajweed?: string;    // HTML-tagged tajweed text (API field name)
  translations: Translation[];
}

export interface TajweedSegment {
  text: string;
  color?: string;
}

export interface SearchResult {
  verse_key: string;
  text: string;
  translations?: Translation[];
}

// ─── Translation IDs ──────────────────────────────────────────────────────────

export const TRANSLATION_IDS = {
  fr:    131, // French — Muhammad Hamidullah
  en:     20, // English — Sahih International
  arTafsir: 169, // Arabic tafsir
} as const;

export function getTranslationId(language: string): number {
  if (language === 'fr') return TRANSLATION_IDS.fr;
  if (language === 'ar') return TRANSLATION_IDS.arTafsir;
  return TRANSLATION_IDS.fr; // default for DZ/MA users
}

// ─── Tajweed color map ────────────────────────────────────────────────────────

// Class names exactly as quran.com emits them (verified against the live API)
const TAJWEED_COLORS: Record<string, string> = {
  // Madd (elongation) — blue family
  madda_normal:           '#537FFF',
  madda_permissible:      '#4DD0E1',
  madda_necessary:        '#00BCD4',
  madda_obligatory:       '#00BCD4',
  // Ghunnah / Idgham — green family
  ghunnah:                '#76B947',
  idgham_ghunnah:         '#76B947',
  idgham_shafawi:         '#76B947',
  idgham_mutajanisayn:    '#76B947',
  idgham_mutaqaribayn:    '#76B947',
  idgham_wo_ghunnah:      '#3CB371',
  // Ikhfa — amber
  ikhafa:                 '#F9C24F',
  ikhafa_shafawi:         '#F9C24F',
  // Iqlab — coral
  iqlab:                  '#FF7F50',
  // Qalqalah — orange
  qalaqah:                '#DD7631',
  // Silent / hamzat wasl / lam shamsiyah — subdued
  ham_wasl:               '#999999',
  laam_shamsiyah:         '#999999',
  slnt:                   '#999999',
  silent:                 '#999999',
};

export function parseTajweedText(html: string): TajweedSegment[] {
  const segments: TajweedSegment[] = [];
  // The API emits UNQUOTED class attributes — <tajweed class=ham_wasl>…</tajweed> —
  // and a trailing <span class=end>١</span> verse-number marker, which we strip
  // (the verse number is rendered separately by the UI).
  const regex =
    /<tajweed class="?([^">]+)"?>([^<]*)<\/tajweed>|<span[^>]*>[^<]*<\/span>|([^<]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    if (match[1] !== undefined && match[2] !== undefined) {
      segments.push({ text: match[2], color: TAJWEED_COLORS[match[1]] ?? '#E8D5B7' });
    } else if (match[3]) {
      segments.push({ text: match[3] });
    }
  }
  return segments;
}

/** Strip HTML tags and decode common entities from translation text */
export function stripHtml(text: string): string {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
}

// ─── Internal fetch helper ────────────────────────────────────────────────────

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Quran API ${res.status}: ${url}`);
  return res.json() as Promise<T>;
}

async function fetchCached<T>(url: string, key: string): Promise<T> {
  const cached = await cacheGet<T>(key);
  if (cached !== null) return cached;
  const data = await fetchJson<T>(url);
  await cacheSet(key, data);
  return data;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function fetchChapters(): Promise<Chapter[]> {
  const data = await fetchCached<{ chapters: Chapter[] }>(
    `${BASE}/chapters?language=ar`,
    'quran_chapters_v1',
  );
  return data.chapters;
}

export async function fetchVerses(
  surahId: number,
  translationId: number,
  tajweed = false,
): Promise<Verse[]> {
  const fields = tajweed ? 'text_uthmani,text_uthmani_tajweed' : 'text_uthmani';
  const url = `${BASE}/verses/by_chapter/${surahId}?translations=${translationId}&fields=${fields}&per_page=300&language=ar`;
  // _tj_v2: busts stale tajweed caches saved when the field name was wrong
  const key = `quran_ch${surahId}_tr${translationId}${tajweed ? '_tj_v2' : '_v1'}`;

  const data = await fetchCached<{ verses: Verse[] }>(url, key);
  return data.verses;
}

export async function fetchChapter(surahId: number): Promise<Chapter | null> {
  const chapters = await fetchChapters();
  return chapters.find((c) => c.id === surahId) ?? null;
}

export async function searchVerses(
  query: string,
  translationId: number,
): Promise<SearchResult[]> {
  const url = `${BASE}/search?q=${encodeURIComponent(query)}&translations=${translationId}&size=20`;
  const data = await fetchJson<{ search?: { results?: SearchResult[] } }>(url);
  return data.search?.results ?? [];
}
