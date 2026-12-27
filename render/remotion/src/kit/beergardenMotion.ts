import { soften } from "./softSteps";

/**
 * Beer garden under a chestnut. The brass tap of the barrel is turned, beer runs into the mug, foam rises, the tap closes, the mug slides
 * over to its mat beside the pretzels. Then the lights in the tree come on, one after another. After that only the wind is left: leaves,
 * spots of sun on the gravel, petals that sail down, bubbles in the glass.
 */
const { sin, max } = Math;
export const wind = (t: number) => sin(t / 27) * 0.6 + sin(t / 12.4 + 1) * 0.28 + sin(t / 7.1 + 2) * 0.12;
const [OPEN, SHUT] = [16, 92];
/** 0 = the handle of the tap stands across, 1 = it is turned open. */
export const handleAt = (t: number) => soften(t, OPEN, OPEN + 14) - soften(t, SHUT, SHUT + 14);
/** The stream begins at the nose and reaches the glass a moment later; at the end it leaves the nose first. */
export const streamAt = (t: number) => ({ head: soften(t, OPEN + 8, OPEN + 20), tail: soften(t, SHUT + 4, SHUT + 16) });
/** How full the glass is with beer; the foam grows on it and stands over the rim at last. */
export const beerAt = (t: number) => soften(t, OPEN + 14, SHUT + 14);
export const foamAt = (t: number) => soften(t, OPEN + 22, SHUT + 24);
export const slideAt = (t: number) => soften(t, SHUT + 26, SHUT + 66);
/** Bulb i of n comes on, then breathes slowly. */
export const bulbAt = (t: number, i: number, n: number) => soften(t, 158 + (i / n) * 48, 172 + (i / n) * 48) * (0.88 + 0.12 * sin(t / 19 + i * 2.1));
/** Swing of the pretzel on its peg, in degrees; the mug that arrives gives it a little push of air. */
export const pretzelSwing = (t: number) => 2.2 * wind(t) + 4 * Math.exp(-max(0, t - 140) / 40) * sin((t - 140) / 8) * soften(t, 136, 150);
