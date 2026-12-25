import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { swing } from "./pack14Board";
import { hump, settle, soft, softStart } from "./packTiming";

/**
 * Snail mail: a snail carries the good news through a day and a night, up the post and into the letter box, which bursts.
 * - A snail glides: waves run forward under its foot, each carries it a little, so its speed swells and sinks but never stops.
 *   Its shell is a load on a soft body and follows late. It climbs as fast as it crawls.
 * - Letters in the air: thrown out hard, braked at once (drag grows with the square of the speed, v = v0 / (1 + k v0 t)), then they
 *   sink at one speed and swing like leaves.
 * - The card on its paper spring is a mass on a weak spring with much air round it: far out, a little back, and still.
 */
/** A lid or a card that a spring pushes open and the air holds back: 0 to 1, without a bounce. `w` = how strong the spring is. */
const opened = (age: number, w: number) => (age <= 0 ? 0 : 1 - Math.exp(-w * age) * (1 + w * age));
export const TRIP = { start: 12, foot: 122, slot: 168, gulp: 186, burst: 210 };
/** Share of the way, swelling with every wave of the foot; 0 to 1 over the ground, 1 to 2 up the post. */
export const crawlAt = (t: number) => {
  const { start, foot, slot } = TRIP;
  const wave = (from: number, to: number) => { const q = ramp(t, from, to); const n = 9; return q + Math.sin(q * n * 6.283 + Math.PI) / (n * 6.283) * 0.75; };
  return t < foot ? wave(start, foot) : 1 + wave(foot, slot);
};
/** How much of the crawling is on: 0 = it sits, 1 = it is under way. */
export const crawlingAt = (t: number) => soft(t, TRIP.start - 6, TRIP.start + 12) * (1 - soft(t, TRIP.slot - 14, TRIP.slot + 8));
/** It draws in its horns when the box bursts, waits, and comes out again to look: 0 = inside, 1 = out. */
export const outAt = (t: number) => 1 - soft(t, TRIP.burst, TRIP.burst + 14) + soft(t, TRIP.burst + 38, TRIP.burst + 72);

/** Daylight: 1 = day, 0 = night. One evening, one night, one morning while the snail is under way. */
export const dayAt = (t: number) => 1 - EASE.inOut(ramp(t, 34, 74)) + EASE.inOut(ramp(t, 112, 152));
/** Glow of evening and morning. */
export const glowAt = (t: number) => Math.sin(ramp(t, 30, 78) * Math.PI) + Math.sin(ramp(t, 108, 156) * Math.PI);
/** Sun and moon on their arcs, 0 = rises at the left, 1 = sets at the right. */
export const sunAt = (t: number) => (t < 90 ? mix(0.62, 1.16, ramp(t, 0, 80)) : mix(-0.16, 0.36, EASE.out(ramp(t, 118, 230))));
export const moonAt = (t: number) => mix(-0.16, 1.16, ramp(t, 44, 144));
/** Flowers follow the light, half an hour late. */
export const bloomAt = (t: number) => mix(0.18, 1, dayAt(t - 7));

/** The box: it swallows, something moves inside, the lid lifts a little, then it swings open. 0 = shut, 1 = upright. */
export const lidAt = (t: number) => 0.42 * hump(t - TRIP.slot + 9, 28) + 0.07 * hump(t - TRIP.gulp - 3, 20) + opened(t - TRIP.burst, 0.15);
export const rumbleAt = (t: number) => Math.sin((t - TRIP.gulp) * 0.34) * 1.1 * soft(t, TRIP.gulp, TRIP.burst) * (1 - soft(t, TRIP.burst - 4, TRIP.burst + 14)) + settle(t - TRIP.burst, 1.8, 40);
/** Card on its paper spring: height over the box (0 to about 1) and swing to the side in degrees. */
export const cardAt = (t: number) => { const age = t - TRIP.burst - 1; if (age <= 0) return { high: 0, side: 0 }; return { high: 1 - Math.exp(-0.105 * age) * (Math.cos(0.09 * age) + 1.16 * Math.sin(0.09 * age)), side: 7 * Math.exp(-0.024 * age) * Math.sin(0.12 * age) * soft(age, 0, 14) }; };

export type Letter = { i: number; x: number; y: number; turn: number; flip: number; big: number };
/** Letters thrown out of a box: `angle` from upright, `far` = how far they get before the air has stopped them. */
export const lettersAt = (seed: string, age: number, count: number, shot: { x: number; y: number; wide: number; far: readonly [number, number]; floor: readonly [number, number]; low: number; big: readonly [number, number] }): Letter[] => range(count).flatMap((i) => {
  const a = age - pick(i, `${seed}l`) * 16;
  if (a <= 0) return [];
  const angle = ((i + 0.5 + (pick(i, `${seed}a`) - 0.5) * 0.8) / count) * 2 * shot.wide - shot.wide;
  const far = mix(shot.far[0], shot.far[1], pick(i, `${seed}f`));
  const goneAt = (at: number) => (far * Math.log(1 + 0.15 * softStart(at, 7))) / Math.log(1 + 0.15 * 56.5); // way under drag with the square of the speed
  const sink = mix(0.95, 1.5, pick(i, `${seed}s`)) * 1.3;
  const floor = mix(shot.floor[0], shot.floor[1], pick(i, `${seed}g`));
  const high = Math.max(shot.low * Math.cos(angle), 0.25);
  const heightAt = (at: number) => { const g = goneAt(at) / 90; return shot.y - high * (g / (1 + (g / 1.25) ** 4) ** 0.25) * 90 + sink * (at - 16 + 16 * Math.exp(-at / 16)); };
  // when it will be down: until then its swinging comes to rest, and it keeps the pose in which it came down
  let [air, down] = [14, 500];
  for (let n = 0; n < 13; n++) { const m = (air + down) / 2; if (heightAt(m) < floor) air = m; else down = m; }
  const flies = soft(down - a, 0, 22);
  const swingTime = a * 0.12 + i * 2.1;
  const sway = Math.sin(swingTime) * 7 * soft(a, 0, 26) * flies;
  const rest = (pick(i, `${seed}r`) - 0.5) * 44;
  return [{ i, x: shot.x + Math.sin(angle) * goneAt(a) + sway, y: Math.min(heightAt(a), floor), turn: mix(rest, Math.cos(swingTime) * 24 + (1 - soft(a, 0, 52)) * 220 * (i % 2 ? 1 : -1), flies), flip: mix(0.5, 0.45 + 0.55 * Math.cos(a * 0.065 + i) ** 2, flies), big: mix(shot.big[0], shot.big[1], pick(i, `${seed}b`)) * soft(a, 0, 14) }];
});

/** The big envelope behind the object: it is full of news, swells and rocks more and more, until its flap swings up. */
export const BIG_BURST = TRIP.burst + 10; // the good news needs a moment to come up
export const FLAP_READY = 0.05; // so far open when it is full
export const flapAt = (t: number) => mix(FLAP_READY * soft(t, 30, BIG_BURST), 1, opened(t - BIG_BURST, 0.13));
export const swellAt = (t: number) => EASE.inOut(ramp(t, 30, BIG_BURST)) * (1 - soft(t, BIG_BURST, BIG_BURST + 28));
/** It rocks now and then, every time a little more. */
export const shakeAt = (t: number) => [56, 104, 150, 194].reduce((sum, from, i) => sum + swing(t - from, 0.9 + i * 0.4, 0.2, 0.2), 0) * (1 - soft(t, BIG_BURST, BIG_BURST + 16)) + settle(t - BIG_BURST, 1.4, 44);
