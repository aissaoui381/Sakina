import { useAuth, useUser } from '@clerk/clerk-expo';
import { router } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMemo } from 'react';

import { type AppColors } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { fonts } from '@/constants/fonts';
import { AppIcon, type IconName } from '@/components/ui/Icon';
import { useAppStore } from '@/stores/useAppStore';

// ─── Profile card ─────────────────────────────────────────────────────────────

function ProfileCard({ styles }: { styles: ReturnType<typeof makeStyles> }) {
  const { isSignedIn } = useAuth();
  const { user }       = useUser();
  const city     = useAppStore((s) => s.onboarding.city);
  const language = useAppStore((s) => s.language);
  const { t }    = useTranslation();
  const colors   = useTheme();

  const langLabel: Record<string, string> = {
    'ar-DZ': 'الدارجة',
    'ar-MA': 'الدارجة المغربية',
    ar:      'عربي فصحى',
    fr:      'Français',
  };

  const initial = isSignedIn ? user?.firstName?.[0]?.toUpperCase() : undefined;

  return (
    <Animated.View entering={FadeInDown.delay(60).springify().damping(18)} style={styles.profileCard}>
      {/* Avatar */}
      <Animated.View entering={ZoomIn.delay(120).springify().damping(14)} style={styles.avatarCircle}>
        {initial
          ? <Text style={styles.avatarEmoji}>{initial}</Text>
          : <AppIcon name="profile" size={24} color={colors.teal.bright} />}
      </Animated.View>

      {/* Info */}
      <View style={styles.profileInfo}>
        {isSignedIn ? (
          <>
            <Text style={styles.profileName} numberOfLines={1}>
              {user?.firstName ?? t('common.loading')}
            </Text>
            <Text style={styles.profileSub} numberOfLines={1}>
              {user?.primaryEmailAddress?.emailAddress ?? ''}
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.profileName}>{t('more.guestLabel')}</Text>
            <Pressable
              onPress={() => router.push('/sign-in')}
              style={({ pressed }) => [styles.signInBtn, pressed && { opacity: 0.75 }]}
            >
              <Text style={styles.signInBtnText}>{t('more.signInCta')}</Text>
            </Pressable>
          </>
        )}
      </View>

      {/* Location badge */}
      <View style={styles.cityBadge}>
        <View style={styles.cityBadgeRow}>
          <AppIcon name="location" size={12} color={colors.text.secondary} />
          <Text style={styles.cityBadgeText}>{city || '—'}</Text>
        </View>
        <Text style={styles.langBadgeText}>
          {langLabel[language] ?? language}
        </Text>
      </View>
    </Animated.View>
  );
}

// ─── Feature tile ─────────────────────────────────────────────────────────────

interface Tile {
  icon:  IconName;
  label: string;
  sub:   string;
  route: string;
}

function FeatureTile({ tile, index, styles, color }: { tile: Tile; index: number; styles: ReturnType<typeof makeStyles>; color: string }) {
  return (
    <Animated.View
      entering={FadeInDown.delay(300 + index * 80).springify().damping(18)}
      style={styles.tileWrapper}
    >
      <Pressable
        style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
        onPress={() => router.push(tile.route as never)}
      >
        <View style={styles.tileIcon}>
          <AppIcon name={tile.icon} size={26} color={color} />
        </View>
        <Text style={styles.tileLabel}>{tile.label}</Text>
        <Text style={styles.tileSub}  numberOfLines={1}>{tile.sub}</Text>
      </Pressable>
    </Animated.View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function MoreScreen() {
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { t }  = useTranslation();

  const TILES: Tile[] = [
    {
      icon:  'calendar',
      label: t('more.calendar'),
      sub:   t('more.calendarSub'),
      route: '/(tabs)/more/calendar',
    },
    {
      icon:  'downloads',
      label: t('more.download'),
      sub:   t('more.downloadSub'),
      route: '/(tabs)/more/downloads',
    },
    {
      icon:  'zakat',
      label: t('more.zakat'),
      sub:   t('more.zakatSub'),
      route: '/(tabs)/more/zakat',
    },
    {
      icon:  'settings',
      label: t('more.settings'),
      sub:   t('more.settingsSub'),
      route: '/(tabs)/more/settings',
    },
  ];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('more.title')}</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <ProfileCard styles={styles} />

        <Text style={styles.sectionLabel}>{t('more.features')}</Text>
        <View style={styles.grid}>
          {TILES.map((tile, i) => (
            <FeatureTile key={tile.route} tile={tile} index={i} styles={styles} color={colors.teal.bright} />
          ))}
        </View>

        {/* Footer */}
        <Text style={styles.footer}>{t('settings.madeWith')}</Text>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(c: AppColors) { return StyleSheet.create({
  root: {
    flex:            1,
    backgroundColor: c.bg.primary,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop:        8,
    paddingBottom:     12,
  },
  headerTitle: {
    fontFamily: fonts.arabic,
    fontSize:   26,
    color:      c.text.primary,
    fontWeight: 'bold',
    lineHeight: 38,
  },
  scroll: {
    paddingHorizontal: 16,
  },

  // Profile card
  profileCard: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: c.bg.card,
    borderRadius:    20,
    borderWidth:     1,
    borderColor:     c.border,
    padding:         16,
    marginBottom:    20,
    gap:             14,
  },
  avatarCircle: {
    width:           52,
    height:          52,
    borderRadius:    26,
    backgroundColor: c.teal.DEFAULT,
    borderWidth:     1.5,
    borderColor:     c.teal.bright,
    alignItems:      'center',
    justifyContent:  'center',
    flexShrink:      0,
  },
  avatarEmoji: {
    fontSize: 22,
  },
  profileInfo: {
    flex: 1,
    gap:  4,
  },
  profileName: {
    fontFamily: fonts.arabic,
    fontSize:   16,
    color:      c.text.primary,
    lineHeight: 24,
  },
  profileSub: {
    fontFamily: fonts.latin,
    fontSize:   12,
    color:      c.text.muted,
  },
  signInBtn: {
    alignSelf:        'flex-start',
    backgroundColor:  `${c.teal.bright}18`,
    borderRadius:     8,
    borderWidth:      1,
    borderColor:      `${c.teal.bright}44`,
    paddingHorizontal: 10,
    paddingVertical:   5,
  },
  signInBtnText: {
    fontFamily: fonts.arabic,
    fontSize:   12,
    color:      c.teal.bright,
    lineHeight: 18,
  },
  cityBadge: {
    alignItems: 'flex-end',
    gap:        4,
    flexShrink: 0,
  },
  cityBadgeRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           4,
  },
  cityBadgeText: {
    fontFamily: fonts.arabic,
    fontSize:   12,
    color:      c.text.secondary,
    lineHeight: 18,
  },
  langBadgeText: {
    fontFamily: fonts.arabic,
    fontSize:   11,
    color:      c.text.muted,
    lineHeight: 16,
  },

  sectionLabel: {
    fontFamily:   fonts.arabic,
    fontSize:     12,
    color:        c.text.muted,
    marginBottom: 10,
    marginLeft:   4,
    lineHeight:   18,
  },

  // Feature grid
  grid: {
    flexDirection:  'row',
    flexWrap:       'wrap',
    gap:            12,
    marginBottom:   24,
  },
  tileWrapper: {
    width: '47%',
  },
  tile: {
    backgroundColor: c.bg.card,
    borderRadius:    18,
    borderWidth:     1,
    borderColor:     c.border,
    alignItems:      'center',
    paddingVertical: 24,
    paddingHorizontal: 12,
    gap:             8,
  },
  tilePressed: {
    backgroundColor: c.bg.cardHover,
    borderColor:     c.teal.bright,
  },
  tileIcon: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: `${c.teal.bright}14`,
    alignItems: 'center', justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: fonts.arabic,
    fontSize:   15,
    color:      c.text.arabic,
    textAlign:  'center',
    lineHeight: 24,
  },
  tileSub: {
    fontFamily: fonts.arabic,
    fontSize:   11,
    color:      c.text.muted,
    textAlign:  'center',
    lineHeight: 16,
  },

  footer: {
    fontFamily: fonts.arabic,
    fontSize:   12,
    color:      c.text.muted,
    textAlign:  'center',
    lineHeight: 20,
    marginTop:  8,
  },
}); }
