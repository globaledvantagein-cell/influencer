import { mix, pick, range } from "../vfxTools";

/**
 * Waves that run up a beach and back, and what they do to the word in the sand. Time in frames, lengths in pixels of a Short.
 *  - Swash is a throw uphill: the edge of the water swells up softly and only the slope slows it, so the way up ends like a parabola.
 *    On a slope of 1 : 8 a run of 2.5 m takes 2 s; the same water needs a third longer to run back, because the sand drinks and rubs.
 *  - Small waves take the square root of their share of that time.
 *  - The edge has tongues; the two big waves have theirs over the first two letters, so AB goes and ZU stays, SAGE is not touched.
 */
export type P = readonly [number, number];
export type Swash = { at: number; reach: number; isTongue: boolean; seed: number };
const UP = 48;
const BACK = 1.35;
export const [WASH, BRING] = [58, 158];
const LATER = 262;
const EVERY = 104;
const WAVES: Swash[] = [{ at: -26, reach: 0.4, isTongue: false, seed: 1 }, { at: WASH, reach: 1, isTongue: true, seed: 2 }, { at: BRING, reach: 1, isTongue: true, seed: 3 }];
/** All waves that are on the beach now; small ones keep coming for ever. */
export const wavesAt = (t: number) => {
  const n = Math.max(0, Math.floor((t - LATER) / EVERY));
  const later = [n - 1, n].filter((i) => i >= 0).map((i): Swash => ({ at: LATER + i * EVERY, reach: 0.5, isTongue: false, seed: 4 + i }));
  return [...WAVES, ...later].filter((w) => t > w.at - 4 && t < w.at + UP * Math.sqrt(w.reach) * (1 + BACK) + 8);
};
export const upTime = (w: Swash) => UP * Math.sqrt(w.reach);
/** How far up the edge is, 0 .. 1 of its own reach. */
export const runOf = (w: Swash, t: number, late = 0) => {
  const up = upTime(w);
  const age = t - w.at - late;
  if (age <= 0) return 0;
  if (age < up) { const p = age / up; return 1 - (1 - p * p * (2 - p)) ** 2; }
  const p = Math.min(1, (age - up) / (up * BACK));
  return 1 - p * p * (3 - 2 * p);
};
/** The shape of the beach: rest = edge of the calm sea, tongue = way up over the first letters, low = way up elsewhere, split = where the tongue ends. */
export type Beach = { rest: number; tongue: number; low: number; split: number; k: number };
const lobes = (x: number, seed: number, k: number) => 0.55 * Math.sin(x / (118 * k) + seed * 2.1) + 0.45 * Math.sin(x / (61 * k) + seed * 4.7);
export const reachAt = (b: Beach, w: Swash, x: number) => {
  const side = 1 / (1 + Math.exp((x - b.split) / (13 * b.k)));
  return w.reach * (w.isTongue ? mix(b.low, b.tongue, side) : b.low) + lobes(x, w.seed, b.k) * 13 * b.k;
};
export const edgeAt = (b: Beach, w: Swash, x: number, t: number) => b.rest - reachAt(b, w, x) * runOf(w, t, 2.5 + 2.5 * lobes(x, w.seed + 0.7, b.k * 1.6));
/** The highest line the water has reached until now: that far the sand is wet. */
export const wetAt = (b: Beach, x: number, t: number) => Math.min(b.rest, ...WAVES.concat(t > LATER ? [{ at: LATER, reach: 0.5, isTongue: false, seed: 4 }] : []).filter((w) => t > w.at).map((w) => (t - w.at > upTime(w) + 5 ? b.rest - reachAt(b, w, x) : edgeAt(b, w, x, t))));

/** Lace of old foam: cells of a net (nearest-point areas), in pixels along the edge and behind it. Bubbles burst, so the cells far behind the edge are wider open. */
export type Cell = { x: number; d: number; ring: P[] };
let net: { wide: number; cells: Cell[] } | undefined;
export const laceOf = (wide: number) => {
  if (net?.wide === wide) return net.cells;
  const step = 38;
  const rows = 6;
  const cols = Math.ceil(wide / step) + 3;
  const at = (i: number, j: number): P => [(i - 1 + (j % 2) * 0.5 + (pick(i * 31 + j, "lacex") - 0.5) * 0.7) * step, (j + 0.4 + (pick(i * 31 + j, "lacey") - 0.5) * 0.7) * step * 0.8];
  const cells = range(rows).flatMap((j) => range(cols).map((i): Cell => {
    const [x, y] = at(i, j);
    let ring: P[] = [[x - step, y - step], [x + step, y - step], [x + step, y + step], [x - step, y + step]];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      if (!a && !b) continue;
      const [u, v] = at(i + a, j + b);
      const [nx, ny, c] = [u - x, v - y, (u * u + v * v - x * x - y * y) / 2];
      ring = ring.flatMap((p, n) => {
        const q = ring[(n + 1) % ring.length];
        const [e, f] = [p[0] * nx + p[1] * ny - c, q[0] * nx + q[1] * ny - c];
        const cut: P = [mix(p[0], q[0], e / (e - f || 1)), mix(p[1], q[1], e / (e - f || 1))];
        return e <= 0 ? (f <= 0 ? [p] : [p, cut]) : f < 0 ? [cut] : [];
      });
    }
    return { x, d: y, ring: ring.map((p): P => [p[0] - x, p[1] - y]) };
  })).filter((c) => c.ring.length > 2);
  net = { wide, cells };
  return cells;
};

/** Letters as somebody writes them with a stick: 1 = their height. */
const bend = (points: P[], per = 6): P[] => points.flatMap((p, i) => {
  if (i === points.length - 1) return [p];
  const [a, b, c] = [points[Math.max(0, i - 1)], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
  return range(per).map((n): P => { const s = n / per; const f = (j: 0 | 1) => 0.5 * (2 * p[j] + (b[j] - a[j]) * s + (2 * a[j] - 5 * p[j] + 4 * b[j] - c[j]) * s * s + (3 * p[j] - a[j] - 3 * b[j] + c[j]) * s ** 3); return [f(0), f(1)]; });
});
export const LETTER: Record<string, { w: number; lines: P[][] }> = {
  A: { w: 0.78, lines: [[[0, 1], [0.4, 0], [0.78, 1.02]], [[0.13, 0.66], [0.67, 0.63]]] },
  B: { w: 0.64, lines: [[[0.02, 0], [0, 1]], bend([[0.02, 0.01], [0.4, 0.03], [0.56, 0.24], [0.38, 0.45], [0.03, 0.48]]), bend([[0.03, 0.48], [0.46, 0.51], [0.64, 0.74], [0.45, 0.96], [0, 1]])] },
  S: { w: 0.6, lines: [bend([[0.58, 0.15], [0.36, 0], [0.09, 0.09], [0.06, 0.3], [0.3, 0.47], [0.56, 0.62], [0.58, 0.86], [0.32, 1.01], [0, 0.88]])] },
  G: { w: 0.72, lines: [bend([[0.68, 0.17], [0.42, 0], [0.12, 0.13], [0, 0.5], [0.12, 0.87], [0.42, 1], [0.7, 0.86]]), [[0.42, 0.58], [0.71, 0.57], [0.7, 0.88]]] },
  E: { w: 0.56, lines: [[[0.55, 0.01], [0.02, 0], [0, 1], [0.56, 0.99]], [[0, 0.5], [0.44, 0.48]]] },
  Z: { w: 0.64, lines: [[[0, 0], [0.64, 0], [0, 1], [0.66, 1]]] },
  U: { w: 0.62, lines: [bend([[0, 0], [0, 0.62], [0.1, 0.92], [0.31, 1.01], [0.52, 0.92], [0.62, 0.62], [0.62, 0]])] },
};
const GAP = 0.26;
export const WORD = [..."ABSAGE"].reduce<{ c: string; x: number }[]>((all, c) => { const last = all[all.length - 1]; return [...all, { c, x: last ? last.x + LETTER[last.c].w + GAP : 0 }]; }, []);
export const WORD_WIDE = WORD[5].x + LETTER.E.w;
/** Places for the shells: evenly along the strokes of Z and U. */
export const SHELL_SPOTS = (["Z", "U"] as const).flatMap((c, n) => LETTER[c].lines.flatMap((l) => {
  const long = l.slice(1).map((p, i) => Math.hypot(p[0] - l[i][0], p[1] - l[i][1]));
  const all = long.reduce((a, b) => a + b, 0);
  const count = Math.round(all / 0.185);
  return range(count + 1).map((i): P => { let s = (i / count) * all; let j = 0; while (j < long.length - 1 && s > long[j]) s -= long[j++]; const k = Math.min(1, s / long[j]); return [WORD[n].x + mix(l[j][0], l[j + 1][0], k), mix(l[j][1], l[j + 1][1], k)]; });
}));
/** A shell comes with the second big wave: carried up behind the edge, dropped where the water turns, one last roll. 0 .. 1 of its way. */
export const carriedAt = (t: number, late: number) => { const s = Math.min(1, Math.max(0, (t - BRING - 10 - late * 16) / 42)); return 1 - (1 - s) ** 2.4; };
