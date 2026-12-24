import { minJerk } from "../objectStyle";
import { mix, pick, ramp, range } from "../vfxTools";
import type { Dot } from "./pack18Shapes";

/**
 * Greylag geese on their way north, in units of pack10Page.ts; a goose is 1 long from bill to tail before it is scaled.
 *  - Size: 85 cm long, 165 cm across, so half a span is 0.97 of its length. Cruising speed 16 m/s, 4.4 wing beats a second;
 *    shown at half speed, 13.6 frames a beat, or thirty pictures a second would tear the beat apart.
 *  - A wing has an arm and a hand. The hand follows the arm a quarter beat late, and on the way up it folds back at the wrist,
 *    so the wing meets less air. It twists: going down its back edge stands higher, going up lower.
 *  - The body answers the wings: it is pushed up while they go down, by 0.03 of its length.
 *  - Formation: everybody flies beside the upwash of the wing tip ahead and beats late by the way it takes that air to arrive
 *    (Portugal and others 2014, ibises): 1.25 m behind at a wave of 3.6 m = 0.35 of a beat. The leader works hardest,
 *    so it falls back after a while and the next one takes over.
 *  - A slack cord hangs in a curve whose sag follows from its length: sag = sqrt(3/8 * w * (length - w)); when it is pulled
 *    tight it hums like a string.
 */
export const BEAT = 13.6;
const LATE = 0.35;
type Spot3 = readonly [x: number, y: number, z: number];
export type Wing = { upper: { flight: Dot[][]; covert: Dot[][] }; under: { flight: Dot[][]; covert: Dot[][] }; lines: Dot[][] };

/** Wing plan: how far out, front edge, end of the coverts and back edge there (behind the shoulder is positive). */
const PLAN: [out: number, front: number, covert: number, back: number][] = [
  [0, 0, 0.17, 0.27], [0.1, -0.035, 0.15, 0.285], [0.2, -0.065, 0.13, 0.29], [0.31, -0.085, 0.11, 0.285], [0.42, -0.09, 0.09, 0.28],
  [0.54, -0.07, 0.07, 0.28], [0.66, -0.035, 0.06, 0.27], [0.78, 0.015, 0.065, 0.255], [0.88, 0.07, 0.09, 0.235], [0.97, 0.15, 0.15, 0.2],
];
const WRIST = 4;
const YAW = 0.34;
/** Both wings of a goose at a moment of its beat (`turns` = beats so far), seen from the height `pitch` (radians, from below is negative). `power` 0 = gliding. */
export const wingAt = (side: 1 | -1, turns: number, pitch: number, power: number): Wing => {
  const a = turns * Math.PI * 2;
  const arm = 0.16 + mix(0.1, 0.72, power) * Math.sin(a);
  const hand = 0.1 + mix(0.08, 0.98, power) * Math.sin(a - 0.95);
  const rising = Math.max(0, Math.cos(a - 0.5)) * power;
  const sweep = 0.12 + 0.72 * rising;
  const twist = -0.34 * Math.cos(a) * power;
  const [cosY, sinY, cosP, sinP] = [Math.cos(YAW), Math.sin(YAW), Math.cos(pitch), Math.sin(pitch)];
  const seen = ([x, y, z]: Spot3): Dot => [x * cosY - z * sinY, y * cosP + (z * cosY + x * sinY) * sinP];
  const spots = PLAN.map(([out], i): Spot3 => {
    const reach = Math.min(out, PLAN[WRIST][0]);
    const more = i > WRIST ? out - PLAN[WRIST][0] : 0;
    return [0.1 - Math.sin(sweep) * more, -0.055 - Math.sin(arm) * reach - Math.sin(hand) * more * Math.cos(sweep), side * (0.06 + Math.cos(arm) * reach + Math.cos(hand) * more * Math.cos(sweep))];
  });
  const at = (i: number, back: number): Dot => {
    const [x, y, z] = spots[i];
    const t = twist * (0.35 + PLAN[i][0]);
    // the hand feathers turn with the hand when it folds back
    const fan = i > WRIST ? sweep * 0.55 * ((i - WRIST) / 5) : 0;
    return seen([x - back * Math.cos(t) * Math.cos(fan), y + back * Math.sin(t), z + side * -back * Math.sin(fan) * 0.6]);
  };
  const wing: Wing = { upper: { flight: [], covert: [] }, under: { flight: [], covert: [] }, lines: [] };
  for (const [from, to] of [[0, WRIST], [WRIST, PLAN.length - 1]]) {
    const row = range(to - from + 1).map((i) => i + from);
    const front = row.map((i) => at(i, PLAN[i][1]));
    // every feather ends in a point of its own, longer towards the tip of the hand
    const back = row.flatMap((i, q): Dot[] => {
      if (q === row.length - 1) return [at(i, PLAN[i][3])];
      const [p, r] = [at(i, PLAN[i][3]), at(i + 1, PLAN[i + 1][3])];
      const notch = from ? 0.045 + 0.02 * q : 0.022;
      const inner = at(i, PLAN[i][3] - notch);
      return [p, [mix(p[0], r[0], 0.42), mix(p[1], r[1], 0.42)], [mix(inner[0], r[0], 0.55), mix(inner[1], r[1], 0.55)]];
    });
    const area = [...front, ...[...back].reverse()].reduce((sum, [x, y], i, all) => { const [u, v] = all[(i + 1) % all.length]; return sum + x * v - u * y; }, 0);
    const face = area * side > 0 ? wing.under : wing.upper;
    face.flight.push([...front, ...back.reverse()]);
    face.covert.push([...front, ...row.map((i) => at(i, PLAN[i][2])).reverse()]);
    wing.lines.push(...row.slice(from ? 1 : 0, -1).map((i) => [at(i, PLAN[i][2]), at(i, PLAN[i][3] - 0.03)]));
  }
  return wing;
};
export const liftAt = (turns: number, power: number) => 0.03 * power * Math.cos(turns * Math.PI * 2);

/** A place in space on its way: from `a` to `b` between two frames, softly. */
const move = (t: number, from: number, to: number, a: number, b: number) => mix(a, b, minJerk(ramp(t, from, to)));

export type Goose = { x: number; y: number; size: number; turns: number; power: number; tilt: number; pitch: number; seed: number };
/** The two that carry the swing, on the board of the object: they come from the left, pick up the cords and climb until these are tight. */
export const TIGHT = [56, 62];
export const carrierAt = (n: 0 | 1, t: number, isWide: boolean): Goose => {
  const rest = n ? [isWide ? 252 : 226, isWide ? -8 : 4] : [isWide ? -44 : -19, isWide ? -16 : 12];
  const start = n ? -6 : 2;
  const [pass, far] = [start + (n ? 24 : 18), TIGHT[n]];
  const low = n ? [196, 132] : [-6, 138];
  const x = t < pass ? move(t, start - 14, pass + 8, n ? -150 : -170, low[0]) : mix(move(pass, start - 14, pass + 8, n ? -150 : -170, low[0]), rest[0], minJerk(ramp(t, pass, far)));
  const y = t < pass ? 128 + 10 * Math.sin(t / 9) : mix(128 + 10 * Math.sin(pass / 9), rest[1], minJerk(ramp(t, pass, far + 4)));
  const pulled = Math.max(0, t - far);
  const jolt = 5 * Math.exp(-pulled / 9) * Math.sin(pulled * 0.42) * (t > far ? 1 : 0);
  const climb = ramp(t, pass, pass + 10) * (1 - ramp(t, far - 6, far + 8));
  const size = isWide ? 78 : 70;
  const turns = t / BEAT + n * 0.45;
  return { x: x + Math.sin(t / 31 + n * 2) * 2.4, y: y + jolt + Math.sin(t / 23 + n) * 2.2, size, turns, power: mix(0.9, 1.12, climb), tilt: -7 - 20 * climb, pitch: -0.12, seed: n };
};
/** End of the plank under the object to which goose `n` is tied, and the length of its cord. */
export const PLANK = { y: 191, half: 92 };
export const cordAt = (t: number, from: Dot, to: Dot, long: number, since: number): Dot[] => {
  const wide = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const spare = Math.max(0, long - wide);
  const sag = Math.min(60, Math.sqrt(0.375 * wide * spare));
  const hum = since > 0 ? 4.5 * Math.exp(-since / 13) * Math.sin(since * 1.15) : 0;
  const [nx, ny] = [-(to[1] - from[1]) / wide, (to[0] - from[0]) / wide];
  return range(13).map((i): Dot => {
    const q = i / 12;
    const bow = hum * Math.sin(Math.PI * q) + Math.sin(t / 17 + q * 5) * 0.5 * Math.sin(Math.PI * q);
    return [mix(from[0], to[0], q) + nx * bow, mix(from[1], to[1], q) + ny * bow + 4 * sag * q * (1 - q)];
  });
};

/** The flock: places in the V, 0 = the leader, odd numbers fly in the near arm, even ones in the far arm. */
const FLOCK = 7;
const SLOT_OF = (n: number) => ({ arm: n === 0 ? 0 : n % 2 ? 1 : -1, back: Math.ceil(n / 2) });
export const CHANGE = { from: 178, to: 236 };
type Field = { x: number; y: number; step: number; near: number; far: number; size: number };
export const flockAt = (t: number, field: Field): (Goose & { depth: number })[] => range(FLOCK).map((i) => {
  // after the change the old leader is last in the near arm and everybody there has moved up by one place
  const next = i === 0 ? 5 : i % 2 ? i - 2 : i;
  const slot = (place: number) => { const { arm, back } = SLOT_OF(place < 0 ? 0 : place); return { x: field.x - back * field.step * (arm < 0 ? 0.86 : 1), y: field.y + back * (arm > 0 ? field.near : -field.far), size: field.size * (1 + arm * 0.07 * back), depth: arm * back, behind: back }; };
  const [a, b] = [slot(i), slot(next)];
  const p = minJerk(ramp(t, CHANGE.from + (i ? 14 : 0), CHANGE.to - (i ? 0 : 6)));
  // it leaves the line to the side of the viewer, drops back beside it and closes up from behind
  const aside = i === 0 ? Math.sin(Math.PI * p) : 0;
  const settled = minJerk(ramp(t, 22 + i * 5, 92 + i * 6));
  const loose = 1 - settled;
  const [bx, by] = [(pick(i, "goose-x") - 0.5) * 90 - 330 * (1 - minJerk(ramp(t, 8 + i * 4, 70 + i * 4))), (pick(i, "goose-y") - 0.5) * field.near * 4.5];
  const wander = (what: string, amount: number) => Math.sin(t / mix(17, 29, pick(i, what)) + i * 1.7) * amount * mix(0.6, 2.6, loose);
  const behind = mix(a.behind, b.behind, p);
  const own = pick(i, "goose-beat") * loose; // everybody beats for itself until it has found its place
  return {
    x: mix(a.x, b.x, p) + bx * loose + wander("goose-wx", 1.3), y: mix(a.y, b.y, p) + by * loose + aside * field.near * 1.5 + wander("goose-wy", 1.1),
    size: mix(a.size, b.size, p) * (1 + 0.12 * aside), depth: mix(a.depth, b.depth, p) + aside * 4,
    turns: t / BEAT - behind * LATE + own, power: mix(0.95, 0.35, aside), tilt: -3 + aside * 5, pitch: 0.2, seed: i + 5,
  };
}).sort((p, q) => p.depth - q.depth);

/** How far the land has passed below, in units of the nearest layer: it starts when the second cord is tight. */
const SPEED = 3.3;
export const passedAt = (t: number) => { const age = t - TIGHT[1]; const up = 46; return age <= 0 ? 0 : SPEED * (age < up ? (age * age) / (2 * up) : age - up / 2); };
/** The land from the Alps to the North Sea: height of the nearest ground above the foot of the page; the sea begins at `SHORE`. */
export const SHORE = 852;
export const groundAt = (x: number) => {
  const rough = 1 - ramp(x, 420, 700);
  const hill = 30 * Math.exp(-(((x - 285) / 62) ** 2)); // the castle hill
  const dike = 13 * ramp(x, 716, 752) * (1 - ramp(x, 800, 846));
  return 24 + rough * (5 * Math.sin(x / 47) + 3 * Math.sin(x / 21 + 1)) + 9 * (1 - ramp(x, -40, 200)) + hill + dike - 12 * ramp(x, 812, SHORE + 14);
};
