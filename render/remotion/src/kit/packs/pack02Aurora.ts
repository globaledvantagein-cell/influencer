import { mix, pick, ramp } from "../vfxTools";

/**
 * Northern lights, in units of the object's board.
 * - A curtain is thin (some 100 m) and hangs along the lines of the earth's magnetic field, so all its rays are parallel;
 *   the eye sees them run together towards one point high above.
 * - Colour goes by height: a sharp hem at 100 km, pink there when fast electrons hit nitrogen, green from oxygen above it,
 *   violet and red where the air is very thin. It has no upper edge, it only fades.
 * - Where a fold is seen along its length there is more light in the line of sight: folds are bright at their turns.
 * - One storm in fast motion: a quiet arc, a surge of light that runs along it, big folds and curls, then patches that
 *   come and go every few seconds.
 */
export type Curtain = { y: number; long: number; high: number; swing: number; waves: number; deep: number; seed: number };

const noise = (v: number, what: string) => {
  const i = Math.floor(v);
  const k = v - i;
  return mix(pick(i, what), pick(i + 1, what), k * k * (3 - 2 * k));
};
/** 0 = quiet arc, 1 = the storm at its height. */
export const stormAt = (t: number) => ramp(t, 46, 92) ** 1.4 * (1 - 0.5 * ramp(t, 150, 205));

/** A point of the hem. `x` swings along the arc and `z` across it a quarter turn later: with a wide swing it folds over itself. */
export const hemAt = ({ y, long, swing, waves, deep, seed }: Curtain, s: number, t: number) => {
  const wild = 0.3 + 0.7 * stormAt(t);
  const turn = s * waves * Math.PI * 2 - t * 0.026 + seed;
  const small = s * waves * 2.7 * Math.PI * 2 + t * 0.041 + seed * 2.3;
  return {
    x: 100 + (s - 0.5) * long + swing * wild * (Math.sin(turn) + 0.34 * Math.sin(small)),
    y: y + deep * (0.45 + 0.55 * wild) * (Math.cos(turn) + 0.3 * Math.cos(small)) + 10 * Math.sin(s * Math.PI * 1.3 + seed + t * 0.008),
    near: Math.cos(turn), // 1 = this part hangs closer to the eye
  };
};
/** Light of the curtain at `s`, 0..1: rays that wander along it, the surge, and the patches at the end. */
export const lightAt = ({ seed }: Curtain, s: number, t: number) => {
  const rays = 0.42 + 0.58 * noise(s * 17 + seed * 40 - t * 0.045, "arf") * (0.45 + 0.55 * noise(s * 7 - t * 0.03 + seed * 9, "arw")) * 1.5;
  const front = 1.15 - 1.4 * ramp(t, 44, 88); // the surge runs from right to left
  const surge = 1 / (1 + Math.exp(-(s - front) * 16));
  const patches = mix(1, 0.62 + 0.38 * Math.sin(t * 0.075 + noise(s * 6, "arp") * 9), ramp(t, 150, 180));
  return Math.min(1, rays * mix(0.5, 1, surge) * patches);
};
/** Height of a ray: strong light reaches further up. */
export const rayHeight = ({ high, seed }: Curtain, s: number, t: number) => high * (0.62 + 0.5 * noise(s * 9 + seed * 20 + t * 0.035, "arh")) * (0.72 + 0.28 * stormAt(t));
export const ZENITH = { x: 100, y: -620 };
