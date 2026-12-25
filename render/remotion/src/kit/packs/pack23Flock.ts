import { range } from "../vfxTools";
import { between01 } from "./pack23Stage";
import { soft } from "./softMotion";

/**
 * A flock of job cards, computed like starlings: every card looks at its seven nearest neighbours whatever the distance (Ballerini et al.,
 * 2008), flies the same way, stays near and keeps clear of them. Then the object draws one after the other into a ring.
 * Space in units of the object's board: x right, y down, z towards us.
 */
export const COUNT = 288;
export const RING = { x: 100, y: 116, tilt: 0.3, speed: 0.0085, rows: [{ r: 116, n: 84 }, { r: 132, n: 96 }, { r: 148, n: 108 }] };
const EYE = { x: 100, y: 95, z: 520 };
export const project = (x: number, y: number, z: number) => { const k = EYE.z / (EYE.z - Math.min(300, z)); return { x: EYE.x + (x - EYE.x) * k, y: EYE.y + (y - EYE.y) * k, k }; };
export const slotOf = (i: number) => { let at = i; for (const [row, { r, n }] of RING.rows.entries()) { if (at < n) return { row, r, angle: (at / n) * Math.PI * 2 + row * 0.02 }; at -= n; } return { row: 0, r: 0, angle: 0 }; };
export const ringAngle = (t: number) => { const a = Math.max(0, t); return a * RING.speed + 0.75 * (1 - Math.exp(-a / 46)) * 2; };

const LAST = 116;
const EVERY = 2;
type Flock = { places: Float32Array[]; caught: Float32Array; behind: Float32Array; flip: Float32Array };
const cache = new Map<number, Flock>();
/** `half` = half the width of the page: the two swarms start just outside. */
export const flockOf = (half: number): Flock => {
  const key = Math.round(half / 12);
  const known = cache.get(key);
  if (known) return known;
  const edge = key * 12;
  const pace = 3.7 + edge / 180;
  const p = new Float32Array(COUNT * 3);
  const v = new Float32Array(COUNT * 3);
  range(COUNT).forEach((i) => {
    const side = i % 2 ? 1 : -1;
    const [a, r] = [between01(i, "fa", 0, 6.283), Math.sqrt(between01(i, "fr"))];
    p.set([100 + side * (edge + 96 + Math.cos(a) * r * 116), (side > 0 ? 46 : 112) + Math.sin(a) * r * 50 - Math.cos(a) * r * 26, -50 + between01(i, "fz", -110, 120)], i * 3);
    v.set([-side * pace, side * 0.4, between01(i, "vz", -0.4, 0.4)], i * 3);
  });
  const places = [p.slice()];
  const near = new Int32Array(7);
  const far = new Float32Array(7);
  for (let t = 1; t <= LAST; t++) {
    const next = v.slice();
    const goal = [100 + 105 * Math.sin(t * 0.06), 78 + 34 * Math.sin(t * 0.085 + 1), 30 * Math.sin(t * 0.05)];
    for (let i = 0; i < COUNT; i++) {
      far.fill(1e9); near.fill(-1);
      const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
      for (let j = 0; j < COUNT; j++) {
        if (j === i) continue;
        const d = (p[j * 3] - x) ** 2 + (p[j * 3 + 1] - y) ** 2 + (p[j * 3 + 2] - z) ** 2;
        if (d >= far[6]) continue;
        let k = 6;
        while (k > 0 && far[k - 1] > d) { far[k] = far[k - 1]; near[k] = near[k - 1]; k--; }
        far[k] = d; near[k] = j;
      }
      const force = [0, 0, 0];
      const [middle, way] = [[0, 0, 0], [0, 0, 0]];
      near.forEach((j, k) => { const d = Math.sqrt(far[k]) + 0.01; for (let c = 0; c < 3; c++) { middle[c] += p[j * 3 + c] / 7; way[c] += v[j * 3 + c] / 7; if (d < 22) force[c] -= ((p[j * 3 + c] - p[i * 3 + c]) / d) * (1 - d / 22) * 0.36; } });
      for (let c = 0; c < 3; c++) force[c] += (middle[c] - p[i * 3 + c]) * 0.006 + (way[c] - v[i * 3 + c]) * 0.13 + (goal[c] - p[i * 3 + c]) * 0.0021;
      // the flock stays between the brand mark and the words
      if (y > 150) force[1] -= (y - 150) * 0.02;
      if (y < 34) force[1] += (34 - y) * 0.035;
      const now = [0, 1, 2].map((c) => v[i * 3 + c] + force[c]);
      const speed = Math.hypot(...now);
      const want = pace * (0.86 + 0.14 * Math.sin(i + t * 0.05));
      for (let c = 0; c < 3; c++) next[i * 3 + c] = now[c] * (1 + 0.12 * (want / speed - 1));
    }
    v.set(next);
    for (let c = 0; c < p.length; c++) p[c] += v[c];
    if (t % EVERY === 0) places.push(p.slice());
  }
  // the nearest are caught first
  const caught = Float32Array.from(range(COUNT).map((i) => 36 + between01(i, "catch", 0, 30) + Math.min(12, Math.abs(places[18][i * 3] - 100) * 0.05)));
  const flock: Flock = { places, caught, behind: new Float32Array(COUNT), flip: new Float32Array(COUNT) };
  range(COUNT).forEach((i) => {
    const [a, b] = [readAt(flock, i, caught[i]), readAt(flock, i, caught[i] + 1.5)];
    let behind = Math.atan2(a[2], a[0] - RING.x) - slotOf(i).angle - ringAngle(caught[i]);
    behind -= Math.ceil(behind / (Math.PI * 2)) * Math.PI * 2;
    if (behind < -5.2) behind += Math.PI * 2;
    flock.behind[i] = behind;
    const from = slotOf(i).angle + ringAngle(caught[i]) + behind;
    flock.flip[i] = (b[0] - a[0]) * -Math.sin(from) + (b[2] - a[2]) * Math.cos(from) < 0 ? -1 : 1;
  });
  cache.set(key, flock);
  return flock;
};
const readAt = ({ places }: Flock, i: number, t: number) => {
  const at = Math.min(places.length - 1.001, Math.max(0, t / EVERY));
  const [n, k] = [Math.floor(at), at % 1];
  // Catmull-Rom through the stored steps: no corner at any of them
  const g = (m: number, c: number) => places[Math.min(places.length - 1, Math.max(0, m))][i * 3 + c];
  return [0, 1, 2].map((c) => { const [a, b, d, e] = [g(n - 1, c), g(n, c), g(n + 1, c), g(n + 2, c)]; return b + 0.5 * k * (d - a + k * (2 * a - 5 * b + 4 * d - e + k * (3 * (b - d) + e - a))); });
};
const CATCH = 46;
export type Card = { i: number; x: number; y: number; z: number; right: [number, number, number]; up: [number, number, number]; caught: number };
const unit = (v: number[]): [number, number, number] => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** `top` = the highest place a card may fly to: it is held back softly, so the brand mark stays free. */
export const cardAt = (flock: Flock, i: number, t: number, top = -20): Card => { const card = flyingAt(flock, i, t); const over = top + 34 - card.y; return over > 0 ? { ...card, y: top + 34 * Math.exp(-over / 34) } : card; };
const flyingAt = (flock: Flock, i: number, t: number): Card => {
  const { row, r, angle } = slotOf(i);
  const from = flock.caught[i];
  const ring = angle + ringAngle(t);
  const wave = Math.sin(ring * 3 - t * 0.035) * 1.6;
  const home = { x: RING.x + Math.cos(ring) * r, z: Math.sin(ring) * r, y: RING.y + Math.sin(ring) * r * RING.tilt - row * 0.5 + wave };
  const flip = flock.flip[i];
  const tangent = unit([-Math.sin(ring) * flip, Math.cos(ring) * RING.tilt * flip, Math.cos(ring) * flip]);
  if (t >= from + CATCH) return { i, ...home, right: tangent, up: [0, -1, 0], caught: 1 };
  const free = readAt(flock, i, t);
  const ahead = readAt(flock, i, t + 1.5);
  const fly = unit([ahead[0] - free[0], ahead[1] - free[1], ahead[2] - free[2]]);
  const roll = Math.sin(t * 0.09 + i * 1.7) * 0.8 + 0.3;
  const wing = unit([fly[1] * Math.cos(roll), -Math.cos(roll) * Math.abs(fly[0]) - 0.3, Math.sin(roll)]);
  if (t <= from) return { i, x: free[0], y: free[1], z: free[2], right: fly, up: wing, caught: 0 };
  // in round co-ordinates: it swings in with the turning of the ring, never against it
  const start = readAt(flock, i, from);
  const [x0, z0] = [start[0] - RING.x, start[2]];
  const behind = flock.behind[i];
  const p = soft(t, from, from + CATCH);
  const a = ring + behind * (1 - p);
  const radius = r + (Math.hypot(x0, z0) - r) * (1 - p);
  const swung = [RING.x + Math.cos(a) * radius, (home.y - Math.sin(ring) * r * RING.tilt) + Math.sin(a) * radius * RING.tilt * p + (start[1] - home.y + Math.sin(ring) * r * RING.tilt) * (1 - p), Math.sin(a) * radius];
  const hand = soft(t, from, from + 18);
  const mixed = swung.map((v, c) => free[c] + (v - free[c]) * hand);
  const near = unit([-Math.sin(a), Math.cos(a) * RING.tilt * p, Math.cos(a)]);
  return { i, x: mixed[0], y: mixed[1], z: mixed[2], right: unit(near.map((v, c) => v * p * flip + fly[c] * (1 - p))), up: unit([wing[0] * (1 - p), wing[1] * (1 - p) - p, wing[2] * (1 - p)]), caught: p };
};
