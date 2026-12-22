/**
 * Zero-dependency Web Audio API engine for VINEET // NEXUS.
 * - Muted by default (never autoplays before explicit user interaction).
 * - Synthesizes subtle UI ticks, project transition sweeps, and an optional low ambient drone.
 * - Zero external MP3/network dependencies.
 */

class NexusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscA: OscillatorNode | null = null;
  private ambientOscB: OscillatorNode | null = null;
  private enabled = false;
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? this.volume : 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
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
      this.startAmbientPad(ctx);
      this.playTick();
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.06);
      this.stopAmbientPad();
    }
    return this.enabled;
  }

  public setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next));
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  private startAmbientPad(ctx: AudioContext) {
    if (this.ambientOscA || !this.masterGain) return;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;

    const gain = ctx.createGain();
    gain.gain.value = 0.0;

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 55; // Deep A1

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 82.41; // Quiet fifth E2

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    oscA.start();
    oscB.start();
    gain.gain.setTargetAtTime(0.085, ctx.currentTime, 0.6);

    this.ambientGain = gain;
    this.ambientOscA = oscA;
    this.ambientOscB = oscB;
  }

  private stopTimeoutId: number | null = null;

  private stopAmbientPad(immediate = false) {
    const oscA = this.ambientOscA;
    const oscB = this.ambientOscB;
    const gain = this.ambientGain;
    this.ambientOscA = null;
    this.ambientOscB = null;
    this.ambientGain = null;

    if (this.stopTimeoutId !== null) {
      window.clearTimeout(this.stopTimeoutId);
      this.stopTimeoutId = null;
    }

    const cleanupNodes = () => {
      try {
        oscA?.stop();
        oscB?.stop();
        oscA?.disconnect();
        oscB?.disconnect();
        gain?.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    };

    if (immediate || !this.ctx || !gain) {
      cleanupNodes();
      return;
    }

    const now = this.ctx.currentTime;
    gain.gain.setTargetAtTime(0, now, 0.08);
    this.stopTimeoutId = window.setTimeout(() => {
      this.stopTimeoutId = null;
      cleanupNodes();
    }, 280);
  }

  /** Soft subtle tactile click for buttons & selectors */
  public playTick() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Gentle harmonic sweep for project exhibition transitions */
  public playTransition(direction: 1 | -1) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const startFreq = direction >= 0 ? 180 : 260;
    const endFreq = direction >= 0 ? 290 : 165;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.19);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /** Crisp synth jump whoosh when avatar leaps */
  public playJump() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Shimmering two-note cyberpunk chime when discovering a station */
  public playDiscovery() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523.25, 783.99].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.085, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + 0.36);
    });
  }

  public dispose() {
    this.stopAmbientPad(true);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
    this.enabled = false;
  }
}

export const uiAudio = new NexusAudioEngine();
