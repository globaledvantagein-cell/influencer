import { CELL, GRID, shapeOf } from "./objectShape";

/**
 * Grains of sand build the object and are blown off it again.
 * Flying in: a sink with a swirl, the flow of water round a drain. Two exact laws: the area inside the path shrinks
 * evenly (r² = r₀² - 2 Q t) and the turning grows with the logarithm of the distance, so every grain runs down a spiral
 * and gets faster on its way in. It stays where its own place in the picture is.
 * Blown off: a gust runs over the picture. A grain it reaches hops up at a steep angle, then the air takes it along:
 * its speed comes near the speed of the wind within a few frames (drag), while it sinks at its own even speed.
 * 200 units = the object, time in frames.
 */
export const FLOWN = 46; // the longest flight
export const BUILT = 66; // every grain lies in its place
export const GUST = 84; // the gust reaches the left edge of the object
export const OVER = 195; // the last grain has left the picture
const SINK = 900; // Q, units² per frame
const SWIRL = 0.95; // turns of the spiral: radians per unit of ln r
const WIND = 15; // units per frame
const DRAG = 7; // frames in which a grain takes on the speed of the air
const SINKING = 1.7; // even falling speed, units per frame
export const FRONT = 4.6; // the gust runs over the picture this fast
const rnd = (i: number, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 12.9) * 43758.5453; return v - Math.floor(v); };

/** What missed its place lies at the foot as a low heap; dry sand never stands steeper than 34°. */
export const GROUND = 194;
const HEAP = { wide: 74, slope: Math.tan((34 * Math.PI) / 180) * 0.42 };
export type Grain = { x: number; y: number; tone: number; shade: number; lands: number; goes: number; seed: number };
const known: Record<string, Grain[]> = {};
/** The place of every grain, its colour, and when it lands and leaves. */
export const grainsOf = (name: string) => (known[name] ??= (() => {
  const { tones } = shapeOf(name);
  const out: Grain[] = [];
  for (let i = 0; i < tones.length; i++) {
    if (!tones[i]) continue;
    for (const half of [0, 1]) {
      const seed = i * 2 + half;
      const x = ((i % GRID) + 0.25 + half * 0.5 + (rnd(seed, 1) - 0.5) * 0.4) * CELL;
      const y = (Math.floor(i / GRID) + (half ? 0.7 : 0.3) + (rnd(seed, 2) - 0.5) * 0.4) * CELL;
      const r = Math.hypot(x - 100, y - 100);
      // from the middle outwards, but loosely: a picture that thickens, not a circle that grows
      const lands = FLOWN * 0.42 + (r / 140) * 14 + rnd(seed, 3) ** 1.6 * 24;
      // the gust comes from the left; what lies high or at the edge goes first, some grains hold on longer
      const goes = GUST + x / FRONT + (y / 200) * 9 + rnd(seed, 4) ** 2 * 16;
      out.push({ x, y, tone: tones[i], shade: Math.floor(rnd(seed, 5) * 3), lands: Math.min(BUILT - 4, lands), goes, seed });
    }
  }
  const count = Math.round(out.length * 0.11);
  for (let i = 0; i < count; i++) {
    const seed = 9000 + i;
    const side = i % 2 ? 1 : -1;
    const far = rnd(seed, 1) ** 0.8 * HEAP.wide;
    const like = out[Math.floor(rnd(seed, 2) * (out.length - i))];
    out.push({ x: 100 + side * (12 + far), y: GROUND - rnd(seed, 3) * (HEAP.wide - far) * HEAP.slope * 0.5, tone: like.tone, shade: i % 3, lands: BUILT - 22 + rnd(seed, 4) * 20, goes: GUST + (100 + side * far) / FRONT + 14 + rnd(seed, 5) * 14, seed });
  }
  return out;
})());

/** Before it lands: `left` frames to go. Two arms, one from each side. */
export const flyingAt = (g: Grain, left: number): [number, number] => {
  const [dx, dy] = [g.x - 100, g.y - 100];
  const r0 = Math.hypot(dx, dy) + 6;
  const r = Math.sqrt(r0 * r0 + 2 * SINK * left);
  // grains leave the flow at their own place: the swirl is counted from there
  const turn = SWIRL * (0.85 + 0.3 * rnd(g.seed, 6));
  const a = Math.atan2(dy, dx) - turn * Math.log(r / r0);
  // it comes from two sides: the farther out, the closer to the arms
  const start = Math.atan2(dy, dx) - (turn / 2) * Math.log(1 + (2 * SINK * FLOWN) / (r0 * r0));
  const arm = Math.round(start / Math.PI + (rnd(g.seed, 7) - 0.5) * 0.3) * Math.PI;
  const pull = 0.62 * Math.min(1, left / FLOWN) ** 0.8;
  const b = a + (arm - a) * pull;
  return [100 + Math.cos(b) * r - (6 * Math.cos(b) * r0) / r, 100 + Math.sin(b) * r * (1 - 0.3 * Math.min(1, left / FLOWN)) - (6 * Math.sin(b) * r0) / r];
};
/** After the gust took it: `age` frames in the air. */
export const blownAt = (g: Grain, age: number): [number, number] => {
  const up = -(2.2 + 4.6 * rnd(g.seed, 8));
  const wind = WIND * (0.75 + 0.5 * rnd(g.seed, 9));
  const grip = DRAG * (1 - Math.exp(-age / DRAG));
  const eddy = Math.min(1, age / 16) * 9;
  return [
    g.x + wind * (age - grip) + 1.4 * grip,
    g.y + SINKING * (age - grip) + up * grip * 1.25 + eddy * Math.sin(age / 6.5 + g.x / 34 + g.y / 21 + rnd(g.seed, 10)),
  ];
};
