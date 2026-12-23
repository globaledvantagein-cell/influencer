import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A steel tape runs round the object, a folding rule makes figures, a pencil notes the result. Units: the object's board.
 * - The blade is pushed out of its case; the marks belong to the blade, so they count from the hook. Its free end shakes.
 * - When the lock is opened the spring in the case pulls with a nearly constant force: the way back grows with the
 *   square of the time. The hook hits the mouth of the case, which jumps and rocks until friction stops it.
 * - The rule has ten limbs of 20 cm on nine joints. Each joint turns like a damped spring, one a little after the other;
 *   the figure always rests on the bench.
 */
export const FLOOR_LINE = 188;
export const BLADE = 13;
const BEND = 17;
export const TIMES = { out: [12, 58], back: 140, write: [172, 200], underline: [202, 209], home: [212, 236] } as const;
const PULL = 2.5;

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
  return Math.max(0, all - (PULL / 2) * (t - TIMES.back) ** 2);
};
export const shutsAt = (course: Course) => TIMES.back + Math.sqrt((2 * lengthsOf(course).all) / PULL);
/** A point of the blade, `way` from the mouth of the case, with its shaking. */
export const onBlade = (course: Course, t: number, way: number, long: number): Point => {
  const p = onCourse(course, way);
  const isMoving = (t > TIMES.out[0] && t < TIMES.out[1]) || t > TIMES.back;
  const free = isMoving ? Math.max(0, 1 - (long - way) / 110) ** 2 : 0;
  // when the hook is down, the blade rings like a string that is held at both ends
  const rest = t - TIMES.out[1];
  const { all } = lengthsOf(course);
  const ring = rest > 0 && t < TIMES.back ? 3.4 * Math.exp(-rest / 11) * Math.sin(rest * 0.95) * Math.sin((way / all) * Math.PI * 3) : 0;
  const push = free * 5 * Math.sin(t * 0.83) + ring;
  return { x: p.x - Math.sin(p.angle) * push, y: p.y + Math.cos(p.angle) * push, angle: p.angle + free * 0.12 * Math.cos(t * 0.83) };
};
/** Jump and tilt of the case after the hook has hit it. */
export const caseAt = (course: Course, t: number) => {
  const age = t - shutsAt(course);
  if (age < 0) return { y: t > TIMES.back ? Math.sin(t * 3) * 0.7 : 0, turn: 0 };
  return { y: -13 * Math.exp(-age / 7) * Math.abs(Math.sin(age * 0.33)), turn: 11 * Math.exp(-age / 9) * Math.sin(age * 0.5) };
};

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
const STEPS = [{ at: 16, to: FIGURES.long, gap: 2.2 }, { at: 64, to: FIGURES.house, gap: 2.6 }, { at: 196, to: FIGURES.tick, gap: 1.6 }] as const;
export type Limb = { x: number; y: number; angle: number; i: number };
/** Limbs of the rule from joint to joint; the lowest point lies at y = 0, the middle at x = 0. */
export const ruleAt = (t: number): Limb[] => {
  const angles = range(LIMBS).map((i) => {
    let angle: number = FIGURES.folded[i];
    for (const { at, to, gap } of STEPS) {
      const age = t - at - i * gap;
      if (age > 0) angle = mix(angle, to[i], 1 - Math.exp(-age * 0.16) * Math.cos(age * 0.3));
    }
    return (angle * Math.PI) / 180;
  });
  let [x, y] = [0, 0];
  const limbs = angles.map((angle, i) => {
    const limb = { x, y, angle, i };
    // folded limbs lie side by side
    const stacked = 1 - ramp(t, STEPS[0].at, STEPS[0].at + 24);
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
  for (const stroke of strokes) {
    if (left <= 0) break;
    const n = Math.min(stroke.length, Math.ceil(left));
    done.push(stroke.slice(0, n));
    tip = stroke[n - 1];
    left -= stroke.length + 3; // the hand needs a moment to the next stroke
  }
  return { done, tip };
};
/** Lines the pencil draws: along the foot of the object, then up beside it. */
export const WIDTH_LINE = { y: 198, from: 182, to: 18, at: [84, 100] } as const;
export const HEIGHT_LINE = { x: -26, from: 186, to: 8, at: [108, 126] } as const;
export const NOTE = { x: 203, y: 78, turn: -9, scale: 0.94 } as const;
export type Desk = { x: number; y: number; lane: number | null; low: number; high: number };
const smooth = (k: number) => k * k * (3 - 2 * k);
const noted = (x: number, y: number): Dot => { const a = (NOTE.turn * Math.PI) / 180; return [NOTE.x + (x * Math.cos(a) - y * Math.sin(a)) * NOTE.scale, NOTE.y + (x * Math.sin(a) + y * Math.cos(a)) * NOTE.scale]; };
/** The point of the pencil: lies on the bench, comes up beside the words, draws, writes, goes home. */
export const pencilAt = (desk: Desk, t: number) => {
  const stops: { at: number; p: Dot }[] = [
    { at: 84, p: [WIDTH_LINE.from, WIDTH_LINE.y] }, { at: 100, p: [WIDTH_LINE.to, WIDTH_LINE.y] },
    { at: 108, p: [HEIGHT_LINE.x, HEIGHT_LINE.from] }, { at: 126, p: [HEIGHT_LINE.x, HEIGHT_LINE.to] },
    { at: 150, p: [226, 52] }, { at: TIMES.write[0] - 3, p: noted(4, 33) },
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
  if (t < 60) return { x: desk.x, y: desk.y, turn: 82, isDrawing: false };
  if (t < stops[0].at) return fly(ramp(t, 60, stops[0].at), stops[0].p);
  if (t < TIMES.write[0] - 3) {
    const i = stops.findIndex((s) => s.at > t);
    const k = ramp(t, stops[i - 1].at, stops[i].at);
    const isDrawing = i === 1 || i === 3;
    const e = smooth(k);
    return { x: mix(stops[i - 1].p[0], stops[i].p[0], e), y: mix(stops[i - 1].p[1], stops[i].p[1], e) - (isDrawing ? 0 : lift(k)), turn: 0, isDrawing };
  }
  if (t < TIMES.write[1]) { const [x, y] = noted(...writingAt(ramp(t, ...TIMES.write)).tip); return { x, y, turn: 5 * Math.sin(t * 0.9), isDrawing: true }; }
  if (t < TIMES.home[0]) { const k = ramp(t, ...TIMES.underline); const [x, y] = noted(mix(70, 4, k), 42 + 1.6 * Math.sin(k * 9)); return { x, y, turn: 0, isDrawing: true }; }
  return fly(1 - ramp(t, ...TIMES.home), noted(4, 42));
};
/** Air in the glass of the spirit level: runs away at every knock and comes back slowly. */
export const bubbleAt = (course: Course, t: number) => [TIMES.out[1], shutsAt(course)].reduce((sum, at, i) => { const age = t - at; return age < 0 ? sum : sum + (i ? 11 : 5) * Math.exp(-age / 15) * Math.sin(age * 0.4); }, 1.2 * Math.sin(t / 33));
/** Bits of graphite and dust where something is hit or drawn. */
export const chipsAt = (x: number, y: number, age: number, count: number, seed: number) => age < 0 || age > 16 ? [] : range(count).map((i) => { const a = -Math.PI * mix(0.08, 0.92, pick(seed + i, "tca")); const v = mix(1.2, 4.6, pick(seed + i, "tcv")); return { x: x + Math.cos(a) * v * age, y: y + Math.sin(a) * v * age + 0.22 * age * age, r: mix(1, 2.6, pick(seed + i, "tcr")) * (1 - age / 18) }; });
