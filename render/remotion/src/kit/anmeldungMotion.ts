import { simulate, stateAt } from "./physics";

/**
 * How a hand stamp moves. A hand is a soft spring: it leads, the stamp follows with its weight. Where the stamp meets
 * the ink pad (soft) or the paper on the desk (hard, with a thin rubber face in between) the surface pushes back, so the
 * rubber is squeezed, the stamp rests under pressure, and it comes off again with a small tug from the wet ink.
 * State: height of the rubber face, its speed, lift of the paper's front edge, its speed.
 */
export const LOOP = 250;
export type Place = [number, number];
export const DESK: Place = [73, 34];
export const PAD: Place = [73, 92];
export const SEAL: Place = [17, 40]; // where the seal goes on the form
export const PAD_TOP = 5;

const ease5 = (p: number) => p * p * p * (10 - 15 * p + 6 * p * p);
const through = (keys: [number, number][], t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * ease5((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
  return keys[keys.length - 1][1];
};
/** Height the hand wants; below a surface = it presses. */
const HAND: [number, number][] = [[34, 0], [43, 30], [50, 2.6], [53, 2.6], [58, 15], [63, 2.4], [67, 2.4], [77, 36], [87, 25], [93, -4.5], [104, -4.5], [111, 24], [118, 30], [130, 0]];
const GO_X: [number, number][] = [[70, PAD[0]], [86, SEAL[0]], [109, SEAL[0]], [125, DESK[0]]];
const GO_Y: [number, number][] = [[36, DESK[1]], [47, PAD[1]], [70, PAD[1]], [86, SEAL[1]], [109, SEAL[1]], [125, DESK[1]]];
export const stampPlace = (t: number): Place => [through(GO_X, t % LOOP), through(GO_Y, t % LOOP)];

const run = simulate(LOOP, [0, 0, 0, 0], (s, time, dt) => {
  const place = stampPlace(time);
  const onPad = Math.abs(place[1] - PAD[1]) < 12 && place[0] > 60;
  const floor = onPad ? PAD_TOP : 0;
  let force = 0.62 * (through(HAND, time) - s[0]) - 1.5 * s[1];
  const deep = floor - s[0];
  if (deep > 0) force += (onPad ? 0.9 : 5) * deep - (onPad ? 0.5 : 1.4) * s[1];
  s[1] += force * dt;
  s[0] += s[1] * dt;
  // the sheet: held down while pressed, pulled up a little by the ink, then it sinks back
  const tug = time > 104.5 && time < 114 ? 0.9 * Math.sin(((time - 104.5) / 9.5) * Math.PI) ** 2 : 0;
  s[3] += (tug - 0.09 * s[2] - 0.5 * s[3]) * dt;
  s[2] = Math.max(0, s[2] + s[3] * dt);
});
export const stampHeight = (t: number) => stateAt(run, 0, t % LOOP);
export const stampSpeed = (t: number) => stateAt(run, 1, t % LOOP);
export const sheetLift = (t: number) => stateAt(run, 2, t % LOOP);
/** Frame in which the rubber first touches the paper, and in which it leaves it. */
export const TOUCH = run.findIndex((s, i) => i > 84 && s[0] < 0.05);
export const LEAVE = run.findIndex((s, i) => i > TOUCH + 4 && s[0] > 0.05);
