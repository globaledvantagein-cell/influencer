/**
 * Rings on water from falling drops. Lengths in cm, time in frames (30 a second), so everything runs at its real speed.
 *  - Water waves of different length run at different speed: w^2 = g k + s k^3 (gravity + surface tension, 72.8 cm^3/s^2
 *    for water). No group of waves is slower than 17.8 cm/s. That is why a ring leaves a calm round pool behind it that
 *    grows with this speed, with the longest waves next to it and the finest ripples outside, running ahead.
 *  - A drop digs a crater with a rim, together no water more or less: e^(-r^2/b^2) (1 - r^2/b^2). The exact answer to that is
 *    h(r, t) = integral of k^3 e^(-k^2 b^2 / 4) J0(k r) cos(w t) e^(-fading) dk. It is worked out once as a table.
 *  - Small waves pass through each other unchanged: the water is simply the sum of all rings.
 */
const GRAVITY = 981;
const TENSION = 72.8;
const CRATER = 0.95;
const FADING = 0.3; // per second at k = 2, more for shorter waves; a puddle calms down faster than clean water
export const LASTS = 118;
export const FAR = 74;
const STEP = 0.25;
const omega = (k: number) => Math.sqrt(GRAVITY * k + TENSION * k ** 3);
/** Bessel function J0 (Abramowitz and Stegun 9.4.1 and 9.4.3). */
const bessel = (x: number) => {
  if (x < 3) { const q = (x / 3) ** 2; return 1 + q * (-2.2499997 + q * (1.2656208 + q * (-0.3163866 + q * (0.0444479 + q * (-0.0039444 + q * 0.00021))))); }
  const q = 3 / x;
  const f = 0.79788456 + q * (-0.00000077 + q * (-0.0055274 + q * (-0.00009512 + q * (0.00137237 + q * (-0.00072805 + q * 0.00013558)))));
  const a = x - 0.78539816 + q * (-0.04166397 + q * (-0.00003954 + q * (0.00262573 + q * (-0.00054125 + q * (-0.00029333 + q * 0.00013558)))));
  return (f * Math.cos(a)) / Math.sqrt(x);
};
let table: Float32Array[] | null = null;
const tableOf = () => {
  if (table) return table;
  const [n, dk] = [230, 0.035];
  const rows = Math.ceil(FAR / STEP) + 2;
  const wave = new Float64Array(rows * n);
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) wave[i * n + j] = bessel((j + 0.5) * dk * i * STEP);
  const share = Float64Array.from({ length: n }, (_, j) => { const k = (j + 0.5) * dk; return (CRATER ** 4 / 8) * k ** 3 * Math.exp((-k * k * CRATER * CRATER) / 4) * dk; });
  table = Array.from({ length: LASTS + 1 }, (_, t) => {
    const time = t / 30;
    const now = share.map((s, j) => { const k = (j + 0.5) * dk; return -s * Math.cos(omega(k) * time) * Math.exp(-FADING * time * (k / 2) ** 1.5); });
    const out = new Float32Array(rows);
    for (let i = 0; i < rows; i++) { let sum = 0; for (let j = 0; j < n; j++) sum += now[j] * wave[i * n + j]; out[i] = sum; }
    return out;
  });
  return table;
};
/** Height of the water `r` cm from where a drop fell, `age` frames later. 1 = as high as the crater was deep. */
export const ringHeight = (r: number, age: number) => {
  if (age < 0 || age >= LASTS || r >= FAR) return 0;
  const all = tableOf();
  const [a, k] = [Math.floor(age), age % 1];
  const at = r / STEP;
  const i = Math.floor(at);
  const f = at - i;
  const of = (row: Float32Array) => row[i] + (row[i + 1] - row[i]) * f;
  return (of(all[a]) * (1 - k) + (k > 0 ? of(all[a + 1]) * k : 0)) * Math.min(1, (LASTS - age) / 24);
};

/** Drops fall for ever in the same order: when (frames), where (parts of the water: across, from the back to the front), how big. */
export const ROUND = 156;
const DROPS = [[16, 0.34, 0.6, 1], [34, 0.64, 0.36, 0.9], [58, 0.17, 0.34, 0.75], [76, 0.56, 0.72, 1], [100, 0.8, 0.7, 0.85], [118, 0.42, 0.28, 0.8], [140, 0.26, 0.76, 0.95]] as const;
export type Fallen = { id: number; age: number; across: number; deep: number; size: number };
/** All drops that matter now: from 8 frames before they hit until their ring is gone. */
export const dropsAt = (t: number): Fallen[] => {
  const out: Fallen[] = [];
  for (let round = Math.max(0, Math.floor((t - LASTS) / ROUND) - 1); round <= Math.floor(t / ROUND) + 1; round++) {
    DROPS.forEach(([at, across, deep, size], i) => { const age = t - at - round * ROUND; if (age >= -8 && age < LASTS) out.push({ id: round * DROPS.length + i, age, across, deep, size }); });
  }
  return out;
};

/** The outline of everything above `level` in a field of w x h values, as closed lines in grid units (marching squares). */
export const outlinesOf = (field: Float32Array, w: number, h: number, level: number): number[][] => {
  const above = (i: number, j: number) => (i > 0 && j > 0 && i < w - 1 && j < h - 1 ? field[j * w + i] - level : -1e-3);
  // every crossing lies on an edge of the grid: 2 x node = edge to the right, 2 x node + 1 = edge downwards
  const next = new Map<number, number>();
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const [a, b, c, d] = [above(i, j) > 0, above(i + 1, j) > 0, above(i + 1, j + 1) > 0, above(i, j + 1) > 0];
    if (a === b && b === c && c === d) continue;
    const n = j * w + i;
    const [top, right, bottom, left] = [2 * n, 2 * (n + 1) + 1, 2 * (n + w), 2 * n + 1];
    // walk with the high side on the left hand; each side of the cell that goes from low to high is an entrance
    const ends: [number, boolean, boolean][] = [[top, a, b], [right, b, c], [bottom, c, d], [left, d, a]];
    for (let s = 0; s < 4; s++) if (!ends[s][1] && ends[s][2]) {
      let e = (s + 1) % 4;
      while (!(ends[e][1] && !ends[e][2])) e = (e + 1) % 4;
      next.set(ends[s][0], ends[e][0]);
    }
  }
  const point = (edge: number) => {
    const n = edge >> 1;
    const [i, j] = [n % w, Math.floor(n / w)];
    const [i2, j2] = edge & 1 ? [i, j + 1] : [i + 1, j];
    const [p, q] = [above(i, j), above(i2, j2)];
    const k = p / (p - q);
    return [i + (i2 - i) * k, j + (j2 - j) * k];
  };
  const lines: number[][] = [];
  while (next.size) {
    const [first] = next.keys();
    const line: number[] = [];
    for (let at: number | undefined = first; at !== undefined; ) { line.push(...point(at)); const to: number | undefined = next.get(at); next.delete(at); at = to; }
    lines.push(line);
  }
  return lines;
};
