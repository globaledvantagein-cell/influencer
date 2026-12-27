import { along } from "./homeWay";
import { soften } from "./softSteps";

/** The hall light goes on, the key comes, goes straight into the lock, a quarter turn, the door swings open with it, the letter comes out. */
const { sin, exp, max } = Math;
const [COME, TURN, OPEN, LETTER, REST] = [8, 50, 66, 92, 146];
export const lightAt = (t: number) => soften(t, -4, 14);
/** Way of the key in front of the lock: to the right, up, out of the door. The last part is straight into the lock. */
export const keyAway = along([46, -20, 60], [[COME, COME + 26, [0, 0, 15]], [COME + 24, TURN - 4, [0, 0, 0]]]);
export const keyTurn = (t: number) => 90 * soften(t, TURN, TURN + 13);
export const doorAngle = (t: number) => 112 * soften(t, OPEN, OPEN + 30) + 1.1 * sin(max(0, t - OPEN - 30) / 30) * soften(t, OPEN + 30, OPEN + 60);
/** The bunch on the ring swings after the key has moved and after the door has stopped. */
export const bunchSwing = (t: number) => 12 * exp(-max(0, t - 30) / 26) * sin((t - 30) / 5.4) * soften(t, 26, 34) + 13 * exp(-max(0, t - OPEN - 26) / 40) * sin((t - OPEN - 26) / 6.4) * soften(t, OPEN + 20, OPEN + 30) + 1.6 * sin(t / 24);
/** Middle of the letter, measured from the middle of the opening. */
const letter = along([0, -0.8, -6], [[LETTER, LETTER + 24, [1, 0, 30]], [LETTER + 18, REST, [62, -22, 150]]]);
export const letterAt = (t: number) => { const [x, y, z] = letter(t); const calm = soften(t, REST - 14, REST + 20); return [x + 0.6 * calm * sin(t / 33), y + 1.3 * calm * sin(t / 25), z] as [number, number, number]; };
export const letterTilt = (t: number) => -7 * soften(t, LETTER + 16, REST) + 1.4 * soften(t, REST - 14, REST + 20) * sin(t / 29);
/** It comes towards us: a little larger than the perspective alone gives. */
export const letterSize = (t: number) => 1 + 0.95 * soften(t, LETTER + 22, REST);
/** So long the letter is behind the edge of the opening. */
export const isLetterInside = (t: number) => t < LETTER + 1;
