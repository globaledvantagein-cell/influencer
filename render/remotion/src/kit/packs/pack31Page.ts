import { deriveZone } from "../textZone";
import type { SceneFx } from "../vfxTools";

/** What the four effects of pack 31 share: strings for paths, the free places of the page, a camera with true perspective. */
export type Dot = readonly [number, number];
export type Place = readonly [number, number, number]; // right, up, away
export const n1 = (v: number) => (Math.round(v * 10) / 10).toString();
export const open = (dots: readonly Dot[]) => (dots.length < 2 ? "" : `M${dots.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`);
export const poly = (dots: readonly Dot[]) => (dots.length < 3 ? "" : `${open(dots)}Z`);
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
export const box = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
export const hold = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
export const plainId = (id: string) => id.replace(/[^\w-]/g, "");

/** The page in pixels: where the words stand, `near` = the first free line under them, `k` = pixels per unit of the object's board. */
export const sheetOf = (zone: SceneFx["zone"], W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  return { W, H, isShort, object, k: object.size / 200, words: { left: W / 2 - text.half, right: W / 2 + text.half, top: text.top, bottom: text.bottom }, near: text.bottom + (isShort ? 18 : 10) };
};

/**
 * A camera with one true perspective. `at` = where it stands, `turn` = to the right, `tilt` = down (degrees), `zoom` = pixels of a
 * thing of size 1 at distance 1, `x`, `y` = the point of the page it looks at.
 */
export type Lens = { at: Place; turn: number; tilt: number; zoom: number; x: number; y: number };
const NEAR = 0.35;
export const cameraOf = ({ at, turn, tilt, zoom, x, y }: Lens) => {
  const [a, b] = [(tilt * Math.PI) / 180, (turn * Math.PI) / 180];
  const [ct, st, cr, sr] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
  const seen = (p: Place): Place => { const [u, v, w] = [p[0] - at[0], p[1] - at[1], p[2] - at[2]]; const [r, q] = [u * cr - w * sr, u * sr + w * cr]; return [r, v * ct + q * st, q * ct - v * st]; };
  const onPage = ([r, h, q]: Place): Dot => [x + (zoom * r) / q, y - (zoom * h) / q];
  const put = (p: Place): Dot => { const s = seen(p); return onPage([s[0], s[1], Math.max(NEAR, s[2])]); };
  /** A flat face as a path; what lies behind the camera is cut off. */
  const face = (places: readonly Place[]) => {
    const s = places.map(seen);
    if (s.every((p) => p[2] > NEAR)) return poly(s.map(onPage));
    const kept: Dot[] = [];
    s.forEach((p, i) => {
      const q = s[(i + 1) % s.length];
      if (p[2] > NEAR) kept.push(onPage(p));
      if (p[2] > NEAR !== q[2] > NEAR) { const k = (NEAR - p[2]) / (q[2] - p[2]); kept.push(onPage([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, NEAR])); }
    });
    return poly(kept);
  };
  /** A line in space, only its part before the camera. */
  const stroke = (places: readonly Place[]) => open(places.filter((p) => seen(p)[2] > NEAR).map(put));
  const sizeAt = (p: Place) => zoom / Math.max(NEAR, seen(p)[2]);
  /** SVG matrix that lays a flat drawing (units of the world, y down) on a face: `right` and `down` = directions of length 1. */
  const lay = (p: Place, right: Place, down: Place, step = 0.2) => {
    const [o, u, v] = [put(p), put([p[0] + right[0] * step, p[1] + right[1] * step, p[2] + right[2] * step]), put([p[0] + down[0] * step, p[1] + down[1] * step, p[2] + down[2] * step])];
    return `matrix(${[(u[0] - o[0]) / step, (u[1] - o[1]) / step, (v[0] - o[0]) / step, (v[1] - o[1]) / step].map((m) => m.toFixed(3)).join(" ")} ${n1(o[0])} ${n1(o[1])})`;
  };
  return { put, face, stroke, sizeAt, lay, far: (p: Place) => seen(p)[2] };
};
export type Camera = ReturnType<typeof cameraOf>;
/** The three faces of a box that look at a camera standing in front (smaller z), above, and to one side of it. */
export const boxFaces = (c: Camera, [x0, y0, z0]: Place, [x1, y1, z1]: Place, side: "left" | "right") => {
  const s = side === "right" ? x1 : x0;
  return {
    front: c.face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]),
    top: c.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]),
    side: c.face([[s, y0, z0], [s, y0, z1], [s, y1, z1], [s, y1, z0]]),
  };
};
/** The same camera, told what it looks at: `size` = pixels per unit there. */
export const lookAt = ({ goal, far, turn, tilt, size, x, y }: { goal: Place; far: number; turn: number; tilt: number; size: number; x: number; y: number }) => {
  const [a, b] = [(tilt * Math.PI) / 180, (turn * Math.PI) / 180];
  return cameraOf({ at: [goal[0] - far * Math.sin(b) * Math.cos(a), goal[1] + far * Math.sin(a), goal[2] - far * Math.cos(b) * Math.cos(a)], turn, tilt, zoom: size * far, x, y });
};
