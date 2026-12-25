import { giveWay, soften } from "./softSteps";

/**
 * A row of dominoes falls, three times slower than life: 48 mm stones, 20.6 units high, one every 24 mm.
 * The wave needs no guessing. A stone touches the next one when its top edge meets the other one's back; from then on
 * both lean, and if the front one stands at the angle b, the one behind it must stand at
 *   a = b + asin((pitch x cos b - thickness) / height).
 * So only the stone at the front is moved; all others follow from it, one by one, backwards (van Leeuwen, "The Domino
 * Effect"). They end up like roof tiles at 72 degrees. The start is slow, after nine stones the wave has its full speed.
 * x to the right, y away from us, z up.
 */
export const HIT = 30; // the marble touches the first stone
export const BEGIN = 16; // the story is shown from here on, so that its main moment comes within a scene of 5 s
export type Stone = { x: number; y: number; dir: number; h: number; w: number; d: number; run: number; part: number; pips: [number, number] };
const SMALL = { h: 20.6, w: 10.8, d: 3.4 };
const PITCH = 10.3;
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 3.9) * 43758.5453; return v - Math.floor(v); };
const dice = (i: number): [number, number] => [1 + Math.floor(rnd(i, 1) * 6), 1 + Math.floor(rnd(i, 2) * 6)];

/** The row: right along the back, round a bend towards us, back to the left, round again, and out to the right. */
const [RIGHT, LEFT, BACK, R1, R2] = [42, -42, 104, 33, 34];
const path = (s: number): { x: number; y: number; dir: number; part: number } => {
  let q = s;
  if (q < RIGHT + 56) return { x: -56 + q, y: BACK, dir: 0, part: 0 };
  q -= RIGHT + 56;
  if (q < Math.PI * R1) { const a = q / R1; return { x: RIGHT + Math.sin(a) * R1, y: BACK - R1 + Math.cos(a) * R1, dir: -a, part: 1 }; }
  q -= Math.PI * R1;
  if (q < RIGHT - LEFT) return { x: RIGHT - q, y: BACK - 2 * R1, dir: -Math.PI, part: 2 };
  q -= RIGHT - LEFT;
  if (q < Math.PI * R2) { const a = q / R2; return { x: LEFT - Math.sin(a) * R2, y: BACK - 2 * R1 - R2 + Math.cos(a) * R2, dir: -Math.PI + a, part: 3 }; }
  q -= Math.PI * R2;
  return { x: LEFT + q, y: BACK - 2 * R1 - 2 * R2, dir: 0, part: 4 };
};
export const stones: Stone[] = (() => {
  const out: Stone[] = [];
  for (let i = 0; ; i++) { const p = path(i * PITCH); if (p.part === 4 && p.x > LEFT + 4) break; out.push({ ...p, ...SMALL, run: Math.floor(i / 5) % 3, pips: dice(i) }); }
  // then each one 1.27 times as big as the one before; the last is a slab of stone
  const last = out[out.length - 1];
  let [x, h] = [last.x, last.h];
  [1, 0, 2, 3].forEach((run, k) => { const gap = h * 0.34; h *= 1.27; const d = h * 0.16; x += gap + d; out.push({ x, y: last.y, dir: 0, h, w: h * (k === 3 ? 0.56 : 0.5), d, run, part: 4, pips: dice(90 + k) }); });
  return out;
})();
export const SLAB = stones.length - 1;
const touch = (i: number, b: number) => { // angle of stone i that leans on stone i + 1 standing at b
  const [s, n] = [stones[i], stones[i + 1]];
  const pitch = (n.x - s.x) * Math.cos(s.dir) + (n.y - s.y) * Math.sin(s.dir);
  return b + Math.asin(Math.min(1, Math.max(-1, (pitch * Math.cos(b) - n.d) / s.h)));
};
const contact = stones.map((_, i) => (i < SLAB ? touch(i, 0) : 0));
/** Frame in which stone i is hit. */
export const hits: number[] = (() => {
  const slow = [11.7, 8.7, 5.2, 4.1, 3.6, 3.3, 3.15, 3.05];
  const out = [HIT];
  for (let i = 0; i < SLAB; i++) out.push(out[i] + (slow[i] ?? 3 * Math.sqrt(stones[i].h / SMALL.h)));
  return out;
})();
const FALL = 49; // ticks the slab takes
export const CRASH = hits[SLAB] + FALL; // the slab lies
const RAD = Math.PI / 180;
/** The last 30 degrees of a fall are braked by the air under the stone, so it lies down softly: raw 60 to 120 becomes 60 to 90. */
const cushion = (deg: number) => { const x = Math.min(2, Math.max(0, (deg - 60) / 30)); return Math.min(60, deg) + 30 * (x - (x * x) / 4); };
/** The slab nearly stops at 12 degrees, then it goes. */
const slabAt = (s: number) => {
  const table = [0, 7.6, 11.6, 13.6, 17, 25, 42, 78];
  if (s <= 0) return 0;
  if (s >= FALL) return 90 * RAD;
  const f = s / (44 / 7.32);
  const i = Math.floor(f);
  const get = (k: number) => (k < 0 ? 0 : k > 7 ? 78 + (k - 7) * 37 : table[k]);
  const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
  const k = f - i;
  return cushion(0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3)) * RAD;
};
/** Angle of every stone in frame t, 0 = upright. */
export const anglesAt = (t: number): number[] => {
  const out = new Array<number>(stones.length).fill(0);
  let front = -1;
  while (front < SLAB && t >= hits[front + 1]) front++;
  if (front < 0) return out;
  const p = front < SLAB ? (t - hits[front]) / (hits[front + 1] - hits[front]) : 0;
  out[front] = front === SLAB ? slabAt(t - hits[SLAB]) : contact[front] * (front === 0 ? p * p : 0.8 * p + 0.2 * p * p);
  for (let i = front - 1; i >= 0; i--) out[i] = touch(i, out[i + 1]);
  return out;
};

/** One stone that was left standing: long after the crash it gives way. */
export const LATE: Stone = { x: 24, y: 78, dir: Math.PI * 0.86, ...SMALL, run: 1, part: 1, pips: [5, 2] };
const late = (() => {
  const out: number[] = [];
  let [a, w] = [0.004, 0];
  for (let f = 0; f <= 90; f++) { out.push(a); for (let s = 0; s < 8; s++) { w += (0.0379 * Math.sin(a)) / 8; a += w / 8; } }
  return out;
})();
export const lateAt = (t: number) => { const s = t - CRASH; if (s < 0) return 0; const f = Math.max(0, s - 22); const i = Math.min(89, Math.floor(f)); return cushion((late[i] + (late[i + 1] - late[i]) * Math.min(1, f - i)) / RAD) * RAD; };
export const LATE_DOWN = CRASH + 22 + late.findIndex((a) => a >= 120 * RAD);

/** Marble: down the ramp, a click, then it rolls slowly after them until a fallen stone holds it. */
export const MARBLE = 4.2;
export const marbleAt = (t: number) => {
  const end = stones[0].x - stones[0].d - MARBLE;
  const from = end - 28;
  if (t < 8) return { x: from, z: 13.2 };
  if (t < HIT) { const k = ((t - 8) / (HIT - 8)) ** 2; const x = from + 28 * k; return { x, z: x < end - 9 ? 13.2 * (1 - (x - from) / 19) : 0 }; }
  return { x: end + 2.6 * (1 - Math.exp(-(t - HIT) / 9)), z: 0 };
};
/** The table gives way once, a little, when the slab lies down on it. */
export const quakeAt = (t: number) => 1.8 * giveWay(t - CRASH + 6, 34);
/** The little bell between the rows is set swinging by the crash. */
export const bellAt = (t: number) => { const s = t - CRASH; return s < 0 ? 0 : 14 * soften(s, 0, 14) * Math.sin(s * 0.2) * Math.exp(-s / 50); };
