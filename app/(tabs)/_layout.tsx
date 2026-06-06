import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { type ColorValue } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { tabPress } from '@/lib/animations';

import { colors } from '@/constants/colors';

// ─── Animated tab icon — squash & stretch on press ───────────────────────────

function TabIcon({ emoji, color, focused }: { emoji: string; color: ColorValue; focused: boolean }) {
  const scale = useSharedValue(1);

  // Disney: on focus change, pop the icon
  useEffect(() => {
    if (focused) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      tabPress(scale);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const { Text } = require('react-native');

  return (
    <Reanimated.View style={animStyle}>
      <Text
        style={{
          fontSize: 22,
          opacity: focused ? 1 : 0.45,
        }}
      >
        {emoji}
      </Text>
    </Reanimated.View>
  );
}

export default function TabsLayout() {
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
          tabBarLabel: 'الرئيسية',
          tabBarIcon: ({ color, focused }) => <TabIcon emoji="🏠" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="quran"
        options={{
          tabBarLabel: 'القرآن',
          tabBarIcon: ({ color, focused }) => <TabIcon emoji="📖" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="qibla"
        options={{
          tabBarLabel: 'القبلة',
          tabBarIcon: ({ color, focused }) => <TabIcon emoji="🧭" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="adhkar"
        options={{
          tabBarLabel: 'الأذكار',
          tabBarIcon: ({ color, focused }) => <TabIcon emoji="📿" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="tracker"
        options={{
          tabBarLabel: 'المتابعة',
          tabBarIcon: ({ color, focused }) => <TabIcon emoji="📊" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          tabBarLabel: 'المزيد',
          tabBarIcon: ({ color, focused }) => <TabIcon emoji="⋯" color={color} focused={focused} />,
        }}
      />
    </Tabs>
  );
}
