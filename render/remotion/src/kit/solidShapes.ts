import { type Dot } from "./paperShapes";

/**
 * Solid things drawn exactly: round ones as if turned on a lathe, and flat ones with thickness. A stripe, a shade or a
 * label on them is a piece of the same surface, so it ends exactly at the edge of the thing.
 */
export type Ring = [radius: number, y: number];
export type Space = (x: number, y: number, z?: number) => Dot;
const RAD = Math.PI / 180;

/** The points of an ellipse arc round (cx, y): 0° is nearest to us, -90° left, 90° right, 180° behind. */
export const arcDots = (cx: number, [r, y]: Ring, flat: number, from = -180, to = 180, parts = 44): Dot[] =>
  Array.from({ length: parts + 1 }, (_, i) => { const a = (from + ((to - from) * i) / parts) * RAD; return [cx + Math.sin(a) * r, y + Math.cos(a) * r * flat]; });

/**
 * A piece of a turned surface, seen a little from above: `profile` = its rings from top to bottom, `flat` = how round a ring
 * looks (0 = seen from the side), `from`/`to` = the part of the front that is wanted, in degrees.
 */
export const turnedDots = (cx: number, profile: Ring[], flat: number, from = -90, to = 90): Dot[] => {
  const side = (a: number): Dot[] => profile.map(([r, y]) => [cx + Math.sin(a * RAD) * r, y + Math.cos(a * RAD) * r * flat]);
  return [...side(from), ...arcDots(cx, profile[profile.length - 1], flat, from, to, 28).slice(1, -1), ...side(to).reverse(), ...arcDots(cx, profile[0], flat, to, from, 28).slice(1, -1)];
};

/** A profile with a soft bend: `radius(p)` for p from 0 (top) to 1 (bottom). */
export const createProfile = (top: number, bottom: number, radius: (p: number) => number, parts = 14): Ring[] =>
  Array.from({ length: parts + 1 }, (_, i) => [radius(i / parts), top + ((bottom - top) * i) / parts]);

/** Part of a profile between two heights, with exact ends. */
export const cutProfile = (profile: Ring[], top: number, bottom: number): Ring[] => {
  const at = (y: number): Ring => {
    const i = Math.max(1, profile.findIndex(([, py]) => py >= y) === -1 ? profile.length - 1 : profile.findIndex(([, py]) => py >= y));
    const [[r0, y0], [r1, y1]] = [profile[i - 1], profile[i]];
    return [r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1), y];
  };
  return [at(top), ...profile.filter(([, y]) => y > top + 0.01 && y < bottom - 0.01), at(bottom)];
};

/** The outline round a set of points (convex hull): the outer line of any solid that bulges outwards everywhere. */
export const hullOf = (dots: Dot[]): Dot[] => {
  const sorted = [...dots].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (row: Dot[]) => {
    const kept: Dot[] = [];
    row.forEach((p) => {
      while (kept.length > 1) {
        const [a, b] = [kept[kept.length - 2], kept[kept.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        kept.pop();
      }
      kept.push(p);
    });
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
};

/** A smooth open line through points (Catmull-Rom), for cables, tubes and straps. */
export const curveDots = (dots: Dot[], parts = 10): Dot[] => {
  const at = (i: number) => dots[Math.min(dots.length - 1, Math.max(0, i))];
  return [...dots.slice(0, -1).flatMap((_, i) => {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return Array.from({ length: parts }, (_, k): Dot => {
      const p = k / parts;
      const mix = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * p + (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * p * p + (3 * b[n] - a[n] - 3 * c[n] + e[n]) * p * p * p);
      return [mix(0), mix(1)];
    });
  }), dots[dots.length - 1]];
};
