import { simulate, spring, stateAt } from "./physics";

/**
 * How a fridge door moves. The magnetic seal holds it until the pull is stronger, then it comes free with a jerk; it
 * swings with its own inertia against hinge friction and the air it pushes, knocks softly against the hinge stop, and
 * rests. When pushed back, the air trapped behind it brakes it over the last degrees, then the magnets catch it and
 * snap it shut. The bottles in the door and the note on it feel every change of speed.
 * State: angle, its speed, bottle tilt + speed, liquid tilt + speed, note tilt + speed.
 */
export const LOOP = 240;
const PULL = 14; // the hand pulls from here …
const PUSH = 150; // … and gives it a push from here
const STOP = 127;

const run = simulate(LOOP, [0, 0, 0, 0, 0, 0, 0, 0], (s, time, dt) => {
  const [a, v] = s;
  const pull = time > PULL && time < PULL + 11 ? 0.79 : 0;
  const push = time > PUSH && time < PUSH + 9 ? -0.86 : 0;
  const magnet = a < 9 ? -0.5 * Math.exp(-a / 1.6) : 0;
  const friction = -0.028 * v - 0.05 * Math.tanh(v * 6); // drag, and the dry friction that lets it come to rest
  const airCushion = v < 0 && a < 26 ? (-0.9 * v) / (a + 5) : 0;
  const acc = pull + push + magnet + friction + airCushion;
  const before = v;
  s[1] += acc * dt;
  s[0] += s[1] * dt;
  if (s[0] < 0) {
    s[0] = 0;
    s[1] = s[1] < -0.25 ? -s[1] * 0.16 : 0;
  }
  if (s[0] > STOP) {
    s[0] = STOP;
    s[1] = -s[1] * 0.3;
  }
  const jerk = (s[1] - before) / dt; // what everything on the door feels
  s[3] += spring(s[2], s[3], 0.95, 0.09, -jerk * 1.5) * dt;
  s[2] = Math.max(-9, Math.min(9, s[2] + s[3] * dt));
  s[5] += spring(s[4], s[5], 0.5, 0.07, jerk * 1.1) * dt;
  s[4] = Math.max(-15, Math.min(15, s[4] + s[5] * dt));
  s[7] += spring(s[6], s[7], 0.42, 0.12, -s[1] * 0.34) * dt;
  s[6] = Math.max(-26, Math.min(26, s[6] + s[7] * dt));
});

export const doorAngle = (t: number) => stateAt(run, 0, t % LOOP);
export const doorSpeed = (t: number) => stateAt(run, 1, t % LOOP);
export const bottleTilt = (t: number) => stateAt(run, 2, t % LOOP);
export const liquidTilt = (t: number) => stateAt(run, 4, t % LOOP);
export const noteTilt = (t: number) => stateAt(run, 6, t % LOOP);
/** Frame of the loop in which the door falls shut. */
export const SHUT = run.findIndex((s, i) => i > PUSH && s[0] < 0.05);
/** Frame in which the seal lets go. */
export const FREE = run.findIndex((s) => s[0] > 1.5);
