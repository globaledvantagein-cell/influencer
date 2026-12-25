import { random } from "remotion";
import { range } from "../vfxTools";
import { hullOf, type P2 } from "./pack24Page";

/**
 * A stone sign that breaks. Stone fails in this order: fine cracks start at the weak spots, run on and fork, join, and only then
 * everything gives way at once.
 * - The sign is a band of stone along a line. It is cut into the cells round scattered points (Voronoi), with rough edges, so the
 *   pieces fit together without a gap before they fall.
 * - Pieces are rigid bodies: gravity, contacts found by separating axes, impulses with friction (0.62, sandstone on sandstone) and
 *   hardly any bounce. They fall in three planes behind each other, so the heap has depth. One state per tick is kept.
 * - Dust: what the blows throw up runs outwards along the ground, swells, slows down in the air and sinks.
 */
export type Path = { spots: P2[]; half: (share: number) => number };
export type Piece = { shape: P2[]; sides: readonly (readonly [number, number])[]; x: number; y: number; lane: number; tumble: P2; size: number; tint: number };
export type Collapse = { pieces: Piece[]; cracks: { spots: P2[]; from: number }[]; run: Float32Array[]; rest: number };

/* ------------------------------------------------ the shapes */
/** A soft line through a few points (centripetal enough for our gentle bends), evenly stepped. */
const smoothLine = (knots: readonly P2[], step: number): P2[] => {
  const fine: P2[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, e] = [knots[Math.max(0, i - 1)], knots[i], knots[i + 1], knots[Math.min(knots.length - 1, i + 2)]];
    for (let j = 0; j < 24; j++) {
      const u = j / 24;
      const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u * u * u);
      fine.push([at(0), at(1)]);
    }
  }
  fine.push(knots[knots.length - 1]);
  const out: P2[] = [fine[0]];
  let left = step;
  for (let i = 1; i < fine.length; i++) {
    let [p, q] = [fine[i - 1], fine[i]];
    let long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    while (long >= left && long > 0) { p = [p[0] + ((q[0] - p[0]) * left) / long, p[1] + ((q[1] - p[1]) * left) / long]; out.push(p); long = Math.hypot(q[0] - p[0], q[1] - p[1]); left = step; }
    left -= long;
    q = fine[i];
  }
  return out;
};
/** Half of the paragraph sign, 200 high and round (0, 0); the other half is the same turned by 180 degrees. */
const HOOK: P2[] = [[31, -60], [29, -77], [14, -89], [-6, -90], [-26, -80], [-33, -62], [-24, -44], [-4, -29], [17, -14], [31, 4], [30, 24], [15, 38]];
const signHalf = (share: number) => (share < 0.05 ? 13.2 : 11.6 - 2.6 * Math.max(0, share - 0.8) * 5);
export const SIGN: Path[] = [HOOK, HOOK.map(([x, y]): P2 => [-x, -y])].map((k) => ({ spots: smoothLine(k, 3), half: signHalf }));
export const SIGN_FOOT = 101.6;
/** A ring of stone that stands on the ground behind the object; `r` = its middle line. */
export const ringOf = (r: number, half: number, from = -0.36, to = 1.36): Path[] => [{ spots: range(Math.round(r * 1.8) + 1).map((i): P2 => { const a = Math.PI * (1 + from + ((to - from) * i) / Math.round(r * 1.8)); return [r * Math.cos(a), r * Math.sin(a)]; }), half: () => half }];

const normalAt = (spots: readonly P2[], i: number): P2 => { const [a, b] = [spots[Math.max(0, i - 1)], spots[Math.min(spots.length - 1, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
/** From the way along the band (steps) and the share of its width to the place. */
const placeOn = ({ spots, half }: Path, s: number, w: number): P2 => {
  const at = Math.min(spots.length - 1.0001, Math.max(0, s));
  const [i, k] = [Math.floor(at), at % 1];
  const [p, q, n, m] = [spots[i], spots[i + 1], normalAt(spots, i), normalAt(spots, i + 1)];
  const h = half(at / (spots.length - 1)) * w;
  return [p[0] + (q[0] - p[0]) * k + (n[0] + (m[0] - n[0]) * k) * h, p[1] + (q[1] - p[1]) * k + (n[1] + (m[1] - n[1]) * k) * h];
};
export const outlineOf = (path: Path): P2[] => { const n = path.spots.length - 1; return [...range(n + 1).map((i) => placeOn(path, i, 1)), ...range(n + 1).map((i) => placeOn(path, n - i, -1))]; };

/* ------------------------------------------------ the cracks */
const cut = (poly: P2[], a: P2, b: P2): P2[] => { // keeps what is nearer to a than to b
  const [mx, my, nx, ny] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0] - a[0], b[1] - a[1]];
  const side = (q: P2) => (q[0] - mx) * nx + (q[1] - my) * ny;
  const out: P2[] = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; const [u, v] = [side(p), side(q)]; if (u <= 0) out.push(p); if (u * v < 0) { const k = u / (u - v); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
  return out;
};
const areaOf = (p: readonly P2[]) => p.reduce((sum, a, i) => { const b = p[(i + 1) % p.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const middleOf = (p: readonly P2[]): P2 => { let [x, y, s] = [0, 0, 0]; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; const c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; s += c; }); return [x / (3 * s), y / (3 * s)]; };

const breakUp = (paths: readonly Path[], chunk: number, seed: string) => {
  const pieces: Piece[] = [];
  const cracks: { spots: P2[]; from: number }[] = [];
  paths.forEach((path, n) => {
    const [step, long] = [Math.hypot(path.spots[1][0] - path.spots[0][0], path.spots[1][1] - path.spots[0][1]), path.spots.length - 1];
    const wide = path.half(0.5);
    const count = Math.round((long * step) / chunk);
    // scattered along the band, left and right of its middle in turn
    const seeds = range(count).map((i): P2 => [((i + 0.5 + 0.62 * (random(`${seed}${n}s${i}`) - 0.5)) / count) * long * step, (i % 2 ? 1 : -1) * wide * (0.12 + 0.62 * random(`${seed}${n}w${i}`))]);
    const done = new Set<string>();
    seeds.forEach((a, i) => {
      let cell: P2[] = [[0, -wide], [long * step, -wide], [long * step, wide], [0, wide]];
      seeds.forEach((b, j) => { if (j !== i && cell.length) cell = cut(cell, a, b); });
      const rough = ([s, w]: P2): P2 => { // both neighbours get the same roughness; the outer faces stay smooth
        const edge = Math.min(1, (wide - Math.abs(w)) / 3) * Math.min(1, s / 3, (long * step - s) / 3);
        const key = `${seed}${n}|${s.toFixed(1)}|${w.toFixed(1)}`;
        return placeOn(path, (s + edge * 4.4 * (random(key) - 0.5)) / step, (w + edge * 4.4 * (random(`${key}w`) - 0.5)) / wide);
      };
      const shape: P2[] = [];
      const sides: [number, number][] = [];
      cell.forEach((p, k) => {
        const q = cell[(k + 1) % cell.length];
        const parts = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4.6));
        const isOuter = Math.abs(p[1] - q[1]) < 1e-6 && Math.abs(Math.abs(p[1]) - wide) < 1e-6;
        // always from the same end, so that both sides of a crack are cut at the same places
        const isTurned = p[0] > q[0] || (p[0] === q[0] && p[1] > q[1]);
        const [from, to] = isTurned ? [q, p] : [p, q];
        const spots = range(parts + 1).map((j) => rough([from[0] + ((to[0] - from[0]) * j) / parts, from[1] + ((to[1] - from[1]) * j) / parts]));
        const key = `${from.map((v) => v.toFixed(1))}|${to.map((v) => v.toFixed(1))}`;
        if (!isOuter && Math.min(from[0], to[0]) > 0.1 && Math.max(from[0], to[0]) < long * step - 0.1 && !done.has(key)) { done.add(key); cracks.push({ spots: random(`${seed}${n}${key}`) > 0.5 ? spots : [...spots].reverse(), from: random(`${seed}${n}c${key}`) }); }
        sides.push([shape.length, parts]);
        shape.push(...(isTurned ? spots.reverse() : spots).slice(0, -1));
      });
      if (shape.length < 3 || Math.abs(areaOf(shape)) < 14) return;
      const [x, y] = middleOf(shape);
      const id = `${seed}${n}p${i}`;
      pieces.push({ shape: shape.map(([u, v]): P2 => [u - x, v - y]), sides, x, y, lane: Math.floor(random(`${id}l`) * 3) - 1, tumble: [(random(`${id}a`) - 0.5) * 2, (random(`${id}b`) - 0.5) * 2], size: Math.sqrt(Math.abs(areaOf(shape))), tint: random(`${id}t`) });
    });
  });
  return { pieces, cracks };
};

/* ------------------------------------------------ rigid bodies */
type Body = { local: P2[]; x: number; y: number; a: number; vx: number; vy: number; va: number; m: number; i: number; r: number; lane: number; world: P2[] };
const GRAVITY = 0.8; // units per tick squared: the sign is as high as a door
const [FRICTION, PARTS, ROUNDS] = [0.62, 5, 9];
const turnOut = (b: Body) => { const [c, s] = [Math.cos(b.a), Math.sin(b.a)]; b.world = b.local.map(([x, y]) => [b.x + c * x - s * y, b.y + s * x + c * y]); };
/** The side of A that B is least deep behind: [depth (negative = inside), index]. */
const deepest = (a: Body, b: Body): [number, number] => {
  let best: [number, number] = [-Infinity, 0];
  for (let i = 0; i < a.world.length; i++) {
    const [p, q] = [a.world[i], a.world[(i + 1) % a.world.length]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [nx, ny] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    let low = Infinity;
    for (const v of b.world) low = Math.min(low, (v[0] - p[0]) * nx + (v[1] - p[1]) * ny);
    if (low > best[0]) best = [low, i];
    if (low > 0) return best;
  }
  return best;
};
type Touch = { a: Body; b: Body; x: number; y: number; nx: number; ny: number; deep: number; push: number; rub: number };
const touchesOf = (a: Body, b: Body): Touch[] => {
  if (Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r) return [];
  const [u, v] = [deepest(a, b), deepest(b, a)];
  if (u[0] > 0 || v[0] > 0) return [];
  const [one, two, i, isTurned] = u[0] >= v[0] - 0.05 ? [a, b, u[1], false] : [b, a, v[1], true];
  const [p, q] = [one.world[i], one.world[(i + 1) % one.world.length]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const [tx, ty] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  const [nx, ny] = [ty, -tx];
  // the side of the other body that looks at this one, cut to the length of this side
  let [side, least] = [0, Infinity];
  two.world.forEach((c, j) => { const e = two.world[(j + 1) % two.world.length]; const m = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1; const dot = (nx * (e[1] - c[1]) - ny * (e[0] - c[0])) / m; if (dot < least) [side, least] = [j, dot]; });
  let [c, e] = [two.world[side], two.world[(side + 1) % two.world.length]];
  const along = (z: P2) => (z[0] - p[0]) * tx + (z[1] - p[1]) * ty;
  for (const [limit, sign] of [[0, 1], [l, -1]] as const) {
    const [g, h] = [(along(c) - limit) * sign, (along(e) - limit) * sign];
    if (g < 0 && h < 0) return [];
    if (g * h < 0) { const k = g / (g - h); const z: P2 = [c[0] + (e[0] - c[0]) * k, c[1] + (e[1] - c[1]) * k]; if (g < 0) c = z; else e = z; }
  }
  const s = isTurned ? -1 : 1;
  return [c, e].map((z) => ({ z, deep: -((z[0] - p[0]) * nx + (z[1] - p[1]) * ny) })).filter((z) => z.deep > 0).map(({ z, deep }) => ({ a, b, x: z[0], y: z[1], nx: nx * s, ny: ny * s, deep, push: 0, rub: 0 }));
};
const solve = (touches: Touch[]) => {
  for (const c of touches) {
    const { a, b, nx, ny } = c;
    const [ax, ay, bx, by] = [c.x - a.x, c.y - a.y, c.x - b.x, c.y - b.y];
    const speed = (dx: number, dy: number) => (b.vx - b.va * by - a.vx + a.va * ay) * dx + (b.vy + b.va * bx - a.vy - a.va * ax) * dy;
    const give = (dx: number, dy: number) => 1 / (a.m + b.m + a.i * (ax * dy - ay * dx) ** 2 + b.i * (bx * dy - by * dx) ** 2);
    const hit = (j: number, dx: number, dy: number) => { a.vx -= j * dx * a.m; a.vy -= j * dy * a.m; a.va -= j * (ax * dy - ay * dx) * a.i; b.vx += j * dx * b.m; b.vy += j * dy * b.m; b.va += j * (bx * dy - by * dx) * b.i; };
    const old = c.push;
    c.push = Math.max(0, c.push + (-speed(nx, ny) + 0.12 * Math.max(0, c.deep - 0.25) * PARTS * 0.5) * give(nx, ny));
    hit(c.push - old, nx, ny);
    const before = c.rub;
    c.rub = Math.min(FRICTION * c.push, Math.max(-FRICTION * c.push, c.rub - speed(-ny, nx) * give(-ny, nx)));
    hit(c.rub - before, -ny, nx);
  }
};
const still = (points: P2[]): Body => ({ local: [], world: points, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, m: 0, i: 0, r: 1e6, lane: 9 });

type Ask = { chunk: number; seed: string; ground: number; plinth?: { half: number; high: number }; spread: number; ticks?: number };
/** Breaks the shape up and lets it fall: worked out once, kept as x, y, angle of every piece for every tick. */
export const collapseOf = (paths: readonly Path[], { chunk, seed, ground, plinth, spread, ticks = 120 }: Ask): Collapse => {
  const { pieces, cracks } = breakUp(paths, chunk, seed);
  const bodies = pieces.map((p, n): Body => {
    const hull = hullOf(p.shape).map(([x, y]): P2 => [x * 0.94, y * 0.94]);
    const area = Math.max(20, Math.abs(areaOf(hull)));
    const r = Math.max(...hull.map(([x, y]) => Math.hypot(x, y)));
    return { local: hull, world: [], x: p.x, y: p.y, a: 0, vx: Math.sign(p.x) * spread * (0.3 + random(`${seed}vx${n}`)) + 0.6 * (random(`${seed}vy${n}`) - 0.5), vy: -0.5 * spread * random(`${seed}up${n}`), va: 0.05 * (random(`${seed}va${n}`) - 0.5), m: 100 / area, i: 100 / (area * r * r * 0.4), r, lane: p.lane };
  });
  const statics = [still([[-2000, ground], [2000, ground], [2000, ground + 400], [-2000, ground + 400]])];
  if (plinth) statics.push(still([[-plinth.half, ground - plinth.high], [plinth.half, ground - plinth.high], [plinth.half, ground + 50], [-plinth.half, ground + 50]]));
  const keep = () => { const out = new Float32Array(bodies.length * 3); bodies.forEach((b, i) => out.set([b.x, b.y, b.a], i * 3)); return out; };
  const run = [keep()];
  for (let t = 0; t < ticks; t++) {
    for (let k = 0; k < PARTS; k++) {
      for (const b of bodies) { b.vy += GRAVITY / PARTS; turnOut(b); }
      const touches: Touch[] = [];
      bodies.forEach((a, i) => { for (const s of statics) touches.push(...touchesOf(s, a)); for (let j = i + 1; j < bodies.length; j++) if (bodies[j].lane === a.lane) touches.push(...touchesOf(a, bodies[j])); });
      for (let n = 0; n < ROUNDS; n++) solve(touches);
      const calm = t > ticks * 0.55 ? 1 - 0.25 * ((t / ticks - 0.55) / 0.45) : 0.999;
      for (const b of bodies) { b.vx *= calm; b.vy *= calm; b.va *= calm * 0.998; b.x += b.vx / PARTS; b.y += b.vy / PARTS; b.a += b.va / PARTS; }
    }
    run.push(keep());
  }
  return { pieces, cracks, run, rest: ticks };
};
