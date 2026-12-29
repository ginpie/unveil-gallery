/**
 * All sound in Unveil is synthesised in the browser: a slow late-night
 * arpeggio for the gallery and a grainy brush sound while a veil is lifted.
 * Nothing is loaded from the network, so the game works completely offline.
 */

type Scene = "home" | "page";

const STEP_SECONDS = 0.43;
const STEPS_PER_CHORD = 16;

// B minor / D major, voiced in a low, warm register.
const CHORDS: number[][] = [
  [47, 54, 57, 61, 64, 66],
  [43, 50, 54, 59, 62, 66],
  [50, 57, 61, 64, 66, 69],
  [45, 52, 57, 59, 61, 64],
];

const ARP_PATTERNS: number[][] = [
  [0, -1, 2, 4, -1, 3, 5, -1, 2, -1, 1, 4, -1, 5, 3, -1],
  [1, -1, 3, 5, -1, 4, 2, -1, 0, -1, 4, 2, -1, 5, 1, -1],
];

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

class GalleryAudio {
  private ctx: AudioContext | null = null;
  private ambientBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted = false;
  private scene: Scene = "home";
  private unlocked = false;
  private visible = true;
  private timer: number | null = null;
  private nextStepTime = 0;
  private step = 0;
  private lastScratch = 0;

  setMuted(muted: boolean): void {
    if (this.muted === muted) return;
    this.muted = muted;
    if (!this.ctx || !this.ambientBus || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    this.ambientBus.gain.setTargetAtTime(muted ? 0 : this.ambientLevel(), now, 0.25);
    this.sfxBus.gain.setTargetAtTime(muted ? 0 : 0.9, now, 0.08);
    if (muted) this.stopAmbient();
    else if (this.unlocked) this.startAmbient();
  }

  setScene(scene: Scene): void {
    this.scene = scene;
    if (!this.ctx || !this.ambientBus) return;
    this.ambientBus.gain.setTargetAtTime(
      this.muted ? 0 : this.ambientLevel(),
      this.ctx.currentTime,
      0.8,
    );
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    if (!this.ctx || !this.ambientBus) return;
    if (!visible) this.stopAmbient();
    else if (this.unlocked && !this.muted) this.startAmbient();
    this.ambientBus.gain.setTargetAtTime(
      visible && !this.muted ? this.ambientLevel() : 0,
      this.ctx.currentTime,
      0.25,
    );
  }

  private ambientLevel(): number {
    return this.scene === "page" ? 0.11 : 0.17;
  }

  private createContext(): void {
    if (this.ctx) return;
    const Ctor =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0.72;
      master.connect(ctx.destination);

      const ambientBus = ctx.createGain();
      ambientBus.gain.value = this.muted ? 0 : this.ambientLevel();
      ambientBus.connect(master);

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = this.muted ? 0 : 0.9;
      sfxBus.connect(master);

      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.38;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.26;
      const wet = ctx.createGain();
      wet.gain.value = 0.24;
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(master);
      ambientBus.connect(delay);
      sfxBus.connect(delay);

      const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
      const data = noise.getChannelData(0);
      // Softened white noise reads as paper fibres rather than static.
      let previous = 0;
      for (let i = 0; i < data.length; i += 1) {
        const white = Math.random() * 2 - 1;
        previous = previous * 0.42 + white * 0.58;
        data[i] = previous;
      }

      this.ctx = ctx;
      this.ambientBus = ambientBus;
      this.sfxBus = sfxBus;
      this.noise = noise;
    } catch {
      this.ctx = null;
    }
  }

  /** Call from the first real user gesture; browsers require it for audio. */
  unlock(): void {
    if (this.muted) return;
    this.createContext();
    const ctx = this.ctx;
    if (!ctx) return;
    this.unlocked = true;
    if (ctx.state !== "running") void ctx.resume().catch(() => undefined);
    if (this.visible) this.startAmbient();
  }

  private startAmbient(): void {
    if (this.timer !== null || !this.ctx || !this.visible || this.muted) return;
    const ctx = this.ctx;
    this.nextStepTime = Math.max(this.nextStepTime, ctx.currentTime + 0.12);
    this.pump();
    this.timer = window.setInterval(() => this.pump(), 280);
  }

  private stopAmbient(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private pump(): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || !this.visible || ctx.state !== "running") return;
    if (this.nextStepTime < ctx.currentTime - 0.4) this.nextStepTime = ctx.currentTime + 0.1;
    while (this.nextStepTime < ctx.currentTime + 0.9) {
      this.scheduleStep(this.step, this.nextStepTime);
      this.step += 1;
      this.nextStepTime += STEP_SECONDS;
    }
  }

  private scheduleStep(step: number, when: number): void {
    const ctx = this.ctx;
    const ambient = this.ambientBus;
    if (!ctx || !ambient) return;
    const chordIndex = Math.floor(step / STEPS_PER_CHORD) % CHORDS.length;
    const chord = CHORDS[chordIndex]!;
    const position = step % STEPS_PER_CHORD;
    const barIndex = Math.floor(step / STEPS_PER_CHORD);

    if (position === 0) {
      // A barely-there pad holds the room while the plucked notes drift over it.
      const padDuration = STEP_SECONDS * STEPS_PER_CHORD;
      for (let i = 0; i < 4; i += 1) {
        this.pad(midiToHz(chord[i]!) / 2, when, padDuration, 0.027, ambient);
      }
    }

    const pattern = ARP_PATTERNS[barIndex % ARP_PATTERNS.length]!;
    const pick = pattern[position] ?? -1;
    if (pick >= 0) {
      const midi = chord[pick]! + 12 + (barIndex % 3 === 2 && position % 7 === 0 ? 12 : 0);
      this.pluck(midiToHz(midi), when, 0.78, 0.04, ambient, true);
    }
  }

  private pad(frequency: number, when: number, duration: number, level: number, bus: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const gain = ctx.createGain();
    const attack = 1.2;
    const release = 2.6;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(level, when + attack);
    gain.gain.setValueAtTime(level, when + Math.max(attack, duration - release));
    gain.gain.linearRampToValueAtTime(0, when + duration);
    gain.connect(bus);
    const oscillator = ctx.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    const detune = ctx.createOscillator();
    detune.type = "triangle";
    detune.frequency.value = frequency * 1.003;
    const detuneGain = ctx.createGain();
    detuneGain.gain.value = 0.22;
    oscillator.connect(gain);
    detune.connect(detuneGain);
    detuneGain.connect(gain);
    oscillator.start(when);
    detune.start(when);
    oscillator.stop(when + duration + 0.05);
    detune.stop(when + duration + 0.05);
  }

  private pluck(
    frequency: number,
    when: number,
    decay: number,
    level: number,
    bus: AudioNode,
    bell: boolean,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(level, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    gain.connect(bus);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = Math.min(6400, frequency * 5.2);
    filter.Q.value = 0.35;
    filter.connect(gain);

    const oscillator = ctx.createOscillator();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    oscillator.connect(filter);
    oscillator.start(when);
    oscillator.stop(when + decay + 0.05);

    if (bell) {
      const overtone = ctx.createOscillator();
      overtone.type = "sine";
      overtone.frequency.value = frequency * 2.005;
      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.22;
      overtone.connect(overtoneGain);
      overtoneGain.connect(filter);
      overtone.start(when);
      overtone.stop(when + decay * 0.7);
    }
  }

  /** Papery brushing sound driven while a pointer is down. */
  scratch(intensity: number): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || !this.noise || !this.sfxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    if (now - this.lastScratch < 0.042) return;
    this.lastScratch = now;
    const duration = 0.085 + intensity * 0.06;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 820 + intensity * 1050;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.17 * intensity, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    source.start(now, Math.random() * 0.6, duration);
    source.stop(now + duration + 0.03);
  }

  chime(kind: "layer" | "done" | "unlock" | "signature"): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || !this.sfxBus || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const notes =
      kind === "done" || kind === "signature"
        ? [493.88, 587.33, 739.99, 880, 1108.73]
        : kind === "unlock"
          ? [392, 587.33, 783.99, 1174.66]
          : [587.33, 739.99, 880];
    notes.forEach((frequency, index) => {
      this.pluck(frequency, now + index * 0.105, kind === "done" ? 1.05 : 0.82, 0.085, this.sfxBus!, true);
    });
  }
}

export const galleryAudio = new GalleryAudio();
