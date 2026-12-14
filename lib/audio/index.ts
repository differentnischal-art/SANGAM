import type { EnvironmentalClue } from "@/types";

const FREQUENCIES: Record<string, number> = {
  "river-audio-current": 196,
  "bridge-audio-creak": 262,
  "mountain-audio-rockfall": 110,
};

/** Placeholder Web Audio adapter. The mission remains fully playable without it. */
export class AudioCuePlayer {
  private context: AudioContext | null = null;

  playClue(clue: EnvironmentalClue, pan = 0): void {
    if (typeof window === "undefined" || !window.AudioContext) return;
    this.context ??= new window.AudioContext();
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const panner = this.context.createStereoPanner();
    oscillator.frequency.value = FREQUENCIES[clue.id] ?? 220;
    oscillator.type = "sine";
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    gain.gain.setValueAtTime(0.0001, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, this.context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + 0.35);
    oscillator.connect(gain).connect(panner).connect(this.context.destination);
    oscillator.start();
    oscillator.stop(this.context.currentTime + 0.36);
  }

  playDirectionalGuidance(pan: number, urgent = false): void {
    if (typeof window === "undefined" || !window.AudioContext) return;
    this.context ??= new window.AudioContext();
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const panner = this.context.createStereoPanner();
    const now = this.context.currentTime;
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(urgent ? 180 : 330, now);
    oscillator.frequency.linearRampToValueAtTime(urgent ? 110 : 440, now + 0.22);
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(urgent ? 0.11 : 0.06, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    oscillator.connect(gain).connect(panner).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.3);
  }

  stop(): void {
    void this.context?.suspend();
  }
}
