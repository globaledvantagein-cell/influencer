import { roll, soft } from "./calm";

/**
 * Delivery bike, ticks of the story: three parcels go from their pile into the box, the lid shuts, the stand folds up, the bike rolls for ever.
 */
const FLIGHTS = [[8, 40], [32, 64], [56, 88]];
const [SHUT, STAND] = [[88, 114], [110, 126]];
const START = 120;
export type Trip = { along: number; height: number; p: number };
/** Way of parcel number i: `along` = share of the way over the ground, `height` = share of the rise (0 on its pile, 1 at the top, then down into the box). */
export const tripAt = (i: number, t: number): Trip & { isDown: boolean } => {
  const [a, b] = FLIGHTS[i];
  const p = Math.min(1, Math.max(0, (t - a) / (b - a)));
  // up first, then across, then down: each part flows into the next
  const [up, across, down] = [soft(p, 0, 0.5), soft(p, 0.18, 0.74), soft(p, 0.52, 1)];
  return { along: across, height: up - down, p, isDown: p > 0.5 };
};
/** Lid: 1 open, 0 shut. */
export const lidAt = (t: number) => 1 - soft(t, SHUT[0], SHUT[1]);
export const standAt = (t: number) => soft(t, STAND[0], STAND[1]);
/** Way of the bike; it starts softly and then keeps its speed. */
export const wayAt = (t: number) => 1.15 * roll(t, START, 40);
export const isLockedAt = (t: number) => soft(t, SHUT[1], SHUT[1] + 8);
/** The frame gives way a little when a parcel lands and rocks softly while it rolls. */
export const sagAt = (t: number) => FLIGHTS.reduce((sum, [, b]) => sum + 0.5 * soft(t, b - 5, b + 1) * (1 - soft(t, b + 1, b + 14)), 0) + 0.35 * soft(t, START + 20, START + 60) * Math.sin(t / 9);
