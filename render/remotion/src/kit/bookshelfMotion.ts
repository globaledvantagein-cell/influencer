import { soft } from "./calm";
import { simulate, stateAt } from "./physics";

/**
 * A library shelf, ticks of the story: the ladder rolls along its rail, two books slide out and in again, the chain of the lamp is pulled and its
 * light goes on; then the globe goes on turning. Lengths in units of the drawing.
 */
const ROLL = [10, 62];
const LADDER = { from: 41, to: -31 };
const FIRST = [54, 78, 104, 128]; // out from .. to, in from .. to
const SECOND = [84, 108, 134, 158];
const PULL = 166;
export const LIGHT = PULL + 7;

/** The ladder is pushed, rolls and comes to rest: middle of the ladder. */
export const ladderAt = (t: number) => LADDER.from + (LADDER.to - LADDER.from) * soft(t, ROLL[0], ROLL[1]);
const slide = ([a, b, c, d]: number[], t: number) => soft(t, a, b) - soft(t, c, d);
export const slidesAt = (t: number) => ({ first: slide(FIRST, t), second: slide(SECOND, t) });
/** The chain of the lamp: drawn down, let go, it swings out. */
export const chainAt = (t: number) => soft(t, PULL, PULL + 8) - soft(t, PULL + 10, PULL + 18);
const swing = simulate(160, [0.32, 0], (s, _time, dt) => { s[1] += (-0.11 * s[0] - 0.035 * s[1]) * dt; s[0] += s[1] * dt; });
export const swingAt = (t: number) => (t < PULL + 14 ? 0 : soft(t, PULL + 14, PULL + 18) * stateAt(swing, 0, t - PULL - 14));
export const lightAt = (t: number) => soft(t, LIGHT, LIGHT + 5);
/** Turn of the globe in degrees: pushed at the beginning, it goes on slowly for ever. */
export const globeAt = (t: number) => 0.9 * t + 46 * soft(t, 0, 70);
