import type React from "react";
import { edge } from "./homeDrawing";
import { chance } from "./homeGarden";
import type { Spot } from "./homeSpace";
import { INK } from "./objectStyle";

/** Foliage for the objects that stand outside: crowns made of round bunches with one strong outline round all of them. */
const { sin, cos, PI, hypot } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const f = (v: number) => v.toFixed(2);

/** A closed line of small bows round an ellipse, uneven as leaves are, but always the same for the same `seed`. */
export const bunchPath = ([x, y]: Spot, rx: number, ry: number, bows: number, seed: number) => {
  const nodes = range(bows).map((i): Spot => { const a = ((i + 0.5 * (chance(seed + i) - 0.5)) / bows) * PI * 2; const k = 0.93 + 0.12 * chance(seed + i + 40); return [x + cos(a) * rx * k, y + sin(a) * ry * k]; });
  return `M${f(nodes[0][0])} ${f(nodes[0][1])} ${range(bows).map((i) => { const [a, b] = [nodes[i], nodes[(i + 1) % bows]]; const r = hypot(b[0] - a[0], b[1] - a[1]) * 0.6; return `A${f(r)} ${f(r)} 0 0 1 ${f(b[0])} ${f(b[1])}`; }).join(" ")} Z`;
};

export type Bunch = { d: string; fill: string; line: string; shift: Spot };
/** Bunches from back to front. The dark outline lies behind all of them, between them there is only a darker green line. */
export const Crown: React.FC<{ bunches: Bunch[]; outer?: number; inner?: number }> = ({ bunches, outer = 5, inner = 1.4 }) => {
  const at = ({ shift: [x, y] }: Bunch) => `translate(${f(x)} ${f(y)})`;
  return (
    <>
      {bunches.map((bunch, i) => <path key={i} d={bunch.d} transform={at(bunch)} fill={INK} {...edge(outer)} />)}
      {bunches.map((bunch, i) => <path key={`b${i}`} d={bunch.d} transform={at(bunch)} fill={bunch.fill} stroke={bunch.line} strokeWidth={inner} />)}
    </>
  );
};

/** A leaf of the horse chestnut: five leaflets like the fingers of a fan, broadest near their tips. */
export const chestnutLeaf = ([x, y]: Spot, turn: number, size: number) => [[-84, 0.62], [-42, 0.86], [0, 1], [42, 0.86], [84, 0.62]].map(([a, long]) => {
  const w = ((a + turn) * PI) / 180;
  const to = (across: number, out: number) => `${f(x + (cos(w) * across + sin(w) * out) * size * long)} ${f(y + (sin(w) * across - cos(w) * out) * size * long)}`;
  return `M${to(0, 0)} C${to(0.1, 0.34)} ${to(0.42, 0.72)} ${to(0, 1)} C${to(-0.42, 0.72)} ${to(-0.1, 0.34)} ${to(0, 0)} Z`;
}).join(" ");
