import { mix, pick, ramp, range } from "../vfxTools";

/**
 * Two scaffold towers with a sheet between them, a chute for the rubble and a rope hoist. Units: the object's board.
 * - A level is 2 m high (62 units). Its frames are pushed up from the level below and drop into their sockets: a damped spring.
 *   Decks hang on one hook, swing up and click in.
 * - The sheet runs off its roll: a roll that turns while it falls comes down with 2/3 g.
 * - Every knock behind the sheet sends rubble into the chute. It rubs along the funnels, so it is slower than free fall
 *   (`SLIDE`), pushes each funnel aside when it passes, and leaves the last one 0.8 to 1.5 seconds later.
 */
export const BASE = 190;
export const LEVEL = 62;
export const LEVELS = 3;
export const TOWER = { inner: 101, wide: 50 }; // distance from the middle of the object, width
const GRAVITY = 1.2;
const SLIDE = 0.6;
const BUILD = { first: 4, every: 17 } as const;
export const BEAM = [54, 72] as const;
export const SHEET = { x: 1, y: 3, w: 198, h: 183, drops: 76, lifts: [166, 194] } as const;
export const HITS = [100, 110, 119, 130, 139, 150] as const;
export const DONE = SHEET.lifts[1];

const settle = (age: number, stiff = 0.5, damp = 0.17) => (age <= 0 ? 0 : 1 - Math.exp(-age * damp) * Math.cos(age * stiff));
/** How far each part of one level is in its place, 0..1 and a little over it. */
export const levelAt = (t: number, level: number, side: -1 | 1) => {
  const start = BUILD.first + level * BUILD.every + (side > 0 ? 5 : 0);
  return { frame: settle(t - start, 0.42, 0.2), deck: settle(t - start - 9, 0.36, 0.15), brace: ramp(t, start + 11, start + 17), rail: settle(t - start - 14, 0.6, 0.24), hasStarted: t > start, clicks: start + 9 };
};

/** The sheet: how far it hangs down, its roll, and how it bulges. */
export const sheetAt = (t: number) => {
  const age = t - SHEET.drops;
  if (age < 0) return { low: 0, roll: 9, isOut: false };
  const lift = ramp(t, SHEET.lifts[0], SHEET.lifts[1]);
  const up = lift * lift * (3 - 2 * lift);
  const fallen = (GRAVITY / 3) * age * age;
  const rest = Math.sqrt((3 * SHEET.h) / GRAVITY);
  // the weighted tube at its lower edge jumps once more when the sheet is tight
  const hop = age > rest ? 7 * Math.exp(-(age - rest) / 5) * Math.abs(Math.sin((age - rest) * 0.42)) : 0;
  const low = Math.min(SHEET.h, fallen) - hop;
  return { low: low * (1 - up), roll: mix(9, 3.4, (low / SHEET.h) * (1 - up)), isOut: true };
};
/** Knocks from behind: places, and how far the cloth stands out there. */
export const knocksAt = (t: number) => HITS.map((at, i) => {
  const age = t - at;
  return { x: mix(48, 152, pick(i, "skx")), y: mix(46, 140, pick(i, "sky")), push: age < 0 || age > 14 ? 0 : Math.exp(-age / 4.5) * Math.cos(age * 0.5), age };
});

/** The chute: funnels from `top` down to `end` at `x`. */
export type Chute = { x: number; top: number; end: number; heap: number };
export const FUNNEL = 19;
const slideTime = (way: number) => Math.sqrt((2 * way) / SLIDE);
const HANGS = 40; // the chain of funnels starts to run out
export const funnelsAt = (chute: Chute, t: number) => {
  const count = Math.round((chute.end - chute.top) / FUNNEL);
  return range(count).flatMap((i) => {
    const place = chute.top + i * FUNNEL;
    // the stack of funnels goes down together; each one stops when its chain is tight
    const front = chute.top + (GRAVITY / 6) * Math.max(0, t - HANGS) ** 2;
    if (t < HANGS) return [];
    const y = Math.min(place, front);
    const age = t - HANGS - Math.sqrt((6 * i * FUNNEL) / GRAVITY);
    const jerk = age > 0 ? 3 * Math.exp(-age / 4) * Math.sin(age * 0.8) : 0;
    const shove = HITS.reduce((sum, at, n) => { const gone = t - at - 4; return gone < 0 ? sum : sum + (n % 2 ? 1 : -1) * 2.6 * Math.exp(-(((place - chute.top - (SLIDE / 2) * gone * gone) / 24) ** 2)); }, 0);
    const sway = Math.sin(t / 26 + i * 0.16) * 0.05 * i;
    return [{ x: chute.x + shove + sway, y: y + jerk, i }];
  });
};
type Rubble = { x: number; y: number; r: number; turn: number; seed: number };
/** Rubble that has left the chute: on its way into the skip, or lying there. */
export const rubbleAt = (chute: Chute, t: number) => {
  const flying: Rubble[] = [];
  let landed = 0;
  HITS.forEach((at, n) => range(9).forEach((i) => {
    const seed = n * 20 + i;
    const out = at + 4 + slideTime(chute.end - chute.top) + i * 1.1;
    const age = t - out;
    if (age < 0) return;
    const [vx, v0] = [-mix(0.4, 3.4, pick(seed, "rbx")), 2.4];
    const y = chute.end + v0 * age + (GRAVITY / 2) * age * age;
    const isIn = y > chute.heap;
    if (isIn) landed++;
    else flying.push({ x: chute.x + vx * age + mix(-6, 4, pick(seed, "rby")), y, r: mix(2, 5.4, pick(seed, "rbr")), turn: age * mix(-0.4, 0.4, pick(seed, "rbt")) + seed, seed });
  }));
  return { flying, full: landed / (HITS.length * 9) };
};
/** Frames since the last load of rubble fell into the skip. */
export const lastThudAt = (chute: Chute, t: number) => HITS.reduce((last, at) => { const age = t - at - 10 - slideTime(chute.end - chute.top); return age >= 0 ? Math.min(last, age) : last; }, 99);

/** The hoist: height of the bucket between the ground (0) and the pulley (1), and the turn of the drum. */
export const hoistAt = (t: number) => {
  const smooth = (k: number) => k * k * (3 - 2 * k);
  const high = smooth(ramp(t, 88, 124)) * (1 - smooth(ramp(t, 176, 214)));
  return { high, sway: 2.4 * Math.sin(t / 9) * (0.3 + 0.7 * Math.sin(Math.PI * high)), isRunning: (t > 88 && t < 124) || (t > 176 && t < 214) };
};
/** Dust that comes out at both edges of the sheet after a knock. */
export const sheetDustAt = (t: number) => HITS.flatMap((at, n) => {
  const age = t - at;
  if (age < 0 || age > 26) return [];
  return range(8).map((i) => {
    const way = i % 2 ? 1 : -1;
    const k = 1 - Math.exp(-age / 8);
    return { x: 100 + way * (99 + k * mix(6, 26, pick(n * 9 + i, "sdx"))), y: mix(30, 176, pick(n * 9 + i, "sdy")) - age * 0.25, r: mix(3.5, 9, pick(n * 9 + i, "sdr")) * (0.3 + k) * (1 - age / 27) };
  });
});
