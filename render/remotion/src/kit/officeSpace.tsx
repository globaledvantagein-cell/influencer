import React from "react";
import { INK } from "./objectStyle";
import { blend, soft } from "./calm";

/**
 * A small room in true perspective for the office objects: x to the right, y away from us, z up. A camera with any turn and pitch looks at it.
 * Bodies are built from real points, so edges that meet share their corners, sides that turn away vanish by themselves, and the light
 * (from the upper left) gives every side one of three tones.
 */
export type V = [number, number, number];
export type Pt = [number, number];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V): V => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const mixV = (a: V, b: V, p: number): V => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
const RAD = Math.PI / 180;
const f2 = (v: number) => v.toFixed(2);

export type View = ReturnType<typeof createView>;
/** `turn` > 0: we stand further right and see right sides; `pitch`: how steeply we look down; `look` is the point shown at `at`. */
export const createView = ({ turn = 0, pitch = 30, far = 900, look = [0, 0, 0] as V, at = [100, 100] as Pt, zoom = 1 }) => {
  const [ct, st, cp, sp] = [Math.cos(turn * RAD), Math.sin(turn * RAD), Math.cos(pitch * RAD), Math.sin(pitch * RAD)];
  const right: V = [ct, st, 0];
  const ahead: V = [-st * cp, ct * cp, -sp];
  const up: V = [-st * sp, ct * sp, cp];
  const eye = add(look, ahead, -far);
  const depth = (v: V) => dot(sub(v, look), ahead);
  const p = (v: V): Pt => { const r = sub(v, look); const s = (zoom * far) / (far + dot(r, ahead)); return [at[0] + dot(r, right) * s, at[1] - dot(r, up) * s]; };
  const sizeAt = (v: V) => (zoom * far) / (far + depth(v));
  const d = (points: V[], isOpen = false) => flatPath(points.map(p), isOpen);
  /** Does a face with this normal look at us? */
  const sees = (point: V, normal: V) => dot(sub(eye, point), normal) > 0;
  /** Lays a flat drawing on a surface: its origin at `o`, its x along `u`, its y (down) along `v`. Exact at `o`. */
  const lay = (o: V, u: V, v: V) => {
    const [a, b, c] = [p(o), p(add(o, u, 0.5)), p(add(o, v, 0.5))];
    const [b2, c2] = [p(add(o, u, -0.5)), p(add(o, v, -0.5))];
    return `matrix(${[b[0] - b2[0], b[1] - b2[1], c[0] - c2[0], c[1] - c2[1], a[0], a[1]].map((n) => n.toFixed(4)).join(" ")})`;
  };
  return { p, d, depth, sees, lay, sizeAt, ahead, right, up };
};
export const flatPath = (points: Pt[], isOpen = false) => (points.length ? `M${points.map(([x, y]) => `${f2(x)} ${f2(y)}`).join(" L")}${isOpen ? "" : " Z"}` : "");
/** Outline round a cloud of points. */
export const hull = (points: Pt[]): Pt[] => {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Pt[]) => { const out: Pt[] = []; for (const q of list) { while (out.length > 1 && (out[out.length - 1][0] - out[out.length - 2][0]) * (q[1] - out[out.length - 2][1]) - (out[out.length - 1][1] - out[out.length - 2][1]) * (q[0] - out[out.length - 2][0]) <= 0) out.pop(); out.push(q); } out.pop(); return out; };
  return [...half(s), ...half([...s].reverse())];
};
const areaOf = (q: Pt[]) => q.reduce((sum, a, i) => { const b = q[(i + 1) % q.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/* ---------------------------------------------------------------- light */
const LIGHT = unit([-0.55, -0.42, 0.78]);
export type Tones = { fill: string; shade: string; light: string };
const [TO_FILL, TO_LIGHT] = [0.12, 0.72]; // light on a face from which on it is no longer in shade, and from which on it is bright
/** The one of three tones a face with this normal gets. */
export const toneAt = (n: V, tones: Tones) => { const l = dot(n, LIGHT); return l > TO_LIGHT ? tones.light : l > TO_FILL ? tones.fill : tones.shade; };
/** The part of a polygon where its light (given at every corner) is above `level`: borders of tones run smoothly over a curved skin. */
const brighterThan = (points: V[], light: number[], level: number): V[] => {
  if (light.every((l) => l > level)) return points;
  return points.flatMap((p, i) => {
    const j = (i + 1) % points.length;
    const own = light[i] > level ? [p] : [];
    return light[i] > level === light[j] > level ? own : [...own, mixV(p, points[j], (level - light[i]) / (light[j] - light[i]))];
  });
};
/** The same for a flat side that may turn: the tones pass over into each other instead of switching. */
export const softTone = (n: V, tones: Tones) => { const l = dot(n, LIGHT); return l < 0.36 ? blend(soft(l, -0.12, 0.36), tones.shade, tones.fill) : blend(soft(l, 0.5, 0.86), tones.fill, tones.light); };
/** Shadow a body throws on the floor at height `floor`: the light comes from the upper left. */
export const Cast: React.FC<{ view: View; points: V[]; floor?: number; opacity?: number }> = ({ view, points, floor = 0, opacity = 0.18 }) => (
  <path d={flatPath(hull(points.map((v) => view.p([v[0] + (v[2] - floor) * 0.32 + 2, v[1] + (v[2] - floor) * 0.12 - 1.2, floor]))))} fill={INK} opacity={opacity} />
);

/* ---------------------------------------------------------------- bodies */
type Line = { outer?: number; inner?: number };
const stroke = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });

/** A box in any place: `at` takes (a, b, c) from 0 to `size`. `faces` can colour single sides: a0 a1 b0 b1 c0 c1 (the side where a = 0, ...). */
export const Cuboid: React.FC<{ view: View; at: (a: number, b: number, c: number) => V; size: V; tones: Tones; faces?: Partial<Record<"a0" | "a1" | "b0" | "b1" | "c0" | "c1", string>> } & Line> = ({ view, at, size: [A, B, C], tones, faces = {}, outer = 5, inner = 2.4 }) => {
  const middle = at(A / 2, B / 2, C / 2);
  const all = ([
    ["a0", [[0, 0, 0], [0, B, 0], [0, B, C], [0, 0, C]]], ["a1", [[A, 0, 0], [A, B, 0], [A, B, C], [A, 0, C]]],
    ["b0", [[0, 0, 0], [A, 0, 0], [A, 0, C], [0, 0, C]]], ["b1", [[0, B, 0], [A, B, 0], [A, B, C], [0, B, C]]],
    ["c0", [[0, 0, 0], [A, 0, 0], [A, B, 0], [0, B, 0]]], ["c1", [[0, 0, C], [A, 0, C], [A, B, C], [0, B, C]]],
  ] as ["a0", V[]][]).map(([name, corners]) => {
    const points = corners.map((q) => at(...q));
    const centre = mixV(points[0], points[2], 0.5);
    const raw = unit(cross(sub(points[1], points[0]), sub(points[3], points[0])));
    const normal = dot(raw, sub(centre, middle)) < 0 ? mul(raw, -1) : raw;
    return { name, points, centre, normal };
  }).filter((q) => view.sees(q.centre, q.normal));
  return (
    <>
      {outer > 0 && <path d={all.map((q) => view.d(q.points)).join(" ")} fill={INK} {...stroke(outer)} />}
      {all.map((q) => <path key={q.name} d={view.d(q.points)} fill={faces[q.name] ?? softTone(q.normal, tones)} {...stroke(inner)} />)}
    </>
  );
};
/** The plain case: a box between two corners. */
export const Box: React.FC<{ view: View; from: V; to: V; tones: Tones } & Line & { faces?: Partial<Record<"a0" | "a1" | "b0" | "b1" | "c0" | "c1", string>> }> = ({ from, to, ...rest }) => <Cuboid at={(a, b, c) => [from[0] + a, from[1] + b, from[2] + c]} size={sub(to, from)} {...rest} />;

/**
 * A skin over a row of rings (each ring has the same number of points, going round the same way): prisms, turned bodies, bent tubes. The ends
 * are closed unless `isOpen`. `isSoft` is for bodies that turn: every side has one tone, which passes over instead of switching. Sides of one tone melt together; an inner line is drawn only where the surface has a real edge.
 */
export const Loft: React.FC<{ view: View; rings: V[][]; tones: Tones; caps?: { from?: string; to?: string }; crease?: number; isOpen?: boolean; isSoft?: boolean } & Line> = ({ view, rings, tones, caps = {}, crease = 34, isOpen = false, isSoft = false, outer = 5, inner = 2.4 }) => {
  const n = rings[0].length;
  const centres = rings.map((ring) => mul(ring.reduce((s, q) => add(s, q), [0, 0, 0] as V), 1 / n));
  const limit = Math.cos(crease * RAD);
  type Side = { points: V[]; normal: V; isSeen: boolean; isFace: boolean };
  const rows = range(rings.length - 1).map((k) => range(n).map((i): Side => {
    const j = (i + 1) % n;
    const points = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]];
    const raw = cross(sub(points[2], points[0]), sub(points[3], points[1]));
    const centre = mul(points.reduce((s, q) => add(s, q), [0, 0, 0] as V), 0.25);
    const out = sub(centre, mixV(centres[k], centres[k + 1], 0.5));
    const normal = unit(dot(raw, out) < 0 ? mul(raw, -1) : raw);
    const isFace = Math.hypot(...raw) > 1e-9;
    return { points, normal, isFace, isSeen: isFace && view.sees(centre, normal) };
  }));
  /** Light at a corner of a side: sides that go on smoothly there share it. */
  const lightAt = (k: number, i: number, corner: number) => {
    const own = rows[k][i];
    const [nextRow, nextSide] = [corner < 2 ? k - 1 : k + 1, (i + (corner === 1 || corner === 2 ? 1 : n - 1)) % n];
    const near = [rows[k][nextSide], rows[nextRow]?.[i], rows[nextRow]?.[nextSide]].filter((q) => q?.isFace && dot(q.normal, own.normal) >= limit);
    return dot(unit(near.reduce((sum, q) => add(sum, q.normal), own.normal)), LIGHT);
  };
  const along = unit(sub(centres[centres.length - 1], centres[0]));
  const ends = [
    { ring: rings[0], normal: mul(along, -1), centre: centres[0], fill: caps.from, row: rows[0] },
    { ring: rings[rings.length - 1], normal: along, centre: centres[centres.length - 1], fill: caps.to, row: rows[rows.length - 1] },
  ].filter((e) => !isOpen && view.sees(e.centre, e.normal));
  const seen = rows.flat().filter((q) => q.isSeen);
  const order = range(rows.length).sort((a, b) => view.depth(mixV(centres[b], centres[b + 1], 0.5)) - view.depth(mixV(centres[a], centres[a + 1], 0.5)));
  return (
    <>
      {outer > 0 && <path d={[...seen.map((q) => view.d(q.points)), ...ends.map((e) => view.d(e.ring))].join(" ")} fill={INK} {...stroke(outer)} />}
      {order.map((k) => {
        const row = rows[k];
        const lit = row.flatMap((q, i) => (q.isSeen ? [{ points: q.points, light: range(4).map((corner) => lightAt(k, i, corner)) }] : []));
        const layers = [[tones.shade, -9, TO_FILL], [tones.fill, TO_FILL, TO_LIGHT], [tones.light, TO_LIGHT, 9]] as const;
        const byTone = layers.map(([tone, level, next]) => ({ tone, path: lit.filter((q) => q.light.some((l) => l <= next)).map((q) => brighterThan(q.points, q.light, level)).filter((points) => points.length > 2).map((points) => view.d(points)).join(" ") }));
        const edges: string[] = [];
        row.forEach((q, i) => { const next = row[(i + 1) % n]; if ((q.isSeen || next.isSeen) && dot(q.normal, next.normal) < limit) edges.push(view.d([q.points[1], q.points[2]], true)); });
        if (k > 0) row.forEach((q, i) => { const last = rows[k - 1][i]; if ((q.isSeen || last.isSeen) && dot(q.normal, last.normal) < limit) edges.push(view.d([q.points[0], q.points[1]], true)); });
        return (
          <g key={k}>
            {isSoft && row.filter((q) => q.isSeen).map((q, i) => <path key={i} d={view.d(q.points)} fill={softTone(q.normal, tones)} {...stroke(0.7, softTone(q.normal, tones))} />)}
            {!isSoft && byTone.map(({ tone, path }, i) => path && <path key={i} d={path} fill={tone} {...stroke(0.7, tone)} />)}
            {edges.length > 0 && inner > 0 && <path d={edges.join(" ")} fill="none" {...stroke(inner)} />}
          </g>
        );
      })}
      {ends.map((e, i) => <path key={i} d={view.d(e.ring)} fill={e.fill ?? softTone(e.normal, tones)} {...stroke(inner)} />)}
    </>
  );
};
/** Points of a circle round `centre`, square to `axis`; `r` can be two radii. */
export const ringOf = (centre: V, axis: V, r: number | [number, number], n = 36, first?: V): V[] => {
  const a = unit(axis);
  const u = unit(first ? sub(first, mul(a, dot(first, a))) : Math.abs(a[2]) > 0.9 ? cross([0, 1, 0], a) : cross([0, 0, 1], a));
  const v = cross(a, u);
  const [ru, rv] = typeof r === "number" ? [r, r] : r;
  return range(n).map((i) => { const q = (i / n) * 2 * Math.PI; return add(add(centre, u, Math.cos(q) * ru), v, Math.sin(q) * rv); });
};
/** A turned body: `shape` lists [way along the axis, radius]. */
export const Turned3: React.FC<{ view: View; foot: V; axis?: V; shape: [number, number][]; tones: Tones; caps?: { from?: string; to?: string }; n?: number; crease?: number } & Line> = ({ foot, axis = [0, 0, 1], shape, n = 48, ...rest }) => (
  <Loft rings={shape.map(([h, r]) => ringOf(add(foot, unit(axis), h), axis, Math.max(0.01, r), n))} {...rest} />
);
/** A bar of round section from one point to another. */
export const Rod: React.FC<{ view: View; from: V; to: V; r: number; tones: Tones; n?: number } & Line> = ({ from, to, r, n = 20, ...rest }) => <Turned3 foot={from} axis={sub(to, from)} shape={[[0, r], [Math.hypot(...sub(to, from)), r]]} n={n} {...rest} />;
/** A bent wire or tube, drawn as strokes: outline, body, shade below right, light above left. `r` in room units. */
export const Wire: React.FC<{ view: View; points: V[]; r: number; tones: Tones; outer?: number }> = ({ view, points, r, tones, outer = 5 }) => {
  const s = view.sizeAt(points[Math.floor(points.length / 2)]);
  const path = view.d(points, true);
  const w = r * 2 * s;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} stroke={INK} strokeWidth={w + outer} />
      <path d={path} stroke={tones.shade} strokeWidth={w} />
      <path d={path} stroke={tones.fill} strokeWidth={w * 0.62} transform={`translate(${f2(-w * 0.13)} ${f2(-w * 0.13)})`} />
      <path d={path} stroke={tones.light} strokeWidth={w * 0.22} transform={`translate(${f2(-w * 0.2)} ${f2(-w * 0.2)})`} />
    </g>
  );
};
/** Corners of a rounded rectangle in its own plane, from the upper left corner on; (0, 0) is its upper left corner. */
export const roundedRect = (w: number, h: number, r: number, steps = 5): Pt[] => ([[w - r, r, -90], [w - r, h - r, 0], [r, h - r, 90], [r, r, 180]] as const).flatMap(([x, y, from]) => range(steps + 1).map((k): Pt => { const a = (from + (k * 90) / steps) * RAD; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }));

/* ---------------------------------------------------------------- sheets that bend */
/**
 * A sheet of paper, cloth or tin that bends in one direction: `at` takes (u, v) from 0 to 1 and gives its place; `n` strips along v. We see its
 * front or its back strip by strip, the strips further away first. The front is the side from which v runs upwards when u runs to the right.
 * Sides that get less light than `level` darken (0.62 for sheets that lie, 0.4 for sheets that hang).
 */
export const Sheet3: React.FC<{ view: View; at: (u: number, v: number) => V; n?: number; front: string; back: string; shade?: number; level?: number; across?: number } & Line> = ({ view, at, n = 16, across = 1, front, back, shade = 0.16, level = 0.62, outer = 3.6 }) => {
  const strips = range(n).map((k) => {
    const [v0, v1] = [k / n, (k + 1) / n];
    const points = [...range(across + 1).map((i) => at(i / across, v0)), ...range(across + 1).map((i) => at(1 - i / across, v1))];
    const flat = points.map(view.p);
    const isFront = areaOf(flat) < 0;
    const [a, b, c] = [at(0, v0), at(1, v0), at(0, v1)];
    const raw = unit(cross(sub(c, a), sub(b, a)));
    const normal = dot(raw, view.ahead) > 0 ? mul(raw, -1) : raw;
    const dark = Math.max(0, level - dot(normal, LIGHT)) * shade;
    return { k, isFront, d: flatPath(flat), depth: view.depth(at(0.5, (v0 + v1) / 2)), fill: blend(Math.min(1, dark * 1.6), isFront ? front : back, "#5B6880") };
  });
  // only a sheet that shows both sides can cover itself
  if (strips.some((q) => q.isFront !== strips[0].isFront)) strips.sort((a, b) => b.depth - a.depth);
  return (
    <>
      {strips.map((q) => <path key={q.k} d={q.d} fill={INK} {...stroke(outer)} />)}
      {strips.map((q) => <path key={q.k} d={q.d} fill={q.fill} {...stroke(0.7, q.fill)} />)}
    </>
  );
};
/** Smooth curve through points (Catmull-Rom), for wires and ribbons. */
export const smooth = (points: V[], per = 6): V[] => points.flatMap((q, i) => {
  if (i === points.length - 1) return [q];
  const [a, b, c, e] = [points[Math.max(0, i - 1)], q, points[i + 1], points[Math.min(points.length - 1, i + 2)]];
  return range(per).map((k): V => { const t = k / per; const m = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t); return [m(0), m(1), m(2)]; });
});

/* ---------------------------------------------------------------- boards */
/** A body cut out of a board: `shape` in x and z, counterclockwise, between two values of y. Also for shapes with hollows. */
export const Board: React.FC<{ view: View; shape: Pt[]; y: [number, number]; tones: Tones } & Line> = ({ view, shape, y: [near, far], tones, outer = 4, inner = 1.4 }) => {
  const at = ([x, z]: Pt, y: number): V => [x, y, z];
  const sides = shape.map((a, i) => { const b = shape[(i + 1) % shape.length]; return { points: [at(a, near), at(b, near), at(b, far), at(a, far)], normal: unit([b[1] - a[1], 0, a[0] - b[0]]) }; });
  const seen = sides.map((q) => ({ ...q, isSeen: view.sees(q.points[0], q.normal) }));
  const edges = seen.filter((q, i) => { const last = seen[(i + seen.length - 1) % seen.length]; return (q.isSeen || last.isSeen) && dot(q.normal, last.normal) < 0.8; }).map((q) => view.d([q.points[0], q.points[3]], true));
  const visible = seen.filter((q) => q.isSeen).sort((a, b) => view.depth(mixV(b.points[0], b.points[2], 0.5)) - view.depth(mixV(a.points[0], a.points[2], 0.5)));
  const rim = visible.map((q) => view.d([q.points[3], q.points[2]], true)); // the far edge, so that all lines of the body are of one width and close
  const face = view.d(shape.map((q) => at(q, near)));
  return (
    <>
      <path d={[...visible.map((q) => view.d(q.points)), face].join(" ")} fill={INK} {...stroke(outer)} />
      {visible.map((q, i) => <path key={i} d={view.d(q.points)} fill={softTone(q.normal, tones)} {...stroke(0.7, softTone(q.normal, tones))} />)}
      {visible.length > 0 && <path d={[...edges, ...rim].join(" ")} fill="none" {...stroke(inner)} />}
      <path d={face} fill={softTone([0, -1, 0], tones)} {...stroke(inner)} />
    </>
  );
};
