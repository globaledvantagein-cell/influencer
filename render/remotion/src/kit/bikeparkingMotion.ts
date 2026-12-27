import type { Vec3 } from "./physics";
import { simulate, stateAt } from "./physics";
import { soften } from "./softSteps";

/**
 * A city bike rolls up to a leaning hoop, brakes, leans against it and is locked: the U goes round the post and the seat tube from behind,
 * the bar closes it in front, the key turns. All lengths in centimetres. The front light has a hub dynamo: it burns while the wheel turns,
 * afterwards only the small parking light stays on.
 */
export const WHEEL = 34; // radius with its tyre
export const REST = 8; // where the bike stands in the end
export const HOOP = -7; // depth of the hoop behind the bike
const [ROLL, STOP] = [36, 46];
/** Way that is still to go: it brakes evenly, so the speed falls in a straight line and the stop is soft. */
const rest = (t: number) => ROLL * (1 - Math.min(1, Math.max(0, t) / STOP)) ** 2.2;
export const rollAt = (t: number) => REST - rest(t);
/** Turn of the wheels in radians: way through radius, so they never slip. */
export const wheelTurn = (t: number) => (ROLL - rest(t)) / WHEEL;
export const leanAt = (t: number) => 3.1 * soften(t, STOP - 6, STOP + 16);

/* the lock */
export const LONG = 35; // from the bend of the U to its tips
export const LOCK_HIGH = 61;
export type LockPlace = { at: Vec3; turn: number };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** The U: `at` = middle of its bend, turn 0 = open towards us, -90 = open towards the back of the bike (as it lies on the rack). */
export const lockAt = (t: number, onRack: Vec3): LockPlace => {
  const [up, over, down, on] = [soften(t, 64, 84), soften(t, 76, 102), soften(t, 96, 118), soften(t, 114, 132)];
  return {
    at: [mix(onRack[0], REST - 13.1, over), mix(mix(onRack[1], 126, up), LOCK_HIGH, down), mix(mix(onRack[2], -50, over), -16, on)],
    turn: -90 * (1 - over),
  };
};
/** The U is behind the bike once it has passed over the saddle. */
export const isBehind = (t: number) => t > 95;
export const barAt = (t: number, onRack: Vec3): LockPlace => {
  const [off, up, over, down, on] = [soften(t, 58, 72), soften(t, 64, 82), soften(t, 74, 100), soften(t, 92, 114), soften(t, 130, 144)];
  return {
    at: [mix(onRack[0] - 7 * off, REST - 13.1, over), mix(mix(onRack[1], 116, up), LOCK_HIGH, down), mix(mix(onRack[2], 42, over), LONG - 16, on)],
    turn: -90 * (1 - over),
  };
};
export const KEY = 146;
export const keyTurn = (t: number) => 90 * soften(t, KEY, KEY + 14);

/** Front light: full while the wheel turns, then the parking light. */
export const lightAt = (t: number) => soften(t, 0, 14) * mix(1, 0.5, soften(t, STOP - 8, STOP + 30));

/* a light breeze for the cloth on the basket, and the tag on the key that swings after every push */
export const breeze = (t: number) => Math.sin((t * Math.PI * 2) / 107) * 0.6 + Math.sin((t * Math.PI * 12) / 214 + 1) * 0.4;
const CALM = 214; // after so many ticks the breeze is the same again
const END = 460;
const run = simulate(END, [0, 0], (s, time, dt) => {
  const push = (keyTurn(time + 1) - keyTurn(time)) * 0.32 + breeze(time) * 0.035 + (soften(time, 130, 144) - soften(time - 1, 130, 144)) * -12;
  s[1] += (push - 0.05 * s[0] - 0.05 * s[1]) * dt;
  s[0] += s[1] * dt;
});
export const tagSwing = (t: number) => stateAt(run, 0, t < END - 1 ? t : END - 1 - CALM + ((t - END + 1) % CALM));
