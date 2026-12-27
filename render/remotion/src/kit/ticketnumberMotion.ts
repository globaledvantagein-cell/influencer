import { soft } from "./calm";

/** Waiting number, ticks of the story: the field on the screen lights up, the paper comes out, the board counts on until it shows the same number. */
const PRESS = [12, 34];
const PAPER = [28, 66];
const STEPS = [76, 108, 140]; // the board changes
const STEP_LONG = 14;
export const NUMBERS = ["41", "42", "43", "44"];
export const COUNTERS = ["2", "5", "1", "3"];
export const pressAt = (t: number) => soft(t, PRESS[0], PRESS[0] + 8) * (1 - soft(t, PRESS[1] - 10, PRESS[1]));
export const paperAt = (t: number) => soft(t, PAPER[0], PAPER[1]);
/** Which number the board shows: 0 to 3, passing over softly. */
export const boardAt = (t: number) => STEPS.reduce((sum, at) => sum + soft(t, at, at + STEP_LONG), 0);
/** Both numbers are the same: 0 to 1. */
export const calledAt = (t: number) => soft(t, STEPS[2] + 8, STEPS[2] + 26);
/** The arrow wanders on and on, once in two seconds. */
export const wanderAt = (t: number, i: number) => (0.5 + 0.5 * Math.cos((t / 60) * 2 * Math.PI - i * 1.5)) ** 2;
/** The paper hangs free and moves a little in the air. */
export const breatheAt = (t: number) => Math.sin(t / 27) * 0.5;
