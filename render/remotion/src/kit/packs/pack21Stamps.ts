import { mix, ramp } from "../vfxTools";
import { hump, settle, soft } from "./packTiming";

/**
 * Stamps that do their work alone: from the carousel to the ink pad, to the page, and back.
 * - Every hop is a throw with g = 0.62 units per frame^2 (a hop of 16 frames is 20 units high), taken up and set down by an
 *   unseen hand: soft at both ends. A higher or lower place at the end only tilts the arc.
 * - On landing the wooden handle sinks onto its spring and comes back.
 * - Fresh ink is dark and wet, it dries within two seconds (the water goes with 1 - exp(-t / 24)).
 */
/** The work on the desk in slow motion. */
export const PACE = 0.72;
export const DESK = { first: 36, every: 42, ink: 15, press: 23, page: 39, lift: 47, home: 64 } as const;
export const STAMPS = 4;
export const DONE = DESK.first + DESK.every * (STAMPS - 1) + DESK.lift + 6;
const G = 0.62;
type Spot = readonly [number, number];
const hop = (from: Spot, to: Spot, age: number, long: number): { at: Spot; high: number } => { const k = soft(age, 0, long); return { at: [mix(from[0], to[0], k), mix(from[1], to[1], k) - (G / 2) * long * long * k * (1 - k)], high: 4 * k * (1 - k) }; };
const NO_HOP = { high: 0, tilt: 0 };
/** Frame at which stamp i touches the page. */
export const printedAt = (i: number) => DESK.first + i * DESK.every + DESK.page;
/** Where stamp i is; null = it hangs on the carousel. `down` = how far the handle is pressed, `high` = how high it flies, 0 to 1. */
export const stampAt = (t: number, i: number, home: Spot, pad: Spot, page: Spot) => {
  const age = t - DESK.first - i * DESK.every;
  if (age <= 0 || age >= DESK.home) return null;
  if (age < DESK.ink) return { ...hop(home, pad, age, DESK.ink), down: 0, tilt: 7 * hump(age, DESK.ink) };
  if (age < DESK.press) return { ...NO_HOP, at: pad, down: hump(age - DESK.ink, DESK.press - DESK.ink) };
  if (age < DESK.page) return { ...hop(pad, page, age - DESK.press, DESK.page - DESK.press), down: 0, tilt: -9 * hump(age - DESK.press, DESK.page - DESK.press) };
  if (age < DESK.lift) return { ...NO_HOP, at: page, down: hump(age - DESK.page, DESK.lift - DESK.page) };
  return { ...hop(page, home, age - DESK.lift, DESK.home - DESK.lift), down: 0, tilt: 8 * hump(age - DESK.lift, DESK.home - DESK.lift) };
};
/** Turn of the carousel in degrees: a push before every pick, then the bearing brakes it. */
export const carouselAt = (t: number) => { let turn = 20; for (let i = 0; i < STAMPS; i++) turn += 60 * soft(t, DESK.first + i * DESK.every, DESK.first + i * DESK.every + 32); return turn; };
/** Every push lets the stamps on it swing a little. */
export const hangAt = (t: number) => { let turn = 0; for (let i = 0; i < STAMPS; i++) turn += settle(t - DESK.first - i * DESK.every, 3.5, 44); return turn; };
export const wetAt = (age: number) => Math.exp(-Math.max(0, age) / 24);
/** The large stamp at the object: slides in, is pressed, comes up, flies off to the side. Its times are real ones, without PACE. */
export const LARGE = { in: 28, press: 36, up: 42, off: 86 } as const;
/** `far` = way to the edge of the page, so that it comes from outside and leaves completely. */
export const largeAt = (t: number, far: number) => {
  const come = 1 - ramp(t, 0, LARGE.in);
  const go = ramp(t, LARGE.up + 6, LARGE.off);
  const high = 1 - soft(t, LARGE.in - 4, LARGE.press) + soft(t, LARGE.up, LARGE.up + 18); // 1 = in the air
  return { x: far * (come ** 2.4 + 1.05 * go ** 2.4), high, isGone: t >= LARGE.off };
};
/** The bell at the end: struck once, its sound dies away; the button goes down and up. */
export const bellAt = (t: number) => { const age = t - DONE; return { button: hump(age, 18), shake: settle(age - 6, 0.7, 34), age }; };
