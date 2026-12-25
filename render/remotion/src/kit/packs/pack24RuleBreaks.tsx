import React, { useId, useMemo } from "react";
import { useKitConfig } from "../clock";
import { slowly, stateAt } from "../slowMotion";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { type Collapse, collapseOf, outlineOf, type Path, type Piece, ringOf, SIGN, SIGN_FOOT } from "./pack24Break";
import { boxOf, f1, f2, f4, ovalOf, type P2, type P3, type Page, pageOf, shapeOf, wireOf } from "./pack24Page";
import { blend, bump, nudge, settleIn, soft } from "./softMotion";

/** The old rule, a paragraph sign of stone, breaks; a new, light one rises out of its dust. Laws: pack24Break.ts. */
const STONE = { lit: "#F2ECDD", body: "#CFC6B3", dark: "#A0957F", deep: "#6E6452" };
const [BREAK, TEMPO, WAKE] = [58, 0.5, 14]; // tick of the break; the fall is a slow-motion film
const [RISE, RISEN] = [104, 172];
const PLINTH = { half: 50, high: 14 };
const [DEEP, LANE] = [15, 25]; // half the thickness of the sign; how far the heap reaches forwards and back
const GROUND = SIGN_FOOT + PLINTH.high;

/* the two things that fall are worked out once, when the first picture needs them */
const kept: Record<string, Collapse> = {};
const signFalls = () => (kept.sign ??= collapseOf(SIGN, { chunk: 17, seed: "sign", ground: GROUND, plinth: PLINTH, spread: 1.1 }));
const RING_PATH = ringOf(106, 8.5, -0.33, 1.33);
const ringFalls = () => (kept.ring ??= collapseOf(RING_PATH, { chunk: 21, seed: "ring", ground: 97, spread: 0.35 }));

/* ------------------------------------------------ seen a little from the right and from above */
const [YAW, PITCH] = [0.42, 0.2];
type Look = { cy: number; sy: number; cp: number; sp: number };
const lookOf = (yaw = YAW, pitch = PITCH): Look => ({ cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch) });
const VIEW = lookOf();
const seen = ({ cy, sy, cp, sp }: Look, [x, y, z]: P3): P3 => { const [u, w] = [x * cy - z * sy, x * sy + z * cy]; return [u, y * cp + w * sp, w * cp - y * sp]; };
const LIGHT: P3 = [-0.5, -0.66, 0.56];
const toneOf = ([x, y, z]: P3, tint: number) => {
  const b = x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2];
  const k = Math.min(1, Math.max(0, 0.36 + 0.62 * b)) + (tint - 0.5) * 0.1;
  return k < 0.5 ? blend(STONE.deep, STONE.dark, k * 2) : blend(k < 0.72 ? STONE.dark : STONE.body, k < 0.72 ? STONE.body : STONE.lit, k < 0.72 ? (k - 0.5) / 0.22 : (k - 0.72) / 0.28);
};
type Posed = { depth: number; outline: string; faces: [string, string][]; grain: string };
/** One piece in space: it tumbles while it falls and lies flat again when it has landed. */
const posed = (piece: Piece, [x, y, a]: readonly number[], s: number, deep: number, depth: number): Posed => {
  const wild = bump(s, 2, 46) * 0.9;
  const [ax, ay] = [piece.tumble[0] * wild + 0.1 * piece.tumble[1] * soft(s, 10, 40), piece.tumble[1] * wild + 0.12 * piece.tumble[0] * soft(s, 10, 40)];
  const [ca, sa, cx, sx, cy, sy] = [Math.cos(a), Math.sin(a), Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay)];
  const spin = ([u, v, w]: P3): P3 => { const [p, q] = [u * ca - v * sa, u * sa + v * ca]; const [r, m] = [q * cx - w * sx, q * sx + w * cx]; return [p * cy + m * sy, r, -p * sy + m * cy]; };
  const lane = piece.lane * depth * soft(s, 1, 26);
  const at = (q: P3): P3 => { const [u, v, w] = spin(q); return seen(VIEW, [x + u, y + v, w + lane]); };
  const front = piece.shape.map(([u, v]) => at([u, v, deep]));
  const back = piece.shape.map(([u, v]) => at([u, v, -deep]));
  const n = piece.shape.length;
  const flat = (list: readonly P3[]): P2[] => list.map(([u, v]) => [u, v]);
  const turn = (list: readonly P2[]) => list.reduce((sum, p, i) => { const q = list[(i + 1) % list.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);
  const faces: [string, string][] = [];
  const normal = (v: P3) => seen(VIEW, spin(v));
  for (const [from, count] of piece.sides) {
    const ids = range(count + 1).map((i) => (from + i) % n);
    const [p, q] = [piece.shape[ids[0]], piece.shape[ids[count]]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const quad = [...ids.map((i) => front[i]), ...ids.map((i) => back[i]).reverse()];
    const out = normal([(q[1] - p[1]) / l, -(q[0] - p[0]) / l, 0]);
    if (out[2] > 0) faces.push([shapeOf(flat(quad)), toneOf(out, piece.tint)]);
  }
  const face = normal([0, 0, 1]);
  const top = flat(face[2] >= 0 ? front : back);
  faces.push([shapeOf(top), toneOf(face[2] >= 0 ? face : [-face[0], -face[1], -face[2]], piece.tint)]);
  const mid = at([0, 0, 0]);
  const grain = Math.abs(turn(top)) < 60 ? "" : range(3).map((i) => { const [u, v] = [(pick(i, `gx${piece.tint}`) - 0.5) * piece.size * 0.7, (pick(i, `gy${piece.tint}`) - 0.5) * piece.size * 0.7]; const [p, q] = [at([u, v, deep]), at([u + 2.4, v - 0.8, deep])]; return wireOf([[p[0], p[1]], [q[0], q[1]]]); }).join("");
  return { depth: mid[2], outline: faces.map(([d]) => d).join(""), faces, grain: face[2] >= 0 ? grain : "" };
};
/** Once all lie still, nothing here changes any more and it is not drawn anew. */
const Pieces = React.memo(({ fall, s, deep, line, depth }: { fall: Collapse; s: number; deep: number; line: number; depth: number }) => {
  const state = stateAt(fall.run, s);
  const list = fall.pieces.map((p, i) => ({ i, ...posed(p, [state[i * 3], state[i * 3 + 1], state[i * 3 + 2]], s, deep, depth) })).sort((a, b) => a.depth - b.depth);
  return <>{list.map(({ i, outline, faces, grain }) => (
    <g key={i}>
      <path d={outline} fill={INK} stroke={INK} strokeWidth={line * 2} />
      {faces.map(([d, tone], j) => <path key={j} d={d} fill={tone} stroke={j === faces.length - 1 ? INK : tone} strokeWidth={j === faces.length - 1 ? line * 0.55 : 0.5} />)}
      {grain && <path d={grain} stroke={STONE.dark} strokeWidth="1.1" fill="none" />}
    </g>
  ))}</>;
});
Pieces.displayName = "Pieces";
/** The cracks on the front, as far as they have grown. */
const cracksAt = (fall: Collapse, t: number, deep: number) => fall.cracks.map(({ spots, from }) => {
  const grown = soft(t, 8 + from * 26, 26 + from * 30) * (spots.length - 1);
  if (grown <= 0) return "";
  const list = spots.slice(0, Math.floor(grown) + 1);
  const [a, b] = [spots[Math.floor(grown)], spots[Math.min(spots.length - 1, Math.floor(grown) + 1)]];
  const all = [...list, [a[0] + (b[0] - a[0]) * (grown % 1), a[1] + (b[1] - a[1]) * (grown % 1)] as P2];
  return wireOf(all.map(([x, y]): P2 => { const q = seen(VIEW, [x, y, deep]); return [q[0], q[1]]; }));
}).join("");
/** The whole thing before it breaks: one body, and the cracks that run through it. */
const Whole: React.FC<{ paths: readonly Path[]; fall: Collapse; t: number; deep: number; line: number }> = ({ paths, fall, t, deep, line }) => {
  const plan = useMemo(() => {
    const rims = paths.map(outlineOf);
    const slice = (z: number) => rims.map((rim) => shapeOf(rim.map((q): P2 => { const [x, y] = seen(VIEW, [q[0], q[1], z]); return [x, y]; }))).join("");
    return { front: slice(deep), slices: range(9).map((i) => slice(-deep + (i / 8) * 2 * deep)) };
  }, [paths, deep]);
  return (
    <>
      <path d={plan.slices.join("")} fill={INK} stroke={INK} strokeWidth={line * 2} />
      {plan.slices.slice(0, -1).map((d, i) => <path key={i} d={d} fill={i < 4 ? STONE.deep : STONE.dark} />)}
      <path d={plan.front} fill={STONE.dark} />
      <path d={plan.front} fill={STONE.body} transform="translate(-1.4 -1.6)" stroke={STONE.lit} strokeWidth="1" />
      <path d={cracksAt(fall, t, deep)} fill="none" stroke={INK} strokeWidth={f2(line * mix(0.5, 0.95, soft(t, 20, BREAK)))} />
    </>
  );
};

/** Whole, then in pieces: the pieces come softly over the whole while they still stand, and the light in the cracks goes out as they part. */
const Breaking: React.FC<{ paths: readonly Path[]; fall: Collapse; t: number; s: number; deep: number; line: number; depth: number }> = ({ paths, fall, t, s, deep, line, depth }) => {
  const come = soft(t, BREAK - 16, BREAK);
  const light = 0.95 * soft(t, 28, BREAK - 8) * (1 - soft(t, BREAK - 2, BREAK + 13));
  const cracks = light > 0 ? cracksAt(fall, t, deep) : "";
  return (
    <>
      {come < 1 && <Whole paths={paths} fall={fall} t={t} deep={deep} line={line} />}
      {come > 0 && <g opacity={come < 1 ? f2(come) : undefined}><Pieces fall={fall} s={Math.min(s, Math.max(60, fall.run.length - 1))} deep={deep} line={line} depth={depth} /></g>}
      {light > 0 && <g fill="none" opacity={f2(light)}><path d={cracks} stroke="#FFC53D" strokeWidth={f2(line * 2.8)} /><path d={cracks} stroke={INK} strokeWidth={f2(line * 0.9)} /></g>}
    </>
  );
};

/* ------------------------------------------------ dust */
type Puff = { x: number; y: number; r: number };
/** `along` = half of the way it runs, `up` = how high it swells. Three tones, each one path. */
const dustAt = (age: number, name: string, count: number, along: number, up: number): Puff[] => range(count).map((i) => {
  const side = i % 2 ? 1 : -1;
  const far = 0.12 + 0.88 * pick(i, `${name}f`);
  const own = Math.max(0, age - 7 * pick(i, `${name}w`));
  const run = 1 - Math.exp(-own / 24); // the air brakes it
  const swells = 1 - Math.exp(-own / 32);
  const tall = (0.25 + 0.75 * pick(i, `${name}h`)) * (1.15 - far * 0.75);
  return { x: side * along * far * run + 5 * Math.sin(own / 40 + i), y: -up * tall * swells * (1 - 0.35 * soft(own, 60, 170)), r: (9 + 17 * pick(i, `${name}r`)) * (0.25 + 0.95 * swells) };
});
const Dust: React.FC<{ age: number; name: string; count: number; along: number; up: number; strong?: number; ground?: number }> = ({ age, name, count, along, up, strong = 1, ground = 0 }) => {
  if (age <= 0 || age > 190) return null;
  const puffs = dustAt(age, name, count, along, up);
  const see = soft(age, 0, 14) * (1 - soft(age, 54, 185)) * strong;
  const shape = (dx: number, dy: number, k: number) => puffs.map(({ x, y, r }) => ovalOf(x + dx * r, y + ground + dy * r, r * k, r * k * 0.9)).join("");
  return <g opacity={f2(see)}><path d={shape(0, 0, 1)} fill="#B9A98B" opacity="0.72" /><path d={shape(-0.1, -0.13, 0.84)} fill="#DCCFB4" opacity="0.85" /><path d={shape(-0.2, -0.28, 0.52)} fill="#EFE5CF" opacity="0.7" /></g>;
};
/** Crumbs: thrown up, pulled down, lying still where they land. */
const Grit: React.FC<{ s: number; name: string; count: number; wide: number; high: number; ground: number }> = ({ s, name, count, wide, high, ground }) => {
  if (s <= 0) return null;
  const spots = range(count).map((i) => {
    const [x0, y0, v, u] = [(pick(i, `${name}x`) - 0.5) * wide, ground - 12 - pick(i, `${name}y`) * high, (pick(i, `${name}v`) - 0.5) * 3.4, -2.4 * pick(i, `${name}u`)];
    const fall = (-u + Math.sqrt(u * u + 1.6 * (ground - y0))) / 0.8;
    const at = Math.min(s, fall);
    const r = 1 + 2.1 * pick(i, `${name}r`) ** 2;
    return shapeOf(range(5).map((k): P2 => { const a = (k / 5) * 6.283 + at * v * 0.12 + i; return [x0 + v * at + r * 1.25 * Math.cos(a), y0 + u * at + 0.4 * at * at - r * 0.5 + r * Math.sin(a)]; }));
  }).join("");
  return <path d={spots} fill={STONE.body} stroke={INK} strokeWidth="0.9" opacity={f2(soft(s, 0, 4))} />;
};

/* ------------------------------------------------ the new sign */
const RIMS = SIGN.map(outlineOf);
const NewSign: React.FC<{ t: number }> = ({ t }) => {
  const up = settleIn(t - RISE, RISEN - RISE);
  if (up <= 0) return null;
  const yaw = 0.5 * Math.sin((t - RISE) / 46 + 0.6) + 1.5 * (1 - up);
  const look = lookOf(yaw, 0.1);
  const flat = (rim: readonly P2[], z: number, k = 1) => shapeOf(rim.map(([x, y]): P2 => { const q = seen(look, [x * k, y, z]); return [q[0], q[1]]; }));
  const slices = range(7).map((i) => RIMS.map((rim) => flat(rim, -7 + (i / 6) * 14)).join(""));
  const isTurned = look.cy < 0;
  if (isTurned) slices.reverse();
  // a stripe of light runs along the strands
  const strand = (off: number) => SIGN.map(({ spots, half }) => wireOf(spots.slice(3, -3).filter((_, i) => i % 2 === 0).map(([x, y], i, all): P2 => { const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const h = half(i / all.length) * off; const q = seen(look, [x - ((b[1] - a[1]) / l) * h, y + ((b[0] - a[0]) / l) * h, isTurned ? -7 : 7]); return [q[0], q[1]]; }))).join("");
  const float = 4 * Math.sin((t - RISE) / 31) * soft(t, RISEN - 20, RISEN + 30);
  const k = mix(0.5, 0.94, up);
  return (
    <g transform={`translate(0 ${f1(mix(60, -9, up) + float)}) scale(${f4(k)})`} opacity={f2(soft(t, RISE, RISE + 16))}>
      <path d={slices.join("")} fill={INK} stroke={INK} strokeWidth="7" />
      {slices.slice(0, -1).map((d, i) => <path key={i} d={d} fill={i < 2 ? "#E0A211" : "#FFC53D"} />)}
      <path d={slices[6]} fill="#1F6FEB" stroke={INK} strokeWidth="1.8" /><path d={slices[6]} fill="#1F6FEB" />
      <path d={strand(-0.52)} fill="none" stroke="#6FA3F7" strokeWidth="4.4" /><path d={strand(0.62)} fill="none" stroke="#1554C0" strokeWidth="4" />
    </g>
  );
};
/** Long soft beams that turn slowly behind the new sign. */
const Beams: React.FC<{ id: string; t: number; r: number; see: number }> = ({ id, t, r, see }) => (see <= 0 ? null : (
  <g opacity={f2(see)}>
    <defs><radialGradient id={id} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={r}><stop offset="0" stopColor="#FFD766" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FFE9A8" stopOpacity="0.55" /><stop offset="1" stopColor="#FFF3CC" stopOpacity="0" /></radialGradient></defs>
    <circle r={r * 0.8} fill={`url(#${id})`} opacity="0.7" />
    <path d={range(14).map((i) => { const a = (i / 14) * 6.2832 + t * 0.0035; const w = 0.09 + 0.05 * (i % 3); return shapeOf([[0, 0], [r * Math.cos(a - w), r * Math.sin(a - w)], [r * Math.cos(a + w), r * Math.sin(a + w)]]); }).join("")} fill={`url(#${id})`} opacity="0.75" />
  </g>
));

/* ------------------------------------------------ the square it stands on */
/** A fluted column with its base; `y` = foot. It runs out softly upwards. */
const Column: React.FC<{ x: number; y: number; high: number; r: number; fade: string }> = ({ x, y, high, r, fade }) => (
  <g>
    <path d={boxOf(x - r, y - high, r * 2, high)} fill={`url(#${fade})`} />
    <path d={[-0.72, -0.4, -0.06, 0.3, 0.64].map((u) => boxOf(x + u * r, y - high, r * 0.13, high - r * 0.5)).join("")} fill={`url(#${fade}d)`} />
    <path d={`${boxOf(x - r * 1.35, y - r * 0.34, r * 2.7, r * 0.34)}M${f1(x - r * 1.15)} ${f1(y - r * 0.36)}q${f1(-r * 0.24)} ${f1(-r * 0.18)} 0 ${f1(-r * 0.36)}h${f1(r * 2.3)}q${f1(r * 0.24)} ${f1(r * 0.18)} 0 ${f1(r * 0.36)}Z`} fill="#D9D6EA" stroke="#8E8BB0" strokeWidth="3" />
  </g>
);
/** Law books lying on each other, and a rolled paper. */
const Books: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const jolt = -3 * nudge(t - BREAK - 40, 7); // the blow goes through the ground
  const books: [number, number, number, string, string, string][] = [[0, 0, 96, "#A8141A", "#DD1F26", ""], [6, 24, 82, "#1554C0", "#1F6FEB", "REGELN"], [-3, 48, 88, "#17804A", "#22A05A", ""]];
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${f4(k)})`}>
      <ellipse cx="6" cy="1" rx="62" ry="7" fill={INK} opacity="0.2" />
      {books.map(([dx, up, w, dark, body, name], i) => (
        <g key={i} transform={`translate(${dx} ${f2(-up + jolt * (0.4 + i * 0.5))})`}>
          <path d={`M${-w / 2} -24H${w / 2 - 6}Q${w / 2} -24 ${w / 2} -18V-5Q${w / 2} 0 ${w / 2 - 6} 0H${-w / 2}Q${-w / 2 - 8} -12 ${-w / 2} -24Z`} fill={body} stroke={INK} strokeWidth="4" />
          <path d={`M${-w / 2 + 2} -7H${w / 2 - 2}V-5Q${w / 2} -2 ${w / 2 - 6} -2H${-w / 2 + 1}Z`} fill={dark} /><path d={`M${-w / 2 + 13} -23V-1M${w / 2 - 13} -23V-1`} stroke="#FFC53D" strokeWidth="4" />
          {name && <text x="0" y="-6" fontFamily={FONT.display} fontWeight="700" fontSize="16" textAnchor="middle" fill="#FFFFFF" letterSpacing="1">{name}</text>}
        </g>
      ))}
      <g transform={`translate(4 ${f2(-83 + jolt * 2)}) rotate(-5)`}><path d="M-34 -8H34Q40 -8 40 0Q40 8 34 8H-34Q-40 8 -40 0Q-40 -8 -34 -8Z" fill="#FFFDF5" stroke={INK} strokeWidth="3.6" /><path d="M-33 4H34" stroke="#DDE3EE" strokeWidth="4" /><path d="M-6 -8V8M4 -8V8" stroke="#DD1F26" strokeWidth="6" /><ellipse cx="34" cy="0" rx="4" ry="6.4" fill="#DDE3EE" stroke={INK} strokeWidth="2" /></g>
    </g>
  );
};
/** A sign on a post that turns from ALT (old) to NEU (new). */
const Post: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const a = Math.PI * settleIn(t - RISE - 24, 46);
  const c = Math.cos(a);
  const isNew = c < 0;
  const wide = Math.max(0.03, Math.abs(c));
  const sway = 1.6 * nudge(t - BREAK - 40, 9);
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${f4(k)}) rotate(${f2(sway)})`}>
      <ellipse cx="6" cy="0" rx="34" ry="6" fill={INK} opacity="0.2" />
      <path d="M-26 0Q-24 -12 0 -12Q24 -12 26 0Z" fill="#7E8CA5" stroke={INK} strokeWidth="4" />
      <path d="M-4.5 -10V-128H4.5V-10Z" fill="#B9C4D6" stroke={INK} strokeWidth="4" /><path d="M1 -12V-126" stroke="#7E8CA5" strokeWidth="3" /><circle cx="0" cy="-131" r="6.5" fill="#FFC53D" stroke={INK} strokeWidth="3.6" />
      <g transform={`translate(0 -92) scale(${f4(wide)} 1)`}>
        <rect x="-52" y="-27" width="104" height="54" rx="9" fill={isNew ? "#FFC53D" : "#C9CDD6"} stroke={INK} strokeWidth="4.5" />
        <rect x="-45.5" y="-20.5" width="91" height="41" rx="5" fill="none" stroke={INK} strokeWidth="2.2" />
        <text y="13.5" fontFamily={FONT.display} fontWeight="700" fontSize="38" textAnchor="middle" fill={isNew ? INK : "#5F6675"} letterSpacing="2">{isNew ? "NEU" : "ALT"}</text>
        {!isNew && <path d="M-44 14L44 -14" stroke="#DD1F26" strokeWidth="5" opacity={f2(soft(t, BREAK + 4, BREAK + 24))} />}
      </g>
    </g>
  );
};
/** Something new grows between the stones. */
const Sprout: React.FC<{ x: number; y: number; k: number; t: number; from: number }> = ({ x, y, k, t, from }) => {
  const g = settleIn(t - from, 60);
  if (g <= 0) return null;
  return (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${f4(k * g)}) rotate(${f2(3 * Math.sin(t / 37 + x))})`}>
      <path d="M0 0Q-2 -14 1 -27" fill="none" stroke={INK} strokeWidth="6.4" /><path d="M0 0Q-2 -14 1 -27" fill="none" stroke="#22A05A" strokeWidth="3" />
      <path d="M0 -14Q-15 -15 -17 -27Q-3 -27 0 -14ZM1 -26Q3 -40 17 -41Q17 -27 1 -26Z" fill="#4DBE73" stroke={INK} strokeWidth="2.6" /><path d="M0 -14Q-6 -21 -12 -24M1 -26Q7 -33 13 -37" stroke="#17804A" strokeWidth="1.6" fill="none" />
    </g>
  );
};
const stageOf = (page: Page) => {
  const { isShort, W, H, k, y, low } = page;
  const foot = isShort ? H - 104 : y + 198 * k;
  const free = isShort ? foot - low - 8 : foot - 62;
  const u = Math.min(isShort ? 2.75 : 2.3, free / 222);
  return { foot, u, sign: isShort ? W * 0.5 : W * 0.155, post: isShort ? W * 0.155 : W * 0.735, books: isShort ? W * 0.855 : W * 0.885, small: isShort ? 1.42 : 1.55 };
};
const BOTTOM = GROUND * Math.cos(PITCH);
export const BreakScene: React.FC<SceneFx> = (props) => {
  const { t, isOn, seen: strength, W, H } = useFx(props, 22);
  const id = useId();
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  if (!isOn) return null;
  const { isShort, k, x, y, words } = page;
  const { foot, u, sign, post, books, small } = stageOf(page);
  const come = soft(t, -14, 8);
  const s = slowly(t - BREAK, TEMPO, WAKE);
  const [fall, ring] = [signFalls(), ringFalls()];
  const dust = t - BREAK - 20; // the first pieces reach the ground
  const born = soft(t, RISE, RISEN);
  const [ox, oy, rk] = [x + 100 * k, y + 100 * k, k * Math.min(1, isShort ? Math.max(0.86, (100 + (y - 262) / k) / 121) : 1)];
  const newRing = settleIn(t - RISE - 6, 74);
  const ringRound = 2 * Math.PI * 106 * (1.66 / 2);
  const floor = isShort ? H + 20 : foot + Math.min(24, Math.max(14, words.top - foot - 6));
  return (
    <Full opacity={strength}>
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9E6F5" stopOpacity="0" /><stop offset="0.45" stopColor="#E9E6F5" stopOpacity="0.95" /><stop offset="1" stopColor="#E4E0F3" /></linearGradient>
        <linearGradient id={`${id}cd`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B9B5D6" stopOpacity="0" /><stop offset="0.45" stopColor="#B9B5D6" stopOpacity="0.8" /><stop offset="1" stopColor="#B9B5D6" /></linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D8D2E4" /><stop offset="1" stopColor="#BDB4CE" /></linearGradient>
      </defs>
      <g opacity={f2(come)}>
        {(isShort ? [0.03, 0.27, 0.73, 0.97] : [0.02, 0.29, 0.66, 0.81, 0.98]).map((q) => <Column key={q} x={W * q} y={foot - (isShort ? 34 : 0)} high={isShort ? foot - page.low + 10 : foot - 150} r={isShort ? 44 : 34} fade={`${id}c`} />)}
        <path d={isShort ? boxOf(-20, foot - 36, W + 40, H) : boxOf(-20, foot, W + 40, floor - foot)} fill={`url(#${id}f)`} stroke={INK} strokeWidth="5" />
        {isShort
          ? <path d={range(5).map((i) => { const v = foot - 36 + (i + 1) ** 1.6 * 13; return `M0 ${f1(v)}H${W}`; }).join("") + range(13).map((i) => { const q = (i - 6) * 104; return wireOf([[W / 2 + q * 0.94, foot - 36], [W / 2 + q * 1.52, H]]); }).join("")} stroke="#8E84A6" strokeWidth="2.6" fill="none" />
          : <><path d={boxOf(-20, foot + 2, W + 40, 5)} fill="#F1EDF8" /><path d={range(17).map((i) => `M${f1(((i + 0.5) / 17) * W)} ${f1(foot + 8)}V${f1(floor)}`).join("")} stroke="#8E84A6" strokeWidth="3" /></>}
      </g>
      {/* the ring behind the object */}
      <g transform={`translate(${f1(ox)} ${f1(oy)}) scale(${f4(rk)})`} opacity={f2(come)}>
        <Beams id={`${id}b`} t={t} r={150} see={born * 0.55} />
        {newRing > 0 && [-1, 1].map((side) => {
          const arc = `M${f1(side * 106 * Math.cos(1.0367))} ${f1(106 * Math.sin(1.0367))}A106 106 0 0 ${side > 0 ? 0 : 1} 0 -106`;
          const dash = { strokeDasharray: `${f1((newRing * ringRound) / 2)} 900`, fill: "none", strokeLinecap: "butt" as const };
          return <g key={side}><path d={arc} {...dash} stroke={INK} strokeWidth="13.4" /><path d={arc} {...dash} stroke="#1F6FEB" strokeWidth="9.6" /><path d={arc} {...dash} stroke="#6FA3F7" strokeWidth="2.6" transform="scale(1.022)" /><path d={arc} {...dash} stroke="#FFC53D" strokeWidth="2.6" transform="scale(0.972)" /></g>;
        })}
        <Breaking paths={RING_PATH} fall={ring} t={t} s={s} deep={7} line={1.5} depth={11} />
      </g>
      {/* the sign */}
      <Post x={post} y={foot + 4} k={small} t={t} /><Books x={books} y={foot + 6} k={small} t={t} />
      <g transform={`translate(${f1(sign)} ${f1(foot - BOTTOM * u)}) scale(${f4(u)})`} opacity={f2(come)}>
        <g transform="translate(0 -12)"><Beams id={`${id}s`} t={-t} r={isShort ? 165 : 118} see={born * 0.9} /></g>
        <ellipse cx="10" cy={f1(BOTTOM)} rx="84" ry="13" fill={INK} opacity="0.2" />
        <path d={shapeOf(([[-50, GROUND, 22], [50, GROUND, 22], [50, GROUND, -22], [50, SIGN_FOOT, -22], [-50, SIGN_FOOT, -22], [-50, SIGN_FOOT, 22]] as P3[]).map((q): P2 => { const p = seen(VIEW, q); return [p[0], p[1]]; }))} fill="#857A93" stroke={INK} strokeWidth="2.4" />
        <path d={shapeOf(([[-50, SIGN_FOOT, 22], [50, SIGN_FOOT, 22], [50, SIGN_FOOT, -22], [-50, SIGN_FOOT, -22]] as P3[]).map((q): P2 => { const p = seen(VIEW, q); return [p[0], p[1]]; }))} fill="#E7E2F0" stroke={INK} strokeWidth="1.8" />
        <path d={shapeOf(([[-50, GROUND, 22], [50, GROUND, 22], [50, SIGN_FOOT, 22], [-50, SIGN_FOOT, 22]] as P3[]).map((q): P2 => { const p = seen(VIEW, q); return [p[0], p[1]]; }))} fill="#B3A9C6" stroke={INK} strokeWidth="1.8" />
        <Dust age={dust} name="back" count={18} along={150} up={120} ground={BOTTOM} />
        <Breaking paths={SIGN} fall={fall} t={t} s={s} deep={DEEP} line={1.25} depth={isShort ? LANE : 9} />
        <NewSign t={t} />
        <Grit s={slowly(t - 26, 0.5, 10)} name="early" count={10} wide={60} high={150} ground={BOTTOM + 4} />
        <Grit s={s} name="late" count={34} wide={110} high={170} ground={BOTTOM + 7} />
        <Dust age={dust - 3} name="front" count={20} along={185} up={72} ground={BOTTOM + 8} strong={0.95} />
        <Sprout x={-74} y={BOTTOM + 9} k={0.62} t={t} from={196} /><Sprout x={86} y={BOTTOM + 11} k={0.5} t={t} from={216} /><Sprout x={-22} y={BOTTOM + 15} k={0.42} t={t} from={232} />
      </g>
    </Full>
  );
};
/** Dust and crumbs in front of the object's foot. */
export const BreakDust: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen: strength } = useFx(props, 22);
  const { width: W } = useKitConfig();
  if (!isOn) return null;
  const { size } = props;
  const along = Math.min(150, W / 2 / (size / 200) - 14);
  return (
    <OnObject size={size} opacity={strength}>
      <g transform="translate(100 193)">
        <Grit s={slowly(t - BREAK - 2, TEMPO, WAKE)} name="ring" count={18} wide={210} high={150} ground={3} />
        <Dust age={t - BREAK - 22} name="ringfront" count={34} along={along} up={34} ground={0} strong={0.85} />
      </g>
    </OnObject>
  );
};
