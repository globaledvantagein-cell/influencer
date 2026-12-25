import { outlinesOf } from "../ripplesMotion";
import { mix, pick, range } from "../vfxTools";
import type { Point } from "./pack03Neon";

/**
 * The net of light on the floor of a pool. Lengths in metres, time in frames, played at 55 % of the real speed (calm to look at).
 *  - Small waves run in all directions, each at its own speed: w = sqrt(g k). The water is their sum.
 *  - Sunlight is bent where the water is tilted: a ray lands depth x (1 - 1/1.33) x slope beside the place it would have hit.
 *  - Where neighbouring rays come together the floor is brighter by 1 / |J| (J = how much a small square of light is squeezed). Its
 *    outlines are worked out on the water and then moved down along the rays, so the folds and cusps of the real net appear.
 *  - What falls in sends out a packet of waves that runs with half the speed of its crests.
 */
const DEPTH = 1.25;
const BEND = DEPTH * (1 - 1 / 1.33);
const SLOW = 0.55 / 30;
const WAVES = range(9).map((i) => {
  const long = mix(0.44, 1.3, (i / 8) ** 1.2);
  const k = (2 * Math.PI) / long;
  const a = i * 2.4 + pick(i, "wave") * 0.7; // golden angle: no direction is preferred
  return { kx: Math.cos(a) * k, kz: Math.sin(a) * k, w: Math.sqrt(9.81 * k) * SLOW, high: 0.29 / (BEND * k * k), at: pick(i, "phase") * 6.28 };
});
export type Splash = { x: number; z: number; age: number };
type Water = { h: number; gx: number; gz: number; xx: number; zz: number; xz: number };
const RING = { k: 11, high: 0.016 };
export const waterAt = (x: number, z: number, t: number, strong: number, splash?: Splash): Water => {
  let [h, gx, gz, xx, zz, xz] = [0, 0, 0, 0, 0, 0];
  for (const { kx, kz, w, high, at } of WAVES) {
    const p = kx * x + kz * z - w * t + at;
    const c = high * strong * Math.cos(p);
    const s = high * strong * Math.sin(p);
    h += c; gx -= kx * s; gz -= kz * s; xx -= kx * kx * c; zz -= kz * kz * c; xz -= kx * kz * c;
  }
  if (splash && splash.age > 0) {
    const [dx, dz] = [x - splash.x, z - splash.z];
    const r = Math.hypot(dx, dz) + 0.02;
    const crest = Math.sqrt(9.81 / RING.k) * 30 * SLOW * (splash.age / 30);
    const far = r - crest * 0.5 - 0.1;
    const fat = 0.2 + splash.age * 0.004;
    const c = RING.high * Math.exp(-((far / fat) ** 2)) * Math.exp(-splash.age / 70) * Math.cos(RING.k * (r - crest));
    const s = RING.high * Math.exp(-((far / fat) ** 2)) * Math.exp(-splash.age / 70) * Math.sin(RING.k * (r - crest));
    const [nx, nz] = [dx / r, dz / r];
    h += c; gx -= RING.k * nx * s; gz -= RING.k * nz * s;
    xx -= RING.k ** 2 * nx * nx * c; zz -= RING.k ** 2 * nz * nz * c; xz -= RING.k ** 2 * nx * nz * c;
  }
  return { h, gx, gz, xx, zz, xz };
};
/** Where the eye sees a point of the floor through the moving water. */
export const seenAt = (x: number, z: number, t: number, strong: number, splash?: Splash): Point => { const { gx, gz } = waterAt(x, z, t, strong, splash); return [x + BEND * gx * 0.8, z + BEND * gz * 0.8]; };

export type Area = { x0: number; x1: number; z0: number; z1: number; w: number; h: number };
/** The net as outlines of equal brightness (one list per level) on the floor, and the glints on the water. `fade` = 1 full light .. 0 none. */
export const netOf = (area: Area, t: number, strong: number, levels: readonly number[], splash?: Splash, fade?: (x: number, z: number) => number) => {
  const { x0, x1, z0, z1, w, h } = area;
  const light = new Float32Array(w * h);
  const slope = new Float32Array(w * h);
  const side = new Float32Array(w * h * 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [x, z] = [mix(x0, x1, i / (w - 1)), mix(z0, z1, j / (h - 1))];
    const a = waterAt(x, z, t, strong, splash);
    const squeezed = (1 + BEND * a.xx) * (1 + BEND * a.zz) - (BEND * a.xz) ** 2;
    const n = j * w + i;
    light[n] = Math.min(7, 1 / Math.max(0.05, Math.abs(squeezed))) * (fade ? fade(x, z) : 1);
    slope[n] = a.gz + a.gx * 0.4;
    side[2 * n] = BEND * a.gx;
    side[2 * n + 1] = BEND * a.gz;
  }
  const lands = (gx: number, gy: number): Point => {
    const [i, j] = [Math.min(w - 2, Math.floor(gx)), Math.min(h - 2, Math.floor(gy))];
    const [fx, fy] = [gx - i, gy - j];
    const of = (c: 0 | 1) => { const at = (a: number, b: number) => side[2 * ((j + b) * w + i + a) + c]; return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy; };
    return [mix(x0, x1, gx / (w - 1)) + of(0), mix(z0, z1, gy / (h - 1)) + of(1)];
  };
  const pointsOf = (l: number[]) => range(l.length / 2).map((i): [number, number] => [l[2 * i], l[2 * i + 1]]);
  return {
    net: levels.map((level) => outlinesOf(light, w, h, level).filter((l) => l.length > 7).map((l) => pointsOf(l).map(([i, j]) => lands(i, j)))),
    glints: outlinesOf(slope, w, h, 0.5 * Math.max(0.35, strong)).filter((l) => l.length > 7).map((l) => pointsOf(l).map(([i, j]): Point => [mix(x0, x1, i / (w - 1)), mix(z0, z1, j / (h - 1))])),
  };
};
/** Outline of the pool, 1 = its half length: a long round shape with a soft waist at the front. */
export const poolEdge = (k: number, n = 72): Point[] => range(n).map((i) => { const a = (i / n) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const r = k * (1 + 0.035 * Math.cos(4 * a) + 0.05 * Math.cos(a - 0.6) - 0.12 * Math.exp(-(((a - 4.55) / 0.5) ** 2))); return [c * r, s * r]; });

export const DROP_IN = 46;
/** The swim ring: thrown in from the right in a parabola `high` metres high, sinks in, comes up (damped spring, 1.2 s) and drifts away slowly. */
export const ringAt = (t: number, from: Point, to: Point, high: number) => {
  const k = (t - DROP_IN + 30) / 30;
  if (k < 0) return null;
  if (k < 1) return { x: mix(from[0], to[0], k), z: mix(from[1], to[1], k), up: high * 4 * k * (1 - k) + 0.05, tilt: 38 * (1 - k), turn: k * 150 };
  const age = t - DROP_IN;
  return { x: to[0] - 0.42 * (1 - Math.exp(-age / 60)), z: to[1] + 0.08 * Math.sin(age / 45), up: -0.08 * Math.exp(-age / 14) * Math.sin(Math.min(Math.PI, age * 0.11)), tilt: 5 * Math.exp(-age / 24) * Math.sin(age * 0.1), turn: 150 + 60 * (1 - Math.exp(-age / 70)) };
};
