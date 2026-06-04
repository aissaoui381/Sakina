import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import i18n, { type SupportedLanguage } from '@/lib/i18n';
import { useAppStore } from '@/stores/useAppStore';

interface LanguageOption {
  code:    SupportedLanguage;
  flag:    string;
  label:   string;
  sub:     string;
  preview: string; // Shows how the Athan notification looks in this dialect
  isRTL:  boolean;
}

const LANGUAGES: LanguageOption[] = [
  {
    code:    'ar-DZ',
    flag:    '🇩🇿',
    label:   'الجزائر',
    sub:     'دارجة جزائرية',
    preview: 'وقت الفجر دخل — صحّي 🤲',
    isRTL:  true,
  },
  {
    code:    'ar-MA',
    flag:    '🇲🇦',
    label:   'المغرب',
    sub:     'دارجة مغربية',
    preview: 'جا وقت الفجر — فيق 🤲',
    isRTL:  true,
  },
  {
    code:    'ar',
    flag:    '📖',
    label:   'عربي فصحى',
    sub:     'Modern Standard Arabic',
    preview: 'حان وقت صلاة الفجر 🤲',
    isRTL:  true,
  },
  {
    code:    'fr',
    flag:    '🇫🇷',
    label:   'Français',
    sub:     'French',
    preview: "C'est l'heure du Fajr 🤲",
    isRTL:  false,
  },
];

export default function LanguageScreen() {
  const insets     = useSafeAreaInsets();
  const setLanguage = useAppStore((s) => s.setLanguage);

  function handleSelect(lang: SupportedLanguage) {
    setLanguage(lang);
    i18n.changeLanguage(lang);
    router.push('/onboarding/location');
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Logo ── */}
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoEmoji}>🕌</Text>
          </View>
          <Text style={styles.appName}>سكينة</Text>
          <Text style={styles.appNameLatin}>Sakina</Text>
        </View>

        {/* ── Title ── */}
        <View style={styles.titleWrap}>
          <Text style={styles.title}>اختار لغتك</Text>
          <Text style={styles.titleSub}>Choisis ta langue</Text>
        </View>

        {/* ── Language grid 2×2 ── */}
        <View style={styles.grid}>
          <View style={styles.row}>
            {LANGUAGES.slice(0, 2).map((lang) => (
              <LanguageCard
                key={lang.code}
                lang={lang}
                onPress={() => handleSelect(lang.code)}
              />
            ))}
          </View>
          <View style={styles.row}>
            {LANGUAGES.slice(2, 4).map((lang) => (
              <LanguageCard
                key={lang.code}
                lang={lang}
                onPress={() => handleSelect(lang.code)}
              />
            ))}
          </View>
        </View>

        {/* ── Hint ── */}
        <Text style={styles.hint}>
          يمكنك تغيير اللغة في أي وقت · Changeable in settings
        </Text>
      </ScrollView>
    </View>
  );
}

// ─── Language Card ──────────────────────────────────────────────────────────────

function LanguageCard({
  lang,
  onPress,
}: {
  lang: LanguageOption;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
    >
      {/* Flag */}
      <Text style={styles.cardFlag}>{lang.flag}</Text>

      {/* Label */}
      <Text
        style={[
          styles.cardLabel,
          lang.isRTL && { fontFamily: fonts.arabic, lineHeight: 30 },
        ]}
      >
        {lang.label}
      </Text>

      {/* Sub-label (dialect name) */}
      <Text style={styles.cardSub}>{lang.sub}</Text>

      {/* Divider */}
      <View style={styles.cardDivider} />

      {/* Preview — how the app speaks in this dialect */}
      <Text
        style={[
          styles.cardPreview,
          lang.isRTL && {
            fontFamily: fonts.arabic,
            lineHeight: 22,
            textAlign:  'right',
          },
        ]}
        numberOfLines={2}
      >
        {lang.preview}
      </Text>
    </Pressable>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex:            1,
    backgroundColor: colors.bg.primary,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop:        8,
  },

  // Logo section
  logoWrap: {
    alignItems: 'center',
    marginTop:  40,
    marginBottom: 28,
    gap:        6,
  },
  logoCircle: {
    width:           72,
    height:          72,
    borderRadius:    36,
    backgroundColor: colors.bg.card,
    borderWidth:     1.5,
    borderColor:     colors.teal.bright,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    4,
  },
  logoEmoji: { fontSize: 34 },
  appName: {
    fontFamily: fonts.arabic,
    fontSize:   32,
    color:      colors.text.arabic,
    lineHeight: 48,
  },
  appNameLatin: {
    fontFamily:    fonts.latin,
    fontSize:      13,
    color:         colors.teal.bright,
    letterSpacing: 4,
    textTransform: 'uppercase',
  },

  // Title
  titleWrap: {
    alignItems:   'center',
    marginBottom: 28,
    gap:          4,
  },
  title: {
    fontFamily: fonts.arabic,
    fontSize:   22,
    color:      colors.text.primary,
    lineHeight: 34,
    fontWeight: '700',
  },
  titleSub: {
    fontFamily: fonts.latin,
    fontSize:   14,
    color:      colors.text.secondary,
  },

  // Grid
  grid: { gap: 12 },
  row:  { flexDirection: 'row', gap: 12 },

  // Card
  card: {
    flex:            1,
    backgroundColor: colors.bg.card,
    borderRadius:    20,
    borderWidth:     1,
    borderColor:     colors.border,
    paddingVertical: 20,
    paddingHorizontal: 14,
    alignItems:      'center',
    gap:             6,
  },
  cardPressed: {
    backgroundColor: colors.bg.cardHover,
    borderColor:     colors.teal.bright,
  },
  cardFlag: { fontSize: 38 },
  cardLabel: {
    fontFamily: fonts.latin,
    fontSize:   16,
    color:      colors.text.primary,
    fontWeight: '700',
    textAlign:  'center',
  },
  cardSub: {
    fontFamily: fonts.latin,
    fontSize:   11,
    color:      colors.teal.bright,
    textAlign:  'center',
  },
  cardDivider: {
    width:           32,
    height:          1,
    backgroundColor: colors.border,
    marginVertical:  4,
  },
  cardPreview: {
    fontFamily: fonts.latin,
    fontSize:   11,
    color:      colors.text.muted,
    textAlign:  'center',
    lineHeight: 16,
  },

  // Bottom hint
  hint: {
    fontFamily: fonts.latin,
    fontSize:   11,
    color:      colors.text.muted,
    textAlign:  'center',
    marginTop:  24,
    lineHeight: 18,
  },
});
