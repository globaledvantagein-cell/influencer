import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * Sunrise over the sea, in units of the object's board.
 * - The sun does not go straight up: in Germany it climbs at a slant to the right.
 * - The air bends light more the lower it passes: at the horizon the sun's lower edge is lifted by 34 minutes of arc,
 *   its upper edge by 28, so the disc of 32 minutes is only 82 % as high as wide. It gets round as it climbs.
 * - Warm air on the water mirrors its lowest strip: when the sun leaves the horizon it stands on a foot (the "Omega").
 * - Violet and blue are scattered away, so for a moment the first bit of the upper edge is green.
 */
export const HORIZON = 168;
export const SUN = 76;
const FIRST = -80; // height of the middle over the horizon at the start and at the end
const LAST = 92;
const SQUASH = 0.18;
const SQUASH_HEIGHT = 55;

/** Height of a point of the disc as seen through the air; `v` = without air. */
const seenHeight = (v: number) => (v < 0 ? v * (1 - SQUASH) : v - SQUASH * SQUASH_HEIGHT * (1 - Math.exp(-v / SQUASH_HEIGHT)));

export const sunAt = (t: number) => {
  const high = mix(FIRST, LAST, EASE.camera(ramp(t, 4, 128))) + Math.max(0, t - 128) * 0.02;
  return { x: 104 + (high - LAST) * 0.68, y: HORIZON - seenHeight(high), high, day: ramp(high, -58, LAST - 4) };
};

/** Outline of the disc: flattened, and with small steps where layers of air lie over the water. `isMirrored` = its mirror image below MIRAGE. */
const MIRAGE = 5;
export const discPath = (t: number, isMirrored = false) => {
  const { x, high } = sunAt(t);
  const points = range(84).map((i) => {
    const a = (i / 84) * Math.PI * 2;
    const up = seenHeight(high + SUN * Math.sin(a));
    const step = Math.exp(-(((up - 4) / 26) ** 2)) * (1.5 * Math.sin(up * 0.62 + t * 0.13) + 0.8 * Math.sin(up * 1.35 - t * 0.09));
    return `${(x + SUN * Math.cos(a) + Math.sign(Math.cos(a)) * step).toFixed(1)} ${(HORIZON - (isMirrored ? 2 * MIRAGE - up : up)).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
};

/** Height of the swell at x: two trains of waves, long ones run faster (deep water: speed grows with the root of the length). */
export type Swell = { y: number; high: number; long: number };
export const swellAt = ({ high, long }: Swell, seed: number, x: number, t: number) => {
  const k = (Math.PI * 2) / long;
  const speed = 0.105 * Math.sqrt(long);
  const a = k * (x + (seed % 2 ? speed : -speed) * t) + seed * 1.9;
  const b = k * 1.73 * (x + speed * 0.76 * t) + seed * 4.1;
  // sharp crests, flat troughs
  return high * (Math.cos(a) + 0.22 * Math.cos(2 * a) + 0.45 * Math.cos(b));
};

/** One spark of the glitter path: a wave shows the sun only while its slope fits, so every spark opens and closes. */
export const glitterAt = (i: number, t: number, near: number) => {
  const beat = Math.sin(t * mix(0.07, 0.13, pick(i, "sgb")) + i * 2.4);
  const open = Math.max(0, beat + 0.35) / 1.35;
  const side = (pick(i, "sgx") + pick(i, "sgy") - 1) * mix(16, 62, near);
  return { side: side + beat * 2, wide: open * mix(5, 21, near) * mix(0.5, 1.2, pick(i, "sgw")) };
};

/** Gulls beat their wings in bouts and glide between them. */
export const gullAt = (i: number, t: number) => {
  const bout = Math.sin(t * 0.045 + i * 1.7);
  const wing = Math.sin(t * 0.42 + i * 2.1) * Math.max(0, Math.min(1, bout * 3)) * 0.9 + 0.35;
  return { x: -110 + i * 15 + (i % 2) * 7 + t * 1.15, y: 34 - i * 5 + (i % 2) * 11 - t * 0.17 + Math.sin(t * 0.06 + i) * 3, wing, k: mix(0.75, 1.15, pick(i, "sgu")) };
};
