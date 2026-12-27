const MUTE_KEY = 'botnet_wars_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.08,
    delay = 0,
    freqEnd?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click(): void {
    this.playTone(580, 0.045, 'sine', 0.045, 0, 420);
  }

  public deploy(): void {
    this.playTone(320, 0.08, 'triangle', 0.07, 0, 480);
  }

  public diceRoll(): void {
    const freqs = [240, 310, 270, 380, 290];
    freqs.forEach((f, i) => {
      this.playTone(f + Math.random() * 60, 0.045, 'square', 0.032, i * 0.045, f * 0.7);
    });
  }

  public breachHit(): void {
    this.playTone(520, 0.14, 'sawtooth', 0.06, 0, 780);
    this.playTone(880, 0.16, 'triangle', 0.055, 0.06, 1040);
  }

  public defenseBlock(): void {
    this.playTone(190, 0.16, 'sawtooth', 0.07, 0, 95);
  }

  public conquest(): void {
    this.playTone(440, 0.12, 'triangle', 0.07, 0);
    this.playTone(554.37, 0.12, 'triangle', 0.07, 0.08);
    this.playTone(659.25, 0.22, 'triangle', 0.08, 0.16);
  }

  public continentCapture(): void {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => this.playTone(n, 0.22, 'triangle', 0.085, i * 0.09));
  }

  public cardTrade(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.playTone(n, 0.15, 'sine', 0.07, i * 0.06));
  }

  public fortify(): void {
    this.playTone(300, 0.11, 'sine', 0.06, 0, 420);
    this.playTone(420, 0.11, 'sine', 0.06, 0.09, 520);
  }

  public victory(): void {
    const fanfare = [
      { f: 523.25, d: 0.18, t: 0 },
      { f: 659.25, d: 0.18, t: 0.14 },
      { f: 783.99, d: 0.18, t: 0.28 },
      { f: 1046.5, d: 0.55, t: 0.42 },
    ];
    fanfare.forEach((n) => this.playTone(n.f, n.d, 'triangle', 0.09, n.t));
  }
}

export const sound = new SoundEngine();
