import type React from "react";
import { INK } from "./objectStyle";

/** Pens and small parts that all objects of ObjectsHome.tsx share. */
export const line = (w: number, stroke: string = INK) => ({ fill: "none", stroke, strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const });
export const edge = (w: number) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const });

export const Words = ({ children, size, fill = INK, spacing = 0.2 }: { children: string; size: number; fill?: string; spacing?: number }) => (
  <text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={size} letterSpacing={spacing} fill={fill}>{children}</text>
);

/** Sides of one body: a strong outline all round it, thin lines where its sides meet, and never a lump at a corner. */
export type Side = { d: string; fill: string };
export const Solid: React.FC<{ sides: (Side | false | undefined)[]; outer?: number; inner?: number }> = ({ sides, outer = 5, inner = 1.6 }) => {
  const seen = sides.filter((side): side is Side => Boolean(side));
  return (
    <>
      <path d={seen.map((side) => side.d).join(" ")} fill={INK} {...edge(outer)} />
      {seen.map((side, i) => <path key={i} d={side.d} fill={side.fill} {...edge(inner)} />)}
    </>
  );
};
