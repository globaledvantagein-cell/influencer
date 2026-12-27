import { soft } from "./calm";

/** Concrete mixer, ticks of the story: a shovel of sand, a bucket of water, the mix gets wet and dark; the drum turns for ever. */
const SHOVEL = { lift: [8, 34], tip: [32, 46], back: [54, 80] };
const BUCKET = { lift: [70, 98], tip: [94, 118], back: [124, 152] };
const gone = (t: number, a: number[], b: number[]) => soft(t, a[0], a[1]) - soft(t, b[0], b[1]);
/** Drum, radians: once round in three seconds. */
export const drumAt = (t: number) => (t / 72) * 2 * Math.PI;
/** Shovel: 0 = in the heap, 1 = over the mouth; its tip lowered 0 to 1; sand that still lies on it. */
export const shovelAt = (t: number) => gone(t, SHOVEL.lift, SHOVEL.back);
export const shovelTipAt = (t: number) => gone(t, SHOVEL.tip, SHOVEL.back);
export const sandAt = (t: number) => soft(t, SHOVEL.lift[0], SHOVEL.lift[0] + 6) * (1 - soft(t, 38, 53));
export const sandFallAt = (t: number) => soft(t, 37, 43) * (1 - soft(t, 48, 55));
/** The same for the bucket and its water. */
export const bucketAt = (t: number) => gone(t, BUCKET.lift, BUCKET.back);
export const bucketTipAt = (t: number) => gone(t, BUCKET.tip, [116, 134]);
export const waterAt = (t: number) => 1 - soft(t, 100, 120);
export const waterFallAt = (t: number) => soft(t, 101, 107) * (1 - soft(t, 114, 121));
/** Mix: more sand, then wet; how high it stands. */
export const sandyAt = (t: number) => soft(t, 44, 66);
export const wetAt = (t: number) => soft(t, 106, 158);
export const levelAt = (t: number) => 0.6 * soft(t, 42, 58) + 0.4 * soft(t, 106, 124);
