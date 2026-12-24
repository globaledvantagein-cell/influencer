import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * Flour. A grain is 0.05 mm small: it stops within a millimetre and then goes with the air, so what flies is the air itself.
 * - The cloud under a falling object is a puff: the air that is pushed out from under it rolls up, takes in still air and gets
 *   wider with its way (radius = 0.24 x way, measured for turbulent puffs), so it slows down: way ~ (time)^(1/2) for the ones
 *   that rise, and an exponential stop for the ones along the ground.
 * - Flour sinks out of it at a few centimetres per second and lies where it was thrown.
 * Units of the object's board, time in frames.
 */
export const HOP = 42;
const GRAVITY = 0.36;
export const HOP_HIGH = 17;
const FLIGHT = 2 * Math.sqrt((2 * HOP_HIGH) / GRAVITY);
export const LANDING = Math.round(HOP + FLIGHT);
/** The object is thrown up by a spring under its plate, comes down into the flour and bounces once, softly. */
export const flourHopAt = (t: number, most: number) => {
  const age = t - HOP;
  const k = most / HOP_HIGH;
  if (age < 0) return -2.2 * EASE.inOut(ramp(age, -14, -2)) * (1 - ramp(age, -2, 0)); // the spring is pressed down first
  const v = Math.sqrt(2 * HOP_HIGH * GRAVITY);
  if (age < FLIGHT) return k * (v * age - (GRAVITY * age * age) / 2);
  const second = age - FLIGHT;
  const soft = v * 0.24;
  return k * Math.max(0, soft * second - (GRAVITY * second * second) / 2);
};
export type Puff = { x: number; y: number; r: number };
type Seed = { side: number; far: number; up: number; r: number; life: number; delay: number; sway: number };
const seedsOf = (count: number, name: string, isRising: boolean): Seed[] => range(count).map((i) => {
  const p = (what: string) => pick(i, `${name}${what}`);
  return isRising
    ? { side: mix(-1, 1, (i + 0.5) / count), far: mix(18, 74, p("f")), up: mix(70, 176, p("u")), r: mix(5, 9, p("r")), life: mix(64, 104, p("l")), delay: p("d") * 7, sway: p("s") * 6.3 }
    : { side: i % 2 ? 1 : -1, far: mix(30, 122, ((i >> 1) + p("f")) / (count / 2)), up: mix(2, 26, p("u") ** 2), r: mix(4, 8, p("r")), life: mix(48, 88, p("l")), delay: p("d") * 5, sway: p("s") * 6.3 };
});
const RISING = seedsOf(26, "flr", true);
const ALONG = seedsOf(26, "flg", false);
const FRONT = seedsOf(16, "flf", false);
/** Puffs of a burst `age` frames old round 0 0 = the middle of the foot; `y` upwards. They shrink away when they are thin. */
const puffsOf = (seeds: Seed[], age: number, isRising: boolean): Puff[] => seeds.flatMap(({ side, far, up, r, life, delay, sway }) => {
  const a = age - delay;
  if (a <= 0 || a >= life) return [];
  const way = isRising ? Math.sqrt(a / life) : 1 - Math.exp(-a / 13);
  const [x, y] = isRising ? [side * (34 + far * way), up * way] : [side * (40 + far * way), up * way + 3];
  const wide = r + 0.24 * (isRising ? up * 0.62 : far) * way;
  const fade = EASE.inOut(1 - ramp(a, life * 0.45, life));
  return [{ x: x + Math.sin(a * 0.05 + sway) * 3 * way, y: y - (isRising ? 10 * ramp(a, life * 0.6, life) : 0), r: wide * fade * Math.min(1, a / 3) }];
});
export const burstAt = (t: number) => {
  const age = t - LANDING;
  return { age, rising: puffsOf(RISING, age, true), along: puffsOf(ALONG, age, false), front: puffsOf(FRONT, age, false).map((q) => ({ ...q, x: q.x * 0.8 })) };
};
/** How much of the flour has come down on the slate behind the object: out of the cloud, so slowly at first. */
export const printAt = (t: number) => ramp(t, LANDING + 2, LANDING + 46);

/** The bakery below: a cam shakes the sieve, the plate with the cut-out goes up when enough flour lies on it. */
export const SIEVE = { from: 66, to: 158 };
export const LIFT = 172;
export const sieveAt = (t: number) => {
  const run = ramp(t, SIEVE.from, SIEVE.from + 12) * (1 - ramp(t, SIEVE.to - 8, SIEVE.to + 10));
  return { shake: Math.sin((t - SIEVE.from) * 1.25) * 4.4 * run, turn: (Math.max(0, Math.min(t, SIEVE.to + 6) - SIEVE.from) * 1.25 * 180) / Math.PI, run };
};
export const dustedAt = (t: number) => 1 - Math.exp(-3.2 * ramp(t, SIEVE.from + 8, SIEVE.to));
export const plateLiftAt = (t: number) => EASE.inOut(ramp(t, LIFT, LIFT + 34)) + (t > LIFT + 34 ? Math.sin((t - LIFT - 34) * 0.4) * 0.03 * Math.exp(-(t - LIFT - 34) / 16) : 0);
/** Falling grains between `top` and `floor`: they leave in bursts of the shaking and sink at one speed, the air holds them. */
export const siftAt = (t: number, count: number, half: number, fall: number, speed: number) => range(count).flatMap((i) => {
  const every = fall / speed;
  const start = SIEVE.from + 4 + ((i * 0.618) % 1) * every;
  const a = t - start;
  const n = Math.floor(a / every);
  if (a < 0 || start + n * every > SIEVE.to) return [];
  const p = pick(i + n * 97, "fls");
  return [{ x: (p * 2 - 1) * half + Math.sin(a * 0.12 + i) * 1.4, y: (a % every) * speed }];
});
/** The mixer: hopper opens, flour runs into the bowl, then the hook turns it with water into a ball of dough. */
export const POUR = { from: 26, to: 84 };
export const mixerAt = (t: number) => {
  const run = ramp(t, POUR.to + 6, POUR.to + 26);
  const age = Math.max(0, t - POUR.to - 6);
  return { poured: EASE.inOut(ramp(t, POUR.from, POUR.to)), turn: age < 20 ? (age * age * 0.32) / 40 : 0.32 * (age - 10), dough: ramp(t, POUR.to + 20, POUR.to + 100), run };
};
