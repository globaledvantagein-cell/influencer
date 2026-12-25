import { simulate, stateAt } from "./physics";
import { soften } from "./softSteps";

/**
 * What moves in a cash machine, as forces. A motor with rollers draws the card in and pushes it out at a steady speed
 * (it starts and stops softly because the rollers grip by friction); the presenter pushes the bundle of notes out of the
 * slot the same way. Paper is springy: the free end of the notes sags under its weight as more of it sticks out, and
 * gives way a little when the motor stops. The order is the real one: card back first, then the money.
 * State: card position (0 outside … 1 swallowed), speed; notes out (0 … 1), speed; sag of the free edge, speed.
 */
export const LOOP = 250;
export const BEGIN = 12; // the story is shown from here on, so that its main moment comes within a scene of 5 s
export const KEYS = [26, 31, 37, 42]; // the four digits of the PIN
export const CHOOSE = 49; // the amount
export const CARD_BACK = 53;
export const CARD_GONE = 68;
export const SHUTTER = 74;
export const PAY = 82;
export const TAKE = 106;
const SHUT = 138;

const run = simulate(LOOP, [0, 0, 0, 0, 0, 0], (s, time, dt) => {
  // motors: drive towards a set speed, limited by grip
  const cardSpeed = time > 12 && time < CARD_BACK ? (s[0] < 1 ? 0.1 : 0) : time >= CARD_BACK ? (s[0] > 0 ? -0.1 : 0) : 0;
  s[1] += Math.max(-0.05, Math.min(0.05, (cardSpeed - s[1]) * 0.7)) * dt;
  s[0] = Math.min(1, Math.max(0, s[0] + s[1] * dt));
  const noteSpeed = time > PAY && s[2] < 0.94 ? 0.056 : 0;
  const push = Math.max(-0.06, Math.min(0.03, (noteSpeed - s[3]) * 0.6));
  s[3] += push * dt;
  s[2] = Math.min(1, s[2] + s[3] * dt);
  // a strip of paper held at one end: sag grows with its free length, stiffness drops with it
  const free = Math.max(0.05, s[2]);
  const w = 0.62 / (0.45 + free);
  s[5] += (0.24 * free - w * w * s[4] - 0.8 * s[5] - push * 5) * dt;
  s[4] += s[5] * dt;
});
export const cardIn = (t: number) => stateAt(run, 0, t);
export const notesOut = (t: number) => stateAt(run, 2, t);
export const noteSag = (t: number) => stateAt(run, 4, t);

/** The steel shutter in front of the slot: a flap that a small motor lifts, and lets down again. */
export const shutterOpen = (t: number) => soften(t, SHUTTER, SHUTTER + 13) * (1 - soften(t, SHUT, SHUT + 16));
