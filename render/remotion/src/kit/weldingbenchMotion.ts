import { loop, soft } from "./calm";

/** Welding bench, ticks of the story: arc on, carriage leads the torch along the seam, arc off, torch up, back to the start, next layer. For ever. */
const FIRST = 10;
const EVERY = 276;
const [ON, GO, OFF, BACK] = [[14, 30], [26, 176], [174, 186], [198, 262]];
const nowAt = (t: number) => (t < FIRST ? 0 : (t - FIRST) % EVERY);
/** Even speed with a soft start and stop. */
const travel = (now: number) => { const p = Math.min(1, Math.max(0, (now - GO[0]) / (GO[1] - GO[0]))); const e = 0.08; return p < e ? (p * p) / (2 * e * (1 - e)) : p > 1 - e ? 1 - ((1 - p) * (1 - p)) / (2 * e * (1 - e)) : (p - e / 2) / (1 - e); };
/** Place of the torch along the seam, 0 to 1. */
export const torchAt = (t: number) => { const now = nowAt(t); return travel(now) * (1 - soft(now, BACK[0], BACK[1])); };
export const arcAt = (t: number) => { const now = nowAt(t); return soft(now, ON[0], ON[1]) * (1 - soft(now, OFF[0], OFF[1])); };
/** How high the torch is lifted. */
export const liftAt = (t: number) => { const now = nowAt(t); return 1 - soft(now, 0, 16) + soft(now, 184, 204); };
/** The seam at the place `p` (0 to 1): how much of it is there and how hot it is. */
export const seamAt = (t: number, p: number) => {
  const when = GO[0] + (0.04 + p * 0.92) * (GO[1] - GO[0]);
  const since = nowAt(t) - when;
  const isOld = t - FIRST >= EVERY;
  const age = since >= 0 ? since : since + EVERY;
  const there = isOld ? 1 : t < FIRST ? 0 : soft(since, 0, 7);
  return { there, hot: !isOld && since < 0 ? 0 : soft(since, 0, 5) * Math.exp(-age / 30) };
};
/** Spark `i`: seconds since it flew off (0 to 1) and how bright it is. */
export const sparkAt = (t: number, i: number, n: number) => { const p = loop(t + (i * 46) / n + 100, 0, 46); return { p, bright: Math.min(1, p * 8) * (1 - p) ** 0.7 * arcAt(t) }; };
/** Slow breathing of the light. */
export const breathAt = (t: number) => 0.92 + 0.08 * Math.sin(t / 14);
