import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

/**
 * Schultüte: gifts lie round the cone and go in one after another, the heavy ones first. Then the tulle that hung down over the rim turns up,
 * its ribbon draws it together and becomes a bow. Afterwards only the tulle, the glitter and the paper windmill move.
 * Angles of the tulle: -80 = it hangs down outside, 0 = it stands out level, 86 = it stands up.
 */
export const RIM = 128; // height of the rim
export const MIDDLE: [number, number] = [-16, 0];
export const GIFTS = ["ball", "chocolate", "pencils", "sweet", "lolly", "sweetB"] as const;
export type Gift = (typeof GIFTS)[number];
type Pose = { at: Vec3; tip: number };
/** Where they lie at first and where they stick in the cone; `at` = their middle, tip = turn in degrees as we see it. */
export const LYING: Record<Gift, Pose> = {
  ball: { at: [-52, 9, 20], tip: -18 },
  chocolate: { at: [-52, 3.4, 44], tip: 86 },
  pencils: { at: [-18, 2.6, 46], tip: 82 },
  sweet: { at: [16, 4.6, 40], tip: 8 },
  lolly: { at: [-34, 3.4, 30], tip: -84 },
  sweetB: { at: [2, 4.4, 32], tip: -14 },
};
const INSIDE: Record<Gift, Pose> = {
  ball: { at: [2, RIM - 4, 1], tip: 24 },
  chocolate: { at: [-9, RIM + 1, -3], tip: -9 },
  pencils: { at: [9, RIM - 4, -4], tip: 9 },
  sweet: { at: [8.6, RIM + 1.6, 6], tip: 30 },
  lolly: { at: [-1.4, RIM + 0.4, 4], tip: -4 },
  sweetB: { at: [-7.6, RIM + 1.2, 8], tip: -26 },
};
const [FIRST, EVERY] = [10, 19];
export const giftAt = (k: number, t: number): Pose & { isInside: boolean; high: number } => {
  const from = FIRST + k * EVERY;
  const [lying, inside] = [LYING[GIFTS[k]], INSIDE[GIFTS[k]]];
  const [lift, across, down] = [soften(t, from, from + 26), soften(t, from + 8, from + 34), soften(t, from + 28, from + 48)];
  const over = RIM + (GIFTS[k] === "pencils" ? 19 : 27); // the long pencils fly lower, so that their tips stay in the picture
  const high = lying.at[1] + (over - lying.at[1]) * lift + (inside.at[1] - over) * down;
  return {
    at: [lying.at[0] + (MIDDLE[0] + inside.at[0] - lying.at[0]) * across, high, lying.at[2] + (inside.at[2] - lying.at[2]) * across],
    tip: lying.tip + (inside.tip - lying.tip) * across,
    isInside: t > from + 34,
    high: high - lying.at[1],
  };
};
const FULL = FIRST + (GIFTS.length - 1) * EVERY + 46;
export const tulleTurn = (t: number) => -80 + 166 * soften(t, FULL - 6, FULL + 24);
export const gathered = (t: number) => soften(t, FULL + 16, FULL + 42);
export const bowSize = (t: number) => soften(t, FULL + 36, FULL + 58);
/** Tulle in the air of the room: slow, never the same twice in a short time. */
export const sway = (t: number) => Math.sin(t / 21) * 0.7 + Math.sin(t / 9.3 + 2) * 0.3;
/** The windmill turns with a slow breeze that grows and falls but never stands. */
export const millTurn = (t: number) => t * 2.6 + 22 * Math.sin(t / 34);
