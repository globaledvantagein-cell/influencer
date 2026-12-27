import { BEGIN, LOOP, STARS, castAt, css, hourAt, lampAt, lightAt, moonAt, paint, sunAt, towards, windowAt } from "./dayMotion";
import { type Draw, INK, PAPER, back, ease } from "./objectStyle";
import { during, soften, tint } from "./softSteps";
import { Own } from "./ownIds";

/**
 * A small German old town on a round piece of land, through one day and night: long shadows that swing round and shorten,
 * morning light on the walls to the right, evening light on those to the left, lamps and windows that go on one by one,
 * the full moon that rises when the sun sets, stars round the pole star. A little train goes round. Light, shadows and
 * sky are computed in dayMotion.ts; the houses are real blocks. There is no painted sky: sun, moon, clouds and stars float
 * free over the town and go down behind its edge; the light on the town tells the hour.
 */
type P2 = [number, number];
const [CX, CY, K] = [100, 135, 1.07];
const at = (a: number, b: number, z = 0): P2 => [CX + (a - b) * 0.866 * K, CY + (a + b) * 0.5 * K - z * K];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const poly = (p: P2[]) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z`;
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const RAD = Math.PI / 180;
const LAND = 64;
const CLOUD = "M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z";
const smooth = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };
/** Place of sun or moon over the town; below the horizon it dives behind the piece of land. */
const placeOf = ({ el, az }: { el: number; az: number }): P2 => { const x = 100 + 82 * Math.cos(el * RAD) * Math.sin(az * RAD); const y = 94 - 88 * Math.sin(el * RAD); const k = smooth(-el / 18); return [x + (100 - x) * 0.35 * k, y + 22 * k]; };
/** Stars that are big enough for a sticker, not too near the pole star. */
const BRIGHT = STARS.filter((q) => q.r > 18 && q.r < 98).reduce((list, q) => { const at = (s: typeof q) => [s.r * Math.cos(s.a * RAD), s.r * Math.sin(s.a * RAD)]; const [x, y] = at(q); return list.every((s) => Math.hypot(at(s)[0] - x, at(s)[1] - y) > 17) ? [...list, q] : list; }, [] as typeof STARS);
type Built = { a: number; b: number; w: number; d: number; h: number; roof: number; alongA: boolean; wall: string; tile: string; isTimber?: boolean; chimney?: boolean };
const HOUSES: Built[] = [
  { a: 6, b: -44, w: 15, d: 12, h: 11, roof: 9, alongA: true, wall: "#F6D9A8", tile: "#C4513B", chimney: true }, { a: 26, b: -36, w: 13, d: 13, h: 10, roof: 9, alongA: false, wall: "#FFF6E6", tile: "#B5482F", isTimber: true },
  { a: 41, b: -16, w: 12, d: 15, h: 11, roof: 9, alongA: false, wall: "#DCE8F2", tile: "#C4513B", chimney: true }, { a: 40, b: 6, w: 13, d: 13, h: 10, roof: 9, alongA: false, wall: "#FFF6E6", tile: "#A8432F", isTimber: true },
  { a: 27, b: 27, w: 14, d: 12, h: 9, roof: 8, alongA: true, wall: "#F3C6A5", tile: "#C4513B" }, { a: 5, b: 36, w: 15, d: 12, h: 10, roof: 9, alongA: true, wall: "#FFF6E6", tile: "#B5482F", isTimber: true, chimney: true },
  { a: -18, b: 38, w: 14, d: 12, h: 9, roof: 8, alongA: true, wall: "#D9E8D4", tile: "#A8432F" }, { a: -40, b: 25, w: 13, d: 14, h: 10, roof: 9, alongA: false, wall: "#F6D9A8", tile: "#C4513B" },
  { a: -53, b: 2, w: 12, d: 14, h: 9, roof: 8, alongA: false, wall: "#FFF6E6", tile: "#B5482F", isTimber: true }, { a: -10, b: -24, w: 18, d: 11, h: 14, roof: 11, alongA: true, wall: "#FBE9C6", tile: "#8E4436", chimney: true },
];
const TREES: P2[] = [[20, 4], [16, 14], [-6, 18], [-26, 14], [32, 20], [-24, -40], [54, -2], [-58, 22], [-6, 56], [46, 26]];
const LAMPS: P2[] = [[12, -12], [14, 20], [-12, 26], [24, -18], [34, 0], [-30, 20], [-4, -8], [0, 32]];
const CHURCH = { a: -42, b: -22, w: 22, d: 13 };
const TOWER = { a: -19, b: -20.5, w: 10, d: 10, h: 26, spire: 25 };

export const DayTownObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const [sun, moon] = [sunAt(s), moonAt(s)];
  const v = towards(sun);
  const m = towards(moon);
  const light = lightAt(sun.el);
  const day = Math.max(0, Math.min(1, sun.el / 4)); // is there a sunbeam at all
  const night = Math.max(0, Math.min(1, (-sun.el - 2) / 8));
  const moonlight = night * Math.max(0, Math.min(1, moon.el / 8));
  const wall = (c: string, n: [number, number, number]) => paint(c, light, day * (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]), moonlight * Math.max(0, n[0] * m[0] + n[1] * m[1] + n[2] * m[2]));
  const [RIGHT, LEFT, TOP]: [number, number, number][] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const hour = hourAt(s);
  const dark = Math.max(night, 0);

  /* shadows: hull of the foot and of all high points moved along the light */
  const hull = (points: P2[]) => { const q = [...points].sort((p, r) => p[0] - r[0] || p[1] - r[1]); const half = (list: P2[]) => { const h: P2[] = []; for (const p of list) { while (h.length > 1) { const [x, y] = [h[h.length - 2], h[h.length - 1]]; if ((y[0] - x[0]) * (p[1] - x[1]) - (y[1] - x[1]) * (p[0] - x[0]) > 0) break; h.pop(); } h.push(p); } h.pop(); return h; }; return [...half(q), ...half(q.reverse())]; };
  const shadowOf = (cast: [number, number], points: [number, number, number][]) => poly(hull(points.map(([a, b, z]) => at(a + cast[0] * z, b + cast[1] * z))));
  const corners = (q: Built): [number, number, number][] => { const { a, b, w, d, h, roof } = q; const eaves = [[a, b], [a + w, b], [a + w, b + d], [a, b + d]].flatMap(([x, y]): [number, number, number][] => [[x, y, 0], [x, y, h]]); return [...eaves, ...(q.alongA ? [[a, b + d / 2, h + roof], [a + w, b + d / 2, h + roof]] : [[a + w / 2, b, h + roof], [a + w / 2, b + d, h + roof]]) as [number, number, number][]]; };
  const nave: Built = { ...CHURCH, h: 13, roof: 11, alongA: true, wall: "#EFE3CC", tile: "#7A4A3C" };
  const shadows = (cast: [number, number]) => [...HOUSES, nave].map((q) => shadowOf(cast, corners(q))).join("") + shadowOf(cast, [[TOWER.a, TOWER.b, 0], [TOWER.a + TOWER.w, TOWER.b, 0], [TOWER.a + TOWER.w, TOWER.b + TOWER.d, 0], [TOWER.a, TOWER.b + TOWER.d, 0], [TOWER.a, TOWER.b, TOWER.h], [TOWER.a + TOWER.w, TOWER.b, TOWER.h], [TOWER.a + TOWER.w, TOWER.b + TOWER.d, TOWER.h], [TOWER.a, TOWER.b + TOWER.d, TOWER.h], [TOWER.a + TOWER.w / 2, TOWER.b + TOWER.d / 2, TOWER.h + TOWER.spire]]) + TREES.map(([a, b]) => shadowOf(cast, range(8).flatMap((i): [number, number, number][] => { const g = (i / 8) * Math.PI * 2; return [[a + 3.6 * Math.cos(g), b + 3.6 * Math.sin(g), 7], [a + 2.4 * Math.cos(g), b + 2.4 * Math.sin(g), 11], [a, b, 0]]; }))).join("");

  let count = 0;
  const pane = (p: (u: number, z: number) => P2, u: number, z: number, glint: number, w = 2.7, h = 3.7) => { const n = count++; const lit = windowAt(n, s); return <g key={n}><path d={poly([p(u, z), p(u + w, z), p(u + w, z + h), p(u, z + h)])} fill={wall("#6F9CCB", RIGHT)} stroke={INK} strokeWidth="0.7" />{glint > 0.05 && <path d={poly([p(u, z), p(u + w, z), p(u + w, z + h), p(u, z + h)])} fill="#FFE9A8" stroke="none" opacity={glint} />}{lit > 0.02 && <path d={poly([p(u, z), p(u + w, z), p(u + w, z + h), p(u, z + h)])} fill="#FFD75E" stroke="#5A3B12" strokeWidth="0.6" opacity={lit} />}</g>; };
  // low sun mirrors itself in the panes when it stands right in front of the wall
  const glintR = day * Math.max(0, 1 - Math.abs(sun.el - 7) / 6) * Math.max(0, v[0]) * 1.2;
  const glintL = day * Math.max(0, 1 - Math.abs(sun.el - 7) / 6) * Math.max(0, v[1]) * 1.2;
  const House = ({ q }: { q: Built }) => {
    const { a, b, w, d, h, roof } = q;
    const r = (u: number, z: number) => at(a + w, b + d - u, z); // wall to the right (south-east), u from the front corner
    const l = (u: number, z: number) => at(a + u, b + d, z); // wall to the left (south-west)
    const tilt = roof / Math.hypot(roof, (q.alongA ? d : w) / 2);
    const flat = Math.sqrt(1 - tilt * tilt);
    const o1 = 1.1;
    const beams = (p: (u: number, z: number) => P2, long: number) => q.isTimber && <path d={[`M${p(0, h * 0.5)}L${p(long, h * 0.5)}`, ...[0.34, 0.67].map((k) => `M${p(long * k, 0)}L${p(long * k, h)}`), `M${p(0, h * 0.5)}L${p(long * 0.34, h)}`, `M${p(long, h * 0.5)}L${p(long * 0.67, h)}`].join("")} stroke={wall("#6B3F22", RIGHT)} strokeWidth="1.1" fill="none" />;
    return (
      <g {...line} strokeWidth="1.5">
        <path d={poly([r(0, 0), r(d, 0), r(d, h), ...(q.alongA ? [r(d / 2, h + roof)] : []), r(0, h)])} fill={wall(q.wall, RIGHT)} /><path d={poly([l(0, 0), l(w, 0), l(w, h), ...(q.alongA ? [] : [l(w / 2, h + roof)]), l(0, h)])} fill={wall(q.wall, LEFT)} />{beams(r, d)}{beams(l, w)}
        {[0.16, 0.62].flatMap((k) => [1.2, h * 0.56].map((z) => pane(r, d * k, z, glintR)))}{[0.14, 0.62].flatMap((k, i) => (i ? [1.2, h * 0.56] : [h * 0.56]).map((z) => pane(l, w * k, z, glintL)))}<path d={poly([l(w * 0.14, 0), l(w * 0.14 + 2.6, 0), l(w * 0.14 + 2.6, 4.2), l(w * 0.14, 4.2)])} fill={wall("#7A4A2A", LEFT)} strokeWidth="1" />
        {q.alongA ? <path d={poly([at(a - o1, b + d + o1, h - 0.8), at(a + w + o1, b + d + o1, h - 0.8), at(a + w + o1, b + d / 2, h + roof), at(a - o1, b + d / 2, h + roof)])} fill={wall(q.tile, [0, tilt, flat])} strokeWidth="1.7" /> : <path d={poly([at(a + w + o1, b + d + o1, h - 0.8), at(a + w + o1, b - o1, h - 0.8), at(a + w / 2, b - o1, h + roof), at(a + w / 2, b + d + o1, h + roof)])} fill={wall(q.tile, [tilt, 0, flat])} strokeWidth="1.7" />}
        {!q.alongA && <path d={poly([at(a - o1, b + d + o1, h - 0.8), at(a + w / 2, b + d + o1, h + roof), at(a + w / 2, b + d + o1, h + roof - 1.6), at(a - o1 + 1.6, b + d + o1, h - 0.8)])} fill={wall(q.tile, LEFT)} strokeWidth="1" />}{q.alongA && <path d={poly([at(a + w + o1, b - o1, h - 0.8), at(a + w + o1, b + d / 2, h + roof), at(a + w + o1, b + d / 2, h + roof - 1.6), at(a + w + o1, b - o1 + 1.6, h - 0.8)])} fill={wall(q.tile, RIGHT)} strokeWidth="1" />}
        {q.chimney && (() => { const [x, y] = at(a + w * 0.42, b + d * 0.42, h + roof * 0.95); return <g><path d={`M${x - 1.5} ${y + 2} V${y - 4.4} H${x + 1.5} V${y + 2} Z`} fill={wall("#A8553F", LEFT)} strokeWidth="1.2" />{(hour < 9 || hour > 17) && range(3).map((i) => { const k = (s * 0.021 + i / 3 + a * 0.1 + 10) % 1; return <circle key={i} cx={x + k * 9 + Math.sin(k * 6 + i) * 1.4} cy={y - 5 - k * 14} r={0.9 + k * 2.6} fill="#E8ECF4" stroke="none" opacity={(1 - k) * 0.6 * (hour < 9 ? Math.min(1, 9 - hour) : Math.min(1, hour - 17))} />; })}</g>; })()}
      </g>
    );
  };
  const Church = () => { const { a, b, w, d, h, spire } = TOWER; const r = (u: number, z: number) => at(a + w, b + d - u, z); const l = (u: number, z: number) => at(a + u, b + d, z); const tip = at(a + w / 2, b + d / 2, h + spire); const face = (p: (u: number, z: number) => P2, n: [number, number, number], key: string) => { const c = p(w / 2, h - 6.5); const [ux, uy] = [(p(1, 0)[0] - p(0, 0)[0]), (p(1, 0)[1] - p(0, 0)[1])]; const hand = (deg: number, long: number) => { const g = deg * RAD; return `M${c[0]} ${c[1]} l${(Math.sin(g) * long * ux).toFixed(2)} ${(Math.sin(g) * long * uy - Math.cos(g) * long * K).toFixed(2)}`; }; return <g key={key}><path d={poly(range(14).map((i): P2 => { const g = (i / 14) * Math.PI * 2; return [c[0] + Math.sin(g) * 3.2 * ux, c[1] + Math.sin(g) * 3.2 * uy - Math.cos(g) * 3.2 * K]; }))} fill={tint(wall(PAPER, n), "#FFF0BC", soften(dark, 0, 0.5))} strokeWidth="1" /><path d={hand((hour % 1) * 360, 2.7)} strokeWidth="0.8" /><path d={hand(hour * 30, 1.8)} strokeWidth="1.1" /><path d={poly([p(w * 0.3, 11), p(w * 0.7, 11), p(w * 0.7, 15), p(w * 0.5, 16.8), p(w * 0.3, 15)])} fill={wall("#3A4A66", n)} strokeWidth="0.9" /></g>; }; return (
    <g {...line} strokeWidth="1.6"><path d={poly([r(0, 0), r(d, 0), r(d, h), r(0, h)])} fill={wall("#EFE3CC", RIGHT)} /><path d={poly([l(0, 0), l(w, 0), l(w, h), l(0, h)])} fill={wall("#EFE3CC", LEFT)} />{face(r, RIGHT, "r")}{face(l, LEFT, "l")}
      <path d={poly([at(a + w + 0.9, b + d + 0.9, h), at(a + w + 0.9, b - 0.9, h), tip])} fill={wall("#56718A", [0.93, 0, 0.36])} /><path d={poly([at(a - 0.9, b + d + 0.9, h), at(a + w + 0.9, b + d + 0.9, h), tip])} fill={wall("#56718A", [0, 0.93, 0.36])} /><path d={`M${tip[0]} ${tip[1]} v-5 M${tip[0] - 2} ${tip[1] - 3.4} h4`} strokeWidth="1.3" stroke={tint(INK, "#D8951A", day)} /></g>
  ); };
  const Tree = ({ a, b }: { a: number; b: number }) => { const [x, y] = at(a, b); const sway = Math.sin((s / 60) * Math.PI * 2 + a) * 0.3; const lx = (v[0] - v[1]) * 0.866; const side = Math.max(-1, Math.min(1, lx * 1.6)); return <g {...line} strokeWidth="1.3"><path d={`M${x} ${y} v-6`} strokeWidth="2.6" /><circle cx={x + sway} cy={y - 10} r="5" fill={wall("#4F9B62", [0.2, 0.2, 0.3])} />{day > 0 && <circle cx={x + sway + side * 1.2} cy={y - 11} r="3" fill={wall("#8FD08A", [0.8 * Math.max(0, side), 0.8 * Math.max(0, -side), 0.5])} stroke="none" opacity={day} />}</g>; };
  // little train on its circle, twice a day round
  const cars = range(4).map((i) => { const g = ((s * 2 - i * 5.6) * Math.PI) / 180; return { i, a: 60.6 * Math.cos(g), b: 60.6 * Math.sin(g), g }; });
  const Car = ({ c }: { c: (typeof cars)[number] }) => { const [x, y] = at(c.a, c.b, 1.6); const next = at(60.6 * Math.cos(c.g + 0.05), 60.6 * Math.sin(c.g + 0.05), 1.6); const tilt = Math.atan((next[1] - y) / (next[0] - x || 0.001)) / RAD; return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${tilt.toFixed(3)})`} {...line}><rect x="-2.9" y="-4" width="5.8" height="4.6" rx="0.9" fill={wall(c.i ? "#E5484D" : "#2E6B4F", LEFT)} strokeWidth="1.1" /><path d="M-1.8 -2.8 h1.4 v1.5 h-1.4 Z M0.6 -2.8 h1.4 v1.5 h-1.4 Z" fill={tint("#BFDCFB", "#FFE08A", soften(dark, 0, 0.6))} stroke="none" /></g>; };
  type Thing = { order: number; node: React.ReactNode };
  const things: Thing[] = [
    ...HOUSES.map((q, i) => ({ order: q.a + q.w / 2 + q.b + q.d / 2, node: <House key={`h${i}`} q={q} /> })), { order: CHURCH.a + CHURCH.w / 2 + CHURCH.b + CHURCH.d / 2, node: <House key="nave" q={nave} /> }, { order: TOWER.a + TOWER.b + 10, node: <Church key="tower" /> },
    ...TREES.map(([a, b], i) => ({ order: a + b, node: <Tree key={`t${i}`} a={a} b={b} /> })), ...cars.map((c) => ({ order: c.a + c.b, node: <Car key={`c${c.i}`} c={c} /> })),
    ...LAMPS.map(([a, b], i) => ({ order: a + b, node: (() => { const [x, y] = at(a, b); const l = lampAt(i, s); return <g key={`l${i}`} {...line}><path d={`M${x} ${y} v-9`} strokeWidth="1.5" /><circle cx={x} cy={y - 10} r="1.7" fill={tint("#E8EEF6", "#FFE69A", l)} strokeWidth="1" />{l > 0.02 && <Own.circle cx={x} cy={y - 10} r="5.4" fill="url(#day-lamp)" stroke="none" opacity={l} />}</g>; })() })),
    { order: 2, node: (() => { const [x, y] = at(1, 1); return <g key="fountain" {...line} strokeWidth="1.4"><ellipse cx={x} cy={y} rx="8" ry="4.4" fill={wall("#C9BFAE", LEFT)} /><ellipse cx={x} cy={y - 1.2} rx="6.4" ry="3.3" fill={wall("#6FB4EA", TOP)} strokeWidth="1" /><path d={`M${x} ${y - 1} v-8`} strokeWidth="2.6" />{range(4).map((i) => { const k = (s / 18 + i / 4) % 1; const g = i % 2 ? 1 : -1; return <path key={i} d={`M${x} ${y - 9} q${g * (2 + (i >> 1))} -3 ${g * (3.4 + (i >> 1))} ${3 + k * 4}`} fill="none" stroke={tint(PAPER, "#9CC3EA", dark)} strokeWidth="1" opacity={0.9 * Math.min(1, 1.6 * Math.sin(k * Math.PI))} />; })}</g>; })() },
  ].sort((p, q) => p.order - q.order);
  const land = (r: number, dz = 0) => { const [x, y] = at(0, 0, dz); return { cx: x, cy: y, rx: r * 1.2247 * K, ry: r * 0.7071 * K }; };
  const cast = castAt(v);
  const [sx, sy] = placeOf(sun);
  const [mx, my] = placeOf(moon);
  const starPath = (r: number) => `${range(8).map((q) => { const l = q % 2 ? r * 0.42 : r; return `${q ? "L" : "M"}${(Math.sin(q * 45 * RAD) * l).toFixed(2)} ${(-Math.cos(q * 45 * RAD) * l).toFixed(2)}`; }).join("")}Z`;
  return (
    <g opacity={ease(time, 0, 5)} transform={`translate(100 100) scale(${(0.7 + 0.3 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><Own.radialGradient id="day-lamp"><stop offset="0" stopColor="#FFE9A8" stopOpacity="0.95" /><stop offset="1" stopColor="#FFC968" stopOpacity="0" /></Own.radialGradient><Own.clipPath id="day-land"><ellipse {...land(LAND - 0.6)} /></Own.clipPath></defs>
      <g>
        {/* stars turn round the pole star, one degree per frame */}
        {sun.el < -3 && <g fill="#FFD75E" {...line} strokeWidth="1.1"><path d={starPath(5.4)} transform={`translate(100 26) scale(${smooth((-sun.el - 4) / 4).toFixed(4)})`} />{BRIGHT.map((q, i) => { const g = (q.a - s) * RAD; const [x, y] = [100 + q.r * Math.cos(g), 26 + q.r * Math.sin(g)]; const seen = smooth((-sun.el - q.limit) / 4) * smooth((x - 7) / 9) * smooth((193 - x) / 9) * smooth((y - 7) / 9) * smooth((108 - y) / 12); return seen > 0.02 ? <path key={i} d={starPath(2.4 + q.size * 1.8)} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${seen.toFixed(4)})`} /> : null; })}</g>}
        {sun.el > -19 && <g transform={`translate(${sx.toFixed(2)} ${sy.toFixed(2)})`}>{range(10).map((i) => <path key={i} d="M0 -13.4 V-17" stroke="#F2A81D" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${i * 36 + s})`} opacity={smooth((sun.el + 2) / 10).toFixed(3)} />)}<circle r="10" fill={css([255, 138 + 78 * smooth((sun.el + 1) / 18), 74 + 24 * smooth((sun.el + 1) / 18)])} {...line} strokeWidth="2.7" /></g>}
        {moon.el > -19 && <g transform={`translate(${mx.toFixed(2)} ${my.toFixed(2)})`}><circle r="9" fill={css([255, 205 + 40 * smooth(moon.el / 12), 140 + 74 * smooth(moon.el / 12)])} {...line} strokeWidth="2.6" /><circle cx="-2.6" cy="-2" r="2" fill="#E4D3A4" /><circle cx="2.8" cy="2.6" r="1.5" fill="#E4D3A4" /><circle cx="3" cy="-3.6" r="1" fill="#E4D3A4" /></g>}
        {range(4).map((i) => { const x = ((((i * 61 + (s / LOOP) * 240) % 240) + 240) % 240) - 20; const show = Math.max(0, Math.min(1, (hour > 8 && hour < 21 ? Math.min(hour - 8, 21 - hour) / 1.6 : 0))); const big = (0.6 + 0.12 * (i % 3)) * smooth(show) * smooth((x - 18) / 18) * smooth((182 - x) / 18); return big > 0.02 ? <path key={i} d={CLOUD} fill={wall("#FFFFFF", [0.5, 0.5, 0.6])} {...line} strokeWidth="3.2" transform={`translate(${x.toFixed(2)} ${24 + ((i * 17) % 34)}) scale(${big.toFixed(4)})`} /> : null; })}
      </g>
      {/* piece of land: soil, stone, grass; ring of rails, square with cobbles */}
      <path d={(() => { const e = land(LAND); return `M${e.cx - e.rx} ${e.cy} V${e.cy + 9} A${e.rx} ${e.ry} 0 0 0 ${e.cx + e.rx} ${e.cy + 9} V${e.cy} Z`; })()} fill={wall("#8A6246", LEFT)} {...line} strokeWidth="4" /><path d={(() => { const e = land(LAND - 1); return `M${e.cx - e.rx} ${e.cy + 5} A${e.rx} ${e.ry} 0 0 0 ${e.cx + e.rx} ${e.cy + 5}`; })()} fill="none" stroke={wall("#B98E68", LEFT)} strokeWidth="1.8" />
      <ellipse {...land(LAND)} fill={wall("#86BF7C", TOP)} {...line} strokeWidth="3" />
      <Own.g clipPath="url(#day-land)"><ellipse {...land(60.6)} fill="none" stroke={wall("#B9A78E", TOP)} strokeWidth="5" /><ellipse {...land(61.4)} fill="none" stroke={wall("#5B6472", TOP)} strokeWidth="0.8" /><ellipse {...land(59.6)} fill="none" stroke={wall("#5B6472", TOP)} strokeWidth="0.8" /><ellipse {...land(33)} fill={wall("#D9CDB8", TOP)} />{[[33, 60, 0, 0], [-60, -33, 6, 6], [0, 0, 33, 60]].map(([a0, a1, b0, b1], i) => <path key={i} d={poly([at(a0, b0 - (i === 2 ? 0 : 3.4)), at(a1, b1 - (i === 2 ? 0 : 3.4)), at(a1 + (i === 2 ? 5 : 0), b1 + (i === 2 ? 0 : 3.4)), at(a0 + (i === 2 ? 5 : 0), b0 + (i === 2 ? 0 : 3.4))])} fill={wall("#D9CDB8", TOP)} />)}
        <g fill="none" stroke={INK} strokeWidth="0.6" opacity="0.2">{[11, 18, 25, 31].map((r) => <ellipse key={r} {...land(r)} strokeDasharray="4 2.4" />)}</g>
        {/* shadows of the sun, much fainter ones of the moon */}
        {sun.el > 0 && <path d={shadows(cast)} fill="#1E2C66" fillRule="nonzero" opacity={(0.34 * Math.min(1, sun.el / 4)).toFixed(3)} />}{moonlight > 0.02 && <path d={shadows(castAt(m))} fill="#0B1436" fillRule="nonzero" opacity={(0.2 * moonlight).toFixed(3)} />}
        {LAMPS.map(([a, b], i) => { const [x, y] = at(a, b); return <Own.ellipse key={i} cx={x} cy={y} rx="13" ry="7.4" fill="url(#day-lamp)" opacity={0.62 * lampAt(i, s)} />; })}
      </Own.g>
      {things.map((q) => q.node)}
      {/* swifts by day, bats at dusk */}
      {range(8).map((n) => { const [i, isDay] = [n % 4, n < 4]; const seen = isDay ? during(hour, 5.6, 18.4, 1.3) : during(hour, 18.8, 22.6, 1); if (seen <= 0) return null; const g = s * (isDay ? 0.045 : 0.065) + i * 1.7; const a = Math.sin(s * 0.5 + i * 2) * 1.6; return <path key={n} opacity={seen.toFixed(3)} d={`M-3.6 ${a} Q-1.6 -1.6 0 0 Q1.6 -1.6 3.6 ${a}`} fill="none" {...line} strokeWidth="1.3" transform={`translate(${(88 + 34 * Math.sin(g)).toFixed(2)} ${(66 + 13 * Math.sin(g * 1.7 + i)).toFixed(2)})`} />; })}
    </g>
  );
};
