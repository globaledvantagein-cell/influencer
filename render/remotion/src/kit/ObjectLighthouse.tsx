import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { DROPS, HITS, LAMP, LOOP, REACH_OF, ROWS, SEA, along, beamAt, dropAt, glowOf, litAt, seaAt, sinceHit, starAt, waveRow } from "./lightMotion";

/**
 * A lighthouse on its rock at night: four thin beams turn steadily over the sea, waves break and their spray lights up
 * when a beam goes through it, a coaster passes, and a round window shows the lens that makes the beams. The picture as a
 * whole never flashes: only a small star of light once in five seconds. Beams, waves and spray: lightMotion.ts.
 */
const [L, T, W, H] = [8, 8, 184, 184];
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const soft = (t: number, a: number, b: number) => { const c = Math.min(1, Math.max(0, (t - a) / (b - a))); return c * c * (3 - 2 * c); };
const RAD = Math.PI / 180;

export const LighthouseObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const star = starAt(s);
  const beams = range(4).map((j) => { const q = beamAt(j, s); return { j, q, glow: glowOf(q), isNear: Math.cos(q * RAD) > 0 }; });
  const Beam = ({ b }: { b: (typeof beams)[number] }) => {
    const far = b.isNear ? REACH_OF : 3.2;
    const steps = range(13).map((i) => 0.06 + (far - 0.06) * (i / 12) ** 1.3);
    const edge = (w: number) => steps.map((k) => along(b.q + w, k));
    const end = along(b.q, far * 0.86);
    return <g><defs><linearGradient id={`lh-b${b.j}`} gradientUnits="userSpaceOnUse" x1={LAMP[0]} y1={LAMP[1]} x2={end[0]} y2={end[1]}><stop offset="0" stopColor="#FFF4D2" stopOpacity="1" /><stop offset="0.3" stopColor="#FFF1C9" stopOpacity="0.62" /><stop offset="0.65" stopColor="#FFF1C9" stopOpacity="0.25" /><stop offset="1" stopColor="#FFF1C9" stopOpacity="0" /></linearGradient></defs><path d={poly([...edge(-2.9), ...edge(2.9).reverse()])} fill={`url(#lh-b${b.j})`} opacity={(0.2 + 0.5 * b.glow).toFixed(3)} /><path d={poly([...edge(-1.1), ...edge(1.1).reverse()])} fill={`url(#lh-b${b.j})`} opacity={(0.16 + 0.5 * b.glow).toFixed(3)} /></g>;
  };
  // light that runs over the water under every beam
  const patches = beams.filter((b) => Math.abs(b.q) < 150).map((b) => ({ ...b, path: poly([along(b.q - 5, 0.5, true), along(b.q - 5, 3.2, true), along(b.q + 5, 3.2, true), along(b.q + 5, 0.5, true)]) }));
  const ship = -30 + s * 0.87;
  const shipLit = litAt(-112 + s * 0.24, s, 9);
  const spray = litAt(-42, s, 24);
  const lens = soft(s, 158, 170) * (1 - soft(s, 232, 244));
  const wet = HITS.map((h, i) => ({ k: h.k, q: sinceHit(i, s) }));
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs>
        <linearGradient id="lh-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0F1D3C" /><stop offset="1" stopColor="#2F5486" /></linearGradient><radialGradient id="lh-halo"><stop offset="0" stopColor="#FFF6DC" stopOpacity="0.95" /><stop offset="0.35" stopColor="#FFE9A8" stopOpacity="0.4" /><stop offset="1" stopColor="#FFE9A8" stopOpacity="0" /></radialGradient>
        <clipPath id="lh-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath><clipPath id="lh-water"><path d={`M0 ${SEA} H200 V200 H0 Z`} /></clipPath><clipPath id="lh-lens"><circle r="31" /></clipPath>
      </defs>
      <g clipPath="url(#lh-frame)">
        <rect x={L} y={T} width={W} height="124" fill="url(#lh-sky)" />{range(46).map((i) => <circle key={i} cx={(10 + rnd(i, 1) * 180).toFixed(1)} cy={(11 + rnd(i, 2) ** 1.4 * 100).toFixed(1)} r={0.4 + rnd(i, 3) ** 3 * 0.9} fill={PAPER} opacity={0.4 + 0.5 * rnd(i, 4)} />)}
        <circle cx="38" cy="38" r="16" fill="#CFDDF2" opacity="0.13" /><circle cx="38" cy="38" r="9" fill="#F4F1DC" stroke={INK} strokeWidth="2" /><circle cx="35.4" cy="36" r="2" fill="#DAD5B8" /><circle cx="41" cy="41" r="1.4" fill="#DAD5B8" />
        {[[52, 44, 1], [100, 26, 0.8], [176, 34, 0.9]].map(([x, y, k], i) => <path key={x} d="M-19 5 C-25 5 -25 -3 -17 -3 C-15 -9 -4 -10 -2 -5 C3 -10 13 -7 12 -1 C21 -2 21 5 14 5 Z" fill="#3C5C8E" opacity="0.75" transform={`translate(${(x + 9 * Math.sin((s / LOOP) * Math.PI * 2 + i * 2)).toFixed(2)} ${y}) scale(${k})`} />)}
        <path d={`M0 ${SEA + 1} V${SEA - 6} Q18 ${SEA - 13} 34 ${SEA - 6} T64 ${SEA + 1} Z`} fill="#1A2F52" />
        {/* beams that point away go behind the tower */}
        {beams.filter((b) => !b.isNear).map((b) => <Beam key={b.j} b={b} />)}
        {/* sea: rows of waves, darker towards us */}
        <path d={`M0 ${SEA} H200 V200 H0 Z`} fill="#24507F" /><path d={`M22 ${SEA} H56 L64 200 H8 Z`} fill="#DCE6F2" opacity="0.1" />
        {/* coaster at the horizon: red light on its left side, white ones on the masts */}
        <g transform={`translate(${ship.toFixed(2)} ${(seaAt(0, ship, s) - 0.6).toFixed(2)}) rotate(${(2.4 * Math.sin((s / 100) * Math.PI * 2)).toFixed(2)})`} {...line} strokeWidth="1.5"><path d="M-15 0 L-13 -4 H12 L16 -6 Q15 0 12 2 H-13 Z" fill="#4A2A33" /><path d="M-12 -4 V-11 H-4 V-4 Z" fill={shipLit > 0.3 ? "#FFF8E4" : "#8FA3C2"} /><path d="M-9 -11 V-17 M8 -4 V-13 M-2 -6 H7 V-4 H-2 Z" fill="#5A6E93" /><path d="M-10.6 -9 h2 v2 h-2 Z M-7.4 -9 h2 v2 h-2 Z" fill="#FFD75E" strokeWidth="0.7" /><circle cx="-9" cy="-17.6" r="1.1" fill={PAPER} stroke="none" /><circle cx="8" cy="-13.6" r="1.1" fill={PAPER} stroke="none" /><circle cx="13" cy="-4" r="1.2" fill="#3FD98A" stroke="none" />{shipLit > 0.02 && <path d="M-15 0 L-13 -4 H-12 V-11 H-4 V-4 H12 L16 -6 Q15 0 12 2 H-13 Z" fill="#FFF1C9" stroke="none" opacity={0.6 * shipLit} />}</g>
        {ROWS.slice(0, 3).map((r, i) => { const p = waveRow(r, s); return <g key={i}><path d={`${poly(p, true)}V210 H-30 Z`} fill={["#1F4874", "#1B4069", "#17385E"][i]} /><path d={poly(p, true)} fill="none" stroke="#7FA9D3" strokeWidth={0.8 + i * 0.35} opacity="0.75" /></g>; })}
        {/* light under the beams on the water */}
        <g clipPath="url(#lh-water)">{patches.map((b) => <path key={b.j} d={b.path} fill="#FFF1C9" opacity={(0.05 + 0.17 * b.glow).toFixed(3)} />)}{patches.flatMap((b) => range(15).map((i) => { const k = 0.4 + rnd(i, 21) * 2.7; const [x, y] = along(b.q + (rnd(i, 22) - 0.5) * 9, k, true); const w = 1.5 + 2.8 * ((y - SEA) / 30); return x > 0 && x < 200 && y < 196 ? <path key={`${b.j}${i}`} d={`M${(x - w).toFixed(1)} ${(y + Math.sin(s * 0.13 + i) * 0.8).toFixed(1)} q${w.toFixed(1)} -1.6 ${(2 * w).toFixed(1)} 0`} fill="none" stroke="#FFF6DC" strokeWidth="1.2" strokeLinecap="round" opacity={(0.35 + 0.6 * b.glow) * (0.4 + 0.6 * Math.abs(Math.sin(s * 0.09 + i * 2)))} /> : null; }))}
          {range(9).map((i) => <path key={i} d={`M${36 + Math.sin(i * 2 + s * 0.05) * (2 + i * 0.7)} ${SEA + 5 + i * 6.6} h${4 + i * 1.1}`} stroke="#E8EEF6" strokeWidth="1.2" strokeLinecap="round" opacity={0.42 + 0.3 * Math.sin(s * 0.08 + i * 1.7)} />)}</g>
        {/* rock, wet after a wave, with water that runs down */}
        <path d="M97 166 Q99 150 108 146 L112 134 Q118 126 128 124 L150 121 Q166 118 174 122 L186 118 Q196 118 210 122 V176 H94 Z" fill="#33405A" {...line} strokeWidth="3" /><path d="M108 146 L118 141 L122 131 M128 124 L132 134 L146 138 M150 121 L156 132 L172 134 L174 122 M104 158 L120 152 L134 156 M146 138 L150 150 L170 153 L186 145 M186 118 L184 130" fill="none" stroke="#5B6C8E" strokeWidth="1.8" strokeLinejoin="round" />
        {wet.map((w, i) => (w.q < 84 ? <g key={i} fill="none" stroke="#C6DBF0" strokeLinecap="round" opacity={(1 - w.q / 84) * w.k}>{[["M110 141 q-3 8 -5 18", 2.4], ["M118 134 q-2 10 -4 20", 1.9], ["M126 128 q-1 12 0 24", 1.6], ["M136 126 q1 12 -2 24", 1.3]].map(([d, k]) => <path key={d} d={d as string} strokeWidth={k} strokeDasharray="9 5" strokeDashoffset={-w.q * 1.6} />)}</g> : null))}
        {/* keeper's house with one warm window, chimney smoke */}
        <g {...line} strokeWidth="2.2"><path d="M160 121 V108 H184 V120 Z" fill="#B9C6DC" /><path d="M156 109 L164 99 H180 L188 109 Z" fill="#7A3A34" /><path d="M177 99 v-6 h4 v6" fill="#5C3A36" strokeWidth="1.6" /><path d="M165 111 h5 v5 h-5 Z" fill="#FFD75E" strokeWidth="1.4" /><path d="M175 111 h5 v5 h-5 Z" fill="#40557C" strokeWidth="1.4" /></g>{range(3).map((i) => { const k = (s / 60 + i / 3) % 1; return <circle key={i} cx={179 + 9 * k + Math.sin(k * 7) * 1.4} cy={92 - 17 * k} r={1.2 + 2.8 * k} fill="#A9BAD6" opacity={(1 - k) * 0.5} />; })}
        {/* tower: tapering, two red bands, gallery, lantern room, cone roof */}
        <g {...line}><path d="M129.4 122 L132.6 66 H143.4 L146.6 122 Z" fill="#DCE6F4" strokeWidth="2.8" /><path d="M130.4 104 L131.3 90 H144.7 L145.6 104 Z M131.9 78 L132.6 66 H143.4 L144.1 78 Z" fill="#C2413C" strokeWidth="0" /><path d="M141 66 L144 122 H146.6 L143.4 66 Z" fill={INK} opacity="0.17" strokeWidth="0" /><path d="M129.4 122 L132.6 66 H143.4 L146.6 122 Z" fill="none" strokeWidth="2.8" /><path d="M136 84 q2 -3 4 0 v4 h-4 Z M136 98 q2 -3 4 0 v4 h-4 Z" fill="#24344F" strokeWidth="1.3" /><path d="M136 98 q2 -3 4 0 v4 h-4 Z" fill="#FFD75E" strokeWidth="1.3" /><path d="M136 122 v-7 q2 -3 4 0 v7 Z" fill="#5C3A22" strokeWidth="1.3" />
          <path d="M128 66 H148 L146 62 H130 Z" fill="#33425E" strokeWidth="2.2" /><path d="M127.6 62 V56.4 H148.4 V62 M132 62 V56.4 M136 62 V56.4 M140 62 V56.4 M144 62 V56.4" fill="none" strokeWidth="1.3" /></g>
        {/* the lamp burns steadily */}
        <path d="M132.4 60 V46 H143.6 V60 Z" fill="#FFE9A8" {...line} strokeWidth="1.8" /><circle cx={LAMP[0]} cy={LAMP[1]} r="13" fill="url(#lh-halo)" opacity="0.85" /><path d="M135.2 46 V60 M138 46 V60 M140.8 46 V60" {...line} strokeWidth="0.9" /><g {...line}><path d="M130.6 46.6 L138 38 L145.4 46.6 Z" fill="#7A3A34" strokeWidth="2.2" /><circle cx="138" cy="37" r="1.7" fill="#33425E" strokeWidth="1.3" /><path d="M138 35.4 V29.6" strokeWidth="1.3" /></g>
        {/* beams towards us pass in front */}
        {beams.filter((b) => b.isNear).map((b) => <Beam key={b.j} b={b} />)}
        {star > 0.01 && <g transform={`translate(${LAMP[0]} ${LAMP[1]})`} opacity={star}><circle r="27" fill="url(#lh-halo)" />{range(4).map((i) => <path key={i} d={`M0 ${i % 2 ? -16 : -25} L1.5 0 L0 ${i % 2 ? 16 : 25} L-1.5 0 Z`} fill="#FFFBEA" transform={`rotate(${i * 45})`} />)}</g>}
        {/* water that shoots up at the rock */}
        {wet.map((w, i) => { const k = w.q / 34; if (k > 1) return null; const rise = Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.6); return <g key={i} opacity={0.85 * (1 - Math.max(0, k - 0.4) / 0.6)}>{([[-12, 0.6, 5], [-6, 0.95, 6], [0, 1.1, 6.4], [6, 0.8, 5.6], [11, 0.5, 4.6]] as const).map(([d, h, wide]) => { const top = 38 * w.k * h * rise; const lean = d * 0.9 * k - 9 * k; return <path key={d} d={`M${102 + d - wide} 158 Q${102 + d - wide * 0.7 + lean * 0.4} ${156 - top * 0.6} ${102 + d + lean} ${154 - top} Q${102 + d + wide * 0.7 + lean * 0.4} ${156 - top * 0.55} ${102 + d + wide} 158 Z`} fill={spray > 0.3 ? "#F6F3E6" : "#BCD3EA"} opacity="0.62" />; })}</g>; })}
        {[0, 1].flatMap((h) => range(Math.round(DROPS * HITS[h].k)).map((i) => { const p = dropAt(i, h, s); return p && <circle key={`${h}${i}`} cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={p.size} fill={spray > 0.3 ? "#FFFBEA" : "#BFD4EA"} opacity={((0.55 + 0.45 * spray) * (1 - p.old ** 3)).toFixed(3)} />; }))}
        {spray > 0.06 && wet.some((w) => w.q < 50) && <circle cx="98" cy="122" r="30" fill="url(#lh-halo)" opacity={0.4 * spray * Math.max(...wet.map((w) => (w.q < 50 ? w.k * Math.sin((w.q / 50) * Math.PI) : 0)))} />}
        {/* nearest wave, foam net at the foot of the rock, buoy with its own slow light */}
        <g fill="none" stroke="#CFE2F4" strokeWidth="1.5" strokeLinecap="round" opacity={0.35 + 0.5 * Math.max(...wet.map((w) => Math.max(0, 1 - w.q / 80) * w.k))}><path d="M88 161 q8 -4 16 0 t16 0 t18 -1 t22 1 M80 167 q9 -4 18 0 t18 0 t18 0" /></g>
        {(() => { const x = 62; const y = seaAt(2, x, s); const l = 0.5 + 0.5 * Math.cos(((s - 105) / 150) * Math.PI * 2); return <g transform={`translate(${x} ${(y + 1).toFixed(2)}) rotate(${(7 * Math.sin((s / 75) * Math.PI * 2)).toFixed(2)})`} {...line}><path d="M-5 0 L-3 -11 H3 L5 0 Z" fill="#C2413C" strokeWidth="1.9" /><path d="M-4 -4 H4" stroke={PAPER} strokeWidth="1.6" /><path d="M-2 -11 V-15 H2 V-11" fill="none" strokeWidth="1.3" /><circle cy="-13" r="1.7" fill="#3FD98A" stroke="none" opacity={0.3 + 0.7 * l} /><circle cy="-13" r="6" fill="#3FD98A" stroke="none" opacity={0.2 * l} /></g>; })()}
        {(() => { const p = waveRow(ROWS[3], s); return <g><path d={`${poly(p, true)}V210 H-30 Z`} fill="#122E50" /><path d={poly(p, true)} fill="none" stroke="#8FB4DA" strokeWidth="2" opacity="0.8" /><path d={poly(p.map((q): P2 => [q[0] + 3, q[1] + 6]), true)} fill="none" stroke="#2F5A8A" strokeWidth="1.6" /></g>; })()}
        {/* gull that glides through the beams */}
        {[0, 1].map((i) => { const k = (s / LOOP + i * 0.5) % 1; const a = Math.sin(k * 60) * 1.6; const x = 206 - k * 220; const y = 78 + 13 * Math.sin(k * 9 + i * 2); return <path key={i} d={`M-6 ${a} Q-2.6 -2.6 0 0 Q2.6 -2.6 6 ${a}`} fill="none" stroke={litAt(x < LAMP[0] ? -75 : 75, s, 9) > 0.3 ? "#FFF8E4" : "#0B1730"} strokeWidth="1.8" strokeLinecap="round" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} />; })}
      </g>
      {/* round window: the lens with its bull's-eyes and prisms turns round the still lamp */}
      {lens > 0.01 && (
        <g transform={`translate(47 62) scale(${lens.toFixed(3)})`}><circle r="33.6" fill={INK} /><circle r="31" fill="#1B2C4F" /><g clipPath="url(#lh-lens)" {...line}>
          <path d="M-13 20 H13 L16 34 H-16 Z" fill="#A97A20" strokeWidth="1.9" /><path d={range(12).map((i) => { const x = (((i * 3 + s * 0.26) % 36) + 36) % 36 - 18; return `M${x.toFixed(2)} 20 v3`; }).join("")} strokeWidth="1.2" /><path d="M-17 21 H17" strokeWidth="2.2" /><circle r="8" fill="url(#lh-halo)" stroke="none" transform="scale(2.6)" />
          {beams.map((b) => ({ ...b, c: Math.cos(b.q * RAD), x: Math.sin(b.q * RAD) * 17 })).sort((a, b) => a.c - b.c).map((b) => { const w = Math.max(0.04, Math.abs(b.c)); return <g key={b.j} transform={`translate(${b.x.toFixed(2)} 0) scale(${w.toFixed(3)} 1)`} opacity={b.c < 0 ? 0.45 : 1}><path d="M-12 -21 Q0 -27 12 -21 L13.4 19 H-13.4 Z" fill="#D9ECD9" opacity={b.c < 0 ? 0.25 : 0.34} strokeWidth="1.6" /><path d={range(4).map((i) => `M-12 ${-20 + i * 2.7} Q0 ${-25 + i * 2.7} 12 ${-20 + i * 2.7}`).join("") + range(2).map((i) => `M-13 ${13 + i * 3} H13`).join("")} fill="none" stroke="#8FC0A8" strokeWidth="1.4" />{[9.6, 7.6, 5.6, 3.6].map((r, i) => <circle key={r} cy="0" r={r} fill={i === 3 ? "#FFF6DC" : "none"} stroke={i % 2 ? "#FFF1C9" : "#A9D4BE"} strokeWidth="1.3" />)}<circle r="10.8" fill="none" stroke="#C79A3A" strokeWidth="1.4" /></g>; })}
          <circle r="3" fill="#FFFBEA" stroke="none" />
        </g></g>
      )}
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
    </g>
  );
};
