import { mix, ramp } from "../vfxTools";

/**
 * Stamps that do their work alone: from the carousel to the ink pad, to the page, and back.
 * - Every hop is a throw: even sideways, up and down with g = 0.62 units per frame^2 (a hop of 16 frames is 20 units high). A
 *   higher or lower place at the end only tilts the arc.
 * - On landing the wooden handle sinks onto its spring and comes back, a stiff swing of 9 frames.
 * - Fresh ink is dark and wet, it dries within two seconds (the water goes with 1 - exp(-t / 24)).
 */
export const DESK = { first: 36, every: 42, ink: 15, press: 23, page: 39, lift: 47, home: 64 } as const;
export const STAMPS = 4;
export const DONE = DESK.first + DESK.every * (STAMPS - 1) + DESK.lift + 6;
const G = 0.62;
type Spot = readonly [number, number];
const hop = (from: Spot, to: Spot, age: number, long: number): Spot => { const k = Math.min(1, age / long); return [mix(from[0], to[0], k), mix(from[1], to[1], k) - (G / 2) * age * Math.max(0, long - age)]; };
const sink = (age: number) => (age < 0 ? 0 : age < 3 ? age / 3 : Math.exp(-(age - 3) / 4) * Math.cos(((age - 3) * 2 * Math.PI) / 9));
/** Frame at which stamp i touches the page. */
export const printedAt = (i: number) => DESK.first + i * DESK.every + DESK.page;
/** Where stamp i is; null = it hangs on the carousel. `down` = how far the handle is pressed. */
export const stampAt = (t: number, i: number, home: Spot, pad: Spot, page: Spot) => {
  const age = t - DESK.first - i * DESK.every;
  if (age <= 0 || age >= DESK.home) return null;
  if (age < DESK.ink) return { at: hop(home, pad, age, DESK.ink), down: 0, tilt: 7 * Math.sin((age / DESK.ink) * Math.PI), isFlying: true };
  if (age < DESK.press) return { at: pad, down: sink(age - DESK.ink), tilt: 0, isFlying: false };
  if (age < DESK.page) return { at: hop(pad, page, age - DESK.press, DESK.page - DESK.press), down: 0, tilt: -9 * Math.sin(((age - DESK.press) / (DESK.page - DESK.press)) * Math.PI), isFlying: true };
  if (age < DESK.lift) return { at: page, down: sink(age - DESK.page), tilt: 0, isFlying: false };
  return { at: hop(page, home, age - DESK.lift, DESK.home - DESK.lift), down: 0, tilt: 8 * Math.sin(((age - DESK.lift) / (DESK.home - DESK.lift)) * Math.PI), isFlying: true };
};
/** Turn of the carousel in degrees: a push before every pick, then the bearing brakes it. */
export const carouselAt = (t: number) => { let turn = 20; for (let i = 0; i < STAMPS; i++) turn += 60 * (1 - Math.exp(-Math.max(0, t - DESK.first - i * DESK.every - 2) / 9)); return turn; };
export const wetAt = (age: number) => Math.exp(-Math.max(0, age) / 24);
/** The large stamp at the object: slides in, is pressed, springs up, flies off to the side. */
export const LARGE = { in: 18, press: 22, up: 31, off: 62 } as const;
/** `far` = way to the edge of the page, so that it comes from outside and leaves completely. */
export const largeAt = (t: number, far: number) => {
  const come = 1 - ramp(t, 0, LARGE.in);
  const go = ramp(t, LARGE.up + 3, LARGE.off);
  const high = Math.max(come > 0 ? 1 : 1 - ramp(t, LARGE.in, LARGE.press) ** 2, ramp(t, LARGE.up, LARGE.up + 5)); // 1 = in the air
  return { x: far * (come ** 2 + 1.05 * go ** 2), high, isGone: t >= LARGE.off };
};
/** The bell at the end: struck once, its sound dies away; the button goes down and up. */
export const bellAt = (t: number) => { const age = t - DONE; return { button: age < 0 || age > 8 ? 0 : Math.sin((age / 8) * Math.PI), shake: age < 0 ? 0 : Math.exp(-age / 14) * Math.sin(age * 1.1), age }; };
