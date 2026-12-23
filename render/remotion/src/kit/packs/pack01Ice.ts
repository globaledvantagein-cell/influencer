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
export const FREEZE = 15; // frames until the block stands
export const MELT_AT = 40;
const MELTS = 142;
const POINTS = 104;
export type Spot = [number, number];
type Outline = Spot[];
/** A corner that breaks off: when, and the crack = a line; everything on its left hand side leaves. */
const BREAKS = [{ at: 62, from: [131, -30], to: [215, 62], way: 1 }, { at: 88, from: [-10, 88], to: [66, -20], way: -1 }] as const;
export type Piece = { at: number; way: 1 | -1; x: number; y: number; shape: Outline; size: number };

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
const block = (): Outline => {
  const [half, top, r] = [97, -6, 15];
  const corners = [[100 + half - 3, top, -90], [100 + half, GROUND, 0], [100 - half, GROUND, 90], [100 - half + 4, top + 2, 180]] as const;
  // a little out of true, as ice from a mould is
  return corners.flatMap(([x, y, turn], c) => range(7).map((i): Spot => {
    const a = ((turn + (i / 6) * 90) * Math.PI) / 180;
    const [cx, cy] = [x + (c < 2 ? -r : r), y + (c === 0 || c === 3 ? r : -r)];
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  }));
};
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
      pieces.push({ at: crack.at, way: crack.way, x: middle[0], y: middle[1], shape: evenly(piece, 26).map(([x, y]) => [x - middle[0], y - middle[1]]), size: Math.sqrt(areaOf(piece)) });
      o = evenly(rest, POINTS);
    }
    const warm = 0.94 * ramp(f, 0, 26) / 4;
    for (let k = 0; k < 4; k++) {
      const n = o.length;
      o = evenly(o.map(([x, y], i): Spot => {
        const [[ax, ay], [bx, by]] = [o[(i + n - 2) % n], o[(i + 2) % n]];
        const [tx, ty] = [bx - ax, by - ay];
        const long = Math.hypot(tx, ty) || 1;
        const [nx, ny] = [ty / long, -tx / long];
        const bend = Math.max(0, Math.min(0.2, (4 * ((x - (ax + bx) / 2) * nx + (y - (ay + by) / 2) * ny)) / (long * long) * 2));
        const speed = warm * (0.5 + 7 * bend) * (ny > 0.6 ? 0.1 : 1 - 0.45 * ny);
        return [x - nx * speed, Math.min(GROUND, y - ny * speed)];
      }), POINTS);
    }
  }
  melted = { outlines, water, pieces };
  return melted;
};

const FRICTION = 0.03;
/** How long a piece still slides after `flown` frames of flight, where it is and how it is turned. `drop` = down to its floor. */
export const pieceAt = (piece: Piece, age: number, floor: number, side: number) => {
  const drop = floor - piece.y - piece.size * 0.42;
  const falls = Math.sqrt((2 * drop) / GRAVITY);
  const over = side - piece.x; // it has to pass the words beside the page's edge
  if (age <= falls) return { x: piece.x + (over * age) / falls, y: piece.y + (GRAVITY / 2) * age * age, turn: piece.way * 126 * (age / falls), isDown: false, slid: 0, landed: falls };
  // two low hops, then it slides on the wet floor and turns more and more slowly
  const a = age - falls;
  const hops = [[0, 1.9], [15.2, 0.9]] as const;
  const hop = hops.reduce((high, [from, up]) => { const h = a - from; const lasts = (2 * up) / GRAVITY; return h > 0 && h < lasts ? up * h - (GRAVITY / 2) * h * h : high; }, 0);
  const speed = 1.02 - 0.12 * piece.way;
  const slides = speed / (FRICTION * GRAVITY);
  const s = Math.min(a, slides);
  const slid = speed * s - (FRICTION * GRAVITY * s * s) / 2;
  return { x: side, y: floor - piece.size * 0.42 - hop, turn: piece.way * (126 + 54 * (1 - (1 - s / slides) ** 2)), isDown: true, slid, landed: falls };
};

/** Cracks: jagged lines that run in from the edge in a few frames; each grows from its first point. */
export const CRACKS: { at: number; line: Spot[] }[] = [[131, -30, 215, 62, 46, 0.16], [66, -20, -10, 88, 68, 0.1], [30, 188, 84, 96, 52, 0], [178, 130, 118, 74, 74, 0], [100, -6, 88, 60, 90, 0]].map(([ax, ay, bx, by, at, from], c) => ({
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
  return [{ id: seed, x: path[0][0], y: path[0][1], age, path, r: mix(2.2, 3.4, pick(seed, "ice-size")) * Math.min(1, 0.4 + age / 10), isDown: path[0][1] > GROUND - 3 }];
});

/** Snowdrops, the first flowers after the thaw: place (-1 to 1 across the page), height, lean and when each comes up. */
export const SNOWDROPS = [{ x: -0.8, high: 52, lean: -1, at: 122 }, { x: -0.62, high: 64, lean: 1, at: 112 }, { x: -0.47, high: 44, lean: 1, at: 134 }, { x: 0.52, high: 50, lean: -1, at: 128 }, { x: 0.68, high: 66, lean: -1, at: 118 }, { x: 0.83, high: 46, lean: 1, at: 138 }] as const;
/** Growth starts slowly, is fastest in the middle and ends slowly (logistic): 0 to 1 in about 60 frames. */
export const grownAt = (age: number) => (age <= 0 ? 0 : (1 / (1 + Math.exp(-(age - 26) / 7)) - 0.0238) / 0.9762);
