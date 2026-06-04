import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { ADHKAR_CATEGORIES, type AdhkarCategory } from '@/lib/adhkar';

// ─── Category card ────────────────────────────────────────────────────────────

interface CategoryCardProps {
  item: AdhkarCategory;
  onPress: (id: string) => void;
}

const CategoryCard = memo(function CategoryCard({ item, onPress }: CategoryCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={() => onPress(item.id)}
    >
      {/* Color accent strip */}
      <View style={[styles.cardAccent, { backgroundColor: item.color }]} />

      <Text style={styles.cardIcon}>{item.icon}</Text>
      <Text style={styles.cardNameAr}>{item.nameAr}</Text>
      <Text style={styles.cardNameFr}>{item.nameFr}</Text>
      <View style={[styles.countBadge, { backgroundColor: `${item.color}22` }]}>
        <Text style={[styles.countText, { color: item.color }]}>
          {item.adhkar.length} أذكار
        </Text>
      </View>
    </Pressable>
  );
});

// ─── Tasbih banner ────────────────────────────────────────────────────────────

function TasbihBanner({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.tasbihBanner, pressed && styles.tasbihBannerPressed]}
      onPress={onPress}
    >
      <Text style={styles.tasbihIcon}>📿</Text>
      <View style={styles.tasbihTextWrap}>
        <Text style={styles.tasbihTitle}>السبحة الرقمية</Text>
        <Text style={styles.tasbihSub}>سبّح وعُدّ بسهولة</Text>
      </View>
      <Text style={styles.tasbihArrow}>←</Text>
    </Pressable>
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>الأذكار والأدعية</Text>
        <Text style={styles.headerSub}>حصن المسلم</Text>
      </View>

      <TasbihBanner onPress={handleTasbih} />

      <Text style={styles.sectionLabel}>اختر فئة</Text>

      <FlashList
        data={ADHKAR_CATEGORIES}
        numColumns={2}

        contentContainerStyle={styles.grid}
        renderItem={({ item }) => (
          <CategoryCard item={item} onPress={handleCategory} />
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
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSub: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 14,
    marginTop: 2,
  },

  // Tasbih banner
  tasbihBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: colors.bg.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: `${colors.gold}55`,
    padding: 14,
    gap: 12,
  },
  tasbihBannerPressed: {
    backgroundColor: colors.bg.cardHover,
  },
  tasbihIcon: {
    fontSize: 32,
  },
  tasbihTextWrap: {
    flex: 1,
  },
  tasbihTitle: {
    color: colors.gold,
    fontFamily: 'Amiri',
    fontSize: 18,
    fontWeight: 'bold',
  },
  tasbihSub: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 13,
    marginTop: 2,
  },
  tasbihArrow: {
    color: colors.text.muted,
    fontSize: 18,
  },

  sectionLabel: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 13,
    marginHorizontal: 20,
    marginBottom: 8,
    textAlign: 'right',
  },

  // Grid
  grid: {
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  card: {
    flex: 1,
    margin: 6,
    backgroundColor: colors.bg.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    alignItems: 'center',
    overflow: 'hidden',
    minHeight: 150,
  },
  cardPressed: {
    backgroundColor: colors.bg.cardHover,
  },
  cardAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  cardIcon: {
    fontSize: 36,
    marginTop: 8,
    marginBottom: 8,
  },
  cardNameAr: {
    color: colors.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  cardNameFr: {
    color: colors.text.muted,
    fontFamily: 'Inter',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 3,
    marginBottom: 8,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  countText: {
    fontFamily: 'Amiri',
    fontSize: 12,
  },
});
