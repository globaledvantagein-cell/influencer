import { along } from "./homeWay";
import { soften } from "./softSteps";

/**
 * On the screen a ticket is chosen, a bar runs while it is printed, it falls into the tray. The flap opens, the ticket comes out, turns
 * upright and goes from below into the mouth of the validator, the lamp turns green, and it comes back with a stamp.
 */
const { sin } = Math;
const [CHOOSE, PRINT, FALL, TAKE, IN, STAMP, OUT, REST] = [20, 34, 66, 92, 128, 158, 172, 206];
/** Pages of the screen slide on: 0 the list, 1 printing, 2 good journey. */
export const pageAt = (t: number) => soften(t, PRINT, PRINT + 14) + soften(t, FALL + 16, FALL + 30);
export const chosenAt = (t: number) => soften(t, CHOOSE - 10, CHOOSE);
export const printedAt = (t: number) => soften(t, PRINT + 8, FALL + 4);
/** Middle of the ticket. In the tray it lies crosswise: `turnAt` is its angle in degrees. */
const place = along([-30.2, 86, 13], [[FALL, FALL + 18, [-30.2, 49.3, 13]], [TAKE, TAKE + 12, [-30.2, 46, 30]], [TAKE + 7, IN, [22, 44, 44]], [IN - 10, IN + 12, [45, 43, 38]], [IN + 8, STAMP - 10, [45, 58, 38]], [OUT, OUT + 14, [45, 42, 38]], [OUT + 8, REST, [16, 71, 92]]]);
export const ticketAt = (t: number) => { const [x, y, z] = place(t); const calm = soften(t, REST - 10, REST + 24); return [x + 0.7 * calm * sin(t / 31), y + 1.2 * calm * sin(t / 23), z] as [number, number, number]; };
export const turnAt = (t: number) => 90 - 90 * soften(t, TAKE + 8, IN - 4) + 7 * soften(t, OUT + 10, REST) + 1.6 * soften(t, REST - 10, REST + 24) * sin(t / 27);
/** Until it is out of the tray it is seen only through the opening. */
export const isInside = (t: number) => t < TAKE;
/** Then it passes below the open flap. */
export const isUnderFlap = (t: number) => t >= TAKE && t < TAKE + 28;
export const isShown = (t: number) => t > FALL - 2;
/** The upper end is in the mouth of the validator. */
export const isInMouth = (t: number) => t > IN + 6 && t < OUT + 15;
export const flapAt = (t: number) => 74 * (soften(t, TAKE - 8, TAKE + 4) - soften(t, TAKE + 16, TAKE + 34));
export const lampAt = (t: number) => soften(t, STAMP, STAMP + 5);
export const pressAt = (t: number) => soften(t, STAMP - 6, STAMP) - soften(t, STAMP + 2, STAMP + 12);
export const isStamped = (t: number) => t > STAMP + 2;
/** The dot on the plan goes to the end of its line and back, soft at both ends. */
export const tripAt = (t: number) => 0.5 - 0.5 * Math.cos(t / 46);
export const trainShift = (t: number) => 1.4 * sin(t / 17);
