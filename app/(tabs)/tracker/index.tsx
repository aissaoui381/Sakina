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
import { memo, useCallback, useState } from 'react';

import { colors } from '@/constants/colors';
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

const STATUS_COLOR: Record<PrayerStatus, string> = {
  on_time:     colors.prayer.onTime,
  congregation: colors.teal.bright,
  late:        colors.prayer.late,
  missed:      colors.prayer.missed,
};

const STATUS_FILL: Record<PrayerStatus, boolean> = {
  on_time: true, congregation: true, late: true, missed: false,
};

// ─── Log Prayer Modal ─────────────────────────────────────────────────────────

interface LogOption { status: PrayerStatus; label: string; icon: string; }
const LOG_OPTIONS: LogOption[] = [
  { status: 'on_time',      label: 'في وقتها',  icon: '✓'  },
  { status: 'congregation', label: 'جماعة',      icon: '🕌' },
  { status: 'late',         label: 'قضاء',       icon: '⏱' },
  { status: 'missed',       label: 'فاتتني',     icon: '✗'  },
];

interface LogModalProps {
  prayer: PrayerName | null;
  onSelect: (prayer: PrayerName, status: PrayerStatus) => void;
  onClose: () => void;
}

function LogModal({ prayer, onSelect, onClose }: LogModalProps) {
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
                <Text style={styles.logOptionIcon}>{opt.icon}</Text>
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
}

const PrayerCircle = memo(function PrayerCircle({ name, status, onPress }: PrayerCircleProps) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSequence(
      withSpring(0.88, { damping: 8 }),
      withSpring(1,    { damping: 10 }),
    );
    onPress();
  };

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
}

function TodaySection({ logs, onTapPrayer }: TodaySectionProps) {
  const logged = PRAYERS.filter((p) => logs[p]).length;
  const good   = PRAYERS.filter(
    (p) => logs[p] === 'on_time' || logs[p] === 'congregation',
  ).length;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>اليوم</Text>
      <View style={styles.circlesRow}>
        {PRAYERS.map((p) => (
          <PrayerCircle key={p} name={p} status={logs[p]} onPress={() => onTapPrayer(p)} />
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

function StreakSection({ streak, longest }: { streak: number; longest: number }) {
  return (
    <View style={[styles.section, styles.sectionRow]}>
      <View style={styles.streakMain}>
        <Text style={styles.streakFlame}>🔥</Text>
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

function GridCell({ status }: { status: PrayerStatus | undefined }) {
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

function WeeklyGrid({ weeklyData }: { weeklyData: DayData[] }) {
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
              <GridCell key={i} status={day.logs[prayer]} />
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

function StatsRow({ stats }: { stats: MonthlyStats }) {
  const cards = [
    { value: `${stats.onTimePercent}%`, label: 'في الوقت هذا الشهر', icon: '📈' },
    { value: String(stats.congregationCount), label: 'صلاة جماعة',     icon: '🕌' },
    { value: String(stats.totalLogged),       label: 'إجمالي مسجّل',    icon: '📊' },
  ];

  return (
    <View style={styles.sectionNoCard}>
      <Text style={styles.sectionTitle}>إحصائيات</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
        {cards.map((c) => (
          <View key={c.label} style={styles.statCard}>
            <Text style={styles.statIcon}>{c.icon}</Text>
            <Text style={styles.statValue}>{c.value}</Text>
            <Text style={styles.statLabel}>{c.label}</Text>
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
}

function QuranGoalCard({ goal, onSetGoal, onAddPages }: QuranGoalProps) {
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
            <Text style={styles.goalStreakNum}>🔖 {goal.streak} يوم</Text>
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
}

function FastingSection({ fastingToday, fastingMonth, onToggle }: FastingProps) {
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
        <Text style={styles.fastToggleIcon}>{fastingToday ? '🌙' : '☀️'}</Text>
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

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TrackerScreen() {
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
        />
        <StreakSection
          streak={tracker.streak}
          longest={tracker.longestStreak}
        />
        {tracker.weeklyData.length > 0 && (
          <WeeklyGrid weeklyData={tracker.weeklyData} />
        )}
        <StatsRow stats={tracker.monthlyStats} />
        <QuranGoalCard
          goal={tracker.readingGoal}
          onSetGoal={(n) => void tracker.updateGoal(n)}
          onAddPages={(n) => void tracker.addPages(n)}
        />
        <FastingSection
          fastingToday={tracker.fastingToday}
          fastingMonth={tracker.fastingMonth}
          onToggle={() => void tracker.toggleFasting()}
        />
        <View style={styles.bottomPad} />
      </ScrollView>

      <LogModal
        prayer={logPrayer}
        onSelect={(p, s) => void handleLogSelect(p, s)}
        onClose={() => setLogPrayer(null)}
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
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 26,
    fontWeight: 'bold',
  },
  headerDate: {
    color: colors.text.muted,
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
    backgroundColor: colors.bg.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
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
    color: colors.text.secondary,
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
    color: colors.text.secondary,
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
    color: colors.text.primary,
    fontFamily: 'Inter',
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 36,
  },
  streakLabel: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 13,
  },
  streakRecord: { alignItems: 'center' },
  streakRecordNum: {
    color: colors.gold,
    fontFamily: 'Inter',
    fontSize: 22,
    fontWeight: 'bold',
  },
  streakRecordLabel: {
    color: colors.text.muted,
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
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 11,
    textAlign: 'right',
  },
  gridDayLabel: {
    flex: 1,
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
    textAlign: 'center',
  },
  gridDayLabelToday: {
    color: colors.teal.bright,
    fontWeight: 'bold',
  },
  gridCell: {
    flex: 1,
    height: 28,
    borderRadius: 5,
  },
  gridCellEmpty: {
    backgroundColor: colors.bg.primary,
    borderWidth: 1,
    borderColor: `${colors.text.muted}33`,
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
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 10,
  },

  // Stats
  statsScroll: {
    gap: 10,
    paddingBottom: 4,
  },
  statCard: {
    backgroundColor: colors.bg.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    alignItems: 'center',
    width: 130,
  },
  statIcon: { fontSize: 24, marginBottom: 6 },
  statValue: {
    color: colors.teal.bright,
    fontFamily: 'Inter',
    fontSize: 22,
    fontWeight: 'bold',
  },
  statLabel: {
    color: colors.text.muted,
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
    color: colors.teal.bright,
    fontFamily: 'Inter',
    fontSize: 20,
    fontWeight: 'bold',
  },
  goalTarget: {
    color: colors.text.muted,
    fontFamily: 'Inter',
    fontSize: 13,
  },
  goalInfo: { flex: 1, gap: 4 },
  goalStreakNum: {
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 16,
  },
  goalStreakLabel: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
  },
  addPagesBtn: {
    marginTop: 8,
    backgroundColor: `${colors.teal.bright}18`,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  addPagesBtnText: {
    color: colors.teal.bright,
    fontFamily: 'Amiri',
    fontSize: 13,
  },
  setGoalBtn: {
    backgroundColor: `${colors.teal.bright}18`,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  setGoalBtnText: {
    color: colors.teal.bright,
    fontFamily: 'Amiri',
    fontSize: 16,
  },
  goalModalLabel: {
    color: colors.text.secondary,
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
    backgroundColor: colors.bg.input,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text.primary,
    fontFamily: 'Inter',
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    textAlign: 'center',
  },
  goalConfirmBtn: {
    backgroundColor: colors.teal.DEFAULT,
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  goalConfirmText: {
    color: colors.teal.bright,
    fontFamily: 'Amiri',
    fontSize: 15,
    fontWeight: 'bold',
  },

  // Fasting
  fastToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.primary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  fastToggleActive: {
    borderColor: `${colors.teal.bright}55`,
    backgroundColor: `${colors.teal.bright}0A`,
  },
  fastToggleIcon: { fontSize: 24 },
  fastToggleText: { flex: 1 },
  fastToggleTitle: {
    color: colors.text.primary,
    fontFamily: 'Amiri',
    fontSize: 16,
  },
  fastStreak: {
    color: colors.text.muted,
    fontFamily: 'Amiri',
    fontSize: 12,
    marginTop: 2,
  },
  fastToggleSwitch: {
    width: 46,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.bg.cardHover,
    padding: 3,
    justifyContent: 'center',
  },
  fastToggleSwitchOn: {
    backgroundColor: colors.teal.DEFAULT,
  },
  fastToggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.text.muted,
  },
  fastToggleKnobOn: {
    backgroundColor: colors.teal.bright,
    alignSelf: 'flex-end',
  },
  fastMonthLabel: {
    color: colors.text.secondary,
    fontFamily: 'Amiri',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 10,
  },
  fastCalendar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    justifyContent: 'flex-start',
  },
  fastDay: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${colors.text.muted}33`,
  },
  fastDayFasted: {
    backgroundColor: `${colors.teal.bright}20`,
    borderColor: colors.teal.bright,
  },
  fastDayToday: {
    borderColor: colors.gold,
    borderWidth: 2,
  },
  fastDayFuture: {
    opacity: 0.3,
  },
  fastDayNum: {
    color: colors.text.secondary,
    fontFamily: 'Inter',
    fontSize: 11,
  },
  fastDayNumFasted: {
    color: colors.teal.bright,
    fontWeight: 'bold',
  },
  fastDayNumFuture: {
    color: colors.text.muted,
  },

  // Log modal / bottom sheet
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bg.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: 36,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetTitle: {
    color: colors.text.arabic,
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
});
