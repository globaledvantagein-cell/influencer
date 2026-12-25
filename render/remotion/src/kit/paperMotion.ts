import { curveAt } from "./physics";

/**
 * An A4 sheet folds itself into a dart and flies. Folding is geometry: every fold cuts the paper along a line and turns
 * one side over it; the program keeps for every piece where it was on the sheet, so print, creases and the two sides of
 * the paper stay true. The flight is the textbook glider (5 g, wings of 247 cm²): lift and drag grow with the square of
 * the speed, height and speed are traded against each other, so it climbs, nearly stops, dives, pulls out and settles to
 * 3.6 m/s and 12 degrees down. Millimetres; x from the middle of the sheet, y from the nose, z up from the paper.
 */
export type P2 = [number, number];
export type V3 = [number, number, number];
type Affine = [number, number, number, number]; // paper -> folded sheet; all folds go through the nose, so no shift
export type Piece = { paper: P2[]; to: Affine; layer: number; wing: -1 | 0 | 1; side: -1 | 1; moved: number }; // moved = the last fold that turned it over
export const SHEET = { w: 210, h: 297 };
export const LAUNCH = 182;
const PULLED = 11; // frames in which the band brings it to its speed
const SLOW = 2.1; // slow motion of the flight
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => jerk((t - a) / (b - a));
const put = (m: Affine, [x, y]: P2): P2 => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];

/** Cuts a piece along a line through the nose with the normal n; `side` = which part to keep. */
const cut = (p: Piece, n: P2, side: number, offset = 0): Piece | null => {
  const out: P2[] = [];
  p.paper.forEach((a, i) => {
    const b = p.paper[(i + 1) % p.paper.length];
    const f = (q: P2) => { const [x, y] = put(p.to, q); return (x * n[0] + y * n[1] - offset) * side; };
    const [ha, hb] = [f(a), f(b)];
    if (ha >= 0) out.push(a);
    if (ha >= 0 !== hb >= 0) { const k = ha / (ha - hb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
  });
  const area = Math.abs(out.reduce((v, a, i) => { const b = out[(i + 1) % out.length]; return v + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
  return area > 1 ? { ...p, paper: out } : null;
};
const some = <T,>(v: (T | null)[]): T[] => v.filter((q): q is T => q !== null);
/** Folds: the direction of the line from the nose, and when it happens. The normal points to the part that moves. */
export type Fold = { dir: P2; n: P2; from: number; to: number };
const fold = (x: number, y: number, side: number, from: number): Fold => { const l = Math.hypot(x, y); return { dir: [(x / l) * side, y / l], n: [(y / l) * side, -x / l], from, to: from + 20 }; };
export const FOLDS: Fold[] = [fold(1, 1, 1, 34), fold(1, 1, -1, 42), fold(105, 253.5, 1, 64), fold(105, 253.5, -1, 72)];
const mirror = (d: P2, m: Affine): Affine => { const [c, s] = [d[0] * d[0] - d[1] * d[1], 2 * d[0] * d[1]]; return [c * m[0] + s * m[2], c * m[1] + s * m[3], s * m[0] - c * m[2], s * m[1] - c * m[3]]; };
export const STEPS = (() => {
  let now: Piece[] = [{ paper: [[-105, 0], [105, 0], [105, 297], [-105, 297]], to: [1, 0, 0, 1], layer: 0, wing: 0, side: 1, moved: -1 }];
  const steps = FOLDS.map((f, i) => {
    const rest = some(now.map((p) => cut(p, f.n, -1)));
    const moving = some(now.map((p) => cut(p, f.n, 1)));
    const top = Math.max(...rest.map((p) => p.layer));
    const high = Math.max(...moving.map((p) => p.layer));
    now = [...rest, ...moving.map((p) => ({ ...p, to: mirror(f.dir, p.to), layer: top + 1 + high - p.layer, moved: i }))];
    return { rest, moving };
  });
  return { steps, flat: now };
})();
/** Half width of the body: 10 mm at the nose, 28 mm at the tail. */
export const keel = (y: number) => 10 + (18 * y) / 297;
/** The folded sheet cut in its four faces: two sides of the body, two wings. */
export const FACES: Piece[] = STEPS.flat.flatMap((p) => ([-1, 1] as const).flatMap((side) => {
  const half = cut(p, [side, 0], 1);
  if (!half) return [];
  const l = Math.hypot(1, 18 / 297);
  const n: P2 = [side / l, -18 / 297 / l];
  const [body, wing] = [cut(half, n, -1, 10 / l), cut(half, n, 1, 10 / l)];
  return some([body && { ...body, wing: 0 as const, side }, wing && { ...wing, wing: side, side }]);
}));
export const areaOf = (p: Piece) => Math.abs(p.paper.reduce((v, a, i) => { const b = p.paper[(i + 1) % p.paper.length]; return v + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
export const place = (p: Piece, q: P2) => put(p.to, q);

/** The first crease down the middle: the right half comes over and goes back. */
export const middleAt = (t: number) => (t < 21 ? part(t, 8, 21) : 1 - part(t, 21, 34)) * 158;
export const foldAt = (i: number, t: number) => part(t, FOLDS[i].from, FOLDS[i].to) * 180;
/** The halves rise like a closing book, then the wings come out to the sides; in the air they bend up with the load. */
export const bookAt = (t: number) => 87 * part(t, 96, 118);
export const wingsAt = (t: number, load: number) => { const open = part(t, 116, 140); return open * (79 - 5 * (load - 1)); };
/** Camera: straight from above for the folding, then from the side. */
export const viewAt = (t: number) => part(t, 98, 152);
/** The rubber band pulls it back, and brings it evenly to the speed with which the flight begins. */
export const pullAt = (t: number) => { const p = Math.min(1, Math.max(0, (t - LAUNCH + PULLED) / PULLED)); return 17 * part(t, 150, LAUNCH - PULLED) * (1 - p * p); };
/** The latch lets go of the tail, 0 to 1. */
export const latchAt = (t: number) => part(t, LAUNCH - PULLED - 10, LAUNCH - PULLED + 4);

/* flight */
export type Air = { x: number; h: number; v: number; path: number };
const [MASS, WING, CL, G] = [0.005, 0.0247, 0.25, 9.81];
const CD = 0.03 + 0.345 * CL * CL;
const flight: Air[] = (() => {
  const out: Air[] = [];
  let [v, c, x, h] = [5.5, 8 * (Math.PI / 180), 0, 1.8];
  const dt = 1 / 30 / SLOW / 40;
  for (let f = 0; f < 400; f++) {
    out.push({ x, h, v, path: c });
    if (h <= 0) break;
    for (let s = 0; s < 40; s++) {
      const q = 0.6125 * v * v * WING;
      const near = 1 + 0.35 * Math.max(0, 1 - h / 0.15); // the air under it carries a little more near the ground
      v += ((-CD * q) / MASS - G * Math.sin(c)) * dt;
      c += ((CL * near * q) / MASS / v - (G * Math.cos(c)) / v) * dt;
      h += v * Math.sin(c) * dt; x += v * Math.cos(c) * dt;
    }
  }
  return out;
})();
export const TOUCH = LAUNCH + flight.length - 1;
const last = flight[flight.length - 1];
const SLIDE = 24; // frames of sliding on the sill
const along = (value: (a: Air) => number, f: number) => curveAt((i) => value(flight[i]), flight.length, f);
export const REST = last.x + 0.62; // here the flower pot stops it
export const airAt = (t: number): Air => {
  const f = t - LAUNCH;
  if (f <= 0) return flight[0];
  if (t < TOUCH) return { x: along((a) => a.x, f), h: Math.max(0, along((a) => a.h, f)), v: along((a) => a.v, f), path: along((a) => a.path, f) };
  const s = t - TOUCH;
  return { x: last.x + 0.62 * (1 - (1 - Math.min(1, s / SLIDE)) ** 2.2), h: 0, v: Math.max(0, last.v * (1 - s / SLIDE)), path: last.path * (1 - part(s, 0, 16)) };
};
/** Nose angle: 9.4 degrees above the path, a little late, with a wobble at the stall; it settles on the sill. */
export const noseAt = (t: number) => { if (t <= LAUNCH) return 8; const a = airAt(Math.max(LAUNCH, t - 3)); const stall = t - LAUNCH - 38; const land = Math.max(0, t - TOUCH); const free = (a.path * 180) / Math.PI + 9.4 * part(t, LAUNCH, LAUNCH + 16) + (stall > 0 ? 3 * part(stall, 0, 12) * Math.sin((stall / 24) * Math.PI * 2) * Math.exp(-stall / 18) : 0); return free * (1 - part(land, 0, 18)); };
/** One wing drops when it is slowest, and comes up again. */
export const bankAt = (t: number) => { const s = t - LAUNCH - 28; return s < 0 ? 0 : 19 * Math.sin(Math.min(1, s / 44) * Math.PI) ** 2 + 4 * Math.sin(s * 0.09) * part(s, 0, 40) * (1 - part(t, TOUCH - 10, TOUCH + 14)); };
export const loadAt = (t: number) => { const a = airAt(t); return 1 + (Math.min(2.4, (CL * 0.6125 * a.v * a.v * WING) / (MASS * G)) - 1) * part(t, LAUNCH - 6, LAUNCH + 10) * (1 - part(t, TOUCH - 6, TOUCH + 12)); };
