import { soft } from "./calm";

/**
 * Car on a two-post lift, ticks of the story: up, the roller table takes the front wheel, lets it roll away, brings the other one, the new
 * wheel is turned by hand once, the car comes down and its lamps are tested for ever.
 */
export const WHEEL = 9.2; // radius of a tyre
export const LIFT = 33; // way of the car
export const AXLE = 32; // of the front wheel, along the car
export const OUT = 21; // how far the wheel comes off its hub towards us
export const TABLE_LOW = 3.4; // top of the roller table at rest
const [UP, TABLE_UP, OFF, TABLE_DOWN, AWAY, COMES, TABLE_AGAIN, ON, TABLE_REST, TURN, DOWN] = [[8, 58], [30, 64], [66, 90], [88, 114], [112, 146], [122, 156], [154, 180], [178, 202], [202, 230], [204, 242], [230, 282]];
/** Places on the floor: where the old wheel ends and where the new one waits. */
export const [LEFT_STAND, RIGHT_STAND] = [-47, 59];

export const liftAt = (t: number) => LIFT * (soft(t, UP[0], UP[1]) - soft(t, DOWN[0], DOWN[1]));
/** Top of the roller table. It comes to the height at which the tyre of the raised car just stands on it. */
export const tableAt = (t: number) => TABLE_LOW + (LIFT - TABLE_LOW) * (soft(t, TABLE_UP[0], TABLE_UP[1]) - soft(t, TABLE_DOWN[0], TABLE_DOWN[1]) + soft(t, TABLE_AGAIN[0], TABLE_AGAIN[1]) - soft(t, TABLE_REST[0], TABLE_REST[1]));

/** Height of the ground under a wheel at `x`: the table is a little higher than the floor, the tyre climbs its edge softly. */
const groundAt = (x: number, table: number) => { const far = Math.abs(x - AXLE); return table * (1 - soft(far, 5, 13)); };
export type Place = { x: number; out: number; bottom: number; roll: number };
/** The wheel that comes off. */
export const oldWheelAt = (t: number): Place => {
  const x = AXLE + (LEFT_STAND - AXLE) * soft(t, AWAY[0], AWAY[1]);
  return { x, out: OUT * soft(t, OFF[0], OFF[1]), bottom: t < OFF[0] ? liftAt(t) : groundAt(x, tableAt(t)), roll: -(x - AXLE) / WHEEL };
};
/** The wheel that goes on; at the end it is turned once and comes down with the car. */
export const newWheelAt = (t: number): Place => {
  const x = RIGHT_STAND + (AXLE - RIGHT_STAND) * soft(t, COMES[0], COMES[1]);
  return { x, out: OUT * (1 - soft(t, ON[0], ON[1])), bottom: t >= ON[1] ? liftAt(t) : groundAt(x, tableAt(t)), roll: -(x - AXLE) / WHEEL - 2 * Math.PI * 0.8 * soft(t, TURN[0], TURN[1]) };
};
/** Is a wheel still or already on its hub (drawn with the car), or in front of it? */
export const isOldOn = (t: number) => t <= OFF[0];
export const isNewOn = (t: number) => t >= ON[1];
/** Lamps of the car: tested at the end, they swell and fade. */
export const lampsAt = (t: number) => soft(t, 280, 300) * (0.6 + 0.4 * Math.cos((t - 300) / 17));
/** The lamp of the control box: green while the lift stands, yellow while it moves. */
export const movesAt = (t: number) => soft(t, UP[0] - 4, UP[0] + 6) * (1 - soft(t, UP[1] - 4, UP[1] + 8)) + soft(t, DOWN[0] - 4, DOWN[0] + 6) * (1 - soft(t, DOWN[1] - 4, DOWN[1] + 8));
/** Air hose and hanging things sway a little for ever. */
export const swayAt = (t: number) => Math.sin(t / 21) * 0.5 + Math.sin(t / 37) * 0.5;
