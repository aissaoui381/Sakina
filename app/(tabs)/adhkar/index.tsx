import * as Haptics from 'expo-haptics';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { ADHKAR_CATEGORIES, type AdhkarCategory } from '@/lib/adhkar';
import {
  entryFadeUp,
  pressIn,
  pressOut,
  staggerDelay,
  SPRING_TIGHT,
} from '@/lib/animations';
import { withSpring } from 'react-native-reanimated';

// ─── Category card — staggered fade-up entry + squash & stretch press ─────────

interface CategoryCardProps {
  item: AdhkarCategory;
  index: number;
  onPress: (id: string) => void;
}

const CategoryCard = memo(function CategoryCard({ item, index, onPress }: CategoryCardProps) {
  const opacity    = useSharedValue(0);
  const translateY = useSharedValue(24);
  const scale      = useSharedValue(1);

  // Staggered entry — Disney staging principle
  useEffect(() => {
    entryFadeUp(opacity, translateY, staggerDelay(index, 55));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    opacity:   opacity.value,
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Pressable
      onPressIn={() => {
        pressIn(scale);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }}
      onPressOut={() => pressOut(scale)}
      onPress={() => onPress(item.id)}
    >
      <Reanimated.View style={[styles.card, cardStyle]}>
        {/* Color accent strip at top */}
        <View style={[styles.cardAccent, { backgroundColor: item.color }]} />

        <Text style={styles.cardIcon}>{item.icon}</Text>
        <Text style={styles.cardNameAr}>{item.nameAr}</Text>
        <Text style={styles.cardNameFr}>{item.nameFr}</Text>

        <View style={[styles.countBadge, { backgroundColor: `${item.color}22` }]}>
          <Text style={[styles.countText, { color: item.color }]}>
            {item.adhkar.length} أذكار
          </Text>
        </View>
      </Reanimated.View>
    </Pressable>
  );
});

// ─── Tasbih banner — slide in from right ─────────────────────────────────────

function TasbihBanner({ onPress }: { onPress: () => void }) {
  const opacity    = useSharedValue(0);
  const translateX = useSharedValue(30);
  const scale      = useSharedValue(1);

  useEffect(() => {
    opacity.value    = withSpring(1, { damping: 20, stiffness: 200 });
    translateX.value = withSpring(0, { damping: 22, stiffness: 220 });
  }, [opacity, translateX]);

  const bannerStyle = useAnimatedStyle(() => ({
    opacity:   opacity.value,
    transform: [{ translateX: translateX.value }, { scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={() => {
        pressIn(scale);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }}
      onPressOut={() => pressOut(scale)}
      onPress={onPress}
    >
      <Reanimated.View style={[styles.tasbihBanner, bannerStyle]}>
        <Text style={styles.tasbihIcon}>📿</Text>
        <View style={styles.tasbihTextWrap}>
          <Text style={styles.tasbihTitle}>السبحة الرقمية</Text>
          <Text style={styles.tasbihSub}>سبّح وعُدّ بسهولة</Text>
        </View>
        <Text style={styles.tasbihArrow}>←</Text>
      </Reanimated.View>
    </Pressable>
  );
}

// ─── Header — fade + slide down ───────────────────────────────────────────────

function Header() {
  const opacity    = useSharedValue(0);
  const translateY = useSharedValue(-16);

  useEffect(() => {
    opacity.value    = withSpring(1, { damping: 24, stiffness: 200 });
    translateY.value = withSpring(0, { damping: 24, stiffness: 220 });
  }, [opacity, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity:   opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Reanimated.View style={[styles.header, style]}>
      <Text style={styles.headerTitle}>الأذكار والأدعية</Text>
      <Text style={styles.headerSub}>حصن المسلم</Text>
    </Reanimated.View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AdhkarIndex() {
  const router = useRouter();

  const handleCategory = (id: string) =>
    router.push({ pathname: '/(tabs)/adhkar/[categoryId]', params: { categoryId: id } });

  const handleTasbih = () => router.push('/(tabs)/adhkar/tasbih');

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <Header />
      <TasbihBanner onPress={handleTasbih} />
      <Text style={styles.sectionLabel}>اختر فئة</Text>

      <FlashList
        data={ADHKAR_CATEGORIES}
        numColumns={2}
        contentContainerStyle={styles.grid}
        renderItem={({ item, index }) => (
          <CategoryCard item={item} index={index} onPress={handleCategory} />
        )}
        keyExtractor={(item) => item.id}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  headerTitle: {
    color:      colors.text.primary,
    fontFamily: 'Amiri',
    fontSize:   24,
    fontWeight: 'bold',
  },
  headerSub: {
    color:      colors.text.muted,
    fontFamily: 'Amiri',
    fontSize:   14,
    marginTop:  2,
  },

  // Tasbih banner
  tasbihBanner: {
    flexDirection: 'row',
    alignItems:    'center',
    marginHorizontal: 16,
    marginBottom:  16,
    backgroundColor: colors.bg.card,
    borderRadius:  14,
    borderWidth:   1,
    borderColor:   `${colors.gold}55`,
    padding:       14,
    gap:           12,
  },
  tasbihIcon:     { fontSize: 32 },
  tasbihTextWrap: { flex: 1 },
  tasbihTitle: {
    color:      colors.gold,
    fontFamily: 'Amiri',
    fontSize:   18,
    fontWeight: 'bold',
  },
  tasbihSub: {
    color:      colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize:   13,
    marginTop:  2,
  },
  tasbihArrow: {
    color:    colors.text.muted,
    fontSize: 18,
  },

  sectionLabel: {
    color:      colors.text.muted,
    fontFamily: 'Amiri',
    fontSize:   13,
    marginHorizontal: 20,
    marginBottom: 8,
    textAlign: 'right',
  },

  grid: {
    paddingHorizontal: 12,
    paddingBottom:     24,
  },
  card: {
    flex:            1,
    margin:          6,
    backgroundColor: colors.bg.card,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     colors.border,
    padding:         16,
    alignItems:      'center',
    overflow:        'hidden',
    minHeight:       150,
  },
  cardAccent: {
    position:            'absolute',
    top:                 0,
    left:                0,
    right:               0,
    height:              3,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  cardIcon: {
    fontSize:    36,
    marginTop:   8,
    marginBottom: 8,
  },
  cardNameAr: {
    color:           colors.text.arabic,
    fontFamily:      'Amiri',
    fontSize:        16,
    fontWeight:      'bold',
    textAlign:       'center',
    writingDirection: 'rtl',
  },
  cardNameFr: {
    color:      colors.text.muted,
    fontFamily: 'Inter',
    fontSize:   11,
    textAlign:  'center',
    marginTop:  3,
    marginBottom: 8,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical:    3,
    borderRadius:      20,
  },
  countText: {
    fontFamily: 'Amiri',
    fontSize:   12,
  },
});
