import { soft } from "./calm";

/** Tear-off calendar, ticks of the story: six sheets, one for every month, bend up, come free and sail to the floor; then the green sheet with its tick. */
export const MONTHS = 6;
const FIRST = 26;
const EVERY = 40;
const CURL = 24;
const [FALL, LAND] = [18, 70];
const END = FIRST + (MONTHS - 1) * EVERY + CURL;
/** Sheet `k` (0 to 5): how far it is bent, how far it has fallen, whether it still hangs. */
export const sheetAt = (t: number, k: number) => {
  const now = t - FIRST - k * EVERY;
  const fall = soft(now, FALL, LAND);
  return { curl: soft(now, 0, CURL) * (1 - soft(now, FALL + 14, LAND)), fall, isMoving: now > 0, swing: Math.sin(fall * Math.PI * 2.4) * Math.sin(fall * Math.PI) };
};
export const tickAt = (t: number) => soft(t, END - 4, END + 24);
/** The badge on its hook sways a little, more when a sheet has just come off. */
export const swayAt = (t: number) => 0.05 * Math.sin(t / 19) * soft(t, 0, 40);
export const leafAt = (t: number, i: number) => 0.6 * Math.sin(t / 27 + i * 1.7) * soft(t, 0, 40);
