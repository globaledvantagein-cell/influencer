import { pick, range } from "../vfxTools";
import type { Point } from "./pack03Neon";

/**
 * A rose window and the picture its light paints on the floor. Window lengths: 1 unit of the object's board, middle = 0, up = positive y.
 *  - Twelvefold like the great rose windows: a middle flower, twelve petals, a ring of 24 foiled circles, pale grisaille glass inside
 *    and deep colours outside.
 *  - Sunbeams are parallel: a point of the window at height h lands h / tan(elevation) in front of the wall. So the picture is the
 *    window upside down, stretched, and it wanders against the sun.
 *  - The sun is half a degree wide: every edge is blurred by 1/107 of the way the light has gone, more at the far (front) end.
 */
export const ROSE = { x: 100, y: 91, r: 124, scale: 0.965 };
export const GLASS = ["#D91F33", "#1D4FD6", "#FFB92E", "#17A05C", "#7B3FBF", "#5FB2FA", "#FFEFC2"];
export type Pane = { shape: Point[]; hole?: Point[]; color: number; mid: Point; bornAt: number };

const polar = (r: number, a: number): Point => [Math.sin(a) * r, Math.cos(a) * r];
const DOZEN = (Math.PI * 2) / 12;
const round = (mid: Point, r: (a: number) => number, n: number): Point[] => range(n).map((i) => { const a = (i / n) * Math.PI * 2; return [mid[0] + Math.sin(a) * r(a), mid[1] + Math.cos(a) * r(a)]; });
/** A petal between two radii: narrow at the inner end, a round arch at the outer one; `from`..`to` = the part of its length. */
const petal = (at: number, inner: number, outer: number, wide: number, from = 0, to = 1): Point[] => {
  const half = (k: number) => wide * (k < 0.72 ? 0.42 + 0.58 * Math.sin((k / 0.72) * (Math.PI / 2)) : Math.sqrt(Math.max(0, 1 - ((k - 0.72) / 0.28) ** 2)));
  const side = range(13).map((i) => from + ((to - from) * i) / 12);
  const point = (k: number, s: number): Point => { const [r, w] = [inner + (outer - inner) * k, half(k) * s]; return [Math.sin(at) * r + Math.cos(at) * w, Math.cos(at) * r - Math.sin(at) * w]; };
  return [...side.map((k) => point(k, -1)), ...[...side].reverse().map((k) => point(k, 1))];
};
const wedge = (a: number, half: number, r0: number, r1: number, isPointingOut: boolean): Point[] => (isPointingOut
  ? [polar(r0, a - half), polar(r0 + 0.6, a), polar(r0, a + half), polar(r1, a)]
  : [polar(r1, a - half), polar(r1 + 1.2, a), polar(r1, a + half), polar(r0, a)]);
const made = (): Pane[] => {
  const out: Pane[] = [];
  const add = (color: number, shape: Point[], hole?: Point[]) => {
    const mid: Point = [shape.reduce((s, p) => s + p[0], 0) / shape.length, shape.reduce((s, p) => s + p[1], 0) / shape.length];
    const turn = (Math.atan2(mid[0], mid[1]) / (Math.PI * 2) + 1) % 1;
    out.push({ color, shape, hole, mid, bornAt: 8 + turn * 26 + Math.hypot(...mid) * 0.12 + pick(out.length, "pane") * 5 });
  };
  add(2, round([0, 0], () => 7, 16));
  range(6).forEach((i) => add(i % 2 ? 5 : 0, petal(i * 2 * DOZEN, 8.5, 21, 5.4)));
  range(12).forEach((i) => {
    const a = i * DOZEN;
    add(i % 2 ? 6 : 5, petal(a, 24, 51, 6.2, 0, 0.62));
    add(i % 2 ? 1 : 4, petal(a, 24, 51, 6.2, 0.68, 1));
    add(i % 3 ? 2 : 3, wedge(a + DOZEN / 2, 0.13, 34, 52, false));
    const b = a + DOZEN / 2;
    add(6, petal(b, 55, 89, 10.4, 0, 0.36));
    add(i % 2 ? 0 : 1, petal(b, 55, 89, 10.4, 0.4, 0.7));
    add(i % 2 ? 2 : 5, petal(b, 55, 89, 10.4, 0.74, 1));
    add(i % 2 ? 3 : 4, wedge(a, 0.1, 62, 88, false));
  });
  range(24).forEach((i) => {
    const a = (i * DOZEN) / 2;
    const mid = polar(104.5, a);
    const foil = (k: number) => (b: number) => k * (0.72 + 0.28 * Math.abs(Math.cos(2 * (b - a))) ** 0.7);
    add([1, 0, 1, 3][i % 4], round(mid, () => 11.2, 24), round(mid, foil(9.2), 24));
    add([2, 5, 2, 6][i % 4], round(mid, foil(8), 24));
    add(i % 2 ? 0 : 4, wedge(a + DOZEN / 4, 0.055, 108, 116.6, false));
    add(i % 2 ? 2 : 1, wedge(a + DOZEN / 4, 0.055, 92.5, 101, true));
  });
  return out;
};
let panes: Pane[] | null = null;
export const panesOf = () => (panes ??= made());

const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** How far a pane is set in: 0 = not there, then a small overshoot, 1 = sits in its lead. */
export const setIn = (pane: Pane, t: number) => { const age = t - pane.bornAt; return age <= 0 ? 0 : 1 - Math.exp(-age / 3) * Math.cos(age * 0.5); };
/** The sun behind the window: it comes from the left, wanders and slows down; a cloud passes once. `up` = tangent of its height. */
export const sunAt = (t: number) => {
  const way = 1 - Math.exp(-Math.max(0, t - 46) / 95);
  const cloud = 0.5 * Math.exp(-(((t - 128) / 13) ** 2));
  return { x: -98 + 178 * way, y: 26 + 34 * Math.sin(way * 2.2), light: smooth((t - 46) / 26) * (1 - cloud), side: 0.62 - 1.12 * way, up: 0.8 + 0.3 * way };
};
/** The floor seen with one eye: `across` and `away` on the ground (away 0 = the middle of the round floor, 1 = its far edge). */
export type Room = { x: number; horizon: number; far: number; near: number; half: number };
export const floorPoint = (room: Room, across: number, away: number): Point => {
  const ratio = (room.near - room.horizon) / (room.far - room.horizon);
  const [mid, r] = [(1 + ratio) / 2, (ratio - 1) / 2]; // distances from the eye, the near edge = 1
  const z = mid + away * r;
  return [room.x + ((across * r * mid) / z) * (room.half / r), room.horizon + (room.near - room.horizon) / z];
};
/** Where the light through a point of the window falls on the round floor (its radius = 1). */
export const landsAt = ([x, y]: Point, sun: ReturnType<typeof sunAt>): Point => {
  const high = (y + ROSE.r) / (2 * ROSE.r); // 0 = foot of the window, 1 = its top
  return [(x / ROSE.r) * 0.9 + sun.side * (high - 0.1), 0.9 - (1.56 * high) / sun.up];
};
