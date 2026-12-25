import { during, soft } from "./calm";
import { minJerk } from "./objectStyle";

/**
 * A letter goes into a post box. The flap hangs from its hinge and can only swing inwards; the passing letter holds it
 * open, and behind the letter it sinks back softly, as if a damper held it. The box stands on a long steel pole and
 * gives way a little, once, while a letter is pushed in.
 */
export const EACH = 58; // one letter
export const LETTERS = 3;
export const LOOP = EACH * LETTERS + 26;
const FIRST = 8;
const ARRIVE = 24; // the letter is at the slot
const INSIDE = 40; // and has slipped through

/** Letter number and its own clock. */
export const letterAt = (t: number) => {
  const c = (t % LOOP) - FIRST;
  const n = Math.min(LETTERS - 1, Math.max(0, Math.floor(c / EACH)));
  return { n, clock: c - n * EACH };
};
/** 0 → 1: the flight to the slot; and how far it has been pushed in (0 → 1). */
export const flight = (clock: number) => minJerk(Math.min(1, Math.max(0, clock / ARRIVE)));
export const pushed = (clock: number) => { const p = Math.min(1, Math.max(0, (clock - ARRIVE + 1) / (INSIDE - ARRIVE + 1))); return p * p * (3 - 2 * p); };

/** Every letter of the round, by its own clock. */
const overLetters = (value: (clock: number) => number) => (t: number) => { const c = (t % LOOP) - FIRST; let sum = 0; for (let n = 0; n < LETTERS; n++) sum += value(c - n * EACH); return sum; };
export const flapAngle = overLetters((clock) => 58 * soft(clock, ARRIVE - 2, ARRIVE + 10) * (1 - soft(clock, INSIDE - 1, INSIDE + 24)));
export const poleSway = overLetters((clock) => 0.35 * during(clock, ARRIVE, INSIDE + 26, 16, 22));
