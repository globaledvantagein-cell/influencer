import type { Vec3 } from "./physics";

/**
 * Space for the objects of ObjectsHome.tsx: a camera that may look from any side, flat sheets anywhere in that space on which one draws
 * as on paper, and turned bodies. A drawing on a sheet is projected point by point, so stripes, pictures and highlights end exactly
 * where the shape under them ends, also at rounded corners. x to the right, y up, z towards us; lengths in artboard units.
 */
export type Spot = [x: number, y: number];
type Look = { yaw: number; pitch: number; distance: number; zoom?: number; target: Vec3; place: Spot };

const f2 = (v: number) => (Math.abs(v) < 0.005 ? "0" : v.toFixed(2));
export const trace = (spots: Spot[], isOpen = false) => `M${spots.map(([x, y]) => `${f2(x)} ${f2(y)}`).join(" L")}${isOpen ? "" : " Z"}`;
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** Points on a rounded rectangle, clockwise; `r` may differ per corner: top left, top right, bottom right, bottom left. */
export const roundedPoints = (u0: number, v0: number, u1: number, v1: number, r: number | [number, number, number, number], steps = 7): Spot[] => {
  const [a, b, c, e] = typeof r === "number" ? [r, r, r, r] : r;
  return ([[u0 + a, v0 + a, a, 180], [u1 - b, v0 + b, b, 270], [u1 - c, v1 - c, c, 0], [u0 + e, v1 - e, e, 90]] as const).flatMap(([cu, cv, radius, from]) =>
    radius === 0 ? [[cu, cv] as Spot] : Array.from({ length: steps + 1 }, (_, k): Spot => { const w = ((from + (k * 90) / steps) * Math.PI) / 180; return [cu + Math.cos(w) * radius, cv + Math.sin(w) * radius]; }));
};

/** Cuts the corners of an open line twice, so a few points give a soft bend; its ends stay. */
export const softened = (spots: Spot[], times = 2): Spot[] => {
  if (times === 0) return spots;
  const cut = spots.slice(1).flatMap((b, i): Spot[] => { const a = spots[i]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; });
  return softened([spots[0], ...cut, spots[spots.length - 1]], times - 1);
};

/** The outline round a cloud of points: the silhouette of any body without hollows. */
export const hull = (spots: Spot[]): Spot[] => {
  const sorted = [...spots].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (a: Spot, b: Spot, c: Spot) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (points: Spot[]) => points.reduce<Spot[]>((kept, p) => { while (kept.length > 1 && turn(kept[kept.length - 2], kept[kept.length - 1], p) <= 0) kept.pop(); kept.push(p); return kept; }, []);
  return [...half(sorted).slice(0, -1), ...half(sorted.reverse()).slice(0, -1)];
};

/** Heights and radii of a turned body, from bottom to top. */
export type Profile = [height: number, radius: number][];

/** `yaw` > 0 = we stand further to the right, `pitch` > 0 = we look down. `target` (in space) appears at `place` on the artboard. */
export const look = ({ yaw, pitch, distance, zoom = 1, target, place }: Look) => {
  const [cy, sy, cp, sp] = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180), Math.cos((pitch * Math.PI) / 180), Math.sin((pitch * Math.PI) / 180)];
  /** x to the right, y up, z towards the camera, as the camera sees it */
  const seen = ([x, y, z]: Vec3): Vec3 => {
    const [dx, dy, dz] = [x - target[0], y - target[1], z - target[2]];
    const across = dx * cy - dz * sy;
    const near = dx * sy + dz * cy;
    return [across, dy * cp - near * sp, near * cp + dy * sp];
  };
  const scaleAt = (p: Vec3) => (zoom * distance) / (distance - seen(p)[2]);
  const at = (p: Vec3): Spot => { const [a, b, c] = seen(p); const s = (zoom * distance) / (distance - c); return [place[0] + a * s, place[1] - b * s]; };
  const path = (points: Vec3[], isOpen = false) => trace(points.map(at), isOpen);

  /** A flat sheet: `u` and `v` are the directions of its own x and y. */
  const sheet = (origin: Vec3, u: Vec3, v: Vec3) => {
    const to = (a: number, b: number): Vec3 => [origin[0] + u[0] * a + v[0] * b, origin[1] + u[1] * a + v[1] * b, origin[2] + u[2] * a + v[2] * b];
    const on = (a: number, b: number) => at(to(a, b));
    const line = (spots: Spot[], isOpen = true) => trace(spots.map(([a, b]) => on(a, b)), isOpen);
    return {
      to,
      on,
      line,
      rect: (u0: number, v0: number, u1: number, v1: number) => line([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], false),
      round: (u0: number, v0: number, u1: number, v1: number, r: number | [number, number, number, number]) => line(roundedPoints(u0, v0, u1, v1, r), false),
      disc: (cu: number, cv: number, ru: number, rv = ru, steps = 40) => line(Array.from({ length: steps }, (_, k): Spot => { const w = (k / steps) * Math.PI * 2; return [cu + Math.cos(w) * ru, cv + Math.sin(w) * rv]; }), false),
      arc: (cu: number, cv: number, r: number, from: number, till: number, steps = 14) => line(Array.from({ length: steps + 1 }, (_, k): Spot => { const w = ((from + ((till - from) * k) / steps) * Math.PI) / 180; return [cu + Math.cos(w) * r, cv + Math.sin(w) * r]; })),
      /** An SVG path in the sheet's own units (absolute M L H V Q C Z), projected point by point. */
      draw: (d: string) => {
        let [a, b] = [0, 0];
        return d.replace(/([MLHVQCZ])([^MLHVQCZ]*)/g, (_, command: string, rest: string) => {
          const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
          if (command === "Z") return "Z";
          const spots: Spot[] = [];
          if (command === "H") n.forEach((value) => spots.push([value, b]));
          else if (command === "V") n.forEach((value) => spots.push([a, value]));
          else for (let i = 0; i + 1 < n.length; i += 2) spots.push([n[i], n[i + 1]]);
          [a, b] = spots[spots.length - 1] ?? [a, b];
          return `${command === "H" || command === "V" ? "L" : command}${spots.map(([p, q]) => on(p, q).map(f2).join(" ")).join(" ")}`;
        });
      },
      /** Lays small things (words, signs) onto the sheet, with their origin at (a, b). */
      lay: (a: number, b: number) => {
        const [p, q, r] = [on(a, b), on(a + 1, b), on(a, b + 1)];
        return `matrix(${(q[0] - p[0]).toFixed(4)} ${(q[1] - p[1]).toFixed(4)} ${(r[0] - p[0]).toFixed(4)} ${(r[1] - p[1]).toFixed(4)} ${f2(p[0])} ${f2(p[1])})`;
      },
      /** Which way its front (u to the right, v down) looks: true if we see it. */
      isSeen: () => { const [p, q, r] = [on(0, 0), on(1, 0), on(0, 1)]; return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; },
    };
  };

  /** Silhouette of a body without hollows, given by its corner points. */
  const silhouette = (points: Vec3[]) => trace(hull(points.map(at)));

  /** A box between two corners: the paths of its sides; draw those that one sees. */
  const box = ([x0, y0, z0]: Vec3, [x1, y1, z1]: Vec3) => ({
    front: path([[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]]),
    top: path([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]),
    left: path([[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]]),
    right: path([[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]]),
  });

  /**
   * A body turned on an upright axis standing at (x, z), seen from slightly above. Its outline is worked out exactly: where the surface
   * turns away from us. Angles: 0 = right, 90 = towards us, 180 = left.
   */
  const turned = (profile: Profile, x: number, z: number, y0 = 0) => {
    const [low, high] = [profile[0][0], profile[profile.length - 1][0]];
    const radius = (h: number) => {
      for (let i = 1; i < profile.length; i++) if (h <= profile[i][0]) { const [[h0, r0], [h1, r1]] = [profile[i - 1], profile[i]]; return h1 === h0 ? r1 : r0 + ((r1 - r0) * (h - h0)) / (h1 - h0); }
      return profile[profile.length - 1][1];
    };
    const spot = (h: number, angle: number, k = 1): Spot => {
      const [px, py] = at([x, y0 + h, z]);
      const s = scaleAt([x, y0 + h, z]) * radius(h) * k;
      const w = (angle * Math.PI) / 180;
      return [px + Math.cos(w) * s, py + Math.sin(w) * s * sp];
    };
    const heights = profile.flatMap(([h], i) => (i === 0 ? [h] : Array.from({ length: 5 }, (_, k) => profile[i - 1][0] + ((h - profile[i - 1][0]) * (k + 1)) / 5)));
    const turn = (h: number) => { const e = 0.02 * (high - low || 1); const slope = (radius(Math.min(high, h + e)) - radius(Math.max(low, h - e))) / (Math.min(high, h + e) - Math.max(low, h - e)); return (Math.asin(Math.max(-1, Math.min(1, (slope * sp) / cp))) * 180) / Math.PI; };
    const arc = (h: number, from: number, till: number, k = 1, steps = 16): Spot[] => Array.from({ length: steps + 1 }, (_, i) => spot(h, from + ((till - from) * i) / steps, k));
    const edge = (side: 1 | -1) => heights.map((h) => spot(h, side > 0 ? turn(h) : 180 - turn(h)));
    const [bottomTurn, topTurn] = [turn(low), turn(high)];
    return {
      spot,
      radius,
      /** the whole body with its top and the front of its foot */
      outline: trace([...edge(-1).reverse(), ...arc(low, 180 - bottomTurn, bottomTurn), ...edge(1), ...arc(high, topTurn, -180 - topTurn)]),
      /** a part of its skin between two angles and two heights */
      skin: (from: number, till: number, h0 = low, h1 = high) => {
        const hs = [h0, ...heights.filter((h) => h > h0 && h < h1), h1];
        const limit = (h: number, a: number) => Math.min(180 - turn(h), Math.max(turn(h), a));
        return trace([...hs.map((h) => spot(h, limit(h, from))), ...arc(h1, limit(h1, from), limit(h1, till)), ...[...hs].reverse().map((h) => spot(h, limit(h, till))), ...arc(h0, limit(h0, till), limit(h0, from))]);
      },
      /** a line down its side at one angle, a little inside the outline */
      down: (angle: number, h0 = low, h1 = high, k = 1) => trace([h0, ...heights.filter((h) => h > h0 && h < h1), h1].map((h) => spot(h, angle, k)), true),
      ring: (h: number, k = 1) => trace(arc(h, 0, 352, k, 44)),
      /** the part of a ring round the body that we see */
      hoop: (h: number, from = 0, till = 180, k = 1) => trace(arc(h, Math.max(from, turn(h)), Math.min(till, 180 - turn(h)), k, 20), true),
    };
  };
  return { at, scaleAt, seen, path, sheet, silhouette, box, turned };
};
