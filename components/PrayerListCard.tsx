/**
 * PrayerListCard — vertical prayer list (WeMuslim structure, Sakina identity).
 *
 * Double-bezel container: a soft outer shell holding the card core, overlapping
 * the hero above (Z-cascade). Each row: icon chip · name · time · check circle.
 * Sunrise is informational (no log). Current prayer row is highlighted.
 */

import * as Haptics from 'expo-haptics';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon, type IconName } from '@/components/ui/Icon';
import type { PrayerName, PrayerTimesResult } from '@/lib/prayerTimes';

const ROWS: PrayerName[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const ICON: Record<PrayerName, IconName> = {
  fajr:    'sunrise',
  sunrise: 'sun',
  dhuhr:   'sun',
  asr:     'sunset',
  maghrib: 'sunset',
  isha:    'moon',
};

type LogStatus = 'on_time' | 'late' | 'congregation' | null;

interface PrayerListCardProps {
  today:         PrayerTimesResult;
  currentPrayer: PrayerName | null;
  logs:          Partial<Record<PrayerName, LogStatus>>;
  formatTime:    (d: Date) => string;
  onLogPress:    (p: PrayerName) => void;
}

function CheckCircle({ status }: { status: LogStatus }) {
  if (status === 'on_time' || status === 'congregation') {
    return (
      <View style={[styles.check, { backgroundColor: colors.success, borderColor: colors.success }]}>
        <AppIcon name="check" size={14} color={colors.white} strokeWidth={3} />
      </View>
    );
  }
  if (status === 'late') {
    return (
      <View style={[styles.check, { backgroundColor: colors.warning, borderColor: colors.warning }]}>
        <AppIcon name="check" size={14} color={colors.white} strokeWidth={3} />
      </View>
    );
  }
  return <View style={styles.check} />;
}

function PrayerListCardBase({
  today, currentPrayer, logs, formatTime, onLogPress,
}: PrayerListCardProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.shell}>
      <View style={styles.core}>
        {ROWS.map((prayer, idx) => {
          const isCurrent = currentPrayer === prayer;
          const isSunrise = prayer === 'sunrise';
          const status    = logs[prayer] ?? null;

          return (
            <View key={prayer}>
              {idx > 0 && <View style={styles.divider} />}
              <Pressable
                disabled={isSunrise}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onLogPress(prayer);
                }}
                style={({ pressed }) => [
                  styles.row,
                  isCurrent && styles.rowCurrent,
                  pressed && !isSunrise && { backgroundColor: colors.bg.cardHover },
                ]}
              >
                {/* current-prayer accent bar */}
                {isCurrent && <View style={styles.accent} />}

                <View style={styles.iconChip}>
                  <AppIcon
                    name={ICON[prayer]}
                    size={16}
                    color={isCurrent ? colors.teal.bright : colors.text.secondary}
                  />
                </View>

                <Text
                  style={[
                    styles.name,
                    isCurrent && { color: colors.teal.bright },
                    isSunrise && { color: colors.text.muted },
                  ]}
                >
                  {t(`prayer.${prayer}`)}
                </Text>

                <Text
                  style={[
                    styles.time,
                    isCurrent && { color: colors.text.primary, fontWeight: '700' },
                    isSunrise && { color: colors.text.muted },
                  ]}
                >
                  {formatTime(today[prayer])}
                </Text>

                {isSunrise
                  ? <View style={{ width: 26 }} />
                  : <CheckCircle status={status} />}
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export const PrayerListCard = memo(PrayerListCardBase);

const styles = StyleSheet.create({
  // Outer shell — slight negative margin to visually connect with hero
  shell: {
    marginHorizontal: 14,
    marginTop:        12,
    backgroundColor:  'rgba(32,178,170,0.07)',
    borderWidth:      1,
    borderColor:      'rgba(255,255,255,0.06)',
    borderRadius:     24,
    padding:          5,
    shadowColor:      '#040A14',
    shadowOffset:     { width: 0, height: 8 },
    shadowOpacity:    0.45,
    shadowRadius:     16,
    elevation:        10,
  },
  // Inner core — concentric radius (28 − 6)
  core: {
    backgroundColor: colors.bg.card,
    borderRadius:    22,
    overflow:        'hidden',
  },
  row: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               12,
    paddingHorizontal: 14,
    height:            60,   // fixed, comfortable row height — rows never stretch
  },
  rowCurrent: { backgroundColor: 'rgba(32,178,170,0.10)' },
  accent: {
    position: 'absolute',
    left: 0, top: 8, bottom: 8,
    width: 3, borderRadius: 2,
    backgroundColor: colors.teal.bright,
  },
  iconChip: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center', justifyContent: 'center',
  },
  name: {
    flex:       1,
    fontFamily: fonts.arabic,
    fontSize:   15,
    color:      colors.text.arabic,
    lineHeight: 26,
  },
  time: {
    fontFamily: fonts.latin,
    fontSize:   14,
    color:      colors.text.secondary,
  },
  check: {
    width: 26, height: 26, borderRadius: 13,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  checkMark: { fontSize: 13, color: '#FFFFFF', fontWeight: '700' },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginLeft: 58,
  },
});
