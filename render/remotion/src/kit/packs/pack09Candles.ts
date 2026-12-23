import { mix, pick, ramp, range } from "../vfxTools";
import type { Spot } from "./pack09Ways";

/**
 * A ring of candles, lit one after the other with a single match. Lengths in units of the object's board, time in frames.
 *  - A match flares when its head reacts (much bigger than its later flame), then the flame feeds on the wood: it creeps
 *    along the stick at an even speed and leaves a black end, which bends upwards as the wood shrinks on the hot side.
 *  - A fresh candle flame is big for a moment (wax left in the wick), sinks to less than half while the wick waits for
 *    molten wax, and grows to its full height with the pool of wax round it.
 *  - A flame is hot gas, almost without weight: it leans as a damped spring that air pushes (own time about 0.7 s,
 *    damping 0.3), so it swings back past the middle after every draught. A match that passes pulls it along a little.
 *  - A draught crosses the page at DRAUGHT_SPEED, so it reaches one candle after the other. It also makes flames low.
 *  - Wax runs over the rim fast at first, cools, and stops: far * (1 - exp(-age / 16)).
 */
export type Kind = "tealight" | "pillar" | "taper";
export type Candle = { kind: Kind; x: number; y: number; high: number; wide: number; tone: number; flame: number; isBack: boolean; at: number };

const RING = { x: 100, y: 180, wide: 138, deep: 22 };
/** Round the ring as the match goes: from the right over the front to the left, and back behind the object. */
const PLACES: readonly (readonly [degrees: number, kind: Kind, high: number, wide: number, tone: number])[] = [
  [12, "pillar", 33, 10.5, 1], [50, "tealight", 8, 9.5, 0], [90, "tealight", 8, 9.5, 0], [130, "tealight", 8, 9.5, 0], [168, "pillar", 27, 11.5, 2],
  [208, "pillar", 54, 9.5, 0], [231, "taper", 88, 3.9, 3], [309, "taper", 96, 3.9, 3], [332, "pillar", 60, 9.5, 0],
];
const BIG: readonly (readonly [x: number, y: number, high: number, wide: number, tone: number])[] = [[52, -5, 66, 17, 1], [16, -13, 104, 18.5, 0], [-27, -1, 44, 20, 2]];

export const STRIKE = 30; // the match catches fire
const RISES = 36; // from the box up to the ring
const STEP = 9.5; // from wick to wick
export const RING_LIT = STRIKE + RISES + STEP * (PLACES.length - 1);
const DOWN = 40;
const ACROSS = 46; // on a wide picture: under the words to the other side

export const wickOf = ({ x, y, high, kind }: Candle): Spot => [x, y - high - (kind === "tealight" ? 1.5 : 4)];
/** `out` = when the match is shaken out, `lane` = how far from the middle it passes the words, `stand` = the discs of wood. */
export type Layout = { isShort: boolean; candles: Candle[]; box: Spot; rest: Spot; lane: number; stand: Spot[]; out: number };
/** Where everything stands: on a Short a group in the empty lower page, on a wide picture in both lower corners, where even the longest line of words does not reach. */
export const layoutOf = (isShort: boolean, foot: number, half: number): Layout => {
  const ring = PLACES.map(([degrees, kind, high, wide, tone], i): Candle => {
    const turn = (degrees * Math.PI) / 180;
    return { kind, high, wide, tone, x: RING.x + RING.wide * Math.cos(turn), y: RING.y + RING.deep * Math.sin(turn), flame: kind === "tealight" ? 17 : kind === "taper" ? 25 : 23, isBack: degrees > 180, at: STRIKE + RISES + i * STEP };
  });
  const [cx, ground] = [100, foot - 44];
  const stand: Spot[] = isShort ? [[cx + 12, ground - 4]] : [[100 + half - 60, foot - 26], [100 - half + 56, foot - 26]];
  const big = BIG.map(([dx, dy, high, wide, tone], i): Candle => {
    const [x, y] = isShort ? [cx + dx, ground + dy] : i === 0 ? [stand[0][0] - 28, stand[0][1] + 2] : i === 1 ? [stand[0][0] + 27, stand[0][1] - 4] : [stand[1][0] - 22, stand[1][1]];
    return { kind: "pillar", x, y, high: isShort ? high : [30, 118, 82][i], wide: isShort ? wide : wide * 0.88, tone, flame: isShort ? 36 : [26, 34, 34][i], isBack: false, at: RING_LIT + DOWN + i * 13 + (i === 2 && !isShort ? ACROSS : 0) };
  });
  return { isShort, candles: [...ring, ...big], box: isShort ? [214, foot - 32] : [100 + half - 170, foot - 20], rest: isShort ? [cx - 92, foot - 22] : [100 - half + 150, foot - 14], lane: isShort ? half - 16 : 392, stand, out: big[2].at + 14 };
};

/* ---------------------------------------------------------------- the match */
export const STICK = 46;
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
type Stop = { t: number; x: number; y: number; turn: number };
const stopsOf = ({ candles, box, rest, lane, out, isShort }: Layout): Stop[] => {
  const touch = (c: Candle): Stop => { const [x, y] = wickOf(c); return { t: c.at, x: x + 1.5, y: y - 1, turn: -28 }; };
  const [first, last] = [candles[0], candles[8]];
  const side = 100 + lane;
  const big = candles.slice(9);
  return [
    { t: 0, x: box[0] - 22, y: box[1] - 40, turn: 40 }, { t: 14, x: box[0] - 25, y: box[1] - 15, turn: -24 }, { t: 21, x: box[0] - 27, y: box[1] - 13, turn: -27 },
    { t: STRIKE, x: box[0] + 21, y: box[1] - 13, turn: -36 }, { t: STRIKE + 10, x: side - 6, y: box[1] - 44, turn: 62 }, { t: STRIKE + 22, x: side, y: isShort ? 262 : 250, turn: 84 }, { t: first.at - 5, x: first.x + 17, y: wickOf(first)[1] - 8, turn: 0 },
    ...candles.slice(0, 9).map(touch),
    { t: last.at + 11, x: side - 2, y: 168, turn: 30 }, { t: last.at + 23, x: side, y: 262, turn: 80 }, { t: big[0].at - 6, x: Math.max(big[0].x + 26, 100), y: wickOf(big[0])[1] - 10, turn: -10 },
    ...big.map(touch),
    ...(isShort ? [] : [{ t: big[1].at + 13, x: big[1].x - 70, y: 352, turn: 24 }, { t: big[2].at - 11, x: big[2].x + 110, y: 350, turn: 24 }]),
    { t: out - 3, x: rest[0] + 3, y: rest[1] - 62, turn: -34 }, { t: out + 8, x: rest[0], y: rest[1] - 66, turn: -34 },
  ].sort((a, b) => a.t - b.t);
};
/** Head of the match, tilt of the stick (degrees, away from the head) and speed. It goes smoothly through all stops. */
export type Match = { x: number; y: number; turn: number; vx: number; vy: number; isBack: boolean };
const placeAt = (stops: Stop[], t: number) => {
  let i = 0;
  while (i < stops.length - 2 && stops[i + 1].t <= t) i++;
  const [a, b, c, d] = [stops[Math.max(0, i - 1)], stops[i], stops[i + 1], stops[Math.min(stops.length - 1, i + 2)]];
  const long = c.t - b.t;
  const k = Math.min(1, Math.max(0, (t - b.t) / long));
  const glide = (what: "x" | "y") => {
    const [from, to] = [((c[what] - a[what]) / Math.max(1, c.t - a.t)) * long, ((d[what] - b[what]) / Math.max(1, d.t - b.t)) * long];
    const [k2, k3] = [k * k, k * k * k];
    return (2 * k3 - 3 * k2 + 1) * b[what] + (k3 - 2 * k2 + k) * from + (-2 * k3 + 3 * k2) * c[what] + (k3 - k2) * to;
  };
  return { x: glide("x"), y: glide("y"), turn: mix(b.turn, c.turn, smooth(k)) };
};
const GRAVITY = 0.25;
export const landsAt = ({ out }: Layout) => out + 12 + Math.sqrt(66 * 2 / GRAVITY);
export const matchAt = (layout: Layout, t: number): Match => {
  const { out, rest, candles } = layout;
  const stops = stopsOf(layout);
  const at = (time: number) => {
    // shaken out, let go: it falls, turns, hits the table and rocks until it lies
    const p = placeAt(stops, Math.min(time, out + 8));
    const shake = Math.sin((time - out) * 1.5) * ramp(time, out - 1, out + 1) * (1 - ramp(time, out + 6, out + 11));
    const drop = time - out - 12;
    if (drop <= 0) return { x: p.x, y: p.y + 5 * shake, turn: p.turn + 22 * shake };
    const after = time - landsAt(layout);
    if (after < 0) return { x: p.x, y: p.y + (GRAVITY / 2) * drop * drop, turn: p.turn + drop * 1.6 };
    return { x: p.x, y: rest[1] - 5 * Math.abs(Math.sin(after * 0.5)) * Math.exp(-after / 5), turn: mix(p.turn + (drop - after) * 1.6, 4, 1 - Math.exp(-after / 3)) + 7 * Math.sin(after * 0.9) * Math.exp(-after / 6) };
  };
  const [now, before] = [at(t), at(t - 1)];
  return { ...now, vx: now.x - before.x, vy: now.y - before.y, isBack: t > candles[4].at + 5 && t < candles[8].at + 4 };
};
/** Share of the stick that is burnt, and size of the flame: the head flares up, then the wood feeds it. */
export const burntAt = (t: number, out: number) => 0.62 * ramp(t, STRIKE + 6, out);
export const matchFlameAt = (t: number, out: number) => (t < STRIKE ? 0 : (1 - Math.exp(-(t - STRIKE) / 1.6)) * (0.8 + 0.95 * Math.exp(-((t - STRIKE - 5) ** 2) / 34)) * (1 - ramp(t, out, out + 5)));

/* ---------------------------------------------------------------- the flames */
const DRAUGHT_SPEED = 9;
const GUSTS = { after: 62, every: 170 }; // after the match is out
/** Push of the air `far` from the left edge, `t` frames after the match is out: draughts that wander over the page, each about 1.2 seconds long. */
const airAt = (far: number, t: number) => {
  const since = t - GUSTS.after - far / DRAUGHT_SPEED;
  if (since < -20) return 0;
  const age = ((since + 20) % GUSTS.every) - 20;
  return Math.exp(-((age / 11) ** 2));
};
const FRAMES = 1500;
const known: Record<string, { lean: Float32Array; high: Float32Array }[]> = {};
/** Lean (in flame heights) and height (1 = full) of every candle flame, frame by frame. */
export const flamesOf = (layout: Layout, key: string) => (known[key] ??= (() => {
  const matches = range(layout.out + 2).map((t) => matchAt(layout, t));
  const left = Math.min(...layout.candles.map(({ x }) => x));
  return layout.candles.map((candle, i) => {
    const [lean, high] = [new Float32Array(FRAMES), new Float32Array(FRAMES)];
    let [x, vx, h, vh] = [0, 0, 0, 0];
    for (let t = 0; t < FRAMES; t++) {
      const age = t - candle.at;
      const air = airAt(candle.x - left, t - layout.out);
      const match = matches[t];
      const near = match ? Math.exp(-(((match.x - candle.x) / 26) ** 2)) * Math.max(-6, Math.min(6, match.vx)) * 0.054 : 0;
      const wander = 0.012 * Math.sin(t * 0.13 + i * 2.3) + 0.01 * Math.sin(t * 0.31 + i * 1.1);
      const goal = age < 0 ? 0 : (0.95 * Math.exp(-age / 13) + 1 - Math.exp(-Math.max(0, age - 8) / 24)) * (1 - 0.5 * air);
      for (let s = 0; s < 4; s++) {
        vx += (0.09 * (0.62 * air + wander + near - x) - 0.19 * vx) / 4; x += vx / 4;
        vh += (0.16 * (goal - h) - 0.42 * vh) / 4; h += vh / 4;
      }
      lean[t] = x; high[t] = Math.max(0, h);
    }
    return { lean, high };
  });
})());
export const flameAt = (flame: { lean: Float32Array; high: Float32Array }, t: number) => { const f = Math.min(FRAMES - 1, Math.max(0, Math.round(t))); return { lean: flame.lean[f], high: flame.high[f] }; };

/** Tongues of wax at a candle: place on its rim (-1 left ... 1 right), length now. */
export const dripsAt = (candle: Candle, i: number, t: number) => (candle.kind === "tealight" ? [] : range(3).map((n) => {
  const age = t - candle.at - 40 - n * 34 - 30 * pick(i * 3 + n, "wax-at");
  const far = candle.high * mix(0.22, 0.62, pick(i * 3 + n, "wax-far"));
  return { place: [-0.66, 0.42, -0.12][n] + 0.2 * (pick(i * 3 + n, "wax-x") - 0.5), far: age < 0 ? 0 : far * (1 - Math.exp(-age / 16)), wide: candle.wide * (candle.kind === "taper" ? 0.4 : 0.17) };
}).filter(({ far }) => far > 0.6));

/** Sparks from the striking strip and from the head of the match: short, slowed down by the air, pulled down. */
export const strikeSparksAt = (t: number, from: Spot) => range(22).flatMap((i) => {
  const age = t - STRIKE + 5 - 6 * pick(i, "strike-at");
  const life = mix(6, 15, pick(i, "strike-life"));
  if (age < 0 || age > life) return [];
  const turn = mix(-2.9, 0.5, pick(i, "strike-turn"));
  const speed = mix(2.5, 7, pick(i, "strike-speed"));
  const place = (a: number): Spot => { const far = (speed * (1 - Math.exp(-0.16 * a))) / 0.16; return [from[0] + far * Math.cos(turn), from[1] + far * Math.sin(turn) + 0.09 * a * a]; };
  return [{ from: place(Math.max(0, age - 1.6)), to: place(age), fade: 1 - age / life }];
});

/** A thread of smoke from a point: smooth at first, then it swings wider and wider and thins out. `age` in frames. */
export const smokeAt = (from: Spot, age: number, high: number) => {
  const reach = Math.min(high, age * 2.2);
  return range(Math.floor(reach / 3) + 1).map((i) => {
    const h = i * 3;
    const wild = Math.min(9, 0.35 * Math.exp(h / 24));
    return [from[0] + h * 0.09 + wild * Math.sin(h / 9.5 - age / 6.5), from[1] - h, 0.8 + (h / high) * 3.4] as const;
  });
};
