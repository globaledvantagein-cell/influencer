import { simulate, spring, stateAt } from "./physics";
import { soften } from "./softSteps";

/**
 * How a good fridge door moves: it comes free softly, swings out on its own weight and glides to rest against its damper.
 * When pushed back, the air trapped behind it brakes it over the last degrees and the seal draws it shut without a knock.
 * The bottles in the door, their liquid and the note on it feel every change of speed: they lean once and come back.
 * State: bottle tilt + speed, liquid tilt + speed, note tilt + speed.
 */
export const LOOP = 270;
const WIDE = 122;
const [OPENS, OPENED] = [12, 74];
const [CLOSES, CLOSED] = [172, 236];
/** Quick to leave, long to arrive: 0 to 1. */
const glide = (k: number) => { const q = soften(k ** 0.8, 0, 1); return q; };
const angleAt = (c: number) => {
  if (c <= OPENS || c >= CLOSED) return 0;
  if (c < OPENED) return WIDE * glide((c - OPENS) / (OPENED - OPENS));
  return c < CLOSES ? WIDE : WIDE * (1 - glide((c - CLOSES) / (CLOSED - CLOSES)));
};
const speedOf = (c: number) => (angleAt(c + 0.5) - angleAt(c - 0.5));

const run = simulate(LOOP, [0, 0, 0, 0, 0, 0], (s, time, dt) => {
  const push = speedOf(time + 0.5) - speedOf(time - 0.5); // what everything on the door feels
  s[1] += spring(s[0], s[1], 0.3, 0.75, -push * 5) * dt;
  s[0] += s[1] * dt;
  s[3] += spring(s[2], s[3], 0.22, 0.6, push * 5) * dt;
  s[2] += s[3] * dt;
  s[5] += spring(s[4], s[5], 0.2, 0.7, -speedOf(time) * 0.16) * dt;
  s[4] += s[5] * dt;
});

export const doorAngle = (t: number) => angleAt(t % LOOP);
export const doorSpeed = (t: number) => speedOf(t % LOOP);
export const bottleTilt = (t: number) => stateAt(run, 0, t % LOOP);
export const liquidTilt = (t: number) => stateAt(run, 2, t % LOOP);
export const noteTilt = (t: number) => stateAt(run, 4, t % LOOP);
/** Frame of the loop in which the door is shut again. */
export const SHUT = CLOSED - 6;
/** Frame in which the seal lets go. */
export const FREE = OPENS + 8;
