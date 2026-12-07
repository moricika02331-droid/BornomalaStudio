import { SoundAnimationSettings, SoundProfile } from '../types/keyboard';

let audioCtx: AudioContext | null = null;
const customAudioCache = new Map<string, HTMLAudioElement>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playSynthSound(profile: SoundProfile, volume: number, isSpecial: boolean) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);

  const safeVol = Math.max(0.01, Math.min(1, volume));

  if (profile === 'mechanical') {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const baseFreq = isSpecial ? 220 : 340 + Math.random() * 40;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.035);
    gain.gain.setValueAtTime(safeVol * 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.045);
  } else if (profile === 'soft_pop') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = isSpecial ? 420 : 540 + Math.random() * 35;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.028);
    gain.gain.setValueAtTime(safeVol * 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.035);
  } else if (profile === 'typewriter') {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    const baseFreq = isSpecial ? 180 : 620 + Math.random() * 70;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);
    gain.gain.setValueAtTime(safeVol * 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.055);
  } else if (profile === 'bamboo') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = isSpecial ? 680 : 880 + Math.random() * 80;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
    gain.gain.setValueAtTime(safeVol * 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}

export function triggerKeyFeedback(
  settings: SoundAnimationSettings,
  keyId: string,
  isSpecial = false
): void {
  if (settings.effectsDisabledForPerformance) return;

  if (settings.vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(Math.max(5, Math.min(80, settings.vibrationIntensityMs)));
    } catch {
      // Ignore environments without vibration permission
    }
  }

  if (!settings.soundEnabled || settings.volume <= 0) return;

  const perKeyUrl = settings.perKeySounds[keyId];
  const customUrl = perKeyUrl || (settings.soundProfile === 'custom' ? settings.customSoundDataUrl : undefined);

  if (customUrl) {
    try {
      let audio = customAudioCache.get(customUrl);
      if (!audio) {
        audio = new Audio(customUrl);
        customAudioCache.set(customUrl, audio);
      }
      const clone = audio.cloneNode(true) as HTMLAudioElement;
      clone.volume = Math.max(0, Math.min(1, settings.volume));
      clone.play().catch(() => {});
      return;
    } catch {
      // Fall back to synth
    }
  }

  playSynthSound(settings.soundProfile === 'custom' ? 'mechanical' : settings.soundProfile, settings.volume, isSpecial);
}
