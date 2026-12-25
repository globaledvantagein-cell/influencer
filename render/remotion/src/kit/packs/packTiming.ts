import { mix, ramp } from "../vfxTools";

/** Soft timing for the effect packs from 14 on. All times are ticks of 1/30 second and may be fractions. */

/** 0 to 1 with a soft start and a soft end, like a sine: for everything that comes, goes or changes colour. */
export const soft = (t: number, from: number, to: number) => { const p = ramp(t, from, to); return p * p * (3 - 2 * p); };
/** Own clock of a movement that starts from rest: after `long` ticks it runs at full speed, `long / 2` ticks late. */
export const softStart = (age: number, long: number) => (age <= 0 ? 0 : age < long ? (age * age) / (2 * long) : age - long / 2);
/** Own clock of a movement that is `whole` ticks long and must not stop at once: the last `long` ticks take twice the time. */
export const brake = (age: number, whole: number, long: number) => {
  const late = age - (whole - long);
  if (late <= 0) return age;
  const p = Math.min(1, late / (2 * long));
  return whole - long + long * (2 * p - p * p);
};
/** Ticks something has been running between `from` and `to`, with a soft start and a soft stop: times a speed it is an angle or a way. */
export const running = (t: number, from: number, to: number, long: number) => {
  const until = (a: number) => (a <= 0 ? 0 : a < long ? (a * a) / (2 * long) : a - long / 2);
  return until(t - from) - until(t - to);
};
/** Small slow sway after a push, once there and hardly back: it starts softly, so nothing jerks. `slow` = ticks of a full swing. */
export const settle = (age: number, size: number, slow = 40) => (age <= 0 ? 0 : size * Math.sin((age * Math.PI * 2) / slow) * Math.exp((-3 * age) / slow) * soft(age, 0, slow * 0.3));
/** Something a spring sets up while the air brakes it: 0 to 1, hardly past the end (1 %) and then still. `slow` = ticks until it stands. */
export const standUp = (age: number, slow = 36) => { const a = Math.max(0, age) * (36 / slow); return 1 - Math.exp(-0.13 * a) * (Math.cos(0.09 * a) + 1.444 * Math.sin(0.09 * a)); };
/** Up and down again, soft at both ends: 1 in the middle of `long` ticks. */
export const hump = (age: number, long: number) => (age <= 0 || age >= long ? 0 : Math.sin((Math.PI * age) / long) ** 2);
/** Seen from 0 to 1 and back to 0 within its life: nothing appears or disappears on one tick. */
export const inOut = (age: number, life: number, come = 12, go = 18) => soft(age, 0, Math.min(come, life * 0.4)) * (1 - soft(age, life - Math.min(go, life * 0.5), life));
/** From a to b between two moments, soft at both ends. */
export const slide = (t: number, from: number, to: number, a: number, b: number) => mix(a, b, soft(t, from, to));
