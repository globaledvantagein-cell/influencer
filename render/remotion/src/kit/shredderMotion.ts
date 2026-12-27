import { soft } from "./calm";

/** Fixed chance: the same number for the same place, so every frame agrees. */
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 2.9) * 43758.5453; return v - Math.floor(v); };

/**
 * A paper shredder, ticks of the story: a sheet touches the rollers, they pull it in evenly, strips grow out of the cutters, are cut off, flutter down,
 * curl and settle on the heap; the second sheet is taken from the desk. Lengths in units of the drawing.
 */
export const SHEET = { w: 45, h: 60 };
export const EXIT = 50.6; // height of the cutters
export const COLUMNS = 9;
const LONG = 20; // length of a strip
const PIECES = SHEET.h / LONG;
const STARTS = [8, 94]; // when each sheet reaches the rollers
const FLY = 28;
const DELAY = 5; // from the slot down to the cutters
const FALL = 20;

/** How much of sheet `i` is gone into the slot. */
export const fedAt = (i: number, t: number) => Math.min(SHEET.h, Math.max(0, t - STARTS[i]));
/** The second sheet: 0 = on the desk, 1 = over the slot. */
export const flyAt = (t: number) => soft(t, STARTS[1] - 3 - FLY, STARTS[1] - 3);
export const isRunning = (t: number) => STARTS.some((s) => t > s - 2 && t < s + SHEET.h + 12);
/** Way the teeth of the cutters have gone: starts and stops with their weight. */
export const teethAt = (t: number) => STARTS.reduce((sum, s) => { const u = Math.min(SHEET.h + 14, Math.max(0, t - s + 2)); return sum + u - 3 * soft(u, 0, 6); }, 0);
export const lampAt = (t: number) => STARTS.reduce((sum, s) => sum + soft(t, s - 2, s + 4) - soft(t, s + SHEET.h + 8, s + SHEET.h + 20), 0);
export const LAST = STARTS[1] + SHEET.h + DELAY + FALL + 20;

/* ---------------------------------------------------------------- strips */
type Point = [number, number];
export type Strip = { sheet: number; column: number; from: number; x: number; y: number; z: number; angle: number; curl: number; wave: number; isLate: boolean };
const HALF = 30; // inner half width of the bin
const FLOOR = 9;
/** Points of a strip round its own middle: it runs along `angle` and curls. */
const shape = (long: number, angle: number, curl: number, wave: number, n = 12): Point[] => {
  const points: Point[] = [[0, 0]];
  let heading = angle - curl / 2;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    points.push([p[0] + (Math.cos(heading) * long) / n, p[1] + (Math.sin(heading) * long) / n]);
    heading += curl / n + (wave * Math.cos((i / n) * 2 * Math.PI)) / n;
  }
  const [cx, cy] = [points.reduce((s, p) => s + p[0], 0) / (n + 1), points.reduce((s, p) => s + p[1], 0) / (n + 1)];
  return points.map(([x, y]) => [x - cx, y - cy]);
};
export const STRIPS: Strip[] = STARTS.flatMap((start, sheet) => Array.from({ length: PIECES * COLUMNS }, (_, k): Strip => {
  const [piece, column] = [Math.floor(k / COLUMNS), k % COLUMNS];
  const seed = sheet * 40 + k;
  const angle = (rnd(seed, 3) - 0.5) * 2.4 - Math.PI / 2 + (rnd(seed, 4) > 0.5 ? 1.3 : -1.3);
  const [curl, wave] = [(rnd(seed, 5) > 0.5 ? 1 : -1) * (1.6 + rnd(seed, 6) * 3), (rnd(seed, 7) - 0.5) * 3];
  const outline = shape(LONG, angle, curl, wave);
  const [left, right, low] = [Math.min(...outline.map((p) => p[0])), Math.max(...outline.map((p) => p[0])), Math.min(...outline.map((p) => p[1]))];
  const wish = (rnd(seed, 1) - 0.5) * 54;
  const x = Math.min(HALF - 2 - right, Math.max(-HALF + 2 - left, wish));
  const order = (sheet * PIECES * COLUMNS + k) / (2 * PIECES * COLUMNS);
  const heap = 17 * order * (1 - 0.4 * (x / HALF) ** 2);
  return { sheet, column, from: start + DELAY + piece * LONG + (column % 3) * 1.6, x, y: 9 - 18 * order, z: FLOOR - low + heap, angle, curl, wave, isLate: sheet === 1 };
}));
/** Where a strip is at time `t`: its points [x, z] in the bin and how deep it lies; null while it is still paper. */
export const stripAt = (s: Strip, t: number): { points: Point[]; y: number } | null => {
  const age = t - s.from;
  if (age <= 0.6) return null;
  const home = (s.column - (COLUMNS - 1) / 2) * (SHEET.w / COLUMNS);
  if (age < LONG) { // still hanging in the cutters
    const curl = s.curl * 0.16 * (age / LONG) ** 2;
    const points = shape(age, -Math.PI / 2, curl, 0);
    const [dx, dz] = [home - points[0][0], EXIT + 2 - points[0][1]];
    return { points: points.map(([x, z]) => [x + dx, z + dz]), y: 0 };
  }
  const k = Math.min(1, (age - LONG) / FALL);
  const down = k * k * (1.8 - 0.8 * k);
  const settle = soft(age - LONG, 0, FALL + 14);
  const first = shape(LONG, -Math.PI / 2, s.curl * 0.16, 0);
  const [x0, z0] = [home - first[0][0], EXIT + 2 - first[0][1]];
  const points = shape(LONG, -Math.PI / 2 + (s.angle + Math.PI / 2) * settle + 0.5 * Math.sin(k * Math.PI * 2) * (1 - k), s.curl * (0.16 + 0.84 * settle), s.wave * settle);
  const [x, z] = [x0 + (s.x - x0) * settle, z0 + (s.z - z0) * down];
  // it never goes through the floor or the walls while it turns
  const [left, right, low] = [Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1]))];
  const [cx, cz] = [Math.min(HALF - 2 - right, Math.max(-HALF + 2 - left, x)), Math.max(FLOOR - low, z)];
  return { points: points.map(([a, b]) => [a + cx, b + cz]), y: s.y * settle };
};
/** Late life: the letter in its stand moves in a breath of air. Degrees. */
export const swayAt = (t: number) => 1.1 * Math.sin(t / 25) + 0.5 * Math.sin(t / 14.7);
