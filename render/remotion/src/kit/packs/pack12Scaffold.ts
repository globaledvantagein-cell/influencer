import { mix, pick, range } from "../vfxTools";
import { nudge, settleIn, soft } from "./softMotion";

/**
 * Two scaffold towers with a sheet between them, a chute for the rubble and a rope hoist. Units: the object's board.
 * - A level is 2 m high (62 units). Its frames are pushed up from the level below and sink into their sockets.
 *   Decks hang on one hook, swing up and click in.
 * - The sheet is let down from its roll: it starts softly and is held back before it is out.
 * - Every knock behind the sheet sends rubble into the chute. It rubs along the funnels, so it is slower than free fall
 *   (`SLIDE`), pushes each funnel aside when it passes, and leaves the last one 0.8 to 1.5 seconds later.
 */
export const BASE = 190;
export const LEVEL = 62;
export const LEVELS = 3;
export const TOWER = { inner: 101, wide: 50 }; // distance from the middle of the object, width
const GRAVITY = 0.36;
const SLIDE = 0.25;
const BUILD = { first: 4, every: 15 } as const;
export const BEAM = [56, 88] as const;
export const SHEET = { x: 1, y: 3, w: 198, h: 183, drops: 86, falls: 48, lifts: [198, 240] } as const;
export const HITS = [128, 139, 150, 162, 173, 184] as const;
export const DONE = SHEET.lifts[1];

/** How far each part of one level is in its place, 0..1. */
export const levelAt = (t: number, level: number, side: -1 | 1) => {
  const start = BUILD.first + level * BUILD.every + (side > 0 ? 5 : 0);
  return { frame: settleIn(t - start, 44), deck: settleIn(t - start - 14, 48), brace: soft(t, start + 18, start + 42), rail: settleIn(t - start - 24, 40), hasStarted: t > start };
};

/** The sheet: how far it hangs down, its roll, and how it bulges. */
export const sheetAt = (t: number) => {
  const out = soft(t, SHEET.drops, SHEET.drops + SHEET.falls) * (1 - soft(t, ...SHEET.lifts));
  return { low: SHEET.h * out, roll: mix(9, 3.4, out), isOut: out > 0 };
};
/** Knocks from behind: places, and how far the cloth stands out there. */
export const knocksAt = (t: number) => HITS.map((at, i) => {
  const age = t - at;
  return { x: mix(48, 152, pick(i, "skx")), y: mix(46, 140, pick(i, "sky")), push: age > 60 ? 0 : 0.9 * nudge(age, 8), age };
});

/** The chute: funnels from `top` down to `end` at `x`. */
export type Chute = { x: number; top: number; end: number; heap: number };
export const FUNNEL = 19;
const slideTime = (way: number) => Math.sqrt((2 * way) / SLIDE);
export const HANGS = 48; // the chain of funnels starts to run out
const RUNS = 0.075; // how fast it gets faster
export const funnelsAt = (chute: Chute, t: number) => {
  const count = Math.round((chute.end - chute.top) / FUNNEL);
  return range(count).flatMap((i) => {
    const place = chute.top + i * FUNNEL;
    // the stack of funnels goes down together; each one stops when its chain is tight
    if (t < HANGS - 8) return [];
    // how far it still has to go; the chain gives a little, so the last bit gets slower
    const left = place - chute.top - RUNS * Math.max(0, t - HANGS) ** 2;
    const y = place - Math.min(place - chute.top, left > 14 ? left : left < -14 ? 0 : (left + 14) ** 2 / 56);
    const shove = HITS.reduce((sum, at, n) => { const gone = t - at - 4; return gone < 0 ? sum : sum + (n % 2 ? 1 : -1) * 2.2 * soft(gone, 0, 12) * Math.exp(-(((place - chute.top - (SLIDE / 2) * gone * gone) / 30) ** 2)); }, 0);
    const sway = Math.sin(t / 26 + i * 0.16) * 0.05 * i;
    return [{ x: chute.x + shove + sway, y, i }];
  });
};
type Rubble = { x: number; y: number; r: number; turn: number; seed: number };
/** Rubble that has left the chute: on its way into the skip, or lying there. */
export const rubbleAt = (chute: Chute, t: number) => {
  const flying: Rubble[] = [];
  let filled = 0;
  HITS.forEach((at, n) => range(9).forEach((i) => {
    const seed = n * 20 + i;
    const out = at + 4 + slideTime(chute.end - chute.top) + i * 2.4;
    const age = t - out;
    if (age < 0) return;
    const [vx, v0] = [-mix(0.3, 1.9, pick(seed, "rbx")), 1.6];
    const y = chute.end + v0 * age + (GRAVITY / 2) * age * age;
    const deep = soft(y - chute.heap, -4, 12); // it goes under among the other pieces
    filled += soft(y - chute.heap, 0, 90);
    if (deep < 1) flying.push({ x: chute.x + vx * age + mix(-6, 4, pick(seed, "rby")), y, r: mix(2, 5.4, pick(seed, "rbr")) * soft(age, -1, 6) * (1 - deep), turn: age * mix(-0.14, 0.14, pick(seed, "rbt")) + seed, seed });
  }));
  return { flying, full: filled / (HITS.length * 9) };
};
/** Ticks since each load of rubble began to fall into the skip. */
export const thudsAt = (chute: Chute, t: number) => HITS.map((at) => t - at - 14 - slideTime(chute.end - chute.top)).filter((age) => age > 0 && age < 70);

/** The hoist: height of the bucket between the ground (0) and the pulley (1), and the turn of the drum. */
export const hoistAt = (t: number) => {
  const high = soft(t, 92, 148) * (1 - soft(t, 200, 256));
  return { high, sway: 2.2 * Math.sin(t / 17) * (0.3 + 0.7 * Math.sin(Math.PI * high)) };
};
/** Dust that comes out at both edges of the sheet after a knock. */
export const sheetDustAt = (t: number) => HITS.flatMap((at, n) => {
  const age = t - at;
  if (age < 0 || age > 62) return [];
  return range(8).map((i) => {
    const way = i % 2 ? 1 : -1;
    const k = 1 - Math.exp(-age / 20);
    return { x: 100 + way * (99 + k * mix(6, 28, pick(n * 9 + i, "sdx"))), y: mix(30, 176, pick(n * 9 + i, "sdy")) - age * 0.12, r: mix(3.5, 9, pick(n * 9 + i, "sdr")) * (0.3 + k) * soft(age, 0, 14) * (1 - soft(age, 14, 62)) };
  });
});
