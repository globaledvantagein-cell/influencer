import { CRUMBS, HALF, KNOCK, LAND, LOOP, R, STOP, TIP, type CoinPose, type V3, coinAt, crumbAt, dot, shakeAt, speedAt, tableAt } from "./coinMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";

/**
 * A coin on a wooden table: thrown up by a knock, it lands on its edge, spins, tips over and rolls on its rim until it
 * stops dead. It is a real cylinder seen from 35 degrees above: rim, ribs, both faces, mirror image and shadow are all
 * projected from the pose in coinMotion.ts, and the light on the turned metal sits where a lamp at the upper left would
 * put it. Own design, two metals, no state emblem.
 */
const BRASS = "#E2B64C";
const BRASS_D = "#A67A23";
const BRASS_L = "#FAE08F";
const STEEL = "#D3D9E2";
const STEEL_D = "#98A3B5";
const WOOD = "#DDA76B";
const WOOD_D = "#B97F45";
const COS = 0.819;
const SIN = 0.574;
const TABLE = 90;
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const at = (p: V3): P2 => [100 + p[0], 134 - p[2] * COS - p[1] * SIN];
const go = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const unit = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const VIEW: V3 = [0, -COS, SIN];
const LIGHT = unit([-0.5, 0.45, 0.75]);
const HALFWAY = unit([LIGHT[0] + VIEW[0], LIGHT[1] + VIEW[1], LIGHT[2] + VIEW[2]]); // a facet looking there mirrors the lamp
const COMPASS = range(48).map((i): P2 => [Math.cos((i / 48) * Math.PI * 2), Math.sin((i / 48) * Math.PI * 2)]);

/** Smallest shape that holds all the points. */
const hull = (points: P2[]): P2[] => {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]) => { const h: P2[] = []; for (const p of list) { while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; h.pop(); } h.push(p); } h.pop(); return h; };
  return [...half(s), ...half(s.reverse())];
};
const rim = (c: CoinPose, side: number, r = R) => { const m = go(c.centre, c.n, side * HALF); return COMPASS.map(([u, v]) => go(go(m, c.x, u * r), c.y, v * r)); };
const wedge = (deg: number, half: number, r0: number, r1: number) => { const p = (a: number, r: number) => `${(Math.cos((a * Math.PI) / 180) * r).toFixed(2)} ${(Math.sin((a * Math.PI) / 180) * r).toFixed(2)}`; return `M${p(deg - half, r0)} L${p(deg - half, r1)} A${r1} ${r1} 0 0 1 ${p(deg + half, r1)} L${p(deg + half, r0)} A${r0} ${r0} 0 0 0 ${p(deg - half, r0)} Z`; };

/** The number side and the wheat side, drawn flat with radius 46. */
const Face = ({ isFront }: { isFront: boolean }) => (
  <>
    <circle r={R} fill={BRASS_L} /><circle r={R - 2} fill={BRASS_D} /><circle cx="0.5" cy="0.7" r={R - 3} fill={BRASS} />
    {range(28).map((i) => <circle key={i} r="1.2" fill={BRASS_L} stroke={BRASS_D} strokeWidth="0.6" transform={`rotate(${(i * 360) / 28}) translate(38.4 0)`} />)}
    <circle r="33" fill={BRASS_D} /><circle r="32" fill={STEEL} />
    <g fill="none" stroke={STEEL_D} strokeWidth="0.5" opacity="0.75">{[29, 24.5, 19].map((r, i) => <path key={r} d={wedge(i * 97 + 20, 34 + i * 8, r, r).split(" L")[0] + ` A${r} ${r} 0 0 1 ${(Math.cos(((i * 97 + 54 + i * 8) * Math.PI) / 180) * r).toFixed(1)} ${(Math.sin(((i * 97 + 54 + i * 8) * Math.PI) / 180) * r).toFixed(1)}`} />)}</g>
    {isFront ? (
      <g strokeLinejoin="round"><path d="M-11.5 -13 L3.5 -24 H9.5 V17 H15 V24 H-9 V17 H-1 V-12 L-8 -7.4 Z" fill={STEEL_D} transform="translate(1.3 1.5)" /><path d="M-11.5 -13 L3.5 -24 H9.5 V17 H15 V24 H-9 V17 H-1 V-12 L-8 -7.4 Z" fill="#F4F7FB" stroke={INK} strokeWidth="2.4" /></g>
    ) : (
      <g strokeLinejoin="round" strokeLinecap="round"><path d="M0 27 C1 14 0 4 0 -10" fill="none" stroke={INK} strokeWidth="2.6" />
        {range(5).map((i) => [-1, 1].map((k) => <path key={`${i}${k}`} d="M0 0 C1.5 -6 7 -9.4 10.6 -9 C10.6 -3.6 6 1.2 0 0 Z" fill={BRASS} stroke={INK} strokeWidth="1.7" transform={`translate(0 ${10 - i * 6.4}) scale(${k} 1)`} />))}
        <path d="M0 -17 C-4 -20 -3.4 -26 0 -29 C3.4 -26 4 -20 0 -17 Z" fill={BRASS} stroke={INK} strokeWidth="1.7" />{[-1, 1].map((k) => <path key={k} d={`M${k * 3} 24 C${k * 10} 23 ${k * 17} 16 ${k * 18} 9 C${k * 10} 10 ${k * 4} 15 ${k * 3} 24 Z`} fill="#EEF2F7" stroke={INK} strokeWidth="1.5" />)}</g>
    )}
  </>
);

const Coin = ({ c }: { c: CoinPose }) => {
  const seen = dot(c.n, VIEW);
  const side = seen >= 0 ? 1 : -1;
  const m = at(go(c.centre, c.n, side * HALF));
  const [zero, ax, ay] = [at([0, 0, 0]), at(c.x), at(c.y)];
  const M = [(ax[0] - zero[0]) * side, (ax[1] - zero[1]) * side, -(ay[0] - zero[0]), -(ay[1] - zero[1]), ...m].map((v) => v.toFixed(4)).join(" ");
  const [near, far] = [rim(c, side), rim(c, -side)];
  // the edge is ribbed in three stretches, smooth in between
  const ribs = range(90).filter((i) => i % 30 < 19).map((i) => { const a = (i / 90) * Math.PI * 2; const u = go([c.x[0] * Math.cos(a), c.x[1] * Math.cos(a), c.x[2] * Math.cos(a)], c.y, Math.sin(a)); return dot(u, VIEW) > 0.08 ? poly([at(go(go(c.centre, u, R), c.n, HALF * 0.86)), at(go(go(c.centre, u, R), c.n, -HALF * 0.86))], true) : ""; }).join("");
  // light on turned metal: two wedges along the direction in which the face would have to lean to mirror the lamp
  const lamp = (Math.atan2(-dot(HALFWAY, c.y), dot(HALFWAY, c.x) * side) * 180) / Math.PI;
  const facing = Math.max(0, dot(c.n, HALFWAY) * side);
  const calm = 1 / (1 + (c.speed / 26) ** 2);
  const wide = c.speed > 24 ? 12 + (c.speed - 24) * 1.1 : 12;
  return (
    <g strokeLinejoin="round">
      <path d={poly(hull([...near, ...far].map(at)))} fill={BRASS_D} stroke={INK} strokeWidth="5" />
      <path d={poly(hull([...near, ...far].map(at)))} fill={BRASS_D} />
      <path d={ribs} stroke="#6E4E12" strokeWidth="0.9" /><path d={poly(hull([...near, ...rim(c, side * 0.35)].map(at)))} fill={BRASS_L} opacity="0.35" />
      {Math.abs(seen) > 0.03 && (
        <g transform={`matrix(${M})`}>
          <Face isFront={side > 0} />
          <g fill={PAPER}>{[0, 180].map((k) => <g key={k}><path d={wedge(lamp + k, wide, 4, 32)} opacity={(0.16 + 0.4 * facing) * (0.4 + 0.6 * calm)} /><path d={wedge(lamp + k + 4, wide * 0.8, 34, 43)} opacity={0.62 * (0.45 + 0.55 * calm)} /></g>)}</g>
          <circle r={R - 1} fill={PAPER} opacity={(0.38 * calm * Math.max(0, (facing - 0.93) / 0.07) ** 2).toFixed(3)} />
        </g>
      )}
      <path d={poly(near.map(at))} fill="none" stroke={INK} strokeWidth="1.8" />
    </g>
  );
};

export const CoinObject: Draw = ({ t }) => {
  const up = back(t, 0, 12);
  const s = Math.max(0, t) % LOOP;
  const c = coinAt(s);
  const jolt = tableAt(s);
  const shake = shakeAt(s);
  const flat = (r: number) => ({ rx: r, ry: r * SIN });
  const shadow = hull([...rim(c, 1), ...rim(c, -1)].map((p) => at([p[0] - (p[2] * LIGHT[0]) / LIGHT[2], p[1] - (p[2] * LIGHT[1]) / LIGHT[2], 0])));
  const image = hull([...rim(c, 1), ...rim(c, -1)].map((p) => at([p[0], p[1], -p[2]])));
  const imageFace = rim(c, dot([c.n[0], c.n[1], -c.n[2]], VIEW) >= 0 ? 1 : -1).map((p) => at([p[0], p[1], -p[2]]));
  const foot = at([c.foot[0], c.foot[1], 0]);
  const isRolling = s > TIP && s < STOP;
  const track = isRolling ? range(15).map((i) => { const a = ((c.psi - (i / 14) * c.speed * 2.4) * Math.PI) / 180; const r = R * Math.cos((c.tilt * Math.PI) / 180); return at([c.centre[0] + Math.cos(a) * r, c.centre[1] + Math.sin(a) * r, 0]); }) : [];
  const ghosts = s > KNOCK && s < TIP && (s < LAND || speedAt(s) > 12) ? [0.62, 0.31].map((k) => coinAt(Math.max(KNOCK, s - k))) : [];
  const crumbs = CRUMBS.map((k, i) => ({ ...k, i, p: crumbAt(i, s) }));
  const Crumb = ({ i, p, size }: (typeof crumbs)[number]) => { const [x, y] = at(p); const low = at([p[0], p[1], 0]); return <g><ellipse cx={low[0] + 1} cy={low[1] + 0.8} rx={size * 1.1} ry={size * 0.5} fill={INK} opacity={0.28 / (1 + p[2] * 0.12)} /><path d={["M-1.3 0.5 L-0.9 -0.5 L-0.2 -0.4 L0.3 -1.1 L1.2 -0.2 L0.8 0.2 L0.9 0.8 L-0.3 0.9 Z", "M-1.2 0.7 L-1.1 -0.2 L-0.3 -1 L0.2 -0.6 L0.9 -0.8 L1.4 0.6 L0.2 1 Z", "M-1.4 0.3 L-0.4 -0.7 L0.8 -0.9 L1.1 0.1 L0.4 0.4 L0.2 1 L-0.8 0.8 Z"][i % 3]} fill={["#E3AE6B", "#C98A45", "#A8692F"][i % 3]} stroke={INK} strokeWidth={1.15 / size} strokeLinejoin="round" transform={`translate(${x.toFixed(2)} ${(y - size * 0.7).toFixed(2)}) rotate(${(i * 50 + p[2] * 34).toFixed(0)}) scale(${size})`} /></g>; };
  const [gx, gy] = at([62, 38, 0]);
  const beat = isRolling || (s >= LAND && s < TIP) ? (c.psi / 360) % 1 : 0;
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(0 ${((1 - up) * 40 - jolt).toFixed(2)})`}>
      {/* table: a round board of five planks */}
      <path d={`M${100 - TABLE} 134 V143 A${TABLE} ${TABLE * SIN} 0 0 0 ${100 + TABLE} 143 V134 Z`} fill={WOOD_D} {...o} /><ellipse cx="100" cy="134" {...flat(TABLE)} fill={WOOD} {...o} />
      <clipPath id="coin-table"><ellipse cx="100" cy="134" {...flat(TABLE - 2)} /></clipPath>
      <g clipPath="url(#coin-table)">
        <path d="M0 74 H200 V104 H0 Z M0 124 H200 V145 H0 Z" fill="#E5B47C" /><path d="M0 104 H200 M0 124 H200 M0 145 H200 M0 167 H200" stroke={WOOD_D} strokeWidth="1.6" />
        <g fill="none" stroke={WOOD_D} strokeWidth="0.9" opacity="0.65" strokeLinecap="round"><path d="M30 94 Q60 90 96 94 T170 93 M48 114 Q84 109 118 114 T186 113 M12 135 Q40 131 70 135 T128 134 M136 137 Q160 133 188 137 M26 156 Q66 151 104 156 T172 155 M52 177 Q90 172 140 177 M18 118 Q30 115 40 118" /><path d="M150 153 q8 -3.4 16 0 q-8 3.4 -16 0 Z M154 153 q4 -1.4 8 0 M44 133 q7 -3 14 0 q-7 3 -14 0 Z" /></g>
        <path d="M22 118 L74 80 H112 L30 146 Z" fill={PAPER} opacity="0.16" />
        {/* mirror image and shadow meet the coin only where it touches */}
        <g opacity="0.24"><path d={poly(image)} fill={BRASS_D} /><path d={poly(imageFace)} fill="#EFD48A" /></g>
        <path d={poly(shadow)} fill="#5B2F0C" opacity={(0.3 / (1 + Math.max(0, c.centre[2] - R) * 0.03)).toFixed(3)} />
        {c.isDown && c.tilt > 0 && <ellipse cx={foot[0]} cy={foot[1]} rx="7" ry="3.4" fill="#3A1C05" opacity="0.5" />}
        {track.length > 0 && <path d={poly(track, true)} fill="none" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" opacity={Math.min(0.55, c.speed / 60)} />}
        {/* rings on the wood: where the table was hit from below, where the coin came down, where it stopped */}
        {[KNOCK, LAND, STOP].map((h, i) => { const k = (s - h) / 14; return k > 0 && k < 1 ? <ellipse key={h} cx="100" cy="134" {...flat([48, 10, 50][i] + 34 * k * (2 - k))} fill="none" stroke={PAPER} strokeWidth={3 * (1 - k)} opacity={0.8 * (1 - k)} /> : null; })}
      </g>
      {/* biscuit that the crumbs come from */}
      <g transform={`translate(${at([-60, 40, 0]).join(" ")}) rotate(${(shake * 2.4 * Math.sin(s * 2.1)).toFixed(2)})`}><ellipse cy="1.6" rx="17" ry="9.4" fill={INK} opacity="0.22" /><path d="M-16 -4 V-1 A16 8.6 0 0 0 15 1.4 V-2 Z" fill="#A8692F" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M-16 -4 A16 8.8 0 0 1 8 -11.4 Q6 -8 10 -7.6 Q9.6 -4.6 15.4 -5 A16 8.8 0 0 1 -16 -4 Z" fill="#D99A55" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><g fill="#5E3417">{[[-8, -6], [-1, -9], [1, -2], [-6, -0.6], [8, -1.4]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2" ry="1.3" />)}</g></g>
      {/* water glass: its rings beat with the coin */}
      <g transform={`translate(${gx} ${gy})`} strokeLinejoin="round">
        <ellipse cx="9" cy="-3" rx="17" ry="7" fill="#5B2F0C" opacity="0.2" /><path d="M-14 -31 L-11.5 0 A11.5 6.4 0 0 0 11.5 0 L14 -31 A14 7.6 0 0 1 -14 -31 Z" fill="#DCEEFF" opacity="0.75" /><path d="M-13 -19 L-11.5 -1.5 A11.5 6.4 0 0 0 11.5 -1.5 L13 -19 Z" fill="#8FC4F5" />
        <ellipse cy="-19" rx="13" ry="7" fill="#BFE0FF" stroke="#4D8FD6" strokeWidth="1" />
        {range(3).map((i) => { const k = (beat + i) / 3; return <ellipse key={i} cy="-19" rx={12.4 * (1 - k) + 0.6} ry={6.7 * (1 - k) + 0.3} fill="none" stroke={i % 2 ? "#4D8FD6" : PAPER} strokeWidth="1.1" opacity={Math.min(1, shake * 5) * Math.sin(Math.PI * Math.min(1, k + 0.12))} />; })}
        <path d="M-14 -31 L-11.5 0 A11.5 6.4 0 0 0 11.5 0 L14 -31" fill="none" stroke={INK} strokeWidth="3" /><ellipse cy="-31" rx="14" ry="7.6" fill="none" stroke={INK} strokeWidth="2.6" /><path d="M-9 -23 L-7.6 -4" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      {crumbs.filter((k) => k.p[1] >= 0).map((k) => <Crumb key={k.i} {...k} />)}
      {ghosts.map((g, i) => <path key={i} d={poly(hull([...rim(g, 1), ...rim(g, -1)].map(at)))} fill={BRASS_L} opacity={0.2 + i * 0.12} />)}
      <Coin c={c} />
      {crumbs.filter((k) => k.p[1] < 0).map((k) => <Crumb key={k.i} {...k} />)}
      {/* a last glint wanders over the number that lies still */}
      {s > STOP + 8 && (() => { const k = (s - STOP - 8) / 44; return k < 1 ? <path d="M0 -1 L0.16 -0.16 L1 0 L0.16 0.16 L0 1 L-0.16 0.16 L-1 0 L-0.16 -0.16 Z" fill={PAPER} stroke={INK} strokeWidth="0.14" transform={`translate(${72 + k * 50} ${116 + k * 6}) scale(${(Math.sin(k * Math.PI) * 9).toFixed(2)})`} /> : null; })()}
    </g>
  );
};
