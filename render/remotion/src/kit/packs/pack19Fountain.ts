import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import type { Coin } from "./pack19Coins";
import { hump, inOut, soft } from "./packTiming";

/**
 * A fountain that throws coins. Lengths are units of the object's 200 x 200 board, time in frames, slow motion: gravity 0.36.
 * - Water in the air is held back by the air: linear drag, so it can fall no faster than GRAVITY / DRAG = 12 units a frame, and
 *   its way gets steeper and steeper. That is why the arcs can pass beside the words and still end in the basin.
 * - The same amount of water passes everywhere: a jet is wide where it is slow (at its highest point) and thin where it is fast,
 *   width ~ 1 / root of the speed. Past the top it breaks up into drops (Plateau and Rayleigh).
 * - A water bell: water thrown out flat by a round plate falls as a closed film, y = g x² / 2 v².
 */
/** Share of the normal speed at which this effect runs: water and coins in slow motion. */
export const PACE = 0.72;
export const GRAVITY = 0.36;
export const DRAG = 0.03;
const FASTEST = GRAVITY / DRAG;

/** The coin that is tossed first: it leaves at TOSS and falls into the nozzle at WISH; after a gurgle the fountain starts. */
const TOSS = 6;
export const WISH = 34;
export const START = 44;
export const ARCS_ON = START + 6;
export const BREAKS = 44; // age at which the jet falls apart into drops

export type Arc = { x: number; y: number; vx: number; vy: number; long: number };
const heightAfter = (vy: number, a: number) => FASTEST * a + ((vy - FASTEST) / DRAG) * (1 - Math.exp(-DRAG * a));
/** The arc from a nozzle that rises by `rise` and comes down at `to`. */
export const arcTo = (x: number, y: number, rise: number, to: { x: number; y: number }): Arc => {
  let [low, high] = [-40, 0];
  for (let i = 0; i < 40; i++) { const v = (low + high) / 2; const top = Math.log(1 - v / FASTEST) / DRAG; if (-heightAfter(v, top) > rise) low = v; else high = v; }
  const vy = (low + high) / 2;
  let [from, until] = [Math.log(1 - vy / FASTEST) / DRAG, 400];
  for (let i = 0; i < 40; i++) { const a = (from + until) / 2; if (y + heightAfter(vy, a) < to.y) from = a; else until = a; }
  const long = (from + until) / 2;
  return { x, y, vy, long, vx: ((to.x - x) * DRAG) / (1 - Math.exp(-DRAG * long)) };
};
export const onArc = ({ x, y, vx, vy }: Arc, a: number) => {
  const slow = Math.exp(-DRAG * a);
  return { x: x + (vx / DRAG) * (1 - slow), y: y + heightAfter(vy, a), vx: vx * slow, vy: FASTEST + (vy - FASTEST) * slow };
};
/** Outline of the closed part of a jet between two ages, `wide` = its width at the nozzle. */
export const ribbon = (arc: Arc, from: number, to: number, wide: number) => {
  if (to - from < 0.5) return [];
  const first = Math.hypot(arc.vx, arc.vy);
  const points = range(19).map((i) => {
    const a = mix(from, to, i / 18);
    const q = onArc(arc, a);
    const v = Math.max(0.6, Math.hypot(q.vx, q.vy));
    const tip = Math.min(1, ((to - a) / (to < BREAKS ? 4 : 15)) ** 0.7 + 0.1); // the front of the water is round, and thin where it breaks
    const swell = 1 + 0.16 * Math.sin(a * 0.9) * ramp(a, 18, BREAKS); // it starts to pinch before it breaks
    const half = (wide / 2) * Math.min(1.9, Math.sqrt(first / v)) * tip * swell;
    return { q, n: [(-q.vy / v) * half, (q.vx / v) * half] };
  });
  return [...points.map(({ q, n }) => [q.x + n[0], q.y + n[1]] as const), ...points.reverse().map(({ q, n }) => [q.x - n[0], q.y - n[1]] as const)];
};
/** Drops of the part that has fallen apart; each one keeps its own small offset. */
export const dropsOn = (arc: Arc, t: number, key: string, every: number) => {
  const flow = t - ARCS_ON;
  const newest = Math.floor(flow / every);
  return range(Math.ceil(arc.long / every) + 1).flatMap((k) => {
    const i = newest - k;
    const a = flow - (i + pick(i, `${key}a`) * 1.6) * every; // no two gaps are the same
    if (i < 0 || a < BREAKS - 6 || a > arc.long) return [];
    const q = onArc(arc, a);
    const off = (pick(i, `${key}o`) - 0.5) * 9 * ramp(a, BREAKS - 6, arc.long);
    return [{ x: q.x + off, y: q.y, r: mix(0.8, 3, pick(i, `${key}r`) ** 1.5), long: 1 + Math.hypot(q.vx, q.vy) * mix(0.02, 0.14, pick(i, `${key}l`)), lean: (Math.atan2(q.vy, q.vx) * 180) / Math.PI }];
  });
};
/** Coins thrown up with the water, one every EACH frames and side. They tumble at the speed they left with. */
const EACH = 9;
const poseOf = (i: number, key: string, a: number) => ({ face: Math.cos(a * mix(0.16, 0.3, pick(i, `${key}w`)) + pick(i, `${key}p`) * 6.3), turn: mix(-35, 35, pick(i, `${key}t`)) + a * mix(-1.5, 1.5, pick(i, `${key}q`)) });
export const COIN_R = 7.2;
export const coinsOn = (arc: Arc, t: number, key: string, every = EACH): (Coin & { i: number })[] => {
  const flow = t - ARCS_ON - 4;
  const newest = Math.floor(flow / every);
  return range(Math.ceil(arc.long / every) + 1).flatMap((k) => {
    const i = newest - k;
    const a = flow - i * every;
    if (i < 0 || a < 2 || a > arc.long) return [];
    const q = onArc(arc, a);
    return [{ i, x: q.x, y: q.y, r: COIN_R * mix(0.86, 1.06, pick(i, `${key}s`)), ...poseOf(i, key, a) }];
  });
};
/** Hits on the water of the basin: age and number of the last coins that fell in. */
export const hitsAt = (arc: Arc, t: number, keep: number) => {
  const first = ARCS_ON + 4 + arc.long;
  const last = Math.floor((t - first) / EACH);
  return range(Math.ceil(keep / EACH)).map((k) => last - k).filter((i) => i >= 0).map((i) => ({ i, age: t - first - i * EACH }));
};
/** A coin sinks in a zigzag: the plate slides to one side until it stalls, then to the other. */
export const SINK = 26;
export const sinkAt = (age: number) => ({ way: EASE.out(ramp(age, 0, SINK)), side: Math.sin(age * 0.42) * 5 * (1 - ramp(age, 4, SINK)), face: 0.35 + 0.25 * Math.sin(age * 0.42 + 1.5) * (1 - ramp(age, 4, SINK)) });

/** The first coin: one high toss from the side into the nozzle. */
export const wishAt = (t: number, from: { x: number; y: number }, to: { x: number; y: number }, high: number): Coin | null => {
  if (t < TOSS || t >= WISH) return null;
  const k = (t - TOSS) / (WISH - TOSS);
  const rise = from.y - high;
  const fall = to.y - high;
  const top = Math.sqrt(rise) / (Math.sqrt(rise) + Math.sqrt(fall)); // both halves with the same gravity
  const q = k < top ? 1 - k / top : (k - top) / (1 - top);
  return { x: mix(from.x, to.x, k), y: high + (k < top ? rise : fall) * q * q, r: 9, face: Math.cos(k * 15.7), turn: -12 };
};
/** Strength of the water, 0-1: it swells up softly. */
export const flowAt = (t: number) => soft(t, START - 2, START + 26);
/** The basin gives once while the pipe fills. */
export const rumbleAt = (t: number) => 0.8 * hump(t - WISH - 2, START - WISH + 12);
/** The object rides on the water like a ball on a jet: it is lifted, comes to rest in its height, then dances a little. */
export const floatAt = (t: number, high: number) => {
  const a = t - START - 3;
  if (a <= 0) return { y: 0, turn: 0 };
  const rise = 1 - Math.exp(-0.12 * a) * (1 + 0.12 * a); // the water damps it: up and no further
  return { y: high * rise + 1.3 * Math.sin(a * 0.13) * ramp(a, 20, 50), turn: 1.7 * Math.sin(a * 0.085) * ramp(a, 6, 40) };
};
/** The bell: how wide it is at a height `down` below its plate. */
const BELL_V = 4.1;
export const bellHalf = (down: number, flow: number) => 9 + flow * BELL_V * Math.sqrt((2 * Math.max(0, down)) / GRAVITY);

/** The pigeon on the rim: it nods now and then and flutters aside at the first splash; `open` = its wings, 0-1. */
export const pigeonAt = (t: number, scare: number) => {
  const a = t - scare;
  const long = 34;
  const nod = [0, 1, 0, 0, 1, 1, 0, 1][Math.floor(t / 19) % 8];
  const before = [0, 1, 0, 0, 1, 1, 0, 1][(Math.floor(t / 19) + 7) % 8];
  return { way: soft(a, 0, long), up: 26 * hump(a, long), wing: Math.sin(a * 0.72), open: inOut(a, long, 7, 9), nod: mix(before, nod, soft(t % 19, 0, 10)) };
};
