import type { Vec3 } from "./physics";
import { along } from "./homeWay";
import { soften } from "./softSteps";

/**
 * The flap goes up, the light inside comes on, then the string of lights from left to right. The ladle dips into the kettle and fills two
 * mugs. After that: steam, hearts that swing in the wind, snow.
 */
const { sin, max } = Math;
/** Degrees: 0 = shut, 94 = a small roof over the counter. */
export const flapAt = (t: number) => 94 * soften(t, 12, 48) + 0.5 * sin(max(0, t - 48) / 27) * soften(t, 48, 80);
/** While the flap is shut kettle, mugs and cones stand further inside; then they slide forward on the counter. */
export const insideAt = (t: number) => -22 * (1 - soften(t, 34, 66));
/** Snow that stays on the open flap. */
export const coverAt = (t: number) => soften(t, 110, 420);
export const glowAt = (t: number) => soften(t, 16, 44) * (0.96 + 0.04 * sin(t / 19));
/** Brightness of bulb i of n: they come on one after another, then breathe slowly, neighbours not at the same time. */
export const bulbAt = (t: number, i: number, n: number) => soften(t, 44 + (i / n) * 44, 54 + (i / n) * 44) * (0.84 + 0.16 * sin(t / 17 + i * 2.1));
export const starTurn = (t: number) => 5 * sin(t / 44);
/** Swing of a heart on its ribbon, in degrees. The air of the flap gives them the first push. */
export const heartSwing = (t: number, i: number) => 9 * Math.exp(-max(0, t - 40) / 46) * sin((t - 40) / 9 + i * 0.5) * soften(t, 22, 44) + 2.4 * sin(t / 25 + i * 1.3);

/** The ladle: place of its bowl, tilt and stream. `KETTLE` and `MUGS` are places of the surface in each. */
export const KETTLE: Vec3 = [31, 55, 1];
export const MUGS: Vec3[] = [[8, 49.6, 6], [-8, 49.6, 6]];
const [FIRST, SECOND] = [92, 148];
const over = ([x, y, z]: Vec3): Vec3 => [x + 2.6, y + 11, z];
const high: Vec3 = [KETTLE[0], 67, 3];
const low: Vec3 = [KETTLE[0] + 1, 55, 1];
export const ladleAt = along(low, [
  [FIRST, FIRST + 16, high], [FIRST + 10, FIRST + 28, over(MUGS[0])], [FIRST + 42, FIRST + 58, high], [FIRST + 50, SECOND + 6, low],
  [SECOND + 8, SECOND + 22, high], [SECOND + 16, SECOND + 38, over(MUGS[1])], [SECOND + 52, SECOND + 70, high], [SECOND + 62, SECOND + 82, low],
]);
const pour = (t: number, from: number) => soften(t, from, from + 10) - soften(t, from + 14, from + 24);
const [POUR1, POUR2] = [FIRST + 24, SECOND + 34];
export const tiltAt = (t: number) => pour(t, POUR1) + pour(t, POUR2);
/** How full a mug is. */
export const fullAt = (t: number, i: number) => soften(t, (i ? POUR2 : POUR1) + 7, (i ? POUR2 : POUR1) + 22);
/** Strength of the stream into mug i. */
export const streamAt = (t: number, i: number) => { const from = i ? POUR2 : POUR1; return soften(t, from + 5, from + 10) - soften(t, from + 16, from + 21); };
export const steamAt = (t: number, i: number) => soften(t, (i ? POUR2 : POUR1) + 16, (i ? POUR2 : POUR1) + 50);
export const kettleSteam = (t: number) => soften(t, 40, 80);
