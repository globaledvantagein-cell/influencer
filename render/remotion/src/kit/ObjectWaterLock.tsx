import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { EQUAL, IN, OUTGO, SHUT, VALVE, bargeAt, isGreenIn, isGreenOut, levelAt, lowerAt, part, speedAt, streamAt, upperAt, valveAt } from "./waterlockMotion";

/**
 * A canal lock cut open along its length (heights drawn double): a barge comes in below, the gates close behind it, water
 * runs through the side channel, the barge rises by five metres and leaves on the upper level. A small plan on top shows
 * the V of the gates. Everything moves by water, hydraulic arms and floating bollards; nobody is in the picture.
 */
const [L, T, W, H] = [8, 8, 184, 184];
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const M = 5.8; // units per metre of height
const LOW = 151;
const HIGH = LOW - 5 * M;
const TOP = 112; // edge of the walls
const FLOOR = 167;
const [A, B] = [38, 152]; // lower and upper gate
const WATER = "#4E97D8";
const STONE = "#C9BFAE";
const EARTH = "#8B6A4C";
const poly = (p: P2[]) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z`;

/** Gate seen from the side: shut it is nearly edge-on, open its leaf lies along the wall. */
const Gate = ({ x, top, foot, open, wet }: { x: number; top: number; foot: number; open: number; wet: number }) => {
  const w = 5 + 11 * open;
  return <g {...line}><path d={poly([[x, top], [x + w, top], [x + w, foot], [x, foot]])} fill="#4B7F66" strokeWidth="2.6" /><path d={poly([[x, Math.max(top, wet)], [x + w, Math.max(top, wet)], [x + w, foot], [x, foot]])} fill="#2F5545" stroke="none" opacity="0.6" />
    <path d={range(Math.floor((foot - top) / 8)).map((i) => `M${x} ${top + 6 + i * 8} h${w}`).join("")} stroke="#86B79C" strokeWidth="1.4" fill="none" /><path d={`M${x + 1} ${foot} L${x + w - 1} ${top}`} stroke="#86B79C" strokeWidth="1.6" fill="none" />
    <path d={`M${x - 1.4} ${top} h${w + 2.8}`} strokeWidth="4.4" /><path d={`M${x} ${top - 8} v8 M${x + w} ${top - 8} v8 M${x - 0.6} ${top - 8} h${w + 1.2}`} fill="none" strokeWidth="1.8" stroke="#D8951A" /></g>;
};
const Signal = ({ x, y, isGreen }: { x: number; y: number; isGreen: boolean }) => <g {...line}><path d={`M${x} ${y} v-19`} strokeWidth="2.6" /><rect x={x - 3.6} y={y - 32} width="7.2" height="14" rx="2" fill="#2B2F3A" strokeWidth="1.8" /><circle cx={x} cy={y - 28.2} r="2.3" fill={isGreen ? "#5A2326" : "#FF5148"} strokeWidth="0.8" /><circle cx={x} cy={y - 22} r="2.3" fill={isGreen ? "#3FD98A" : "#1D4A34"} strokeWidth="0.8" /></g>;

const Barge = ({ x, y, t, wash }: { x: number; y: number; t: number; wash: number }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} {...line}>
    {/* wheelhouse at the stern, blinds down; bicycle, flower box, chimney */}
    <path d="M9 -7 V-15 H27 V-7 Z" fill="#F6F8FB" strokeWidth="2.2" /><path d="M10 -15 L12 -25 H25 L27 -15 Z" fill={PAPER} strokeWidth="2.2" /><path d="M12.6 -16.4 L13.8 -23 H17.8 V-16.4 Z M19.4 -16.4 V-23 H23.6 L24.8 -16.4 Z" fill="#B9D3EE" strokeWidth="1.3" /><path d="M13 -18 h5 M13.4 -20 h4.4 M19.6 -18 h5 M19.6 -20 h4.6" stroke="#7F94B2" strokeWidth="0.9" /><path d="M10 -25.6 H27" strokeWidth="3.4" /><path d="M12 -12 h4 v3 h-4 Z M19 -12 h4 v3 h-4 Z" fill="#7F94B2" strokeWidth="1.1" />
    <path d="M4 -7 V-13 H7.4 V-7 Z" fill="#33425E" strokeWidth="1.6" />{speedAt(t) > 0.05 && [0, 1, 2].map((i) => { const k = ((t * 0.05 + i / 3) % 1); return <circle key={i} cx={5.6 - k * 12} cy={-15 - k * 12} r={1.6 + k * 3.4} fill="#E9EEF4" strokeWidth="1" opacity={(1 - k) * 0.85} />; })}
    <path d="M28.6 -8.6 h8 v2 h-8 Z" fill="#8A552F" strokeWidth="1.1" />{range(4).map((i) => <circle key={i} cx={29.6 + i * 2} cy={-10 - (i % 2)} r="1.4" fill={["#E5484D", "#FFC53D"][i % 2]} strokeWidth="0.8" />)}
    <g fill="none" strokeWidth="1.1"><circle cx="41" cy="-9.6" r="2.7" /><circle cx="48" cy="-9.6" r="2.7" /><path d="M41 -9.6 L43.4 -13.4 H47 L48 -9.6 M43.4 -13.4 L45.2 -9.6 L47 -13.4 M42.6 -14.6 h2 M47 -13.4 l-0.6 -1.6 h1.8" stroke="#E5484D" /></g>
    {/* load of sand under two open hatches, covers on the others */}
    <path d="M53 -7 Q59 -15 66 -12.6 Q72 -15.4 79 -7 Z" fill="#E9C178" strokeWidth="1.7" /><path d="M58 -10 q3 -1.6 5 -0.6 M68 -11 q3 -1 5 1" fill="none" stroke="#C4954A" strokeWidth="1" />{[80, 89].map((q) => <path key={q} d={`M${q} -7 V-11.4 H${q + 8.4} V-7 Z`} fill="#AEB8C8" strokeWidth="1.6" />)}
    {/* hull */}
    <path d="M1 -7.4 H100 Q106 -8 111 -11 Q111 2 104 10.4 H6 Q1 9 0 3 Z" fill="#2B3142" strokeWidth="2.8" /><path d="M1 2.4 H109 Q107.6 6.8 104 10.4 H6 Q1 9 0.6 2.4 Z" fill="#A5453A" stroke="none" /><path d="M2 -4.6 H103 L109.4 -7.4" fill="none" stroke={PAPER} strokeWidth="1.5" /><path d="M1 2.4 H109" stroke={INK} strokeWidth="1" />{[24, 56, 88].map((q) => <path key={q} d={`M${q} -6.4 v3 a1.7 2.6 0 1 0 0.1 0`} fill="#F08A3C" strokeWidth="1.2" />)}
    <path d="M22 -7 v-2.6 M20.6 -9.6 h2.8 M96 -7 v-2.6 M94.6 -9.6 h2.8" strokeWidth="2.2" />
    {wash > 0.05 && range(6).map((i) => { const k = (t * 0.09 + i / 6) % 1; return <ellipse key={i} cx={-2 - k * 22} cy={4 - k * 3 + (i % 2) * 3} rx={2 + k * 5} ry={1.4 + k * 1.6} fill={PAPER} stroke="none" opacity={(1 - k) * 0.8 * wash} />; })}
  </g>
);

export const WaterLockObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const metre = levelAt(t);
  const y = LOW - metre * M; // water in the chamber
  const flow = streamAt(t);
  const [lower, upper, valve] = [lowerAt(t), upperAt(t), valveAt(t)];
  const x = A + 5.4 + bargeAt(t);
  const v = speedAt(t);
  const leaving = t > OUTGO[0] ? Math.min(1, v / 2) : 0;
  const isHeld = t > IN[1] + 4 && t < OUTGO[0] - 4;
  const slack = flow * Math.sin((t - VALVE) * 0.32);
  // while it slides in it pushes the water in front of it a little higher
  const push = t > IN[0] && t < IN[1] ? v * 0.5 : 0;
  const ripple = (q: number, a: number) => Math.sin(q * 0.21 + t * 0.14) * a + Math.sin(q * 0.47 - t * 0.21) * a * 0.5;
  const surface = (from: number, to: number, level: number, a: number): P2[] => range(25).map((i) => { const q = from + ((to - from) * i) / 24; return [q, level + ripple(q, a)]; });
  const pool = (from: number, to: number, level: number, foot: number, a: number) => poly([...surface(from, to, level, a), [to, foot], [from, foot]]);
  const lowPool = LOW;
  const bobbing = ripple(x + 50, 0.35);
  const rope = (from: number, to: number) => { const deck: P2 = [x + from, y - 9.4 + bobbing]; const hook: P2 = [to, y - 13]; const sag = 2 + 5 * Math.max(0, (from < 50 ? 1 : -1) * slack); return `M${deck[0].toFixed(2)} ${deck[1].toFixed(2)} Q${((deck[0] + hook[0]) / 2).toFixed(2)} ${(Math.max(deck[1], hook[1]) + sag).toFixed(2)} ${hook[0]} ${hook[1].toFixed(2)}`; };
  const duct = `M166 ${HIGH + 8} V174 H54`;
  const dash = t * 1.7 * 4;
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><linearGradient id="wl-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#93C5F7" /><stop offset="1" stopColor="#EAF4FF" /></linearGradient><clipPath id="wl-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath><clipPath id="wl-wet"><path d={`M${A} ${HIGH} H${B} V${FLOOR} H${A} Z`} /></clipPath></defs>
      <g clipPath="url(#wl-frame)">
        <rect x={L} y={T} width={W} height={H} fill="url(#wl-sky)" />
        {[[104, 40, 0.9], [168, 28, 0.8], [132, 62, 0.6]].map(([q, r, k], i) => <path key={q} d="M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z" fill={PAPER} transform={`translate(${(q + 7 * Math.sin(t / 70 + i)).toFixed(2)} ${r}) scale(${k})`} />)}
        {/* upper landscape: poplars, windmill; lower landscape far to the left */}
        <path d={`M0 128 Q24 118 46 126 V170 H0 Z`} fill="#8FC4A0" /><path d={`M44 ${TOP} Q90 92 130 102 T200 98 V140 H44 Z`} fill="#A4D0AE" />
        {[112, 119, 126.5].map((q, i) => <g key={q} {...line} strokeWidth="1.8"><path d={`M${q} ${TOP} V${TOP - 8}`} strokeWidth="2.6" /><path d={`M${q} ${TOP - 6} C${q - 5} ${TOP - 14} ${q - 3.6} ${TOP - 28 - i * 2} ${q + Math.sin(t / 26 + i) * 0.8} ${TOP - 33 - i * 2} C${q + 3.6} ${TOP - 28 - i * 2} ${q + 5} ${TOP - 14} ${q} ${TOP - 6} Z`} fill="#4FA069" /></g>)}
        <g {...line} strokeWidth="2"><path d={`M166 ${TOP - 4} L169 ${TOP - 28} H177 L180 ${TOP - 4} Z`} fill="#F1E4CE" /><path d={`M168 ${TOP - 28} Q173 ${TOP - 37} 178 ${TOP - 28} Z`} fill="#A5453A" /><path d={`M171.4 ${TOP - 4} v-6 h3.4 v6`} fill="#5C3A22" strokeWidth="1.2" /><g transform={`translate(173 ${TOP - 29}) rotate(${(t * 1.6).toFixed(1)})`}>{range(4).map((i) => <g key={i} transform={`rotate(${i * 90})`}><path d="M0 0 V-19" strokeWidth="1.8" /><path d="M0 -6 H4.4 V-18.6 H0 Z" fill={PAPER} strokeWidth="1.2" /><path d="M0 -10 H4.4 M0 -14 H4.4" strokeWidth="0.7" /></g>)}<circle r="1.6" fill={INK} /></g></g>
        {/* lock keeper's house with green shutters and geraniums */}
        <g {...line} strokeWidth="2.2"><path d={`M58 ${TOP} V${TOP - 22} H92 V${TOP} Z`} fill="#FFF1D8" /><path d={`M54 ${TOP - 21} L64 ${TOP - 37} H86 L96 ${TOP - 21} Z`} fill="#C4513B" /><path d={`M80 ${TOP - 33} v-9 h5 v9`} fill="#8E4A35" strokeWidth="1.7" /><path d={`M72 ${TOP} V${TOP - 14} H79 V${TOP} Z`} fill="#8A552F" strokeWidth="1.7" />{[61, 82].map((q) => <g key={q} strokeWidth="1.3"><path d={`M${q} ${TOP - 15} h7 v7 h-7 Z`} fill="#BFDCFB" /><path d={`M${q + 3.5} ${TOP - 15} v7`} /><path d={`M${q - 2.8} ${TOP - 15.4} h2.6 v7.8 h-2.6 Z M${q + 7.2} ${TOP - 15.4} h2.6 v7.8 h-2.6 Z`} fill="#3E8B5C" />{range(3).map((i) => <circle key={i} cx={q + 1 + i * 2.4} cy={TOP - 7} r="1.3" fill="#E5484D" strokeWidth="0.7" />)}</g>)}<circle cx="75.4" cy={TOP - 28} r="3.4" fill={PAPER} strokeWidth="1.3" /><path d={`M75.4 ${TOP - 28} v-2.2 M75.4 ${TOP - 28} l1.6 1`} strokeWidth="0.9" /></g>
        {/* far wall of the chamber: dry on top, dark and wet where the water stood */}
        <path d={`M${A} ${TOP} H${B + 14} V${FLOOR} H${A} Z`} fill={STONE} {...line} strokeWidth="2.4" /><path d={`M${A} ${TOP + 1} H${B + 14}`} stroke="#E8E0D0" strokeWidth="2.6" />
        <g clipPath="url(#wl-wet)"><rect x={A} y={HIGH} width={B - A} height="60" fill="#5D6B52" /><path d={range(9).map((i) => `M${A + 5 + i * 13} ${HIGH} q1.6 ${5 + rnd(i, 1) * 6} 3 0`).join("")} fill={STONE} /></g>
        <g stroke={INK} strokeWidth="0.8" opacity="0.32" fill="none">{range(7).map((r) => <path key={r} d={`M${A} ${TOP + 8 + r * 7.6} H${B + 14} ${range(9).map((c) => `M${A + 8 + c * 14 + (r % 2) * 7} ${TOP + 0.4 + r * 7.6} v7.6`).join(" ")}`} />)}</g>
        {/* drops that run down while the wall is wet */}
        {range(9).map((i) => { const k = (t * 0.03 + rnd(i, 2)) % 1; const q = HIGH + 2 + k * k * (y - HIGH - 2); return y - HIGH > 6 ? <path key={i} d={`M${A + 12 + i * 11.6} ${q.toFixed(1)} v2`} stroke="#CFE6FA" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" /> : null; })}
        {/* ladder, floating bollards in their slots */}
        <path d={`M100 ${TOP + 1} V${FLOOR} M106 ${TOP + 1} V${FLOOR}`} {...line} strokeWidth="1.7" /><path d={range(13).map((i) => `M100 ${TOP + 4 + i * 4} h6`).join("")} {...line} strokeWidth="1.3" />
        {[56, 140].map((q) => <g key={q} {...line}><path d={`M${q - 2.6} ${TOP + 2} V${FLOOR} H${q + 2.6} V${TOP + 2} Z`} fill="#3B4038" strokeWidth="1.4" /><rect x={q - 2} y={y - 15.4} width="4" height="7" rx="1.4" fill="#FFC53D" strokeWidth="1.4" /></g>)}
        {/* upper pool behind the upper gate */}
        <path d={pool(B, 200, HIGH, HIGH + 18, 0.45)} fill={WATER} stroke={INK} strokeWidth="1.8" /><path d={pool(-10, A, lowPool, FLOOR, 0.45)} fill={WATER} stroke={INK} strokeWidth="1.8" />
        {upper > 0.02 && upper < 1 && <path d={`M${B - 9 * upper} ${HIGH + 2} q-8 3 -14 1`} fill="none" stroke={PAPER} strokeWidth="2.2" strokeLinecap="round" opacity={upper * (1 - upper) * 4} />}
        {/* chamber water behind the barge, gates, barge, water in front of it */}
        <path d={pool(A + 1, B + 1, y, FLOOR, 0.45 + flow * 0.5)} fill="#3F86C6" />
        <Gate x={A} top={TOP + 5} foot={FLOOR} open={lower} wet={HIGH} /><Gate x={B} top={TOP + 1} foot={HIGH + 18} open={upper} wet={HIGH} />
        <Barge x={x} y={(x < A - 60 ? lowPool : y) + bobbing - push * 0.3} t={t} wash={leaving} />
        {isHeld && <><path d={rope(22, 56)} fill="none" {...line} strokeWidth="2.4" /><path d={rope(22, 56)} fill="none" stroke="#E8D5A8" strokeWidth="1" /><path d={rope(96, 140)} fill="none" {...line} strokeWidth="2.4" /><path d={rope(96, 140)} fill="none" stroke="#E8D5A8" strokeWidth="1" /></>}
        <path d={pool(A + 1, B + 1, y, FLOOR, 0.45 + flow * 0.5)} fill={WATER} opacity="0.62" /><path d={pool(-10, A, lowPool, FLOOR, 0.45)} fill={WATER} opacity="0.62" />{x > B - 112 && t > OUTGO[0] && <path d={pool(B, 200, HIGH, HIGH + 18, 0.45)} fill={WATER} opacity="0.62" />}
        <path d={`M${surface(A + 5, B, y, 0.45 + flow * 0.5).map((q) => q.map((n) => n.toFixed(2)).join(" ")).join("L")}`} fill="none" stroke="#D9EFFF" strokeWidth="1.8" strokeLinecap="round" /><path d={`M${surface(-10, A - 1, lowPool, 0.45).map((q) => q.map((n) => n.toFixed(2)).join(" ")).join("L")}M${surface(B + 6, 200, HIGH, 0.45).map((q) => q.map((n) => n.toFixed(2)).join(" ")).join("L")}`} fill="none" stroke="#D9EFFF" strokeWidth="1.8" strokeLinecap="round" />
        {/* bow wave while it moves */}
        {v > 0.25 && t < IN[1] && <path d={`M${x + 112} ${LOW - 1} q4 ${-2 - v} 8 0 M${x + 104} ${LOW + 2} q8 3 16 0`} fill="none" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" opacity={Math.min(1, v)} />}
        {/* the closed lower gate leaks in thin fans, more with every metre */}
        {metre > 0.4 && t < 460 && range(4).map((i) => { const q = LOW - 4 - i * 6.4; return q > y + 2 ? <path key={i} d={`M${A} ${q} q${-3 - metre * 0.7} ${2 + rnd(i, 5) * 2} ${-4 - metre * 0.8 + Math.sin(t * 0.8 + i) * 0.5} ${LOW - q}`} fill="none" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" opacity="0.85" /> : null; })}
        {/* cut ground with the side channel */}
        <path d={`M-10 ${FLOOR} H${B + 1} V${HIGH + 18} H210 V200 H-10 Z`} fill={EARTH} {...line} strokeWidth="2.8" /><path d={`M${A - 4} ${FLOOR + 1.6} H${B + 2.6} V${HIGH + 19.6} H200`} fill="none" stroke="#D3C8B6" strokeWidth="4" />{range(26).map((i) => <circle key={i} cx={12 + rnd(i, 7) * 178} cy={182 + rnd(i, 8) * 9} r={0.8 + rnd(i, 9) * 1.4} fill="#6B4E36" />)}
        <g fill="none" strokeLinejoin="round"><path d={duct} stroke={INK} strokeWidth="11" /><path d={duct} stroke="#3F86C6" strokeWidth="7.4" />{[60, 84, 108, 132].map((q) => <path key={q} d={`M${q} 173 V${FLOOR - 1}`} stroke={INK} strokeWidth="7" />)}{[60, 84, 108, 132].map((q) => <path key={q} d={`M${q} 174 V${FLOOR - 1.4}`} stroke="#3F86C6" strokeWidth="4" />)}{flow > 0.03 && <path d={duct} stroke="#CFE9FF" strokeWidth="2" strokeDasharray="7 9" strokeDashoffset={-dash} strokeLinecap="round" opacity={0.35 + 0.65 * flow} />}</g>
        {/* valve: a plate lifted by a toothed rack */}
        <g {...line}><path d={`M160 ${152 - valve * 9} h12 v6 h-12 Z`} fill="#E5484D" strokeWidth="1.9" /><path d={`M166 ${152 - valve * 9} V${TOP - 8 - valve * 9}`} strokeWidth="3.6" /><path d={`M166 ${152 - valve * 9} V${TOP - 8 - valve * 9}`} stroke="#C6CFDC" strokeWidth="1.4" /><g transform={`translate(162.4 ${TOP - 5}) rotate(${(-valve * 9 * 14).toFixed(1)})`}><circle r="3.6" fill="#FFC53D" strokeWidth="1.6" /><path d="M-3.6 0 H3.6 M0 -3.6 V3.6" strokeWidth="1" /></g></g>
        {/* the water boils over the outlets */}
        {flow > 0.03 && [60, 84, 108, 132].flatMap((q, k) => range(5).map((i) => { const u = (t * 0.045 + i / 5 + k * 0.13) % 1; const yy = FLOOR - 2 - u * (FLOOR - y - 3); return <circle key={`${k}${i}`} cx={q + Math.sin(u * 9 + i * 2 + k) * (2 + 5 * u)} cy={yy} r={0.9 + 1.3 * u} fill="#E3F4FF" stroke="#2F6CA8" strokeWidth="0.6" opacity={flow * 0.95} />; }))}
        {/* duck and fish */}
        <g transform={`translate(${(124 + Math.sin(t / 34) * 5).toFixed(2)} ${(y - 0.6 + ripple(124, 0.6)).toFixed(2)})`} {...line} strokeWidth="1.2"><path d="M-6 -1 Q-5 -5 0 -4 Q2 -4 2.4 -6 Q2.2 -9 5 -9 Q7.6 -8.6 7 -6 Q6.4 -3.6 5 -2 Q2 2 -3 1.4 Q-6 1 -6 -1 Z" fill="#8A6A48" /><path d="M2.2 -6.4 Q2.2 -9 5 -9 Q7.6 -8.6 7 -6 Q5 -4.6 2.4 -5.4 Z" fill="#2F8A5A" /><path d="M7 -7.2 l3 0.8 l-3 0.8 Z" fill="#FFC53D" strokeWidth="0.8" /><circle cx="5" cy="-7.2" r="0.6" fill={INK} stroke="none" /></g>
        {[[176, HIGH + 11, 1], [20, LOW + 9, -1]].map(([q, r, k], i) => <g key={i} transform={`translate(${(q + Math.sin(t / 40 + i * 2) * 8).toFixed(2)} ${r}) scale(${Math.cos(t / 40 + i * 2) * k > 0 ? k : -k} 1)`} {...line} strokeWidth="1"><path d="M-4 0 Q0 -3 4 0 Q0 3 -4 0 Z M-4 0 l-3 -2 v4 Z" fill="#F0B04A" /><circle cx="2" cy="-0.4" r="0.5" fill={INK} stroke="none" /></g>)}
        <Signal x={28} y={LOW - 8} isGreen={isGreenIn(t)} /><Signal x={147} y={TOP} isGreen={isGreenOut(t)} />
        <path d={`M23 ${LOW - 8} h10 l-1.6 24 h-6.8 Z`} fill={STONE} {...line} strokeWidth="1.8" />
        {/* plan from above: the V points to the higher water */}
        <g {...line}><rect x="15" y="15" width="66" height="27" rx="5" fill="#F4F7FC" strokeWidth="2.6" /><path d="M18 22 H78 V35 H18 Z" fill="#7DB4E8" strokeWidth="1.2" /><path d="M60 22 H78 V35 H60 Z" fill="#3F86C6" stroke="none" />{metre > 0.05 && <path d="M29 22 H60 V35 H29 Z" fill="#3F86C6" stroke="none" opacity={metre / 5} />}
          <clipPath id="wl-plan"><path d="M18 22 H78 V35 H18 Z" /></clipPath><g clipPath="url(#wl-plan)"><path d={`M${30 + bargeAt(t) * 0.262} 23.8 h24 q5 1 6 4.7 q-1 3.7 -6 4.7 h-24 Z`} fill="#2B3142" strokeWidth="1" /></g>
          {[[29, lower], [60, upper]].map(([q, k], i) => { const a = (18 + 72 * k) * (Math.PI / 180); return <path key={i} d={`M${q} 22 l${(6.9 * Math.sin(a)).toFixed(2)} ${(6.9 * Math.cos(a)).toFixed(2)} M${q} 35 l${(6.9 * Math.sin(a)).toFixed(2)} ${(-6.9 * Math.cos(a)).toFixed(2)}`} strokeWidth="2.4" />; })}</g>
        {t > SHUT[1] - 2 && t < SHUT[1] + 8 && <path d={`M${A - 4} ${TOP + 2} l-4 -3 M${A + 10} ${TOP + 2} l4 -3 M${A + 3} ${TOP - 6} v-4`} {...line} strokeWidth="1.8" opacity={1 - (t - SHUT[1] + 2) / 10} />}
        {t > EQUAL && t < EQUAL + 16 && (() => { const k = part(t, EQUAL, EQUAL + 16); return <path d={`M${B - 10 - k * 14} ${HIGH} h${20 + k * 28}`} stroke="#FFE14D" strokeWidth={3 * (1 - k)} strokeLinecap="round" />; })()}
      </g>
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
    </g>
  );
};
