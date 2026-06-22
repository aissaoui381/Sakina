/**
 * FeatureGrid — WeMuslim-style feature launcher (4 columns).
 *
 * Circular double-bezel icon tiles with labels; labels arrive pre-translated.
 */

import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { fonts } from '@/constants/fonts';
import { AppIcon, type IconName } from '@/components/ui/Icon';

export interface FeatureItem {
  key:   string;
  label: string;
  icon:  IconName;
  route: string;
}

interface FeatureGridProps {
  items: FeatureItem[];
}

function FeatureGridBase({ items }: FeatureGridProps) {
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <Pressable
          key={item.key}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push(item.route as never);
          }}
          style={({ pressed }) => [
            styles.tile,
            pressed && { transform: [{ scale: 0.9 }], opacity: 0.8 },
          ]}
        >
          {/* Double-bezel: soft outer ring → card-toned inner circle */}
          <View style={styles.ringOuter}>
            <View style={styles.ringInner}>
              <AppIcon name={item.icon} size={22} color={colors.teal.bright} />
            </View>
          </View>
          <Text style={styles.label} numberOfLines={1}>{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export const FeatureGrid = memo(FeatureGridBase);

const styles = StyleSheet.create({
  grid: {
    flexDirection:     'row',
    flexWrap:          'wrap',
    marginHorizontal:  14,
    marginTop:         14,
  },
  tile: {
    width:           '25%',
    alignItems:      'center',
    paddingVertical: 10,
    paddingHorizontal: 2,
  },
  ringOuter: {
    width: 54, height: 54, borderRadius: 27,
    padding: 3,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  ringInner: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily:  fonts.arabic,
    fontSize:    11,
    color:       colors.text.secondary,
    lineHeight:  17,
    marginTop:   5,
    textAlign:   'center',
  },
});
