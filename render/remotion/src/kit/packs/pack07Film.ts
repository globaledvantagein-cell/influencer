import { mix, pick, range } from "../vfxTools";
import type { Bead } from "./pack07Field";
import { fallTimeOf, soft } from "./softMotion";

/**
 * A film of oil on a puddle. Lengths in units of the object's board, thickness in nanometres, time in frames.
 *  - The colours are those of the thickness: light thrown back by the top and by the bottom of the film adds up or cancels,
 *    each colour at another thickness (Newton's colours). Strength at the wave length l: sin^2(2 pi n d / l), n = 1.45; at no
 *    thickness at all it is dark, because only the upper reflection turns the wave round.
 *  - A drop of oil is pulled apart by the surface of the water: its radius grows with t^(3/4) (Hoult, 1972). Its volume
 *    stays the same, so it gets thinner with 1 / r^2, and the rings of colour run inwards, one after the other.
 *  - Slow whirls in the water wind the rings up; a raindrop sends a ring of small waves through them.
 */
const WATER = [24, 36, 62] as const;
const bell = (l: number, middle: number, wide: number) => Math.exp(-0.5 * ((l - middle) / wide) ** 2);
/** Colour of a film `nm` thick on dark water. */
const colorOf = (nm: number): string => {
  let [x, y, z, white] = [0, 0, 0, 0];
  for (let l = 390; l <= 700; l += 10) {
    const back = Math.sin((Math.PI * 2 * 1.45 * nm) / l) ** 2;
    const [cx, cy, cz] = [1.06 * bell(l, 599, 38) + 0.36 * bell(l, 446, 20), 1.01 * bell(l, 557, 45), 1.82 * bell(l, 449, 24)];
    x += back * cx; y += back * cy; z += back * cz; white += cy;
  }
  [x, y, z] = [x / white, y / white, z / white];
  const rgb = [3.24 * x - 1.54 * y - 0.5 * z, -0.97 * x + 1.88 * y + 0.04 * z, 0.06 * x - 0.2 * y + 1.06 * z];
  // a little more colour than in nature: the page is bright, and the bands are narrow
  const grey = (rgb[0] + rgb[1] + rgb[2]) / 3;
  return `#${rgb.map((v, i) => { const full = Math.min(1, Math.max(0, grey + (v - grey) * 1.08)) ** (1 / 2.2) * 255; return Math.round(mix(WATER[i], full, Math.min(1, nm / 70) * 0.94)).toString(16).padStart(2, "0"); }).join("")}`;
};
const STEP_NM = 47;
/** The bands of colour, from the thinnest film on. */
export const BANDS: readonly (readonly [nm: number, color: string])[] = range(26).map((i) => { const nm = 26 + i * STEP_NM; return [nm, colorOf(nm + STEP_NM / 2)]; });

export const FLAT = 0.36; // the street is seen from the side: depth against width
/** A puddle in the flat of the street: middle, half width, half depth (both not yet squashed). */
export type Puddle = { x: number; y: number; wide: number; deep: number; seed: number; grows: number };
/** The puddle fills hollows between the stones: overlapping round pools that grow until the rain stops. */
export const shoreOf = ({ wide, deep, seed, grows }: Puddle, t: number): Bead[][] => range(9).flatMap((i): Bead[][] => {
  const age = t - grows - 34 * pick(i + seed, "pool-born") * (i === 4 ? 0 : 1);
  if (age <= 0.5) return [];
  const k = (i - 4) / 4;
  const r = deep * mix(0.56, 0.74, pick(i + seed, "pool-r")) * (1 - 0.35 * k * k) * (1 - Math.exp((-age * age) / (age + 16) / 26));
  const reach = Math.max(0, wide - r * 1.42 - 2);
  return [[[k * reach - r * 0.4, (pick(i + seed, "pool-y") - 0.5) * deep * 0.6, r], [k * reach + r * 0.4, (pick(i + seed, "pool-z") - 0.5) * deep * 0.6, r * 0.9]]];
});

/** A drop that hits a puddle (relative to its middle). Rain makes rings, oil a spot of colour as well. */
export type Hit = { x: number; y: number; at: number; oil: number };
const SPREADS = 95; // frames until a spot has its full size
const spotAt = ({ x, at, oil }: Hit, t: number) => {
  const age = Math.max(0, t - at);
  const r = oil * (0.02 + 0.1 * soft(age, 0, 12) + 0.88 * Math.min(1.25, age / SPREADS) ** 0.75);
  // the water carries the spot from the rim towards the middle
  return { r, x: x * (1 - 0.42 * (1 - Math.exp(-age / 55))), peak: Math.min(1050, 430 / (r / oil) ** 2) * soft(age, 0, 12) * Math.exp(-Math.max(0, age - 170) / 70) };
};
export const RING_SPEED = 1.35;
export const RING_LASTS = 64;
/** Thickness of the film at a point of the puddle. */
export const filmOn = (puddle: Puddle, hits: readonly Hit[], t: number) => {
  const oils = hits.filter(({ oil, at }) => oil > 0 && t > at && t - at < 430).map((hit) => ({ ...hit, ...spotAt(hit, t) }));
  const waves = hits.filter(({ at }) => t > at && t - at < RING_LASTS).map(({ x, y, at, oil }) => ({ x, y, front: (t - at) * RING_SPEED, force: (oil ? 0.34 : 0.2) * soft(t - at, 0, 6) * Math.exp(-(t - at) / 24) }));
  const whirls = range(3).map((i) => ({ x: (i - 1) * puddle.wide * 0.52, y: (i % 2 ? -0.25 : 0.3) * puddle.deep, turn: (i % 2 ? -1 : 1) * 0.95 * Math.log(1 + t / 90), size: puddle.deep * 0.75 }));
  return (px: number, py: number) => {
    let [x, y] = [px, py];
    for (const whirl of whirls) {
      const [dx, dy] = [x - whirl.x, y - whirl.y];
      const a = whirl.turn * Math.exp(-(dx * dx + dy * dy) / (whirl.size * whirl.size));
      const [c, s] = [Math.cos(a), Math.sin(a)];
      [x, y] = [whirl.x + dx * c - dy * s, whirl.y + dx * s + dy * c];
    }
    let nm = 0;
    for (const spot of oils) {
      const [dx, dy] = [x - spot.x, y - spot.y];
      const q = (dx * dx + dy * dy) / (spot.r * spot.r * (1 + 0.22 * Math.sin(Math.atan2(dy, dx) * 3 + spot.at)));
      if (q < 1) nm += spot.peak * (1 - q) ** 0.8;
    }
    if (nm <= 0) return 0;
    let wave = 0;
    for (const { x: wx, y: wy, front, force } of waves) {
      const off = Math.hypot(px - wx, py - wy) - front;
      if (Math.abs(off) < 15) wave += force * Math.cos((off / 15) * Math.PI * 1.5) * (1 - Math.abs(off) / 15);
    }
    return nm * (1 + wave + 0.05 * Math.sin(x / 13 + t / 31) + 0.05 * Math.sin(y / 9 - t / 37));
  };
};
/** The rings of a hit on the open water: radius and strength. */
export const ringsAt = ({ at, oil }: Hit, t: number) => (t <= at || t - at > RING_LASTS ? [] : range(2).map((i) => { const age = t - at - i * 8; return { r: age * RING_SPEED, strength: soft(age, 0, 9) * Math.exp(-age / 34) * (1 - soft(age, RING_LASTS * 0.4, RING_LASTS - i * 8)) * (oil ? 1 : 0.8) * (1 - i * 0.35) }; }).filter(({ r, strength }) => r > 0 && strength > 0.01));

export const fallTime = (down: number) => fallTimeOf(down);
/** Rain on a puddle: it pours at first, gets thin and stops; a few late drops keep coming for ever. */
export const rainOn = (puddle: Puddle, t: number): Hit[] => {
  const hits: Hit[] = [];
  const add = (n: number, at: number) => { const a = pick(n + puddle.seed * 70, "rain-a") * Math.PI * 2; const r = Math.sqrt(pick(n + puddle.seed * 70, "rain-r")) * 0.78; hits.push({ x: Math.cos(a) * r * puddle.wide, y: Math.sin(a) * r * puddle.deep, at, oil: 0 }); };
  for (let n = 0; n < 46; n++) add(n, 10 + 140 * (n / 46) ** 1.3);
  for (let n = Math.max(0, Math.floor((t - 260) / 37)); 150 + n * 37 < t + 80; n++) add(n + 50, 150 + n * 37 + 14 * pick(n, "rain-late"));
  return hits.filter(({ at }) => at > t - RING_LASTS - 1 && at < t + 90);
};

export type Stone = { x: number; y: number; wide: number; high: number; tone: number; seed: number; slope: number };
/** Cobbles as they are laid in German old towns, in arcs side by side; the rows get bigger towards the eye, the far edge is ragged. */
export const streetOf = (left: number, right: number, top: number, bottom: number, size: number, isLoose: boolean): Stone[] => {
  const stones: Stone[] = [];
  const arc = size * 4.6;
  let y = top;
  for (let row = 0; y < bottom; row++) {
    const k = (y - top) / Math.max(1, bottom - top);
    const high = size * mix(0.34, 0.6, k);
    const wide = size * mix(0.72, 1.12, k);
    for (let i = -1, x = left - wide * (row % 2 ? 0.5 : 0); x < right + wide; i++) {
      const n = row * 90 + i;
      const w = wide * mix(0.82, 1.16, pick(n, "stone-w"));
      const isEdge = isLoose && (row === 0 ? pick(n, "stone-gone") < 0.5 : false);
      if (!isEdge) {
        const u = ((((x + w / 2 - 100) / arc + 0.5) % 1) + 1) % 1 * 2 - 1; // -1 to 1 across one arc
        stones.push({ x: x + w / 2, y: y + high / 2 + size * 0.42 * (u * u - 0.3), slope: (size * 1.68 * u) / arc, wide: w * 0.92, high: high * 0.9, tone: Math.floor(pick(n, "stone-tone") * 4), seed: n });
      }
      x += w;
    }
    y += high;
  }
  return stones;
};
