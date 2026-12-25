import { soft } from "./calm";
import { curveAt } from "./physics";

/**
 * A barge goes up five metres through a small canal lock (39 m long, 5.2 m wide), 100 times faster than life. No pump:
 * a valve in a side channel is opened, first half, then fully, and the water runs in because it stands higher outside:
 * speed = root of 2 g x difference. So the level rises slowly, then quickly, then slower and slower, and the moving water
 * in the channel pushes it 5 cm too high at last. The gates open only when the levels are equal; until then tons of
 * water press them shut. Levels in metres over the lower water.
 */
export const END = 440;
export const LIFT = 5;
export const IN = [34, 116]; // the barge comes in
export const SHUT = [120, 156];
export const VALVE = 160;
export const EQUAL = 286;
export const WIDE = [288, 326]; // upper gates open
export const OUTGO = [330, 402];
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** Level in the chamber, with the inertia of 40 m of water in the channel. */
const fill = (() => {
  const out: number[] = [];
  const [A, L, G] = [203, 40, 9.81];
  let [h, q] = [0, 0];
  const SEC = 3.1; // seconds per frame
  for (let f = 0; f <= EQUAL - VALVE + 60; f++) {
    out.push(h);
    for (let s = 0; s < 60; s++) {
      const t = (f + s / 60) * SEC;
      const area = 1.02 * (t < 130 ? 0.55 * Math.min(1, t / 60) : 0.55 + 0.45 * Math.min(1, (t - 130) / 40));
      const v = q / Math.max(0.02, area);
      const loss = (v * Math.abs(v)) / (2 * G * 0.65 * 0.65);
      q += ((G * area) / L) * (LIFT - h - loss) * (SEC / 60);
      h += (q / A) * (SEC / 60);
    }
  }
  return out;
})();
export const levelAt = (t: number) => { if (t <= VALVE) return 0; const h = curveAt((i) => fill[i], fill.length, t - VALVE); return LIFT + (h - LIFT) * (1 - part(t, WIDE[0], WIDE[0] + 26)); };
/** Water that runs through the channel, 0 to 1. */
export const streamAt = (t: number) => Math.max(0, Math.min(1, (levelAt(t + 1) - levelAt(t - 1)) / 0.16));
export const valveAt = (t: number) => 0.55 * part(t, VALVE - 2, VALVE + 20) + 0.45 * part(t, VALVE + 42, VALVE + 56) - part(t, WIDE[1] + 6, WIDE[1] + 22);
/** Gates: 0 = closed to a flat V, 1 = open in their niches. */
export const lowerAt = (t: number) => 1 - part(t, SHUT[0], SHUT[1]);
export const upperAt = (t: number) => part(t, WIDE[0], WIDE[1]) - part(t, 404, 438);
/** Share of the way in: it glides in evenly and is braked softly by the water it has to push out through the gap. */
const glide = (() => { const out = [0]; for (let i = 0; i < 200; i++) { const k = (i + 0.5) / 200; out.push(out[i] + smooth(k / 0.22) * (1 - smooth((k - 0.3) / 0.72)) ** 0.9); } return out.map((v) => v / out[200]); })();
/** Way of the barge in units from its place in the chamber: from the lower water, a little to and fro while the water boils, to the upper water. */
export const [FROM, TO] = [-58.5, 63.5];
export const bargeAt = (t: number) => {
  const f = Math.min(200, Math.max(0, (t - IN[0]) / (IN[1] - IN[0])) * 200);
  const enter = FROM * (1 - curveAt((i) => glide[i], glide.length, f));
  const surge = 0.8 * Math.sin((t - VALVE) * SURGE) * streamAt(t) * part(t, VALVE, VALVE + 24) * (1 - part(t, EQUAL - 40, EQUAL));
  return enter + surge + TO * part(t, OUTGO[0], OUTGO[1]);
};
export const SURGE = 0.13; // how slowly the barge goes to and fro
export const speedAt = (t: number) => Math.abs(bargeAt(t + 0.5) - bargeAt(t - 0.5));
/** Lights, 0 = red, 1 = green. */
export const greenInAt = (t: number) => soft(t, 18, 32) * (1 - soft(t, IN[1] - 4, IN[1] + 12));
export const greenOutAt = (t: number) => soft(t, WIDE[1] - 8, WIDE[1] + 6) * (1 - soft(t, OUTGO[1] - 4, OUTGO[1] + 12));
