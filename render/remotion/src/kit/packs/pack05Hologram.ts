import { EASE, swell } from "../motion";
import type { Vec3 } from "../physics";
import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A hologram is written from the foot up, layer by layer like a 3D print, and a second pass from the top down makes it real.
 * - The head glides up over all LAYERS in one soft move.
 * - A small town on the table below is built by the same plane of light. It is real geometry: solids with outward faces,
 *   turned about the upright axis, seen from 13 degrees above (depth is shortened by sin 13° = 0.22); a face is drawn only
 *   if it looks at the eye, and is as light as the cosine of its angle to the lamp.
 * Lengths are units of the object's board, time in frames (30 per second).
 */
export const LAYERS = 44;
export const BUILD = { from: 9, to: 78 };
export const SOLID = { from: 116, to: 164 };
const DRIFT = { from: 82, to: 116 };
export const TILT = 0.22;
/** 0-1: how much is written. */
export const writtenAt = (t: number) => EASE.camera(ramp(t, BUILD.from, BUILD.to));
/** 0-1: light of the writing head, and of the second pass that makes it real; both come and go softly. */
export const headLightAt = (t: number) => EASE.camera(ramp(t, BUILD.from - 2, BUILD.from + 12)) * (1 - EASE.camera(ramp(t, BUILD.to - 8, BUILD.to + 8)));
export const realLightAt = (t: number) => EASE.camera(ramp(t, SOLID.from - 4, SOLID.from + 12)) * (1 - EASE.camera(ramp(t, SOLID.to - 8, SOLID.to + 8)));
/** 0-1: how much has become real, from the top down. */
export const solidAt = (t: number) => EASE.inOut(ramp(t, SOLID.from, SOLID.to));
/** Sideways drift of five slices of light, in units: one slow breath before the picture stands. */
export const slipsAt = (t: number) => (t <= DRIFT.from || t >= DRIFT.to ? null : range(5).map((i) => (pick(i, "hgs") - 0.5) * 9 * swell((t - DRIFT.from - i * 2) / (DRIFT.to - DRIFT.from - 10))));

type Face = { points: Vec3[]; paint: string; isWindow?: boolean };
type Solid = { x: number; z: number; faces: (top: number) => Face[] };
/** Upright prism on a many-sided base, cut off at the height of the light; `narrow` = size of its upper end. */
const prism = (sides: number, rx: number, rz: number, y0: number, y1: number, paint: string, narrow = 1, turn = 0) => (top: number): Face[] => {
  const cut = Math.min(y1, top);
  if (cut <= y0 + 0.05) return [];
  const grow = mix(1, narrow, (cut - y0) / (y1 - y0));
  const ring = (k: number, y: number) => range(sides).map((i): Vec3 => { const a = ((i + 0.5) / sides) * Math.PI * 2 + turn; const q = sides === 4 ? Math.SQRT2 : 1; return [Math.cos(a) * rx * q * k, y, Math.sin(a) * rz * q * k]; });
  const [low, high] = [ring(1, y0), ring(grow, cut)];
  return [...low.map((p, i): Face => ({ points: [p, low[(i + 1) % sides], high[(i + 1) % sides], high[i]], paint })), { points: high, paint }];
};
/** Saddle roof along x. */
const saddle = (rx: number, rz: number, y0: number, y1: number, paint: string) => (top: number): Face[] => {
  const cut = Math.min(y1, top);
  if (cut <= y0 + 0.05) return [];
  const k = 1 - (cut - y0) / (y1 - y0);
  const [a, b]: Vec3[][] = [[[-rx, y0, -rz], [rx, y0, -rz], [rx, y0, rz], [-rx, y0, rz]], [[-rx, cut, -rz * k], [rx, cut, -rz * k], [rx, cut, rz * k], [-rx, cut, rz * k]]];
  return [{ points: [a[3], a[2], b[2], b[3]], paint }, { points: [a[1], a[0], b[0], b[1]], paint }, { points: [a[2], a[1], b[1], b[2]], paint: "#F2E3C6" }, { points: [a[0], a[3], b[3], b[0]], paint: "#F2E3C6" }, { points: [b[3], b[2], b[1], b[0]], paint }];
};
/** Windows in the four walls of a box, a little in front of them. */
const windows = (rx: number, rz: number, floors: number, across: number, y0: number, y1: number) => (top: number): Face[] => range(floors).flatMap((f) => {
  const [a, b] = [mix(y0, y1, (f + 0.28) / floors), mix(y0, y1, (f + 0.78) / floors)];
  if (b > top) return [];
  return range(across).flatMap((i) => {
    const [l, r] = [mix(-1, 1, (i + 0.24) / across), mix(-1, 1, (i + 0.76) / across)];
    const quad = (points: Vec3[]): Face => ({ points, paint: "#FFD257", isWindow: true });
    return [quad([[l * rx, a, rz], [r * rx, a, rz], [r * rx, b, rz], [l * rx, b, rz]]), quad([[r * rx, a, -rz], [l * rx, a, -rz], [l * rx, b, -rz], [r * rx, b, -rz]]), quad([[rx, a, r * rz], [rx, a, l * rz], [rx, b, l * rz], [rx, b, r * rz]]), quad([[-rx, a, l * rz], [-rx, a, r * rz], [-rx, b, r * rz], [-rx, b, l * rz]])];
  });
});
const WALLS = ["#FFF3DC", "#FFD9A0", "#CFE3FF", "#F7C6B4", "#E6EBF5"];
const ROOFS = ["#E23B22", "#CC2F1C", "#F06A35"];
const at = (x: number, z: number, ...parts: ((top: number) => Face[])[]): Solid => ({ x, z, faces: (top) => parts.flatMap((part) => part(top)) });
const house = (x: number, z: number, w: number, d: number, h: number, i: number) => at(x, z, prism(4, w, d, 0, h, WALLS[i % 5]), windows(w, d, h > 14 ? 2 : 1, 2, 1, h), saddle(w + 1.2, d + 1.2, h, h + d * 1.15, ROOFS[i % 3]));
const block = (x: number, z: number, w: number, d: number, h: number, i: number) => at(x, z, prism(4, w, d, 0, h, WALLS[i % 5]), windows(w, d, Math.round(h / 7), 3, 2, h - 1), prism(4, w * 0.5, d * 0.5, h, h + 4, "#9FB0CF"));
const tree = (x: number, z: number, h: number) => at(x, z, prism(5, 1.1, 1.1, 0, h * 0.3, "#8A5A33"), prism(7, h * 0.32, h * 0.32, h * 0.25, h, "#2FAE55", 0.05));
/** A town in a circle of 112: television tower and church in the middle, office blocks, houses, trees. */
const TOWN: Solid[] = [
  at(-6, -8, prism(8, 6, 6, 0, 7, "#D7DEEB", 0.6), prism(8, 3, 3, 7, 66, "#EEF2FA", 0.65), prism(10, 5, 5, 64, 70, "#8FA2C6", 1.9), prism(10, 9.500, 9.500, 70, 78, "#C9D5EA", 0.55), prism(8, 1.500, 1.500, 78, 104, "#E0402F", 0.3)),
  at(40, 10, prism(4, 7, 7, 0, 40, "#FFE7BF"), windows(7, 7, 4, 1, 4, 38), prism(4, 8, 8, 40, 68, "#2E9A78", 0.03)), at(58, 10, prism(4, 12, 6.500, 0, 17, "#FFE7BF"), windows(12, 6.500, 1, 4, 3, 16), saddle(12.500, 7.500, 17, 27, "#C23A26")),
  block(-48, -34, 11, 10, 46, 2), block(-72, 4, 10, 9, 34, 4), block(14, -58, 13, 9, 54, 1), block(48, -44, 10, 10, 38, 0),
  house(-40, 26, 12, 8, 14, 0), house(-12, 44, 10, 8, 16, 3), house(20, 52, 12, 7.500, 13, 1), house(-68, 48, 11, 8, 13, 2), house(74, 48, 11, 8, 14, 3), house(-20, 78, 12, 8, 12, 4), house(84, -22, 10, 8, 16, 1), house(-94, -22, 9, 8, 13, 0), house(38, 82, 10, 7, 12, 2),
  ...([[-30, 62, 14], [3, 24, 12], [52, 66, 15], [-54, 72, 13], [-86, 22, 14], [92, 14, 16], [-20, -40, 13], [78, -52, 15], [-78, -52, 16], [14, 88, 12], [-2, -88, 14], [64, 78, 11], [-44, 92, 12], [98, 34, 12]] as const).map(([x, z, h]) => tree(x, z, h)),
];
export const TOWN_TOP = 106;
const LAMP: Vec3 = [-0.52, 0.62, 0.59];
type SeenFace = { d: string; light: number; paint: string; isWindow: boolean };
type SeenSolid = { key: number; far: number; near: number; faces: SeenFace[] };
/** The town turned by `turn`, written up to the height `top`: solids from back to front with the faces that can be seen. */
export const townAt = (turn: number, top: number): SeenSolid[] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return TOWN.map((solid, key) => {
    const near = -solid.x * s + solid.z * c;
    const middle = [solid.x * c + solid.z * s, near];
    const faces = solid.faces(top).flatMap(({ points, paint, isWindow }): SeenFace[] => {
      const world = points.map(([x, y, z]): Vec3 => { const [px, pz] = [x + solid.x, z + solid.z]; return [px * c + pz * s, y, -px * s + pz * c]; });
      const [u, v] = [0, 1].map((i) => world[i + 1].map((q, n) => q - world[i][n]));
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      // outwards = away from the upright axis of its solid, or up
      const [mx, mz] = [0, 2].map((n) => world.reduce((sum, q) => sum + q[n], 0) / world.length);
      const out = normal[0] * (mx - middle[0]) + normal[2] * (mz - middle[1]) + normal[1];
      const long = (Math.hypot(...normal) || 1) * (out < 0 ? -1 : 1);
      // the eye looks down by the angle whose sine is TILT
      if ((normal[1] * TILT + normal[2] * Math.sqrt(1 - TILT * TILT)) / long < 0.01) return [];
      return [{ d: `M${world.map(([x, y, z]) => `${x.toFixed(1)} ${(z * TILT - y).toFixed(1)}`).join("L")}Z`, light: Math.max(0, normal.reduce((sum, q, n) => sum + q * LAMP[n], 0) / long), paint, isWindow: !!isWindow }];
    });
    return { key, near, far: Math.hypot(solid.x, solid.z), faces };
  }).sort((a, b) => a.near - b.near);
};
