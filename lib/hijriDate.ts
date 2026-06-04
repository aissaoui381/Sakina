export interface HijriDateResult {
  day: number;
  month: number;
  year: number;
  monthNameAr: string;
  monthNameFr: string;
  formatted: string;   // "15 رمضان 1446"
  formattedFr: string; // "15 Ramadan 1446"
}

const MONTHS_AR = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني',
  'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان',
  'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
];

const MONTHS_FR = [
  'Mouharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani',
  'Joumada al-Oula', 'Joumada al-Thania', 'Rajab', 'Chaabane',
  'Ramadan', 'Chawwal', 'Dhoul Qaida', 'Dhoul Hijja',
];

/** Kuwaiti Civil Gregorian → Hijri algorithm */
function gregorianToHijri(
  gy: number,
  gm: number,
  gd: number,
): { year: number; month: number; day: number } {
  // Julian day number
  const jd =
    Math.floor((14 - gm) / 12) * (-1) +
    Math.floor(gy + 4800 - Math.floor((14 - gm) / 12)) * 365 +
    Math.floor((gy + 4800 - Math.floor((14 - gm) / 12)) / 4) -
    Math.floor((gy + 4800 - Math.floor((14 - gm) / 12)) / 100) +
    Math.floor((gy + 4800 - Math.floor((14 - gm) / 12)) / 400) +
    gd -
    32045;

  // Tabular Islamic calendar conversion
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;

  const year = 30 * n + j - 30;
  const month = Math.floor((24 * (l - 1)) / 709);
  const day = l - Math.floor((709 * month) / 24);

  return { year, month, day };
}

export function getHijriDate(gregorian: Date = new Date()): HijriDateResult {
  const { year, month, day } = gregorianToHijri(
    gregorian.getFullYear(),
    gregorian.getMonth() + 1,
    gregorian.getDate(),
  );

  const monthNameAr = MONTHS_AR[month - 1] ?? '';
  const monthNameFr = MONTHS_FR[month - 1] ?? '';

  return {
    day,
    month,
    year,
    monthNameAr,
    monthNameFr,
    formatted:   `${day} ${monthNameAr} ${year}`,
    formattedFr: `${day} ${monthNameFr} ${year}`,
  };
}
