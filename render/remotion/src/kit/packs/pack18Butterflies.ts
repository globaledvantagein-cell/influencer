import { minJerk } from "../objectStyle";
import { mix, pick, ramp, range } from "../vfxTools";
import { along, type Key } from "./pack18Bees";
import type { Page } from "./pack10Page";
import type { Dot } from "./pack18Shapes";

/**
 * The life of a swallowtail (Papilio machaon), weeks in a few seconds, in units of pack10Page.ts.
 *  - A caterpillar walks by a wave that runs through it from the tail to the head: a segment lifts, moves on, stands again.
 *    With each wave the whole body gets one stride further, so walk and wave belong together: speed = stride / time of a wave.
 *  - It ties itself to the stem with a silk belt, the skin splits behind the head and is pushed off towards the tail. The
 *    chrysalis is green at first; on the last day the yellow and black of the wings show through.
 *  - The butterfly climbs out with small wet wings, hangs itself under the stem and pumps them up; the wing reaches its size
 *    like something that is filled through a thin pipe: fast at first, then slower and slower.
 *  - A wing turns round the body by the angle `lift` (0 = flat, 90 degrees = closed over the back). Seen with the body rolled
 *    by `roll`, the far wing looks cos(lift - roll) wide and the near one cos(lift + roll); below zero one sees its underside.
 *  - In the air it beats about ten times a second, here five. Every stroke down throws the light body up, and it falls again while
 *    the wings close: that is the hopping way of a butterfly. Now and then it holds the wings still and glides.
 */
/** The stem lies across the page: `at` = its lower end, `turn` = its slope in degrees. Places on it are counted from that end. */
export const stemOf = (isShort: boolean) => (isShort ? { at: [-88, 492] as Dot, turn: -20, long: 246, scale: 1.3 } : { at: [-352, 190] as Dot, turn: -23, long: 246, scale: 1.22 });
export const onStem = (isShort: boolean, s: number, up = 0): Dot => { const { at, turn, scale } = stemOf(isShort); const a = (turn * Math.PI) / 180; [s, up] = [s * scale, up * scale]; return [at[0] + s * Math.cos(a) + up * Math.sin(a), at[1] + s * Math.sin(a) - up * Math.cos(a)]; };

export const TIMES = { stops: 78, skin: 98, bare: 122, ripe: 136, opens: 160, out: 178, under: 194, full: 226, flies: 246, lands: 302 };
export const SPOT = { tail: 104, hang: 182 };
const [STRIDE, WAVE] = [17, 9.5];
const SEGMENTS = 12;
export type Segment = { s: number; up: number; r: number; i: number };
/** The caterpillar on the stem, head first: how far, how high above it and how thick each segment is. */
export const caterpillarAt = (t: number, start: number, stops: number, stopsAt: number): { segments: Segment[]; look: number } => {
  const from = stopsAt - (stops / WAVE) * STRIDE + (start / WAVE) * STRIDE;
  const slow = minJerk(ramp(t, stops - 16, stops + 4));
  const head = Math.min(stopsAt, from + ((t - start) / WAVE) * STRIDE - 5 * slow);
  const tight = 1 - 0.34 * minJerk(ramp(t, stops + 2, stops + 20)); // it draws itself together before it sheds its skin
  const walks = 1 - slow;
  const wave = (i: number) => Math.max(0, Math.sin(((t / WAVE) + i / 6.5) * Math.PI * 2)) ** 2 * walks;
  let s = head;
  const segments = range(SEGMENTS).map((i): Segment => {
    const lifted = wave(i);
    if (i) s -= 7.2 * tight * (1 - 0.3 * lifted);
    return { i, s, up: 1 + 4.2 * lifted, r: [5.4, 6.6, 7.6, 8.2, 8.4, 8.4, 8.4, 8.3, 8, 7.4, 6.6, 5.4][i] * (1 + 0.06 * Math.sin(t / 7 + i)) };
  });
  // while it ties its belt it turns the head from one side to the other
  const spins = ramp(t, stops, stops + 5) * (1 - ramp(t, stops + 16, stops + 21));
  return { segments, look: Math.sin(t * 0.55) * (4 + 15 * spins) };
};
/** How far the skin has slipped off, in segments from the head. */
export const strippedAt = (t: number) => SEGMENTS * minJerk(ramp(t, TIMES.skin, TIMES.bare));
/** The chrysalis trembles when it is new and again before it opens. */
export const trembleAt = (t: number) => 5 * Math.exp(-Math.max(0, t - TIMES.bare) / 10) * Math.sin(t * 0.9) * ramp(t, TIMES.skin, TIMES.bare) + 2.2 * ramp(t, TIMES.opens - 14, TIMES.opens) * (1 - ramp(t, TIMES.opens + 4, TIMES.out)) * Math.sin(t * 1.3);

/** A butterfly: `angle` = where the head points, `flip` = -1 when its back is on the lower side, `grown` = size of the wings. */
export type Moth = { key: string; x: number; y: number; k: number; angle: number; lift: number; roll: number; flip: 1 | -1; grown: number; species: number; isFlying: boolean };
const RAD = Math.PI / 180;
/** Width of the far and the near wing across the body, towards its back = below 0, and whether one sees the upper side. */
export const wingsOf = ({ lift, roll, flip }: Moth) => {
  const [far, near] = [Math.cos((lift - roll) * RAD), Math.cos((lift + roll) * RAD)];
  return { far: { wide: -far * flip, isUpper: far > 0 }, near: { wide: near * flip, isUpper: near > 0 } };
};
const flapAt = (t: number, beat: number, glide: number) => mix(34 + 52 * Math.cos((t / beat) * Math.PI * 2), 24 + 6 * Math.sin(t / 7), glide);
/** Slow opening and closing in the sun. */
const baskAt = (t: number, every: number, seed: number) => 46 - 34 * Math.cos(((t / every) + seed) * Math.PI * 2);
const glidesAt = (t: number, seed: number) => { const u = (t + seed * 61) % 58; return minJerk(ramp(u, 38, 43)) * (1 - minJerk(ramp(u, 53, 58))); };
type Trip = { keys: Key[]; k: number; species: number; seat: number; every: number; seed: number };
const tripAt = (key: string, { keys, k, species, seat, every, seed }: Trip, t: number): Moth | null => {
  const [from, to] = [keys[0][0], keys[keys.length - 1][0]];
  if (t < from) return null;
  if (t >= to) {
    const [, x, y] = keys[keys.length - 1];
    const since = t - to;
    const settled = minJerk(ramp(since, 0, 16));
    return { key, x, y, k, angle: seat + Math.sin(t / 37 + seed * 9) * 4, lift: mix(82, baskAt(since, every, 0.5), settled), roll: mix(48, 24, settled), flip: Math.cos(seat * RAD) < 0 ? -1 : 1, grown: 1, species, isFlying: false };
  }
  const [[x, y], [px, py], [qx, qy]] = [along(keys, t), along(keys, t - 3), along(keys, t + 3)];
  const near = ramp(t, to - 12, to);
  const free = Math.min(1, (t - from) / 8) * (1 - near);
  const glide = glidesAt(t, seed) * (1 - near);
  const beat = 6 + seed;
  const way = Math.atan2(qy - py, qx - px) / RAD;
  // the body points along the way, but always a little upwards
  const turned = Math.atan2(Math.sin(way * RAD) - 0.75, Math.cos(way * RAD)) / RAD;
  const lead = ((seat - turned + 540) % 360) - 180;
  return { key, x: x + free * (Math.sin(t / 5.3 + seed * 20) * 5 + Math.sin(t / 2.9 + seed * 7) * 1.6), y: y + free * (Math.sin(t / 4.1 + seed * 11) * 4 - 3.4 * (1 - glide) * Math.sin((t / beat) * Math.PI * 2 - 0.6)), k, angle: turned + lead * minJerk(near), lift: flapAt(t, beat, glide), roll: 38 + 14 * Math.sin(t / 9 + seed * 5), flip: qx < px ? -1 : 1, grown: 1, species, isFlying: true };
};

const HERO = 0.74;
/** The butterfly of the story after it has left the stem; it sits down on top of the object. */
const heroTrip = (page: Page): Trip => {
  const [x, y] = onStem(page.isShort, SPOT.hang, -5);
  const { flies, lands } = TIMES;
  const end: Key[] = [[lands - 18, page.x(206), page.y(76)], [lands - 8, page.x(158), page.y(16)], [lands, page.x(104), page.y(24)]];
  return { keys: page.isShort ? [[flies, x, y], [flies + 8, x + 34, y + 16], [flies + 17, 262, 372], [flies + 24, 266, 330], [flies + 36, 268, 206], ...end] : [[flies, x, y], [flies + 10, x + 24, y + 34], [flies + 22, x + 74, y + 22], [flies + 34, 30, -40], [lands - 14, page.x(136), page.y(-34)], [lands, page.x(104), page.y(24)]], k: HERO, species: 0, seat: -72, every: 76, seed: 0.3 };
};
/** Frames in which the hero is drawn with the object, not with the page. */
export const heroNear = (isShort: boolean) => TIMES.flies + (isShort ? 37 : 30);
export const heroAt = (page: Page, t: number): Moth | null => {
  const { opens, out, under, full, flies } = TIMES;
  if (t < opens) return null;
  if (t >= flies) return tripAt("hero", heroTrip(page), t);
  const { turn } = stemOf(page.isShort);
  // out of the shell, up the stem, round to its lower side
  const climb = minJerk(ramp(t, opens + 2, out));
  const walk = minJerk(ramp(t, out - 4, under));
  const round = minJerk(ramp(t, out + 2, under + 2));
  const s = mix(mix(SPOT.tail + 30, SPOT.tail + 50, climb), SPOT.hang, walk);
  const [x, y] = onStem(page.isShort, s, mix(mix(9, 7, climb), -5, round));
  // filled through a thin pipe: the rest of the way shrinks by a constant share in each frame
  const pumped = 1 - Math.exp(-Math.max(0, t - under + 6) / 9.5);
  const tries = ramp(t, full - 2, full + 4);
  return { key: "hero", x, y, k: HERO, angle: turn + mix(-14, 0, climb), lift: mix(88, 62 + 26 * Math.cos((t - full) / 3.4), tries), roll: mix(86, 52, tries), flip: Math.cos(round * Math.PI) >= 0 ? 1 : -1, grown: mix(0.24, 1, pumped) * Math.max(0.12, Math.abs(Math.cos(round * Math.PI))), species: 0, isFlying: false };
};

/** Seats of the other butterflies on the object: place, direction of the head, kind. */
const SEATS: [x: number, y: number, seat: number, species: number, k: number][] = [
  [10, 98, -118, 1, 0.5], [190, 104, -58, 2, 0.46], [44, 40, -126, 3, 0.46], [168, 52, -48, 4, 0.48], [2, 152, -160, 2, 0.42], [199, 158, -22, 1, 0.46], [66, 176, -96, 4, 0.44], [140, 172, -78, 3, 0.42],
];
/** The others come in from all sides, one after the other, and stay in the sun; from time to time one of them moves on. */
export const guestsAt = (page: Page, t: number): Moth[] => SEATS.flatMap(([x, y, seat, species, k], i) => {
  const lands = TIMES.lands + [6, -14, 14, -4, 24, 10, 32, 20][i];
  const side = x < 100 ? -1 : 1;
  const edge = page.isShort ? 205 : 330;
  const seed = pick(i, "guest");
  const trip: Trip = { keys: [[lands - 62, 100 + side * edge, page.y(y - 40 + 90 * seed)], [lands - 44, 100 + side * edge * 0.72, page.y(y + 34 * Math.sin(i * 2.3))], [lands - 26, page.x(x + side * 34), page.y(y + 38 * Math.cos(i * 1.7))], [lands - 12, page.x(x + side * 22), page.y(y - 26)], [lands, page.x(x), page.y(y)]], k: k * page.k, species, seat, every: 58 + 34 * seed, seed };
  return tripAt(`guest${i}`, trip, t) ?? [];
});
/** Two that never sit down for long: they visit the flowers of the page. */
export const visitorsAt = (isShort: boolean, t: number): Moth[] => range(isShort ? 2 : 3).flatMap((i) => {
  const from = 262 + i * 18;
  const flowers: Dot[] = isShort ? [[36, 470], [224, 440], [150, 492], [-28, 452]] : [[-250, 356], [330, 300], [452, 336], [420, 120]];
  const n = Math.max(0, Math.floor((t - from) / 96));
  const spot = (q: number) => flowers[(q * 3 + i * 2) % 4];
  const [a, b] = [n ? spot(n - 1) : ([isShort ? -100 : -360, 400] as Dot), spot(n)];
  const zero = from + n * 96;
  return tripAt(`visitor${i}`, { keys: [[zero, ...a], [zero + 18, mix(a[0], b[0], 0.3), Math.min(a[1], b[1]) - 26], [zero + 38, mix(a[0], b[0], 0.8), Math.min(a[1], b[1]) - 22], [zero + 50, b[0], b[1]]], k: 0.42, species: [2, 1, 4][i], seat: -70 - i * 40, every: 46, seed: pick(i, "visitor") }, t) ?? [];
});
/** Days go by while the chrysalis hangs there: sun and moon take turns on their arc over the stem. */
export const skyAt = (isShort: boolean, t: number) => {
  const { cx, cy, rx, ry } = isShort ? { cx: 100, cy: 478, rx: 205, ry: 122 } : { cx: -186, cy: 200, rx: 200, ry: 216 };
  return range(4).flatMap((i) => {
    const way = (t - TIMES.skin - 12 - i * 13) / 30;
    if (way <= 0 || way >= 1) return [];
    const a = Math.PI * (1 - way);
    return [{ i, isSun: i % 2 === 0, x: cx + rx * Math.cos(a), y: cy - ry * Math.sin(a), turn: t * 2 }];
  });
};
