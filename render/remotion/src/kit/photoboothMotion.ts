import { soft } from "./calm";

/** Photo booth, ticks of the story: the curtain closes, the light swells twice, the machine works, a strip drops into the tray, the curtain opens again. */
const [CLOSE, WORK, DROP, OPEN] = [[16, 50], [56, 128], [130, 158], [166, 202]];
const FLASHES = [58, 92];
/** How far the curtain is drawn: 0 = gathered at the side, 1 = closed. */
export const curtainAt = (t: number) => soft(t, CLOSE[0], CLOSE[1]) - soft(t, OPEN[0], OPEN[1]);
/** The air it moves lets the hem swing after it; later it only breathes. */
export const hemAt = (t: number) => 2.4 * (Math.sin(Math.PI * soft(t, CLOSE[0], CLOSE[1] + 14)) - Math.sin(Math.PI * soft(t, OPEN[0], OPEN[1] + 14))) + 0.5 * Math.sin(t / 26);
/** Light for a picture, 0 to 1: it swells and fades within a second, it never switches. */
export const flashAt = (t: number) => FLASHES.reduce((sum, at) => sum + soft(t, at, at + 9) * (1 - soft(t, at + 11, at + 30)), 0);
export const workAt = (t: number) => soft(t, WORK[0], WORK[1]);
/** Way of the strip out of its slot, 0 to 1. */
export const dropAt = (t: number) => soft(t, DROP[0], DROP[1]);
export const doneAt = (t: number) => soft(t, DROP[1] - 6, DROP[1] + 6);
/** A light that wanders over the sign once in five seconds: 0 to 1, and past it for the rest. */
export const sheenAt = (t: number) => ((t + 40) % 150) / 70;
export const arrowAt = (t: number) => 0.5 - 0.5 * Math.cos((t / 60) * 2 * Math.PI);
