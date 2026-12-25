import { mix, pick, ramp, range } from "../vfxTools";
import { soft, wave } from "./softMotion";

/**
 * Sky lanterns rise from a lake at dusk.
 * - A lantern of 0.08 m³ with air of about 100 °C lifts some 9 g more than it weighs. It must also move the air inside and
 *   round it, so it starts slowly: height = V * T * ln(cosh(age / T)); the air stops it at V = 1.5 metres a second.
 * - It goes away from us while it rises: its place and its size close in on one point high in the sky, size and distance
 *   to that point shrink alike.
 * - The paper stands up when the air in it gets warm: slack first, then it bulges, last the folds at the shoulder go.
 */
const SPEED = 11; // px per tick, before it gets smaller with the distance
const SLOW = 40; // ticks until it is near its full speed
export const FILL = 44; // ticks in which the paper fills
export const EVERY = 48; // one leaves the shore every ... ticks
const FIRST = 50;
const COMES = 24; // ticks in which the folded paper appears, before it fills

export type Lake = { W: number; spots: { x: number; y: number }[]; shore: number; near: number; wordsTop: number; wordsLeft: number; wordsRight: number; sky: number };
export type Lantern = { key: string; x: number; y: number; k: number; lean: number; fill: number; seed: number; isBig: boolean; glow: number; seen: number };
const rise = (age: number) => SPEED * SLOW * Math.log(Math.cosh(Math.max(0, age) / SLOW));
/** On its way: up from `from`, beside the words in the lane `lane`, then towards `goal` high above. */
const onWay = (from: { x: number; y: number }, lane: number, goal: number, age: number, lake: Lake, seed: number) => {
  const deep = from.y - lake.sky;
  const k = 1 / (1 + rise(age) / deep);
  const y = lake.sky + deep * k;
  const aside = (ramp(from.y - y, 0, Math.max(1, from.y - lake.near)));
  const above = ramp(lake.wordsTop - y, 0, Math.max(1, lake.wordsTop - lake.sky));
  const smooth = (s: number) => s * s * (3 - 2 * s);
  const wind = Math.sin(age * 0.045 + seed * 2.3) * 13 * k * ramp(age, 0, 30);
  return { x: mix(mix(from.x, lane, smooth(aside)), goal, above ** 1.5) + wind, y, k, lean: Math.cos(age * 0.045 + seed * 2.3) * 5 * ramp(age, 0, 30) };
};
const flicker = (t: number, seed: number) => 1 + 0.05 * Math.sin(t * 0.075 + seed * 5) + 0.03 * Math.sin(t * 0.11 + seed * 3);
/** The big ones that are filled on the jetty and in the boat, one after the other, for ever. */
export const bigAt = (t: number, lake: Lake): Lantern[] => {
  const last = Math.floor((t + FILL + COMES - FIRST) / EVERY);
  return range(8).map((q) => last - q).filter((n) => n >= 0).map((n) => {
    const age = t - FIRST - n * EVERY;
    const spot = lake.spots[n % lake.spots.length];
    const isLeft = spot.x < lake.W / 2;
    const lane = isLeft ? lake.wordsLeft * mix(0.42, 0.58, pick(n, "lln")) : mix(lake.wordsRight, lake.W, mix(0.42, 0.58, pick(n, "lln")));
    const goal = lake.W * (isLeft ? mix(0.02, 0.42, pick(n, "llg")) : mix(0.58, 0.98, pick(n, "llg")));
    const way = onWay(spot, lane, goal, age, lake, n);
    const fill = soft(age, -FILL - 6, 0);
    return { key: `b${n}`, ...way, fill, seed: n, isBig: true, glow: flicker(t, n) * soft(age, -FILL, -FILL + 26), seen: soft(age, -FILL - COMES, -FILL) * soft(way.k, 0.1, 0.17) };
  }).filter((l) => l.k > 0.1).reverse();
};
/** Many small ones from the far shore. Each goes up again and again; the first ones leave one by one. */
export const FAR_COUNT = 20;
export const farAt = (t: number, lake: Lake, count = FAR_COUNT): Lantern[] => range(count).map((i) => {
  const round = 330;
  const since = t - 18 - i * (round / FAR_COUNT);
  if (since < 0) return null;
  const n = Math.floor(since / round);
  const age = since % round;
  const seed = i + n * 40;
  const isLeft = i % 2 === 0;
  const wide = isLeft ? lake.wordsLeft : lake.W - lake.wordsRight;
  const inside = mix(0.12, 0.8, pick(seed, "lfl")) * wide;
  const from = mix(0.02, 0.36, pick(seed, "lfx")) * lake.W;
  const way = onWay({ x: isLeft ? from : lake.W - from, y: lake.shore }, isLeft ? inside : lake.W - inside, lake.W * (isLeft ? mix(0, 0.5, pick(seed, "lfg")) : mix(0.5, 1, pick(seed, "lfg"))), age, lake, seed);
  return { key: `f${i}`, ...way, k: way.k * mix(0.75, 1.25, pick(seed, "lfk")) * soft(age, 0, 30) * (1 - soft(age, round - 50, round)), fill: 1, seed, isBig: false, glow: flicker(t, seed), seen: 1 };
}).filter((l) => l !== null);

/** The great lantern behind the object: fills, then hangs in the air and breathes with it. */
export const GREAT = { from: 6, full: 84 };
export const greatAt = (t: number) => {
  const fill = soft(t, GREAT.from - 4, GREAT.full);
  return { fill, lean: Math.sin(t * 0.032) * 1.5 * fill, lift: Math.sin(t * 0.045) * 1.6 * fill, puff: 0.014 * wave(t - GREAT.full + 20, 84, 34), glow: flicker(t, 2) };
};
/** Light on the water below a lantern: short bright strokes that jump with the waves, more of them the lower it hangs. */
export const glitterAt = (x: number, k: number, t: number, seed: number, top: number, foot: number) => range(9).map((i) => {
  const s = (i + 0.5) / 9;
  const y = mix(top + 5, foot, s ** 1.35);
  const wide = mix(5, 25, s) * k * (0.55 + 0.45 * Math.sin(t * 0.09 + i * 2.1 + seed));
  return { x: x + Math.sin(t * 0.06 + i * 1.7 + seed) * mix(2, 13, s), y, wide: Math.max(0, wide) };
});
