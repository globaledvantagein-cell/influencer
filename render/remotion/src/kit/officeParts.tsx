import React from "react";
import { INK } from "./objectStyle";
import { FONT } from "./theme";
import { Box, type Pt, type Tones, type V, type View, add, cross, range, roundedRect } from "./officeSpace";

/** Small things that every office object needs: lines, flat drawings on a wall, plates to stand on. */
export const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });

/**
 * A flat place to draw on, anywhere in the room: x runs along `u`, y along `v` (upwards, as we look at it), `out` lifts a point off the surface
 * towards us. All shapes are true points of the room, so they fit the edges of the body they lie on.
 */
export const createPlane = (view: View, origin: V, u: V, v: V) => {
  const normal = cross(u, v);
  const at = (x: number, y: number, out = 0): V => add(add(add(origin, u, x), v, y), normal, out);
  return {
    view, at, u, v,
    path: (points: Pt[], isOpen = false, out = 0) => view.d(points.map(([x, y]) => at(x, y, out)), isOpen),
    rect: (x0: number, y0: number, x1: number, y1: number, out = 0) => view.d([at(x0, y0, out), at(x1, y0, out), at(x1, y1, out), at(x0, y1, out)]),
    round: (x0: number, y0: number, x1: number, y1: number, r: number, out = 0) => view.d(roundedRect(x1 - x0, y1 - y0, r, 14).map(([x, y]) => at(x0 + x, y0 + y, out))),
    circle: (x: number, y: number, r: number, out = 0, n = 40) => view.d(range(n).map((i) => at(x + Math.cos((i / n) * 2 * Math.PI) * r, y + Math.sin((i / n) * 2 * Math.PI) * r, out))),
    lines: (list: [number, number, number, number][], out = 0) => list.map(([x0, y0, x1, y1]) => view.d([at(x0, y0, out), at(x1, y1, out)], true)).join(" "),
  };
};
export type Plane = ReturnType<typeof createPlane>;
/** Words on a plane, their middle at (x, y). */
export const Label: React.FC<{ on: Plane; x: number; y: number; size: number; fill: string; weight?: number; anchor?: "start" | "middle" | "end"; spacing?: number; out?: number; opacity?: number; children: string }> = ({ on, x, y, size, fill, weight = 700, anchor = "middle", spacing = 0, out = 0, opacity, children }) => (
  <g transform={on.view.lay(on.at(x, y, out), on.u, [-on.v[0], -on.v[1], -on.v[2]])} opacity={opacity}>
    <text textAnchor={anchor} y={size * 0.36} fontFamily={FONT.display} fontWeight={weight} fontSize={size} letterSpacing={spacing} fill={fill}>{children}</text>
  </g>
);

/** The plate an object stands on, its top at height 0. */
export const Slab: React.FC<{ view: View; x: [number, number]; y: [number, number]; tones: Tones; high?: number }> = ({ view, x, y, tones, high = 6 }) => <Box view={view} from={[x[0], y[0], -high]} to={[x[1], y[1], 0]} tones={tones} outer={5} inner={1.7} />;
/** How far the picture must be moved down so that its lowest corner stands on the ground of the scene. */
export const groundShift = (view: View, corner: V, to = 189) => to - view.p(corner)[1];

/** The part of a convex shape that lies inside another convex one (both in the picture). */
export const cutTo = (shape: Pt[], frame: Pt[]): Pt[] => {
  const middle: Pt = [frame.reduce((s, p) => s + p[0], 0) / frame.length, frame.reduce((s, p) => s + p[1], 0) / frame.length];
  return frame.reduce((left, a, i) => {
    const b = frame[(i + 1) % frame.length];
    const sideOf = (p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const good = Math.sign(sideOf(middle));
    return left.flatMap((p, k): Pt[] => {
      const next = left[(k + 1) % left.length];
      const [from, to] = [sideOf(p) * good, sideOf(next) * good];
      const kept: Pt[] = from >= 0 ? [p] : [];
      const share = from / (from - to);
      return from >= 0 === to >= 0 ? kept : [...kept, [p[0] + (next[0] - p[0]) * share, p[1] + (next[1] - p[1]) * share]];
    });
  }, shape);
};
/** A mark for "done": three points round (0, 0), one unit high. */
export const TICK: Pt[] = [[-0.55, 0.02], [-0.16, -0.4], [0.6, 0.48]];
/** A steady number from 0 to 1 for thing number `n`. */
export const scatter = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
