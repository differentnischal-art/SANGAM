export interface SpeechOptions { rate?: number; pitch?: number; }

export const speak = (text: string, options: SpeechOptions = {}): void => {
  if (typeof window === "undefined" || !window.speechSynthesis || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = options.rate ?? 1;
  utterance.pitch = options.pitch ?? 1;
  window.speechSynthesis.speak(utterance);
};

export const stopSpeaking = (): void => {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
};
