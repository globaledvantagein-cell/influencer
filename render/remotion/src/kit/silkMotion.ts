import { CELL, GRID, shapeOf } from "./objectShape";

/**
 * A silk cloth over the object, and how it is pulled off with a cord. Real cloth: a net of points with weight, threads
 * that keep their length, hardly any stiffness, air that pushes against every patch, and the object itself as a body the
 * cloth lies on and slides over. The object has the shape of its own drawing, made into a rounded solid.
 * Nothing says where a fold is or which part lets go last: the weight, the outline of the object and the pull decide.
 * Units: artboard units (100 = 1 m, a statue of 1.9 m), frames. x to the right, y down, z towards the eye.
 */
export const COLS = 38;
export const ROWS = 33; // from the hem behind the object to the hem in front of it
export const FRAMES = 132;
export const PULL = 26; // the cord gets tight
const STEP = 9.6; // between two points
export const FLOOR = 190;
const G = (9.81 * 100) / 900;
const PARTS = 5; // steps per frame
const DT = 1 / PARTS;
const SILK = 0.07; // kg per m², 16 momme
const AIR = (0.5 * 1.2 * 1.15) / (SILK + 0.03) / 100; // push of the air per (units / frame)²; a little air moves along
const GRIP = 0.22; // silk sliding on a smooth thing
const HOLD = 0.9; // and as long as it lies still
const DEEP = 27; // half the thickness of the object
export const at = (c: number, r: number) => (r * (COLS + 1) + c) * 3;
const POINTS = (COLS + 1) * (ROWS + 1);
/** The points tied to the cord: a hand's width of the right hem, gathered. */
const HELD = [14, 15, 16, 17].map((r) => at(COLS, r));

/** Where the end of the cord is; it speeds up evenly and leaves the picture on the right, a little upwards. */
export const cordAt = (t: number, from: readonly number[]) => {
  const s = Math.max(0, t - PULL);
  const way = 0.115 * s * s + 1.1 * Math.min(s, 6) * Math.min(1, s / 6);
  return [from[0] + way, from[1] - 0.3 * way - 14 * (1 - Math.exp(-way / 40)), from[2] * Math.exp(-way / 60) + 14 * (1 - Math.exp(-way / 60))] as const;
};

/** How deep inside the outline every cell lies, in units: the object is thick in the middle and round at its edge. */
const solidOf = (name: string) => {
  const { top } = shapeOf(name);
  const inside = new Float64Array((GRID + 2) * (GRID + 2)).fill(0);
  const w = GRID + 2;
  // under the highest point of a column everything counts as object: a cloth cannot fall into it from above
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (y * CELL >= top[x]) inside[(y + 1) * w + x + 1] = 1e3;
  const near = (i: number, j: number, far: number) => { if (inside[i] > inside[j] + far) inside[i] = inside[j] + far; };
  const [side, skew] = [CELL, CELL * Math.SQRT2];
  for (let y = 1; y <= GRID; y++) for (let x = 1; x <= GRID; x++) { const i = y * w + x; near(i, i - 1, side); near(i, i - w, side); near(i, i - w - 1, skew); near(i, i - w + 1, skew); }
  for (let y = GRID; y >= 1; y--) for (let x = GRID; x >= 1; x--) { const i = y * w + x; if (y < GRID) near(i, i + w, side); near(i, i + 1, side); if (y < GRID) { near(i, i + w + 1, skew); near(i, i + w - 1, skew); } }
  return (x: number, y: number) => {
    const gx = x / CELL + 0.5;
    const gy = Math.min(GRID, y / CELL + 0.5);
    if (gx <= 0 || gy <= 0 || gx >= GRID + 1) return 0;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    const kx = gx - ix, ky = gy - iy;
    const i = iy * w + ix;
    const j = Math.min(iy + 1, GRID) * w + ix;
    return (inside[i] * (1 - kx) + inside[i + 1] * kx) * (1 - ky) + (inside[j] * (1 - kx) + inside[j + 1] * kx) * ky;
  };
};

/** One round over all threads: each one pulls its two ends back to its length (Jakobsen's way, without a root). */
const keepThreads = (p: Float64Array, free: Float64Array, pair: Int32Array, rule: Float64Array) => {
  for (let l = 0; l < pair.length; l += 2) {
    const a = pair[l], b = pair[l + 1];
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
    const long = rule[l];
    let k = (long / (dx * dx + dy * dy + dz * dz + long) - 0.5) * rule[l + 1];
    if (k > 0) k *= 0.45; // threads hold when pulled; pushed together they just buckle
    const ka = k * free[a], kb = k * free[b];
    p[a] -= dx * ka; p[a + 1] -= dy * ka; p[a + 2] -= dz * ka;
    p[b] += dx * kb; p[b + 1] += dy * kb; p[b + 2] += dz * kb;
  }
};

const compute = (name: string) => {
  const n = POINTS * 3;
  const p = new Float64Array(n);
  const old = new Float64Array(n);
  const push = new Float64Array(n);
  const deep = solidOf(name);
  const thick = (e: number) => { const k = Math.min(1, e / 24); return DEEP * Math.sqrt(k * (2 - k)); };
  const highest = Math.min(...shapeOf(name).top);
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
    const i = at(c, r);
    p[i] = old[i] = 100 + (c - COLS / 2) * STEP;
    p[i + 1] = old[i + 1] = highest - 14 - 3 * Math.sin(c * 0.7 + r * 0.45);
    p[i + 2] = old[i + 2] = (r - ROWS * 0.34) * STEP;
  }
  const ends: number[] = [];
  const rules: number[] = [];
  const link = (a: number, b: number, long: number, stiff: number) => { ends.push(a, b); rules.push(long * long, stiff); };
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
    if (c < COLS) link(at(c, r), at(c + 1, r), STEP, 1);
    if (r < ROWS) link(at(c, r), at(c, r + 1), STEP, 1);
    if (c < COLS && r < ROWS) { link(at(c, r), at(c + 1, r + 1), STEP * Math.SQRT2, 0.16); link(at(c + 1, r), at(c, r + 1), STEP * Math.SQRT2, 0.16); }
    if (c < COLS - 1) link(at(c, r), at(c + 2, r), STEP * 2, 0.035);
    if (r < ROWS - 1) link(at(c, r), at(c, r + 2), STEP * 2, 0.035);
  }
  const [pair, rule] = [Int32Array.from(ends), Float64Array.from(rules)];
  const free = new Float64Array(n).fill(1); // 0 = tied to the cord
  let tied: number[][] | null = null;
  let knot = [0, 0, 0];

  const patch = (a: number, b: number, c: number) => {
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-9;
    nx /= long; ny /= long; nz /= long;
    const own = -PARTS / 3;
    const hit = (p[a] - old[a] + p[b] - old[b] + p[c] - old[c]) * own * nx + (p[a + 1] - old[a + 1] + p[b + 1] - old[b + 1] + p[c + 1] - old[c + 1]) * own * ny + (p[a + 2] - old[a + 2] + p[b + 2] - old[b + 2] + p[c + 2] - old[c + 2]) * own * nz;
    const f = (AIR * hit * Math.abs(hit)) / 6;
    nx *= f; ny *= f; nz *= f;
    push[a] += nx; push[a + 1] += ny; push[a + 2] += nz;
    push[b] += nx; push[b + 1] += ny; push[b + 2] += nz;
    push[c] += nx; push[c + 1] += ny; push[c + 2] += nz;
  };
  const touch = (grip: number) => {
    for (let i = 0; i < n; i += 3) {
      if (!free[i]) continue;
      if (p[i + 1] > FLOOR) {
        p[i + 1] = FLOOR;
        old[i] += (p[i] - old[i]) * Math.min(1, 1.4 * grip); old[i + 2] += (p[i + 2] - old[i + 2]) * Math.min(1, 1.4 * grip);
      }
      const e = deep(p[i], p[i + 1]);
      if (e <= 0) continue;
      const half = thick(e);
      const z = p[i + 2];
      if (Math.abs(z) >= half) continue;
      // the shortest way out: to the front or back, or over the edge
      const outZ = half - Math.abs(z);
      const k = Math.abs(z) / DEEP;
      const outE = e - 24 * (1 - Math.sqrt(Math.max(0, 1 - k * k)));
      const gx = deep(p[i] + 2, p[i + 1]) - deep(p[i] - 2, p[i + 1]);
      const gy = deep(p[i], p[i + 1] + 2) - deep(p[i], p[i + 1] - 2);
      const g = Math.hypot(gx, gy);
      let nx = 0, ny = 0, nz = z < 0 ? -1 : 1, out = outZ;
      if (g > 0.5 && outE < outZ) { nx = -gx / g; ny = -gy / g; nz = 0; out = outE; }
      p[i] += nx * out; p[i + 1] += ny * out; p[i + 2] += nz * out;
      // friction: up to GRIP times the push out, against the slide
      const vx = p[i] - old[i], vy = p[i + 1] - old[i + 1], vz = p[i + 2] - old[i + 2];
      const vn = vx * nx + vy * ny + vz * nz;
      const sx = vx - vn * nx, sy = vy - vn * ny, sz = vz - vn * nz;
      const slide = Math.sqrt(sx * sx + sy * sy + sz * sz);
      const slow = slide > 1e-9 ? Math.min(1, (grip * out) / slide + 0.02 * grip) : 0;
      old[i] += sx * slow + vn * nx; old[i + 1] += sy * slow + vn * ny; old[i + 2] += sz * slow + vn * nz;
    }
  };

  const out: Float32Array[] = [];
  const WARM = 64; // it is dropped on the object and comes to rest before the story starts
  for (let f = -WARM; f < FRAMES; f++) {
    if (f >= 0) out.push(Float32Array.from(p));
    for (let part = 0; part < PARTS; part++) {
      const t = f + part * DT;
      push.fill(0);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { patch(at(c, r), at(c + 1, r), at(c, r + 1)); patch(at(c + 1, r), at(c + 1, r + 1), at(c, r + 1)); }
      const calm = f < -22 ? 0.99 : f < 0 ? 0.92 : f < PULL ? 0.98 : 0.9985;
      const air = f < 0 ? 0.06 : 1; // dropped as if in thin air, so that it comes to rest quickly
      // a breath of air moves the front while nothing happens yet
      const breath = 0.035 * Math.sin(t / 8);
      for (let i = 0; i < n; i += 3) {
        if (!free[i]) continue;
        for (let q = 0; q < 3; q++) {
          const a = Math.max(-9, Math.min(9, push[i + q] * air)) + (q === 1 ? G : q === 2 && p[i + 2] > 0 ? breath : 0);
          const v = (p[i + q] - old[i + q]) * calm + a * DT * DT;
          old[i + q] = p[i + q];
          p[i + q] += v;
        }
      }
      if (t >= PULL - 6) {
        if (!tied) { tied = HELD.map((i) => [p[i], p[i + 1], p[i + 2]]); knot = [0, 1, 2].map((q) => tied!.reduce((s, v) => s + v[q], 0) / HELD.length); for (const i of HELD) free[i] = 0; }
        // the cord first gathers the hem, then takes it along
        const gather = Math.min(1, (t + DT - PULL + 6) / 7);
        const [x, y, z] = cordAt(t + DT, knot);
        HELD.forEach((i, k) => { const s = 1 - 0.86 * gather; for (let q = 0; q < 3; q++) { old[i + q] = p[i + q]; p[i + q] = [x, y, z][q] + (tied![k][q] - knot[q]) * s; } });
      }
      for (let round = 0; round < 5; round++) {
        keepThreads(p, free, pair, rule);
        if (round % 2 === 0) touch(f > -24 && f < PULL ? HOLD : GRIP);
      }
    }
  }
  return { at: out, knot };
};
const runs: Record<string, ReturnType<typeof compute>> = {};
/** All points of the cloth for every frame, computed once per object. */
export const silkOf = (name: string) => (runs[name] ??= compute(name));

/* ------------------------------------------------------------------ from points to a drawing */
const FINE = 2; // every patch is drawn as FINE × FINE smaller ones on a smooth surface through the points
const LAYERS = 10; // from the farthest folds to the nearest
const BEHIND = 12; // from this depth on the object hides the cloth
export const COVERED = 52; // up to this frame nothing of the object may show, so all of the cloth is in front of it
const WIDE = 512; // spots side by side
const SPOT = 4.5; // how finely it is looked up which fold hides which line
export const TILT = 0.2; // the eye is a little above: what is nearer lies lower in the picture
/** From which brightness on each lighter tone begins. */
export const LIGHTS = [0.3, 0.44, 0.57, 0.69, 0.8, 0.9];
const LIGHT = [-0.42, -0.66, 0.62];

/** Weights of the four points around, for a smooth curve through all points (Catmull-Rom). */
const curve = (k: number) => [-0.5 * k + k * k - 0.5 * k ** 3, 1 - 2.5 * k * k + 1.5 * k ** 3, 0.5 * k + 2 * k * k - 1.5 * k ** 3, -0.5 * k * k + 0.5 * k ** 3];
const WEIGHTS = Array.from({ length: FINE }, (_, i) => curve(i / FINE));
const refine = (p: ArrayLike<number>) => {
  const [w, h] = [COLS * FINE + 1, ROWS * FINE + 1];
  const wide = new Float64Array(w * (ROWS + 1) * 3);
  const out = new Float64Array(w * h * 3);
  for (let r = 0; r <= ROWS; r++) for (let x = 0; x < w; x++) {
    const c = Math.floor(x / FINE);
    const k = WEIGHTS[x % FINE];
    for (let q = 0; q < 3; q++) {
      let v = 0;
      for (let j = 0; j < 4; j++) v += k[j] * p[at(Math.min(COLS, Math.max(0, c + j - 1)), r) + q];
      wide[(r * w + x) * 3 + q] = v;
    }
  }
  for (let y = 0; y < h; y++) {
    const r = Math.floor(y / FINE);
    const k = WEIGHTS[y % FINE];
    for (let x = 0; x < w; x++) for (let q = 0; q < 3; q++) {
      let v = 0;
      for (let j = 0; j < 4; j++) v += k[j] * wide[(Math.min(ROWS, Math.max(0, r + j - 1)) * w + x) * 3 + q];
      out[(y * w + x) * 3 + q] = v;
    }
  }
  return { out, w, h };
};

/** `tones` in tenths of a unit. */
export type SilkLayer = { tones: string[]; woven: [string, string] };
/** One half of the cloth: what hangs behind the object, or what lies in front of it. */
export type SilkHalf = { layers: SilkLayer[]; edge: string; hem: string; fringe: string };
/**
 * The cloth of one frame, each half as layers from back to front. In each layer tone 0 fills everything and every next
 * tone only what is brighter: satin shines where it faces the light. `woven` = the gold pattern, dull and shining
 * threads apart. `edge` = where the surface turns away from the eye, and the rim, as far as no nearer fold hides them.
 */
export const silkHalves = (p: ArrayLike<number>, isCovered: boolean): { back: SilkHalf; front: SilkHalf } => {
  const { out: v, w, h } = refine(p);
  const behind = isCovered ? 1e4 : BEHIND;
  const n = w * h;
  const normal = new Float64Array(n * 3);
  const X = new Float64Array(n), Y = new Float64Array(n), far = new Float64Array(n);
  for (let i = 0; i < n; i++) { X[i] = v[i * 3]; Y[i] = v[i * 3 + 1] + TILT * v[i * 3 + 2]; far[i] = v[i * 3 + 2] - TILT * v[i * 3 + 1]; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const l = (x > 0 ? i - 1 : i) * 3, r = (x < w - 1 ? i + 1 : i) * 3, a = (y > 0 ? i - w : i) * 3, b = (y < h - 1 ? i + w : i) * 3;
    const ux = v[r] - v[l], uy = v[r + 1] - v[l + 1], uz = v[r + 2] - v[l + 2];
    const wx = v[b] - v[a], wy = v[b + 1] - v[a + 1], wz = v[b + 2] - v[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-9;
    normal[i * 3] = nx / long; normal[i * 3 + 1] = ny / long; normal[i * 3 + 2] = nz / long;
  }
  const shine = new Float64Array(n);
  const faces = new Float64Array(n); // towards the eye or away from it
  for (let i = 0; i < n; i++) {
    let nx = normal[i * 3], ny = normal[i * 3 + 1], nz = normal[i * 3 + 2];
    faces[i] = nz - TILT * ny;
    if (faces[i] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const lit = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
    // halfway between the light and the eye the threads mirror
    const half = Math.max(0, (nx * LIGHT[0] + ny * (LIGHT[1] - 0.2) + nz * (LIGHT[2] + 0.98)) / 1.86);
    shine[i] = (0.1 + 0.55 * lit + 0.42 * half ** 14) * (faces[i] < 0 ? 0.62 : 1);
  }
  let [nearest, farthest] = [-1e9, 1e9];
  for (let i = 0; i < n; i++) { if (far[i] > nearest) nearest = far[i]; if (far[i] < farthest) farthest = far[i]; }
  // the nearest cloth over every spot of the picture
  const nearestAt = new Float32Array(WIDE * 256).fill(-1e9);
  const spot = (x: number, y: number) => Math.min(255, Math.max(0, Math.round(y / SPOT) + 128)) * WIDE + Math.min(WIDE - 1, Math.max(0, Math.round(x / SPOT) + 64));
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const i = y * w + x;
    const deep = (far[i] + far[i + w + 1]) / 2;
    const corner = spot(X[i], Y[i]);
    const middle = spot((X[i] + X[i + w + 1]) / 2, (Y[i] + Y[i + w + 1]) / 2);
    if (deep > nearestAt[corner]) nearestAt[corner] = deep;
    if (deep > nearestAt[middle]) nearestAt[middle] = deep;
  }
  const isHidden = (i: number) => nearestAt[spot(X[i], Y[i])] > far[i] + 14;
  const halves: SilkHalf[] = [0, 1].map(() => ({ layers: Array.from({ length: LAYERS }, () => ({ tones: ["", ...LIGHTS.map(() => "")], woven: ["", ""] })), edge: "", hem: "", fringe: "" }));
  const layers = halves.flatMap((q) => q.layers);
  const halfOf = (i: number) => halves[v[i * 3 + 2] < -behind ? 0 : 1];
  const layerOf = (i: number) => {
    const k = Math.min(LAYERS - 1, Math.floor((((far[i] + far[i + 1] + far[i + w] + far[i + w + 1]) / 4 - farthest) / (nearest - farthest + 1e-6)) * LAYERS));
    return v[i * 3 + 2] + v[(i + w + 1) * 3 + 2] < -2 * behind ? k : k + LAYERS;
  };
  // tones are written in tenths of a unit, step by step: a third of the text, which the browser has to read every frame
  const [gx, gy] = [Int32Array.from(X, (q) => Math.round(q * 10)), Int32Array.from(Y, (q) => Math.round(q * 10))];
  const ring10 = (spots: number[]) => {
    const n = spots.length;
    let area = 0;
    for (let q = 0; q < n; q += 2) area += spots[q] * spots[(q + 3) % n] - spots[(q + 2) % n] * spots[q + 1];
    // all pieces run round the same way: a front and a back lying on each other would cut a hole into the path
    const by = area < 0 ? -2 : 2;
    let i = by > 0 ? 0 : n - 2;
    let d = `M${spots[i]} ${spots[i + 1]}l`;
    for (let q = 2; q < n; q += 2, i += by) d += `${q > 2 ? " " : ""}${spots[i + by] - spots[i]} ${spots[i + by + 1] - spots[i + 1]}`;
    return `${d}z`;
  };
  const point = (i: number) => `${X[i].toFixed(1)} ${Y[i].toFixed(1)}`;
  const cut = (a: number, b: number, s: number) => { const k = (s - shine[a]) / (shine[b] - shine[a]); return [Math.round((X[a] + (X[b] - X[a]) * k) * 10), Math.round((Y[a] + (Y[b] - Y[a]) * k) * 10)]; };
  for (let y = 0; y < h - 1; y++) {
    const own = new Int16Array(w - 1);
    for (let x = 0; x < w - 1; x++) own[x] = layerOf(y * w + x);
    for (let tone = 0; tone <= LIGHTS.length; tone++) {
      const s = tone ? LIGHTS[tone - 1] : -1;
      let from = -1;
      // neighbours that are bright all over become one strip
      const close = (to: number) => {
        if (from < 0) return;
        const spots: number[] = [];
        for (let x = from; x <= to; x++) spots.push(gx[y * w + x], gy[y * w + x]);
        for (let x = to; x >= from; x--) spots.push(gx[(y + 1) * w + x], gy[(y + 1) * w + x]);
        layers[own[from]].tones[tone] += ring10(spots);
        from = -1;
      };
      for (let x = 0; x < w - 1; x++) {
        const i = y * w + x;
        if (from >= 0 && (own[x] !== own[from] || faces[i] >= 0 !== faces[y * w + from] >= 0)) close(x);
        const bright = (shine[i] >= s ? 1 : 0) + (shine[i + 1] >= s ? 1 : 0) + (shine[i + w + 1] >= s ? 1 : 0) + (shine[i + w] >= s ? 1 : 0);
        if (bright === 4) { if (from < 0) from = x; continue; }
        close(x);
        if (!bright) continue;
        const ring = [i, i + 1, i + w + 1, i + w];
        const corners: number[] = [];
        for (let q = 0; q < 4; q++) {
          const [a, b] = [ring[q], ring[(q + 1) % 4]];
          if (shine[a] >= s) corners.push(gx[a], gy[a]);
          if (shine[a] >= s !== shine[b] >= s) corners.push(...cut(a, b, s));
        }
        layers[own[x]].tones[tone] += ring10(corners);
      }
      close(w - 1);
    }
    // the line where the surface turns away from the eye runs through a patch as one straight piece
    for (let x = 0; x < w - 1; x++) {
      const ring = [y * w + x, y * w + x + 1, (y + 1) * w + x + 1, (y + 1) * w + x];
      const ends: string[] = [];
      for (let q = 0; q < 4; q++) {
        const [a, b] = [ring[q], ring[(q + 1) % 4]];
        if (faces[a] >= 0 === faces[b] >= 0) continue;
        const k = faces[a] / (faces[a] - faces[b]);
        ends.push(`${(X[a] + (X[b] - X[a]) * k).toFixed(1)} ${(Y[a] + (Y[b] - Y[a]) * k).toFixed(1)}`);
      }
      if (ends.length === 2 && !isHidden(ring[0])) halfOf(ring[0]).edge += `M${ends.join("L")}`;
    }
  }
  const rim = (a: number, b: number, inA: number, inB: number) => {
    if (isHidden(a)) return;
    const half = halfOf(a);
    half.edge += `M${point(a)}L${point(b)}`;
    // a gold thread runs along the hem, a finger's width inside
    const inner = (i: number, j: number) => `${(X[i] + (X[j] - X[i]) * 0.75).toFixed(1)} ${(Y[i] + (Y[j] - Y[i]) * 0.75).toFixed(1)}`;
    half.hem += `M${inner(a, inA)}L${inner(b, inB)}`;
    // threads hang from the rim, away from the cloth and a little down
    for (const k of [0, 0.5]) {
      const [x, y] = [X[a] + (X[b] - X[a]) * k, Y[a] + (Y[b] - Y[a]) * k];
      const [ix, iy] = [x - X[inA], y - Y[inA]];
      const long = 4.6 / (Math.hypot(ix, iy) + 1.5);
      half.fringe += `M${x.toFixed(1)} ${y.toFixed(1)}l${(ix * long).toFixed(1)} ${(iy * long + 1.6).toFixed(1)}`;
    }
  };
  for (let x = 0; x < w - 1; x++) { rim(x, x + 1, x + w, x + 1 + w); const i = (h - 1) * w + x; rim(i, i + 1, i - w, i + 1 - w); }
  for (let y = 0; y < h - 1; y++) { const i = y * w; rim(i, i + w, i + 1, i + w + 1); rim(i + w - 1, i + 2 * w - 1, i + w - 2, i + 2 * w - 2); }
  // a small lozenge every few threads, every second row shifted; it bends and narrows with the cloth
  for (let y = 5, row = 0; y < h - 4; y += 7, row++) for (let x = row % 2 ? 10 : 5; x < w - 4; x += 10) {
    const i = y * w + x;
    if (faces[i] < 0.12) continue;
    layers[layerOf(i)].woven[shine[i] > 0.56 ? 1 : 0] += `M${point(i - w)}L${point(i + 1)}L${point(i + w)}L${point(i - 1)}Z`;
  }
  for (const half of halves) half.layers = half.layers.filter((l) => l.tones[0]);
  return { back: halves[0], front: halves[1] };
};
