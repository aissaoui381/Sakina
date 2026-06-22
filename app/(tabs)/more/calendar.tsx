import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { colors } from '@/constants/colors';
import { AppIcon } from '@/components/ui/Icon';
import { fonts } from '@/constants/fonts';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import {
  formatGregorianDate,
  getGregorianMonthDays,
  getHijriMonthDays,
  getHijriMonthLength,
  getUpcomingEvents,
  gregorianToHijri,
  GREG_MONTHS_AR,
  GREG_MONTHS_FR,
  hijriDateString,
  hijriToGregorian,
  HIJRI_MONTHS_AR,
  HIJRI_MONTHS_FR,
  ISLAMIC_EVENTS,
  getRamadanInfo,
  type CalendarDay,
  type EventWithDates,
} from '@/lib/islamicCalendar';
import { formatCountdown } from '@/lib/prayerTimes';
import {
  entryFadeUp,
  pressIn,
  pressOut,
  staggerDelay,
} from '@/lib/animations';

// ─── Types ────────────────────────────────────────────────────────────────────

type ScreenTab  = 'calendar' | 'events' | 'converter';
type PrimaryMode = 'hijri' | 'gregorian';

// ─── Constants ────────────────────────────────────────────────────────────────

const DAY_LABELS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س']; // Sun-Sat

// ─── Top segmented tab ────────────────────────────────────────────────────────

interface TopTabProps {
  active:   ScreenTab;
  onChange: (t: ScreenTab) => void;
}

function TopTabs({ active, onChange }: TopTabProps) {
  const tabs: { key: ScreenTab; label: string }[] = [
    { key: 'calendar',  label: 'التقويم'    },
    { key: 'events',    label: 'المناسبات' },
    { key: 'converter', label: 'المحوّل'    },
  ];
  return (
    <View style={styles.topTabs}>
      {tabs.map((t) => (
        <Pressable
          key={t.key}
          style={[styles.topTab, active === t.key && styles.topTabActive]}
          onPress={() => onChange(t.key)}
        >
          <Text style={[styles.topTabText, active === t.key && styles.topTabTextActive]}>
            {t.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Ramadan banner ───────────────────────────────────────────────────────────

function RamadanBanner({ day }: { day: number }) {
  const { today: prayerToday, tomorrow } = usePrayerTimes();
  const [countdown, setCountdown] = useState('');
  const [label,     setLabel]     = useState('');
  const [fastingToday, setFastingToday] = useState(false);

  // Load fasting state
  useEffect(() => {
    const key = `fasting_${new Date().toISOString().split('T')[0]}`;
    void AsyncStorage.getItem(key).then((raw) => {
      if (raw) setFastingToday((JSON.parse(raw) as { completed: boolean }).completed);
    });
  }, []);

  const toggleFasting = useCallback(async () => {
    const todayStr = new Date().toISOString().split('T')[0]!;
    const next = !fastingToday;
    setFastingToday(next);
    await AsyncStorage.setItem(
      `fasting_${todayStr}`,
      JSON.stringify({ type: 'ramadan', completed: next }),
    );
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [fastingToday]);

  // Live countdown to Iftar (Maghrib) or next Suhoor (tomorrow Fajr)
  useEffect(() => {
    if (!prayerToday) return;

    const tick = () => {
      const now      = new Date();
      const maghrib  = prayerToday.maghrib;
      const fajr     = prayerToday.fajr;
      const tFajr    = tomorrow?.fajr;

      if (now < fajr) {
        // Before Fajr → Suhoor ends at Fajr
        const secs = Math.floor((fajr.getTime() - now.getTime()) / 1000);
        setLabel('السحور ينتهي في');
        setCountdown(formatCountdown(secs));
      } else if (now < maghrib) {
        // Between Fajr and Maghrib → countdown to Iftar
        const secs = Math.floor((maghrib.getTime() - now.getTime()) / 1000);
        setLabel('الإفطار في');
        setCountdown(formatCountdown(secs));
      } else if (tFajr) {
        // After Maghrib → countdown to tomorrow's Suhoor
        const secs = Math.floor((tFajr.getTime() - now.getTime()) / 1000);
        setLabel('السحور غداً في');
        setCountdown(formatCountdown(secs));
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [prayerToday, tomorrow]);

  const fajrStr   = prayerToday ? `${String(prayerToday.fajr.getHours()).padStart(2, '0')}:${String(prayerToday.fajr.getMinutes()).padStart(2, '0')}` : '--:--';
  const maghribStr = prayerToday ? `${String(prayerToday.maghrib.getHours()).padStart(2, '0')}:${String(prayerToday.maghrib.getMinutes()).padStart(2, '0')}` : '--:--';

  return (
    <View style={styles.ramadanBanner}>
      <View style={styles.ramadanTop}>
        <View style={styles.ramadanIcon}>
          <AppIcon name="moon" size={26} color={colors.gold} />
        </View>
        <View>
          <Text style={styles.ramadanTitle}>رمضان المبارك</Text>
          <Text style={styles.ramadanDay}>اليوم {day} من رمضان</Text>
        </View>
        <Pressable
          style={[styles.fastToggle, fastingToday && styles.fastToggleOn]}
          onPress={toggleFasting}
        >
          <Text style={styles.fastToggleText}>
            {fastingToday ? 'صائم' : 'سجّل صومك'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.ramadanTimes}>
        <View style={styles.ramadanTimeItem}>
          <Text style={styles.ramadanTimeLabel}>السحور</Text>
          <Text style={styles.ramadanTimeValue}>{fajrStr}</Text>
        </View>
        <View style={styles.ramadanCountdownBox}>
          <Text style={styles.ramadanCountdownLabel}>{label}</Text>
          <Text style={styles.ramadanCountdown}>{countdown}</Text>
        </View>
        <View style={styles.ramadanTimeItem}>
          <Text style={styles.ramadanTimeLabel}>الإفطار</Text>
          <Text style={styles.ramadanTimeValue}>{maghribStr}</Text>
        </View>
      </View>
    </View>
  );
}

// ─── Calendar grid cell ───────────────────────────────────────────────────────

interface DayCellProps {
  day:     CalendarDay;
  primary: PrimaryMode;
  width:   number;
}

function DayCell({ day, primary, width }: DayCellProps) {
  const isEvent    = day.event !== null;
  const isRamadan  = day.isRamadan && !isEvent;
  const cellStyle  = [
    styles.dayCell,
    { width },
    day.isToday && styles.dayCellToday,
    isEvent  && { backgroundColor: `${day.event!.color}22`, borderColor: `${day.event!.color}55` },
    isRamadan && styles.dayCellRamadan,
  ];

  const primaryNum  = primary === 'hijri' ? day.hijriDay   : day.gregDay;
  const primaryColor = day.isToday
    ? colors.bg.primary
    : isEvent
    ? day.event!.color
    : isRamadan
    ? colors.teal.bright
    : colors.text.primary;

  const secondaryNum = primary === 'hijri' ? day.gregDay : day.hijriDay;

  return (
    <View style={cellStyle}>
      <Text style={[styles.dayCellPrimary, { color: primaryColor }]}>
        {primaryNum}
      </Text>
      <Text style={[styles.dayCellSecondary, day.isToday && { color: `${colors.bg.primary}CC` }]}>
        {secondaryNum}
      </Text>
      {isEvent && (
        <View style={[styles.eventDot, { backgroundColor: day.event!.color }]} />
      )}
    </View>
  );
}

// ─── Calendar view (tab 1) ────────────────────────────────────────────────────

function CalendarView() {
  const now      = new Date();
  const todayH   = gregorianToHijri(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const ramadan  = getRamadanInfo(now);

  const [primary, setPrimary]   = useState<PrimaryMode>('hijri');
  const [hYear,  setHYear]      = useState(todayH.year);
  const [hMonth, setHMonth]     = useState(todayH.month);
  const [gYear,  setGYear]      = useState(now.getFullYear());
  const [gMonth, setGMonth]     = useState(now.getMonth() + 1);

  const calOpacity = useSharedValue(0);
  const calTy      = useSharedValue(20);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { entryFadeUp(calOpacity, calTy, 0); }, []);
  const calStyle   = useAnimatedStyle(() => ({
    opacity:   calOpacity.value,
    transform: [{ translateY: calTy.value }],
  }));

  const days = useMemo<CalendarDay[]>(() =>
    primary === 'hijri'
      ? getHijriMonthDays(hYear, hMonth)
      : getGregorianMonthDays(gYear, gMonth),
  [primary, hYear, hMonth, gYear, gMonth]);

  const firstWeekday = days[0]?.weekday ?? 0;
  const emptyCells   = Array.from({ length: firstWeekday });

  // Cell width: screen minus padding, divided by 7
  const CELL_W = (340 - 28) / 7; // approximate; Layout would give exact

  const navigatePrev = () => {
    if (primary === 'hijri') {
      if (hMonth === 1) { setHMonth(12); setHYear((y) => y - 1); }
      else setHMonth((m) => m - 1);
    } else {
      if (gMonth === 1) { setGMonth(12); setGYear((y) => y - 1); }
      else setGMonth((m) => m - 1);
    }
  };

  const navigateNext = () => {
    if (primary === 'hijri') {
      if (hMonth === 12) { setHMonth(1); setHYear((y) => y + 1); }
      else setHMonth((m) => m + 1);
    } else {
      if (gMonth === 12) { setGMonth(1); setGYear((y) => y + 1); }
      else setGMonth((m) => m + 1);
    }
  };

  const monthTitleAr = primary === 'hijri'
    ? `${HIJRI_MONTHS_AR[hMonth - 1]} ${hYear}`
    : `${GREG_MONTHS_AR[gMonth - 1]} ${gYear}`;

  const monthTitleFr = primary === 'hijri'
    ? `${HIJRI_MONTHS_FR[hMonth - 1]} ${hYear}`
    : `${GREG_MONTHS_FR[gMonth - 1]} ${gYear}`;

  return (
    <Reanimated.View style={[styles.calView, calStyle]}>
      {ramadan.isRamadan && <RamadanBanner day={ramadan.dayInRamadan} />}

      {/* Month nav */}
      <View style={styles.monthNav}>
        <Pressable style={styles.navArrow} onPress={navigatePrev} hitSlop={12}>
          <Text style={styles.navArrowText}>‹</Text>
        </Pressable>

        <View style={styles.monthCenter}>
          <Text style={styles.monthTitleAr}>{monthTitleAr}</Text>
          <Text style={styles.monthTitleFr}>{monthTitleFr}</Text>
        </View>

        <Pressable style={styles.navArrow} onPress={navigateNext} hitSlop={12}>
          <Text style={styles.navArrowText}>›</Text>
        </Pressable>
      </View>

      {/* Mode toggle */}
      <View style={styles.modeToggle}>
        <Pressable
          style={[styles.modeBtn, primary === 'hijri' && styles.modeBtnActive]}
          onPress={() => setPrimary('hijri')}
        >
          <Text style={[styles.modeBtnText, primary === 'hijri' && styles.modeBtnTextActive]}>
            هجري
          </Text>
        </Pressable>
        <Pressable
          style={[styles.modeBtn, primary === 'gregorian' && styles.modeBtnActive]}
          onPress={() => setPrimary('gregorian')}
        >
          <Text style={[styles.modeBtnText, primary === 'gregorian' && styles.modeBtnTextActive]}>
            ميلادي
          </Text>
        </Pressable>
      </View>

      {/* Day-of-week header */}
      <View style={styles.weekHeader}>
        {DAY_LABELS.map((l) => (
          <Text key={l} style={styles.weekLabel}>{l}</Text>
        ))}
      </View>

      {/* Grid */}
      <View style={styles.grid}>
        {emptyCells.map((_, i) => (
          <View key={`e${i}`} style={[styles.dayCell, { width: CELL_W }]} />
        ))}
        {days.map((day, i) => (
          <DayCell key={i} day={day} primary={primary} width={CELL_W} />
        ))}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <LegendItem color={colors.teal.bright}   label="اليوم" />
        <LegendItem color={`${colors.teal.bright}55`} label="رمضان" />
        <LegendItem color={colors.gold}          label="مناسبة" />
      </View>
    </Reanimated.View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

// ─── Animated event card ─────────────────────────────────────────────────────

interface AnimatedEventCardProps {
  ev:         EventWithDates;
  index:      number;
  reminderOn: boolean;
  onToggle:   (key: string) => void;
}

function AnimatedEventCard({ ev, index, reminderOn, onToggle }: AnimatedEventCardProps) {
  const opacity    = useSharedValue(0);
  const translateY = useSharedValue(24);
  const bellScale  = useSharedValue(1);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { entryFadeUp(opacity, translateY, staggerDelay(index, 55)); }, []);

  const cardStyle = useAnimatedStyle(() => ({
    opacity:   opacity.value,
    transform: [{ translateY: translateY.value }],
  }));
  const bellAnim = useAnimatedStyle(() => ({
    transform: [{ scale: bellScale.value }],
  }));

  const isToday = ev.daysUntil === 0;
  const isSoon  = ev.daysUntil <= 7;

  return (
    <Reanimated.View
      style={[styles.eventCard, { borderLeftColor: ev.color, borderLeftWidth: 3 }, cardStyle]}
    >
      <View style={styles.eventTop}>
        <View style={styles.eventIcon}>
          <AppIcon name={ev.icon} size={22} color={ev.color} />
        </View>
        <View style={styles.eventInfo}>
          <Text style={styles.eventNameAr}>{ev.nameAr}</Text>
          <Text style={styles.eventNameFr}>{ev.nameFr}</Text>
        </View>
        <Reanimated.View style={bellAnim}>
          <Pressable
            onPress={() => onToggle(ev.key)}
            onPressIn={() => pressIn(bellScale)}
            onPressOut={() => pressOut(bellScale)}
            style={[styles.bellBtn, reminderOn && styles.bellBtnOn]}
            hitSlop={10}
          >
            <AppIcon name={reminderOn ? 'bell' : 'bellOff'} size={18} color={reminderOn ? colors.teal.bright : colors.text.muted} />
          </Pressable>
        </Reanimated.View>
      </View>

      <View style={styles.eventDates}>
        <View style={styles.eventDateItem}>
          <Text style={styles.eventDateLabel}>هجري</Text>
          <Text style={styles.eventDateVal}>
            {hijriDateString(ev.hijriYear, ev.hijriMonth, ev.hijriDay)}
          </Text>
        </View>
        <View style={styles.eventDateItem}>
          <Text style={styles.eventDateLabel}>ميلادي</Text>
          <Text style={styles.eventDateVal}>
            {formatGregorianDate(ev.gregYear, ev.gregMonth, ev.gregDay)}
          </Text>
        </View>
        <View style={[styles.daysChip, isToday && styles.daysChipToday, isSoon && !isToday && styles.daysChipSoon]}>
          <Text style={[styles.daysChipText, (isToday || isSoon) && { color: '#fff' }]}>
            {isToday ? 'اليوم' : `${ev.daysUntil} يوم`}
          </Text>
        </View>
      </View>
    </Reanimated.View>
  );
}

// ─── Events view (tab 2) ─────────────────────────────────────────────────────

function EventsView() {
  const [reminders, setReminders] = useState<Record<string, boolean>>({});

  // Load reminders from AsyncStorage (fallback when no auth)
  useEffect(() => {
    void AsyncStorage.getItem('event_reminders_v1').then((raw) => {
      if (raw) setReminders(JSON.parse(raw) as Record<string, boolean>);
    });
  }, []);

  const toggleReminder = useCallback(async (key: string) => {
    void Haptics.selectionAsync();
    const next = { ...reminders, [key]: !reminders[key] };
    setReminders(next);
    await AsyncStorage.setItem('event_reminders_v1', JSON.stringify(next));
    // TODO: convexToggleReminder({ userId, eventKey: key, enabled: next[key] })
  }, [reminders]);

  const events: EventWithDates[] = useMemo(() => getUpcomingEvents(10), []);

  return (
    <ScrollView style={styles.eventsScroll} showsVerticalScrollIndicator={false}>
      <Text style={styles.eventsHeading}>المناسبات القادمة</Text>
      {events.map((ev, i) => (
        <AnimatedEventCard
          key={`${ev.key}_${ev.hijriYear}`}
          ev={ev}
          index={i}
          reminderOn={!!reminders[ev.key]}
          onToggle={toggleReminder}
        />
      ))}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ─── Converter view (tab 3) ──────────────────────────────────────────────────

function ConverterView() {
  // Hijri → Gregorian
  const [hY, setHY] = useState('');
  const [hM, setHM] = useState('');
  const [hD, setHD] = useState('');
  const [hResult, setHResult] = useState('');

  // Gregorian → Hijri
  const [gY, setGY] = useState('');
  const [gM, setGM] = useState('');
  const [gD, setGD] = useState('');
  const [gResult, setGResult] = useState('');

  const c1O = useSharedValue(0);  const c1Ty = useSharedValue(20);
  const c2O = useSharedValue(0);  const c2Ty = useSharedValue(20);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    entryFadeUp(c1O, c1Ty, 0);
    entryFadeUp(c2O, c2Ty, staggerDelay(1, 100));
  }, []);
  const convCard1Style = useAnimatedStyle(() => ({ opacity: c1O.value, transform: [{ translateY: c1Ty.value }] }));
  const convCard2Style = useAnimatedStyle(() => ({ opacity: c2O.value, transform: [{ translateY: c2Ty.value }] }));

  // Live Hijri → Gregorian
  useEffect(() => {
    const hy = parseInt(hY, 10);
    const hm = parseInt(hM, 10);
    const hd = parseInt(hD, 10);

    if (
      hy > 1000 && hy < 2000 &&
      hm >= 1 && hm <= 12 &&
      hd >= 1 && hd <= 30
    ) {
      try {
        const { year, month, day } = hijriToGregorian(hy, hm, hd);
        const d = new Date(year, month - 1, day);
        setHResult(d.toLocaleDateString('fr-FR', {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
        }));
      } catch {
        setHResult('');
      }
    } else {
      setHResult('');
    }
  }, [hY, hM, hD]);

  // Live Gregorian → Hijri
  useEffect(() => {
    const gy = parseInt(gY, 10);
    const gm = parseInt(gM, 10);
    const gd = parseInt(gD, 10);

    if (
      gy > 1800 && gy < 2200 &&
      gm >= 1 && gm <= 12 &&
      gd >= 1 && gd <= 31
    ) {
      try {
        const { year, month, day } = gregorianToHijri(gy, gm, gd);
        const mn = HIJRI_MONTHS_AR[month - 1] ?? '';
        setGResult(`${day} ${mn} ${year} هـ`);
      } catch {
        setGResult('');
      }
    } else {
      setGResult('');
    }
  }, [gY, gM, gD]);

  return (
    <ScrollView style={styles.convScroll} showsVerticalScrollIndicator={false}>
      {/* Hijri → Greg */}
      <Reanimated.View style={[styles.convCard, convCard1Style]}>
        <Text style={styles.convCardTitle}>هجري ← ميلادي</Text>
        <View style={styles.convRow}>
          <ConvInput label="السنة" value={hY} onChange={setHY} maxLen={4} placeholder="1446" />
          <ConvInput label="الشهر" value={hM} onChange={setHM} maxLen={2} placeholder="9" />
          <ConvInput label="اليوم" value={hD} onChange={setHD} maxLen={2} placeholder="15" />
        </View>
        {hResult !== '' && (
          <View style={styles.convResult}>
            <Text style={styles.convArrow}>↓</Text>
            <Text style={styles.convResultText}>{hResult}</Text>
          </View>
        )}
      </Reanimated.View>

      {/* Greg → Hijri */}
      <Reanimated.View style={[styles.convCard, convCard2Style]}>
        <Text style={styles.convCardTitle}>ميلادي ← هجري</Text>
        <View style={styles.convRow}>
          <ConvInput label="السنة" value={gY} onChange={setGY} maxLen={4} placeholder="2025" />
          <ConvInput label="الشهر" value={gM} onChange={setGM} maxLen={2} placeholder="3" />
          <ConvInput label="اليوم" value={gD} onChange={setGD} maxLen={2} placeholder="15" />
        </View>
        {gResult !== '' && (
          <View style={styles.convResult}>
            <Text style={styles.convArrow}>↓</Text>
            <Text style={styles.convResultText}>{gResult}</Text>
          </View>
        )}
      </Reanimated.View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function ConvInput({
  label, value, onChange, maxLen, placeholder,
}: {
  label: string; value: string; onChange: (v: string) => void;
  maxLen: number; placeholder: string;
}) {
  return (
    <View style={styles.convInputWrap}>
      <Text style={styles.convInputLabel}>{label}</Text>
      <TextInput
        style={styles.convInput}
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^0-9]/g, '').slice(0, maxLen))}
        keyboardType="numeric"
        placeholder={placeholder}
        placeholderTextColor={colors.text.muted}
        maxLength={maxLen}
      />
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function CalendarScreen() {
  const [tab, setTab] = useState<ScreenTab>('calendar');

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Text style={styles.backText}>{'←'}</Text>
        </Pressable>
        <Text style={styles.headerTitle}>التقويم الإسلامي</Text>
        <View style={{ width: 36 }} />
      </View>

      <TopTabs active={tab} onChange={setTab} />

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'calendar'  && <CalendarView />}
        {tab === 'events'    && <EventsView />}
        {tab === 'converter' && <ConverterView />}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn:    { width: 36 },
  backText:   { fontFamily: fonts.latin, fontSize: 22, color: colors.text.secondary },
  headerTitle: {
    fontFamily: fonts.arabic,
    fontSize:   18,
    color:      colors.text.arabic,
    lineHeight: 28,
  },

  // Top tabs
  topTabs: {
    flexDirection: 'row',
    backgroundColor: colors.bg.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  topTabActive: {
    borderBottomColor: colors.teal.bright,
  },
  topTabText: {
    fontFamily: fonts.arabic,
    fontSize:   14,
    color:      colors.text.muted,
    lineHeight: 22,
  },
  topTabTextActive: {
    color:      colors.teal.bright,
    fontWeight: 'bold',
  },

  body: {
    flex: 1,
  },
  bodyContent: {
    paddingBottom: 40,
  },

  // ── Ramadan Banner ──────────────────────────────────────────────────────────
  ramadanBanner: {
    margin: 12,
    borderRadius: 16,
    backgroundColor: `${colors.teal.DEFAULT}`,
    borderWidth: 1,
    borderColor: `${colors.teal.bright}44`,
    overflow: 'hidden',
    padding: 14,
  },
  ramadanTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    justifyContent: 'space-between',
  },
  ramadanIcon: { alignItems: 'center', justifyContent: 'center' },
  ramadanTitle: {
    fontFamily: fonts.arabic,
    fontSize:   18,
    color:      colors.teal.bright,
    lineHeight: 28,
    fontWeight: 'bold',
  },
  ramadanDay: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      colors.text.secondary,
    lineHeight: 20,
  },
  fastToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: `${colors.teal.bright}55`,
  },
  fastToggleOn: {
    backgroundColor: colors.teal.bright,
    borderColor: colors.teal.bright,
  },
  fastToggleText: {
    fontFamily: fonts.arabic,
    fontSize: 12,
    color: colors.text.primary,
    lineHeight: 18,
  },
  ramadanTimes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ramadanTimeItem: {
    alignItems: 'center',
    gap: 2,
  },
  ramadanTimeLabel: {
    fontFamily: fonts.arabic,
    fontSize: 12,
    color: colors.text.muted,
    lineHeight: 18,
  },
  ramadanTimeValue: {
    fontFamily: fonts.latin,
    fontSize: 20,
    color: colors.text.primary,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  ramadanCountdownBox: {
    alignItems: 'center',
    flex: 1,
  },
  ramadanCountdownLabel: {
    fontFamily: fonts.arabic,
    fontSize: 11,
    color: colors.text.muted,
    lineHeight: 16,
  },
  ramadanCountdown: {
    fontFamily: fonts.latin,
    fontSize: 24,
    color: colors.teal.bright,
    fontWeight: 'bold',
    letterSpacing: 2,
  },

  // ── Calendar View ───────────────────────────────────────────────────────────
  calView: {
    paddingTop: 4,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  navArrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  navArrowText: {
    fontFamily: fonts.latin,
    fontSize: 22,
    color: colors.text.secondary,
    lineHeight: 28,
  },
  monthCenter: { alignItems: 'center' },
  monthTitleAr: {
    fontFamily: fonts.arabic,
    fontSize: 20,
    color: colors.text.arabic,
    lineHeight: 30,
    fontWeight: 'bold',
  },
  monthTitleFr: {
    fontFamily: fonts.latin,
    fontSize: 11,
    color: colors.text.muted,
    marginTop: 1,
  },

  modeToggle: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: colors.bg.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: colors.teal.DEFAULT,
  },
  modeBtnText: {
    fontFamily: fonts.arabic,
    fontSize: 13,
    color: colors.text.muted,
    lineHeight: 20,
  },
  modeBtnTextActive: {
    color: colors.teal.bright,
    fontWeight: 'bold',
  },

  weekHeader: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    marginBottom: 4,
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.arabic,
    fontSize: 13,
    color: colors.text.muted,
    lineHeight: 20,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    gap: 3,
  },
  dayCell: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    position: 'relative',
  },
  dayCellToday: {
    backgroundColor: colors.teal.bright,
    borderColor: colors.teal.bright,
  },
  dayCellRamadan: {
    backgroundColor: `${colors.teal.bright}12`,
    borderColor: `${colors.teal.bright}30`,
  },
  dayCellPrimary: {
    fontFamily: fonts.arabic,
    fontSize: 15,
    fontWeight: 'bold',
    color: colors.text.primary,
    lineHeight: 20,
  },
  dayCellSecondary: {
    fontFamily: fonts.latin,
    fontSize: 9,
    color: colors.text.muted,
    lineHeight: 12,
  },
  eventDot: {
    position: 'absolute',
    bottom: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
  },

  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 12,
    marginHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontFamily: fonts.arabic,
    fontSize: 11,
    color: colors.text.muted,
    lineHeight: 16,
  },

  // ── Events View ─────────────────────────────────────────────────────────────
  eventsScroll:  { flex: 1, paddingHorizontal: 14 },
  eventsHeading: {
    fontFamily: fonts.arabic,
    fontSize: 16,
    color: colors.text.secondary,
    marginVertical: 14,
    textAlign: 'right',
  },
  eventCard: {
    backgroundColor: colors.bg.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  eventTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  eventIcon: { width: 28, alignItems: 'center', justifyContent: 'center' },
  eventInfo: { flex: 1 },
  eventNameAr: {
    fontFamily: fonts.arabic,
    fontSize: 16,
    color: colors.text.arabic,
    lineHeight: 26,
    textAlign: 'right',
  },
  eventNameFr: {
    fontFamily: fonts.latin,
    fontSize: 11,
    color: colors.text.muted,
    textAlign: 'right',
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  bellBtnOn: {
    backgroundColor: `${colors.teal.bright}15`,
    borderColor: `${colors.teal.bright}55`,
  },
  eventDates: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  eventDateItem: { flex: 1, minWidth: 100 },
  eventDateLabel: {
    fontFamily: fonts.arabic,
    fontSize: 10,
    color: colors.text.muted,
    lineHeight: 14,
  },
  eventDateVal: {
    fontFamily: fonts.arabic,
    fontSize: 12,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  daysChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: colors.bg.primary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  daysChipToday: {
    backgroundColor: colors.teal.bright,
    borderColor: colors.teal.bright,
  },
  daysChipSoon: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  daysChipText: {
    fontFamily: fonts.arabic,
    fontSize: 11,
    color: colors.text.muted,
    lineHeight: 16,
  },

  // ── Converter View ──────────────────────────────────────────────────────────
  convScroll: {
    flex: 1,
    paddingHorizontal: 14,
  },
  convCard: {
    backgroundColor: colors.bg.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 14,
  },
  convCardTitle: {
    fontFamily: fonts.arabic,
    fontSize: 15,
    color: colors.teal.bright,
    lineHeight: 24,
    marginBottom: 14,
    textAlign: 'right',
  },
  convRow: {
    flexDirection: 'row',
    gap: 8,
  },
  convInputWrap: {
    flex: 1,
    gap: 4,
  },
  convInputLabel: {
    fontFamily: fonts.arabic,
    fontSize: 11,
    color: colors.text.muted,
    textAlign: 'center',
    lineHeight: 16,
  },
  convInput: {
    backgroundColor: colors.bg.primary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text.primary,
    fontFamily: fonts.latin,
    fontSize: 16,
    textAlign: 'center',
    paddingVertical: 10,
  },
  convResult: {
    marginTop: 14,
    alignItems: 'center',
    gap: 4,
  },
  convArrow: {
    fontSize: 18,
    color: colors.teal.bright,
  },
  convResultText: {
    fontFamily: fonts.arabic,
    fontSize: 16,
    color: colors.text.arabic,
    textAlign: 'center',
    lineHeight: 26,
  },
});
