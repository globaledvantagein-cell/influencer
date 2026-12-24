import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A rainbow, in units of the object's board.
 * - Every drop sends each colour back at its own angle to the shadow of the eye: red at 42.4 degrees, violet at 40.6.
 *   So red lies outside, and the bow is a circle whose middle is as far under the horizon as the sun is above it.
 * - Light that is reflected twice in the drops makes a second, paler bow at 50.4 (red) to 53.5 degrees (violet): colours the
 *   other way round. Between the two no light comes back: "Alexander's dark band".
 * - The sun is behind the eye, so it is never in the picture. The bow is there where the clouds let the sun reach the rain.
 */
export const BOW = { x: 100, y: 158, outer: 166, wide: 24 };
export const GROUND = 184;
export const SECOND = { from: (BOW.outer * 50.4) / 42.4, to: (BOW.outer * 53.5) / 42.4 };
export const COLORS_OF_LIGHT = ["#E8343B", "#F57F22", "#FFCB1F", "#38B558", "#1E9BD7", "#2F5BD0", "#7B3FB4"];
export const RAIN_ENDS = 62;
const PART_FROM = 54;
const PART_TO = 108;

/** Half the opening of the bow in radians from its top: the two clouds slide down along it and set it free. */
export const openAt = (t: number) => {
  const start = 0.36;
  const end = Math.PI / 2 + 0.13;
  const settle = t > PART_TO ? 0.035 * Math.exp(-(t - PART_TO) / 11) * Math.sin((t - PART_TO) * 0.42) : 0;
  return mix(start, end, EASE.inOut(ramp(t, PART_FROM, PART_TO))) - settle;
};
/** How far the bow itself has appeared: it starts in the first gap between the clouds. */
export const bowAt = (t: number) => openAt(t) * EASE.out(ramp(t, PART_FROM - 2, PART_FROM + 20));
export const onBow = (open: number, side: number, r = BOW.outer - BOW.wide / 2) => ({ x: BOW.x + side * Math.sin(open) * r, y: BOW.y - Math.cos(open) * r });

/** Rain at its end speed (a drop of 2 mm falls 6.5 m/s, a small one slower), blown a little by the wind. 0 = far, 2 = near. */
export type RainDrop = { x: number; y: number; long: number };
export const SLANT = -0.13;
const FALL = [5.6, 7.6, 10.2];
export const rainAt = (t: number, layer: number, count: number, from: number, to: number): RainDrop[] => {
  const top = 14;
  const way = GROUND - top;
  return range(count).flatMap((i) => {
    const seed = i + layer * 200;
    const cycle = way / FALL[layer];
    const run = (t - 12) / cycle + pick(seed, "rbp");
    const lap = Math.floor(run);
    const born = 12 + (lap - pick(seed, "rbp")) * cycle;
    if (born < 12 || born > RAIN_ENDS) return []; // each drop still reaches the ground when the cloud has stopped
    const y = top + (run - lap) * way;
    return [{ x: mix(from, to, pick(seed * 31 + lap, "rbx")) + (y - top) * SLANT, y, long: [7, 10, 14][layer] }];
  });
};
/** Where near drops hit the ground: a small crown of droplets in free fall, 0.31 units per frame². */
export const splashesAt = (t: number, from: number, to: number) => range(26).flatMap((i) => {
  const every = 21;
  const run = (t - 26) / every + pick(i, "rsp");
  const lap = Math.floor(run);
  const born = 26 + (lap - pick(i, "rsp")) * every;
  const age = t - born;
  if (born < 26 || born > RAIN_ENDS + 8 || age > 11) return [];
  const seed = i * 13 + lap;
  return [{ x: mix(from, to, pick(seed, "rsx")), y: GROUND + mix(-5, 7, pick(seed, "rsy")), age, k: mix(0.7, 1.25, pick(seed, "rsk")) }];
});

/** The last big drops of the shower: they fall slowly enough to see how each one changes its colour on its way through the bow. */
export const glintsAt = (t: number, count: number, half: number, top: number) => range(count).flatMap((i) => {
  const cycle = mix(62, 84, pick(i, "rgc"));
  const run = (t - 78) / cycle + pick(i, "rgp");
  const lap = Math.floor(run);
  if (78 + (lap - pick(i, "rgp")) * cycle < 78) return [];
  const k = run - lap;
  const x = BOW.x + (pick(i * 7 + lap, "rgx") * 2 - 1) * Math.min(half - 6, 205);
  const y = mix(top, GROUND - 4, k);
  const deep = (BOW.outer - Math.hypot(x - BOW.x, y - BOW.y)) / BOW.wide;
  return [{ x, y, r: mix(2.4, 4, pick(i, "rgr")), seen: Math.min(1, k * 7, (1 - k) * 12), band: deep >= 0 && deep < 1 ? Math.floor(deep * COLORS_OF_LIGHT.length) : -1 }];
});

/** Rings on the pond. Small waves of this kind run 23 cm per second. */
export const pondRingsAt = (t: number, count: number) => range(count).flatMap((i) => {
  const every = 34;
  const run = t / every + pick(i, "rpp");
  const lap = Math.floor(run);
  const age = (run - lap) * every;
  const born = t - age;
  const isRain = born > 14 && born < RAIN_ENDS + 6;
  const isLate = born >= RAIN_ENDS + 6 && i % 7 === 0;
  if (!isRain && !isLate) return [];
  const seed = i * 17 + lap;
  const w = pick(seed, "rpw") * Math.PI * 2;
  const out = Math.sqrt(pick(seed, "rpo")) * 0.88;
  return [{ across: Math.cos(w) * out, deep: Math.sin(w) * out, r: 1.5 + age * 0.62, seen: (1 - age / every) ** 1.3 }];
});
/** How rough the pond is: the rain beats it, then it calms down and becomes a mirror. */
export const roughAt = (t: number) => 0.9 + 4.6 * ramp(t, 12, 24) * (t < RAIN_ENDS ? 1 : Math.exp(-(t - RAIN_ENDS) / 20));
