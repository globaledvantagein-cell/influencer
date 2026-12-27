import { soft } from "./calm";

/** Wage table as a staircase, ticks of the story: the steps grow out of the floor one by one, then the marker hops from step to step; at the top a tick, then it stays. */
export const STEPS = 6;
const GROW = 12;
const FIRST = 78;
const EVERY = 38;
const HOP = 26;
const TOP = FIRST + (STEPS - 2) * EVERY + HOP;
export const growAt = (t: number, i: number) => soft(t, GROW + i * 8, GROW + i * 8 + 30);
/** Place of the marker: step it stands on (with parts while it is on its way) and height of its hop, 0 to 1. */
export const markerAt = (t: number) => {
  const now = Math.max(0, t - FIRST);
  const k = Math.min(STEPS - 2, Math.floor(now / EVERY));
  const part = Math.min(1, (now - k * EVERY) / HOP);
  return { from: k, go: soft(part, 0, 1), hop: Math.sin(Math.PI * soft(part, 0, 1)) };
};
/** How much step `i` is lit: 1 as soon as the marker has come to it. */
export const litAt = (t: number, i: number) => (i === 0 ? soft(t, 60, 74) : soft(t, FIRST + (i - 1) * EVERY + HOP - 8, FIRST + (i - 1) * EVERY + HOP + 8));
export const tickAt = (t: number) => soft(t, TOP + 4, TOP + 30);
export const markerInAt = (t: number) => soft(t, 52, 74);
export const waveAt = (t: number) => t / 15;
