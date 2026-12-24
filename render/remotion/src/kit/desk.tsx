import { INK } from "./objectStyle";

/**
 * A desk seen from above at an angle, and things that stand on it. Everything that lies on a table uses this one view:
 * `P` puts a point of space on the picture, `lying` lays a flat drawing on the surface, `Turned` draws a lathe-turned
 * body (stamp, push pin, chess piece), `Shadow` drops its shadow. x to the right, y away from us, z up.
 */
const TILT = (59 * Math.PI) / 180;
export const [SIN, COS] = [Math.sin(TILT), Math.cos(TILT)];
const FAR = 820;
export type Point = [number, number];
export const sizeAt = (y: number, z = 0) => FAR / (FAR + y * COS - z * SIN);
/** x to the right, y away from us, z up; in artboard units at the front edge of the desk. */
export const P = (x: number, y: number, z = 0): Point => {
  const s = sizeAt(y, z);
  return [100 + x * s, 181 - (y * SIN + z * COS) * s];
};
export const path = (points: Point[], isOpen = false) => `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" L")}${isOpen ? "" : " Z"}`;
export const flat = (x0: number, y0: number, x1: number, y1: number, z = 0) => path([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)]);
/** Transform that lays a flat drawing (origin at its middle) onto the desk at (x, y). */
export const lying = (x: number, y: number, z = 0) => {
  const [a, b] = P(x, y, z);
  const [ax, ay] = P(x + 1, y, z);
  const [bx, by] = P(x, y - 1, z);
  return `matrix(${ax - a} ${ay - b} ${bx - a} ${by - b} ${a} ${b})`;
};

/** Heights and radii of a turned body, from bottom to top. */
export type Turning = [number, number][];
const radiusAt = (shape: Turning, z: number) => {
  for (let i = 1; i < shape.length; i++) if (z <= shape[i][0]) { const p = (z - shape[i - 1][0]) / (shape[i][0] - shape[i - 1][0]); return shape[i - 1][1] + (shape[i][1] - shape[i - 1][1]) * p; }
  return shape[shape.length - 1][1];
};
/** A turned body standing at (x, y): stacked discs seen from above at the desk's angle, shaded on the right. */
export const Turned = ({ shape, x, y, z, fill, shade, light }: { shape: Turning; x: number; y: number; z: number; fill: string; shade: string; light: string }) => {
  const [from, to] = [shape[0][0], shape[shape.length - 1][0]];
  const n = Math.max(6, Math.ceil((to - from) / 1.4));
  const discs = Array.from({ length: n + 1 }, (_, i) => {
    const h = from + ((to - from) * i) / n;
    const r = radiusAt(shape, h) * sizeAt(y, z + h);
    const [cx, cy] = P(x, y, z + h);
    return { cx, cy, r };
  });
  // the visible side of the body lies on the front half of every disc
  const side = (deg: number, k = 0.98) => discs.map(({ cx, cy, r }): Point => [cx + r * k * Math.cos((deg * Math.PI) / 180), cy + r * k * SIN * Math.sin((deg * Math.PI) / 180)]);
  return (
    <>
      {discs.map((q, i) => <ellipse key={i} cx={q.cx} cy={q.cy} rx={q.r} ry={q.r * SIN} fill={INK} stroke={INK} strokeWidth="5" />)}
      {discs.map((q, i) => <ellipse key={i} cx={q.cx} cy={q.cy} rx={q.r} ry={q.r * SIN} fill={fill} />)}
      <path d={path([...side(58), ...side(30).reverse(), ...side(30), ...side(-4).reverse()])} fill={shade} stroke={shade} strokeWidth="0.8" strokeLinejoin="round" />
      <path d={path(side(138, 0.86), true)} fill="none" stroke={light} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
};

/** Shadow on the desk: light comes from the upper left, so it moves off to the right and pales as the thing rises. */
export const Shadow = ({ x, y, z, r, on = 0 }: { x: number; y: number; z: number; r: number; on?: number }) => {
  const [cx, cy] = P(x + z * 0.42 + 3, y - z * 0.2 - 2, on);
  return <ellipse cx={cx} cy={cy} rx={r * (1 + z * 0.004)} ry={r * SIN * (1 + z * 0.004)} fill={INK} opacity={0.3 / (1 + z * 0.045)} />;
};
