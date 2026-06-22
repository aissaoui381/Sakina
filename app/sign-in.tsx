/**
 * Email-code (OTP) sign-in / sign-up.
 *
 * One screen handles both: enter email → Clerk emails a 6-digit code → verify.
 * No passwords, no OAuth redirect setup — works identically on web and native.
 * Signing in is OPTIONAL: it only enables cloud sync. The app is fully usable
 * signed out (local-first).
 */
import { useSignIn, useSignUp } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon } from '@/components/ui/Icon';

type Step = 'email' | 'code';
type Mode = 'signIn' | 'signUp';

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { t }  = useTranslation();
  const { isLoaded: siLoaded, signIn, setActive: setActiveSignIn } = useSignIn();
  const { isLoaded: suLoaded, signUp, setActive: setActiveSignUp } = useSignUp();

  const [step,    setStep]    = useState<Step>('email');
  const [mode,    setMode]    = useState<Mode>('signIn');
  const [email,   setEmail]   = useState('');
  const [code,    setCode]    = useState('');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const ready = siLoaded && suLoaded;

  // ── Step 1: submit email → send a code ──────────────────────────────────────
  const submitEmail = useCallback(async () => {
    if (!ready || !signIn || !signUp) return;
    const addr = email.trim();
    if (!addr.includes('@')) { setError('Email invalide'); return; }

    setLoading(true);
    setError(null);
    try {
      // Try existing-user sign-in first.
      const attempt = await signIn.create({ identifier: addr });
      const factor = attempt.supportedFirstFactors?.find(
        (f): f is typeof f & { emailAddressId: string } =>
          f.strategy === 'email_code' && 'emailAddressId' in f,
      );
      if (!factor) throw new Error('email_code unavailable');

      await signIn.prepareFirstFactor({
        strategy: 'email_code',
        emailAddressId: factor.emailAddressId,
      });
      setMode('signIn');
      setStep('code');
    } catch {
      // New user → sign-up with email verification.
      try {
        await signUp.create({ emailAddress: addr });
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setMode('signUp');
        setStep('code');
      } catch (e) {
        setError(clerkError(e));
      }
    } finally {
      setLoading(false);
    }
  }, [ready, signIn, signUp, email]);

  // ── Step 2: submit the 6-digit code → activate session ──────────────────────
  const submitCode = useCallback(async () => {
    if (!ready || !signIn || !signUp) return;
    const c = code.trim();
    if (c.length < 4) { setError('Code invalide'); return; }

    setLoading(true);
    setError(null);
    try {
      if (mode === 'signIn') {
        const res = await signIn.attemptFirstFactor({ strategy: 'email_code', code: c });
        if (res.status === 'complete') {
          await setActiveSignIn!({ session: res.createdSessionId });
          router.back();
          return;
        }
      } else {
        const res = await signUp.attemptEmailAddressVerification({ code: c });
        if (res.status === 'complete') {
          await setActiveSignUp!({ session: res.createdSessionId });
          router.back();
          return;
        }
      }
      setError('Code incorrect, réessaye');
    } catch (e) {
      setError(clerkError(e));
    } finally {
      setLoading(false);
    }
  }, [ready, signIn, signUp, code, mode, setActiveSignIn, setActiveSignUp]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{t('common.settings')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.iconCircle}>
          <AppIcon name="cloud" size={32} color={colors.teal.bright} />
        </View>

        <Text style={styles.title}>المزامنة السحابية</Text>
        <Text style={styles.subtitle}>
          Connecte-toi pour sauvegarder tes prières, favoris et progrès.
        </Text>

        {step === 'email' ? (
          <>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="toi@exemple.com"
              placeholderTextColor={colors.text.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              style={styles.input}
              editable={!loading}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PrimaryButton label="إرسال الرمز" loading={loading} disabled={!ready} onPress={submitEmail} />
          </>
        ) : (
          <>
            <Text style={styles.label}>الرمز · Code envoyé à {email}</Text>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="123456"
              placeholderTextColor={colors.text.muted}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              maxLength={6}
              style={[styles.input, styles.codeInput]}
              editable={!loading}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PrimaryButton label="تأكيد" loading={loading} disabled={!ready} onPress={submitCode} />
            <Pressable onPress={() => { setStep('email'); setCode(''); setError(null); }} hitSlop={8}>
              <Text style={styles.linkText}>← تغيير البريد</Text>
            </Pressable>
          </>
        )}

        <Text style={styles.disclaimer}>
          المزامنة اختيارية · L&apos;app marche sans compte
        </Text>
      </ScrollView>
    </View>
  );
}

// ─── Bits ────────────────────────────────────────────────────────────────────

function PrimaryButton({
  label, loading, disabled, onPress,
}: { label: string; loading: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [
        styles.btn,
        (loading || disabled) && styles.btnDisabled,
        pressed && styles.btnPressed,
      ]}
    >
      {loading
        ? <ActivityIndicator color={colors.white} />
        : <Text style={styles.btnText}>{label}</Text>}
    </Pressable>
  );
}

function clerkError(e: unknown): string {
  const err = e as { errors?: { message?: string }[]; message?: string };
  return err?.errors?.[0]?.message ?? err?.message ?? 'Une erreur est survenue';
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: colors.bg.primary },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  backBtn:  { width: 40, alignItems: 'flex-start' },
  backText: { fontFamily: fonts.latin, fontSize: 20, color: colors.text.secondary },
  headerTitle: { fontFamily: fonts.arabic, fontSize: 18, color: colors.text.arabic, lineHeight: 28 },

  scroll: { paddingHorizontal: 24, paddingTop: 32, alignItems: 'stretch' },

  iconCircle: {
    width: 72, height: 72, borderRadius: 36, alignSelf: 'center',
    backgroundColor: colors.bg.card, borderWidth: 1.5, borderColor: colors.teal.bright,
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  iconEmoji: { fontSize: 32 },

  title: {
    fontFamily: fonts.arabic, fontSize: 24, color: colors.text.arabic,
    textAlign: 'center', lineHeight: 38, marginBottom: 6,
  },
  subtitle: {
    fontFamily: fonts.latin, fontSize: 14, color: colors.text.secondary,
    textAlign: 'center', lineHeight: 20, marginBottom: 28,
  },

  label: { fontFamily: fonts.arabic, fontSize: 14, color: colors.text.secondary, marginBottom: 8, lineHeight: 22 },
  input: {
    backgroundColor: colors.bg.input, borderWidth: 1, borderColor: colors.border,
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
    fontFamily: fonts.latin, fontSize: 16, color: colors.text.primary, marginBottom: 16,
  },
  codeInput: { textAlign: 'center', letterSpacing: 8, fontSize: 24 },

  error: { fontFamily: fonts.latin, fontSize: 13, color: colors.error, marginBottom: 12, marginTop: -4 },

  btn: {
    backgroundColor: colors.teal.bright, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center', marginTop: 4,
  },
  btnPressed:  { opacity: 0.85 },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontFamily: fonts.arabic, fontSize: 17, color: colors.white, lineHeight: 26 },

  linkText: { fontFamily: fonts.arabic, fontSize: 14, color: colors.teal.bright, textAlign: 'center', marginTop: 18, lineHeight: 22 },

  disclaimer: {
    fontFamily: fonts.latin, fontSize: 12, color: colors.text.muted,
    textAlign: 'center', marginTop: 32, lineHeight: 18,
  },
});
