import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { colors } from '@/constants/colors';
import { useAppStore } from '@/stores/useAppStore';

export default function Index() {
  const [hydrated, setHydrated] = useState(false);
  const isOnboarded = useAppStore((s) => s.isOnboarded);

  useEffect(() => {
    if (useAppStore.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    const unsub = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, []);

  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: colors.bg.primary }} />;
  }

  return <Redirect href={isOnboarded ? '/(tabs)/home' : '/onboarding/language'} />;
}
