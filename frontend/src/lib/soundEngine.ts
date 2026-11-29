/**
 * CardioSentinel AI — Calming Acoustic Interaction Engine (Web Audio API)
 *
 * Synthesizes soft, harmonic, whisper-quiet clinical feedback tones directly
 * via the browser Web Audio API (zero external audio asset requests).
 * Safe on headless environments, respects mute/volume settings, and rate-limits
 * rapid hover chimes so sweeping across cards remains serene.
 */

class ClinicalSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.65;
  private lastHoverAt = 0;

  setConfig(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.min(1, Math.max(0, volume));
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.01) return null;
    if (typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(options: {
    freqStart: number;
    freqEnd?: number;
    durationSec: number;
    gainPeak: number;
    type?: OscillatorType;
    delaySec?: number;
    filterFreq?: number;
  }) {
    const ctx = this.getContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime + (options.delaySec ?? 0);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(options.freqStart, now);
    if (options.freqEnd && options.freqEnd !== options.freqStart) {
      osc.frequency.exponentialRampToValueAtTime(options.freqEnd, now + options.durationSec);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(options.filterFreq ?? 2400, now);

    const peak = Math.max(0.0005, options.gainPeak * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + options.durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + options.durationSec + 0.02);
  }

  /** Whisper-soft glass shimmer on fine-pointer hover (rate-limited >= 75ms) */
  playHoverGlass() {
    const now = performance.now();
    if (now - this.lastHoverAt < 75) return;
    this.lastHoverAt = now;

    this.playTone({
      freqStart: 1046.5, // C6 airy harmonic
      freqEnd: 1174.66, // D6 subtle drift
      durationSec: 0.055,
      gainPeak: 0.011,
      type: 'sine',
      filterFreq: 1800,
    });
  }

  /** Warm tactile droplet click on button / control press */
  playTap() {
    this.playTone({
      freqStart: 420,
      freqEnd: 290,
      durationSec: 0.04,
      gainPeak: 0.028,
      type: 'sine',
      filterFreq: 1400,
    });
  }

  /** Harmonic ascending or descending two-note chime on toggle switches */
  playToggle(active: boolean) {
    if (active) {
      this.playTone({ freqStart: 523.25, durationSec: 0.08, gainPeak: 0.024, filterFreq: 2000 });
      this.playTone({
        freqStart: 783.99,
        durationSec: 0.12,
        gainPeak: 0.022,
        delaySec: 0.04,
        filterFreq: 2200,
      });
    } else {
      this.playTone({ freqStart: 659.25, durationSec: 0.075, gainPeak: 0.02, filterFreq: 1800 });
      this.playTone({
        freqStart: 440,
        durationSec: 0.11,
        gainPeak: 0.018,
        delaySec: 0.035,
        filterFreq: 1500,
      });
    }
  }

  /** Clean soft glass bell when switching cohort, preset, or tab */
  playSelect() {
    this.playTone({
      freqStart: 587.33, // D5
      freqEnd: 659.25,
      durationSec: 0.085,
      gainPeak: 0.022,
      type: 'triangle',
      filterFreq: 1650,
    });
  }

  /** Precision telemetry tick for ECG caliper measurement points */
  playCaliperSnap() {
    this.playTone({
      freqStart: 880,
      freqEnd: 932,
      durationSec: 0.035,
      gainPeak: 0.025,
      type: 'sine',
      filterFreq: 2600,
    });
  }

  /** Restorative C-major pentatonic shimmer on assessment save / export */
  playSuccess() {
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, idx) => {
      this.playTone({
        freqStart: freq,
        durationSec: 0.24,
        gainPeak: 0.024,
        delaySec: idx * 0.045,
        type: 'sine',
        filterFreq: 1900,
      });
    });
  }

  /** Gentle muted amber notice on validation warning */
  playAlert() {
    this.playTone({
      freqStart: 440,
      freqEnd: 392,
      durationSec: 0.14,
      gainPeak: 0.026,
      type: 'triangle',
      filterFreq: 1100,
    });
  }
}

export const soundEngine = new ClinicalSoundEngine();
