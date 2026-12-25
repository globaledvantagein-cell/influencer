import { mix, pick, ramp, range } from "../vfxTools";
import { GRAVITY } from "./pack01Crown";

/**
 * A block of ice that melts. Lengths in units of the object's board, time in frames.
 *  - Ice melts where warmth reaches it: every point of the surface moves inwards, straight against the surface. An edge gets
 *    warmth from two sides and a corner from three, so what sticks out melts first (speed grows with the bend of the
 *    outline) and a cube turns into a round lump. Warm air comes from above and sinks as it cools: the top goes faster than
 *    the sides, the underside hardly melts.
 *  - Sudden warmth makes cold ice crack. Two corners break off along a crack; the pieces keep the shape they had in the block.
 *  - Ice weighs 0.92 of water: nearly all of the block ends up in the pool, which spreads as the root of the volume.
 *  - On wet ice friction is about 0.03: a piece that lands slides far, v^2 / (2 * 0.03 g), and slows down evenly.
 */
export const GROUND = 188;
export const FREEZE = 28; // frames until the block stands
export const MELT_AT = 40;
const MELTS = 142;
const POINTS = 104;
export type Spot = [number, number];
type Outline = Spot[];
/** A corner that breaks off: when, and the crack = a line; everything on its left hand side leaves. */
const BREAKS = [{ at: 50, from: [114, -20], to: [214, 88], way: 1 }, { at: 68, from: [-12, 124], to: [96, -20], way: -1 }] as const;
/** `flat` = the turn that puts its broken face on the floor. */
export type Piece = { at: number; way: 1 | -1; x: number; y: number; shape: Outline; size: number; flat: number };

const areaOf = (o: Outline) => Math.abs(o.reduce((sum, [x, y], i) => { const [nx, ny] = o[(i + 1) % o.length]; return sum + x * ny - nx * y; }, 0)) / 2;
/** The same outline with its points at even distances. */
const evenly = (o: Outline, count: number): Outline => {
  const long = o.map(([x, y], i) => { const [nx, ny] = o[(i + 1) % o.length]; return Math.hypot(nx - x, ny - y); });
  const step = long.reduce((a, b) => a + b, 0) / count;
  const out: Outline = [];
  let [i, passed] = [0, 0];
  for (let n = 0; n < count; n++) {
    while (i < o.length - 1 && passed + long[i] < n * step) passed += long[i++];
    const k = Math.min(1, (n * step - passed) / (long[i] || 1));
    const [a, b] = [o[i], o[(i + 1) % o.length]];
    out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]);
  }
  return out;
};
/** Cuts an outline along a line: what stays, and what leaves. */
const cut = (o: Outline, from: readonly [number, number], to: readonly [number, number]) => {
  const side = ([x, y]: Spot) => (to[0] - from[0]) * (y - from[1]) - (to[1] - from[1]) * (x - from[0]);
  const parts: [Outline, Outline] = [[], []];
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const [a, b] = [side(p), side(q)];
    parts[a >= 0 ? 0 : 1].push(p);
    if (a >= 0 !== b >= 0) { const k = a / (a - b); const c: Spot = [mix(p[0], q[0], k), mix(p[1], q[1], k)]; parts[0].push(c); parts[1].push([...c]); }
  });
  return parts;
};
/** A lump hewn from a bigger one: out of true, with chipped corners. */
const HEWN: Spot[] = [[22, 12], [58, -7], [121, -2], [170, -9], [193, 22], [189, 74], [198, 128], [194, GROUND], [4, GROUND], [8, 142], [1, 92], [11, 48]];
const block = (): Outline => HEWN.flatMap((p, i) => {
  const [a, b] = [HEWN[(i + HEWN.length - 1) % HEWN.length], HEWN[(i + 1) % HEWN.length]];
  const towards = (q: Spot): Spot => { const k = 5 / Math.hypot(q[0] - p[0], q[1] - p[1]); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; };
  return [towards(a), towards(b)];
});
let melted: { outlines: Outline[]; water: number[]; pieces: Piece[] } | null = null;
/** The outline of the ice in every frame after MELT_AT, how much of it is water by then (0 to 1), and the broken pieces. */
export const iceOf = () => {
  if (melted) return melted;
  let o = evenly(block(), POINTS);
  const whole = areaOf(o);
  const outlines: Outline[] = [];
  const water: number[] = [];
  const pieces: Piece[] = [];
  let lost = 0;
  for (let f = 0; f <= MELTS; f++) {
    const now = areaOf(o);
    outlines.push(now < 140 ? [] : o);
    water.push(1 - (Math.max(0, now) + lost) / whole);
    if (now < 140) continue;
    const crack = BREAKS.find(({ at }) => at === f + MELT_AT);
    if (crack) {
      const [stays, leaves] = cut(o, crack.from, crack.to);
      const [rest, piece] = areaOf(stays) > areaOf(leaves) ? [stays, leaves] : [leaves, stays];
      const middle = piece.reduce(([a, b], [x, y]) => [a + x / piece.length, b + y / piece.length], [0, 0]);
      lost += areaOf(piece);
      pieces.push({ at: crack.at, way: crack.way, x: middle[0], y: middle[1], shape: evenly(piece, 26).map(([x, y]) => [x - middle[0], y - middle[1]]), size: Math.sqrt(areaOf(piece)), flat: crack.way * -Math.abs(90 - (Math.atan2(crack.to[0] - crack.from[0], Math.abs(crack.to[1] - crack.from[1])) * 180) / Math.PI) });
      o = evenly(rest, POINTS);
    }
    const warm = (1.15 * ramp(f, 0, 26) * (1 + ramp(f, 40, 115))) / 4; // the smaller the lump, the more air blows round it
    for (let k = 0; k < 4; k++) {
      const n = o.length;
      o = evenly(o.map(([x, y], i): Spot => {
        const [[ax, ay], [bx, by]] = [o[(i + n - 2) % n], o[(i + 2) % n]];
        const [tx, ty] = [bx - ax, by - ay];
        const long = Math.hypot(tx, ty) || 1;
        const [nx, ny] = [ty / long, -tx / long];
        const bend = Math.max(0, Math.min(0.2, (4 * ((x - (ax + bx) / 2) * nx + (y - (ay + by) / 2) * ny)) / (long * long) * 2));
        const speed = warm * (0.44 + 6 * bend) * (ny > 0.6 ? 0.1 : 1 - 0.95 * ny);
        return [x - nx * speed, Math.min(GROUND, y - ny * speed)];
      }), POINTS);
    }
  }
  melted = { outlines, water, pieces };
  return melted;
};

const FRICTION = 0.03;
/** An outline turned by `turn` degrees and rounded off by `round` (0 to 1), as it gets when it melts; `size` 1 = as broken off. */
export const turned = (shape: Outline, turn: number, round: number, size: number): Outline => {
  const [c, s] = [Math.cos((turn * Math.PI) / 180) * size, Math.sin((turn * Math.PI) / 180) * size];
  const mean = shape.reduce((sum, [x, y]) => sum + Math.hypot(x, y), 0) / shape.length;
  return shape.map(([x, y]) => { const k = mix(1, mean / (Math.hypot(x, y) || 1), round); return [(x * c - y * s) * k, (x * s + y * c) * k]; });
};
const lowest = (shape: Outline) => Math.max(...shape.map(([, y]) => y));
/** A broken piece `age` frames after it left: it slides off, falls to `floor` beside the words, hops, rocks and slides on. */
export const pieceAt = (piece: Piece, age: number, floor: number, side: number, inwards: 1 | -1) => {
  const tipped = piece.flat * 1.3;
  const falls = Math.sqrt((2 * (floor - piece.y - lowest(turned(piece.shape, tipped, 0, 1)))) / GRAVITY);
  if (age <= falls) return { x: mix(piece.x, side, age / falls), y: piece.y + (GRAVITY / 2) * age * age, shape: turned(piece.shape, (tipped * age) / falls, 0, 1), slid: 0, down: 0 };
  const down = age - falls;
  const hop = [[0, 1.1]].reduce((high, [from, up]) => { const h = down - from; return h > 0 && h < (2 * up) / GRAVITY ? up * h - (GRAVITY / 2) * h * h : high; }, 0);
  const speed = 1.5 - 0.05 * piece.way;
  const s = Math.min(down, speed / (FRICTION * GRAVITY));
  const slid = speed * s - (FRICTION * GRAVITY * s * s) / 2;
  const melts = Math.min(1, down / 260);
  const shape = turned(piece.shape, piece.flat * (1 + 0.3 * Math.exp(-down / 11) * (1 + down / 11)), melts ** 0.6 * 0.75, Math.sqrt(1 - 0.72 * melts));
  return { x: side - piece.way * inwards * slid, y: floor - lowest(shape) - hop, shape, slid, down };
};

const CHIPS_PER_CRACK = 9;
/** Splinters that jump out of a crack when it goes through, `age` frames ago: flat bits that turn and fall. */
export const chipsAt = (piece: Piece, age: number) => range(CHIPS_PER_CRACK).flatMap((i) => {
  const seed = i + piece.at * 10;
  const { from, to } = BREAKS[piece.way > 0 ? 0 : 1];
  const k = mix(0.22, 0.86, pick(seed, "chip-k"));
  const [vx, vy] = [piece.way * mix(-0.7, 2.1, pick(seed, "chip-x")), -mix(1, 4, pick(seed, "chip-y"))];
  const [x, y] = [mix(from[0], to[0], k) + vx * age, mix(from[1], to[1], k) + vy * age + (GRAVITY / 2) * age * age];
  if (age < 0 || y > GROUND + 6) return [];
  const size = mix(2.4, 5.6, pick(seed, "chip-size"));
  const turn = pick(seed, "chip-turn") * 6.3 + age * mix(-0.25, 0.25, pick(seed, "chip-spin"));
  return [range(4).map((c): Spot => { const a = turn + c * 1.57; const r = size * (c % 2 ? 0.55 : 1); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; })];
});

/** Between two worked-out frames the edge of the ice is on its way; when a corner has just broken off, the new edge counts at once. */
export const iceAt = (t: number) => {
  const { outlines, water, pieces } = iceOf();
  const at = Math.min(outlines.length - 1, Math.max(0, t - MELT_AT));
  const [f, next] = [Math.floor(at), Math.min(outlines.length - 1, Math.floor(at) + 1)];
  const [a, b] = [outlines[f], outlines[next]];
  const isBroken = at > f && BREAKS.some((crack) => crack.at === f + MELT_AT);
  const k = isBroken ? 1 : at - f;
  return { pieces, water: mix(water[f], water[next], at - f), outline: a.length !== b.length || k === 0 ? a : k === 1 ? b : a.map(([x, y], i): Spot => [mix(x, b[i][0], k), mix(y, b[i][1], k)]) };
};

const PARTS = 9; // ticks in which a broken corner comes apart from the block
/** Just after a corner has broken off: the block as it was before, and how far the two have come apart (0 to 1). */
export const partingAt = (t: number) => {
  const crack = BREAKS.find(({ at }) => t > at && t < at + PARTS);
  return crack ? { at: crack.at, before: iceOf().outlines[crack.at - MELT_AT], apart: ramp(t, crack.at, crack.at + PARTS) } : null;
};

/** Cracks: jagged lines that run in from the edge in a few frames; each grows from its first point. */
export const CRACKS: { at: number; line: Spot[] }[] = [[114, -20, 214, 88, 36, 0.12], [96, -20, -12, 124, 52, 0.08], [30, 188, 84, 96, 52, 0], [178, 130, 118, 74, 74, 0], [100, -6, 88, 60, 90, 0]].map(([ax, ay, bx, by, at, from], c) => ({
  at,
  line: range(9).map((i): Spot => { const k = from + (i / 8) * (1 - from); const off = i % 8 === 0 ? 0 : (pick(i + c * 9, "ice-crack") - 0.5) * 9; const long = Math.hypot(bx - ax, by - ay); return [mix(ax, bx, k) - ((by - ay) / long) * off, mix(ay, by, k) + ((bx - ax) / long) * off]; }),
}));
/** Air that was locked in while the water froze: small bubbles, long in the direction the ice grew (towards the middle). */
export const BUBBLES = range(46).map((i) => {
  const turn = pick(i, "ice-turn") * Math.PI * 2;
  const far = mix(34, 90, pick(i, "ice-far") ** 0.7);
  return { x: 100 + Math.cos(turn) * far, y: 92 + Math.sin(turn) * far, dx: Math.cos(turn), dy: Math.sin(turn), long: mix(1, 7, pick(i, "ice-long") ** 2), r: mix(0.7, 1.7, pick(i, "ice-r")) };
});

export type Runner = { id: number; x: number; y: number; age: number; path: Spot[]; r: number; isDown: boolean };
/** Water that runs down the ice: a bead sticks, gets heavier, runs, sticks again; it leaves a wet track. */
export const runnersAt = (t: number, top: (x: number) => number): Runner[] => range(9).flatMap((lane) => {
  const every = mix(46, 72, pick(lane, "ice-every"));
  const first = MELT_AT + 4 + pick(lane, "ice-first") * 40;
  const n = Math.floor((t - first) / every);
  if (n < 0) return [];
  const seed = lane * 31 + n;
  const age = t - first - n * every;
  const x = 100 + ((lane + 0.5) / 9 - 0.5) * 176 + (pick(seed, "ice-x") - 0.5) * 12;
  const from = top(x) + mix(4, 46, pick(seed, "ice-y"));
  const way = (a: number) => 1.5 * a + 0.034 * a * a + 5.5 * Math.sin(a * 0.42 + seed);
  const at = (a: number): Spot => { const y = from + way(a) - way(0); return [x + 2.6 * Math.sin(y / 13 + seed) + 1.3 * Math.sin(y / 6 + seed * 2), y]; };
  const path = range(10).map((i) => at(Math.max(0, age - i * 2.2)));
  return [{ id: seed, x: path[0][0], y: path[0][1], age, path, r: mix(2.2, 3.4, pick(seed, "ice-size")) * ramp(age, 0, 14), isDown: path[0][1] > GROUND - 3 }];
});

/** Snowdrops, the first flowers after the thaw: place on their bank, height, lean and when each comes up. */
export const SNOWDROPS = [{ x: -52, high: 50, lean: -1, at: 128 }, { x: -33, high: 66, lean: -1, at: 110 }, { x: -13, high: 54, lean: 1, at: 121 }, { x: 11, high: 74, lean: 1, at: 104 }, { x: 31, high: 58, lean: -1, at: 116 }, { x: 50, high: 47, lean: 1, at: 134 }] as const;
export const BANK_AT = 92;
/** Growth starts slowly, is fastest in the middle and ends slowly (logistic): 0 to 1 in about 60 frames. */
export const grownAt = (age: number) => (age <= 0 ? 0 : (1 / (1 + Math.exp(-(age - 26) / 7)) - 0.0238) / 0.9762);
