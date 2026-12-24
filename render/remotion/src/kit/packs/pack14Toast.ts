import { EASE } from "../motion";
import { simulate, stateAt } from "../physics";
import { mix, pick, ramp, range } from "../vfxTools";
import { swing } from "./pack14Board";

/**
 * A long-slot toaster. A slice is 10 cm, here 48 units, so real gravity is 5.2 units per frame²; 0.4 makes it a slow motion,
 * 3.6 times slower. The slices are thrown by the spring of the lever and fly free until they stand in the rack.
 * Bread gets brown by the Maillard reaction, whose speed about doubles with every 10 degrees: while the crumb heats up there
 * is nothing to see for a long time, then it goes fast.
 */
export const LEVER_DOWN = 30;
export const POP = 128;
export const GRAVITY = 0.4;
export const TOASTS = 4;
/** Place of a slice in the toaster: two behind, two in front. */
export const slotOf = (i: number) => ({ x: (i % 2 ? 1 : -1) * 26 + (i < 2 ? 3 : -2), isFront: i >= 2 });
const UP = -84; // foot of the slices while the lever is up
const DOWN = -51;
/** The lever snaps down against its spring and is caught; after the pop it shoots up and rings. 0 = up, 1 = down. */
export const leverAt = (t: number) => (t < POP ? EASE.inOut(ramp(t, LEVER_DOWN - 12, LEVER_DOWN)) + swing(t - LEVER_DOWN, 0.06, 1.1, 0.25) : -swing(t - POP + 1.2, 0.16, 0.95, 0.12) + Math.exp(-(t - POP) * 1.3));
export const brownAt = (t: number) => (2 ** (ramp(t, LEVER_DOWN + 8, POP) * 5) - 1) / 31;
export const glowAt = (t: number) => (1 - Math.exp(-Math.max(0, t - LEVER_DOWN - 2) / 9)) * (t < POP ? 1 : Math.exp(-(t - POP) / 10));
/** The toaster hops at the pop and lands with a squash: a mass on its rubber feet. */
const hop = simulate(70, [0, 0], (s, time, dt) => {
  const [z, v] = s;
  const push = time < 1.5 ? 2.4 : 0;
  const a = push - 0.4 + (z < 0 ? -0.9 * z - 0.35 * v : 0);
  s[1] = v + a * dt; s[0] = z + s[1] * dt;
});
export const toasterHopAt = (t: number) => (t < POP ? 0 : stateAt(hop, 0, t - POP));
/** Where toast `i` is, foot at x y, turned by `turn` degrees. `rack` = middle of its place in the rack, all in units of place A. */
const RISE = [60, 43, 56, 39];
const LATE = [0, 7, 15, 22]; // the bread sticks a little: they do not leave together
export const toastAt = (i: number, t: number, rack: { x: number; y: number }, reach: number) => {
  const slot = slotOf(i);
  const inside = { x: slot.x, y: mix(UP, DOWN, leverAt(t)), turn: 0, isFlying: false, isHome: false, near: 0 };
  const start = POP + LATE[i];
  if (t < start) return t < POP ? inside : { ...inside, y: mix(DOWN, UP + 8, EASE.out(ramp(t, POP, POP + 4))) };
  const from = UP + 8;
  const rise = RISE[i] * reach;
  const [up, down] = [Math.sqrt((2 * rise) / GRAVITY), Math.sqrt((2 * (rise + rack.y - from)) / GRAVITY)];
  const age = t - start;
  const whole = up + down;
  if (age < whole) {
    const k = age / whole;
    return { x: mix(slot.x, rack.x, k), y: from - rise + (GRAVITY * (age - up) ** 2) / 2, turn: k * 360 * (i % 3 === 1 ? 2 : 1), isFlying: true, isHome: false, near: Math.sin(k * Math.PI) };
  }
  // it drops into its place in the rack, tilts against the wire and comes to rest
  const home = age - whole;
  return { x: rack.x + swing(home, 2, 0.8, 0.12), y: rack.y - Math.abs(swing(home, 7, 0.42, 0.3)), turn: swing(home, 9, 0.8, 0.12), isFlying: false, isHome: true, near: 0 };
};
/** Crumbs thrown up with the toast, one arc each: place and size at `age` frames after the pop, null when they lie. */
export const crumbsAt = (age: number, count: number) => range(count).map((i) => {
  const [vx, vy] = [mix(-3.4, 3.4, pick(i, "tcx")), mix(4, 8.4, pick(i, "tcy"))];
  const floor = mix(-3, 9, pick(i, "tcf"));
  const from = -98;
  const flight = (vy + Math.sqrt(vy * vy + 2 * GRAVITY * (floor - from))) / GRAVITY;
  const a = Math.min(age, flight);
  const drag = (1 - Math.exp(-a * 0.02)) / 0.02;
  return { x: mix(-46, 46, pick(i, "tcs")) + vx * drag, y: from - vy * a + (GRAVITY * a * a) / 2, r: mix(0.9, 2.3, pick(i, "tcr")) };
});
/** The spring under the object lets it jump with the toast: free flight and two bounces. */
export const objectHopAt = (t: number, most: number) => {
  let age = t - POP - 1;
  for (let high = most; high > 0.6; high *= 0.16) {
    const v = Math.sqrt(2 * high * GRAVITY);
    const flight = (2 * v) / GRAVITY;
    if (age < 0) return 0;
    if (age < flight) return v * age - (GRAVITY * age * age) / 2;
    age -= flight;
  }
  return 0;
};
/**
 * Butter on the hot slice: the pat gets smaller while its melt runs down as a thread, first fast, then slower as it cools:
 * a film of thickness h runs at h²; its front goes with the third root of time (Huppert 1982).
 */
export const BUTTER_ON = POP + 26;
export const butterAt = (t: number) => {
  const age = Math.max(0, t - BUTTER_ON);
  const melt = 1 - Math.exp(-age / 70);
  return { melt, runs: (delay: number, far: number) => far * Math.cbrt(Math.max(0, age - delay) / 110) };
};
