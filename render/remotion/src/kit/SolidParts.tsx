import React from "react";
import { blend } from "./calm";
import { INK } from "./objectStyle";
import { type Dot, linePath, ring, roundRect } from "./paperShapes";
import { type Ring, type Space, type Side, arcDots, blockFaces, boxFaces, floorView, hullOf, turnedDots } from "./solidShapes";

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

/** A plate of any outline, also one with teeth or a tail: its edge is built of slices from far to near. `Slab` shades the edge better, but only for outlines that bulge everywhere. */
export const Plate: React.FC<{ on: Space; dots: Dot[]; back: number; front: number; fill: string; dark: string; line?: number; slices?: number; children?: React.ReactNode }> = ({ on, dots, back, front, fill, dark, line = 4, slices = 6, children }) => {
  const layers = Array.from({ length: slices + 1 }, (_, i) => dots.map(([x, y]) => on(x, y, back + ((front - back) * i) / slices)));
  return (
    <>
      {layers.map((layer, i) => <Line key={i} dots={layer} stroke={INK} width={line} />)}
      {layers.map((layer, i) => <Line key={i} dots={layer} fill={dark} stroke={dark} width={0.6} />)}
      <Line dots={layers[slices]} fill={fill} stroke={INK} width={line * 0.4} />
      {children}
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

/** A box in space: outline round it, light on top, the front in its own colour, the side in shade, thin lines where faces meet. */
export const Box: React.FC<Tones & { on: Space; at: [x: number, y: number, z: number]; size: [wide: number, deep: number, high: number]; line?: number; inner?: number }> = ({ on, at, size, fill, dark, light, line = 3, inner = line * 0.45 }) => {
  const faces = boxFaces(on, at, size);
  const tones = { top: light, front: fill, left: blend(0.35, fill, light), right: dark };
  return (
    <>
      <Line dots={hullOf(faces.flatMap(({ dots }) => dots))} fill={fill} stroke={INK} width={line} />
      {faces.map(({ side, dots }) => <Line key={side} dots={dots} fill={tones[side]} stroke={INK} width={inner} />)}
    </>
  );
};

/** A block that `on` may turn any way (a lid, a door, a drawer): only the faces that look at us, each in its own tone. */
export const Block: React.FC<{ on: Space; at: [x: number, y: number, z: number]; size: [wide: number, deep: number, high: number]; tones: Record<Side, string>; line?: number; inner?: number; children?: (sides: Side[]) => React.ReactNode }> = ({ on, at, size, tones, line = 3, inner = line * 0.45, children }) => {
  const faces = blockFaces(on, at, size);
  return (
    <>
      <Line dots={hullOf(faces.flatMap(({ dots }) => dots))} fill={INK} stroke={INK} width={line} />
      {faces.map(({ side, dots }) => <Line key={side} dots={dots} fill={tones[side]} stroke={INK} width={inner} />)}
      {children?.(faces.map(({ side }) => side))}
    </>
  );
};

/* Things printed or lying on a surface that `on` puts into space; their z is 0 unless `z` says otherwise. */
type OnFace = Look & { on: Space; z?: number };
/** A rectangle with round corners. */
export const Patch: React.FC<OnFace & { box: [left: number, top: number, right: number, bottom: number]; round?: number | [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number] }> = ({ on, z = 0, box: [x0, y0, x1, y1], round = 0, ...look }) => <Line dots={roundRect(x0, y0, x1, y1, round, typeof round === "number" && round > 5 ? 8 : 4).map(([x, y]) => on(x, y, z))} {...look} />;
/** A disc, or a ring when it only has a stroke. */
export const Disc: React.FC<OnFace & { cx: number; cy: number; r: number }> = ({ on, z = 0, cx, cy, r, ...look }) => <Line dots={ring(cx, cy, r, r > 5 ? 32 : 18).map(([x, y]) => on(x, y, z))} {...look} />;
/** An open line, a closed one with `isClosed`. */
export const Mark: React.FC<OnFace & { dots: Dot[]; isClosed?: boolean }> = ({ on, z = 0, dots, isClosed, ...look }) => <Line dots={dots.map(([x, y]) => on(x, y, z))} isOpen={!isClosed} {...look} />;

/** The small floor under a scene: its surface, whatever is drawn on it, its front edge and the outline round both. */
export const Floor: React.FC<{ fill: string; edge: string; children?: React.ReactNode }> = ({ fill, edge, children }) => (
  <>
    <Line dots={[floorView(-97, 0), floorView(97, 0), floorView(88, 58), floorView(-88, 58)]} fill={fill} />
    {children}
    <path d="M3 184 H197 V187.6 Q197 190.6 194 190.6 H6 Q3 190.6 3 187.6 Z" fill={edge} />
    <Line dots={[floorView(-97, 0), [3, 187.6], [6, 190.6], [194, 190.6], [197, 187.6], floorView(97, 0), floorView(88, 58), floorView(-88, 58)]} stroke={INK} width={4} />
    <path d="M3.6 184 H196.4" stroke={INK} strokeWidth="1.8" />
  </>
);
