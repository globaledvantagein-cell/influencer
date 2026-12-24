/**
 * A 5-megawatt wind turbine, calculated: the wind turns a rotor of 43.8 million kg m², the blades turn about their own
 * axis at 8 degrees per second at most, the tower is a spring of 0.32 Hz. The rotor needs almost a minute to start, and a
 * gust hardly makes it faster. Also here: the camera and the shapes in metres, so that the drawing is a true projection.
 */
const TAU = Math.PI * 2;
const RADIUS = 63;
const GEAR = 97;
const INERTIA = 38759227 + 534.1 * GEAR ** 2;
const AREA = Math.PI * RADIUS * RADIUS;
const HALF_RHO = 0.5 * 1.225;
const RATED = (12.1 * TAU) / 60; // rad/s
const BELOW = (11.4 * TAU) / 60; // up to here the torque follows the best power
const MAX_TORQUE = 43093.55 * GEAR;
const SUB = 20; // steps in 1/30 s

/** Share of the wind's power that the rotor takes, for a tip speed ratio l and a blade angle b (text-book fit). */
const powerShare = (l: number, b: number) => { if (l <= 0.3) return 0; const li = 1 / (1 / (l + 0.08 * b) - 0.035 / (b ** 3 + 1)); return Math.max(-0.05, 0.5176 * (116 / li - 0.4 * b - 5) * Math.exp(-21 / li) + 0.0068 * l); };
const BEST = (() => { let [share, at] = [0, 0]; for (let i = 0; i < 200; i++) { const l = 3 + i * 0.05; const c = powerShare(l, 0); if (c > share) [share, at] = [c, l]; } return (HALF_RHO * AREA * RADIUS ** 3 * share) / at ** 3; })();
const torqueAt = (w: number) => { const top = BEST * BELOW * BELOW; return w < BELOW ? BEST * w * w : Math.min(MAX_TORQUE, top + ((MAX_TORQUE - top) * (w - BELOW)) / (RATED * 0.985 - BELOW)); };

export type Turbine = { wind: number; rpm: number; angle: number; pitch: number; power: number; sway: number; push: number };
const simulate = (windAt: (s: number) => number, seconds: number, w0: number, pitch0: number, start: boolean): Turbine[] => {
  const rows: Turbine[] = [];
  const dt = 1 / 30 / SUB;
  const spring = TAU * 0.32;
  let [w, b, hold, angle, x, vx] = [w0, pitch0, pitch0, 0, 0, 0];
  for (let i = 0; i < seconds * 30 * SUB; i++) {
    const s = i * dt;
    const v = windAt(s);
    const l = (w * RADIUS) / v;
    const wind = HALF_RHO * AREA * v * v;
    let torque = (wind * v * powerShare(Math.max(l, 0.3), Math.max(b, 0))) / Math.max(w, 0.15);
    if (start && w < 0.35) torque = wind * RADIUS * 0.03 * Math.cos((Math.max(b, 0) * Math.PI) / 180); // standing blades
    const load = w < ((6.9 * TAU) / 60) * 0.9 ? 0 : torqueAt(w);
    w += ((torque - load) / INERTIA) * dt;
    const over = w - RATED;
    hold = Math.min(30, Math.max(0, hold + ((0.008 * 180) / Math.PI) * over * dt * 8));
    let wanted = !start || w > 0.9 * RATED ? Math.max(0, hold + ((0.35 * 180) / Math.PI) * over) : 0;
    if (start && s < 12) wanted = 90 - (90 * s) / 12;
    b += Math.min(8 * dt, Math.max(-8 * dt, wanted - b));
    angle += ((w * 180) / Math.PI) * dt;
    const push = wind * Math.min(0.9, 0.75 * (b < 1 ? 1.1 : 1) * Math.exp(-b / 9) * Math.min(1, l / 7));
    vx += (push / 4.3e5 - spring * spring * x - 2 * 0.06 * spring * vx) * dt;
    x += vx * dt;
    if (i % SUB === 0) rows.push({ wind: v, rpm: (w * 60) / TAU, angle, pitch: b, power: (load * w * 0.944) / 1e6, sway: x, push: push / 1000 });
  }
  return rows;
};

/** The gust of the design standards: first a dip, then the peak. `s` = seconds after 330 on film, seen at the rotor. */
export const gustAt = (s: number) => { const q = s - 2; return q < 0 || q > 10.5 ? 12 : 12 - 0.37 * 7.5 * Math.sin((3 * Math.PI * q) / 10.5) * (1 - Math.cos((TAU * q) / 10.5)); };

// --- the film: 0 the wind turns · 28 the nacelle follows · 120 the start · 260 a look inside · 330 the gust, twice as fast
export const TURN = [28, 116];
export const GO = 120;
export const GRID = 177; // the generator is connected
export const GUST = 330;
const LAST = 720;
const CAP = 12; // degrees per frame: three blades never seem to run backwards
const smooth = (p: number) => { const k = Math.min(1, Math.max(0, p)); return k * k * (3 - 2 * k); };

type Film = Turbine & { second: number; factor: number; seen: number };
/** One row for each film frame. `second` = real time that has passed, `seen` = angle of the rotor on the screen. */
const film = (): Film[] => {
  const begin = simulate((s) => 9 + 3 * smooth((s - 52) / 4), 80, 0.02, 90, true);
  const pre = simulate(() => 12, 150, RATED * 0.98, 3, false);
  const ready = pre[pre.length - 1];
  const gust = simulate((s) => gustAt(s - 12), 60, (ready.rpm * TAU) / 60, ready.pitch, false);
  const idle: Turbine = { ...begin[0], wind: 9, angle: 0, pitch: 90, power: 0, sway: 0, push: 0 };
  const rows: Film[] = [];
  const pick = (list: Turbine[], i: number): Turbine => { const n = Math.min(list.length - 2, Math.floor(i)); const k = Math.min(1, i - n); const [a, b] = [list[n], list[n + 1]]; const mix = (key: keyof Turbine) => a[key] + (b[key] - a[key]) * k; return { wind: mix("wind"), rpm: mix("rpm"), angle: mix("angle"), pitch: mix("pitch"), power: mix("power"), sway: mix("sway"), push: mix("push") }; };
  let [second, real, seen] = [0, 0, 0];
  for (let f = 0; f <= LAST; f++) {
    // inside the machine the process goes on quickly, but the wheels are shown at their real speed
    let row = idle;
    let factor = 1 + 26 * smooth((f - 20) / 10) - 7 * smooth((f - 110) / 10);
    let show = factor;
    if (f >= GO && f < GUST + 20) { row = pick(begin, real * 30); factor = Math.min(20, CAP / (Math.max(row.rpm, 0.01) * 0.2)); show = factor; if (f > 222) show = Math.max(1, factor * (1 - smooth((f - 222) / 22))); if (f > 318) show = 1 + smooth((f - 318) / 26); real += factor / 30; }
    if (f >= GUST) { const g = pick(gust, 360 + (f - GUST) * 2); const k = smooth((f - GUST) / 20); row = f >= GUST + 20 ? g : { ...g, wind: 12, rpm: row.rpm + (g.rpm - row.rpm) * k, pitch: row.pitch + (g.pitch - row.pitch) * k, power: row.power + (g.power - row.power) * k, sway: row.sway + (g.sway - row.sway) * k, push: row.push + (g.push - row.push) * k }; factor = 2; show = Math.min(2, 1 + smooth((f - 318) / 26)); }
    rows.push({ ...row, second, factor: show, seen });
    second += factor / 30;
    seen += row.rpm * 0.2 * show;
  }
  const zero = rows[GO].seen;
  return rows.map((r) => ({ ...r, seen: r.seen - zero }));
};
let table: Film[] | null = null;
export const filmAt = (t: number): Film => {
  table ??= film();
  if (t >= LAST) { const end = table[LAST]; const q = t - LAST; return { ...end, second: end.second + q / 15, seen: end.seen + q * 2 * 0.2 * end.rpm }; }
  const n = Math.floor(Math.max(0, t));
  const k = Math.max(0, t) - n;
  const [a, b] = [table[n], table[n + 1]];
  return Object.fromEntries((Object.keys(a) as (keyof Film)[]).map((key) => [key, a[key] + (b[key] - a[key]) * k])) as Film;
};

/** Angle between the line of sight and the rotor axis, in degrees: constant speed, 6 frames of ease at both ends. */
export const yawAt = (t: number) => { const [a, b] = TURN; const q = Math.min(b - a, Math.max(0, t - a)); const len = b - a; const way = q < 6 ? (q * q) / 12 : q > len - 6 ? len - 6 - (len - q) ** 2 / 12 : q - 3; return 62 - (32 * way) / (len - 6); };
export const windFromAt = (t: number) => 62 - 32 * smooth((t - 5) / 4);
/** The vane on the roof points into the wind before anything else moves: a damped swing with two overshoots. */
export const vaneAt = (t: number) => { const q = t - 5; return q <= 0 ? 62 : 30 + 32 * Math.exp(-0.13 * q) * (Math.cos(0.45 * q) + 0.29 * Math.sin(0.45 * q)); };
/** 1 = the brake callipers hold the ring on the tower. */
export const brakeAt = (t: number) => 1 - smooth((t - 20) / 7) + smooth((t - 116) / 5);

// ------------------------------------------------------------------ space: x right, y away from us, z up, in metres
export type P3 = [number, number, number];
export type P2 = [number, number];
export const HUB = 90;
const FAR = 420; // the camera stands this far from the tower
const EYE = 45; // and this high; it looks level, so that upright lines stay upright
export const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: P3): P3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const toEye = (p: P3): P3 => unit([-p[0], -FAR - p[1], EYE - p[2]]);
/** A camera with `k` drawing units per metre at the tower that puts the point `at` to (x, y) on the artboard. */
export const cameraAt = (k: number, at: P3, x: number, y: number) => { const s0 = (k * FAR) / (FAR + at[1]); return (p: P3): P2 => { const s = (k * FAR) / (FAR + p[1]); return [x + s * p[0] - s0 * at[0], y - s * (p[2] - EYE) + s0 * (at[2] - EYE)]; }; };
export const SUN = unit([-0.62, -0.42, 0.86]);
/** Where the shadow of a point falls on the field. */
export const shadowOf = (p: P3): P3 => [p[0] - (SUN[0] * p[2]) / SUN[2], p[1] - (SUN[1] * p[2]) / SUN[2], 0];

/** Directions of the machine head for an angle psi (degrees): into the wind, sideways to us, along the shaft (5 degrees up). */
export const headAt = (psi: number) => {
  const a = (psi * Math.PI) / 180;
  const tilt = (5 * Math.PI) / 180;
  const front: P3 = [-Math.sin(a), -Math.cos(a), 0];
  const side: P3 = [Math.cos(a), -Math.sin(a), 0];
  const shaft: P3 = [front[0] * Math.cos(tilt), front[1] * Math.cos(tilt), Math.sin(tilt)];
  return { front, side, shaft, up: unit(cross(shaft, side)) };
};
export type Head = ReturnType<typeof headAt>;

/** Blade of the 5-megawatt reference rotor: distance from the hub, depth, twist, thickness as a share of the depth. */
const BLADE = [[2.25, 3.5, 13.3, 1], [2.9, 3.54, 13.3, 1], [5.6, 3.85, 13.3, 0.85], [8.3, 4.2, 13.3, 0.6], [11.75, 4.56, 13.3, 0.42], [15.85, 4.65, 11.5, 0.38], [20, 4.46, 10.2, 0.34], [24, 4.25, 9, 0.3], [28.2, 4.01, 7.8, 0.26], [32.3, 3.75, 6.5, 0.24], [36.4, 3.5, 5.4, 0.22], [40.5, 3.26, 4.2, 0.2], [45, 2.98, 3.1, 0.18], [51, 2.62, 1.9, 0.18], [54, 2.44, 1.3, 0.18], [57, 2.24, 0.8, 0.18], [59.5, 1.95, 0.4, 0.18], [61.5, 1.45, 0.1, 0.18], [62.6, 0.8, 0, 0.18], [63, 0.15, 0, 0.18]];
export type Section = { mid: P2; lead: P2; trail: P2; lead2: P2; trail2: P2; face: number };
/**
 * Outline of one blade on the screen. Each section is an ellipse: `lead` / `trail` are its outermost points on the two
 * edges. `bend` = metres the tip gives way to the wind; `face` = how much light the visible side gets.
 */
export const bladeAt = (hub: P3, head: Head, angle: number, pitch: number, bend: number, look: (p: P3) => P2, size = 1): Section[] => {
  const a = (angle * Math.PI) / 180;
  const out = add([head.up[0] * Math.cos(a), head.up[1] * Math.cos(a), head.up[2] * Math.cos(a)], head.side, Math.sin(a));
  const along = add([-head.up[0] * Math.sin(a), -head.up[1] * Math.sin(a), -head.up[2] * Math.sin(a)], head.side, Math.cos(a));
  const at = (r: number, bow: number) => add(add(hub, out, r * size), head.shaft, -bow * size);
  return BLADE.map(([r, depth, twist, thick]) => {
    const phi = ((pitch + twist) * Math.PI) / 180;
    const bow = bend * (r / RADIUS) ** 2.2;
    const chord = add([along[0] * Math.cos(phi), along[1] * Math.cos(phi), along[2] * Math.cos(phi)], head.shaft, Math.sin(phi));
    const flat = add([-along[0] * Math.sin(phi), -along[1] * Math.sin(phi), -along[2] * Math.sin(phi)], head.shaft, Math.cos(phi));
    const spread = Math.min(1, (r - 2.25) / 12);
    const mid = add(at(r, bow), chord, -depth * size * 0.14 * spread); // the front edge stays straight, the belly is behind
    const m = look(mid);
    const step = look(at(r + 0.6, bow));
    const root = look(at(r, bow));
    const c = look(add(mid, chord, (depth / 2) * size));
    const n = look(add(mid, flat, ((depth * thick) / 2) * size));
    let q: P2 = [-(step[1] - root[1]), step[0] - root[0]];
    const len = Math.hypot(...q) || 1;
    q = [q[0] / len, q[1] / len];
    const cq = (c[0] - m[0]) * q[0] + (c[1] - m[1]) * q[1];
    const nq = (n[0] - m[0]) * q[0] + (n[1] - m[1]) * q[1];
    const w = Math.hypot(cq, nq) * (cq < 0 ? -1 : 1);
    const p = (k: number): P2 => [m[0] + q[0] * w * k, m[1] + q[1] * w * k];
    const seen = dot(flat, toEye(mid)) > 0 ? 1 : -1;
    return { mid: m, lead: p(1), trail: p(-1), lead2: p(0.35), trail2: p(-0.3), face: Math.max(0, seen * dot(flat, SUN)) };
  });
};
export const BANDS: [number, number][] = [[12, 13], [13, 15], [15, 19]]; // sections 45-51 red, 51-57 white, 57-63 red

/** Smallest outline around a cloud of points (Andrew's chain). */
export const hullOf = (points: P2[]): P2[] => {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]) => { const h: P2[] = []; for (const q of list) { while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) <= 0) h.pop(); else break; } h.push(q); } return h.slice(0, -1); };
  return [...half(p), ...half(p.reverse())];
};
/** Keeps the part of a field shape that lies in front of the camera (y > min). */
export const clipNear = (shape: P2[], min: number): P2[] => shape.flatMap((a, i) => { const b = shape[(i + 1) % shape.length]; const cut: P2 = [a[0] + ((b[0] - a[0]) * (min - a[1])) / (b[1] - a[1] || 1), min]; return a[1] >= min ? (b[1] >= min ? [a] : [a, cut]) : b[1] >= min ? [cut] : []; });

/** First stage of the gearbox: 44 teeth in the ring, 17 on the planets, 10 on the sun, so the sun turns 5.4 times as fast. */
export const TEETH = { ring: 44, planet: 17, sun: 10 };
export const gearsAt = (carrier: number) => ({ planet: carrier * (1 - TEETH.ring / TEETH.planet), sun: carrier * (1 + TEETH.ring / TEETH.sun) });
