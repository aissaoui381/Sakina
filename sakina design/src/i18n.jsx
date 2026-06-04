// i18n.jsx — Darija-first localization. DZ · MA · Fusha · Français.
// Authentic dialect strings (not MSA, not Franco-Arabe). Arabic locales are RTL.
// Exposes: LocaleCtx, useL(), DIALECTS, CITIES, T

// ── Dialect picker options (locale-neutral; the onboarding "preview moment") ──
const DIALECTS = [
  { id: 'dz',    flag: 'dz',    name: 'الدارجة الجزائرية', sub: 'Algérien',        preview: 'وقت الفجر دخل — صحّي 🤲' },
  { id: 'ma',    flag: 'ma',    name: 'الدارجة المغربية',  sub: 'Marocain',        preview: 'جا وقت الفجر — فيق 🤲' },
  { id: 'fusha', flag: 'fusha', name: 'العربية الفصحى',    sub: 'Arabe standard',  preview: 'حان وقت صلاة الفجر' },
  { id: 'fr',    flag: 'fr',    name: 'Français',          sub: 'Français',        preview: "C'est l'heure du Fajr" },
];

// City shown per locale (region inferred from dialect)
const CITIES = {
  dz:    { ar: 'الجزائر',        lat: 'Alger',      countryAr: 'الجزائر', countryLat: 'Algérie' },
  ma:    { ar: 'الدار البيضاء',  lat: 'Casablanca', countryAr: 'المغرب',  countryLat: 'Maroc' },
  fusha: { ar: 'الجزائر',        lat: 'Alger',      countryAr: 'الجزائر', countryLat: 'Algérie' },
  fr:    { ar: 'الجزائر',        lat: 'Alger',      countryAr: 'الجزائر', countryLat: 'Algérie' },
};

const T = {
  // ───────────────────────── ALGERIAN DARIJA ─────────────────────────
  dz: {
    start: 'ابدأ', skip: 'تخطى', begin: 'بسم الله — نبداو',
    tagline: 'صلاتك، بلا ما يشوّشك حتى حاجة',
    loc_title: 'وين راك؟',
    loc_body: 'نحتاجو لموقعك باش نعطيوك أوقات الصلاة الصحيحة والقبلة',
    loc_allow: 'سمح بالموقع', loc_manual: 'داخل المدينة بيدك',
    noads_title: 'بلا إشهارات. أبداً.', noads_sub: 'حتى وحدة. خصوصاً في وقت الأذان.',
    next: 'الصلاة الجاية', nowAt: 'الساعة', inLabel: 'باقي',
    unitH: 'سا', unitM: 'دقيقة', unitMshort: 'د',
    athanOn: 'الأذان شغّال', preview: 'شوف',
    today: 'اليوم', seeAll: 'شوف الكل', upcoming: 'جاية', prayed: 'صلّيت',
    qa: ['القرآن', 'القبلة', 'التسبيح', 'الأذكار'], verseLabel: 'آية اليوم',
    progress: 'صلّيت {n} من 5 اليوم', progressF: 'صلّيتي {n} من 5 اليوم',
    progressSub: 'كمّل هكا، ماشاء الله',
    athanWord: 'الأذان', itsTime: 'وقت الصلاة دخل', fajrLine: 'الصلاة خير من النوم',
    silence: 'وقّف الأذان', silenced: 'الأذان توقّف — كبّس باش تخرج', noAdsShort: 'بلا إشهارات. أبداً.',
    juz: 'جزء', page: 'صفحة', ayatCount: '{n} آيات', makki: 'مكية', madani: 'مدنية',
    tajweed: 'التجويد', ghunna: 'غُنّة', qalqala: 'قلقلة', madd: 'مدّ',
    listen: 'استمع', playing: 'قيد القراءة', reciter: 'القارئ', verset: 'آية',
    qibla: 'القبلة', makkahWord: 'مكة', accuracy: 'دقة عالية',
    tabCompass: 'البوصلة', tabMap: 'الخريطة', tabAR: 'الكاميرا',
    flatGuide: 'حُط التيليفون مسطّح، ومن بعد دوّر',
    heading: 'الاتجاه الحالي', found: 'لقيت الاتجاه', foundAr: 'القبلة',
    rotateHint: 'دوّر حتى تجي الكعبة في الفوق ↑',
    rDir: 'الاتجاه', rDist: 'المسافة', rCity: 'المدينة', distVal: '2 674 كم',
    mapTitle: 'الخريطة', mapDesc: 'خط مباشر من بلاصتك حتى الكعبة — 2 674 كم.',
    arTitle: 'القبلة بالكاميرا', arDesc: 'ارفع تيليفونك واتبع السهم نحو الكعبة.', backCompass: 'ارجع للبوصلة',
    nav: ['الرئيسية', 'القرآن', 'القبلة', 'المتابعة', 'المزيد'], comingSoon: 'قريباً',
    trackerTitle: 'المتابعة والعادات', trackerSub: 'الصلاة، قراءة القرآن والصيام — سلسلتك وإحصائياتك.',
    trackerLinks: ['متابعة الصلاة', 'هدف القرآن', 'الصيام', 'الأوسمة'],
    moreTitle: 'المزيد', moreSub: 'التقويم الهجري، الأذكار، الزكاة، الحج، أسماء الله والإعدادات.',
    moreLinks: ['التقويم', 'الأذكار والأدعية', 'التسبيح', 'أسماء الله', 'المساجد', 'الزكاة'],
  },
  // ───────────────────────── MOROCCAN DARIJA ─────────────────────────
  ma: {
    start: 'ابدأ', skip: 'تخطى', begin: 'بسم الله — نبداو',
    tagline: 'صلاتك، بلا ما يشوّشك والو',
    loc_title: 'فين كاتسكن؟',
    loc_body: 'محتاجين لموقعك باش نعطيوك مواقيت الصلاة الصحيحة والقبلة',
    loc_allow: 'سمح بالموقع', loc_manual: 'دخل المدينة بيدك',
    noads_title: 'بلا إشهارات. أبداً.', noads_sub: 'ولا وحدة. خاصة فوقت الأذان.',
    next: 'الصلاة الجاية', nowAt: 'الساعة', inLabel: 'باقي',
    unitH: 'سا', unitM: 'دقيقة', unitMshort: 'د',
    athanOn: 'الأذان خدام', preview: 'شوف',
    today: 'اليوم', seeAll: 'شوف الكل', upcoming: 'جاية', prayed: 'صليت',
    qa: ['القرآن', 'القبلة', 'التسبيح', 'الأذكار'], verseLabel: 'آية اليوم',
    progress: 'صليت {n} من 5 اليوم', progressF: 'صليتي {n} من 5 اليوم',
    progressSub: 'كمل هكدا، ماشاء الله',
    athanWord: 'الأذان', itsTime: 'جا وقت الصلاة', fajrLine: 'الصلاة خير من النوم',
    silence: 'وقف الأذان', silenced: 'الأذان توقف — كبس باش تخرج', noAdsShort: 'بلا إشهارات. أبداً.',
    juz: 'جزء', page: 'صفحة', ayatCount: '{n} آيات', makki: 'مكية', madani: 'مدنية',
    tajweed: 'التجويد', ghunna: 'غُنّة', qalqala: 'قلقلة', madd: 'مدّ',
    listen: 'سمع', playing: 'قيد القراءة', reciter: 'القارئ', verset: 'آية',
    qibla: 'القبلة', makkahWord: 'مكة', accuracy: 'دقة عالية',
    tabCompass: 'البوصلة', tabMap: 'الخريطة', tabAR: 'الكاميرا',
    flatGuide: 'حط التيليفون مسطح، ومن بعد دور',
    heading: 'الاتجاه الحالي', found: 'لقيت الاتجاه', foundAr: 'القبلة',
    rotateHint: 'دور حتى تجي الكعبة فالفوق ↑',
    rDir: 'الاتجاه', rDist: 'المسافة', rCity: 'المدينة', distVal: '2 674 كم',
    mapTitle: 'الخريطة', mapDesc: 'خط مباشر من بلاصتك حتى الكعبة — 2 674 كم.',
    arTitle: 'القبلة بالكاميرا', arDesc: 'رفع تيليفونك واتبع السهم نحو الكعبة.', backCompass: 'رجع للبوصلة',
    nav: ['الرئيسية', 'القرآن', 'القبلة', 'المتابعة', 'المزيد'], comingSoon: 'قريباً',
    trackerTitle: 'تتبع الصلاة والعادات', trackerSub: 'الصلاة، قراية القرآن والصيام — سلسلتك وإحصائياتك.',
    trackerLinks: ['تتبع الصلاة', 'هدف القرآن', 'الصيام', 'الأوسمة'],
    moreTitle: 'المزيد', moreSub: 'التقويم الهجري، الأذكار، الزكاة، الحج، أسماء الله والإعدادات.',
    moreLinks: ['التقويم', 'الأذكار والأدعية', 'التسبيح', 'أسماء الله', 'المساجد', 'الزكاة'],
  },
  // ───────────────────────── MODERN STANDARD ARABIC ─────────────────────────
  fusha: {
    start: 'ابدأ', skip: 'تخطّى', begin: 'بسم الله — لنبدأ',
    tagline: 'صلاتك، دون أيّ تشويش',
    loc_title: 'أين أنت؟',
    loc_body: 'نحتاج موقعك لتحديد أوقات الصلاة والقبلة بدقّة',
    loc_allow: 'السماح بالموقع', loc_manual: 'إدخال المدينة يدويّاً',
    noads_title: 'دون إعلانات. أبداً.', noads_sub: 'ولا واحد. خاصّة أثناء الأذان.',
    next: 'الصلاة القادمة', nowAt: 'الساعة', inLabel: 'بعد',
    unitH: 'سا', unitM: 'دقيقة', unitMshort: 'د',
    athanOn: 'الأذان مُفعّل', preview: 'معاينة',
    today: 'اليوم', seeAll: 'عرض الكل', upcoming: 'قادمة', prayed: 'صُلّيت',
    qa: ['القرآن', 'القبلة', 'التسبيح', 'الأذكار'], verseLabel: 'آية اليوم',
    progress: 'صلّيت {n} من 5 اليوم', progressF: 'صلّيت {n} من 5 اليوم',
    progressSub: 'واصِل، ماشاء الله',
    athanWord: 'الأذان', itsTime: 'حان وقت الصلاة', fajrLine: 'الصلاة خير من النوم',
    silence: 'إيقاف الأذان', silenced: 'تمّ إيقاف الأذان — اضغط للإغلاق', noAdsShort: 'دون إعلانات. أبداً.',
    juz: 'جزء', page: 'صفحة', ayatCount: '{n} آيات', makki: 'مكية', madani: 'مدنية',
    tajweed: 'التجويد', ghunna: 'غُنّة', qalqala: 'قلقلة', madd: 'مدّ',
    listen: 'استماع', playing: 'قيد التلاوة', reciter: 'القارئ', verset: 'آية',
    qibla: 'القبلة', makkahWord: 'مكة', accuracy: 'دقة عالية',
    tabCompass: 'البوصلة', tabMap: 'الخريطة', tabAR: 'الكاميرا',
    flatGuide: 'ضع هاتفك بشكل مسطّح ثم أدِر',
    heading: 'الاتجاه الحالي', found: 'تمّ تحديد الاتجاه', foundAr: 'القبلة',
    rotateHint: 'أدِر حتى تتوسّط الكعبة في الأعلى ↑',
    rDir: 'الاتجاه', rDist: 'المسافة', rCity: 'المدينة', distVal: '2 674 كم',
    mapTitle: 'الخريطة', mapDesc: 'خط مباشر من موقعك إلى الكعبة — 2 674 كم.',
    arTitle: 'القبلة بالكاميرا', arDesc: 'ارفع هاتفك واتبع السهم نحو الكعبة.', backCompass: 'العودة إلى البوصلة',
    nav: ['الرئيسية', 'القرآن', 'القبلة', 'المتابعة', 'المزيد'], comingSoon: 'قريباً',
    trackerTitle: 'المتابعة والعادات', trackerSub: 'الصلاة، قراءة القرآن والصيام — سلسلتك وإحصائياتك.',
    trackerLinks: ['متابعة الصلاة', 'هدف القرآن', 'الصيام', 'الأوسمة'],
    moreTitle: 'المزيد', moreSub: 'التقويم الهجري، الأذكار، الزكاة، الحج، أسماء الله والإعدادات.',
    moreLinks: ['التقويم', 'الأذكار والأدعية', 'التسبيح', 'أسماء الله', 'المساجد', 'الزكاة'],
  },
  // ───────────────────────── FRANÇAIS ─────────────────────────
  fr: {
    start: 'Commencer', skip: 'Passer', begin: 'Bismillah — Commencer',
    tagline: 'Ta prière, sans distraction.',
    loc_title: 'Où es-tu ?',
    loc_body: 'Nous avons besoin de ta position pour des horaires de prière et une Qibla précis.',
    loc_allow: 'Autoriser la localisation', loc_manual: 'Saisir la ville manuellement',
    noads_title: 'Zéro pub. Jamais.', noads_sub: "Aucune. Surtout pas pendant l'Athan.",
    next: 'Prochaine prière', nowAt: 'il est', inLabel: 'dans',
    unitH: 'h', unitM: 'min', unitMshort: 'm',
    athanOn: 'Athan activé', preview: 'Aperçu',
    today: "Aujourd'hui", seeAll: 'Tout voir', upcoming: 'À venir', prayed: 'Priée',
    qa: ['Coran', 'Qibla', 'Tasbih', 'Adhkâr'], verseLabel: 'Verset du jour',
    progress: "Prières d'aujourd'hui", progressF: "Prières d'aujourd'hui",
    progressSub: 'Continue comme ça, ماشاء الله',
    athanWord: 'Athan', itsTime: "C'est l'heure de la prière", fajrLine: 'الصلاة خير من النوم',
    silence: "Couper l'Athan", silenced: 'Athan coupé — touche pour fermer', noAdsShort: 'Aucune publicité. Jamais.',
    juz: 'Juz', page: 'Page', ayatCount: '{n} versets', makki: 'Mecquoise', madani: 'Médinoise',
    tajweed: 'Tajwîd', ghunna: 'Ghunna', qalqala: 'Qalqala', madd: 'Madd',
    listen: 'Écouter', playing: 'En lecture', reciter: 'Récitateur', verset: 'verset',
    qibla: 'Qibla', makkahWord: 'Makkah', accuracy: 'Précision élevée',
    tabCompass: 'Boussole', tabMap: 'Carte', tabAR: 'Caméra (AR)',
    flatGuide: 'Tiens ton téléphone à plat, puis pivote',
    heading: 'cap actuel', found: 'Direction trouvée', foundAr: 'القبلة',
    rotateHint: 'Pivote jusqu’à aligner la Kaaba en haut ↑',
    rDir: 'Direction', rDist: 'Distance', rCity: 'Ville sainte', distVal: '2 674 km',
    mapTitle: 'Vue carte', mapDesc: 'Une ligne directe de ta position vers la Kaaba — 2 674 km.',
    arTitle: 'Qibla en réalité augmentée', arDesc: 'Lève ton téléphone et suis la flèche vers la Kaaba.', backCompass: 'Revenir à la boussole',
    nav: ['Accueil', 'Coran', 'Qibla', 'Suivi', 'Plus'], comingSoon: 'Bientôt disponible',
    trackerTitle: 'Suivi & habitudes', trackerSub: 'Prières, lecture du Coran et jeûne — tes séries et statistiques.',
    trackerLinks: ['Suivi des prières', 'Objectif Coran', 'Jeûne', 'Badges'],
    moreTitle: 'Plus', moreSub: 'Calendrier hijri, Adhkâr, Zakât, Hajj, 99 Noms et réglages.',
    moreLinks: ['Calendrier', 'Adhkâr & Duas', 'Tasbih', '99 Noms', 'Mosquées', 'Zakât'],
  },
};

const ARABIC_UI_FONT = "'Noto Naskh Arabic', 'Plus Jakarta Sans', system-ui, sans-serif";

// Build the locale bundle consumed across the app
function localeBundle(loc, gender) {
  const id = T[loc] ? loc : 'dz';
  const rtl = id !== 'fr';
  return {
    loc: id,
    rtl,
    gender: gender || 'm',
    uiFont: rtl ? ARABIC_UI_FONT : FONTS.sans,
    dir: rtl ? 'rtl' : 'ltr',
    t: T[id],
    city: CITIES[id] || CITIES.dz,
    // gender helper
    g: (m, f) => (gender === 'f' ? f : m),
    // template fill
    fill: (str, map) => String(str).replace(/\{(\w+)\}/g, (_, k) => (map && k in map ? map[k] : '')),
  };
}

const LocaleCtx = React.createContext(localeBundle('dz', 'm'));
function useL() { return React.useContext(LocaleCtx); }

Object.assign(window, { DIALECTS, CITIES, T, localeBundle, LocaleCtx, useL });
