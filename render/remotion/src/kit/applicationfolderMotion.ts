import { soft } from "./calm";

/** Application folder in three parts, ticks of the story: the cover opens to the left, the second part to the right, a pen signs the letter and lies down again. */
const [LEFT, RIGHT] = [[14, 52], [42, 78]];
export const PEN = { start: 80, write: 100, end: 140, home: 160 };
const FORWARD = 36; // the open sides come towards us, degrees
const alive = (t: number, pace: number) => soft(t, RIGHT[1], RIGHT[1] + 50) * Math.sin((t - RIGHT[1]) / pace);
/** Direction of a side, seen from its hinge, degrees: 0 = to the right, -90 = towards us. */
export const leftAt = (t: number) => -(180 - FORWARD) * soft(t, LEFT[0], LEFT[1]) + 1.9 * alive(t, 37);
export const rightAt = (t: number) => -180 + (180 - FORWARD) * soft(t, RIGHT[0], RIGHT[1]) - 1.9 * alive(t, 43);
/** 0 = on the desk, 1 = at the letter. */
export const penAt = (t: number) => soft(t, PEN.start, PEN.write) - soft(t, PEN.end, PEN.home);

/* ---------------------------------------------------------------- signature: loops and waves, no name */
export type Uv = [number, number];
const WAY: Uv[] = Array.from({ length: 121 }, (_, i): Uv => {
  const k = i / 120;
  const high = k < 0.16 ? 4.6 : 1.7 + 0.8 * Math.sin(k * 23);
  const turns = k * 2 * Math.PI * 6.2;
  return [k * 20 + 1.5 * Math.sin(turns), -high * (0.5 - 0.5 * Math.cos(turns)) * (1 - 0.35 * k) + 0.6 * Math.sin(k * 5)];
}).concat([[25, -1.4], [30, -2.6]]);
const LONG = WAY.map((_, i) => (i ? Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]) : 0)).reduce<number[]>((sum, v) => [...sum, (sum[sum.length - 1] ?? 0) + v], []);
/** The signature as far as the pen has come; its last point is the tip. */
export const signedAt = (t: number): Uv[] => {
  const way = LONG[LONG.length - 1] * soft(t, PEN.write, PEN.end);
  const n = LONG.findIndex((v) => v >= way);
  if (n <= 0) return n === 0 ? [WAY[0]] : WAY;
  const k = (way - LONG[n - 1]) / (LONG[n] - LONG[n - 1] || 1);
  return [...WAY.slice(0, n), [WAY[n - 1][0] + (WAY[n][0] - WAY[n - 1][0]) * k, WAY[n - 1][1] + (WAY[n][1] - WAY[n - 1][1]) * k]];
};
/** Light that runs down the clamp rail, again and again: 0 to 1, below 0 = none. */
export const gleamAt = (t: number) => (t < 170 ? -1 : ((t - 170) % 96) / 60);
