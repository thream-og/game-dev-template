import type { SoundName } from './types';

// Five tiny synthesized sounds, so a prototype gives feedback without any audio files.
const TONES: Record<SoundName, { notes: number[]; step: number; type: OscillatorType }> = {
  tap: { notes: [520], step: 0.05, type: 'triangle' },
  good: { notes: [520, 780], step: 0.08, type: 'triangle' },
  bad: { notes: [220, 165], step: 0.1, type: 'sawtooth' },
  win: { notes: [520, 660, 780, 1040], step: 0.12, type: 'triangle' },
  lose: { notes: [330, 262, 196], step: 0.16, type: 'sawtooth' },
};

export class Sounds {
  private context: AudioContext | null = null;
  volume = 0.6;

  play(name: SoundName): void {
    if (this.volume <= 0) return;
    try {
      this.context ??= new AudioContext();
      const ctx = this.context;
      if (ctx.state === 'suspended') void ctx.resume();
      const tone = TONES[name];
      tone.notes.forEach((frequency, i) => {
        const start = ctx.currentTime + i * tone.step;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = tone.type;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.18 * this.volume, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.step * 1.6);
        oscillator.connect(gain).connect(ctx.destination);
        oscillator.start(start);
        oscillator.stop(start + tone.step * 1.7);
      });
    } catch { /* no sound is never a reason to stop the game */ }
  }
}
