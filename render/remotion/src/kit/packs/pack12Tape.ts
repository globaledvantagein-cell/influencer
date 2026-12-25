import { mix, pick, ramp, range } from "../vfxTools";
import { bump, nudge, settleIn, soft, softWhile, wave } from "./softMotion";

/**
 * A steel tape runs round the object, a folding rule makes figures, a pencil notes the result. Units: the object's board.
 * - The blade is pushed out of its case; the marks belong to the blade, so they count from the hook. Its free end sways.
 * - When the lock is opened the spring in the case pulls it back; a hand on the lock brakes the last bit, so that the case
 *   only leans over once.
 * - The rule has ten limbs of 20 cm on nine joints. The joints turn one a little after the other; the figure always rests on
 *   the bench.
 */
export const FLOOR_LINE = 188;
export const BLADE = 13;
const BEND = 17;
export const TIMES = { out: [12, 74], back: 146, write: [196, 234], underline: [240, 254], home: [256, 290] } as const;
const RETURNS = 56; // ticks of the way back

/** The way of the blade: up from the case, over the object, down on its other side. */
export type Course = { left: number; right: number; mouth: number; top: number };
const lengthsOf = ({ left, right, mouth, top }: Course) => {
  const arc = (Math.PI / 2) * BEND;
  const [up, over, down] = [mouth - top - BEND, right - left - 2 * BEND, FLOOR_LINE - top - BEND];
  return { up, arc, over, down, all: up + over + down + 2 * arc };
};
export type Point = { x: number; y: number; angle: number };
const onCourse = (course: Course, way: number): Point => {
  const { up, arc, over, down } = lengthsOf(course);
  const { left, right, mouth, top } = course;
  if (way <= up) return { x: left, y: mouth - way, angle: -Math.PI / 2 };
  if (way <= up + arc) { const a = ((way - up) / arc) * (Math.PI / 2); return { x: left + BEND * (1 - Math.cos(a)), y: top + BEND * (1 - Math.sin(a)), angle: a - Math.PI / 2 }; }
  if (way <= up + arc + over) return { x: left + BEND + way - up - arc, y: top, angle: 0 };
  if (way <= up + 2 * arc + over) { const a = ((way - up - arc - over) / arc) * (Math.PI / 2); return { x: right - BEND * (1 - Math.sin(a)), y: top + BEND * (1 - Math.cos(a)), angle: a }; }
  return { x: right, y: top + BEND + Math.min(down, way - up - 2 * arc - over), angle: Math.PI / 2 };
};
/** Length of blade outside the case. */
export const bladeAt = (course: Course, t: number) => {
  const { all } = lengthsOf(course);
  if (t < TIMES.back) { const k = ramp(t, ...TIMES.out); return all * (k * k * (3 - 2 * k)); }
  return all * (1 - soft(t, TIMES.back, TIMES.back + RETURNS));
};
export const SHUTS = TIMES.back + RETURNS - 8;
/** A point of the blade, `way` from the mouth of the case, with its swaying. */
export const onBlade = (course: Course, t: number, way: number, long: number): Point => {
  const p = onCourse(course, way);
  const free = Math.max(0, 1 - (long - way) / 110) ** 2 * (bump(t, ...TIMES.out) + bump(t, TIMES.back, TIMES.back + RETURNS));
  const push = free * 3.4 * Math.sin(t * 0.17);
  return { x: p.x - Math.sin(p.angle) * push, y: p.y + Math.cos(p.angle) * push, angle: p.angle + free * 0.07 * Math.cos(t * 0.17) };
};
/** The case leans over when the blade comes home, and stands again. `open` = its lock, 0 to 1. */
export const caseAt = (t: number) => ({ y: -2.5 * nudge(t - SHUTS, 14), turn: 5 * nudge(t - SHUTS, 14), open: 1 - soft(t, TIMES.out[1], TIMES.out[1] + 14) + soft(t, TIMES.back - 14, TIMES.back) });

/* ---------------------------------------------------------------- folding rule */
export const LIMB = 35;
export const LIMBS = 10;
const flat = range(LIMBS).map(() => 0);
/** Figures as the direction of each limb in degrees, 0 = to the right, 90 = down. */
const ROOF = 41.4;
const FIGURES = {
  folded: range(LIMBS).map((i) => (i % 2 ? 180 : 0)),
  long: flat,
  house: [0, 0, 0, -90, -180 + ROOF, -180 + ROOF, -180 - ROOF, -180 - ROOF, -270, -360],
  tick: [42, 42, -52, -52, -52, -232, -232, -232, -138, -138],
};
/** `isFromTip` = the last joint turns first: the rule rolls itself up low over the bench and never swings into the words. */
const STEPS = [{ at: 14, to: FIGURES.long, gap: 2.6, isFromTip: false }, { at: 76, to: FIGURES.house, gap: 3.4, isFromTip: true }, { at: 208, to: FIGURES.tick, gap: 2.6, isFromTip: false }] as const;
const JOINT = 52; // ticks a joint needs
export type Limb = { x: number; y: number; angle: number; i: number };
/** Limbs of the rule from joint to joint; the lowest point lies at y = 0, the middle at x = 0. */
export const ruleAt = (t: number): Limb[] => {
  const angles = range(LIMBS).map((i) => {
    let angle: number = FIGURES.folded[i];
    for (const { at, to, gap, isFromTip } of STEPS) {
      const age = t - at - (isFromTip ? LIMBS - 1 - i : i) * gap;
      if (age > 0) angle = mix(angle, to[i], settleIn(age, JOINT));
    }
    return (angle * Math.PI) / 180;
  });
  let [x, y] = [0, 0];
  const limbs = angles.map((angle, i) => {
    const limb = { x, y, angle, i };
    // folded limbs lie side by side
    const stacked = 1 - soft(t, STEPS[0].at, STEPS[0].at + 44);
    x += Math.cos(angle) * LIMB; y += Math.sin(angle) * LIMB - stacked * 4.2;
    return limb;
  });
  const ends = [...limbs.map((l) => [l.x, l.y]), [x, y]];
  const [low, left, right] = [Math.max(...ends.map((e) => e[1])), Math.min(...ends.map((e) => e[0])), Math.max(...ends.map((e) => e[0]))];
  return limbs.map((l) => ({ ...l, x: l.x - (left + right) / 2, y: l.y - low }));
};

/* ---------------------------------------------------------------- pencil */
type Dot = readonly [number, number];
/** "Passt!" by hand, in a box of 72 x 36: the strokes as points on their way. */
const LETTERS: readonly (readonly Dot[])[] = [
  [[4, 33], [6, 18], [8, 4]], [[2, 7], [10, 2], [18, 4], [18, 12], [12, 17], [6, 18]],
  [[29, 20], [24, 18], [19, 23], [19, 30], [23, 32], [28, 27], [30, 19], [28, 28], [31, 32]],
  [[42, 19], [37, 18], [35, 22], [40, 25], [41, 30], [36, 33], [32, 30]],
  [[52, 19], [47, 18], [45, 22], [50, 25], [51, 30], [46, 33], [42, 30]],
  [[60, 6], [58, 18], [57, 29], [60, 33], [64, 30]], [[53, 15], [59, 14], [66, 13]],
  [[73, 2], [72, 12], [70, 23]], [[69, 31], [69.6, 32]],
];
/** Rounded way through the points (Catmull-Rom). */
const curve = (points: readonly Dot[]): Dot[] => points.slice(1).flatMap((p, i) => {
  const [a, b, c] = [points[Math.max(0, i - 1)], points[i], points[Math.min(points.length - 1, i + 2)]];
  return range(6).map((q): Dot => { const k = q / 6; const at = (n: 0 | 1) => 0.5 * (2 * b[n] + (p[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * p[n] - c[n]) * k * k + (3 * b[n] - a[n] - 3 * p[n] + c[n]) * k * k * k); return [at(0), at(1)]; });
}).concat([points[points.length - 1]]);
let strokes: Dot[][] | undefined;
export const writingAt = (k: number) => {
  strokes ??= LETTERS.map(curve);
  const count = strokes.reduce((sum, s) => sum + s.length + 3, 0);
  let left = k * count;
  const done: Dot[][] = [];
  let tip: Dot = strokes[0][0];
  const between = (a: Dot, b: Dot, q: number): Dot => [mix(a[0], b[0], q), mix(a[1], b[1], q)];
  for (const [i, stroke] of strokes.entries()) {
    if (left <= 0) break;
    const last = stroke.length - 1;
    const n = Math.min(last, Math.floor(left));
    tip = left >= last ? stroke[last] : between(stroke[n], stroke[n + 1], left - n);
    done.push(left >= last ? stroke : [...stroke.slice(0, n + 1), tip]);
    // the hand needs a moment to the next stroke
    if (left > last && strokes[i + 1]) tip = between(stroke[last], strokes[i + 1][0], smooth(Math.min(1, (left - last) / 4)));
    left -= stroke.length + 3;
  }
  return { done, tip };
};
/** Lines the pencil draws: along the foot of the object, then up beside it. */
export const WIDTH_LINE = { y: 198, from: 182, to: 18, at: [94, 116] } as const;
export const HEIGHT_LINE = { x: -26, from: 186, to: 8, at: [126, 150] } as const;
export const NOTE = { x: 198, y: 78, turn: -9, scale: 0.9 } as const;
const LEAVES_DESK = 60;
/** One even hand that starts and stops softly. */
export const writtenAt = (t: number) => { const k = ramp(t, ...TIMES.write); return mix(k, k * k * (3 - 2 * k), 0.5); };
export type Desk = { x: number; y: number; lane: number | null; low: number; high: number };
const smooth = (k: number) => k * k * (3 - 2 * k);
const noted = (x: number, y: number): Dot => { const a = (NOTE.turn * Math.PI) / 180; return [NOTE.x + (x * Math.cos(a) - y * Math.sin(a)) * NOTE.scale, NOTE.y + (x * Math.sin(a) + y * Math.cos(a)) * NOTE.scale]; };
/** The point of the pencil: lies on the bench, comes up beside the words, draws, writes, goes home. */
export const pencilAt = (desk: Desk, t: number) => {
  const stops: { at: number; p: Dot }[] = [
    { at: WIDTH_LINE.at[0], p: [WIDTH_LINE.from, WIDTH_LINE.y] }, { at: WIDTH_LINE.at[1], p: [WIDTH_LINE.to, WIDTH_LINE.y] },
    { at: HEIGHT_LINE.at[0], p: [HEIGHT_LINE.x, HEIGHT_LINE.from] }, { at: HEIGHT_LINE.at[1], p: [HEIGHT_LINE.x, HEIGHT_LINE.to] },
    { at: 176, p: [226, 52] }, { at: TIMES.write[0] - 3, p: noted(4, 33) },
  ];
  const lift = (k: number) => Math.sin(Math.PI * k) * 6;
  const fly = (k: number, [x, y]: Dot) => {
    const e = smooth(k);
    const at = mix(desk.y, y, e);
    if (desk.lane === null) return { x: mix(desk.x, x, e), y: at - 40 * Math.sin(Math.PI * e), turn: mix(82, 0, e), isDrawing: false };
    const inLane = 1 - smooth(ramp(at, desk.low, desk.y));
    const out = smooth(1 - ramp(at, y, desk.high));
    return { x: mix(mix(desk.x, desk.lane, inLane), x, out), y: at, turn: mix(82, -38, inLane) + 38 * out, isDrawing: false };
  };
  if (t < LEAVES_DESK) return { x: desk.x, y: desk.y, turn: 82, isDrawing: false };
  if (t < stops[0].at) return fly(ramp(t, LEAVES_DESK, stops[0].at), stops[0].p);
  if (t < TIMES.write[0] - 3) {
    const i = stops.findIndex((s) => s.at > t);
    const k = ramp(t, stops[i - 1].at, stops[i].at);
    const isDrawing = i === 1 || i === 3;
    const e = smooth(k);
    return { x: mix(stops[i - 1].p[0], stops[i].p[0], e), y: mix(stops[i - 1].p[1], stops[i].p[1], e) - (isDrawing ? 0 : lift(k)), turn: 0, isDrawing };
  }
  const [first, last] = [writingAt(1).tip, 42 + 1.6 * Math.sin(9)];
  if (t < TIMES.write[1]) { const [x, y] = noted(...writingAt(writtenAt(t)).tip); return { x, y, turn: 4 * Math.sin(t * 0.21) * softWhile(t, TIMES.write[0], TIMES.write[1], 8, 10), isDrawing: true }; }
  if (t < TIMES.underline[0]) { const k = smooth(ramp(t, TIMES.write[1], TIMES.underline[0])); const [x, y] = noted(mix(first[0], 70, k), mix(first[1], 42, k)); return { x, y, turn: 0, isDrawing: false }; }
  if (t < TIMES.home[0]) { const k = smooth(ramp(t, ...TIMES.underline)); const [x, y] = noted(mix(70, 4, k), 42 + 1.6 * Math.sin(k * 9)); return { x, y, turn: 0, isDrawing: true }; }
  return fly(1 - ramp(t, ...TIMES.home), noted(4, last));
};
/** Air in the glass of the spirit level: runs away at every knock and comes back slowly. */
export const bubbleAt = (t: number) => [TIMES.out[1] - 6, SHUTS].reduce((sum, at, i) => sum + (i ? 9 : 5) * wave(t - at, 64, 24), 1.2 * Math.sin(t / 33));
/** Bits of graphite and dust where something is hit or drawn. */
export const chipsAt = (x: number, y: number, age: number, count: number, seed: number) => age < 0 || age > 44 ? [] : range(count).map((i) => { const a = -Math.PI * mix(0.08, 0.92, pick(seed + i, "tca")); const v = mix(1.2, 4.6, pick(seed + i, "tcv")); const flown = age * 0.36; return { x: x + Math.cos(a) * v * flown, y: y + Math.sin(a) * v * flown + 0.22 * flown * flown, r: mix(1, 2.6, pick(seed + i, "tcr")) * soft(age, 0, 8) * (1 - soft(age, 12, 44)) }; });
