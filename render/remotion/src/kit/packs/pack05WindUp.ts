import { EASE } from "../motion";
import { mix, ramp, range } from "../vfxTools";

/**
 * A clockwork is wound up and lets its energy go.
 * - The key turns its pinion (20 teeth) by half a turn at a time and slips back a little onto the pawl; the barrel has 72 teeth
 *   of the same size, so it turns 20/72 as far the other way.
 * - Inside, the mainspring lies along the wall when it is slack. Winding takes one coil after the other from the wall to the
 *   arbor in the middle; its length stays the same.
 * - Let go, the pull of the spring falls with every turn and friction takes a fixed share: energy e^(-t/TAU). When less than
 *   STOP is left it cannot overcome the friction any more and everything stands still.
 * - The frog leaves the ground with a speed that goes with the root of the energy, so the height of a hop goes with the energy
 *   itself: h = v²/2g, time in the air 2v/g, with g = 0.9 units per frame².
 * Lengths are units of the object's board, time in frames (30 per second).
 */
export const TEETH = { barrel: 72, pinion: 20 };
export const MODULE = 3; // pitch diameter / number of teeth
const WIND = 14;
const CLICKS = 6;
const EVERY = 13;
export const RELEASE = WIND + CLICKS * EVERY + 12;
const TAU = 62;
const STOP = 0.1;
const RUN = Math.round(-TAU * Math.log(STOP));
export const ROUND = RELEASE + RUN + 34; // then it is wound again and the toys come back
/** Round of the story, and time in it. */
export const roundOf = (t: number) => { const n = Math.floor(Math.max(0, t) / ROUND); return { n, a: t - n * ROUND }; };
/** 0-1: how far the spring is wound; every half turn ends with a small slip back onto the pawl. */
export const woundAt = (a: number) => {
  if (a >= RELEASE) return energyAt(a) < STOP * 1.001 ? 0 : (energyAt(a) - STOP) / (1 - STOP);
  const n = Math.min(CLICKS, Math.max(0, (a - WIND) / EVERY));
  const part = n % 1;
  const step = n >= CLICKS ? 0 : EASE.inOut(Math.min(1, part / 0.62)) + 0.09 * Math.sin(Math.PI * ramp(part, 0.5, 0.86));
  return (Math.floor(n) + step) / CLICKS;
};
export const energyAt = (a: number) => (a < RELEASE ? 0 : Math.max(STOP, Math.exp(-(a - RELEASE) / TAU)));
export const isRunning = (a: number) => a >= RELEASE && a < RELEASE + RUN;
/** Angle of the key in degrees (its half turns), and of the barrel. */
export const keyAt = (a: number) => woundAt(a) * CLICKS * 180;
/** 0-1 just after a click of the pawl. */
export const clickAt = (a: number) => { const n = (a - WIND) / EVERY; return n < 0 || n > CLICKS ? 0 : Math.exp(-(((n % 1) * EVERY - 8.5) ** 2) / 3); };
/** Way of a toy that rolls or walks, 0-1, and its number of steps so far. */
const spentAt = (a: number) => (a < RELEASE ? 0 : (1 - Math.exp(-Math.min(RUN, a - RELEASE) / TAU)) / (1 - STOP));
export const wayAt = (a: number, late: number) => spentAt(a - late);
export const stepsAt = (a: number, late: number) => spentAt(a - late) * 17;

const G = 0.9;
const TOP = 27; // height of the first hop
const CROUCH = 8;
type Hop = { from: number; up: number; air: number; high: number; start: number; end: number };
/** Hops of the frog until the energy is gone. */
export const HOPS: Hop[] = (() => {
  const raw: { from: number; air: number; high: number }[] = [];
  let at = RELEASE + 4;
  while (at < RELEASE + RUN) {
    const high = TOP * energyAt(at + CROUCH);
    const air = 2 * Math.sqrt((2 * high) / G);
    raw.push({ from: at, air, high });
    at += CROUCH + air + 1;
  }
  const all = raw.reduce((sum, { air }) => sum + air, 0);
  let done = 0;
  return raw.map(({ from, air, high }) => { const start = done / all; done += air; return { from, up: from + CROUCH, air, high, start, end: done / all }; });
})();
/** Frog: way 0-1, height, crouch 0-1 (legs folded), stretch 0-1 (legs long), speed upwards. */
export const frogAt = (a: number) => {
  const hop = HOPS.filter(({ from }) => from <= a).pop();
  if (!hop) return { way: 0, high: 0, crouch: 0.35, stretch: 0, up: 0 };
  const air = a - hop.up;
  if (air < 0) return { way: hop.start, high: 0, crouch: mix(0.35, 1, EASE.inOut(ramp(air, -CROUCH, -2))), stretch: 0, up: 0 };
  if (air > hop.air) return { way: hop.end, high: 0, crouch: 0.35 + 0.5 * Math.exp(-(air - hop.air) / 4), stretch: 0, up: 0 };
  const v = Math.sqrt(2 * G * hop.high);
  return { way: mix(hop.start, hop.end, air / hop.air), high: v * air - (G * air * air) / 2, crouch: 0, stretch: 1 - ramp(air, hop.air * 0.3, hop.air * 0.9), up: v - G * air };
};
/** The hero object: a jerk with every click, trembling before the release, then two real hops that get lower, and a wobble. */
export const kickAt = (a: number, most: number) => {
  const jerk = clickAt(a) * -1.4;
  if (a < RELEASE) return { high: 0, turn: jerk + 0.7 * ramp(a, RELEASE - 12, RELEASE - 2) * Math.sin(a * 2.4) };
  const age = a - RELEASE;
  let [v, from, high] = [Math.sqrt(2 * G * most), 0, 0];
  for (let hop = 0; hop < 3; hop++) {
    const air = (2 * v) / G;
    if (age < from + air) { high = v * (age - from) - (G * (age - from) ** 2) / 2; break; }
    from += air;
    v *= 0.45;
  }
  return { high, turn: 5.5 * Math.exp(-age / 18) * Math.sin(age * 0.34) };
};
export const landings = (most: number) => { const v = Math.sqrt(2 * G * most); return [(2 * v) / G, ((2 * v) / G) * 1.45].map((late) => RELEASE + late); };

const COILS = 8;
/** The mainspring as points round 0 0: coil after coil leaves the wall (`wall`) for the arbor. */
export const mainspringOf = (wound: number, wall: number, turn: number) => range(COILS * 30 + 1).map((i) => {
  const q = i / 30;
  const isIn = EASE.inOut(ramp(wound * (COILS + 1.6) - q, 0, 1.6));
  const r = mix(wall - (COILS - q) * 3.1, 44 + q * 3.4, isIn);
  const angle = q * Math.PI * 2 + turn;
  return [Math.cos(angle) * r, Math.sin(angle) * r] as const;
});
/** Outline of a gear with `teeth` teeth round 0 0; tooth height from the module, flanks a little slanted. */
export const gearPath = (teeth: number, module = MODULE) => {
  const pitch = (teeth * module) / 2;
  const [tip, root] = [pitch + module * 0.95, pitch - module * 1.15];
  return `M${range(teeth).flatMap((i) => { const at = (k: number, r: number) => { const angle = ((i + k) / teeth) * Math.PI * 2; return `${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`; }; return [at(-0.27, root), at(-0.13, tip), at(0.13, tip), at(0.27, root)]; }).join("L")}Z`;
};
