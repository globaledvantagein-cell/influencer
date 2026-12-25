import { random } from "remotion";

/** What sinks down beside the words of a scene and gathers on the floor of the picture: ink in water, ash in air. Pixels at 1080 x u. */
export type Lanes = { left: number; right: number; room: number }; // middle of the free strips beside the words, half their width
/** The strips left and right of the words. On 16:9 the brand mark stands in the upper right corner: never through it. */
export const lanesOf = (W: number, H: number, half: number, isHigh: boolean): Lanes => {
  const u = Math.min(W, H) / 1080;
  const side = W / 2 - half;
  if (W < H) return { left: side / 2, right: W - side / 2, room: side / 2 };
  const room = Math.min(75 * u, side / 2);
  const right = W / 2 + half + room;
  const isUnderMark = isHigh && right + room > W - 470 * u;
  return { left: W / 2 - half - room, right: isUnderMark ? W - 36 * u : right, room: isUnderMark ? 34 * u : room };
};

/* ------------------------------------------------------------------ heavy ink: sinks to the floor and runs apart there */
export const SINKS = 66; // frames from the surface to the floor
/** Start of drop number n: they come in pairs, left and right. */
export const sinksFrom = (n: number) => Math.floor(n / 2) * 42 + (n % 2) * 11;
export const DROPS = 40;
/** Share of the way down: a ring slows down while it widens. */
export const sunkAt = (age: number) => { const k = Math.min(1, Math.max(0, age / SINKS)); return 1 - (1 - k) ** 1.4; };
const CELLS = 72;
const LAST = 900;
const STEPS = 50; // at least; a thick layer runs faster and needs finer steps to stay stable
const layers = new Map<string, Float32Array[]>();
/**
 * Height of the ink on the floor (share of its greatest height) at `CELLS` places: a thin heavy layer runs from where it
 * is high to where it is low, the faster the thicker it is: dh/dt = k (h h')'. So it has a real front, steep at its edge,
 * that gets slower and slower. A little always mixes into the water. Solved only as far as a frame needs it.
 */
export const layerAt = (t: number, left: number, right: number): Float32Array => {
  const k = Math.min(LAST, Math.max(0, t)) % 1;
  if (k > 0 && t < LAST) { const [a, b] = [layerAt(Math.floor(t), left, right), layerAt(Math.floor(t) + 1, left, right)]; return a.map((h, i) => h + (b[i] - h) * k); }
  const key = `${left.toFixed(3)} ${right.toFixed(3)}`;
  const all = layers.get(key) ?? [new Float32Array(CELLS)];
  layers.set(key, all);
  const upTo = Math.min(LAST, Math.max(0, Math.floor(t)));
  while (all.length <= upTo) {
    let h = all[all.length - 1];
    const source = new Float32Array(CELLS);
    for (let n = 0; n < DROPS; n++) {
      const a = all.length - 1 - sinksFrom(n) - SINKS;
      if (a < 0 || a > 16) continue;
      const at = (n % 2 ? right : left) * (CELLS - 1);
      for (let i = 0; i < CELLS; i++) source[i] += 0.1 * Math.exp(-(((i - at) / 2.7) ** 2));
    }
    const steps = Math.max(STEPS, Math.ceil(64 * Math.max(...h)));
    for (let s = 0; s < steps; s++) {
      const next = new Float32Array(CELLS);
      for (let i = 0; i < CELLS; i++) {
        const [a, b] = [h[Math.max(0, i - 1)], h[Math.min(CELLS - 1, i + 1)]];
        const runs = 24 * (((b + h[i]) / 2) * (b - h[i]) - ((h[i] + a) / 2) * (h[i] - a));
        next[i] = Math.max(0, h[i] + (source[i] + runs - (0.0022 + 0.004 * h[i]) * h[i]) / steps); // the thicker, the more of it mixes away: it never reaches the words
      }
      h = next;
    }
    all.push(h);
  }
  return all[upTo];
};

/* ------------------------------------------------------------------ ash: flutters down and lies in a heap */
export type Ash = { from: readonly [number, number]; born: number; r: number; lane: number; rest: number; fall: number; isEmber: boolean; i: number };
/** Height of the heap at a place (0 left, 1 right): two mounds under the strips, thin in the middle. */
export const heapAt = (k: number) => 0.16 + 0.84 * (Math.exp(-(((k - 0.2) / 0.13) ** 2)) + Math.exp(-(((k - 0.8) / 0.13) ** 2)));
/** Where a flake is. `floor` = height of the ground, the strip is passed between `top` and `bottom` (the words). */
export const ashAt = (q: Ash, t: number, { top, bottom, floor, u }: { top: number; bottom: number; floor: number; u: number }) => {
  const age = t - q.born;
  const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
  // a thin flake falls at a steady speed; it swings from side to side and sinks slower at the turning points
  const swing = 0.17 + random(`fall-w${q.i}`) * 0.08;
  const phase = random(`fall-p${q.i}`) * 6.28;
  const y = q.from[1] + q.fall * u * (age + 1.6 * Math.sin(2 * swing * age + phase) - 1.6 * Math.sin(phase));
  const isDown = y >= floor;
  const at = Math.min(y, floor);
  // out to the strip beside the words, down through it, and then to its place
  const aside = smooth((at - q.from[1]) / Math.max(60 * u, top - 20 * u - q.from[1]));
  const under = smooth((at - bottom - 10 * u) / (floor - bottom));
  const x = q.from[0] + (q.lane - q.from[0]) * aside + (q.rest - q.lane) * under + Math.sin(swing * age + phase) * 11 * u * (isDown ? 0 : 1) * Math.min(1, age / 10) * (1 - Math.max(0, (at - floor + 60 * u) / (60 * u)));
  const landed = isDown ? age - (floor - q.from[1]) / (q.fall * u) : -1;
  return { x, y: at, age, isDown, landed, tilt: Math.sin(swing * age + phase), turn: phase + (isDown ? 0 : 1) * age * 0.02 };
};
