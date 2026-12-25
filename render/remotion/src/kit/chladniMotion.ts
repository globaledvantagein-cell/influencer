/**
 * Chladni's figures: sand on a square plate that is driven in the middle. Units: half a side = 1, frames.
 *  - The plate is an aluminium sheet, 24 cm x 24 cm x 1 mm, free all round. Its tones are the exact ones of thin plate
 *    theory (Rayleigh-Ritz with 11 x 11 Legendre polynomials, Poisson's ratio 0.33): w(x, y) is the sum of
 *    parts x [Pa(x) Pb(y) + Pb(x) Pa(y)], a and b even. Only figures whose middle moves can be driven from there.
 *  - A grain is thrown up where the plate shakes harder than gravity and comes down anywhere near: a random walk with
 *    steps as long as the plate swings there. So it wanders until it reaches a line that stands still, and stays.
 *    A small push down the slope goes with it (grains are hit by a tilted plate).
 */
type Tone = { hz: number; parts: number[] };
const TONES: Tone[] = [
  { hz: 1479, parts: [0, -.001, .009, -.005, -.013, .008, -.002, 0, 0, 0, 0, .056, .247, .467, -.407, .148, -.029, .004, 0, 0, 0, -.064, -.128, .091, -.029, .006, -.001, 0, 0, 0, .061, -.022, .008, -.001, 0, 0, 0, 0, -.003, 0, 0, 0, 0, 0, 0, .001] },
  { hz: 2573, parts: [0, 0, -.005, .002, .015, -.004, -.003, .002, -.001, 0, 0, -.02, -.111, -.32, -.251, .465, -.261, .08, -.017, .002, 0, .036, .086, .059, -.101, .054, -.016, .003, 0, 0, .02, -.056, .037, -.016, .004, -.001, 0, 0, .028, -.008, 0, 0, 0, 0, 0, .007, -.001, .001] },
  { hz: 3107, parts: [0, 0, .005, .005, .017, -.003, -.008, .006, -.002, 0, 0, -.009, -.043, -.067, -.03, .106, -.074, .027, -.007, .001, 0, -.223, -.237, -.194, .397, -.235, .074, -.016, .002, 0, .303, .094, -.229, .13, -.041, .008, -.001, 0, -.09, .078, -.039, .012, -.002, 0, 0, -.016, .006, -.001, 0, 0, 0, -.002] },
  { hz: 4543, parts: [0, 0, -.002, -.001, -.011, -.009, .01, 0, -.003, .002, 0, .004, .022, .047, .057, -.015, -.084, .088, -.043, .013, -.002, .116, .154, .258, -.008, -.351, .319, -.144, .041, -.006, -.2, -.137, .001, .204, -.18, .08, -.022, .003, .073, .018, -.07, .055, -.023, .006, -.001, -.026, .017, -.008, .002, -.001, 0, -.009, .003, -.001] },
];
const TERMS = 11;
export const GRAINS = 3200;
const FIRST = 22; // until then the sand is strewn
const LASTS = 62;
const CHANGE = 9; // the hand on the dial: the old tone dies, the new one comes
export const FRAMES = FIRST + LASTS * TONES.length + 6;
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** Which figure sounds, how loud (0 to 1), and what the generator shows. `isFalling` = from the highest tone down. */
export const toneAt = (t: number, isFalling = false) => {
  const k = Math.min(TONES.length - 1, Math.max(0, Math.floor((t - FIRST) / LASTS)));
  const age = t - FIRST - k * LASTS;
  const of = (i: number) => (isFalling ? TONES.length - 1 - i : i);
  const loud = smooth(age / CHANGE) * (1 - smooth((age - LASTS + 8) / 8));
  const hz = TONES[of(k)].hz;
  const was = k > 0 ? TONES[of(k - 1)].hz : hz * 0.4;
  return { figure: of(k), loud, hz: Math.round(was + (hz - was) * smooth(age / CHANGE)) };
};

/** Swing of the plate on a grid, 0 (still) to 1 (strongest), as a table per figure. */
const GRID = 128;
const tables: Float32Array[] = [];
const tableOf = (figure: number) => {
  if (tables[figure]) return tables[figure];
  // normalised Legendre polynomials of even order at every grid line
  const poly = Array.from({ length: GRID + 1 }, (_, i) => {
    const x = (i / GRID) * 2 - 1;
    const p = [1, x];
    for (let n = 2; n <= 2 * TERMS; n++) p[n] = ((2 * n - 1) * x * p[n - 1] - (n - 1) * p[n - 2]) / n;
    return Array.from({ length: TERMS }, (__, a) => p[2 * a] * Math.sqrt((4 * a + 1) / 2));
  });
  const full = Array.from({ length: TERMS }, () => new Array<number>(TERMS).fill(0));
  let at = 0;
  for (let a = 0; a < TERMS; a++) for (let b = a; b < TERMS; b++, at++) full[a][b] = full[b][a] = TONES[figure].parts[at] ?? 0;
  const out = new Float32Array((GRID + 1) ** 2);
  let sum = 0;
  for (let j = 0; j <= GRID; j++) {
    const row = full.map((line) => line.reduce((s, c, b) => s + c * poly[j][b], 0));
    for (let i = 0; i <= GRID; i++) { const w = row.reduce((s, c, a) => s + c * poly[i][a], 0); out[j * (GRID + 1) + i] = Math.abs(w); sum += w * w; }
  }
  const strong = Math.sqrt(sum / out.length) * 1.7;
  for (let i = 0; i < out.length; i++) out[i] = Math.min(1, out[i] / strong);
  tables[figure] = out;
  return out;
};
export const swingAt = (figure: number, x: number, y: number) => {
  const table = tableOf(figure);
  const [gx, gy] = [Math.min(GRID - 0.001, Math.max(0, ((x + 1) / 2) * GRID)), Math.min(GRID - 0.001, Math.max(0, ((y + 1) / 2) * GRID))];
  const [i, j] = [Math.floor(gx), Math.floor(gy)];
  const [fx, fy] = [gx - i, gy - j];
  const at = j * (GRID + 1) + i;
  return (table[at] * (1 - fx) + table[at + 1] * fx) * (1 - fy) + (table[at + GRID + 1] * (1 - fx) + table[at + GRID + 2] * fx) * fy;
};

const STEP = 0.034; // of half a side per frame where the plate swings most
const SLOPE = 0.0006;
/** Per frame and grain: x, y on the plate and how high it is in the air (0 to 1). */
export type Sand = { at: Float32Array[]; born: Float32Array };
const runs: Partial<Record<"up" | "down", Sand>> = {};
export const sandOf = (isFalling = false): Sand => {
  const key = isFalling ? "down" : "up";
  const done = runs[key];
  if (done) return done;
  let seed = isFalling ? 41 : 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const bell = () => (rnd() + rnd() + rnd() - 1.5) * 1.8; // close enough to a normal spread
  const n = GRAINS;
  const born = new Float32Array(n);
  const rest = new Float32Array(n); // grains lie beside and on each other, so a line has a width
  let was = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { was[i * 3] = rnd() * 1.92 - 0.96; was[i * 3 + 1] = rnd() * 1.92 - 0.96; born[i] = 7 + 12 * rnd(); rest[i] = 0.05 + 0.16 * rnd(); }
  const at = [was];
  for (let t = 1; t < FRAMES; t++) {
    const { figure, loud } = toneAt(t, isFalling);
    const now = was.slice();
    for (let i = 0; i < n && loud > 0; i++) {
      const [x, y] = [was[i * 3], was[i * 3 + 1]];
      const swing = swingAt(figure, x, y) * loud;
      const free = Math.max(0, swing - rest[i]); // below that the plate shakes less than gravity: the grain lies still
      if (free === 0) { now[i * 3 + 2] = 0; continue; }
      const d = 0.012;
      const sx = (swingAt(figure, x + d, y) - swingAt(figure, x - d, y)) / (2 * d);
      const sy = (swingAt(figure, x, y + d) - swingAt(figure, x, y - d)) / (2 * d);
      const back = (v: number) => (v > 0.985 ? 1.97 - v : v < -0.985 ? -1.97 - v : v);
      now[i * 3] = back(x + bell() * STEP * free - sx * SLOPE * loud); now[i * 3 + 1] = back(y + bell() * STEP * free - sy * SLOPE * loud);
      now[i * 3 + 2] = free * rnd();
    }
    at.push(now); was = now;
  }
  // as a slow camera sees it: the hops of a grain run together into one drift along its way
  const SPREAD = 4;
  const weights = Array.from({ length: SPREAD * 2 + 1 }, (_, i) => (SPREAD + 1 - Math.abs(i - SPREAD)) / (SPREAD + 1) ** 2);
  const smoothed = at.map((_, t) => {
    const out = new Float32Array(n * 3);
    weights.forEach((w, i) => { const f = at[Math.min(FRAMES - 1, Math.max(0, t + i - SPREAD))]; for (let j = 0; j < out.length; j++) out[j] += f[j] * w; });
    return out;
  });
  const run = { at: smoothed, born };
  runs[key] = run;
  return run;
};
