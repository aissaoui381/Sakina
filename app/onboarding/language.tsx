import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon, type IconName } from '@/components/ui/Icon';
import i18n, { type SupportedLanguage } from '@/lib/i18n';
import { useAppStore } from '@/stores/useAppStore';

interface LangOption {
  code:    SupportedLanguage;
  flag:    IconName;
  name:    string;
  sub:     string;
  preview: string;
  isRTL:  boolean;
}

const LANGUAGES: LangOption[] = [
  {
    code:    'ar-DZ',
    flag:    'language',
    name:    'الدارجة',
    sub:     'دارجة جزائرية',
    preview: 'وقت الفجر دخل — صحّي يا خوي',
    isRTL:  true,
  },
  {
    code:    'ar',
    flag:    'language',
    name:    'العربية',
    sub:     'العربية الفصحى',
    preview: 'حان وقت صلاة الفجر',
    isRTL:  true,
  },
  {
    code:    'fr',
    flag:    'language',
    name:    'Français',
    sub:     'Langue française',
    preview: "C'est l'heure du Fajr — réveille-toi",
    isRTL:  false,
  },
];

export default function LanguageScreen() {
  const insets     = useSafeAreaInsets();
  const setLanguage = useAppStore((s) => s.setLanguage);

  function handleSelect(lang: SupportedLanguage) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLanguage(lang);
    void i18n.changeLanguage(lang);
    router.push('/onboarding/location');
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>

      {/* Logo */}
      <Animated.View entering={FadeInDown.delay(0).springify().damping(18)} style={styles.logoWrap}>
        <Animated.View entering={ZoomIn.delay(60).springify().damping(14)} style={styles.logoCircle}>
          <AppIcon name="moon" size={36} color={colors.teal.bright} strokeWidth={1.5} />
        </Animated.View>
        <Text style={styles.appName}>سكينة</Text>
        <Text style={styles.appNameLatin}>SAKINA</Text>
      </Animated.View>

      {/* Title */}
      <Animated.View entering={FadeInDown.delay(200).springify().damping(18)} style={styles.titleWrap}>
        <Text style={styles.title}>اختار لغتك</Text>
        <Text style={styles.titleFr}>Choisis ta langue</Text>
      </Animated.View>

      {/* Language cards — stacked vertically, large touch targets */}
      <View style={styles.cards}>
        {LANGUAGES.map((lang, i) => (
          <LangCard key={lang.code} lang={lang} index={i} onPress={() => handleSelect(lang.code)} />
        ))}
      </View>

      {/* Footer hint */}
      <Animated.View entering={FadeInDown.delay(500).springify().damping(18)}>
        <Text style={styles.hint}>
          يمكنك تغيير اللغة وقتاش تحب من الإعدادات
        </Text>
        <Text style={styles.hintFr}>
          Modifiable à tout moment dans les réglages
        </Text>
      </Animated.View>

    </View>
  );
}

// ─── Language card ────────────────────────────────────────────────────────────

function LangCard({ lang, index, onPress }: { lang: LangOption; index: number; onPress: () => void }) {
  return (
    <Animated.View entering={FadeInDown.delay(340 + index * 80).springify().damping(18)}>
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
    >
      {/* Left: flag + names */}
      <View style={styles.cardLeft}>
        <View style={styles.cardFlag}>
          <AppIcon name={lang.flag} size={24} color={colors.teal.bright} />
        </View>
        <View style={styles.cardLabels}>
          <Text
            style={[
              styles.cardName,
              lang.isRTL && { fontFamily: fonts.arabic, lineHeight: 30, fontSize: 20 },
            ]}
          >
            {lang.name}
          </Text>
          <Text style={styles.cardSub}>{lang.sub}</Text>
        </View>
      </View>

      {/* Right: preview bubble */}
      <View style={styles.cardPreviewWrap}>
        <Text
          style={[
            styles.cardPreview,
            lang.isRTL && { fontFamily: fonts.arabic, lineHeight: 22, textAlign: 'right' },
          ]}
          numberOfLines={2}
        >
          {lang.preview}
        </Text>
      </View>

      {/* Arrow */}
      <AppIcon name="back" size={20} color={colors.text.muted} />
    </Pressable>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex:            1,
    backgroundColor: colors.bg.primary,
    paddingHorizontal: 20,
    justifyContent:  'space-between',
  },

  logoWrap: {
    alignItems:   'center',
    marginTop:    32,
    gap:          4,
  },
  logoCircle: {
    width:           80,
    height:          80,
    borderRadius:    40,
    backgroundColor: colors.bg.card,
    borderWidth:     1.5,
    borderColor:     colors.teal.bright,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    8,
  },
  logoEmoji: { fontSize: 38 },
  appName: {
    fontFamily: fonts.arabic,
    fontSize:   34,
    color:      colors.text.arabic,
    lineHeight: 50,
  },
  appNameLatin: {
    fontFamily:    fonts.latin,
    fontSize:      11,
    color:         colors.teal.bright,
    letterSpacing: 5,
  },

  titleWrap: {
    alignItems: 'center',
    gap:        4,
  },
  title: {
    fontFamily: fonts.arabic,
    fontSize:   22,
    fontWeight: '700',
    color:      colors.text.primary,
    lineHeight: 34,
  },
  titleFr: {
    fontFamily: fonts.latin,
    fontSize:   14,
    color:      colors.text.secondary,
  },

  cards: {
    gap: 14,
  },

  card: {
    flexDirection:    'row',
    alignItems:       'center',
    backgroundColor:  colors.bg.card,
    borderRadius:     20,
    borderWidth:      1,
    borderColor:      colors.border,
    paddingVertical:  18,
    paddingHorizontal: 18,
    gap:              14,
  },
  cardPressed: {
    backgroundColor: colors.bg.cardHover,
    borderColor:     colors.teal.bright,
  },

  cardLeft: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           12,
    flex:          0,
  },
  cardFlag: {
    width: 36,
    alignItems: 'center',
    flexShrink: 0,
  },
  cardLabels: {
    gap: 2,
  },
  cardName: {
    fontFamily: fonts.latin,
    fontSize:   18,
    fontWeight: '700',
    color:      colors.text.primary,
  },
  cardSub: {
    fontFamily: fonts.latin,
    fontSize:   12,
    color:      colors.teal.bright,
  },

  cardPreviewWrap: {
    flex:             1,
    backgroundColor:  `${colors.bg.primary}CC`,
    borderRadius:     10,
    paddingHorizontal: 10,
    paddingVertical:   8,
    borderWidth:      1,
    borderColor:      `${colors.teal.bright}22`,
  },
  cardPreview: {
    fontFamily: fonts.latin,
    fontSize:   11,
    color:      colors.text.secondary,
    lineHeight: 16,
  },

  cardArrow: {
    color:    colors.teal.bright,
    fontSize: 18,
    flexShrink: 0,
  },

  hint: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      colors.text.muted,
    textAlign:  'center',
    lineHeight: 22,
  },
  hintFr: {
    fontFamily: fonts.latin,
    fontSize:   11,
    color:      colors.text.muted,
    textAlign:  'center',
    marginTop:  2,
  },
});
