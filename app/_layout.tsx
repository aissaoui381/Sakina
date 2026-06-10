import '../global.css';

import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { ConvexReactClient, useConvexAuth, useMutation } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { I18nextProvider } from 'react-i18next';

import i18n from '@/lib/i18n';
import { tokenCache } from '@/lib/tokenCache';
import { useAthan } from '@/hooks/useAthan';
import { AthanOverlay } from '@/components/AthanOverlay';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner, useNetworkStatus } from '@/components/OfflineBanner';
import { api } from '@/convex/_generated/api';
import { colors } from '@/constants/colors';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL ?? '';
const convex = new ConvexReactClient(convexUrl, { unsavedChangesWarning: false });

const clerkPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Amiri:         require('../assets/fonts/Amiri.ttf'),
    'KFGQPC-Hafs': require('../assets/fonts/KFGQPC-Hafs.ttf'),
    Inter:         require('../assets/fonts/Inter.ttf'),
  });

  if (!fontsLoaded) return null;

  return (
    <ErrorBoundary>
      <ClerkProvider publishableKey={clerkPublishableKey} tokenCache={tokenCache}>
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          <I18nextProvider i18n={i18n}>
            <StatusBar style="light" />
            <UserSync />
            <AthanProvider />
          </I18nextProvider>
        </ConvexProviderWithClerk>
      </ClerkProvider>
    </ErrorBoundary>
  );
}

/**
 * Ensures the signed-in user has a Convex row. Runs once when a verified
 * session appears and the onboarding profile is available. Identity itself is
 * derived server-side — we only forward the local profile (city, method, etc.).
 */
function UserSync() {
  const { isAuthenticated } = useConvexAuth();
  const upsertUser = useMutation(api.users.upsertUser);
  const language   = useAppStore((s) => s.language);
  const theme      = useAppStore((s) => s.theme);
  const onboarding = useAppStore((s) => s.onboarding);
  const athanSoundId = useSettingsStore((s) => s.athanSoundId);
  const syncedRef  = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || syncedRef.current) return;
    const { country, city, latitude, longitude, calculationMethod, madhab } = onboarding;
    // Only sync once onboarding has produced a complete profile.
    if (!country || !city || latitude == null || longitude == null || !calculationMethod || !madhab) {
      return;
    }

    syncedRef.current = true;
    // App supports Fusha ('ar'); the user record accepts ar-DZ|ar-MA|fr|en.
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
      theme,
      athanSoundId: athanSoundId ?? 'makkah',
    }).catch((e) => {
      syncedRef.current = false;
      console.warn('[UserSync] upsertUser failed', e);
    });
  }, [isAuthenticated, onboarding, language, theme, athanSoundId, upsertUser]);

  return null;
}

function AthanProvider() {
  const { athanState, dismissAthan, initNotifications, scheduleAthanNotifications } =
    useAthan();
  const { isOnline } = useNetworkStatus();

  useEffect(() => {
    initNotifications().then((granted) => {
      if (granted) void scheduleAthanNotifications();
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
