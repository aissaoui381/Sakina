import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { getVerseOfTheDay } from '@/constants/dailyVerses';
import { getHijriDate } from '@/lib/hijriDate';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { useAppStore } from '@/stores/useAppStore';
import type { PrayerName } from '@/lib/prayerTimes';
import { PrayerHeroCard } from '@/components/PrayerHeroCard';
import { MiniQiblaCard } from '@/components/MiniQiblaCard';
import { NextEventCard } from '@/components/NextEventCard';

// ─── Constants ────────────────────────────────────────────────────────────────

const PRAYERS_DISPLAY: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const PRAYER_NAME_AR: Record<PrayerName, string> = {
  fajr:    'الفجر',
  sunrise: 'الشروق',
  dhuhr:   'الظهر',
  asr:     'العصر',
  maghrib: 'المغرب',
  isha:    'العشاء',
};

type LogStatus = 'on_time' | 'late' | 'congregation' | null;
type PrayerLogs = Record<PrayerName, LogStatus>;

const PRAYER_LOG_KEY_PREFIX = 'prayer_log_';

function todayKey() {
  return `${PRAYER_LOG_KEY_PREFIX}${new Date().toISOString().split('T')[0]}`;
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets       = useSafeAreaInsets();
  const { t }        = useTranslation();
  const onboarding   = useAppStore((s) => s.onboarding);
  const language     = useAppStore((s) => s.language);
  const isFr         = language === 'fr';

  const { today, nextPrayer, countdown, currentPrayer, formatTime, loading } =
    usePrayerTimes();

  const hijri       = useMemo(() => getHijriDate(), []);
  const verse       = useMemo(() => getVerseOfTheDay(), []);
  const city        = onboarding.city ?? '';

  const [logs, setLogs]           = useState<PrayerLogs>({
    fajr: null, sunrise: null, dhuhr: null, asr: null, maghrib: null, isha: null,
  });
  const [logTarget, setLogTarget]     = useState<PrayerName | null>(null);
  const [athanOn, setAthanOn]         = useState(true);

  // Load today's logs from AsyncStorage
  useEffect(() => {
    void AsyncStorage.getItem(todayKey()).then((raw) => {
      if (raw) setLogs(JSON.parse(raw) as PrayerLogs);
    });
  }, []);

  const saveLog = useCallback(async (prayer: PrayerName, status: LogStatus) => {
    const next = { ...logs, [prayer]: status };
    setLogs(next);
    await AsyncStorage.setItem(todayKey(), JSON.stringify(next));
    if (status !== null) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [logs]);

  const loggedCount = PRAYERS_DISPLAY.filter((p) => logs[p] !== null).length;

  // Pull-to-refresh — reloads today's logs (prayer times recompute on their own)
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const raw = await AsyncStorage.getItem(todayKey());
      setLogs(raw ? (JSON.parse(raw) as PrayerLogs) : {
        fajr: null, sunrise: null, dhuhr: null, asr: null, maghrib: null, isha: null,
      });
    } finally {
      setTimeout(() => setRefreshing(false), 500);
    }
  }, []);


  // ── Progress through current prayer period (0..1) for the hero ring ─────────
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!today || !nextPrayer) return;

    const now    = new Date();
    const allPrayers: { name: PrayerName; time: Date }[] = [
      { name: 'fajr',    time: today.fajr },
      { name: 'dhuhr',   time: today.dhuhr },
      { name: 'asr',     time: today.asr },
      { name: 'maghrib', time: today.maghrib },
      { name: 'isha',    time: today.isha },
    ];

    const currentIdx = allPrayers.findIndex((p) => p.name === currentPrayer);
    const start = currentIdx >= 0 ? allPrayers[currentIdx].time : allPrayers[0].time;
    const end   = nextPrayer.time;

    const total   = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();
    const ratio   = total > 0 ? Math.min(Math.max(elapsed / total, 0), 1) : 0;

    setProgress(ratio);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextPrayer?.name, currentPrayer, countdown]);

  // ── Gregorian date string ───────────────────────────────────────────────────
  const gregFormatted = useMemo(() => {
    const now = new Date();
    return now.toLocaleDateString(isFr ? 'fr-FR' : 'ar-DZ', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }, [isFr]);

  // Time-aware greeting (recomputed on each render; cheap)
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return t('home.greetingMorning');
    if (h < 18) return t('home.greetingAfternoon');
    return t('home.greetingEvening');
  }, [t]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg.primary }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.teal.bright}
            colors={[colors.teal.bright]}
            progressBackgroundColor={colors.bg.card}
          />
        }
      >
        <TopBar
          greeting={greeting}
          city={city}
          hijriFormatted={isFr ? hijri.formattedFr : hijri.formatted}
          gregFormatted={gregFormatted}
          insetTop={insets.top}
        />

        <Reanimated.View entering={FadeInDown.duration(450).springify().damping(18)}>
          <PrayerHeroCard
            prayerName={nextPrayer ? t(`prayer.${nextPrayer.name}`) : '—'}
            nextLabel={t('home.nextPrayer')}
            countdown={countdown}
            timeLabel={nextPrayer ? formatTime(nextPrayer.time) : '--:--'}
            progress={progress}
            athanOn={athanOn}
            athanLabel={athanOn ? t('home.athanOn') : t('home.athanOff')}
            onToggleAthan={() => setAthanOn((v) => !v)}
            loading={loading}
          />
        </Reanimated.View>

        {today && (
          <Reanimated.View entering={FadeInDown.delay(80).duration(450).springify().damping(18)}>
            <PrayerTimesRow
              today={today}
              currentPrayer={currentPrayer}
              logs={logs}
              formatTime={formatTime}
              onLogPress={(p) => setLogTarget(p)}
            />
          </Reanimated.View>
        )}

        <Reanimated.View entering={FadeInDown.delay(150).duration(450).springify().damping(18)}>
          <MiniQiblaCard
            label={t('nav.qibla')}
            hint={t('qibla.directionHint')}
            alignedText={t('qibla.aligned')}
          />
        </Reanimated.View>

        <Reanimated.View entering={FadeInDown.delay(220).duration(450).springify().damping(18)}>
          <QuickActionsRow />
        </Reanimated.View>

        <Reanimated.View entering={FadeInDown.delay(290).duration(450).springify().damping(18)}>
          <NextEventCard
            isFr={isFr}
            remainingLabel={t('home.remaining')}
            daysLabel={t('home.days')}
            todayLabel={t('home.today')}
          />
        </Reanimated.View>

        <Reanimated.View entering={FadeInDown.delay(360).duration(450).springify().damping(18)}>
          <VerseOfTheDayCard verse={verse} isFr={isFr} />
        </Reanimated.View>

        <Reanimated.View entering={FadeInDown.delay(430).duration(450).springify().damping(18)}>
          <DailyProgressCard
            loggedCount={loggedCount}
            onPress={() => router.push('/(tabs)/tracker' as never)}
          />
        </Reanimated.View>
      </ScrollView>

      {logTarget && (
        <LogModal
          prayer={logTarget}
          currentStatus={logs[logTarget]}
          onSave={async (status) => {
            await saveLog(logTarget, status);
            setLogTarget(null);
          }}
          onClose={() => setLogTarget(null)}
        />
      )}
    </View>
  );
}

// ─── Top Bar ──────────────────────────────────────────────────────────────────

function TopBar({
  greeting,
  city,
  hijriFormatted,
  gregFormatted,
  insetTop,
}: {
  greeting: string;
  city: string;
  hijriFormatted: string;
  gregFormatted: string;
  insetTop: number;
}) {
  return (
    <View
      style={{
        paddingTop: insetTop + 12,
        paddingHorizontal: 20,
        paddingBottom: 12,
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flex: 1 }}>
        {/* Time-aware greeting */}
        <Text
          style={{
            fontFamily: fonts.arabic,
            fontSize: 14,
            color: colors.text.secondary,
            lineHeight: 24,
          }}
        >
          {greeting}
        </Text>
        {/* Location pin + city */}
        <Text
          style={{
            fontFamily: fonts.arabic,
            fontSize: 22,
            color: colors.text.arabic,
            lineHeight: 32,
          }}
        >
          📍 {city}
        </Text>
        <Text
          style={{
            fontFamily: fonts.arabic,
            fontSize: 13,
            color: colors.teal.bright,
            lineHeight: 22,
            marginTop: 1,
          }}
        >
          {hijriFormatted}
        </Text>
        <Text
          style={{
            fontFamily: fonts.latin,
            fontSize: 12,
            color: colors.text.secondary,
            marginTop: 1,
          }}
        >
          {gregFormatted}
        </Text>
      </View>

      <Pressable
        onPress={() => router.push('/settings' as never)}
        hitSlop={12}
        style={({ pressed }) => ({
          paddingTop: 4,
          opacity: pressed ? 0.7 : 1,
          transform: [{ scale: pressed ? 0.93 : 1 }],
        })}
      >
        {/* Styled settings icon — no emoji in app chrome */}
        <View
          style={{
            width: 34, height: 34, borderRadius: 10,
            backgroundColor: colors.bg.card,
            borderWidth: 1, borderColor: colors.border,
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 16, color: colors.text.secondary }}>⚙</Text>
        </View>
      </Pressable>
    </View>
  );
}

// ─── Prayer Times Row ─────────────────────────────────────────────────────────

function PrayerTimesRow({
  today,
  currentPrayer,
  logs,
  formatTime,
  onLogPress,
}: {
  today: import('@/lib/prayerTimes').PrayerTimesResult;
  currentPrayer: PrayerName | null;
  logs: PrayerLogs;
  formatTime: (d: Date) => string;
  onLogPress: (p: PrayerName) => void;
}) {
  return (
    <View
      style={{
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 18,
        backgroundColor: colors.bg.card,
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: 'row',
        paddingVertical: 10,
        paddingHorizontal: 6,
      }}
    >
      {PRAYERS_DISPLAY.map((prayer) => (
        <PrayerTimeCell
          key={prayer}
          prayer={prayer}
          time={formatTime(today[prayer])}
          isCurrent={currentPrayer === prayer}
          status={logs[prayer]}
          onPress={() => onLogPress(prayer)}
        />
      ))}
    </View>
  );
}

const PRAYER_ICON: Record<PrayerName, string> = {
  fajr:    '🌄',
  sunrise: '🌅',
  dhuhr:   '☀️',
  asr:     '⛅',
  maghrib: '🌇',
  isha:    '🌙',
};

function PrayerTimeCell({
  prayer,
  time,
  isCurrent,
  status,
  onPress,
}: {
  prayer: PrayerName;
  time: string;
  isCurrent: boolean;
  status: LogStatus;
  onPress: () => void;
}) {
  const { t } = useTranslation();

  // Breathing pulse on the current prayer — draws the eye to "now"
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (isCurrent) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      );
    } else {
      pulse.value = 0;
    }
  }, [isCurrent, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + pulse.value * 0.45,
  }));

  const dotColor =
    status === 'on_time'      ? colors.prayer.onTime
    : status === 'late'       ? colors.prayer.late
    : status === 'congregation' ? colors.teal.bright
    : isCurrent               ? colors.prayer.current
    : colors.prayer.future;

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
        marginHorizontal: 2,
        borderRadius: 14,
        // Current prayer glows teal
        backgroundColor: isCurrent ? `${colors.teal.DEFAULT}40` : 'transparent',
        borderWidth: 1,
        borderColor: isCurrent ? `${colors.teal.bright}55` : 'transparent',
        transform: [{ scale: pressed ? 0.93 : 1 }],
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {/* Pulsing glow border for the current prayer */}
      {isCurrent && (
        <Reanimated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              borderRadius: 14,
              borderWidth: 1.5,
              borderColor: colors.teal.bright,
            },
            pulseStyle,
          ]}
        />
      )}

      {/* Per-prayer icon */}
      <Text style={{ fontSize: 16, marginBottom: 3 }}>{PRAYER_ICON[prayer]}</Text>

      <Text
        style={{
          fontFamily: fonts.arabic,
          fontSize: 12,
          color: isCurrent ? colors.teal.bright : colors.text.secondary,
          lineHeight: 20,
          marginBottom: 2,
        }}
      >
        {t(`prayer.${prayer}`)}
      </Text>
      <Text
        style={{
          fontFamily: fonts.latin,
          fontSize: 13,
          color: isCurrent ? colors.text.primary : colors.text.secondary,
          fontWeight: isCurrent ? '700' : '400',
        }}
      >
        {time}
      </Text>
      {/* Status dot */}
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: dotColor,
          marginTop: 6,
        }}
      />
    </Pressable>
  );
}

// ─── Log Modal ────────────────────────────────────────────────────────────────

const LOG_OPTIONS: { status: LogStatus; labelAr: string; emoji: string }[] = [
  { status: 'on_time',      labelAr: 'على الوقت',     emoji: '✅' },
  { status: 'congregation', labelAr: 'مع الجماعة',    emoji: '🕌' },
  { status: 'late',         labelAr: 'متأخر',          emoji: '⏱️' },
];

function LogModal({
  prayer,
  currentStatus,
  onSave,
  onClose,
}: {
  prayer: PrayerName;
  currentStatus: LogStatus;
  onSave: (status: LogStatus) => Promise<void>;
  onClose: () => void;
}) {
  // Reanimated spring: UI feels physical, not mechanical
  const translateY = useSharedValue(320);
  const opacity    = useSharedValue(0);

  useEffect(() => {
    // Backdrop and sheet animate together, sheet springs in from below
    opacity.value    = withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) });
    translateY.value = withSpring(0, { damping: 26, stiffness: 280, mass: 0.9 });
  }, [opacity, translateY]);

  const dismiss = useCallback(() => {
    // ease-in on exit: elements leaving feel intentional
    opacity.value    = withTiming(0, { duration: 180, easing: Easing.in(Easing.quad) });
    translateY.value = withTiming(320, { duration: 200, easing: Easing.in(Easing.quad) }, () => {
      // runOnJS is handled by the callback being a plain closure in Reanimated 4
    });
    setTimeout(onClose, 200);
  }, [onClose, opacity, translateY]);

  const sheetStyle   = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Modal transparent animationType="none" onRequestClose={dismiss}>
      {/* Animated backdrop */}
      <Reanimated.View
        style={[
          {
            flex: 1,
            backgroundColor: 'rgba(5,13,26,0.75)',
            justifyContent: 'flex-end',
          },
          backdropStyle,
        ]}
      >
        <Pressable style={{ flex: 1 }} onPress={dismiss} />

        {/* Animated sheet — nothing appears from nothing: scale 0.98→1 + translateY */}
        <Reanimated.View style={sheetStyle}>
          <View
            style={{
              backgroundColor: colors.bg.card,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingHorizontal: 24,
              paddingTop: 16,
              paddingBottom: 40,
              borderTopWidth: 1,
              borderColor: colors.border,
            }}
          >
            {/* Handle bar */}
            <View
              style={{
                width: 36, height: 4, borderRadius: 2,
                backgroundColor: colors.border,
                alignSelf: 'center', marginBottom: 20,
              }}
            />

            <Text
              style={{
                fontFamily: fonts.arabic,
                fontSize: 20,
                color: colors.text.arabic,
                textAlign: 'center',
                lineHeight: 32,
                marginBottom: 20,
              }}
            >
              تسجيل {PRAYER_NAME_AR[prayer]}
            </Text>

            {LOG_OPTIONS.map(({ status, labelAr, emoji }) => {
              const isSelected = currentStatus === status;
              return (
                <Pressable
                  key={status}
                  onPress={() => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    void onSave(isSelected ? null : status);
                  }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    borderRadius: 12,
                    marginBottom: 8,
                    backgroundColor: isSelected
                      ? `${colors.teal.DEFAULT}33`
                      : colors.bg.input,
                    borderWidth: 1,
                    borderColor: isSelected ? colors.teal.bright : colors.border,
                    // Emil: every button must respond to touch
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Text style={{ fontSize: 20, marginLeft: 12 }}>{emoji}</Text>
                  <Text
                    style={{
                      fontFamily: fonts.arabic,
                      fontSize: 16,
                      color: isSelected ? colors.teal.bright : colors.text.primary,
                      flex: 1,
                      textAlign: 'right',
                      lineHeight: 26,
                    }}
                  >
                    {labelAr}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Reanimated.View>
      </Reanimated.View>
    </Modal>
  );
}

// ─── Quick Actions Row ────────────────────────────────────────────────────────

const QUICK_ACTIONS = [
  { labelAr: 'القرآن',   emoji: '📖', route: '/(tabs)/quran'  },
  { labelAr: 'القبلة',   emoji: '🧭', route: '/(tabs)/qibla'  },
  { labelAr: 'التسبيح',  emoji: '📿', route: '/(tabs)/adhkar' },
  { labelAr: 'الأدعية',  emoji: '🤲', route: '/(tabs)/adhkar' },
] as const;

function QuickActionsRow() {
  return (
    <View
      style={{
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginTop: 12,
        gap: 10,
      }}
    >
      {QUICK_ACTIONS.map(({ labelAr, emoji, route }) => (
        <Pressable
          key={labelAr}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push(route as never);
          }}
          style={({ pressed }) => ({
            flex: 1,
            backgroundColor: pressed ? colors.bg.cardHover : colors.bg.card,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: pressed ? colors.teal.DEFAULT : colors.border,
            alignItems: 'center',
            paddingVertical: 14,
            gap: 6,
            // Emil: every interactive element needs a pressed state
            transform: [{ scale: pressed ? 0.96 : 1 }],
          })}
        >
          <Text style={{ fontSize: 22 }}>{emoji}</Text>
          <Text
            style={{
              fontFamily: fonts.arabic,
              fontSize: 12,
              color: colors.text.secondary,
              lineHeight: 20,
            }}
          >
            {labelAr}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Verse of the Day Card ────────────────────────────────────────────────────

function VerseOfTheDayCard({
  verse,
  isFr,
}: {
  verse: ReturnType<typeof getVerseOfTheDay>;
  isFr: boolean;
}) {
  const handleShare = useCallback(async () => {
    const message = `${verse.arabic}\n\n${isFr ? verse.translation : ''}\n— ${verse.referenceAr}`;
    await Share.share({ message });
  }, [verse, isFr]);

  return (
    <View
      style={{
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 16,
        backgroundColor: colors.bg.card,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 20,
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 14,
        }}
      >
        <Text
          style={{
            fontFamily: fonts.arabic,
            fontSize: 13,
            color: colors.gold,
            lineHeight: 22,
          }}
        >
          آية اليوم
        </Text>
        <Pressable
          onPress={handleShare}
          hitSlop={12}
          style={({ pressed }) => ({
            opacity: pressed ? 0.6 : 1,
            transform: [{ scale: pressed ? 0.88 : 1 }],
          })}
        >
          <Text style={{ fontSize: 16 }}>📤</Text>
        </Pressable>
      </View>

      {/* Arabic text */}
      <Text
        style={{
          fontFamily: fonts.quran,
          fontSize: 20,
          color: colors.text.arabic,
          textAlign: 'center',
          lineHeight: 36,
          marginBottom: 12,
        }}
      >
        {verse.arabic}
      </Text>

      {/* Translation (French or hidden for Arabic UI) */}
      {isFr && (
        <Text
          style={{
            fontFamily: fonts.latin,
            fontSize: 13,
            color: colors.text.secondary,
            textAlign: 'center',
            fontStyle: 'italic',
            lineHeight: 20,
            marginBottom: 10,
          }}
        >
          {verse.translation}
        </Text>
      )}

      {/* Reference */}
      <Text
        style={{
          fontFamily: fonts.arabic,
          fontSize: 12,
          color: colors.text.muted,
          textAlign: 'center',
          lineHeight: 20,
        }}
      >
        {isFr ? verse.reference : verse.referenceAr}
      </Text>
    </View>
  );
}

// ─── Daily Progress Card ──────────────────────────────────────────────────────

function DailyProgressCard({
  loggedCount,
  onPress,
}: {
  loggedCount: number;
  onPress: () => void;
}) {
  const shimmerAnim = useSharedValue(0);

  useEffect(() => {
    shimmerAnim.value = withSpring(1, { damping: 12, stiffness: 100 });
  }, [shimmerAnim]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: shimmerAnim.value,
    transform: [{ translateY: (1 - shimmerAnim.value) * 10 }],
  }));

  return (
    <Reanimated.View style={cardStyle}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({
          marginHorizontal: 16,
          marginTop: 12,
          borderRadius: 16,
          backgroundColor: pressed ? colors.bg.cardHover : colors.bg.card,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        })}
      >
        <View>
          <Text
            style={{
              fontFamily: fonts.arabic,
              fontSize: 16,
              color: colors.text.arabic,
              lineHeight: 26,
            }}
          >
            {`صلّيت ${loggedCount} من 5`}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              gap: 6,
              marginTop: 8,
            }}
          >
            {PRAYERS_DISPLAY.map((_, i) => (
              <View
                key={i}
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor:
                    i < loggedCount ? colors.teal.bright : colors.prayer.future,
                }}
              />
            ))}
          </View>
        </View>

        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={{ fontSize: 18 }}>🔥</Text>
          <Text
            style={{
              fontFamily: fonts.arabic,
              fontSize: 12,
              color: colors.text.muted,
              lineHeight: 20,
            }}
          >
            السجل
          </Text>
        </View>
      </Pressable>
    </Reanimated.View>
  );
}
