import AsyncStorage from '@react-native-async-storage/async-storage';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { ConvexReactClient, useConvexAuth, useMutation } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { I18nextProvider } from 'react-i18next';

import i18n from '@/lib/i18n';
import { tokenCache } from '@/lib/tokenCache';
// Side-effect import: defines the headless reschedule task at module-eval time
// so the OS can resolve it when it wakes us in the background.
import { registerRescheduleTask } from '@/lib/backgroundReschedule';
import { useAthan } from '@/hooks/useAthan';
import { AthanOverlay } from '@/components/AthanOverlay';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner, useNetworkStatus } from '@/components/OfflineBanner';
import { api } from '@/convex/_generated/api';
import { useAppStore } from '@/stores/useAppStore';
import { useTheme } from '@/hooks/useTheme';
import { useSettingsStore } from '@/stores/useSettingsStore';

// Keep the splash screen visible while fonts load and we check onboarding status.
void SplashScreen.preventAutoHideAsync();

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL ?? '';
const convex = new ConvexReactClient(convexUrl, { unsavedChangesWarning: false });

const clerkPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Amiri:         require('../assets/fonts/Amiri.ttf'),
    'KFGQPC-Hafs': require('../assets/fonts/KFGQPC-Hafs.ttf'),
    Inter:         require('../assets/fonts/Inter.ttf'),
  });

  const [isBootstrapped, setIsBootstrapped]         = useState(false);
  const [initiallyOnboarded, setInitiallyOnboarded] = useState(false);

  // Bootstrap: check onboarding flag from AsyncStorage before revealing the app.
  // Only runs after fonts are ready so we never flash an unstyled screen.
  useEffect(() => {
    if (!fontsLoaded) return;
    async function bootstrap() {
      try {
        const val = await AsyncStorage.getItem('hasCompletedOnboarding');
        setInitiallyOnboarded(val === 'true');
      } catch {
        // AsyncStorage unavailable — treat as first launch
      } finally {
        setIsBootstrapped(true);
        void SplashScreen.hideAsync();
      }
    }
    void bootstrap();
  }, [fontsLoaded]);

  if (!isBootstrapped) return null;

  return (
    <ErrorBoundary>
      <ClerkProvider publishableKey={clerkPublishableKey} tokenCache={tokenCache}>
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          <I18nextProvider i18n={i18n}>
            <StatusBar style="light" />
            <UserSync />
            <AthanProvider initiallyOnboarded={initiallyOnboarded} />
          </I18nextProvider>
        </ConvexProviderWithClerk>
      </ClerkProvider>
    </ErrorBoundary>
  );
}

/**
 * One-shot navigation gate — fires once on mount using the pre-checked
 * AsyncStorage value. No Zustand hydration flicker: RootLayout blocks
 * rendering until bootstrap is complete, so initiallyOnboarded is final.
 */
function NavigationGate({ initiallyOnboarded }: { initiallyOnboarded: boolean }) {
  const hasNavigated = useRef(false);

  useEffect(() => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    router.replace((initiallyOnboarded ? '/(tabs)/home' : '/onboarding') as never);
  // initiallyOnboarded is already final when this mounts — no re-run needed
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

/**
 * Ensures the signed-in user has a Convex row. Runs once when a verified
 * session appears and the onboarding profile is available. Identity itself is
 * derived server-side — we only forward the local profile (city, method, etc.).
 */
function UserSync() {
  const { isAuthenticated } = useConvexAuth();
  const upsertUser   = useMutation(api.users.upsertUser);
  const language     = useAppStore((s) => s.language);
  const theme        = useAppStore((s) => s.theme);
  const onboarding   = useAppStore((s) => s.onboarding);
  const athanSoundId = useSettingsStore((s) => s.athanSoundId);
  const syncedRef    = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || syncedRef.current) return;
    const { country, city, latitude, longitude, calculationMethod, madhab } = onboarding;
    if (!country || !city || latitude == null || longitude == null || !calculationMethod || !madhab) {
      return;
    }

    syncedRef.current = true;
    const langMap: Record<string, 'ar-DZ' | 'ar-MA' | 'fr' | 'en'> = {
      'ar-DZ': 'ar-DZ',
      'ar-MA': 'ar-MA',
      ar:      'ar-DZ',
      fr:      'fr',
    };
    const lang = langMap[language] ?? 'ar-DZ';
    void upsertUser({
      country,
      language: lang,
      calculationMethod,
      madhab,
      city,
      latitude,
      longitude,
      theme: (theme === 'green' ? 'dark' : theme) as 'dark' | 'light',
      athanSoundId: athanSoundId ?? 'makkah',
    }).catch((e) => {
      syncedRef.current = false;
      console.warn('[UserSync] upsertUser failed', e);
    });
  }, [isAuthenticated, onboarding, language, theme, athanSoundId, upsertUser]);

  return null;
}

function AthanProvider({ initiallyOnboarded }: { initiallyOnboarded: boolean }) {
  const { athanState, dismissAthan, initNotifications, scheduleAthanNotifications, permissionGranted } =
    useAthan();
  const { isOnline } = useNetworkStatus();
  const colors = useTheme();

  // Step 1: request notification permission on mount
  useEffect(() => {
    void initNotifications();
  // initNotifications is stable (useCallback with [] deps)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Step 2: schedule once permission is confirmed — avoids the race where
  // scheduleAthanNotifications captured permissionGranted=false in the
  // initial render and returned early without scheduling anything
  useEffect(() => {
    if (!permissionGranted) return;
    void scheduleAthanNotifications();
    // Backstop: register the daily background reschedule so the rolling 7-day
    // window keeps extending even if the app isn't opened for a week.
    void registerRescheduleTask();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissionGranted]);

  return (
    // On web the app renders inside a centered phone-width frame (430px max) so
    // the layout keeps its intended proportions in a desktop browser. On native
    // this wrapper is a no-op (full width).
    <View style={{ flex: 1, backgroundColor: '#03070D', alignItems: 'center' }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          backgroundColor: colors.bg.primary,
          ...(Platform.OS === 'web'
            ? {
                maxWidth: 430,
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderColor: 'rgba(32,178,170,0.10)',
              }
            : null),
        }}
      >
        <NavigationGate initiallyOnboarded={initiallyOnboarded} />

        <Stack
          screenOptions={{
            headerShown:  false,
            contentStyle: { backgroundColor: colors.bg.primary },
            animation:    'fade',
          }}
        >
          <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="sign-in" options={{ animation: 'slide_from_bottom' }} />
        </Stack>

        {athanState.isVisible && athanState.prayer && (
          <AthanOverlay prayer={athanState.prayer} onDismiss={dismissAthan} />
        )}

        <OfflineBanner isOnline={isOnline} />
      </View>
    </View>
  );
}
