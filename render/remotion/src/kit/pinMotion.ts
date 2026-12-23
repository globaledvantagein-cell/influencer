import { simulate, spring, stateAt } from "./physics";

/**
 * A folded road map opens and push pins go into it. Creased paper is a row of springs: every fold wants to close a
 * little again, so the sheet swings past flat, comes back and rests as a shallow zigzag (rest angle and stiffness are
 * estimates, no measurement found). A pin is pressed down by a soft force; its point meets the paper and brakes,
 * it goes through, stops hard on its flange and the head quivers for a moment like a short stiff rod. Every pin that
 * lands shakes the folds of the paper.
 */
export const PANELS = 6;
export const PINS = 5;
const REST = 8; // degrees each panel stays tilted
/** Frame in which each pin starts down. The first is the big one. */
export const DROP = [30, 42, 49, 56, 63];
export const NEEDLE = 9; // free length of the needle under the flange
const LONG = 300;

/* per pin: height of the flange above the paper, speed, tilt, tilt speed */
const pins = simulate(LONG, Array.from({ length: PINS }, () => [64, 0, 0, 0]).flat(), (s, time, dt) => {
  for (let i = 0; i < PINS; i++) {
    const k = i * 4;
    if (time < DROP[i]) continue;
    const isPierced = s[k] < NEEDLE;
    let force = -0.62 - 0.05 * s[k + 1]; // the press
    if (isPierced) force += -s[k + 1] * 0.34; // paper and board grip the needle
    let hit = 0;
    s[k + 1] += force * dt;
    s[k] += s[k + 1] * dt;
    if (s[k] < 0) { hit = -s[k + 1]; s[k] = 0; s[k + 1] = 0; }
    s[k + 3] += spring(s[k + 2], s[k + 3], 1.25, 0.09) * dt + hit * (i % 2 ? 2.6 : -2.6);
    s[k + 2] += s[k + 3] * dt;
  }
});
export const pinHeight = (i: number, t: number) => stateAt(pins, i * 4, t);
export const pinTilt = (i: number, t: number) => stateAt(pins, i * 4 + 2, t);
export const LANDED = DROP.map((_, i) => pins.findIndex((s, f) => f > DROP[i] && s[i * 4] <= 0));

/* per panel: tilt, speed */
const folds = simulate(LONG, Array.from({ length: PANELS }, () => [80, 0]).flat(), (s, time, dt) => {
  for (let i = 0; i < PANELS; i++) {
    const k = i * 2;
    const fromEdge = Math.min(i, PANELS - 1 - i);
    if (time < 3 + fromEdge * 2.5) continue; // pulled open at both ends, the middle follows
    const landing = LANDED.some((f) => time >= f && time < f + 1) ? -1.5 : 0;
    // now and then a breath of air gets under the sheet
    const air = time > 120 && time % 90 < 7 ? 0.32 : 0;
    s[k + 1] += (spring(s[k] - REST, s[k + 1], 0.2, 0.34) + landing + air) * dt;
    s[k] = Math.max(1, s[k] + s[k + 1] * dt);
  }
});
export const foldAngle = (i: number, t: number) => stateAt(folds, i * 2, t);

/** The thread between the pins: pulled tight, it overshoots and hums out. 1 = hangs loose, 0 = straight. */
export const THREAD = Math.max(...LANDED) + 6;
const thread = simulate(LONG, [1, 0], (s, time, dt) => {
  if (time < THREAD + 16) return;
  s[1] += spring(s[0], s[1], 0.62, 0.12) * dt;
  s[0] += s[1] * dt;
});
export const threadSag = (t: number) => stateAt(thread, 0, t);
