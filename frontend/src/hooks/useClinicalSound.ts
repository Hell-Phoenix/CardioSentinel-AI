import { useEffect } from 'react';
import { soundEngine } from '@/lib/soundEngine';
import { useAppStore } from '@/stores/useAppStore';

export function useClinicalSound() {
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const soundVolume = useAppStore((s) => s.soundVolume);

  useEffect(() => {
    soundEngine.setConfig(soundEnabled, soundVolume);
  }, [soundEnabled, soundVolume]);

  return soundEngine;
}
