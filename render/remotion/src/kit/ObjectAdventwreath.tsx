import type React from "react";
import { useId } from "react";
import { CANDLES, FOOT, LONG, OUT, RING, THICK, breath, burnt, draught, dropWay, flameSize, matchFlame, matchTip, matchWay, onRing, wickAt } from "./adventwreathMotion";
import { edge, line } from "./homeDrawing";
import { Flame } from "./homeFlame";
import { type Profile, type Spot, add, look, softened, trace } from "./homeSpace";
import { type Draw, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/**
 * Adventskranz on a slice of a tree: a ring of fir twigs that all lie in one direction, four thick red candles, cones, dried orange slices,
 * cinnamon, star anise, balls and a ribbon. The flames are the light: with each one the board and the needles near it get warmer.
 * The movement is in adventwreathMotion.ts.
 */
const cam = look({ yaw: 0, pitch: 31, distance: 620, zoom: 1.13, target: [0, 20, 0], place: [100, 116] });
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
const FIR = { ink: INK, deep: "#0E5233", dark: "#157045", middle: "#23975A", light: "#5FC487" };
const BARK = "#7A4E2C";
/** A number between 0 and 1 that is always the same for the same i. */
const chance = (i: number) => { const v = sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
const scaled = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const Body = ({ d, fill, w = 2.6 }: { d: string; fill: string; w?: number }) => (
  <>
    <path d={d} fill={INK} {...edge(w)} />
    <path d={d} fill={fill} />
  </>
);

/* ---------------------------------------------------------------- the board: a slice of a trunk with its bark */
const [BOARD, DEEP] = [74, 7];
const level = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const top = level(0);
/** Edge of the slice: a trunk is never quite round. */
const edgeAt = (angle: number, k = 1): Spot => { const r = BOARD * k * (1 + 0.012 * sin(rad(angle * 3 + 20)) + 0.008 * sin(rad(angle * 7))); return [cos(rad(angle)) * r, sin(rad(angle)) * r]; };
const RIMS = Array.from({ length: 180 }, (_, i) => edgeAt(i * 2));
const BOARD_TOP = top.line(RIMS, false);
const BOARD_SIDE = cam.path([...Array.from({ length: 91 }, (_, i): Vec3 => { const [x, z] = edgeAt(180 - i * 2); return [x, 0, z]; }), ...Array.from({ length: 91 }, (_, i): Vec3 => { const [x, z] = edgeAt(i * 2); return [x, -DEEP, z]; })]);
const BARK_LINES = Array.from({ length: 30 }, (_, i) => { const [x, z] = edgeAt(8 + i * 5.7); const long = 0.3 + 0.5 * chance(i); return cam.path([[x, -1.6, z], [x + (chance(i + 50) - 0.5) * 2, -1.6 - (DEEP - 2.6) * long, z]], true); }).join(" ");
const Board = ({ lit }: { lit: number }) => (
  <>
    <path d={`${BOARD_SIDE} ${BOARD_TOP}`} fill={INK} {...edge(5)} />
    <path d={BOARD_SIDE} fill={BARK} />
    <path d={BARK_LINES} {...line(1.2, "#4F3019")} />
    <path d={BOARD_TOP} fill="#9C6B3E" {...edge(1.4)} />
    <path d={top.line(Array.from({ length: 180 }, (_, i) => edgeAt(i * 2, 0.965)), false)} fill={tint("#CFA06A", "#EFC58A", lit)} />
    {[0.9, 0.82, 0.71, 0.32, 0.22, 0.11].map((k) => <path key={k} d={top.line(Array.from({ length: 180 }, (_, i) => edgeAt(i * 2, k + 0.006 * sin(rad(i * 16)))), false)} {...line(0.9, "#B98650")} />)}
    <path d={top.line([edgeAt(66, 0.95), edgeAt(66, 0.78)])} {...line(1.2, "#9C6B3E")} />
    <path d={top.line([edgeAt(-20, 0.18), edgeAt(150, 0.2)])} {...line(1, "#9C6B3E")} />
  </>
);

/* ---------------------------------------------------------------- fir: sprigs on the skin of a ring, computed once */
type Sprig = { needles: string; stem: string; tone: "dark" | "middle" | "light"; isSeen: boolean };
/** One sprig: a stem with needles to both sides that point away from its root. */
const makeSprig = (root: Vec3, way: Vec3, side: Vec3, up: Vec3, long: number, seed: number): { needles: string; stem: string } => {
  const pairs = Math.round(long / 2.3); // fewer and longer than in nature, so that every needle has air beside it
  const lines: string[] = [];
  for (let k = 0; k <= pairs; k++) {
    const p = k / pairs;
    const from = add(add(root, way, long * p), up, 1.4 * sin(p * PI));
    const size = 6.4 * (1 - 0.45 * p) * (0.85 + 0.3 * chance(seed + k * 3));
    [-1, 1].forEach((s) => { const tip = add(add(add(from, way, size * 0.62), side, s * size * 0.8), up, size * 0.12); lines.push(cam.path([from, tip], true)); });
  }
  lines.push(cam.path([add(root, way, long), add(root, way, long + 4)], true));
  return { needles: lines.join(" "), stem: cam.path([root, add(root, way, long)], true) };
};
const ringSpot = (angle: number, around: number, k = 1): Vec3 => onRing(angle, RING + cos(rad(around)) * THICK * k, THICK * 0.86 + sin(rad(around)) * THICK * k);
const sprigAt = (angle: number, around: number, seed: number, half = cos(rad(angle)) < 0 ? -1 : 1): Sprig => {
  const outward: Vec3 = [cos(rad(angle)) * cos(rad(around)), sin(rad(around)), sin(rad(angle)) * cos(rad(around))];
  // the twigs start under the bow and run round to the back on both sides
  const along: Vec3 = [half * sin(rad(angle)), 0, -half * cos(rad(angle))];
  const loose = 0.34 + 0.3 * chance(seed);
  const raw = add(scaled(along, 1), outward, loose);
  const way = scaled(raw, 1 / Math.hypot(...raw));
  const side: Vec3 = [outward[1] * along[2] - outward[2] * along[1], outward[2] * along[0] - outward[0] * along[2], outward[0] * along[1] - outward[1] * along[0]];
  const { needles, stem } = makeSprig(ringSpot(angle, around, 0.94), way, side, outward, 10 + 3 * chance(seed + 9), seed);
  // tone by the direction of the skin: light from the upper left
  const bright = outward[1] * 0.8 - outward[0] * 0.35 + outward[2] * 0.1 + (chance(seed + 5) - 0.5) * 0.35;
  return { needles, stem, tone: bright > 0.62 ? "light" : bright > 0.12 ? "middle" : "dark", isSeen: outward[1] * sin(rad(31)) + outward[2] * cos(rad(31)) > -0.12 };
};
const SPRIGS = [-24, 12, 44, 76, 108, 142].flatMap((around, row) => Array.from({ length: 25 }, (_, i) => sprigAt(i * 14.4 + row * 6.1 + chance(row * 40 + i) * 5, around + (chance(row * 70 + i) - 0.5) * 16, row * 100 + i)));
/** Where the two halves meet under the bow, twigs of both directions cross, so that no gap stays. */
const CROSSING = [-10, 28, 66, 104, 138].flatMap((around, row) => [-1, 1].map((half) => sprigAt(90 + half * 7, around, 700 + row * 9 + half, -half)));
const SEEN = [...CROSSING, ...SPRIGS].filter((sprig) => sprig.isSeen);
const ALL_NEEDLES = SEEN.map((sprig) => sprig.needles).join(" ");
/** Dark air between the needles. */
const NIGHT = "#0A3A25";
const ringLine = (r: number, y: number) => trace(Array.from({ length: 72 }, (_, i) => cam.at(onRing(i * 5, r, y))));
const BODY = `${ringLine(RING + THICK * 0.95, THICK * 0.7)} ${ringLine(RING - THICK * 0.8, THICK * 1.1)}`;
const Wreath = () => (
  <>
    {/* its shadow on the board */}
    <path d={`${top.disc(4, 5, RING + THICK + 6, RING + THICK + 5, 72)} ${top.disc(2, 3, RING - THICK - 1, RING - THICK - 1, 72)}`} fillRule="evenodd" fill={INK} opacity="0.24" />
    <path d={ALL_NEEDLES} {...line(4.4)} />
    <path d={BODY} fillRule="evenodd" fill={FIR.deep} />
    {SEEN.map(({ needles, stem, tone }) => (
      <g key={needles}>
        <path d={needles} {...line(2.7, NIGHT)} />
        <path d={needles} {...line(1.15, FIR[tone])} />
        <path d={stem} {...line(1, "#8A6638")} />
      </g>
    ))}
  </>
);
/** Twigs that reach over the foot of a thing that stands on the ring. */
const makeTuft = (angle: number, seed: number) => {
  const parts = [-26, 0, 26].map((turn, i) => {
    const root = onRing(angle + turn * 0.34, RING + (sin(rad(angle)) > 0 ? 9 : -9), FOOT - 3);
    const way = scaled([-0.9 + i * 0.75, 0.32, 0.3], 1 / Math.hypot(-0.9 + i * 0.75, 0.32, 0.3));
    return makeSprig(root, way, [-way[1], way[0], 0.4], [0, 0, 1], 7.6, seed + i * 11);
  });
  return { needles: parts.map((part) => part.needles).join(" "), stem: parts.map((part) => part.stem).join(" ") };
};
const TUFTS = CANDLES.map(({ angle }, k) => makeTuft(angle, 900 + k * 40));
const Tuft = ({ k }: { k: number }) => (
  <>
    <path d={TUFTS[k].needles} {...line(4)} />
    <path d={TUFTS[k].needles} {...line(2.4, NIGHT)} />
    <path d={TUFTS[k].needles} {...line(1.15, FIR.middle)} />
    <path d={TUFTS[k].stem} {...line(1, "#7A5A33")} />
  </>
);

/* ---------------------------------------------------------------- flames and candles */
const WIDE = 9.6;
const candleShape = (high: number): Profile => [[0, WIDE], [high - 1.6, WIDE], ...(softened([[high - 1.5, WIDE], [high - 0.4, WIDE - 0.1], [high, WIDE - 0.5]]) as Profile)];
const BODIES = CANDLES.map(({ angle, high }) => { const [x, , z] = onRing(angle, RING, 0); return { x, z, high, wax: cam.turned(candleShape(high), x, z, FOOT + 1.4), plate: level(FOOT + 0.8).disc(x, z, 13, 13, 64) }; });
const Candle = ({ k, t, id }: { k: number; t: number; id: string }) => {
  const { high, wax, plate } = BODIES[k];
  const size = flameSize(k, t);
  const lit = soften(size, 0.1, 1);
  const [sx, sy] = cam.at(add(wickAt(k), [0, -3.6, 0]));
  const [wx, wy] = cam.at(wickAt(k));
  const [, ly] = wax.spot(high - 1, 90);
  const drop = dropWay(t);
  return (
    <>
      <path d={plate} fill={INK} {...edge(2.8)} />
      <path d={plate} fill={YELLOW} />
      <path d={wax.outline} fill={INK} {...edge(3.6)} />
      <path d={wax.outline} fill={RED} />
      <path d={wax.skin(-10, 48, 0, high - 1)} fill={RED_D} />
      {/* wax near the flame is lit from inside */}
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={ly - 4} x2="0" y2={ly + 17}><stop offset="0" stopColor="#FFB25A" stopOpacity="0.95" /><stop offset="1" stopColor="#FF6A3C" stopOpacity="0" /></linearGradient>
      <path d={wax.outline} fill={`url(#${id})`} opacity={0.8 * lit} />
      <path d={wax.down(140, 3, high - 5, 0.86)} {...line(1.6, "#F58A8D")} />
      {/* its top: rim, hollow and the melted pool that shines when it burns */}
      <path d={wax.ring(high)} fill={tint("#E8494B", "#FFB46A", lit)} />
      <path d={wax.hoop(high)} {...line(1.2)} />
      <path d={wax.ring(high, 0.76)} fill={tint("#A9161B", "#FF8A48", lit)} />
      <path d={wax.ring(high, 0.5 + 0.12 * lit)} fill={tint("#8E1015", "#FFD08A", lit)} opacity={0.4 + 0.6 * lit} />
      {k === 0 && drop > 0.01 && (() => { const [a, b] = [wax.spot(high - 1.4, 74), wax.spot(high - 2.4 - 15 * drop, 74)]; return <><path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} {...line(3.4, "#F0575A")} /><circle cx={b[0]} cy={b[1]} r="2" fill="#F0575A" /><path d={`M${a[0] - 0.7} ${a[1]} L${b[0] - 0.7} ${b[1] - 0.6}`} {...line(0.9, "#FFB0A8")} /></>; })()}
      <path d={`M${sx} ${sy} C${sx} ${sy - 2} ${wx + 0.6} ${wy + 2} ${wx + 0.3} ${wy}`} {...line(1.5)} />
      {size > 0.02 && <circle cx={wx + 0.3} cy={wy} r="0.9" fill="#FF7A2C" />}
      {size > 0.02 && <Flame x={wx} y={wy + 1.6} size={size} lean={draught(t - k * 3)} stretch={breath(k, t)} />}
    </>
  );
};

/* ---------------------------------------------------------------- what is bound on the ring; each is drawn round its middle, about 20 units large */
const Lying = ({ angle, around = 60, turn = 0, size = 1, children }: { angle: number; around?: number; turn?: number; size?: number; children: React.ReactNode }) => {
  const p = ringSpot(angle, around, 1.12);
  const [x, y] = cam.at(p);
  return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn}) scale(${(size * cam.scaleAt(p) / 1.13).toFixed(3)})`}>{children}</g>;
};
const FirCone = () => {
  // scales in rows that overlap like roof tiles, narrower towards the tip
  const rows = [[-8, 4, 3], [-5, 5.6, 4], [-1.6, 6.1, 5], [1.8, 5.5, 4], [5, 4.2, 3], [8, 2.4, 2]];
  return (
    <>
      <path d="M0 -12 C6.6 -11.6 9 -4 7.8 2 C6.6 8 3 12 0 13 C-3 12 -6.6 8 -7.8 2 C-9 -4 -6.6 -11.6 0 -12 Z" fill="#6E4325" {...edge(1.7)} />
      {rows.map(([y, half, n], r) => Array.from({ length: n }, (_, i) => { const x = n === 1 ? 0 : -half + ((i + 0.5) * 2 * half) / n; const w = half / n; return <path key={`${r}${i}`} d={`M${x - w} ${y - 2.2} C${x - w * 1.1} ${y + 1.6} ${x + w * 1.1} ${y + 1.6} ${x + w} ${y - 2.2}`} fill={(i + r) % 2 ? "#A9713F" : "#BC8450"} stroke="#4A2B15" strokeWidth="0.9" strokeLinejoin="round" />; }))}
      <path d="M-3 -10.4 C-1.4 -11.4 1.4 -11.4 3 -10.4" {...line(1, "#D9A874")} />
    </>
  );
};
const Orange = () => (
  <>
    <ellipse rx="9" ry="7.6" fill="#D9771C" {...edge(1.6)} />
    <ellipse rx="7.6" ry="6.3" cy="-0.5" fill="#FBE3B0" />
    {Array.from({ length: 9 }, (_, i) => { const [a, b, m] = [rad(i * 40 + 5), rad(i * 40 + 35), rad(i * 40 + 20)]; return <path key={i} d={`M${cos(m) * 1.3} ${sin(m) * 1.1 - 0.5} L${cos(a) * 6.4} ${sin(a) * 5.3 - 0.5} Q${cos(m) * 7.6} ${sin(m) * 6.2 - 0.5} ${cos(b) * 6.4} ${sin(b) * 5.3 - 0.5} Z`} fill={i % 3 ? "#F49A2C" : "#F7B04C"} stroke="#F49A2C" strokeWidth="0.4" strokeLinejoin="round" />; })}
  </>
);
const Cinnamon = () => (
  <>
    {([[-3.4, -8], [3.2, 4], [0, 0]] as Spot[]).map(([y, turn]) => (
      <g key={y} transform={`translate(0 ${y}) rotate(${turn})`}>
        <rect x="-12" y="-2.3" width="24" height="4.6" rx="1.8" fill="#A85A2A" {...edge(1.5)} />
        <path d="M-9 -1 H8" {...line(0.9, "#D08B55")} />
        <path d="M10.6 -1.4 C12.4 -1 12.4 1.2 10.8 1.2 C9.8 1 10 0 10.8 0" {...line(0.8, "#4A2B15")} />
      </g>
    ))}
    <path d="M-2.2 -5.8 V4.6 M0.4 -6 V4.8" {...line(3)} />
    <path d="M-2.2 -5.6 V4.4 M0.4 -5.8 V4.6" {...line(1.5, "#E8CFA0")} />
  </>
);
const Anise = () => (
  <>
    {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 0 C-2.4 -2.4 -2 -6 0 -8.4 C2 -6 2.4 -2.4 0 0 Z" transform={`rotate(${i * 45})`} fill={i % 2 ? "#8F5229" : "#A9683C"} {...edge(1.5)} />)}
    {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="0" cy="-4.8" rx="0.8" ry="1.3" transform={`rotate(${i * 45})`} fill="#E3A95E" />)}
    <circle r="1.5" fill="#5F3517" />
  </>
);
const Ball = ({ fill, dark, shine }: { fill: string; dark: string; shine: string }) => (
  <>
    <circle r="6.8" fill={fill} {...edge(1.7)} />
    <path d="M4.2 -5 C8.4 -1 6 6 -1 6.4 C3 4 5 0 4.2 -5 Z" fill={dark} />
    <path d="M-4 -1.6 C-3.8 -3.4 -2.6 -4.4 -1 -4.6" {...line(1.5, shine)} />
    <rect x="-1.7" y="-9" width="3.4" height="2.8" rx="0.6" fill="#B9C2CF" {...edge(1.2)} />
  </>
);
const Bow = () => {
  const loop = "M0 0 C5 -12 20 -14 22 -4 C23 6 9 7 0 0 Z";
  return (
    <>
      <Body d="M0 0 C-3 8 -13 10 -14 24 L-9.4 21.4 L-6 25.4 C-6 14 0 10 0 0 Z" fill={RED} w={3} />
      <Body d="M0 0 C3 8 12 12 11.4 26 L7.4 22.6 L3 25.6 C4 14 0 10 0 0 Z" fill={RED_D} w={3} />
      {[-1, 1].map((k) => (
        <g key={k} transform={`scale(${k} 1) rotate(7)`}>
          <Body d={loop} fill={RED} w={3} />
          <path d="M5.4 -1.2 C9.6 -6.6 17 -7.8 18 -3.8 C17.6 0.8 9.6 1.8 5.4 -1.2 Z" fill={RED_D} {...edge(1.1)} />
          <path d="M4.4 -5.6 C7.6 -9.6 12 -11 15.4 -10.2" {...line(1.2, "#FF8D8A")} />
        </g>
      ))}
      <rect x="-4" y="-3.6" width="8" height="7.2" rx="2.4" fill={RED} {...edge(2)} />
      <path d="M-2 -1.6 H0.8" {...line(1.1, "#FF8D8A")} />
    </>
  );
};

/* ---------------------------------------------------------------- the match */
const Match = ({ t }: { t: number }) => {
  const [tip, way] = [matchTip(t), matchWay(t)];
  const at = (s: number) => cam.at(add(tip, way, s));
  const black = 3 + 9 * burnt(t);
  const d = trace([at(1.6), at(LONG)], true);
  const size = matchFlame(t);
  const [x, y] = at(0.6);
  const smoke = soften(t, OUT, OUT + 8) * soften(t, OUT + 76, OUT + 30);
  const lying = soften(tip[1], 26, 2) * soften(way[2], 0.3, -0.12); // while it still points towards us its shadow would leave the board
  const wisp = Array.from({ length: 22 }, (_, i): Spot => { const s = i / 21; return [x + sin(s * 4.4 - t / 9) * (0.4 + 3.4 * s) + draught(t - s * 20) * 4 * s, y - 1 - s * 30 * soften(t, OUT, OUT + 22)]; });
  return (
    <>
      {lying > 0.02 && <path d={trace([0, LONG].map((s) => { const [px, , pz] = add(tip, way, s); return cam.at([px + 1, 0, pz + 1]); }), true)} {...line(4)} opacity={0.24 * lying} />}
      <path d={d} {...line(4.8)} />
      <path d={d} {...line(2.4, "#E9C68B")} strokeLinecap="butt" />
      <path d={trace([at(black), at(LONG - 0.6)].map(([px, py]): Spot => [px - 0.3, py - 0.5]), true)} {...line(0.8, "#FBE7C2")} />
      <path d={trace([at(1.6), at(black)], true)} {...line(2.4, "#3A2A20")} />
      <circle cx={x} cy={y} r="1.9" fill={tint("#3A2A20", "#C8452C", size)} {...edge(1.4)} />
      {size > 0.02 && <Flame x={x} y={y + 1.4} size={0.86 * size} lean={draught(t) - 0.4} stretch={breath(5, t * 1.2)} />}
      {smoke > 0.02 && <path d={trace(wisp, true)} {...line(1.8, "#8E98A8")} opacity={0.6 * smoke} />}
    </>
  );
};

/** Light round a flame, on the page and on everything near it. */
const Glow = ({ x, y, r, share, id }: { x: number; y: number; r: number; share: number; id: string }) => (
  <>
    <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={r}>
      <stop offset="0" stopColor="#FFDF8A" stopOpacity="0.85" />
      <stop offset="0.4" stopColor="#FFD36A" stopOpacity="0.34" />
      <stop offset="1" stopColor="#FFC34A" stopOpacity="0" />
    </radialGradient>
    <circle cx={x} cy={y} r={r} fill={`url(#${id})`} opacity={share} />
  </>
);

export const AdventwreathObject: Draw = ({ t }) => {
  const id = useId();
  const sizes = CANDLES.map((_, k) => flameSize(k, t));
  const lit = sizes.reduce((sum, size) => sum + size, 0) / 4;
  const flames = CANDLES.map((_, k) => { const [x, y] = cam.at(add(wickAt(k), [0, 5, 0])); return { x, y, k }; });
  const feet = CANDLES.map(({ angle }, k) => { const [x, y] = cam.at(onRing(angle, RING + 2, FOOT)); return { x, y, k }; });
  const back = [3, 2]; // seen from us the third and the fourth candle stand behind
  return (
    <g opacity={ease(t, 0, 5)}>
      {flames.map(({ x, y, k }) => <Glow key={k} x={x} y={y} r={30} share={0.75 * sizes[k] * breath(k, t)} id={`${id}air${k}`} />)}
      <Board lit={lit} />
      <Wreath />
      {feet.map(({ x, y, k }) => <Glow key={k} x={x} y={y} r={34} share={0.42 * sizes[k]} id={`${id}foot${k}`} />)}
      {/* behind */}
      <Lying angle={-90} around={95} turn={-64}><FirCone /></Lying>
      <Lying angle={-74} around={70} turn={0}><Ball fill={YELLOW} dark={YELLOW_D} shine={PAPER} /></Lying>
      <Lying angle={-108} around={80} turn={14} size={0.9}><Orange /></Lying>
      {back.map((k) => <g key={k}><Candle k={k} t={t} id={`${id}wax${k}`} /><Tuft k={k} /></g>)}
      {/* at the sides */}
      <Lying angle={178} around={84} turn={-24}><Cinnamon /></Lying>
      <Lying angle={196} around={50} turn={10}><Ball fill={RED} dark={RED_D} shine="#FFB0A8" /></Lying>
      <Lying angle={160} around={36} turn={-8} size={0.95}><Orange /></Lying>
      <Lying angle={-4} around={70} turn={28}><FirCone /></Lying>
      <Lying angle={14} around={38} turn={6} size={0.9}><Anise /></Lying>
      {[0, 1].map((k) => <g key={k}><Candle k={k} t={t} id={`${id}wax${k}`} /><Tuft k={k} /></g>)}
      {/* in front */}
      <Lying angle={110} around={46} turn={-40} size={0.95}><FirCone /></Lying>
      <Lying angle={66} around={40} turn={16}><Orange /></Lying>
      <Lying angle={78} around={24} turn={12} size={0.8}><Anise /></Lying>
      <Lying angle={92} around={66} size={0.96}><Bow /></Lying>
      <Match t={t} />
    </g>
  );
};
