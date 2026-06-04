import { Tabs } from 'expo-router';
import { type ColorValue } from 'react-native';

import { colors } from '@/constants/colors';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bg.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: colors.teal.bright,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarLabelStyle: {
          fontFamily: 'Amiri',
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ tabBarLabel: 'الرئيسية', tabBarIcon: ({ color }) => <TabIcon emoji="🏠" color={color} /> }}
      />
      <Tabs.Screen
        name="quran"
        options={{ tabBarLabel: 'القرآن', tabBarIcon: ({ color }) => <TabIcon emoji="📖" color={color} /> }}
      />
      <Tabs.Screen
        name="qibla"
        options={{ tabBarLabel: 'القبلة', tabBarIcon: ({ color }) => <TabIcon emoji="🧭" color={color} /> }}
      />
      <Tabs.Screen
        name="adhkar"
        options={{ tabBarLabel: 'الأذكار', tabBarIcon: ({ color }) => <TabIcon emoji="📿" color={color} /> }}
      />
      <Tabs.Screen
        name="tracker"
        options={{ tabBarLabel: 'المتابعة', tabBarIcon: ({ color }) => <TabIcon emoji="📊" color={color} /> }}
      />
      <Tabs.Screen
        name="more"
        options={{ tabBarLabel: 'المزيد', tabBarIcon: ({ color }) => <TabIcon emoji="⋯" color={color} /> }}
      />
    </Tabs>
  );
}

function TabIcon({ emoji, color }: { emoji: string; color: ColorValue }) {
  const { Text } = require('react-native');
  return <Text style={{ fontSize: 20, opacity: color === colors.teal.bright ? 1 : 0.5 }}>{emoji}</Text>;
}
