import { mix, pick, ramp } from "../vfxTools";

/**
 * A comet and its shower, seen from an orbit over Europe at night. The comet lives in units of the object's board.
 * - Its gas is blown straight away from the sun; its dust is heavier, gets less push and lags behind on the orbit: a bent
 *   tail. Offset after the time s: push * s^2 / 2 away from the sun, minus the comet's own way in that time.
 * - The stones it loses fly side by side; perspective makes them come out of one point, the radiant.
 * - In empty space a stone is dark. It begins to shine at 120 km, where the air (twice as thick every 5 km) strips it:
 *   dv = -rho v^2 / m^(1/3), dm = -rho v^3 m^(2/3), light = -dm v^2. So it swells slowly and dies fast.
 * - What is left is a glowing train, which winds of different speed bend into a snake.
 */
const TOWARDS_SUN = { x: -0.56, y: 0.83 };
export type Lane = { from: number; to: number };
export const cometAt = (t: number, { from, to }: Lane) => {
  const k = 1 - Math.exp(-Math.max(0, t) / 44);
  return { x: mix(from, to, k) - t * 0.02, y: mix(84, 156, k) + t * 0.012, vx: ((to - from) / 44) * (1 - k) - 0.5, vy: 1.640 * (1 - k) + 0.012 };
};
/** Edge points of the dust tail for one size of dust (`push`, 0.1 coarse to 1 fine), from the head outwards. */
export const dustTail = (t: number, lane: Lane, push: number, points = 15) => {
  const c = cometAt(t, lane);
  const slow = Math.hypot(c.vx, c.vy);
  return Array.from({ length: points }, (_, i) => {
    const s = (i / (points - 1)) * 25;
    const away = 0.5 * push * s * s;
    const lag = Math.min(4.2, slow * 0.5 + 2.900) * s;
    return [c.x - TOWARDS_SUN.x * away + lag * 0.86, c.y - TOWARDS_SUN.y * away * 1.05 - lag * 0.03] as const;
  });
};
/** Rays of the gas tail: straight, with knots that run outwards. */
export const gasRay = (t: number, lane: Lane, i: number, long: number) => {
  const c = cometAt(t, lane);
  const turn = (i - 2) * 0.05 + 0.02 * Math.sin(t * 0.05 + i);
  const [dx, dy] = [-TOWARDS_SUN.x * Math.cos(turn) + TOWARDS_SUN.y * Math.sin(turn), -TOWARDS_SUN.y * Math.cos(turn) - TOWARDS_SUN.x * Math.sin(turn)];
  return Array.from({ length: 13 }, (_, q) => { const s = (q / 12) * long * mix(0.6, 1, pick(i, "mgl")); const bend = Math.sin(s * 0.07 - t * 0.2 + i) * 1.700 * (q / 12); return [c.x + dx * s - dy * bend, c.y + dy * s + dx * bend] as const; });
};
/** Stones on their way from the comet down to the earth, tumbling: `isNear` = passes in front of the object. */
export const STONES = 24;
export const stoneAt = (i: number, t: number, page: { left: number; right: number; down: number }) => {
  const born = 26 + pick(i, "msb") * 92;
  const age = (t - born) / mix(62, 100, pick(i, "msa"));
  const x0 = mix(page.left + 30, page.right + 70, pick(i, "msx"));
  const k = age * (0.75 + 0.25 * age);
  return { isSeen: age > 0 && age < 1, x: x0 - 84 * k, y: mix(-34 + pick(i, "msy") * 60, page.down + 14, k), r: mix(1.900, 7.200, pick(i, "msr") ** 1.800), turn: t * mix(-0.09, 0.09, pick(i, "mst")) + i, light: ramp(age, 0, 0.12) * (1 - ramp(age, 0.9, 1)), isNear: i % 3 === 0 };
};

/* The earth: a ball so big that only its upper edge fits the page. */
type LonLat = readonly [number, number];
const RAD = Math.PI / 180;
export type Globe = { x: number; y: number; r: number; lat: number; lon: number };
/** A place on the page; behind the edge it is put on the edge. */
export const onGlobe = ({ x, y, r, lat, lon }: Globe, [lo, la]: LonLat, lift = 0) => {
  const [p, d, c] = [la * RAD, (lo - lon) * RAD, lat * RAD];
  let [u, v] = [Math.cos(p) * Math.sin(d), Math.cos(c) * Math.sin(p) - Math.sin(c) * Math.cos(p) * Math.cos(d)];
  const isSeen = Math.sin(c) * Math.sin(p) + Math.cos(c) * Math.cos(p) * Math.cos(d) > 0;
  if (!isSeen) { const far = Math.hypot(u, v) || 1; [u, v] = [u / far, v / far]; }
  return { x: x + u * (r + lift), y: y - v * (r + lift), isSeen };
};
/** Coasts (longitude, latitude), coarse. */
export const COASTS: LonLat[][] = [
  [[-9.5, 38.7], [-8.9, 37], [-7.4, 37.2], [-6.3, 36.7], [-5.6, 36], [-4.4, 36.7], [-2.1, 36.8], [-0.7, 37.6], [0.2, 38.7], [-0.3, 39.5], [0.9, 41], [2.2, 41.4], [3.3, 42.3], [3.1, 43.1], [4.6, 43.4], [6.2, 43.1], [7.5, 43.8], [8.9, 44.4], [10.3, 43.6], [11.1, 42.4], [12.3, 41.7], [13.7, 41.2], [15, 40.2], [15.8, 39.5], [16.1, 38.7], [15.7, 38], [16.6, 38.4], [17.1, 39], [16.6, 39.8], [17, 40.5], [18.4, 39.8], [18, 40.7], [16.2, 41.8], [14.7, 42.1], [13.6, 43.5], [12.4, 44.3], [12.3, 45.3], [13.7, 45.7], [13.6, 45], [13.9, 44.8], [14.5, 45.3], [15.1, 44.3], [16.4, 43.5], [18.1, 42.6], [19.4, 41.8], [19.3, 40.7], [20.2, 39.6], [21.1, 38.3], [21.6, 36.9], [22.5, 36.5], [22.9, 37.5], [24, 37.7], [23, 39], [22.8, 40.4], [24, 40.2], [26, 40.8], [29, 41.1], [28, 42], [27.9, 43.2], [28.7, 44.3], [29.7, 45.2], [30.8, 46.5], [33, 46.1], [32.5, 45.4], [33.5, 44.5], [36.4, 45.2], [35, 46.3], [38, 47.1], [45, 47], [45, 62], [30.2, 60], [28, 59.5], [24.7, 59.5], [23.5, 59.2], [23.5, 58.6], [24.4, 58.3], [24.1, 57.1], [23.1, 57], [22.6, 57.7], [21.5, 57.4], [21, 56.5], [21.1, 55.7], [19.9, 54.7], [18.7, 54.4], [18.3, 54.8], [16.5, 54.5], [14.3, 53.9], [13.7, 54.3], [13.4, 54.7], [12.4, 54.4], [11.2, 54], [10.9, 54], [11.1, 54.4], [10.1, 54.4], [9.9, 54.8], [9.6, 55.5], [10.9, 56.4], [10.3, 57], [10.6, 57.7], [9.6, 57.2], [8.2, 56.8], [8.1, 55.6], [8.6, 55], [8.9, 54.4], [8.8, 54], [8.5, 53.6], [8, 53.7], [7.1, 53.6], [6.9, 53.4], [5.4, 53.2], [4.7, 52.9], [4.2, 52.1], [3.4, 51.4], [1.8, 50.9], [1.6, 50.2], [0.2, 49.7], [-1.2, 49.3], [-1.3, 49.7], [-1.9, 49.7], [-1.5, 48.7], [-3, 48.8], [-4.7, 48.5], [-4.3, 47.9], [-2.6, 47.4], [-1.8, 46.4], [-1.1, 45.6], [-1.3, 44.5], [-1.7, 43.4], [-3.8, 43.5], [-5.8, 43.6], [-7.8, 43.8], [-9.2, 43.1], [-8.8, 41.9], [-8.7, 41.1]],
  [[30, 60.2], [27, 60.4], [25, 60.1], [22.9, 59.9], [21.3, 60.8], [21.5, 61.5], [21.3, 62.6], [22.5, 63.6], [25.4, 65], [24.2, 65.8], [22, 65.5], [21, 64.3], [19, 63], [17.4, 61.7], [17.2, 60.7], [18.8, 60], [18.7, 59.2], [17, 58.6], [16.6, 57], [16.3, 56.2], [15.6, 56.2], [14.3, 55.5], [13, 55.4], [12.7, 56.2], [11.9, 57.6], [11.2, 59], [10.6, 59.4], [9.6, 59], [8, 58.1], [6, 58.3], [5.4, 59.2], [5, 60.6], [5, 62], [7.5, 63.1], [10, 64], [13, 66], [15.5, 68.3], [20, 70], [27, 71], [31, 70], [41, 67], [45, 66], [45, 62]],
  [[-5.6, 50.1], [-3.5, 50.3], [-1.9, 50.6], [0.3, 50.8], [1.4, 51.2], [0.7, 51.5], [1.7, 52.6], [0.3, 52.9], [0.2, 53.4], [-0.2, 54.1], [-1.4, 54.9], [-2.1, 55.9], [-3.2, 56], [-2.6, 56.4], [-1.9, 57.5], [-4, 57.6], [-3.1, 58.6], [-5, 58.6], [-5.8, 57.4], [-5.5, 56.3], [-4.9, 55.4], [-5, 54.8], [-3.4, 54.9], [-3, 53.9], [-3.1, 53.3], [-4.5, 53.2], [-4.2, 52.6], [-5.1, 51.8], [-3.2, 51.4], [-4.3, 51.1]],
  [[-6.1, 53.3], [-6.3, 52.2], [-9.8, 51.5], [-10.2, 52.1], [-9, 53.2], [-10, 53.8], [-8.5, 54.3], [-8.3, 55.1], [-6.2, 55.2], [-5.5, 54.5]],
  [[12.5, 37.9], [15.6, 38.2], [15.1, 36.7], [13, 37.5]], [[8.3, 40.9], [9.5, 41.1], [9.6, 39.2], [8.5, 39]], [[8.6, 42.3], [9.4, 43], [9.5, 41.7], [8.9, 41.5]], [[11.1, 55.7], [12.5, 56], [12.4, 55.2], [11.3, 55.2]],
  [[26.2, 40], [29, 40.9], [35, 42], [41, 41.3], [45, 41], [45, 36], [36, 36.2], [30.6, 36.6], [27.4, 36.8], [26.4, 38.4]],
  [[-10, 30], [-6, 35.8], [-2, 35.2], [3, 36.8], [10, 37.3], [11, 34], [15, 32.4], [20, 31], [20, 25], [-10, 25]],
];
export const GERMANY: LonLat[] = [[8.6, 54.9], [9.9, 54.8], [10.1, 54.4], [11.1, 54.4], [10.9, 54], [12.4, 54.4], [13.4, 54.6], [14.2, 53.9], [14.1, 52.9], [14.7, 52.1], [14.6, 51.7], [15, 51.1], [14.3, 51], [12.1, 50.3], [12.5, 49.9], [13.8, 48.8], [12.8, 48.1], [13, 47.6], [11, 47.4], [9.6, 47.6], [7.6, 47.6], [8.2, 49], [6.7, 49.2], [6.1, 50], [6, 50.8], [6.2, 51.5], [7, 52.3], [7.1, 53.3], [8, 53.7], [8.6, 53.9], [8.9, 54.1]];
/** Towns: longitude, latitude, size. */
const TOWNS: [number, number, number][] = [[13.4, 52.5, 3], [10, 53.6, 2.2], [11.6, 48.1, 2.2], [7, 50.9, 2], [7.2, 51.5, 3], [8.7, 50.1, 2.2], [9.2, 48.8, 1.9], [12.4, 51.3, 1.5], [13.7, 51, 1.5], [9.7, 52.4, 1.5], [11.1, 49.4, 1.5], [8.8, 53.1, 1.4], [2.35, 48.85, 3.2], [-0.1, 51.5, 3.3], [4.35, 50.85, 2.2], [4.9, 52.4, 2], [4.5, 51.9, 2], [16.4, 48.2, 2.1], [14.4, 50.1, 1.8], [21, 52.2, 2], [19, 50.3, 1.9], [19, 47.5, 2], [9.2, 45.5, 2.6], [7.7, 45.1, 1.8], [12.5, 41.9, 2.3], [14.3, 40.85, 2.2], [-3.7, 40.4, 2.8], [2.2, 41.4, 2.3], [-9.1, 38.7, 2], [4.8, 45.75, 1.8], [5.4, 43.3, 1.7], [8.5, 47.4, 1.6], [12.6, 55.7, 1.8], [18.1, 59.3, 1.8], [10.75, 59.9, 1.6], [12, 57.7, 1.3], [24.9, 60.2, 1.6], [-2.2, 53.5, 2.2], [-1.9, 52.5, 2], [-4.3, 55.9, 1.6], [-6.3, 53.3, 1.6], [23.7, 38, 2], [29, 41, 3], [26.1, 44.4, 1.8], [23.3, 42.7, 1.6], [20.5, 44.8, 1.6], [16, 45.8, 1.4], [30.5, 50.45, 2.2], [27.6, 53.9, 1.7], [25.3, 54.7, 1.3], [24.1, 56.9, 1.4], [37.6, 55.75, 3.2], [30.3, 59.9, 2.4], [18.6, 54.3, 1.5], [16.9, 52.4, 1.4], [17, 51.1, 1.4], [1.4, 43.6, 1.5], [-0.6, 44.8, 1.4], [-0.4, 39.5, 1.6], [-6, 37.4, 1.5], [-8.6, 41.1, 1.5], [3, 36.7, 1.8], [10.2, 36.8, 1.7]];
const isInside = (x: number, y: number, shape: readonly LonLat[]) => {
  let inside = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [shape[i], shape[j]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
export type Light = { at: LonLat; size: number; isGerman: boolean };
let lights: Light[] | undefined;
/** Lights of the towns, with suburbs round them and villages between. */
export const lightsOf = () => {
  if (lights) return lights;
  lights = TOWNS.map(([lo, la, size]): Light => ({ at: [lo, la], size, isGerman: isInside(lo, la, GERMANY) }));
  const add = (lo: number, la: number, size: number) => { if (COASTS.slice(0, 9).some((shape) => isInside(lo, la, shape))) lights?.push({ at: [lo, la], size, isGerman: isInside(lo, la, GERMANY) }); };
  TOWNS.forEach(([lo, la, size], i) => { for (let q = 0; q < size * 4.5; q++) { const a = pick(i * 40 + q, "mla") * 6.283; const r = mix(0.25, 0.75 * size ** 0.6, pick(i * 40 + q, "mlr")); add(lo + Math.cos(a) * r * 1.4, la + Math.sin(a) * r, 0.62); } });
  for (let i = 0; i < 620; i++) add(mix(-10, 40, pick(i, "mvx")), mix(36, 61, pick(i, "mvy") ** 1.05), 0.5);
  for (let i = 0; i < 110; i++) { const [lo, la] = [mix(5.8, 15, pick(i, "mgx")), mix(47.3, 55, pick(i, "mgy"))]; if (isInside(lo, la, GERMANY)) lights.push({ at: [lo, la], size: 0.55, isGerman: true }); }
  return lights;
};

/** One meteor from the first glow to the last: way (0..1), light (0..1) and what is left of it, per frame. */
const FLIGHT = 26;
export type Track = { at: number; x: number; y: number; long: number; light: Float32Array; way: Float32Array; tone: number; big: boolean };
export const METEORS = 46;
export const BOLIDE = 158;
let tracks: Track[] | undefined;
const burn = (start: number, big: boolean) => {
  const [light, way] = [new Float32Array(FLIGHT * 2), new Float32Array(FLIGHT * 2)];
  let [m, v, height, s] = [start, 1, 128, 0];
  let best = 0;
  for (let i = 0; i < FLIGHT * 2; i++) {
    let sum = 0;
    for (let q = 0; q < 8; q++) {
      const rho = Math.exp((92 - height) / 7.200) * 0.05;
      const dm = Math.min(m, rho * v ** 3 * m ** (2 / 3) * 0.62);
      m -= dm;
      sum += dm * v * v;
      v = Math.max(0.12, v - (rho * v * v * 0.13) / Math.max(0.12, m ** (1 / 3)));
      s += v; height -= v * (big ? 0.19 : 0.24);
    }
    // a fireball breaks twice: more surface, a flare each time
    light[i] = sum * (big ? 1 + 1.300 * Math.exp(-(((i - 19) / 2.200) ** 2)) + 1.700 * Math.exp(-(((i - 29) / 2.400) ** 2)) : 1);
    way[i] = s;
    best = Math.max(best, light[i]);
  }
  for (let i = 0; i < light.length; i++) { light[i] = (light[i] / best) ** 0.6; way[i] /= s; }
  return { light, way };
};
/** All meteors: more and more until the middle of the shower, then fewer. `x`, `y` = where each one ends (0..1 of the zone). */
export const tracksOf = () => {
  if (tracks) return tracks;
  tracks = Array.from({ length: METEORS }, (_, i): Track => {
    const k = (i + 0.5) / METEORS;
    const spread = 0.5 + 0.5 * Math.sign(k - 0.5) * Math.abs(2 * k - 1) ** 1.35;
    return { at: 52 + spread * 172, x: pick(i, "mtx"), y: pick(i, "mty"), long: mix(30, 78, pick(i, "mtl")), tone: i % 4, big: false, ...burn(mix(0.5, 2.200, pick(i, "mtm")), false) };
  });
  tracks.push({ at: BOLIDE, x: 0.5, y: 0.5, long: 190, tone: 0, big: true, ...burn(9, true) });
  return tracks;
};
export const FRAMES_OF_LIGHT = FLIGHT * 2;
/** Sideways drift of the glowing train at `s` (0..1 of its length) after `age` frames: every height has its own wind. */
export const windAt = (s: number, age: number, seed: number) => (Math.sin(s * 7 + seed) * 0.6 + Math.sin(s * 15 + seed * 2.300) * 0.4) * age * 0.12;
