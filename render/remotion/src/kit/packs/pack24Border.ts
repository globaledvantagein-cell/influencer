import { mix, pick, range } from "../vfxTools";
import type { P2, Page } from "./pack24Page";
import { settleIn, soft } from "./softMotion";

/**
 * A country road in the early morning, seen by a camera that glides along it. Lengths in metres, z = along the road.
 * - Perspective of one lens: x = middle + X * f / d, y = horizon + (eye - Y) * f / d, d = distance to the camera.
 * - Barrier as it is built: a housing on each side with the motor, an arm with red and white reflecting fields that tapers to its
 *   tip, a short stub with the weight behind the pivot, a hanging grille whose rods stay upright (so it folds up against
 *   the arm by itself), lamps on the arm. It takes 1.2 to 4 s for its 90 degrees, soft at both ends.
 * - German roadside: white delineator posts with a slanting black band, a high reflector on the right, two round ones on the left;
 *   white edge lines and a broken middle line; an avenue of apple trees.
 * - Mist lies in banks at several depths. The sun warms it: the banks thin out and draw apart to both sides, the near ones first.
 */
export type Lens = { cx: number; horizon: number; f: number; eye: number; at: number };
export type Road = { half: number; arm: number; pivot: number; post: number; barrier: number };
export const roadOf = (isShort: boolean): Road => (isShort ? { half: 3.2, arm: 3.45, pivot: 3.75, post: 4.5, barrier: 14 } : { half: 2.2, arm: 1.75, pivot: 2.05, post: 2.95, barrier: 14 });
export const [LAMP, OPENS, OPEN] = [40, 50, 104];
/** Way of the camera: it waits, glides through when the barrier is up, and never quite stops. */
export const wayAt = (t: number) => 1.2 * soft(t, -10, 60) + 31 * soft(t, 62, 262) + 0.022 * Math.max(0, t - 60) ** 1 * soft(t, 60, 120);
/** On 16:9 the lens is wider, the less room the words leave: lights and barrier stay whole. */
const roomOf = ({ isShort, H, low }: Page) => (isShort ? 1 : Math.min(1, Math.max(0.55, (H - low) / 236)));
export const lensOf = (page: Page, t: number): Lens => { const [{ isShort, W, H, low }, room] = [page, roomOf(page)]; return { cx: W / 2, horizon: isShort ? mix(low, H, 0.36) : low + 92 * room, f: isShort ? 900 : 990 * room, eye: isShort ? 2.3 : 1.62, at: wayAt(t) }; };
/** [x, y, pixels of a metre there] */
export const seenBy = ({ cx, horizon, f, eye, at }: Lens) => (X: number, Y: number, z: number): readonly [number, number, number] => { const m = f / Math.max(0.6, z - at); return [cx + X * m, horizon + (eye - Y) * m, m]; };
/** The road bends far away, towards the town. */
export const bendAt = (z: number) => 0.0021 * Math.max(0, z - 52) ** 2;
/** Angle of the arms in radians. */
export const armAt = (t: number) => 1.43 * soft(t, OPENS, OPEN);
/** How far the mist has drawn apart, near banks first. */
export const mistAt = (t: number, depth: number) => soft(t, 58 + depth * 26, 150 + depth * 34);

export type Thing = { kind: "post" | "tree" | "tuft" | "flower" | "stone"; X: number; z: number; k: number; i: number };
export const thingsOf = (road: Road): Thing[] => [
  ...range(15).flatMap((i) => [-1, 1].map((s): Thing => ({ kind: "post", X: s * (road.half + 0.95), z: 5 + i * 9 + (i === 1 ? 4.5 : 0), k: 1, i }))),
  ...range(11).flatMap((i) => [-1, 1].map((s): Thing => ({ kind: "tree", X: s * (road.half + 4.4 + 1.4 * pick(i * 2 + (s > 0 ? 1 : 0), "bo-tx")), z: 21 + i * 9.5 + 3 * pick(i + s * 20, "bo-tz"), k: 0.85 + 0.35 * pick(i + s * 9, "bo-tk"), i: i * 2 + (s > 0 ? 1 : 0) }))),
  ...range(46).map((i): Thing => ({ kind: i % 3 ? "tuft" : "flower", X: (i % 2 ? 1 : -1) * (road.half + 0.7 + 5.6 * pick(i, "bo-gx") ** 1.4), z: 4 + 66 * pick(i, "bo-gz"), k: 0.7 + 0.6 * pick(i, "bo-gk"), i })),
  ...range(9).map((i): Thing => ({ kind: "stone", X: (i % 2 ? 1 : -1) * (road.half + 0.6 + 2 * pick(i, "bo-sx")), z: 7 + 50 * pick(i, "bo-sz"), k: 0.6 + 0.7 * pick(i, "bo-sk"), i })),
];

/* ------------------------------------------------ the painted background */
/** The upper edge of a range of hills over the full width: sum of a few slow waves, `rise` lifts both sides. */
export const ridgeOf = (W: number, base: number, high: number, rise: number, seed: number, steps = 60): P2[] => range(steps + 1).map((i) => {
  const u = i / steps;
  const wave = 0.5 + 0.28 * Math.sin(u * 9.2 + seed) + 0.14 * Math.sin(u * 21 + seed * 2.3) + 0.08 * Math.sin(u * 43 + seed * 5);
  const side = Math.abs(u - 0.5) * 2;
  return [u * (W + 80) - 40, base - high * wave * (0.45 + 0.55 * side) - rise * side ** 2.4];
});
/** Banks of mist: soft heaps, each belongs to one side. (0, 0) = the horizon in the middle. */
export type Bank = { side: number; depth: number; puffs: { x: number; y: number; r: number }[] };
export const banksOf = (half: number, down: number, seed: string, count = 9): Bank[] => { const s = Math.min(1, Math.max(0.4, down / 400)); return range(3).flatMap((d) => [-1, 1].map((side): Bank => ({
  side,
  depth: 2 - d,
  puffs: range(count).map((i) => ({ x: side * half * (-0.08 + 1.2 * (i / (count - 1))) + 40 * (pick(i, `${seed}x${d}${side}`) - 0.5), y: [-26 * s, 34 * s, down * (s < 1 ? 0.98 : 0.8)][d] + s * (pick(i, `${seed}y${d}${side}`) - 0.5) * [54, 56, 60][d], r: [74, 86, 118][d] * (s < 1 ? s * 1.15 : 1) * (0.72 + 0.56 * pick(i, `${seed}r${d}${side}`)) })),
}))); };
/** Mist round the object: it opens like a curtain. */
export const partAt = (t: number) => settleIn(t - 44, 76);
