import { blend, puff, soft } from "./calm";
import { type Draw, INK, o } from "./objectStyle";
import { DISC, type LeafPose, SEED, SOIL, beeAt, budAt, dipAt, disc, frontAt, heightAt, leavesAt, nodesAt, onStem, petalAt, petals, rnd, rootAt, rootX, sideRoots, stemAt, sunAt, swingAt, zoomAt } from "./plantMotion";
import { Own } from "./ownIds";

/**
 * A sunflower grows out of a block of earth that is cut open: seed, root, hook with the shell as a hat, seed leaves, true
 * leaves, bud, flower, and a bee. The camera is close at first and pulls back. All growth comes from plantMotion.ts;
 * outlines keep their thickness while the camera moves.
 */
const LEAF = "#57AE62";
const LEAF_D = "#3B8450";
const LEAF_L = "#94D27A";
const STEM = "#7DBB5B";
const EARTH = "#6B4A35";
const EARTH_D = "#4A3226";
const GOLD = "#FFC53D";
const GOLD_D = "#F09A12";
const FLOOR = 194;
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const RAD = Math.PI / 180;
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Half of a sunflower leaf, 1 long: heart-shaped foot, blunt teeth, long tip. */
const HALF: P2[] = range(17).map((i) => { const y = i / 16; const w = 0.47 * Math.sin(Math.PI * Math.min(1, y + 0.02) ** 0.62) ** 0.85 * (1 - 0.18 * y); return [Math.max(0, w + (i % 2 && i > 1 && i < 15 ? 0.028 : 0)), y - 0.07 * Math.exp(-(((y - 0.06) / 0.07) ** 2))]; });

const Leaf = ({ l, z, x, y, isYoung }: { l: LeafPose; z: number; x: number; y: number; isYoung: number }) => {
  const size = l.size * z;
  const way = (deg: number): P2 => { const a = deg * RAD; return [Math.sin(a) * l.side, -Math.cos(a) + 0.4 * l.front * Math.sin(a)]; };
  const [p, q] = [way(l.rise), way(Math.min(118, l.rise + 34 * l.open))];
  const stalk = size * 0.36;
  const [bx, by] = [x + p[0] * stalk, y + p[1] * stalk];
  const long = Math.max(0.34, Math.hypot(...q)) * size;
  const [ex, ey] = [q[0] / Math.hypot(...q), q[1] / Math.hypot(...q)];
  const wide = size * mix(0.16, 0.62 + 0.3 * Math.abs(l.front), l.open);
  const at = (u: number, v: number): P2 => { const sag = 0.1 * v * v * l.open * long; return [bx + ex * v * long - ey * u * wide, by + ey * v * long + ex * u * wide + sag]; };
  const [right, left] = [HALF.map(([u, v]) => at(u, v)), HALF.map(([u, v]) => at(-u, v))];
  const isBehind = l.front < 0;
  const tone = isYoung > 0.5 ? LEAF_L : isBehind ? LEAF_D : LEAF;
  const thin = Math.min(2.1, 0.5 + size * 0.09);
  return (
    <g {...line}>
      <path d={`M${x} ${y} Q${mix(x, bx, 0.5) + p[0]} ${mix(y, by, 0.5) - 1} ${bx} ${by}`} fill="none" strokeWidth={thin + 2} /><path d={`M${x} ${y} Q${mix(x, bx, 0.5) + p[0]} ${mix(y, by, 0.5) - 1} ${bx} ${by}`} fill="none" stroke={STEM} strokeWidth={thin * 0.72} />
      <path d={poly([...left, ...[...right].reverse()])} fill={tone} strokeWidth={thin} /><path d={poly([...right, at(0, 1), at(0, 0)])} fill={INK} stroke="none" opacity="0.13" />
      {l.open > 0.25 && size > 9 && <g fill="none" stroke={isBehind ? "#6FAF74" : "#C6E8A8"} strokeWidth={thin * 0.5} opacity={l.open}><path d={poly([at(0, 0.02), at(0, 0.5), at(0, 0.93)], true)} /><path d={[-1, 1].map((k) => poly([at(0, 0.05), at(k * 0.2, 0.26), at(k * 0.3, 0.5)], true) + poly([at(0, 0.4), at(k * 0.2, 0.62)], true) + poly([at(0, 0.6), at(k * 0.13, 0.77)], true)).join("")} strokeWidth={thin * 0.36} /></g>}
      {l.i === 7 && size > 20 && <path d={poly([at(0.43, 0.34), at(0.3, 0.37), at(0.27, 0.43), at(0.32, 0.5), at(0.42, 0.5)], false)} fill="#FBF1E4" strokeWidth={thin * 0.7} />}
    </g>
  );
};

/** One half of the striped shell, 10 long, pointed at the bottom. */
const Shell = ({ side }: { side: number }) => <g transform={`scale(${side} 1)`}><path d="M0 -5 Q3.7 -4 3.4 0 Q2.6 3.6 0 5 Z" fill="#33303A" {...line} strokeWidth="1" /><path d="M1.3 -4 Q2.2 0 0.9 3.4 M2.6 -2.6 Q3 0 2 2.2" fill="none" stroke="#EDE7DA" strokeWidth="0.75" /></g>;

const Head = ({ t }: { t: number }) => {
  const grown = budAt(t);
  if (grown <= 0.01) return null;
  const open = soft(t, 248, 286);
  const size = mix(0.16, 1.24, grown);
  const front = frontAt(t);
  const petal = petals.map((p) => ({ ...p, u: petalAt(t, p.start) }));
  const Petal = ({ p }: { p: (typeof petal)[number] }) => { const reach = -Math.cos(Math.PI * Math.min(1, p.u)) * (p.u <= 0.5 ? 0.66 : 1) * p.long * Math.max(1, p.u); const w = p.isOuter ? 3.7 : 3.3; const dir = Math.sign(reach) || 1; const l = Math.max(2.2, Math.abs(reach)); const droop = p.u > 0.6 ? p.bend : 0; return <g transform={`rotate(${p.angle.toFixed(2)}) translate(${DISC * 0.9} 0) scale(${dir} 1)`}><path d={`M0 -1.7 C${l * 0.3} ${-w - 0.4} ${l * 0.72} ${-w + 0.6} ${l} ${droop * 0.14} C${l * 0.74} ${w - 0.4} ${l * 0.3} ${w + 0.3} 0 1.7 Z`} fill={p.isOuter ? "#FFB930" : "#FFD04E"} {...line} strokeWidth="1.5" />{l > 6 && <path d={`M2 -0.6 Q${l * 0.5} -1.6 ${l * 0.82} ${droop * 0.1 - 0.5} M2 0.8 Q${l * 0.5} 1.5 ${l * 0.76} ${droop * 0.1 + 0.6}`} fill="none" stroke={GOLD_D} strokeWidth="0.8" />}</g>; };
  const dots = { done: "", now: "", shut: "", green: "" };
  if (open > 0.02) for (const q of disc) { const spot = `M${q.x.toFixed(2)} ${q.y.toFixed(2)}h0`; if (q.r > front + 0.17) dots.done += spot; else if (q.r > front) dots.now += spot; else if (q.r > 0.42) dots.shut += spot; else dots.green += spot; }
  const row = (n: number, k: number, from: number, tip: number, w: number, fill: string) => range(n).map((i) => { const a = ((i + k * 0.5) / n) * 360 + rnd(i, 20 + k) * 8; return <path key={`${k}${i}`} transform={`rotate(${a.toFixed(2)})`} d={`M${from} ${-w} Q${mix(from, tip, 0.45)} ${-w * 1.12} ${tip} ${(rnd(i, 30 + k) - 0.5) * 2.4} Q${mix(from, tip, 0.45)} ${w * 1.12} ${from} ${w} Z`} fill={fill} {...line} strokeWidth="1.5" />; });
  return (
    <g transform={`scale(${size.toFixed(4)})`}>
      {row(13, 0, DISC * 0.82, DISC * mix(1.22, 1.75, soft(t, 215, 262)), 3.7, "#4E9A55")}
      {petal.filter((p) => p.u > 0.5 && p.isOuter).map((p, i) => <Petal key={`o${i}`} p={p} />)}{petal.filter((p) => p.u > 0.5 && !p.isOuter).map((p, i) => <Petal key={`n${i}`} p={p} />)}
      <circle r={DISC + 0.6} fill={open > 0.02 ? "#4B3417" : "#5DA85B"} {...line} strokeWidth="2.2" />
      {open > 0.02 && <g strokeLinecap="round" fill="none"><path d={dots.green} stroke="#8A9A3C" strokeWidth="1" /><path d={dots.shut} stroke="#2E1D10" strokeWidth="1.15" /><path d={dots.shut} stroke="#7F8E35" strokeWidth="0.6" /><path d={dots.done} stroke="#A35F1C" strokeWidth="1.25" /><path d={dots.now} stroke="#7A4310" strokeWidth="2" /><path d={dots.now} stroke="#FFD24A" strokeWidth="1.5" /></g>}
      {petal.filter((p) => p.u <= 0.5 && t > 246).map((p, i) => <Petal key={`f${i}`} p={p} />)}
      {/* the bud is closed by rows of pointed green leaves, that fold back when it opens */}
      {open < 0.98 && <g opacity={1 - soft(open, 0.82, 0.98)}>{row(12, 1, DISC * 0.98, DISC * mix(0.3, 1.5, open), 3.9, "#67B45F")}{row(9, 2, DISC * mix(0.7, 1, open), DISC * mix(0.02, 1.42, open), 3.3, "#7FC66C")}</g>}
    </g>
  );
};

export const SunflowerObject: Draw = ({ t }) => {
  const up = soft(t, 0, 24);
  const z = zoomAt(t);
  const stem = stemAt(t);
  const S = (x: number, y: number): P2 => [100 + x * z, SOIL - y * z];
  const height = heightAt(t);
  const tip = stem.points[stem.points.length - 1];
  const [tx, ty] = S(...tip);
  const tipTurn = stem.angle[stem.angle.length - 1] / RAD;
  // stem as a body with two sides
  const thick = (k: number) => mix(1.05, 3.7, soft(t, 78, 235)) * 1.35 * mix(1, 0.56, k) * z * 0.5;
  const sides = stem.points.map((p, i) => { const a = stem.angle[Math.min(stem.angle.length - 1, i)]; const w = thick(i / 60); const [x, y] = S(...p); return [[x - Math.cos(a) * w, y - Math.sin(a) * w], [x + Math.cos(a) * w, y + Math.sin(a) * w]] as [P2, P2]; });
  const pale = 1 - soft(t, 56, 82); // white-yellow before it has seen light
  const isUp = t > 36;
  // roots
  const deep = rootAt(t);
  const root = range(28).map((i) => { const d = (deep * i) / 27; return S(rootX(d), -SEED - d); });
  const [rx, ry] = root[root.length - 1];
  // seed and shell
  const drop = soft(t, 0, 24);
  const [sx, sy] = S(0, -SEED);
  const seedY = mix(sy - 74, sy, drop);
  const dent = 1 - soft(t, 23, 36);
  const split = soft(t, 24, 38);
  const off = soft(t, 86, 112);
  const lying = S(6.4, 0.5);
  const slip = stemAt(86); // where the stem loses its hat
  const hat = off > 0 ? { x: mix(S(...slip.points[60])[0], lying[0], off), y: mix(S(...slip.points[60])[1], lying[1], off), turn: mix(slip.angle[slip.angle.length - 1] / RAD, 82, off) } : { x: tx, y: ty, turn: tipTurn };
  // seed leaves: first on the tip, then left behind on the stem
  const seedOpen = soft(t, 74, 94);
  const low = t < 80 ? null : onStem(stem, Math.min(height, mix(height, nodesAt(t)[0] * 0.66, soft(t, 80, 104))));
  const [cx, cy, ca] = low ? [...S(low.x, low.y), low.angle / RAD] : [tx, ty, tipTurn];
  const cot = 6.4 * z * mix(0.55, 1, soft(t, 66, 100));
  const leaves = leavesAt(t).map((l) => { const p = onStem(stem, l.along); const [x, y] = S(p.x, p.y); return { l, x, y }; });
  const wet = soft(t, 24, 48) * (1 - soft(t, 70, 150));
  const crust = soft(t, 42, 58);
  const bug = t > 128 ? onStem(stem, mix(3, 0.6 * height, Math.min(1, (t - 128) / 190))) : null;
  const bee = beeAt(t);
  const sunX = 101 + 67 * sunAt(t);
  const sun = soft(t, 24, 50);
  return (
    <g opacity={soft(t, 0, 14)}>
      {/* sun: it moves twice across while the young head follows it */}
      <g transform={`translate(${sunX.toFixed(2)} ${(30 - 9 * (1 - sunAt(t) ** 2)).toFixed(2)}) scale(${sun.toFixed(3)})`}>{range(10).map((i) => <path key={i} d="M0 -16 V-21" transform={`rotate(${i * 36 + t * 0.35})`} {...line} stroke={GOLD_D} strokeWidth="3" />)}<circle r="11.4" fill={GOLD} {...line} strokeWidth="3.4" /><path d="M-6.4 -3 A7.4 7.4 0 0 1 -1 -7.2" fill="none" stroke="#FFF0BC" strokeWidth="2.6" strokeLinecap="round" /></g>
      <g transform={`translate(0 ${((1 - up) * 40).toFixed(2)})`}>
        <defs><Own.clipPath id="plant-earth"><rect x="11" y={SOIL} width="178" height={FLOOR - SOIL} rx="6" /></Own.clipPath></defs>
        <rect x="11" y={SOIL} width="178" height={FLOOR - SOIL} rx="6" fill={EARTH} />
        <Own.g clipPath="url(#plant-earth)">
          <path d={`M0 ${SOIL} H200 V${SOIL + 7 + 5 * z} Q150 ${SOIL + 10 + 4 * z} 100 ${SOIL + 7 + 5 * z} T0 ${SOIL + 9 + 4 * z} Z`} fill="#5B3D2B" /><path d={`M0 ${FLOOR - 9} Q60 ${FLOOR - 14} 110 ${FLOOR - 8} T200 ${FLOOR - 11} V200 H0 Z`} fill="#8A6344" />
          <ellipse cx="100" cy={SOIL + 14} rx={16 + 26 * soft(t, 24, 60)} ry={26} fill={EARTH_D} opacity={0.75 * wet} />
          {range(64).map((i) => { const x = 100 + (rnd(i, 1) - 0.5) * 178 * mix(1, z, 0.55); const y = SOIL + 3 + rnd(i, 2) * 42 * mix(1, z, 0.55); return <circle key={i} cx={x} cy={y} r={(0.7 + rnd(i, 3) * 1.3) * mix(1, z, 0.35)} fill={i % 3 ? "#8B684E" : EARTH_D} />; })}
          {[[-15, 8, 4.6], [21, 13, 5.4], [-33, 25, 5], [46, 30, 6.4], [-58, 12, 5], [66, 9, 3.6]].map(([x, d, r], i) => { const [px, py] = S(x, -d); return <path key={i} d={`M${-r} 1 Q${-r} ${-r * 0.8} 0 ${-r * 0.8} Q${r * 1.1} ${-r * 0.7} ${r} ${r * 0.2} Q${r * 0.5} ${r * 0.8} ${-r * 0.4} ${r * 0.7} Q${-r} ${r * 0.6} ${-r} 1 Z`} fill={i % 2 ? "#B9B2AB" : "#D2C6B4"} {...line} strokeWidth={2.2 / Math.sqrt(z)} transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${Math.sqrt(z).toFixed(3)})`} />; })}
          {/* earthworm in its tunnel */}
          {(() => { const w = range(15).map((i): P2 => [148 + i * 2.1 + Math.sin(t * 0.05) * 2, FLOOR - 13 + Math.sin(i * 0.62 + t * 0.09) * 2.3]); return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={poly([[138, FLOOR - 14], ...w, [186, FLOOR - 9]], true)} stroke={EARTH_D} strokeWidth="8" /><path d={poly(w, true)} stroke={INK} strokeWidth="5.6" /><path d={poly(w, true)} stroke="#E58F86" strokeWidth="3.2" /><path d={poly(w.slice(9, 11), true)} stroke="#F4B8AE" strokeWidth="3.6" /></g>; })()}
          {/* roots */}
          {deep > 0.05 && (
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {sideRoots.map((r, i) => { const free = deep - r.depth; if (free <= 0) return null; const long = r.reach * (1 - Math.exp(-(free * 3.4) / r.reach)) * mix(0.42, 1, soft(t, 80, 260)); const p = range(9).map((k): P2 => { const u = (k / 8) * long; return S(rootX(r.depth) + r.side * (u * Math.cos(r.slope) + 0.7 * Math.sin(u * 0.7 + i) * (k / 8)), -SEED - r.depth - u * Math.sin(r.slope) - 0.012 * u * u - 0.6 * Math.sin(u * 0.5 + i * 2)); }); return <g key={i}><path d={poly(p, true)} stroke={EARTH_D} strokeWidth="2.6" /><path d={poly(p, true)} stroke="#EBDDBF" strokeWidth="1.3" /></g>; })}
              <path d={poly(root, true)} stroke={EARTH_D} strokeWidth={4.4 + z * 0.4} /><path d={poly(root, true)} stroke="#F4E8CE" strokeWidth={2.4 + z * 0.4} />
              {/* fur of root hairs behind the tip, and the cap that pushes ahead */}
              {t > 24 && <path d={range(22).map((i) => { const k = 0.52 + (i / 22) * 0.36; const [x, y] = root[Math.min(27, Math.floor(k * 27))]; const s = i % 2 ? 1 : -1; const l = 4.6 * Math.sin(((k - 0.5) / 0.4) * Math.PI) * mix(1, 0.4, soft(t, 90, 170)); return `M${x} ${y + (i % 3)} l${s * l} ${0.8 + (i % 3) * 0.4}`; }).join("")} stroke="#FFF9EA" strokeWidth="0.8" opacity={0.9 * soft(t, 30, 58)} />}
              <circle cx={rx} cy={ry} r={1.7 + z * 0.24} fill="#D9A85A" stroke={INK} strokeWidth="1" />
            </g>
          )}
          {/* the hole for the seed closes again */}
          {dent > 0.01 && <path d={`M${100 - 12} ${SOIL - 1} Q${100 - 5} ${SOIL + 2} ${sx - 5} ${SOIL + (SEED * z + 6) * dent} H${sx + 5} Q105 ${SOIL + 2} 112 ${SOIL - 1} Z`} fill="#FBF1E4" />}
          {t < 40 && <g transform={`translate(${sx} ${seedY}) scale(${1.24 * (1 + 0.12 * soft(t, 24, 40))})`}>{split > 0.02 && <path d={`M-1.4 -2 Q0 4 ${rootX(0)} 6.4 Q1.4 4 1.6 -2 Z`} fill="#F4E8CE" />}<g transform={`rotate(${split * 9} 0 -5)`}><Shell side={-1} /></g><g transform={`rotate(${-split * 9} 0 -5)`}><Shell side={1} /></g></g>}
          {isUp && <path d={poly([...sides.map((q) => q[0]), ...sides.map((q) => q[1]).reverse()])} fill={blend(pale, STEM, "#F3EFC0")} {...line} strokeWidth="2.4" />}
        </Own.g>
        <rect x="11" y={SOIL} width="178" height={FLOOR - SOIL} rx="6" fill="none" {...o} />
        {/* what falls in at the beginning: the seed and three drops of rain */}
        {t < 23 && <g transform={`translate(${sx} ${seedY}) scale(1.24)`}><Shell side={-1} /><Shell side={1} /></g>}
        {[0, 1, 2].map((i) => { const k = (t - 20 - i * 5) / 16; const x = [91, 111, 101][i]; return k > 0 && k < 1.7 ? (k < 1 ? <path key={i} d="M0 -4 Q3 0.6 0 2.4 Q-3 0.6 0 -4 Z" fill="#5FA8EE" {...line} strokeWidth="1.4" transform={`translate(${x} ${mix(86, SOIL, k * k).toFixed(2)}) scale(1.4)`} opacity={soft(k, 0, 0.4)} /> : <path key={i} d={`M${x - 3 - k * 3} ${SOIL - 4} l-2 -2 M${x} ${SOIL - 5} v-3 M${x + 3 + k * 3} ${SOIL - 4} l2 -2`} {...line} stroke="#5FA8EE" strokeWidth="1.8" opacity={puff((k - 1) / 0.7)} />) : null; })}
        {/* crumbs and grass on the surface; the crust that the hook lifted stays lifted */}
        <g strokeLinejoin="round">{range(17).map((i) => { const x = 18 + i * 10.4 + rnd(i, 9) * 6; const r = 1 + rnd(i, 10) * 1.5; return Math.abs(x - 100) > 12 ? <path key={i} d={`M${x - r * 1.5} ${SOIL - 1} Q${x - r} ${SOIL - 2.4 - r} ${x + r * 0.4} ${SOIL - 2 - r} Q${x + r * 1.7} ${SOIL - 2} ${x + r * 1.6} ${SOIL - 1} Z`} fill="#8B684E" stroke={INK} strokeWidth="1.7" /> : null; })}</g>
        {[24, 57, 139, 178].map((x, k) => <g key={x} fill="none" strokeLinecap="round">{[INK, "#6DB57E"].map((c) => <path key={c} d={range(4).map((i) => `M${x + i * 1.6} ${SOIL - 2} q${(i - 1.5) * 1.4 + Math.sin(t * 0.07 + k) * 0.5} -4 ${(i - 1.5) * 3 + Math.sin(t * 0.07 + k) * 1.2} ${-7 - rnd(i + k * 4, 11) * 4}`).join("")} stroke={c} strokeWidth={c === INK ? 3 : 1.3} />)}</g>)}
        {crust > 0.01 && [-1, 1].map((k) => { const [x] = S(k * 1.1, 0); return <path key={k} d={`M0 0 L${k * 2.7 * z} 0 L${k * 2.3 * z} ${1.1 * z} L${k * 0.4 * z} ${0.9 * z} Z`} fill="#6B4A35" {...line} strokeWidth="1.9" transform={`translate(${x} ${SOIL - 1}) rotate(${k * 34 * crust} ${k * 2.7 * z} 0)`} />; })}
        <ellipse cx="103" cy={SOIL - 1} rx={6 + height * 0.42} ry="1.8" fill={INK} opacity={0.22 * soft(height, 6, 30)} />
        {/* the plant */}
        {leaves.filter((q) => q.l.front < 0).map((q) => <Leaf key={q.l.i} l={q.l} x={q.x} y={q.y} z={z} isYoung={1 - soft(q.l.age, 24, 60)} />)}
        {isUp && (() => { const first = sides.findIndex((q) => q[0][1] < SOIL + 1 && q[1][1] < SOIL + 1); if (first < 0) return null; const part = sides.slice(first); return <g><path d={poly([...part.map((q) => q[0]), ...part.map((q) => q[1]).reverse()])} fill={INK} {...line} strokeWidth="3.8" /><path d={poly([...part.map((q) => q[0]), ...part.map((q) => q[1]).reverse()])} fill={STEM} />{pale > 0 && <path d={poly([...part.map((q) => q[0]), ...part.map((q) => q[1]).reverse()])} fill="#F3EFC0" opacity={pale} />}<path d={poly(part.map(([a, b]): P2 => [mix(a[0], b[0], 0.74), mix(a[1], b[1], 0.74)]), true)} fill="none" stroke={LEAF_D} strokeWidth={Math.max(0.8, thick(0.3) * 0.5)} opacity={0.75 * (1 - pale)} />{t > 150 && <path d={part.filter((_, i) => i % 3 === 0).map(([a, b]) => `M${a[0]} ${a[1]} l-1.7 0.7 M${b[0]} ${b[1]} l1.7 0.7`).join("")} stroke={LEAF_D} strokeWidth="0.7" opacity="0.8" />}</g>; })()}
        {/* seed leaves; yellow at the end, then they fall */}
        {t > 40 && t < 242 && [-1, 1].map((k) => {
          const gone = t - 196 - (k > 0 ? 9 : 0);
          const old = soft(t, 164, 190);
          const f = soft(gone, 0, 34);
          const turn = ca + k * mix(3, 82, seedOpen) + k * 16 * old + Math.sin(gone * 0.16) * 44 * f * (1 - f);
          const [x, y] = gone > 0 ? [cx + k * 15 * f + Math.sin(gone * 0.16) * 12 * f * (1 - f), mix(cy, SOIL - 2, f)] : [cx, cy];
          const inside = mix(0.9, 1, soft(t, 78, 94));
          return <g key={k} opacity={1 - soft(t, 224, 242)} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)}) scale(${((cot / 10) * inside).toFixed(3)})`}><path d="M0 0 C-4 -2 -4.4 -8.4 0 -10.4 C4.4 -8.4 4 -2 0 0 Z" fill={old > 0 ? blend(old, "#8ED07C", "#E8C95A") : blend(pale, "#8ED07C", "#E4E79A")} {...line} strokeWidth={22 / cot} /><path d="M0 -1 V-8" stroke={blend(old, "#C9EFB0", "#C79A34")} strokeWidth={10 / cot} strokeLinecap="round" /></g>;
        })}
        {t >= 40 && <g transform={`translate(${hat.x.toFixed(2)} ${hat.y.toFixed(2)}) rotate(${hat.turn.toFixed(2)}) translate(0 ${(-cot * (0.62 - 0.3 * seedOpen) * (1 - off)).toFixed(3)}) scale(${(1.24 * mix(1, z / 4.2, off)).toFixed(4)} ${(-1.24 * mix(1, z / 4.2, off)).toFixed(4)})`}><g transform={`rotate(${12 + seedOpen * 22} 0 -5)`}><Shell side={-1} /></g><g transform={`rotate(${-12 - seedOpen * 22} 0 -5)`}><Shell side={1} /></g></g>}
        {leaves.filter((q) => q.l.front >= 0).sort((a, b) => a.l.front - b.l.front).map((q) => <Leaf key={q.l.i} l={q.l} x={q.x} y={q.y} z={z} isYoung={1 - soft(q.l.age, 24, 60)} />)}
        {/* growing tip: the next leaves are still folded round it */}
        {t > 84 && t < 214 && (() => { const k = soft(t, 84, 96) * (1 - soft(t, 190, 214)) * mix(0.75, 1.5, z / 4.2); return <g transform={`translate(${tx.toFixed(2)} ${(ty + 1).toFixed(2)}) rotate(${tipTurn.toFixed(2)}) scale(${k.toFixed(3)})`} {...line} strokeWidth="1.7"><path d="M-0.6 2 C-6 0 -6.6 -7 -4 -10.4 C-1.4 -7.4 0 -3 0.4 2 Z" fill={LEAF} /><path d="M0.6 2 C6 0.4 7 -5.6 4.8 -9 C1.8 -6.6 0 -3 -0.4 2 Z" fill={LEAF} /><path d="M-2.6 2.4 C-4 -3 -2 -9 0.2 -11.6 C2.4 -8.6 3.8 -3 2.6 2.4 Z" fill={LEAF_L} /><path d="M0.1 0 V-8" stroke={LEAF_D} strokeWidth="0.9" /></g>; })()}
        {/* a ladybird on its way up */}
        {bug && (() => { const [x, y] = S(bug.x, bug.y); return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(bug.angle / RAD + Math.sin(t * 0.2) * 3).toFixed(2)}) scale(${soft(t, 128, 146).toFixed(4)})`}><path d="M-3.4 -1 l-1.6 -1 M3.4 -1 l1.6 -1 M-3.4 1.4 l-1.6 0.8 M3.4 1.4 l1.6 0.8" stroke={INK} strokeWidth="0.9" /><circle cy="-3" r="1.7" fill={INK} /><ellipse rx="3" ry="3.5" fill="#E5342B" stroke={INK} strokeWidth="1.2" /><path d="M0 -3.4 V3.4" stroke={INK} strokeWidth="0.9" /><circle cx="-1.4" cy="-0.8" r="0.7" fill={INK} /><circle cx="1.4" cy="-0.8" r="0.7" fill={INK} /><circle cx="-1.3" cy="1.5" r="0.6" fill={INK} /><circle cx="1.3" cy="1.5" r="0.6" fill={INK} /></g>; })()}
        <g transform={`translate(${tx.toFixed(2)} ${(ty - 3 * budAt(t)).toFixed(2)}) rotate(${(tipTurn * 0.7).toFixed(2)}) scale(${Math.cos(swingAt(t) * 1.5 * RAD).toFixed(4)} ${(1 - dipAt(t) * 0.01).toFixed(4)})`}>
          <Head t={t} />
          {bee && <g transform={`translate(${bee.x.toFixed(2)} ${bee.y.toFixed(2)}) rotate(${bee.turn.toFixed(2)})`} opacity={bee.seen} {...line}>{[-1, 1].map((k) => <ellipse key={k} cx="-0.6" cy={k * 3.6} rx="2.2" ry="4.2" fill="#E6F2FF" stroke={INK} strokeWidth="1" opacity="0.85" transform={`rotate(${(k * mix(44, 16 + 9 * Math.sin(t * 0.9), bee.fly)).toFixed(2)} 0 0)`} />)}<ellipse rx="4.6" ry="3" fill="#F2A81D" strokeWidth="1.5" /><path d="M-1.6 -2.8 V2.8 M0.8 -3 V3" stroke={INK} strokeWidth="1.5" /><circle cx="4.6" r="2" fill="#5A3A1E" strokeWidth="1.1" /><path d="M6 -0.8 L8 -2 M6 0.8 L8 2" strokeWidth="0.8" />{t > 328 && <g opacity={soft(t, 328, 342)}><circle cx="-2" cy="-3.2" r="1.3" fill="#FFD24A" strokeWidth="0.6" /><circle cx="-2" cy="3.2" r="1.3" fill="#FFD24A" strokeWidth="0.6" /></g>}</g>}
        </g>
      </g>
    </g>
  );
};
