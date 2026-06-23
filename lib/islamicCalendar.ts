// Pure Hijri calendar math — no external APIs, no side effects.
// Uses the same Kuwaiti/Tabular algorithm as lib/hijriDate.ts.

import type { IconName } from '@/components/ui/Icon';

// ─── Month names ──────────────────────────────────────────────────────────────

export const HIJRI_MONTHS_AR = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني',
  'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان',
  'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
] as const;

export const HIJRI_MONTHS_FR = [
  'Mouharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani',
  'Joumada al-Oula', 'Joumada al-Thania', 'Rajab', 'Chaabane',
  'Ramadan', 'Chawwal', 'Dhoul Qaida', 'Dhoul Hijja',
] as const;

export const GREG_MONTHS_AR = [
  'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
  'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
] as const;

export const GREG_MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
] as const;

// ─── Conversion ───────────────────────────────────────────────────────────────

/** Gregorian → Julian Day Number */
function gregToJulian(gy: number, gm: number, gd: number): number {
  const a = Math.floor((14 - gm) / 12);
  const y = gy + 4800 - a;
  const m = gm + 12 * a - 3;
  return (
    gd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/** Hijri → Julian Day Number */
function hijriToJulian(hy: number, hm: number, hd: number): number {
  return (
    Math.floor((11 * hy + 3) / 30) +
    354 * hy +
    30 * hm -
    Math.floor((hm - 1) / 2) +
    hd +
    1948440 -
    385
  );
}

/** Julian Day Number → Gregorian */
function julianToGreg(jd: number): { year: number; month: number; day: number } {
  const l  = jd + 68569;
  const n  = Math.floor((4 * l) / 146097);
  const l2 = l - Math.floor((146097 * n + 3) / 4);
  const i  = Math.floor((4000 * (l2 + 1)) / 1461001);
  const l3 = l2 - Math.floor((1461 * i) / 4) + 31;
  const j  = Math.floor((80 * l3) / 2447);
  const day   = l3 - Math.floor((2447 * j) / 80);
  const l4    = Math.floor(j / 11);
  const month = j + 2 - 12 * l4;
  const year  = 100 * (n - 49) + i + l4;
  return { year, month, day };
}

/** Julian Day Number → Hijri */
function julianToHijri(jd: number): { year: number; month: number; day: number } {
  let l   = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l       = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const year  = 30 * n + j - 30;
  const month = Math.floor((24 * (l - 1)) / 709);
  const day   = l - Math.floor((709 * month) / 24);
  return { year, month, day };
}

export function gregorianToHijri(
  gy: number, gm: number, gd: number,
): { year: number; month: number; day: number } {
  return julianToHijri(gregToJulian(gy, gm, gd));
}

export function hijriToGregorian(
  hy: number, hm: number, hd: number,
): { year: number; month: number; day: number } {
  return julianToGreg(hijriToJulian(hy, hm, hd));
}

// ─── Month length ─────────────────────────────────────────────────────────────

export function isHijriLeapYear(year: number): boolean {
  return (11 * year + 14) % 30 < 11;
}

export function getHijriMonthLength(year: number, month: number): number {
  if (month % 2 === 1) return 30;          // odd months always 30
  if (month === 12) return isHijriLeapYear(year) ? 30 : 29;
  return 29;                                // even months 29
}

// ─── Islamic events ───────────────────────────────────────────────────────────

export interface IslamicEvent {
  key:        string;
  nameAr:     string;
  nameFr:     string;
  hijriMonth: number;
  hijriDay:   number;
  color:      string;
  icon:       IconName;
}

const GOLD   = '#C9A84C';
const TEAL   = '#20B2AA';
const PURPLE = '#7C3AED';
const GREEN  = '#4CAF50';

export const ISLAMIC_EVENTS: IslamicEvent[] = [
  {
    key: 'muharram_new_year',
    nameAr: 'رأس السنة الهجرية',
    nameFr: 'Nouvel An Hégirien',
    hijriMonth: 1, hijriDay: 1,
    color: GOLD, icon: 'moon',
  },
  {
    key: 'ashura',
    nameAr: 'عاشوراء',
    nameFr: 'Achoura',
    hijriMonth: 1, hijriDay: 10,
    color: PURPLE, icon: 'adhkar',
  },
  {
    key: 'mawlid',
    nameAr: 'المولد النبوي الشريف',
    nameFr: 'Mawlid an-Nabawi',
    hijriMonth: 3, hijriDay: 12,
    color: GREEN, icon: 'star',
  },
  {
    key: 'isra_miraj',
    nameAr: 'الإسراء والمعراج',
    nameFr: "Al-Isra' wal-Mi'raj",
    hijriMonth: 7, hijriDay: 27,
    color: PURPLE, icon: 'sparkle',
  },
  {
    key: 'nisf_shaban',
    nameAr: 'ليلة النصف من شعبان',
    nameFr: 'Nuit du Mi-Chaabane',
    hijriMonth: 8, hijriDay: 15,
    color: GOLD, icon: 'star',
  },
  {
    key: 'ramadan_start',
    nameAr: 'أول رمضان',
    nameFr: 'Début du Ramadan',
    hijriMonth: 9, hijriDay: 1,
    color: TEAL, icon: 'moon',
  },
  {
    key: 'laylat_qadr',
    nameAr: 'ليلة القدر',
    nameFr: 'Laylat al-Qadr',
    hijriMonth: 9, hijriDay: 27,
    color: GOLD, icon: 'star',
  },
  {
    key: 'eid_fitr',
    nameAr: 'عيد الفطر',
    nameFr: 'Aïd al-Fitr',
    hijriMonth: 10, hijriDay: 1,
    color: GOLD, icon: 'sparkle',
  },
  {
    key: 'arafah',
    nameAr: 'يوم عرفة',
    nameFr: "Jour d'Arafat",
    hijriMonth: 12, hijriDay: 9,
    color: GREEN, icon: 'kaaba',
  },
  {
    key: 'eid_adha',
    nameAr: 'عيد الأضحى',
    nameFr: 'Aïd al-Adha',
    hijriMonth: 12, hijriDay: 10,
    color: GOLD, icon: 'star',
  },
];

// ─── Calendar grid ────────────────────────────────────────────────────────────

export interface CalendarDay {
  hijriYear:   number;
  hijriMonth:  number;
  hijriDay:    number;
  gregYear:    number;
  gregMonth:   number;
  gregDay:     number;
  weekday:     number; // 0=Sun … 6=Sat
  isToday:     boolean;
  isRamadan:   boolean;
  event:       IslamicEvent | null;
}

function todayNorm() {
  const t = new Date();
  return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() };
}

/** Returns all days for the given Hijri month with full metadata. */
export function getHijriMonthDays(hy: number, hm: number): CalendarDay[] {
  const today = todayNorm();
  const len   = getHijriMonthLength(hy, hm);
  const days: CalendarDay[] = [];

  for (let hd = 1; hd <= len; hd++) {
    const { year: gy, month: gm, day: gd } = hijriToGregorian(hy, hm, hd);
    const weekday = new Date(gy, gm - 1, gd).getDay();
    const isToday = gy === today.y && gm === today.m && gd === today.d;
    const event   = ISLAMIC_EVENTS.find((e) => e.hijriMonth === hm && e.hijriDay === hd) ?? null;

    days.push({
      hijriYear: hy, hijriMonth: hm, hijriDay: hd,
      gregYear: gy, gregMonth: gm, gregDay: gd,
      weekday, isToday,
      isRamadan: hm === 9,
      event,
    });
  }
  return days;
}

/** Returns all days for the given Gregorian month with Hijri overlay. */
export function getGregorianMonthDays(gy: number, gm: number): CalendarDay[] {
  const today     = todayNorm();
  const daysInMon = new Date(gy, gm, 0).getDate();
  const days: CalendarDay[] = [];

  for (let gd = 1; gd <= daysInMon; gd++) {
    const { year: hy, month: hm, day: hd } = gregorianToHijri(gy, gm, gd);
    const weekday = new Date(gy, gm - 1, gd).getDay();
    const isToday = gy === today.y && gm === today.m && gd === today.d;
    const event   = ISLAMIC_EVENTS.find((e) => e.hijriMonth === hm && e.hijriDay === hd) ?? null;

    days.push({
      hijriYear: hy, hijriMonth: hm, hijriDay: hd,
      gregYear: gy, gregMonth: gm, gregDay: gd,
      weekday, isToday,
      isRamadan: hm === 9,
      event,
    });
  }
  return days;
}

// ─── Upcoming events ──────────────────────────────────────────────────────────

export interface EventWithDates extends IslamicEvent {
  hijriYear:  number;
  gregYear:   number;
  gregMonth:  number;
  gregDay:    number;
  daysUntil:  number;
}

export function getUpcomingEvents(count = 5, fromDate: Date = new Date()): EventWithDates[] {
  const fy  = fromDate.getFullYear();
  const fm  = fromDate.getMonth() + 1;
  const fd  = fromDate.getDate();
  const todayJd = gregToJulian(fy, fm, fd);

  const { year: currentHY } = gregorianToHijri(fy, fm, fd);
  const results: EventWithDates[] = [];

  for (const ev of ISLAMIC_EVENTS) {
    for (let offset = 0; offset <= 1; offset++) {
      const hy = currentHY + offset;
      const { year: gy, month: gm, day: gd } = hijriToGregorian(hy, ev.hijriMonth, ev.hijriDay);
      const eventJd   = gregToJulian(gy, gm, gd);
      const daysUntil = eventJd - todayJd;

      if (daysUntil >= 0) {
        results.push({ ...ev, hijriYear: hy, gregYear: gy, gregMonth: gm, gregDay: gd, daysUntil });
        break;
      }
    }
  }

  return results.sort((a, b) => a.daysUntil - b.daysUntil).slice(0, count);
}

// ─── Ramadan helpers ──────────────────────────────────────────────────────────

export interface RamadanInfo {
  isRamadan:     boolean;
  dayInRamadan:  number;  // 1-30
  startGreg:     { year: number; month: number; day: number };
  endGreg:       { year: number; month: number; day: number };
}

export function getRamadanInfo(date: Date = new Date()): RamadanInfo {
  const { year: hy, month: hm, day: hd } = gregorianToHijri(
    date.getFullYear(), date.getMonth() + 1, date.getDate(),
  );

  const isRamadan = hm === 9;
  const startGreg = hijriToGregorian(hy, 9, 1);
  const endGreg   = hijriToGregorian(hy, 9, 30);

  return {
    isRamadan,
    dayInRamadan: isRamadan ? hd : 0,
    startGreg,
    endGreg,
  };
}

// ─── Format helpers ───────────────────────────────────────────────────────────

export function formatGregorianDate(
  year: number, month: number, day: number, lang: 'ar' | 'fr' = 'ar',
): string {
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

export function hijriDateString(
  hy: number, hm: number, hd: number, lang: 'ar' | 'fr' = 'ar',
): string {
  const monthName = lang === 'ar' ? HIJRI_MONTHS_AR[hm - 1] : HIJRI_MONTHS_FR[hm - 1];
  return `${hd} ${monthName ?? ''} ${hy}`;
}
