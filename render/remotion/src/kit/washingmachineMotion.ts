import { type Spot } from "./homeSpace";
import { type Way, along } from "./homeWay";
import type { Vec3 } from "./physics";
import { cruise, soften } from "./softSteps";

/** A token sets the machine free, the dial turns, water and suds rise, the clothes tumble; the door opens and they go to the basket. */
const { sin, cos, PI, max } = Math;
/** Middle of the door on the front of the machine. */
export const DOOR = { x: 2, y: 29, z: 20, r: 17 } as const;
const TOKEN_WAY: Way = [[12, 34, [52, 80, -22]], [32, 48, [52, 58, -22]]];
export const tokenAt = along([17, 63.2, 4], TOKEN_WAY);
/** 0 = lies flat, 1 = stands upright and falls into the slot. */
export const tokenUpright = (t: number) => soften(t, 12, 30);
export const freeAt = (t: number) => soften(t, 46, 56);
export const dialAt = (t: number) => 130 * soften(t, 52, 74) + 230 * soften(t, 176, 204);
export const waterAt = (t: number) => soften(t, 66, 104) * soften(t, 204, 174);
export const powerAt = (t: number) => soften(t, 76, 100) * soften(t, 202, 178);
/** Turns of the drum: whole ones, so that the clothes end where they began. */
const TURNS = 2;
export const turnsAt = (t: number) => TURNS * cruise(t, 76, 202, 24);
/** Degrees. */
export const doorAt = (t: number) => 118 * soften(t, 204, 232);
export const lampAt = (t: number, i: number) => soften(t, 74 + i * 42, 84 + i * 42);

const REST: Spot[] = [[-5, -5.2], [5.2, -4.8], [0.2, -2]];
const RISE = 0.62; // share of a round in which the drum lifts a piece; then it falls
/** Place of a piece of clothing in the drum: lifted along the wall on the right, falling through the middle. */
const tumbled = (i: number, turns: number): Spot => {
  const s = (turns + i / 3) % 1;
  const [from, till, r] = [-105, 62, 7];
  const at = (deg: number): Spot => [r * cos((deg * PI) / 180), r * sin((deg * PI) / 180)];
  if (s < RISE) return at(from + (till - from) * (s / RISE));
  const q = (s - RISE) / (1 - RISE);
  const [a, b] = [at(till), at(from)];
  return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q * q];
};
export const clothAt = (i: number, t: number): Spot => {
  const p = powerAt(t);
  const [u, v] = tumbled(i, turnsAt(t));
  return [REST[i][0] * (1 - p) + u * p, REST[i][1] * (1 - p) + v * p];
};
export const turnOfCloth = (i: number, t: number) => [-24, 20, 8][i] - 360 * turnsAt(t);
/** The upper piece goes first; each comes down into the basket from above. */
const LEAVES = [250, 268, 232];
const HEAP: Vec3[] = [[50.4, 16.5, 20], [59.8, 16.5, 20], [55, 21, 14]];
export const leavesAt = (i: number) => LEAVES[i];
export const flightAt = (i: number, t: number) => {
  const from = LEAVES[i];
  const start: Vec3 = [DOOR.x + REST[i][0], DOOR.y + REST[i][1], DOOR.z];
  return { place: along(start, [[from, from + 14, [20, 44, 32]], [from + 7, from + 24, [HEAP[i][0], 38, HEAP[i][2]]], [from + 17, from + 36, HEAP[i]]])(t), turn: turnOfCloth(i, 210) + [34, -30, -14][i] * soften(t, from, from + 30) };
};
/** Soap bubbles that rise for ever once the machine has washed: place above the machine 0..1, size 0..1. */
export const bubbleAt = (i: number, t: number) => { const s = max(0, t - 96 - i * 38) / 150; const q = s % 1; return { up: q, size: s > 0 ? soften(q, 0, 0.16) * soften(q, 1, 0.9) : 0, sway: sin(t / 19 + i * 2) }; };
