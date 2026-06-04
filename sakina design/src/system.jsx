// system.jsx — design tokens, theme builder, content data
// Modern Islamic Minimalism · light-first · deep emerald-teal + warm sand
// Exposes to window: ACCENTS, buildVars, FONTS, DATA, AR (helpers)

// ── Accent options (primary). Light = deep & calm, Dark = brighter for contrast.
const ACCENTS = {
  teal:    { id: 'teal',    label: 'Teal',    light: '#0F4C4C', dark: '#3FB6A6' },
  emerald: { id: 'emerald', label: 'Émeraude',light: '#11614A', dark: '#3FBE88' },
  pine:    { id: 'pine',    label: 'Pin',     light: '#1B5A4B', dark: '#4AC3A2' },
};

// ── CSS custom-property sets for the phone frame. Everything reads var(--x).
function buildVars({ accentId = 'teal', dark = false, patternOpacity = 0.06 }) {
  const a = ACCENTS[accentId] || ACCENTS.teal;
  const primary = dark ? a.dark : a.light;
  if (!dark) {
    return {
      '--bg': '#F2EEE6',
      '--surface': '#FFFFFF',
      '--surface-2': '#FAF6EF',
      '--line': 'rgba(20,40,34,0.09)',
      '--line-2': 'rgba(20,40,34,0.05)',
      '--text': '#15241E',
      '--sub': '#54655E',
      '--faint': '#94A19A',
      '--primary': primary,
      '--on-primary': '#FFFFFF',
      '--soft': `color-mix(in srgb, ${primary} 9%, #FFFFFF)`,
      '--soft-2': `color-mix(in srgb, ${primary} 14%, #FFFFFF)`,
      '--soft-line': `color-mix(in srgb, ${primary} 20%, transparent)`,
      '--amber': '#C0832A',
      '--amber-bright': '#E0A458',
      '--amber-soft': '#F6E8D0',
      '--paper': '#F6F1E6',
      '--shadow': '0 10px 34px rgba(20,52,44,0.10)',
      '--shadow-sm': '0 4px 14px rgba(20,52,44,0.07)',
      '--bar-ink': '#15241E',
      '--pattern': primary,
      '--pattern-op': String(patternOpacity),
    };
  }
  return {
    '--bg': '#0B1311',
    '--surface': '#13201C',
    '--surface-2': '#172520',
    '--line': 'rgba(255,255,255,0.08)',
    '--line-2': 'rgba(255,255,255,0.05)',
    '--text': '#ECF2EE',
    '--sub': '#92A79F',
    '--faint': '#65786F',
    '--primary': primary,
    '--on-primary': '#05231C',
    '--soft': `color-mix(in srgb, ${primary} 18%, transparent)`,
    '--soft-2': `color-mix(in srgb, ${primary} 26%, transparent)`,
    '--soft-line': `color-mix(in srgb, ${primary} 34%, transparent)`,
    '--amber': '#E6B45E',
    '--amber-bright': '#E6B45E',
    '--amber-soft': 'rgba(230,180,94,0.14)',
    '--paper': '#141D18',
    '--shadow': '0 14px 40px rgba(0,0,0,0.45)',
    '--shadow-sm': '0 6px 18px rgba(0,0,0,0.35)',
    '--bar-ink': '#ECF2EE',
    '--pattern': primary,
    '--pattern-op': String(Math.min(0.14, patternOpacity + 0.03)),
  };
}

const FONTS = {
  sans: "'Plus Jakarta Sans', system-ui, sans-serif",
  ar:   "'Noto Naskh Arabic', serif",      // UI Arabic / Darija headings
  quran:"'Amiri Quran', 'Amiri', serif",   // mushaf ayah text
};

// ── Content / mock data ────────────────────────────────────────────
const DATA = {
  city: { ar: 'الجزائر العاصمة', fr: 'Alger', country: 'Algérie' },
  hijri: { ar: '٩ ذو الحجّة ١٤٤٦', fr: '9 Dhul-Hijja 1446' },
  greg: '5 juin 2025',
  // times in minutes from midnight for live "next prayer" logic
  prayers: [
    { key: 'fajr',    ar: 'الفجر',   fr: 'Fajr',    t: '05:42', icon: 'fajr' },
    { key: 'shuruq',  ar: 'الشروق',  fr: 'Shourouq',t: '07:01', icon: 'sunrise', minor: true },
    { key: 'dhuhr',   ar: 'الظهر',   fr: 'Dhuhr',   t: '13:27', icon: 'dhuhr' },
    { key: 'asr',     ar: 'العصر',   fr: 'Asr',     t: '17:14', icon: 'asr' },
    { key: 'maghrib', ar: 'المغرب',  fr: 'Maghrib', t: '20:38', icon: 'maghrib' },
    { key: 'isha',    ar: 'العشاء',  fr: 'Icha',    t: '22:11', icon: 'isha' },
  ],
  qibla: { bearing: 110, distanceKm: 2674 }, // from Alger toward Makkah ≈ ESE
  verse: {
    ar: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    fr: '« En vérité, avec la difficulté vient la facilité. »',
    ref: 'Ash-Sharh · 94:6',
  },
  // Al-Fatiha — ayahs
  fatiha: [
    { n: 1, ar: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', fr: "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux.", tr: 'Bismi-llāhi r-raḥmāni r-raḥīm' },
    { n: 2, ar: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', fr: "Louange à Allah, Seigneur de l'univers.", tr: "Al-ḥamdu li-llāhi rabbi l-ʿālamīn" },
    { n: 3, ar: 'الرَّحْمَٰنِ الرَّحِيمِ', fr: 'Le Tout Miséricordieux, le Très Miséricordieux,', tr: 'Ar-raḥmāni r-raḥīm' },
    { n: 4, ar: 'مَالِكِ يَوْمِ الدِّينِ', fr: 'Maître du Jour de la rétribution.', tr: 'Māliki yawmi d-dīn' },
    { n: 5, ar: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', fr: "C'est Toi que nous adorons, et c'est Toi dont nous implorons secours.", tr: "Iyyāka naʿbudu wa-iyyāka nastaʿīn" },
    { n: 6, ar: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', fr: 'Guide-nous dans le droit chemin,', tr: 'Ihdinā ṣ-ṣirāṭa l-mustaqīm' },
    { n: 7, ar: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', fr: 'le chemin de ceux que Tu as comblés de faveurs, non pas de ceux qui ont encouru Ta colère, ni des égarés.', tr: 'Ṣirāṭa llaḏīna anʿamta ʿalayhim ġayri l-maġḍūbi ʿalayhim wa-lā ḍ-ḍāllīn' },
  ],
  reciter: { ar: 'مشاري العفاسي', fr: 'Mishary Al-Afasy' },
};

// Western digits → Arabic-Indic, for times shown in Arabic contexts
const AR = {
  digits: (s) => String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]),
};

Object.assign(window, { ACCENTS, buildVars, FONTS, DATA, AR });
