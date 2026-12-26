import { deriveZone, type SceneZone } from "../textZone";
import { mix, range } from "../vfxTools";

/** Pack 33: where things stand on the page and the small tools its four effects share. All in pixels of the picture. */
export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];
export type Page = {
  isShort: boolean; W: number; H: number;
  k: number; x: number; y: number; // the object's board: pixels per unit, upper left corner
  words: { left: number; right: number; top: number; bottom: number };
  low: number; // from here down the page is free over its full width
};
export const pageOf = (zone: SceneZone | undefined, W: number, H: number): Page => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  return { isShort, W, H, k: object.size / 200, x: object.x, y: object.y, words: { left: W / 2 - text.half, right: W / 2 + text.half, top: text.top, bottom: text.bottom }, low: text.bottom + (isShort ? 30 : 12) };
};

export const TAU = Math.PI * 2;
export const n1 = (v: number) => String(Math.round(v * 10) / 10);
export const n2 = (v: number) => String(Math.round(v * 100) / 100);
/** For scales: with fewer places a thing that grows slowly would move in steps. */
export const n4 = (v: number) => String(Math.round(v * 10000) / 10000);
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const open = (spots: readonly P2[]) => (spots.length < 2 ? "" : `M${spots.map(([x, y]) => `${n2(x)} ${n2(y)}`).join("L")}`);
export const poly = (spots: readonly P2[]) => (spots.length < 3 ? "" : `${open(spots)}Z`);
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n2(x - rx)} ${n2(y)}a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(rx * 2)} 0a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(-rx * 2)} 0Z`;
export const box = (x: number, y: number, w: number, h: number) => `M${n2(x)} ${n2(y)}h${n2(w)}v${n2(h)}h${n2(-w)}Z`;
/** A soft curve through the middles between the points. */
export const curve = (spots: readonly P2[], isClosed = false) => {
  const n = spots.length;
  if (n < 3) return open(spots);
  const mid = (i: number): P2 => [(spots[i % n][0] + spots[(i + 1) % n][0]) / 2, (spots[i % n][1] + spots[(i + 1) % n][1]) / 2];
  const at = ([x, y]: P2) => `${n2(x)} ${n2(y)}`;
  if (isClosed) return `M${at(mid(n - 1))}${spots.map((q, i) => `Q${at(q)} ${at(mid(i))}`).join("")}Z`;
  return `M${at(spots[0])}L${at(mid(0))}${spots.slice(1, -1).map((q, i) => `Q${at(q)} ${at(mid(i + 1))}`).join("")}L${at(spots[n - 1])}`;
};
/** The outline round a cloud of points: what a convex body covers. */
export const hull = (spots: readonly P2[]): P2[] => {
  const s = [...spots].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]) => {
    const out: P2[] = [];
    for (const q of list) {
      while (out.length > 1) { const [a, b] = [out[out.length - 2], out[out.length - 1]]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; out.pop(); }
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(s), ...half([...s].reverse())];
};

/** A way through corners that are rounded with a radius, as a dense line with the length run so far. */
export type Way = { spots: P2[]; at: number[]; long: number };
export const wayOf = (corners: readonly (readonly [number, number, number?])[], step = 6): Way => {
  const spots: P2[] = [];
  const go = (q: P2) => {
    const last = spots[spots.length - 1];
    const parts = last ? Math.max(1, Math.round(Math.hypot(q[0] - last[0], q[1] - last[1]) / step)) : 1;
    for (let i = 1; i <= parts; i++) spots.push(last ? [mix(last[0], q[0], i / parts), mix(last[1], q[1], i / parts)] : q);
  };
  corners.forEach(([x, y, r = 0], i) => {
    if (!i || i === corners.length - 1 || !r) { go([x, y]); return; }
    const [a, b] = [corners[i - 1], corners[i + 1]];
    const [la, lb] = [Math.hypot(a[0] - x, a[1] - y), Math.hypot(b[0] - x, b[1] - y)];
    const cut = Math.min(r, la * 0.5, lb * 0.5);
    const [p, q]: P2[] = [[x + ((a[0] - x) / la) * cut, y + ((a[1] - y) / la) * cut], [x + ((b[0] - x) / lb) * cut, y + ((b[1] - y) / lb) * cut]];
    go(p);
    for (let j = 1; j <= 14; j++) { const u = j / 14; const w = 1 - u; spots.push([w * w * p[0] + 2 * w * u * x + u * u * q[0], w * w * p[1] + 2 * w * u * y + u * u * q[1]]); }
  });
  let s = 0;
  const at = spots.map((q, i) => (i ? (s += Math.hypot(q[0] - spots[i - 1][0], q[1] - spots[i - 1][1])) : 0));
  return { spots, at, long: s };
};
const indexAt = (at: readonly number[], s: number) => { let [lo, hi] = [0, at.length - 1]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; } return lo; };
/** Place and direction (radians) after the length `s`. */
export const alongWay = ({ spots, at, long }: Way, s: number): { x: number; y: number; a: number } => {
  const c = Math.min(long, Math.max(0, s));
  const i = indexAt(at, c);
  const k = clamp01((c - at[i]) / Math.max(1e-6, at[i + 1] - at[i]));
  const turn = (j: number) => { const [p, q] = [spots[Math.max(0, j - 1)], spots[Math.min(spots.length - 1, j + 1)]]; return Math.atan2(q[1] - p[1], q[0] - p[0]); };
  const [a, b] = [turn(i), turn(i + 1)];
  return { x: mix(spots[i][0], spots[i + 1][0], k), y: mix(spots[i][1], spots[i + 1][1], k), a: a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k };
};
/** The line beside the way, `off` pixels to its left hand (seen in its direction: above it when it runs to the right). */
export const besideWay = (way: Way, off: number, every = 2): P2[] => way.spots.flatMap((_, i) => {
  if (i % every && i !== way.spots.length - 1) return [];
  const [p, q] = [way.spots[Math.max(0, i - 1)], way.spots[Math.min(way.spots.length - 1, i + 1)]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [[way.spots[i][0] + ((q[1] - p[1]) / l) * off, way.spots[i][1] - ((q[0] - p[0]) / l) * off] as const];
});
/** A gear wheel as a closed path round 0 0. */
export const gearOf = (teeth: number, r: number, deep: number, hole = 0) => {
  const spots = range(teeth).flatMap((i): P2[] => [[-0.29, r - deep], [-0.17, r], [0.17, r], [0.29, r - deep]].map(([off, q]) => { const a = ((i + off) / teeth) * TAU; return [q * Math.cos(a), q * Math.sin(a)]; }));
  return poly(spots) + (hole ? oval(0, 0, hole) : "");
};
