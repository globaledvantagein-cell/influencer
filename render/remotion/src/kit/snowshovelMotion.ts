import { along } from "./homeWay";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

/**
 * Clearing the pavement on a winter morning. The shovel pushes along the first lane, throws its load onto the heap beside the house, does
 * the second lane, throws again and is stuck into the heap. A bucket spreads grit along the path. Then only the snowflakes go on falling.
 */
export const [START, END] = [-42, 73];
/** Middle of the two lanes and half their width. */
export const LANES = [2, 18];
export const HALF_LANE = 8;
export const HEAP: Vec3 = [45, 0, -23];
const [ONE, TWO] = [10, 96];
const PUSH = 42;
/** Place of the middle of the blade's front edge. */
export const tipAt = along([START, 0.4, LANES[0]], [
  [ONE, ONE + PUSH, [END, 0.4, LANES[0]]], [ONE + PUSH - 3, ONE + PUSH + 19, [54, 31, HEAP[2] + 5]],
  [ONE + PUSH + 29, TWO - 2, [START, 14, LANES[1]]], [TWO - 9, TWO + 3, [START, 0.4, LANES[1]]],
  [TWO + 2, TWO + PUSH, [END, 0.4, LANES[1]]], [TWO + PUSH - 3, TWO + PUSH + 19, [54, 33, HEAP[2] + 5]],
  [TWO + PUSH + 30, TWO + PUSH + 54, [47, 15, HEAP[2] + 3]],
]);
const dump = (t: number, from: number) => soften(t, from, from + 14) - soften(t, from + 16, from + 32);
const [DUMP_ONE, DUMP_TWO] = [ONE + PUSH + 13, TWO + PUSH + 13];
/** Turn of the shovel in degrees: more = the front edge goes up. */
export const shovelTurn = (t: number) => {
  const lift = (from: number) => soften(t, from, from + 14) - soften(t, from + 14, from + 28);
  return 16 * (lift(ONE + PUSH - 3) + lift(TWO + PUSH - 3)) - 46 * (dump(t, DUMP_ONE) + dump(t, DUMP_TWO)) - 34 * soften(t, TWO + PUSH + 30, TWO + PUSH + 54);
};
/** How far a lane is cleared: the blade takes the snow with it, nothing vanishes before it arrives. */
export const clearedTill = (lane: number, t: number) => { const from = lane === 0 ? ONE : TWO + 2; return START + (END + 1.4 - START) * soften(t, from, lane === 0 ? from + PUSH : from + PUSH - 2); };
/** Snow on the blade, 0 .. 1, and its way down to the heap after the blade tips. */
export const loadAt = (t: number) => { const isFirst = t < TWO - 6; const from = isFirst ? ONE : TWO + 2; return 0.24 * soften(t, from, from + 10) + 0.76 * soften(t, from, from + PUSH + 4); };
export const loadFall = (t: number) => (t < TWO - 6 ? soften(t, DUMP_ONE + 4, DUMP_ONE + 24) : soften(t, DUMP_TWO + 4, DUMP_TWO + 24));
export const hasLoad = (t: number) => (t > ONE && t < DUMP_ONE + 24) || (t > TWO + 2 && t < DUMP_TWO + 24);
/** Size of the heap beside the house. */
export const heapSize = (t: number) => 0.4 + 0.38 * (soften(t, DUMP_ONE + 9, DUMP_ONE + 27) + soften(t, DUMP_TWO + 9, DUMP_TWO + 27));

/* ---------------------------------------------------------------- grit */
const GRIT = TWO + PUSH + 34;
export const BUCKET_HOME: Vec3 = [-14, 5, -31];
export const bucketAt = along(BUCKET_HOME, [
  [GRIT - 18, GRIT + 4, [-66, 27, 10]], [GRIT, GRIT + 54, [56, 27, 10]], [GRIT + 50, GRIT + 78, [-10, 32, -14]], [GRIT + 70, GRIT + 90, BUCKET_HOME],
]);
/** Tilt of the bucket to the right, in degrees. */
export const bucketTilt = (t: number) => 104 * (soften(t, GRIT - 6, GRIT + 6) - soften(t, GRIT + 46, GRIT + 62));
/** Height of the grit in the bucket: it goes down by half while it is spread. */
export const gritLevel = (t: number) => 11.2 - 5 * soften(t, GRIT, GRIT + 54);
/** Way of the grain that belongs at x, from the bucket (0) to the ground (1). */
export const grainFall = (x: number, t: number) => (t < GRIT - 2 ? 0 : t > GRIT + 60 ? 1 : Math.max(0, Math.min(1, (bucketAt(t)[0] + 12 - x) / 13)));
/** A flake falls and drifts for ever; 0 = above, 1 = on the ground. */
export const flakeFall = (i: number, t: number) => { const way = t / (150 + (i % 5) * 22) + i * 0.618; return way - Math.floor(way); };
