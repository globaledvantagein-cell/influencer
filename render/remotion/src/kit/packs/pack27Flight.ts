import { between } from "../clock";
import { mix, pick, range } from "../vfxTools";
import { soft } from "./packTiming";
import { turn, type V } from "./pack27Tools";

/**
 * How the caps of capsInTheAir fly. They are thrown up (a parabola), hang at the top while the story nearly stands still, and
 * sail down like parachutes: the air brakes them to an even speed, so that way = v²/g · ln cosh(g·t/v). Tassels are cords of
 * six knots that hang from the board and lag behind it (Verlet, the lengths are kept by six passes per step).
 * y runs down and z towards us, all in pixels at the middle of the scene; `story` = ticks of the flight, slowed by `storyOf`.
 */
export type Pose = { at: V; turn: V };
export type Cap = { size: number; tone: number; cord: number; side: number; pose: (story: number) => Pose; ground: number };

/* ------------------------------------------------------------------ time and camera */
const pace = (t: number) => mix(1, 0.045, soft(t, 26, 50)) + 0.76 * soft(t, 112, 146);
const STEP = 0.5;
const STORY_TABLE = (() => { const out = [0]; for (let i = 1; i < 2400; i++) out.push(out[i - 1] + pace((i - 0.5) * STEP) * STEP); return out; })();
/** Ticks of the flight after `t` ticks of the scene. */
export const storyOf = (t: number) => between(STORY_TABLE, Math.max(0, t) / STEP);
export const APEX = storyOf(46);
/** The camera walks round the caps while they hang; afterwards the lower scene goes on turning very slowly. */
export const sweepAt = (t: number) => { const p = Math.min(1, Math.max(0, (t - 34) / 104)); return -3.5 * p * p * p * (10 - 15 * p + 6 * p * p); };
export const driftAt = (t: number) => sweepAt(t) - 0.0016 * t;
export const SWEEP_END = sweepAt(999);

/* ------------------------------------------------------------------ flight */
const PULL = 0.52;
type Path = { from: V; top: V; land: V; launch: number; spin: V; sway: number; phase: number; speed: number; late: number; lean: V };
/** Tumbles that slow down all the time and end level, as it lies on the ground at last. */
const spinOf = (p: Path, u: number): V => { const w = (1 - u) ** 2; return [p.spin[0] * w + p.lean[0], p.spin[1] * w + p.lean[1], p.spin[2] * w + p.lean[2]]; };
const poseOf = (p: Path, story: number): Pose => {
  const up = APEX - p.launch;
  const age = story - p.launch;
  const wait = age - up;
  const whole = p.land[1] - p.top[1];
  if (wait <= 0) {
    const u = Math.max(0, age) / up;
    const aside = soft(u, p.late, 1);
    return { at: [mix(p.from[0], p.top[0], aside), p.top[1] + (p.from[1] - p.top[1]) * (1 - u) ** 2, mix(p.from[2], p.top[2], aside)], turn: spinOf(p, u * 0.62) };
  }
  const way = ((p.speed * p.speed) / PULL) * Math.log(Math.cosh(Math.min(300, (PULL * wait) / p.speed)));
  const near = Math.min(46, whole * 0.6); // the last pixels are a cushion of air
  const down = way < whole - near ? way : whole - near + near * (1 - Math.exp(-(way - whole + near) / near));
  const goes = down / whole;
  const rock = Math.sin(wait * 0.085 + p.phase) * soft(wait, 0, 40) * soft(1 - goes, 0, 0.3);
  const [ax, ay, az] = spinOf(p, 0.62 + 0.38 * soft(goes, 0, 0.62));
  return { at: [mix(p.top[0], p.land[0], goes) + p.sway * rock, p.top[1] + down, mix(p.top[2], p.land[2], goes)], turn: [ax + 0.16 * rock, ay, az - 0.34 * rock] };
};

const some = (i: number, what: string, a: number, b: number) => mix(a, b, pick(i, what));
const capOf = (i: number, seed: string, size: number, path: Pick<Path, "from" | "top" | "land"> & Partial<Path>): Cap => {
  const full: Path = {
    launch: some(i, `${seed}l`, 0, 6), sway: some(i, `${seed}w`, 20, 46) * (size / 150), phase: pick(i, `${seed}p`) * 6, speed: some(i, `${seed}v`, 6.2, 8.4), late: 0,
    spin: [some(i, `${seed}a`, 1.6, 4.4) * (pick(i, `${seed}as`) < 0.5 ? -1 : 1), some(i, `${seed}b`, -4, 4), some(i, `${seed}c`, -2.6, 2.6)], lean: [0.03, pick(i, `${seed}y`) * 6.28, some(i, `${seed}z`, -0.05, 0.05)], ...path,
  };
  return { size, tone: Math.floor(pick(i, `${seed}t`) * 5), cord: Math.floor(pick(i, `${seed}q`) * 3), side: i % 2 ? 1 : -1, ground: full.land[1], pose: (story) => poseOf(full, story) };
};

export type Field = { H: number; isShort: boolean; near: number; ground: number; horizon: number };
/** Half the height of the head part and the board: how far the middle of a lying cap is above the ground. */
export const LIES = 0.27;
/** The crowd over the square on the lower page. */
const buildCrowd = ({ H, isShort, near, ground, horizon }: Field): Cap[] => {
  const count = isShort ? 12 : 16;
  const size = isShort ? 156 : 92;
  const [rx, rz] = isShort ? [680, 480] : [1150, 520];
  return range(count).map((i) => {
    const s = size * some(i, "cs", 0.86, 1.1);
    const [a, b] = [i * 2.39996 + 0.5, i * 2.39996 + 1.4]; // golden angle: evenly spread and never in rows
    const [r, q] = [Math.sqrt((i + 0.6) / count), Math.sqrt((i + 0.35) / count)];
    const [x, z] = [Math.cos(a) * r * rx, Math.sin(a) * r * rz];
    // what flies far back is nearer to the horizon, so it must fly lower to leave the words free
    const high = Math.min(ground - s * LIES - 24, Math.max(mix(near + size * 0.55, ground - size * 0.62, (i * 0.618) % 1), horizon + (near - horizon + size * 0.6) * (z < 0 ? 1.1 : 1)));
    return capOf(i, "low", s, { from: [x * 0.45, H + 150, z * 0.4 + 160], top: [x, high, z], land: [Math.cos(b) * q * rx * 1.12, ground - s * LIES, Math.sin(b) * q * rz * 1.25 - 20] });
  });
};
/** How far the camera is from the middle of the ring. */
export const ringFar = (isShort: boolean) => (isShort ? 1900 : 2600);
/** The few that fly up to the object and round it; the first one lands beside it. Pixels from the middle of the object. */
const buildRing = (W: number, isShort: boolean, size: number): Cap[] => {
  const count = isShort ? 7 : 12;
  const half = W / 2;
  const foot = size * 0.47;
  const big = isShort ? Math.min(150, Math.max(104, size * 0.23)) : 112;
  const beside = Math.min(size * 0.5 + big * 0.42, half - big * 0.56);
  const [c, n] = [Math.cos(SWEEP_END), Math.sin(SWEEP_END)]; // the last view of the camera
  return range(count).map((i) => {
    const a = (i / count) * Math.PI * 2 + 0.6 + 0.3 * pick(i, "ra");
    const r = isShort ? Math.min(half - 96, size * 0.42 + 160) * some(i, "rr", 0.86, 1) : mix(330, 760, ((i * 0.618) % 1) ** 0.8);
    const s = i ? big * some(i, "rs", 0.86, 1.08) : big * 1.08;
    // even at its nearest it stays below the site's name: the camera is `ringFar` away
    const far = ringFar(isShort);
    const highest = (-(size / 2 + 26) * (far - r)) / far + s * 0.4;
    // and above the words, which begin a little over half an object below the middle
    const lowest = (size * 0.56 * (far - r)) / far - s * 0.66;
    const top: V = [Math.cos(a) * r, Math.max(highest, Math.min(lowest - (isShort ? 0 : 36), i % 2 ? some(i, "rh", -0.47, -0.34) * size : some(i, "rh", 0.16, 0.32) * size)), Math.sin(a) * r];
    const from: V = [(Math.cos(a) < 0 ? -1 : 1) * (half + 130), isShort ? size * 0.5 + 620 : Math.max(lowest, top[1] + 40), 0]; // past the words, beyond the edges
    const late = 1 - Math.sqrt(Math.max(0.004, (Math.max(lowest, top[1] + 6) - top[1]) / (from[1] - top[1]))); // it comes in when it is above the words
    if (i === 0) return capOf(i, "ring", s, { from, top, late: isShort ? Math.min(0.72, late) : 0, land: [beside * c - 60 * n, foot - big * LIES, beside * n + 60 * c], sway: 14, speed: 6.4, lean: [0.04, 0.5 - SWEEP_END, -0.04] });
    // in the last view they sail out over the left and right edge before the words begin
    const out = (Math.cos(a - SWEEP_END) < 0 ? -1 : 1) * (half * 1.5 + 200);
    return capOf(i, "ring", s, { from, top, late: isShort ? Math.min(0.72, late) : 0, land: [out * c, Math.max(top[1] + 60, lowest), out * n], sway: 24, speed: some(i, "rv", 3.2, 4.4) });
  });
};

/* ------------------------------------------------------------------ tassels */
export const KNOTS = 6;
const FRAMES = 300; // ticks of the flight that are worked out
/** Where the cord goes over the edge of the board, on the cap itself (board side = 1). */
export const overEdge = (side: number): V => [0.5, -0.012, 0.16 * side];
export const inWorld = (pose: Pose, size: number, v: V): V => { const [x, y, z] = turn(v, ...pose.turn); return [pose.at[0] + x * size, pose.at[1] + y * size, pose.at[2] + z * size]; };
/** The same for many points of one cap: its three axes are turned once. */
export const placerOf = (pose: Pose, size: number) => {
  const [x, y, z] = [turn([1, 0, 0], ...pose.turn), turn([0, 1, 0], ...pose.turn), turn([0, 0, 1], ...pose.turn)];
  const [ax, ay, az] = pose.at;
  return (v: V): V => [ax + (v[0] * x[0] + v[1] * y[0] + v[2] * z[0]) * size, ay + (v[0] * x[1] + v[1] * y[1] + v[2] * z[1]) * size, az + (v[0] * x[2] + v[1] * y[2] + v[2] * z[2]) * size];
};
type Knot = [number, number, number];
const swingTassel = (cap: Cap): Float32Array => {
  const out = new Float32Array(FRAMES * KNOTS * 3);
  const link = (cap.size * 0.46) / (KNOTS - 1);
  const start = inWorld(cap.pose(0), cap.size, overEdge(cap.side));
  let now = range(KNOTS).map((i): Knot => [start[0], start[1] + i * link, start[2]]);
  let old = now.map((p): Knot => [p[0], p[1] - 6, p[2]]);
  const SUB = 3;
  const floor = cap.ground + cap.size * 0.255;
  for (let f = 0; f < FRAMES; f++) {
    for (let s = 1; s <= SUB; s++) {
      const pose = cap.pose(f - 1 + s / SUB);
      const root = inWorld(pose, cap.size, overEdge(cap.side));
      const pull = mix(1.3, 0.62, soft(f, APEX - 12, APEX + 6)); // on the way up the cap is braked as much as the cord
      const middle = inWorld(pose, cap.size, [0, 0.12, 0]);
      const next = now.map((p, i): Knot => (i === 0 ? [root[0], root[1], root[2]] : [p[0] + (p[0] - old[i][0]) * 0.955, p[1] + (p[1] - old[i][1]) * 0.955 + pull / (SUB * SUB), p[2] + (p[2] - old[i][2]) * 0.955]));
      for (let k = 0; k < 6; k++) {
        for (let i = 1; i < KNOTS; i++) {
          const [a, b] = [next[i - 1], next[i]];
          const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
          const d = Math.hypot(dx, dy, dz) || 1;
          const m = (d - link) / d / (i === 1 ? 1 : 2);
          if (i > 1) { a[0] += dx * m; a[1] += dy * m; a[2] += dz * m; }
          b[0] -= dx * m; b[1] -= dy * m; b[2] -= dz * m;
        }
        for (let i = 1; i < KNOTS; i++) { // it lies on the ground, and beside the head part, not in it
          const p = next[i];
          if (f > APEX && p[1] > floor) p[1] = floor;
          const [dx, dz] = [p[0] - middle[0], p[2] - middle[2]];
          const d = Math.hypot(dx, dz) || 1;
          const push = d < cap.size * 0.4 ? (cap.size * 0.4 - d) * 0.3 * soft(cap.size * 0.24 - Math.abs(p[1] - middle[1]), 0, cap.size * 0.12) : 0;
          p[0] += (dx / d) * push; p[2] += (dz / d) * push;
        }
      }
      old = now; now = next;
    }
    now.forEach((p, i) => out.set(p, (f * KNOTS + i) * 3));
  }
  return out;
};
/** The knots of a tassel at any moment; when all lies still, a breeze moves the end of it. */
export const tasselAt = (table: Float32Array, story: number, t: number, i: number, size: number): V[] => {
  const at = Math.min(FRAMES - 1.001, Math.max(0, story));
  const f = Math.floor(at);
  return range(KNOTS).map((j): V => {
    const q = (f * KNOTS + j) * 3;
    const value = (n: number) => mix(table[q + n], table[q + KNOTS * 3 + n], at - f);
    const air = 0.035 * size * (j / (KNOTS - 1)) ** 1.5 * soft(t, 60, 120);
    return [value(0) + air * Math.sin(t * 0.055 + i * 1.7 - j * 0.35), value(1), value(2) + air * Math.cos(t * 0.047 + i * 2.3 - j * 0.35)];
  });
};

export type Flying = { cap: Cap; tassel: Float32Array };
/** Caps with their tassels. Worked out once for a page, however often it is drawn. */
const FLOCKS = new Map<string, Flying[]>();
const remember = (key: string, build: () => Cap[]) => {
  const known = FLOCKS.get(key);
  if (known) return known;
  const flock = build().map((cap): Flying => ({ cap, tassel: swingTassel(cap) }));
  if (FLOCKS.size > 40) FLOCKS.clear();
  FLOCKS.set(key, flock);
  return flock;
};
export const crowdOf = (field: Field) => remember(JSON.stringify(field), () => buildCrowd(field));
export const ringOf = (W: number, isShort: boolean, size: number) => remember(`${W} ${isShort} ${size.toFixed(2)}`, () => buildRing(W, isShort, size));
