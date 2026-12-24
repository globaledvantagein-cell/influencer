import { EASE } from "../motion";
import { simulate, stateAt } from "../physics";
import { mix, pick, ramp, range } from "../vfxTools";
import { swing } from "./pack14Board";

/**
 * Snail mail: a snail carries the good news through a day and a night, up the post and into the letter box, which bursts.
 * - A snail glides: waves run forward under its foot, each carries it a little, so its speed swells and sinks but never stops.
 *   Its shell is a load on a soft body and follows late. It climbs as fast as it crawls.
 * - Letters in the air: thrown out hard, braked at once (drag grows with the square of the speed, v = v0 / (1 + k v0 t)), then they
 *   sink at one speed and swing like leaves.
 * - The card on its paper spring is a mass on a weak spring: far out, back, and still after a few swings.
 */
export const TRIP = { start: 12, foot: 122, slot: 168, gulp: 186, burst: 210 };
/** Share of the way, swelling with every wave of the foot; 0 to 1 over the ground, 1 to 2 up the post. */
export const crawlAt = (t: number) => {
  const { start, foot, slot } = TRIP;
  const wave = (from: number, to: number) => { const q = ramp(t, from, to); const n = 9; return q + Math.sin(q * n * 6.283 + Math.PI) / (n * 6.283) * 0.75; };
  return t < foot ? wave(start, foot) : 1 + wave(foot, slot);
};
export const isCrawling = (t: number) => t > TRIP.start && t < TRIP.slot;
/** It draws in its horns when the box bursts, waits, and comes out again to look: 0 = inside, 1 = out. */
export const outAt = (t: number) => (t < TRIP.burst ? 1 : Math.max(0, 1 - ramp(t, TRIP.burst, TRIP.burst + 4)) + EASE.outBack(ramp(t, TRIP.burst + 40, TRIP.burst + 60)));

/** Daylight: 1 = day, 0 = night. One evening, one night, one morning while the snail is under way. */
export const dayAt = (t: number) => 1 - EASE.inOut(ramp(t, 34, 74)) + EASE.inOut(ramp(t, 112, 152));
/** Glow of evening and morning. */
export const glowAt = (t: number) => Math.sin(ramp(t, 30, 78) * Math.PI) + Math.sin(ramp(t, 108, 156) * Math.PI);
/** Sun and moon on their arcs, 0 = rises at the left, 1 = sets at the right. */
export const sunAt = (t: number) => (t < 90 ? mix(0.62, 1.04, ramp(t, 0, 66)) : mix(-0.04, 0.36, EASE.out(ramp(t, 118, 230))));
export const moonAt = (t: number) => mix(-0.05, 1.05, ramp(t, 52, 136));
/** Flowers follow the light, half an hour late. */
export const bloomAt = (t: number) => mix(0.18, 1, dayAt(t - 7));

/** The box: it swallows, there is a rumble inside, the lid jumps in its hinge, then it flies open. 0 = shut, 1 = upright. */
const lid = simulate(140, [0, 0], (s, time, dt) => { const push = time < 3 ? 0.16 : 0; s[1] += (push + 0.03 * (1 - s[0]) * (time > 1 ? 1 : 0) - 0.12 * s[1]) * dt; s[0] += s[1] * dt; if (s[0] > 1.25) { s[0] = 1.25; s[1] *= -0.4; } });
export const lidAt = (t: number) => (t < TRIP.burst ? 0.42 * Math.sin(ramp(t, TRIP.slot - 6, TRIP.gulp - 2) * Math.PI) + Math.abs(swing(t - TRIP.gulp - 8, 0.09, 0.9, 0.04)) + 0.1 * ramp(t, TRIP.burst - 10, TRIP.burst) * Math.abs(Math.sin(t * 1.3)) : stateAt(lid, 0, t - TRIP.burst));
export const rumbleAt = (t: number) => (t < TRIP.gulp ? 0 : t < TRIP.burst ? Math.sin(t * 2.3) * mix(0.4, 2, ramp(t, TRIP.gulp, TRIP.burst)) : swing(t - TRIP.burst, 3.4, 0.7, 0.1));
/** Card on its paper spring: height over the box (0 to about 1) and swing to the side in degrees. */
export const cardAt = (t: number) => { const age = t - TRIP.burst - 1; if (age <= 0) return { high: 0, side: 0 }; return { high: 1 - Math.exp(-0.055 * age) * (Math.cos(0.42 * age) + 0.13 * Math.sin(0.42 * age)), side: 13 * Math.exp(-0.022 * age) * Math.sin(0.23 * age) }; };

export type Letter = { i: number; x: number; y: number; turn: number; flip: number; big: number; lies: boolean };
/** Letters thrown out of a box: `angle` from upright, `far` = how far they get before the air has stopped them. */
export const lettersAt = (seed: string, age: number, count: number, shot: { x: number; y: number; wide: number; far: readonly [number, number]; floor: readonly [number, number]; low: number; big: readonly [number, number] }): Letter[] => range(count).flatMap((i) => {
  const a = age - pick(i, `${seed}l`) * 10;
  if (a <= 0) return [];
  const angle = ((i + 0.5 + (pick(i, `${seed}a`) - 0.5) * 0.8) / count) * 2 * shot.wide - shot.wide;
  const far = mix(shot.far[0], shot.far[1], pick(i, `${seed}f`));
  const gone = (far * Math.log(1 + 0.55 * a)) / Math.log(1 + 0.55 * 60); // way under drag with the square of the speed
  const sink = mix(0.95, 1.5, pick(i, `${seed}s`));
  const falls = Math.max(0, a - 12 + 12 * Math.exp(-a / 12) - 4);
  const floor = mix(shot.floor[0], shot.floor[1], pick(i, `${seed}g`));
  const free = shot.y - Math.max(shot.low * Math.cos(angle), 0.25) * Math.min(1.25, gone / 90) * 90 + sink * falls * 1.15;
  const lies = free >= floor;
  const swingTime = a * 0.15 + i * 2.1;
  const sway = Math.sin(swingTime) * 7 * Math.min(1, a / 24);
  // on the ground it keeps the pose in which it came down
  const rest = lies ? (pick(i, `${seed}r`) - 0.5) * 44 : 0;
  return [{ i, x: shot.x + Math.sin(angle) * gone + (lies ? 0 : sway), y: Math.min(free, floor), turn: lies ? rest : Math.cos(swingTime) * 24 + (1 - Math.min(1, a / 26)) * 300 * (i % 2 ? 1 : -1), flip: lies ? 0.5 : 0.45 + 0.55 * Math.abs(Math.cos(a * 0.09 + i)), big: mix(shot.big[0], shot.big[1], pick(i, `${seed}b`)) * EASE.out(Math.min(1, a / 8)), lies }];
});

/** The big envelope behind the object: it is full of news, swells and shakes more and more, until its flap flies up. */
const flap = simulate(160, [0, 0], (s, time, dt) => { const push = time < 3 ? 0.03 : 0; s[1] += (push + 0.05 * (1 - s[0]) - 0.24 * s[1]) * dt; s[0] = Math.min(1.06, s[0] + s[1] * dt); });
export const BIG_BURST = TRIP.burst + 10; // the good news needs a moment to come up
export const flapAt = (t: number) => (t < BIG_BURST ? 0.05 * swellAt(t) + 0.05 * Math.abs(shakeAt(t)) : stateAt(flap, 0, t - BIG_BURST));
export const swellAt = (t: number) => (t < BIG_BURST ? EASE.inOut(ramp(t, 30, BIG_BURST)) : Math.exp(-(t - BIG_BURST) / 7));
/** Short fits of shaking, every one a little stronger. */
export const shakeAt = (t: number) => [56, 104, 150, 190, 206].reduce((sum, from, i) => sum + swing(t - from, 0.7 + i * 0.6, 1.15, 0.05), 0) * (1 - ramp(t, BIG_BURST, BIG_BURST + 6)) + swing(t - BIG_BURST, 3, 0.7, 0.1);
