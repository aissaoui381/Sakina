/**
 * Zakat Calculator
 *
 * Computes Zakat al-Mal (2.5%) on total wealth above the nisab threshold.
 * Nisab = 85g of gold × current gold price (manually maintained constant).
 * No external API — fully offline.
 */

import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon } from '@/components/ui/Icon';
import { useAppStore } from '@/stores/useAppStore';

// ─── Constants ─────────────────────────────────────────────────────────────────

// Gold price in DZD per gram — update this periodically in code.
// Source: Banque d'Algérie reference rate (update when releasing a new version).
const GOLD_PRICE_DZD_PER_GRAM = 22_000; // ~May 2025
const NISAB_GRAMS_GOLD        = 85;     // 85g of gold (Hanafi / majority opinion)
const NISAB_DZD               = GOLD_PRICE_DZD_PER_GRAM * NISAB_GRAMS_GOLD;
const ZAKAT_RATE              = 0.025;

// Format as currency without fraction if whole number
function fmt(v: number): string {
  if (v === 0) return '0';
  return Math.round(v).toLocaleString('fr-DZ');
}

function parseNum(s: string): number {
  const n = parseFloat(s.replace(/[^\d.]/g, ''));
  return isNaN(n) ? 0 : n;
}

// ─── Input row ─────────────────────────────────────────────────────────────────

interface InputRowProps {
  label:     string;
  sublabel?: string;
  value:     string;
  onChange:  (v: string) => void;
  currency:  string;
}

function InputRow({ label, sublabel, value, onChange, currency }: InputRowProps) {
  return (
    <View style={styles.inputRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.inputLabel}>{label}</Text>
        {sublabel ? <Text style={styles.inputSublabel}>{sublabel}</Text> : null}
      </View>
      <View style={styles.inputBox}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChange}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.text.muted}
          returnKeyType="done"
        />
        <Text style={styles.inputCurrency}>{currency}</Text>
      </View>
    </View>
  );
}

// ─── Main screen ────────────────────────────────────────────────────────────────

export default function ZakatScreen() {
  const insets   = useSafeAreaInsets();
  const language = useAppStore((s) => s.language);
  const isFr     = language === 'fr';

  const [cash,        setCash]        = useState('');
  const [gold,        setGold]        = useState('');   // grams
  const [silver,      setSilver]      = useState('');   // grams
  const [investments, setInvestments] = useState('');
  const [debt,        setDebt]        = useState('');

  // Gold price per gram (DZD)
  const SILVER_PRICE_DZD = 270; // ~May 2025 per gram

  const totalWealth = useMemo(() => {
    const cashVal       = parseNum(cash);
    const goldVal       = parseNum(gold) * GOLD_PRICE_DZD_PER_GRAM;
    const silverVal     = parseNum(silver) * SILVER_PRICE_DZD;
    const investVal     = parseNum(investments);
    const debtVal       = parseNum(debt);
    return Math.max(0, cashVal + goldVal + silverVal + investVal - debtVal);
  }, [cash, gold, silver, investments, debt]);

  const zakatDue   = useMemo(() =>
    totalWealth >= NISAB_DZD ? totalWealth * ZAKAT_RATE : 0,
  [totalWealth]);

  const aboveNisab = totalWealth >= NISAB_DZD && totalWealth > 0;

  const handleReset = useCallback(() => {
    setCash('');
    setGold('');
    setSilver('');
    setInvestments('');
    setDebt('');
  }, []);

  const currency = 'دج';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>

      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{isFr ? 'Calculateur Zakat' : 'حاسبة الزكاة'}</Text>
        <Pressable onPress={handleReset} hitSlop={12}>
          <Text style={styles.resetText}>{isFr ? 'Réinit.' : 'إعادة'}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* Nisab info */}
        <Animated.View entering={FadeInDown.delay(80).springify().damping(18)} style={[styles.nisabCard, aboveNisab ? styles.nisabCardGreen : styles.nisabCardAmber]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nisabLabel}>{isFr ? 'Seuil nisab (85g or)' : 'نصاب الزكاة (85 جرام ذهب)'}</Text>
            <Text style={styles.nisabValue}>{fmt(NISAB_DZD)} {currency}</Text>
          </View>
          <View style={styles.nisabStatusRow}>
            {totalWealth !== 0 && (
              <AppIcon
                name={aboveNisab ? 'check' : 'close'}
                size={14}
                color={aboveNisab ? colors.success : colors.error}
                strokeWidth={2.5}
              />
            )}
            <Text style={styles.nisabStatus}>
              {totalWealth === 0
                ? '?'
                : aboveNisab
                ? (isFr ? 'Au-dessus' : 'فوق النصاب')
                : (isFr ? 'En-dessous' : 'دون النصاب')}
            </Text>
          </View>
        </Animated.View>

        {/* Input section */}
        <Animated.View entering={FadeInDown.delay(160).springify().damping(18)}>
        <Text style={styles.sectionLabel}>
          {isFr ? 'Votre richesse' : 'ثروتك'}
        </Text>
        <View style={styles.card}>
          <InputRow
            label={isFr ? 'Liquide & épargne' : 'نقد وتوفير'}
            value={cash}
            onChange={setCash}
            currency={currency}
          />
          <View style={styles.divider} />
          <InputRow
            label={isFr ? 'Or' : 'ذهب'}
            sublabel={isFr ? `${fmt(GOLD_PRICE_DZD_PER_GRAM)} دج/g` : `${fmt(GOLD_PRICE_DZD_PER_GRAM)} دج/جرام`}
            value={gold}
            onChange={setGold}
            currency={isFr ? 'g' : 'جرام'}
          />
          <View style={styles.divider} />
          <InputRow
            label={isFr ? 'Argent' : 'فضة'}
            sublabel={isFr ? `${fmt(SILVER_PRICE_DZD)} دج/g` : `${fmt(SILVER_PRICE_DZD)} دج/جرام`}
            value={silver}
            onChange={setSilver}
            currency={isFr ? 'g' : 'جرام'}
          />
          <View style={styles.divider} />
          <InputRow
            label={isFr ? 'Investissements' : 'استثمارات'}
            sublabel={isFr ? 'Actions, fonds, loyers...' : 'أسهم، صناديق، إيجار...'}
            value={investments}
            onChange={setInvestments}
            currency={currency}
          />
        </View>
        </Animated.View>

        {/* Deductions */}
        <Animated.View entering={FadeInDown.delay(240).springify().damping(18)}>
        <Text style={styles.sectionLabel}>
          {isFr ? 'Déductions (dettes immédiates)' : 'خصومات (ديون مستحقة)'}
        </Text>
        <View style={styles.card}>
          <InputRow
            label={isFr ? 'Dettes à court terme' : 'ديون قصيرة الأجل'}
            value={debt}
            onChange={setDebt}
            currency={currency}
          />
        </View>
        </Animated.View>

        {/* Result */}
        <Animated.View entering={FadeInDown.delay(320).springify().damping(18)} style={[styles.resultCard, aboveNisab ? styles.resultCardActive : null]}>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>{isFr ? 'Richesse totale nette' : 'إجمالي الثروة'}</Text>
            <Text style={styles.resultValue}>{fmt(totalWealth)} {currency}</Text>
          </View>
          <View style={styles.resultDivider} />
          <View style={styles.resultRow}>
            <View>
              <Text style={styles.resultLabelBig}>{isFr ? 'Zakat due (2.5%)' : 'الزكاة المستحقة (2.5%)'}</Text>
              {!aboveNisab && totalWealth > 0 ? (
                <Text style={styles.resultSub}>
                  {isFr ? 'Richesse sous le nisab' : 'الثروة دون النصاب'}
                </Text>
              ) : null}
            </View>
            <Text style={[styles.resultZakat, aboveNisab && styles.resultZakatActive]}>
              {fmt(zakatDue)} {currency}
            </Text>
          </View>
        </Animated.View>

        {/* Disclaimer */}
        <Animated.View entering={FadeInDown.delay(400).springify().damping(18)} style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>
            {isFr
              ? `Prix or utilisé: ${fmt(GOLD_PRICE_DZD_PER_GRAM)} DZD/g — mis à jour manuellement. Consultez un savant pour confirmer les calculs.`
              : `سعر الذهب المستخدم: ${fmt(GOLD_PRICE_DZD_PER_GRAM)} دج/جرام — يُحدَّث يدوياً. استشر عالماً للتأكد من الحسابات.`}
          </Text>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: 16,
    paddingVertical:  12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn:     { width: 40, alignItems: 'flex-start' },
  backText:    { fontFamily: fonts.latin, fontSize: 20, color: colors.text.secondary },
  headerTitle: { fontFamily: fonts.arabic, fontSize: 18, color: colors.text.arabic, lineHeight: 28 },
  resetText:   { fontFamily: fonts.arabic, fontSize: 14, color: colors.teal.bright, lineHeight: 22 },
  scroll:      { padding: 16, gap: 12 },

  nisabCard: {
    borderRadius:  16,
    borderWidth:   1,
    padding:       16,
    flexDirection: 'row',
    alignItems:    'center',
    gap:           12,
    marginBottom:  4,
  },
  nisabCardAmber: { borderColor: `${colors.warning}66`, backgroundColor: `${colors.warning}11` },
  nisabCardGreen: { borderColor: `${colors.success}66`, backgroundColor: `${colors.success}11` },
  nisabLabel:  { fontFamily: fonts.arabic, fontSize: 13, color: colors.text.secondary, lineHeight: 20 },
  nisabValue:  { fontFamily: fonts.latin, fontSize: 18, color: colors.text.primary, fontWeight: '600', marginTop: 2 },
  nisabStatus: { fontFamily: fonts.arabic, fontSize: 13, color: colors.text.secondary, lineHeight: 20 },
  nisabStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },

  sectionLabel: {
    fontFamily:    fonts.arabic,
    fontSize:      12,
    color:         colors.text.muted,
    letterSpacing: 0.5,
    marginBottom:  6,
    marginLeft:    4,
    lineHeight:    18,
    marginTop:     4,
  },

  card: {
    backgroundColor: colors.bg.card,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     colors.border,
    overflow:        'hidden',
    marginBottom:    4,
  },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: 16 },

  inputRow: {
    flexDirection:    'row',
    alignItems:       'center',
    paddingHorizontal: 16,
    paddingVertical:  12,
    gap:              12,
    minHeight:        56,
  },
  inputLabel:    { fontFamily: fonts.arabic, fontSize: 15, color: colors.text.primary, lineHeight: 24 },
  inputSublabel: { fontFamily: fonts.latin, fontSize: 11, color: colors.text.muted },
  inputBox: {
    flexDirection: 'row',
    alignItems:    'center',
    backgroundColor: colors.bg.primary,
    borderRadius:  10,
    borderWidth:   1,
    borderColor:   colors.border,
    paddingHorizontal: 10,
    gap:           4,
  },
  input: {
    fontFamily: fonts.latin,
    fontSize:   15,
    color:      colors.text.primary,
    minWidth:   80,
    maxWidth:   120,
    paddingVertical: 8,
    textAlign:  'right',
  },
  inputCurrency: { fontFamily: fonts.arabic, fontSize: 12, color: colors.text.muted, lineHeight: 20 },

  resultCard: {
    backgroundColor: colors.bg.card,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     colors.border,
    padding:         20,
    gap:             12,
    marginTop:       4,
  },
  resultCardActive: { borderColor: colors.gold + '88', backgroundColor: `${colors.gold}11` },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resultDivider: { height: 1, backgroundColor: colors.border },
  resultLabel:   { fontFamily: fonts.arabic, fontSize: 14, color: colors.text.secondary, lineHeight: 22 },
  resultValue:   { fontFamily: fonts.latin, fontSize: 16, color: colors.text.primary },
  resultLabelBig: { fontFamily: fonts.arabic, fontSize: 16, color: colors.text.arabic, lineHeight: 26 },
  resultSub:     { fontFamily: fonts.arabic, fontSize: 12, color: colors.text.muted, lineHeight: 18 },
  resultZakat:   { fontFamily: fonts.latin, fontSize: 22, color: colors.text.muted, fontWeight: '700' },
  resultZakatActive: { color: colors.gold },

  disclaimer: {
    padding:     14,
    borderRadius: 12,
    backgroundColor: colors.bg.card,
    borderWidth:  1,
    borderColor:  colors.border,
    marginTop:   4,
  },
  disclaimerText: {
    fontFamily: fonts.arabic,
    fontSize:   11,
    color:      colors.text.muted,
    lineHeight: 18,
    textAlign:  'center',
  },
});
