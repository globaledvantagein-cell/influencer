/**
 * Paper, cards and booklets drawn exactly: a flat thing is described in its own measures (u to the right, v down) and a
 * `Place` puts every point of it into the picture. As the stripe, the shade and the outline of a thing all go through the
 * same place and are cut to the same rounded outline, they meet at the corners whatever the view or the bend.
 */
export type Dot = [x: number, y: number];
export type Place = (u: number, v: number) => Dot;

const fixed = (value: number) => value.toFixed(2);
export const linePath = (dots: Dot[], isOpen = false) => `M${dots.map(([x, y]) => `${fixed(x)} ${fixed(y)}`).join(" L")}${isOpen ? "" : " Z"}`;

/* ---------------------------------------------------------------- views */
/**
 * Something lying in front of us, seen from above at an angle: x to the right, y away from us, z up. `tilt` 90 = straight
 * from above. (x, y) = (0, 0) lies at `at` on the artboard; `turn` = degrees the thing is turned on the table.
 */
export const createView = ({ tilt = 66, far = 760, at = [100, 176] as Dot, turn = 0, zoom = 1 }: { tilt?: number; far?: number; at?: Dot; turn?: number; zoom?: number }) => {
  const [sin, cos] = [Math.sin((tilt * Math.PI) / 180), Math.cos((tilt * Math.PI) / 180)];
  const [turnSin, turnCos] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)];
  return (x: number, y: number, z = 0): Dot => {
    const [tx, ty] = [x * turnCos + y * turnSin, y * turnCos - x * turnSin];
    const size = (zoom * far) / (far + ty * cos - z * sin);
    return [at[0] + tx * size, at[1] - (ty * sin + z * cos) * size];
  };
};
export type View = ReturnType<typeof createView>;

/* ---------------------------------------------------------------- outlines */
type Radii = number | [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number];
/** A rectangle with round corners as a row of points, clockwise from the top left. */
export const roundRect = (u0: number, v0: number, u1: number, v1: number, radii: Radii = 0, parts = 7): Dot[] => {
  const [a, b, c, e] = typeof radii === "number" ? [radii, radii, radii, radii] : radii;
  const corner = (cu: number, cv: number, r: number, from: number): Dot[] =>
    r <= 0 ? [[cu, cv]] : Array.from({ length: parts + 1 }, (_, i) => { const angle = ((from + (90 * i) / parts) * Math.PI) / 180; return [cu + Math.cos(angle) * r, cv + Math.sin(angle) * r]; });
  return [...corner(u0 + a, v0 + a, a, 180), ...corner(u1 - b, v0 + b, b, 270), ...corner(u1 - c, v1 - c, c, 0), ...corner(u0 + e, v1 - e, e, 90)];
};
/** Points on the way from one spot to another, so that a straight line follows a bent sheet. */
export const straight = (from: Dot, to: Dot, parts = 10): Dot[] => Array.from({ length: parts + 1 }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / parts, from[1] + ((to[1] - from[1]) * i) / parts]);
/** More points on every side of an outline: what lies on a bent sheet has to bend with it. */
export const refine = (outline: Dot[], step = 6): Dot[] => outline.flatMap((dot, i) => {
  const next = outline[(i + 1) % outline.length];
  const parts = Math.max(1, Math.ceil(Math.hypot(next[0] - dot[0], next[1] - dot[1]) / step));
  return straight(dot, next, parts).slice(0, -1);
});
export const ring = (cu: number, cv: number, r: number, parts = 32): Dot[] => Array.from({ length: parts }, (_, i) => [cu + Math.cos((i / parts) * 2 * Math.PI) * r, cv + Math.sin((i / parts) * 2 * Math.PI) * r]);

/**
 * The part of `shape` that lies inside `frame` (Sutherland-Hodgman); `frame` must bulge outwards everywhere and run
 * clockwise. This is how a stripe ends exactly at the round corner it runs into, without a clip path.
 */
export const cutTo = (shape: Dot[], frame: Dot[]): Dot[] => {
  let rest = shape;
  for (let i = 0; i < frame.length && rest.length > 0; i++) {
    const [a, b] = [frame[i], frame[(i + 1) % frame.length]];
    const sideOf = (p: Dot) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) continue;
    const kept: Dot[] = [];
    rest.forEach((p, k) => {
      const q = rest[(k + 1) % rest.length];
      const [sp, sq] = [sideOf(p), sideOf(q)];
      if (sp >= 0) kept.push(p);
      if (sp >= 0 !== sq >= 0) { const share = sp / (sp - sq); kept.push([p[0] + (q[0] - p[0]) * share, p[1] + (q[1] - p[1]) * share]); }
    });
    rest = kept;
  }
  return rest;
};

/**
 * A stripe of light that passes over a thing: `way` 0 = still left of it, 1 = gone at the right; `wide` across, `lean` to the
 * side from top to bottom. Always the same number of points, so it runs smoothly. `frame` must bulge outwards everywhere.
 */
export const lightStripe = (frame: Dot[], way: number, wide: number, lean: number): Dot[] => {
  const [us, vs] = [frame.map(([u]) => u), frame.map(([, v]) => v)];
  const [left, right, top, bottom] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const start = left - wide + (right - left + wide + lean) * way;
  const levels = Array.from({ length: 17 }, (_, i) => top + ((bottom - top) * (0.5 - 0.5 * Math.cos((Math.PI * i) / 16))) * 0.998 + (bottom - top) * 0.001);
  const sides = levels.map((v) => {
    let [from, to] = [Infinity, -Infinity];
    frame.forEach((a, i) => {
      const b = frame[(i + 1) % frame.length];
      if ((a[1] - v) * (b[1] - v) > 0 || a[1] === b[1]) return;
      const u = a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]);
      from = Math.min(from, u);
      to = Math.max(to, u);
    });
    const at = start - (lean * (v - top)) / (bottom - top);
    const inside = (u: number) => Math.min(to, Math.max(from, u));
    return [v, inside(at), inside(at + wide)];
  });
  return [...sides.map(([v, , b]): Dot => [b, v]), ...sides.reverse().map(([v, a]): Dot => [a, v])];
};

/**
 * A sheet with its top right corner folded over: `outline` = the sheet without the corner, `flap` = the corner's back lying
 * on the sheet (the corner mirrored at the fold line, so its edges are as long as what is missing), `shade` = its shadow.
 */
export const foldedSheet = (width: number, height: number, fold: number, radius = 1.6) => {
  const outline: Dot[] = [...roundRect(0, 0, width, height, [radius, 0, radius, radius]).flatMap((p): Dot[] => (p[0] === width && p[1] === 0 ? [[width - fold, 0], [width, fold]] : [p]))];
  const flap: Dot[] = [[width - fold, 0], [width, fold], [width - fold + radius, fold], [width - fold + radius * 0.3, fold - radius * 0.3], [width - fold, fold - radius]];
  const shade: Dot[] = [[width - fold, 0], [width, fold], [width - fold * 0.92, fold * 1.3], [width - fold * 1.2, fold * 0.94]];
  return { outline, flap, shade };
};

/* ---------------------------------------------------------------- drawing on a sheet */
export const drawOn = (place: Place, dots: Dot[], isOpen = false) => linePath(dots.map(([u, v]) => place(u, v)), isOpen);
/** Transform that lays a flat drawing (text, a sign; its origin at (0, 0)) onto the sheet at (u, v). */
export const layOn = (place: Place, u: number, v: number, size = 1) => {
  const [x, y] = place(u, v);
  const [ax, ay] = place(u + 0.5, v);
  const [bx, by] = place(u, v + 0.5);
  return `matrix(${[(ax - x) * 2 * size, (ay - y) * 2 * size, (bx - x) * 2 * size, (by - y) * 2 * size].map((n) => n.toFixed(4)).join(" ")} ${fixed(x)} ${fixed(y)})`;
};

/* ---------------------------------------------------------------- handwriting */
/** A signature: a tall first letter, loops that get flatter, a last stroke that runs out. `share` 0 to 1 = how far it is written. */
export const signatureDots = (u: number, v: number, width: number, share: number, size = 1): Dot[] => {
  const total = 120;
  const dots: Dot[] = [];
  for (let i = 0; i <= total; i++) {
    const p = Math.min(share, i / total);
    dots.push(signatureAt(u, v, width, p, size));
    if (p >= share) break;
  }
  return dots;
};
export const signatureAt = (u: number, v: number, width: number, p: number, size = 1): Dot => {
  const turns = p * 5.6 * 2 * Math.PI;
  const height = (p < 0.12 ? 8.4 : 8.4 - 5.2 * Math.min(1, (p - 0.12) / 0.14)) * (1 - 0.45 * p) + 1.6 * Math.exp(-(((p - 0.56) / 0.05) ** 2)) * 2;
  const loop = 2.6 * (1 - 0.7 * p);
  return [u + p * width + (Math.sin(turns) - 0) * loop * size, v - (1 - Math.cos(turns)) * 0.5 * height * size + p * p * p * 2.4 * size];
};

/* ---------------------------------------------------------------- a card held in the air */
/**
 * A flat thing held up in front of us: turned round its upright axis (`yaw`), leaned back (`pitch`), rolled in the picture
 * (`roll`), all in degrees. x to the right, y down, z towards us; (0, 0, 0) lies at `at`.
 */
export const createTurn = ({ at = [100, 100] as Dot, yaw = 0, pitch = 0, roll = 0, far = 620 }: { at?: Dot; yaw?: number; pitch?: number; roll?: number; far?: number }) => {
  const [ys, yc, ps, pc, rs, rc] = [yaw, pitch, roll].flatMap((a) => [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)]);
  return (x: number, y: number, z = 0): Dot => {
    const [x1, z1] = [x * yc + z * ys, z * yc - x * ys];
    const [y1, z2] = [y * pc + z1 * ps, z1 * pc - y * ps];
    const size = far / (far - z2);
    return [at[0] + (x1 * rc - y1 * rs) * size, at[1] + (x1 * rs + y1 * rc) * size];
  };
};
/** The edge of a thing with thickness: the outline at `steps` depths, to be drawn thick in ink first and then in the colour of the edge. */
export const depths = (back: number, front: number, steps = 5) => Array.from({ length: steps + 1 }, (_, i) => back + ((front - back) * i) / steps);

/* ---------------------------------------------------------------- pages and covers that turn */
type Leaf = { angle: number; lift?: number; bend?: number; bottom?: number; wide: number; height: number; rise?: (u: number) => number };
/**
 * A leaf that turns on its spine (x = 0): `angle` 0 = lies on the right, 180 = on the left; `bend` = degrees its free edge hangs
 * behind; `lift` = height of the spine edge over the table, `bottom` = y of its lower edge, `rise` = extra height at u (the
 * arch of a thick open book).
 */
export const createLeaf = (view: View, { angle, lift = 0, bend = 0, bottom = 0, wide, height, rise }: Leaf): Place => {
  const steps = 14;
  const spots: Dot[] = [[0, lift]];
  for (let i = 0; i < steps; i++) {
    const a = ((angle - bend * ((i + 0.5) / steps)) * Math.PI) / 180;
    spots.push([spots[i][0] + (Math.cos(a) * wide) / steps, spots[i][1] + (Math.sin(a) * wide) / steps]);
  }
  return (u, v) => {
    const at = Math.min(steps, Math.max(0, (u / wide) * steps));
    const i = Math.min(steps - 1, Math.floor(at));
    const k = at - i;
    return view(spots[i][0] + (spots[i + 1][0] - spots[i][0]) * k, bottom + height - v, Math.max(0, spots[i][1] + (spots[i + 1][1] - spots[i][1]) * k) + (rise ? rise(u) : 0));
  };
};
/** The same leaf seen from its back: u counts from the free edge to the spine. */
export const backOf = (place: Place, wide: number): Place => (u, v) => place(wide - u, v);
/** Two flat axes of an isometric world: x runs down to the right, y down to the left, z up; a `Place` for each height. */
export const createIso = (at: Dot, unit: number) => (x: number, y: number, z = 0): Dot => [at[0] + (x - y) * 0.866 * unit, at[1] + (x + y) * 0.5 * unit - z * unit];
