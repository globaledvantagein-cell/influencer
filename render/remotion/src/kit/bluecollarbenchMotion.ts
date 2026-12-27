import { loop, soft } from "./calm";
import { cruise } from "./softSteps";

/** Plumber's bench, ticks of the story: the cutter goes round the pipe, the end drops, the fitting is pushed on, the gauge climbs into the green. */
const [CUT, DROP, ASIDE, PUSH, PRESSURE] = [[12, 90], [91, 101], [94, 116], [112, 146], [150, 188]];
/** Angle of the cutter round the pipe, radians: two whole turns. */
export const turnAt = (t: number) => -4 * Math.PI * cruise(t, CUT[0], CUT[1], 18);
/** Depth of the groove, 0 to 1. */
export const grooveAt = (t: number) => soft(t, CUT[0] + 8, CUT[1]);
/** Fall of the end that was cut off: 0 on the pipe, 1 on the bench. */
export const dropAt = (t: number) => { const p = Math.min(1, Math.max(0, (t - DROP[0]) / (DROP[1] - DROP[0]))); return p * p; };
/** It rolls a little towards us after it has landed. */
export const rollAt = (t: number) => { const p = Math.min(1, Math.max(0, (t - DROP[1]) / 34)); return 1 - (1 - p) ** 3; };
export const asideAt = (t: number) => soft(t, ASIDE[0], ASIDE[1]);
export const pushAt = (t: number) => soft(t, PUSH[0], PUSH[1]);
/** Needle of the gauge, 0 to 1; it goes on breathing very little. */
export const pressureAt = (t: number) => soft(t, PRESSURE[0], PRESSURE[1]) * (1 + 0.012 * Math.sin((t - PRESSURE[1]) / 15));
export const tightAt = (t: number) => soft(t, PRESSURE[1] - 8, PRESSURE[1] + 12);
/** Plumb line on the wall, degrees: it swings for ever, a little less wide than at first. */
export const swingAt = (t: number) => (3.2 + 2.4 * Math.exp(-t / 90)) * Math.cos(t / 11.5);
/** Light that wanders over the glass of the gauge, 0 to 1. */
export const sheenAt = (t: number) => loop(t, 196, 150);
export const bubbleAt = (t: number) => Math.sin(t / 38);
