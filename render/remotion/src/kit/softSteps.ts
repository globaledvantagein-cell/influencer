import { interpolateColors } from "remotion";

/**
 * Small helpers of the story objects (Object*.tsx) for things that used to switch from one tick to the next: at 60 fps a
 * switch is seen as a hop, so colours melt into each other, parts fade and a hit gives way once and comes back.
 */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 0→1 between two moments with a soft start and a soft end; reads backwards too: `soften(t, 40, 28)` falls from 1 to 0. */
export const soften = (t: number, a: number, b: number) => { const p = clamp01((t - a) / (b - a)); return p * p * p * (10 - 15 * p + 6 * p * p); };
/** 1 between two moments, with `edge` ticks of soft fade inside at both ends. */
export const during = (t: number, from: number, to: number, edge = 12) => soften(t, from, from + edge) * soften(t, to, to - edge);
/** A thing gives way once after a hit and comes back: 0 at `q` = 0, its most after a quarter of `len`, 0 again at `len`. */
export const giveWay = (q: number, len: number) => { if (q <= 0 || q >= len) return 0; const p = q / len; return ((p * (1 - p) ** 3) / 0.10546875) * soften(p, 0, 0.12); };
/** Colour between two colours. */
export const tint = (from: string, to: string, share: number) => interpolateColors(clamp01(share), [0, 1], [from, to]);
/** 0→1 between two moments at an even speed, but it comes up to that speed and slows down again over `edge` ticks. */
export const cruise = (t: number, a: number, b: number, edge = 14) => {
  const run = (q: number) => (q <= 0 ? 0 : q < edge ? (q * q) / (2 * edge) : q - edge / 2);
  return clamp01((run(t - a) - run(t - b + edge)) / (b - a - edge));
};
