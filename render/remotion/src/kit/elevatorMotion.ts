import { during } from "./softSteps";

/**
 * An elevator in a house of five floors, twice faster than life. The motor only carries the difference: the counterweight
 * (empty cabin and half the load) hangs on the other end of the same ropes, goes the opposite way at the same speed and
 * meets the cabin exactly half way. The ride is what one feels as comfortable: speed changes by at most 1 m/s², and that
 * change itself comes softly (1.2 m/s³); in between it is really even, 1.6 m/s. Heights in metres.
 */
export const LOOP = 420;
export const BEGIN = 128; // the story is shown from here on, so that its main moment comes within a scene of 5 s
export const FLOOR = 3; // metres
export const HIGH = 3; // the ride goes to this floor
export const UP = 62;
export const DOWN = 270;
const [ACC, JERK, FAST] = [1, 1.2, 1.6];
const ride = (() => {
  const out = [0];
  const way = FLOOR * HIGH;
  const t1 = ACC / JERK;
  const hold = (FAST - ACC * t1) / ACC;
  const start = 2 * t1 + hold;
  const even = (way - FAST * start) / FAST;
  const all = 2 * start + even;
  const acc = (t: number) => { const a = (q: number) => (q < 0 || q > start ? 0 : q < t1 ? JERK * q : q < t1 + hold ? ACC : ACC - JERK * (q - t1 - hold)); return a(t) - a(t - start - even); };
  let [y, v] = [0, 0];
  const sub = 60;
  for (let f = 0; f < 400; f++) { for (let s = 0; s < sub; s++) { const dt = 1 / 15 / sub; v += acc((f + s / sub) / 15) * dt; y += v * dt; } out.push(Math.min(way, y)); if ((f + 1) / 15 >= all) break; }
  out[out.length - 1] = way;
  return out;
})();
export const RIDE = ride.length - 1; // frames
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const read = (f: number) => { const c = Math.min(RIDE - 0.001, Math.max(0, f)); const i = Math.floor(c); return ride[i] + (ride[i + 1] - ride[i]) * (c - i); };
/** Height of the cabin's floor over the ground floor. */
export const cabinAt = (t: number) => (t < DOWN ? read(t - UP) : FLOOR * HIGH - read(t - DOWN));
/** Doors, 1 = open; they close more slowly than they open. Only the floor where the cabin stands has open ones. */
export const doorAt = (t: number) => 1 - part(t, 28, 56) + part(t, UP + RIDE + 2, UP + RIDE + 24) - part(t, 238, 264) + part(t, DOWN + RIDE + 4, DOWN + RIDE + 24);
export const floorAt = (t: number) => Math.round(cabinAt(t) / FLOOR);
/** The two shoes of the brake let go shortly before the ride and close shortly after it. */
export const brakeAt = (t: number) => { const on = (a: number) => part(t, a - 13, a - 1) - part(t, a + RIDE + 1, a + RIDE + 13); return on(UP) + on(DOWN); };
export const dingAt = (t: number) => { const q = [t - UP - RIDE - 2, t - DOWN - RIDE - 2].find((v) => v > 0 && v < 34); return q === undefined ? 0 : during(q, 0, 34, 15); };
/** Suitcase: rolls into the cabin, rides, rolls out into the office, later through the next door; a new one comes in. x = way from the shaft to the left. */
export type Case = { x: number; y: number; turn: number };
export const HALL = 34; // where it waits
const roll = (t: number, a: number, b: number, from: number, to: number) => from + (to - from) * part(t, a, b);
export const caseAt = (t: number): Case => {
  if (t < UP + RIDE + 20) { const x = roll(t, 4, 27, HALL, -12); return { x, y: cabinAt(t), turn: x }; }
  const x = t < 300 ? roll(t, UP + RIDE + 20, 228, -12, 38) : roll(t, 318, 344, 38, 78);
  return { x, y: FLOOR * HIGH, turn: x };
};
export const nextCaseAt = (t: number): Case | null => (t < 378 ? null : { x: roll(t, 382, LOOP - 2, 80, HALL), y: 0, turn: roll(t, 382, LOOP - 2, 80, HALL) });
