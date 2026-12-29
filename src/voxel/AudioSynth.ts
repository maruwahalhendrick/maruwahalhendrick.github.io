/**
 * Zero-asset Web Audio Procedural Sound Synthesizer (opt-in, default muted).
 * Synthesizes subtle atelier ambience:
 *  - Soft golden-hour window breeze (low-passed noise bed)
 *  - Gentle ThinkPad E430 mechanical key clicks
 *  - Crisp paper page-flip rustle on book/logbook turns
 *  - Warm soft UI click on station focus
 */
export class AtelierAudioSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;
  private lastKeyTick = -1;

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (on) {
      this.ensureStarted();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.32, this.ctx.currentTime, 0.12);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
  }

  private ensureStarted(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    // 2-second reusable pink-ish noise buffer
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.018) * 0.35;
    }

    // Subtle warm atelier breeze + CRT air bed
    const bed = ctx.createBufferSource();
    bed.buffer = buf;
    bed.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.16;
    bed.connect(lp).connect(bedGain).connect(master);
    bed.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.noiseBuffer = buf;
  }

  public tickTyping(elapsed: number, active: boolean): void {
    if (!this.enabled || !active || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const step = Math.floor(elapsed * 5.2);
    if (step === this.lastKeyTick) return;
    this.lastKeyTick = step;
    // Slight natural rhythm skip so typing sounds organic
    if (step % 7 === 0 || step % 11 === 0) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1450 + ((step * 173) % 520);
    bp.Q.value = 2.8;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.075, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    src.connect(bp).connect(env).connect(this.masterGain);
    src.start(now, (step * 0.13) % 1.4, 0.04);
  }

  public playPageFlip(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    bp.Q.value = 1.4;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.16, now + 0.05);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    src.connect(bp).connect(env).connect(this.masterGain);
    src.start(now, 0.2, 0.24);
  }

  public playStationFocus(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.075);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(env).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public dispose(): void {
    this.enabled = false;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.noiseBuffer = null;
  }
}
