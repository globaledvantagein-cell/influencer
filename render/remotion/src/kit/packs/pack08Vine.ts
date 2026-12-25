import { mix, pick, ramp, range } from "../vfxTools";
import type { Dot } from "./pack08Lily";
import { soft } from "./softMotion";

/**
 * Two shoots of a morning glory climb round the object.
 *  - A twiner has no hooks: its tip circles while it grows and lays itself round what it meets. Nearly all twiners turn the
 *    same way, as a right-handed screw: in front of the support they rise from the lower left to the upper right.
 *  - Only the last piece of a shoot grows, so the tip moves at an even speed (slower at the start and the end), and what lies
 *    behind it no longer moves but gets thicker, as the root of its age.
 *  - One leaf at every knot, left and right in turn. A leaf unfolds by a logistic curve in about 40 frames, folded along its
 *    middle and close to the stem first.
 *  - A bud is rolled up like an umbrella; it opens by untwisting.
 * Lengths in units of the object's board, time in frames.
 */
export const SPROUT = 40; // the moment in which the shoots come out of the soil
const GROWS = 126;
const STEP = 3;
/** One sample of a shoot: place, whether it is in front of the object, and how much of a leaf has room there. */
export type Knot = { x: number; y: number; isFront: boolean; leaf: number };
export type Layout = { isShort: boolean; soil: number; wordsTop: number; wordsEnd: number; k: number; edge: number; pots: number[] };

/** A smooth line through points (Catmull-Rom). */
const smooth = (points: Dot[]): Dot[] => points.slice(0, -1).flatMap((b, i) => {
  const [a, c, d] = [points[Math.max(0, i - 1)], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
  return range(24).map((q): Dot => { const s = q / 24; const at = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * s + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * s * s + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * s ** 3); return [at(0), at(1)]; });
});
const evenly = (path: Knot[]): Knot[] => {
  const out = [path[0]];
  let left = STEP;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    let at = left;
    for (; at <= long; at += STEP) out.push({ ...b, x: mix(a.x, b.x, at / long), y: mix(a.y, b.y, at / long) });
    left = at - long;
  }
  return out;
};
const SCREW = { turns: 1.16, high: 170, wide: 97, foot: 187 };
/** The way round the object, wound on the object's own board; the left shoot (`way` -1) starts in front, the right one behind it, half a turn apart. */
const screwOf = (way: number): Knot[] => range(90).map((i) => {
  const s = i / 89;
  const turn = (way < 0 ? -0.5 : 0.5) * Math.PI + s * SCREW.turns * Math.PI * 2;
  const wide = SCREW.wide * (1 - 0.16 * s);
  const near = Math.cos(turn);
  return { x: 100 + Math.sin(turn) * wide, y: SCREW.foot - SCREW.high * s + near * 9, isFront: near > 0, leaf: near > 0 ? 0.2 + 0.62 * Math.abs(Math.sin(turn)) ** 3 : 0.9 };
});
/** The cane in each pot of a wide picture and the cord from its top to the object, with the sag of a hanging line. */
export const CANE = { top: 62, lean: 6 };
export const cordAt = (pot: number, way: number, s: number): Dot => [mix(pot + way * CANE.lean, 100 + way * 74, s), mix(CANE.top, 172, s) + 4 * 13 * s * (1 - s)];
/** The way from the pot to the object, on the page round the words. */
const climbOf = (way: number, { isShort, soil, wordsTop, wordsEnd, k, edge, pots }: Layout): Knot[] => {
  const pot = pots[way < 0 ? 0 : pots.length - 1];
  const free = (points: Dot[], leaf: number) => points.map(([x, y]): Knot => ({ x, y, isFront: false, leaf }));
  if (!isShort) {
    const cane = range(40).map((i): Dot => { const s = i / 39; return [pot + way * CANE.lean * s + 5.5 * Math.sin(s * 17) * Math.min(1, s * 6), mix(soil, CANE.top + 6, s)]; });
    const cord = range(60).map((i): Dot => { const s = i / 59; const [x, y] = cordAt(pot, way, s * 0.9); return [x, y + 5 * Math.sin(s * 21)]; });
    return evenly([...free(cane, 0.9), ...free(cord, 0.86), { x: 100 + way * SCREW.wide, y: SCREW.foot, isFront: false, leaf: 0.9 }]);
  }
  const side = 100 + way * edge;
  const gap = soil - wordsEnd;
  const low = smooth([[pot + way * 8 * k, soil], [pot + way * 13 * k, soil - gap * 0.4], [mix(pot, side, 0.36), soil - gap * 0.62], [mix(pot, side, 0.64), soil - gap * 0.3], [mix(pot, side, 0.88), soil - gap * 0.24], [side, soil - gap * 0.66], [side + 2, wordsEnd - 16], [side - 2, (wordsTop + wordsEnd) / 2], [side + 1, wordsTop + 6], [mix(side, 100 + way * SCREW.wide, 0.4), 196], [100 + way * SCREW.wide, SCREW.foot]]);
  return evenly([...free(low, 1).map((q) => (q.y < wordsEnd + 6 && q.y > wordsTop - 4 ? { ...q, leaf: 0.6 } : q))]);
};

export type Leaf = { x: number; y: number; angle: number; size: number; open: number; side: number; isFront: boolean; i: number };
/** One part of a shoot; `from` and `to` = which part of the whole growth it is, 0 to 1. */
export type Shoot = { path: Knot[]; way: number; from: number; to: number };
/** How much of the growth is over when the shoots reach the object (their share of the length). */
const ARRIVES = { short: 0.475, long: 0.57 };
const made = new Map<string, Shoot[]>();
const once = (key: string, build: () => Shoot[]) => { const known = made.get(key) ?? build(); made.set(key, known); return known; };
export const climbsOf = (layout: Layout) => once(JSON.stringify(layout), () => [-1, 1].map((way) => ({ way, path: climbOf(way, layout), from: 0, to: ARRIVES[layout.isShort ? "short" : "long"] })));
export const screwsOf = (isShort: boolean) => once(`screw-${isShort}`, () => [-1, 1].map((way) => ({ way, path: evenly(screwOf(way)), from: ARRIVES[isShort ? "short" : "long"], to: 1 })));
/** How far a shoot has grown, 0 to 1: it speeds up over the first fifth and slows down over the last quarter. */
export const grownAt = (t: number) => {
  const s = Math.min(1, Math.max(0, (t - SPROUT) / GROWS));
  const [up, down] = [0.2, 0.25];
  const top = 1 / (1 - up / 2 - down / 2);
  return s < up ? (top * s * s) / (2 * up) : s < 1 - down ? top * (s - up / 2) : 1 - (top * (1 - s) ** 2) / (2 * down);
};
/** The frame in which the tip passes a place (0 to 1) of the shoot. */
export const passedAt = (place: number) => { let [low, high] = [SPROUT, SPROUT + GROWS]; for (let i = 0; i < 12; i++) { const mid = (low + high) / 2; if (grownAt(mid) < place) low = mid; else high = mid; } return high; };

const placeOf = ({ path, from, to }: Shoot, i: number) => mix(from, to, i / (path.length - 1));
/** The shoot as it is now: its last piece circles (seen from the side: it swings), the rest lies still. */
export const stemAt = (shoot: Shoot, t: number) => {
  const { path, way, from, to } = shoot;
  const grown = grownAt(t);
  if (grown <= from) return [];
  const last = Math.min(1, (grown - from) / (to - from)) * (path.length - 1);
  const stops = 0.35 + 0.65 * (1 - ramp(t, SPROUT + GROWS, SPROUT + GROWS + 50));
  // up to the last whole sample and the piece that is growing now
  const whole = Math.floor(last);
  const samples = range(whole + 1).concat(last > whole ? [last] : []);
  return samples.map((i) => {
    const [n, k] = [Math.floor(i), i % 1];
    const [here, after] = [path[n], path[Math.min(path.length - 1, n + 1)]];
    const q = k > 0 ? { ...after, x: mix(here.x, after.x, k), y: mix(here.y, after.y, k) } : here;
    const free = Math.exp(-(last - i) / 5);
    const way0 = (m: number) => { const [next, before] = [path[Math.min(path.length - 1, m + 1)], path[Math.max(0, m - 1)]]; return Math.atan2(next.y - before.y, next.x - before.x); };
    const turn = k > 0 ? way0(n + 1) - way0(n) : 0;
    const angle = way0(n) + (turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2) * k;
    const swing = 8 * stops * free * Math.sin(t * 0.11 + way);
    return { ...q, x: q.x - Math.sin(angle) * swing, y: q.y + Math.cos(angle) * swing, angle, half: 0.3 + 0.5 * Math.min(1, (last - i) / 4) + 1.9 * Math.sqrt(Math.max(0, grown - placeOf(shoot, i))) };
  });
};
const EVERY = 8; // samples from knot to knot
/** The leaves of a shoot with their unfolding; `size` 1 = 27 units long. */
export const leavesAt = (shoot: Shoot, t: number): Leaf[] => {
  const { path, way, to } = shoot;
  const stem = stemAt(shoot, t);
  if (!stem.length) return [];
  const tip = stem[stem.length - 1];
  const isGrowing = to === 1 || grownAt(t) < to;
  // the youngest pair of leaves is still folded round the growing point
  const young = (isGrowing ? [-1, 1] : []).map((side): Leaf => ({ ...tip, angle: tip.angle + side * 0.35, size: 0.34 * soft(t, SPROUT, SPROUT + 24), open: 0.45, side, i: side + 1 }));
  return young.concat(range(Math.floor(path.length / EVERY)).flatMap((n) => {
    const i = 5 + n * EVERY;
    const q = stem[i];
    if (!q) return [];
    const age = t - passedAt(placeOf(shoot, i));
    const open = soft(age, 0, 52);
    if (open <= 0.001) return [];
    const side = n % 2 ? 1 : -1;
    const seed = n + (way > 0 ? 500 : 0);
    const last = to === 1 ? mix(0.4, 1, Math.min(1, (path.length - i) / 45)) : 1;
    const wind = Math.sin(t / 17 + q.x / 40 + q.y / 60) * 0.06 + Math.sin(t / 12 + seed) * 0.02;
    const spread = mix(0.25, mix(0.85, 1.25, pick(seed, "leaf-turn")), open);
    // it turns towards the light, up
    const turned = q.angle + side * spread;
    const angle = turned + 0.35 * open * Math.sin(-Math.PI / 2 - turned) + wind;
    return [{ x: q.x, y: q.y, angle, size: q.leaf * last * mix(0.82, 1.12, pick(seed, "leaf-size")) * open, open, side, isFront: q.isFront, i: n }];
  }));
};
/** Flowers: on which shoot, where along its whole length (0 to 1), size, which colour, which side of the stem. */
export const FLOWERS = {
  short: [[0, 0.155, 1.15, 0, -1], [1, 0.12, 1.05, 1, 1], [1, 0.225, 1.15, 0, -1], [0, 0.27, 0.95, 1, 1], [0, 0.485, 1, 0, -1], [1, 0.5, 1.02, 1, 1], [0, 0.735, 1.05, 1, 1], [1, 0.76, 0.98, 0, -1], [0, 0.955, 0.85, 0, -1], [1, 0.965, 0.85, 1, 1]],
  long: [[0, 0.13, 1, 0, 1], [1, 0.11, 1, 1, -1], [0, 0.265, 1.2, 1, 1], [1, 0.255, 1.2, 0, -1], [0, 0.4, 1.05, 0, -1], [1, 0.41, 1.05, 1, 1], [0, 0.545, 1, 1, -1], [1, 0.55, 1, 0, 1], [0, 0.79, 1, 0, 1], [1, 0.8, 0.95, 1, -1]],
} as const;

/** The can: stands, is lifted and tipped, pours, is put down again. Between `from` and `to` the water is on; `up` 0 to 1. */
export const POUR = { from: 27, to: 58 };
export const canAt = (t: number) => ({ up: soft(t, 2, 30) - soft(t, POUR.to + 2, POUR.to + 40), tilt: soft(t, 10, 36) - soft(t, POUR.to - 6, POUR.to + 26) });
/** The ladybird walks up the right shoot and rests now and then; samples from the foot. */
export const beetleAt = (t: number) => {
  const age = t - 74;
  if (age < 0) return null;
  const round = Math.floor(age / 70);
  return { at: 6 + round * 15 + 15 * soft(age, round * 70, round * 70 + 56), walks: Math.sin(Math.PI * Math.min(1, (age - round * 70) / 56)) ** 2, seen: soft(age, 0, 20) };
};
