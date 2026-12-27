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

/** A body with its whole outline outside, so that small things keep their colour. */
export const Body = ({ d, fill, w = 2.4 }: { d: string; fill: string; w?: number }) => (
  <>
    <path d={d} fill={INK} {...edge(w)} />
    <path d={d} fill={fill} />
  </>
);

/** A round rod: outline, body, light on its upper left. */
export const Rod = ({ d, w, fill, shine, o: outline = 1.3 }: { d: string; w: number; fill: string; shine?: string; o?: number }) => (
  <>
    <path d={d} {...line(w + outline * 2)} />
    <path d={d} {...line(w, fill)} />
    {shine && <path d={d} {...line(w * 0.32, shine)} transform={`translate(${-w * 0.16} ${-w * 0.2})`} />}
  </>
);
