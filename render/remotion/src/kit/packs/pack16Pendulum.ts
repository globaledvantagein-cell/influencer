import { ramp, range } from "../vfxTools";

/**
 * A pendulum harp: eleven balls, each on its own length of string, so that in one great round of 2 x HALF frames the
 * longest swings 14 times, the next one 15 times ... the shortest 24 times.
 * - They start half a round before the meeting: then those with an odd number are at the back while the others are in front,
 *   every one at rest at the end of its swing. So two combs can hold them there and let them go all at once.
 * - From then on nothing touches them. Two rows become waves, waves become longer, and after HALF frames all eleven are in
 *   front in the same moment. Then the round begins again.
 * - All swing out equally far, so the short ones swing at wide angles (up to 62 degrees). A wide swing takes longer than a small
 *   one; the strings are tuned for that: the time of a real pendulum is found by the arithmetic-geometric mean.
 */
export const COUNT = 11;
export const HALF = 210;
export const LET_GO = 34;
const SLOWEST = 14;
const swings = (i: number) => SLOWEST + i;
/** How much longer than small swings a swing out to the angle `a` takes: 1 / agm(1, cos(a / 2)). */
const stretch = (a: number) => { let [x, y] = [1, Math.cos(a / 2)]; for (let k = 0; k < 6; k++) [x, y] = [(x + y) / 2, Math.sqrt(x * y)]; return 1 / x; };
export type Harp = { long: number[]; reach: number; run: number[][] };
/** `longest` = longest string, `reach` = how far each ball swings out, both in pixels. */
export const buildHarp = (longest: number, reach: number): Harp => {
  const time = (i: number) => (2 * HALF) / swings(i);
  const g = longest * ((2 * Math.PI * stretch(Math.asin(reach / longest))) / time(0)) ** 2;
  const long = range(COUNT).map((i) => { let l = longest; for (let k = 0; k < 40; k++) l = g * (time(i) / (2 * Math.PI * stretch(Math.asin(Math.min(0.95, reach / l))))) ** 2; return l; });
  // one swing of every ball, integrated (leapfrog), read in 240 steps
  const run = long.map((l, i) => {
    const parts = 240 * 10;
    const dt = time(i) / parts;
    let [a, v] = [Math.asin(reach / l), 0];
    const out: number[] = [];
    for (let k = 0; k <= parts; k++) { if (k % 10 === 0) out.push(a); v -= (g / l) * Math.sin(a) * dt * (k ? 1 : 0.5); a += v * dt; }
    return out;
  });
  return { long, reach, run };
};
/** Angle of ball `i`: 0 = hangs straight, > 0 = in front. */
export const swingAt = (harp: Harp, i: number, t: number) => {
  const time = (2 * HALF) / swings(i);
  const s = Math.max(0, t - LET_GO) + HALF;
  const p = ((s / time) % 1) * 240;
  const k = Math.min(239, Math.floor(p));
  return harp.run[i][k] + (harp.run[i][k + 1] - harp.run[i][k]) * (p - k);
};
/** Part of the way to the next meeting, 0 to 1. */
export const roundAt = (t: number) => { const s = t - LET_GO; return s < 0 ? 0 : s < HALF ? s / HALF : ((s - HALF) % (2 * HALF)) / (2 * HALF); };
/** Frames since the last meeting, or a negative number before the first one. */
export const metAt = (t: number) => { const s = t - LET_GO - HALF; return s < 0 ? s : s % (2 * HALF); };
/** The combs that hold the balls turn away. */
export const combAt = (t: number) => { const s = t - LET_GO; return s < 0 ? 0 : ramp(s, 0, 8) ** 2 * 1.5 - 0.12 * Math.exp(-Math.max(0, s - 8) / 5) * Math.abs(Math.sin(Math.max(0, s - 8) * 0.6)); };
