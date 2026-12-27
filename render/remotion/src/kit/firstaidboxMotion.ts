import { along } from "./homeWay";
import { cruise, soften } from "./softSteps";

/**
 * Snaps and lid open, the packs come up, a bandage rolls out over the road; the bars of the warning triangle rise and meet; the vest
 * unrolls over the crash barrier and opens. After that the light of a passing car runs over all reflecting bands, again and again.
 */
const { sin, max } = Math;
/** Degrees: 0 = shut, 158 = hanging down. */
export const snapAt = (t: number, i: number) => 158 * soften(t, 8 + i * 5, 22 + i * 5);
/** Degrees: 0 = shut, 106 = leaning back. */
export const lidAt = (t: number) => 106 * soften(t, 20, 54) - 2.2 * sin(max(0, t - 54) / 7) * Math.exp(-max(0, t - 54) / 14);
export const riseAt = (t: number) => soften(t, 34, 64);

/** The bandage: out of the case in a bend, down on the road, then it rolls to the right. */
const [HOP, ROLL, STOP] = [62, 90, 134];
export const BANDAGE_FROM = 6;
export const BANDAGE_WAY = 32;
export const bandagePlace = along([-8, 14, 16], [[HOP, HOP + 16, [-3, 38, 19]], [HOP + 9, ROLL - 1, [BANDAGE_FROM, 6.3, 24.5]]]);
export const bandageAt = (t: number) => cruise(t, ROLL, STOP, 16);

export const feetAt = (t: number) => soften(t, 74, 94);
/** Degrees of the two bars above the lower one; they stand at 60 when their ends meet. */
export const barAt = (t: number, i: number) => 60 * soften(t, 88 + i * 7, 126 + i * 3);
export const fieldAt = (t: number) => soften(t, 108, 134);

/** How far the vest has unrolled downwards, and how far its sides have opened (degrees left to go). */
export const unrollAt = (t: number) => soften(t, 122, 156);
export const sideAt = (t: number, i: number) => 176 * (1 - soften(t, 150 + i * 6, 182 + i * 6));
/** Wind in the vest, more towards its lower edge (`down` 0..1). */
export const windAt = (t: number, down: number) => down * down * (1.5 * sin(t / 24 - down * 2.2) + 0.5 * sin(t / 13 - down * 3)) * soften(t, 150, 200);

/** The light of a passing car: its place on the picture from left to right, once in 6 seconds. */
const [FIRST, EVERY, LONG] = [196, 180, 84];
export const beamAt = (t: number) => { const q = t < FIRST ? 0 : (t - FIRST) % EVERY; return { x: -40 + (280 * Math.min(q, LONG)) / LONG, power: t < FIRST ? 0 : soften(q, 0, 12) * soften(q, LONG, LONG - 12) }; };
