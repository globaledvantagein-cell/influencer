import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { hump, running, soft, softStart } from "./packTiming";

/**
 * Flour. A grain is 0.05 mm small: it stops within a millimetre and then goes with the air, so what flies is the air itself.
 * - The cloud under a falling object is a puff: the air that is pushed out from under it rolls up, takes in still air and gets
 *   wider with its way (radius = 0.24 x way, measured for turbulent puffs), so it slows down: way ~ (time)^(1/2) for the ones
 *   that rise, and an exponential stop for the ones along the ground.
 * - Flour sinks out of it at a few centimetres per second and lies where it was thrown.
 * Units of the object's board, time in frames.
 */
export const HOP = 42;
export const HOP_HIGH = 17;
const FLIGHT = 46;
export const LANDING = HOP + FLIGHT - 9; // the air is pressed out from under it just before it stands
/** The object is lifted by a spring under its plate and comes down into the flour, which takes up its fall. */
export const flourHopAt = (t: number, most: number) => most * hump(t - HOP, FLIGHT) - 2 * hump(t - HOP + 24, 30) - 1.4 * hump(t - LANDING - 4, 36);
export type Puff = { x: number; y: number; r: number };
type Seed = { side: number; far: number; up: number; r: number; life: number; delay: number; sway: number };
const seedsOf = (count: number, name: string, isRising: boolean): Seed[] => range(count).map((i) => {
  const p = (what: string) => pick(i, `${name}${what}`);
  return isRising
    ? { side: mix(-1, 1, (i + 0.5) / count), far: mix(18, 74, p("f")), up: mix(70, 176, p("u")), r: mix(5, 9, p("r")), life: mix(88, 136, p("l")), delay: p("d") * 12, sway: p("s") * 6.3 }
    : { side: i % 2 ? 1 : -1, far: mix(30, 122, ((i >> 1) + p("f")) / (count / 2)), up: mix(2, 26, p("u") ** 2), r: mix(4, 8, p("r")), life: mix(72, 118, p("l")), delay: p("d") * 10, sway: p("s") * 6.3 };
});
const RISING = seedsOf(26, "flr", true);
const ALONG = seedsOf(26, "flg", false);
const FRONT = seedsOf(16, "flf", false);
/** Puffs of a burst `age` frames old round 0 0 = the middle of the foot; `y` upwards. They shrink away when they are thin. */
const puffsOf = (seeds: Seed[], age: number, isRising: boolean): Puff[] => seeds.flatMap(({ side, far, up, r, life, delay, sway }) => {
  const a = age - delay;
  if (a <= 0 || a >= life) return [];
  const run = softStart(a, 16);
  const way = isRising ? Math.sqrt((run / life) * soft(a, 0, 40)) : 1 - Math.exp(-run / 21);
  const [x, y] = isRising ? [side * (34 + far * way), up * way] : [side * (40 + far * way), up * way + 3];
  const wide = r + 0.24 * (isRising ? up * 0.62 : far) * way;
  const fade = EASE.inOut(1 - ramp(a, life * 0.45, life));
  return [{ x: x + Math.sin(a * 0.035 + sway) * 4 * way, y: y - (isRising ? 12 * soft(a, life * 0.4, life) : 0), r: wide * fade * soft(a, 0, 14) }];
});
export const burstAt = (t: number) => {
  const age = t - LANDING;
  return { age, rising: puffsOf(RISING, age, true), along: puffsOf(ALONG, age, false), front: puffsOf(FRONT, age, false).map((q) => ({ ...q, x: q.x * 0.8 })) };
};
/** How much of the flour has come down on the slate behind the object: out of the cloud, so slowly at first. */
export const printAt = (t: number) => soft(t, LANDING + 4, LANDING + 70);

/** The bakery below: a cam shakes the sieve, the plate with the cut-out goes up when enough flour lies on it. */
export const SIEVE = { from: 58, to: 150 };
export const LIFT = 180;
export const sieveAt = (t: number) => {
  const run = soft(t, SIEVE.from, SIEVE.from + 20) * (1 - soft(t, SIEVE.to - 14, SIEVE.to + 14));
  const turn = running(t, SIEVE.from, SIEVE.to, 18) * 0.34; // one push of the cam in 0.6 s
  return { shake: Math.sin(turn) * 4.4 * run, turn: (turn * 180) / Math.PI, run };
};
export const dustedAt = (t: number) => 1 - Math.exp(-3.2 * ramp(t, SIEVE.from + 8, SIEVE.to));
export const plateLiftAt = (t: number) => EASE.inOut(ramp(t, LIFT, LIFT + 52));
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
export const mixerAt = (t: number) => ({ poured: soft(t, POUR.from, POUR.to + 6), turn: softStart(t - POUR.to - 6, 30) * 0.2, dough: soft(t, POUR.to + 16, POUR.to + 110), run: soft(t, POUR.to + 6, POUR.to + 36) });
/** The falling flour between the hopper and the bowl: upper and lower end of the stream, `fall` units long. */
export const streamAt = (t: number, fall: number) => ({ top: Math.min(fall, 0.3 * Math.max(0, t - POUR.to) ** 2), end: Math.min(fall, 0.3 * Math.max(0, t - POUR.from) ** 2) });
