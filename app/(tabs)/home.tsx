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
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { fonts } from '@/constants/fonts';
import { useTheme } from '@/hooks/useTheme';
import { getVerseOfTheDay } from '@/constants/dailyVerses';
import { getHijriDate } from '@/lib/hijriDate';
import { usePrayerTimes } from '@/hooks/usePrayerTimes';
import { useAppStore } from '@/stores/useAppStore';
import type { PrayerName } from '@/lib/prayerTimes';
import { HomeHero } from '@/components/HomeHero';
import { PrayerListCard } from '@/components/PrayerListCard';
import { FeatureGrid, type FeatureItem } from '@/components/FeatureGrid';
import { NextEventCard } from '@/components/NextEventCard';
import { AppIcon, type IconName } from '@/components/ui/Icon';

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
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${PRAYER_LOG_KEY_PREFIX}${y}-${m}-${day}`;
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const insets       = useSafeAreaInsets();
  const { t }        = useTranslation();
  const onboarding   = useAppStore((s) => s.onboarding);
  const language     = useAppStore((s) => s.language);
  const isFr         = language === 'fr';
  const colors       = useTheme();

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


  // ── Feature grid items (translated) ─────────────────────────────────────────
  const gridItems = useMemo<FeatureItem[]>(() => [
    { key: 'quran',    label: t('nav.quran'),       icon: 'quran',    route: '/(tabs)/quran' },
    { key: 'adhkar',   label: t('nav.adhkar'),      icon: 'adhkar',   route: '/(tabs)/adhkar' },
    { key: 'tasbih',   label: t('home.tasbih'),     icon: 'tasbih',   route: '/(tabs)/adhkar/tasbih' },
    { key: 'qibla',    label: t('nav.qibla'),       icon: 'qibla',    route: '/(tabs)/qibla' },
    { key: 'tracker',  label: t('nav.tracker'),     icon: 'tracker',  route: '/(tabs)/tracker' },
    { key: 'calendar', label: t('home.calendar'),   icon: 'calendar', route: '/(tabs)/more/calendar' },
    { key: 'zakat',    label: t('home.zakat'),      icon: 'zakat',    route: '/(tabs)/more/zakat' },
    { key: 'settings', label: t('common.settings'), icon: 'settings', route: '/(tabs)/more/settings' },
  ], [t]);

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
        <HomeHero
          insetTop={insets.top}
          greeting={greeting}
          city={city}
          hijriText={isFr ? hijri.formattedFr : hijri.formatted}
          gregText={gregFormatted}
          prayerName={nextPrayer ? t(`prayer.${nextPrayer.name}`) : '—'}
          bigTime={nextPrayer ? formatTime(nextPrayer.time) : '--:--'}
          nextLabel={t('home.nextPrayer')}
          inLabel={t('home.in')}
          countdown={countdown}
          athanOn={athanOn}
          onToggleAthan={() => setAthanOn((v) => !v)}
          loading={loading}
        />

        {today && (
          <Reanimated.View entering={FadeInDown.delay(60).duration(450).springify().damping(18)}>
            <PrayerListCard
              today={today}
              currentPrayer={currentPrayer}
              logs={logs}
              formatTime={formatTime}
              onLogPress={(p) => setLogTarget(p)}
            />
          </Reanimated.View>
        )}

        <Reanimated.View entering={FadeInDown.delay(220).duration(450).springify().damping(18)}>
          <FeatureGrid items={gridItems} />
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

// ─── Log Modal ────────────────────────────────────────────────────────────────

const LOG_OPTIONS: { status: LogStatus; labelAr: string; icon: IconName }[] = [
  { status: 'on_time',      labelAr: 'على الوقت',     icon: 'check' },
  { status: 'congregation', labelAr: 'مع الجماعة',    icon: 'congregation' },
  { status: 'late',         labelAr: 'متأخر',          icon: 'clock' },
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
  const colors = useTheme();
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

            {LOG_OPTIONS.map(({ status, labelAr, icon }) => {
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
                  <View style={{ marginLeft: 12 }}>
                    <AppIcon
                      name={icon}
                      size={20}
                      color={isSelected ? colors.teal.bright : colors.text.secondary}
                    />
                  </View>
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

// ─── Verse of the Day Card ────────────────────────────────────────────────────

function VerseOfTheDayCard({
  verse,
  isFr,
}: {
  verse: ReturnType<typeof getVerseOfTheDay>;
  isFr: boolean;
}) {
  const colors = useTheme();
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
          <AppIcon name="share" size={18} color={colors.gold} />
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
  const colors = useTheme();
  const { t } = useTranslation();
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
            {t('home.prayedToday', { count: loggedCount })}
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
          <AppIcon name="streak" size={18} color={colors.gold} />

          <Text
            style={{
              fontFamily: fonts.arabic,
              fontSize: 12,
              color: colors.text.muted,
              lineHeight: 20,
            }}
          >
            {t('nav.tracker')}
          </Text>
        </View>
      </Pressable>
    </Reanimated.View>
  );
}
