import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { resolveAyahAudio } from '@/lib/api/everyayah';
import { DEFAULT_RECITER, type Reciter } from '@/constants/reciters';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AudioState {
  isPlaying: boolean;
  isLoading: boolean;
  currentAyah: number;
  positionMs: number;
  durationMs: number;
  error: string | null;
}

export interface UseQuranAudioReturn {
  audioState: AudioState;
  reciter: Reciter;
  setReciter: (r: Reciter) => void;
  playAyah: (surahId: number, ayahNum: number, totalAyahs?: number) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  playNext: (totalAyahs: number) => Promise<void>;
  playPrev: () => Promise<void>;
  stop: () => Promise<void>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useQuranAudio(): UseQuranAudioReturn {
  const soundRef     = useRef<AudioPlayer | null>(null);
  const [reciter, setReciter] = useState<Reciter>(DEFAULT_RECITER);
  const [audioState, setAudioState] = useState<AudioState>({
    isPlaying: false,
    isLoading: false,
    currentAyah: 0,
    positionMs: 0,
    durationMs: 0,
    error: null,
  });

  // Stable refs so callbacks never go stale
  const reciterRef       = useRef(reciter);
  const currentAyahRef   = useRef(audioState.currentAyah);
  const currentSurahRef  = useRef(0);
  const totalAyahsRef    = useRef(0);
  const wasPlayingRef    = useRef(false);
  reciterRef.current     = reciter;
  currentAyahRef.current = audioState.currentAyah;

  // ── Stop and release ───────────────────────────────────────────────────────

  const stop = useCallback(async () => {
    if (soundRef.current) {
      try { soundRef.current.pause(); soundRef.current.remove(); } catch {}
      soundRef.current = null;
    }
    setAudioState((prev) => ({ ...prev, isPlaying: false, positionMs: 0, durationMs: 0 }));
  }, []);

  // ── Play a specific ayah ───────────────────────────────────────────────────

  const playAyah = useCallback(async (surahId: number, ayahNum: number, totalAyahs?: number) => {
    setAudioState((prev) => ({ ...prev, isLoading: true, currentAyah: ayahNum, error: null }));
    currentSurahRef.current = surahId;
    if (totalAyahs !== undefined) totalAyahsRef.current = totalAyahs;
    wasPlayingRef.current = false;

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'duckOthers',
        allowsRecording: false,
      });

      // Release previous
      if (soundRef.current) {
        try { soundRef.current.pause(); soundRef.current.remove(); } catch {}
        soundRef.current = null;
      }

      const uri = await resolveAyahAudio(surahId, ayahNum, reciterRef.current.everyayahId);

      const player = createAudioPlayer({ uri }, { updateInterval: 250 });
      player.volume = 1.0;
      player.addListener('playbackStatusUpdate', (status) => {
        const playing  = status.playing ?? false;
        const position = (status.currentTime ?? 0) * 1000;
        const duration = (status.duration ?? 0) * 1000;

        // Detect natural end-of-track → auto-advance
        if (wasPlayingRef.current && !playing && duration > 0 && position >= duration * 0.95) {
          const next = currentAyahRef.current + 1;
          const total = totalAyahsRef.current;
          if (total > 0 && next <= total) {
            void playAyah(currentSurahRef.current, next, total);
            return;
          }
        }
        wasPlayingRef.current = playing;

        setAudioState((prev) => ({
          ...prev,
          isPlaying:  playing,
          positionMs: position,
          durationMs: duration,
          isLoading:  false,
        }));
      });
      player.play();
      soundRef.current = player;
      wasPlayingRef.current = true;
      setAudioState((prev) => ({ ...prev, isPlaying: true, isLoading: false }));
    } catch (err) {
      console.warn('[useQuranAudio] playAyah failed', err);
      setAudioState((prev) => ({
        ...prev,
        isPlaying: false,
        isLoading: false,
        error: 'فشل تشغيل الصوت',
      }));
    }
  }, []);

  // ── Pause / resume ─────────────────────────────────────────────────────────

  const pause = useCallback(async () => {
    try { soundRef.current?.pause(); } catch {}
    setAudioState((prev) => ({ ...prev, isPlaying: false }));
  }, []);

  const resume = useCallback(async () => {
    if (!soundRef.current) return;
    try { soundRef.current.play(); } catch {}
    setAudioState((prev) => ({ ...prev, isPlaying: true }));
  }, []);

  // ── Next / prev ayah ──────────────────────────────────────────────────────

  const playNext = useCallback(async (totalAyahs: number) => {
    const next = Math.min(currentAyahRef.current + 1, totalAyahs);
    await playAyah(currentSurahRef.current, next, totalAyahs);
  }, [playAyah]);

  const playPrev = useCallback(async () => {
    const prev = Math.max(currentAyahRef.current - 1, 1);
    await playAyah(currentSurahRef.current, prev, totalAyahsRef.current || undefined);
  }, [playAyah]);

  // ── Cleanup on unmount ────────────────────────────────────────────────────

  useEffect(() => {
    return () => { void stop(); };
  }, [stop]);

  return { audioState, reciter, setReciter, playAyah, pause, resume, playNext, playPrev, stop };
}
