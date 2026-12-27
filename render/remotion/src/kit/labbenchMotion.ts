import { soft } from "./calm";

/**
 * A titration, ticks of the story: the stirrer starts, the tap opens, a thin stream runs, then single drops fall; every drop makes a pink cloud that
 * vanishes, after the last one the pale pink stays and the tap is closed. The stirrer goes on for ever. Lengths in units of the drawing.
 */
const START = 5;
const OPEN = [15, 24];
const STREAM = [23, 66];
const NARROW = [62, 72]; // the tap is nearly closed: from now on it drips
const DROPS = [80, 97, 115, 134, 154];
const GROW = 12; // a drop hangs and grows
const FALL = 7;
export const TURNING = DROPS[DROPS.length - 1] + FALL; // the last drop arrives: the colour stays
const CLOSE = [DROPS[DROPS.length - 1] + 1, DROPS[DROPS.length - 1] + 12];

export const knobAt = (t: number) => soft(t, START, START + 9);
/** Angle of the stirring bar, degrees: it starts slowly. */
export const barAt = (t: number) => { const s = Math.max(0, t - START - 3); return 13 * (s < 30 ? (s * s) / 60 : s - 15); };
export const spinAt = (t: number) => soft(t, START + 3, START + 33);
/** 0 = across the tube, closed; 1 = along it, open. */
export const tapAt = (t: number) => soft(t, OPEN[0], OPEN[1]) - 0.72 * soft(t, NARROW[0], NARROW[1]) - 0.28 * soft(t, CLOSE[0], CLOSE[1]);
/** Upper and lower end of the running stream, 0 = tip, 1 = surface; it tears off at the tip when the tap narrows. */
export const streamAt = (t: number): [number, number] => {
  const fall = (from: number) => { const s = Math.max(0, t - from); return Math.min(1, (s / FALL) ** 2); };
  return [fall(STREAM[1]), fall(STREAM[0])];
};
/** The drop that is on its way: how large it is, how far it has fallen; and what hangs at the tip. */
export const dropAt = (t: number) => {
  const next = DROPS.find((at) => t < at + FALL && t > at - GROW);
  if (next === undefined) return null;
  return { size: 0.35 + 0.65 * soft(t, next - GROW, next), fall: Math.max(0, Math.min(1, (t - next) / FALL)) ** 2 };
};
/** What has run out: 0 to 1. */
export const usedAt = (t: number) => 0.8 * Math.min(1, Math.max(0, (t - STREAM[0]) / (STREAM[1] - STREAM[0]))) + DROPS.reduce((sum, at) => sum + 0.04 * soft(t, at - GROW, at), 0);
/** Pink cloud where it runs in: 0 = nothing. The clouds last longer and longer. */
export const cloudAt = (t: number) => {
  const stream = 0.75 * soft(t, STREAM[0] + FALL, STREAM[0] + FALL + 12) * (1 - soft(t, STREAM[1] + 4, STREAM[1] + 16));
  return Math.min(1, DROPS.slice(0, -1).reduce((sum, at, i) => sum + 0.9 * soft(t, at + FALL, at + FALL + 3) * (1 - soft(t, at + FALL + 3, at + FALL + 10 + i * 2)), stream));
};
/** The colour that stays: first round the place of the drop, then everywhere. */
export const pinkAt = (t: number) => soft(t, TURNING, TURNING + 26);
/** Rings on the surface after a drop. 0 to 1, -1 = none. */
export const rippleAt = (t: number) => { const last = DROPS.filter((at) => t >= at + FALL).pop(); const s = last === undefined ? 99 : t - last - FALL; return s > 12 ? -1 : s / 12; };
