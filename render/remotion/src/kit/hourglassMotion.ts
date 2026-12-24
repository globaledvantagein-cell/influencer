/**
 * The sand of an hourglass, by volume. Sand is no liquid: it leaves the hole at the same rate however much lies above
 * (Beverloo), so the volume runs in a straight line and the LEVELS move at different speeds. Above, a crater of 36°
 * opens in the flat top and wanders down; below, a cone of 33° grows, fast at first and slower and slower.
 * Turning: the free surface of sand can stand up to 33° off level, then it slides. The timer turns through 180° in 34
 * frames; the sand first holds its cone, then slides round along the glass. A real three minutes runs in nine seconds.
 * Heights y are measured from the neck, z from the floor of a bulb; the drawing is 200 units high, time in frames.
 */
export const LOOP = 360;
export const TURN: [number, number] = [10, 44];
export const RUN: [number, number] = [44, 304];
export const FLOOR = 65; // from the neck to the cork
const PROFILE: [number, number][] = [[0, 0.8], [3, 1.5], [6, 4.6], [10.6, 8.4], [17, 12.7], [25, 16.5], [32.7, 19.2], [40, 21], [45.3, 21.5], [50, 20.9], [54, 19.3], [58, 16.6], [61, 14], [63.5, 10], [65, 6.5]];
/** Inner radius of a bulb at height y from the neck: a smooth curve through the measured points. */
export const radiusAt = (y: number) => {
  const h = Math.min(FLOOR, Math.max(0, y));
  let i = 0;
  while (i < PROFILE.length - 2 && h > PROFILE[i + 1][0]) i++;
  const [[x0, r0], [x1, r1]] = [PROFILE[i], PROFILE[i + 1]];
  const slope = (k: number) => { const [a, b] = [PROFILE[Math.max(0, k - 1)], PROFILE[Math.min(PROFILE.length - 1, k + 1)]]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const s = (h - x0) / (x1 - x0);
  const w = x1 - x0;
  return r0 * (1 + 2 * s) * (1 - s) ** 2 + slope(i) * w * s * (1 - s) ** 2 + r1 * s * s * (3 - 2 * s) + slope(i + 1) * w * s * s * (s - 1);
};
const DEG = Math.PI / 180;
const CRATER = Math.tan(36 * DEG);
const PILE = Math.tan(33 * DEG);
const SLICES = 260;
const sum = (area: (y: number, r: number) => number) => { let v = 0; for (let i = 0; i < SLICES; i++) { const y = ((i + 0.5) * FLOOR) / SLICES; v += area(y, radiusAt(y)); } return (v * FLOOR) / SLICES; };
/** Volume of a crater whose lowest point is at height h, and of a cone whose peak is p above the floor. */
const craterVolume = (h: number) => sum((y, r) => Math.PI * Math.max(0, r * r - Math.max(0, (y - h) / CRATER) ** 2));
const pileVolume = (p: number) => sum((y, r) => { const z = FLOOR - y; return z >= p ? 0 : Math.PI * Math.min(r, (p - z) / PILE) ** 2; });
const flatVolume = (h: number) => sum((y, r) => (y < h ? Math.PI * r * r : 0));
const solve = (volume: (x: number) => number, goal: number, lo: number, hi: number) => { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (volume(m) < goal) lo = m; else hi = m; } return (lo + hi) / 2; };
export const FLAT = 41.3; // level of the sand after the turn
export const SAND = flatVolume(FLAT);

export type Upper = { level: number; dimple: number; low: number }; // flat level, radius of the crater, its lowest point
type Table = { upper: Upper[]; peak: number[] };
let table: Table | null = null;
const STEPS = 260;
const build = (): Table => {
  const upper: Upper[] = [];
  const peak: number[] = [];
  const wall = radiusAt(FLAT);
  for (let i = 0; i <= STEPS; i++) {
    const out = (SAND * i) / STEPS;
    // a dimple grows in the flat top until it reaches the glass, then the whole crater goes down
    const d = Math.cbrt((3 * out) / (Math.PI * CRATER));
    upper.push(d < wall ? { level: FLAT, dimple: d, low: FLAT - d * CRATER } : { level: 99, dimple: 99, low: solve(craterVolume, SAND - out, -16, FLAT) });
    peak.push(i ? solve(pileVolume, out, 0, 60) : 0);
  }
  return { upper, peak };
};
const get = () => (table ??= build());
/** Share of the sand that has run through at time t: a straight line. */
export const shareAt = (t: number) => { const c = ((t % LOOP) + LOOP) % LOOP; return c < RUN[0] ? 1 : Math.min(1, Math.max(0, (c - RUN[0]) / (RUN[1] - RUN[0]))); };
export const upperAt = (share: number): Upper => {
  const x = share * STEPS; const i = Math.min(STEPS - 1, Math.floor(x)); const k = x - i;
  const [a, b] = [get().upper[i], get().upper[i + 1]];
  return b.level === 99 && a.level !== 99 ? a : { level: a.level, dimple: a.dimple + (b.dimple - a.dimple) * k, low: a.low + (b.low - a.low) * k };
};
export const peakAt = (share: number) => { const x = share * STEPS; const i = Math.min(STEPS - 1, Math.floor(x)); return get().peak[i] + (get().peak[i + 1] - get().peak[i]) * (x - i); };
export const PEAK = () => get().peak[STEPS];
/** Height of a grain above the neck that has `v` of the bulb's volume below it: the layers sink towards the hole. */
let filled: number[] | null = null;
export const heightOf = (v: number) => {
  if (!filled) { filled = [0]; for (let i = 0; i < SLICES; i++) { const r = radiusAt(((i + 0.5) * FLOOR) / SLICES); filled.push(filled[i] + (Math.PI * r * r * FLOOR) / SLICES); } }
  let [lo, hi] = [0, SLICES];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (filled[m] < v) lo = m; else hi = m; }
  return ((lo + (v - filled[lo]) / Math.max(1e-6, filled[hi] - filled[lo])) * FLOOR) / SLICES;
};

/* ------------------------------------------------------------------ turning over */
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
/** Angle of the timer in degrees, its height above the table, and the rattle when its feet come down. */
export const turnAt = (t: number) => {
  const c = ((t % LOOP) + LOOP) % LOOP;
  const k = (c - TURN[0]) / (TURN[1] - TURN[0]);
  const turning = k > 0 && k < 1;
  const after = c - TURN[1];
  const rattle = after >= 0 && after < 30 ? 1.2 * Math.exp(-after / 5) * Math.cos((2 * Math.PI * after) / 7) : 0;
  return { angle: turning ? 180 * jerk(k) : 0, lift: turning ? 10 * Math.sin(Math.PI * Math.min(1, Math.max(0, k))) ** 0.7 : 0, rattle, turning, after };
};
type P2 = [number, number];
/** Outline of the bulb that starts below, in the drawing, turned by `angle` about the neck. */
const outline: P2[] = (() => { const side = (s: number): P2[] => Array.from({ length: 53 }, (_, i) => { const y = (i * FLOOR) / 52; return [s * radiusAt(y), y]; }); return [...side(1), ...side(-1).reverse()]; })();
export const bulb = (angle: number): P2[] => { const [co, si] = [Math.cos(angle * DEG), Math.sin(angle * DEG)]; return outline.map(([x, y]) => [x * co - y * si, x * si + y * co]); };
const clip = (shape: P2[], slope: number, x0: number, y0: number): P2[] => {
  const under = (q: P2) => q[1] - y0 - slope * (q[0] - x0); // positive = below the line on the screen
  const out: P2[] = [];
  shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length]; const [ha, hb] = [under(a), under(b)]; if (ha >= 0) out.push(a); if (ha >= 0 !== hb >= 0) { const k = ha / (ha - hb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } });
  return out;
};
const areaOf = (s: P2[]) => Math.abs(s.reduce((v, a, i) => { const b = s[(i + 1) % s.length]; return v + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
let areas: [number, number] | null = null;
/** The sand while the timer turns (screen units from the neck, y down): below two slopes that never exceed 33°. */
export const turningSand = (t: number): P2[] => {
  const { angle, after, turning } = turnAt(t);
  const turned = turning ? angle : 180;
  const shape = bulb(turned);
  const edge = 33 * (turning ? 1 : 0.8 ** after); // set down, the slope runs out level
  // the cone turns with the timer until one side gets steeper than sand can stand
  const lag = (a: number) => Math.max(-edge, Math.min(edge, a));
  const [right, left] = [lag(33 + turned), lag(-33 + turned)];
  const cut = (y: number) => clip(clip(shape, Math.tan(right * DEG), 0, y), Math.tan(left * DEG), 0, y);
  if (!areas) {
    const cone = clip(clip(bulb(0), PILE, 0, FLOOR - PEAK()), -PILE, 0, FLOOR - PEAK());
    areas = [areaOf(cone), areaOf(clip(bulb(180), 0, 0, -FLAT))];
  }
  const goal = areas[0] + (areas[1] - areas[0]) * jerk(turned / 180);
  let [lo, hi] = [-FLOOR * 1.6, FLOOR * 1.6];
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (areaOf(cut(m)) > goal) lo = m; else hi = m; }
  return cut((lo + hi) / 2);
};
