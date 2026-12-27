import { along } from "./homeWay";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

/**
 * Four candles on a wreath are lit one after another with one long match, round in one direction as the custom has it. The first has burnt
 * on every Sunday and is the shortest. Then the match goes out, smokes and lies down on the board. The flames stay calm: they breathe
 * slowly and all lean the same way in the same draught, the farther ones a moment later.
 */
export const RING = 42; // middle of the wreath
export const THICK = 13.5; // radius of its body
export const FOOT = 17; // height on which the candles stand
/** Angle on the ring as we see it from above (90 = towards us) and height. */
export const CANDLES: { angle: number; high: number }[] = [{ angle: 132, high: 25 }, { angle: 48, high: 29 }, { angle: -40, high: 33 }, { angle: -140, high: 37 }];
const rad = (a: number) => (a * Math.PI) / 180;
export const onRing = (angle: number, r: number, y: number): Vec3 => [Math.cos(rad(angle)) * r, y, Math.sin(rad(angle)) * r];
export const wickAt = (k: number): Vec3 => onRing(CANDLES[k].angle, RING, FOOT + CANDLES[k].high + 3.4);
const [FIRST, EVERY] = [22, 34];
export const lightAt = (k: number) => FIRST + k * EVERY;
/** Size of a flame: a small blue one first, then it grows with the wax that melts. */
export const flameSize = (k: number, t: number) => 0.3 * soften(t, lightAt(k), lightAt(k) + 6) + 0.7 * soften(t, lightAt(k) + 5, lightAt(k) + 24);
export const draught = (t: number) => Math.sin(t / 23) * 0.6 + Math.sin(t / 11.3 + 1.2) * 0.3 + Math.sin(t / 6.7) * 0.1;
export const breath = (k: number, t: number) => 1 + 0.045 * Math.sin(t / 10 + k * 1.9) + 0.03 * Math.sin(t / 5.3 + k * 2.7);

/* the match: `tip` = its burning end */
const near = (k: number): Vec3 => { const [x, y, z] = wickAt(k); return [x + 1.4, y + 2.4, z + 0.6]; };
const above = (k: number): Vec3 => { const [x, y, z] = near(k); return [x + 7, y + 15, z + 4]; };
const LAST = lightAt(3);
export const matchTip = along([0, 98, 34], [
  [2, FIRST, near(0)], [FIRST + 5, FIRST + 17, above(0)],
  [FIRST + 12, lightAt(1), near(1)], [lightAt(1) + 5, lightAt(1) + 17, above(1)],
  [lightAt(1) + 12, lightAt(2), near(2)], [lightAt(2) + 5, lightAt(2) + 17, above(2)],
  [lightAt(2) + 11, LAST, near(3)], [LAST + 5, LAST + 24, [-4, 86, 34]],
  [LAST + 36, LAST + 62, [-16, 9, 65]], [LAST + 58, LAST + 80, [-18, 1.3, 66.5]],
]);
export const LONG = 46;
/** Direction of its stick: up to the right while it lights, flat on the board at last. */
export const matchWay = (t: number): Vec3 => {
  const [towards, p] = [soften(t, LAST + 6, LAST + 32), soften(t, LAST + 56, LAST + 80)]; // first it points towards us, so that it passes between the candles
  const way = [0.74, 0.5, 0.45].map((v, i) => { const middle = v + ([0.4, 0.2, 0.9][i] - v) * towards; return middle + ([0.985, 0.0, -0.17][i] - middle) * p; });
  const long = Math.hypot(way[0], way[1], way[2]);
  return way.map((v) => v / long) as Vec3;
};
export const OUT = LAST + 28;
export const matchFlame = (t: number) => soften(t, 0, 10) * soften(t, OUT + 5, OUT);
/** How far the match is burnt down, 0 .. 1. */
export const burnt = (t: number) => 0.25 + 0.75 * soften(t, 8, OUT);
/** One drop of wax runs down the first candle, slower and slower. */
export const dropWay = (t: number) => 1 - (1 - soften(t, LAST + 50, LAST + 190)) ** 1.6;
