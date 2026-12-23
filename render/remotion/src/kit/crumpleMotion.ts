import { random } from "remotion";

/**
 * A sheet of paper is squeezed into a ball. Paper cannot stretch, it can only fold: so it breaks into flat facets with
 * sharp ridges between them. Solved once: 154 points held at fixed distances (the facets stay stiff) inside a ball that
 * closes; points keep the distance that the thickness of all the layers needs. A crumpled A4 sheet ends at about a fifth
 * of its long side and is still three quarters air; let go, it opens again by about a tenth (the folds are springs).
 */
export const PAPER = { w: 196, h: 254 };
const NX = 11;
const NY = 14;
const STEPS = 72;
export const TIGHT = 28; // radius of the finished ball
export const SQUEEZED = STEPS;
type P3 = [number, number, number];

/** Flat places of the points: a grid that is shaken, so the folds do not run in straight rows. */
const flat: P3[] = Array.from({ length: NX * NY }, (_, k) => {
  const [i, j] = [k % NX, Math.floor(k / NX)];
  const isRimX = i === 0 || i === NX - 1; const isRimY = j === 0 || j === NY - 1;
  return [((i + (isRimX ? 0 : (random(`cr-x${k}`) - 0.5) * 0.72)) / (NX - 1) - 0.5) * PAPER.w, ((j + (isRimY ? 0 : (random(`cr-y${k}`) - 0.5) * 0.72)) / (NY - 1) - 0.5) * PAPER.h, 0];
});
export const FACETS: [number, number, number][] = Array.from({ length: (NX - 1) * (NY - 1) }, (_, k) => {
  const a = Math.floor(k / (NX - 1)) * NX + (k % (NX - 1));
  const [b, c, d] = [a + 1, a + NX, a + NX + 1];
  return (random(`cr-d${k}`) > 0.5 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]]) as [number, number, number][];
}).flat();

let states: Float32Array[] | undefined;
const solve = () => {
  const n = flat.length;
  const edges = new Map<string, [number, number, number]>();
  for (const f of FACETS) for (const [a, b] of [[f[0], f[1]], [f[1], f[2]], [f[2], f[0]]]) {
    const [i, j] = a < b ? [a, b] : [b, a];
    edges.set(`${i}-${j}`, [i, j, Math.hypot(flat[i][0] - flat[j][0], flat[i][1] - flat[j][1])]);
  }
  const links = [...edges.values()];
  const p = flat.map((q) => [...q] as P3);
  // hands press from outside: the first dents are where the sheet is pushed, large folds first, small ones later
  const dent = (x: number, y: number) => 13 * Math.sin(x / 37 + 1) * Math.cos(y / 43) + 8 * Math.sin((x + y) / 24) + 5 * Math.cos((x - 1.6 * y) / 17);
  // nobody presses from all sides alike: the ball gets corners, and they wander while it closes
  const lumps = ([x, y, z]: P3, d: number, s: number) => 1 + (1 - s * 0.55) * (0.15 * Math.sin((3.1 * x) / d + 1.7 * s) * Math.cos((2.3 * y) / d - s) + 0.11 * Math.sin((4.7 * y) / d + (2.9 * z) / d + 2) + 0.07 * Math.cos((6.1 * x) / d - (3.7 * z) / d + 3 * s));
  const all: Float32Array[] = [];
  const keep = () => all.push(Float32Array.from(p.flat()));
  keep();
  const far = Math.hypot(PAPER.w, PAPER.h) / 2;
  for (let k = 1; k <= STEPS; k++) {
    const s = k / STEPS;
    // the ball gets harder and harder to close: quick at first, then small squeezes
    const R = TIGHT + (far - TIGHT) * (1 - s) ** 2.1;
    if (k <= 14) p.forEach((q, i) => { q[2] += (dent(flat[i][0], flat[i][1]) / 14) * 1.3 + (random(`cr-z${i}`) - 0.5) * 0.5; });
    for (let it = 0; it < 26; it++) {
      for (const [i, j, long] of links) {
        const [a, b] = [p[i], p[j]];
        const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        const pull = ((d - long) / d) * (d > long ? 0.5 : 0.3);
        a[0] += dx * pull; a[1] += dy * pull; a[2] += dz * pull; b[0] -= dx * pull; b[1] -= dy * pull; b[2] -= dz * pull;
      }
      if (it % 5 === 0) {
        const room = 10.5;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const [a, b] = [p[i], p[j]];
          const dx = b[0] - a[0]; if (dx > room || dx < -room) continue;
          const dy = b[1] - a[1]; if (dy > room || dy < -room) continue;
          const dz = b[2] - a[2]; const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= room * room) continue;
          const d = Math.sqrt(d2) || 1e-6; const push = ((d - room) / d) * 0.25;
          a[0] += dx * push; a[1] += dy * push; a[2] += dz * push; b[0] -= dx * push; b[1] -= dy * push; b[2] -= dz * push;
        }
      }
      for (const q of p) { const d = Math.hypot(q[0], q[1], q[2]); const wall = R * lumps(q, d, s); if (d > wall) { const f = wall / d; q[0] *= f; q[1] *= f; q[2] *= f; } }
    }
    keep();
  }
  return all;
};
/** Points at a state between 0 (flat sheet) and SQUEEZED (ball); `grow` lets the ball spring open a little. */
export const paperAt = (state: number, grow = 1) => {
  states ??= solve();
  const at = Math.min(STEPS - 0.001, Math.max(0, state));
  const [i, k] = [Math.floor(at), at % 1];
  const [a, b] = [states[i], states[i + 1]];
  return a.map((v, j) => (v + (b[j] - v) * k) * grow);
};
/** Printed lines, cut at the borders of the facets: for each facet the pieces as shares of its corners. */
type Share = [number, number, number];
export const PRINT: [Share, Share][][] = FACETS.map((f) => {
  const corners = f.map((i) => flat[i]);
  const pieces: [Share, Share][] = [];
  for (let row = 0; row < 13; row++) {
    const y = -PAPER.h / 2 + 26 + row * 17;
    const [from, to] = [-PAPER.w / 2 + 20, row === 0 ? -10 : row % 4 === 3 ? 22 : PAPER.w / 2 - 20];
    const cuts: { x: number; share: Share }[] = [];
    for (let e = 0; e < 3; e++) {
      const [a, b] = [corners[e], corners[(e + 1) % 3]];
      if ((a[1] - y) * (b[1] - y) >= 0) continue;
      const k = (y - a[1]) / (b[1] - a[1]);
      const share: Share = [0, 0, 0]; share[e] = 1 - k; share[(e + 1) % 3] = k;
      cuts.push({ x: a[0] + (b[0] - a[0]) * k, share });
    }
    if (cuts.length < 2) continue;
    const [l, r] = cuts[0].x < cuts[1].x ? cuts : [cuts[1], cuts[0]];
    if (r.x < from || l.x > to || r.x - l.x < 0.5) continue;
    const between = (x: number): Share => { const k = Math.min(1, Math.max(0, (x - l.x) / (r.x - l.x))); return l.share.map((v, i) => v + (r.share[i] - v) * k) as Share; };
    pieces.push([between(from), between(to)]);
  }
  return pieces;
});
/** How far the paper is stretched at the worst edge, and the size of the ball: for the check. */
export const stretchAt = (state: number) => {
  const p = paperAt(state);
  let [worst, sum, n] = [0, 0, 0];
  for (const f of FACETS) for (const [i, j] of [[f[0], f[1]], [f[1], f[2]]]) {
    const long = Math.hypot(flat[i][0] - flat[j][0], flat[i][1] - flat[j][1]);
    const now = Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]);
    const k = Math.abs(now / long - 1); worst = Math.max(worst, k); sum += k; n++;
  }
  let r = 0; for (let i = 0; i < p.length; i += 3) r = Math.max(r, Math.hypot(p[i], p[i + 1], p[i + 2]));
  return { worst, mean: sum / n, r };
};
