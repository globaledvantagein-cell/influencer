import { between } from "../clock";
import { mix, range } from "../vfxTools";
import { between01, type Spot } from "./pack23Stage";
import { soft } from "./softMotion";

/**
 * Falling letters for `offerRain`. A letter falls like a plate in air, not like a stone: it swings from side to side, stops at the end of each
 * swing and tips over. The movement is the solution of the equations of Andersen, Pesavento and Wang (J. Fluid Mech. 541, 2005) for a thin plate
 * with its own inertia, the air it drags along, lift from its speed and from its turning, and drag.
 */
type Way = { x: Float32Array; y: Float32Array; tilt: Float32Array };
const [STEPS, PER_TICK, LENGTH] = [40, 0.21, 760]; // steps per tick, time of the plate per tick of the story, ticks that are worked out
const fallOf = (seed: number): Way => {
  const [slim, inertia] = [1 / 14, 0.24 + between01(seed, "inertia", 0, 0.14)];
  const [a11, a22, a33] = [inertia + slim ** 2, inertia + 1, 0.25 * (inertia * (1 + slim ** 2) + 0.5 * (1 - slim ** 2) ** 2)];
  let [x, y, tilt, u, v, spin] = [0, 0, between01(seed, "tilt0", -0.7, 0.7), 0, -0.4, 0];
  const way: Way = { x: new Float32Array(LENGTH), y: new Float32Array(LENGTH), tilt: new Float32Array(LENGTH) };
  const dt = PER_TICK / STEPS;
  const settleIn = 120; // ticks until the swinging is regular
  for (let t = 0; t < LENGTH + settleIn; t++) {
    if (t >= settleIn) { way.x[t - settleIn] = x; way.y[t - settleIn] = -y; way.tilt[t - settleIn] = tilt; }
    for (let i = 0; i < STEPS; i++) {
      const speed = Math.hypot(u, v) + 1e-6;
      const lift = (2 / Math.PI) * ((-1.2 * u * v) / speed + Math.PI * spin);
      const drag = (1 / Math.PI) * (1.4 - (u * u - v * v) / (speed * speed)) * speed;
      const du = (a22 * spin * v - lift * v - Math.sin(tilt) - drag * u) / a11;
      const dv = (-a11 * spin * u + lift * u - Math.cos(tilt) - drag * v) / a22;
      const dspin = (-(1 - slim ** 2) * u * v - 0.2 * (0.2 + 0.2 * Math.abs(spin)) * spin) / a33;
      x += (u * Math.cos(tilt) - v * Math.sin(tilt)) * dt; y += (u * Math.sin(tilt) + v * Math.cos(tilt)) * dt; tilt += spin * dt;
      u += du * dt; v += dv * dt; spin += dspin * dt;
    }
  }
  // sideways it stays where it is on the whole
  const drift = (way.x[LENGTH - 1] - way.x[0]) / (LENGTH - 1);
  const start = way.x[0];
  way.x.forEach((value, t) => { way.x[t] = value - start - drift * t; });
  const first = way.y[0];
  way.y.forEach((value, t) => { way.y[t] = value - first; });
  return way;
};
let ways: Way[] | undefined;
const waysOf = () => (ways ??= range(8).map(fallOf));
/** Mean speed of a way per tick, in lengths of the plate. */
const paceOf = (way: Way) => way.y[LENGTH - 1] / (LENGTH - 1);
export const swingAt = (seed: number, s: number) => {
  const way = waysOf()[seed % 8];
  const at = (s + (seed * 37) % 120) % (LENGTH - 2);
  const pace = paceOf(way);
  return { x: between(way.x, at), y: between(way.y, at) - pace * at, tilt: between(way.tilt, at), pace };
};

/* ------------------------------------------------------------------ time and camera */
export const TIMES = { slows: 26, still: 44, wakes: 104, falls: 134, orbit: [24, 124], opens: 112, letter: 132, ticks: 168 } as const;
const [FAST, STILL, CALM] = [1.05, 0.035, 0.55];
/** Speed of the story: slow motion, almost a standstill while the view turns, then calm for ever. */
const speedAt = (t: number) => mix(mix(FAST, STILL, soft(t, TIMES.slows, TIMES.still)), CALM, soft(t, TIMES.wakes, TIMES.falls));
const STORY = (() => { const table = new Float32Array(1300); for (let i = 1; i < table.length; i++) table[i] = table[i - 1] + speedAt((i - 0.5) / 2) / 2; return table; })();
export const storyAt = (t: number) => { const at = Math.max(0, t) * 2; const last = STORY.length - 1; return at < last ? between(STORY, at) : STORY[last] + ((at - last) / 2) * CALM; };
/** 1 while time stands still. */
export const stillAt = (t: number) => soft(t, TIMES.slows, TIMES.still + 6) * (1 - soft(t, TIMES.wakes - 4, TIMES.falls));
/** How far the view has turned, in radians: once more than half round, later a slow drift. */
export const yawAt = (t: number) => -0.5 + 3.75 * soft(t, TIMES.orbit[0], TIMES.orbit[1]) + 0.0022 * t;

export type Vec = readonly [number, number, number];
export type View = { yaw: number; lens: number; cx: number; cy: number; sink: number };
/** x right, y down, z towards us before the view turns. `sink` = how far the ground comes down the page per unit of depth. */
export const lookAt = ({ yaw, lens, cx, cy, sink }: View, [x, y, z]: Vec) => {
  const [side, near] = [x * Math.cos(yaw) + z * Math.sin(yaw), z * Math.cos(yaw) - x * Math.sin(yaw)];
  const k = lens / (lens - Math.min(lens * 0.6, near));
  return { x: cx + side * k, y: cy + (y + near * sink) * k, k, near };
};
export type Plate = { x: number; y: number; k: number; near: number; isFront: boolean; put: (a: number, b: number) => Spot };
/** A plate of the size 1 x 1 around a place: `head` = its direction, `tilt` = its swing, `roll` = how it hangs to one side. */
const PLATE_SINK = 0.52;
export const plateAt = (view: View, at: Vec, size: number, head: number, tilt: number, roll: number): Plate => {
  const c = lookAt(view, at);
  const [ch, sh, ct, st, cr, sr] = [Math.cos(head), Math.sin(head), Math.cos(tilt), Math.sin(tilt), Math.cos(roll), Math.sin(roll)];
  const normal: Vec = [-ch * st, -ct, -sh * st];
  const down: Vec = [ch * ct, -st, sh * ct]; // the short side swings
  const along: Vec = [-sh * cr + normal[0] * sr, normal[1] * sr, ch * cr + normal[2] * sr];
  const flat = ([x, y, z]: Vec): Spot => { const [side, near] = [x * Math.cos(view.yaw) + z * Math.sin(view.yaw), z * Math.cos(view.yaw) - x * Math.sin(view.yaw)]; return [side * c.k * size, (y * 0.86 + near * PLATE_SINK) * c.k * size]; };
  const [a, b] = [flat(along), flat(down)];
  return { ...c, isFront: a[0] * b[1] - a[1] * b[0] > 0, put: (p, q) => [c.x + a[0] * p + b[0] * q, c.y + a[1] * p + b[1] * q] };
};
