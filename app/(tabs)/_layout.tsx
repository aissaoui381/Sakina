import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { tabPress } from '@/lib/animations';

import { colors } from '@/constants/colors';
import { AppIcon, type IconName } from '@/components/ui/Icon';

// ─── Animated tab icon — squash & stretch on press + active pill ──────────────

function TabIcon({ name, focused }: { name: IconName; focused: boolean }) {
  const scale = useSharedValue(1);
  const pill  = useSharedValue(0);

  // Disney: on focus change, pop the icon + grow the active pill
  useEffect(() => {
    if (focused) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      tabPress(scale);
    }
    pill.value = withTiming(focused ? 1 : 0, { duration: 220 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const pillStyle = useAnimatedStyle(() => ({
    opacity: pill.value,
    transform: [{ scaleX: 0.6 + pill.value * 0.4 }],
  }));

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: 56 }}>
      {/* Active pill background */}
      <Reanimated.View
        style={[
          {
            position: 'absolute',
            top: -4,
            width: 44,
            height: 30,
            borderRadius: 15,
            backgroundColor: `${colors.teal.DEFAULT}55`,
          },
          pillStyle,
        ]}
      />
      <Reanimated.View style={iconStyle}>
        <AppIcon
          name={name}
          size={24}
          color={focused ? colors.teal.bright : colors.text.muted}
          opacity={focused ? 1 : 0.7}
        />
      </Reanimated.View>
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bg.card,
          borderTopColor:  colors.border,
          borderTopWidth:  1,
          height:          62,
          paddingBottom:   6,
        },
        tabBarActiveTintColor:   colors.teal.bright,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarLabelStyle: {
          fontFamily: 'Amiri',
          fontSize:   10,
          marginTop:  -2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarLabel: t('nav.home'),
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="quran"
        options={{
          tabBarLabel: t('nav.quran'),
          tabBarIcon: ({ focused }) => <TabIcon name="quran" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="qibla"
        options={{
          tabBarLabel: t('nav.qibla'),
          tabBarIcon: ({ focused }) => <TabIcon name="qibla" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="adhkar"
        options={{
          tabBarLabel: t('nav.adhkar'),
          tabBarIcon: ({ focused }) => <TabIcon name="adhkar" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="tracker"
        options={{
          tabBarLabel: t('nav.tracker'),
          tabBarIcon: ({ focused }) => <TabIcon name="tracker" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          tabBarLabel: t('nav.more'),
          tabBarIcon: ({ focused }) => <TabIcon name="more" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
