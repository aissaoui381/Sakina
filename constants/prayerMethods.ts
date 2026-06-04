export type CalculationMethodKey =
  | 'ummAlQura'
  | 'muslimWorldLeague'
  | 'isna'
  | 'egyptian';

export interface PrayerMethod {
  key: CalculationMethodKey;
  nameAr: string;
  nameEn: string;
  nameFr: string;
  region: string;
  defaultFor: string[];
}

export const PRAYER_METHODS: PrayerMethod[] = [
  {
    key: 'ummAlQura',
    nameAr: 'أم القرى — مكة المكرمة',
    nameEn: 'Umm al-Qura (Makkah)',
    nameFr: 'Oumm Al-Qura (La Mecque)',
    region: 'الجزائر، المغرب، الخليج',
    defaultFor: ['DZ', 'MA', 'TN', 'SA', 'AE', 'KW'],
  },
  {
    key: 'muslimWorldLeague',
    nameAr: 'رابطة العالم الإسلامي',
    nameEn: 'Muslim World League',
    nameFr: 'Ligue islamique mondiale',
    region: 'أوروبا، آسيا',
    defaultFor: ['FR', 'DE', 'BE', 'NL', 'GB'],
  },
  {
    key: 'isna',
    nameAr: 'جمعية إسنا',
    nameEn: 'ISNA (North America)',
    nameFr: 'ISNA (Amérique du Nord)',
    region: 'أمريكا الشمالية',
    defaultFor: ['US', 'CA'],
  },
  {
    key: 'egyptian',
    nameAr: 'هيئة المساحة المصرية',
    nameEn: 'Egyptian General Authority',
    nameFr: 'Autorité générale égyptienne',
    region: 'مصر، أفريقيا، ماليزيا',
    defaultFor: ['EG', 'MY', 'LY'],
  },
];

export function getDefaultMethod(countryCode: string): CalculationMethodKey {
  const method = PRAYER_METHODS.find((m) =>
    m.defaultFor.includes(countryCode.toUpperCase()),
  );
  return method?.key ?? 'ummAlQura';
}
