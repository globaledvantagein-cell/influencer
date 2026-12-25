import { EASE } from "../motion";
import { simulate, stateAt } from "../physics";
import { minJerk } from "../objectStyle";
import { mix, pick, ramp, range } from "../vfxTools";
import { swing } from "./pack14Board";
import { THICK } from "./pack19Coins";
import { hump, soft } from "./packTiming";

/**
 * Towers of coins, a step higher each. Lengths in units of the 200 x 200 board, time in frames, slow motion: gravity 0.36.
 * - A dispenser on a gantry pushes coins out one by one: way = v t + g t² / 2, so the higher a tower already is, the sooner a coin lands.
 * - Its tube hangs on the carriage like a pendulum: it stays behind when the carriage starts and swings on when it stops.
 * - A tower is not glued. A push at its top bends it most at the top (way ~ height²), and it swings slower the higher it is
 *   (w ~ 1 / root of the height).
 * - The object hops, and while it is in the air a big coin slides in under it: friction stops it, way = v t - a t² / 2.
 */
/** Share of the normal speed at which this effect runs. */
export const PACE = 0.88;
export const GRAVITY = 0.36;
export const COUNTS = [3, 5, 7, 9, 11];
export const R = 28;
export const FACE = 0.28;
export const HIGH = R * THICK * Math.sqrt(1 - FACE * FACE); // one coin in a tower
export const TOWER_X = COUNTS.map((_, i) => 41 + i * 64.5);
export const BASE = -27; // top of the plinths
export const RAIL_Y = -184;
export const OUTLET = -139; // where a coin leaves the tube
const START = 26;
const EVERY = 4;
const MOVE = 17; // frames from tower to tower
const HIDDEN = 13; // a coin starts this far above the outlet, behind the glass
const PUSH = 2.4; // speed of a coin when it leaves the tube
const fallTime = (h: number, v = 0) => (Math.sqrt(v * v + 2 * GRAVITY * h) - v) / GRAVITY;
const startOf = COUNTS.map((_, i) => START + COUNTS.slice(0, i).reduce((sum, n) => sum + n * EVERY + MOVE, 0));
const topOf = (n: number) => BASE - n * HIGH; // height of the upper face of coin n (from 1)
const landOf = (tower: number, n: number) => startOf[tower] + n * EVERY + fallTime(topOf(n + 1) - OUTLET + HIDDEN, PUSH);
export const DONE = COUNTS.map((n, i) => landOf(i, n - 1) + 2);

/** The tube under the carriage: angle and turning speed. */
let run: number[][] | undefined;
const EMPTY = startOf[COUNTS.length - 1] + COUNTS[COUNTS.length - 1] * EVERY + 6; // then it drives back and leaves the sky to the flag
/** A motor that starts and brakes softly: one even move from tower to tower, and a long one back. */
const driveAt = (t: number) => TOWER_X[0] - 60 * (1 - minJerk(ramp(t, 0, START - 1)))
  + COUNTS.slice(1).reduce((sum, _, i) => sum + (TOWER_X[i + 1] - TOWER_X[i]) * minJerk(ramp(t, startOf[i + 1] - MOVE, startOf[i + 1])), 0)
  - (TOWER_X[COUNTS.length - 1] - TOWER_X[1]) * minJerk(ramp(t, EMPTY, EMPTY + 64));
export const carriageAt = (t: number) => {
  run ??= simulate(330, [0, 0], (s, time, dt) => {
    const push = driveAt(time + 1) - 2 * driveAt(time) + driveAt(time - 1);
    s[1] += (-0.1 * s[0] - 0.24 * s[1] - push * 0.45) * dt; s[0] += s[1] * dt;
  });
  return { x: driveAt(t), lean: stateAt(run, 0, t) };
};
export type Piece = { key: string; tower: number; n: number; x: number; y: number; face: number; turn: number; isTop: boolean; isFlying: boolean; isCopper: boolean; covered: number };
/** How far a tower leans at a height of `n` coins. The last and highest one gets a real fright. */
const swayAt = (tower: number, n: number, t: number) => {
  const count = COUNTS[tower];
  const big = tower === COUNTS.length - 1;
  const w = 1.15 / Math.sqrt(count);
  const push = big ? 6 : 2;
  return swing(t - DONE[tower] + 2, push, w, 0.09) * ((n + 1) / count) ** 2 + range(Math.min(n + 1, 4)).reduce((sum, k) => sum + swing(t - landOf(tower, n + k), 0.5, 0.45, 0.25), 0);
};
export const piecesAt = (t: number): Piece[] => COUNTS.flatMap((count, tower) => range(count).flatMap((n): Piece[] => {
  const a = t - startOf[tower] - n * EVERY;
  if (a < 0) return [];
  const y = topOf(n + 1);
  const fly = landOf(tower, n) - startOf[tower] - n * EVERY;
  const base = { key: `${tower}-${n}`, tower, n, isCopper: (n * 5 + tower * 3) % 7 === 3 };
  const seat = (pick(n + tower * 20, "twx") - 0.5) * 3.6;
  // in the tube it still hangs with the tube, then it goes its own way
  const [car, hangs] = a < 8 ? [carriageAt(t), 1 - soft(a, 0, 8)] : [{ x: 0, lean: 0 }, 0];
  const inTube = car.x - Math.sin((car.lean * Math.PI) / 180) * (OUTLET - HIDDEN - RAIL_Y);
  if (a < fly) return [{ ...base, x: mix(TOWER_X[tower] + seat * (a / fly), inTube, hangs), y: OUTLET - HIDDEN + PUSH * a + (GRAVITY * a * a) / 2, face: mix(0.15, FACE + 0.1 * Math.sin(a * 0.3 + n) * (1 - a / fly), soft(a, 0, fly * 0.7)), turn: 4 * Math.sin(a * 0.25 + n) * (1 - a / fly) * soft(a, 0, 6) + car.lean * hangs, isTop: true, isFlying: true, covered: 0 }];
  const lies = n + 1 < count && t >= landOf(tower, n + 1);
  return [{ ...base, x: TOWER_X[tower] + seat + swayAt(tower, n, t), y, face: FACE, turn: 0, isTop: !lies, isFlying: false, covered: n + 1 < count ? t - landOf(tower, n + 1) : 0 }];
}));
/** How far the gate of the tube is open, 0-1: open as long as coins come out. */
export const gateAt = (t: number) => COUNTS.reduce((sum, count, i) => sum + soft(t, startOf[i] - 8, startOf[i]) * (1 - soft(t, startOf[i] + count * EVERY - 3, startOf[i] + count * EVERY + 5)), 0);
/** Coins left in the tube, out of the last ones. */
export const leftAt = (t: number) => COUNTS.reduce((sum, count, tower) => sum + range(count).filter((n) => t < startOf[tower] + n * EVERY).length, 0);
export const lastDropAt = (t: number) => Math.min(...COUNTS.flatMap((count, tower) => range(count).map((n) => t - startOf[tower] - n * EVERY)).filter((a) => a >= 0), 99);
/** Dust where coins hit: age and place. */
export const hitsAt = (t: number) => COUNTS.flatMap((count, tower) => range(count).flatMap((n) => { const age = t - landOf(tower, n); return age >= 0 && age < 9 ? [{ x: TOWER_X[tower], y: topOf(n) + 2, age }] : []; }));

/* ---- above: the object and the big coins under it */
export const BIG = { r: 92, face: 0.11, high: 5.6, foot: 201 };
const HOP = 11;
const HOP_LONG = 27; // ticks in the air
const stepOf = (k: number) => DONE[k] + 2;
const SOLE = 192; // where the feet of most objects are on their board
const liftOf = (k: number) => Math.max(0, BIG.foot - SOLE < k * BIG.high ? k * BIG.high - (BIG.foot - SOLE) + 1.5 : 0);
export const hopAt = (t: number) => {
  const k = DONE.filter((_, i) => t >= stepOf(i)).length;
  if (!k) return { y: 0, turn: 0, land: 99, dust: 0 };
  const [from, to] = [liftOf(k - 1), liftOf(k)];
  const a = t - stepOf(k - 1);
  const side = k % 2 ? 1 : -1;
  return { y: mix(from, to, minJerk(ramp(a, 0, HOP_LONG))) + HOP * hump(a, HOP_LONG), turn: side * 2.4 * hump(a, HOP_LONG), land: a < HOP_LONG ? 99 : a - HOP_LONG, dust: k < DONE.length ? 1 - soft(t, stepOf(k) - 9, stepOf(k)) : 1 };
};
/** Big coin number k: it comes from the edge of the page, alternately from both sides, and stops under the object. */
const SLIDE = 24;
export const bigCoinAt = (k: number, t: number, left: number, right: number) => {
  const a = t - stepOf(k) - 1;
  if (a < 0) return null;
  const side = k % 2 ? 1 : -1;
  const from = side > 0 ? right + BIG.r : left - BIG.r;
  const q = Math.min(1, a / SLIDE);
  const slide = 1 - (1 - q) ** 2.4; // it brakes softly to a stand
  const seat = (pick(k, "bgx") - 0.5) * 5;
  return { x: mix(from, 100 + seat, slide), y: BIG.foot - (k + 1) * BIG.high - (1 - EASE.out(q)) * 5 };
};
export const FLAG = DONE[COUNTS.length - 1] + 26;
