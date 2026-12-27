import { BEGIN, DROP, END, KNIFE, KNIFE_ARM, type Kind, LAND, LEAVE, LOOP, LYE, OVEN, SHAKER, SLIDE, SLIDE_TIME, SPEED, TIP, arriveAt, dropAt, kindOf, knifeAt, lookAt, mod, orderOf, placeOf, slideWay, smooth, tipAt } from "./breadovenMotion";
import { type Draw, INK, PAPER, ease } from "./objectStyle";
import { Own } from "./ownIds";

/**
 * A tunnel oven with its bakery line, one free-standing machine cut open along its side. Pretzels and rolls ride on a net
 * belt; place is time, so all ages lie side by side: raw, risen, split, brown. A round magnifier goes with one pretzel from
 * the lye to the brown crust, then looks at the basket on its scale.
 * Baking and motion are calculated in breadovenMotion.ts. Belt seen from about 45 degrees above: depth is drawn at 0.72.
 */
type P = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const f4 = (v: number) => v.toFixed(4);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixHex = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, "0")).join("")}`;
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const DEPTH = 0.72;
const ROW = 121; // middle of the belt in the picture
const STEEL = "#C3C9CF";
const STEEL_D = "#8E96A3";
const STEEL_L = "#EEF1F5";
const LYE_C = "#F0DC8A";
const CRUST = ["#F2E2BF", "#EFCF8E", "#DDA04E", "#C0732B", "#9C4F1C", "#7D3814"];
/** Colour of the crust for a share of browning, 0 raw to 1 dark. */
const crust = (b: number) => { const v = Math.min(0.9999, Math.max(0, b)) * 5; return mixHex(CRUST[Math.floor(v)], CRUST[Math.floor(v) + 1], v % 1); };

/* ---------------------------------------------------------------- the pretzel: one strand, thick belly, thin arms, twisted once */
const ARM: [number, number, number][] = [[-7, 2.6, 1.3], [-3.6, 0, 1.12], [0, -2.5, 1.1], [1.5, -4.3, 1.12], [0, -6.1, 1.25], [-3.8, -8.1, 1.5], [-7.7, -7, 1.85], [-10.2, -2.6, 2.2], [-8.7, 3, 2.6], [-4.6, 6.4, 2.95]];
const STRAND = [...ARM, [0, 7.2, 3.05] as [number, number, number], ...ARM.slice().reverse().map(([x, y, r]): [number, number, number] => [-x, y, r])];
/** Point on the strand (Catmull-Rom), u = 0 to 20. */
const strandAt = (u: number): [number, number, number] => {
  const i = Math.min(19, Math.max(0, Math.floor(u)));
  const k = u - i;
  const p = [Math.max(0, i - 1), i, i + 1, Math.min(20, i + 2)].map((n) => STRAND[n]);
  return [0, 1, 2].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * k + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * k * k + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * k * k * k)) as [number, number, number];
};
type Look = ReturnType<typeof lookAt>;
/** The strand between u0 and u1 as it lies on the belt: middle line in the picture and its radius. */
const tube = (u0: number, u1: number, look: Look, yaw: number) => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const fat = Math.sqrt(look.tall * look.wide);
  return range(Math.ceil(Math.abs(u1 - u0) * 4) + 1).map((i, _, all) => { const [x, y, r] = strandAt(u0 + ((u1 - u0) * i) / (all.length - 1)); return { x: (x * c - y * s) * look.wide, y: (x * s + y * c) * look.wide * DEPTH - r * fat * 0.62, r: r * fat }; });
};
type Tube = ReturnType<typeof tube>;
/** Its two sides, `k` times as thick and shifted up by `up` radii. */
const sides = (list: Tube, k: number, up: number): [P[], P[]] => {
  const pair = list.map((p, i) => { const a = list[Math.max(0, i - 1)]; const b = list[Math.min(list.length - 1, i + 1)]; const n = Math.hypot(b.x - a.x, b.y - a.y) || 1; const [nx, ny] = [-(b.y - a.y) / n, (b.x - a.x) / n]; const y = p.y - up * p.r; return [[p.x + nx * p.r * k, y + ny * p.r * k], [p.x - nx * p.r * k, y - ny * p.r * k]] as [P, P]; });
  return [pair.map((q) => q[0]), pair.map((q) => q[1])];
};
const pts = (list: P[]) => list.map(([x, y]) => `${f2(x)} ${f2(y)}`).join(" L");
const ribbon = (list: Tube, k: number, up: number, cap: boolean) => { const [a, b] = sides(list, k, up); const r = f2(list[list.length - 1].r * k); return `M${pts(a)} ${cap ? `A${r} ${r} 0 0 0 ${pts([b[b.length - 1]])}` : ""} L${pts(b.slice().reverse())} Z`; };
const rim = (list: Tube, cap: boolean) => { const [a, b] = sides(list, 1, 0); const r = f2(list[list.length - 1].r); return cap ? `M${pts(a)} A${r} ${r} 0 0 0 ${pts([b[b.length - 1]])} L${pts(b.slice().reverse())}` : `M${pts(a)} M${pts(b)}`; };
const SALT = range(24).map((i) => ({ u: [0.8, 1.7, 5.3, 5.9, 6.5, 7, 7.5, 8.1, 8.6, 9.2, 9.8, 10.4, 11, 11.6, 12.1, 12.7, 13.2, 13.8, 14.4, 14.9, 18.4, 19.2, 7.8, 12.4][i], off: (rnd(i, 1) - 0.5) * 0.9, turn: rnd(i, 2) * 90, size: 0.75 + rnd(i, 3) * 0.4 }));

type PieceProps = { look: Look; w: (px: number) => number; yaw?: number; salted: boolean; glow: number; isCooling?: boolean };
const Pretzel = ({ look, w, yaw = 0, salted, glow }: PieceProps) => {
  const wet = look.brown < 0.05 && look.shine > 0 ? 0.09 : 0;
  const b = look.brown + wet;
  const top = mixHex(crust(b + 0.12 * Math.min(1, look.brown * 5)), "#FF9A45", glow * 0.24);
  const mid = crust(b);
  const foot = crust(b * 0.85 + (look.brown < 0.05 ? 0.07 : 0));
  const parts: [number, number, boolean][] = [[4.8, 15.2, false], [15, 17.1, false], [5.3, 2.9, false], [3.1, 0, true], [16.9, 20, true]]; // back to front: loop, twist, ends
  const belly = tube(8.3, 11.7, look, yaw);
  const open = look.split * 1.95; // half of the opening
  const lens = (k: number) => { const n = belly.length - 1; const side = (s: number) => belly.map((p, i): P => [p.x, p.y + p.r * 0.12 + s * open * k * Math.sin((Math.PI * i) / n) ** 0.7 * (1 + 0.16 * Math.sin(i * 2.6 + s))]); return `M${pts(side(-1))} L${pts(side(1).reverse())} Z`; };
  const pale = crust(look.brown * 0.35);
  return (
    <g>
      {parts.map(([u0, u1, cap], i) => { const q = tube(u0, u1, look, yaw); return <g key={i}><path d={rim(q, cap)} fill="none" stroke={INK} strokeWidth={w(2.6)} strokeLinejoin="round" strokeLinecap="butt" /><path d={ribbon(q, 1, 0, cap)} fill={foot} /><path d={ribbon(q, 0.8, 0.16, cap)} fill={mid} /><path d={ribbon(q, 0.46, 0.36, cap)} fill={top} />{look.shine > 0 && <path d={`M${pts(q.map((p): P => [p.x - p.r * 0.1, p.y - p.r * 0.56]))}`} fill="none" stroke="#FFF1D6" strokeWidth={0.75} strokeLinecap="round" strokeDasharray="5 2.4 2 3.4" opacity={f2(look.shine * 0.8)} />}</g>; })}
      {look.split > 0 && <g><path d={lens(1.18)} fill={crust(look.brown + 0.2 * Math.min(1, look.brown * 4) + 0.1)} /><path d={lens(1)} fill={pale} stroke={INK} strokeWidth={w(0.7)} />{look.split > 0.5 && <path d={range(6).map((i) => { const p = belly[2 + Math.round((i * (belly.length - 5)) / 5)]; return `M${f2(p.x - 0.8)} ${f2(p.y + p.r * 0.12 - 0.5 + (i % 2) * 0.8)} l1.6 ${f2(0.5 - (i % 3) * 0.4)}`; }).join(" ")} stroke={crust(look.brown * 0.35 + 0.22)} strokeWidth="0.45" strokeLinecap="round" />}</g>}
      {look.brown > 0.45 && range(16).map((i) => { const p = tube(5.2 + i * 0.62, 5.3 + i * 0.62, look, yaw)[0]; return <circle key={i} cx={f2(p.x + (rnd(i, 7) - 0.5) * p.r)} cy={f2(p.y - p.r * (0.2 + 0.4 * rnd(i, 8)))} r={f2(0.2 + 0.18 * rnd(i, 9))} fill="#E7A45C" opacity={f2(Math.min(1, (look.brown - 0.45) * 3) * 0.85)} />; })}
      {salted && SALT.map((g, i) => { const p = tube(g.u, g.u + 0.1, look, yaw)[0]; const isBelly = g.u > 8.2 && g.u < 11.8; const y = p.y - p.r * (isBelly ? 0.78 : 0.3) + (isBelly ? 0.1 : g.off * p.r * 0.5); return <rect key={i} x={-g.size / 2} y={-g.size / 2} width={g.size} height={g.size} transform={`translate(${f2(p.x + g.off * 0.6)} ${f2(y)}) rotate(${f3(g.turn)})`} fill={PAPER} stroke={INK} strokeWidth={w(0.4)} />; })}
    </g>
  );
};

const Roll = ({ look, w, glow, seeds, isCooling }: PieceProps & { seeds: boolean }) => {
  const rx = 7.3 * look.wide;
  const ry = 5.3 * DEPTH * look.wide;
  const h = 5.6 * look.tall * 0.72;
  const dome = (k: number, up: number) => `M${f2(-rx * k)} ${f2(-up)} C${f2(-rx * k)} ${f2(-h * k * 0.95 - ry * 0.75 * k - up)} ${f2(rx * k)} ${f2(-h * k * 0.95 - ry * 0.75 * k - up)} ${f2(rx * k)} ${f2(-up)} C${f2(rx * k)} ${f2(ry * 1.2 * k - up)} ${f2(-rx * k)} ${f2(ry * 1.2 * k - up)} ${f2(-rx * k)} ${f2(-up)} Z`;
  const b = look.brown;
  const top = mixHex(crust(b + 0.12 * Math.min(1, b * 5)), "#FF9A45", glow * 0.24);
  const cy = -h * 0.62;
  const open = look.split * 1.75;
  return (
    <g>
      <path d={dome(1, 0)} fill={crust(b * 0.85 + (b < 0.05 ? 0.07 : 0))} {...line} strokeWidth={w(1.35)} /><path d={dome(0.86, 0.9)} fill={crust(b)} /><path d={dome(0.6, h * 0.42)} fill={top} />
      {look.split > 0 && <g><path d={`M-5.4 ${f2(cy)} Q0 ${f2(cy - open * 2.3)} 5.4 ${f2(cy - 0.3)} Q0 ${f2(cy + open * 1.5)} -5.4 ${f2(cy)} Z`} fill={crust(b * 0.35)} stroke={INK} strokeWidth={w(0.65)} strokeLinejoin="round" />{look.split > 0.4 && <><path d={`M-5.2 ${f2(cy)} Q0 ${f2(cy + open * 1.5)} 5.3 ${f2(cy - 0.2)}`} fill="none" stroke={crust(b + 0.3)} strokeWidth={f2(0.9 * look.split)} strokeLinecap="round" /><path d={`M-2.6 ${f2(cy - 0.5)} l1.4 -0.4 M0.2 ${f2(cy - 0.2)} l1.6 -0.3 M-0.8 ${f2(cy - 1.2)} l1.2 0`} stroke={crust(b * 0.35 + 0.2)} strokeWidth="0.4" strokeLinecap="round" /></>}</g>}
      {seeds && range(26).map((i) => { const a = rnd(i, 11) * 6.28; const r = 0.35 + 0.55 * rnd(i, 12); const y = -h * 0.55 + Math.sin(a) * r * h * 0.75; return Math.abs(y - cy) < open * 0.8 && Math.abs(Math.cos(a) * r) < 0.7 ? null : <ellipse key={i} cx={f2(Math.cos(a) * r * rx)} cy={f2(y)} rx="0.5" ry="0.3" transform={`rotate(${f3(rnd(i, 13) * 180)} ${f3(Math.cos(a) * r * rx)} ${f3(y)})`} fill={i % 3 ? "#3A3F4C" : "#FFF3DC"} />; })}
      {isCooling && <path d={`M-5.6 -1.2 l1.6 0.8 l0.6 -1 l1.4 1 M2 0.6 l1.2 -0.9 l1.4 0.7 l0.8 -0.9 M-1 1.6 l1.4 -0.5`} fill="none" stroke={crust(b + 0.35)} strokeWidth="0.35" strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
};
const Piece = ({ kind, ...p }: PieceProps & { kind: Kind }) => (kind === "pretzel" ? <Pretzel {...p} /> : <Roll {...p} seeds={kind === "seed" && p.salted} />);

/** A curl of steam that rises, widens and fades. */
const Wisp = ({ x, y, k, seed, power }: { x: number; y: number; k: number; seed: number; power: number }) => <path d={`M${f2(x + Math.sin(k * 5 + seed) * 1.6)} ${f2(y - k * 16)} q${f2(1 + k * 2)} -2.4 0 -4.8 t0 -4.8`} fill="none" stroke="#FFF6EA" strokeWidth={f2(0.9 + k * 1.3)} strokeLinecap="round" opacity={f2(power * Math.sin(Math.PI * k))} />;

/* ---------------------------------------------------------------- things that never move */
const RODS = range(8).map((i) => 45 + i * 17.2);
/** Oven body: steel outside, yellow wool in the cut, dark steel inside. */
const SHELL = (
  <g {...line} strokeWidth="2.4">
    <path d="M152 62 V22 H168 V62 Z" fill={STEEL} /><path d="M156 60 V24" stroke={STEEL_L} strokeWidth="2.6" /><path d="M149 40 H171 V46 H149 Z" fill={STEEL_D} strokeWidth="1.8" /><path d="M146 22 Q160 8 174 22 Z" fill={STEEL_D} />
    <path d="M30 64 Q30 58 36 58 H174 Q180 58 180 64 V104 H172 V76 H38 V104 H30 Z" fill={STEEL} /><Own.path d="M32.8 101 V64.8 Q32.8 61.4 36 61.4 H174 Q177.2 61.4 177.2 64.8 V101 H174.8 V73.2 H35.2 V101 Z" fill="url(#oven-wool)" stroke="none" />
    <path d="M30 139 H38 V146 H172 V139 H180 V165 H30 Z" fill={STEEL} />
  </g>
);

const Dial = ({ x, y, r, angle }: { x: number; y: number; r: number; angle: number }) => <g transform={`translate(${x} ${y})`}><circle r={r} fill={PAPER} {...line} strokeWidth={r * 0.26} />{range(9).map((i) => <path key={i} d={`M0 ${-r * 0.8} V${-r * 0.58}`} stroke={i > 6 ? "#E5484D" : INK} strokeWidth={r * 0.1} transform={`rotate(${-140 + i * 35})`} />)}<path d={`M0 ${r * 0.18} L0 ${-r * 0.62}`} stroke="#E5484D" strokeWidth={r * 0.14} strokeLinecap="round" transform={`rotate(${f3(angle)})`} /><circle r={r * 0.13} fill={INK} /></g>;

/** Places in the basket: x, y of the middle of the underside. */
const SLOTS: P[] = [[205, 173.5], [220, 173], [212, 170], [204, 166], [220, 165.5], [212, 161.5], [210, 156]];
const PIVOT: P = [188, 179];
const OPEN: P = [160, 190]; // mouth of the hopper
const DIAL_Y = 200;
const range7 = range(7).map((i) => 2 - i);

/** The whole machine at loop frame s. `zoom` = how large it is drawn: lines stay readable in the picture and in the lens. */
const Machine = ({ s, zoom, from, to }: { s: number; zoom: number; from: number; to: number }) => {
  const w = (px: number) => Number((px / zoom ** 0.72).toFixed(3));
  const isSeen = (x: number, r = 20) => x > from - r && x < to + r;
  const glow = 0.5 + 0.5 * Math.sin((s * 2 * Math.PI) / 210); // the rods swell softly, twice in a loop

  // --- pieces on the belt, back to front they do not overlap
  const riders = range(20).map((i) => i - 9).map((j) => ({ j, kind: kindOf(j), x: placeOf(j, s) })).filter((p) => p.x > DROP - 9 && p.x <= LEAVE);
  const nearest = (x: number, kinds: Kind[]) => riders.filter((p) => kinds.includes(p.kind)).reduce((v, p) => Math.min(v, Math.abs(p.x - x)), 99);
  const lyeOn = 1 - smooth(nearest(LYE, ["pretzel"]), 14, 18);
  const under = riders.find((p) => p.kind === "pretzel" && Math.abs(p.x - LYE) < 11.5);
  const knife = knifeAt(s);
  const kPin = (y: number): P => [KNIFE + KNIFE_ARM * Math.sin(knife.angle), y + KNIFE_ARM * Math.cos(knife.angle)];
  const tip = tipAt(s);

  // --- chute, basket
  const falling = range7.map((j) => ({ j, kind: kindOf(j), q: mod(s - (LEAVE + 35 - 30 * j) / SPEED, LOOP) })).filter((p) => p.q < SLIDE_TIME + LAND);
  const stored = range7.map((j) => { const k = orderOf(j); const arrived = arriveAt(j); return { j, k, kind: kindOf(j), age: mod(s - arrived, LOOP), stay: mod(TIP - arrived, LOOP) + 12 + (6 - k) * 0.9 }; }).filter((p) => p.age < p.stay + 60).sort((a, b) => a.k - b.k);
  const inBasket = stored.filter((p) => p.age < p.stay);
  const last = inBasket.reduce((v, p) => Math.min(v, p.age), 99);
  const isTipping = s >= TIP && s < TIP + 50;
  const weight = isTipping ? 7 : inBasket.length;
  const pointer = -140 + 35 * (weight - (weight && last < 90 ? (1 + last / 7) * Math.exp(-last / 7) : 0)) * (isTipping ? 1 - smooth(s, TIP + 2, TIP + 26) : 1);
  const done = (kind: Kind) => lookAt(OVEN.to + 20, kind);
  const turned = ([x, y]: P): P => { const a = (tip * Math.PI) / 180; const [dx, dy] = [x - PIVOT[0], y - PIVOT[1]]; return [PIVOT[0] + dx * Math.cos(a) - dy * Math.sin(a), PIVOT[1] + dx * Math.sin(a) + dy * Math.cos(a)]; };
  const links = mod(s * SPEED, 3);
  const drum = (x: number) => { const k = x > 0 ? 1 : -1; const round = k > 0 ? 1 : 0; return <g><path d={`M${x} ${ROW - 10.8} A8 8 0 0 ${round} ${x + 8 * k} ${ROW - 2.8} V${ROW + 18.8} A8 8 0 0 ${round} ${x} ${ROW + 26.8} Z`} fill="#6E7788" {...line} strokeWidth={w(2)} /><path d={range(5).map((i) => { const a = ((i * 3 + (k > 0 ? links : 3 - links)) / 8) * 1; const [dx, up] = [8 * Math.sin(Math.min(1.5, a)) * k, 8 * (1 - Math.cos(Math.min(1.5, a)))]; return `M${f2(x + dx)} ${f2(ROW - 10.4 + up)} v21`; }).join(" ")} stroke={STEEL} strokeWidth="0.8" /><g transform={`translate(${x} ${ROW + 18.8}) rotate(${f3((s * SPEED) / 8.0214 / (Math.PI / 180))})`}><circle r="8" fill={STEEL} {...line} strokeWidth={w(2.4)} />{range(6).map((i) => <path key={i} d="M0 -1.8 V-6.6" stroke={INK} strokeWidth="1.1" transform={`rotate(${i * 60})`} />)}<circle r="1.9" fill={INK} /></g></g>; };

  return (
    <g>
          {/* inside of the oven */}
          <Own.path d="M34 74 H176 V148 H34 Z" fill="url(#oven-inside)" /><path d={`${range(5).map((i) => `M34 ${80 + i * 7} H176`).join(" ")} ${range(5).flatMap((r) => range(12).map((c) => `M${36 + c * 12 + (r % 2) * 6} ${80 + r * 7} v7`)).join(" ")}`} stroke="#4E1A10" strokeWidth="0.8" opacity="0.55" />
          {RODS.map((x) => <g key={x}><Own.circle cx={x} cy="86" r="15" fill="url(#oven-glow)" opacity={f2(0.82 + 0.06 * glow)} /><path d={`M${x} 86 V77`} stroke={INK} strokeWidth="5.6" strokeLinecap="round" /><path d={`M${x} 86 V77`} stroke="#C2481B" strokeWidth="3.6" strokeLinecap="round" /><circle cx={x} cy="87" r="3" fill="#FFB14A" stroke={INK} strokeWidth={w(1.2)} /><circle cx={x - 0.7} cy="86.2" r="1.1" fill="#FFF0C0" /></g>)}

          {/* legs, drip tray, drums, belt */}
          <path d="M-50 142 V212 M16 142 V212 M46 163 V212 M126 163 V212" stroke={INK} strokeWidth="6.4" strokeLinecap="round" /><path d="M-50 142 V210 M16 142 V210 M46 163 V210 M126 163 V210" stroke={STEEL_D} strokeWidth="2.6" /><path d="M-50 196 H16" stroke={INK} strokeWidth="4.4" /><path d="M-50 196 H16" stroke={STEEL_D} strokeWidth="1.6" />
          {/* dough resting on the lower shelf, flour under the oven */}
          <g {...line} strokeWidth={w(1.9)}>{[-38, -17, 4].map((x) => <g key={x}><path d={`M${x - 8} 186 Q${x - 7} 178.6 ${x} 178.6 T${x + 8} 186 Z`} fill="#F2E2BF" /><path d={`M${x - 10} 185 H${x + 10} L${x + 7} 194 H${x - 7} Z`} fill="#C98D55" /><path d={`M${x - 7.6} 188 H${x + 7.6} M${x - 6.8} 191 H${x + 6.8}`} stroke="#8A5A2E" strokeWidth="0.9" /></g>)}<path d="M58 210 Q53 190 59 181 Q71 177 83 181 Q89 190 84 210 Z" fill="#F4E8D0" /><path d="M62 181 l3 -5 h12 l3 5" fill="#D9C49C" /><path d="M87 210 Q84 194 88 187 Q99 183 110 187 Q114 196 111 210 Z" fill="#EAD9B8" /><path d="M71 204 V190 M71 197 q-5 -1 -5 -5 q5 0 5 5 M71 197 q5 -1 5 -5 q-5 0 -5 5 M99 206 V195 M99 200 q-4 -1 -4 -4 q4 0 4 4 M99 200 q4 -1 4 -4 q-4 0 -4 4" fill="none" stroke="#A56C42" strokeWidth="1.3" /></g>
          {/* the belt runs back inside the base of the oven */}
          {[`M-52 ${ROW + 26.8} H31`, `M179 ${ROW + 26.8} H${END}`].map((q) => <g key={q}><path d={q} stroke={INK} strokeWidth={w(4.4)} /><path d={q} stroke={STEEL} strokeWidth={w(2)} strokeDasharray="2.1 0.9" strokeDashoffset={f2(links)} /></g>)}
          <g {...line} strokeWidth={w(1.9)}><path d="M-36 152 H-8 L-11 163 H-33 Z" fill={STEEL} /><path d="M-34 156 H-10 L-12 161.6 H-32 Z" fill={LYE_C} stroke="none" /><path d="M-12 159 H-7 V76 H-14" fill="none" strokeWidth={w(4.6)} /><path d="M-12 159 H-7 V76 H-14" fill="none" stroke={LYE_C} strokeWidth={w(2.2)} strokeDasharray="4 2" strokeDashoffset={f2(-s * 0.6)} /></g>
          {drum(-52)}{drum(END)}
          <path d={`M-52 ${ROW - 10.8} H${END} V${ROW + 10.8} H-52 Z`} fill="#6E7788" {...line} strokeWidth={w(2)} />
          <path d={range(83).map((i) => { const x = -53.5 + i * 3 + links; return x > -52 && x < END && isSeen(x, 4) ? `M${f2(x)} ${ROW - 10.6} l0.9 3.6 l-0.9 3.6 l0.9 3.6 l-0.9 3.6 l0.9 3.6 l-0.9 3.2` : ""; }).join(" ")} fill="none" stroke={STEEL} strokeWidth="0.8" /><path d={range(5).map((i) => `M-52 ${f2(ROW - 7 + i * 3.6)} H${END}`).join(" ")} stroke="#A7AFBB" strokeWidth="0.45" />
          <path d={`M-52 ${ROW + 10.8} ${range(8).map(() => "q15.25 1.2 30.5 0").join(" ")}`} fill="none" stroke={INK} strokeWidth={w(4.4)} /><path d={`M-52 ${ROW + 10.8} ${range(8).map(() => "q15.25 1.2 30.5 0").join(" ")}`} fill="none" stroke={STEEL} strokeWidth={w(2)} strokeDasharray="2.1 0.9" strokeDashoffset={f2(-links)} />
          {range(7).map((i) => <circle key={i} cx={-21.5 + i * 30.5} cy={ROW + 14.4} r="2.4" fill={STEEL_D} {...line} strokeWidth={w(1.4)} />)}
          <path d={`M36 ${ROW - 10.8} H174 V${ROW + 12} H36 Z`} fill="#E8601F" opacity="0.26" />
          {RODS.map((x) => <g key={x}><Own.circle cx={x} cy="141" r="10" fill="url(#oven-glow)" opacity={f2(0.7 + 0.06 * glow)} /><circle cx={x} cy="141" r="2.6" fill="#FFB14A" stroke={INK} strokeWidth={w(1.2)} /><circle cx={x - 0.6} cy="140.4" r="0.9" fill="#FFF0C0" /></g>)}

          {/* the sheet of lye falls through the net into the tray, a pump brings it back up behind the belt */}
          {lyeOn > 0.02 && <path d={`M${LYE - 2.6} 90 Q${LYE - 1.7} 108 ${LYE - 1.8} ${ROW + 9} H${LYE + 1.8} Q${LYE + 1.7} 108 ${LYE + 2.6} 90 Z`} fill={LYE_C} stroke="#C9AE4C" strokeWidth={w(0.8)} opacity={f2(lyeOn * 0.9)} />}
          {/* frame of the knife, behind the dough: two cranks one above the other keep the shaft upright */}
          <g {...line} strokeWidth={w(1.9)}><path d={`M${KNIFE - 9} 60 H${KNIFE + 9} V98 H${KNIFE - 9} Z`} fill="#4F8FA8" /><path d={`M${KNIFE - 6.6} 63 V94`} stroke="#8CC0D2" strokeWidth="1.4" />{[71, 88].map((y) => <g key={y}><circle cx={KNIFE} cy={y} r="6.6" fill={STEEL} strokeWidth={w(1.5)} /><path d={`M${KNIFE} ${y} L${f2(kPin(y)[0])} ${f2(kPin(y)[1])}`} strokeWidth={w(2.8)} /></g>)}</g>

          {/* the pieces */}
          {riders.filter((p) => isSeen(p.x)).map(({ j, kind, x }) => {
            const fall = dropAt(x);
            const look = lookAt(x, kind);
            const px = Math.max(DROP, x);
            const wait = Math.min(1, Math.max(0, (DROP - 2 - x) / 7)); // comes out of the spout
            const heat = smooth(x, 34, 44) * (1 - smooth(x, 168, 178));
            const y = ROW + 1.5 - fall.up - wait * 13;
            return (
              <g key={j}>
                {fall.isOnBelt && <ellipse fillOpacity={smooth((x - DROP) / SPEED, 0, 12)} cx={f2(px + 0.6)} cy={ROW + 3.6} rx={kind === "pretzel" ? 12.4 : 8.4} ry={kind === "pretzel" ? 6.6 : 3.8} fill="#2B1410" opacity="0.32" />}
                <Own.g clipPath={fall.isOnBelt ? undefined : "url(#oven-spout)"}><g transform={`translate(${f2(px)} ${f2(y)}) scale(${(2 - fall.squash).toFixed(4)} ${fall.squash.toFixed(4)})`}><Piece kind={kind} look={look} w={w} salted={x > SHAKER + (kind === "seed" ? 4 : 0)} glow={heat} isCooling={x > OVEN.to + 2} /></g></Own.g>
                {/* steam: a puff at the entrance, thin wisps while water leaves the dough, none at the end */}
                {look.age > 20 && look.age < 160 && range(3).map((i) => <Wisp key={i} x={px - 5 + i * 5} y={ROW - 9} k={mod(s + i * 14 + j * 60, 42) / 42} seed={i + mod(j, 7)} power={0.5 * smooth(look.age, 20, 40) * (1 - smooth(look.age, 120, 160))} />)}
                {/* crumbs fall through the net */}
                {look.age > 60 && look.age < 300 && (() => { const q = mod(s + j * 60, 60) - 20; return q > 0 && q < 16 ? <circle cx={f2(px + 5)} cy={f2(ROW + 12 + 0.115 * q * q)} r="0.5" fill={crust(look.brown)} stroke={INK} strokeWidth="0.2" /> : null; })()}
              </g>
            );
          })}
          {riders.filter((p) => Math.abs(p.x - 42) < 12).map((p) => { const q = (p.x - 30) / SPEED; return <g key={p.j} opacity={f2(0.6 * Math.sin((Math.PI * Math.min(48, Math.max(0, q))) / 48))}>{range(6).map((i) => <circle key={i} cx={f2(37 + i * 2.2 + q * 0.16 * (1 + rnd(i, 21)))} cy={f2(101 - q * 0.2 * rnd(i, 22) + (i % 3) * 3)} r={f2(2 + q * 0.07)} fill="#EFE0D2" />)}</g>; })}

          {/* spout of the dough divider: an old cream-coloured machine with a crank wheel */}
          <g {...line} strokeWidth={w(2.4)}><path d="M-64 90 V62 Q-64 50 -52 50 H-44 Q-33 50 -33 62 V90 Z" fill="#F1EAD2" /><path d="M-60.6 86 V63 Q-60.6 54 -52 53.6" fill="none" stroke={PAPER} strokeWidth="2.4" /><path d="M-56 50 L-60 38 H-37 L-41 50 Z" fill={STEEL} /><path d="M-59 38 Q-54 31 -48.5 35 Q-43 31 -38 38 Z" fill="#F2E2BF" strokeWidth={w(1.7)} /><path d="M-56 90 H-31 L-33 104 H-54 Z" fill={STEEL} /><path d="M-53.4 101 H-33.6" strokeWidth={w(1.4)} /><g transform={`translate(-49 70) rotate(${f3(s * 6)})`}><circle r="7.6" fill="none" strokeWidth={w(4.4)} /><circle r="7.6" fill="none" stroke="#E5684A" strokeWidth={w(2)} /><path d="M0 -7 V7 M-7 0 H7" strokeWidth={w(1.7)} /><circle cx="0" cy="-7.6" r="1.8" fill={INK} /></g></g>
          {/* front of the lye: tank, sheet torn open over the pretzel, drops */}
          {lyeOn > 0.02 && <><path d={`M${LYE - 2.6} 90 Q${LYE - 1.8} 100 ${LYE - 1.8} ${under ? 113 : ROW + 9} H${LYE + 1.8} Q${LYE + 1.8} 100 ${LYE + 2.6} 90 Z`} fill={LYE_C} stroke="#C9AE4C" strokeWidth={w(0.8)} opacity={f2(lyeOn * 0.92)} /><path d={range(4).map((i) => { const y = 91 + mod((s * 22) / 8.4 + i * 6, 22); return `M${f2(LYE - 1.2 + i * 0.8)} ${f2(y)} v3`; }).join(" ")} stroke="#FFF6CF" strokeWidth="0.6" strokeLinecap="round" opacity={f2(lyeOn)} />{under && range(5).map((i) => { const q = mod(s + i * 2.4, 7); const side = i % 2 ? 1 : -1; return <circle key={i} cx={f2(LYE + side * (1 + q * (0.5 + 0.2 * i)))} cy={f2(113 - q * 0.9 + 0.2 * q * q)} r="0.65" fill={LYE_C} stroke="#A88B2C" strokeWidth="0.25" />; })}</>}
          {riders.filter((p) => p.kind === "pretzel" && p.x > LYE + 2 && p.x < LYE + 16).map((p) => range(3).map((i) => { const q = mod(s + i * 7, 21) - 6; return q > 0 && q < 14 ? <circle key={`${p.j}${i}`} cx={f2(p.x - 7 + i * 6)} cy={f2(ROW + 13 + 0.115 * q * q)} r="0.8" fill={LYE_C} stroke="#A88B2C" strokeWidth="0.3" /> : null; }))}
          <g {...line} strokeWidth={w(2)}><path d="M-30.6 64 H-13.4 V82 L-18.6 90 H-25.4 L-30.6 82 Z" fill={STEEL} /><path d="M-28.2 70 H-15.8 V81 L-19.8 87 H-24.2 L-28.2 81 Z" fill={LYE_C} strokeWidth={w(1)} /><path d={`M-28 ${f2(72 + 0.4 * Math.sin((s * 2 * Math.PI) / 30))} q3 -1 6 0 t6 0`} fill="none" stroke="#FFF6CF" strokeWidth="0.9" /></g>
          {/* the knife itself: at its lowest point it moves with the belt */}
          {(() => { const [kx, y0] = kPin(71); const y1 = y0 + 17; const low = 122 - knife.up; return <g {...line}><path d={`M${f2(kx)} ${f2(y0)} V${f2(y1 + 6)}`} strokeWidth={w(4)} /><path d={`M${f2(kx)} ${f2(y0)} V${f2(y1 + 6)}`} stroke="#F5B921" strokeWidth={w(1.8)} />{[y0, y1].map((y) => <circle key={y} cx={f2(kx)} cy={f2(y)} r="1.5" fill={PAPER} strokeWidth={w(1)} />)}<path d={`M${f2(kx - 1.6)} ${f2(y1 + 3)} h3.2 v6 h-3.2 Z`} fill="#7A4A2B" strokeWidth={w(1.2)} /><path d={`M${f2(kx - 1.9)} ${f2(y1 + 9)} h3.8 V${f2(low - 5)} L${f2(kx - 1.9)} ${f2(low)} Z`} fill={STEEL_L} strokeWidth={w(1.3)} /><path d={`M${f2(kx + 0.8)} ${f2(y1 + 10.4)} V${f2(low - 6)}`} stroke="#A7AFBB" strokeWidth="0.8" /></g>; })()}
          {/* salt for pretzels, poppy and sesame for the seed roll */}
          {([["pretzel", SHAKER - 3, PAPER, 0.62], ["seed", SHAKER + 5.4, "#3A3F4C", 0.42]] as const).map(([kind, x, color, r]) => { const near = nearest(x, [kind]); return near < 13 ? <g key={kind} opacity={f2(1 - smooth(near, 7, 13))}>{range(18).map((i) => { const q = mod(s + rnd(i, 31) * 20, 20) / 2; const y = 92 + 0.42 * q * q; const gx = x + (rnd(i, 32) - 0.5) * 7 + (q - 4) * (rnd(i, 33) - 0.5) * 0.4; return <rect key={i} x={f2(gx - r)} y={f2(y - r)} width={f2(r * 2)} height={f2(r * 2)} transform={`rotate(${f3(q * 40 + i * 20)} ${f3(gx)} ${f3(y)})`} fill={color} stroke={INK} strokeWidth="0.22" />; })}</g> : null; })}
          <g {...line} strokeWidth={w(1.9)}><path d="M6.4 62 H18 V82 L15.4 90 H9.8 L6.4 82 Z" fill="#F4F7FB" /><path d="M18 66 H26.4 V83 L24 90 H20 L18 83 Z" fill="#5C6475" /><path d="M8.6 67 h7 M8.6 71 h7" stroke="#B9C4D6" strokeWidth="1.2" /><g transform={`translate(12.4 84) rotate(${f3(s * 6)})`}><circle r="2.9" fill={STEEL} strokeWidth={w(1.2)} /><path d="M-2.4 0 H2.4 M0 -2.4 V2.4" strokeWidth={w(1)} /></g></g>

          {SHELL}
          {/* short flaps at the two mouths sway in the hot air */}
          {[34, 176].map((x, m) => range(3).map((i) => <path key={`${x}${i}`} d={`M${x - 2.6 + i * 2.6} 103 l${f2(0.5 * Math.sin((s * 2 * Math.PI) / 42 + i + m))} 5.4`} stroke={INK} strokeWidth={w(3)} strokeLinecap="round" />))}
          <Dial x={114} y={49} r={7.6} angle={78 + 1.6 * Math.sin((s * 2 * Math.PI) / 70)} /><Dial x={135} y={49} r={7.6} angle={84 + 1.4 * Math.sin((s * 2 * Math.PI) / 84)} />
          {/* damper in the flue */}
          <g transform={`rotate(${f3(-22 + 2.4 * Math.sin((s * 2 * Math.PI) / 35) + 1.2 * Math.sin((s * 2 * Math.PI) / 20))} 160 33)`} {...line} strokeWidth="2"><path d="M151 33 H178" strokeWidth="3" /><circle cx="179" cy="33" r="3.6" fill="#E5684A" /></g><circle cx="160" cy="33" r="2" fill={INK} />
          {/* ruler: place is time. It rises for six minutes, then only the colour changes */}
          <g><path d="M36 150 H96 V161 H36 Z" fill="#CFE0FB" stroke={INK} strokeWidth={w(1.2)} /><path d="M96 150 H174 V161 H96 Z" fill="#E7B06A" stroke={INK} strokeWidth={w(1.2)} /><path d={range(14).map((i) => `M${40 + i * 10} 150 v2`).join(" ")} stroke={INK} strokeWidth="0.7" /><g fontSize="7" fontWeight="800" fontFamily="Arial, sans-serif" fill={INK} textAnchor="middle"><text x="66" y="159.6">6 min: rises</text><text x="135" y="159.6">9 min: browns</text></g></g>

          {/* hot air over the exit */}
          {range(3).map((i) => <path key={i} d={`M${184 + i * 4} 104 ${range(7).map((k) => `L${f2(184 + i * 4 + Math.sin(k * 1.1 - (s * 2 * Math.PI) / 28 + i * 2) * (0.4 + k * 0.14))} ${100 - k * 4}`).join(" ")}`} fill="none" stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />)}
          {/* scale: every piece moves the pointer by one mark */}
          <g {...line} strokeWidth={w(2.4)}><path d="M200 212 L203 186 H222 L225 212 Z" fill="#4F8FA8" /><path d="M192 181 H234 V187 H192 Z" fill={STEEL} /></g><Dial x={212.5} y={DIAL_Y} r={9} angle={pointer} />
          <path d={`M${PIVOT[0] - 2} ${PIVOT[1]} V212`} stroke={INK} strokeWidth="6" /><path d={`M${PIVOT[0] - 2} ${PIVOT[1]} V210`} stroke={STEEL_D} strokeWidth="2.6" />
          <path d="M138 188 H180 L174 212 H144 Z" fill="#4A2C18" {...line} strokeWidth={w(2)} />
          {/* basket: back, bread, front; a motor turns it over its left edge when seven are in */}
          <g transform={`rotate(${f3(tip)} ${PIVOT[0]} ${PIVOT[1]})`}><path d="M190 157 H236 L233 181 H193 Z" fill="#8A5A2E" {...line} strokeWidth={w(2)} /></g>
          {inBasket.map((p) => { const [x, y] = turned(SLOTS[p.k]); return <g key={p.j} transform={`translate(${f2(x)} ${f2(y)}) rotate(${f3(tip + (rnd(p.k, 41) - 0.5) * 16)})`}><Piece kind={p.kind} look={done(p.kind)} w={w} yaw={Math.PI + (rnd(p.k, 42) - 0.5) * 0.7} salted glow={0} isCooling /></g>; })}
          <g transform={`rotate(${f3(tip)} ${PIVOT[0]} ${PIVOT[1]})`}><path d="M189 167 H237 L233 182 H193 Z" fill="#C98D55" {...line} strokeWidth={w(2.2)} /><path d={`${range(3).map((i) => `M${189.8 + i} ${170.6 + i * 3.6} H${236.2 - i}`).join(" ")}`} stroke="#8A5A2E" strokeWidth="1" /><path d={range(9).map((i) => `M${194.4 + i * 4.6} 167.6 l${f2((4 - i) * -0.1)} 13.6`).join(" ")} stroke="#E7B47C" strokeWidth="1.3" /><path d="M188 167 H238" stroke={INK} strokeWidth={w(4.4)} strokeLinecap="round" /><path d="M188 167 H238" stroke="#E7B47C" strokeWidth={w(2)} strokeLinecap="round" /></g>
          <g transform={`translate(${PIVOT[0]} ${PIVOT[1]}) rotate(${f3(tip)})`} {...line}><circle r="4.6" fill="#F5B921" strokeWidth={w(2)} /><path d="M-2.6 0 H2.6 M0 -2.6 V2.6" strokeWidth={w(1.4)} /></g>
          {/* the bread falls into the hopper on wheels under the oven, that takes it away below */}
          {stored.filter((p) => p.age >= p.stay && p.age < p.stay + 20).map((p) => { const q = p.age - p.stay; const a = (tipAt(TIP + 12 + (6 - p.k) * 0.9) * Math.PI) / 180; const [dx, dy] = [SLOTS[p.k][0] - PIVOT[0], SLOTS[p.k][1] - PIVOT[1]]; const start: P = [PIVOT[0] + dx * Math.cos(a) - dy * Math.sin(a), PIVOT[1] + dx * Math.sin(a) + dy * Math.cos(a)]; const k = q / 20; return <Own.g key={p.j} clipPath="url(#oven-hopper)"><g transform={`translate(${f2(mix(start[0], OPEN[0] + ((p.k % 3) - 1) * 6, Math.min(1, k * 1.5)))} ${f2(mix(start[1], OPEN[1] + 28, k * k))}) rotate(${f3((a * 180) / Math.PI - k * 60)})`}><Piece kind={p.kind} look={done(p.kind)} w={w} yaw={Math.PI} salted glow={0} isCooling /></g></Own.g>; })}
          <g {...line} strokeWidth={w(2.4)}><path d="M136 192 H182 L175 212 H143 Z" fill="#4F8FA8" /><path d="M134 192 H184" strokeWidth={w(5)} /><path d="M134 192 H184" stroke="#8CC0D2" strokeWidth={w(2.2)} /><path d="M152 197 v11 M166 197 v11" strokeWidth={w(1.3)} /></g>
          {/* chute with what is sliding on it */}
          <g {...line} strokeWidth={w(2)}><path d={`M${SLIDE.x} 113 L${SLIDE.x + 16} 131 V149 L${SLIDE.x} 131 Z`} fill={STEEL} /><path d={`M${SLIDE.x + 2.4} 120.6 L${SLIDE.x + 13.6} 133.2 M${SLIDE.x + 2.4} 126 L${SLIDE.x + 13.6} 138.6`} stroke={STEEL_L} strokeWidth="1.3" /></g>
          {/* a piece that comes to the end of the belt lies over the chute, not under it */}
          <Own.g clipPath="url(#oven-exit)">{riders.filter((p) => p.x > SLIDE.x - 16 && isSeen(p.x)).map(({ j, kind, x }) => <g key={j} transform={`translate(${f2(x)} ${ROW + 1.5})`}><Piece kind={kind} look={lookAt(x, kind)} w={w} salted glow={0} isCooling /></g>)}</Own.g>
          {falling.map(({ j, kind, q }) => { const way = Math.min(SLIDE.length, slideWay(q)); const a = SLIDE.slope * smooth(way, -0.2, 6); const k = Math.max(0, (q - SLIDE_TIME) / LAND); const edge: P = [LEAVE + way * Math.cos(a) + 4 * smooth(way, 0, 10), ROW + 1.5 + way * Math.sin(a) + 1.5 * smooth(way, 0, 10)]; const goal = SLOTS[orderOf(j)]; const x = mix(edge[0], goal[0], k); const y = mix(edge[1], goal[1], k * k) - 3 * k * (1 - k); return <g key={j} transform={`translate(${f2(x)} ${f2(y)}) rotate(${f3(((a * 180) / Math.PI) * (1 - k))})`}><Piece kind={kind} look={done(kind)} w={w} yaw={Math.PI * smooth(q, 1, SLIDE_TIME + LAND)} salted glow={0} isCooling /></g>; })}
          <path d={`M${SLIDE.x} 131 L${SLIDE.x + 16} 149`} stroke={INK} strokeWidth={w(4.6)} strokeLinecap="round" /><path d={`M${SLIDE.x} 131 L${SLIDE.x + 16} 149`} stroke={STEEL_L} strokeWidth={w(2)} strokeLinecap="round" />
    </g>
  );
};

const SIZE = 0.62; // the machine in the picture
const [X0, Y0] = [44.5, 60]; // where its point 0, 0 lies
const LENS = { x: 82, y: 48, r: 41 };
const FLOOR = "M6 193 Q3 185.6 16 183.6 Q50 180.6 100 181 T186 183.4 Q198 185.6 194 191 Q190 196.4 170 197 Q100 199.6 40 198 Q10 197.6 6 193 Z";

/** The lens grows softly to its size. */
const openLens = (t: number, a: number) => smooth(t, a, a + 24) ;

export const BreadovenObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const s = mod(Math.max(0, t), LOOP);
  // the lens goes with one pretzel, then along the belt to the basket; closes, and opens again over the next pretzel
  const toBasket = smooth(s, 250, 302);
  const isNext = s > 385;
  const lx = isNext ? placeOf(-7, s) : mix(placeOf(0, s), 211 - 31 * (smooth(s, 290, 326) - smooth(s, 334, 368)), toBasket);
  const ly = isNext ? 117 : mix(117, 166, toBasket);
  const zoom = isNext ? 1.72 : mix(1.72, 1.4, toBasket);
  const open = openLens(time, 10) * (1 - smooth(s, 366, 385)) + openLens(s, 386);
  const [tx, ty] = [X0 + lx * SIZE, Y0 + ly * SIZE];
  const spot = (LENS.r / zoom) * SIZE;
  const [dx, dy] = [LENS.x - tx, LENS.y - ty];
  const n = Math.hypot(dx, dy);
  const lead = `M${f2(tx + (dx / n) * spot * open)} ${f2(ty + (dy / n) * spot * open)} L${f2(LENS.x - (dx / n) * LENS.r * open)} ${f2(LENS.y - (dy / n) * LENS.r * open)}`;
  return (
    <g opacity={ease(time, 0, 5)}>
      <defs>
        <Own.pattern id="oven-wool" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#F2CC5B" /><path d="M0.6 1.4 q1 -1 2 0 M3 3.8 q0.8 -1 1.6 0" stroke="#C99A2A" strokeWidth="0.7" fill="none" /></Own.pattern>
        <Own.linearGradient id="oven-inside" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8E3417" /><stop offset="0.45" stopColor="#6B2616" /><stop offset="1" stopColor="#A5431B" /></Own.linearGradient>
        <Own.radialGradient id="oven-glow"><stop offset="0" stopColor="#FFB14A" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FF7A2A" stopOpacity="0.4" /><stop offset="1" stopColor="#FF7A2A" stopOpacity="0" /></Own.radialGradient>
        <Own.clipPath id="oven-spout"><path d="M-90 103 H-10 V140 H-90 Z" /></Own.clipPath>
        <Own.clipPath id="oven-exit"><path d="M190 90 H240 V150 H190 Z" /></Own.clipPath>
        <Own.clipPath id="oven-hopper"><path d="M60 60 H260 V193 H60 Z" /></Own.clipPath>
        <Own.clipPath id="oven-lens"><circle r={LENS.r} /></Own.clipPath>
        <Own.clipPath id="oven-floor"><path d={FLOOR} /></Own.clipPath>
      </defs>
      {/* a patch of tiled floor */}
      <path d={FLOOR} fill="#E9DCC6" {...line} strokeWidth="2.6" /><Own.g clipPath="url(#oven-floor)"><path d={`M0 186 H200 M0 191 H200 ${range(16).map((i) => `M${100 + (i - 7.5) * 13} 180 L${f2(100 + (i - 7.5) * 16.4)} 200`).join(" ")}`} stroke="#CDB792" strokeWidth="1.1" /></Own.g><path d={FLOOR} fill="none" {...line} strokeWidth="2.6" />
      {/* warm air leaves the flue and floats away */}
      {range(4).map((i) => { const k = mod(s + i * 26.25, 105) / 105; return <path key={i} d={`M${f2(X0 + 160 * SIZE + 3 * Math.sin(k * 5 + i * 1.6) + k * 8)} ${f2(Y0 + 6 - k * 38)} q${f2(2 + k * 3)} -3 0 -6 t0 -6`} fill="none" stroke="#B9C4D6" strokeWidth={f2(2 + k * 2.4)} strokeLinecap="round" opacity={f2(0.75 * Math.sin(Math.PI * k))} />; })}
      <g transform={`translate(${X0} ${Y0}) scale(${SIZE})`}><Machine s={s} zoom={0.72} from={-70} to={240} /></g>
      {/* round magnifier */}
      {open > 0.02 && <g><g fill="none" strokeLinecap="round"><path d={lead} stroke={PAPER} strokeWidth="3.8" /><circle cx={f2(tx)} cy={f2(ty)} r={f2(spot * open)} stroke={PAPER} strokeWidth="3.8" /><path d={lead} stroke={INK} strokeWidth="1.6" /><circle cx={f2(tx)} cy={f2(ty)} r={f2(spot * open)} stroke={INK} strokeWidth="1.6" /></g><g transform={`translate(${LENS.x} ${LENS.y}) scale(${f4(open)})`}>
        <Own.g clipPath="url(#oven-lens)"><circle r={LENS.r} fill="#E9EFF1" /><g transform={`scale(${zoom.toFixed(4)}) translate(${f2(-lx)} ${f2(-ly)})`}><Machine s={s} zoom={zoom} from={lx - 30} to={lx + 30} /></g><path d="M-33 -13 A35.5 35.5 0 0 1 -13 -33" fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" opacity="0.7" /></Own.g>
        <circle r={LENS.r} fill="none" stroke={INK} strokeWidth="7" /><circle r={LENS.r} fill="none" stroke="#F5B921" strokeWidth="2.6" />
      </g></g>}
    </g>
  );
};
