import { range } from "../vfxTools";
import { curveOf, type P2 } from "./pack24Page";

/**
 * Guilloche: the fine line patterns of passports and banknotes, as a geometric lathe (rose engine) engraves them.
 * - One band = many copies of one wave that runs round an oval, r = middle + swing(a) * sin(waves * a + phase). The copies differ
 *   only in their phase, so they cross each other in a regular net; `swing` breathes `lobes` times round, which gives the scalloped edge.
 * - The machine cuts one closed line after the other; every line starts a little further round than the last.
 * - The printing below is intaglio: ink rollers fill the engraved plate, the surface is wiped, the paper takes the ink out of the lines.
 */
export type Curve = { d: string; spots: P2[]; sum: Float32Array; ink: number; wait: number };
type Band = { middle: number; swing: number; waves: number; lobes: number; breath: number; count: number; ink: number; from: number; weight: number };
export const BANDS: readonly Band[] = [
  { middle: 0.5, swing: 0.13, waves: 7, lobes: 14, breath: 0.3, count: 16, ink: 0, from: -6, weight: 0.62 },
  { middle: 0.7, swing: 0.115, waves: 11, lobes: 11, breath: 0.45, count: 26, ink: 1, from: 0, weight: 0.6 },
  { middle: 0.86, swing: 0.085, waves: 16, lobes: 8, breath: 0.4, count: 22, ink: 2, from: 14, weight: 0.6 },
  { middle: 0.948, swing: 0.05, waves: 32, lobes: 16, breath: 0.5, count: 12, ink: 3, from: 30, weight: 0.66 },
];
const lengthsOf = (spots: readonly P2[]) => {
  const sum = new Float32Array(spots.length + 1);
  spots.forEach((q, i) => { const n = spots[(i + 1) % spots.length]; sum[i + 1] = sum[i] + Math.hypot(n[0] - q[0], n[1] - q[1]); });
  return sum;
};
/** The place on a line after a share of its length: where the graver is. */
export const headOf = ({ spots, sum }: Curve, share: number): P2 => {
  const want = share * sum[sum.length - 1];
  let [a, b] = [0, spots.length];
  while (b - a > 1) { const m = (a + b) >> 1; if (sum[m] <= want) a = m; else b = m; }
  const [p, q, k] = [spots[a], spots[(a + 1) % spots.length], (want - sum[a]) / Math.max(1e-6, sum[a + 1] - sum[a])];
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
};
/** One band of a rosette round (0, 0); `rx`, `ry` = half its size. */
const bandOf = (band: Band, rx: number, ry: number, thin = 1): Curve[] => {
  const count = Math.max(4, Math.round(band.count * thin));
  const points = Math.min(260, band.waves * 9);
  return range(count).map((i) => {
    const start = -Math.PI / 2 + (i / count) * Math.PI * 2 * (band.ink % 2 ? 1 : -1);
    const spots = range(points).map((j): P2 => {
      const a = start + ((j / points) * Math.PI * 2);
      const r = band.middle + band.swing * (1 - band.breath + band.breath * Math.cos(band.lobes * a)) * Math.sin(band.waves * a + (i / count) * Math.PI * 2);
      return [rx * r * Math.cos(a), ry * r * Math.sin(a)];
    });
    return { d: curveOf(spots, true), spots, sum: lengthsOf(spots), ink: band.ink, wait: (i / count) * 30 };
  });
};
export type Rosette = { x: number; y: number; bands: { band: Band; curves: Curve[] }[]; late: number };
export const rosetteAt = (x: number, y: number, rx: number, ry: number, late = 0, thin = 1): Rosette => ({ x, y, late, bands: BANDS.map((band) => ({ band, curves: bandOf(band, rx, ry, thin) })) });

/** A woven ribbon along a line: `count` waves with shifted phases between two edges that swing in and out. */
export type Ribbon = { d: string; wait: number }[];
export const ribbonOf = (from: P2, to: P2, { half, wave, breath, count }: { half: number; wave: number; breath: number; count: number }): Ribbon => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const points = Math.max(6, Math.ceil((long / wave) * 8));
  return range(count).map((i) => {
    const spots = range(points + 1).map((j): P2 => {
      const s = (j / points) * long;
      const off = half * (0.6 + 0.4 * Math.cos((s / breath) * Math.PI * 2)) * Math.sin((s / wave) * Math.PI * 2 + (i / count) * Math.PI * 2);
      return [from[0] + ux * s - uy * off, from[1] + uy * s + ux * off];
    });
    return { d: curveOf(spots), wait: (i / count) * 18 };
  });
};

/* ---------------------------------------------------------------- the press */
/** A small rosette for plate and paper, round (0, 0) with radius 1. */
export const PRINT: P2[][] = [[0.36, 0.26, 5, 5], [0.76, 0.22, 9, 6]].flatMap(([middle, swing, waves, count]) => range(count).map((i) => range(waves * 9).map((j): P2 => {
  const a = (j / (waves * 9)) * Math.PI * 2;
  const r = middle + swing * Math.sin(waves * a + (i / count) * Math.PI * 2);
  return [r * Math.cos(a), r * Math.sin(a)];
})));
