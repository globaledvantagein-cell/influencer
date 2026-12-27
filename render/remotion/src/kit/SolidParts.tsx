import React from "react";
import { blend } from "./calm";
import { INK } from "./objectStyle";
import { type Dot, linePath } from "./paperShapes";
import { type Ring, type Space, arcDots, hullOf, turnedDots } from "./solidShapes";

/** Parts of solid things: turned bodies with their bands of light, plates with thickness, tubes and cables. */
type Look = { fill?: string; stroke?: string; width?: number; opacity?: number };

/** A closed (or, with `isOpen`, an open) line through points. */
export const Line: React.FC<Look & { dots: Dot[]; isOpen?: boolean; dash?: string; shift?: number; cap?: "round" | "butt" }> = ({ dots, isOpen, fill = "none", stroke = "none", width = 3, opacity, dash, shift, cap = "round" }) =>
  dots.length < 2 ? null : <path d={linePath(dots, isOpen)} fill={fill} stroke={stroke} strokeWidth={width} strokeLinejoin="round" strokeLinecap={cap} strokeDasharray={dash} strokeDashoffset={shift} opacity={opacity} />;

type Tones = { fill: string; dark: string; light: string };
/**
 * A turned body: the fill, its shade on the right with a soft step, light on the left with a thin second stripe, and the
 * outline. `top` closes it with a ring (the mouth or the upper face) in that colour.
 */
export const Turned: React.FC<Tones & { cx: number; profile: Ring[]; flat: number; line?: number; top?: string; shine?: number; children?: React.ReactNode }> = ({ cx, profile, flat, fill, dark, light, line = 4, top, shine = 1, children }) => (
  <>
    <Line dots={turnedDots(cx, profile, flat)} fill={fill} />
    <Line dots={turnedDots(cx, profile, flat, 34, 90)} fill={blend(0.5, fill, dark)} />
    <Line dots={turnedDots(cx, profile, flat, 48, 90)} fill={dark} />
    <Line dots={turnedDots(cx, profile, flat, 74, 90)} fill={blend(0.45, dark, fill)} />
    <Line dots={turnedDots(cx, profile, flat, -58, -40)} fill={light} opacity={shine} />
    <Line dots={turnedDots(cx, profile, flat, -33, -29)} fill={light} opacity={shine * 0.8} />
    {children}
    <Line dots={turnedDots(cx, profile, flat)} stroke={INK} width={line} />
    {top && <Line dots={arcDots(cx, profile[0], flat, -180, 176)} fill={top} stroke={INK} width={line} />}
  </>
);

/** The outline of a flat thing (clockwise from the top left) at two depths and the edge between them, shaded by where each bit of it faces. */
export const Slab: React.FC<Tones & { on: Space; dots: Dot[]; back: number; front: number; face?: string; line?: number; children?: React.ReactNode }> = ({ on, dots, back, front, fill, dark, light, face, line = 4, children }) => {
  const [far, near] = [back, front].map((z) => dots.map(([x, y]) => on(x, y, z)));
  const whole = hullOf([...far, ...near]);
  return (
    <>
      <Line dots={whole} fill={fill} stroke={INK} width={line * 1.7} />
      {dots.map((dot, i) => {
        const next = dots[(i + 1) % dots.length];
        const k = (i + 1) % dots.length;
        const quad = [near[i], near[k], far[k], far[i]];
        const turn = quad.reduce((sum, p, j) => { const q = quad[(j + 1) % 4]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);
        if (turn >= 0) return null; // looks away from us
        const length = Math.hypot(next[0] - dot[0], next[1] - dot[1]) || 1;
        const [up, right] = [(next[0] - dot[0]) / length, (next[1] - dot[1]) / length]; // where this bit of the edge faces
        const shade = blend(Math.max(0, right) * 0.8, up > 0 ? blend(up, fill, light) : blend(-up, fill, dark), dark);
        return <Line key={i} dots={quad} fill={shade} stroke={shade} width={0.7} />;
      })}
      <Line dots={near} fill={face ?? fill} />
      {children}
      <Line dots={near} stroke={INK} width={line * 0.62} />
    </>
  );
};

/** A cable or tube: ink outside, the colour inside, a light along its upper side. */
export const Tube: React.FC<{ dots: Dot[]; fill: string; light?: string; width: number; line?: number; cap?: "round" | "butt"; opacity?: number }> = ({ dots, fill, light, width, line = 2.4, cap = "round", opacity }) => (
  <g opacity={opacity}>
    <Line dots={dots} isOpen stroke={INK} width={width + line * 2} cap={cap} />
    <Line dots={dots} isOpen stroke={fill} width={width} cap={cap} />
    {light && <g transform={`translate(${(-width * 0.16).toFixed(2)} ${(-width * 0.2).toFixed(2)})`}><Line dots={dots} isOpen stroke={light} width={width * 0.26} cap={cap} /></g>}
  </g>
);
