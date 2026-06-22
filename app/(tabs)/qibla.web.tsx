import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { AppIcon } from '@/components/ui/Icon';

export default function QiblaScreenWeb() {
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.center}>
        <AppIcon name="kaaba" size={60} color={colors.gold} strokeWidth={1.5} />
        <Text style={styles.title}>القبلة</Text>
        <Text style={styles.sub}>
          بوصلة القبلة متاحة على التطبيق فقط
        </Text>
        <Text style={styles.hint}>حمّل التطبيق على هاتفك للاستخدام</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  icon: {
    fontSize: 64,
    marginBottom: 8,
  },
  title: {
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 28,
    fontWeight: 'bold',
  },
  sub: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 16,
    textAlign: 'center',
  },
  hint: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
