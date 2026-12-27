import { along } from "./homeWay";
import type { Vec3 } from "./physics";
import { giveWay, soften } from "./softSteps";

/**
 * The light of the shelf comes on, tongs take three rolls out of the basket, one after another, and lower them into the paper bag, which
 * becomes rounder each time; its top folds over and the tongs lie down again. Then: steam over the basket.
 */
const { sin } = Math;
export const lightAt = (t: number) => soften(t, 4, 40) * (0.96 + 0.04 * sin(t / 21));

/** Places of the tips of the tongs. */
export const BAG: Vec3 = [42, 46.4, 12];
export const REST: Vec3 = [7, 48, 17];
/** Rolls that are taken, in this order; all others stay in the basket. */
export const TAKEN: Vec3[] = [[-22, 55, 14], [-35, 55, 14], [-28.5, 59.6, 11]];
const [FIRST, EVERY] = [34, 56];
const startOf = (i: number) => FIRST + i * EVERY;
const over = ([x, , z]: Vec3, y: number): Vec3 => [x, y, z];
export const tongsAt = along(REST, [
  [16, FIRST, over(TAKEN[0], 80)],
  ...TAKEN.flatMap((roll, i): [number, number, Vec3][] => {
    const a = startOf(i);
    return [
      [a - 6, a + 10, roll], [a + 12, a + 28, over(roll, 84)], [a + 20, a + 40, over(BAG, 86)], [a + 32, a + 46, over(BAG, 71)],
      [a + 48, a + 62, i < 2 ? over(BAG, 88) : over(BAG, 90)], ...(i < 2 ? [[a + 52, a + 70, over(TAKEN[i + 1], 82)] as [number, number, Vec3]] : []),
    ];
  }),
  [startOf(3) - 2, startOf(3) + 24, REST],
]);
/** 0 = lying on the counter, 1 = upright. */
export const uprightAt = (t: number) => soften(t, 12, 34) - soften(t, startOf(3) - 4, startOf(3) + 22);
/** 1 = open, 0 = closed round a roll. */
export const gapAt = (t: number) => { const grip = TAKEN.reduce((sum, _, i) => sum + soften(t, startOf(i) + 7, startOf(i) + 13) - soften(t, startOf(i) + 42, startOf(i) + 47), 0); return (1 - grip) * uprightAt(t); };
export const isHeld = (t: number, i: number) => t >= startOf(i) + 10 && t < startOf(i) + 43;
/** How far a roll has fallen into the bag after it was let go, 0..1. */
export const fallAt = (t: number, i: number) => { const p = Math.min(1, Math.max(0, (t - startOf(i) - 43) / 10)); return p * p; };
export const isInBag = (t: number, i: number) => t >= startOf(i) + 53;
/** Roundness of the bag 0..1 and its small give when a roll lands. */
export const fullAt = (t: number) => TAKEN.reduce((sum, _, i) => sum + soften(t, startOf(i) + 49, startOf(i) + 62) / 3, 0);
export const landAt = (t: number) => TAKEN.reduce((sum, _, i) => sum + giveWay(t - startOf(i) - 50, 18), 0);
export const foldAt = (t: number) => soften(t, startOf(3) + 8, startOf(3) + 40);
export const steamAt = (t: number) => soften(t, 30, 80);
