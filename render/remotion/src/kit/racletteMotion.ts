import { along } from "./homeWay";
import { soften } from "./softSteps";

/**
 * Raclette on the table. The coil begins to glow, a pan with a slice of cheese slides under it, the cheese melts and bubbles, the pan comes
 * out, tips over the plate and the cheese runs over the potatoes; the pan goes back to the table. After that everything goes on sizzling:
 * bubbles in the other pans, steam, a glow that breathes.
 */
const { sin } = Math;
/** Brightness of the coil. */
export const glowAt = (t: number) => soften(t, 6, 44) * (0.94 + 0.06 * sin(t / 17));

/* ---------------------------------------------------------------- the pan that travels */
export const [PAN_X, PAN_IN, PAN_OUT] = [-16, -10, 21];
export const TRAY = 6.6;
const [IN, OUT, POUR] = [30, 124, 168];
export const panPlace = along([PAN_X, 0, PAN_OUT], [
  [IN - 14, IN + 2, [PAN_X, TRAY + 0.8, PAN_OUT]], [IN - 2, IN + 24, [PAN_X, TRAY, PAN_IN]],
  [OUT, OUT + 24, [PAN_X, TRAY + 1, PAN_OUT]], [OUT + 18, OUT + 44, [-42, 36, 21]],
  [POUR + 50, POUR + 76, [PAN_X, 7, PAN_OUT]], [POUR + 70, POUR + 86, [PAN_X, 0, PAN_OUT]],
]);
/** Tilt over its left edge, in degrees. */
export const panTilt = (t: number) => 64 * (soften(t, POUR, POUR + 24) - soften(t, POUR + 44, POUR + 66));
/** While it is on the tray it is behind the front of the device. */
export const isInside = (t: number) => t < OUT + 22;

/* ---------------------------------------------------------------- cheese: 0 = a slice, 1 = melted */
export const meltAt = (pan: number, t: number) => [soften(t, IN + 28, IN + 92), 0.7 + 0.3 * soften(t, 10, 80), soften(t, 16, 100)][pan];
/** How far the cheese has left the pan, how long the ribbon hangs, when its end has dropped, how much lies on the potatoes. */
export const leftPan = (t: number) => soften(t, POUR + 14, POUR + 46);
export const ribbonHead = (t: number) => soften(t, POUR + 13, POUR + 23);
export const ribbonTail = (t: number) => soften(t, POUR + 39, POUR + 49);
export const onPlate = (t: number) => soften(t, POUR + 20, POUR + 54);
/** Size of a bubble, 0 .. 1: it grows, bursts softly and comes again, each in its own time. */
export const bubbleAt = (t: number, i: number) => Math.max(0, sin(t / (6.2 + (i % 4)) + i * 2.1));
/** Small sizzling of the food on the top plate. */
export const sizzle = (t: number, i: number) => 0.28 * sin(t / 3.1 + i * 1.9) * glowAt(t);
