import { mix, pick, ramp } from "../vfxTools";

/**
 * A star atlas lies open under the words, in units of the object's board. Star places are the real ones: right ascension in
 * hours, declination in degrees, brightness in magnitudes (small = bright).
 * - Left page: the sky round the north pole. Right page: the winter sky round Orion. As one looks up at the sky, east is left.
 * - A page turns round the spine; its free edge lags behind because the air holds it back, so it bends.
 * - Every star that leaves the book flies round the words and settles softly at its place.
 */
export type Star = readonly [hours: number, degrees: number, magnitude: number];
type Figure = { stars: Star[]; lines: [number, number][] };
const chain = (...of: number[]): [number, number][] => of.slice(1).map((v, i) => [of[i], v]);
export const NORTH: Figure[] = [
  { stars: [[11.06, 61.75, 1.8], [11.03, 56.4, 2.4], [11.9, 53.7, 2.4], [12.26, 57, 3.3], [12.9, 55.96, 1.8], [13.4, 54.9, 2.2], [13.79, 49.3, 1.9]], lines: [...chain(0, 1, 2, 3, 0), ...chain(3, 4, 5, 6)] },
  { stars: [[2.53, 89.3, 2], [17.54, 86.6, 4.2], [16.77, 82, 4.2], [15.73, 77.8, 4.2], [14.85, 74.2, 2.1], [15.35, 71.8, 3], [16.29, 75.8, 4.6]], lines: chain(0, 1, 2, 3, 4, 5, 6, 3) },
  { stars: [[0.15, 59.15, 2.3], [0.68, 56.5, 2.2], [0.945, 60.7, 2.2], [1.43, 60.2, 2.7], [1.91, 63.7, 3.4]], lines: chain(0, 1, 2, 3, 4) },
  { stars: [[21.31, 62.6, 2.5], [21.48, 70.6, 3.2], [23.66, 77.6, 3.2], [22.83, 66.2, 3.5], [22.18, 58.2, 3.4]], lines: chain(0, 1, 2, 3, 4, 0) },
  { stars: [[20.69, 45.3, 1.25], [20.37, 40.25, 2.2], [19.51, 27.96, 3.1], [19.75, 45.1, 2.9], [20.77, 33.97, 2.5]], lines: [...chain(0, 1, 2), ...chain(3, 1, 4)] },
  { stars: [[18.62, 38.8, 0], [18.83, 33.4, 3.5], [18.98, 32.7, 3.2], [18.9, 36.9, 4.2], [18.75, 37.6, 4.2]], lines: chain(0, 4, 1, 2, 3, 4) },
  { stars: [[14.26, 19.2, 0], [14.75, 27.1, 2.4], [15.26, 33.3, 3.5], [15.03, 40.4, 3.5], [14.53, 38.3, 3], [14.53, 30.4, 3.6]], lines: chain(0, 1, 2, 3, 4, 5, 0) },
  { stars: [[5.28, 46, 0.1], [5.99, 44.9, 1.9], [5.99, 37.2, 2.6], [5.44, 28.6, 1.65], [4.95, 33.2, 2.7]], lines: chain(0, 1, 2, 3, 4, 0) },
  { stars: [[3.08, 53.5, 2.9], [3.41, 49.9, 1.8], [3.72, 47.8, 3], [3.96, 40, 2.9], [3.14, 40.96, 2.1]], lines: [...chain(0, 1, 2, 3), [1, 4]] },
  { stars: [[7.58, 31.9, 1.6], [7.76, 28, 1.1], [7.34, 22, 3.5], [6.63, 16.4, 1.9], [6.73, 25.1, 3]], lines: [...chain(1, 2, 3), ...chain(0, 4), [0, 1]] },
  { stars: [[10.14, 11.97, 1.35], [10.12, 16.8, 3.5], [10.33, 19.8, 2], [10.28, 23.4, 3.4], [9.76, 23.8, 3], [11.24, 20.5, 2.5], [11.82, 14.6, 2.1], [11.24, 15.4, 3.3]], lines: [...chain(0, 1, 2, 3, 4), ...chain(2, 5, 6, 7, 0)] },
];
export const WINTER: Figure[] = [
  { stars: [[5.92, 7.4, 0.5], [5.42, 6.35, 1.6], [5.24, -8.2, 0.1], [5.8, -9.7, 2.1], [5.68, -1.94, 1.7], [5.6, -1.2, 1.7], [5.53, -0.3, 2.2], [5.59, 9.9, 3.4]], lines: [...chain(0, 7, 1, 6, 5, 4, 0), ...chain(4, 3, 2, 6)] },
  { stars: [[4.6, 16.5, 0.85], [5.44, 28.6, 1.65], [5.63, 21.1, 3], [4.48, 19.2, 3.5], [4.33, 15.6, 3.6], [4.01, 12.5, 3.5], [3.79, 24.1, 2.9]], lines: [...chain(1, 3, 4, 0, 2), ...chain(4, 5), [3, 6]] },
  { stars: [[6.75, -16.7, -1.4], [6.38, -17.96, 2], [7.14, -26.4, 1.8], [6.98, -28.97, 1.5], [7.4, -29.3, 2.45]], lines: [...chain(1, 0, 2, 4), [2, 3]] },
  { stars: [[7.66, 5.2, 0.4], [7.45, 8.3, 2.9]], lines: [[0, 1]] },
  { stars: [[7.58, 31.9, 1.6], [7.76, 28, 1.1], [7.34, 22, 3.5], [6.63, 16.4, 1.9], [6.73, 25.1, 3]], lines: [...chain(1, 2, 3), ...chain(0, 4), [0, 1]] },
  { stars: [[5.55, -17.8, 2.6], [5.47, -20.8, 2.8], [5.13, -22.4, 3.2], [5.22, -16.2, 3.3]], lines: chain(0, 1, 2, 3, 0) },
];
const HOUR = Math.PI / 12;
const DEG = Math.PI / 180;
/** Place on a round chart, -1..1. */
export const onNorth = ([h, d]: Star) => { const r = (90 - d) / 82; return [Math.sin(h * HOUR) * -r, Math.cos(h * HOUR) * -r] as const; };
export const onWinter = ([h, d]: Star) => {
  const [a, b] = [(h - 5.65) * HOUR, d * DEG];
  const far = 1.72 / (1 + Math.cos(b) * Math.cos(a));
  return [-Math.cos(b) * Math.sin(a) * far * 1.18, -Math.sin(b) * far * 1.18 + 0.02] as const;
};

/* ---- the book */
export const OPEN = { from: 16, to: 46 };
export const BOOK = { wide: 158, deep: 126 };
/** Where the book lies: middle of its spine, scale in depth, scale across (a low view is wider than deep). */
export type Desk = { x: number; y: number; k: number; across: number };
/** A place on a page: `side` -1 left, 1 right; u from the spine (0) to the edge (1), v from the top (0) to the foot (1). */
export const onPage = ({ x, y, k, across }: Desk, side: number, u: number, v: number) => {
  const wide = BOOK.wide * (0.93 + 0.07 * v);
  const swell = 11 * Math.sin(Math.PI * Math.min(1, u) ** 0.55) - 3;
  return [x + side * u * wide * across, y + (v * BOOK.deep - swell + 5 * (1 - u)) * k] as const;
};
/** A page while it turns: `turn` 0 = lies right, 1 = lies left. Points of its upper and lower edge from the spine outwards. */
export const turningPage = ({ x, y, k, across }: Desk, turn: number) => {
  const edges = [0, 1].map((v) => Array.from({ length: 11 }, (_, i) => {
    const u = i / 10;
    const speed = Math.sin(Math.PI * turn);
    const angle = Math.PI * Math.max(0, Math.min(1, turn - 0.16 * speed * u ** 1.6));
    const wide = BOOK.wide * (0.93 + 0.07 * v) * u;
    const flat = 11 * Math.sin(Math.PI * u ** 0.55) - 3;
    return [x + Math.cos(angle) * wide * across, y + (v * BOOK.deep - flat * Math.abs(Math.cos(angle)) - Math.sin(angle) * wide * 0.3 + 5 * (1 - u)) * k] as const;
  }));
  return { upper: edges[0], lower: edges[1] };
};
const smooth = (k: number) => k * k * (3 - 2 * k);
/** The cover first, then three pages after it. */
export const turnsAt = (t: number) => [0, 1, 2, 3].map((i) => smooth(ramp(t, OPEN.from + (i ? 6 + i * 6 : 0), OPEN.to + (i ? i * 6 + 6 : 0))));

/** When the last of the turning pages lies on the left. */
export const LANDED = OPEN.to + 24;

/* ---- the stars that fly */
/** Which stars leave: [page, figure, star]. */
const LEAVING: [0 | 1, number, number][] = [[0, 0, 0], [1, 0, 0], [0, 0, 6], [1, 0, 2], [0, 2, 1], [1, 2, 0], [0, 4, 0], [1, 1, 0], [0, 5, 0], [1, 3, 0], [0, 6, 0], [1, 4, 1], [0, 7, 0], [1, 2, 3]];
export const FLYERS = LEAVING.length;
/** Their places round the object: a rounded square, a little irregular like a real constellation, in the order of the line. */
export const RING = Array.from({ length: FLYERS }, (_, i) => {
  const a = ((i + 0.5) / FLYERS) * Math.PI * 2 - Math.PI / 2;
  const box = (Math.abs(Math.cos(a)) ** 3.2 + Math.abs(Math.sin(a)) ** 3.2) ** (-1 / 3.2);
  const r = box * mix(94, 103, pick(i, "ats"));
  return { x: 100 + Math.cos(a) * r * 1.03, y: 97 + Math.sin(a) * r };
});
const LEAVE = 72;
/** Frames of the first half of a flight (out of the book, up to the gate) and of the second half. */
export const RISE = 40;
const SETTLE = 32;
/** Each flyer goes to the free place that is next on its own side of the page. */
const PLACE_OF = (() => {
  const sides = [-1, 1].map((side) => RING.map((p, i) => ({ i, y: p.y, x: p.x })).filter((p) => (p.x - 100) * side > 0).sort((a, b) => a.y - b.y).map((p) => p.i));
  return LEAVING.map(([page], i) => sides[page][Math.floor(i / 2)]);
})();
type Flight = { index: number; place: number; page: 0 | 1; from: Star; leaves: number; lands: number; magnitude: number };
export const FLIGHTS: Flight[] = LEAVING.map(([page, figure, star], index) => { const from = (page ? WINTER : NORTH)[figure].stars[star]; const leaves = LEAVE + index * 4.2; return { index, page, from, place: PLACE_OF[index], leaves, lands: leaves + RISE + SETTLE, magnitude: from[2] }; });
/** Time at which the star at place `i` of the ring has landed. */
export const landedAt = (place: number) => FLIGHTS.find((f) => f.place === place)?.lands ?? 0;
export const JOINED = 216;
/** The line round the object: piece `i` runs from star i to star i + 1 as soon as both are there. */
export const lineAt = (i: number, t: number) => { const start = Math.max(landedAt(i), landedAt((i + 1) % FLYERS)); return smooth(ramp(t, start, start + 22)); };
type Point = readonly [number, number];
const bend = (a: Point, b: Point, c: Point, d: Point, k: number): Point => {
  const w = [(1 - k) ** 3, 3 * k * (1 - k) ** 2, 3 * k * k * (1 - k), k ** 3];
  return [a[0] * w[0] + b[0] * w[1] + c[0] * w[2] + d[0] * w[3], a[1] * w[0] + b[1] * w[1] + c[1] * w[2] + d[1] * w[3]];
};
/** The gate beside the words through which all stars of one side pass. */
export const gateOf = (page: 0 | 1, edge: number): Point => [page ? edge - 11 : edge + 11, 214];
/** First half of the flight: out of the book, up beside the words. k 0..1. */
export const riseAt = (from: Point, gate: Point, k: number): Point => bend(from, [gate[0], from[1] - 12], [gate[0], gate[1] + 112], gate, k * k * (2 - k)); // it starts from rest and passes the gate with the speed of the second half
/** Second half: from the gate to the place round the object, braked softly. */
export const settleAt = (gate: Point, place: number, age: number): Point => {
  const { x, y } = RING[place];
  const k = 1 - Math.exp(-age * 0.17) * (1 + age * 0.17);
  return [gate[0] + (x - gate[0]) * k, gate[1] + (y - gate[1]) * (1 - (1 - Math.min(1, age / 34)) ** 2.4)];
};
