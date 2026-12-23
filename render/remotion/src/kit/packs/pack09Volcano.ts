import { mix, pick, ramp, range } from "../vfxTools";
import type { Spot } from "./pack09Ways";

/**
 * A volcano is born, as Paricutin was in 1943 on a field, and the ground below is cut open. Units of the object's board, frames.
 *  - Molten rock climbs from its chamber through two cracks. A cone of loose cinders keeps the same steep slope while it
 *    grows, so every burst makes it larger but not steeper: it is only scaled.
 *  - Then it erupts as Stromboli does: gas gathers in the chamber to one long bubble, which rises in the crack, arrives and
 *    bursts. So every burst (one in BEAT frames) can be seen coming.
 *  - Bombs fly freely: 5.4 upwards and gravity 0.25 make 58 units, just below the brand mark. They glow yellow, then red,
 *    get a black crust, hit the slope, jump, roll and lie still.
 *  - A lava front gets slower as it cools and spreads: way ~ time^0.6. The middle of a stream runs faster than its banks and
 *    carries plates of crust, which grow on the way down.
 *  - Ash rises until it is as light as the air round it and then spreads sideways, as an umbrella.
 */
export const GROUND = 189;
const GRAVITY = 0.25;
export const HIGH = 157; // of the grown cone
export const RIM = 21; // half width of the crater
const FOOT = 150;
const BIRTHS = [38, 53, 68, 83];
export const FIRST = 110;
export const BEAT = 38;

/** Half width of the cone at the share `s` of its height, from the crater (0) to the ground (1). */
export const wideAt = (s: number) => RIM + FOOT * (0.78 * s + 0.22 * s ** 3);
/** Size of the cone, 0 ... 1: four bursts pile it up, each time a little is shaken down again. */
export const grownAt = (t: number) => BIRTHS.reduce((sum, at, i) => { const age = t - at; return age < 0 ? sum : sum + [0.3, 0.24, 0.24, 0.22][i] * (1 - Math.exp(-age / 5) * Math.cos(age / 4)); }, 0);
/** Number of bursts so far, and the time since the last one. */
export const burstsAt = (t: number) => { const starts = [...BIRTHS, ...range(Math.max(0, Math.floor((t - FIRST) / BEAT) + 1)).map((i) => FIRST + i * BEAT)].filter((at) => at <= t); return { starts, age: starts.length ? t - starts[starts.length - 1] : 999 }; };
/** The ground trembles after a burst. */
export const quakeAt = (t: number) => { const { age } = burstsAt(t); return 1.1 * Math.sin(age * 1.9) * Math.exp(-age / 5); };

export type Bomb = { x: number; y: number; r: number; turn: number; heat: number; tail: Spot; isFlying: boolean };
const surfaceAt = (x: number, k: number) => {
  const far = Math.abs(x - 100) / Math.max(0.05, k);
  if (far >= RIM + FOOT) return GROUND;
  let [low, high] = [0, 1];
  for (let i = 0; i < 9; i++) { const s = (low + high) / 2; if (wideAt(s) < far) low = s; else high = s; }
  return GROUND - HIGH * k * (1 - low);
};
export const bombsAt = (t: number, share: number): Bomb[] => burstsAt(t).starts.slice(-4).flatMap((at) => {
  const isBig = at >= FIRST;
  return range(Math.round((isBig ? 15 : 9) * share)).flatMap((i) => {
    const seed = at * 20 + i;
    const age = t - at - 7 * pick(seed, "bomb-late") ** 2;
    if (age < 0) return [];
    const k = grownAt(at);
    const r = mix(1.7, 5, pick(seed, "bomb-r") ** 1.6);
    const up = (isBig ? 5.4 : 4.4) * mix(0.62, 1, pick(seed, "bomb-up"));
    let [x, y, vx, vy, isFlying, still] = [100 + 12 * k * (pick(seed, "bomb-x") - 0.5), GROUND - HIGH * k, (pick(seed, "bomb-way") - 0.5) * 2 * mix(2.9, 2, up / 5.4), -up, true, 0];
    for (let f = 0; f < age; f++) {
      const dt = Math.min(1, age - f);
      vy += GRAVITY * dt; x += vx * dt; y += vy * dt;
      const floor = surfaceAt(x, grownAt(Math.min(t, at + f))) - r * 0.4;
      if (y > floor && vy > 0) {
        // it loses most of its speed and jumps on, always downhill
        y = floor; isFlying = false;
        vy = -Math.min(1.5, vy * 0.3); vx = vx * 0.72 + Math.sign(x - 100) * 0.16 * (y < GROUND - 6 ? 1 : 0);
        if (Math.abs(vx) < 0.35 || y >= GROUND - r) { vx *= 0.6; vy *= 0.4; }
      }
      if (!isFlying) still += dt;
    }
    const gone = ramp(still, 52, 74);
    return gone >= 1 ? [] : [{ x, y, r: r * (1 - gone), turn: age * (vx > 0 ? 9 : -9) * Math.exp(-still / 20), heat: Math.exp(-age / mix(22, 44, pick(seed, "bomb-heat"))), tail: [x - vx * 2.6, y - vy * 2.6] as const, isFlying }];
  });
});
/** Drops of the low fountain that plays in the crater between the bursts. */
export const spatterAt = (t: number) => range(16).flatMap((i) => {
  if (t < BIRTHS[0]) return [];
  const life = mix(15, 24, pick(i, "spat-life"));
  const round = Math.floor((t + i * 7.3) / life);
  const age = (t + i * 7.3) % life;
  const strong = 0.75 + 0.5 * Math.exp(-burstsAt(t).age / 9);
  return [{ x: (pick(round * 16 + i, "spat-x") - 0.5) * (20 + age * 1.5), y: -(strong * life * GRAVITY * 0.5 * age - (GRAVITY / 2) * age * age), r: mix(1.2, 3.3, pick(round * 16 + i, "spat-r")) * (1 - 0.5 * (age / life)) }];
});

/* ---------------------------------------------------------------- lava on the slope */
export const STREAMS = [{ side: -1, at: 122, from: 0.45, to: 0.86, wide: 7.6, seed: 1 }, { side: 1, at: 134, from: 0.5, to: 0.84, wide: 8.4, seed: 2 }, { side: 1, at: 206, from: 0.2, to: 0.6, wide: 5.6, seed: 3 }] as const;
type Stream = (typeof STREAMS)[number];
export const frontAt = ({ at }: Stream, t: number) => (t < at ? 0 : Math.min(1, ((t - at) / 105) ** 0.6));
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
    if (s > front - 0.03 || s < 0.05) return [];
    const [x, y, w] = bedAt(stream, s);
    const across = (pick(i + stream.seed * 30, "plate-x") - 0.5) * 1.2;
    return [{ x: x + across * w, y, r: mix(0.8, 3.7, s) * mix(0.7, 1.2, pick(i, "plate-r")), turn: i * 50 + t * (across > 0 ? 1 : -1) }];
  });
};

/* ---------------------------------------------------------------- ash */
export type Puff = { x: number; y: number; r: number; age: number };
export const puffsAt = (t: number, top: number, half: number): Puff[] => {
  const { starts } = burstsAt(t);
  const born = [...starts.slice(-5).flatMap((at) => range(at >= FIRST ? 9 : 5).map((i) => ({ at: at + i * 0.9, seed: at * 10 + i }))), ...range(26).map((i) => ({ at: Math.floor(t / 5) * 5 - i * 5, seed: Math.floor(t / 5) - i })).filter(({ at }) => at > FIRST)];
  return born.flatMap(({ at, seed }) => {
    const age = t - at;
    if (age < 0 || age > 128) return [];
    const crater = GROUND - HIGH * grownAt(t);
    const big = mix(9, 17, pick(seed, "puff-r"));
    const r = big * (1 - Math.exp(-age / 9)) * (1 - ramp(age, 70, 128) ** 1.6);
    const level = Math.max(top + big, crater - mix(26, 60, pick(seed, "puff-up")));
    const side = pick(seed, "puff-side") - 0.45;
    const x = 100 + side * 12 + side * 1.9 * half * (1 - Math.exp(-Math.max(0, age - 6) / 52)) + 1.4 * Math.sin(age / 9 + seed);
    return r < 0.8 ? [] : [{ x, y: mix(level, crater + 3, Math.exp(-age / 10)) + 3 * Math.abs(side) * (age / 30), r, age }];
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
export const CRACKS_AT = 14;
export const CLIMB = 24; // frames from the chamber to the ground
/** The long gas bubbles on their way: they start 40 frames before the burst and take turns in the two cracks. */
export const slugsAt = (t: number) => range(3).flatMap((i) => {
  const n = Math.floor((t - FIRST) / BEAT) + i;
  const k = 1 - (FIRST + n * BEAT - t) / 44;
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
