import { mix, pick } from "../vfxTools";
import { type Face, type Spot, toneOf } from "./pack17Facets";
import type { ScenePage } from "./pack17Page";

/**
 * A salt lake dries out. Under the crust heavy brine sinks and light brine rises, in cells like those of soup on a stove;
 * salt is left where it sinks, so ridges grow up in a net of five- and six-sided fields. The ridges start in many places
 * and grow as the square root of time: the thicker the crust, the slower the water gets through.
 * The less water, the saltier: green algae die, red ones take over. That is why such ponds go from turquoise to pink.
 *
 * The plain is drawn in true perspective: a spot `z` times as far away lies at horizon + deep / z and is z times smaller.
 */
const SIZE = 92; // units from field to field, close to us
const FOCAL = 205;
const FAR = 4.6; // no single fields can be seen behind this
export type Plain = { horizon: number; low: number; left: number; right: number };
export type Field = { middle: Spot; z: number; corners: Spot[]; dries: number; band: number };
type Ridge = { from: Spot; to: Spot; born: number; band: number };
export const BANDS = 5; // by distance: each has its line widths and its own time
export type Net = { fields: Field[]; ridges: Ridge[] };
const nets = new Map<string, Net>();
export const placeOn = (plain: Plain, x: number, z: number): Spot => [100 + (x - 100) / z, plain.horizon + (plain.low - plain.horizon) / z];
const bandOf = (z: number) => Math.min(BANDS - 1, Math.floor(((z - 0.7) / (FAR - 0.7)) ** 0.8 * BANDS));
export const netOf = (plain: Plain): Net => {
  const key = Object.values(plain).map((v) => v.toFixed(1)).join("|");
  const known = nets.get(key);
  if (known) return known;
  const step = (SIZE * 0.866) / FOCAL;
  const half = ((plain.right - plain.left) / 2) * FAR + SIZE;
  const cols = Math.ceil(half / SIZE);
  const centre = (c: number, r: number): [number, number] => { const i = (r + 4) * 211 + c + 100; return [100 + (c + (r & 1) * 0.5) * SIZE + (pick(i, "slx") - 0.5) * SIZE * 0.5, 0.72 + r * step + (pick(i, "sly") - 0.5) * step * 0.5]; };
  const [fields, ridges]: [Field[], Ridge[]] = [[], []];
  for (let r = 0; r * step < FAR; r++) for (let c = -cols; c <= cols; c++) {
    const [x, z] = centre(c, r);
    if (z > FAR || Math.abs(x - 100) / z > (plain.right - plain.left) / 2 + SIZE / z) continue;
    const odd = r & 1;
    const round = [centre(c + 1, r), centre(c + odd, r + 1), centre(c - 1 + odd, r + 1), centre(c - 1, r), centre(c - 1 + odd, r - 1), centre(c + odd, r - 1)];
    const corners = round.map((p, i): Spot => { const q = round[(i + 1) % 6]; return placeOn(plain, (x + p[0] + q[0]) / 3, Math.max(0.55, (z + p[1] + q[1]) / 3)); });
    const i = r * 211 + c + 100;
    const band = bandOf(z);
    // far fields are shallow and dry first
    fields.push({ middle: placeOn(plain, x, z), z, corners, dries: mix(58, 128, pick(i, "sld")) - (z - 1) * 7, band });
    [0, 1, 2].forEach((j) => ridges.push({ from: corners[j], to: corners[(j + 1) % 6], born: 34 + 70 * pick(i * 3 + j, "slb") - (z - 1) * 5, band }));
  }
  const net = { fields, ridges };
  nets.set(key, net);
  return net;
};
export const ridgeAt = ({ from, to, born }: Ridge, t: number): [Spot, Spot] | null => {
  const s = t <= born ? 0 : 1 - (1 - Math.min(1, (t - born) / 64)) ** 2;
  if (s <= 0) return null;
  const at = (part: number): Spot => [mix(from[0], to[0], part), mix(from[1], to[1], part)];
  return [at(0.5 - s / 2), at(0.5 + s / 2)];
};
/** Water left in a field, 1 = all of it; a deep rest stays in some of them. */
export const waterAt = (field: Field, t: number) => {
  const s = Math.max(0, Math.min(1, (t - 26) / (field.dries - 26)));
  const rest = pick(Math.round(field.middle[0] * 7 + field.middle[1] * 13), "slw") > 0.36 ? 0.74 : 0;
  return mix(1, rest, soft(s));
};
/** How salty the ponds of one band are, 0..1. */
export const brineAt = (t: number, band: number) => { const s = Math.max(0, Math.min(1, (t - 22 - (BANDS - band) * 9) / 74)); return s * s * (3 - 2 * s); };

/* cubes of salt */
export type Cube = { x: number; y: number; size: number; born: number; isFront: boolean };
/** Edges get more salt than the middle of a face, so they run ahead: every face becomes a flight of steps downwards. */
export const cubeFaces = ({ x, y }: Cube, size: number): { faces: Face[]; outline: Spot[]; steps: Spot[][] } => {
  const [w, h, tall] = [size * 0.866, size * 0.36, size * 0.92];
  const [top, right, front, left]: Spot[] = [[x, y - tall - 2 * h], [x + w, y - tall - h], [x, y - tall], [x - w, y - tall - h]];
  const down = (p: Spot): Spot => [p[0], p[1] + tall];
  const sides: { quad: Spot[]; n: [number, number, number] }[] = [{ quad: [top, right, front, left], n: [0, -1, 0.5] }, { quad: [left, front, down(front), down(left)], n: [-0.8, 0.1, 0.5] }, { quad: [front, right, down(right), down(front)], n: [0.8, 0.25, 0.4] }];
  const faces: Face[] = [];
  const steps: Spot[][] = [];
  sides.forEach(({ quad, n }) => {
    const base = toneOf(n[0], n[1], n[2]);
    const middle: Spot = [quad.reduce((sum, q) => sum + q[0], 0) / 4, quad.reduce((sum, q) => sum + q[1], 0) / 4];
    const inset = (k: number, sink: number) => quad.map((q): Spot => [mix(middle[0], q[0], k) - n[0] * sink, mix(middle[1], q[1], k) - n[1] * sink]);
    faces.push({ points: quad, tone: base });
    if (size < 7) return;
    const deep = soft((size - 7) / 6); // the steps open from the middle of the face
    [0.72, 0.46, 0.22].forEach((k, i) => { const step = inset(k * deep, size * 0.05 * (i + 1)); faces.push({ points: step, tone: Math.max(0, base - 1 - (i % 2 ? 0 : 1) + (i === 2 ? -1 : 0)) }); steps.push(step); });
  });
  return { faces, steps, outline: [top, right, down(right), down(front), down(left), left] };
};
/** In two heaps beside the foot of the object, on the object's board. */
export const CUBES: Cube[] = ([
  [22, 187, 27, 0, 0], [-4, 191, 20, 1, 0], [178, 187, 28, 0, 0], [204, 191, 21, 1, 0], [46, 189, 17, 2, 0], [153, 189, 18, 2, 0],
  [8, 199, 15, 2, 1], [32, 201, 11, 3, 1], [190, 199, 16, 2, 1], [167, 201, 11, 3, 1], [-18, 199, 9, 4, 1], [217, 200, 10, 4, 1], [52, 202, 7, 5, 1], [147, 202, 7, 5, 1],
] as const).map(([x, y, size, turn, isFront], i) => ({ x, y, size, born: 34 + turn * 13 + pick(i, "slc") * 8, isFront: Boolean(isFront) }));
export const cubeSize = (cube: Cube, t: number) => (t <= cube.born ? 0 : cube.size * (1 - (1 - Math.min(1, (t - cube.born) / 90)) ** 2.2));

/* flamingos */
/** Points of a bird that looks to the right, 100 units high; the ground (or the air under it) is y = 0. */
export type Pose = { neck: Spot[]; head: number; legs: Spot[][]; body: Spot; tilt: number; wing: number };
const STAND: Pose = { neck: [[13, -64], [31, -58], [27, -77], [17, -86], [21, -102]], head: 8, legs: [[[-1, -50], [0, -25], [-1, 0]], [[3, -50], [14, -37], [-3, -35]]], body: [0, -58], tilt: -6, wing: 0 };
const FEED: Pose = { neck: [[13, -58], [30, -58], [37, -40], [32, -22], [24, -10]], head: 118, legs: [[[-3, -50], [-5, -25], [-7, 0]], [[3, -50], [5, -26], [6, 0]]], body: [0, -57], tilt: 6, wing: 0 };
const BOW: Pose = { neck: [[13, -64], [28, -66], [38, -82], [33, -96], [42, -90]], head: 52, legs: STAND.legs, body: [0, -58], tilt: -6, wing: 0 };
const FLY: Pose = { neck: [[14, -58], [26, -61], [38, -62], [50, -63], [61, -64]], head: 6, legs: [[[-13, -55], [-34, -52], [-57, -49]], [[-13, -56], [-35, -54], [-59, -52]]], body: [0, -58], tilt: 0, wing: 1 };
const POSES = { STAND, FEED, BOW, FLY };
const between = (a: Pose, b: Pose, s: number): Pose => {
  const spot = (p: Spot, q: Spot): Spot => [mix(p[0], q[0], s), mix(p[1], q[1], s)];
  return { neck: a.neck.map((p, i) => spot(p, b.neck[i])), head: mix(a.head, b.head, s), legs: a.legs.map((leg, i) => leg.map((p, j) => spot(p, b.legs[i][j]))), body: spot(a.body, b.body), tilt: mix(a.tilt, b.tilt, s), wing: mix(a.wing, b.wing, s) };
};
const soft = (s: number) => { const c = Math.max(0, Math.min(1, s)); return c * c * (3 - 2 * c); };
/** Standing birds change between two poses: down for some seconds, then a look round. */
export const grazeAt = (t: number, i: number): Pose => {
  const every = 150 + i * 17;
  const s = (t + i * 37) % every;
  const up = soft((s - every + 76) / 28) * (1 - soft((s - every + 28) / 28));
  const pose = between(POSES.FEED, POSES.STAND, up);
  // while it feeds, the bill goes to and fro in the water
  const sweep = Math.sin(t / 11 + i) * 2.4 * (1 - up);
  return { ...pose, legs: FEED.legs, neck: pose.neck.map(([x, y], n): Spot => [x + sweep * (n / 4), y]) };
};
export type Flight = { x: number; y: number; k: number; side: number; pitch: number; pose: Pose; flap: number; isDown: number };
/** Beats of a wing per tick: slow motion, not quite one and a half in a second. */
const BEAT = (Math.PI * 2) / 22;
export const LANDS = [136, 154] as const;
const TAKES_OFF = 42;
/** One of the two that leave the lake, climb past the words and come down beside the object. */
export const flightAt = (page: ScenePage, plain: Plain, side: number, t: number): Flight => {
  const lands = side < 0 ? LANDS[0] : LANDS[1];
  const leaves = lands - LANDS[0] + TAKES_OFF;
  const lane = page.isShort ? (side < 0 ? Math.min(-52, page.words.left - 26) : Math.max(252, page.words.right + 26)) : side < 0 ? Math.max(page.left + 36, Math.min(page.words.left - 70, -170)) : Math.min(page.right - 36, Math.max(page.words.right + 70, 370));
  const from: Spot = [lane - side * (page.isShort ? 30 : 10), plain.horizon + (plain.low - plain.horizon) * 0.34];
  const to: Spot = [page.x(100 + side * 143), page.y(201)];
  const [small, big] = [page.isShort ? 0.42 : 0.3, 0.84 * page.k];
  if (t < leaves) {
    // it sets the second foot down before it goes
    const ready = { ...POSES.STAND, legs: between(POSES.STAND, { ...POSES.STAND, legs: FEED.legs }, soft((t - leaves + 34) / 34)).legs };
    return { x: from[0], y: from[1], k: small, side, pitch: 0, pose: between(ready, POSES.FLY, 0.25 * soft((t - leaves + 30) / 18) * (1 - soft((t - leaves + 12) / 12))), flap: 0, isDown: 1 };
  }
  const s = Math.min(1, (t - leaves) / (lands - leaves));
  // one curve: out to the free lane, up, and in again; fast in the middle, slow at both ends
  const way = soft(s);
  const lerp = (a: Spot, b: Spot, q: number): Spot => [mix(a[0], b[0], q), mix(a[1], b[1], q)];
  const points: Spot[] = [from, [lane, from[1] - 20], [lane, (from[1] + to[1]) / 2], [lane, to[1] - 60], [mix(lane, to[0], 0.6), to[1] - 52], to];
  let list = points;
  while (list.length > 1) list = list.slice(1).map((q, i) => lerp(list[i], q, way));
  // it stays small, that is far away, until it is above the words
  const rise = Math.max(0, Math.min(1, (page.words.top + 40 - list[0][1]) / (page.words.top + 40 - to[1] + 40)));
  const flying = soft((t - leaves) / 16) * (1 - soft((t - lands + 20) / 24));
  const rest = soft((t - lands - 6) / 28);
  // when both are there they bow to each other, again and again
  const cycle = Math.max(0, t - LANDS[1] - 30) % 150;
  const bow = soft(cycle / 28) * (1 - soft((cycle - 52) / 30));
  const stand = between(POSES.STAND, POSES.BOW, bow);
  // it touches down on both feet, then draws one up
  const onFeet = { ...stand, legs: between({ ...stand, legs: FEED.legs }, stand, rest).legs };
  return { x: list[0][0], y: list[0][1], k: mix(small, big, soft(rise)), side, pitch: -56 * soft(s / 0.3) * (1 - soft((s - 0.62) / 0.3)) * flying, pose: between(onFeet, POSES.FLY, flying), flap: Math.sin((t - leaves) * BEAT) * mix(0.55, 1, flying), isDown: soft((t - lands + 6) / 18) };
};
