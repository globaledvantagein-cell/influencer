import { loop, puff, roll, soft, toAndFro } from "./calm";

/** Solar roof, ticks of the story: the sun climbs, the light wanders over the panels, current flows down, the meter turns, the battery fills. */
const CLIMB = [10, 150];
const FILL = [34, 158];
/** Way of the sun, 0 to 1; afterwards it only floats a little. */
export const sunAt = (t: number) => soft(t, CLIMB[0], CLIMB[1]);
export const raysAt = (t: number) => t * 0.35;
/** Filling of the battery in cells, 1 to 5. */
export const batteryAt = (t: number) => 1 + 4 * soft(t, FILL[0], FILL[1]);
export const fullAt = (t: number) => soft(t, FILL[1] - 4, FILL[1] + 12);
/** Turns of the disc in the meter: it starts slowly when the sun is up. */
export const discAt = (t: number) => roll(t, 20, 70) / 78;
/** Spark number `i` of `n` on the cable: its place 0 to 1 and how bright it is. */
export const sparkAt = (t: number, i: number, n: number) => {
  const every = 84;
  const p = loop(t + (i * every) / n, 30, every);
  return { place: p, bright: puff(p, 0.4) > 0 ? Math.min(1, puff(p, 0.5) * 3) * soft(t, 24, 50) : 0 };
};
/** A small cloud drifts to the sun and back again. */
export const cloudAt = (t: number) => toAndFro(Math.max(0, t - 60), 210);
export const floatAt = (t: number) => Math.sin(t / 48);
