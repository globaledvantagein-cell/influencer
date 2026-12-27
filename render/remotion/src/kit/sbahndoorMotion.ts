import { soften } from "./softSteps";

/**
 * A city train rolls the last bit to its stop. The button gets its green ring and goes in, the step slides out over the gap, only then the
 * leaves come out of the wall and slide apart. Later red light, the leaves close, the step goes in; after a while all of it again.
 */
const { sin, exp } = Math;
const [RELEASE, STEP, OPEN, WARN, CLOSE, PERIOD] = [34, 58, 80, 206, 228, 330];
/** Time inside one round; the first round begins with the train that rolls in. */
const round = (t: number) => (t < RELEASE ? t : RELEASE + ((t - RELEASE) % PERIOD));
/** The train comes from the right; this is how far it still has to go. */
export const rollLeft = (t: number) => 17 * (1 - soften(t, -14, 27));

/** Green ring and green strips: the door is released. */
export const greenAt = (t: number) => { const c = round(t); return soften(c, RELEASE, RELEASE + 8) * (1 - soften(c, WARN - 8, WARN)); };
/** Red strips: they swell twice before the leaves move and stay on until the door is locked. */
export const redAt = (t: number) => { const c = round(t); return soften(c, WARN, WARN + 6) * (1 - soften(c, CLOSE + 44, CLOSE + 54)) * (0.7 + 0.3 * sin((c - WARN) / 4.5)); };
export const buttonIn = (t: number) => { const c = round(t); return soften(c, STEP - 9, STEP - 4) - soften(c, STEP - 1, STEP + 6); };
export const stepOut = (t: number) => { const c = round(t); return soften(c, STEP, STEP + 20) - soften(c, CLOSE + 42, CLOSE + 62); };
/** How far the leaves stand out of the wall, and how far they have slid apart. */
export const leafOut = (t: number) => { const c = round(t); return soften(c, OPEN, OPEN + 10) - soften(c, CLOSE + 30, CLOSE + 40); };
export const leafApart = (t: number) => { const c = round(t); return soften(c, OPEN + 6, OPEN + 36) - soften(c, CLOSE, CLOSE + 32); };
/** The hanging loops go on swinging after the train has braked and calm down; a trace of it stays. */
export const loopSwing = (t: number, i: number) => 15 * exp(-Math.max(0, t - 6) / 46) * sin((t - 6) / 6.2 + i * 0.35) * soften(t, 4, 12) + 1.1 * sin(t / 19 + i * 0.8);
/** Clouds behind the far windows drift. */
export const cloudShift = (t: number) => 9 * sin(t / 160);
