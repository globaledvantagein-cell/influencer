import { soft } from "./calm";
import { minJerk } from "./objectStyle";
import { simulate, stateAt } from "./physics";

/**
 * A self-inking stamp at work, ticks of the story: its bands are set step by step, the cap is pressed down against two springs, the plate leaves its pad,
 * swings over and meets the paper, the springs bring it back, the stamp goes aside and the print stands on the sheet. Lengths in units of the drawing.
 */
const FIRST_STEP = 12;
const STEP_EVERY = 11;
export const PRESS = 54;
export const CONTACT = 84;
const RELEASE = 92;
const LIFT = 124;
export const ASIDE = 158;
export const TRAVEL = 44; // way of the axis from the pad down to the paper

/** Steps the word band has gone; every step is a soft click of its wheel. */
export const wordsAt = (t: number) => [0, 1, 2].reduce((sum, k) => sum + soft(t, FIRST_STEP + k * STEP_EVERY, FIRST_STEP + k * STEP_EVERY + 7), 0);
export const signsAt = (t: number) => soft(t, FIRST_STEP + 3 * STEP_EVERY, FIRST_STEP + 3 * STEP_EVERY + 7);
/** The hand leads, the cap follows with its weight; the paper stops it. 0 = up, 1 = on the paper. */
const lead = (t: number) => minJerk(Math.min(1, Math.max(0, (t - PRESS) / (CONTACT - PRESS - 1)))) * 1.04 - 1.04 * minJerk(Math.min(1, Math.max(0, (t - RELEASE) / 26)));
const run = simulate(100, [0, 0], (s, time, dt) => {
  let force = 1.9 * (lead(PRESS + time) - s[0]) - 2.3 * s[1];
  if (s[0] > 1) force += -8 * (s[0] - 1) - 2 * s[1];
  s[1] += force * dt;
  s[0] += s[1] * dt;
});
export const pressAt = (t: number) => (t < PRESS ? 0 : Math.max(0, stateAt(run, 0, t - PRESS)));
/** Angle of the plate for a way of the axis: it first leaves the pad, swings over in the middle and comes down flat. 180 = to the pad, 0 = to the paper. */
export const turnOf = (way: number) => 180 * (1 - soft(way, 0.12, 0.88));
export const inkAt = (t: number) => soft(t, CONTACT - 1, CONTACT + 1);
/** The stamp goes aside: up, over, down. */
export const asideAt = (t: number) => soft(t, LIFT + 5, ASIDE - 4);
export const heightAt = (t: number) => soft(t, LIFT, LIFT + 13) - soft(t, ASIDE - 14, ASIDE);
/** A breath of air under the lower corner of the sheet, for ever. */
export const airAt = (t: number) => 0.55 + 0.3 * Math.sin(t / 23) + 0.15 * Math.sin(t / 14.3);
