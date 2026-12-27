import { along } from "./homeWay";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

/**
 * Kettle grill on a balcony. The tongs turn three sausages, one after another: half a turn, and the browned side with the marks of the bars
 * lies on top. Fat drips, a flame licks up between the bars. The fourth sausage is done and goes into the roll on the table, then the tongs
 * are laid down. The coals glow and fade slowly and the smoke rises for ever.
 */
export const MIDDLE: [number, number] = [-14, 0]; // where the kettle stands
export const GRATE = 74; // height of the bars
export const FAT = 3.9; // radius of a sausage
const LIES = GRATE + 0.9 + FAT;
/** Places on the grate, from the back to the front. */
export const PLACES: Vec3[] = [[-23, LIES, -19.5], [-25, LIES, -7], [-26, LIES, 5.5], [-23, LIES, 18]];
const ROLL: Vec3 = [46, 52.6, -3]; // the sausage in its roll
const TURNS = [22, 56, 90];
const TAKE = 124;
const DONE = TAKE + 48;
export const LAID = DONE + 36;

const takenAt = along(PLACES[3], [[TAKE + 2, TAKE + 22, [-16, LIES + 20, 20]], [TAKE + 10, TAKE + 38, [46, LIES + 16, 3]], [TAKE + 28, DONE, ROLL]]);
/** Place of a sausage and its turn about its own length: 180 = the browned side is below. */
export const sausageAt = (k: number, t: number): { at: Vec3; turn: number } => {
  if (k === 3) return { at: takenAt(t), turn: 0 };
  const from = TURNS[k];
  const [x, y, z] = PLACES[k];
  return { at: [x, y + 6 * (soften(t, from + 1, from + 9) - soften(t, from + 11, from + 20)), z], turn: 180 * (1 - soften(t, from + 2, from + 18)) };
};
/** Which sausage lies between the arms of the tongs, or -1. */
export const heldAt = (t: number) => {
  const k = TURNS.findIndex((from) => t >= from - 5 && t <= from + 25);
  if (k >= 0) return k;
  return t >= TAKE - 5 && t <= DONE + 5 ? 3 : -1;
};
/** Half the distance of the two tips. */
export const gapAt = (t: number) => [...TURNS.map((from) => [from, from + 20]), [TAKE, DONE]].reduce((gap, [from, till]) => gap - 4.2 * (soften(t, from - 5, from) - soften(t, till, till + 5)), FAT + 4.6) - 5 * soften(t, DONE + 12, LAID);

const [A, B, C, D] = PLACES;
const above = ([x, y, z]: Vec3): Vec3 => [x + 8, y + 15, z + 2];
const free = along([14, GRATE + 38, 24], [
  [0, TURNS[0] - 1, A], [TURNS[0] + 22, TURNS[0] + 31, above(A)],
  [TURNS[0] + 24, TURNS[1] - 1, B], [TURNS[1] + 22, TURNS[1] + 31, above(B)],
  [TURNS[1] + 24, TURNS[2] - 1, C], [TURNS[2] + 22, TURNS[2] + 31, above(C)],
  [TURNS[2] + 24, TAKE - 1, D],
]);
const away = along(ROLL, [[DONE + 3, DONE + 18, [52, 74, 10]], [DONE + 12, LAID, [36.4, 47.6, 19.4]]]);
/** The point between the tips of the tongs. */
export const tongsAt = (t: number): Vec3 => {
  if (t >= DONE) return away(t);
  if (t >= TAKE) return sausageAt(3, t).at;
  const [x, y, z] = free(t);
  return [x, y + TURNS.reduce((up, _, k) => up + sausageAt(k, t).at[1] - LIES, 0), z];
};
/** Direction from the tips to the hinge: up to the right, flat on the table at last. */
export const tongsWay = (t: number): Vec3 => {
  const p = soften(t, DONE + 8, LAID);
  const twist = TURNS.reduce((sum, from) => sum + Math.sin(Math.PI * soften(t, from + 1, from + 19)), 0) * 0.2;
  const way = [0.66, 0.68, 0.3 + twist].map((v, i) => v + ([1, 0, 0][i] - v) * p);
  const long = Math.hypot(way[0], way[1], way[2]);
  return way.map((v) => v / long) as Vec3;
};
/** The flame that the dripping fat feeds: it comes up quickly, but softly, and dies slowly. */
export const lickAt = (t: number) => soften(t, TURNS[1] + 22, TURNS[1] + 30) * soften(t, TURNS[1] + 58, TURNS[1] + 34);
/** The way of one drop of fat, 0 .. 1; before and after it there is none. */
export const dripAt = (t: number) => (t - TURNS[1] - 12) / 11;
/** Glow of one piece of coal, 0 .. 1; every piece has its own slow breath. */
export const glowAt = (k: number, t: number) => 0.5 + 0.32 * Math.sin(t / 19 + k * 2.4) + 0.18 * Math.sin(t / 8.7 + k * 1.3);
