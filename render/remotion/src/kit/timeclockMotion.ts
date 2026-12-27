import { minJerk } from "./objectStyle";
import { soft } from "./calm";
import { simulate, stateAt } from "./physics";

/**
 * A time clock at work, in ticks of the story: a card is drawn out of the rack, drops into the slot onto its stop, the lever is pulled, the cam
 * throws the hammer against the card and the type behind it, the card goes back to its place. The pendulum lets the wheels on by one tooth
 * at every swing. Lengths in units of the drawing.
 */
export const CARD = { w: 28, h: 56 };
export const LEDGE = 52; // height of the slot
export const DIVE = 40.2; // how far the card goes in
const OUT = 14;
const OVER = 30;
export const DROP = 50;
export const LEVER = 74;
export const STRIKE = 88;
const LIFT = 112;
const HOME = 128;
export const IN = 154;
export const BEAT = 24; // one swing of the pendulum

/** Falls along the guides (they brake a little), hits the stop and comes to rest there with one small hop. */
const HEIGHT = DIVE + 5;
const fall = simulate(60, [HEIGHT, 0], (s, _time, dt) => {
  let force = -0.42 - 0.05 * s[1];
  if (s[0] < 0) force += -2.6 * s[0] - 1.5 * s[1];
  s[1] += force * dt;
  s[0] += s[1] * dt;
});
const part = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** Where the card is: `rack` 1 = in its place in the rack, 0 = drawn out of it; `over` 0 = at the rack, 1 = above the clock; `high` = height over the stop. */
export const cardAt = (t: number) => ({
  rack: 1 - minJerk(part(t, OUT, OUT + 16)) + minJerk(part(t, IN, IN + 18)),
  over: minJerk(part(t, OVER, DROP - 1)) - minJerk(part(t, HOME, IN - 1)),
  high: t < DROP ? HEIGHT : t < LIFT ? stateAt(fall, 0, t - DROP) : HEIGHT * minJerk(part(t, LIFT, HOME + 2)),
});
export const isOutAt = (t: number) => t > OUT + 15 && t < IN + 2;
/** Lever 0 to 1: pulled down with weight, let go, its spring takes it back while a brake slows it. */
export const leverAt = (t: number) => soft(t, LEVER, STRIKE) - soft(t, STRIKE + 5, STRIKE + 30);
/** Hammer: 0 = drawn back, 1 = on the card. The cam draws it back a little, then lets it go. */
const blow = simulate(60, [-0.25, 0], (s, time, dt) => {
  let force = time < 9 ? 0.09 - 0.02 * s[1] : -0.035 * (s[0] - 0) - 0.2 * s[1];
  if (s[0] > 1) force += -4 * (s[0] - 1) - 2.2 * s[1];
  s[1] += force * dt;
  s[0] += s[1] * dt;
});
export const hammerAt = (t: number) => (t < STRIKE - 4 ? -0.25 * soft(t, LEVER, STRIKE - 5) : stateAt(blow, 0, t - STRIKE + 4));
/** Ink is on the card from the blow on. */
export const markAt = (t: number) => soft(t, STRIKE, STRIKE + 3);
/** The case gives way a little under the blow. */
export const joltAt = (t: number) => { const s = t - STRIKE; return s < 0 ? 0 : 0.7 * Math.exp(-s / 5) * Math.sin(s * 0.9); };
export const pendulumAt = (t: number) => 9 * Math.sin((t / BEAT) * Math.PI);
/** Teeth the escapement has let through; a tooth passes quickly but softly whenever the pendulum is in the middle. */
export const teethAt = (t: number) => { const beats = t / BEAT; const whole = Math.floor(beats); return whole + soft(beats - whole, 0, 0.34); };
/** Cam turns once while the lever is pulled. */
export const camAt = (t: number) => 360 * soft(t, LEVER, STRIKE + 6);
/** Minutes after one to eight; the hand jumps to the full hour before the card is stamped and then once a minute of real time. */
export const minuteAt = (t: number) => -1 + soft(t, DROP + 12, DROP + 18) + (t > 400 ? Math.floor((t - 400) / 1440) + soft((t - 400) % 1440, 0, 6) : 0);
