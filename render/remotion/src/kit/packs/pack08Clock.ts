import { mix, pick, range } from "../vfxTools";
import { type Dot, springTo } from "./pack08Lily";
import { rollOn, soft } from "./softMotion";

/**
 * A dandelion and the flight of its seeds. Lengths in units of the object's board, time in frames.
 *  - The flower closes after it has bloomed; a few days later the same head opens again as a ball: every seed stands on the
 *    round base like a needle in a cushion, at even distances (a spiral with the golden angle), its hairs spread like an umbrella.
 *  - Seeds on the side the wind comes from tear off first, those in its lee hold out longest.
 *  - A seed weighs half a milligram; its hundred hairs keep a ring of whirling air above them, so it sinks only about 0.4 m
 *    a second and goes where the air goes. The heavy end hangs below and lags behind when the air pulls: it swings.
 *  - In the ground it sprouts: first the toothed leaves, flat in a circle, then a stem with one flower.
 */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
export const SEEDS = 72;
export type Point3 = [number, number, number]; // right, up, towards the eye
/** Where each seed of the ball points; the stem takes the lowest places. */
const POINTS = range(SEEDS).map((i): Point3 => { const up = 1 - (i + 0.5) * (1.78 / SEEDS); const r = Math.sqrt(1 - up * up); return [Math.cos(i * GOLDEN) * r, up, Math.sin(i * GOLDEN) * r]; });
/** The same places while the ball opens: at first all seeds stand upright in a tuft. */
export const pointsAt = (opened: number, turn: number): Point3[] => POINTS.map(([x, up, z]) => {
  const fall = Math.acos(up) * mix(0.1, 1, opened);
  const round = Math.atan2(z, x) + turn;
  return [Math.sin(fall) * Math.cos(round), Math.cos(fall), Math.sin(fall) * Math.sin(round)];
});

/** Gusts: when, and which plant they reach (`side` 1 = the one on the right). The air blows from the middle of the page outwards. */
export const GUSTS = [{ at: 36, side: 1, share: 0.5 }, { at: 122, side: -1, share: 0.55 }, { at: 196, side: 1, share: 0.3 }, { at: 262, side: -1, share: 0.25 }] as const;
export const gustAt = (t: number, side: number) => GUSTS.reduce((sum, { at, side: reached }) => { const age = t - at; return reached !== side || age <= 0 ? sum : sum + 1.15 * soft(age, 0, 24) * Math.exp(-age / 48) * (1 + 0.2 * Math.sin(age * 0.19)); }, 0);
/** The frame in which seed `i` of a plant lets go (Infinity = it stays); `wind` 1 = blows to the right. */
export const leavesOffAt = (i: number, side: number, wind: number) => {
  const mine = GUSTS.filter((gust) => gust.side === side);
  const lee = (POINTS[i][0] * wind + 1) / 2; // 0 = faces the wind
  let kept = 0;
  const rank = lee * 0.75 + pick(i + side * 100, "seed-hold") * 0.25;
  for (const { at, share } of mine) {
    if (rank < kept + share) return at + 8 + ((rank - kept) / share) * 66;
    kept += share;
  }
  return Infinity;
};

export type Flight = { x: number; y: number; tilt: number; isFront: boolean; size: number; landed: number; isNear: boolean };
export type Air = { isShort: boolean; half: number; wordsTop: number; wordsEnd: number };
/** Where seeds come down beside the object, and in what order. */
export const LANDINGS = [226, 197, -26, 3, 246, -46];
type Way = { points: Dot[]; near: number; lasts: number; isFront: boolean; landing: number | null };
/** Every fourth seed comes to the object; the first of them stay there, the others pass it and leave on the far side. */
const wayOf = (i: number, order: number, side: number, from: Dot, { isShort, half, wordsTop, wordsEnd }: Air): Way => {
  const seed = i + (side > 0 ? 0 : 300);
  const at = (what: string, a: number, b: number) => mix(a, b, pick(seed, what));
  const isVisitor = order % 3 === 0;
  const mine = LANDINGS.map((x, n) => ({ x, n })).filter(({ x }) => x > 100 === side > 0);
  const landing = isVisitor && order / 3 < mine.length ? mine[order / 3] : null;
  const edge = 100 + side * half;
  // past the words: along the edge of the page on a Short, over the garden on a wide picture
  const up: Dot[] = isShort
    ? [[mix(from[0], edge, 0.62), mix(from[1], wordsEnd, at("way-o", 0.2, 0.75))], [edge - side * at("way-a", 5, 17), wordsEnd - 10], [edge - side * at("way-b", 4, 15), (wordsTop + wordsEnd) / 2], [edge - side * at("way-c", 8, 26), wordsTop - 14]]
    : [[mix(from[0], 100 + side * 210, 0.4), from[1] - at("way-a", 20, 70)]];
  if (!isVisitor) return { points: isShort ? [from, up[0], [edge + side * at("way-d", 30, 60), mix(from[1], wordsEnd, at("way-e", -0.2, 1.5))]] : [from, [from[0] - side * at("way-d", 90, 170), from[1] - at("way-e", 20, 90)], [from[0] - side * at("way-f", 175, 370), -130]], lasts: isShort ? at("way-n", 74, 110) : at("way-n", 110, 165), isFront: i % 2 === 0, landing: null, near: Infinity };
  if (landing) return { points: [from, ...up, [100 + side * at("way-g", 128, 150), at("way-h", 60, 95)], [100 + side * at("way-i", 84, 112), at("way-p", 28, 52)], [mix(100 + side * 120, landing.x, 0.7), at("way-k", 78, 106)], [landing.x, 184]], lasts: (isShort ? 124 : 116) + (landing.n % 3) * 12, isFront: true, landing: landing.n, near: up.length + 1 };
  return { points: [from, ...up, [100 + side * at("way-g", 100, 135), at("way-h", 70, 130)], [100 + side * at("way-i", 10, 50), at("way-j", 24, 70)], [100 - side * at("way-k", 70, 110), at("way-l", 26, 96)], [100 - side * (isShort ? half + 40 : 620), at("way-m", 20, 120)]], lasts: isShort ? 168 : 190, isFront: i % 2 === 0, landing: null, near: up.length + 1 };
};
const curve = (points: Dot[], s: number): Dot => {
  const at = Math.min(points.length - 1.0001, Math.max(0, s * (points.length - 1)));
  const [i, k] = [Math.floor(at), at % 1];
  const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
  const one = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k ** 3);
  return [one(0), one(1)];
};
/** A seed `age` frames after it tore off. The air takes it along at once; a lander gets slower until only its own sinking is left. */
/** `out` = the way it pointed in the ball, `base` = the size of the round base it stood on. It is pulled out along its own line first. */
export const flightAt = (i: number, order: number, side: number, out: Dot, head: Dot, base: number, air: Air, age: number, size: number): Flight | null => {
  const way = wayOf(i, order, side, head, air);
  const isLander = way.landing !== null;
  // it is lifted out softly before the wind has it
  const passed = (a: number) => { const s = Math.min(1, rollOn(a, 12) / rollOn(way.lasts, 12)); return isLander ? 1 - (1 - s) ** 1.6 : s; };
  const place = (a: number) => curve(way.points, passed(a));
  if (age > way.lasts && !isLander) return null;
  const rests = age >= way.lasts;
  const [wx, wy] = place(age);
  const [bx] = place(Math.max(0, age - 4));
  const free = 1 - soft(age, 4, 46);
  const pulled = base * (1 + 1.1 * soft(age, 0, 20)) * free;
  const [x, y] = [wx + out[0] * pulled, wy - out[1] * pulled];
  const near = 1 - (isLander ? soft(age, way.lasts - 34, way.lasts) : 0); // the last breath of air dies away over the ground
  const swing = (Math.sin(age * 0.085 + i) * 0.2 + Math.sin(age * 0.17 + i * 2) * 0.04) * near;
  const blown = 0.6 * Math.tanh((wx - bx) * 0.1);
  const tilt = mix(blown * near + swing + (i % 2 ? 0.22 : -0.22) * (1 - near), Math.atan2(out[0], out[1]), 1 - soft(age, 0, 30));
  return { x: x + Math.sin(age * 0.085 + i) * 2.4 * near * soft(age, 0, 30), y, tilt, isFront: way.isFront, isNear: passed(age) * (way.points.length - 1) >= way.near, size, landed: rests ? age - way.lasts : 0 };
};

/** The life of a plant: how far its yellow flower and its ball of seeds are open, 0 to 1. */
export const lifeAt = (t: number, isYoung: boolean) => isYoung
  ? { stem: springTo(t - 2, 0.1), flower: springTo(t - 20, 0.13) * (1 - soft(t, 56, 90)), clock: springTo(t - 88, 0.12), high: mix(0.7, 1, soft(t, 62, 104)) }
  : { stem: springTo(t + 2, 0.13), flower: 0, clock: springTo(t - 12, 0.13), high: 1 };
