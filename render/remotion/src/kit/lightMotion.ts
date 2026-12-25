import { soften } from "./softSteps";

/**
 * A lighthouse at night, in real time. The lamp burns steadily; what turns is the lens, half a turn in ten seconds. Its
 * four panels make four thin beams at right angles. They are drawn in true perspective from a boat: a beam that comes
 * towards us passes over our heads, wide and bright, because mist throws light mostly forwards; one that points away is
 * faint. The lens looks straight at us once in five seconds. Waves: crests sharp, troughs round, each row as fast as its
 * length asks for. Spray only knows gravity and wind.
 */
export const LOOP = 300;
const RAD = Math.PI / 180;
type P2 = [number, number];
export const LAMP: P2 = [138, 52];
export const SEA = 128; // horizon
const [NEAR, FOV, REACH] = [4, 133, 3.55];
/** Angle of beam j against the line of sight: 0 = towards us, 90 = to the right. */
export const beamAt = (j: number, t: number) => ((((0.6 * t + 90 * j + 180) % 360) + 360) % 360) - 180;
/** Picture of a point s along a beam that points in the direction q, at the height of the lamp (or on the water). */
export const along = (q: number, s: number, onWater = false): P2 => { const d = NEAR / Math.max(0.12, NEAR - s * Math.cos(q * RAD)); const x = LAMP[0] + ((FOV * Math.sin(q * RAD) * s) / NEAR) * d; return [x, onWater ? SEA + 9 * d : SEA - (SEA - LAMP[1]) * d]; };
export const REACH_OF = REACH;
/** Brightness by direction: light mist scatters forwards (g = 0.6), compressed for the eye. */
export const glowOf = (q: number) => { const g = 0.6; const p = (a: number) => ((1 - g * g) / (1 + g * g - 2 * g * Math.cos(a * RAD)) ** 1.5); return Math.min(1, (p(q) / p(0)) ** 0.45); };
/** The bull's-eye looks at us: it swells and fades while the panel turns past. */
export const starAt = (t: number) => [0, 1, 2, 3].reduce((m, j) => Math.max(m, Math.exp(-((beamAt(j, t) / 9) ** 2))), 0);
/** How much a beam lights what stands in the direction q. */
export const litAt = (q: number, t: number, wide = 7) => [0, 1, 2, 3].reduce((m, j) => Math.max(m, Math.exp(-(((((beamAt(j, t) - q + 540) % 360) - 180) / wide) ** 2))), 0);
export const ROWS = [{ y: 133, a: 1, long: 23, period: 75, x: 0 }, { y: 143, a: 2.4, long: 42, period: 100, x: 11 }, { y: 158, a: 4.4, long: 71, period: 150, x: 30 }, { y: 178, a: 7, long: 104, period: 150, x: 64 }];
/** One row of waves: points of the water move in circles, so the crests get sharp. */
export const waveRow = (r: (typeof ROWS)[number], t: number): P2[] => Array.from({ length: 73 }, (_, i) => { const X = -20 + (i / 72) * 240; const p = ((X + r.x) / r.long - t / r.period) * Math.PI * 2; return [X - r.a * Math.sin(p), r.y - r.a * Math.cos(p)]; });
export const seaAt = (row: number, x: number, t: number) => { const r = ROWS[row]; return r.y - r.a * Math.cos(((x + r.x) / r.long - t / r.period) * Math.PI * 2); };
/** Two waves break on the rock in every loop, a big one and a smaller one. */
export const HITS = [{ at: 60, k: 1 }, { at: 210, k: 0.68 }];
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 1.9) * 43758.5453; return v - Math.floor(v); };
export const DROPS = 86;
export const dropAt = (i: number, hit: number, t: number) => { const h = HITS[hit]; const q = (((t - h.at - rnd(i, 1) * 7) % LOOP) + LOOP) % LOOP; if (q > 74) return null; const a = (34 + rnd(i, 2) * 62) * RAD; const v = (1.5 + rnd(i, 3) * 1.65) * h.k ** 0.5; const drag = 26 + rnd(i, 4) * 30; const go = drag * (1 - Math.exp(-q / drag)); const x = 101 + rnd(i, 5) * 9 - Math.cos(a) * v * go * 0.8 + 0.0034 * q * q; const y = 146 - Math.sin(a) * v * go + 0.0545 * q * q; return y > 152 ? null : { x, y, size: 0.6 + rnd(i, 6) * 1.5, seen: (1 - (q / 74) ** 3) * soften(q, 0, 5) * (1 - soften(y, 142, 152)) }; };
export const sinceHit = (hit: number, t: number) => (((t - HITS[hit].at) % LOOP) + LOOP) % LOOP;
