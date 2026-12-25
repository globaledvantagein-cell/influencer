import { mix, pick, ramp, range } from "../vfxTools";
import type { P } from "./pack25Tide";
import { soft } from "./packTiming";

/**
 * A reef that grows. Every coral has the size 1 and its own way to grow; `g` runs from 0 (a settled larva) to 1.
 *  - Staghorn: a branch grows only at its tip, bends to the light, and forks when it is long enough. Side branches are a quarter
 *    shorter and three quarters as thick, so old branches are thick and the young tips are pale: no algae live there yet.
 *  - Sea fan: the same rule in one plane, with a net between the branches, across the current.
 *  - Brain coral: grows by the same width on all sides; its valleys keep their distance, so new folds appear, none gets wider.
 *  - A real staghorn makes 10 to 20 cm a year, so the board beside the reef counts years.
 */
export type Twig = { from: P; to: P; bend: P; deep: number; born: number; full: number };
const trees = new Map<string, Twig[]>();
export const twigsOf = (seed: number, isFan: boolean) => {
  const key = `${seed}${isFan}`;
  const known = trees.get(key);
  if (known) return known;
  const all: Twig[] = [];
  const last = isFan ? 5 : 3;
  let n = 0;
  const grow = ([x, y]: P, a: number, long: number, deep: number, born: number) => {
    const my = n++;
    const up = -Math.PI / 2;
    const b = mix(a, up, isFan ? 0.06 : 0.3); // bends to the light
    const mid: P = [x + Math.cos(a) * long * 0.5, y + Math.sin(a) * long * 0.5];
    const to: P = [mid[0] + Math.cos(b) * long * 0.5, mid[1] + Math.sin(b) * long * 0.5];
    const full = born + long * (isFan ? 0.62 : 0.72);
    all.push({ from: [x, y], to, bend: mid, deep, born, full });
    if (deep >= last) return;
    const open = isFan ? 0.34 : 0.5;
    const kids = isFan ? 2 : deep < 1 ? 3 : 2;
    range(kids).forEach((i) => { const s = kids === 3 ? i - 1 : i * 2 - 1; grow(to, b + s * open * mix(0.75, 1.3, pick(my * 5 + i + seed * 77, "fork")), long * mix(0.68, 0.86, pick(my * 5 + i + seed * 31, "long")), deep + 1, full); });
  };
  const roots = isFan ? [-0.42, 0, 0.42] : [-0.62, -0.05, 0.56];
  roots.forEach((r, i) => grow([r * 0.12, 0], -Math.PI / 2 + r, (isFan ? 0.255 : 0.35) * mix(0.88, 1.1, pick(i + seed, "root")), 0, 0));
  const end = Math.max(...all.map((s) => s.full));
  const done = all.map((s) => ({ ...s, born: s.born / end, full: s.full / end }));
  trees.set(key, done);
  return done;
};
/** What is there of the branches at `g`: lines by thickness, and the tips that still grow. */
export const grownAt = (twigs: readonly Twig[], g: number, sway: (p: P) => P) => {
  const layers: P[][][] = [];
  const tips: P[] = [];
  for (const s of twigs) {
    const k = ramp(g, s.born, s.full);
    if (k <= 0.02) continue;
    const at = (q: number): P => sway([(1 - q) ** 2 * s.from[0] + 2 * q * (1 - q) * s.bend[0] + q * q * s.to[0], (1 - q) ** 2 * s.from[1] + 2 * q * (1 - q) * s.bend[1] + q * q * s.to[1]]);
    (layers[s.deep] ??= []).push([at(0), at(k * 0.5), at(k)]);
    if (k < 1 || s.full > 0.97) tips.push(at(k));
  }
  return { layers: layers.map((l) => l ?? []), tips };
};
/** Brain coral: folds as lines of equal distance that wind over a dome of radius 1; new ones come out at its edge while it grows. */
export const foldsOf = (g: number, seed: number) => {
  const rows = Math.max(1, 5 * g);
  return range(Math.ceil(rows)).filter((j) => (j + 0.6) / rows < 1.06).map((j) => {
    const v = Math.min(1, (j + 0.6) / rows);
    const share = j === 0 ? 1 : soft(1.06 - (j + 0.6) / rows, 0, 0.16); // from its middle to both sides
    return range(49).map((i): P => {
      const u = mix(-1, 1, i / 48) * 1.42 * share;
      const w = v + (0.34 / rows) * Math.sin(u * (5 + 2 * rows * 0.6) + j * 2 + seed);
      const a = Math.min(0.98, Math.max(0.05, w)) * (Math.PI / 2);
      return [Math.sin(u) * Math.sin(a) ** 0.8 * 0.95, -Math.cos(a) * 0.8 * Math.cos(u * 0.25) - 0.02];
    });
  });
};
export const [LANDS, GROWS, DONE] = [40, 54, 236];
/** Growth of a coral that settles at `late` (0 .. 1 of the time of the reef): it starts softly, then gets slower as it gets big. */
export const growthAt = (t: number, late: number) => { const from = mix(GROWS, DONE - 100, late); const s = ramp(t, from, from + 100); return 1 - (1 - s * s * (2 - s)) ** 1.7; };
/** The larva: falls through the water slowly, swinging like a leaf, then sits. */
export const larvaAt = (t: number, from: P, to: P): P => { const s = soft(t, 2, LANDS + 4); return [to[0] + (from[0] - to[0]) * (1 - s) + 30 * Math.sin(s * 6) * (1 - s), mix(from[1], to[1], s)]; };
