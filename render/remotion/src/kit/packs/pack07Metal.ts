import { mix, pick, range } from "../vfxTools";
import type { Bead } from "./pack07Field";

/**
 * Liquid metal (gallium or mercury). Lengths in units of the object's board, time in frames.
 *  - Its surface tension is seven times that of water: a free drop is a ball, and swings between long and flat when it is
 *    disturbed. Rayleigh, 1879: the swing takes as long as the radius to the power of 1.5. A ball of mercury of 2 cm needs
 *    about 1 s; here that is the big ball (R = 26, 30 frames), so a drop of 8 needs 5 frames.
 *  - It hardly wets and hardly rubs: drops roll on at a steady speed until they touch the next one, then snap together.
 *  - Drops fall with 0.25 per frame and frame, as in the other packs.
 */
const GRAVITY = 0.25;
const swingTime = (r: number) => 30 * (r / 26) ** 1.5;
/** Answer of an underdamped spring to a push at time 0: runs past its goal, comes back, rests at 1. */
const settle = (age: number, period: number, damping = 0.24) => {
  if (age <= 0) return 0;
  const w = (Math.PI * 2) / period;
  const decay = damping * w;
  return 1 - Math.exp(-decay * age) * (Math.cos(w * age) + damping * Math.sin(w * age));
};

type Spot = readonly [number, number];
const arc = (cx: number, cy: number, r: number, from: number, to: number): Spot[] => range(25).map((i) => { const a = (mix(from, to, i / 24) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const heart: Spot[] = range(41).map((i) => { const a = (i / 40) * Math.PI * 2; return [0.06 * 16 * Math.sin(a) ** 3, -0.06 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.12]; });
/** The signs it runs together to, as strokes in a box from -1 to 1: euro, tick, arrow up, heart. */
const SIGNS: readonly (readonly Spot[][])[] = [
  [arc(0.2, 0, 0.9, -48, -312), [[-1.02, -0.27], [0.42, -0.27]], [[-1.02, 0.28], [0.34, 0.28]]],
  [[[-0.98, 0.08], [-0.32, 0.8], [1.02, -0.86]]],
  [[[0, 0.92], [0, -0.86]], [[-0.8, -0.12], [0, -0.92], [0.8, -0.12]]],
  [heart],
];
const COUNT = 58;
const BALL = 26;
type SignBead = { at: Spot; stroke: number };
/** The strokes of a sign as beads at even distances. */
const beadsOf = (strokes: readonly Spot[][]): SignBead[] => {
  const longs = strokes.map((stroke) => stroke.slice(1).map((to, i) => Math.hypot(to[0] - stroke[i][0], to[1] - stroke[i][1])));
  const sums = longs.map((legs) => legs.reduce((sum, long) => sum + long, 0));
  const total = sums.reduce((sum, long) => sum + long, 0);
  let left = COUNT;
  return strokes.flatMap((stroke, s) => {
    const count = s === strokes.length - 1 ? left : Math.round((COUNT * sums[s]) / total);
    left -= count;
    return range(count).map((n) => {
      let at = (n / (count - 1)) * sums[s] * 0.9999;
      const leg = Math.max(0, longs[s].findIndex((long) => (at -= long) < 0));
      const k = 1 + at / longs[s][leg];
      return { at: [mix(stroke[leg][0], stroke[leg + 1][0], k), mix(stroke[leg][1], stroke[leg + 1][1], k)] as const, stroke: s };
    });
  });
};
const SIGN_BEADS = SIGNS.map(beadsOf);

/** Drops leave the pool every EVERY frames; the first ones build the ball, each later pair makes it change its sign. */
export const DROPS = { first: 24, every: 92, hangs: 18, size: 8.2 };
const ROLL_SPEED = 5.2;
const PUDDLE = { half: 82 };
/** Where a stage stands: middle, floor, how high the signs are; its drops come from `edge` to the side at height `from`. */
export type Stage = { x: number; floor: number; high: number; edge: number; from: number; sides: readonly number[]; isFalling: boolean };
export const arrivalOf = (stage: Stage) => {
  const falls = stage.isFalling ? Math.sqrt((2 * (stage.floor - DROPS.size - stage.from)) / GRAVITY) : 0;
  const way = stage.edge - PUDDLE.half;
  return { falls, rolls: way / ROLL_SPEED, all: falls + way / ROLL_SPEED };
};
/** A drop on its way: hangs, falls, lands flat, swings and rolls in until the puddle swallows it. */
const dropAt = (stage: Stage, side: number, age: number): Bead[][] => {
  const { falls, rolls } = arrivalOf(stage);
  if (age < 0 || age > falls + rolls + 3) return [];
  const r = DROPS.size;
  const landed = age - falls;
  const speed = GRAVITY * Math.min(age, falls);
  // long while it falls, flat when it hits: two beads apart from each other, up-down or side by side
  const hit = landed > 0 ? Math.exp(-landed / 9) * Math.cos((landed * Math.PI * 2) / swingTime(12)) * 0.5 : 0;
  const stretch = landed > 0 ? -hit : Math.min(0.4, speed * 0.035);
  const x = stage.x + side * (stage.edge - Math.max(0, landed) * ROLL_SPEED);
  const y = landed > 0 ? stage.floor - r * (1 - Math.max(0, hit) * 0.35) : stage.from + (GRAVITY / 2) * age * age;
  const apart = r * stretch;
  return [stretch >= 0 ? [[x, y - apart, r * (1 - stretch * 0.3)], [x, y + apart, r]] : [[x + apart, y, r * (1 + stretch * 0.3)], [x - apart, y, r * (1 + stretch * 0.3)]]];
};
/** All beads of a stage at time `t`: the puddle on the floor, the body that takes the shape of the signs, drops, splashes. */
export const stageAt = (stage: Stage, t: number): Bead[][] => {
  const { all } = arrivalOf(stage);
  const beads: Bead[][] = [];
  const since = t - DROPS.first - all; // since the first drops ran together
  for (let n = Math.max(0, Math.floor((t - DROPS.first - all - 4) / DROPS.every)); DROPS.first + n * DROPS.every <= t; n++) for (const side of stage.sides) beads.push(...dropAt(stage, side, t - DROPS.first - n * DROPS.every));
  if (since <= 0) return beads;
  const born = settle(since, 24, 0.5);
  const quiver = (x: number) => 1.5 * Math.exp(-(since % DROPS.every) / 16) * Math.sin(x / 9 - since / 2.2);
  beads.push(range(23).map((i) => { const k = (i - 11) / 11; return [stage.x + k * PUDDLE.half * born, stage.floor - 6 + quiver(Math.abs(k) * PUDDLE.half), 8 * Math.sqrt(1.02 - k * k * 0.6) * Math.min(1, born)]; }));
  const round = Math.floor(since / DROPS.every);
  const age = since - round * DROPS.every;
  const middle = stage.floor - 26 - stage.high / 2;
  // between two signs everything sinks to one ball that rests on the puddle; each bead finds its place a little later than its neighbour
  const isBall = settle(age, 22, 0.6) * (1 - Math.min(1, Math.max(0, (age - 14) / 16)));
  const strokes: Bead[][] = [];
  SIGN_BEADS[round % SIGNS.length].forEach(({ stroke }, i) => {
    const [turn, out] = [2.4 - i * 0.3, 17 - (10 * i) / COUNT]; // a strand wound up in the ball
    const ball: Spot = [Math.cos(turn) * out, stage.floor - 36 + Math.sin(turn) * out];
    const place = (sign: number): Spot => { const [x, y] = SIGN_BEADS[sign % SIGNS.length][i].at; return [(x * stage.high) / 2, middle + (y * stage.high) / 2]; };
    const before = round > 0 ? place(round - 1) : ([ball[0], stage.floor - 4] as const);
    const after = place(round);
    const late = 14 + (9 * i) / COUNT;
    const [sinks, rises] = [settle(age, 22, 0.5), settle(age - late, 30, 0.4)];
    (strokes[stroke] ??= []).push([stage.x + before[0] + (ball[0] - before[0]) * sinks + (after[0] - ball[0]) * rises, before[1] + (ball[1] - before[1]) * sinks + (after[1] - ball[1]) * rises, stage.high * 0.092 * Math.min(1, born) * (1 - 0.35 * isBall)]);
  });
  beads.push(...strokes);
  if (isBall > 0.02) {
    const swing = 0.13 * Math.exp(-age / 14) * Math.cos((age * Math.PI * 2) / swingTime(BALL));
    beads.push([-1, 1].map((way) => [stage.x + way * BALL * Math.abs(swing), stage.floor - 34 + (1 - isBall) * 16, BALL * isBall * (1 - Math.abs(swing) * 0.6)]));
  }
  return beads;
};
/** Small balls that never touch the rest: thrown up where a drop hits the floor, or lying about on it. */
export const pearlsAt = (stage: Stage, t: number): Bead[] => {
  const { all, falls, rolls } = arrivalOf(stage);
  const pearls: Bead[] = [];
  const since = t - DROPS.first - all;
  // droplets thrown up where a drop hits the floor
  const hit = (t - DROPS.first - falls) % DROPS.every;
  if (stage.isFalling && t > DROPS.first + falls && hit < 26) for (const side of stage.sides) for (const i of range(4)) {
    const [out, up] = [(i % 2 ? 1 : -0.55) * mix(0.5, 1.1, pick(i, "metal-out")), mix(1.5, 2.9, pick(i + 9, "metal-up"))];
    const high = up * hit - (GRAVITY / 2) * hit * hit;
    if (high > 0) pearls.push([stage.x + side * stage.edge + out * hit, stage.floor - 3 - high, mix(1.6, 3, pick(i + 5, "metal-r"))]);
  }
  // little balls that stay about on the floor; they jump when the next drops hit it
  if (since > 0) for (const i of range(8)) {
    const [way, out] = [i % 2 ? 1 : -1, PUDDLE.half + 12 + i * 5.4];
    const jump = (since + 60 - rolls) % DROPS.every;
    const r = [3.6, 2.6, 2.2, 3.2, 1.8, 2.4, 2.8, 1.6][i] * Math.min(1, since / 12);
    const up = Math.max(0, 1.3 * jump - (GRAVITY / 2) * jump * jump);
    pearls.push([stage.x + way * out, stage.floor - r - up, r]);
  }
  return pearls;
};
/** The drop that grows at the rim of the pool: 0 to 1 while it fills, then its neck snaps back. */
export const hangingAt = (t: number) => {
  const phase = (t - DROPS.first + DROPS.hangs + DROPS.every * 9) % DROPS.every;
  if (t < DROPS.first - DROPS.hangs) return { grown: 0, back: 0 };
  return phase < DROPS.hangs ? { grown: phase / DROPS.hangs, back: 0 } : { grown: 0, back: Math.max(0, 1 - (phase - DROPS.hangs) / 7) };
};
/** Swing of the pool under the object after it landed and after every drop that left it. */
const poolSwing = (t: number) => 0.2 * Math.exp(-t / 20) * Math.cos((t * Math.PI * 2) / 26) + (t > DROPS.first ? 0.05 * Math.exp(-((t - DROPS.first) % DROPS.every) / 14) * Math.cos(((t - DROPS.first) % DROPS.every) / 3.4) : 0);

/** The pool under the object, in a board squashed to POOL_FLAT: thick in the middle, a thin film out to both rims. */
export const POOL_FLAT = 0.34;
export const poolAt = (t: number, y: number, edge: number): Bead[][] => {
  const swing = poolSwing(t);
  const grown = settle(t + 2, 30, 0.55);
  const film = Math.min(1, Math.max(0, (t - 6) / 20));
  const reach = Math.max(0, edge - 100) * (1 - (1 - film) ** 2);
  const middle = range(17).map((i): Bead => { const k = (i - 8) / 8; return [100 + k * 82 * grown * (1 + swing), y / POOL_FLAT + 3 * Math.sin(i * 2.3 + t / 9) * Math.exp(-t / 30), (22 + 25 * Math.sqrt(1 - k * k * 0.9)) * grown * (1 - swing * 0.7)]; });
  const rims = [-1, 1].map((way) => range(9).map((i): Bead => [100 + way * (90 + (reach + 4) * (i / 8)), y / POOL_FLAT + 4 * Math.sin(i * 1.4 + way + t / 15), (i === 8 ? 17 : 13 + 4 * Math.sin(i * 1.7 + way)) * film]));
  return [middle, ...rims];
};
