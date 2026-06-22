/**
 * HijriCalendarCard — shows today's Hijri date, taps through to the
 * Islamic calendar screen. Replaces the broken event countdown.
 */

import { router } from 'expo-router';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon } from '@/components/ui/Icon';
import {
  gregorianToHijri,
  HIJRI_MONTHS_AR,
  HIJRI_MONTHS_FR,
} from '@/lib/islamicCalendar';

interface NextEventCardProps {
  isFr: boolean;
  remainingLabel: string;
  daysLabel: string;
  todayLabel: string;
}

function NextEventCardBase({ isFr }: NextEventCardProps) {
  const hijri = useMemo(() => {
    const now = new Date();
    return gregorianToHijri(
      now.getFullYear(),
      now.getMonth() + 1,
      now.getDate(),
    );
  }, []);

  const monthName = isFr
    ? HIJRI_MONTHS_FR[hijri.month - 1]
    : HIJRI_MONTHS_AR[hijri.month - 1];

  const dateStr = isFr
    ? `${hijri.day} ${monthName} ${hijri.year} H`
    : `${hijri.day} ${monthName} ${hijri.year} هـ`;

  const title = isFr ? 'Calendrier Islamique' : 'التقويم الهجري';

  return (
    <Pressable
      onPress={() => router.push('/(tabs)/more/calendar' as never)}
      style={({ pressed }) => [
        styles.card,
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
      ]}
    >
      <View style={styles.iconWrap}>
        <AppIcon name="calendar" size={22} color={colors.gold} />
      </View>

      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.date}>{dateStr}</Text>
      </View>

      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

export const NextEventCard = memo(NextEventCardBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: `${colors.teal.bright}33`,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.teal.bright}18`,
    borderWidth: 1,
    borderColor: `${colors.teal.bright}44`,
  },
  icon: {
    fontSize: 22,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.arabic,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 22,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  date: {
    fontFamily: fonts.arabic,
    fontSize: 17,
    color: colors.text.arabic,
    lineHeight: 28,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 2,
  },
  chevron: {
    fontSize: 22,
    color: colors.text.muted,
  },
});
