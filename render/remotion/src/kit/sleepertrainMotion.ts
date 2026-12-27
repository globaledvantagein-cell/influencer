import { soften } from "./softSteps";

/** The upper bunk folds down, its ladder swings out, the lamps come on; night landscape. Then the sun rises, houses pass, breakfast comes. */
const { sin } = Math;
/** Degrees: 80 = folded up against the wall, 0 = a bed. */
export const bunkAt = (t: number) => 80 * (1 - soften(t, 10, 46));
/** 0 = flat under the bunk, 1 = turned down. */
export const ladderAt = (t: number) => soften(t, 44, 72);
/** 0 = pushed together, 1 = drawn out to the floor. */
export const ladderOut = (t: number) => soften(t, 58, 84);
export const dayAt = (t: number) => soften(t, 150, 250);
export const lampAt = (t: number) => soften(t, 62, 80) * (1 - soften(t, 205, 232));
/** Way of the train in artboard units: slow, so that the eye can follow every house. */
export const SPEED = 0.42;
export const wayAt = (t: number) => t * SPEED;
/** From here on houses stand at the line instead of trees. */
export const CITY_FROM = 65;
export const trayAt = (t: number) => soften(t, 222, 262);
export const steamAt = (t: number) => soften(t, 262, 294);
/** 0 = first word on the display, 1 = second; between them it is dark. */
export const wordAt = (t: number, i: number) => (i === 0 ? soften(t, 50, 62) * soften(t, 200, 188) : soften(t, 206, 218));
/** The carriage rocks very softly on its springs. */
export const rockAt = (t: number) => 0.45 * sin(t / 21) + 0.2 * sin(t / 9.4);
export const curtainAt = (t: number) => 0.9 * sin(t / 26) + 0.4 * sin(t / 15);
