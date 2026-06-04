export interface DailyVerse {
  arabic: string;
  translation: string; // French (primary translation language)
  reference: string;   // e.g. "Al-Baqara 2:286"
  referenceAr: string; // e.g. "البقرة 2:286"
}

/** 30 ayat — indexed 0–29, pick by (dayOfMonth - 1) */
export const DAILY_VERSES: DailyVerse[] = [
  {
    arabic: 'لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    translation: 'Allah n\'impose à aucune âme une charge au-delà de sa capacité.',
    reference: 'Al-Baqara 2:286',
    referenceAr: 'البقرة 2:286',
  },
  {
    arabic: 'وَإِذَا سَأَلَكَ عِبَادِى عَنِّى فَإِنِّى قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ ٱلدَّاعِ إِذَا دَعَانِ',
    translation: 'Quand Mes serviteurs t\'interrogent à Mon sujet, Moi Je suis tout proche : Je réponds à l\'appel de celui qui Me prie.',
    reference: 'Al-Baqara 2:186',
    referenceAr: 'البقرة 2:186',
  },
  {
    arabic: 'إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
    translation: 'Car avec la difficulté vient la facilité.',
    reference: 'Ash-Sharh 94:6',
    referenceAr: 'الشرح 94:6',
  },
  {
    arabic: 'وَتَوَكَّلْ عَلَى ٱللَّهِ ۚ وَكَفَىٰ بِٱللَّهِ وَكِيلًا',
    translation: 'Et fais confiance à Allah. Allah suffit comme Protecteur.',
    reference: 'Al-Ahzab 33:3',
    referenceAr: 'الأحزاب 33:3',
  },
  {
    arabic: 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
    translation: 'En vérité, avec la difficulté vient la facilité. En vérité, avec la difficulté vient la facilité.',
    reference: 'Ash-Sharh 94:5-6',
    referenceAr: 'الشرح 94:5-6',
  },
  {
    arabic: 'وَمَن يَتَّقِ ٱللَّهَ يَجْعَل لَّهُۥ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ',
    translation: 'Celui qui craint Allah, Il lui ménage une issue et lui accorde Ses dons par des voies inattendues.',
    reference: 'At-Talaq 65:2-3',
    referenceAr: 'الطلاق 65:2-3',
  },
  {
    arabic: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    translation: 'Et ton Seigneur te donnera de quoi tu seras satisfait.',
    reference: 'Ad-Duha 93:5',
    referenceAr: 'الضحى 93:5',
  },
  {
    arabic: 'حَسْبُنَا ٱللَّهُ وَنِعْمَ ٱلْوَكِيلُ',
    translation: 'Allah nous suffit, et quel excellent Protecteur !',
    reference: 'Al-Imran 3:173',
    referenceAr: 'آل عمران 3:173',
  },
  {
    arabic: 'وَلَا تَيْأَسُوا مِن رَّوْحِ ٱللَّهِ ۖ إِنَّهُۥ لَا يَيْأَسُ مِن رَّوْحِ ٱللَّهِ إِلَّا ٱلْقَوْمُ ٱلْكَٰفِرُونَ',
    translation: 'Ne désespérez pas de la miséricorde d\'Allah. Seuls les gens mécréants désespèrent de la miséricorde d\'Allah.',
    reference: 'Yusuf 12:87',
    referenceAr: 'يوسف 12:87',
  },
  {
    arabic: 'إِنَّ ٱللَّهَ مَعَ ٱلصَّٰبِرِينَ',
    translation: 'Allah est avec ceux qui endurent patiemment.',
    reference: 'Al-Baqara 2:153',
    referenceAr: 'البقرة 2:153',
  },
  {
    arabic: 'وَٱذْكُرُوا ٱللَّهَ كَثِيرًا لَّعَلَّكُمْ تُفْلِحُونَ',
    translation: 'Invoquez Allah fréquemment, afin que vous réussissiez.',
    reference: 'Al-Jumu\'a 62:10',
    referenceAr: 'الجمعة 62:10',
  },
  {
    arabic: 'وَلَذِكْرُ ٱللَّهِ أَكْبَرُ',
    translation: 'Et certes, le rappel d\'Allah est ce qu\'il y a de plus grand.',
    reference: 'Al-Ankabut 29:45',
    referenceAr: 'العنكبوت 29:45',
  },
  {
    arabic: 'أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ',
    translation: 'C\'est par l\'invocation d\'Allah que les cœurs trouvent leur quiétude.',
    reference: 'Ar-Ra\'d 13:28',
    referenceAr: 'الرعد 13:28',
  },
  {
    arabic: 'رَبَّنَآ ءَاتِنَا فِى ٱلدُّنْيَا حَسَنَةً وَفِى ٱلْءَاخِرَةِ حَسَنَةً وَقِنَا عَذَابَ ٱلنَّارِ',
    translation: 'Seigneur ! Accorde-nous le bien en ce monde et le bien dans l\'au-delà, et préserve-nous du supplice du Feu.',
    reference: 'Al-Baqara 2:201',
    referenceAr: 'البقرة 2:201',
  },
  {
    arabic: 'وَمَا تَوْفِيقِىٓ إِلَّا بِٱللَّهِ',
    translation: 'Ma réussite ne dépend que d\'Allah.',
    reference: 'Hud 11:88',
    referenceAr: 'هود 11:88',
  },
  {
    arabic: 'يُرِيدُ ٱللَّهُ بِكُمُ ٱلْيُسْرَ وَلَا يُرِيدُ بِكُمُ ٱلْعُسْرَ',
    translation: 'Allah veut pour vous la facilité, Il ne veut pas la difficulté pour vous.',
    reference: 'Al-Baqara 2:185',
    referenceAr: 'البقرة 2:185',
  },
  {
    arabic: 'إِنَّ ٱللَّهَ لَا يُضِيعُ أَجْرَ ٱلْمُحْسِنِينَ',
    translation: 'Allah ne laisse pas perdre la récompense des bienfaisants.',
    reference: 'At-Tawba 9:120',
    referenceAr: 'التوبة 9:120',
  },
  {
    arabic: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ',
    translation: 'Il est avec vous où que vous soyez.',
    reference: 'Al-Hadid 57:4',
    referenceAr: 'الحديد 57:4',
  },
  {
    arabic: 'وَنَحْنُ أَقْرَبُ إِلَيْهِ مِنْ حَبْلِ ٱلْوَرِيدِ',
    translation: 'Et Nous sommes plus proche de lui que sa veine jugulaire.',
    reference: 'Qaf 50:16',
    referenceAr: 'ق 50:16',
  },
  {
    arabic: 'إِنَّ ٱللَّهَ غَفُورٌ رَّحِيمٌ',
    translation: 'Allah est certes Pardonneur et Miséricordieux.',
    reference: 'Al-Baqara 2:173',
    referenceAr: 'البقرة 2:173',
  },
  {
    arabic: 'وَبَشِّرِ ٱلصَّٰبِرِينَ',
    translation: 'Et annonce la bonne nouvelle aux endurants.',
    reference: 'Al-Baqara 2:155',
    referenceAr: 'البقرة 2:155',
  },
  {
    arabic: 'وَٱسْتَعِينُوا بِٱلصَّبْرِ وَٱلصَّلَوٰةِ ۚ وَإِنَّهَا لَكَبِيرَةٌ إِلَّا عَلَى ٱلْخَٰشِعِينَ',
    translation: 'Cherchez secours dans la patience et la prière. C\'est une chose difficile, sauf pour les humbles.',
    reference: 'Al-Baqara 2:45',
    referenceAr: 'البقرة 2:45',
  },
  {
    arabic: 'فَٱذْكُرُونِىٓ أَذْكُرْكُمْ',
    translation: 'Invoquez-Moi, Je vous répondrai.',
    reference: 'Al-Baqara 2:152',
    referenceAr: 'البقرة 2:152',
  },
  {
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى ٱللَّهِ فَهُوَ حَسْبُهُۥ',
    translation: 'Quiconque s\'en remet à Allah, Il lui suffit.',
    reference: 'At-Talaq 65:3',
    referenceAr: 'الطلاق 65:3',
  },
  {
    arabic: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ',
    translation: 'Dis : "Il est Allah, Unique."',
    reference: 'Al-Ikhlas 112:1',
    referenceAr: 'الإخلاص 112:1',
  },
  {
    arabic: 'وَإِن تَعُدُّوا نِعْمَةَ ٱللَّهِ لَا تُحْصُوهَآ',
    translation: 'Si vous essayez de dénombrer les bienfaits d\'Allah, vous ne sauriez les compter.',
    reference: 'Ibrahim 14:34',
    referenceAr: 'إبراهيم 14:34',
  },
  {
    arabic: 'رَبِّ ٱشْرَحْ لِى صَدْرِى ۝ وَيَسِّرْ لِىٓ أَمْرِى',
    translation: 'Seigneur ! Ouvre ma poitrine, et facilite-moi ma tâche.',
    reference: 'Ta-Ha 20:25-26',
    referenceAr: 'طه 20:25-26',
  },
  {
    arabic: 'وَقُل رَّبِّ زِدْنِى عِلْمًا',
    translation: 'Et dis : "Seigneur, accroît mes connaissances."',
    reference: 'Ta-Ha 20:114',
    referenceAr: 'طه 20:114',
  },
  {
    arabic: 'إِنَّ ٱلصَّلَوٰةَ كَانَتْ عَلَى ٱلْمُؤْمِنِينَ كِتَٰبًا مَّوْقُوتًا',
    translation: 'La prière est, pour les croyants, une prescription à des horaires déterminés.',
    reference: 'An-Nisa 4:103',
    referenceAr: 'النساء 4:103',
  },
  {
    arabic: 'وَأَقِيمُوا ٱلصَّلَوٰةَ وَءَاتُوا ٱلزَّكَوٰةَ وَأَطِيعُوا ٱلرَّسُولَ لَعَلَّكُمْ تُرْحَمُونَ',
    translation: 'Accomplissez la prière, acquittez la Zakât et obéissez au Messager, afin que vous soyez couverts de miséricorde.',
    reference: 'An-Nur 24:56',
    referenceAr: 'النور 24:56',
  },
];

export function getVerseOfTheDay(): DailyVerse {
  const dayOfMonth = new Date().getDate(); // 1–31
  return DAILY_VERSES[(dayOfMonth - 1) % DAILY_VERSES.length];
}
