import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { brake, hump, settle, slide, soft, softStart } from "./packTiming";

/**
 * A long-slot toaster. A slice is 10 cm, here 48 units, so real gravity is 5.2 units per tick²; 0.2 makes it a slow motion,
 * 5 times slower. The spring of the lever pushes the slices up from rest, then they fly free, and the wires of the rack catch
 * them softly.
 * Bread gets brown by the Maillard reaction, whose speed about doubles with every 10 degrees: while the crumb heats up there
 * is nothing to see for a long time, then it goes fast.
 */
export const LEVER_DOWN = 30;
export const POP = 128;
export const GRAVITY = 0.2;
export const TOASTS = 4;
/** Place of a slice in the toaster: two behind, two in front. */
export const slotOf = (i: number) => ({ x: (i % 2 ? 1 : -1) * 26 + (i < 2 ? 3 : -2), isFront: i >= 2 });
const UP = -84; // foot of the slices while the lever is up
const DOWN = -51;
/** The lever goes down against its spring and is caught; at the pop the spring brings it up again. 0 = up, 1 = down. */
export const leverAt = (t: number) => soft(t, LEVER_DOWN - 22, LEVER_DOWN) * (1 - EASE.inOut(ramp(t, POP, POP + 20)));
export const brownAt = (t: number) => (2 ** (ramp(t, LEVER_DOWN + 8, POP) * 5) - 1) / 31;
export const glowAt = (t: number) => soft(t, LEVER_DOWN - 4, LEVER_DOWN + 26) * (1 - soft(t, POP, POP + 34));
/** The toaster is lifted a little by the pop and comes down on its rubber feet. */
export const toasterHopAt = (t: number) => 5 * hump(t - POP, 46) - 1.6 * hump(t - POP - 36, 34);
/** Where toast `i` is, foot at x y, turned by `turn` degrees. `rack` = middle of its place in the rack, all in units of place A. */
const RISE = [60, 43, 56, 39];
const LATE = [0, 9, 19, 28]; // the bread sticks a little: they do not leave together
const PUSH = 11; // ticks the spring pushes a slice until it flies
const CATCH = 9; // the last ticks of the fall, in which the wires of the rack catch it
export const toastAt = (i: number, t: number, rack: { x: number; y: number }, reach: number) => {
  const slot = slotOf(i);
  const inside = { x: slot.x, y: mix(UP, DOWN, leverAt(t)), turn: 0, isFlying: false, isHome: false, near: 0 };
  const from = UP + 8;
  const start = POP + LATE[i] + PUSH;
  if (t < POP) return inside;
  if (t < start) return { ...inside, y: mix(DOWN, from, ramp(t, start - PUSH, start) ** 2) };
  const rise = RISE[i] * reach;
  const [up, down] = [Math.sqrt((2 * rise) / GRAVITY), Math.sqrt((2 * (rise + rack.y - from)) / GRAVITY)];
  const whole = up + down;
  const age = brake(t - start, whole, CATCH);
  const k = age / whole;
  // it tilts against the wire of the rack once and comes to rest
  const tilt = settle(t - start - whole, 4, 44);
  // it comes out of the slot in front of the toaster, and slips between the wires from above: the order changes where nothing overlaps
  const isOut = age > up - Math.sqrt((2 * Math.max(0, rise - 27)) / GRAVITY);
  const isHome = age > up && from - rise + (GRAVITY * (age - up) ** 2) / 2 > rack.y - 66;
  return { x: mix(slot.x, rack.x, soft(k, 0, 1)), y: from - rise + (GRAVITY * (age - up) ** 2) / 2, turn: soft(k, 0, 1) * 360 + tilt, isFlying: isOut && !isHome, isHome, near: hump(k, 1) };
};
/** Crumbs thrown up with the toast, one arc each: place and size at `age` frames after the pop, null when they lie. */
export const crumbsAt = (age: number, count: number) => range(count).map((i) => {
  const [vx, vy] = [mix(-2.2, 2.2, pick(i, "tcx")), mix(2.6, 5.6, pick(i, "tcy"))];
  const floor = mix(-3, 9, pick(i, "tcf"));
  const from = -98;
  const flight = (vy + Math.sqrt(vy * vy + 2 * GRAVITY * (floor - from))) / GRAVITY;
  const a = brake(softStart(age - pick(i, "tcd") * 26, 6), flight, 5);
  const drag = (1 - Math.exp(-a * 0.02)) / 0.02;
  return { x: mix(-46, 46, pick(i, "tcs")) + vx * drag, y: from - vy * a + (GRAVITY * a * a) / 2, r: mix(0.9, 2.3, pick(i, "tcr")) * soft(a, 0, 8) };
});
/** The spring under the object lifts it with the toast and lets it down again, softly. */
export const objectHopAt = (t: number, most: number) => most * hump(t - POP, 58);
/**
 * Butter on the hot slice: the pat gets smaller while its melt runs down as a thread, first fast, then slower as it cools:
 * a film of thickness h runs at h²; its front goes with the third root of time (Huppert 1982).
 */
export const BUTTER_ON = POP + 40;
/** 0-1: the pat comes down on the slice. */
export const butterDropAt = (t: number) => slide(t, BUTTER_ON - 34, BUTTER_ON, 0, 1);
export const butterAt = (t: number) => {
  const age = Math.max(0, t - BUTTER_ON);
  const melt = 1 - Math.exp(-age / 70);
  return { melt, runs: (delay: number, far: number) => far * Math.cbrt(softStart(age - delay, 30) / 110) * soft(age - delay, 0, 24) };
};
