import { soft } from "./calm";
import { simulate, stateAt } from "./physics";

/**
 * A swivel chair, ticks of the story: its parts hover over each other and sink together one after another, the lever lets the seat go down and up,
 * the chair turns once round slowly and stays alive with a small swing. Lengths in units of the drawing.
 */
const SPRING = [8, 24];
const SEAT = [16, 36];
const BACK = [28, 50];
const ARMS = [42, 62];
const DOWN = 78;
const UP = 108;
const TURN = [112, 262];

/** How far a part still is from its place: 1 = hovering, 0 = in place. */
const away = ([from, to]: number[], t: number) => 1 - soft(t, from, to);
export const partsAt = (t: number) => ({ spring: away(SPRING, t), seat: away(SEAT, t), back: away(BACK, t), arms: away(ARMS, t) });
/** The gas spring gives way a little under every part that lands and comes back damped. */
const LANDINGS = [SEAT[1] - 3, BACK[1] - 3, ARMS[1] - 3];
const dip = simulate(60, [0, -0.62], (s, _time, dt) => { s[1] += (-0.09 * s[0] - 0.42 * s[1]) * dt; s[0] += s[1] * dt; });
/** Height of the seat over its middle place. */
export const heightAt = (t: number) => -9 * soft(t, DOWN, DOWN + 24) + 12 * soft(t, UP, UP + 28) + LANDINGS.reduce((sum, at) => sum + (t > at ? stateAt(dip, 0, t - at) : 0), 0);
/** The lever under the seat is pulled up while the seat moves. 0 to 1. */
export const leverAt = (t: number) => soft(t, DOWN - 8, DOWN) - soft(t, DOWN + 22, DOWN + 28) + soft(t, UP - 7, UP) - soft(t, UP + 26, UP + 33);
/** Degrees; the front of the chair looks to the lower left at rest. */
export const yawAt = (t: number) => -32 + 360 * soft(t, TURN[0], TURN[1]) + 13 * soft(t, TURN[1], TURN[1] + 40) * Math.sin((t - TURN[1]) / 27);
/** The back gives way a little, for ever. Degrees. */
export const leanAt = (t: number) => 1.6 * soft(t, TURN[1], TURN[1] + 40) * Math.sin((t - TURN[1]) / 19);
