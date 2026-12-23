import { mix, pick, range } from "../vfxTools";

/**
 * A water lily that opens. Every petal is a bent sheet in space, seen from a little above.
 *  - A petal is hinged at its foot. Its middle line leaves the foot at one angle to the axis and ends at another; the angle
 *    changes evenly along it (an even bend). Closed: 100 degrees out at the foot, 75 degrees in at the tip, so the petals
 *    meet over the object like a dome. Open: they lean out, in front lower than behind, so the object stays free.
 *  - A flower opens because the inner side of the petal's foot grows faster than the outer side: outermost first, one petal
 *    after the other in the order of the golden angle (137.5 degrees), the green sepals before all petals.
 *  - The hinge is elastic: each petal swings into its place as a damped spring (damping ratio 0.62: 8 % too far, once).
 * Lengths in units of the object's board, angles in radians, time in frames.
 */
export type Dot = [number, number];
const RAD = Math.PI / 180;
export const EYE = { down: Math.sin(20 * RAD), up: Math.cos(20 * RAD) }; // the eye looks 20 degrees down
const STEPS = 14;
/** Places along a petal, closer together towards the round tip. */
const along = (i: number) => 1 - (1 - i / STEPS) ** 1.6;

/** 0 to 1 with one small overshoot. */
export const springTo = (age: number, speed: number, damping = 0.62) => {
  if (age <= 0) return 0;
  const free = speed * Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * speed * age) * (Math.cos(free * age) + ((damping * speed) / free) * Math.sin(free * age));
};

export type Sheet = { turn: number; long: number; wide: number; foot: number; tip: number; cup: number; from: number };
type Point3 = [number, number, number]; // right, towards the eye, up
const seen = ([x, y, z]: Point3): Dot => [x, y * EYE.down - z * EYE.up];
/** Half the width of a petal along its length: a narrow foot, widest a little past the middle, a rounded point. */
const widthAt = (s: number) => 1.52 * (s + 0.1) ** 0.62 * (1 - s) ** 0.5;

/** The middle line of a sheet: distance from the axis and height. */
const middleLine = ({ long, foot, tip, from }: Sheet) => {
  const line: Dot[] = [[from, 0]];
  for (let i = 1; i <= STEPS; i++) {
    const angle = mix(foot, tip, (along(i) + along(i - 1)) / 2);
    const step = long * (along(i) - along(i - 1));
    line.push([line[i - 1][0] + Math.sin(angle) * step, line[i - 1][1] + Math.cos(angle) * step]);
  }
  return line;
};
/** A petal as drawn: its parts that show the inner or the outer face, their shaded halves, its veins and its lit edge. */
export const petalOf = (sheet: Sheet) => {
  const { turn, wide, foot, tip, cup } = sheet;
  const [out, across]: Dot[] = [[Math.sin(turn), Math.cos(turn)], [Math.cos(turn), -Math.sin(turn)]];
  // across the petal: a shallow trough, its rims lie towards the inner side
  const rows = middleLine(sheet).map(([r, z], i) => {
    const angle = mix(foot, tip, along(i));
    const half = wide * widthAt(along(i));
    return (u: number): Dot => {
      const side = u * half * Math.cos(cup * u);
      const lift = Math.abs(u) * half * Math.sin(cup * Math.abs(u));
      const radius = r - Math.cos(angle) * lift;
      return seen([out[0] * radius + across[0] * side, out[1] * radius + across[1] * side, z + Math.sin(angle) * lift]);
    };
  });
  const [left, right, middle] = [-1, 1, 0].map((u) => rows.map((row) => row(u)));
  // each half of the trough is a strip of its own; which face it shows: by the way round its corners run on the picture
  const isLeftFar = Math.sin(turn) > 0;
  const halves = [[left, middle, isLeftFar ? 0 : 1], [middle, right, isLeftFar ? 1 : 0]] as const;
  const parts = halves.flatMap(([a, b, order]) => {
    const faces = range(STEPS).map((i) => {
      const end: Dot = [(a[i + 1][0] + b[i + 1][0]) / 2, (a[i + 1][1] + b[i + 1][1]) / 2];
      return (b[i][0] - a[i][0]) * (end[1] - a[i][1]) - (b[i][1] - a[i][1]) * (end[0] - a[i][0]) > 0;
    });
    const isDark = a[6][0] + b[6][0] > left[6][0] + right[6][0];
    const strips: { isInner: boolean; isDark: boolean; order: number; d: Dot[] }[] = [];
    for (let [i, begin] = [1, 0]; i <= STEPS; i++) {
      if (i < STEPS && faces[i] === faces[begin]) continue;
      strips.push({ isInner: faces[begin], isDark, order, d: [...a.slice(begin, i + 1), ...b.slice(begin, i + 1).reverse()] });
      begin = i;
    }
    return strips;
  }).sort((a, b) => a.order - b.order);
  const veins = [-0.66, -0.34, 0, 0.34, 0.66].map((u) => rows.slice(1, Math.round(STEPS * (0.86 - Math.abs(u) * 0.35))).map((row) => row(u)));
  return { parts, veins, lit: (left[6][0] < right[6][0] ? left : right).slice(3, STEPS - 1), tip: middle[STEPS] };
};

type Ring = { count: number; long: number; wide: number; kind: "sepal" | "petal" | "stamen"; at: number; every: number; offset: number; from?: number };
export type Petal = ReturnType<typeof petalOf> & { key: string; kind: Ring["kind"]; near: number };
/** The flower round the object, and a small one: from the outside to the inside. */
export const BIG: Ring[] = [
  { count: 5, long: 172, wide: 40, kind: "sepal", at: 0, every: 2, offset: 0.35, from: 22 },
  { count: 8, long: 244, wide: 50, kind: "petal", at: 9, every: 3, offset: 0, from: 24 },
  { count: 8, long: 222, wide: 44, kind: "petal", at: 20, every: 3, offset: 0.5, from: 22 },
  { count: 7, long: 186, wide: 36, kind: "petal", at: 32, every: 3, offset: 0.2, from: 20 },
];
export const SMALL: Ring[] = [
  { count: 4, long: 80, wide: 17, kind: "sepal", at: 0, every: 2, offset: 0.35 },
  { count: 7, long: 88, wide: 18, kind: "petal", at: 6, every: 2, offset: 0 },
  { count: 6, long: 76, wide: 16, kind: "petal", at: 14, every: 2, offset: 0 },
  { count: 5, long: 60, wide: 13, kind: "petal", at: 22, every: 2, offset: 0.5 },
  { count: 7, long: 27, wide: 4, kind: "stamen", at: 30, every: 1, offset: 0, from: 3 },
];
/** Angles in degrees at the foot and the tip: closed, and open at the side, at the back and in front. */
const CLOSED = { foot: 100, tip: -84 };
const OPEN = { side: [60, 11], back: [80, 40], front: [88, 50] };
/** All petals `age` frames after the first one moves; `near` > 0 = in front of the axis. Order: as they must be painted. */
export const flowerAt = (rings: Ring[], age: number, sway: number): Petal[] => {
  const petals = rings.flatMap(({ count, long, wide, kind, at, every, offset, from = 0 }, r) => range(count).map((i) => {
    const turn = ((i + offset) / count) * Math.PI * 2 + (pick(i + r * 20, "lily-turn") - 0.5) * 0.16;
    const near = Math.cos(turn);
    const order = (i * 0.618) % 1; // golden angle
    const open = springTo(age - at - order * count * every, 0.085, kind === "sepal" ? 0.85 : 0.62);
    const lean = (pick(i + r * 20, "lily-lean") - 0.5) * 9 + sway * Math.sin(turn) * 2.2;
    const openAt = (end: 0 | 1) => mix(OPEN.side[end], OPEN[near > 0 ? "front" : "back"][end], Math.abs(near) ** 1.2);
    const [foot, tip] = kind === "sepal" ? [90, mix(82, 62, Math.max(0, near))] : kind === "stamen" ? [44 + 8 * near, -14] : [openAt(0), openAt(1)];
    const sheet: Sheet = { turn, from, long: long * mix(0.94, 1.05, pick(i + r * 20, "lily-long")) * mix(1, 0.86, Math.max(0, -near)) * mix(near > 0 ? 1.07 : 1, 1, open), wide, foot: mix(kind === "stamen" ? 20 : CLOSED.foot, foot, open) * RAD, tip: (mix(kind === "stamen" ? -40 : CLOSED.tip, tip, open) + lean * open) * RAD, cup: mix(0.75, 0.5, open) };
    return { ...petalOf(sheet), key: `${r}-${i}`, kind, near, r };
  }));
  // behind the axis the outer ring is the farthest, in front of it the nearest
  return petals.sort((a, b) => Number(a.near > 0.05) - Number(b.near > 0.05) || (a.near > 0.05 ? b.r - a.r : a.r - b.r) || a.near - b.near);
};

/* ---- the pond ---- */
export type Pad = { x: number; y: number; r: number; turn: number; at: number };
/** A leaf that floats: round, with a slit from the rim to the stalk. `flat` = how much the eye flattens it. */
export const padOf = ({ r, turn }: Pad, flat: number) => {
  const at = (a: number, k: number): Dot => [Math.cos(turn + a) * r * k, Math.sin(turn + a) * r * k * flat];
  const slit = 0.2;
  const rim = range(41).map((i) => { const a = slit + (i / 40) * (Math.PI * 2 - slit * 2); return at(a, 1 + 0.018 * Math.sin(a * 5 + turn * 3) - 0.03 * Math.exp(-(((i % 40) / 1.6) ** 2))); });
  const veins = range(11).flatMap((i) => {
    const a = slit + 0.22 + (i / 10) * (Math.PI * 2 - slit * 2 - 0.44);
    return [[at(a, 0.08), at(a, 0.62), at(a - 0.09, 0.92)], [at(a, 0.62), at(a + 0.1, 0.9)]]; // each vein forks before the rim
  });
  // the lit part of the rim, in two runs if the slit lies in it
  const isLit = ([x, y]: Dot) => x * 0.6 + y * 1.4 < -r * 0.35;
  const dark = rim.findIndex((q) => !isLit(q));
  const light = [rim.slice(0, dark), rim.slice(dark).filter(isLit)].filter((run) => run.length > 1);
  return { rim: [...rim, at(0, 0.06)], veins, light };
};
/** Rings where a drop has met the water: they run out evenly and lose height as they get longer. */
export const ringsOf = (age: number) => (age <= 0 || age > 64 ? [] : [0, 7, 14].filter((late) => age > late).map((late) => ({ r: 3 + (age - late) * 1.05, strength: Math.exp(-(age - late) / 22) * (1 - late * 0.025) })));
export const DROP = { gravity: 0.5, first: 58, every: 48 };
/** Dew that rolls off the outer petals, left and right in turn: three drops while the flower opens, then one now and again for ever. */
export const dewAt = (t: number, falls: number) => {
  const startOf = (i: number) => DROP.first + (i < 3 ? i * 20 : 60 + (i - 3) * DROP.every);
  const last = t < startOf(3) ? 2 : 3 + Math.floor((t - startOf(3)) / DROP.every);
  return range(last + 1).slice(-6).flatMap((i) => {
    const age = t - startOf(i);
    return age < 0 || age > falls + 64 ? [] : [{ i, side: i % 2 ? 1 : -1, age, down: Math.min(age, falls) ** 2 * (DROP.gravity / 2), landed: age - falls }];
  });
};
