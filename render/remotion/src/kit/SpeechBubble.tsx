import React from "react";
import type { Dot } from "./paperShapes";
import { Line, Plate } from "./SolidParts";
import type { Space } from "./solidShapes";

/** Outline of a bubble w × h (halves) with its tail at the lower left; `side` -1 puts the tail on the right. */
export const bubbleDots = (w: number, h: number, side: number, r = 15): Dot[] => {
  const arc = (cx: number, cy: number, from: number): Dot[] => Array.from({ length: 9 }, (_, i) => { const a = ((from + i * 11.25) * Math.PI) / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const curve = (a: Dot, b: Dot, c: Dot): Dot[] => Array.from({ length: 8 }, (_, i) => { const k = (i + 1) / 8; return [a[0] * (1 - k) ** 2 + 2 * b[0] * k * (1 - k) + c[0] * k * k, a[1] * (1 - k) ** 2 + 2 * b[1] * k * (1 - k) + c[1] * k * k]; });
  const tip: Dot = [-w - r * 0.73, h + r * 0.67];
  const dots = [...arc(-w + r, -h + r, 180), ...arc(w - r, -h + r, 270), ...arc(w - r, h - r, 0), [-w + r * 1.4, h] as Dot, ...curve([-w + r * 1.4, h], [-w + r * 0.33, h + r * 0.73], tip), ...curve(tip, [-w, h - 1], [-w, h - r])];
  return dots.map(([x, y]) => [x * side, y]);
};
/** A bubble with thickness and a light line along its edge. */
export const Bubble: React.FC<{ fill: string; dark: string; light: string; on: Space; dots: Dot[]; deep?: number; line?: number; children: React.ReactNode }> = ({ on, dots, fill, dark, light, deep = 9, line = 4.6, children }) => (
  <Plate on={on} dots={dots} back={-deep} front={0} fill={fill} dark={dark} line={line}>
    <Line dots={dots.map(([x, y]) => on(x * 0.955, y * 0.9))} stroke={light} width={1.5} opacity={0.75} />
    {children}
  </Plate>
);
