import type { ToolId } from './types';

type BrushSoundType = ToolId | 'fineliner';

/**
 * Real-time procedural Web Audio ASMR synthesizer.
 * Creates authentic, tactile paper-friction sounds (marker, colored pencil, crayon,
 * watercolor wash, glitter twinkle, fineliner trace) with zero external audio files.
 */
class AsmrAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private brownBuffer: AudioBuffer | null = null;

  private activeSource: AudioBufferSourceNode | null = null;
  private activeFilter: BiquadFilterNode | null = null;
  private activeFilter2: BiquadFilterNode | null = null;
  private activeGain: GainNode | null = null;
  private activeLfo: OscillatorNode | null = null;
  private activeLfoGain: GainNode | null = null;
  private activeTool: BrushSoundType | null = null;

  private muted = false;
  private sparkleAccumulator = 0;
  private pentatonicStep = 0;

  private readonly pentatonicFreqs = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopStroke();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);
        this.createNoiseBuffers();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffers(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2.5;

    // Pink-ish noise buffer (natural organic friction texture)
    const pink = this.ctx.createBuffer(1, length, sampleRate);
    const pinkData = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      pinkData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
    }
    this.noiseBuffer = pink;

    // Soft brown noise buffer (velvet felt marker / watercolor brush)
    const brown = this.ctx.createBuffer(1, length, sampleRate);
    const brownData = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      brownData[i] = (last + 0.03 * white) / 1.03;
      last = brownData[i];
      brownData[i] *= 2.4;
    }
    this.brownBuffer = brown;
  }

  public startStroke(tool: BrushSoundType): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || !this.brownBuffer) return;

    this.stopStroke();
    if (tool === 'bucket') return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.loop = true;
    src.buffer = tool === 'marker' || tool === 'watercolor' ? this.brownBuffer : this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const filter2 = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    // Subtle LFO gives tactile paper-grain modulation
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    switch (tool) {
      case 'fineliner':
        filter.type = 'bandpass';
        filter.frequency.value = 2650;
        filter.Q.value = 2.0;
        filter2.type = 'highpass';
        filter2.frequency.value = 1100;
        lfo.frequency.value = 17;
        lfoGain.gain.value = 420;
        break;
      case 'marker':
        filter.type = 'bandpass';
        filter.frequency.value = 920;
        filter.Q.value = 1.1;
        filter2.type = 'lowpass';
        filter2.frequency.value = 2300;
        lfo.frequency.value = 9;
        lfoGain.gain.value = 140;
        break;
      case 'pencil':
        filter.type = 'bandpass';
        filter.frequency.value = 3900;
        filter.Q.value = 2.4;
        filter2.type = 'highpass';
        filter2.frequency.value = 1600;
        lfo.frequency.value = 26;
        lfoGain.gain.value = 650;
        break;
      case 'crayon':
        filter.type = 'bandpass';
        filter.frequency.value = 1520;
        filter.Q.value = 1.6;
        filter2.type = 'lowpass';
        filter2.frequency.value = 3100;
        lfo.frequency.value = 22;
        lfoGain.gain.value = 380;
        break;
      case 'watercolor':
        filter.type = 'bandpass';
        filter.frequency.value = 640;
        filter.Q.value = 0.85;
        filter2.type = 'lowpass';
        filter2.frequency.value = 1500;
        lfo.frequency.value = 5.5;
        lfoGain.gain.value = 110;
        break;
      case 'glitter':
        filter.type = 'highpass';
        filter.frequency.value = 3400;
        filter2.type = 'lowpass';
        filter2.frequency.value = 6800;
        lfo.frequency.value = 14;
        lfoGain.gain.value = 500;
        break;
      case 'eraser':
        filter.type = 'bandpass';
        filter.frequency.value = 780;
        filter.Q.value = 0.9;
        filter2.type = 'lowpass';
        filter2.frequency.value = 1800;
        lfo.frequency.value = 12;
        lfoGain.gain.value = 120;
        break;
    }

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    src.connect(filter);
    filter.connect(filter2);
    filter2.connect(gain);
    gain.connect(this.masterGain);

    lfo.start(now);
    src.start(now, Math.random() * 1.5);

    this.activeSource = src;
    this.activeFilter = filter;
    this.activeFilter2 = filter2;
    this.activeGain = gain;
    this.activeLfo = lfo;
    this.activeLfoGain = lfoGain;
    this.activeTool = tool;
    this.sparkleAccumulator = 0;
  }

  public updateStroke(speedPxPerMs: number, stepDistance: number): void {
    if (this.muted || !this.ctx || !this.activeGain || !this.activeFilter || !this.activeTool) return;

    const now = this.ctx.currentTime;
    const clampedSpeed = Math.min(2.2, Math.max(0, speedPxPerMs));
    const intensity = Math.min(1, clampedSpeed / 0.85);

    let baseGain = 0.24;
    let baseFreq = 1200;
    let freqSpan = 700;

    switch (this.activeTool) {
      case 'fineliner':
        baseGain = 0.34;
        baseFreq = 2400;
        freqSpan = 1200;
        break;
      case 'marker':
        baseGain = 0.38;
        baseFreq = 760;
        freqSpan = 560;
        break;
      case 'pencil':
        baseGain = 0.36;
        baseFreq = 3500;
        freqSpan = 1500;
        break;
      case 'crayon':
        baseGain = 0.30;
        baseFreq = 1280;
        freqSpan = 880;
        break;
      case 'watercolor':
        baseGain = 0.32;
        baseFreq = 520;
        freqSpan = 420;
        break;
      case 'glitter':
        baseGain = 0.14;
        baseFreq = 3600;
        freqSpan = 1600;
        this.sparkleAccumulator += stepDistance;
        if (this.sparkleAccumulator > 22) {
          this.sparkleAccumulator = 0;
          this.playSparkleTick();
        }
        break;
      case 'eraser':
        baseGain = 0.28;
        baseFreq = 650;
        freqSpan = 450;
        break;
    }

    const targetGain = stepDistance < 0.4 ? 0.015 : baseGain * (0.3 + intensity * 0.7);
    this.activeGain.gain.setTargetAtTime(targetGain, now, 0.025);
    this.activeFilter.frequency.setTargetAtTime(baseFreq + intensity * freqSpan, now, 0.04);
  }

  public stopStroke(): void {
    const ctx = this.ctx;
    const gain = this.activeGain;
    const src = this.activeSource;
    const lfo = this.activeLfo;

    this.activeSource = null;
    this.activeFilter = null;
    this.activeFilter2 = null;
    this.activeGain = null;
    this.activeLfo = null;
    this.activeLfoGain = null;
    this.activeTool = null;

    if (ctx && gain && src && lfo) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.022);
      setTimeout(() => {
        try {
          src.stop();
          lfo.stop();
          src.disconnect();
          lfo.disconnect();
        } catch {
          // Already stopped
        }
      }, 120);
    }
  }

  /** Soft cap-pop / wooden click when changing tools */
  public playToolSelect(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.055);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  /** Soft ceramic tap when selecting a color swatch */
  public playColorTap(index = 0): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const pitch = 520 + (index % 12) * 32;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.86, now + 0.065);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Satisfying gentle wash / pop for tap-fill bucket */
  public playBucketFill(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  /** Delicate twinkling shimmer tick for glitter pen */
  public playSparkleTick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freqs = [1760, 2093, 2349, 2637, 3136];
    const freq = freqs[Math.floor(Math.random() * freqs.length)];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** Gentle paper rustle when flipping pages or undoing */
  public playPaperTurn(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.18);
    filter.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random());
    src.stop(now + 0.26);
  }

  /** Ascending pentatonic kalimba chime when a region finishes coloring */
  public playRegionComplete(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const base = this.pentatonicFreqs[this.pentatonicStep % this.pentatonicFreqs.length];
    this.pentatonicStep += 1;

    [base, base * 1.25].forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.12 : 0.08, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  /** Warm crystalline chime when finishing outline trace phase */
  public playTraceComplete(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /** Lush dreamy harp arpeggio on completing a full coloring page */
  public playPageComplete(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }
}

export const asmrAudio = new AsmrAudioEngine();
