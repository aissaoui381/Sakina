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
    key: 'muslimWorldLeague',
    nameAr: 'رابطة العالم الإسلامي',
    nameEn: 'Muslim World League',
    nameFr: 'Ligue islamique mondiale',
    // Fajr 18°, Isha 17° — accurate for Algeria, Morocco, Tunisia & Europe
    region: 'الجزائر، المغرب، أوروبا',
    defaultFor: ['DZ', 'MA', 'TN', 'FR', 'DE', 'BE', 'NL', 'GB', 'IT', 'ES'],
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
    key: 'ummAlQura',
    nameAr: 'أم القرى — مكة المكرمة',
    nameEn: 'Umm al-Qura (Makkah)',
    nameFr: 'Oumm Al-Qura (La Mecque)',
    // Fixed Isha = 90 min after Maghrib — only accurate for Gulf latitudes (20–27°N)
    region: 'السعودية، الخليج',
    defaultFor: ['SA', 'AE', 'KW', 'BH', 'QA', 'OM'],
  },
  {
    key: 'egyptian',
    nameAr: 'هيئة المساحة المصرية',
    nameEn: 'Egyptian General Authority',
    nameFr: 'Autorité générale égyptienne',
    region: 'مصر، أفريقيا، ماليزيا',
    defaultFor: ['EG', 'MY', 'LY', 'SD', 'IQ'],
  },
];

export function getDefaultMethod(countryCode: string): CalculationMethodKey {
  const method = PRAYER_METHODS.find((m) =>
    m.defaultFor.includes(countryCode.toUpperCase()),
  );
  return method?.key ?? 'ummAlQura';
}
