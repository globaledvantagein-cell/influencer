import { soft } from "./calm";
import { minJerk } from "./objectStyle";
import { simulate, stateAt } from "./physics";

/**
 * Filing cabinet, ticks of the story: the key turns, the drawer runs out heavily, the hanging folders swing on their rails because it stops, one folder
 * rises, opens towards us and its contract comes up a little. Lengths in units of the drawing.
 */
export const OUT = 62; // full extension
const KEY = 6;
const PULL = 13;
const PULL_LONG = 30;
export const RISE = 56;
export const RISE_LONG = 26;
export const FLAP = 84;
export const PAPER_UP = 108;
export const CALM = 150;

export const keyAt = (t: number) => 90 * soft(t, KEY, KEY + 8);
/** A loaded drawer: starts slowly, stops softly. */
export const drawerAt = (t: number) => OUT * minJerk(Math.min(1, Math.max(0, (t - PULL) / PULL_LONG)));
/** The folders hang on their hooks: they lag behind the drawer and swing on when it stands. Degrees, > 0: the lower edge is behind. */
const swings = [0, 1, 2].map((k) => simulate(400, [0, 0], (s, time, dt) => {
  const pull = drawerAt(PULL + time + 0.5) - 2 * drawerAt(PULL + time) + drawerAt(PULL + time - 0.5);
  s[1] += (pull * 4 * 1.9 - (0.052 + k * 0.007) * s[0] - 0.075 * s[1]) * dt;
  s[0] += s[1] * dt;
}));
export const swingAt = (i: number, t: number) => stateAt(swings[i % 3], 0, t - PULL);
export const riseAt = (t: number) => soft(t, RISE, RISE + RISE_LONG);
/** The front half of the folder falls open against its stiff fold; afterwards it breathes. Degrees from the back half. */
const fall = simulate(120, [0, 0], (s, time, dt) => {
  const goal = 104 * minJerk(Math.min(1, time / 24));
  s[1] += (0.16 * (goal - s[0]) - 0.52 * s[1]) * dt;
  s[0] += s[1] * dt;
});
export const flapAt = (t: number) => stateAt(fall, 0, t - FLAP) + soft(t, CALM, CALM + 30) * 2.2 * Math.sin((t - CALM) / 19);
export const paperAt = (t: number) => soft(t, PAPER_UP, PAPER_UP + 20);
/** Key tag on its ring: swings when the key is turned and when the drawer goes; later a breath of air moves it. */
const tag = simulate(420, [0, 0], (s, time, dt) => {
  const push = time > KEY && time < KEY + 8 ? 1.5 : 0;
  s[1] += (push - 0.055 * s[0] - 0.045 * s[1]) * dt;
  s[0] += s[1] * dt;
});
export const tagAt = (t: number) => stateAt(tag, 0, t) + soft(t, CALM, CALM + 60) * 5 * Math.sin((t - CALM) / 16);
export const leafAt = (i: number, t: number) => 2.4 * Math.sin(t / 26 + i * 1.3) + 1.1 * Math.sin(t / 15 + i * 2.1);
