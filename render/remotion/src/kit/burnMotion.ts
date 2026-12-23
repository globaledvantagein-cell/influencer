import { random } from "remotion";

/**
 * A sheet of paper burns away from one corner, about 12 times faster than life (paper with a glowing edge burns 6 to
 * 8 mm a second at most). The burning edge is a real growing front: it moves at a steady speed, is evened out by the
 * heat that flows along it, runs faster where it is steep, and is held up and let go by the uneven paper (KPZ equation,
 * measured on burning paper by Maunuksela and Myllys). So it gets rougher with time, but never tears apart.
 * Everything is told in the front's own axes: q along the edge, s in the direction of burning. 1 unit = 1 mm of an A4 sheet.
 */
export const SHEET = { x: -46, y: -44, w: 292, h: 226 };
const TURN = (-142 * Math.PI) / 180; // burns from the lower right corner to the upper left
const [CX, CY] = [SHEET.x + SHEET.w, SHEET.y + SHEET.h];
const [SX, SY] = [Math.cos(TURN), Math.sin(TURN)];
/** From the front's axes to the artboard. */
export const toSheet = (q: number, s: number) => [CX + SX * s - SY * q, CY + SY * s + SX * q] as const;
export const BURN = 132; // frames until the last piece is gone
const REACH = SHEET.w * -SX + SHEET.h * -SY; // way from corner to corner
const SPEED = (REACH + 30) / BURN;
const DQ = 4.5;
const N = 95;
const Q0 = (-(N - 1) / 2) * DQ;
const AHEAD = 26; // frames kept beyond the end, for the heat that runs before the edge

let front: number[][] | undefined;
const solveFront = () => {
  // the paper: patches of 12 to 40 mm that burn a bit better or worse, fixed in the sheet
  const grain = (size: number, name: string) => (q: number, s: number) => {
    const [a, b] = [q / size + 500, s / size + 500];
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const [u, v] = [a - i, b - j].map((k) => k * k * (3 - 2 * k));
    const at = (x: number, y: number) => random(`${name}${x}-${y}`) - 0.5;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  const [coarse, fine] = [grain(38, "burn-a"), grain(13, "burn-b")];
  let h = Array.from({ length: N }, (_, i) => -26 - ((Q0 + i * DQ) / 90) ** 2 * 16); // it starts round, at one point
  const all = [h];
  const parts = 4;
  for (let k = 1; k <= BURN + AHEAD; k++) {
    for (let p = 0; p < parts; p++) h = h.map((s, i) => {
      const [a, b] = [h[Math.max(0, i - 1)], h[Math.min(N - 1, i + 1)]];
      const slope = (b - a) / (2 * DQ);
      const even = (9 * (a + b - 2 * s)) / (DQ * DQ);
      const q = Q0 + i * DQ;
      const push = SPEED * (1 + 0.3 * Math.min(1.2, slope * slope)) * (1 + 1.0 * coarse(q, s) + 0.9 * fine(q, s));
      return s + Math.max(0.1 * SPEED, push + even) / parts;
    });
    all.push(h);
  }
  return all;
};
/** Where the edge is at a time, as points on the artboard; `t` may run ahead (heat) or behind (ash). */
const heights = (t: number) => {
  front ??= solveFront();
  const at = Math.min(front.length - 1.001, Math.max(0, t));
  const [i, k] = [Math.floor(at), at % 1];
  return front[i].map((s, j) => s + (front![i + 1][j] - s) * k);
};
export const edgeAt = (t: number) => heights(t).map((s, j) => toSheet(Q0 + j * DQ, s));
/** Everything that has not burnt yet, as one outline that reaches far beyond the sheet. */
export const restAt = (t: number) => [...edgeAt(t), toSheet(-Q0, 900), toSheet(Q0, 900)];
/** Frame at which the edge reaches a place. */
export const burnsAt = (q: number, s: number) => {
  front ??= solveFront();
  const j = Math.min(N - 1, Math.max(0, Math.round((q - Q0) / DQ)));
  let [a, b] = [0, front.length - 1];
  while (b - a > 1) { const m = (a + b) >> 1; if (front[m][j] < s) a = m; else b = m; }
  const [u, v] = [front[a][j], front[b][j]];
  return a + Math.min(1, Math.max(0, (s - u) / (v - u || 1)));
};
/** A place on the edge, for a flame that stands there. */
export const onEdge = (q: number, t: number) => { const h = heights(t); const j = Math.min(N - 2, Math.max(0, (q - Q0) / DQ)); const i = Math.floor(j); return toSheet(q, h[i] + (h[i + 1] - h[i]) * (j - i)); };
export const isOnSheet = (x: number, y: number, more = 0) => x > SHEET.x - more && x < SHEET.x + SHEET.w + more && y > SHEET.y - more && y < SHEET.y + SHEET.h + more;

/** Pieces of ash: each belongs to one place of the sheet, curls when the edge has passed and tears off a little later. */
let flakes: { isLoose: boolean; x: number; y: number; born: number; r: number; i: number }[] | undefined;
export const ashFlakes = () => (flakes ??= Array.from({ length: 16 * 13 }, (_, i) => {
  const x = SHEET.x + ((i % 16) + 0.15 + random(`ash-x${i}`) * 0.7) * (SHEET.w / 16);
  const y = SHEET.y + (Math.floor(i / 16) + 0.15 + random(`ash-y${i}`) * 0.7) * (SHEET.h / 13);
  const [dx, dy] = [x - CX, y - CY];
  return { i, x, y, isLoose: random(`ash-o${i}`) < 0.42, r: 8 + random(`ash-r${i}`) * 7, born: burnsAt(-SY * dx + SX * dy, SX * dx + SY * dy) };
}));
/** Rough edge of the front in mm (spread round its mean line), for the check against the law. */
export const roughness = (t: number) => { const h = heights(t).slice(20, -20); const n = h.length; const m = h.reduce((a, b) => a + b, 0) / n; return Math.sqrt(h.reduce((a, b) => a + (b - m) ** 2, 0) / n); };
export const meanEdge = (t: number) => { const h = heights(t).slice(20, -20); return h.reduce((a, b) => a + b, 0) / h.length; };
