/**
 * Quran reciters.
 *
 * Two free, redistribution-safe audio sources:
 *   - everyayahId   → everyayah.com   (verse-by-verse, for the reader's
 *                     karaoke-style ayah highlighting)
 *   - quranicAudioPath → quranicaudio.com (full-surah MP3, for "play whole surah")
 *
 * Both are widely used in production Islamic apps and free to distribute.
 *   everyayah.com   — recitations released for free public use
 *   quranicaudio.com — "free for everyone to listen, download, and distribute"
 */

export interface Reciter {
  /** Stable internal id */
  id: string;
  nameAr: string;
  nameEn: string;
  /** everyayah.com folder — verse-by-verse audio */
  everyayahId: string;
  /** quranicaudio.com path — full-surah audio (no trailing slash) */
  quranicAudioPath: string;
}

export const RECITERS: Reciter[] = [
  {
    id:               'alafasy',
    nameAr:           'مشاري العفاسي',
    nameEn:           'Mishary Alafasy',
    everyayahId:      'Alafasy_128kbps',
    quranicAudioPath: 'mishaari_raashid_al_3afaasee',
  },
  {
    id:               'abdulbasit',
    nameAr:           'عبد الباسط عبد الصمد',
    nameEn:           'Abdul Basit (Murattal)',
    everyayahId:      'Abdul_Basit_Murattal_192kbps',
    quranicAudioPath: 'abdul_basit_murattal',
  },
  {
    id:               'husary',
    nameAr:           'محمود خليل الحصري',
    nameEn:           'Mahmoud Khalil Al-Husary',
    everyayahId:      'Husary_128kbps',
    quranicAudioPath: 'mahmood_khaleel_al-husaree',
  },
  {
    id:               'minshawi',
    nameAr:           'محمد صديق المنشاوي',
    nameEn:           'Muhammad Siddiq Al-Minshawi',
    everyayahId:      'Minshawy_Murattal_128kbps',
    quranicAudioPath: 'muhammad_siddeeq_al-minshaawee',
  },
  {
    id:               'sudais',
    nameAr:           'عبد الرحمن السديس',
    nameEn:           'Abdurrahman As-Sudais',
    everyayahId:      'Abdurrahmaan_As-Sudais_192kbps',
    quranicAudioPath: 'abdurrahmaan_as-sudays',
  },
  {
    id:               'shuraim',
    nameAr:           'سعود الشريم',
    nameEn:           'Saud Al-Shuraim',
    everyayahId:      'Saood_ash-Shuraym_128kbps',
    quranicAudioPath: 'sa3ood_al-shuraym',
  },
  {
    id:               'ghamdi',
    nameAr:           'سعد الغامدي',
    nameEn:           'Saad Al-Ghamdi',
    everyayahId:      'Ghamadi_40kbps',
    quranicAudioPath: 'sa3d_al-ghaamidi/complete',
  },
  {
    id:               'ajamy',
    nameAr:           'أحمد العجمي',
    nameEn:           'Ahmed Al-Ajamy',
    everyayahId:      'ahmed_ibn_ali_al_ajamy_128kbps',
    quranicAudioPath: 'ahmed_ibn_3ali_al-3ajamy',
  },
  {
    id:               'shaatree',
    nameAr:           'أبو بكر الشاطري',
    nameEn:           'Abu Bakr Al-Shaatree',
    everyayahId:      'Abu_Bakr_Ash-Shaatree_128kbps',
    quranicAudioPath: 'abu_bakr_ash-shaatree',
  },
];

export const DEFAULT_RECITER = RECITERS[0];

export function getReciterById(id: string): Reciter {
  return RECITERS.find((r) => r.id === id) ?? DEFAULT_RECITER;
}
