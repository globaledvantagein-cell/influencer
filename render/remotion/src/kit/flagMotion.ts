/**
 * A flag as real cloth: 21 × 13 points of polyester (110 g/m², 1.5 × 0.9 m), held at the pole. Every little patch feels
 * the air that hits it (pressure = ½ ρ v², along the normal of the patch), gravity pulls, threads keep their length.
 * Nothing tells it to wave: the waves start by themselves and run from the pole to the free end, as on a real flag.
 * The wind comes in three stages: calm (it hangs), a breeze, a gust, and back. 1 m = 84 units, time in frames.
 * The camera runs in slow motion (FILM), and quick flutter is smoothed away. It is computed once, when the first flag is drawn (about half a second).
 */
export const COLS = 20;
export const ROWS = 12;
/** The cloth is computed in real time and filmed in slow motion: so many computed frames per frame of the story. */
const FILM = 0.6;
const REAL = 420;
export const LOOP = REAL / FILM;
const M = 84;
export const SIZE: [number, number] = [1.5 * M, 0.9 * M];
const G = (9.81 * M) / 900;
const PARTS = 8;
const DT = 1 / PARTS;
const DENSITY = 0.11; // kg per m²
const AIR = 1.2;
const at = (c: number, r: number) => (r * (COLS + 1) + c) * 3;

/** Wind in m/s at a computed frame; it swells and drops, never switches. */
const windOf = (f: number) => {
  const c = ((f % REAL) + REAL) % REAL;
  const bump = (from: number, to: number) => { const k = Math.min(1, Math.max(0, (c - from) / (to - from))); return k * k * (3 - 2 * k); };
  return 1.1 + 4.8 * bump(4, 74) + 2.6 * (bump(150, 205) - bump(250, 315)) - 4.8 * bump(320, 400);
};
export const windAt = (t: number) => windOf(t * FILM);

let run: Float32Array[] | null = null;
const compute = () => {
  const n = (COLS + 1) * (ROWS + 1) * 3;
  const p = new Float64Array(n);
  const old = new Float64Array(n);
  const [dx, dy] = [SIZE[0] / COLS, SIZE[1] / ROWS];
  // start as it hangs: gathered at the pole, folds falling down
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
    const i = at(c, r);
    p[i] = c * dx * 0.42; p[i + 1] = r * dy + c * dx * 0.78; p[i + 2] = Math.sin(c * 1.1) * 3.4;
    old[i] = p[i]; old[i + 1] = p[i + 1]; old[i + 2] = p[i + 2];
  }
  // flat lists instead of objects: this runs millions of times
  const ends: number[] = [];
  const rules: number[] = [];
  const link = (a: number, b: number, long: number, stiff: number) => { ends.push(a, b); rules.push(long, stiff); };
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
    if (c < COLS) link(at(c, r), at(c + 1, r), dx, 1);
    if (r < ROWS) link(at(c, r), at(c, r + 1), dy, 1);
    if (c < COLS && r < ROWS) { link(at(c, r), at(c + 1, r + 1), Math.hypot(dx, dy), 0.35); link(at(c + 1, r), at(c, r + 1), Math.hypot(dx, dy), 0.35); }
    if (c < COLS - 1) link(at(c, r), at(c + 2, r), dx * 2, 0.06);
    if (r < ROWS - 1) link(at(c, r), at(c, r + 2), dy * 2, 0.06);
  }
  const [pair, rule] = [Int32Array.from(ends), Float64Array.from(rules)];
  const row = (COLS + 1) * 3;
  const force = new Float64Array(n);
  const strength = (0.5 * AIR * 1.25) / DENSITY / M / 2; // ½ ρ v² over the mass per area; 1 / M turns v² back into units
  const patch = (a: number, b: number, c: number, wx: number, wz: number, wy: number) => {
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-9;
    nx /= long; ny /= long; nz /= long;
    // air against the patch: wind minus the patch's own speed, along its normal
    const own = PARTS / 3;
    const hit = (wx - (p[a] - old[a] + p[b] - old[b] + p[c] - old[c]) * own) * nx
      + (wy - (p[a + 1] - old[a + 1] + p[b + 1] - old[b + 1] + p[c + 1] - old[c + 1]) * own) * ny
      + (wz - (p[a + 2] - old[a + 2] + p[b + 2] - old[b + 2] + p[c + 2] - old[c + 2]) * own) * nz;
    const push = strength * hit * Math.abs(hit);
    force[a] += push * nx; force[a + 1] += push * ny; force[a + 2] += push * nz;
    force[b] += push * nx; force[b + 1] += push * ny; force[b + 2] += push * nz;
    force[c] += push * nx; force[c + 1] += push * ny; force[c + 2] += push * nz;
  };
  const out: Float32Array[] = [];
  const WARM = 60;
  for (let f = -WARM; f <= REAL; f++) {
    if (f >= 0) out.push(Float32Array.from(p));
    for (let k = 0; k < PARTS; k++) {
      const t = f + k * DT;
      const wind = (windOf(Math.max(0, t)) * M) / 30;
      force.fill(0);
      // eddies in the wind: its direction wanders, and a little differently from top to bottom
      for (let r = 0; r < ROWS; r++) {
        const wz = wind * (0.17 * Math.sin(t / 5.3 + r * 0.19) + 0.13 * Math.sin(t / 8.9 + 1.3) + 0.08 * Math.sin(t / 3.1 + r * 0.4));
        const wy = wind * 0.05 * Math.sin(t / 11.7);
        for (let c = 0; c < COLS; c++) { patch(at(c, r), at(c + 1, r), at(c, r + 1), wind, wz, wy); patch(at(c + 1, r), at(c + 1, r + 1), at(c, r + 1), wind, wz, wy); }
      }
      for (let r = 0; r <= ROWS; r++) for (let c = 1; c <= COLS; c++) {
        const i = at(c, r);
        // points at the edge carry less cloth; the force is limited, so a gust cannot tear the threads
        for (let q = 0; q < 3; q++) {
          const a = Math.max(-9, Math.min(9, force[i + q] / 3)) + (q === 1 ? G : 0);
          const v = (p[i + q] - old[i + q]) * 0.9985 + a * DT * DT;
          old[i + q] = p[i + q];
          p[i + q] += v;
        }
      }
      for (let it = 0; it < 6; it++) for (let l = 0, m = 0; l < pair.length; l += 2, m += 2) {
        const a = pair[l], b = pair[l + 1], rest = rule[m], stiff = rule[m + 1];
        const ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], ez = p[b + 2] - p[a + 2];
        const now = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-9;
        // bending links only push: cloth folds easily but not sharply
        if (stiff < 0.1 && now > rest * 0.86) continue;
        const holdA = a % row === 0, holdB = b % row === 0; // the edge at the pole stays
        if (holdA && holdB) continue;
        const s = (stiff * (now - rest)) / now / (holdA || holdB ? 1 : 2);
        if (!holdA) { p[a] += ex * s; p[a + 1] += ey * s; p[a + 2] += ez * s; }
        if (!holdB) { p[b] -= ex * s; p[b + 1] -= ey * s; p[b + 2] -= ez * s; }
      }
    }
  }
  // the end is led back to the beginning while the flag hangs, so the loop closes
  const BLEND = 46;
  for (let i = 0; i < BLEND; i++) {
    const k = (i + 1) / BLEND;
    const s = k * k * (3 - 2 * k);
    const f = REAL - BLEND + 1 + i;
    for (let q = 0; q < n; q++) out[f][q] += (out[0][q] - out[f][q]) * s;
  }
  // quick flutter goes, the slow waves stay; in a ring, so the loop stays closed
  for (let pass = 0; pass < 5; pass++) {
    const was = out.map((p) => Float32Array.from(p));
    for (let f = 0; f <= REAL; f++) { const [a, b] = [was[(f + REAL - 1) % REAL], was[(f + 1) % REAL]]; for (let q = 0; q < n; q++) out[f][q] = (a[q] + 2 * was[f % REAL][q] + b[q]) / 4; }
  }
  return out;
};
/** All points of the cloth at time t: x to the right from the pole, y down from its upper corner, z towards us. */
export const clothAt = (t: number): Float32Array => {
  run ??= compute();
  const c = (((t * FILM) % REAL) + REAL) % REAL;
  const a = Math.floor(c);
  const k = c - a;
  // a curve through four frames: between them the cloth keeps its speed
  const [o, p, q, r] = [-1, 0, 1, 2].map((i) => run![(a + i + REAL) % REAL]);
  return p.map((v, i) => v + 0.5 * k * (q[i] - o[i] + k * (2 * o[i] - 5 * v + 4 * q[i] - r[i] + k * (3 * (v - q[i]) + r[i] - o[i]))));
};
export const nodeAt = (c: number, r: number) => at(c, r);
