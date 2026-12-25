import { mix, pick, range } from "../vfxTools";
import type { Spot } from "./pack09Ways";
import { rollOn, settleIn, soft } from "./softMotion";

/**
 * A volcano is born, as Paricutin was in 1943 on a field, and the ground below is cut open. Units of the object's board, frames.
 *  - Molten rock climbs from its chamber through two cracks. A cone of loose cinders keeps the same steep slope while it
 *    grows, so every burst makes it larger but not steeper: it is only scaled.
 *  - Then it erupts as Stromboli does: gas gathers in the chamber to one long bubble, which rises in the crack, arrives and
 *    bursts. So every burst (one in BEAT frames) can be seen coming.
 *  - Bombs fly freely, as in a slow-motion film: 3.4 upwards and gravity 0.1 make 58 units, just below the brand mark. They
 *    glow yellow, then red, get a black crust, land on the slope, roll on a little and lie still.
 *  - A lava front gets slower and slower as it cools and spreads. The middle of a stream runs faster than its banks and
 *    carries plates of crust, which grow on the way down.
 *  - Ash rises until it is as light as the air round it and then spreads sideways, as an umbrella.
 */
export const GROUND = 189;
const GRAVITY = 0.1;
export const HIGH = 157; // of the grown cone
export const RIM = 21; // half width of the crater
const FOOT = 150;
const BIRTHS = [44, 60, 76, 92];
export const FIRST = 124;
export const BEAT = 64;

/** Half width of the cone at the share `s` of its height, from the crater (0) to the ground (1). */
export const wideAt = (s: number) => RIM + FOOT * (0.78 * s + 0.22 * s ** 3);
/** Size of the cone, 0 ... 1: four bursts pile it up, one swelling into the next. */
export const grownAt = (t: number) => BIRTHS.reduce((sum, at, i) => sum + [0.3, 0.24, 0.24, 0.22][i] * settleIn(t - at, 62), 0);
/** Moments of all bursts so far. */
const startsAt = (t: number) => [...BIRTHS, ...range(Math.max(0, Math.floor((t - FIRST) / BEAT) + 1)).map((i) => FIRST + i * BEAT)].filter((at) => at <= t);
/** How strong the volcano blows, 0 ... 1: every burst swells up and dies away slowly. */
export const surgeAt = (t: number) => Math.min(1, startsAt(t).slice(-4).reduce((sum, at) => sum + (at < FIRST ? 0.7 : 1) * soft(t, at, at + 16) * (1 - soft(t, at + 14, at + 62)), 0));

/** `glow` = how far the tail of light still shows, 0 ... 1. */
export type Bomb = { x: number; y: number; r: number; turn: number; heat: number; tail: Spot; glow: number };
const surfaceAt = (x: number, k: number) => {
  const far = Math.abs(x - 100) / Math.max(0.05, k);
  if (far >= RIM + FOOT) return GROUND;
  let [low, high] = [0, 1];
  for (let i = 0; i < 18; i++) { const s = (low + high) / 2; if (wideAt(s) < far) low = s; else high = s; }
  return GROUND - HIGH * k * (1 - low);
};
/** The way of one bomb: where it starts, how fast, and after how many ticks it lies on the slope (found once, then remembered). */
type Throw = { born: number; r: number; x0: number; y0: number; vx: number; vy: number; lands: number };
const thrown = new Map<string, Throw>();
const throwOf = (at: number, i: number): Throw => {
  const key = `${at}-${i}`;
  const known = thrown.get(key);
  if (known) return known;
  const seed = at * 20 + i;
  const born = at + 16 * pick(seed, "bomb-late") ** 2;
  const k = grownAt(born);
  const r = mix(1.7, 5, pick(seed, "bomb-r") ** 1.6);
  const up = (at >= FIRST ? 3.42 : 2.78) * mix(0.62, 1, pick(seed, "bomb-up"));
  const [x0, y0, vx] = [100 + 12 * k * (pick(seed, "bomb-x") - 0.5), GROUND - HIGH * k, (pick(seed, "bomb-way") - 0.5) * 2 * mix(1.83, 1.26, up / 3.42)];
  const isUnder = (a: number) => y0 - up * a + (GRAVITY / 2) * a * a > surfaceAt(x0 + vx * a, grownAt(born + a)) - r * 0.4;
  let low = up / GRAVITY;
  while (low < 240 && !isUnder(low + 1)) low++;
  let high = low + 1;
  for (let n = 0; n < 12; n++) { const middle = (low + high) / 2; if (isUnder(middle)) high = middle; else low = middle; }
  const found = { born, r, x0, y0, vx, vy: -up, lands: high };
  thrown.set(key, found);
  return found;
};
export const bombsAt = (t: number, share: number): Bomb[] => startsAt(t).slice(-7).flatMap((at) => range(Math.round((at >= FIRST ? 15 : 9) * share)).flatMap((i) => {
  const { born, r, x0, y0, vx, vy, lands } = throwOf(at, i);
  const age = t - born;
  if (age <= 0) return [];
  const flies = Math.min(age, lands);
  const lies = age - flies;
  const gone = soft(lies, 44, 84);
  if (gone >= 1) return [];
  // on the slope it rolls on, always downhill, and comes to rest
  const rolls = 11 * (1 - Math.exp(-lies / 11));
  const x = x0 + vx * flies + (vx * 0.7 + Math.sign(vx) * 0.15) * rolls;
  const y = lies > 0 ? surfaceAt(x, grownAt(t)) - r * 0.4 : y0 + vy * flies + (GRAVITY / 2) * flies * flies;
  const heat = Math.exp(-age / mix(38, 74, pick(at * 20 + i, "bomb-heat")));
  return [{ x, y, r: r * soft(age, 0, 14) * (1 - gone), turn: Math.sign(vx) * 4.5 * (flies + rolls), heat, tail: [x - vx * 4.2, y - (vy + GRAVITY * flies) * 4.2] as const, glow: soft(heat, 0.18, 0.42) * soft(age, 4, 20) * (1 - soft(lies, 0, 12)) }];
}));
/** Drops of the low fountain that plays in the crater between the bursts. */
export const spatterAt = (t: number) => range(16).flatMap((i) => {
  if (t < BIRTHS[0]) return [];
  const life = mix(26, 40, pick(i, "spat-life"));
  const round = Math.floor((t + i * 7.3) / life);
  const age = (t + i * 7.3) % life;
  // a drop keeps the strength with which it was thrown
  const strong = 0.75 + 0.5 * surgeAt(t - age);
  return [{ x: (pick(round * 16 + i, "spat-x") - 0.5) * (20 + age * 0.95), y: -(strong * life * GRAVITY * 0.5 * age - (GRAVITY / 2) * age * age), r: mix(1.2, 3.3, pick(round * 16 + i, "spat-r")) * (1 - 0.5 * (age / life)) * soft(age, 0, 7) * (1 - soft(age, life - 9, life)) * soft(t, BIRTHS[0], BIRTHS[0] + 20) }];
});

/* ---------------------------------------------------------------- lava on the slope */
export const STREAMS = [{ side: -1, at: 134, from: 0.45, to: 0.86, wide: 7.6, seed: 1 }, { side: 1, at: 148, from: 0.5, to: 0.84, wide: 8.4, seed: 2 }, { side: 1, at: 214, from: 0.2, to: 0.6, wide: 5.6, seed: 3 }] as const;
type Stream = (typeof STREAMS)[number];
export const frontAt = ({ at }: Stream, t: number) => (t <= at ? 0 : 1 - Math.exp(-((rollOn(t - at, 16) / 50) ** 0.8)));
/** Middle of a stream at the share `s` of the way down, and its half width: it follows the small valleys of the slope. */
export const bedAt = ({ side, from, to, wide, seed }: Stream, s: number) => {
  const across = mix(from, to, Math.min(1, s * 1.7)) + 0.035 * Math.sin(s * 13 + seed * 2);
  const w = wideAt(s);
  return [100 + side * across * w, GROUND - HIGH * (1 - s) + 5.4 * (1 - across * across) * (0.4 + s), wide * (0.62 + 0.45 * s + 0.12 * Math.sin(s * 21 + seed)) + (s > 0.9 ? (s - 0.9) * 6 : 0)] as const;
};
/** Plates of crust that swim down: place, size, tilt. They speed along the middle and stop near the front. */
export const platesAt = (stream: Stream, t: number) => {
  const front = frontAt(stream, t);
  return range(15).flatMap((i) => {
    const s = ((pick(i + stream.seed * 30, "plate") + (t - stream.at) * 0.0042 * mix(0.8, 1.2, pick(i, "plate-fast"))) % 1) * 1.02;
    const seen = soft(front - s, 0.02, 0.12) * soft(s, 0.03, 0.12);
    if (seen <= 0) return [];
    const [x, y, w] = bedAt(stream, s);
    const across = (pick(i + stream.seed * 30, "plate-x") - 0.5) * 1.2;
    return [{ x: x + across * w, y, r: seen * mix(0.8, 3.7, s) * mix(0.7, 1.2, pick(i, "plate-r")), turn: i * 50 + t * (across > 0 ? 1 : -1) }];
  });
};

/* ---------------------------------------------------------------- ash */
/** `isMarked` = with a line for its fold; `lit` = how much the fire below still lights it. */
export type Puff = { x: number; y: number; r: number; lit: number; isMarked: boolean };
const [ASH_LASTS, ASH_EVERY] = [190, 7];
export const puffsAt = (t: number, top: number, half: number): Puff[] => {
  const steady = Math.floor(t / ASH_EVERY);
  const born = [...startsAt(t).slice(-6).flatMap((at) => range(at >= FIRST ? 9 : 5).map((i) => ({ at: at + i * 2.2, seed: at * 10 + i }))), ...range(Math.ceil(ASH_LASTS / ASH_EVERY)).map((i) => ({ at: (steady - i) * ASH_EVERY, seed: steady - i })).filter(({ at }) => at > FIRST)];
  return born.flatMap(({ at, seed }) => {
    const age = t - at;
    if (age <= 0 || age > ASH_LASTS) return [];
    const crater = GROUND - HIGH * grownAt(t);
    const big = mix(9, 17, pick(seed, "puff-r"));
    const r = big * settleIn(age, 74) * (1 - soft(age, 84, ASH_LASTS));
    const level = Math.max(top + big, crater - mix(26, 60, pick(seed, "puff-up")));
    const side = pick(seed, "puff-side") - 0.45;
    const x = 100 + side * 12 + side * 1.9 * half * (1 - Math.exp(-rollOn(age, 14) / 74)) + 1.4 * Math.sin(age / 21 + seed);
    return r < 0.1 ? [] : [{ x, y: mix(crater + 3, level, 1 - Math.exp(-rollOn(age, 7) / 17)) + 3 * Math.abs(side) * (age / 45), r, lit: 1 - soft(age, 12, 58), isMarked: pick(seed, "puff-fold") < 0.5 }];
  });
};

/* ---------------------------------------------------------------- below the ground */
export type Under = { x: number; y: number; wide: number; deep: number; lane: number; top: number };
export const underOf = (isShort: boolean, half: number, foot: number): Under => isShort ? { x: 100, y: foot - 72, wide: 138, deep: 47, lane: half - 14, top: 316 } : { x: 100, y: foot - 33, wide: 250, deep: 24, lane: 396, top: 333 };
/** The wall of the chamber: rough rock, slowly breathing with the pressure. */
export const chamberOf = ({ x, y, wide, deep }: Under, t: number, grow: number): Spot[] => {
  const press = 1 + 0.018 * Math.sin((t - FIRST) / BEAT * Math.PI * 2);
  return range(72).map((i) => {
    const a = (i / 72) * Math.PI * 2;
    const rough = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7) + 0.022 * Math.sin(a * 13 + 2);
    return [x + (wide * rough * press + grow) * Math.cos(a), y + (deep * rough * press + grow) * Math.sin(a)] as const;
  });
};
/** Middle line of a crack from the chamber to the foot of the cone (side -1 or 1), 0 = below, 1 = above. */
export const crackOf = ({ x, y, wide, deep, lane }: Under, side: number): Spot[] => {
  const [fromX, fromY] = [x + side * wide * 0.79, y - deep * 0.56];
  const stops: Spot[] = [[fromX, fromY], [100 + side * lane * 0.97, fromY - deep * 0.75], [100 + side * lane, 300], [100 + side * lane, lane > 200 ? 199 : 226], [100 + side * Math.min(lane, 150), GROUND + 3]];
  // rock breaks in straight pieces of uneven length, so the crack has corners and no waves
  return stops.slice(1).flatMap((b, i) => range(6).map((n): Spot => { const [a, k, seed] = [stops[i], n / 6, i * 6 + n + (side > 0 ? 40 : 0)]; const off = n === 0 && i !== 2 ? 0 : 6.4 * (pick(seed, "crack") - 0.5); const isFlat = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]); return [mix(a[0], b[0], k) + (isFlat ? 0 : off), mix(a[1], b[1], k) + (isFlat ? off * (i === 3 ? 0.45 : 1) : 0)]; })).concat([stops[4]]);
};
/** Short side cracks that lead nowhere, at some corners of the main one. */
export const branchesOf = (crack: Spot[], side: number) => range(6).map((i) => {
  const at = 3 + i * 3;
  const [x, y] = crack[at];
  const way = i % 2 ? side : -side;
  const long = mix(6, 12, pick(i + side, "branch")) * (way === side ? 0.8 : 1);
  return { at, spots: [[x, y, 1.9], [x + way * long * 0.45, y - long * 0.7, 1.2], [x + way * long * 0.6, y - long * 1.15, 0.8], [x + way * long, y - long * 1.7, 0.1]] as [number, number, number][] };
});
/** On a wide picture the crack is long and flat under the turf: there it is only a thin sheet between two layers. */
export const thinAt = ({ lane }: Under, i: number) => (lane > 200 && i > 18 ? 0.5 : 1);
export const CRACKS_AT = 12;
export const CLIMB = 34; // ticks from the chamber to the ground
/** The long gas bubbles on their way: they start 74 ticks before the burst and take turns in the two cracks. */
export const slugsAt = (t: number) => range(3).flatMap((i) => {
  const n = Math.floor((t - FIRST) / BEAT) + i;
  const k = 1 - (FIRST + n * BEAT - t) / 74;
  return n < 0 || k <= 0 || k >= 1 ? [] : [{ side: n % 2 ? 1 : -1, k }];
});
/** Gas that gathers in the chamber: small bubbles rise from the floor to the roof and wander to the cracks. */
export const gasAt = (t: number, { x, y, wide, deep }: Under, share: number) => range(Math.round(22 * share)).map((i) => {
  const life = mix(50, 95, pick(i, "gas-life"));
  const k = ((t + life * pick(i, "gas-at")) % life) / life;
  const side = (pick(i, "gas-x") - 0.5) * 1.5;
  const grown = mix(1.1, 3.6, k) * mix(0.6, 1.25, pick(i, "gas-r"));
  const limit = Math.sqrt(1 - Math.min(0.96, side * side)) * 0.76;
  return { x: x + (side + Math.sign(side) * 0.13 * k * k) * wide + 2 * Math.sin(k * 14 + i), y: y + deep * limit * (1 - 2 * k ** 1.25), r: grown * Math.min(1, k * 8, (1 - k) * 9) };
});
