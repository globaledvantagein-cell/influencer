import { mix, pick, ramp, range } from "../vfxTools";
import { lengthOf, lineThrough, pointAfter, type Spot } from "./pack09Ways";
import { soft } from "./softMotion";

/**
 * A thermal: the sun warms a dark field, the warm air above it shimmers, comes loose and rises. Units of the board, frames.
 *  - Storks and gliders cannot see it; they circle in it, all in the same direction, and are carried up without a wing beat.
 *    One circle takes about 20 seconds; here time runs six times faster.
 *  - In a turn the lift is tilted inwards: tan(bank) = v^2 / (g r). A glider with 25 m/s on a circle of 110 m banks 30
 *    degrees, a stork with 11 m/s on 40 m about 17.
 *  - The air cools by one degree for every 100 m. Where its vapour turns to drops, a cloud grows, flat below because that
 *    height is the same everywhere, and boiling above. Its shadow cools the field.
 *  - Air streams in from all sides to where it rises: the windsock points to the warm field.
 */
export const SUN = 6; // the field begins to warm up
export const RISES = 34; // the first warm air comes loose
export const CLOUD = 118;

/* ---------------------------------------------------------------- warm air */
/** From the field, past the words on both sides, to the foot of the object. */
export const airWaysOf = (isShort: boolean, half: number, field: number): Spot[][] => [-1, 1].map((side) => lineThrough(isShort
  ? [[100 + side * 40, field], [100 + side * 74, field - 44], [100 + side * (half - 17), field - 98], [100 + side * (half - 16), 268], [100 + side * (half - 18), 212], [100 + side * 138, 168], [100 + side * 124, 120]]
  : [[100 + side * (half - 70), field], [100 + side * (half - 38), field - 34], [100 + side * (half - 30), 262], [100 + side * (half - 36), 200], [100 + side * 330, 168], [100 + side * 220, 172], [100 + side * 150, 140]], 8));
export type Strand = { spots: [number, number, number][]; heat: number };
const [FAST, SLOW, STARTS] = [2, 0.4, 34];
/** Strands of warm air on their way: slow at the ground, then faster and faster, swinging in waves that run upwards. */
export const strandsAt = (t: number, ways: Spot[][], share: number, narrow: number): Strand[] => {
  const EVERY = 7 / share;
  const last = Math.floor((t - RISES) / EVERY);
  return range(Math.min(last + 1, Math.ceil(300 / EVERY))).flatMap((back) => {
    const id = last - back;
    const age = t - RISES - id * EVERY;
    const way = ways[id % ways.length];
    const long = lengthOf(way);
    const head = FAST * age - (FAST - SLOW) * STARTS * (1 - Math.exp(-age / STARTS));
    const reach = mix(34, 62, pick(id, "strand-long")) * soft(age, 0, 44);
    if (head - reach > long) return [];
    const lane = (pick(id, "strand-lane") - 0.5) * 2;
    const phase = pick(id, "strand-phase") * 6.28;
    const spots = range(17).flatMap((i): [number, number, number][] => {
      const far = head - (i / 16) * reach;
      if (far < 0 || far > long) return [];
      const [a, b] = [pointAfter(way, far), pointAfter(way, Math.min(long - 0.01, far + 2))];
      if (!a || !b) return [];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const off = lane * (7 + 20 * Math.exp(-far / 34)) * narrow + 3.4 * narrow * Math.sin(far / 8.5 - t / 11 + phase);
      return [[a[0] - ((b[1] - a[1]) / d) * off, a[1] + ((b[0] - a[0]) / d) * off, 2.25 * Math.sin(Math.PI * (i + 0.4) / 16.8) ** 0.8 * soft(long - far, 0, 34) * soft(far, 0, 14)]];
    });
    return spots.length > 3 ? [{ spots, heat: 1 - head / long }] : [];
  });
};
/** Shimmer right over the ground: short upright waves that never leave it. */
export const shimmerAt = (t: number, field: Spot, wide: number, high: number) => {
  const warm = ramp(t, SUN, SUN + 34);
  return range(13).map((i) => {
    const across = (i / 12) * 2 - 1;
    const up = high * warm * (1 - 0.55 * across * across) * (0.75 + 0.25 * Math.sin(t / 22 + i * 2.1));
    return range(13).map((n) => { const s = n / 12; return [field[0] + across * wide * (1 - 0.12 * s) + (1 + 3.6 * s) * Math.sin(s * 11 - t / 10 + i * 1.7), field[1] - 3 - s * up, 2.2 * warm * Math.sin(Math.PI * (0.06 + 0.92 * s))] as [number, number, number]; });
  });
};
/** Warm air that winds round the object: pieces of screw lines, those towards the eye and those behind. */
const TILT = 0.33; // sine of the angle from which the eye looks down
export const coilsAt = (t: number, share: number) => range(Math.round(14 * share)).flatMap((i) => {
  const life = mix(140, 190, pick(i, "coil-life"));
  const clock = t - RISES - 66 - i * 9;
  if (clock < 0) return [];
  const round = Math.floor(clock / life);
  const k = (clock % life) / life;
  const seed = round * 14 + i;
  const wide = mix(86, 124, pick(seed, "coil-wide"));
  const start = pick(seed, "coil-turn") * 6.28;
  const strong = Math.min(soft(k, 0, 0.3), 1 - soft(k, 0.68, 1));
  const spots = range(25).map((n) => {
    const s = n / 24;
    const a = start + k * 5.2 + s * 1.5;
    const y = mix(150, 16, Math.min(1, k * 0.86 + s * 0.14));
    const r = wide * (1 - 0.16 * k) + 2.5 * Math.sin(a * 5 + t / 15);
    return { x: 100 + r * Math.cos(a), y: y + r * TILT * Math.sin(a), w: 2.7 * strong * Math.sin(Math.PI * (0.03 + 0.94 * s)), isFront: Math.sin(a) > 0 };
  });
  return [{ spots, heat: 1 - k }];
});

/* ---------------------------------------------------------------- what circles in it */
export type Vector = readonly [x: number, y: number, z: number];
export type Flyer = { kind: "glider" | "stork"; at: Vector; ahead: Vector; inward: Vector; up: Vector; k: number; id: number; time: number };
const TOUR = 640; // coming, circling, leaving
/** Half circles more than whole ones: they come from the left and leave to the right, both times behind the object. */
const FLYERS = [
  { kind: "glider", from: 74, circles: 4.5, wide: 124, k: 1.38, bank: 0.52 }, { kind: "stork", from: 58, circles: 5.5, wide: 104, k: 1.62, bank: 0.32 },
  { kind: "stork", from: 92, circles: 5.5, wide: 116, k: 1.4, bank: 0.32 }, { kind: "stork", from: 121, circles: 6.5, wide: 96, k: 1.52, bank: 0.32 },
] as const;
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
export const flyersAt = (t: number, half: number, top: number, large: number): Flyer[] => FLYERS.flatMap((flyer, id) => {
  const { kind, from, circles, wide, k, bank } = flyer;
  if (t < from) return [];
  const time = (t - from) % TOUR;
  const angle = Math.PI * (1 + (2 * circles * time) / TOUR);
  const away = half + 60 - wide;
  // it comes in from far out in a narrowing curve and leaves at the base of the cloud
  const r = wide + away * ((1 - smooth(time / 92)) + smooth((time - TOUR + 96) / 96));
  const y = mix(136 - id * 6, top, smooth((time - 20) / (TOUR - 110)) * 0.9 + (0.1 * time) / TOUR);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const lean = bank * (1 - 0.7 * smooth((r - wide) / 80));
  const inward: Vector = [-c * Math.cos(lean), -Math.sin(lean), -s * Math.cos(lean)];
  const up: Vector = [-c * Math.sin(lean), Math.cos(lean), -s * Math.sin(lean)];
  return [{ kind, id, k: k * large, time, at: [100 + r * c, y, (wide + 0.25 * (r - wide)) * s] as const, ahead: [-s, 0.06, c] as const, inward, up }];
});
/** A point of a flyer (ahead, inward, up) on the picture, as the eye sees it from a little above. */
export const seen = ({ at, ahead, inward, up, k }: Flyer, [a, w, h]: Vector, scale: number): Spot => {
  const size = scale * k * (1 + (0.16 * at[2]) / 120);
  const [x, y, z] = [0, 1, 2].map((i) => (ahead[i] * a + inward[i] * w + up[i] * h) * size);
  return [at[0] + x, at[1] - y + (at[2] + z) * TILT];
};
export const isTopSeen = ({ up }: Flyer) => up[1] * TILT + up[2] * 0.94 > 0;

/* ---------------------------------------------------------------- the cloud */
export type Puff = { x: number; y: number; r: number };
/** Bubbles of the cloud: towers over a row that sits on the flat base. */
export const cloudAt = (t: number, base: number, high: number, wide: number): Puff[] => {
  const grown = smooth((t - CLOUD) / 130);
  if (grown <= 0) return [];
  return range(13).map((i) => {
    const life = mix(150, 260, pick(i, "cloud-life"));
    const k = (t + life * pick(i, "cloud-at")) / life;
    const across = ((i + 0.5) / 13) * 2 - 1 + 0.1 * (pick(i, "cloud-x") - 0.5);
    // towers next to low parts; every bubble boils up a little and sinks back
    const tall = (1 - 0.66 * across * across) * mix(0.62, 1, pick(i * 7, "cloud-r"));
    const r = high * 0.36 * tall * smooth(grown * 1.6 - Math.abs(across) * 0.6) * (1 + 0.07 * Math.sin(Math.PI * 2 * k));
    return { x: 100 + across * wide * (0.1 + 0.9 * grown) + 1.5 * Math.sin(t / 40 + i), y: base - high * tall * grown + r, r };
  }).concat(range(13).map((i) => { const across = ((i + 0.5) / 13) * 2 - 1; const r = Math.min(high * 0.36, wide * 0.15) * (1 - 0.4 * across * across) * grown; return { x: 100 + across * wide * 0.92 * (0.1 + 0.9 * grown), y: base - r * 0.5, r }; })).filter(({ r }) => r > 0.05);
};
/** The windsock turns to the field and fills with every gust that streams in. */
export const windAt = (t: number) => smooth((t - RISES) / 40) * (0.72 + 0.16 * Math.sin(t / 27) + 0.08 * Math.sin(t / 15));
/** Straw from the field that is carried up with the warm air and tumbles. */
export const strawAt = (t: number, ways: Spot[][], share: number, narrow: number) => range(Math.round(22 * share)).flatMap((i) => {
  const life = mix(230, 340, pick(i, "straw-life"));
  const clock = t - RISES - 10 - i * 8;
  if (clock < 0) return [];
  const [age, n] = [clock % life, Math.floor(clock / life)];
  const way = ways[(i + n) % ways.length];
  const far = 1.4 * (age - 34 * (1 - Math.exp(-age / 34)));
  const p = pointAfter(way, far);
  if (!p) return [];
  const a = age * 0.055 * (i % 2 ? 1 : -1) + i;
  const long = mix(1.8, 4, pick(i, "straw-long")) * soft(age, 0, 18) * (1 - soft(age, life - 24, life)) * soft(lengthOf(way) - far, 0, 40);
  return [{ x: p[0] + 6.5 * narrow * Math.sin(age / 20 + i * 2), y: p[1] + 3 * Math.cos(age / 17 + i), dx: long * Math.cos(a), dy: long * Math.sin(a) * 0.8 }];
});
/** Cool air sinks outside: short waves that go down slowly at the edge of the picture. */
export const sinkingAt = (t: number, half: number) => range(6).map((i) => {
  const [side, life] = [i % 2 ? 1 : -1, 200];
  const k = ((t + i * 72) % life) / life;
  const x = 100 + side * (half - 14 - 10 * (i % 3 === 0 ? 1 : 0));
  return range(11).map((n): [number, number, number] => { const s = n / 10; return [x + 2.6 * Math.sin(s * 7 + t / 12 + i), mix(8, 118, k) + s * 26, 1.5 * Math.sin(Math.PI * k) * Math.sin(Math.PI * (0.04 + 0.92 * s)) * ramp(t, 70, 110)]; });
});
