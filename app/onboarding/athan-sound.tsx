import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { AppIcon } from '@/components/ui/Icon';
import { ATHAN_RECITERS, getBundledSource } from '@/lib/athanAudio';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

const SOUNDS = ATHAN_RECITERS.filter((r) => r.bundled && r.id !== 'fajr_special');

export default function AthanSoundScreen() {
  const insets          = useSafeAreaInsets();
  const setAthanSoundId = useSettingsStore((s) => s.setAthanSoundId);
  const setOnboarded    = useAppStore((s) => s.setOnboarded);

  const [selected,  setSelected]  = useState('makkah');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const playerRef = useRef<AudioPlayer | null>(null);

  useEffect(() => {
    return () => {
      playerRef.current?.remove();
    };
  }, []);

  async function handlePreview(id: string) {
    playerRef.current?.remove();
    playerRef.current = null;

    if (playingId === id) {
      setPlayingId(null);
      return;
    }
    setPlayingId(id);
    try {
      await setAudioModeAsync({ playsInSilentMode: true });
      const player = createAudioPlayer(getBundledSource(id));
      playerRef.current = player;
      player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          setPlayingId(null);
          player.remove();
          playerRef.current = null;
        }
      });
      player.play();
    } catch {
      setPlayingId(null);
    }
  }

  function handleContinue() {
    setAthanSoundId(selected);
    setOnboarded(true);
    router.replace('/(tabs)/home');
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.backText}>←</Text>
        </Pressable>

        {/* Icon */}
        <Animated.View entering={ZoomIn.delay(0).springify().damping(14)} style={styles.iconCircle}>
          <AppIcon name="bell" size={40} color={colors.teal.bright} strokeWidth={1.5} />
        </Animated.View>

        {/* Title */}
        <Animated.View entering={FadeInDown.delay(140).springify().damping(18)}>
        <Text style={styles.title}>اختار صوت الأذان</Text>
        <Text style={styles.subtitle}>اضغط ▶ لتسمع قبل ما تختار</Text>
        </Animated.View>

        {/* Sound list */}
        <View style={styles.list}>
          {SOUNDS.map((reciter, si) => {
            const isSelected = selected === reciter.id;
            const isPlaying  = playingId === reciter.id;
            return (
              <Animated.View key={reciter.id} entering={FadeInDown.delay(220 + si * 60).springify().damping(18)}>
              <Pressable
                onPress={() => setSelected(reciter.id)}
                style={({ pressed }) => [
                  styles.soundRow,
                  isSelected && styles.soundRowSelected,
                  pressed && { opacity: 0.85 },
                ]}
              >
                {/* Radio */}
                <View style={[styles.radio, isSelected && styles.radioSelected]}>
                  {isSelected && <View style={styles.radioDot} />}
                </View>

                {/* Labels */}
                <View style={styles.soundLabels}>
                  <Text style={styles.soundNameAr}>{reciter.nameAr}</Text>
                  <Text style={styles.soundNameFr}>{reciter.nameFr}</Text>
                </View>

                {/* Preview */}
                <Pressable
                  onPress={() => void handlePreview(reciter.id)}
                  style={[styles.previewBtn, isPlaying && styles.previewBtnActive]}
                  hitSlop={12}
                >
                  <Text style={styles.previewIcon}>{isPlaying ? '⏹' : '▶'}</Text>
                </Pressable>
              </Pressable>
              </Animated.View>
            );
          })}
        </View>

        {/* Fajr note */}
        <Animated.View entering={FadeInDown.delay(400).springify().damping(18)} style={styles.fajrNote}>
          <Text style={styles.fajrNoteText}>
            أذان الفجر له صوت خاص تلقائياً بـ "الصلاة خير من النوم"
          </Text>
        </Animated.View>

        {/* Hint */}
        <Animated.View entering={FadeInDown.delay(460).springify().damping(18)}>
          <Text style={styles.hint}>يمكنك تغيير الصوت في أي وقت من الإعدادات</Text>
        </Animated.View>
      </ScrollView>

      {/* Sticky continue */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          onPress={handleContinue}
          style={({ pressed }) => [styles.continueBtn, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.continueBtnText}>ابدأ مع سكينة ←</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex:            1,
    backgroundColor: colors.bg.primary,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop:        8,
  },
  backBtn: {
    alignSelf:    'flex-start',
    padding:      8,
    marginBottom: 8,
  },
  backText: {
    color:    colors.text.secondary,
    fontSize: 18,
  },

  iconCircle: {
    width:           88,
    height:          88,
    borderRadius:    44,
    backgroundColor: colors.bg.card,
    borderWidth:     1.5,
    borderColor:     colors.teal.bright,
    alignItems:      'center',
    justifyContent:  'center',
    alignSelf:       'center',
    marginTop:       16,
    marginBottom:    20,
  },
  iconEmoji: { fontSize: 42 },

  title: {
    fontFamily:   'Amiri',
    fontSize:     24,
    fontWeight:   '700',
    color:        colors.text.arabic,
    textAlign:    'center',
    lineHeight:   38,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily:   'Amiri',
    fontSize:     15,
    color:        colors.text.secondary,
    textAlign:    'center',
    lineHeight:   24,
    marginBottom: 28,
  },

  list: { gap: 12 },

  soundRow: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             14,
    backgroundColor: colors.bg.card,
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     colors.border,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  soundRowSelected: {
    borderColor: colors.teal.bright,
  },

  radio: {
    width:        24,
    height:       24,
    borderRadius: 12,
    borderWidth:  2,
    borderColor:  colors.text.muted,
    alignItems:   'center',
    justifyContent: 'center',
    flexShrink:   0,
  },
  radioSelected: {
    borderColor: colors.teal.bright,
  },
  radioDot: {
    width:           12,
    height:          12,
    borderRadius:    6,
    backgroundColor: colors.teal.bright,
  },

  soundLabels: { flex: 1 },
  soundNameAr: {
    fontFamily:  'Amiri',
    fontSize:    17,
    lineHeight:  28,
    color:       colors.text.arabic,
    writingDirection: 'rtl',
  },
  soundNameFr: {
    fontFamily: 'Inter',
    fontSize:   12,
    color:      colors.text.muted,
    marginTop:  2,
  },

  previewBtn: {
    width:           40,
    height:          40,
    borderRadius:    20,
    backgroundColor: colors.bg.primary,
    borderWidth:     1,
    borderColor:     colors.border,
    alignItems:      'center',
    justifyContent:  'center',
    flexShrink:      0,
  },
  previewBtnActive: {
    backgroundColor: colors.teal.DEFAULT,
    borderColor:     colors.teal.bright,
  },
  previewIcon: {
    color:    colors.teal.bright,
    fontSize: 14,
  },

  fajrNote: {
    marginTop:        24,
    backgroundColor:  `${colors.gold}18`,
    borderRadius:     12,
    borderWidth:      1,
    borderColor:      `${colors.gold}44`,
    paddingHorizontal: 16,
    paddingVertical:  12,
  },
  fajrNoteText: {
    fontFamily: 'Amiri',
    fontSize:   14,
    lineHeight: 22,
    color:      colors.gold,
    textAlign:  'center',
    writingDirection: 'rtl',
  },

  hint: {
    fontFamily: 'Amiri',
    fontSize:   12,
    color:      colors.text.muted,
    textAlign:  'center',
    marginTop:  16,
    lineHeight: 20,
  },

  footer: {
    position:         'absolute',
    bottom:           0,
    left:             0,
    right:            0,
    paddingHorizontal: 20,
    paddingTop:       12,
    backgroundColor:  colors.bg.primary,
    borderTopWidth:   1,
    borderTopColor:   colors.border,
  },
  continueBtn: {
    backgroundColor: colors.teal.bright,
    borderRadius:    12,
    paddingVertical: 16,
    alignItems:      'center',
  },
  continueBtnText: {
    color:      '#FFFFFF',
    fontWeight: '700',
    fontSize:   16,
    fontFamily: 'Amiri',
    lineHeight: 24,
  },
});
