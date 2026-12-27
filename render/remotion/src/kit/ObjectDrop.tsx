import { HIT, LEAVE, LOOP, PINCH, SECOND, WET, after, ballAt, beads, bowl, cakeAt, columnAt, crests, crownAt, depthAt, dropletAt, droplets, edgeAt, fallAt, headAt, leanAt, ringAt, rimAt, second, topAt, waterAt } from "./dropMotion";
import { blend, soft as ease } from "./calm";
import { tonesOf } from "./cityParts";
import { type Draw, INK, PAPER } from "./objectStyle";
import { createView } from "./paperShapes";
import { Block, Line, Tube } from "./SolidParts";
import { growFrom } from "./solidShapes";
import { Own } from "./ownIds";

/**
 * A yellow drop falls from a tap into a glass tank: crown, crater under the water, column with the drop's own yellow
 * liquid on its head, a freed ball, a second small splash, and rings with the finest ripples in front. Seen 20 degrees
 * from above through the front glass. All sizes come from dropMotion.ts.
 * The tank is a real box of thick glass, turned a little, on a board of oiled wood; behind it stands a brass kitchen tap
 * with its flange, spout, aerator and cross handle. The view has no perspective, so the splash fits into it exactly.
 */
const SEA = "#5FA8EE";
const SEA_D = "#2F78C4";
const TOP = "#CFE6FA";
const FOAM = "#EAF5FF";
const GOLD = "#FFC53D";
const GOLD_D = "#E39A12";
const BRASS = "#D9A441";
const Y = 110; // still water in the middle of the tank
const FLAT = 0.34;
const TALL = 0.94;
const [WIDE, DEEP] = [72, 54]; // half the tank from side to side and from front to back
const [LOW, RIM] = [-47, 17]; // bottom and rim, seen from the water
const see = createView({ tilt: 19.9, turn: 24, far: 1e8, at: [100, Y] }); // sin and cos of this tilt are FLAT and TALL
const FLOOR = Y - LOW * TALL; // height at which the middle of the bottom is drawn
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const ring = (r: number, z = 0) => ({ cx: 100, cy: Y - z * TALL, rx: r, ry: r * FLAT });
const at = (r: number, g: number, z: number): P2 => [100 + r * Math.cos(g), Y + r * FLAT * Math.sin(g) - z * TALL];
const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

/** A free drop: it shows the world upside down, dark above and bright below. */
const Bead = ({ x, y, rx, ry, isGold = false }: { x: number; y: number; rx: number; ry: number; isGold?: boolean }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(rx / 10).toFixed(4)} ${(ry / 10).toFixed(4)})`}>
    <circle r="10" fill={isGold ? GOLD : SEA} /><path d="M-9.4 -3 A10 10 0 0 1 9.4 -3 Q0 -7.4 -9.4 -3 Z" fill={isGold ? GOLD_D : SEA_D} /><path d="M-8 4.4 A9.2 9.2 0 0 0 8 4.4 Q0 8.4 -8 4.4 Z" fill={isGold ? "#FFF0B8" : FOAM} />
    <circle r="10" fill="none" stroke={INK} strokeWidth={(rx > 5 ? 28 : 13) / ((rx + ry) / 2)} /><ellipse cx="-3.6" cy="-3" rx="2.2" ry="1.7" fill={PAPER} />
  </g>
);

/** One wall of the crown, from its foot on the water up to the uneven edge; `isBack` = the far half, seen from inside. */
const Crown = ({ a, isBack }: { a: number; isBack: boolean }) => {
  const h = crownAt(a);
  if (a <= 0 || h < 0.7) return null;
  const r = ringAt(a);
  const lean = leanAt(a);
  const steps = range(61).map((i) => (isBack ? Math.PI : 0) + (i / 60) * Math.PI);
  const foot = steps.map((g) => at(r - h * lean * 0.9, g, 0));
  const edge = steps.map((g) => { const z = edgeAt(g, a); return at(r + (z - h) * lean, g, z); });
  const thick = rimAt(a) * 0.9;
  const fade = soft(h / 2);
  const heavy = soft((h - 2.4) / 2.6); // the lower it gets, the softer its outline
  const line = 3 + 1.6 * soft((a - 6) / 24);
  const tears = range(9).map((i) => { const g = steps[4 + i * 6]; const z = edgeAt(g, a); return poly([at(r + (z - h) * lean - 0.6, g, z * 0.82), at(r - h * lean * 0.4, g, z * 0.34)], true); }).join("");
  return (
    <g opacity={fade} strokeLinejoin="round" strokeLinecap="round">
      <path d={poly([...foot, ...[...edge].reverse()])} fill={isBack ? "#8CC2F4" : "#BBDDFB"} opacity={isBack ? 0.95 : 0.72} />
      <path d={tears} stroke={isBack ? SEA_D : PAPER} strokeWidth={isBack ? 1.2 : 1.8} opacity="0.75" fill="none" />
      {!isBack && <><path d={`${poly([foot[0], edge[0]], true)}${poly([foot[60], edge[60]], true)}`} stroke={INK} strokeWidth="2.4" opacity={heavy} /><path d={poly(foot, true)} fill="none" stroke={SEA_D} strokeWidth="1.8" /></>}
      <path d={poly(edge, true)} fill="none" stroke={SEA_D} strokeWidth={thick + line} /><path d={poly(edge, true)} fill="none" stroke={INK} strokeWidth={thick + line} opacity={heavy} /><path d={poly(edge, true)} fill="none" stroke={isBack ? "#A9D3F8" : FOAM} strokeWidth={thick + 0.6} />
    </g>
  );
};

/** A body of water turned round the middle axis, from the water up to its top. */
const turned = (top: number, width: (z: number) => number) => {
  const zs = range(49).map((i) => top * (1 - (1 - i / 48) ** 1.6));
  const right = zs.map((z): P2 => [100 + (z >= top ? 0 : width(z)), Y - z * TALL - (z > top * 0.8 ? 0.6 : 0)]);
  const base = width(0);
  const foot = range(17).map((i): P2 => at(base, Math.PI - (i / 16) * Math.PI, 0));
  return [...foot, ...right, ...[...right].reverse().map(([x, y]): P2 => [200 - x, y])];
};

/** Its outline: strong on the free part, running out thin and blue where it flows into the water. */
const Outline = ({ top, width }: { top: number; width: (z: number) => number }) => {
  const side = (from: number, k: number) => range(40).map((i): P2 => { const z = from + (top - from) * (1 - (1 - i / 39) ** 1.7); return [100 + k * (i === 39 ? 0 : width(z)), Y - z * TALL]; });
  const line = (from: number) => poly([...side(from, -1), ...side(from, 1).reverse()], true);
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={line(0)} stroke={SEA_D} strokeWidth="1.8" /><path d={line(top * 0.045)} stroke={INK} strokeWidth="2" /><path d={line(top * 0.1)} stroke={INK} strokeWidth="3.2" /></g>;
};

/** Kitchen tap of brass; its foot stands behind the tank, its mouth is right above the middle. */
const Tap = () => {
  const [fx, fy] = see(62, DEEP + 9, LOW - 1);
  const pipe: P2[] = [[fx, fy - 4], [fx, 27], ...range(9).map((i): P2 => { const g = (i / 8) * (Math.PI / 2); return [fx - 16 + Math.cos(g) * 16, 25 - Math.sin(g) * 16]; }), [112, 9], ...range(7).map((i): P2 => { const g = (i / 6) * (Math.PI / 2); return [112 - Math.sin(g) * 12, 21 - Math.cos(g) * 12]; })];
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={fx} cy={fy} rx="13" ry="4.6" fill={BRASS} stroke={INK} strokeWidth="2.8" /><ellipse cx={fx - 1} cy={fy - 1.4} rx="9.4" ry="2.8" fill="#F1CF7C" />
      <Tube dots={pipe} fill={BRASS} light="#F7DD97" width={8.6} line={2.6} />
      <Line dots={[[fx + 2.6, fy - 5], [fx + 2.6, 30]]} isOpen stroke="#A8741E" width={2} /><Line dots={[[fx - 16, 11.6], [113, 11.6]]} isOpen stroke="#A8741E" width={2} />
      {[40].map((y) => <g key={y}><path d={`M${fx - 7} ${y} H${fx + 7}`} stroke={INK} strokeWidth="7" /><path d={`M${fx - 7} ${y} H${fx + 7}`} stroke={blend(0.3, BRASS, "#F7DD97")} strokeWidth="2.6" /></g>)}
      <path d="M92 14.6 H108 L106.6 23 H93.4 Z" fill={BRASS} stroke={INK} strokeWidth="2.8" /><path d="M95.6 17 V21 M99 17 V21 M102.4 17 V21" stroke="#A8741E" strokeWidth="1.3" /><path d="M103.6 16 H106 L105 21.6 H102.8 Z" fill="#A8741E" />
      {/* valve with a red cross handle */}
      <path d="M136 4 H150 L148.4 14 H137.6 Z" fill={BRASS} stroke={INK} strokeWidth="2.6" /><path d="M145.4 5.4 H148.4 L147.2 12.6 H144.8 Z" fill="#A8741E" /><path d="M143 4 V-1" stroke={INK} strokeWidth="6" /><path d="M143 3 V-1" stroke="#F1CF7C" strokeWidth="2" />
      <ellipse cx="143" cy="-1" rx="12" ry="4" fill="#B8262C" stroke={INK} strokeWidth="2.6" /><ellipse cx="143" cy="-2.4" rx="12" ry="4" fill="#E5484D" stroke={INK} strokeWidth="1.6" /><path d="M134 -3.4 L152 -1.4 M138 0.2 L148 -5" stroke="#8A1218" strokeWidth="1.8" /><path d="M133.6 -3.2 Q136 -5.2 140 -5.4" fill="none" stroke="#FFB3A8" strokeWidth="1.5" /><circle cx="143" cy="-2.6" r="2" fill="#F1CF7C" stroke={INK} strokeWidth="1.1" />
    </g>
  );
};

export const DropObject: Draw = ({ t }) => {
  const up = ease(t, 0, 16);
  const s = Math.max(0, t) % LOOP;
  const a = after(s - HIT);
  const b = after(a - SECOND, 4);
  const water = waterAt(s);
  const depth = depthAt(a);
  const r = ringAt(a);
  const isOpen = a > 0 && a < 63;
  const mouth = r - crownAt(a) * leanAt(a) * 0.9; // where the crater meets the still water
  const hull = isOpen ? bowl(a, mouth, depth).map(([x, z]): P2 => [100 + x, Y + z * TALL]) : [];
  const [d2, r2, h2] = [second.depth(b), second.ring(b), second.height(b)];
  const fall = fallAt(s);
  const ball = ballAt(a);
  const top = a > 58 && a < PINCH ? topAt(a) : 0;
  const body = top > 0.5 ? turned(top, (z) => columnAt(z, a)) : [];
  // after the ball is free the rest of the column sinks back within a few frames
  const stump = a >= PINCH && a < PINCH + 20 ? 1 - soft((a - PINCH) / 20) : 0;
  const top2 = b > 18 && b < 58 ? second.top(b) : 0;
  const cake = cakeAt(a);
  const head = headAt(a);
  const heightAt = (x: number, y: number) => { const q = Math.min(water.length - 2, Math.hypot(x, y)); const i = Math.floor(q); return (water[i] + (water[i + 1] - water[i]) * (q - i)) * 0.9; };
  /** The edge of the water along one wall, from one corner to the next. */
  const shore = (x0: number, y0: number, x1: number, y1: number) => range(31).map((i): P2 => { const [x, y] = [x0 + ((x1 - x0) * i) / 30, y0 + ((y1 - y0) * i) / 30]; return see(x, y, heightAt(x, y)); });
  const [front, right] = [shore(-WIDE, -DEEP, WIDE, -DEEP), shore(WIDE, -DEEP, WIDE, DEEP)];
  const [rear, left] = [shore(WIDE, DEEP, -WIDE, DEEP), shore(-WIDE, DEEP, -WIDE, -DEEP)];
  const surface = [...front, ...right, ...rear, ...left];
  const corner = (x: number, y: number, z: number) => see(x * WIDE, y * DEEP, z);
  const frontWater = [...front, corner(1, -1, LOW), corner(-1, -1, LOW)];
  const rightWater = [...right, corner(1, 1, LOW), corner(1, -1, LOW)];
  const wet = [...front, ...right, corner(1, 1, LOW), corner(1, -1, LOW), corner(-1, -1, LOW)];
  const waves = crests(water, a < 122 ? r + 2 : 3).filter((c) => c.h > 0.03);
  const bubble = a > 50 && a < 221 ? { k: (a - 50) / 150, y: Y + 44 - 41 * Math.min(1, (a - 50) / 150) ** 0.9, x: 103 + Math.sin(a * 0.16) * 2.6 } : null;
  const veil = b > 6 && b < 92 ? { k: (b - 6) / 86 } : null;
  return (
    <g {...growFrom(up, 100, 188)}><g transform="translate(5 9.4) scale(0.94)">
      <defs>
        <Own.linearGradient id="drop-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8CC3F5" /><stop offset="1" stopColor="#3C86D6" /></Own.linearGradient>
        <Own.linearGradient id="drop-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F2F9FF" /><stop offset="0.5" stopColor="#A9CDEE" /><stop offset="1" stopColor="#E3F1FE" /></Own.linearGradient>
        <Own.clipPath id="drop-top"><path d={poly(surface)} /></Own.clipPath>
        <Own.clipPath id="drop-front"><path d={poly(wet)} /></Own.clipPath>
        <Own.clipPath id="drop-body"><path d={poly(body.length ? body : [[0, 0]])} /></Own.clipPath>
        <Own.clipPath id="drop-air"><path d={`M60 -40 H140 V${Y} H113 A13 ${13 * FLAT} 0 0 1 87 ${Y} H60 Z`} /></Own.clipPath>
      </defs>
      {/* board of wood, wide enough for the tank and the tap */}
      <Block on={see} at={[-WIDE - 5, -DEEP - 5, LOW - 6]} size={[WIDE * 2 + 10, DEEP * 2 + 22, 5]} tones={tonesOf("#C98B52", "#8A5A30", "#E3B07A")} line={4.6} inner={1.6} />
      {[-40, -14, 12, 38, 62].map((y, i) => <Line key={y} dots={range(9).map((k) => see(-WIDE - 4 + (k * (WIDE * 2 + 8)) / 8, y + Math.sin(k * 1.1 + i) * 1.2, LOW - 1))} isOpen stroke="#C98B52" width={1.2} />)}
      {/* tap: flange, pipe, spout with aerator, valve with its cross handle */}
      <Tap />
      {/* tank: the far walls, then the water with its two visible sides */}
      <Line dots={[corner(-1, 1, RIM), corner(1, 1, RIM), corner(1, 1, LOW), corner(-1, 1, LOW)]} fill="#E3F1FE" opacity={0.6} /><Line dots={[corner(-1, -1, RIM), corner(-1, 1, RIM), corner(-1, 1, LOW), corner(-1, -1, LOW)]} fill="#CFE4F8" opacity={0.6} />
      <Line dots={[corner(-1, 1, RIM), corner(-1, 1, 0)]} isOpen stroke="#5E86B4" width={1.8} />
      <Own.path d={poly(frontWater)} fill="url(#drop-sea)" /><path d={poly(rightWater)} fill="#3578C6" />
      <path d={poly(surface)} fill={TOP} /><path d={poly([...rear, ...left], true)} fill="none" stroke={SEA_D} strokeWidth="1.6" />
      <Own.g clipPath="url(#drop-front)">
        {/* the bottom of the tank; light nets on it: every ring is a lens */}
        <Line dots={[corner(-1, -1, LOW), corner(1, -1, LOW), corner(1, 1, LOW), corner(-1, 1, LOW)]} fill="#2F74C2" opacity={0.55} />
        {waves.map((c, i) => <ellipse key={i} cx="100" cy={FLOOR} rx={c.r} ry={c.r * FLAT} fill="none" stroke="#D9F0FF" strokeWidth={1 + Math.min(3, c.h * 1.6)} opacity={Math.min(0.5, c.h * 0.4)} />)}
        {[[-0.78, -0.5], [0.22, 0.36]].map(([u, v]) => <Line key={u} dots={[corner(u, -1, 0), corner(v, -1, 0), corner(v - 0.2, -1, LOW), corner(u - 0.2, -1, LOW)]} fill={PAPER} opacity={0.15} />)}
        {top > 34 && <ellipse cx="100" cy={FLOOR} rx={9 + top * 0.12} ry={(9 + top * 0.12) * FLAT} fill="#FFF3C4" opacity={0.7 * soft((top - 34) / 24)} />}
      </Own.g>
      <Own.g clipPath="url(#drop-top)">
        {[[-0.7, -0.3], [-0.16, -0.06]].map(([u, v]) => <Line key={u} dots={[corner(u, 1, 0), corner(v, 1, 0), corner(v - 0.34, -1, 0), corner(u - 0.34, -1, 0)]} fill={PAPER} opacity={0.5} />)}
        {/* mirror image of the falling drop, coming up to meet it, and of the column */}
        {fall && <ellipse cx="100" cy={Y + (1 - fall.far) * 82 * TALL} rx={WET * fall.grow} ry={WET * fall.grow} fill={GOLD} opacity={0.4 * (1 - soft((s - HIT + 2) / 5))} />}
        {body.length > 0 && <path d={poly(body.map(([x, y]): P2 => [x, 2 * Y - y]))} fill={SEA_D} opacity="0.3" />}
        {/* rings: a dark slope in front of every light crest */}
        {waves.map((c, i) => { const k = Math.min(1, c.h * 1.5); return <g key={i} fill="none"><ellipse {...ring(c.r + 1.6, 0)} stroke={SEA_D} strokeWidth={0.9 + Math.min(3.4, c.h * 1.5)} opacity={0.75 * k} /><ellipse {...ring(c.r, c.h * 0.8)} stroke={PAPER} strokeWidth={0.9 + Math.min(3, c.h * 1.2)} opacity={0.95 * k} /></g>; })}
        {droplets.map((_, i) => { const p = dropletAt(i, a); if (!p || p.ring < 0 || p.ring > 22) return null; const [x, y] = at(p.r, droplets[i].angle, 0); const k = p.ring / 22; return <g key={i} fill="none" strokeWidth={1.8 * (1 - k)}><ellipse cx={x} cy={y} rx={2 + k * 11} ry={(2 + k * 11) * FLAT} stroke={SEA_D} /><ellipse cx={x} cy={y} rx={1 + k * 6} ry={(1 + k * 6) * FLAT} stroke={PAPER} /></g>; })}
        {cake > 0.2 && <g><ellipse {...ring(58, 0)} fill={SEA} opacity={0.5 * soft(cake / 3)} /><ellipse {...ring(55, cake)} fill="#DCEEFD" stroke={SEA_D} strokeWidth="1.4" opacity={soft(cake / 3)} /></g>}
        {/* dish after the crown is gone: a round wall of water, dark inside */}
        {a > 50 && a < 130 && <g opacity={soft((a - 50) / 10) * (1 - soft((a - 96) / 34))}><ellipse {...ring(r + 2)} fill={SEA_D} opacity="0.6" /><ellipse {...ring(r - 1, crownAt(a))} fill="#9CCBF6" stroke={FOAM} strokeWidth={2 + rimAt(a) * 0.5} /><ellipse {...ring(r * 0.72, -1)} fill={SEA} opacity="0.8" /></g>}
      </Own.g>
      {/* the crater below the water: from outside its skin mirrors like silver; the yellow liquid lines the bottom */}
      {isOpen && depth > 1 && (
        <g opacity={soft((depth - 1) / 11)}>
          <Own.path d={poly(hull)} fill="url(#drop-skin)" opacity="0.93" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d={poly(hull.slice(7, 34).map(([x, y]): P2 => [100 + (x - 100) * 0.94, y - 2.6]), true)} fill="none" stroke={GOLD} strokeWidth={5.4 - Math.min(2.6, depth * 0.05)} strokeLinecap="round" />
          <path d={poly(hull.slice(9, 17).map(([x, y]): P2 => [100 + (x - 100) * 0.78, Y + (y - Y) * 0.74]), true)} fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" opacity="0.95" />
        </g>
      )}
      {isOpen && <g opacity={1 - soft((a - 50) / 9)}><ellipse {...ring(mouth)} fill={SEA_D} stroke={INK} strokeWidth="2" /><path d={`M${100 - mouth * 0.9} ${Y + 1} A${mouth * 0.9} ${mouth * FLAT * 0.86} 0 0 1 ${100 + mouth * 0.9} ${Y + 1} A${mouth * 0.9} ${mouth * FLAT * 0.4} 0 0 0 ${100 - mouth * 0.9} ${Y + 1} Z`} fill="#7DB8F2" /></g>}
      {d2 > 0.4 && (() => { const cup = bowl(20, r2 * 0.86, d2).map(([x, z]): P2 => [100 + x, Y + z * TALL]); return <g opacity={soft((d2 - 0.4) / 4)}><Own.path d={poly(cup)} fill="url(#drop-skin)" /><path d={poly(cup, true)} fill="none" stroke={INK} strokeWidth="2.4" /><ellipse {...ring(r2 * 0.86)} fill={SEA} stroke={SEA_D} strokeWidth="1.4" /></g>; })()}
      {/* the drop's own liquid sinks as a ring that rolls up from inside, and thins out */}
      {veil && (() => { const y = Y + 13 + veil.k * 27; const w = 8 + 12 * soft(veil.k * 1.4); const c = `C${100 - w * 0.4} ${y - 8} ${100 - w} ${y - 7} ${100 - w} ${y} C${100 - w} ${y + 5} ${100 - w * 0.45} ${y + 5} ${100 - w * 0.45} ${y + 1} C${100 - w * 0.45} ${y - 2} ${100 - w * 0.75} ${y - 2} ${100 - w * 0.74} ${y + 0.6}`; return <g fill="none" stroke={GOLD} strokeLinecap="round" strokeWidth={4.6 - 2.4 * veil.k} opacity={0.9 * (1 - soft((veil.k - 0.35) / 0.65)) * soft(b / 14)}><path d={`M100 ${Y + 8} L100 ${y - 5} ${c}`} /><path d={`M100 ${Y + 8} L100 ${y - 5} ${c}`} transform="translate(200 0) scale(-1 1)" /></g>; })()}
      {bubble && <g opacity={soft((a - 50) / 12)}>{a < 204 && <g opacity={1 - soft((a - 196) / 8)}><circle cx={bubble.x} cy={bubble.y} r="2.7" fill="#D9F0FF" stroke={INK} strokeWidth="1.5" /><circle cx={bubble.x - 0.8} cy={bubble.y - 0.8} r="0.8" fill={PAPER} /></g>}{a > 196 && <circle cx={bubble.x} cy={Y} r={2.4 + (a - 196) * 0.4} fill="none" stroke={PAPER} strokeWidth="1.5" opacity={soft((a - 196) / 6) * (1 - soft((a - 202) / 18))} />}</g>}
      <Crown a={a} isBack />
      {/* column */}
      {body.length > 0 && (
        <g opacity={soft((top - 0.5) / 5)}>
          <path d={poly(body)} fill={SEA} />
          <Own.g clipPath="url(#drop-body)">
            <path d={poly(body.map(([x, y]): P2 => [100 + (x - 100) * 0.66 + 6, y + 3]))} fill={SEA_D} opacity="0.45" /><path d={poly(body.map(([x, y]): P2 => [100 + (x - 100) * 0.62 - 3, y + 2]))} fill="#9CCDF8" />
            <path d={`M60 ${Y - top * TALL - 6} H140 V${Y - (top - head * 1.5) * TALL} ${[-1, 0, 1, 2].map((i) => `q-7 ${i % 2 ? 5 : 1} -12 ${i % 2 ? 0 : 0.6} q-3 ${8 + 4 * Math.sin(i * 2 + 1)} -6 0`).join(" ")} H60 Z`} fill={GOLD} /><path d={`M${100 + head * 0.35} ${Y - top * TALL} h20 v${head * 1.6} h-20 q6 ${-head * 0.8} 0 ${-head * 1.6} Z`} fill={GOLD_D} opacity="0.8" />
            {range(4).map((i) => <path key={i} d={`M${95 + i * 3.4} ${Y - (top - head * 1.7) * TALL} q${i % 2 ? 2 : -2} ${top * 0.14} 0 ${top * (0.24 + 0.1 * (i % 3))}`} fill="none" stroke={GOLD} strokeWidth={1.8 - i * 0.25} strokeLinecap="round" opacity="0.85" />)}
          </Own.g>
          <Outline top={top} width={(z) => columnAt(z, a)} />
          <path d={poly(range(9).map((i) => { const z = top * (0.18 + 0.66 * (i / 8)); return [100 - columnAt(z, a) * 0.52, Y - z * TALL] as P2; }), true)} fill="none" stroke={PAPER} strokeWidth="2.8" strokeLinecap="round" opacity="0.95" />
        </g>
      )}
      {stump > 0.02 && (() => { const high = 6.4 * stump; const width = (z: number) => columnAt(z / stump, PINCH - 0.01); return <g opacity={soft(stump * 2.4)}><path d={poly(turned(high, width))} fill={SEA} /><Outline top={high} width={width} /></g>; })()}
      {top2 > 0.2 && <g opacity={soft((top2 - 0.2) / 3)}><path d={poly(turned(top2, (z) => (z > top2 - 4 ? Math.sqrt(Math.max(0, 16 - (z - top2 + 4) ** 2)) : 0) || second.width(b) + 7 * Math.exp(-z / 2)))} fill={SEA} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" /><path d={`M98 ${Y - top2 * 0.7} V${Y - top2 * 0.3}`} stroke={PAPER} strokeWidth="2" strokeLinecap="round" /></g>}
      <Crown a={a} isBack={false} />
      {h2 > 0.2 && [1, 0].map((isBack) => { const g = range(41).map((i) => (isBack ? Math.PI : 0) + (i / 40) * Math.PI); const e = g.map((q) => at(r2, q, h2 * (1 + 0.16 * Math.sin(q * 7)))); return <g key={isBack} opacity={soft((h2 - 0.2) / 2)}><path d={poly([...g.map((q) => at(r2 * 0.86, q, 0)), ...[...e].reverse()])} fill={isBack ? "#8CC2F4" : "#BBDDFB"} opacity="0.85" /><path d={poly(e, true)} fill="none" stroke={INK} strokeWidth="5.4" strokeLinecap="round" /><path d={poly(e, true)} fill="none" stroke={FOAM} strokeWidth="1.8" strokeLinecap="round" /></g>; })}
      {beads(a).map((p, i) => { const z = edgeAt(p.angle, a); const [x, y] = at(ringAt(a) + (z - crownAt(a)) * leanAt(a), p.angle, z); return p.size > 0.3 ? <circle key={i} cx={x} cy={y - 1} r={p.size} fill={i % 4 === 1 ? GOLD : FOAM} stroke={INK} strokeWidth="1.7" /> : null; })}
      {droplets.map((q, i) => { const p = dropletAt(i, a); if (!p || p.ring > 0) return null; const [x, y] = at(p.r, q.angle, p.z); const w = 1 + 0.08 * Math.cos((a - q.born) * 0.35); const k = soft((a - q.born) / 5); return k > 0.02 && <Bead key={i} x={x} y={y} rx={q.size * w * k} ry={(q.size / w) * k} isGold={i % 4 === 1} />; })}
      {/* the freed ball sinks into the water that closes over it */}
      {ball && ball.sunk < 1 && <g opacity={1 - soft((ball.sunk - 0.5) * 2)}><ellipse cx="103" cy={Y - cake * TALL + 1} rx={ball.wide * 0.8} ry="2.6" fill={SEA_D} opacity="0.5" /><Bead x={100} y={Y - ball.z * TALL} rx={ball.wide} ry={ball.tall} isGold /></g>}
      {/* the drop on the tap and in the air */}
      {fall && (fall.isFree ? <Own.g clipPath="url(#drop-air)"><Bead x={100} y={Y - (1 - fall.far) * 82 * TALL} rx={WET * (1 + fall.wobble)} ry={WET * (1 - fall.wobble)} isGold /></Own.g> : null)}
      {/* what hangs on the tap: the growing drop, then the thread that draws back */}
      {fall && s < LEAVE + 8 && ((() => { const g = fall.isFree ? 1 - soft((s - LEAVE) / 8) : fall.grow; const y = 23 + 10.5 * g; const w = 3 + 8 * g; return <g><path d={`M95 22 C95 ${24 + 4 * g} ${100 - w} ${y - w * 0.4} ${100 - w} ${y} A${w} ${w} 0 0 0 ${100 + w} ${y} C${100 + w} ${y - w * 0.4} 105 ${24 + 4 * g} 105 22 Z`} fill={GOLD} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><ellipse cx={100 - w * 0.36} cy={y - w * 0.2} rx={w * 0.2} ry={w * 0.26} fill={PAPER} /></g>; })())}
      {/* front walls: the water line on the glass, thick edges, rim, reflections */}
      <path d={poly([...front, ...right], true)} fill="none" stroke={PAPER} strokeWidth="1.6" /><path d={poly([...front, ...right].map(([x, y]): P2 => [x, y + 1.8]), true)} fill="none" stroke={SEA_D} strokeWidth="1.6" />
      <Line dots={[corner(-1, -1, 0), corner(1, -1, 0), corner(1, -1, RIM), corner(-1, -1, RIM)]} fill="#E3F1FE" opacity={0.3} /><Line dots={[corner(1, -1, 0), corner(1, 1, 0), corner(1, 1, RIM), corner(1, -1, RIM)]} fill="#B9D6F2" opacity={0.35} />
      <Line dots={[corner(-0.9, -1, RIM - 4), corner(-0.9, -1, LOW + 14)]} isOpen stroke={PAPER} width={3} opacity={0.85} /><Line dots={[corner(-0.82, -1, RIM - 12), corner(-0.82, -1, LOW + 24)]} isOpen stroke={PAPER} width={1.8} opacity={0.85} /><Line dots={[corner(1, 0.7, RIM - 5), corner(1, 0.7, LOW + 12)]} isOpen stroke={PAPER} width={2} opacity={0.6} />
      <Line dots={[corner(1, -1, RIM), corner(1, -1, LOW)]} isOpen stroke={INK} width={4.4} /><Line dots={[corner(1, -1, RIM - 1), corner(1, -1, LOW + 1)]} isOpen stroke="#CDE6F7" width={1.6} />
      <Line dots={[corner(-1, -1, RIM), corner(-1, -1, LOW), corner(1, -1, LOW), corner(1, 1, LOW), corner(1, 1, RIM)]} isOpen stroke={INK} width={4.4} />
      <Line dots={[corner(-1, -1, RIM), corner(1, -1, RIM), corner(1, 1, RIM), corner(-1, 1, RIM)]} stroke={INK} width={5.4} /><Line dots={[corner(-1, -1, RIM), corner(1, -1, RIM), corner(1, 1, RIM), corner(-1, 1, RIM)]} stroke="#D8EEFA" width={2} />
    </g></g>
  );
};
