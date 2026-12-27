import { BEGIN, BIRDS, LOOP, PIN, STALKS, falconAt, flockOf, reedsAt } from "./flockMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { tint } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * Starlings over a lake at dusk: they rise from the reeds, dance, open a hole for a falcon, become a map pin that points
 * to one house, whose window lights up, and pour back into the reeds. A bird is a small stroke along its way; it looks
 * broader while it banks, so that dark waves run through the flock. Everything they do comes from flockMotion.ts.
 */
const [L, T, W, H] = [9, 9, 182, 176];
const SHORE = 150;
const BIRD = "#2A2A3C";
/** The lake with its own soft outline: the whole picture stands free on the page. */
const ISLAND = `M10 ${SHORE} H190 Q196 158 190 167 Q194 178 178 183 Q150 190 100 188 Q48 191 22 183 Q5 178 10 167 Q4 158 10 ${SHORE} Z`;
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
const at = (x: number, y: number, z: number): P2 => { const k = 1 + y / 170; return [100 + x * 0.98 * k, 92 - z * k]; };

export const FlockObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const { at: way, left, landed } = flockOf();
  const f = Math.floor(s);
  const k = s - f;
  // a curve through three computed frames (quadratic B-spline): place, speed and curve all change softly between them
  const [q, w] = k < 0.5 ? [f - 1, k + 0.5] : [f, k - 0.5];
  const [p0, p1, p2] = [q, q + 1, q + 2].map((g) => way[Math.min(LOOP, Math.max(0, g))]);
  const [w0, w1, w2] = [(1 - w) ** 2 / 2, 0.75 - (w - 0.5) ** 2, w ** 2 / 2];
  const read = (j: number) => p0[j] * w0 + p1[j] * w1 + p2[j] * w2;
  const pace = (j: number) => 2 * ((p1[j] - p0[j]) * (1 - w) + (p2[j] - p1[j]) * w);
  const reeds = reedsAt(s);
  const dusk = 0.5 - 0.5 * Math.cos(((s - 10) / LOOP) * Math.PI * 2); // gets darker and brightens while nobody flies
  const window = soft((s - 226) / 20) * (1 - soft((s - 330) / 24));

  // birds in a few buckets, one path each: near or far, wings seen narrow or broad
  const buckets: Record<string, string> = {};
  let mirror = "";
  for (let i = 0; i < BIRDS; i++) {
    if (s <= left[i] || s >= landed[i]) continue;
    const j = i * 3;
    const [x, y, z] = [read(j), read(j + 1), read(j + 2)];
    const [vx, vy, vz] = [pace(j), pace(j + 1), pace(j + 2)];
    const [ax, az] = [p0[j] + p2[j] - 2 * p1[j], p0[j + 2] + p2[j + 2] - 2 * p1[j + 2]];
    const v = Math.hypot(vx, vy, vz) + 1e-6;
    const bank = Math.min(1, Math.hypot(ax, az) / 0.17);
    const beat = s * 0.16 + rnd(i, 1) * 7; // soft strokes, then a glide
    const wing = 0.88 + 0.14 * Math.sin(beat * 2.6) * (0.5 + 0.5 * Math.sin(beat));
    const near = Math.min(2, Math.max(0, Math.round((y + 9) / 2.5) / 4));
    const broad = Math.min(3, Math.round((0.35 + 0.65 * bank) * wing * 14) / 4);
    const [px, py] = at(x, y, z);
    const l = 1.15 + near * 0.22;
    const [dx, dy] = [(vx / v) * l, (-vz / v) * l];
    // two swept wings from the head backwards; seen from the side only a stroke is left
    const span = (0.5 + 0.8 * bank) * wing;
    const [nx, ny] = [-dy * span, dx * span];
    const key = `${near}/${broad}`;
    buckets[key] = (buckets[key] ?? "") + `M${(px - dx - nx).toFixed(2)} ${(py - dy - ny).toFixed(2)}L${(px + dx).toFixed(2)} ${(py + dy).toFixed(2)}L${(px - dx + nx).toFixed(2)} ${(py - dy + ny).toFixed(2)}`;
    if (i % 2) mirror += `M${px.toFixed(2)} ${(SHORE + 3 + (SHORE - py) * 0.17 + Math.sin(py * 0.5 + s * 0.12) * 0.6).toFixed(2)}h1.6`;
  }
  const falcon = falconAt(s);
  const wind = Math.sin(s / 31) * 1.6 + Math.sin(s / 19) * 0.5;
  const stalk = (i: number) => { const x = 20 + (160 * i) / (STALKS - 1); const q = Math.min(STALKS - 1, i); const tall = 21 + rnd(i, 2) * 15; const bend = wind * (0.7 + rnd(i, 3)) + reeds[q] * 3.4; return { x, tall, bend, tip: [x + bend, T + H + 2 - tall + Math.abs(bend) * 0.12] as P2 }; };
  const house = (x: number, w: number, h: number, wall: string, roof: string, isLit = false) => (
    <g key={x} strokeLinejoin="round"><path d={`M${x} ${SHORE + 1} V${SHORE - h} H${x + w} V${SHORE + 1} Z`} fill={wall} stroke={INK} strokeWidth="1.7" /><path d={`M${x - 1.6} ${SHORE - h} L${x + w / 2} ${SHORE - h - w * 0.62} L${x + w + 1.6} ${SHORE - h} Z`} fill={roof} stroke={INK} strokeWidth="1.7" />
      {isLit ? <><rect x={x + w / 2 - 2} y={SHORE - h + 1.6} width="4" height="4.4" fill="#FFD04A" stroke={INK} strokeWidth="1.1" /><rect x={x + w / 2 - 2} y={SHORE - h + 1.6} width="4" height="4.4" fill="#51597A" opacity={1 - window} /></> : <path d={`M${x + w * 0.25} ${SHORE - h + 2.4} h2 v2.6 h-2 Z M${x + w * 0.62} ${SHORE - h + 2.4} h2 v2.6 h-2 Z`} fill="#51597A" />}
    </g>
  );
  return (
    <g opacity={ease(time, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs>
        <Own.linearGradient id="flock-lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFC98C" /><stop offset="1" stopColor="#7F97CC" /></Own.linearGradient>
        <Own.clipPath id="flock-lake-edge"><path d={ISLAND} /></Own.clipPath>
      </defs>
      <g>
        <circle cx="38" cy={SHORE - 4 + dusk * 7} r="12" fill="#FFC45C" stroke={INK} strokeWidth="1.8" />
        {[[44, 34, 17], [150, 24, 20]].map(([x, y, w], n) => <path key={x} d={`M${(x - w + Math.sin(s / 60 + n) * 4).toFixed(2)} ${y} q-1 -6 6 -6 q2 -7 ${w * 0.6} -5 q${w * 0.4} -5 ${w * 0.62} 3 q8 1 5 8 Z`} fill={PAPER} stroke={INK} strokeWidth="2" strokeLinejoin="round" />)}
        <path d={`M16 ${SHORE} Q30 128 58 134 T116 131 Q160 128 184 ${SHORE} Z`} fill="#9FA3CC" stroke={INK} strokeWidth="2" strokeLinejoin="round" /><path d={`M13 ${SHORE} Q34 137 78 142 T146 139 Q174 140 187 ${SHORE} Z`} fill="#6E8A78" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        {/* small town on the far shore */}
        {house(62, 13, 8, "#F3D9B4", "#B7503D")}{house(118, 14, 7, "#E7E3EE", "#8E4436")}{house(134, 11, 9, "#F6C98A", "#B7503D")}{house(78, 11, 7, "#D7E3EA", "#8E4436")}
        <path d={`M146 ${SHORE + 1} V126 H154 V${SHORE + 1} Z`} fill="#EFE3CC" stroke={INK} strokeWidth="1.7" /><path d="M144.6 126 L150 107 L155.4 126 Z" fill="#56718A" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" /><circle cx="150" cy="131" r="1.9" fill={PAPER} stroke={INK} strokeWidth="0.9" />
        {window > 0.02 && <circle cx="100" cy={SHORE - 5} r="13" fill="#FFD04A" opacity={0.34 * window} />}
        {house(93, 14, 8, "#FFF1D6", "#C4513B", true)}
        {/* lake with what it mirrors */}
        <Own.path d={ISLAND} fill="url(#flock-lake)" {...o} strokeWidth="3.6" /><Own.g clipPath="url(#flock-lake-edge)"><ellipse cx="38" cy={SHORE + 9} rx="8" ry="9" fill="#FFF3CF" opacity="0.7" />
        <path d={`M62 ${SHORE + 1} h13 v5 l-6.5 4 l-6.5 -4 Z M118 ${SHORE + 1} h14 v5 l-7 4 l-7 -4 Z M146 ${SHORE + 1} h8 v12 l-4 9 l-4 -9 Z`} fill="#5C6B94" opacity="0.4" />{window > 0.02 && <path d={`M97 ${SHORE + 2} h6 l1 10 h-8 Z`} fill="#FFD04A" opacity={0.7 * window} />}
        <path d={mirror} stroke={BIRD} strokeWidth="0.9" opacity="0.4" />
        {range(9).map((i) => { const y = SHORE + 5 + i * 3.6; const x = L + ((rnd(i, 4) * W + s * (0.06 + 0.02 * i)) % W); return <path key={i} d={`M${x} ${y} h${12 + i * 2} M${x - 90} ${y + 1.4} h${9 + i * 2}`} stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />; })}</Own.g>
        {Object.entries(buckets).sort().map(([key, d]) => { const [near, broad] = key.split("/").map(Number); return <path key={key} d={d} fill="none" stroke={tint("#4C4D68", BIRD, near)} strokeWidth={0.55 + near * 0.18 + broad * 0.24} strokeLinecap="round" strokeLinejoin="round" />; })}
        {/* the falcon: long pointed wings, folded in the dive */}
        {falcon && (() => { const [x, y] = at(falcon.x, falcon.y, falcon.z); const fold = 0.45 + 0.55 * Math.abs(falcon.k - 0.5) * 2; const slope = Math.atan2(150 - 260 * falcon.k, -190); return <g opacity={swell(falcon.k) ** 0.35} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((slope * 180) / Math.PI).toFixed(3)})`}><path d={`M7 0 Q4 -1.8 1 -1.6 L${-4 * fold - 3} ${-11 * fold} L-2.4 -1.4 L-8 -1.6 L-8 1.6 L-2.4 1.4 L${-4 * fold - 3} ${11 * fold} L1 1.6 Q4 1.8 7 0 Z`} fill="#4A3A3A" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" /></g>; })()}
        {/* reeds in front: leaves, stalks, brown plumes */}
        <path d="M17 178 Q34 170 60 175 T104 173 T150 175 T184 177 Q180 191 150 189 Q124 195 96 190 Q62 195 42 189 Q20 190 17 178 Z" fill="#47603F" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <g fill="none" strokeLinecap="round">
          {range(STALKS).map((i) => { const q = stalk(i); return <path key={i} d={`M${q.x} ${T + H + 2} Q${q.x + q.bend * 0.2} ${T + H - q.tall * 0.5} ${q.tip[0].toFixed(2)} ${q.tip[1].toFixed(2)} M${q.x + 1} ${T + H} Q${q.x + 3 + q.bend * 0.5} ${T + H - q.tall * 0.4} ${(q.x + (i % 2 ? 9 : -8) + q.bend * 0.8).toFixed(2)} ${T + H - q.tall * 0.62}`} stroke={["#5E7E4E", "#7A9A5E", "#4D6A44"][i % 3]} strokeWidth={i % 3 ? 1.7 : 2.3} />; })}
          {range(STALKS).filter((i) => i % 2 === 0).map((i) => { const q = stalk(i); const lean = Math.atan2(q.bend, q.tall) * 1.6; return <g key={i} transform={`translate(${q.tip[0].toFixed(2)} ${q.tip[1].toFixed(2)}) rotate(${((lean * 180) / Math.PI).toFixed(3)})`}><path d="M0 4 V-6" stroke={INK} strokeWidth="4.2" /><path d="M0 4 V-6" stroke={i % 4 ? "#A86E3C" : "#8A552C"} strokeWidth="2.3" /><path d="M0 -8 V-11" stroke={INK} strokeWidth="1.2" /></g>; })}
        </g>
      </g>
      {/* the place the pin points at */}
      {s > 224 && s < 268 && (() => { const q = (s - 224) / 44; const [x, y] = at(PIN.x, 0, PIN.z - PIN.r * 1.95); return <ellipse cx={x} cy={y + 3} rx={3 + q * 11} ry={1.2 + q * 3.4} fill="none" stroke="#1F6FEB" strokeWidth="1.6" opacity={swell(q)} />; })()}
    </g>
  );
};
