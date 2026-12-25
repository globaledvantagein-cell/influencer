import { during } from "./calm";
import { simulate, spring, stateAt } from "./physics";

/**
 * A tram comes to a stop. It brakes evenly at 1.2 m/s² (the value in the maker's data sheet) and lets go of the brake in
 * the last third of a second. The body stands on springs: while braking the nose dips, when the braking ends it comes up
 * softly and does not swing on (the size of the dip is chosen for the eye, the real one is a third of it). The doors are sliding plug doors: first 80 mm outwards, then apart along the outside of the wall;
 * closing runs the other way round. The wire is lifted a little by the pantograph and trembles while it runs along.
 * 1 m = 27 units, time in frames.
 */
export const M = 27;
const BRAKE = (1.2 * M) / 900; // units per frame²
const FIRST = 3 * M / 30; // 3 m/s when we start to look
const STEP = 0.5 / 30;

const ride = simulate(170, [0, FIRST, 0, 0, 0, 0, 0], (s, _time, dt) => {
  const isRolling = s[1] > 0.002;
  // brake force follows its target with limited change (jerk), and eases off just before standing still
  const wish = isRolling ? Math.min(BRAKE, 0.02 + s[1] * 0.12) : 0;
  s[2] += Math.max(-STEP, Math.min(STEP, wish - s[2])) * Math.min(1, dt * 6);
  s[1] = isRolling ? Math.max(0, s[1] - s[2] * dt) : 0;
  s[0] += s[1] * dt;
  if (!isRolling) s[2] = 0;
  s[4] += spring(s[3], s[4], 0.335, 0.8, (isRolling ? s[2] : 0) * 1.95) * dt; // pitch in degrees, + = nose down
  s[3] += s[4] * dt;
  s[6] += spring(s[5], s[6], 0.19, 0.7, s[1] * 0.012) * dt; // wire
  s[5] += s[6] * dt;
});
const TOTAL = ride[170][0];
/** We join the ride in the middle of the braking. */
const JOIN = 26;
/** How far the nose still has to go, in units. */
export const toGo = (t: number) => TOTAL - stateAt(ride, 0, t + JOIN);
export const speedOf = (t: number) => stateAt(ride, 1, t + JOIN);
/** Nose-down angle; the second section follows a little later. */
export const pitchOf = (t: number, section = 0) => stateAt(ride, 3, Math.max(0, t + JOIN - section * 3));
export const wireSwing = (t: number) => stateAt(ride, 5, t + JOIN);
export const STOPPED = ride.findIndex((s) => s[1] <= 0.002) - JOIN;

/* doors, again and again while the tram waits */
export const RELEASE = STOPPED + 5;
export const DOOR_LOOP = 210;
const doors = simulate(DOOR_LOOP, [0, 0, 0, 0], (s, time, dt) => {
  const isOpening = time > 5 && time < 126;
  // out first, then sideways; closing: together first, then in
  const wishOut = isOpening || s[2] > 0.02 ? 1 : 0;
  const wishSide = isOpening && s[0] > 0.96 ? 1 : 0;
  // motors: a set speed, softly reached, slow over the last part of the way
  const go = (x: number, wish: number, top: number) => { const way = wish - x; return Math.sign(way) * Math.min(top, Math.abs(way) * 0.16 + 0.002) * (Math.abs(way) > 0.001 ? 1 : 0); };
  s[1] += (go(s[0], wishOut, 0.085) - s[1]) * 0.45 * dt;
  s[0] = Math.min(1, Math.max(0, s[0] + s[1] * dt));
  s[3] += (go(s[2], wishSide, 0.028) - s[3]) * 0.25 * dt;
  s[2] = Math.min(1, Math.max(0, s[2] + s[3] * dt));
});
const cycle = (t: number) => (t < RELEASE ? 0 : (t - RELEASE) % DOOR_LOOP);
export const doorOut = (t: number) => stateAt(doors, 0, cycle(t));
export const doorApart = (t: number) => stateAt(doors, 2, cycle(t));
/** The lamp in the button, 0 to 1 each: green when released, a slow red swell while the doors are about to close. */
export const doorLamp = (t: number) => { const c = cycle(t); const isOpen = t >= RELEASE; return { green: isOpen ? during(c, 0, 116, 12, 14) : 0, red: isOpen ? during(c, 108, 184, 14, 18) : 0, beat: 0.5 + 0.5 * Math.cos(c * 0.21) }; };
