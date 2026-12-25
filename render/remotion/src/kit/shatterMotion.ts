/**
 * A free-standing pane of frosted glass in front of the object is hit by a steel ball. Three clocks, because glass cracks
 * a hundred times faster than a picture lasts: the ball flies in, the cracks run at 1/1000 of real speed (1500 m/s =
 * 5 units per frame), the pieces fall at a little less than half speed. 100 units = 1 metre.
 * The cracks are those of high-speed films: rays first, needles close to the hit, then short straight cross cracks from
 * ray to ray, from the inside out. The cells between them are the pieces, so they fill the pane without a gap.
 * Every piece is a rigid plate in space: it falls, hits the floor with a corner, breaks once more, clatters and lies still.
 * x to the right, y down, z towards the eye, all in units of the object's artboard.
 */
type P2 = [number, number];
type P3 = [number, number, number];
export const PANE = { x: -14, y: -20, w: 228, h: 208, round: 16 };
export const HIT: P2 = [66, 62];
export const FLOOR = 190;
export const T_HIT = 26;
export const T_FALL = 66;
export const FRAMES = 190;
const STAND = 46; // the pane is this far in front of the object
const TURN = 0.2; // and turned a little, so that it is seen to be a pane and not a frame
const CRACK = 5;
const RAYS = 13;
const G = (9.81 * 100) / 900 / 5; // 1 / √5 of real speed
const EYE = { far: 900, high: 15 };
const LOOK = 0.195; // how much of a level plate is seen from there
const FRONT = 27; // where the object begins

const rnd = (i: number, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 31.3) * 43758.5453; return v - Math.floor(v); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Where a point in space is seen on the artboard. */
export const seen = (x: number, y: number, z: number): P2 => { const k = EYE.far / (EYE.far - z); return [100 + (x - 100) * k, EYE.high + (y - EYE.high) * k]; };
/** A point of the pane in space. */
const onPane = ([u, v]: P2): P3 => [100 + (u - 100) * Math.cos(TURN), v, STAND - (u - 100) * Math.sin(TURN)];
export const paneSeen = (p: P2) => seen(...onPane(p));

/* ------------------------------------------------------------------ cracks */
const { x: X0, y: Y0, w: WIDE, h: TALL, round: ROUND } = PANE;
/** The outline of the pane with its round corners. */
export const RIM: P2[] = [[1, 1, 0], [0, 1, 1], [0, 0, 2], [1, 0, 3]].flatMap(([right, low, q]) => Array.from({ length: 6 }, (_, i): P2 => {
  const a = ((q + i / 5) * Math.PI) / 2;
  return [mix(X0 + ROUND, X0 + WIDE - ROUND, right) + Math.cos(a) * ROUND, mix(Y0 + ROUND, Y0 + TALL - ROUND, low) + Math.sin(a) * ROUND];
}));
const rays: P2[][] = Array.from({ length: RAYS * 2 }, (_, i) => {
  // even ones are the long rays, odd ones the needles between them
  let a = ((i / 2 + (rnd(i, 1) - 0.5) * (i % 2 ? 0.3 : 0.5)) / RAYS) * Math.PI * 2;
  const p: P2[] = [[...HIT]];
  for (let s = 0; s < 60; s++) { a += (rnd(i * 71 + s, 2) - 0.5) * 0.085; const [x, y] = p[s]; p.push([x + Math.cos(a) * 6, y + Math.sin(a) * 6]); }
  return p;
});
const onRay = (i: number, r: number): P2 => { const x = Math.min(59.99, r / 6); const k = Math.floor(x); const [a, b] = [rays[i][k], rays[i][k + 1]]; return [mix(a[0], b[0], x - k), mix(a[1], b[1], x - k)]; };
const alongRay = (i: number, r0: number, r1: number) => { const p: P2[] = [onRay(i, r0)]; for (let r = Math.floor(r0 / 6) * 6 + 6; r < r1; r += 6) p.push(onRay(i, r)); p.push(onRay(i, r1)); return p; };
const clip = (shape: P2[], keep: (p: P2) => number) => {
  const out: P2[] = [];
  shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length]; const [ha, hb] = [keep(a), keep(b)]; if (ha >= 0) out.push(a); if (ha >= 0 !== hb >= 0) { const k = ha / (ha - hb); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]); } });
  return out;
};
const inPane = (shape: P2[]) => RIM.reduce((s, a, i) => { const b = RIM[(i + 1) % RIM.length]; return s.length && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.01 ? clip(s, (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) : s; }, shape);
export const areaOf = (s: P2[]) => Math.abs(s.reduce((v, a, i) => { const b = s[(i + 1) % s.length]; return v + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
const middleOf = (s: P2[]): P2 => { let [a, x, y] = [0, 0, 0]; s.forEach((p, i) => { const q = s[(i + 1) % s.length]; const c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }); return [x / (3 * a), y / (3 * a)]; };
const isInside = ([x, y]: P2) => x > X0 && x < X0 + WIDE && y > Y0 && y < Y0 + TALL;

export type Crack = { line: P2[]; from: number; to: number };
export type Cell = { id: number; shape: P2[]; middle: P2; loose: number; born: number };
export const CLAMPS = [X0 + 40, X0 + WIDE - 40];
/** All cracks with the time in which they run, and the cells between them. */
export const { cracks, cells } = (() => {
  const lines: Crack[] = [];
  const found: Cell[] = [];
  const reached = (far: number) => T_HIT + 2 + far / CRACK;
  /** The cell between two rays, from height l0 / r0 to l1 / r1; `bend` = points on the inner side. */
  const cut = (left: number, right: number, [l0, r0]: P2, [l1, r1]: P2, bend: P2[] = []) => {
    const cell = inPane([...alongRay(left, l0, l1), ...alongRay(right, r0, r1).reverse(), ...bend].filter((p, n, all) => { const q = all[(n + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01; }));
    if (cell.length > 2 && areaOf(cell) > 0.3) found.push({ id: found.length, shape: cell, middle: middleOf(cell), loose: 0, born: reached((l0 + l1) * 0.55) });
    // the cross crack on its outer side comes when the rays have run on and the pieces fold back
    const [a, b] = [onRay(left, l1), onRay(right, r1)];
    const from = reached(Math.max(l1, r1) * 1.45) + rnd(found.length, 5) * 3;
    if (isInside(a) && isInside(b)) lines.push({ line: [a, b], from: Math.min(T_FALL - 6, from), to: Math.min(T_FALL - 2, from + 3) });
  };
  for (let i = 0; i < RAYS * 2; i += 2) {
    const [needle, next] = [i + 1, (i + 2) % (RAYS * 2)];
    let k = 6;
    while (k < 354 && isInside(onRay(i, k))) k += 0.5;
    k /= 6;
    lines.push({ line: alongRay(i, 0, k * 6), from: T_HIT + rnd(i, 4) * 2, to: reached(k * 6) });
    // needles: thin pieces near the hit; each sector ends them somewhere else, so no circle appears
    const end = mix(24, 58, rnd(i, 40));
    const edge: P2 = [end * mix(0.85, 1.15, rnd(i, 41)), end * mix(0.85, 1.15, rnd(i, 42))];
    lines.push({ line: alongRay(needle, 0, end), from: T_HIT + rnd(needle, 4) * 2, to: reached(end) });
    for (const [side, l, r] of [[0, i, needle], [1, needle, next]]) {
      let low: P2 = [0, 0];
      for (const ring of [6, 13, 25].filter((q) => q < end - 8)) {
        const high: P2 = [ring * mix(0.8, 1.25, rnd(i * 5 + ring, 43 + side)), ring * mix(0.8, 1.25, rnd(i * 5 + ring, 45 + side))];
        cut(l, r, low, high);
        low = high;
      }
      cut(l, r, low, side ? [end, edge[1]] : [edge[0], end]);
    }
    let low = edge;
    let bend = [onRay(needle, end)];
    for (const [q, ring] of [46, 72, 112, 168].entries()) {
      if (ring < end * 1.3 || rnd(i + q * 3, 46) > 0.7) continue; // one in three is missing: that leaves long daggers
      const high: P2 = [ring * mix(0.84, 1.18, rnd(i + q, 47)), ring * mix(0.84, 1.18, rnd(i + q, 48))];
      cut(i, next, low, high, bend);
      low = high; bend = [];
    }
    cut(i, next, low, [354, 354], bend);
  }
  // the middle goes first; then what has lost its hold, from the hit outwards, the top a little earlier than the foot
  for (const c of found) {
    const [dx, dy] = [c.middle[0] - HIT[0], c.middle[1] - HIT[1]];
    c.loose = T_FALL + Math.hypot(dx, dy) * (dy < 0 ? 0.13 : 0.19) + rnd(c.id, 7) * 8;
  }
  return { cracks: lines, cells: found };
})();

/* ------------------------------------------------------------------ falling pieces */
type Body = { shape: P2[]; at: P3; v: P3; turn: number[]; spin: P3; size: number; loose: number; low: number; isWhole: boolean; rest: number; id: number };
/** What is drawn of a piece in one frame: its corners as seen, how it faces the light, its depth. */
export type Piece = { points: P2[]; light: number; edge: number; depth: number; id: number; age: number; shadow: P2[]; high: number };
const cross = (a: readonly number[], b: readonly number[]): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const place = (b: Body, p: P2): P3 => [b.turn[0] * p[0] + b.turn[1] * p[1], b.turn[3] * p[0] + b.turn[4] * p[1], b.turn[6] * p[0] + b.turn[7] * p[1]];
const START = [Math.cos(TURN), 0, Math.sin(TURN), 0, 1, 0, -Math.sin(TURN), 0, Math.cos(TURN)];
const sizeOf = (s: P2[]) => Math.max(...s.map((p) => Math.hypot(p[0], p[1])));

const step = (b: Body, dt: number, more: Body[]) => {
  b.v[1] += G * dt;
  for (let q = 0; q < 3; q++) b.at[q] += b.v[q] * dt;
  const m = b.turn;
  const [wx, wy, wz] = b.spin;
  for (let c = 0; c < 3; c++) {
    const [x, y, z] = [m[c], m[3 + c], m[6 + c]];
    m[c] += (wy * z - wz * y) * dt; m[3 + c] += (wz * x - wx * z) * dt; m[6 + c] += (wx * y - wy * x) * dt;
  }
  // keep it a pure turn
  const long = Math.hypot(m[0], m[3], m[6]); m[0] /= long; m[3] /= long; m[6] /= long;
  const dot = m[0] * m[1] + m[3] * m[4] + m[6] * m[7]; m[1] -= dot * m[0]; m[4] -= dot * m[3]; m[7] -= dot * m[6];
  const tall = Math.hypot(m[1], m[4], m[7]); m[1] /= tall; m[4] /= tall; m[7] /= tall;
  // bits thrown at the object come back from it
  if (b.at[2] < FRONT + 3 && b.v[2] < 0 && b.at[0] > 0 && b.at[0] < 200) b.v[2] *= -0.35;
  const inertia = (b.size * 0.42) ** 2;
  let hits = 0;
  let hard = 0;
  let corner: P2 = [0, 0];
  for (const p of b.shape) {
    const r = place(b, p);
    const deep = b.at[1] + r[1] - b.low;
    if (deep <= 0) continue;
    hits++;
    b.at[1] -= deep * 0.6;
    const u = cross(b.spin, r);
    const v = [b.v[0] + u[0], b.v[1] + u[1], b.v[2] + u[2]];
    if (v[1] <= 0) continue;
    if (v[1] > hard) { hard = v[1]; corner = p; }
    const push = (-(1 + (v[1] > 0.7 ? 0.24 : 0)) * v[1]) / (1 + (r[0] ** 2 + r[2] ** 2) / inertia);
    const drag = Math.min(1, (0.35 * -push) / (Math.hypot(v[0], v[2]) + 1e-6)) / 2.2;
    const hit: P3 = [-v[0] * drag, push, -v[2] * drag];
    const twist = cross(r, hit);
    for (let q = 0; q < 3; q++) { b.v[q] += hit[q]; b.spin[q] += twist[q] / inertia; }
  }
  if (hits) {
    // a level plate comes to rest on the air under it, a standing one must be free to tip over
    const level = Math.abs(m[0] * m[7] - m[1] * m[6]);
    const slow = (level > 0.9 ? 0.72 : 0.985) ** dt;
    if (level < 0.35) b.v[2] += (b.at[2] > 58 || b.id % 2 ? -0.012 : 0.012) * dt; // nothing balances on its edge
    for (let q = 0; q < 3; q++) b.spin[q] *= slow; b.v[0] *= slow; b.v[2] *= slow;
  }
  if (b.at[2] > 62) b.v[2] -= (b.at[2] - 62) * 0.012 * dt; // nothing slides down to the words
  // the second break: from the corner that hits, across the piece
  if (b.isWhole && hard > 1.6 && b.size > 9) {
    b.isWhole = false;
    const n = b.size > 34 ? 3 : 2;
    const base = Math.atan2(-corner[1], -corner[0]) - Math.PI / 2;
    const parts = [b.shape];
    for (let i = 1; i < n; i++) {
      const g = base + (n === 2 ? (rnd(b.id, 21) - 0.5) * 0.7 : (i - 1.5) * 0.75 + (rnd(b.id + i, 21) - 0.5) * 0.3);
      const [nx, ny] = [Math.cos(g), Math.sin(g)];
      const whole = parts.pop()!;
      const side = (s: number) => clip(whole, (p) => s * ((p[0] - corner[0]) * nx + (p[1] - corner[1]) * ny));
      parts.push(side(-1), side(1));
    }
    const made = parts.filter((s) => s.length > 2 && areaOf(s) > 2).map((s, i): Body => {
      const c = middleOf(s);
      const off = place(b, c);
      const w = cross(b.spin, off);
      const shape = s.map((p): P2 => [p[0] - c[0], p[1] - c[1]]);
      const kick = 0.5;
      return { ...b, shape, size: sizeOf(shape), at: [b.at[0] + off[0], b.at[1] + off[1], b.at[2] + off[2]], v: [b.v[0] + w[0] * 0.6 + off[0] * 0.03 * kick, b.v[1] * 0.4 + w[1] * 0.3, b.v[2] + w[2] * 0.6 + (rnd(b.id + i, 22) - 0.3) * 1.1], turn: [...b.turn], spin: [b.spin[0] * 0.6 + (rnd(b.id + i, 23) - 0.5) * 0.14, b.spin[1] * 0.6, b.spin[2] * 0.6 + (rnd(b.id + i, 24) - 0.5) * 0.14], id: b.id + i * 0.37, low: b.low - i * 0.5 };
    });
    if (made.length > 1) { const [first, ...others] = made; Object.assign(b, first); more.push(...others); }
  }
};

const compute = () => {
  const bodies: Body[] = cells.map((c) => {
    const shape = c.shape.map((p): P2 => [p[0] - c.middle[0], p[1] - c.middle[1]]);
    const [dx, dy] = [c.middle[0] - HIT[0], c.middle[1] - HIT[1]];
    const far = Math.hypot(dx, dy);
    const thrown = Math.max(0, 1 - far / 40); // the ball pushes the middle through
    const size = sizeOf(shape);
    const wild = 1.6 / Math.sqrt(Math.max(4, size));
    // most of it tips towards the eye: that is where the rays opened
    return { shape, size, at: onPane(c.middle), v: [(dx / (far + 9)) * 0.7 * thrown + (rnd(c.id, 11) - 0.5) * 0.25, (dy / (far + 9)) * 0.8 * thrown - 0.3 * thrown, -1.5 * thrown + (1 - thrown) * mix(0.05, 0.5, rnd(c.id, 12))], turn: [...START],
      spin: [mix(-0.012, 0.055, rnd(c.id, 13)) * wild, (rnd(c.id, 14) - 0.5) * 0.05 * wild, (rnd(c.id, 15) - 0.5) * 0.045 * wild], loose: c.loose, low: FLOOR - (c.id % 5) * 0.4, isWhole: true, rest: 0, id: c.id };
  });
  const out: Piece[][] = [];
  for (let f = 0; f <= FRAMES; f++) {
    out.push(bodies.map((b) => {
      const a = cross([b.turn[0], b.turn[3], b.turn[6]], [b.turn[1], b.turn[4], b.turn[7]]);
      const flip = a[2] - LOOK * a[1] < 0 ? -1 : 1;
      return { points: b.shape.map((p) => { const r = place(b, p); return seen(b.at[0] + r[0], Math.min(b.low + 0.5, b.at[1] + r[1]), b.at[2] + r[2]); }), light: flip * (a[0] * -0.4 + a[1] * -0.65 + a[2] * 0.64), edge: Math.abs(a[2] - LOOK * a[1]), depth: b.at[2] - LOOK * b.at[1], id: b.id, age: f - b.loose, shadow: b.shape.map((p) => { const r = place(b, p); return seen(b.at[0] + r[0] + 3, FLOOR, b.at[2] + r[2]); }), high: FLOOR - b.at[1] };
    }));
    if (f < T_FALL) continue;
    const more: Body[] = [];
    for (const b of bodies) for (let q = 0; q < 6; q++) if (f + q / 6 >= b.loose) {
      if (b.rest > 5) break;
      step(b, 1 / 6, more);
      const calm = Math.hypot(...b.v) + Math.hypot(...b.spin) * b.size;
      b.rest = calm < 0.16 && Math.abs(b.turn[0] * b.turn[7] - b.turn[1] * b.turn[6]) > 0.94 ? b.rest + 1 / 6 : 0;
    }
    bodies.push(...more);
  }
  return out;
};
let run: Piece[][] | null = null;
/** Every piece of the pane in frame t, the farthest first. Before it lets go a piece stands where it was. */
export const piecesAt = (t: number) => {
  run ??= compute();
  const at = Math.min(FRAMES, Math.max(0, t));
  const [now, next, k] = [run[Math.floor(at)], run[Math.min(FRAMES, Math.floor(at) + 1)], at % 1];
  // between two worked-out frames every corner is on its way from one to the other; a piece that is just breaking waits
  const points = (a: P2[], b: P2[]) => a.map((p, i): P2 => [mix(p[0], b[i][0], k), mix(p[1], b[i][1], k)]);
  const moved = now.map((a, i): Piece => {
    const b = next[i];
    if (k === 0 || a.points.length !== b.points.length) return a;
    return { ...a, points: points(a.points, b.points), shadow: points(a.shadow, b.shadow), light: mix(a.light, b.light, k), edge: mix(a.edge, b.edge, k), depth: mix(a.depth, b.depth, k), age: mix(a.age, b.age, k), high: mix(a.high, b.high, k) };
  });
  return moved.sort((a, b) => a.depth - b.depth);
};

/* ------------------------------------------------------------------ the ball */
const BALL = 8;
const FLIGHT = 15; // frames from the edge of the picture to the glass
let path: P3[] | null = null;
const flyBall = () => {
  const out: P3[] = [];
  const goal = onPane(HIT);
  goal[2] += BALL;
  const from: P3 = [-150, 150, 420];
  for (let f = 0; f <= T_HIT; f++) { const k = (f - T_HIT + FLIGHT) / FLIGHT; out.push([mix(from[0], goal[0], k), mix(from[1], goal[1], k) - 4 * 26 * k * (1 - k), mix(from[2], goal[2], k)]); }
  const p: P3 = [...goal];
  const v: P3 = [0.62, -0.5, 0.13];
  for (let f = T_HIT + 1; f <= FRAMES; f++) {
    // while the cracks run its clock stands almost still
    const rate = f < T_FALL - 6 ? 0.02 : Math.min(1, (f - T_FALL + 6) / 6);
    for (let q = 0; q < 6; q++) {
      const dt = rate / 6;
      v[1] += G * dt;
      for (let w = 0; w < 3; w++) p[w] += v[w] * dt;
      if (p[1] > FLOOR - BALL) { p[1] = FLOOR - BALL; v[1] = v[1] > 0.6 ? -0.3 * v[1] : 0; v[0] *= v[1] ? 0.9 : 1; }
      if (p[1] >= FLOOR - BALL - 0.01) { const slow = 1 - 0.007 * dt; v[0] *= slow; v[2] *= slow; }
    }
    out.push([...p]);
  }
  return out;
};
/** The ball as seen: place, radius, height over the floor, and its mirror image in the pane, which comes to meet it. */
export const ballAt = (t: number) => {
  const all = (path ??= flyBall());
  const at = Math.min(FRAMES, Math.max(0, t));
  const [from, to] = [all[Math.floor(at)], all[Math.min(FRAMES, Math.floor(at) + 1)]];
  const [x, y, z] = from.map((v, i) => mix(v, to[i], at % 1));
  const k = EYE.far / (EYE.far - z);
  const goalZ = onPane(HIT)[2];
  const [sx, sy] = seen(x, y, z);
  const ground = seen(x, FLOOR, z);
  return { x: sx, y: sy, r: BALL * k, depth: z - LOOK * y, mirror: { at: seen(x, y, 2 * (goalZ + BALL) - z - 2 * BALL), r: (BALL * EYE.far) / (EYE.far - 2 * goalZ + z) }, ground, high: FLOOR - BALL - y, isSeen: t >= T_HIT - FLIGHT };
};
/** Glass dust and splinters that the hit throws back towards the eye, on the clock of the fall. */
export const splintersAt = (t: number) => Array.from({ length: 46 }, (_, i) => {
  const age = t < T_FALL - 6 ? (t - T_HIT) * 0.2 : (T_FALL - 6 - T_HIT) * 0.2 + (t - T_FALL + 6);
  const a = rnd(i, 50) * Math.PI * 2;
  const v = 0.4 + 2.1 * rnd(i, 51) ** 2;
  const [x, y, z] = onPane(HIT);
  const high = y + (Math.sin(a) * v - 0.7) * age + (G * age * age) / 2;
  const at = seen(x + Math.cos(a) * v * age, Math.min(FLOOR, high), Math.min(80, z + (0.2 + 1.1 * rnd(i, 52)) * age));
  return { at, turn: rnd(i, 53) * 360 + age * 21 * (rnd(i, 54) - 0.5), long: 1.2 + 3.2 * rnd(i, 55) ** 2, isDown: high > FLOOR };
});
