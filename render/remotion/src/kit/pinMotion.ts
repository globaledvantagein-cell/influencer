import { soft } from "./calm";
import { swell } from "./motion";
import { simulate, spring, stateAt } from "./physics";

/**
 * A folded road map opens and push pins go into it. Creased paper is a row of springs: every fold wants to close a
 * little again, so the sheet swings past flat, comes back and rests as a shallow zigzag (rest angle and stiffness are
 * estimates, no measurement found). A calm hand sets every pin: it comes down a little tilted, slows as its point meets
 * the paper and is upright when the flange lies on it. The folds give way a little under every pin.
 */
export const PANELS = 6;
export const PINS = 5;
const REST = 8; // degrees each panel stays tilted
/** Frame in which each pin starts down. The first is the big one. */
export const DROP = [30, 42, 49, 56, 63];
export const NEEDLE = 9; // free length of the needle under the flange
const LONG = 300;
const PRESS = 34; // frames a pin takes from the hand to its place

/** Height of the flange above the paper. */
export const pinHeight = (i: number, t: number) => 64 * (1 - soft(t, DROP[i], DROP[i] + PRESS));
/** Lean in degrees. */
export const pinTilt = (i: number, t: number) => (i % 2 ? 7 : -7) * (1 - soft(t, DROP[i] + 4, DROP[i] + PRESS));
export const LANDED = DROP.map((f) => f + PRESS - 6);

/* per panel: tilt, speed */
const folds = simulate(LONG, Array.from({ length: PANELS }, () => [80, 0]).flat(), (s, time, dt) => {
  for (let i = 0; i < PANELS; i++) {
    const k = i * 2;
    const fromEdge = Math.min(i, PANELS - 1 - i);
    const pull = soft(time, 1 + fromEdge * 2.5, 26 + fromEdge * 2.5); // pulled open at both ends, the middle follows
    const landing = -0.09 * LANDED.reduce((v, f) => v + swell((time - f + 8) / 22), 0);
    // now and then a breath of air gets under the sheet
    const air = time > 120 ? 0.05 * swell((time % 90) / 44) : 0;
    s[k + 1] += (spring(pull * (s[k] - REST), s[k + 1], 0.2, 0.8) + landing + air) * dt;
    s[k] = Math.max(1, s[k] + s[k + 1] * dt);
  }
});
export const foldAngle = (i: number, t: number) => stateAt(folds, i * 2, t);

/** The thread between the pins is pulled tight. 1 = hangs loose, 0 = straight. */
export const THREAD = Math.max(...LANDED) + 6;
const thread = simulate(LONG, [1, 0], (s, time, dt) => {
  s[1] += spring(soft(time, THREAD + 34, THREAD + 54) * s[0], s[1], 0.24, 0.95) * dt;
  s[0] += s[1] * dt;
});
export const threadSag = (t: number) => stateAt(thread, 0, t);
