import { soft } from "./calm";

/** Delivery drone, ticks of the story: rotors start, it rises, hovers and drifts a little, comes down, rotors stop. For ever. */
const FIRST = 8;
const EVERY = 306;
const [UP, RISE, SINK, DOWN] = [[2, 42], [30, 104], [196, 276], [266, 302]];
const PEAK = 36; // degrees per tick; with these times a round makes a whole number of half turns
const nowAt = (t: number) => (t < FIRST ? 0 : (t - FIRST) % EVERY);
const speedOf = (now: number) => soft(now, UP[0], UP[1]) * (1 - soft(now, DOWN[0], DOWN[1]));
/** Speed of the rotors, 0 to 1. */
export const speedAt = (t: number) => speedOf(nowAt(t));
/** Area below `soft` from its start to now. */
const areaOf = (now: number, a: number, b: number) => { const p = Math.min(1, Math.max(0, (now - a) / (b - a))); return (b - a) * (2.5 * p ** 4 - 3 * p ** 5 + p ** 6) + Math.max(0, now - b); };
const WHOLE = Math.round((PEAK * ((DOWN[0] + DOWN[1]) / 2 - (UP[0] + UP[1]) / 2)) / 180) * 180;
/** Angle of the blades in degrees. */
export const bladeAt = (t: number) => { const now = nowAt(t); return (WHOLE * (areaOf(now, UP[0], UP[1]) - areaOf(now, DOWN[0], DOWN[1]))) / ((DOWN[0] + DOWN[1]) / 2 - (UP[0] + UP[1]) / 2); };
const liftOf = (now: number) => soft(now, RISE[0], RISE[1]) * (1 - soft(now, SINK[0], SINK[1]));
/** Height, 0 on the pad to 1. */
export const liftAt = (t: number) => liftOf(nowAt(t));
/** Way to the side and how much it leans for it (degrees). */
export const driftAt = (t: number) => {
  const now = nowAt(t);
  const p = Math.min(1, Math.max(0, (now - RISE[0]) / (SINK[1] - RISE[0])));
  const calm = Math.sin(Math.PI * p) ** 2;
  return { x: 8 * calm * Math.sin(2 * Math.PI * p), y: 4 * calm * Math.sin(4 * Math.PI * p), lean: 5 * calm * Math.sin(2 * Math.PI * p + 0.6) };
};
