import { ramp, range } from "../vfxTools";

/**
 * Dominoes: a ring of equal ones round the object, then a row in which every one is bigger than the last.
 * A domino turns about the lower front edge. The ones behind it lean on it, so the angle of the front one decides all the
 * others (corner on back face):  h sin(a - b) = e cos b - d,  a = the one that pushes, b = the one it leans on,
 * e = distance of their edges, d = thickness. The whole wave has one freedom only and is driven by its weight:
 *   turning force / shared inertia = acceleration of the front one.
 * When it hits the next one they go on together (no bounce), the impulse is shared. A domino can push over one that is up to
 * about half as big again, because its fall sets free far more energy than the push took; here each one is at most 1.45
 * times the last, seven steps make forty millimetres into a bridge.
 * Two waves leave the start and meet at the other side of the ring; their last dominoes send off a ball.
 */
export type Tile = { h: number; d: number; w: number; at: number }; // height, thickness, width, place of the front edge along the way
export type Fall = { angles: number[][]; hits: number[]; end: number }; // angle of every tile per frame, when each one is hit, when the last one lies
const FRICTION = 0.9; // share of the turning force that is left after rubbing
export const fallOf = (tiles: Tile[], g: number, push: number, frames: number): Fall => {
  const all = (n: number, front: number) => {
    const out = tiles.map(() => 0);
    out[n] = front;
    for (let i = n - 1; i >= 0; i--) { const [e, b] = [tiles[i + 1].at - tiles[i].at, out[i + 1]]; out[i] = b + Math.asin(Math.min(1, (e * Math.cos(b) - tiles[i + 1].d) / tiles[i].h)); }
    return out;
  };
  const mass = tiles.map((q) => q.h * q.d * q.w);
  const inertia = tiles.map((q, i) => (mass[i] * (q.h ** 2 + q.d ** 2)) / 3);
  const from = (n: number) => Math.max(0, n - 9); // those far behind hardly move any more
  const height = (n: number, a: number[]) => { let sum = 0; for (let i = from(n); i <= n; i++) sum += mass[i] * g * ((tiles[i].h / 2) * Math.cos(a[i]) + (tiles[i].d / 2) * Math.sin(a[i])); return sum; };
  const small = 1e-4;
  const shared = (n: number, a: number[], b: number[]) => { let sum = 0; for (let i = from(n); i <= n; i++) sum += inertia[i] * ((b[i] - a[i]) / small) ** 2; return sum; };
  let [n, front, speed] = [0, 0, push];
  const parts = 20;
  const run: Fall = { angles: [], hits: [0], end: frames };
  for (let f = 0; f < frames; f++) {
    run.angles.push(all(n, front));
    for (let k = 0; k < parts && f < run.end; k++) {
      const [a, b] = [all(n, front), all(n, front + small)];
      const force = -(height(n, b) - height(n, a)) / small;
      const together = shared(n, a, b);
      speed = Math.max(0.004, speed + ((force * (force > 0 ? FRICTION : 1)) / together) * (1 / parts));
      front += speed / parts;
      const next = tiles[n + 1];
      if (next && front >= Math.asin((next.at - tiles[n].at - next.d) / tiles[n].h)) {
        n++; front = 0;
        speed *= together / (together + inertia[n]);
        run.hits.push(f + (k + 1) / parts);
      } else if (!next && front >= Math.PI / 2) { front = Math.PI / 2; run.end = f + (k + 1) / parts; }
    }
  }
  return run;
};
export const angleAt = (run: Fall, i: number, t: number) => {
  const c = Math.min(run.angles.length - 1.001, Math.max(0, t));
  const a = Math.floor(c);
  // the last one jumps up a little when it hits the ground
  const since = t - run.end;
  const hop = i === run.angles[0].length - 1 && since > 0 ? 0.06 * Math.exp(-since / 5) * Math.abs(Math.sin(since * 0.45)) : 0;
  return run.angles[a][i] + (run.angles[a + 1][i] - run.angles[a][i]) * (c - a) - hop;
};

type V = readonly [number, number, number];
type P = readonly [number, number];
/** A camera that is turned by `yaw` and looks down by `pitch`, but keeps level what runs along x; x right, y up, z towards us. `faces` > 0: a surface with this normal can be seen. */
export const eye = (yaw: number, pitch: number) => {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return { see: ([x, y, z]: V): P => [x * cy + z * sy, z * cy * sp - y * cp], faces: ([x, y, z]: V) => z - (x * sy) / cy + (y * cy * sp) / cp };
};
export type Eye = ReturnType<typeof eye>;
/** The faces of a tile that can be seen. `foot` = middle of its front edge, `way` = direction of the fall (level). `spots` are places on the broad face, both from -0.5 to 0.5. */
export const facesOf = (cam: Eye, tile: Tile, foot: V, way: readonly [number, number], angle: number, spots: P[]) => {
  const f: V = [way[0], 0, way[1]];
  const s: V = [-way[1], 0, way[0]];
  const [c, q] = [Math.cos(angle), Math.sin(angle)];
  const up: V = [f[0] * q, c, f[2] * q];
  const back: V = [-f[0] * c, q, -f[2] * c];
  const at = (a: number, b: number, e: number): P => cam.see([0, 1, 2].map((i) => foot[i] + s[i] * a * tile.w + up[i] * b * tile.h + back[i] * e * tile.d) as unknown as V);
  const minus = (v: V): V => [-v[0], -v[1], -v[2]];
  const isBackSeen = cam.faces(back) > 0;
  const e = isBackSeen ? 1 : 0;
  const side = cam.faces(s) > 0 ? 0.5 : -0.5;
  const isTop = cam.faces(up) > 0;
  const h = isTop ? 1 : 0;
  return {
    broad: [at(-0.5, 0, e), at(0.5, 0, e), at(0.5, 1, e), at(-0.5, 1, e)],
    side: [at(side, 0, 0), at(side, 1, 0), at(side, 1, 1), at(side, 0, 1)],
    top: [at(-0.5, h, 0), at(0.5, h, 0), at(0.5, h, 1), at(-0.5, h, 1)],
    spots: spots.map(([a, b]) => range(8).map((i) => { const r = 0.075; const w = (i / 8) * Math.PI * 2; return at(a + (Math.cos(w) * r * tile.h) / tile.w / 1.6, b + 0.5 + (Math.sin(w) * r) / 1.6, e); })),
    line: [at(-0.38, 0.5, e), at(0.38, 0.5, e)],
    isSideLit: cam.faces(minus(s)) > 0,
    at,
  };
};
/** The marks of a die on the upper or lower half of a tile. */
export const spotsOf = (n: number, half: 1 | -1): P[] => {
  const [a, b, m] = [0.25, 0.14, 0.25 * half];
  const all: Record<number, P[]> = { 0: [], 1: [[0, m]], 2: [[-a, m - b], [a, m + b]], 3: [[-a, m - b], [0, m], [a, m + b]], 4: [[-a, m - b], [a, m - b], [-a, m + b], [a, m + b]], 5: [[-a, m - b], [a, m - b], [0, m], [-a, m + b], [a, m + b]], 6: [[-a, m - b], [a, m - b], [-a, m], [a, m], [-a, m + b], [a, m + b]] };
  return all[Math.min(6, n)];
};

/** The ball that carries the push from the ring to the row: it rolls down a rail (5/7 of the slope's pull), then falls free. */
export const ballOf = (from: P, edge: P, cup: P, g: number) => {
  const long = Math.hypot(edge[0] - from[0], edge[1] - from[1]);
  const pull = (5 / 7) * g * ((edge[1] - from[1]) / long);
  const start = 5.5; // the last domino gives it this speed
  const rail = (-start + Math.sqrt(start * start + 2 * pull * long)) / pull;
  const speed = ((start + pull * rail) * (edge[0] - from[0])) / long;
  const down = ((start + pull * rail) * (edge[1] - from[1])) / long;
  const fall = (-down + Math.sqrt(down * down + 2 * g * (cup[1] - edge[1]))) / g;
  const along = (cup[0] - edge[0]) / fall; // the guard at the end of the rail takes the rest of its speed
  return {
    time: rail + fall,
    at: (s: number): { x: number; y: number; roll: number } => {
      if (s <= 0) return { x: from[0], y: from[1], roll: 0 };
      if (s < rail) { const q = (start * s + (pull * s * s) / 2) / long; return { x: from[0] + (edge[0] - from[0]) * q, y: from[1] + (edge[1] - from[1]) * q, roll: q * long }; }
      const q = Math.min(fall, s - rail);
      const after = Math.max(0, s - rail - fall);
      return { x: edge[0] + Math.min(speed, along) * q + Math.max(0, along - speed) * q, y: edge[1] + down * q + (g * q * q) / 2 - 16 * Math.exp(-after / 6) * Math.abs(Math.sin(after * 0.4)) * (after > 0 ? 1 : 0), roll: long + q * speed };
    },
  };
};
/** The crank under the cup: pressed down by the ball, its other arm pushes the first small domino. */
export const crankAt = (since: number) => (since < 0 ? 0 : 0.5 * ramp(since, 0, 5) ** 1.4 + 0.05 * Math.exp(-since / 8) * Math.sin(since * 0.7));

/** The ring on the object's board: one half of it, the other one is its mirror picture. */
export const START = 24;
export const RING = { x: 100, y: 180, r: 110, plate: 126, pitch: 0.166, count: 16 };
const STEP = 0.183; // radians between two dominoes
export const placeOf = (i: number) => Math.PI - 0.17 - i * STEP;
const RING_TILES: Tile[] = range(RING.count).map((i) => ({ h: 23.5, d: 4.2, w: 12.5, at: i * STEP * RING.r }));
export const RING_TILE = RING_TILES[0];
let ringFall: Fall | undefined;
export const ringRun = () => (ringFall ??= fallOf(RING_TILES, 1.33, 0.2, 90));
export const ringAngle = (i: number, t: number) => angleAt(ringRun(), i, t - START);
/** The ball leaves when the last domino of the ring is half way down. */
export const ballStart = () => { const run = ringRun(); return START + run.hits[RING.count - 1] + 4; };

/** A row in which every domino is bigger than the last one; `high` = height of the biggest. */
export const rowOf = (count: number, first: number, high: number): Tile[] => {
  const grow = (high / first) ** (1 / (count - 1));
  let at = 0;
  return range(count).map((i) => { const h = first * grow ** i; if (i) at += 0.5 * first * grow ** (i - 1) + 0.17 * h; return { h, d: 0.17 * h, w: 0.52 * h, at }; });
};
