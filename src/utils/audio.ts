/**
 * Telemetry Audio Engine using pure Web Audio API.
 * Provides high-tech telemetry sounds, static radio noise, and rev-limit beeps.
 * Safe for Next.js SSR (loads only on client side).
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private mainVolume: GainNode | null = null;
  private staticOscillator: AudioWorkletNode | ScriptProcessorNode | null = null;

  constructor() {
    // Lazy loaded on first user interaction to comply with browser autoplay policies
  }

  private init() {
    if (this.ctx || typeof window === "undefined") return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.mainVolume = this.ctx.createGain();
      this.mainVolume.gain.setValueAtTime(0.08, this.ctx.currentTime); // Subtle base volume
      this.mainVolume.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Web Audio API not supported:", e);
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.mainVolume && this.ctx) {
      this.mainVolume.gain.setValueAtTime(muted ? 0 : 0.08, this.ctx.currentTime);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Technical mechanical alert beep (chirp) for telemetry panels hover.
   */
  public playBeep(freq: number = 880, duration: number = 0.04) {
    this.init();
    if (this.isMuted || !this.ctx || !this.mainVolume) return;

    // Auto resume if context is suspended by browser
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      // Sweep down frequency slightly for premium tech chirp sound
      osc.frequency.exponentialRampToValueAtTime(freq / 1.5, t + duration);

      gainNode.gain.setValueAtTime(0.05, t);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(gainNode);
      gainNode.connect(this.mainVolume);

      osc.start(t);
      osc.stop(t + duration);
    } catch (e) {
      // Ignore audio errors during navigation
    }
  }

  /**
   * Hum of a high-tech F1 telemetry link (sine wave changing frequency based on scroll speed).
   */
  public playClick() {
    this.playBeep(1200, 0.02);
  }

  /**
   * Rev limiter shift light alert sound (high-frequency square wave beep).
   */
  public playRevAlert() {
    this.init();
    if (this.isMuted || !this.ctx || !this.mainVolume) return;

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(1600, t);

      gainNode.gain.setValueAtTime(0.12, t);
      gainNode.gain.setValueAtTime(0.12, t + 0.03);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);

      osc.connect(gainNode);
      gainNode.connect(this.mainVolume);

      osc.start(t);
      osc.stop(t + 0.05);
    } catch (e) {
      // Ignore
    }
  }

  /**
   * Tactical pitwall radio button beep sound.
   */
  public playRadioBeep(isOpening: boolean) {
    this.init();
    if (this.isMuted || !this.ctx || !this.mainVolume) return;

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    try {
      const t = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      const duration = 0.12;

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(isOpening ? 650 : 500, t);
      osc1.frequency.setValueAtTime(isOpening ? 850 : 380, t + 0.05);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(isOpening ? 654 : 504, t);
      osc2.frequency.setValueAtTime(isOpening ? 854 : 384, t + 0.05);

      gainNode.gain.setValueAtTime(0.03, t);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(this.mainVolume);

      osc1.start(t);
      osc1.stop(t + duration);
      osc2.start(t);
      osc2.stop(t + duration);

      // Play transient radio static puff
      this.playStaticNoise(0.15);
    } catch (e) {
      // Ignore
    }
  }

  /**
   * Simulates a puff of static radio noise.
   */
  private playStaticNoise(duration: number) {
    if (!this.ctx || !this.mainVolume) return;

    try {
      const t = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Fill buffer with white noise
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseNode = this.ctx.createBufferSource();
      noiseNode.buffer = buffer;

      // Bandpass filter to make it sound like walkie talkie radio
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1000, t);
      filter.Q.setValueAtTime(1.5, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.02, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      noiseNode.connect(filter);
      filter.connect(gain);
      gain.connect(this.mainVolume);

      noiseNode.start(t);
      noiseNode.stop(t + duration);
    } catch (e) {
      // Ignore
    }
  }
}

// Singleton export
export const audio = new AudioEngine();
