import React, { useId, useMemo } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { FONT } from "../theme";
import { useKitConfig } from "../clock";
import { ARRIVES, COUNTERS, onRibbon, type Plan, planFor, RIBBON, routeAt, routeLine, type Wall, wayAt, whenAt } from "./pack28Route";
import { fine, hold, keptFree, oval, poly, type Spot } from "./pack28Tools";
import { blend, bump, settleIn, soft } from "./softMotion";

/** `officeMaze`: the route, the walls and when they sink are in pack28Route.ts; here the camera and the drawing. */
type Point = readonly [number, number, number]; // right, up, away
type Eye = { put: (p: Point) => Spot; far: (p: Point) => number; x: number; size: (p: Point) => number };
/** A camera on a crane: it looks at the middle of the maze from the front, `tilt` = how steeply down, `turn` = how far round. */
const eyeOf = (plan: Plan, W: number, tilt: number, turn: number, near: number): Eye => {
  const [a, b] = [(tilt * Math.PI) / 180, (turn * Math.PI) / 180];
  const [ct, st, cr, sr] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
  const mid = (plan.rows - 1) / 2;
  const F = (W / plan.wide) * plan.far;
  const d = plan.far * near;
  const seen = ([x, y, z]: Point) => { const [u, v] = [x, z - mid]; const [r, q] = [u * cr - v * sr, u * sr + v * cr]; return [r, y * ct + q * st, d + q * ct - y * st] as const; };
  return { put: (p) => { const [r, h, q] = seen(p); return [W / 2 + (F * r) / q, (-F * h) / q]; }, far: (p) => seen(p)[2], size: (p) => F / seen(p)[2], x: d * Math.sin(b) * ct };
};
const down = (y: number, sunk: number) => Math.max(0, y - sunk);

/** Everything a wall needs: its box in the room, and a way to write on the face that looks at us. */
const HEIGHTS = { drawers: 0.6, binders: 0.66, screen: 0.72, chairs: 0.34, counter: 0.4, door: 0.78 } as const;
const DEEP = { drawers: 0.24, binders: 0.18, screen: 0.06, chairs: 0.22, counter: 0.26, door: 0.08 } as const;
const TONES = {
  drawers: ["#8FA6CF", "#6FA3F7", "#A9B8D3"], binders: ["#E8BD80", "#DDAA6A", "#E8BD80"], screen: ["#F4F0E8", "#F4F0E8", "#DCE8FA"], chairs: ["#1F6FEB", "#E0A211", "#22A05A"], counter: ["#F7EBD3", "#F7EBD3", "#F7EBD3"], door: ["#F4F0E8", "#E4EAF4", "#F7EBD3"],
} as const;
const BINDERS = ["#1F6FEB", "#DD1F26", "#22A05A", "#FFC53D", "#2C3D63", "#FFFDF6"];

const Piece: React.FC<{ wall: Wall; eye: Eye; high: number; sunk: number; light: number }> = ({ wall, eye, high, sunk, light }) => {
  const { x, z, along, kind, seed } = wall;
  const h = (HEIGHTS[kind] / 0.62) * high;
  const deep = DEEP[kind] / 2;
  const [x0, x1, z0, z1] = along === "x" ? [x - 0.47, x + 0.47, z - deep, z + deep] : [x - deep, x + deep, z - 0.47, z + 0.47];
  const s = sunk * h * 1.05;
  if (s >= h) return null;
  const tone = TONES[kind][seed % 3];
  const warm = (c: string, k = 1) => blend(c, "#FFE3A0", light * 0.6 * k);
  const e = eye.put;
  const wide = Math.max(1.6, eye.size([x, 0, z]) * 0.017);
  // the long face: seen from the front (along x) or from the side the camera is on (along z)
  const side = eye.x > x ? 1 : -1;
  const on = (u: number, v: number): Spot => (along === "x" ? e([mix(x0, x1, u), down(v * h, s), z0]) : e([side > 0 ? x1 : x0, down(v * h, s), side > 0 ? mix(z0, z1, u) : mix(z1, z0, u)]));
  const quad = (u: number, v: number, w: number, q: number) => poly([on(u, v), on(u + w, v), on(u + w, v + q), on(u, v + q)]);
  const top = down(h, s);
  const long = quad(0, 0, 1, 1);
  const end = along === "x" ? poly([e([side > 0 ? x1 : x0, 0, z0]), e([side > 0 ? x1 : x0, 0, z1]), e([side > 0 ? x1 : x0, top, z1]), e([side > 0 ? x1 : x0, top, z0])]) : poly([e([x0, 0, z0]), e([x1, 0, z0]), e([x1, top, z0]), e([x0, top, z0])]);
  const lid = poly([e([x0, top, z0]), e([x1, top, z0]), e([x1, top, z1]), e([x0, top, z1])]);
  const shadow = poly([e([x0 - 0.02, 0, z0 - 0.05]), e([x1 + 0.2, 0, z0 - 0.05]), e([x1 + 0.2, 0, z1]), e([x0 - 0.02, 0, z1])]);
  if (kind === "chairs") {
    // three seats on one steel beam, the backs to the wall
    const at = (u: number, y: number, w: number): Spot => (along === "x" ? e([mix(x0, x1, u), down(y, s), z + w]) : e([x + w * side, down(y, s), mix(z0, z1, u)]));
    return (
      <g stroke={INK} strokeWidth={wide} strokeLinejoin="round">
        <path d={shadow} fill={INK} opacity="0.13" stroke="none" />
        <path d={poly([at(0.06, 0.1 * h, 0), at(0.94, 0.1 * h, 0)], true) + [0.2, 0.8].map((u) => poly([at(u, 0, 0), at(u, 0.4 * h, 0)], true)).join("")} fill="none" strokeWidth={wide * 1.8} />
        {[0, 1, 2].map((i) => { const [a, b] = [0.04 + i * 0.325, 0.31 + i * 0.325]; return <React.Fragment key={i}><path d={poly([at(a, h * 0.5, 0.06), at(b, h * 0.5, 0.06), at(b, h * 1.15, 0.12), at(a, h * 1.15, 0.12)])} fill={warm(tone)} /><path d={poly([at(a, h * 0.5, -0.13), at(b, h * 0.5, -0.13), at(b, h * 0.5, 0.06), at(a, h * 0.5, 0.06)])} fill={warm(blend(tone, "#FFFFFF", 0.35))} /></React.Fragment>; })}
      </g>
    );
  }
  return (
    <g stroke={INK} strokeWidth={wide} strokeLinejoin="round" opacity={(1 - soft(sunk, 0.78, 0.94)).toFixed(3)}>
      <path d={shadow} fill={INK} opacity="0.13" stroke="none" />
      <path d={end} fill={warm(blend(tone, INK, 0.26), 0.6)} />
      <path d={long} fill={warm(along === "x" ? tone : blend(tone, INK, 0.12))} />
      <path d={lid} fill={warm(blend(tone, "#FFFFFF", 0.5))} />
      {kind === "drawers" && <>
        <path d={[0, 1].flatMap((i) => [0, 1, 2].map((j) => quad(0.04 + i * 0.48, 0.05 + j * 0.315, 0.44, 0.27))).join("")} fill="none" strokeWidth={wide * 0.6} />
        <path d={[0, 1].flatMap((i) => [0, 1, 2].map((j) => quad(0.16 + i * 0.48, 0.2 + j * 0.315, 0.2, 0.06))).join("")} fill="#FFFDF6" strokeWidth={wide * 0.45} />
        <path d={[0, 1].flatMap((i) => [0, 1, 2].map((j) => poly([on(0.19 + i * 0.48, 0.13 + j * 0.315), on(0.33 + i * 0.48, 0.13 + j * 0.315)], true))).join("")} fill="none" strokeWidth={wide * 0.9} />
      </>}
      {kind === "binders" && <>
        <path d={quad(0.04, 0.06, 0.92, 0.4) + quad(0.04, 0.53, 0.92, 0.4)} fill="#7A5230" strokeWidth={wide * 0.6} />
        {BINDERS.map((c, n) => <path key={c} d={[0, 1].flatMap((j) => range(9).filter((i) => (i * 5 + j * 2 + seed) % 6 === n).map((i) => quad(0.06 + i * 0.098, 0.07 + j * 0.47, 0.088, 0.32 + 0.04 * ((i + seed) % 3)))).join("")} fill={warm(c)} strokeWidth={wide * 0.4} />)}
        <path d={[0, 1].flatMap((j) => range(9).map((i) => poly([on(0.104 + i * 0.098, 0.14 + j * 0.47), on(0.104 + i * 0.098, 0.17 + j * 0.47)], true))).join("")} fill="none" strokeWidth={wide * 0.8} />
      </>}
      {kind === "screen" && <>
        <path d={quad(0.03, 0, 0.94, 0.3)} fill={warm("#BFD6F2")} strokeWidth={wide * 0.5} />
        <path d={quad(0.12, 0.42, 0.22, 0.42) + quad(0.42, 0.5, 0.18, 0.32) + quad(0.68, 0.4, 0.2, 0.44)} fill="#FFFFFF" strokeWidth={wide * 0.5} />
        <path d={[0.7, 0.62, 0.54].map((v) => poly([on(0.15, v), on(0.31, v)], true)).join("") + [0.72, 0.64].map((v) => poly([on(0.45, v), on(0.57, v)], true)).join("") + [0.62, 0.54, 0.47].map((v) => poly([on(0.71, v), on(0.85, v)], true)).join("")} stroke="#6FA3F7" fill="none" strokeWidth={wide * 0.7} /><path d={quad(0.7, 0.7, 0.16, 0.1)} fill="#DD1F26" stroke="none" />
      </>}
      {kind === "door" && <>
        <path d={quad(0.2, 0, 0.6, 0.9)} fill={warm("#C08A4E")} strokeWidth={wide * 0.9} /><path d={quad(0.3, 0.5, 0.4, 0.3)} fill={warm("#DCE8FA")} strokeWidth={wide * 0.6} /><path d={quad(0.68, 0.36, 0.07, 0.07)} fill="#FFC53D" strokeWidth={wide * 0.5} /><path d={quad(0.03, 0.5, 0.12, 0.14)} fill="#1F6FEB" strokeWidth={wide * 0.4} />
      </>}
      {kind === "counter" && <>
        <path d={quad(0.04, 0.08, 0.92, 0.7)} fill={warm("#E8BD80")} strokeWidth={wide * 0.6} /><path d={[0.27, 0.5, 0.73].map((u) => poly([on(u, 0.08), on(u, 0.78)], true)).join("")} fill="none" strokeWidth={wide * 0.6} />
      </>}
    </g>
  );
};

/** A sign on a post beside its counter. Its lamp is red until the light has been there, then the whole sign goes green. */
const Sign: React.FC<{ word: string; at: Spot; unit: number; lift: number; done: number; W: number; sunk: number }> = ({ word, at, unit, lift, done, W, sunk }) => {
  const w = unit * (0.42 + word.length * 0.114);
  const h = unit * 0.31;
  const x = hold(at[0], w / 2 + 18, W - w / 2 - 18);
  const y = at[1] - lift + sunk;
  const tone = blend("#1F6FEB", "#22A05A", done);
  const e = unit * 0.02;
  return (
    <g stroke={INK} strokeWidth={Math.max(2, e)} strokeLinejoin="round">
      <path d={`M${fine(at[0])} ${fine(at[1])}V${fine(y)}`} strokeWidth={e * 3.4} /><path d={`M${fine(at[0])} ${fine(at[1])}V${fine(y)}`} stroke="#9AA3B2" strokeWidth={e * 1.6} />
      <rect x={fine(x - w / 2 + e * 2)} y={fine(y - h / 2 + e * 2.6)} width={fine(w)} height={fine(h)} rx={e * 2.6} fill={INK} />
      <rect x={fine(x - w / 2)} y={fine(y - h / 2)} width={fine(w)} height={fine(h)} rx={e * 2.6} fill={tone} />
      <circle cx={fine(x - w / 2 + h * 0.52)} cy={fine(y)} r={fine(h * 0.32)} fill="#FFFFFF" />
      <circle cx={fine(x - w / 2 + h * 0.52)} cy={fine(y)} r={fine(h * 0.17 * (1 - done))} fill="#DD1F26" stroke="none" />
      <path d={`M${fine(x - w / 2 + h * 0.36)} ${fine(y)}l${fine(h * 0.12)} ${fine(h * 0.13)}l${fine(h * 0.22)} ${fine(-h * 0.26)}`} pathLength="1" strokeDasharray="1" strokeDashoffset={(1 - done).toFixed(3)} opacity={done > 0 ? 1 : 0} stroke="#17804A" strokeWidth={e * 3} fill="none" />
      <text x={fine(x + h * 0.36)} y={fine(y + h * 0.27)} textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize={fine(h * 0.78)} fill="#FFFFFF" stroke="none">{word}</text>
    </g>
  );
};

/** What grows on the square: lime trees in tubs, benches, a table; each stands on a true shadow. */
const Grown: React.FC<{ eye: Eye; at: Spot; kind: "tree" | "bench" | "tub"; k: number; seed: number }> = ({ eye, at: [x, z], kind, k, seed }) => {
  if (k <= 0.01) return null;
  const [px, py] = eye.put([x, 0, z]);
  const u = eye.size([x, 0, z]) * k;
  const e = Math.max(1.6, u * 0.018);
  const shade = poly(range(16).map((i): Spot => { const a = (i / 16) * Math.PI * 2; return eye.put([x + 0.24 + Math.cos(a) * (kind === "tree" ? 0.42 : 0.3) * k, 0, z - 0.1 + Math.sin(a) * 0.22 * k]); }));
  if (kind === "bench") return (
    <g stroke={INK} strokeWidth={e}>
      <path d={shade} fill="#C98A3A" opacity="0.35" stroke="none" />
      <g transform={`translate(${fine(px)} ${fine(py)}) scale(${(u / 100).toFixed(3)})`} strokeWidth="2.4"><path d="M-26 0V-15M26 0V-15" strokeWidth="6" /><path d="M-34 -14H34V-9H-34ZM-34 -21H34V-16H-34Z" fill="#DDAA6A" /><path d="M-34 -38H34V-32H-34ZM-34 -30H34V-24H-34Z" fill="#E8BD80" /></g>
    </g>
  );
  const balls: [number, number, number][] = [[0, -78, 24], [-19, -62, 20], [19, -63, 21], [0, -54, 21]];
  const crown = (q: number, dx: number, dy: number) => balls.map(([a, b, r]) => oval(a + dx, b + dy, r * q)).join("");
  return (
    <g stroke={INK}>
      <path d={shade} fill="#C98A3A" opacity="0.35" stroke="none" />
      <g transform={`translate(${fine(px)} ${fine(py)}) scale(${((u / 100) * (kind === "tub" ? 0.62 : 1)).toFixed(3)})`} strokeWidth="2.8">
        <path d="M-15 0L-18 -20H18L15 0Z" fill="#D9772E" /><path d="M-20 -25H20V-19H-20Z" fill="#F0A15E" /><path d="M-3 -24V-50H3V-24Z" fill="#8A5A2B" />
        <path d={crown(1, 0, 0)} strokeWidth="6" /><path d={crown(1, 0, 0)} fill="#1D8F50" stroke="none" /><path d={crown(0.78, -3, -4)} fill="#3DBB74" stroke="none" />
        <path d={range(7).map((i) => oval(-20 + pick(i + seed, "ox") * 40, -92 + pick(i + seed, "oy") * 42, 2.6)).join("")} fill={kind === "tub" ? "#FFC53D" : "#A5E6BF"} stroke="none" />
      </g>
    </g>
  );
};

/** With the last walls gone the town outside can be seen: pale gables, a hedge along the edge of the square. */
const Outside: React.FC<{ eye: Eye; plan: Plan; t: number }> = ({ eye, plan, t }) => {
  const z = plan.rows - 0.42;
  const e = eye.put;
  const k = (x: number, late: number) => settleIn(t - late - Math.abs(x) * (plan.rows > 2 ? 6 : 3), 44);
  const step = 0.62;
  const many = Math.round((plan.right - plan.left + 4) / step);
  const roofs = range(many).map((i) => {
    const x = plan.left - 2 + i * step;
    const h = plan.high * (0.6 + pick(i, "rf") * 0.5) * k(x, 6);
    const w = step * (0.96 + pick(i, "rw") * 0.1);
    const g = plan.high * 0.36 * k(x, 6);
    return i % 3 === 1 ? poly([e([x, 0, z + 0.5]), e([x, h, z + 0.5]), e([x + 0.08, h + g * 0.6, z + 0.5]), e([x + w - 0.08, h + g * 0.6, z + 0.5]), e([x + w, h, z + 0.5]), e([x + w, 0, z + 0.5])]) : poly([e([x, 0, z + 0.5]), e([x, h, z + 0.5]), e([x + w / 2, h + g, z + 0.5]), e([x + w, h, z + 0.5]), e([x + w, 0, z + 0.5])]);
  }).join("");
  const panes = range(many).flatMap((i) => { const x = plan.left - 2 + i * step; const h = k(x, 14); return [0.26, 0.62].flatMap((u) => [0.5, 0.78].map((v) => poly([e([x + step * u, plan.high * v * h, z + 0.5]), e([x + step * (u + 0.16), plan.high * v * h, z + 0.5]), e([x + step * (u + 0.16), plan.high * (v + 0.16) * h, z + 0.5]), e([x + step * u, plan.high * (v + 0.16) * h, z + 0.5])]))); }).join("");
  const bushes = range(many * 3).map((i) => { const x = plan.left - 2 + (i * step) / 3; const [px, py] = e([x, 0, z]); const r = eye.size([x, 0, z]) * (0.12 + pick(i, "hd") * 0.05) * k(x, 0); return oval(px, py - r * 0.5, r); }).join("");
  return (
    <g opacity={soft(t, 0, 24)}>
      <path d={roofs} fill="#E6DFF2" stroke="#A9A6CC" strokeWidth="3" /><path d={panes} fill="#FFE9B0" stroke="#A9A6CC" strokeWidth="1.6" />
      <path d={bushes} fill={INK} stroke={INK} strokeWidth="6" /><path d={bushes} fill="#35B26B" />
    </g>
  );
};

export const OfficeMaze: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx(fx, 24);
  const free = useMemo(() => keptFree(zone, W, H), [W, H, zone]);
  if (!isOn) return null;
  const { isShort } = free;
  const plan = planFor(isShort);
  const u = wayAt(isShort, t);
  const arrives = isShort ? ARRIVES.short : ARRIVES.long;
  const open = soft(t, arrives - 8, arrives + 54); // the square
  const crane = soft(t, 0, arrives + 30);
  const eyeRaw = eyeOf(plan, W, mix(plan.tilt[0], plan.tilt[1], crane), mix(-14, 1.5, crane) * (isShort ? 1 : 0.45) + Math.sin(t / 95) * 1.2 * open, mix(0.8, 1, crane));
  // the highest things stay just below the words: the picture hangs from that line
  const back = plan.rows - 0.5;
  const tops = range(9).map((i) => eyeRaw.put([mix(plan.left, plan.right, i / 8) * 0.5, plan.high * mix(1.2, 1.55, crane), back])[1]);
  const high = tops.reduce((s, y) => s + Math.exp(-y / 24), 0);
  const rise = free.text[3] + (isShort ? 26 : 12) + 24 * Math.log(high / tops.length) + 14;
  const eye: Eye = { ...eyeRaw, put: (p) => { const [x, y] = eyeRaw.put(p); return [x, y + rise]; } };
  const e = eye.put;

  // the light
  const goal = plan.square;
  const [rx, rz] = routeAt(plan.cells, u);
  const home = soft(t, arrives - 6, arrives + 36);
  const ball: Spot = [mix(rx, goal[0], home), mix(rz, goal[1], home)];
  const hover = 0.2 + 0.03 * Math.sin(t / 13) + 0.12 * home;
  const [bx, by] = e([ball[0], hover, ball[1]]);
  const [gx, gy] = e([ball[0], 0, ball[1]]);
  const unit = eye.size([ball[0], 0.2, ball[1]]);
  const comes = soft(t, 2, 20);

  const [L, R, N, B] = [plan.left - 4, plan.right + 4, isShort ? -2.6 : -1.9, plan.rows - 0.42];
  const floor = poly([e([L, 0, N]), e([R, 0, N]), e([R, 0, B]), e([L, 0, B])]);
  const ring = (r: number, c: Spot = goal) => poly(range(40).map((i): Spot => { const a = (i / 40) * Math.PI * 2; return e([hold(c[0] + Math.cos(a) * r, L, R), 0, hold(c[1] + Math.sin(a) * r, N, B)]); }));
  const tiles = range(Math.round((R - L) * 2) + 1).map((i) => poly([e([L + i / 2, 0, N]), e([L + i / 2, 0, B])], true)).join("") + range(Math.floor((B - N) * 2) + 1).map((i) => poly([e([L, 0, B - i / 2]), e([R, 0, B - i / 2])], true)).join("");
  const checks = range(Math.round(R - L)).flatMap((i) => range(Math.floor(B - N)).filter((j) => (i + j) % 2 === 0).map((j) => poly([e([L + i, 0, B - j]), e([L + i + 1, 0, B - j]), e([L + i + 1, 0, B - j - 1]), e([L + i, 0, B - j - 1])]))).join("");
  const sun = (n: number, r0: number, r1: number) => range(n).map((i) => { const a = (i / n) * Math.PI * 2; const g = Math.PI / n; const at = (r: number, q: number): Spot => e([goal[0] + Math.cos(q) * r, 0, goal[1] + Math.sin(q) * r]); return poly([at(r0, a - g * 0.7), at(r1, a), at(r0, a + g * 0.7)]); }).join("");
  const come = (x: number, z: number, seed: number) => 1 - settleIn(t - Math.abs(x) * 1.6 - (plan.rows - z) * 2 - pick(seed, "up") * 5, 26);
  const light = (x: number, z: number) => Math.exp(-(((x - ball[0]) ** 2 + (z - ball[1]) ** 2) / 0.9)) * comes * (1 - home);

  type Item = { far: number; draw: React.ReactNode };
  const items: Item[] = [];
  for (const w of plan.walls) {
    const sunk = Math.max(come(w.x, w.z, w.seed), soft(t, w.sinks, w.sinks + 26));
    if (sunk > 0.94) continue;
    const [px] = e([w.x, 0, w.z]);
    if (px < -160 || px > W + 160) continue;
    items.push({ far: eye.far([w.x, 0, w.z]), draw: <Piece key={`${w.x} ${w.z} ${w.along}`} wall={w} eye={eye} high={plan.high} sunk={sunk} light={light(w.x, w.z)} /> });
  }
  const done = plan.stops.map((s) => { const at = whenAt(isShort, s - 0.25); return soft(t, at, at + 16); });
  COUNTERS.forEach((word, i) => {
    const [cx, cz] = plan.cells[plan.stops[i]];
    const p: Point = [cx, 0, cz + 0.5];
    const unitAt = eye.size(p);
    const up = 1 - come(cx, cz, i);
    items.push({ far: eye.far(p) - 0.3, draw: <g key={word} opacity={up.toFixed(3)}><Sign word={word} at={e(p)} unit={unitAt * (isShort ? 1.12 : 1.2)} lift={unitAt * plan.high * 1.35} done={done[i]} W={W} sunk={(1 - up) * 60} /></g> });
  });
  const greens: { at: Spot; kind: "tree" | "bench" | "tub" }[] = isShort
    ? [{ at: [-2.1, 2.2], kind: "tree" }, { at: [2.15, 1.2], kind: "tree" }, { at: [-1.5, 1.35], kind: "bench" }, { at: [1.35, 2.75], kind: "bench" }, { at: [-0.45, 3.15], kind: "tree" }, { at: [-1.1, 0.35], kind: "tub" }, { at: [1.75, 0.45], kind: "tub" }, { at: [-3.2, 1.2], kind: "tree" }, { at: [3.3, 2.6], kind: "tree" }]
    : [[-6.4, 0.9, "tree"], [-3.9, 0.2, "bench"], [-1.6, 1.2, "tub"], [1.9, 1.1, "tub"], [4.1, 0.1, "bench"], [6.3, 0.9, "tree"], [-8.2, 0.4, "tree"], [8.2, 0.4, "tree"], [-5.2, -0.4, "tub"], [5.4, -0.5, "tub"]].map(([x, z, kind]) => ({ at: [x, z] as Spot, kind: kind as "tree" }));
  greens.forEach(({ at, kind }, i) => { const k = settleIn(t - arrives - 26 - Math.hypot(at[0] - goal[0], at[1] - goal[1]) * (isShort ? 8 : 4), 34); if (k > 0) items.push({ far: eye.far([at[0], 0, at[1]]), draw: <Grown key={`g${i}`} eye={eye} at={at} kind={kind} k={k} seed={i * 9} /> }); });
  items.push({
    far: eye.far([ball[0], 0, ball[1]]) - 0.1,
    draw: (
      <g key="ball" opacity={comes.toFixed(3)}>
        <circle cx={fine(bx)} cy={fine(by)} r={fine(unit * (0.62 + 0.5 * home))} fill={`url(#${id}g)`} />
        <circle cx={fine(bx)} cy={fine(by)} r={fine(unit * (0.17 + 0.05 * home))} fill="#FFC53D" stroke={INK} strokeWidth={fine(Math.max(2.4, unit * 0.022))} />
        <circle cx={fine(bx - unit * 0.045)} cy={fine(by - unit * 0.05)} r={fine(unit * (0.085 + 0.03 * home))} fill="#FFF6D8" />
      </g>
    ),
  });
  items.sort((p, q) => q.far - p.far);

  const trace = u > 0.05 ? poly(routeLine(plan.cells, 0, u).map(([x, z]) => e([x, 0, z])), true) : "";
  const wave = 0.2 + open * (isShort ? 9 : 15);
  return (
    <Full opacity={seen * soft(t, 0, 14)}>
      <defs>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFD66B" stopOpacity="0.95" /><stop offset="0.35" stopColor="#FFD66B" stopOpacity="0.45" /><stop offset="1" stopColor="#FFE9B0" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}w`}><path d={ring(wave)} /></clipPath>
      </defs>
      <path d={floor} fill="#D3DCEB" /><path d={checks} fill="#C3CFE3" /><path d={tiles} stroke="#A9B8D3" strokeWidth="1.6" fill="none" />
      <g clipPath={`url(#${id}w)`} opacity={soft(t, arrives - 8, arrives + 6)}>
        <path d={floor} fill="#FBE7BC" /><path d={checks} fill="#F6DAA0" /><path d={tiles} stroke="#E2BB72" strokeWidth="1.8" fill="none" />
        <path d={ring(1.06)} fill="#FFF6E2" stroke="#D29C5A" strokeWidth="3" /><path d={sun(16, 0.62, 0.98)} fill="#F2A93B" /><path d={ring(0.56)} fill="#FFC53D" stroke="#D29C5A" strokeWidth="3" />
      </g>
      {open > 0 && <Outside eye={eye} plan={plan} t={t - arrives} />}
      <path d={poly([e([L, 0, B]), e([R, 0, B])], true)} stroke={INK} strokeWidth="4" fill="none" />
      {/* the way it has come lies on the floor as a ribbon of light */}
      {trace && <g fill="none" opacity={(1 - 0.55 * open).toFixed(3)}><path d={trace} stroke="#F2A93B" strokeWidth={fine(unit * 0.13)} opacity="0.5" /><path d={trace} stroke="#FFE08A" strokeWidth={fine(unit * 0.07)} /></g>}
      <ellipse cx={fine(gx)} cy={fine(gy)} rx={fine(unit * 0.9)} ry={fine(unit * 0.55)} fill={`url(#${id}g)`} opacity={fine(0.8 * comes)} />
      {items.map((i) => i.draw)}
    </Full>
  );
};

/* ------------------------------------------------------------------ round the object */
const ICONS = [
  "M-6 5V-1L0 -6.5L6 -1V5ZM-1.6 5V1H1.6V5", // a house: Anmeldung
  "M-2.2 -5.5L-3.6 5.5M3 -5.5L1.6 5.5M-6 -2H5.8M-6.4 2.2H5.4", // a number sign: Steuer-ID
  "M4 -4.4Q-3.6 -6.6 -3.6 0T4 4.4M-6 -1.5H1.4M-6 1.7H0.8", // euro: Konto
  "M0 5.6Q-8 -0.4 -4.6 -4.4Q-1.8 -6.4 0 -2.8Q1.8 -6.4 4.6 -4.4Q8 -0.4 0 5.6Z", // a heart: Krankenkasse
];
/** The same route as a ribbon of light: the grid is bent into a bow behind the object. */
export const MazeRibbon: React.FC<ObjectFx> = ({ size, duration, room = 60, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration }, 24);
  const { width, height } = useKitConfig();
  const isShort = height > width;
  const plan = planFor(isShort);
  const line = useMemo(() => {
    const { cells } = RIBBON;
    const [a, b] = [cells[0][0], cells[cells.length - 1][0]];
    const outer = Math.min(146, 84 + room);
    const inner = outer - 24;
    return (u0: number, u1: number) => routeLine(cells as unknown as Spot[], u0, u1, 0.1).map(([x, z]): Spot => {
      const w = Math.PI * (1.12 - (1.24 * (x - a)) / (b - a));
      return [100 + Math.cos(w) * mix(outer, inner, z) * 1.16, 102 - Math.sin(w) * mix(outer, inner, z)];
    });
  }, [room]);
  if (!isOn) return null;
  const u = onRibbon(isShort, wayAt(isShort, t));
  const arrives = isShort ? ARRIVES.short : ARRIVES.long;
  const all = poly(line(0, 19), true);
  const lit = u > 0.05 ? poly(line(0, u), true) : "";
  const head = line(u, u)[0];
  const shown = soft(t, 0, 26);
  const calm = soft(t, arrives, arrives + 40);
  const run = ((t - arrives) / 150) % 1;
  const spark = calm > 0 ? line(run * 17, run * 17 + 2) : [];
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <g fill="none" opacity={shown}>
        <path d={all} stroke={INK} strokeWidth="9.4" /><path d={all} stroke={blend("#DCE5F4", "#FFF1CC", calm)} strokeWidth="6.4" />
        {lit && <><path d={lit} stroke="#F2A93B" strokeWidth="6.4" /><path d={lit} stroke="#FFE08A" strokeWidth="3" /></>}
        {spark.length > 0 && <path d={poly(spark, true)} stroke="#FFFDF0" strokeWidth="3.4" opacity={(calm * bump(run, 0, 1)).toFixed(3)} />}
        <circle cx={fine(head[0])} cy={fine(head[1])} r={fine(13 + Math.sin(t / 13))} fill="#FFD66B" opacity="0.45" /><circle cx={fine(head[0])} cy={fine(head[1])} r="6.4" fill="#FFF6D8" stroke={INK} strokeWidth="2.4" />
      </g>
      {plan.stops.map((s, i) => {
        const [x, y] = line(RIBBON.stops[i], RIBBON.stops[i])[0];
        const at = whenAt(isShort, s - 0.25);
        const k = soft(t, at, at + 16);
        const r = 13 * settleIn(t - 6 - i * 5, 26) * (1 + 0.16 * bump(t, at, at + 34));
        return (
          <g key={s} transform={`translate(${fine(x)} ${fine(y)}) scale(${(r / 11).toFixed(3)})`} stroke={INK} strokeWidth="2.4">
            <circle r="11" fill={blend("#FFFFFF", "#22A05A", k)} /><path d={ICONS[i]} fill="none" stroke={blend("#1554C0", "#FFFFFF", k)} strokeWidth="2.3" />
          </g>
        );
      })}
    </OnObject>
  );
};
