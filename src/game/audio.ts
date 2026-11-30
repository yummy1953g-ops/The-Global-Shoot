// Cozy procedural Web Audio winter synthesizer (zero external audio files)

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class CozySynthAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private lastShotTime = 0;
  private lastHitTime = 0;
  private lastPickupTime = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.28, this.ctx.currentTime, 0.03);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.28;
      this.masterGain.connect(this.ctx.destination);
    } catch {
      // Ignore Web Audio restriction in headless environments
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    freqEnd?: number,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playThrow(pitchJitter = 1): void {
    const t = performance.now();
    if (t - this.lastShotTime < 65) return;
    this.lastShotTime = t;
    const f = 310 * pitchJitter * (0.94 + Math.random() * 0.12);
    this.playTone(f, 0.08, 'triangle', 0.11, f * 0.52);
  }

  public playHit(heavy = false): void {
    const t = performance.now();
    if (!heavy && t - this.lastHitTime < 45) return;
    this.lastHitTime = t;
    const jitter = 0.92 + Math.random() * 0.16;
    if (heavy) {
      this.playTone(170 * jitter, 0.16, 'sawtooth', 0.16, 55);
      this.playTone(680 * jitter, 0.09, 'sine', 0.1, 240);
    } else {
      this.playTone(420 * jitter, 0.06, 'sine', 0.09, 210);
    }
  }

  public playKill(comboCount: number): void {
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.floor(comboCount / 4));
    const baseFreq = PENTATONIC_HZ[idx] * (0.97 + Math.random() * 0.06);
    this.playTone(baseFreq, 0.18, 'sine', 0.14, baseFreq * 1.03);
    this.playTone(baseFreq * 1.5, 0.14, 'triangle', 0.07);
  }

  public playPickup(comboCount: number): void {
    const t = performance.now();
    if (t - this.lastPickupTime < 40) return;
    this.lastPickupTime = t;
    const idx = Math.min(PENTATONIC_HZ.length - 1, comboCount % PENTATONIC_HZ.length);
    const freq = PENTATONIC_HZ[idx];
    this.playTone(freq, 0.12, 'sine', 0.1);
  }

  public playDash(): void {
    this.playTone(220, 0.18, 'triangle', 0.18, 540);
    this.playTone(440, 0.14, 'sine', 0.09, 780, 0.02);
  }

  public playHurt(): void {
    this.playTone(145, 0.22, 'sawtooth', 0.22, 62);
    this.playTone(95, 0.25, 'square', 0.12, 48);
  }

  public playTelegraph(): void {
    this.playTone(260, 0.24, 'triangle', 0.08, 490);
  }

  public playChallengeTrigger(): void {
    this.playTone(392, 0.14, 'triangle', 0.16, 587.33);
    this.playTone(587.33, 0.22, 'sine', 0.14, 783.99, 0.06);
  }

  public playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'sine', 0.16, undefined, idx * 0.065);
    });
  }

  public playVictory(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.42, 'triangle', 0.16, undefined, idx * 0.08);
    });
  }

  public playDefeat(): void {
    const notes = [392.0, 349.23, 293.66, 220.0];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.35, 'sine', 0.16, n * 0.94, idx * 0.11);
    });
  }

  public playWeatherShift(isStorm: boolean): void {
    if (isStorm) {
      this.playTone(185, 0.38, 'triangle', 0.1, 130);
      this.playTone(277.18, 0.32, 'sine', 0.07, 220, 0.06);
    } else {
      this.playTone(587.33, 0.24, 'sine', 0.08, 783.99);
      this.playTone(880.0, 0.28, 'triangle', 0.06, 1046.5, 0.07);
    }
  }

  public playEliteWaveAlert(): void {
    // Low sub-bass impact + rising anime katana shimmer
    this.playTone(110, 0.45, 'sawtooth', 0.22, 55);
    this.playTone(440, 0.24, 'triangle', 0.16, 880, 0.04);
    this.playTone(659.25, 0.28, 'sine', 0.14, 1318.51, 0.09);
    this.playTone(1046.5, 0.35, 'triangle', 0.12, 1567.98, 0.14);
  }
}
