import type { Vec3 } from "./physics";
import { simulate, stateAt } from "./physics";
import { soften } from "./softSteps";

/**
 * A German till. The belt brings the goods until the first one breaks the light beam before the scanner, stops, and starts again when that
 * one is gone. Every thing slides over the glass, is read once, makes the receipt longer by one entry and goes over into the cloth bag.
 * The bar "Nächster Kunde" is the last thing on the belt and stays before the scanner. Everything on the belt moves exactly as the belt.
 */
export const TOP = 42; // height of the belt
export const TRAY = 34; // height of the place for the bag
export const GOODS = ["milk", "bottle", "bread", "eggs"] as const;
export type Goods = (typeof GOODS)[number];
const START = [1, -17, -35, -53]; // their places on the belt
const BAR = -66;
export const CELL = 11; // light beam before the scanner
const GLASS = 32; // middle of the scanner
export const BAG = 77;
const [FIRST, EVERY] = [6, 40];
/** The belt runs until thing k has reached the beam. */
const runs = [...START, BAR + 2].map((x, k) => ({ from: FIRST + k * EVERY - (k ? 6 : 0), till: FIRST + k * EVERY + 14, way: k ? START[k - 1] - x : CELL - x }));
export const beltWay = (t: number) => runs.reduce((sum, run) => sum + run.way * soften(t, run.from, run.till), 0);
export const barAt = (t: number) => BAR + beltWay(t);

const reaches = (k: number) => FIRST + k * EVERY + 12;
/** Moment in which thing k is read. */
export const readAt = (k: number) => reaches(k) + 14;
export const LAST_READ = readAt(GOODS.length - 1);
/** Where the things stand in the bag (x from its middle, height of their foot, z) and how far they are tipped up (degrees). */
const PLACES: Record<Goods, { place: Vec3; tip: number }> = {
  milk: { place: [-8.4, TRAY + 2, -5], tip: 0 },
  bottle: { place: [5.5, TRAY + 5, -7], tip: 0 },
  bread: { place: [5.6, TRAY + 28, 11.6], tip: 86 },
  eggs: { place: [-8.8, TRAY + 33.4, 0], tip: 0 }, // lie on top, as one packs them
};
export const goodsAt = (k: number, t: number): { at: Vec3; tip: number; isInBag: boolean } => {
  const { place, tip } = PLACES[GOODS[k]];
  const onBelt = START[k] + beltWay(Math.min(t, reaches(k)));
  const slide = soften(t, reaches(k), reaches(k) + 18) * (GLASS + 2 - CELL);
  const lift = soften(t, reaches(k) + 14, reaches(k) + 32);
  const across = soften(t, reaches(k) + 18, reaches(k) + 38);
  const down = soften(t, reaches(k) + 32, reaches(k) + 50);
  const x = onBelt + slide;
  const high = TOP + 54 + (tip > 0 ? 8 : 0); // free of the edge of the bag
  return { at: [x + (BAG + place[0] - (GLASS + 2)) * across, TOP + (high - TOP) * lift + (place[1] - high) * down, place[2] * across], tip: tip * soften(t, reaches(k) + 18, reaches(k) + 36), isInBag: across > 0.62 };
};
/** How full the bag is, 0 .. 1. */
export const filled = (t: number) => GOODS.reduce((sum, _, k) => sum + soften(t, reaches(k) + 40, reaches(k) + 52), 0) / GOODS.length;
/** Length of the receipt: a piece for every thing, the end with the thanks at last. */
export const receiptLong = (t: number) => 6.5 + GOODS.reduce((sum, _, k) => sum + 5.6 * soften(t, readAt(k) + 2, readAt(k) + 14), 0) + 5.7 * soften(t, LAST_READ + 26, LAST_READ + 48);

/* tall things lean back when the belt starts and forward when it stops; the receipt is moved by every push of the printer */
const END = 380;
const run = simulate(END, [0, 0, 0, 0], (s, time, dt) => {
  const push = beltWay(time + 1) - 2 * beltWay(time) + beltWay(time - 1);
  s[1] += (-0.16 * s[0] - 0.24 * s[1] - push * 3.4) * dt;
  s[0] += s[1] * dt;
  const feed = receiptLong(time + 1) - receiptLong(time);
  s[3] += (0.03 * (feed * 9 - s[2]) - 0.07 * s[3]) * dt;
  s[2] += s[3] * dt;
});
export const lean = (t: number) => stateAt(run, 0, t);
/** The receipt never hangs quite still: there is always a little draught at the till. */
export const sway = (t: number) => stateAt(run, 2, t) + 1.6 * Math.sin(t / 19) + 0.8 * Math.sin(t / 7.7 + 1);
