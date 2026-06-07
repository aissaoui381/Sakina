/**
 * NextEventCard — compact countdown to the next Islamic occasion
 * (Ramadan, the two Eids, Ashura, Mawlid…). A staple of top Muslim apps.
 *
 * Pure offline data from lib/islamicCalendar. Language-driven, taps → calendar.
 */

import { router } from 'expo-router';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { getUpcomingEvents } from '@/lib/islamicCalendar';

interface NextEventCardProps {
  isFr: boolean;
  /** "باقي" / "il reste" */
  remainingLabel: string;
  /** "يوم" / "jours" */
  daysLabel: string;
  /** "اليوم" / "aujourd'hui" — shown when daysUntil === 0 */
  todayLabel: string;
}

function NextEventCardBase({ isFr, remainingLabel, daysLabel, todayLabel }: NextEventCardProps) {
  const event = useMemo(() => getUpcomingEvents(1)[0], []);
  if (!event) return null;

  const name = isFr ? event.nameFr : event.nameAr;
  const countText =
    event.daysUntil === 0
      ? todayLabel
      : `${remainingLabel} ${event.daysUntil} ${daysLabel}`;

  return (
    <Pressable
      onPress={() => router.push('/(tabs)/more/calendar' as never)}
      style={({ pressed }) => [
        styles.card,
        { borderColor: `${event.color}55` },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
      ]}
    >
      {/* Icon medallion */}
      <View style={[styles.iconWrap, { backgroundColor: `${event.color}22`, borderColor: `${event.color}66` }]}>
        <Text style={{ fontSize: 22 }}>{event.icon}</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        <Text style={[styles.count, { color: event.color }]}>{countText}</Text>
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
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },
  name:  { fontFamily: fonts.arabic, fontSize: 16, color: colors.text.arabic, lineHeight: 26 },
  count: { fontFamily: fonts.arabic, fontSize: 13, lineHeight: 22, marginTop: 1 },
  chevron: { fontSize: 22, color: colors.text.muted },
});
