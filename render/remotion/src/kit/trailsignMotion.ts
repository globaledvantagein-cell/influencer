import { soften } from "./softSteps";

/**
 * Hiking signpost in the Alps. Its three boards hang turned in any direction and swing round the post into place, one after another; their
 * screws are tightened. The cloud moves away from the sun. Then only the wind stays: grass and flowers bend, the clouds drift, the boards
 * give way by a degree and a small cable car goes up and down far away.
 */
/** Turn round the post in degrees as seen from above: 0 = the face looks at us, more = its right end goes away from us. */
export const BOARDS: { from: number; till: number; start: number; high: number; isLeft: boolean }[] = [
  { from: 158, till: 20, start: 16, high: 101, isLeft: false },
  { from: -128, till: -20, start: 40, high: 81.6, isLeft: true },
  { from: 118, till: -12, start: 64, high: 62.2, isLeft: false },
];
const LONG = 32;
export const wind = (t: number) => Math.sin(t / 23) * 0.6 + Math.sin(t / 10.7 + 1) * 0.3 + Math.sin(t / 5.9 + 2) * 0.1;
export const boardTurn = (k: number, t: number) => {
  const { from, till, start } = BOARDS[k];
  // a board that is not clamped yet gives way more easily than one with tight screws
  const loose = 2.4 - 1.6 * soften(t, start + LONG, start + LONG + 16);
  return from + (till - from) * soften(t, start, start + LONG) + loose * wind(t - k * 4);
};
export const screwTurn = (k: number, t: number) => k * 50 + 200 * soften(t, BOARDS[k].start + LONG - 4, BOARDS[k].start + LONG + 20);
/** How far the cloud has left the sun. */
export const sunny = (t: number) => soften(t, 112, 168);
/** Way of the cabin along its rope: it waits long at both ends and passes the post quickly, so it is nearly always in sight. */
export const cabinWay = (t: number) => { const s = Math.sin((t - 80) / 51); return 0.655 + 0.235 * s * Math.sqrt(1.2 / (s * s + 0.2)); };
