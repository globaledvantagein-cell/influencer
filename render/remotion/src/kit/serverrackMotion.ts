import { soft } from "./calm";

/** Server cabinet, ticks of the story: a server with a warning light is pulled out, gets its missing memory module, slides back and turns green; lights and fan go on for ever. */
const [PULL, RISE, CROSS, SINK, PUSH, GREEN] = [[12, 46], [18, 50], [36, 64], [65, 92], [101, 137], [139, 153]];
export const PULLED = 42;
export const pullAt = (t: number) => PULLED * (soft(t, PULL[0], PULL[1]) - soft(t, PUSH[0], PUSH[1]));
/** The module leaves its tray on the floor: first up, then across to the place above its slot, both 0 to 1; and its height above its place. */
export const moduleRiseAt = (t: number) => soft(t, RISE[0], RISE[1]);
export const moduleCrossAt = (t: number) => soft(t, CROSS[0], CROSS[1]);
export const moduleLiftAt = (t: number) => 30 * (1 - soft(t, SINK[0], SINK[1]));
/** The latches of the slot stand open and close at the end of the way. */
export const latchAt = (t: number) => soft(t, SINK[1] - 8, SINK[1] + 4);
/** Status light: 0 = warning, 1 = all is well. */
export const greenAt = (t: number) => soft(t, GREEN[0], GREEN[1]);
/** Light number `i`, 0 to 1: comes and goes softly, at most once in two seconds, all at different moments. */
export const lightAt = (t: number, i: number) => 0.5 + 0.5 * Math.sin((t / (52 + ((i * 7) % 23))) * 2 * Math.PI + i * 2.4);
/** Lamps of the storage: one wave after the other runs from left to right. */
export const waveAt = (t: number, i: number) => (0.5 + 0.5 * Math.cos((t / 60) * 2 * Math.PI - i * 0.6)) ** 2;
export const fanAt = (t: number) => (t / 72) * 2 * Math.PI;
