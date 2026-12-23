/**
 * Zero-dependency Web Audio API engine for VINEET // NEXUS.
 * - Strictly never autoplays before explicit user interaction.
 * - Persists volume and ambience preferences in localStorage (audio stays muted until enabled).
 * - Synthesizes subtle futuristic ambience (breathing pad + soft air shimmer) and rate-limited SFX.
 */

const PREFS_KEY = 'vineet_nexus_audio_prefs_v1';

interface AudioPrefs {
  volume: number;
  ambientEnabled: boolean;
}

function loadPrefs(): AudioPrefs {
  if (typeof window === 'undefined') return { volume: 0.35, ambientEnabled: true };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { volume: 0.35, ambientEnabled: true };
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      volume:
        typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : 0.35,
      ambientEnabled: typeof parsed.ambientEnabled === 'boolean' ? parsed.ambientEnabled : true,
    };
  } catch {
    return { volume: 0.35, ambientEnabled: true };
  }
}

function savePrefs(prefs: AudioPrefs) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

class NexusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscA: OscillatorNode | null = null;
  private ambientOscB: OscillatorNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientLfoGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private stopTimeoutId: number | null = null;
  private visibilityBound: (() => void) | null = null;

  private enabled = false;
  private volume = 0.35;
  private ambientEnabled = true;

  // Per-cue cooldown timestamps (ms) to avoid repetitive or clipped restarts
  private lastPlayed = new Map<string, number>();

  constructor() {
    const prefs = loadPrefs();
    this.volume = prefs.volume;
    this.ambientEnabled = prefs.ambientEnabled;
  }

  private canPlay(key: string, cooldownMs: number): boolean {
    if (!this.enabled || !this.ctx || !this.masterGain) return false;
    if (this.ctx.state !== 'running') return false;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) ?? 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
      this.masterGain.connect(this.ctx.destination);

      if (!this.visibilityBound) {
        this.visibilityBound = () => this.handleVisibilityChange();
        document.addEventListener('visibilitychange', this.visibilityBound);
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private handleVisibilityChange() {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    const target = document.hidden ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, now, 0.12);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  public isAmbientEnabled(): boolean {
    return this.ambientEnabled;
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain) {
        this.enabled = false;
        return false;
      }
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.volume, now, 0.08);
      if (this.ambientEnabled) {
        this.startAmbientLayer(ctx);
      }
      this.playTick();
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.06);
      this.stopAmbientLayer();
    }
    return this.enabled;
  }

  public setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next));
    savePrefs({ volume: this.volume, ambientEnabled: this.ambientEnabled });
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setAmbientEnabled(next: boolean) {
    this.ambientEnabled = next;
    savePrefs({ volume: this.volume, ambientEnabled: this.ambientEnabled });
    if (!this.enabled || !this.ctx) return;
    if (next) {
      this.startAmbientLayer(this.ctx);
    } else {
      this.stopAmbientLayer();
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-ish filtered drift (not harsh white noise)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.6;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private startAmbientLayer(ctx: AudioContext) {
    if (this.ambientOscA || !this.masterGain) return;
    if (this.stopTimeoutId !== null) {
      window.clearTimeout(this.stopTimeoutId);
      this.stopTimeoutId = null;
    }

    // 1. Subtle breathing low-pass neon synth pad (A1 + quiet E2 fifth)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 230;
    filter.Q.value = 0.9;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.075; // ~13.3s slow breathing cycle
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 65;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const padGain = ctx.createGain();
    padGain.gain.value = 0.0;

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 55;

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 82.41;

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(padGain);
    padGain.connect(this.masterGain);

    // 2. Very quiet distant city air shimmer
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.getNoiseBuffer(ctx);
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 620;
    noiseFilter.Q.value = 0.7;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.0;

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    const now = ctx.currentTime;
    oscA.start(now);
    oscB.start(now);
    lfo.start(now);
    noiseSource.start(now);

    padGain.gain.setTargetAtTime(0.075, now, 0.75);
    noiseGain.gain.setTargetAtTime(0.018, now, 0.9);

    this.ambientGain = padGain;
    this.ambientOscA = oscA;
    this.ambientOscB = oscB;
    this.ambientLfo = lfo;
    this.ambientLfoGain = lfoGain;
    this.ambientFilter = filter;
    this.noiseSource = noiseSource;
    this.noiseFilter = noiseFilter;
    this.noiseGain = noiseGain;
  }

  private stopAmbientLayer(immediate = false) {
    const oscA = this.ambientOscA;
    const oscB = this.ambientOscB;
    const lfo = this.ambientLfo;
    const lfoGain = this.ambientLfoGain;
    const filter = this.ambientFilter;
    const padGain = this.ambientGain;
    const noiseSource = this.noiseSource;
    const noiseFilter = this.noiseFilter;
    const noiseGain = this.noiseGain;

    this.ambientOscA = null;
    this.ambientOscB = null;
    this.ambientLfo = null;
    this.ambientLfoGain = null;
    this.ambientFilter = null;
    this.ambientGain = null;
    this.noiseSource = null;
    this.noiseFilter = null;
    this.noiseGain = null;

    if (this.stopTimeoutId !== null) {
      window.clearTimeout(this.stopTimeoutId);
      this.stopTimeoutId = null;
    }

    const cleanupNodes = () => {
      for (const n of [oscA, oscB, lfo, noiseSource]) {
        try {
          n?.stop();
        } catch {
          // Ignore already-stopped nodes
        }
      }
      for (const n of [oscA, oscB, lfo, lfoGain, filter, padGain, noiseSource, noiseFilter, noiseGain]) {
        try {
          n?.disconnect();
        } catch {
          // Ignore already-disconnected nodes
        }
      }
    };

    if (immediate || !this.ctx || (!padGain && !noiseGain)) {
      cleanupNodes();
      return;
    }

    const now = this.ctx.currentTime;
    padGain?.gain.setTargetAtTime(0, now, 0.08);
    noiseGain?.gain.setTargetAtTime(0, now, 0.08);
    this.stopTimeoutId = window.setTimeout(() => {
      this.stopTimeoutId = null;
      cleanupNodes();
    }, 300);
  }

  /** Soft subtle tactile click for buttons & selectors */
  public playTick() {
    if (!this.canPlay('tick', 35) || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Whisper-quiet digital keystroke click for terminal typing */
  public playType() {
    if (!this.canPlay('type', 42) || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const pitch = 700 + Math.random() * 140;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.022);
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  /** Airy resonant shimmer when activating or approaching a holographic portal */
  public playHoloActivate() {
    if (!this.canPlay('holo', 220) || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.16);
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 1.6;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Gentle harmonic open swoosh for modals & terminals */
  public playModalOpen() {
    this.playTransition(1);
  }

  /** Soft descending close swoosh for modals & terminals */
  public playModalClose() {
    this.playTransition(-1);
  }

  /** Gentle harmonic sweep for project exhibition transitions */
  public playTransition(direction: 1 | -1) {
    if (!this.canPlay(direction >= 0 ? 'open' : 'close', 110) || !this.ctx || !this.masterGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const startFreq = direction >= 0 ? 185 : 270;
    const endFreq = direction >= 0 ? 310 : 165;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.18);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.072, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /** Crisp synth jump lift when avatar leaps */
  public playJump() {
    if (!this.canPlay('jump', 160) || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Shimmering two-note cyberpunk chime when discovering a station */
  public playDiscovery() {
    if (!this.canPlay('discovery', 240) || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523.25, 783.99].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.082, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  /** Refined ascending confirmation triad for access granted / copy / unlock cues */
  public playAccessGranted() {
    if (!this.canPlay('access', 220) || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [659.25, 830.61, 987.77].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.068, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }

  public dispose() {
    this.stopAmbientLayer(true);
    if (this.visibilityBound) {
      document.removeEventListener('visibilitychange', this.visibilityBound);
      this.visibilityBound = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
    this.noiseBuffer = null;
    this.enabled = false;
    this.lastPlayed.clear();
  }
}

export const uiAudio = new NexusAudioEngine();
