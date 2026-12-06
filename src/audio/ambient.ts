/**
 * Opt-in 432 Hz ambient drone. Nothing is created until the visitor presses
 * the sound button, which satisfies autoplay policies and keeps the default
 * experience silent and cheap.
 */
export class AmbientAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private bins: Uint8Array<ArrayBuffer> | null = null;
  private oscillators: OscillatorNode[] = [];
  private active = false;
  private level = 0;

  get enabled(): boolean {
    return this.active;
  }

  async setEnabled(next: boolean): Promise<boolean> {
    if (next) {
      await this.start();
    } else {
      this.stop();
    }
    return this.active;
  }

  private async start(): Promise<void> {
    if (this.active) return;

    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;

    if (!this.context) {
      this.context = new AudioCtor();
    }
    const context = this.context;
    if (context.state === 'suspended') {
      await context.resume();
    }

    const master = context.createGain();
    master.gain.value = 0;

    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.85;

    master.connect(analyser);
    analyser.connect(context.destination);

    this.master = master;
    this.analyser = analyser;
    this.bins = new Uint8Array(new ArrayBuffer(analyser.fftSize));

    const voices: ReadonlyArray<{ frequency: number; type: OscillatorType; gain: number }> = [
      { frequency: 216, type: 'sine', gain: 0.5 },
      { frequency: 432, type: 'sine', gain: 0.35 },
      { frequency: 648, type: 'triangle', gain: 0.12 },
    ];

    this.oscillators = voices.map((voice) => {
      const oscillator = context.createOscillator();
      oscillator.type = voice.type;
      oscillator.frequency.value = voice.frequency;

      const gain = context.createGain();
      gain.gain.value = voice.gain;

      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start();

      return oscillator;
    });

    this.active = true;
    master.gain.setTargetAtTime(0.07, context.currentTime, 0.6);
  }

  private stop(): void {
    const context = this.context;
    const master = this.master;
    if (context && master) {
      master.gain.setTargetAtTime(0, context.currentTime, 0.25);
    }

    const oscillators = this.oscillators;
    this.oscillators = [];
    window.setTimeout(() => {
      for (const oscillator of oscillators) {
        try {
          oscillator.stop();
          oscillator.disconnect();
        } catch {
          // Already stopped; nothing to clean up.
        }
      }
    }, 600);

    this.active = false;
    this.level = 0;
  }

  /** Smoothed 0..1 loudness for driving visual intensity. */
  getLevel(): number {
    const analyser = this.analyser;
    const bins = this.bins;
    if (!this.active || !analyser || !bins) {
      this.level += (0 - this.level) * 0.1;
      return this.level;
    }

    analyser.getByteTimeDomainData(bins);
    let sum = 0;
    for (let i = 0; i < bins.length; i += 1) {
      const sample = (bins[i] - 128) / 128;
      sum += sample * sample;
    }
    const rms = Math.sqrt(sum / bins.length);
    const target = Math.min(1, rms * 7);
    this.level += (target - this.level) * 0.18;
    return this.level;
  }

  async dispose(): Promise<void> {
    this.stop();
    if (this.context) {
      await this.context.close();
      this.context = null;
    }
    this.master = null;
    this.analyser = null;
    this.bins = null;
  }
}
