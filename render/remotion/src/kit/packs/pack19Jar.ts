import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { swing } from "./pack14Board";
import type { Coin } from "./pack19Coins";
import { soft } from "./packTiming";

/**
 * Saving a little every month. Lengths in units of the 200 x 200 board, time in frames, slow motion: gravity 0.36.
 * - A coin that rolls down a rail without slipping gets only two thirds of the pull along the slope, because it also has to be
 *   set spinning (a disc: I = m r² / 2), and turns by way / radius.
 * - The rail sorts as a real coin sorter does: its gaps get wider and wider. A coin falls through the first gap that is wider than
 *   itself; over a narrower one it only dips, by r - root(r² - (gap / 2)²).
 */
/** Share of the normal speed at which this effect runs. */
export const PACE = 0.78;
export const GRAVITY = 0.36;
const SLOPE = 0.14;
const PULL = (2 / 3) * GRAVITY * SLOPE;
const fallTime = (h: number) => Math.sqrt((2 * h) / GRAVITY);

/* ---- below: calendar, rail, three jars. Own board, 340 wide, foot at y = 0 */
export const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN"];
const FLIP = 30; // the first page comes off
export const EACH_MONTH = 34;
export const flipOf = (n: number) => FLIP + n * EACH_MONTH;
export const RAIL = { x: 62, y: -128, end: 334, slope: SLOPE };
export const railY = (x: number) => RAIL.y + (x - RAIL.x) * SLOPE;
const SIZES = [8, 11, 14] as const;
export const GAPS = SIZES.map((r, i) => ({ x: 118 + i * 82, half: r + 1.4 }));
export const JARS = GAPS.map(({ x }) => x + 4);
export const JAR = { half: 35, high: 82, mouth: 27 };
const PUSH = 2; // speed the slide gives them
const wayAt = (a: number) => PUSH * a + (PULL * a * a) / 2;
const timeTo = (way: number) => (-PUSH + Math.sqrt(PUSH * PUSH + 2 * PULL * way)) / PULL;
const OLD = [5, 3, 2]; // coins that are in the jars already
const PER_ROW = [3.4, 2.4, 1.7];
/** Place number `n` in the pile of a jar: low, flat, some of them leaning on the others. */
const seatOf = (kind: number, n: number) => {
  const r = SIZES[kind];
  const row = Math.floor(n / PER_ROW[kind]);
  const k = ((n * 0.618 + kind * 0.3) % 1) * 2 - 1;
  return { x: k * (JAR.half - 5 - r), y: -8 - r * 0.32 - row * r * 0.42, face: mix(0.3, 0.5, pick(n, `jsf${kind}`)), turn: mix(-16, 16, pick(n, `jst${kind}`)) };
};
type JarCoin = Coin & { kind: number; n: number; isIn: boolean };
const dropOf = (kind: number) => { const { x } = GAPS[kind]; const a = timeTo(x - RAIL.x); return { x, a, v: PUSH + PULL * a }; };
const DROPS = SIZES.map((_, kind) => dropOf(kind));
const outOf = (month: number, kind: number) => flipOf(month) + 10 + (2 - kind) * 12; // the big one is out first
const landing = (month: number, kind: number) => {
  const { x, a, v } = DROPS[kind];
  const seat = seatOf(kind, OLD[kind] + month);
  const r = SIZES[kind];
  const from = railY(x) - r;
  const long = fallTime(seat.y - from);
  return { x, a, v, seat, r, from, long, at: outOf(month, kind) + a + long };
};
export const LAST_MONTH = 4;
export const jarCoinsAt = (t: number): JarCoin[] => [
  ...SIZES.flatMap((r, kind) => range(OLD[kind]).map((n) => { const seat = seatOf(kind, n); return { kind, n, isIn: true, r, ...seat, x: JARS[kind] + seat.x }; })),
  ...range(LAST_MONTH + 1).flatMap((month) => SIZES.flatMap((r, kind) => {
    const a = t - outOf(month, kind);
    if (a < 0) return [];
    const n = OLD[kind] + month;
    const drop = landing(month, kind);
    if (a < drop.a) {
      const x = RAIL.x + wayAt(a);
      const dip = GAPS.slice(0, kind).reduce((sum, gap) => { const off = Math.abs(x - gap.x); return off < gap.half ? sum + (r - Math.sqrt(r * r - (gap.half - off) ** 2 * (gap.half < r ? 1 : 0.9))) : sum; }, 0);
      return [{ kind, n, isIn: false, x, y: railY(x) - r + dip, r, face: 1, turn: 0, spin: wayAt(a) / r }];
    }
    const f = a - drop.a;
    const goal = JARS[kind] + drop.seat.x;
    const k = Math.min(1, f / drop.long);
    if (k < 1) return [{ kind, n, isIn: f > drop.long * 0.55, x: mix(drop.x, goal, 1 - (1 - k) ** 1.6), y: drop.from + (GRAVITY * f * f) / 2, r, face: mix(1, drop.seat.face, k), turn: mix(0, drop.seat.turn, k), spin: drop.a * drop.v / r + f * 0.1 }];
    // it comes down on the others, tips once and lies still
    const rest = f - drop.long;
    return [{ kind, n, isIn: true, x: goal, y: drop.seat.y, r, face: Math.max(0.2, drop.seat.face + swing(rest, 0.12, 0.3, 0.3)), turn: drop.seat.turn + swing(rest, 6, 0.26, 0.3), spin: drop.a * drop.v / r + drop.long * 0.1 }];
  })),
];
/** A jar gives a little when a coin falls in. */
export const jarJolt = (kind: number, t: number) => range(LAST_MONTH + 1).reduce((sum, month) => sum + swing(t - landing(month, kind).at, 1 + kind * 0.4, 0.3, 0.25), 0);
export const DONE = SIZES.map((_, kind) => landing(LAST_MONTH, kind).at + 8);
export const IN_BASKET = 60; // ticks until a page has reached the basket
/** The page that is torn off: it is pulled up at its foot until the rings let go, then sinks into the basket in wide swings. */
export const pageAt = (n: number, t: number) => {
  const a = t - flipOf(n);
  if (a < 0 || a > IN_BASKET + 12) return null;
  const lift = EASE.inOut(ramp(a, 0, 16));
  const f = Math.max(0, a - 12);
  const fall = Math.min(1, (f / 46) ** 1.25); // paper falls slowly, the air carries it
  const side = Math.sin(f * 0.17) * 15 * (1 - fall * 0.7) * soft(f, 0, 14);
  return { lift, loose: soft(a, 8, 20), fall, side, turn: Math.cos(f * 0.17) * 26 * soft(f, 0, 14) * (1 - fall * 0.6), fade: 1 - soft(a, IN_BASKET, IN_BASKET + 12) };
};

/* ---- above: the object in the big jar */
export const BIG = { count: 22, first: 26, every: 7, r: 10.5 };
export const RIM = { x: 100, half: 72, ry: 8 };
export const ENTRY = { x: 6, v: 3.2, neck: 11 }; // end of the rail, speed there, frames until a coin is through the neck
export type BigCoin = Coin & { i: number; isFront: boolean; isOut: boolean };
/** Places on the ground of the jar, from both ends to the middle where the object stands. */
const bigSeat = (i: number) => {
  const row = Math.floor(i / 9);
  return { x: 21 + 158 * ((i * 0.618 + 0.08) % 1), y: 193 - row * 6.5 - pick(i, "bjy") * 2, face: mix(0.28, 0.46, pick(i, "bjf")), turn: mix(-14, 14, pick(i, "bjt")) };
};
const ROLL_IN = 44; // frames on the rail before its end
/** Through the neck with the speed of the rail, then on to its place; the last coin comes from the rim. */
const drift = (from: number, goal: number, f: number, long: number, isLast: boolean) => {
  const neck = isLast ? 0 : ENTRY.neck;
  if (f < neck) return from + ENTRY.v * f;
  return mix(from + ENTRY.v * neck, goal, 1 - (1 - (f - neck) / (long - neck)) ** 1.5);
};
export const bigCoinAt = (i: number, t: number, mouth: number, left: number): BigCoin | null => {
  const isLast = i === BIG.count - 1;
  const r = isLast ? 12.5 : BIG.r;
  const a = t - BIG.first - i * BIG.every + ROLL_IN;
  if (a < 0) return null;
  const end = { x: ENTRY.x, y: mouth - 12 };
  const seat = bigSeat(i);
  const isFront = i % 2 === 1;
  const base = { i, r, isFront };
  if (a < ROLL_IN) { const back = ROLL_IN - a; const x = end.x - ENTRY.v * back + (PULL * back * back) / 2; return x < left - 20 ? null : { ...base, isOut: true, x, y: end.y - (end.x - x) * SLOPE - r, face: 1, turn: 0, spin: x / r }; }
  let f = a - ROLL_IN;
  let from = { x: end.x, y: end.y - r };
  if (isLast) {
    // the last one lands on the rim and runs round it on its edge, slower and slower, before it tips in
    const hop = 9;
    const start = { x: RIM.x - RIM.half, y: mouth };
    if (f < hop) { const k = f / hop; return { ...base, isOut: true, x: mix(from.x, start.x, k), y: mix(from.y, start.y - r, k * k), face: mix(1, 0.75, k), turn: 0, spin: from.x / r + f * 0.15 }; }
    const g = Math.min(LAP, f - hop);
    const w = Math.PI + (2.5 * Math.PI) * (1 - (1 - g / LAP) ** 1.5);
    const on = { x: RIM.x + RIM.half * Math.cos(w), y: mouth + RIM.ry * Math.sin(w) - r * 0.96 };
    if (f < hop + LAP) return { ...base, isFront: Math.sin(w) > 0, isOut: true, ...on, face: mix(0.75, mix(0.95, 0.2, Math.abs(Math.cos(w)) ** 1.5) + 0.02, soft(g, 0, 11)), turn: 7 * Math.sin(g * 0.2) * soft(g, LAP * 0.4, LAP), spin: (w * RIM.half) / r };
    f -= hop + LAP;
    from = on;
  }
  const goal = isLast ? { x: 100, y: 184, face: 0.9, turn: -10 } : seat;
  const long = fallTime(goal.y - from.y);
  const k = f / long;
  if (k < 1) return { ...base, isFront: isFront || isLast, isOut: false, x: drift(from.x, goal.x, f, long, isLast), y: from.y + (GRAVITY * f * f) / 2, face: isLast ? 0.9 : Math.cos(f * mix(0.16, 0.26, pick(i, "bjw"))) * (1 - k) + goal.face * k, turn: goal.turn * k, spin: from.x / r + f * 0.08 };
  const rest = f - long;
  return { ...base, isFront: isFront || isLast, isOut: false, x: goal.x, y: goal.y, face: Math.max(0.2, goal.face + swing(rest, 0.1, 0.3, 0.3)), turn: goal.turn + swing(rest, 5, 0.26, 0.3), spin: from.x / r + long * 0.08 };
};
export const LAP = 36;
const landBig = (i: number) => BIG.first + i * BIG.every + fallTime(200) + (i === BIG.count - 1 ? 9 + LAP : 0);
/** The coins push the object up a little, and it leans softly to and fro while they come. */
export const pushedAt = (t: number, high: number) => ({ y: range(BIG.count).reduce((sum, i) => sum + soft(t, landBig(i) - 8, landBig(i) + 14), 0) * (high / BIG.count), turn: range(BIG.count).reduce((sum, i) => sum + swing(t - landBig(i), i % 2 ? 0.5 : -0.5, 0.24, 0.25), 0) });
export const LAST_LAND = landBig(BIG.count - 1);
