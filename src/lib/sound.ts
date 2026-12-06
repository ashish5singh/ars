export type SoundKind =
  | "correct"
  | "wrong"
  | "tug"
  | "win"
  | "lose"
  | "flip"
  | "coin"
  | "chest"
  | "fizz";

let audio: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext;
  if (!Ctx) return null;
  if (!audio) audio = new Ctx();
  if (audio.state === "suspended") void audio.resume();
  return audio;
}

export function primeAudio() {
  context();
}

function tone(
  ctx: AudioContext,
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType,
  volume: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

export function playSound(kind: SoundKind, muted: boolean) {
  if (muted) return;
  const ctx = context();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (kind === "correct") {
    tone(ctx, 523, now, 0.12, "sine", 0.07);
    tone(ctx, 659, now + 0.09, 0.16, "sine", 0.07);
  } else if (kind === "wrong") {
    tone(ctx, 196, now, 0.18, "triangle", 0.04);
  } else if (kind === "tug") {
    tone(ctx, 98, now, 0.09, "square", 0.03);
  } else if (kind === "flip") {
    tone(ctx, 440, now, 0.06, "square", 0.03);
  } else if (kind === "coin") {
    tone(ctx, 880, now, 0.08, "sine", 0.06);
    tone(ctx, 1174, now + 0.07, 0.1, "sine", 0.05);
  } else if (kind === "chest") {
    tone(ctx, 523, now, 0.1, "triangle", 0.06);
    tone(ctx, 659, now + 0.08, 0.14, "triangle", 0.06);
  } else if (kind === "fizz") {
    tone(ctx, 320, now, 0.16, "sawtooth", 0.03);
    tone(ctx, 180, now + 0.08, 0.16, "triangle", 0.03);
  } else if (kind === "win") {
    tone(ctx, 523, now, 0.12, "sine", 0.07);
    tone(ctx, 659, now + 0.1, 0.12, "sine", 0.07);
    tone(ctx, 784, now + 0.2, 0.12, "sine", 0.07);
    tone(ctx, 1046, now + 0.3, 0.28, "sine", 0.07);
  } else {
    tone(ctx, 392, now, 0.16, "triangle", 0.05);
    tone(ctx, 330, now + 0.14, 0.16, "triangle", 0.05);
    tone(ctx, 262, now + 0.28, 0.24, "triangle", 0.05);
  }
}
