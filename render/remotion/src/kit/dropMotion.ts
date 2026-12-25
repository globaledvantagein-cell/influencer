/**
 * One drop falls into still water, 1 frame = 1 millisecond after it touches (33 times slower than life), 3 units = 1 mm.
 * Sizes and times of crown, crater, column and second drop were measured on Worthington's spark photographs ("A Study of
 * Splashes", 1908: a 7.4 mm drop falling 40 cm); what lies between them follows from physics:
 *  - the crater opens as an energy balance allows (Lherm et al. 2023) and closes from below;
 *  - droplets thrown off by the crown only know gravity; the neck of the column thins like (time left)^(2/3);
 *  - the rings are real water waves: short ripples run faster than long ones, so the finest run in front.
 */
export const LOOP = 392;
export const LEAVE = 23; // the drop lets go of the tap
export const HIT = 44;
export const PINCH = 206; // frames after the hit
export const SECOND = 236;
export const WET = 11; // radius of the drop
const G = 0.0294;
/** Time since a splash: like a camera that is slowest at the moment of the hit, so the water rises softly. */
export const after = (q: number, slow = 6) => (q <= 0 ? q : q - slow * (1 - Math.exp(-q / slow)));
type P2 = [number, number];

/** Smooth curve through measured points that never swings past them (monotone cubic). */
const curve = (points: P2[]) => {
  const n = points.length;
  const s = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]));
  const m = points.map((_, i) => (i === 0 || i === n - 1 ? 0 : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i])));
  return (x: number) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const h = points[i + 1][0] - points[i][0];
    const k = (x - points[i][0]) / h;
    return points[i][1] * (1 + 2 * k) * (1 - k) ** 2 + m[i] * h * k * (1 - k) ** 2 + points[i + 1][1] * k * k * (3 - 2 * k) + m[i + 1] * h * k * k * (k - 1);
  };
};
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 33.1) * 43758.5453; return v - Math.floor(v); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

/* ------------------------------------------------------------------ crown, all in frames after the hit */
export const ringAt = curve([[0, 9], [2, 20], [7, 26], [18, 30], [31, 38], [40, 39.5], [56, 44.5], [64, 45.5], [73, 49], [93, 58], [120, 68], [150, 78]]);
export const crownAt = curve([[0, 0], [2, 14], [7, 24], [18, 24], [31, 22], [40, 18], [56, 9], [64, 4.6], [73, 3.4], [93, 2.4], [120, 1], [150, 0]]);
export const leanAt = (a: number) => Math.tan((mix(10, 25, soft(a / 31)) * Math.PI) / 180);
export const rimAt = curve([[0, 0.8], [5, 1], [18, 2], [40, 5], [56, 7], [73, 5], [110, 2], [150, 1]]);
const LOBES = 16;
/** Sixteen jets; neighbours melt together until eight fat lumps are left. */
const lobes = Array.from({ length: LOBES }, (_, i) => ({ angle: ((i + (rnd(i, 1) - 0.5) * 0.5) / LOBES) * Math.PI * 2, size: mix(0.6, 1.25, rnd(i, 2)), mate: i ^ 1, when: mix(15, 32, rnd(i >> 1, 3)) }));
const lobeAngle = (i: number, a: number) => { const [me, mate] = [lobes[i], lobes[lobes[i].mate]]; return mix(me.angle, (me.angle + mate.angle) / 2, soft((a - me.when) / 14)); };
/** Height of the crown's edge at the angle g: one side is taller, jets are thin at first and lumps at the end. */
export const edgeAt = (g: number, a: number) => {
  const h = crownAt(a);
  const width = mix(0.055, 0.2, soft(a / 42));
  const tall = curveJet(a);
  let sum = 0;
  for (let i = 0; i < LOBES; i++) { let far = Math.abs(g - lobeAngle(i, a)) % (Math.PI * 2); if (far > Math.PI) far = Math.PI * 2 - far; sum += lobes[i].size * Math.exp(-((far / width) ** 2)) * (1 - 0.4 * soft((a - lobes[i].when) / 14)); }
  return h * (1 + 0.13 * Math.cos(g - 0.7)) + tall * sum;
};
const curveJet = curve([[0, 0], [2, 7], [7, 10], [18, 6], [31, 5], [56, 3.6], [68, 0.8], [80, 0]]);
/** Beads at the tips of the jets, before they tear off. */
export const beads = (a: number) => (a < 2 || a > 20 ? [] : lobes.map((l, i) => ({ angle: lobeAngle(i, a), size: 1.7 * l.size * soft((a - 2) / 6) * (1 - soft((a - 14) / 6)) })));

/* ------------------------------------------------------------------ crater under the water */
const RMAX = 44;
const opened: number[] = [WET];
for (let f = 0; f < 60 * 8; f++) { const r = opened[f]; opened.push(Math.min(RMAX, r + (Math.sqrt(Math.max(0, ((RMAX ** 4 - r ** 4) * G) / (4 * 1.34 * r ** 3))) + 0.004) / 8)); }
export const depthAt = (a: number) => { if (a <= 0 || a >= 63) return 0; const q = Math.min(opened.length - 1.001, a * 8); const n = Math.floor(q); const open = (opened[n] + (opened[n + 1] - opened[n]) * (q - n)) * soft(a / 6); return a < 50 ? open : opened[400] * (1 - ((a - 50) / 13) ** 2); };
/** Shape of the crater: flat at the bottom first, then half a ball, at last a cone that becomes the hill. */
export const bowl = (a: number, r: number, depth: number): P2[] => {
  const n = a < 40 ? mix(3.4, 2, soft(a / 40)) : mix(2, 1.15, soft((a - 44) / 16));
  return Array.from({ length: 41 }, (_, i) => { const x = i / 20 - 1; return [x * r, depth * (1 - Math.abs(x) ** n) ** (1 / Math.max(1.35, n))]; });
};

/* ------------------------------------------------------------------ column */
export const topAt = curve([[58, 0], [64, 6], [73, 29], [93, 53], [103, 59.5], [116, 62], [129, 58], [153, 46], [180, 32], [206, 25]]);
const shaft = curve([[60, 3], [73, 8], [93, 10], [103, 9.4], [129, 6.2], [153, 5.8], [185, 4.8]]);
const headSize = curve([[60, 3.4], [73, 8], [93, 11], [103, 10.4], [129, 9.2], [153, 9.6], [206, 9.6]]);
const foot = curve([[60, 9], [73, 17], [93, 26], [116, 30], [153, 33], [185, 31], [206, 27]]);
export const neckAt = (a: number) => (a < 185 ? shaft(a) : Math.max(0.25, 4.8 * Math.max(0, (PINCH - a) / (PINCH - 185)) ** (2 / 3)));
export const headAt = headSize;
/** Half width of the column at the height z. */
export const columnAt = (z: number, a: number) => {
  const [top, neck, head] = [topAt(a), neckAt(a), Math.min(headSize(a), topAt(a) * 0.62)];
  const middle = top - head;
  const ball = Math.abs(z - middle) < head ? Math.sqrt(head * head - (z - middle) ** 2) : 0;
  if (z > middle) return ball;
  const thin = Math.min(neck, head);
  const body = thin + (foot(a) - thin) * Math.exp(-z / Math.max(1.6, mix(0.3, 0.11, soft((a - 70) / 50)) * top));
  const k = 1.6;
  return k * Math.log(Math.exp(body / k) + Math.exp(ball / k) - (ball > 0 && body > 0 ? Math.min(1, Math.exp(Math.min(ball, body) / k)) : 0));
};
/** The freed ball: it hangs over the water on a skin of air, swings between flat and tall, then goes in. */
export const ballAt = (a: number) => {
  if (a < PINCH || a > SECOND + 14) return null;
  const s = a - PINCH;
  const rest = 13.2;
  const start = topAt(PINCH) - 9.6;
  const z = a < SECOND ? rest + (start - rest) * Math.exp(-s / 6) * Math.cos(s * 0.22) - Math.max(0, s - 20) * 0.12 : rest - 1.92 - (2.2 * (a - SECOND) ** 2) / (a - SECOND + 6);
  const wobble = 0.1 * soft(s / 5) * Math.cos((s / 45) * Math.PI * 2) * 0.33 ** (s / 45);
  return { z, wide: 9.6 * (1 - wobble), tall: 9.6 * (1 + wobble * 1.6), sunk: Math.max(0, (a - SECOND) / 14) };
};
export const cakeAt = curve([[150, 0], [185, 4], [206, 5], [230, 3.4], [250, 0]]);
/** Second, small splash (b = frames after the ball goes in). */
export const second = { ring: curve([[0, 8], [6, 24.5], [20, 27], [40, 40]]), height: curve([[0, 0], [6, 6.5], [14, 3.5], [24, 0]]), depth: curve([[0, 0], [7, 15], [14, 13], [22, 0]]), top: curve([[18, 0], [26, 10], [36, 15], [48, 9], [58, 0]]), width: curve([[18, 3], [30, 4.6], [48, 4], [58, 5]]) };

/* ------------------------------------------------------------------ droplets and rings */
export const droplets = Array.from({ length: 13 }, (_, i) => {
  const l = lobes[(i * 5) % LOBES];
  const born = mix(3, 12, rnd(i, 5));
  const v = mix(1.05, 1.58, rnd(i, 6));
  const steep = (mix(79, 86, rnd(i, 7)) * Math.PI) / 180;
  const z0 = crownAt(born) + 9;
  const up = v * Math.sin(steep);
  return { angle: l.angle, born, size: mix(1.4, 2.7, rnd(i, 8)), r0: ringAt(born) + 1, out: v * Math.cos(steep), z0, up, lands: born + (up + Math.sqrt(up * up + 2 * G * z0)) / G };
});
export const dropletAt = (i: number, a: number) => { const p = droplets[i]; const s = a - p.born; if (s < 0) return null; const air = Math.min(s, p.lands - p.born); return { r: p.r0 + p.out * air, z: p.z0 + p.up * air - (G * air * air) / 2, ring: a - p.lands }; };

const REACH = 116; // units
const WAVES = 64;
/** Bessel function J0 (Abramowitz & Stegun 9.4). */
const j0 = (x: number) => { if (x < 3) { const y = (x / 3) ** 2; return 1 + y * (-2.2499997 + y * (1.2656208 + y * (-0.3163866 + y * (0.0444479 + y * (-0.0039444 + y * 0.00021))))); } const y = 3 / x; return ((0.79788456 + y * (-0.00000077 + y * (-0.0055274 + y * (-0.00009512 + y * 0.00137237)))) * Math.cos(x - 0.78539816 + y * (-0.04166397 + y * (-0.00003954 + y * (0.00262573 - y * 0.00054125))))) / Math.sqrt(x); };
type Table = { k: number[]; w: number[]; amount: number[]; bessel: Float32Array[] };
let table: Table | null = null;
/** Waves that start as a dip with a raised rim, `size` mm wide. Water: w² = g k + 72 k³ (mm, ms). */
const tableOf = (): Table => (table ??= (() => {
  const k = Array.from({ length: WAVES }, (_, i) => 0.05 + (1.45 * i) / (WAVES - 1));
  return { k, w: k.map((q) => Math.sqrt(0.00981 * q + 0.072 * q ** 3)), amount: k.map((q) => q), bessel: k.map((q) => Float32Array.from({ length: REACH + 1 }, (_, r) => j0((q * r) / 3))) };
})());
/** Height of the ripples at every distance, `age` frames after a splash of the given size (mm), highest start = 1. */
export const ripples = (age: number, size: number): Float32Array => {
  const out = new Float32Array(REACH + 1);
  if (age <= 0) return out;
  const { k, w, bessel } = tableOf();
  const dk = 1.45 / (WAVES - 1);
  for (let i = 0; i < WAVES; i++) {
    const q = k[i];
    const start = q * q * q * size ** 4 * 0.25 * Math.exp((-q * q * size * size) / 4) * dk;
    const now = start * Math.cos(w[i] * age) * Math.exp(-0.002 * q * q * age * 4);
    if (Math.abs(now) < 1e-5) continue;
    const b = bessel[i];
    for (let r = 0; r <= REACH; r++) out[r] += now * b[r];
  }
  return out;
};
/** All rings on the water in frame t of the film, still at both ends of the loop. */
export const waterAt = (t: number): Float32Array => {
  const a = after(t - HIT);
  const [first, fine, next, last] = [ripples(a - 38, 9), ripples(a - 4, 2.6), ripples(after(a - SECOND, 4) - 8, 4.6), ripples(after(a - SECOND, 4), 2.2)];
  const calm = 1 - soft((t - (LOOP - 34)) / 30);
  for (let r = 0; r < first.length; r++) first[r] = (first[r] * 7 + fine[r] * 9 + next[r] * 3.4 + last[r] * 5) * calm;
  return first;
};
export const crests = (h: Float32Array, from: number) => { const out: { r: number; h: number }[] = []; for (let r = Math.max(2, Math.ceil(from)); r < h.length - 1; r++) if (h[r] > h[r - 1] && h[r] >= h[r + 1]) { const bend = h[r - 1] - 2 * h[r] + h[r + 1]; out.push({ r: r + (bend ? (0.5 * (h[r - 1] - h[r + 1])) / bend : 0), h: h[r] }); } return out; };
/** The drop at the tap: it swells, stretches, lets go, falls faster and faster and dives in. */
export const fallAt = (t: number) => { if (t >= HIT + 6) return null; if (t < LEAVE) return { far: 0, grow: soft(t / LEAVE), wobble: 0, isFree: false }; const k = (t - LEAVE) / (HIT - LEAVE); return { far: k * k, grow: 1, wobble: 0.07 * soft(k * 3) * Math.cos((t - LEAVE) * 0.3), isFree: true }; };
