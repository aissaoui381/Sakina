export interface Reciter {
  /** Folder name used in the everyayah.com CDN URL */
  id: string;
  nameAr: string;
  nameEn: string;
  bitrateKbps: number;
}

export const RECITERS: Reciter[] = [
  {
    id:           'Mishary_Rashid_Alafasy_128kbps',
    nameAr:       'مشاري العفاسي',
    nameEn:       'Mishary Alafasy',
    bitrateKbps:  128,
  },
  {
    id:           'Abdul_Basit_Murattal_192kbps',
    nameAr:       'عبد الباسط عبد الصمد',
    nameEn:       'Abdul Basit (Murattal)',
    bitrateKbps:  192,
  },
  {
    id:           'Husary_128kbps',
    nameAr:       'محمود خليل الحصري',
    nameEn:       'Mahmoud Khalil Al-Husary',
    bitrateKbps:  128,
  },
  {
    id:           'Minshawi_Murattal_128kbps',
    nameAr:       'محمد صديق المنشاوي',
    nameEn:       'Muhammad Siddiq Al-Minshawi',
    bitrateKbps:  128,
  },
  {
    id:           'Saood_ash-Shuraym_128kbps',
    nameAr:       'سعود الشريم',
    nameEn:       'Saud Al-Shuraim',
    bitrateKbps:  128,
  },
];

export const DEFAULT_RECITER = RECITERS[0];
