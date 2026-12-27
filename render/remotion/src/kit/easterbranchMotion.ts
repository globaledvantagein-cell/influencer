import { soften } from "./softSteps";

/**
 * Easter branches in a vase. One egg after another is lifted out of the nest and hung on a twig; the twig gives way under it and comes to
 * rest, the egg swings out. Meanwhile the willow catkins come out of their brown caps and the forsythia opens. Then only a breath of air is left.
 */
const { sin, cos, exp, max } = Math;
export const air = (t: number) => sin(t / 29) * 0.62 + sin(t / 13.3 + 1) * 0.28 + sin(t / 7.7 + 2) * 0.1;
const [FIRST, EVERY, LONG] = [16, 27, 46];
/** Way of egg i: `up` out of the nest, then `over` to its twig, `down` = the loop of its ribbon goes over the twig. */
export const eggWay = (t: number, i: number) => { const from = FIRST + i * EVERY; return { up: soften(t, from, from + 22), over: soften(t, from + 12, from + LONG - 5), down: soften(t, from + LONG - 12, from + LONG) }; };
const hung = (t: number, i: number) => t - (FIRST + i * EVERY + LONG - 6);
/** Weight of egg i on its twig: 0 = none, 1 = at rest; it overshoots a little when the egg is let go. */
export const loadAt = (t: number, i: number) => { const q = max(0, hung(t, i)); return soften(q, 0, 10) * (1 - exp(-q / 13) * cos(q / 4.6)); };
/** Swing of egg i in degrees. */
export const eggSwing = (t: number, i: number) => { const q = max(0, hung(t, i)); return 10 * exp(-q / 34) * sin(q / 7.4) * (i % 2 ? 1 : -1) + 2.6 * air(t - i * 11) * soften(q, 0, 40); };
/** 0 = a bud, 1 = open. `order` runs from 0 to 1. */
export const openAt = (t: number, order: number) => soften(t, 24 + order * 130, 70 + order * 130);
