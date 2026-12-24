// Synthesised sleigh bells (no audio files). Off by default; only plays when the user acts.
let ctx: AudioContext | null = null;
const KEY = 'sc-sound';

export const soundOn = () => localStorage.getItem(KEY) === '1';
export const setSound = (on: boolean) => localStorage.setItem(KEY, on ? '1' : '0');

export function jingle(strikes = 3) {
  if (!soundOn()) return;
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  ctx ??= new AC();
  const now = ctx.currentTime;
  for (let s = 0; s < strikes; s++) {
    const t = now + s * 0.11 + Math.random() * 0.02;
    [1568, 2349, 3136, 4186].forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain();
      o.type = 'sine';
      o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.01);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09 / (i + 1), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 0.75);
    });
  }
}
