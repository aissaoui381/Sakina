import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const { t }  = useTranslation();

  const FEATURES = [
    { emoji: '🗓️', label: t('more.calendar'), route: '/(tabs)/more/calendar'  },
    { emoji: '📥', label: t('more.download'), route: '/(tabs)/more/downloads' },
    { emoji: '💰', label: t('more.zakat'),    route: '/(tabs)/more/zakat'     },
    { emoji: '⚙️', label: t('more.settings'), route: '/(tabs)/more/settings'  },
  ];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('more.title')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {FEATURES.map((f) => (
          <Pressable
            key={f.route}
            style={({ pressed }) => [
              styles.card,
              pressed && styles.cardPressed,
            ]}
            onPress={() => router.push(f.route as never)}
          >
            <Text style={styles.cardEmoji}>{f.emoji}</Text>
            <Text style={styles.cardTitle}>{f.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex:            1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop:        8,
    paddingBottom:     16,
  },
  headerTitle: {
    fontFamily: fonts.arabic,
    fontSize:   26,
    color:      colors.text.primary,
    fontWeight: 'bold',
    lineHeight: 38,
  },
  grid: {
    flexDirection:     'row',
    flexWrap:          'wrap',
    paddingHorizontal: 12,
    gap:               12,
    paddingBottom:     40,
  },
  card: {
    width:           '47%',
    backgroundColor: colors.bg.card,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     colors.border,
    alignItems:      'center',
    paddingVertical: 28,
    paddingHorizontal: 12,
    gap:             10,
  },
  cardPressed: {
    backgroundColor: colors.bg.cardHover,
    borderColor:     colors.teal.bright,
  },
  cardEmoji: {
    fontSize: 36,
  },
  cardTitle: {
    fontFamily: fonts.arabic,
    fontSize:   15,
    color:      colors.text.arabic,
    textAlign:  'center',
    lineHeight: 24,
  },
});
