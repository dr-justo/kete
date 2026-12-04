let context: AudioContext | null = null;

/** A short knock, like a seed dropped on wood. Lower and fuller for a lift or a capture. */
export function knock(heavy: boolean) {
  context ??= new AudioContext();
  const now = context.currentTime;
  const tone = context.createOscillator();
  const level = context.createGain();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(heavy ? 240 : 520 + Math.random() * 180, now);
  tone.frequency.exponentialRampToValueAtTime(heavy ? 90 : 190, now + 0.07);
  level.gain.setValueAtTime(heavy ? 0.22 : 0.12, now);
  level.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  tone.connect(level).connect(context.destination);
  tone.start(now);
  tone.stop(now + 0.11);
}
