import { soft } from "./calm";

/** Microscope, ticks of the story: the next objective turns in, the lamp comes on, the knob lifts the stage, the picture gets sharp; then the grains in the cells wander for ever. */
const [TURN, LAMP, VIEW, COARSE, FINE] = [[10, 38], [38, 50], [44, 60], [58, 98], [104, 128]];
/** The nosepiece clicks on by one of its three places. */
export const noseAt = (t: number) => 120 * soft(t, TURN[0], TURN[1]);
export const lampAt = (t: number) => soft(t, LAMP[0], LAMP[1]);
export const viewAt = (t: number) => soft(t, VIEW[0], VIEW[1]);
/** Height of the stage: 0 = low, 1 = sharp; the coarse knob goes a little too far. */
export const stageAt = (t: number) => 1.18 * soft(t, COARSE[0], COARSE[1]) - 0.18 * soft(t, FINE[0], FINE[1]);
/** How far off the picture is: 0 = sharp. */
export const blurAt = (t: number) => Math.min(1, Math.abs(1 - stageAt(t)) * 1.5);
/** Angles of the two knobs, degrees. */
export const knobsAt = (t: number) => ({ coarse: 250 * soft(t, COARSE[0], COARSE[1]), fine: 250 * soft(t, COARSE[0], COARSE[1]) - 200 * soft(t, FINE[0], FINE[1]) });
/** Way of the green grains round their cell: 0 to 1 is once round. */
export const streamAt = (t: number) => t / 620;
