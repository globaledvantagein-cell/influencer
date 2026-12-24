/**
 * Many small animals in few elements: a drawing is read once from its path text, then "stamped" at every place, turned,
 * scaled and mirrored, into one common path per colour.
 */
export type Dot = readonly [x: number, y: number];
type Step = { sign: string; at: number[] };
export type Shape = Step[];
/** Reads a path of absolute M, L, Q, C and Z. */
export const shapeOf = (path: string): Shape => (path.match(/[MLQCZ][^MLQCZ]*/g) ?? []).map((part) => ({ sign: part[0], at: (part.slice(1).match(/-?\d*\.?\d+/g) ?? []).map(Number) }));
const ROUND = 0.5523;
export const ellipseShape = (x: number, y: number, rx: number, ry: number): Shape => [
  { sign: "M", at: [x - rx, y] },
  { sign: "C", at: [x - rx, y - ry * ROUND, x - rx * ROUND, y - ry, x, y - ry] },
  { sign: "C", at: [x + rx * ROUND, y - ry, x + rx, y - ry * ROUND, x + rx, y] },
  { sign: "C", at: [x + rx, y + ry * ROUND, x + rx * ROUND, y + ry, x, y + ry] },
  { sign: "C", at: [x - rx * ROUND, y + ry, x - rx, y + ry * ROUND, x - rx, y] },
  { sign: "Z", at: [] },
];
export type Place = { x: number; y: number; k: number; angle?: number; flip?: 1 | -1; squeeze?: number };
/** The path of a drawing at a place; `flip` mirrors it upside down before turning, `squeeze` makes it flatter. */
export const stamp = (shape: Shape, { x, y, k, angle = 0, flip = 1, squeeze = 1 }: Place) => {
  const [c, s, up] = [Math.cos(angle) * k, Math.sin(angle) * k, flip * squeeze];
  let out = "";
  for (const { sign, at } of shape) {
    out += sign;
    for (let i = 0; i < at.length; i += 2) out += `${i ? " " : ""}${(x + at[i] * c - at[i + 1] * up * s).toFixed(1)} ${(y + at[i] * s + at[i + 1] * up * c).toFixed(1)}`;
  }
  return out;
};
const n = (v: number) => v.toFixed(1);
export const open = (dots: readonly Dot[]) => `M${dots.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}`;
export const closed = (dots: readonly Dot[]) => `${open(dots)}Z`;
/** A soft line through all points (Catmull-Rom as cubic curves). */
export const soft = (dots: readonly Dot[]) => dots.slice(1).reduce((path, b, i) => {
  const a = dots[i];
  const [before, after] = [dots[i - 1] ?? a, dots[i + 2] ?? b];
  return `${path}C${n(a[0] + (b[0] - before[0]) / 6)} ${n(a[1] + (b[1] - before[1]) / 6)} ${n(b[0] - (after[0] - a[0]) / 6)} ${n(b[1] - (after[1] - a[1]) / 6)} ${n(b[0])} ${n(b[1])}`;
}, `M${n(dots[0][0])} ${n(dots[0][1])}`);
