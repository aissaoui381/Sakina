/**
 * Unified Onboarding Wizard — 2-step single-screen flow
 *
 * Step 0 → Language selection (Darija / Fusha / Français)
 * Step 1 → Location (auto-detect with 15-s timeout, or manual city picker)
 *
 * On completion:
 *   • Writes hasCompletedOnboarding = 'true' to AsyncStorage
 *   • Hydrates Zustand store with all collected data
 *   • router.replace('/(tabs)/home') — back-stack is cleared
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Reanimated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon, type IconName } from '@/components/ui/Icon';
import i18n, { type SupportedLanguage } from '@/lib/i18n';
import { useAppStore } from '@/stores/useAppStore';

// ─── Data ─────────────────────────────────────────────────────────────────────

interface LangOption {
  code:    SupportedLanguage;
  icon:    IconName;
  name:    string;
  sub:     string;
  isRTL:  boolean;
}

const LANGUAGES: LangOption[] = [
  { code: 'ar-DZ', icon: 'language', name: 'الدارجة',   sub: 'دارجة جزائرية',   isRTL: true  },
  { code: 'ar',    icon: 'language', name: 'العربية',    sub: 'العربية الفصحى',   isRTL: true  },
  { code: 'fr',    icon: 'language', name: 'Français',   sub: 'Langue française', isRTL: false },
];

const ALGERIAN_CITIES = [
  { nameAr: 'الجزائر',    nameFr: 'Alger',         lat: 36.7538, lng:  3.0588 },
  { nameAr: 'وهران',       nameFr: 'Oran',           lat: 35.6969, lng: -0.6331 },
  { nameAr: 'قسنطينة',   nameFr: 'Constantine',    lat: 36.3652, lng:  6.6147 },
  { nameAr: 'عنابة',       nameFr: 'Annaba',         lat: 36.9000, lng:  7.7667 },
  { nameAr: 'بسكرة',      nameFr: 'Biskra',         lat: 34.8500, lng:  5.7333 },
  { nameAr: 'سطيف',        nameFr: 'Sétif',          lat: 36.1904, lng:  5.4130 },
  { nameAr: 'تلمسان',    nameFr: 'Tlemcen',        lat: 34.8828, lng: -1.3150 },
  { nameAr: 'بجاية',       nameFr: 'Béjaïa',         lat: 36.7517, lng:  5.0564 },
  { nameAr: 'تيزي وزو', nameFr: 'Tizi Ouzou',     lat: 36.7167, lng:  4.0500 },
  { nameAr: 'باتنة',       nameFr: 'Batna',          lat: 35.5549, lng:  6.1740 },
  { nameAr: 'جيجل',        nameFr: 'Jijel',          lat: 36.8225, lng:  5.7658 },
  { nameAr: 'سكيكدة',    nameFr: 'Skikda',         lat: 36.8769, lng:  6.9083 },
  { nameAr: 'المدية',     nameFr: 'Médéa',          lat: 36.2636, lng:  2.7516 },
  { nameAr: 'البليدة',    nameFr: 'Blida',           lat: 36.4700, lng:  2.8300 },
  { nameAr: 'غرداية',    nameFr: 'Ghardaïa',       lat: 32.4903, lng:  3.6735 },
  { nameAr: 'تمنراست',   nameFr: 'Tamanrasset',    lat: 22.7852, lng:  5.5228 },
  { nameAr: 'الأغواط',   nameFr: 'Laghouat',       lat: 33.8000, lng:  2.8667 },
  { nameAr: 'المسيلة',   nameFr: "M'Sila",          lat: 35.7000, lng:  4.5500 },
  { nameAr: 'تبسة',        nameFr: 'Tébessa',        lat: 35.4000, lng:  8.1167 },
  { nameAr: 'بومرداس',   nameFr: 'Boumerdès',      lat: 36.7700, lng:  3.4700 },
  { nameAr: 'بريان',      nameFr: 'Berriane',       lat: 32.8270, lng:  3.7700 },
  { nameAr: 'ورقلة',      nameFr: 'Ouargla',        lat: 31.9539, lng:  5.3242 },
  { nameAr: 'إليزي',      nameFr: 'Illizi',          lat: 26.4831, lng:  8.4842 },
  { nameAr: 'الواد',      nameFr: 'El Oued',        lat: 33.3683, lng:  6.8631 },
  { nameAr: 'تندوف',      nameFr: 'Tindouf',        lat: 27.6721, lng: -8.1475 },
] as const;

type AlgerianCity = typeof ALGERIAN_CITIES[number];

// ─── Root wizard ──────────────────────────────────────────────────────────────

export default function OnboardingWizard() {
  const insets   = useSafeAreaInsets();
  const { setLanguage, setOnboardingData, setOnboarded } = useAppStore();

  // ── Step progression ──────────────────────────────────────────────────────

  const [step, setStep] = useState<0 | 1>(0);
  const slideX          = useSharedValue(0); // 0 = step-0 visible, -1 = step-1 visible

  const SCREEN_W = 400; // Close enough; real width handled via flex

  const sliderStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(slideX.value * SCREEN_W, { damping: 22, stiffness: 140 }) }],
  }));

  function advanceToStep1() {
    slideX.value = -1;
    runOnJS(setStep)(1);
  }

  function regressToStep0() {
    slideX.value = 0;
    runOnJS(setStep)(0);
  }

  // ── Step 0: Language ──────────────────────────────────────────────────────

  const [selectedLang, setSelectedLang] = useState<SupportedLanguage | null>(null);

  const handleLangSelect = useCallback((lang: SupportedLanguage) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedLang(lang);
    setLanguage(lang);
    void i18n.changeLanguage(lang);
    void AsyncStorage.setItem('userLanguage', lang);
  }, [setLanguage]);

  const handleNextStep = useCallback(() => {
    if (!selectedLang) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    advanceToStep1();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLang]);

  // ── Step 1: Location ──────────────────────────────────────────────────────

  type LocStatus = 'idle' | 'loading' | 'done' | 'denied';
  const [locStatus,   setLocStatus]   = useState<LocStatus>('idle');
  const [locCity,     setLocCity]     = useState('');
  const [locCoords,   setLocCoords]   = useState<{ lat: number; lng: number } | null>(null);
  const [cityModal,   setCityModal]   = useState(false);

  const handleAutoLocate = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLocStatus('loading');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocStatus('denied');
        setCityModal(true);
        return;
      }

      const pos = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<never>((_, rej) =>
          setTimeout(() => rej(new Error('timeout')), 15_000),
        ),
      ]);

      let city = '';
      try {
        const [place] = await Location.reverseGeocodeAsync({
          latitude:  pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        city = place?.city ?? place?.district ?? place?.subregion ?? place?.region ?? '';
      } catch { /* geocoding failed — coords are still valid */ }

      setLocCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setLocCity(city);
      setLocStatus('done');
      void AsyncStorage.setItem('userLocation', JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude, city }));
    } catch {
      setLocStatus('denied');
      setCityModal(true);
    }
  }, []);

  const handleCityPick = useCallback((city: AlgerianCity) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLocCoords({ lat: city.lat, lng: city.lng });
    setLocCity(city.nameAr);
    setLocStatus('done');
    setCityModal(false);
    void AsyncStorage.setItem('userLocation', JSON.stringify({ lat: city.lat, lng: city.lng, city: city.nameAr }));
  }, []);

  // ── Completion ────────────────────────────────────────────────────────────

  const [completing, setCompleting] = useState(false);
  const canComplete = selectedLang !== null && locCoords !== null;

  const handleComplete = useCallback(async () => {
    if (!canComplete || completing || !locCoords) return;
    setCompleting(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    setOnboardingData({
      latitude:          locCoords.lat,
      longitude:         locCoords.lng,
      city:              locCity,
      country:           'DZ',
      calculationMethod: 'muslimWorldLeague', // MWL — correct for Algeria
      madhab:            'shafi',              // Maliki Asr ≡ Shafi calculation
    });
    setOnboarded(true);
    await AsyncStorage.setItem('hasCompletedOnboarding', 'true');

    // Replace clears the back stack — user cannot go back to onboarding
    router.replace('/(tabs)/home' as never);
  }, [canComplete, completing, locCoords, locCity, setOnboardingData, setOnboarded]);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>

      {/* ── Step indicator ── */}
      <Reanimated.View entering={FadeIn.delay(50)} style={styles.stepsRow}>
        {([0, 1] as const).map((i) => (
          <View
            key={i}
            style={[
              styles.stepDot,
              step === i && styles.stepDotActive,
              step > i  && styles.stepDotDone,
            ]}
          />
        ))}
      </Reanimated.View>

      {/* ── App logo ── */}
      <Reanimated.View entering={FadeInDown.delay(80).springify().damping(18)} style={styles.logoWrap}>
        <View style={styles.logoCircle}>
          <AppIcon name="moon" size={34} color={colors.teal.bright} strokeWidth={1.5} />
        </View>
        <Text style={styles.appNameAr}>سكينة</Text>
        <Text style={styles.appNameLatin}>SAKINA</Text>
      </Reanimated.View>

      {/* ── Sliding step panes ── */}
      <View style={styles.sliderViewport}>
        <Reanimated.View style={[styles.sliderTrack, sliderStyle]}>

          {/* ── STEP 0: Language ── */}
          <View style={styles.pane}>
            <Reanimated.View entering={FadeInDown.delay(160).springify().damping(18)}>
              <Text style={styles.stepTitle}>اختار لغتك</Text>
              <Text style={styles.stepSub}>Choisis ta langue</Text>
            </Reanimated.View>

            <View style={styles.langList}>
              {LANGUAGES.map((lang, idx) => (
                <Reanimated.View
                  key={lang.code}
                  entering={FadeInDown.delay(220 + idx * 70).springify().damping(18)}
                >
                  <Pressable
                    onPress={() => handleLangSelect(lang.code)}
                    style={({ pressed }) => [
                      styles.langCard,
                      selectedLang === lang.code && styles.langCardSelected,
                      pressed && styles.langCardPressed,
                    ]}
                  >
                    <View style={styles.langIcon}>
                      <AppIcon name={lang.icon} size={22} color={selectedLang === lang.code ? colors.teal.bright : colors.text.secondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[
                        styles.langName,
                        lang.isRTL && { fontFamily: fonts.arabic, fontSize: 18, lineHeight: 28 },
                      ]}>
                        {lang.name}
                      </Text>
                      <Text style={[
                        styles.langSub,
                        lang.isRTL && { fontFamily: fonts.arabic, fontSize: 12, lineHeight: 20 },
                      ]}>
                        {lang.sub}
                      </Text>
                    </View>
                    {selectedLang === lang.code && (
                      <View style={styles.checkCircle}>
                        <AppIcon name="check" size={13} color="#fff" strokeWidth={3} />
                      </View>
                    )}
                  </Pressable>
                </Reanimated.View>
              ))}
            </View>

            <Reanimated.View entering={FadeInUp.delay(440).springify().damping(18)}>
              <Pressable
                onPress={handleNextStep}
                disabled={!selectedLang}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  !selectedLang && styles.primaryBtnDisabled,
                  pressed && selectedLang && styles.primaryBtnPressed,
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {selectedLang === 'fr' ? 'Continuer →' : 'متابعة ←'}
                </Text>
              </Pressable>
            </Reanimated.View>
          </View>

          {/* ── STEP 1: Location ── */}
          <View style={styles.pane}>
            <View style={styles.stepHeader}>
              <Pressable onPress={regressToStep0} hitSlop={10} style={styles.backBtn}>
                <Text style={styles.backBtnText}>→</Text>
              </Pressable>
              <Text style={styles.stepTitle}>
                {selectedLang === 'fr' ? 'Votre position' : 'حدد موقعك'}
              </Text>
              <View style={{ width: 36 }} />
            </View>
            <Text style={styles.stepSub}>
              {selectedLang === 'fr'
                ? 'Pour des horaires de prière précis'
                : 'لحساب أوقات الصلاة والقبلة بدقة'}
            </Text>

            {/* Status area */}
            {locStatus === 'done' && (
              <Reanimated.View entering={FadeInDown.springify().damping(18)} style={styles.locDoneCard}>
                <AppIcon name="location" size={24} color={colors.teal.bright} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.locDoneCity}>{locCity || 'موقع محدد'}</Text>
                  <Text style={styles.locDoneCoords}>
                    {locCoords?.lat.toFixed(4)}°N  {locCoords?.lng.toFixed(4)}°E
                  </Text>
                </View>
                <Pressable onPress={() => setCityModal(true)} hitSlop={8}>
                  <Text style={styles.locChangeBtn}>
                    {selectedLang === 'fr' ? 'Changer' : 'تغيير'}
                  </Text>
                </Pressable>
              </Reanimated.View>
            )}

            {locStatus !== 'done' && (
              <>
                {/* Auto-detect button */}
                <Pressable
                  onPress={() => void handleAutoLocate()}
                  disabled={locStatus === 'loading'}
                  style={({ pressed }) => [
                    styles.locAutoBtn,
                    pressed && styles.primaryBtnPressed,
                  ]}
                >
                  {locStatus === 'loading' ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <AppIcon name="location" size={18} color="#fff" />
                      <Text style={styles.locAutoBtnText}>
                        {selectedLang === 'fr'
                          ? 'Détecter automatiquement'
                          : 'تحديد الموقع تلقائياً'}
                      </Text>
                    </>
                  )}
                </Pressable>

                {/* Divider */}
                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>
                    {selectedLang === 'fr' ? 'ou' : 'أو'}
                  </Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Manual city picker */}
                <Pressable
                  onPress={() => setCityModal(true)}
                  style={({ pressed }) => [styles.locManualBtn, pressed && { opacity: 0.7 }]}
                >
                  <Text style={styles.locManualBtnText}>
                    {selectedLang === 'fr' ? 'Choisir ma ville' : 'اختار مدينتك'}
                  </Text>
                </Pressable>

                {locStatus === 'denied' && (
                  <Text style={styles.deniedHint}>
                    {selectedLang === 'fr'
                      ? 'Permission refusée — choisissez votre ville ci-dessous'
                      : 'تم رفض الإذن — اختر مدينتك من القائمة'}
                  </Text>
                )}
              </>
            )}

            {/* Complete CTA */}
            <Pressable
              onPress={() => void handleComplete()}
              disabled={!canComplete || completing}
              style={({ pressed }) => [
                styles.primaryBtn,
                styles.ctaBtn,
                (!canComplete || completing) && styles.primaryBtnDisabled,
                pressed && canComplete && styles.primaryBtnPressed,
              ]}
            >
              {completing ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {selectedLang === 'fr' ? 'Commencer le voyage' : 'ابدأ رحلتك'}
                </Text>
              )}
            </Pressable>
          </View>
        </Reanimated.View>
      </View>

      {/* ── City picker modal ── */}
      <CityModal
        open={cityModal}
        isFr={selectedLang === 'fr'}
        onSelect={handleCityPick}
        onClose={() => setCityModal(false)}
      />
    </View>
  );
}

// ─── City picker modal ────────────────────────────────────────────────────────

function CityModal({
  open,
  isFr,
  onSelect,
  onClose,
}: {
  open: boolean;
  isFr: boolean;
  onSelect: (city: AlgerianCity) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? ALGERIAN_CITIES.filter((c) =>
        c.nameAr.includes(query.trim()) ||
        c.nameFr.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : ALGERIAN_CITIES;

  return (
    <Modal
      visible={open}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.modalRoot, { paddingTop: insets.top + 8, paddingBottom: insets.bottom }]}>
        {/* Header */}
        <View style={styles.modalHeader}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.modalClose}>
            <AppIcon name="close" size={22} color={colors.text.secondary} />
          </Pressable>
          <Text style={styles.modalTitle}>
            {isFr ? 'Choisir une ville' : 'اختار مدينتك'}
          </Text>
          <View style={{ width: 36 }} />
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <View style={styles.searchIcon}>
            <AppIcon name="search" size={18} color={colors.text.muted} />
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={isFr ? 'Rechercher...' : 'بحث...'}
            placeholderTextColor={colors.text.muted}
            style={styles.searchInput}
          />
        </View>

        {/* City list */}
        <FlatList
          data={filtered as unknown as AlgerianCity[]}
          keyExtractor={(item) => item.nameAr}
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onSelect(item)}
              style={({ pressed }) => [
                styles.cityRow,
                pressed && { backgroundColor: colors.bg.cardHover },
              ]}
            >
              <Text style={styles.cityNameAr}>{item.nameAr}</Text>
              <Text style={styles.cityNameFr}>{item.nameFr}</Text>
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex:            1,
    backgroundColor: colors.bg.primary,
    paddingHorizontal: 16,
  },

  // Step dots
  stepsRow: {
    flexDirection:  'row',
    justifyContent: 'center',
    gap:            10,
    marginBottom:   12,
  },
  stepDot: {
    width:  28, height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  stepDotActive: {
    backgroundColor: colors.teal.bright,
    width: 40,
  },
  stepDotDone: {
    backgroundColor: colors.teal.DEFAULT,
  },

  // Logo
  logoWrap: {
    alignItems:  'center',
    gap:          3,
    marginBottom: 16,
  },
  logoCircle: {
    width:           64,
    height:          64,
    borderRadius:    32,
    backgroundColor: colors.bg.card,
    borderWidth:     1.5,
    borderColor:     colors.teal.bright,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    6,
  },
  logoEmoji:    { fontSize: 30 },
  appNameAr: {
    fontFamily: fonts.arabic,
    fontSize:   26,
    color:      colors.text.arabic,
    lineHeight: 38,
  },
  appNameLatin: {
    fontFamily:    fonts.latin,
    fontSize:      10,
    color:         colors.teal.bright,
    letterSpacing: 5,
  },

  // Slider
  sliderViewport: { flex: 1, overflow: 'hidden' },
  sliderTrack: {
    flex:          1,
    flexDirection: 'row',
    width:         '200%',
  },
  pane: {
    flex:           1,
    justifyContent: 'center',
    gap:            16,
    paddingRight:   8,
  },

  // Step text
  stepHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   4,
  },
  backBtn: {
    width:  36, height: 36,
    alignItems:     'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.card,
    borderRadius:    18,
    borderWidth:     1,
    borderColor:     colors.border,
  },
  backBtnText: { color: colors.text.secondary, fontSize: 18 },
  stepTitle: {
    fontFamily: fonts.arabic,
    fontSize:   22,
    fontWeight: '700',
    color:      colors.text.arabic,
    lineHeight: 34,
    textAlign:  'center',
  },
  stepSub: {
    fontFamily: fonts.latin,
    fontSize:   13,
    color:      colors.text.secondary,
    textAlign:  'center',
    marginTop:  -8,
  },

  // Language cards
  langList: { gap: 10 },
  langCard: {
    flexDirection:    'row',
    alignItems:       'center',
    backgroundColor:  colors.bg.card,
    borderRadius:     16,
    borderWidth:      1,
    borderColor:      colors.border,
    paddingVertical:  14,
    paddingHorizontal: 16,
    gap:              14,
  },
  langCardSelected: {
    borderColor:     colors.teal.bright,
    backgroundColor: `${colors.teal.DEFAULT}55`,
  },
  langCardPressed: {
    backgroundColor: colors.bg.cardHover,
  },
  langIcon: { width: 32, alignItems: 'center' },
  langName: {
    fontFamily: fonts.latin,
    fontSize:   17,
    fontWeight: '700',
    color:      colors.text.primary,
  },
  langSub: {
    fontFamily: fonts.latin,
    fontSize:   12,
    color:      colors.teal.bright,
    marginTop:  1,
  },
  checkCircle: {
    width:           22,
    height:          22,
    borderRadius:    11,
    backgroundColor: colors.teal.bright,
    alignItems:      'center',
    justifyContent:  'center',
  },

  // Location
  locAutoBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    backgroundColor: colors.teal.bright,
    borderRadius:    14,
    paddingVertical: 16,
    gap:             10,
  },
  locAutoBtnText: {
    fontFamily: fonts.arabic,
    fontSize:   15,
    fontWeight: '700',
    color:      '#fff',
    lineHeight: 22,
  },
  dividerRow: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            12,
    marginVertical: -4,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      colors.text.muted,
    lineHeight: 22,
  },
  locManualBtn: {
    borderWidth:     1,
    borderColor:     colors.teal.bright,
    borderRadius:    14,
    paddingVertical: 14,
    alignItems:      'center',
    backgroundColor: `${colors.teal.DEFAULT}33`,
  },
  locManualBtnText: {
    fontFamily: fonts.arabic,
    fontSize:   14,
    color:      colors.teal.bright,
    lineHeight: 22,
  },
  deniedHint: {
    fontFamily: fonts.arabic,
    fontSize:   12,
    color:      colors.warning,
    textAlign:  'center',
    lineHeight: 20,
  },
  locDoneCard: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             12,
    backgroundColor: `${colors.teal.DEFAULT}44`,
    borderWidth:     1,
    borderColor:     colors.teal.bright,
    borderRadius:    14,
    padding:         14,
  },
  locDoneCity: {
    fontFamily: fonts.arabic,
    fontSize:   16,
    color:      colors.text.arabic,
    lineHeight: 26,
  },
  locDoneCoords: {
    fontFamily: fonts.latin,
    fontSize:   11,
    color:      colors.text.muted,
  },
  locChangeBtn: {
    fontFamily: fonts.arabic,
    fontSize:   13,
    color:      colors.teal.bright,
    lineHeight: 22,
  },

  // CTA button
  primaryBtn: {
    backgroundColor: colors.teal.bright,
    borderRadius:    14,
    paddingVertical: 16,
    alignItems:      'center',
    justifyContent:  'center',
    flexDirection:   'row',
    gap:             8,
  },
  primaryBtnDisabled: {
    backgroundColor: colors.teal.DEFAULT,
    opacity:         0.5,
  },
  primaryBtnPressed: {
    opacity:         0.85,
    transform:       [{ scale: 0.98 }],
  },
  primaryBtnText: {
    fontFamily: fonts.arabic,
    fontSize:   16,
    fontWeight: '700',
    color:      '#fff',
    lineHeight: 24,
  },
  ctaBtn: { marginTop: 8 },

  // Modal
  modalRoot: {
    flex:            1,
    backgroundColor: colors.bg.primary,
  },
  modalHeader: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: 16,
    paddingVertical:   12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalClose: {
    width:          36,
    height:         36,
    alignItems:     'center',
    justifyContent: 'center',
  },
  modalCloseText: { color: colors.text.secondary, fontSize: 16 },
  modalTitle: {
    fontFamily: fonts.arabic,
    fontSize:   17,
    color:      colors.text.arabic,
    lineHeight: 26,
  },
  searchWrap: {
    flexDirection:    'row',
    alignItems:       'center',
    margin:           16,
    paddingHorizontal: 14,
    paddingVertical:   10,
    backgroundColor:  colors.bg.card,
    borderRadius:     12,
    borderWidth:      1,
    borderColor:      colors.border,
    gap:              10,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex:       1,
    fontFamily: fonts.arabic,
    fontSize:   15,
    color:      colors.text.primary,
    lineHeight: 22,
  },
  cityRow: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingVertical:  14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cityNameAr: {
    fontFamily: fonts.arabic,
    fontSize:   16,
    color:      colors.text.arabic,
    lineHeight: 26,
  },
  cityNameFr: {
    fontFamily: fonts.latin,
    fontSize:   13,
    color:      colors.text.secondary,
  },
});
