import { View } from 'react-native';

import { colors } from '@/constants/colors';

// NavigationGate in _layout.tsx routes to /onboarding or /(tabs)/home
// based on the AsyncStorage check done during bootstrap — this screen
// shows for at most one frame while that effect runs.
export default function Index() {
  return <View style={{ flex: 1, backgroundColor: colors.bg.primary }} />;
}
