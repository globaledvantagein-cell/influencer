import { minJerk } from "./objectStyle";
import { simulate, stateAt } from "./physics";

/**
 * A letter goes into a post box. The flap hangs from its hinge like a pendulum; it can only swing inwards, the passing
 * letter holds it open, and when the letter is through, gravity drops it and it claps against its frame a few times,
 * softer each time. The box stands on a long steel pole, a stiff spring: every clap, and the letter landing on the pile
 * inside, makes it sway for a moment.
 * State: flap angle in degrees, its speed; sway of the pole in degrees, its speed.
 */
export const EACH = 58; // one letter
export const LETTERS = 3;
export const LOOP = EACH * LETTERS + 26;
const FIRST = 8;
const ARRIVE = 24; // the letter is at the slot
const INSIDE = 40; // and has slipped through
const LAND = 47; // and drops on the others

/** Letter number and its own clock. */
export const letterAt = (t: number) => {
  const c = (t % LOOP) - FIRST;
  const n = Math.min(LETTERS - 1, Math.max(0, Math.floor(c / EACH)));
  return { n, clock: c - n * EACH };
};
/** 0 → 1: the flight to the slot; and how far it has been pushed in (0 → 1). */
export const flight = (clock: number) => minJerk(Math.min(1, Math.max(0, clock / ARRIVE)));
export const pushed = (clock: number) => { const p = Math.min(1, Math.max(0, (clock - ARRIVE + 1) / (INSIDE - ARRIVE + 1))); return p * p * (3 - 2 * p); };

const run = simulate(LOOP, [0, 0, 0, 0], (s, time, dt) => {
  const { clock } = letterAt(time);
  const isPassing = clock > ARRIVE && clock < INSIDE;
  s[1] += (-3.1 * Math.sin((s[0] * Math.PI) / 180) * 1.6 - 0.05 * s[1]) * dt;
  s[0] += s[1] * dt;
  if (isPassing) {
    // the edge of the letter pushes the flap in quickly, then the paper slides along underneath it
    const held = 58 * minJerk(Math.min(1, (clock - ARRIVE) / 5));
    if (s[0] < held) { s[1] = Math.max(s[1], (held - s[0]) / dt / 24); s[0] = held; }
    s[1] *= 1 - 0.3 * dt;
  }
  let blow = 0;
  if (s[0] < 0) { blow = -s[1]; s[1] = -s[1] * 0.42; s[0] = 0; if (Math.abs(s[1]) < 0.4) s[1] = 0; }
  const landing = clock > LAND && clock < LAND + 1.2 ? 0.1 : 0;
  s[3] += (-0.3 * s[2] - 0.075 * s[3] + landing) * dt + blow * 0.012;
  s[2] += s[3] * dt;
});
export const flapAngle = (t: number) => stateAt(run, 0, t % LOOP);
export const poleSway = (t: number) => stateAt(run, 2, t % LOOP);
