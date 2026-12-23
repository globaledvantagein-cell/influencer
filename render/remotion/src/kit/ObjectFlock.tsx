import { BIRDS, LOOP, PIN, STALKS, falconAt, flockOf, pinAt, reedsAt } from "./flockMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";

/**
 * Starlings over a lake at dusk: they rise from the reeds, dance, open a hole for a falcon, become a map pin that points
 * to one house, whose window lights up, and pour back into the reeds. A bird is a small stroke along its way; it looks
 * broader while it banks, so that dark waves run through the flock. Everything they do comes from flockMotion.ts.
 */
const [L, T, W, H] = [9, 9, 182, 180];
const SHORE = 150;
const BIRD = "#2A2A3C";
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
const at = (x: number, y: number, z: number): P2 => { const k = 1 + y / 170; return [100 + x * 0.98 * k, 92 - z * k]; };

export const FlockObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const { at: way, left, landed } = flockOf();
  const f = Math.floor(s);
  const k = s - f;
  const read = (g: number, j: number) => { const a = way[Math.min(LOOP, Math.max(0, g))]; const b = way[Math.min(LOOP, Math.max(0, g + 1))]; return a[j] + (b[j] - a[j]) * k; };
  const reeds = reedsAt(s);
  const pin = pinAt(s);
  const dusk = 0.5 - 0.5 * Math.cos(((s - 10) / LOOP) * Math.PI * 2); // gets darker and brightens while nobody flies
  const window = soft((s - 232) / 10) * (1 - soft((s - 330) / 24));

  // birds in a few buckets, one path each: near or far, wings seen narrow or broad
  const buckets: Record<string, string> = {};
  let mirror = "";
  for (let i = 0; i < BIRDS; i++) {
    if (s <= left[i] || s >= landed[i]) continue;
    const j = i * 3;
    const [x, y, z] = [read(f, j), read(f, j + 1), read(f, j + 2)];
    const [vx, vy, vz] = [read(f + 1, j) - read(f - 1, j), read(f + 1, j + 1) - read(f - 1, j + 1), read(f + 1, j + 2) - read(f - 1, j + 2)];
    const [ax, az] = [read(f + 1, j) + read(f - 1, j) - 2 * x, read(f + 1, j + 2) + read(f - 1, j + 2) - 2 * z];
    const v = Math.hypot(vx, vy, vz) + 1e-6;
    const bank = Math.min(1, Math.hypot(ax, az) / 0.17);
    const beat = Math.floor(s * 1.1 + rnd(i, 1) * 7) % 7; // a few strokes, then a glide
    const wing = beat < 3 ? [1, 0.62, 0.82][beat] : 0.9;
    const near = Math.min(2, Math.max(0, Math.floor((y + 14) / 10)));
    const broad = Math.min(3, Math.floor((0.35 + 0.65 * bank) * wing * 4));
    const [px, py] = at(x, y, z);
    const l = 1.15 + near * 0.22;
    const [dx, dy] = [(vx / v) * l, (-vz / v) * l];
    // two swept wings from the head backwards; seen from the side only a stroke is left
    const span = (0.5 + 0.8 * bank) * wing;
    const [nx, ny] = [-dy * span, dx * span];
    const key = `${near}${broad}`;
    buckets[key] = (buckets[key] ?? "") + `M${(px - dx - nx).toFixed(1)} ${(py - dy - ny).toFixed(1)}L${(px + dx).toFixed(1)} ${(py + dy).toFixed(1)}L${(px - dx + nx).toFixed(1)} ${(py - dy + ny).toFixed(1)}`;
    if (i % 2) mirror += `M${px.toFixed(1)} ${(SHORE + 3 + (SHORE - py) * 0.17 + Math.sin(py * 0.5 + s * 0.12) * 0.6).toFixed(1)}h1.6`;
  }
  const falcon = falconAt(s);
  const wind = Math.sin(s / 31) * 1.6 + Math.sin(s / 13) * 0.6;
  const stalk = (i: number) => { const x = L - 3 + ((W + 6) * i) / (STALKS - 1); const q = Math.min(STALKS - 1, i); const tall = 21 + rnd(i, 2) * 15; const bend = wind * (0.7 + rnd(i, 3)) + reeds[q] * 3.4; return { x, tall, bend, tip: [x + bend, T + H + 2 - tall + Math.abs(bend) * 0.12] as P2 }; };
  const house = (x: number, w: number, h: number, wall: string, roof: string, isLit = false) => (
    <g key={x} strokeLinejoin="round"><path d={`M${x} ${SHORE + 1} V${SHORE - h} H${x + w} V${SHORE + 1} Z`} fill={wall} stroke={INK} strokeWidth="1.7" /><path d={`M${x - 1.6} ${SHORE - h} L${x + w / 2} ${SHORE - h - w * 0.62} L${x + w + 1.6} ${SHORE - h} Z`} fill={roof} stroke={INK} strokeWidth="1.7" />
      {isLit ? <><rect x={x + w / 2 - 2} y={SHORE - h + 1.6} width="4" height="4.4" fill={window > 0.02 ? "#FFD04A" : "#51597A"} stroke={INK} strokeWidth="1.1" /><rect x={x + w / 2 - 2} y={SHORE - h + 1.6} width="4" height="4.4" fill="#51597A" opacity={1 - window} /></> : <path d={`M${x + w * 0.25} ${SHORE - h + 2.4} h2 v2.6 h-2 Z M${x + w * 0.62} ${SHORE - h + 2.4} h2 v2.6 h-2 Z`} fill="#51597A" />}
    </g>
  );
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs>
        <linearGradient id="flock-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8FB0E2" /><stop offset="0.5" stopColor="#D9CBDD" /><stop offset="0.8" stopColor="#FFD29A" /><stop offset="1" stopColor="#FFB870" /></linearGradient>
        <linearGradient id="flock-lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFC98C" /><stop offset="1" stopColor="#7F97CC" /></linearGradient>
        <clipPath id="flock-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath>
      </defs>
      <g clipPath="url(#flock-frame)">
        <rect x={L} y={T} width={W} height={SHORE - T} fill="url(#flock-sky)" /><circle cx="38" cy={SHORE - 4 + dusk * 7} r="24" fill="#FFE7A8" opacity="0.45" /><circle cx="38" cy={SHORE - 4 + dusk * 7} r="12" fill="#FFF3CF" />
        {[[52, 34, 34], [128, 26, 44], [150, 62, 26], [22, 74, 22]].map(([x, y, w], i) => <path key={x} d={`M${x - w + Math.sin(s / 120 + i) * 3} ${y} q${w * 0.5} -5 ${w} -2 q${w * 0.6} -4 ${w} 2 q${-w} 5 ${-2 * w} 0 Z`} fill={PAPER} opacity="0.42" />)}
        <path d={`M${L} ${SHORE} V136 Q34 126 62 135 T118 131 T${L + W} 134 V${SHORE} Z`} fill="#9FA3CC" /><path d={`M${L} ${SHORE} V143 Q44 136 80 142 T146 139 T${L + W} 141 V${SHORE} Z`} fill="#6E8A78" />
        <rect x={L} y={T} width={W} height={SHORE - T} fill="#27305F" opacity={0.2 * dusk} />
        {/* small town on the far shore */}
        {house(62, 13, 8, "#F3D9B4", "#B7503D")}{house(118, 14, 7, "#E7E3EE", "#8E4436")}{house(134, 11, 9, "#F6C98A", "#B7503D")}{house(78, 11, 7, "#D7E3EA", "#8E4436")}
        <path d={`M146 ${SHORE + 1} V126 H154 V${SHORE + 1} Z`} fill="#EFE3CC" stroke={INK} strokeWidth="1.7" /><path d="M144.6 126 L150 107 L155.4 126 Z" fill="#56718A" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" /><circle cx="150" cy="131" r="1.9" fill={PAPER} stroke={INK} strokeWidth="0.9" />
        {window > 0.02 && <circle cx="100" cy={SHORE - 5} r="13" fill="#FFD04A" opacity={0.34 * window} />}
        {house(93, 14, 8, "#FFF1D6", "#C4513B", true)}
        {/* lake with what it mirrors */}
        <rect x={L} y={SHORE} width={W} height={H} fill="url(#flock-lake)" /><path d={`M${L} ${SHORE} H${L + W}`} stroke={INK} strokeWidth="1.8" /><ellipse cx="38" cy={SHORE + 9} rx="8" ry="9" fill="#FFF3CF" opacity="0.7" />
        <path d={`M62 ${SHORE + 1} h13 v5 l-6.5 4 l-6.5 -4 Z M118 ${SHORE + 1} h14 v5 l-7 4 l-7 -4 Z M146 ${SHORE + 1} h8 v12 l-4 9 l-4 -9 Z`} fill="#5C6B94" opacity="0.4" />{window > 0.02 && <path d={`M97 ${SHORE + 2} h6 l1 10 h-8 Z`} fill="#FFD04A" opacity={0.7 * window} />}
        <path d={mirror} stroke={BIRD} strokeWidth="0.9" opacity="0.4" />
        {range(9).map((i) => { const y = SHORE + 5 + i * 3.6; const x = L + ((rnd(i, 4) * W + s * (0.06 + 0.02 * i)) % W); return <path key={i} d={`M${x} ${y} h${12 + i * 2} M${x - 90} ${y + 1.4} h${9 + i * 2}`} stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />; })}
        {Object.entries(buckets).sort().map(([key, d]) => <path key={key} d={d} fill="none" stroke={key[0] === "0" ? "#4C4D68" : BIRD} strokeWidth={0.55 + Number(key[0]) * 0.18 + Number(key[1]) * 0.24} strokeLinecap="round" strokeLinejoin="round" />)}
        {/* the falcon: long pointed wings, folded in the dive */}
        {falcon && (() => { const [x, y] = at(falcon.x, falcon.y, falcon.z); const fold = 0.45 + 0.55 * Math.abs(falcon.k - 0.5) * 2; const slope = Math.atan2(150 - 260 * falcon.k, -190); return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((slope * 180) / Math.PI).toFixed(1)})`}><path d={`M7 0 Q4 -1.8 1 -1.6 L${-4 * fold - 3} ${-11 * fold} L-2.4 -1.4 L-8 -1.6 L-8 1.6 L-2.4 1.4 L${-4 * fold - 3} ${11 * fold} L1 1.6 Q4 1.8 7 0 Z`} fill="#4A3A3A" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" /></g>; })()}
        {/* reeds in front: leaves, stalks, brown plumes */}
        <path d={`M${L} ${T + H} V${T + H - 11} Q50 ${T + H - 17} 100 ${T + H - 11} T${L + W} ${T + H - 12} V${T + H} Z`} fill="#47603F" />
        <g fill="none" strokeLinecap="round">
          {range(STALKS).map((i) => { const q = stalk(i); return <path key={i} d={`M${q.x} ${T + H + 2} Q${q.x + q.bend * 0.2} ${T + H - q.tall * 0.5} ${q.tip[0].toFixed(2)} ${q.tip[1].toFixed(2)} M${q.x + 1} ${T + H} Q${q.x + 3 + q.bend * 0.5} ${T + H - q.tall * 0.4} ${(q.x + (i % 2 ? 9 : -8) + q.bend * 0.8).toFixed(2)} ${T + H - q.tall * 0.62}`} stroke={["#5E7E4E", "#7A9A5E", "#4D6A44"][i % 3]} strokeWidth={i % 3 ? 1.7 : 2.3} />; })}
          {range(STALKS).filter((i) => i % 2 === 0).map((i) => { const q = stalk(i); const lean = Math.atan2(q.bend, q.tall) * 1.6; return <g key={i} transform={`translate(${q.tip[0].toFixed(2)} ${q.tip[1].toFixed(2)}) rotate(${((lean * 180) / Math.PI).toFixed(1)})`}><path d="M0 4 V-6" stroke={INK} strokeWidth="4.2" /><path d="M0 4 V-6" stroke={i % 4 ? "#A86E3C" : "#8A552C"} strokeWidth="2.3" /><path d="M0 -8 V-11" stroke={INK} strokeWidth="1.2" /></g>; })}
        </g>
      </g>
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
      {/* the place the pin points at */}
      {pin > 0.6 && s > 236 && s < 262 && (() => { const q = ((s - 236) % 26) / 26; const [x, y] = at(PIN.x, 0, PIN.z - PIN.r * 1.95); return <ellipse cx={x} cy={y + 3} rx={3 + q * 11} ry={1.2 + q * 3.4} fill="none" stroke={PAPER} strokeWidth={2 * (1 - q)} />; })()}
    </g>
  );
};
