import type React from "react";
import { line } from "./homeDrawing";
import type { Spot, look } from "./homeSpace";
import { INK } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

type Camera = ReturnType<typeof look>;
/** Where a point of a thing is in space: u to its right, v down, w out of its face. */
export type Put = (u: number, v: number, w: number) => Vec3;
export type PlateProps = {
  put: Put;
  outline: Spot[];
  hole?: Spot[];
  thick: [number, number];
  fill: string;
  side: string;
  /** Tone of a side by the direction it looks to (u to the right, v down); without it all sides have the tone `side`. */
  sideTone?: (u: number, v: number) => string;
  outer?: number;
  inner?: number;
};

const { sin, cos, PI, hypot } = Math;
export const discSpots = (u: number, v: number, ru: number, rv = ru, steps = 40): Spot[] => Array.from({ length: steps }, (_, i) => [u + cos((i / steps) * PI * 2) * ru, v + sin((i / steps) * PI * 2) * rv]);

/**
 * A plate of any outline, with a hole if wanted, seen from any side: keys, tags, plugs, profiles. The far face and all sides are drawn
 * first, the near face on top; through the hole one sees what is behind.
 */
export const plateFor = (cam: Camera): React.FC<PlateProps> => {
  const flat = (put: Put, spots: Spot[], w: number) => cam.path(spots.map(([u, v]) => put(u, v, w)));
  return function Plate({ put, outline, hole, thick, fill, side, sideTone, outer = 3.6, inner = 1.1 }) {
    const [u, v] = outline[0];
    const [far, near] = cam.seen(put(u, v, thick[0]))[2] < cam.seen(put(u, v, thick[1]))[2] ? thick : [thick[1], thick[0]];
    const holeAt = (w: number) => (hole ? flat(put, hole, w) : "");
    const area = outline.reduce((sum, [a, b], i) => { const [c, d] = outline[(i + 1) % outline.length]; return sum + a * d - c * b; }, 0);
    // sides that look away and sides that look at us run round in opposite ways: in one path they would cut holes into each other
    const parts = outline.map(([a, b], i) => {
      const [c, d] = outline[(i + 1) % outline.length];
      const quad = [put(a, b, far), put(c, d, far), put(c, d, near), put(a, b, near)];
      const [p, q, r, s] = quad.map(cam.at);
      const long = hypot(c - a, d - b) * Math.sign(area) || 1;
      return { d: cam.path(quad), isSeen: (r[0] - p[0]) * (s[1] - q[1]) - (r[1] - p[1]) * (s[0] - q[0]) > 0, tone: sideTone ? sideTone((d - b) / long, (a - c) / long) : side };
    });
    const runs = [false, true].map((isSeen) => parts.filter((part) => part.isSeen === isSeen).map((part) => part.d).join(" "));
    const [back, front] = [flat(put, outline, far), flat(put, outline, near)];
    // sides that face us run round the same way as the near face: they are painted last, over those that look away
    const nearSpots = outline.map(([a, b]) => cam.at(put(a, b, near)));
    const isPositive = nearSpots.reduce((sum, [x, y], i) => { const [p, q] = nearSpots[(i + 1) % nearSpots.length]; return sum + x * q - p * y; }, 0) > 0;
    const painted = [...parts.filter((part) => part.isSeen !== isPositive), ...parts.filter((part) => part.isSeen === isPositive)];
    // a side seen very flat is only a darker rim: a line along it would stand next to the outline as a second one
    const [[ax, ay], [bx, by]] = [cam.at(put(u, v, far)), cam.at(put(u, v, near))];
    const rim = inner * soften(hypot(bx - ax, by - ay), 1.7, 3);
    return (
      <>
        <path d={`${runs.join(" ")} ${front}`} {...line(outer)} />
        <path d={`${back} ${holeAt(far)}`} fill={side} fillRule="evenodd" />
        {runs.map((d, i) => <path key={i} d={d} fill={side} stroke={side} strokeWidth="0.3" />)}
        {sideTone && painted.map((part, i) => <path key={i} d={part.d} fill={part.tone} stroke={part.tone} strokeWidth="0.3" />)}
        <path d={`${front} ${holeAt(near)}`} fill={fill} fillRule="evenodd" stroke={INK} strokeWidth={rim} strokeOpacity={rim > 0.05 ? 1 : 0} strokeLinejoin="round" />
        {hole && <path d={holeAt(near)} {...line(inner)} />}
      </>
    );
  };
};
