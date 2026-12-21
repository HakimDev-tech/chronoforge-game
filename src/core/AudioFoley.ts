/**
 * AudioFoley — Synthèse procédurale ASMR mécanique (100% Halal)
 * ZÉRO musique, ZÉRO instrument, ZÉRO mélodie.
 * Uniquement des bruitages physiques réalistes via Web Audio API.
 */
export class AudioFoley {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private lastScrubTime = 0;
  private unavailable = false;
  private disposed = false;

  public unlock(): void {
    if (this.unavailable || this.disposed) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext
        ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        this.unavailable = true;
        console.warn('CHRONOFORGE audio unavailable: Web Audio API is not supported.');
        return;
      }
      try {
        this.ctx = new AudioCtx();
        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      } catch (error) {
        this.unavailable = true;
        this.ctx = null;
        this.noiseBuffer = null;
        console.warn('CHRONOFORGE audio initialization failed; gameplay will continue without sound.', error);
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch((error: unknown) => {
        console.warn('CHRONOFORGE audio context could not resume; gameplay will continue.', error);
      });
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const context = this.ctx;
    this.ctx = null;
    this.noiseBuffer = null;
    if (context && context.state !== 'closed') {
      void context.close().catch((error: unknown) => {
        console.warn('CHRONOFORGE audio context could not close cleanly.', error);
      });
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 0.6;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /** Clic sec de tournevis à cliquet */
  public playRatchetClick(): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400 + Math.random() * 500, now);
    filter.Q.value = 6.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.05);
  }

  /** Bruit de brosse métallique sur l'oxydation (modulé par cadence) */
  public playBrushScrub(): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    if (now - this.lastScrubTime < 0.065) return;
    this.lastScrubTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200 + Math.random() * 900, now);
    filter.Q.value = 2.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now, Math.random() * 0.25, 0.08);
  }

  /** Claquement métallique d'un engrenage qui se verrouille */
  public playGearSnap(): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Impact sec
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1600, now);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.26, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    src.connect(hp).connect(g1).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.065);

    // Résonance courte d'acier/laiton
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.09, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(g2).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Goutte d'huile physique sur un pivot */
  public playOilDrop(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.055);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Impulsion mécanique d'échappement (tic-tac) */
  public playTick(isTock = false): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isTock ? 1950 : 2550, now);
    filter.Q.value = 10;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.03);
  }

  /** Tampon d'encre sec « CERTIFIÉ » */
  public playStampThud(): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(lp).connect(gain).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.15);
  }
}
