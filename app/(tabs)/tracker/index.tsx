import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { type AppColors } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { AppIcon, type IconName } from '@/components/ui/Icon';
import {
  PRAYERS,
  useTracker,
  type DayData,
  type MonthlyStats,
  type PrayerName,
  type PrayerStatus,
  type ReadingGoal,
} from '@/hooks/useTracker';

// ─── Constants ────────────────────────────────────────────────────────────────

const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: 'فجر', dhuhr: 'ظهر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء',
};

const PRAYER_FULL: Record<PrayerName, string> = {
  fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
};

function makeStatusColor(c: AppColors): Record<PrayerStatus, string> {
  return {
    on_time:      c.prayer.onTime,
    congregation: c.teal.bright,
    late:         c.prayer.late,
    missed:       c.prayer.missed,
  };
}

const STATUS_FILL: Record<PrayerStatus, boolean> = {
  on_time: true, congregation: true, late: true, missed: false,
};

// ─── Log Prayer Modal ─────────────────────────────────────────────────────────

interface LogOption { status: PrayerStatus; label: string; icon: IconName; }
const LOG_OPTIONS: LogOption[] = [
  { status: 'on_time',      label: 'في وقتها',  icon: 'check'        },
  { status: 'congregation', label: 'جماعة',      icon: 'congregation' },
  { status: 'late',         label: 'قضاء',       icon: 'clock'        },
  { status: 'missed',       label: 'فاتتني',     icon: 'close'        },
];

interface LogModalProps {
  prayer: PrayerName | null;
  onSelect: (prayer: PrayerName, status: PrayerStatus) => void;
  onClose: () => void;
  colors: AppColors;
  styles: ReturnType<typeof makeStyles>;
}

function LogModal({ prayer, onSelect, onClose, colors, styles }: LogModalProps) {
  const STATUS_COLOR = makeStatusColor(colors);
  return (
    <Modal
      visible={prayer !== null}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>
            {prayer ? PRAYER_FULL[prayer] : ''}
          </Text>
          <View style={styles.logOptions}>
            {LOG_OPTIONS.map((opt) => (
              <Pressable
                key={opt.status}
                style={[
                  styles.logOption,
                  { borderColor: STATUS_COLOR[opt.status] },
                ]}
                onPress={() => {
                  if (prayer) {
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    onSelect(prayer, opt.status);
                    onClose();
                  }
                }}
              >
                <AppIcon name={opt.icon} size={22} color={STATUS_COLOR[opt.status]} />
                <Text style={[styles.logOptionLabel, { color: STATUS_COLOR[opt.status] }]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

// ─── Prayer circle ────────────────────────────────────────────────────────────

interface PrayerCircleProps {
  name: PrayerName;
  status: PrayerStatus | undefined;
  onPress: () => void;
  colors: AppColors;
  styles: ReturnType<typeof makeStyles>;
}

const PrayerCircle = memo(function PrayerCircle({ name, status, onPress, colors, styles }: PrayerCircleProps) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSequence(
      withSpring(0.88, { damping: 8 }),
      withSpring(1,    { damping: 10 }),
    );
    onPress();
  };

  const STATUS_COLOR = makeStatusColor(colors);
  const fill    = status ? STATUS_FILL[status] : false;
  const c       = status ? STATUS_COLOR[status] : colors.prayer.future;

  return (
    <Pressable onPress={handlePress}>
      <Animated.View
        style={[
          styles.prayerCircle,
          fill
            ? { backgroundColor: c, borderColor: c }
            : { backgroundColor: 'transparent', borderColor: c },
          style,
        ]}
      >
        <Text style={[styles.prayerCircleName, { color: fill ? '#fff' : c }]}>
          {PRAYER_LABELS[name]}
        </Text>
      </Animated.View>
    </Pressable>
  );
});

// ─── Section 1: Today ─────────────────────────────────────────────────────────

interface TodaySectionProps {
  logs: Partial<Record<PrayerName, PrayerStatus>>;
  onTapPrayer: (name: PrayerName) => void;
  colors: AppColors;
  styles: ReturnType<typeof makeStyles>;
}

function TodaySection({ logs, onTapPrayer, colors, styles }: TodaySectionProps) {
  const logged = PRAYERS.filter((p) => logs[p]).length;
  const good   = PRAYERS.filter(
    (p) => logs[p] === 'on_time' || logs[p] === 'congregation',
  ).length;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>اليوم</Text>
      <View style={styles.circlesRow}>
        {PRAYERS.map((p) => (
          <PrayerCircle key={p} name={p} status={logs[p]} onPress={() => onTapPrayer(p)} colors={colors} styles={styles} />
        ))}
      </View>
      <Text style={styles.todaySummaryText}>
        صلّيت {good} من 5 اليوم
        {logged > good ? ` (${logged} مسجّلة)` : ''}
      </Text>
    </View>
  );
}

// ─── Section 2: Streak ───────────────────────────────────────────────────────

function StreakSection({ streak, longest, styles }: { streak: number; longest: number; styles: ReturnType<typeof makeStyles> }) {
  const c = useTheme();
  return (
    <View style={[styles.section, styles.sectionRow]}>
      <View style={styles.streakMain}>
        <AppIcon name="streak" size={32} color={c.gold} fill={`${c.gold}33`} />
        <View>
          <Text style={styles.streakNumber}>{streak}</Text>
          <Text style={styles.streakLabel}>أيام متتالية</Text>
        </View>
      </View>
      <View style={styles.streakRecord}>
        <Text style={styles.streakRecordNum}>{longest}</Text>
        <Text style={styles.streakRecordLabel}>الأعلى</Text>
      </View>
    </View>
  );
}

// ─── Section 3: Weekly grid ───────────────────────────────────────────────────

function GridCell({ status, colors, styles }: { status: PrayerStatus | undefined; colors: AppColors; styles: ReturnType<typeof makeStyles> }) {
  const STATUS_COLOR = makeStatusColor(colors);
  if (!status) {
    return <View style={[styles.gridCell, styles.gridCellEmpty]} />;
  }
  const fill = STATUS_FILL[status];
  const c    = STATUS_COLOR[status];
  return (
    <View
      style={[
        styles.gridCell,
        fill
          ? { backgroundColor: c, borderColor: c }
          : { backgroundColor: 'transparent', borderColor: c, borderWidth: 1.5 },
      ]}
    />
  );
}

function WeeklyGrid({ weeklyData, colors, styles }: { weeklyData: DayData[]; colors: AppColors; styles: ReturnType<typeof makeStyles> }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>الأسبوع</Text>
      <View style={styles.grid}>
        {/* Header row */}
        <View style={styles.gridRow}>
          <View style={styles.gridRowLabel} />
          {weeklyData.map((day, i) => (
            <Text
              key={i}
              style={[
                styles.gridDayLabel,
                day.date === new Date().toISOString().split('T')[0] && styles.gridDayLabelToday,
              ]}
            >
              {day.dayLabel}
            </Text>
          ))}
        </View>
        {/* Prayer rows */}
        {PRAYERS.map((prayer) => (
          <View key={prayer} style={styles.gridRow}>
            <Text style={styles.gridPrayerLabel}>{PRAYER_LABELS[prayer]}</Text>
            {weeklyData.map((day, i) => (
              <GridCell key={i} status={day.logs[prayer]} colors={colors} styles={styles} />
            ))}
          </View>
        ))}
      </View>
      {/* Legend */}
      <View style={styles.legend}>
        {[
          { color: colors.prayer.onTime, label: 'في الوقت' },
          { color: colors.teal.bright,   label: 'جماعة' },
          { color: colors.prayer.late,   label: 'قضاء' },
          { color: colors.prayer.missed, label: 'فاتت' },
        ].map(({ color, label }) => (
          <View key={label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: color }]} />
            <Text style={styles.legendLabel}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Section 4: Stats row ─────────────────────────────────────────────────────

function StatsRow({ stats, styles }: { stats: MonthlyStats; styles: ReturnType<typeof makeStyles> }) {
  const theme = useTheme();
  const cards: { value: string; label: string; icon: IconName }[] = [
    { value: `${stats.onTimePercent}%`,        label: 'في الوقت هذا الشهر', icon: 'trending'     },
    { value: String(stats.congregationCount),  label: 'صلاة جماعة',          icon: 'congregation' },
    { value: String(stats.totalLogged),        label: 'إجمالي مسجّل',         icon: 'tracker'      },
  ];

  return (
    <View style={styles.sectionNoCard}>
      <Text style={styles.sectionTitle}>إحصائيات</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
        {cards.map((card) => (
          <View key={card.label} style={styles.statCard}>
            <View style={styles.statIconWrap}>
              <AppIcon name={card.icon} size={20} color={theme.teal.bright} />
            </View>
            <Text style={styles.statValue}>{card.value}</Text>
            <Text style={styles.statLabel}>{card.label}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

// ─── Section 5: Quran goal ────────────────────────────────────────────────────

const GOAL_R  = 46;
const GOAL_SZ = (GOAL_R + 10) * 2;
const GOAL_C  = 2 * Math.PI * GOAL_R;

interface QuranGoalProps {
  goal: ReadingGoal | null;
  onSetGoal: (n: number) => void;
  onAddPages: (n: number) => void;
  colors: AppColors;
  styles: ReturnType<typeof makeStyles>;
}

function QuranGoalCard({ goal, onSetGoal, onAddPages, colors, styles }: QuranGoalProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [inputVal, setInputVal]   = useState('');
  const [addVal,   setAddVal]     = useState('');

  const progress = goal
    ? Math.min(goal.pagesReadToday / goal.dailyTarget, 1)
    : 0;
  const offset = GOAL_C * (1 - progress);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>هدف القرآن اليومي</Text>
      {goal ? (
        <Pressable style={styles.goalRow} onPress={() => setModalVisible(true)}>
          <View style={styles.goalRing}>
            <Svg width={GOAL_SZ} height={GOAL_SZ}>
              <Circle cx={GOAL_SZ / 2} cy={GOAL_SZ / 2} r={GOAL_R}
                stroke={`${colors.teal.bright}22`} strokeWidth={7} fill="none" />
              <Circle cx={GOAL_SZ / 2} cy={GOAL_SZ / 2} r={GOAL_R}
                stroke={colors.teal.bright} strokeWidth={7} fill="none"
                strokeDasharray={GOAL_C} strokeDashoffset={offset}
                strokeLinecap="round" rotation={-90}
                originX={GOAL_SZ / 2} originY={GOAL_SZ / 2} />
            </Svg>
            <View style={styles.goalRingCenter}>
              <Text style={styles.goalPages}>{goal.pagesReadToday}</Text>
              <Text style={styles.goalTarget}>/{goal.dailyTarget}</Text>
            </View>
          </View>
          <View style={styles.goalInfo}>
            <View style={styles.goalStreakRow}>
              <AppIcon name="bookmark" size={15} color={colors.gold} />
              <Text style={styles.goalStreakNum}>{goal.streak} يوم</Text>
            </View>
            <Text style={styles.goalStreakLabel}>قراءة متواصلة</Text>
            <Pressable
              style={styles.addPagesBtn}
              onPress={(e) => { e.stopPropagation(); setModalVisible(true); }}
            >
              <Text style={styles.addPagesBtnText}>+ أضف صفحات</Text>
            </Pressable>
          </View>
        </Pressable>
      ) : (
        <Pressable style={styles.setGoalBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.setGoalBtnText}>اضبط هدفك اليومي</Text>
        </Pressable>
      )}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalVisible(false)}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>هدف القرآن</Text>

            {/* Add pages */}
            <Text style={styles.goalModalLabel}>أضف صفحات اليوم</Text>
            <View style={styles.goalInputRow}>
              <TextInput
                style={styles.goalInput}
                value={addVal}
                onChangeText={setAddVal}
                keyboardType="numeric"
                placeholder="عدد الصفحات"
                placeholderTextColor={colors.text.muted}
              />
              <Pressable
                style={styles.goalConfirmBtn}
                onPress={() => {
                  const n = parseInt(addVal, 10);
                  if (n > 0) { onAddPages(n); setAddVal(''); setModalVisible(false); }
                }}
              >
                <Text style={styles.goalConfirmText}>أضف</Text>
              </Pressable>
            </View>

            {/* Set goal */}
            <Text style={[styles.goalModalLabel, { marginTop: 16 }]}>الهدف اليومي (صفحات)</Text>
            <View style={styles.goalInputRow}>
              <TextInput
                style={styles.goalInput}
                value={inputVal}
                onChangeText={setInputVal}
                keyboardType="numeric"
                placeholder={goal ? String(goal.dailyTarget) : 'مثلاً: 5'}
                placeholderTextColor={colors.text.muted}
              />
              <Pressable
                style={styles.goalConfirmBtn}
                onPress={() => {
                  const n = parseInt(inputVal, 10);
                  if (n > 0) { onSetGoal(n); setInputVal(''); setModalVisible(false); }
                }}
              >
                <Text style={styles.goalConfirmText}>احفظ</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

// ─── Section 6: Fasting ───────────────────────────────────────────────────────

interface FastingProps {
  fastingToday: boolean;
  fastingMonth: Record<string, boolean>;
  onToggle: () => void;
  colors: AppColors;
  styles: ReturnType<typeof makeStyles>;
}

function FastingSection({ fastingToday, fastingMonth, onToggle, colors, styles }: FastingProps) {
  const now         = new Date();
  const year        = now.getFullYear();
  const monthPad    = String(now.getMonth() + 1).padStart(2, '0');
  const daysInMonth = new Date(year, now.getMonth() + 1, 0).getDate();
  const todayStr    = now.toISOString().split('T')[0]!;
  const monthName   = now.toLocaleDateString('ar-DZ', { month: 'long' });

  const fastingStreak = (() => {
    let s = 0;
    const today = new Date();
    for (let i = 1; i < 30; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dStr = d.toISOString().split('T')[0]!;
      if (fastingMonth[dStr]) s++;
      else break;
    }
    return s;
  })();

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>الصيام</Text>

      {/* Today toggle */}
      <Pressable
        style={[styles.fastToggle, fastingToday && styles.fastToggleActive]}
        onPress={onToggle}
      >
        <AppIcon name={fastingToday ? 'moon' : 'sun'} size={24} color={fastingToday ? colors.teal.bright : colors.text.secondary} />

        <View style={styles.fastToggleText}>
          <Text style={[styles.fastToggleTitle, fastingToday && { color: colors.teal.bright }]}>
            {fastingToday ? 'أنت صائم اليوم' : 'هل صمت اليوم؟'}
          </Text>
          {fastingStreak > 0 && (
            <Text style={styles.fastStreak}>{fastingStreak} أيام متتالية</Text>
          )}
        </View>
        <View style={[styles.fastToggleSwitch, fastingToday && styles.fastToggleSwitchOn]}>
          <View style={[styles.fastToggleKnob, fastingToday && styles.fastToggleKnobOn]} />
        </View>
      </Pressable>

      {/* Month calendar */}
      <Text style={styles.fastMonthLabel}>{monthName}</Text>
      <View style={styles.fastCalendar}>
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day   = i + 1;
          const dStr  = `${year}-${monthPad}-${String(day).padStart(2, '0')}`;
          const fasted = fastingMonth[dStr];
          const isToday = dStr === todayStr;
          const isFuture = new Date(dStr) > now;
          return (
            <View
              key={day}
              style={[
                styles.fastDay,
                fasted && styles.fastDayFasted,
                isToday && styles.fastDayToday,
                isFuture && styles.fastDayFuture,
              ]}
            >
              <Text
                style={[
                  styles.fastDayNum,
                  fasted && styles.fastDayNumFasted,
                  isFuture && styles.fastDayNumFuture,
                ]}
              >
                {day}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── Section 7: Motivational card ────────────────────────────────────────────

function MotivationalCard({ logs, colors, styles }: { logs: Partial<Record<PrayerName, PrayerStatus>>; colors: AppColors; styles: ReturnType<typeof makeStyles> }) {
  const good = PRAYERS.filter(
    (p) => logs[p] === 'on_time' || logs[p] === 'congregation',
  ).length;

  let icon: IconName;
  let msg: string;
  let accentColor: string;

  if (good === 5) {
    icon = 'star';     msg = 'ماشاء الله — صلّيت الكل اليوم!'; accentColor = colors.prayer.onTime;
  } else if (good >= 3) {
    icon = 'trending'; msg = `${5 - good} صلوات باقيين — واصل يا خوي`; accentColor = colors.prayer.late;
  } else if (good === 0) {
    icon = 'sunrise';  msg = 'الفجر بوابة النجاح — ابدأ اليوم'; accentColor = colors.teal.bright;
  } else {
    icon = 'sparkle';  msg = `${good} من 5 — أحسن من إيمس`; accentColor = colors.teal.bright;
  }

  return (
    <View style={[styles.motivCard, { borderColor: accentColor }]}>
      <AppIcon name={icon} size={24} color={accentColor} />
      <Text style={[styles.motivMsg, { color: accentColor }]}>{msg}</Text>
    </View>
  );
}

// ─── Section 8: Daily habits ──────────────────────────────────────────────────

const DAILY_HABITS: { id: string; label: string; icon: IconName }[] = [
  { id: 'duha',     label: 'صلاة الضحى',    icon: 'sunrise' },
  { id: 'morning',  label: 'أذكار الصباح',   icon: 'sun'     },
  { id: 'evening',  label: 'أذكار المساء',   icon: 'sunset'  },
  { id: 'quran',    label: 'قراءة القرآن',   icon: 'reading' },
  { id: 'tasbih',   label: 'تسبيح / استغفار', icon: 'adhkar'  },
];

function DailyHabitsSection({ styles }: { styles: ReturnType<typeof makeStyles> }) {
  const c = useTheme();
  const todayKey = `habits_${new Date().toISOString().split('T')[0]}`;
  const [done, setDone] = useState<Record<string, boolean>>({});
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    void AsyncStorage.getItem(todayKey).then((val) => {
      if (val) setDone(JSON.parse(val) as Record<string, boolean>);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = useCallback(async (id: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = { ...done, [id]: !done[id] };
    setDone(next);
    await AsyncStorage.setItem(todayKey, JSON.stringify(next));
  }, [done, todayKey]);

  const doneCount = DAILY_HABITS.filter((h) => done[h.id]).length;

  return (
    <View style={styles.section}>
      <View style={styles.habitsHeader}>
        <Text style={styles.sectionTitle}>عادات اليوم</Text>
        <Text style={styles.habitsDoneCount}>{doneCount}/{DAILY_HABITS.length}</Text>
      </View>
      {DAILY_HABITS.map((h) => (
        <Pressable key={h.id} style={styles.habitRow} onPress={() => void toggle(h.id)}>
          <View style={styles.habitIcon}>
            <AppIcon name={h.icon} size={20} color={done[h.id] ? c.text.muted : c.text.secondary} />
          </View>
          <Text style={[styles.habitLabel, done[h.id] && styles.habitLabelDone]}>
            {h.label}
          </Text>
          <View style={[styles.habitCheck, done[h.id] && styles.habitCheckDone]}>
            {done[h.id] && <AppIcon name="check" size={13} color="#fff" strokeWidth={3} />}
          </View>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TrackerScreen() {
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  // Pass userId here once Clerk auth is wired: useTracker(convexUserId)
  const tracker = useTracker();
  const [logPrayer, setLogPrayer] = useState<PrayerName | null>(null);

  const handleTapPrayer = useCallback((name: PrayerName) => {
    void Haptics.selectionAsync();
    setLogPrayer(name);
  }, []);

  const handleLogSelect = useCallback(
    async (prayer: PrayerName, status: PrayerStatus) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await tracker.logPrayer(prayer, status);
    },
    [tracker],
  );

  if (tracker.loading) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.loadingCenter}>
          <ActivityIndicator size="large" color={colors.teal.bright} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>المتابعة</Text>
        <Text style={styles.headerDate}>
          {new Date().toLocaleDateString('ar-DZ', { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <TodaySection
          logs={tracker.todayLogs}
          onTapPrayer={handleTapPrayer}
          colors={colors}
          styles={styles}
        />
        <MotivationalCard logs={tracker.todayLogs} colors={colors} styles={styles} />
        <StreakSection
          streak={tracker.streak}
          longest={tracker.longestStreak}
          styles={styles}
        />
        {tracker.weeklyData.length > 0 && (
          <WeeklyGrid weeklyData={tracker.weeklyData} colors={colors} styles={styles} />
        )}
        <StatsRow stats={tracker.monthlyStats} styles={styles} />
        <QuranGoalCard
          goal={tracker.readingGoal}
          onSetGoal={(n) => void tracker.updateGoal(n)}
          onAddPages={(n) => void tracker.addPages(n)}
          colors={colors}
          styles={styles}
        />
        <DailyHabitsSection styles={styles} />
        <FastingSection
          fastingToday={tracker.fastingToday}
          fastingMonth={tracker.fastingMonth}
          onToggle={() => void tracker.toggleFasting()}
          colors={colors}
          styles={styles}
        />
        <View style={styles.bottomPad} />
      </ScrollView>

      <LogModal
        prayer={logPrayer}
        onSelect={(p, s) => void handleLogSelect(p, s)}
        onClose={() => setLogPrayer(null)}
        colors={colors}
        styles={styles}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: AppColors) { return StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.bg.primary,
  },
  loadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerTitle: {
    color: c.text.primary,
    fontFamily: 'Amiri',
    fontSize: 26,
    fontWeight: 'bold',
  },
  headerDate: {
    color: c.text.muted,
    fontFamily: 'Amiri',
    fontSize: 13,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  bottomPad: { height: 24 },

  // Shared section wrapper
  section: {
    backgroundColor: c.bg.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
    marginBottom: 12,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionNoCard: { marginBottom: 12 },
  sectionTitle: {
    color: c.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 13,
    marginBottom: 12,
    textAlign: 'right',
  },

  // Prayer circles
  circlesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  prayerCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerCircleName: {
    fontFamily: 'Amiri',
    fontSize: 13,
    fontWeight: 'bold',
  },
  todaySummaryText: {
    color: c.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 14,
    textAlign: 'center',
  },

  // Streak
  streakMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  streakFlame: { fontSize: 36 },
  streakNumber: {
    color: c.text.primary,
    fontFamily: 'Inter',
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 36,
  },
  streakLabel: {
    color: c.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 13,
  },
  streakRecord: { alignItems: 'center' },
  streakRecordNum: {
    color: c.gold,
    fontFamily: 'Inter',
    fontSize: 22,
    fontWeight: 'bold',
  },
  streakRecordLabel: {
    color: c.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
  },

  // Weekly grid
  grid: { gap: 4 },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  gridRowLabel: { width: 28 },
  gridPrayerLabel: {
    width: 28,
    color: c.text.muted,
    fontFamily: 'Amiri',
    fontSize: 11,
    textAlign: 'right',
  },
  gridDayLabel: {
    flex: 1,
    color: c.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
    textAlign: 'center',
  },
  gridDayLabelToday: {
    color: c.teal.bright,
    fontWeight: 'bold',
  },
  gridCell: {
    flex: 1,
    height: 28,
    borderRadius: 5,
  },
  gridCellEmpty: {
    backgroundColor: c.bg.primary,
    borderWidth: 1,
    borderColor: `${c.text.muted}33`,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    color: c.text.muted,
    fontFamily: 'Amiri',
    fontSize: 10,
  },

  // Stats
  statsScroll: {
    gap: 10,
    paddingBottom: 4,
  },
  statCard: {
    backgroundColor: c.bg.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
    alignItems: 'center',
    width: 130,
  },
  statIconWrap: { marginBottom: 6, alignItems: 'center' },
  statValue: {
    color: c.teal.bright,
    fontFamily: 'Inter',
    fontSize: 22,
    fontWeight: 'bold',
  },
  statLabel: {
    color: c.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },

  // Quran goal
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  goalRing: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalRingCenter: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  goalPages: {
    color: c.teal.bright,
    fontFamily: 'Inter',
    fontSize: 20,
    fontWeight: 'bold',
  },
  goalTarget: {
    color: c.text.muted,
    fontFamily: 'Inter',
    fontSize: 13,
  },
  goalInfo: { flex: 1, gap: 4 },
  goalStreakRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  goalStreakNum: {
    color: c.text.primary,
    fontFamily: 'Amiri',
    fontSize: 16,
  },
  goalStreakLabel: {
    color: c.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
  },
  addPagesBtn: {
    marginTop: 8,
    backgroundColor: `${c.teal.bright}18`,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  addPagesBtnText: {
    color: c.teal.bright,
    fontFamily: 'Amiri',
    fontSize: 13,
  },
  setGoalBtn: {
    backgroundColor: `${c.teal.bright}18`,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  setGoalBtnText: {
    color: c.teal.bright,
    fontFamily: 'Amiri',
    fontSize: 16,
  },
  goalModalLabel: {
    color: c.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 14,
    textAlign: 'right',
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  goalInputRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
  },
  goalInput: {
    flex: 1,
    backgroundColor: c.bg.input,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    color: c.text.primary,
    fontFamily: 'Inter',
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    textAlign: 'center',
  },
  goalConfirmBtn: {
    backgroundColor: c.teal.DEFAULT,
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  goalConfirmText: {
    color: c.teal.bright,
    fontFamily: 'Amiri',
    fontSize: 15,
    fontWeight: 'bold',
  },

  // Fasting
  fastToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.bg.primary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  fastToggleActive: {
    borderColor: `${c.teal.bright}55`,
    backgroundColor: `${c.teal.bright}0A`,
  },
  fastToggleIcon: { fontSize: 24 },
  fastToggleText: { flex: 1 },
  fastToggleTitle: {
    color: c.text.primary,
    fontFamily: 'Amiri',
    fontSize: 16,
  },
  fastStreak: {
    color: c.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
    marginTop: 2,
  },
  fastToggleSwitch: {
    width: 46,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.bg.cardHover,
    padding: 3,
    justifyContent: 'center',
  },
  fastToggleSwitchOn: {
    backgroundColor: c.teal.DEFAULT,
  },
  fastToggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.text.muted,
  },
  fastToggleKnobOn: {
    backgroundColor: c.teal.bright,
    alignSelf: 'flex-end',
  },
  fastMonthLabel: {
    color: c.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 10,
  },
  fastCalendar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'flex-start',
  },
  fastDay: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${c.text.muted}22`,
  },
  fastDayFasted: {
    backgroundColor: `${c.teal.bright}20`,
    borderColor: c.teal.bright,
  },
  fastDayToday: {
    borderColor: c.gold,
    borderWidth: 2,
  },
  fastDayFuture: {
    opacity: 0.3,
  },
  fastDayNum: {
    color: c.text.secondary,
    fontFamily: 'Inter',
    fontSize: 11,
  },
  fastDayNumFasted: {
    color: c.teal.bright,
    fontWeight: 'bold',
  },
  fastDayNumFuture: {
    color: c.text.muted,
  },

  // Motivational card
  motivCard: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: c.bg.card,
    borderRadius:    14,
    borderWidth:     1.5,
    padding:         14,
    marginBottom:    12,
    gap:             10,
  },
  motivIcon: { fontSize: 24 },
  motivMsg: {
    flex:       1,
    fontFamily: 'Amiri',
    fontSize:   16,
    textAlign:  'right',
    lineHeight: 26,
  },

  // Daily habits
  habitsHeader: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginBottom:   12,
  },
  habitsDoneCount: {
    color:      c.teal.bright,
    fontFamily: 'Inter',
    fontSize:   13,
    fontWeight: 'bold',
  },
  habitRow: {
    flexDirection:   'row',
    alignItems:      'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: `${c.border}88`,
    gap: 10,
  },
  habitIcon: { width: 28, alignItems: 'center' },
  habitLabel: {
    flex:       1,
    color:      c.text.secondary,
    fontFamily: 'Amiri',
    fontSize:   15,
    textAlign:  'right',
    lineHeight: 24,
  },
  habitLabelDone: {
    color:              c.text.muted,
    textDecorationLine: 'line-through',
  },
  habitCheck: {
    width:           24,
    height:          24,
    borderRadius:    12,
    borderWidth:     1.5,
    borderColor:     c.border,
    alignItems:      'center',
    justifyContent:  'center',
  },
  habitCheckDone: {
    backgroundColor: c.teal.bright,
    borderColor:     c.teal.bright,
  },
  habitCheckMark: {
    color:      '#fff',
    fontSize:   13,
    fontWeight: 'bold',
  },

  // Log modal / bottom sheet
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: c.bg.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: 36,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: c.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetTitle: {
    color: c.text.arabic,
    fontFamily: 'Amiri',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  logOptions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
  },
  logOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 6,
  },
  logOptionIcon: { fontSize: 22 },
  logOptionLabel: {
    fontFamily: 'Amiri',
    fontSize: 13,
    fontWeight: 'bold',
  },
}); }
