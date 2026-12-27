import { HIT, LEAVE, LOOP, PINCH, SECOND, WET, after, ballAt, beads, bowl, cakeAt, columnAt, crests, crownAt, depthAt, dropletAt, droplets, edgeAt, fallAt, headAt, leanAt, ringAt, rimAt, second, topAt, waterAt } from "./dropMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { Own } from "./ownIds";

/**
 * A yellow drop falls from a tap into a glass tank: crown, crater under the water, column with the drop's own yellow
 * liquid on its head, a freed ball, a second small splash, and rings with the finest ripples in front. Seen 20 degrees
 * from above through the front glass. All sizes come from dropMotion.ts.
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
const DEEP = 58; // half the tank from front to back
const FRONT = Y + DEEP * FLAT;
const REAR = Y - DEEP * FLAT;
const FLOOR = 188;
const [L, W] = [12, 176];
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

export const DropObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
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
  const edgeY = (x: number, far: number, sign: number) => { const q = Math.min(water.length - 2, Math.hypot(x - 100, far)); const i = Math.floor(q); return (sign > 0 ? FRONT : REAR) - (water[i] + (water[i + 1] - water[i]) * (q - i)) * TALL * 0.9; };
  const frontLine = range(45).map((i): P2 => [L + (i * W) / 44, edgeY(L + (i * W) / 44, DEEP, 1)]);
  const rearLine = range(45).map((i): P2 => [L + (i * W) / 44, edgeY(L + (i * W) / 44, DEEP, -1)]);
  const waves = crests(water, a < 122 ? r + 2 : 3).filter((c) => c.h > 0.03);
  const bubble = a > 50 && a < 221 ? { k: (a - 50) / 150, y: Y + 44 - 41 * Math.min(1, (a - 50) / 150) ** 0.9, x: 103 + Math.sin(a * 0.16) * 2.6 } : null;
  const veil = b > 6 && b < 92 ? { k: (b - 6) / 86 } : null;
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(0 ${((1 - up) * 44).toFixed(2)})`}>
      <defs>
        <Own.linearGradient id="drop-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8CC3F5" /><stop offset="1" stopColor="#3C86D6" /></Own.linearGradient>
        <Own.linearGradient id="drop-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F2F9FF" /><stop offset="0.5" stopColor="#A9CDEE" /><stop offset="1" stopColor="#E3F1FE" /></Own.linearGradient>
        <Own.clipPath id="drop-top"><path d={poly([...rearLine, ...[...frontLine].reverse()])} /></Own.clipPath>
        <Own.clipPath id="drop-front"><path d={`${poly(frontLine, true)}L${L + W} ${FLOOR}H${L}Z`} /></Own.clipPath>
        <Own.clipPath id="drop-body"><path d={poly(body.length ? body : [[0, 0]])} /></Own.clipPath>
        <Own.clipPath id="drop-air"><path d={`M60 -40 H140 V${Y} H113 A13 ${13 * FLAT} 0 0 1 87 ${Y} H60 Z`} /></Own.clipPath>
        <Own.clipPath id="drop-tank"><path d={`M${L} ${REAR - 90} H${L + W} V${FLOOR} H${L} Z`} /></Own.clipPath>
      </defs>
      {/* tap: a brass pipe that rises behind the tank and bends over it */}
      <g strokeLinecap="round" fill="none"><path d="M181 96 V26 Q181 9 164 9 H113 Q100 9 100 17" stroke={INK} strokeWidth="14" /><path d="M181 96 V26 Q181 9 164 9 H113 Q100 9 100 17" stroke={BRASS} strokeWidth="8.4" /><path d="M178.6 92 V27 Q178.6 11 164 7.4 H114" stroke="#F7DD97" strokeWidth="2.2" /></g>
      <path d="M92.4 15 H107.6 L106.4 23 H93.6 Z" fill={BRASS} stroke={INK} strokeWidth="3" strokeLinejoin="round" /><path d="M140 -1 V5 M131 -1.5 H149" stroke={INK} strokeWidth="7" strokeLinecap="round" /><path d="M131 -1.5 H149" stroke="#E5484D" strokeWidth="3" strokeLinecap="round" /><circle cx="140" cy="9" r="6" fill={BRASS} stroke={INK} strokeWidth="2.6" />
      {/* tank: glass behind, water inside */}
      <path d={`M${L} ${REAR - 13} H${L + W} V${FLOOR} H${L} Z`} fill="#E8F3FF" opacity="0.55" /><path d={`M${L} ${REAR - 13} H${L + W}`} stroke={INK} strokeWidth="2.4" opacity="0.8" />
      <Own.path d={`${poly(frontLine, true)}L${L + W} ${FLOOR}H${L}Z`} fill="url(#drop-sea)" />
      <path d={poly([...rearLine, ...[...frontLine].reverse()])} fill={TOP} /><path d={poly(rearLine, true)} fill="none" stroke={SEA_D} strokeWidth="1.6" />
      <Own.g clipPath="url(#drop-front)">
        {/* light nets on the floor: every ring is a lens */}
        <path d={`M${L} ${FLOOR - 13} H${L + W} V${FLOOR} H${L} Z`} fill="#2F74C2" opacity="0.6" />
        {waves.map((c, i) => <ellipse key={i} cx="96" cy={FLOOR - 4} rx={c.r} ry={c.r * 0.12} fill="none" stroke="#D9F0FF" strokeWidth={1 + Math.min(3, c.h * 1.6)} opacity={Math.min(0.5, c.h * 0.4)} />)}
        <path d={`M${L + 18} ${FRONT} L${L + 2} ${FLOOR} H${L + 22} L${L + 40} ${FRONT} Z M${L + 126} ${FRONT} L${L + 104} ${FLOOR} H${L + 118} L${L + 142} ${FRONT} Z`} fill={PAPER} opacity="0.13" />
        {top > 34 && <ellipse cx="98" cy={FLOOR - 5} rx={9 + top * 0.12} ry="3" fill="#FFF3C4" opacity={0.7 * soft((top - 34) / 24)} />}
      </Own.g>
      <Own.g clipPath="url(#drop-top)">
        <path d={`M${L + 14} ${REAR} H${L + 58} L${L + 34} ${FRONT + 3} H${L - 14} Z M${L + 68} ${REAR} H${L + 76} L${L + 52} ${FRONT + 3} H${L + 43} Z`} fill={PAPER} opacity="0.5" />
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
      {/* front glass */}
      <path d={poly(frontLine, true)} fill="none" stroke={PAPER} strokeWidth="1.6" /><path d={poly(frontLine.map(([x, y]): P2 => [x, y + 1.8]), true)} fill="none" stroke={SEA_D} strokeWidth="1.6" />
      <path d={`M${L} ${REAR - 13} V${FLOOR} H${L + W} V${REAR - 13}`} fill="none" {...o} /><path d={`M${L + 7} ${FRONT + 8} V${FLOOR - 10} M${L + 12} ${FRONT + 20} V${FLOOR - 22}`} stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
    </g>
  );
};
