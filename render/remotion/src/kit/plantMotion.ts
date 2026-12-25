/**
 * A sunflower from seed to flower: 75 days in 340 frames. 65 units = 1 metre when it is grown; at the beginning the
 * camera is four times closer, so that the seed can be seen. What it does is botany, not taste:
 *  - the root comes first and turns down; the shoot comes up as a hook and pulls the seed leaves out backwards;
 *  - the stem grows only near its top (logistic curve), older marks on it stay where they are;
 *  - three crosswise pairs of leaves, then one leaf every 137.5 degrees;
 *  - the head follows the sun twice while it grows and stays facing the morning side;
 *  - floret n of the disc sits at n x 137.508 degrees and distance c x sqrt(n); the disc opens from the outside in.
 */
export const GROWN = 360;
export const SOIL = 150;
export const NODES = 16;
const RAD = Math.PI / 180;
export const GOLDEN = 137.508;
type P2 = [number, number];
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const soft = (t: number, a: number, b: number) => { const c = Math.min(1, Math.max(0, (t - a) / (b - a))); return c * c * (3 - 2 * c); };
export const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 5.3) * 43758.5453; return v - Math.floor(v); };

/** Camera: how much bigger than in the end everything looks. */
export const zoomAt = (t: number) => mix(4.2, 1, jerk((t - 62) / 128));
export const heightAt = (t: number) => (t < 50 ? 0 : (104 / (1 + Math.exp(-0.034 * (t - 165)))) * soft(t, 46, 70));
export const SEED = 4.4; // depth of the seed

/* stem: a chain of short pieces whose direction is known, 0 = straight up, positive = to the right */
const hookAt = (t: number) => 178 * (1 - jerk((t - 64) / 22)) * RAD;
/** Where the sun stands: 1 = morning side (right), -1 = evening side. Two slow days, then it stays. */
export const sunAt = (t: number) => (t < 200 || t > 268 ? 1 : Math.cos(((t - 200) / 34) * Math.PI * 2));
/** The young head follows it, with a little delay, and stays on the morning side when the stem stops growing. */
export const swingAt = (t: number) => (t < 204 ? 20 * soft(t, 172, 200) : t < 272 ? 5 + 15 * sunAt(t - 4) : 20 - 11 * soft(t, 272, 300));
const breeze = (t: number) => 0.6 * Math.sin((t / 90) * Math.PI * 2) + 0.35 * Math.sin((t / 37) * Math.PI * 2 + 1);
const LANDS = 322;
const LEAVES = 344;
/** The bee lands and leaves again: the stem dips a little under it. */
export const dipAt = (t: number) => { return 1.6 * (jerk((t - LANDS) / 24) - jerk((t - LEAVES + 4) / 28)); };
export type Stem = { points: P2[]; angle: number[]; length: number };
const PIECES = 60;
/** The stem from the seed to the tip, in units of the grown plant, x from the middle, y up from the soil. */
export const stemAt = (t: number): Stem => {
  const height = heightAt(t);
  const push = jerk((t - 38) / 14); // the hook works its way up to the soil
  const hook = Math.min(3.2, 1.6 + height * 0.16) * soft(t, 34, 44);
  const length = Math.max(0.01, SEED * push + height + hook * (t < 86 ? 1 : 1));
  const points: P2[] = [[0, -SEED]];
  const angle: number[] = [];
  const bend = hookAt(t);
  const lean = (swingAt(t) + dipAt(t) * 1.4) * RAD;
  const wander = 2.2 * Math.sin((t / 48) * Math.PI * 2) * soft(t, 88, 110) * (1 - soft(t, 170, 205)); // the searching tip
  for (let i = 0; i < PIECES; i++) {
    const s = (i + 0.5) / PIECES;
    const left = (1 - s) * length;
    let a = 0.022 * Math.sin(s * 9) + breeze(t) * 0.02 * s * s * soft(t, 90, 150);
    if (left < hook * 1.35) a += bend * jerk(1 - left / (hook * 1.35)); // the hook sits in the top piece
    a += lean * jerk((s - 0.62) / 0.38);
    a += (wander / Math.max(6, length)) * s * 1.6;
    angle.push(a);
    const [x, y] = points[i];
    points.push([x + Math.sin(a) * (length / PIECES), y + Math.cos(a) * (length / PIECES)]);
  }
  return { points, angle, length };
};
/** Point and direction of the stem at a height above the soil, measured along it. */
export const onStem = (stem: Stem, along: number) => { const f = Math.min(PIECES - 0.001, Math.max(0, ((along + SEED) / stem.length) * PIECES)); const i = Math.floor(f); const [a, b] = [stem.points[i], stem.points[i + 1]]; return { x: mix(a[0], b[0], f - i), y: mix(a[1], b[1], f - i), angle: stem.angle[i] }; };

/* nodes: every internode has its own logistic growth; together they are as long as the stem */
const bornAt = (i: number) => 84 + 7.4 * i;
const PART = Array.from({ length: NODES + 1 }, (_, i) => (i === 0 ? 7 : 4.4 + 5.4 * Math.sin((Math.PI * (i + 0.6)) / (NODES + 1))));
export const nodesAt = (t: number): number[] => {
  const parts = PART.map((l, i) => (i === 0 ? l * 1.1 : l / (1 + Math.exp(-0.09 * (t - bornAt(i - 1) - 28)))));
  const sum = parts.reduce((a, b) => a + b, 0);
  const scale = heightAt(t) / sum;
  let at = 0;
  return parts.slice(0, NODES).map((l) => (at += l * scale));
};
export type LeafPose = { i: number; along: number; side: number; front: number; size: number; rise: number; open: number; age: number };
export const leavesAt = (t: number): LeafPose[] => {
  const nodes = nodesAt(t);
  const out: LeafPose[] = [];
  const add = (i: number, node: number, around: number) => {
    const born = bornAt(node) - 4;
    const age = t - born;
    if (age <= 0) return;
    const full = 14 + 20 * Math.sin((Math.PI * (node + 1.4)) / (NODES + 2.5));
    const size = full * (1 - Math.exp(-((age / 30) ** 2)));
    const rise = mix(8, 57, jerk(age / 34)) + 14 * soft(age, 60, 150) + breeze(t + i * 11) * 1.6 + dipAt(t) * 0.8;
    out.push({ i, along: nodes[node], side: Math.cos(around * RAD), front: Math.sin(around * RAD), size, rise, open: jerk((age - 6) / 26), age });
  };
  let n = 0;
  for (let k = 0; k < 3; k++) for (const half of [0, 180]) add(n++, k, half + (k % 2 ? 68 : 12));
  for (let k = 3; k < NODES; k++) add(n++, k, 12 + (k - 2) * GOLDEN);
  return out;
};

/* roots: screen length grows quickly and then stays inside the picture while the camera pulls back */
export const rootAt = (t: number) => (t < 24 ? 0 : (35 * (1 - Math.exp(-(t - 24) / 46)) * soft(t, 24, 44)) / zoomAt(t));
export const rootX = (d: number) => 0.55 * Math.sin(d * 0.9) + 0.9 * Math.sin(d * 0.23 + 1) - 0.76;
export const sideRoots = Array.from({ length: 22 }, (_, i) => ({ depth: 0.8 + i * 0.32 + 0.035 * i * i, side: i % 2 ? 1 : -1, slope: mix(8, 34, rnd(i, 1)) * RAD, reach: mix(13, 27, rnd(i, 2)) }));

/* flower */
export const FLORETS = 400;
export const DISC = 13.4;
export const disc = Array.from({ length: FLORETS }, (_, n) => { const r = DISC * Math.sqrt((n + 0.6) / FLORETS); const a = (n * GOLDEN) * RAD; return { x: Math.cos(a) * r, y: Math.sin(a) * r, r: r / DISC }; });
/** Inside this distance the florets are still closed. */
export const frontAt = (t: number) => 1.12 - 0.72 * soft(t, 288, 350);
export const budAt = (t: number) => soft(t, 178, 262);
export const PETALS = 34;
export const petals = Array.from({ length: PETALS }, (_, i) => { const isOuter = i < 17; const step = (i % 17) + (isOuter ? 0 : 0.5); return { angle: (step / 17) * 360 + (rnd(i, 3) - 0.5) * 7, isOuter, long: mix(18, 22, rnd(i, 4)) * (isOuter ? 1 : 0.9), start: (isOuter ? 283 : 291) + ((i * 0.618) % 1) * 24, bend: (rnd(i, 5) - 0.5) * 8 }; });
/** 0 = folded over the disc like a fist, 1 = open. */
export const petalAt = (t: number, start: number) => jerk((t - start) / 38);

/** The bee: in from the right, lands on the open ring, walks along it, off again. */
export const beeAt = (t: number) => {
  const [from, to] = [LANDS - 34, LEAVES + 36];
  if (t < from || t > to) return null;
  const fly = 1 - soft(t, LANDS - 8, LANDS + 4) + soft(t, LEAVES - 6, LEAVES + 4);
  const seen = soft(t, from, from + 12) * (1 - soft(t, to - 16, to));
  const walk = (a: number): P2 => [Math.cos(a) * 11, Math.sin(a) * 11];
  if (t < LANDS) { const k = (t - from) / 34; const e = jerk(k); const [x, y] = walk(-0.5); return { x: mix(84, x, e), y: mix(-24, y, e) - 9 * Math.sin(k * Math.PI) ** 2, fly, seen, turn: mix(-20, -0.5 / RAD + 90, jerk((k - 0.5) / 0.5)) }; }
  if (t <= LEAVES) { const a = -0.5 + 1.5 * jerk((t - LANDS - 2) / 20); const [x, y] = walk(a); return { x, y, fly, seen, turn: (a / RAD) + 90 }; }
  const k = (t - LEAVES) / 36; const [x, y] = walk(1);
  return { x: x - 105 * k * k, y: y - 60 * k * k, fly, seen, turn: mix(1 / RAD + 90, 200, jerk(k * 1.8)) };
};
