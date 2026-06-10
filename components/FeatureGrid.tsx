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

export interface FeatureItem {
  key:   string;
  label: string;
  emoji: string;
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
              <Text style={{ fontSize: 21 }}>{item.emoji}</Text>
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
    marginHorizontal:  12,
    marginTop:         14,
  },
  tile: {
    width:          '25%',
    alignItems:     'center',
    paddingVertical: 10,
  },
  ringOuter: {
    width: 56, height: 56, borderRadius: 28,
    padding: 4,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  ringInner: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.arabic,
    fontSize:   11,
    color:      colors.text.secondary,
    lineHeight: 18,
    marginTop:  6,
  },
});
