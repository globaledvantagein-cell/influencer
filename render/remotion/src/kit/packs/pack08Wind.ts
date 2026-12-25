import { mix, pick, range } from "../vfxTools";
import type { Dot } from "./pack08Lily";
import { rollOn, soft } from "./softMotion";

/**
 * Wind over a meadow. Lengths in pixels of a 1080 page, time in frames.
 *  - A gust is a front that runs over the field at 400 px a second. It rises within a second and dies away slowly; behind
 *    the front the air rolls in eddies about 250 px apart. That makes the bright waves one sees run over a corn field
 *    (Japanese: honami): bent blades turn their pale side to the light.
 *  - Each plant is a springy rod fixed in the ground: angle'' = f^2 (pushed - angle) - 2 d f angle'. Grass swings about once
 *    a second, a flower with its heavy head and a full ear more slowly; the others round it brake it, so it swings back once.
 *  - A rod bends most near its foot, where the lever is longest, and hardly at its tip: angle(s) = end * (1 - (1 - s)^2).
 */
export const FRONT = 13.5;
export const GUST = { first: 34, every: 170 };
const FRAMES = GUST.first + GUST.every * 3;
const BIN = 24;
const PLANTS = { grass: { beat: 0.23, damping: 0.42, pliant: 1 }, flower: { beat: 0.16, damping: 0.36, pliant: 0.72 }, ear: { beat: 0.135, damping: 0.32, pliant: 0.95 } };
export type Plant = keyof typeof PLANTS;

/** Strength of the wind at a place (from the left edge) and time; 1 = the peak of a gust. */
export const windAt = (x: number, t: number) => {
  const breeze = 0.13 + 0.07 * Math.sin((t / GUST.every) * Math.PI * 6 - x / 170) + 0.03 * Math.sin((t / GUST.every) * Math.PI * 10 - x / 80);
  return range(4).reduce((sum, n) => {
    const age = t - GUST.first - n * GUST.every - x / FRONT;
    return age <= 0 ? sum : sum + 1.2 * soft(age, 0, 26) * Math.exp(-age / 46) * (1 + 0.3 * Math.sin(age * 0.24)) * (n % 2 ? 1.15 : 1);
  }, breeze);
};
let swung: { wide: number; angles: Record<Plant, Float32Array[]> } | null = null;
const swingsOf = (wide: number) => {
  if (swung?.wide === wide) return swung.angles;
  const run = ({ beat, damping, pliant }: (typeof PLANTS)[Plant]) => range(Math.ceil(wide / BIN) + 2).map((b) => {
    const out = new Float32Array(FRAMES + 1);
    let [angle, speed] = [0.12, 0];
    for (let f = 0; f <= FRAMES; f++) {
      for (let k = 0; k < 2; k++) { const pushed = 1.12 * Math.tanh(windAt(b * BIN, f + k / 2) * 0.95) * pliant; speed += (beat * beat * (pushed - angle) - 2 * damping * beat * speed) / 2; angle += speed / 2; }
      out[f] = angle;
    }
    return out;
  });
  swung = { wide, angles: { grass: run(PLANTS.grass), flower: run(PLANTS.flower), ear: run(PLANTS.ear) } };
  return swung.angles;
};
/** How far a plant at `x` is bent now, in radians. After three gusts the last one repeats for ever. */
export const bendAt = (plant: Plant, x: number, t: number, wide: number) => {
  const f = t < FRAMES ? Math.max(0, t) : FRAMES - GUST.every + ((t - FRAMES) % GUST.every);
  const at = Math.min(wide, Math.max(0, x)) / BIN;
  const [b, i] = [Math.floor(at), Math.floor(f)];
  const lanes = swingsOf(wide)[plant];
  return mix(mix(lanes[b][i], lanes[b + 1][i], at - b), mix(lanes[b][Math.min(FRAMES, i + 1)], lanes[b + 1][Math.min(FRAMES, i + 1)], at - b), f - i);
};
/** The middle and the end of a bent rod that stands at 0, 0, and the direction of its end. */
export const rodOf = (high: number, angle: number) => {
  let [x, y] = [0, 0];
  let middle: Dot = [0, 0];
  for (let i = 0; i < 8; i++) {
    const s = (i + 0.5) / 8;
    const a = angle * (1 - (1 - s) ** 2);
    x += (Math.sin(a) * high) / 8;
    y -= (Math.cos(a) * high) / 8;
    if (i === 3) middle = [x, y];
  }
  return { middle, tip: [x, y] as Dot, angle };
};

export type Blade = { x: number; high: number; wide: number; own: number; born: number };
/** One row of the meadow, with places that are neither regular nor in heaps. */
export const rowOf = (row: number, count: number, from: number, to: number, high: number): Blade[] => range(count).map((i) => {
  const seed = i + row * 100;
  return { x: mix(from, to, (i + 0.15 + 0.7 * pick(seed, "blade-x")) / count), high: high * mix(0.62, 1.1, pick(seed, "blade-high")), wide: mix(0.8, 1.25, pick(seed, "blade-wide")), own: (pick(seed, "blade-own") - 0.5) * 0.5, born: pick(seed, "blade-born") * 16 };
});

/** A petal torn off by a gust `age` frames ago: drag takes it up to three quarters of the wind's speed, eddies toss it. */
export const tornAt = (seed: number, age: number, lift: number) => {
  const run = FRONT * 0.72 * mix(0.75, 1.05, pick(seed, "torn-v"));
  return { x: run * rollOn(age, 16), y: -lift * soft(age, 0, 60) * (1 + 0.3 * Math.sin(age * 0.1 + seed)), turn: rollOn(age, 12) * mix(2.6, 5, pick(seed, "torn-turn")), face: Math.cos(age * mix(0.08, 0.13, pick(seed, "torn-face")) + seed), seen: soft(age, 0, 14) };
};
