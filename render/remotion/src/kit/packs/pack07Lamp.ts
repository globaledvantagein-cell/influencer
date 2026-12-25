import { mix, pick, range } from "../vfxTools";
import type { Bead } from "./pack07Field";
import { soften } from "./softMotion";

/**
 * A lava lamp. One unit = 3 pixels of a 1080 picture, time in frames.
 *  - Wax and water weigh almost the same. Warm wax takes a little more room and rises, cold wax sinks; a lump has the
 *    temperature T between 0 (top of the lamp) and 1 (over the bulb) and floats still at T = 0.5.
 *  - It follows the water round it slowly: dT/dt = (T there - T) / tau. Heat comes in through the skin, so tau grows with the
 *    radius. That delay is what makes the lamp go for ever: a lump arrives at the top still warm and must cool down first.
 *  - It is slow and thick (Stokes): the speed is as big as the lift, 2.5 units per frame at most, big lumps are faster.
 *  - Nothing gets lost: a lump that must pass a narrow place gets thinner and as much longer.
 * A real lamp needs a minute for one round; here it runs ten times as fast.
 */
export type Lamp = {
  x: number; // middle
  half: readonly (readonly [y: number, half: number])[]; // outline of the glass, from top to bottom
  words: { half: number; top: number; bottom: number } | null; // the wax goes round them, in two lanes along the glass
  size: number; // radius of a middle lump
  count: number;
  seed: number;
};
/** Half the width of the glass at height `y`: a smooth curve through the points of the outline. */
export const glassAt = ({ half }: Lamp, y: number): number => {
  const n = Math.min(half.length - 2, Math.max(0, half.findIndex(([, ], i) => i + 1 === half.length - 1 || half[i + 1][0] > y)));
  const [p0, p1, p2, p3] = [half[Math.max(0, n - 1)], half[n], half[n + 1], half[Math.min(half.length - 1, n + 2)]];
  const long = p2[0] - p1[0];
  const k = Math.min(1, Math.max(0, (y - p1[0]) / long));
  const slope = (a: readonly number[], b: readonly number[]) => ((b[1] - a[1]) / (b[0] - a[0] || 1)) * long;
  const [m1, m2] = [slope(p0, p2), slope(p1, p3)];
  return (2 * k ** 3 - 3 * k * k + 1) * p1[1] + (k ** 3 - 2 * k * k + k) * m1 + (3 * k * k - 2 * k ** 3) * p2[1] + (k ** 3 - k * k) * m2;
};
export const topOf = ({ half }: Lamp) => half[0][0];
export const endOf = ({ half }: Lamp) => half[half.length - 1][0];
const smooth = (k: number) => { const u = Math.min(1, Math.max(0, k)); return u * u * (3 - 2 * u); };
/** How much the words narrow the way at height `y`: 0 = free, 1 = only the two lanes beside them. */
const narrowAt = ({ words }: Lamp, y: number) => (words ? smooth((y - words.top + 62) / 56) * smooth((words.bottom + 62 - y) / 56) : 0);

export const BULB_ON = 40;
const SPEED = 2.5;
type Lump = { y: number; v: number; heat: number; side: number; out: number; r: number; turns: number };
const RUNS = new Map<string, Lump[][]>();
/** All lumps of a lamp at tick `t` (a whole one); every run is worked out once, tick by tick, as far as it is needed. */
const lumpsAt = (lamp: Lamp, t: number): Lump[] => {
  const key = JSON.stringify(lamp);
  let run = RUNS.get(key);
  const [top, end] = [topOf(lamp), endOf(lamp)];
  if (!run) {
    run = [range(lamp.count).map((i) => {
      const r = lamp.size * mix(0.62, 1.25, pick(i * 7 + lamp.seed, "wax-r"));
      return { y: end - r * 0.5, v: 0, heat: 0.3, side: i % 2 ? 1 : -1, out: pick(i + lamp.seed, "wax-out"), r, turns: 0 };
    })];
    RUNS.set(key, run);
  }
  while (run.length <= t) {
    const frame = run.length;
    run.push(run[run.length - 1].map((lump, i) => {
      const { y, r } = lump;
      // the bulb melts the lump of wax from below: one part after the other gets warm
      const there = frame < BULB_ON + i * 19 ? 0.3 : mix(-0.25, 1.35, (y - top) / (end - top));
      const heat = lump.heat + (there - lump.heat) / (mix(34, 58, pick(i * 3 + lamp.seed, "wax-slow")) * (r / lamp.size));
      const lift = Math.max(-1, Math.min(1, (heat - 0.5) * 3.2)) * SPEED * Math.sqrt(r / lamp.size) * ((end - top) / 440);
      const v = lump.v + (lift - lump.v) * 0.07;
      const [high, low] = [top + r * 1.1, end - r * 0.5];
      const next = Math.min(low, Math.max(high, y - v));
      // at the top and in the pool it may change its lane, so that no round is like the one before
      const isTurning = (v > 0) !== (lump.v > 0);
      const turns = lump.turns + (isTurning ? 1 : 0);
      return { ...lump, y: next, v: next === low || next === high ? v * 0.8 : v, heat, turns, side: isTurning && y < top + (end - top) * 0.4 && pick(i * 31 + turns, "wax-side") < 0.4 ? -lump.side : lump.side };
    }));
  }
  return run[t];
};
const SWAYS = new Map<string, number[][]>();
/** The side a lump is on, followed slowly: -1 to 1. */
const swaysAt = (lamp: Lamp, t: number) => {
  const key = JSON.stringify(lamp);
  let sways = SWAYS.get(key);
  if (!sways) SWAYS.set(key, (sways = [lumpsAt(lamp, 0).map(({ side }) => side)]));
  while (sways.length <= t) { const lumps = lumpsAt(lamp, sways.length); sways.push(sways[sways.length - 1].map((side, i) => side + (lumps[i].side - side) * 0.035)); }
  return sways[t];
};
/** Both at any moment: between two ticks everything is on a straight way from one to the other. */
const waxStateAt = (lamp: Lamp, t: number) => {
  const tick = Math.floor(t);
  const k = t - tick;
  const [now, next, swayNow, swayNext] = [lumpsAt(lamp, tick), lumpsAt(lamp, tick + 1), swaysAt(lamp, tick), swaysAt(lamp, tick + 1)];
  return { lumps: now.map((lump, i) => ({ ...lump, y: mix(lump.y, next[i].y, k), v: mix(lump.v, next[i].v, k) })), sways: swayNow.map((sway, i) => mix(sway, swayNext[i], k)) };
};

/** The wax at frame `t`: the pool over the bulb and every lump as a string that bends and gets thin where the way is narrow. */
export const waxAt = (lamp: Lamp, t: number): Bead[][] => {
  const [top, end] = [topOf(lamp), endOf(lamp)];
  const { lumps, sways } = waxStateAt(lamp, t);
  const strings = lumps.map(({ y, r, out, v }, i): Bead[] => {
    const sway = sways[i];
    const lane = (at: number) => (lamp.words ? (lamp.words.half + glassAt(lamp, at)) / 2 : 0);
    const thin = (at: number) => { const k = narrowAt(lamp, at); return mix(r, Math.min(r, k > 0 && lamp.words ? (glassAt(lamp, at) - lamp.words.half) / 2 - 2.6 : r), k); };
    const middle = thin(y);
    // as much wax as before: a ball of radius r becomes a rod of radius `middle`; what moves fast is drawn a little long
    const long = (Math.PI * (r * r - middle * middle)) / (4 * middle) + Math.min(r * 0.4, Math.abs(v) * r * 0.13);
    return range(9).map((n): Bead => {
      const k = (n - 4) / 4;
      const at = Math.min(end - 4, Math.max(top + 4, y + k * long));
      const wide = Math.max(0, glassAt(lamp, at) - thin(at) - 4);
      const free = sway * wide * mix(0.42, 0.98, out) + Math.sin(t / 23 + i * 2 + k) * 2.2;
      const x = mix(free, Math.sign(sway || 1) * lane(at), narrowAt(lamp, at));
      return [lamp.x + Math.max(-wide - 2, Math.min(wide + 2, x)), at, thin(at) * (1 - 0.16 * k * k) * (1 + 0.05 * Math.sin(t / 15 + i * 1.7 + k * 2))];
    });
  });
  const left = lumps.reduce((sum, { y, r }) => sum + soften((end - r * 0.6 - y) / (r * 1.2)), 0) / lamp.count;
  const wide = glassAt(lamp, end - 6);
  const pool = range(11).map((n): Bead => { const k = (n - 5) / 5; return [lamp.x + k * (wide - lamp.size * 0.5), end + 1 - Math.sin(t / 15 + n * 0.9) * 1.6, lamp.size * mix(0.95, 0.5, left) * (1 - 0.15 * k * k)]; });
  return [...strings, pool];
};
/** Bright flakes that drift in the water: up in the middle over the bulb, down along the glass. */
export const flakesAt = (lamp: Lamp, t: number, count: number) => range(count).map((i) => {
  const [top, end] = [topOf(lamp) + 8, endOf(lamp) - 10];
  const u = (pick(i + lamp.seed, "flake-start") + t / mix(260, 420, pick(i, "flake-time"))) % 1;
  const isUp = u < 0.5;
  const y = isUp ? mix(end, top, u * 2) : mix(top, end, u * 2 - 1);
  const across = (isUp ? 0.55 : 0.93) * (pick(i, "flake-side") < 0.5 ? -1 : 1);
  const x = lamp.x + across * (glassAt(lamp, y) - 5) + Math.sin(t / 19 + i) * 2;
  // small where it turns round, and gone before it comes to the words
  const turns = soften(Math.min(u, Math.abs(u - 0.5), 1 - u) / 0.05);
  const free = lamp.words ? soften(Math.max(Math.abs(x - lamp.x) - lamp.words.half, lamp.words.top - y, y - lamp.words.bottom) / 10) : 1;
  return { x, y, r: mix(0.5, 1.4, pick(i, "flake-r")) * Math.min(1.7, lamp.size / 11) * turns * free };
}).filter(({ r }) => r > 0.05);
