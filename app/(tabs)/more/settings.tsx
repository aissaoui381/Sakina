import { useAuth, useUser } from '@clerk/clerk-expo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import {
  getDefaultMethod,
  PRAYER_METHODS,
  type CalculationMethodKey,
} from '@/constants/prayerMethods';
import i18n, { type SupportedLanguage } from '@/lib/i18n';
import { scheduleAllNotifications } from '@/lib/notifications';
import type { PrayerName } from '@/lib/prayerTimes';
import { useAppStore, type Madhab } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

// ─── Data ──────────────────────────────────────────────────────────────────────

interface LangOption {
  code:  SupportedLanguage;
  flag:  string;
  label: string;
  sub:   string;
}

const LANGUAGES: LangOption[] = [
  { code: 'ar-DZ', flag: '🇩🇿', label: 'الجزائر',    sub: 'Darija DZ'  },
  { code: 'ar-MA', flag: '🇲🇦', label: 'المغرب',     sub: 'Darija MA'  },
  { code: 'ar',    flag: '🕌',  label: 'عربي فصحى', sub: 'Fusha'      },
  { code: 'fr',    flag: '🇫🇷', label: 'Français',   sub: 'French'     },
];

const SOUND_OPTIONS = [
  { id: 'makkah',       nameAr: 'أذان مكة',      nameFr: 'Adhan Makkah'  },
  { id: 'madinah',      nameAr: 'أذان المدينة',   nameFr: 'Adhan Madinah' },
  { id: 'fajr_special', nameAr: 'أذان الفجر',     nameFr: 'Adhan Fajr'   },
] as const;

const REMINDER_CHIPS = [0, 5, 10, 15, 30] as const;
type ReminderChip = typeof REMINDER_CHIPS[number];

const PRAYERS_5: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const PRAYER_LABEL: Record<PrayerName, string> = {
  fajr:    'الفجر',
  sunrise: 'الشروق',
  dhuhr:   'الظهر',
  asr:     'العصر',
  maghrib: 'المغرب',
  isha:    'العشاء',
};

const SOUND_ASSETS: Record<string, AudioSource> = {
  makkah:       require('@/assets/sounds/makkah.mp3'),
  madinah:      require('@/assets/sounds/madinah.mp3'),
  fajr_special: require('@/assets/sounds/fajr_special.mp3'),
};

// ─── Sub-components ────────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

interface RowProps {
  label:       string;
  value?:      string;
  chevron?:    boolean;
  onPress?:    () => void;
  destructive?: boolean;
  right?:      React.ReactNode;
}

function Row({ label, value, chevron = true, onPress, destructive = false, right }: RowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && onPress ? styles.rowPressed : null]}
      disabled={!onPress && !right}
    >
      <Text style={[styles.rowLabel, destructive && styles.rowLabelDestructive]}>{label}</Text>
      <View style={styles.rowRight}>
        {right ?? (
          <>
            {value ? <Text style={styles.rowValue}>{value}</Text> : null}
            {chevron && onPress ? <Text style={styles.rowChevron}>›</Text> : null}
          </>
        )}
      </View>
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

// Stepper: label ← value → with +/- buttons
interface StepperProps {
  value:    number;
  min:      number;
  max:      number;
  step:     number;
  onChange: (v: number) => void;
  suffix?:  string;
}

function Stepper({ value, min, max, step, onChange, suffix = '' }: StepperProps) {
  return (
    <View style={styles.stepper}>
      <Pressable
        onPress={() => onChange(Math.max(min, value - step))}
        style={styles.stepBtn}
        hitSlop={8}
      >
        <Text style={styles.stepBtnText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue}>{value}{suffix}</Text>
      <Pressable
        onPress={() => onChange(Math.min(max, value + step))}
        style={styles.stepBtn}
        hitSlop={8}
      >
        <Text style={styles.stepBtnText}>+</Text>
      </Pressable>
    </View>
  );
}

// Time picker modal with +/- steppers
interface TimePickerModalProps {
  visible:  boolean;
  title:    string;
  value:    string; // "HH:MM"
  onChange: (t: string) => void;
  onClose:  () => void;
}

function TimePickerModal({ visible, title, value, onChange, onClose }: TimePickerModalProps) {
  const [hh, mm] = value.split(':').map(Number);
  const hour   = hh ?? 0;
  const minute = mm ?? 0;

  const setHour = (h: number) => onChange(`${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
  const setMin  = (m: number) => onChange(`${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')}`);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalSheet}>
          <View style={styles.handle} />
          <Text style={styles.modalTitle}>{title}</Text>

          <View style={styles.timePickerRow}>
            <View style={styles.timePickerCol}>
              <Text style={styles.timePickerLabel}>ساعة</Text>
              <Stepper value={hour} min={0} max={23} step={1} onChange={setHour} />
            </View>
            <Text style={styles.timeColon}>:</Text>
            <View style={styles.timePickerCol}>
              <Text style={styles.timePickerLabel}>دقيقة</Text>
              <Stepper value={minute} min={0} max={59} step={5} onChange={setMin} />
            </View>
          </View>

          <Text style={styles.timeDisplay}>{String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')}</Text>

          <Pressable style={styles.doneBtn} onPress={onClose}>
            <Text style={styles.doneBtnText}>تم</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Generic select modal
interface SelectOption { key: string; labelAr: string; labelFr?: string; sub?: string; }
interface SelectModalProps {
  visible:  boolean;
  title:    string;
  options:  SelectOption[];
  selected: string;
  isFr:     boolean;
  onSelect: (key: string) => void;
  onClose:  () => void;
}

function SelectModal({ visible, title, options, selected, isFr, onSelect, onClose }: SelectModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalSheet}>
          <View style={styles.handle} />
          <Text style={styles.modalTitle}>{title}</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {options.map((opt) => {
              const isSelected = opt.key === selected;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => { onSelect(opt.key); onClose(); }}
                  style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                      {isFr && opt.labelFr ? opt.labelFr : opt.labelAr}
                    </Text>
                    {opt.sub ? <Text style={styles.optionSub}>{opt.sub}</Text> : null}
                  </View>
                  {isSelected ? <Text style={styles.optionCheck}>✓</Text> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Language modal
function LanguageModal({
  visible, selected, onSelect, onClose,
}: { visible: boolean; selected: SupportedLanguage; onSelect: (l: SupportedLanguage) => void; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.modalSheet}>
          <View style={styles.handle} />
          <Text style={styles.modalTitle}>اختار لغة / Choisir langue</Text>
          <View style={styles.langGrid}>
            {LANGUAGES.map((lang) => {
              const isSel = lang.code === selected;
              return (
                <Pressable
                  key={lang.code}
                  onPress={() => { onSelect(lang.code); onClose(); }}
                  style={[styles.langCard, isSel && styles.langCardSelected]}
                >
                  <Text style={styles.langFlag}>{lang.flag}</Text>
                  <Text style={[styles.langLabel, isSel && styles.langLabelSelected]}>{lang.label}</Text>
                  <Text style={styles.langSub}>{lang.sub}</Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Main screen ────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { t }  = useTranslation();

  const { isSignedIn, signOut } = useAuth();
  const { user }                = useUser();

  const language          = useAppStore((s) => s.language);
  const onboarding        = useAppStore((s) => s.onboarding);
  const setLanguage       = useAppStore((s) => s.setLanguage);
  const setOnboardingData = useAppStore((s) => s.setOnboardingData);
  const resetOnboarding   = useAppStore((s) => s.resetOnboarding);

  const settings = useSettingsStore();

  const isFr = language === 'fr';

  // Modal visibility
  const [showLang,        setShowLang]        = useState(false);
  const [showMethod,      setShowMethod]      = useState(false);
  const [showAthanSound,  setShowAthanSound]  = useState(false);
  const [showFajrSound,   setShowFajrSound]   = useState(false);
  const [timePicker, setTimePicker] = useState<{ key: string; title: string; value: string } | null>(null);

  // Audio preview ref
  const previewSoundRef = useRef<AudioPlayer | null>(null);
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentMethod: CalculationMethodKey =
    (onboarding.calculationMethod as CalculationMethodKey | undefined) ??
    getDefaultMethod(onboarding.country ?? 'DZ');
  const currentMadhab: Madhab = onboarding.madhab ?? 'hanafi';

  // ── Helpers ──────────────────────────────────────────────────────────────────

  const reschedule = useCallback(async () => {
    const { latitude, longitude, calculationMethod, madhab } = onboarding as {
      latitude?: number; longitude?: number; calculationMethod?: string; madhab?: Madhab;
    };
    if (!latitude || !longitude || !calculationMethod || !madhab) return;

    await scheduleAllNotifications(
      latitude, longitude,
      calculationMethod as CalculationMethodKey, madhab,
      {
        masterAthanEnabled:    settings.masterAthanEnabled,
        prayerAthanEnabled:    settings.prayerAthanEnabled,
        athanSoundId:          settings.athanSoundId,
        fajrSoundId:           settings.fajrSoundId,
        silentModeOverride:    settings.silentModeOverride,
        prayerReminderMinutes: settings.prayerReminderMinutes,
        iqamaOffsets:          settings.iqamaOffsets,
      },
      {
        adhkarMorningEnabled:   settings.adhkarMorningEnabled,
        adhkarMorningTime:      settings.adhkarMorningTime,
        adhkarEveningEnabled:   settings.adhkarEveningEnabled,
        adhkarEveningTime:      settings.adhkarEveningTime,
        dailyVerseEnabled:      settings.dailyVerseEnabled,
        dailyVerseTime:         settings.dailyVerseTime,
        readingReminderEnabled: settings.readingReminderEnabled,
        readingReminderTime:    settings.readingReminderTime,
      },
      true,
    );
  }, [onboarding, settings]);

  const previewSound = useCallback(async (soundId: string) => {
    try {
      if (previewTimerRef.current) { clearTimeout(previewTimerRef.current); previewTimerRef.current = null; }
      if (previewSoundRef.current) {
        try { previewSoundRef.current.pause(); previewSoundRef.current.remove(); } catch {}
        previewSoundRef.current = null;
      }
      const asset = SOUND_ASSETS[soundId];
      if (!asset) return;
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false, shouldPlayInBackground: false });
      const player = createAudioPlayer(asset);
      player.volume = 1.0;
      player.play();
      previewSoundRef.current = player;
      // Stop after 5 seconds
      previewTimerRef.current = setTimeout(() => {
        try { player.pause(); player.remove(); } catch {}
        previewSoundRef.current = null;
        previewTimerRef.current = null;
      }, 5_000);
    } catch (e) {
      console.warn('[settings] sound preview error', e);
    }
  }, []);

  // Release preview player + timer if the screen unmounts mid-preview
  useEffect(() => {
    return () => {
      if (previewTimerRef.current) { clearTimeout(previewTimerRef.current); previewTimerRef.current = null; }
      if (previewSoundRef.current) {
        try { previewSoundRef.current.pause(); previewSoundRef.current.remove(); } catch {}
        previewSoundRef.current = null;
      }
    };
  }, []);

  const handleLanguageSelect = useCallback((lang: SupportedLanguage) => {
    setLanguage(lang);
    i18n.changeLanguage(lang);
  }, [setLanguage]);

  const handleClearCache = useCallback(() => {
    Alert.alert(
      t('settings.clearCacheTitle'),
      t('settings.clearCacheMsg'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.clearCacheConfirm'), style: 'destructive',
          onPress: async () => {
            const keys = await AsyncStorage.getAllKeys();
            await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith('quran_')));
          },
        },
      ],
    );
  }, [t]);

  const handleResetOnboarding = useCallback(() => {
    Alert.alert(
      t('settings.resetTitle'),
      t('settings.resetMsg'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.resetConfirm'), style: 'destructive',
          onPress: () => { resetOnboarding(); router.replace('/onboarding/language'); },
        },
      ],
    );
  }, [t, resetOnboarding]);

  // ── Build option lists ────────────────────────────────────────────────────────

  const methodOptions: SelectOption[] = PRAYER_METHODS.map((m) => ({
    key: m.key, labelAr: m.nameAr, labelFr: m.nameFr, sub: m.region,
  }));

  const athanSoundOptions: SelectOption[] = SOUND_OPTIONS.filter((s) => s.id !== 'fajr_special').map((s) => ({
    key: s.id, labelAr: s.nameAr, labelFr: s.nameFr,
  }));

  const fajrSoundOptions: SelectOption[] = SOUND_OPTIONS.map((s) => ({
    key: s.id, labelAr: s.nameAr, labelFr: s.nameFr,
  }));

  const soundLabel = (id: string, _isFrLang: boolean) => {
    const map: Record<string, string> = {
      makkah:       t('settings.soundMakkah'),
      madinah:      t('settings.soundMadinah'),
      fajr_special: t('settings.soundFajr'),
    };
    return map[id] ?? id;
  };

  const methodLabel = () => {
    const m = PRAYER_METHODS.find((p) => p.key === currentMethod);
    if (!m) return '';
    return isFr ? m.nameFr : m.nameAr;
  };

  const langLabel = () => {
    const l = LANGUAGES.find((l) => l.code === language);
    return l ? `${l.flag} ${l.label}` : '';
  };

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>

      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{t('settings.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 0 — Account / Cloud sync
        ═══════════════════════════════════════════════════════════════════ */}
        <SectionHeader title={isFr ? 'Compte & Sync' : 'الحساب والمزامنة'} />
        <View style={styles.card}>
          {isSignedIn ? (
            <>
              <Row
                label={isFr ? 'Connecté' : 'متصل'}
                value={user?.primaryEmailAddress?.emailAddress ?? ''}
                chevron={false}
              />
              <Divider />
              <Row
                label={isFr ? 'Se déconnecter' : 'تسجيل الخروج'}
                onPress={() => { void signOut(); }}
                chevron={false}
                destructive
              />
            </>
          ) : (
            <Row
              label={isFr ? 'Se connecter pour synchroniser' : 'سجّل الدخول للمزامنة'}
              onPress={() => router.push('/sign-in')}
            />
          )}
        </View>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1 — Location & Prayer Times
        ═══════════════════════════════════════════════════════════════════ */}
        <SectionHeader title={t('settings.location')} />
        <View style={styles.card}>
          <Row
            label={t('settings.city')}
            value={onboarding.city || t('settings.cityEmpty')}
            onPress={() => router.push('/onboarding/location')}
          />
          <Divider />
          <Row
            label={t('settings.method')}
            value={methodLabel()}
            onPress={() => setShowMethod(true)}
          />
          <Divider />
          <Row
            label={t('settings.madhab')}
            value={currentMadhab === 'hanafi'
              ? `${t('settings.madhabHanafi')} / Hanafi`
              : `${t('settings.madhabShafi')} / Shafi'i`}
            onPress={() => {
              setOnboardingData({ madhab: currentMadhab === 'hanafi' ? 'shafi' : 'hanafi' });
              void reschedule();
            }}
          />
          <Divider />
          <Row
            label={t('settings.showSunrise')}
            right={
              <Switch
                value={settings.showSunrise}
                onValueChange={(v) => settings.setShowSunrise(v)}
                trackColor={{ false: colors.border, true: colors.teal.bright }}
                thumbColor={colors.text.primary}
              />
            }
          />
        </View>

        {/* Manual offsets */}
        <Text style={styles.subSectionTitle}>
          {t('settings.manualOffsets')}
        </Text>
        <View style={styles.card}>
          {PRAYERS_5.map((prayer, idx) => (
            <View key={prayer}>
              <Row
                label={PRAYER_LABEL[prayer]}
                right={
                  <Stepper
                    value={settings.manualOffsets[prayer]}
                    min={-60}
                    max={60}
                    step={1}
                    onChange={(v) => settings.setManualOffset(prayer, v)}
                    suffix=" د"
                  />
                }
              />
              {idx < PRAYERS_5.length - 1 ? <Divider /> : null}
            </View>
          ))}
        </View>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2 — Athan & Notifications
        ═══════════════════════════════════════════════════════════════════ */}
        <SectionHeader title={t('settings.athanSection')} />
        <View style={styles.card}>
          <Row
            label={t('settings.enableAthan')}
            right={
              <Switch
                value={settings.masterAthanEnabled}
                onValueChange={(v) => { settings.setMasterAthanEnabled(v); void reschedule(); }}
                trackColor={{ false: colors.border, true: colors.teal.bright }}
                thumbColor={colors.text.primary}
              />
            }
          />
          <Divider />
          <Row
            label={t('settings.athanSound')}
            value={soundLabel(settings.athanSoundId, isFr)}
            onPress={() => setShowAthanSound(true)}
            right={
              <View style={styles.soundRow}>
                <Text style={styles.rowValue}>{soundLabel(settings.athanSoundId, isFr)}</Text>
                <Pressable onPress={() => void previewSound(settings.athanSoundId)} style={styles.playBtn} hitSlop={8}>
                  <Text style={styles.playBtnText}>▶</Text>
                </Pressable>
                <Pressable onPress={() => setShowAthanSound(true)} hitSlop={8}>
                  <Text style={styles.rowChevron}>›</Text>
                </Pressable>
              </View>
            }
          />
          <Divider />
          <Row
            label={t('settings.fajrSound')}
            right={
              <View style={styles.soundRow}>
                <Text style={styles.rowValue}>{soundLabel(settings.fajrSoundId, isFr)}</Text>
                <Pressable onPress={() => void previewSound(settings.fajrSoundId)} style={styles.playBtn} hitSlop={8}>
                  <Text style={styles.playBtnText}>▶</Text>
                </Pressable>
                <Pressable onPress={() => setShowFajrSound(true)} hitSlop={8}>
                  <Text style={styles.rowChevron}>›</Text>
                </Pressable>
              </View>
            }
          />
          <Divider />
          <Row
            label={t('settings.silentOverride')}
            right={
              <Switch
                value={settings.silentModeOverride}
                onValueChange={(v) => settings.setSilentModeOverride(v)}
                trackColor={{ false: colors.border, true: colors.teal.bright }}
                thumbColor={colors.text.primary}
              />
            }
          />
        </View>

        {/* Per-prayer: athan toggle + reminder chips + iqama */}
        {PRAYERS_5.map((prayer) => (
          <View key={prayer}>
            <Text style={styles.subSectionTitle}>{PRAYER_LABEL[prayer]}</Text>
            <View style={styles.card}>
              {/* Athan toggle */}
              <Row
                label={t('settings.enableAthan')}
                right={
                  <Switch
                    value={settings.prayerAthanEnabled[prayer]}
                    onValueChange={(v) => { settings.setPrayerAthanEnabled(prayer, v); void reschedule(); }}
                    trackColor={{ false: colors.border, true: colors.teal.bright }}
                    thumbColor={colors.text.primary}
                  />
                }
              />
              <Divider />

              {/* Pre-prayer reminder chips */}
              <View style={styles.chipsRow}>
                <Text style={styles.chipsLabel}>{t('settings.preReminder')}</Text>
                <View style={styles.chips}>
                  {REMINDER_CHIPS.map((mins) => {
                    const isSelected = settings.prayerReminderMinutes[prayer] === mins;
                    return (
                      <Pressable
                        key={mins}
                        onPress={() => { settings.setPrayerReminderMinutes(prayer, mins); void reschedule(); }}
                        style={[styles.chip, isSelected && styles.chipSelected]}
                      >
                        <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                          {mins === 0 ? t('settings.noReminder') : `${mins}د`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <Divider />

              {/* Iqama offset */}
              <Row
                label={t('settings.iqamaAfter')}
                right={
                  <Stepper
                    value={settings.iqamaOffsets[prayer]}
                    min={0}
                    max={60}
                    step={5}
                    onChange={(v) => settings.setIqamaOffset(prayer, v)}
                    suffix=" د"
                  />
                }
              />
            </View>
          </View>
        ))}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3 — Display
        ═══════════════════════════════════════════════════════════════════ */}
        <SectionHeader title={t('settings.displaySection')} />
        <View style={styles.card}>
          <Row
            label={t('settings.language')}
            value={langLabel()}
            onPress={() => setShowLang(true)}
          />
          <Divider />
          <Row
            label={t('settings.timeFormat')}
            right={
              <View style={styles.toggleGroup}>
                {(['24h', '12h'] as const).map((fmt) => {
                  const isSel = settings.timeFormat === fmt;
                  return (
                    <Pressable
                      key={fmt}
                      onPress={() => settings.setTimeFormat(fmt)}
                      style={[styles.toggleOption, isSel && styles.toggleOptionSelected]}
                    >
                      <Text style={[styles.toggleOptionText, isSel && styles.toggleOptionTextSelected]}>
                        {fmt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            }
          />
          <Divider />
          <Row
            label={t('settings.quranFontSize')}
            right={
              <Stepper
                value={settings.arabicFontSize}
                min={18}
                max={36}
                step={1}
                onChange={(v) => settings.setArabicFontSize(v)}
                suffix=" px"
              />
            }
          />
        </View>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4 — Reminders
        ═══════════════════════════════════════════════════════════════════ */}
        <SectionHeader title={t('settings.remindersSection')} />
        <View style={styles.card}>
          {/* Morning adhkar */}
          <Row
            label={t('settings.morningAdhkar')}
            right={
              <View style={styles.reminderRight}>
                {settings.adhkarMorningEnabled ? (
                  <Pressable onPress={() => setTimePicker({ key: 'adhkarMorning', title: t('settings.morningAdhkar'), value: settings.adhkarMorningTime })}>
                    <Text style={styles.timeChip}>{settings.adhkarMorningTime}</Text>
                  </Pressable>
                ) : null}
                <Switch
                  value={settings.adhkarMorningEnabled}
                  onValueChange={(v) => { settings.setAdhkarMorningEnabled(v); void reschedule(); }}
                  trackColor={{ false: colors.border, true: colors.teal.bright }}
                  thumbColor={colors.text.primary}
                />
              </View>
            }
          />
          <Divider />

          {/* Evening adhkar */}
          <Row
            label={t('settings.eveningAdhkar')}
            right={
              <View style={styles.reminderRight}>
                {settings.adhkarEveningEnabled ? (
                  <Pressable onPress={() => setTimePicker({ key: 'adhkarEvening', title: t('settings.eveningAdhkar'), value: settings.adhkarEveningTime })}>
                    <Text style={styles.timeChip}>{settings.adhkarEveningTime}</Text>
                  </Pressable>
                ) : null}
                <Switch
                  value={settings.adhkarEveningEnabled}
                  onValueChange={(v) => { settings.setAdhkarEveningEnabled(v); void reschedule(); }}
                  trackColor={{ false: colors.border, true: colors.teal.bright }}
                  thumbColor={colors.text.primary}
                />
              </View>
            }
          />
          <Divider />

          {/* Daily verse */}
          <Row
            label={t('settings.dailyVerse')}
            right={
              <View style={styles.reminderRight}>
                {settings.dailyVerseEnabled ? (
                  <Pressable onPress={() => setTimePicker({ key: 'dailyVerse', title: t('settings.dailyVerse'), value: settings.dailyVerseTime })}>
                    <Text style={styles.timeChip}>{settings.dailyVerseTime}</Text>
                  </Pressable>
                ) : null}
                <Switch
                  value={settings.dailyVerseEnabled}
                  onValueChange={(v) => { settings.setDailyVerseEnabled(v); void reschedule(); }}
                  trackColor={{ false: colors.border, true: colors.teal.bright }}
                  thumbColor={colors.text.primary}
                />
              </View>
            }
          />
          <Divider />

          {/* Reading reminder */}
          <Row
            label={t('settings.readingReminder')}
            right={
              <View style={styles.reminderRight}>
                {settings.readingReminderEnabled ? (
                  <Pressable onPress={() => setTimePicker({ key: 'readingReminder', title: t('settings.readingReminder'), value: settings.readingReminderTime })}>
                    <Text style={styles.timeChip}>{settings.readingReminderTime}</Text>
                  </Pressable>
                ) : null}
                <Switch
                  value={settings.readingReminderEnabled}
                  onValueChange={(v) => { settings.setReadingReminderEnabled(v); void reschedule(); }}
                  trackColor={{ false: colors.border, true: colors.teal.bright }}
                  thumbColor={colors.text.primary}
                />
              </View>
            }
          />
        </View>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5 — App & About
        ═══════════════════════════════════════════════════════════════════ */}
        <SectionHeader title={t('settings.appSection')} />
        <View style={styles.card}>
          <Row
            label={t('settings.clearCache')}
            onPress={handleClearCache}
            chevron={false}
          />
          <Divider />
          <Row
            label={t('settings.resetApp')}
            onPress={handleResetOnboarding}
            chevron={false}
            destructive
          />
        </View>

        <SectionHeader title={t('settings.about')} />
        <View style={styles.card}>
          <Row label={t('settings.version')} value="1.0.0" chevron={false} />
          <Divider />
          <Row label={t('settings.madeWith')} chevron={false} />
        </View>

      </ScrollView>

      {/* ── Modals ─────────────────────────────────────────────────────────────── */}

      <LanguageModal
        visible={showLang}
        selected={language}
        onSelect={handleLanguageSelect}
        onClose={() => setShowLang(false)}
      />

      <SelectModal
        visible={showMethod}
        title={t('settings.method')}
        options={methodOptions}
        selected={currentMethod}
        isFr={isFr}
        onSelect={(k) => { setOnboardingData({ calculationMethod: k as CalculationMethodKey }); void reschedule(); }}
        onClose={() => setShowMethod(false)}
      />

      <SelectModal
        visible={showAthanSound}
        title={t('settings.athanSound')}
        options={athanSoundOptions}
        selected={settings.athanSoundId}
        isFr={isFr}
        onSelect={(k) => { settings.setAthanSoundId(k); void reschedule(); void previewSound(k); }}
        onClose={() => setShowAthanSound(false)}
      />

      <SelectModal
        visible={showFajrSound}
        title={t('settings.fajrSound')}
        options={fajrSoundOptions}
        selected={settings.fajrSoundId}
        isFr={isFr}
        onSelect={(k) => { settings.setFajrSoundId(k); void reschedule(); void previewSound(k); }}
        onClose={() => setShowFajrSound(false)}
      />

      {timePicker ? (
        <TimePickerModal
          visible={!!timePicker}
          title={timePicker.title}
          value={timePicker.value}
          onChange={(t) => {
            if (timePicker.key === 'adhkarMorning')   settings.setAdhkarMorningTime(t);
            if (timePicker.key === 'adhkarEvening')   settings.setAdhkarEveningTime(t);
            if (timePicker.key === 'dailyVerse')      settings.setDailyVerseTime(t);
            if (timePicker.key === 'readingReminder') settings.setReadingReminderTime(t);
            setTimePicker((prev) => prev ? { ...prev, value: t } : null);
            void reschedule();
          }}
          onClose={() => setTimePicker(null)}
        />
      ) : null}

    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: 16,
    paddingVertical:  12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn:  { width: 40, alignItems: 'flex-start' },
  backText: { fontFamily: fonts.latin, fontSize: 20, color: colors.text.secondary },
  headerTitle: {
    fontFamily: fonts.arabic,
    fontSize:   18,
    color:      colors.text.arabic,
    lineHeight: 28,
  },
  scroll: { paddingHorizontal: 16, paddingTop: 16 },

  sectionTitle: {
    fontFamily:    fonts.arabic,
    fontSize:      12,
    color:         colors.text.muted,
    letterSpacing: 0.5,
    marginBottom:  8,
    marginTop:     20,
    marginLeft:    4,
    lineHeight:    18,
  },
  subSectionTitle: {
    fontFamily:    fonts.arabic,
    fontSize:      13,
    color:         colors.teal.bright,
    marginBottom:  6,
    marginTop:     16,
    marginLeft:    4,
    lineHeight:    20,
  },
  card: {
    backgroundColor: colors.bg.card,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     colors.border,
    overflow:        'hidden',
  },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: 16 },

  // Row
  row: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: 16,
    paddingVertical:  12,
    minHeight:        52,
  },
  rowPressed:              { backgroundColor: colors.bg.cardHover },
  rowLabel:                { fontFamily: fonts.arabic, fontSize: 15, color: colors.text.primary, lineHeight: 24, flex: 1 },
  rowLabelDestructive:     { color: colors.error },
  rowRight:                { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowValue:                { fontFamily: fonts.arabic, fontSize: 13, color: colors.text.secondary, lineHeight: 20 },
  rowChevron:              { fontFamily: fonts.latin, fontSize: 20, color: colors.text.muted },

  // Sound row
  soundRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  playBtn:  { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.teal.DEFAULT, alignItems: 'center', justifyContent: 'center' },
  playBtnText: { fontFamily: fonts.latin, fontSize: 10, color: colors.teal.bright },

  // Stepper
  stepper:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepBtn:     { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.bg.primary, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontFamily: fonts.latin, fontSize: 16, color: colors.teal.bright, lineHeight: 20 },
  stepValue:   { fontFamily: fonts.arabic, fontSize: 13, color: colors.text.primary, minWidth: 40, textAlign: 'center', lineHeight: 20 },

  // Reminder chips
  chipsRow:   { paddingHorizontal: 16, paddingVertical: 12 },
  chipsLabel: { fontFamily: fonts.arabic, fontSize: 13, color: colors.text.secondary, lineHeight: 20, marginBottom: 8 },
  chips:      { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical:   6,
    borderRadius:      20,
    borderWidth:       1,
    borderColor:       colors.border,
    backgroundColor:   colors.bg.primary,
  },
  chipSelected:     { borderColor: colors.teal.bright, backgroundColor: `${colors.teal.DEFAULT}44` },
  chipText:         { fontFamily: fonts.arabic, fontSize: 12, color: colors.text.secondary, lineHeight: 18 },
  chipTextSelected: { color: colors.teal.bright },

  // Toggle group (12h / 24h)
  toggleGroup: { flexDirection: 'row', gap: 4 },
  toggleOption: {
    paddingHorizontal: 12,
    paddingVertical:   6,
    borderRadius:      8,
    borderWidth:       1,
    borderColor:       colors.border,
    backgroundColor:   colors.bg.primary,
  },
  toggleOptionSelected:     { borderColor: colors.teal.bright, backgroundColor: `${colors.teal.DEFAULT}44` },
  toggleOptionText:         { fontFamily: fonts.latin, fontSize: 12, color: colors.text.secondary },
  toggleOptionTextSelected: { color: colors.teal.bright },

  // Reminder right (switch + time chip)
  reminderRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeChip: {
    fontFamily:      fonts.latin,
    fontSize:        13,
    color:           colors.teal.bright,
    backgroundColor: `${colors.teal.DEFAULT}33`,
    paddingHorizontal: 10,
    paddingVertical:  4,
    borderRadius:    10,
    borderWidth:     1,
    borderColor:     colors.teal.DEFAULT,
    overflow:        'hidden',
  },

  // Modal
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(5,13,26,0.75)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor:    colors.bg.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal:  20,
    paddingTop:         12,
    paddingBottom:      40,
    borderTopWidth:     1,
    borderColor:        colors.border,
    maxHeight:          '80%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 16 },
  modalTitle: { fontFamily: fonts.arabic, fontSize: 17, color: colors.text.arabic, textAlign: 'center', lineHeight: 28, marginBottom: 16 },

  // Time picker
  timePickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginVertical: 16 },
  timePickerCol: { alignItems: 'center', gap: 8 },
  timePickerLabel: { fontFamily: fonts.arabic, fontSize: 13, color: colors.text.secondary, lineHeight: 20 },
  timeColon: { fontFamily: fonts.latin, fontSize: 32, color: colors.text.primary, marginTop: 16 },
  timeDisplay: { fontFamily: fonts.latin, fontSize: 40, color: colors.teal.bright, textAlign: 'center', letterSpacing: 2, marginBottom: 8 },
  doneBtn: { backgroundColor: colors.teal.DEFAULT, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  doneBtnText: { fontFamily: fonts.arabic, fontSize: 16, color: colors.teal.bright, lineHeight: 24 },

  // Select options
  optionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, marginBottom: 8, backgroundColor: colors.bg.primary },
  optionRowSelected: { backgroundColor: `${colors.teal.DEFAULT}33`, borderWidth: 1, borderColor: colors.teal.bright },
  optionLabel: { fontFamily: fonts.arabic, fontSize: 15, color: colors.text.primary, lineHeight: 24 },
  optionLabelSelected: { color: colors.teal.bright },
  optionSub: { fontFamily: fonts.arabic, fontSize: 12, color: colors.text.muted, lineHeight: 18, marginTop: 2 },
  optionCheck: { fontFamily: fonts.latin, fontSize: 18, color: colors.teal.bright, marginLeft: 8 },

  // Language grid
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 8 },
  langCard: { width: '47%', backgroundColor: colors.bg.primary, borderRadius: 16, borderWidth: 1, borderColor: colors.border, alignItems: 'center', paddingVertical: 20, paddingHorizontal: 12, gap: 6 },
  langCardSelected: { borderColor: colors.teal.bright, backgroundColor: `${colors.teal.DEFAULT}22` },
  langFlag:  { fontSize: 36 },
  langLabel: { fontFamily: fonts.arabic, fontSize: 16, color: colors.text.primary, lineHeight: 26, textAlign: 'center' },
  langLabelSelected: { color: colors.teal.bright },
  langSub:   { fontFamily: fonts.latin, fontSize: 12, color: colors.text.muted, textAlign: 'center' },
});
