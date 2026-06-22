import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon } from '@/components/ui/Icon';

// ─── Connectivity check ────────────────────────────────────────────────────────

const CHECK_URL = 'https://api.quran.com/api/v4/chapters?language=ar&per_page=1';
const CHECK_TIMEOUT_MS = 6_000;

async function checkConnectivity(): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), CHECK_TIMEOUT_MS);
  try {
    const res = await fetch(CHECK_URL, {
      method: 'HEAD',
      signal: ctrl.signal,
      cache: 'no-store',
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const checkingRef = useRef(false);

  const check = async () => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    const online = await checkConnectivity();
    setIsOnline(online);
    checkingRef.current = false;
  };

  useEffect(() => {
    void check();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });

    // Recheck every 30 s while app is active
    const interval = setInterval(() => void check(), 30_000);

    return () => {
      sub.remove();
      clearInterval(interval);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isOnline };
}

// ─── Banner component ──────────────────────────────────────────────────────────

interface OfflineBannerProps {
  isOnline: boolean;
}

export function OfflineBanner({ isOnline }: OfflineBannerProps) {
  const insets     = useSafeAreaInsets();
  const translateY = useSharedValue(-80);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setVisible(true);
      translateY.value = withTiming(0, { duration: 280 });
    } else {
      translateY.value = withTiming(-80, { duration: 260 }, () => {
        // hide after animation
      });
      const t = setTimeout(() => setVisible(false), 300);
      return () => clearTimeout(t);
    }
  }, [isOnline, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.banner,
        { paddingTop: insets.top + 4 },
        animStyle,
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.inner}>
        <AppIcon name="offline" size={14} color="#FFD580" />
        <Text style={styles.text}>غير متصل بالإنترنت</Text>
        <Text style={styles.subText}> — hors ligne</Text>
      </View>
    </Animated.View>
  );
}

// ─── Inline empty-state component ─────────────────────────────────────────────

interface EmptyStateProps {
  emoji:    string;
  titleAr:  string;
  titleFr?: string;
  bodyAr?:  string;
  bodyFr?:  string;
  action?:  { labelAr: string; onPress: () => void };
  isFr?:    boolean;
}

export function EmptyState({
  emoji, titleAr, titleFr, bodyAr, bodyFr, action, isFr = false,
}: EmptyStateProps) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>{emoji}</Text>
      <Text style={styles.emptyTitle}>{isFr && titleFr ? titleFr : titleAr}</Text>
      {(bodyAr || bodyFr) ? (
        <Text style={styles.emptyBody}>{isFr && bodyFr ? bodyFr : bodyAr}</Text>
      ) : null}
      {action ? (
        <Pressable onPress={action.onPress} style={styles.emptyBtn}>
          <Text style={styles.emptyBtnText}>{action.labelAr}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  banner: {
    position:        'absolute',
    top:             0,
    left:            0,
    right:           0,
    zIndex:          9999,
    backgroundColor: '#7C3D00',
    paddingBottom:   10,
    paddingHorizontal: 16,
    boxShadow:       '0px 2px 4px rgba(0, 0, 0, 0.3)',
    elevation:       8,
  },
  inner: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
  },
  icon: { fontSize: 14 },
  text: {
    fontFamily: fonts.arabic,
    fontSize:   14,
    color:      '#FFD580',
    lineHeight: 22,
  },
  subText: {
    fontFamily: fonts.latin,
    fontSize:   12,
    color:      '#FFB347',
    lineHeight: 22,
  },

  // Empty state
  empty: {
    flex:            1,
    alignItems:      'center',
    justifyContent:  'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
    gap:             12,
  },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: {
    fontFamily: fonts.arabic,
    fontSize:   20,
    color:      colors.text.primary,
    textAlign:  'center',
    lineHeight: 32,
  },
  emptyBody: {
    fontFamily: fonts.arabic,
    fontSize:   14,
    color:      colors.text.muted,
    textAlign:  'center',
    lineHeight: 22,
  },
  emptyBtn: {
    marginTop:       8,
    backgroundColor: colors.teal.DEFAULT,
    paddingHorizontal: 24,
    paddingVertical:  12,
    borderRadius:    12,
  },
  emptyBtnText: {
    fontFamily: fonts.arabic,
    fontSize:   15,
    color:      colors.teal.bright,
    lineHeight: 24,
  },
});
