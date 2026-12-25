import { between } from "./clock";
import data from "./waveBreakData.json";

/**
 * A sea wave runs up a beach and breaks over the foot of the object. Nobody drew its shape: water was computed as
 * 9 000 to 40 000 particles that cannot be pressed together (FLIP method, gravity, a sloping bed), started as one steep
 * swell with a trough behind it. On the gentle slope (1 : 11) the crest overtakes its foot, throws a jet that closes
 * round a tube of air, the jet digs in and throws up a second one, the water runs up the sand, stops and pours back.
 * That takes many minutes to compute, so the outlines of all frames are stored: waveBreakData.json. Also stored: 
 * where foam is made (where fast water meets slow) and how it drifts, and how the object floats up on the water.
 * Artboard units, y down; one frame = one frame.
 */
type P2 = [number, number];
const SET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const CODE = new Map([...SET].map((c, i) => [c, i]));
const ORIGIN = { line: [-420, -70], foam: [-420, -120] } as const;
const LINE_STEP = 0.25; // units per count
const FOAM_EVERY = 2; // frames between two stored places of a fleck of foam
export const FRAMES = data.frames.length;
const at = (s: string, i: number) => CODE.get(s[i]) ?? 0;

/** Points of one stored track: the first in full, then steps from each to the next. */
const read = (s: string, from: number, [x0, y0]: readonly [number, number], step: number): P2[] => {
  let [x, y] = [at(s, from) * 64 + at(s, from + 1), at(s, from + 2) * 64 + at(s, from + 3)];
  const out: P2[] = [[x0 + x * step, y0 + y * step]];
  for (let i = from + 4; i + 1 < s.length; i += 2) { x += at(s, i) - 32; y += at(s, i + 1) - 32; out.push([x0 + x * step, y0 + y * step]); }
  return out;
};
const loopsOf = (i: number) => { const s = data.frames[i]; return s ? s.split(" ").map((loop) => read(loop, 0, ORIGIN.line, LINE_STEP)) : []; };
/** Outline `a` a part `k` of the way to outline `b`: every point goes to the nearest place of the other one, in the same order. */
const morph = (a: P2[], b: P2[], k: number): P2[] => {
  const n = b.length;
  const gap = ([x, y]: P2, [u, v]: P2) => (x - u) ** 2 + (y - v) ** 2;
  let j = b.reduce((best, q, i) => (gap(a[0], q) < gap(a[0], b[best]) ? i : best), 0);
  return a.map((p) => {
    let [least, near, hit]: [number, number, P2] = [Infinity, j, p];
    for (let s = j - 4; s <= j + 14; s++) {
      const [q, r] = [b[((s % n) + n) % n], b[(((s + 1) % n) + n) % n]];
      const [dx, dy] = [r[0] - q[0], r[1] - q[1]];
      const f = Math.min(1, Math.max(0, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / (dx * dx + dy * dy || 1)));
      const at: P2 = [q[0] + dx * f, q[1] + dy * f];
      if (gap(p, at) < least) [least, near, hit] = [gap(p, at), s, at];
    }
    j = near;
    return [p[0] + (hit[0] - p[0]) * k, p[1] + (hit[1] - p[1]) * k];
  });
};
const middleOf = (loop: P2[]): P2 => [loop.reduce((s, q) => s + q[0], 0) / loop.length, loop.reduce((s, q) => s + q[1], 0) / loop.length];
/** Outlines of the water in frame t; an outline inside another one is a tube of air. Between two stored frames they are blended. */
export const waterAt = (t: number): P2[][] => {
  const at = Math.min(FRAMES - 1, Math.max(0, t));
  const [i, k] = [Math.floor(at), at % 1];
  const now = loopsOf(i);
  if (k === 0) return now;
  const next = loopsOf(i + 1);
  const free = new Set(next);
  const out: P2[][] = [];
  for (const a of now) {
    const [x, y] = middleOf(a);
    const like = [...free].filter((b) => b.length > a.length * 0.5 && b.length < a.length * 2).map((b) => ({ b, far: Math.hypot(middleOf(b)[0] - x, middleOf(b)[1] - y) })).sort((p, q) => p.far - q.far)[0];
    if (like && like.far < 24) { free.delete(like.b); out.push(morph(a, like.b, k)); } else if (k < 0.5) out.push(a);
  }
  if (k >= 0.5) out.push(...free);
  return out;
};

export type Fleck = { x: number; y: number; vx: number; age: number; id: number; ends: number }; // ends = frames until its track is over
let tracks: { born: number; way: P2[] }[] | null = null;
/** All flecks of foam that float in frame t. */
export const foamAt = (t: number): Fleck[] => {
  tracks ??= data.foam.map((s) => ({ born: at(s, 0) * 64 + at(s, 1), way: read(s, 2, ORIGIN.foam, 1) }));
  const out: Fleck[] = [];
  tracks.forEach(({ born, way }, id) => {
    const age = Math.min(t, FRAMES - 1) - born;
    const k = age / FOAM_EVERY;
    if (age < 0 || k >= way.length - 1) return;
    const i = Math.floor(k);
    const [a, b] = [way[i], way[i + 1]];
    out.push({ x: a[0] + (b[0] - a[0]) * (k - i), y: a[1] + (b[1] - a[1]) * (k - i), vx: (b[0] - a[0]) / FOAM_EVERY, age: t - born, id, ends: t >= FRAMES - 1 ? 99 : (way.length - 1 - k) * FOAM_EVERY });
  });
  return out;
};
/** How far the water lifts the object, and how it tips. */
export const floatAt = (t: number) => { const i = Math.min(FRAMES - 1, Math.max(0, t)); return { lift: between(data.lift, i), tilt: between(data.tilt, i) }; };

/** Height of the sand: under water 1 : 11, level under the object, then a dune. */
export const FOOT = 190;
export const sandAt = (x: number) => (x < 10 ? FOOT + (10 - x) * 0.09 : x < 175 ? FOOT : Math.max(118, FOOT - (x - 175) * 0.2));
