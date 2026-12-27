import { type Dot, createView } from "./paperShapes";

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

/** The view of the small floor that most objects stand on (x right, y away, z up); its front edge lies at y = 184 on the artboard. */
export const floorView = createView({ tilt: 24, far: 640, at: [100, 184] });

/** Faces of a box that we see (x right, y away, z up), far ones first, each clockwise from its upper left. */
export type Face = { side: "front" | "left" | "right" | "top"; dots: Dot[] };
export const boxFaces = (on: Space, [x, y, z]: [number, number, number], [wide, deep, high]: [number, number, number]): Face[] => {
  const at = (u: number, v: number, w: number) => on(x + u * wide, y + v * deep, z + w * high);
  const faces: Face[] = [
    { side: "top", dots: [at(0, 1, 1), at(1, 1, 1), at(1, 0, 1), at(0, 0, 1)] },
    { side: "left", dots: [at(0, 1, 1), at(0, 0, 1), at(0, 0, 0), at(0, 1, 0)] },
    { side: "right", dots: [at(1, 0, 1), at(1, 1, 1), at(1, 1, 0), at(1, 0, 0)] },
    { side: "front", dots: [at(0, 0, 1), at(1, 0, 1), at(1, 0, 0), at(0, 0, 0)] },
  ];
  return faces.filter(({ dots }) => dots.reduce((sum, p, i) => { const q = dots[(i + 1) % 4]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) > 0.4);
};

export type Side = "top" | "bottom" | "front" | "back" | "left" | "right";
/** The faces of a block that look at us, however `on` turns it (a lid, a door): for a turned block, where `boxFaces` is only for one that stands. */
export const blockFaces = (on: Space, [x, y, z]: [number, number, number], [wide, deep, high]: [number, number, number]): { side: Side; dots: Dot[] }[] => {
  const p = (i: number, j: number, k: number) => on(x + i * wide, y + j * deep, z + k * high);
  const all: { side: Side; dots: Dot[] }[] = [
    { side: "front", dots: [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)] },
    { side: "back", dots: [p(1, 1, 0), p(0, 1, 0), p(0, 1, 1), p(1, 1, 1)] },
    { side: "top", dots: [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)] },
    { side: "bottom", dots: [p(0, 1, 0), p(1, 1, 0), p(1, 0, 0), p(0, 0, 0)] },
    { side: "left", dots: [p(0, 1, 0), p(0, 0, 0), p(0, 0, 1), p(0, 1, 1)] },
    { side: "right", dots: [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)] },
  ];
  return all.filter(({ dots }) => dots.reduce((sum, a, i) => { const b = dots[(i + 1) % 4]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0) < 0);
};
/** A board standing on the floor `view`, its foot at `foot` (y away from us), leaned back by `lean` degrees: x right, y down from `high` above the foot, z towards us. */
export const createStand = (view: Space, { x = 0, foot, high, lean = 0 }: { x?: number; foot: number; high: number; lean?: number }): Space => {
  const [sin, cos] = [Math.sin((lean * Math.PI) / 180), Math.cos((lean * Math.PI) / 180)];
  return (u, v, w = 0) => view(x + u, foot + (high - v) * sin - w * cos, (high - v) * cos + w * sin);
};
/** The first part of a line, up to the share `p` of its length: for things that are written or drawn. */
export const partOf = (dots: Dot[], p: number): Dot[] => {
  const steps = dots.slice(1).map((dot, i) => Math.hypot(dot[0] - dots[i][0], dot[1] - dots[i][1]));
  let rest = steps.reduce((sum, step) => sum + step, 0) * Math.min(1, Math.max(0, p));
  const shown: Dot[] = [dots[0]];
  for (let i = 0; i < steps.length; i++) {
    if (rest < steps[i]) { const k = rest / (steps[i] || 1); shown.push([dots[i][0] + (dots[i + 1][0] - dots[i][0]) * k, dots[i][1] + (dots[i + 1][1] - dots[i][1]) * k]); break; }
    shown.push(dots[i + 1]); rest -= steps[i];
  }
  return shown;
};

/**
 * How things come into a picture: solid from the first moment, small at the spot where they stand (or hang), then full size.
 * Nothing shines through them, and nothing starts outside the artboard. `p` from 0 to 1, for example `soft(t, 4, 18)`; spread it on a `<g>`.
 */
export const growFrom = (p: number, x: number, y: number) => ({ transform: `translate(${x} ${y}) scale(${(0.2 + 0.8 * p).toFixed(4)}) translate(${-x} ${-y})`, opacity: Math.min(1, p * 90) });
/** The same for things that grow upwards out of the ground at height `y`: walls, masts, towers. */
export const growUp = (p: number, y: number) => ({ transform: `translate(0 ${y}) scale(1 ${Math.max(0.01, p).toFixed(4)}) translate(0 ${-y})`, opacity: Math.min(1, p * 90) });
