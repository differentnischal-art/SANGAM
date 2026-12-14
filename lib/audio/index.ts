import type { EnvironmentalClue } from "@/types";

const FREQUENCIES: Record<string, number> = {
  "river-audio-current": 196,
  "bridge-audio-creak": 262,
  "mountain-audio-rockfall": 110,
};

/** Placeholder Web Audio adapter. The mission remains fully playable without it. */
export class AudioCuePlayer {
  private context: AudioContext | null = null;

  playClue(clue: EnvironmentalClue): void {
    if (typeof window === "undefined" || !window.AudioContext) return;
    this.context ??= new window.AudioContext();
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.frequency.value = FREQUENCIES[clue.id] ?? 220;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.0001, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, this.context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + 0.35);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start();
    oscillator.stop(this.context.currentTime + 0.36);
  }

  stop(): void {
    void this.context?.suspend();
  }
}
