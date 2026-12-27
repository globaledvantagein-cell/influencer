import { blend, during, puff, soft } from "./calm";
import { type Draw, INK, PAPER } from "./objectStyle";
import { EQUAL, IN, OUTGO, SHUT, SURGE, VALVE, bargeAt, greenInAt, greenOutAt, levelAt, lowerAt, speedAt, streamAt, upperAt, valveAt } from "./waterlockMotion";
import { Own } from "./ownIds";

/**
 * A canal lock cut open along its length, free on the page like a model with both waters (heights drawn five times larger
 * than lengths): a barge waits below, comes in, the gates close behind it, water runs through the side channel, the barge
 * rises by five metres and leaves for the upper water. A board shows the V of the gates from above. Everything moves by
 * water, hydraulic arms and floating bollards; nobody is in the picture.
 */
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const M = 9; // units per metre of height
const LOW = 153;
const HIGH = LOW - 5 * M;
const TOP = 96; // edge of the walls
const FLOOR = 171;
const [A, B] = [64, 131]; // lower and upper gate
const REST = A + 8; // stern of the barge in the chamber
const SIZE = 0.8; // of the barge
const OUTLETS = [78, 93, 108, 122];
const WATER = "#4E97D8";
const STONE = "#C9BFAE";
const EARTH = "#8B6A4C";
/** Place on the plan of a point x of the section. */
const PLAN = (x: number) => 9 + (x - 12) * 0.2784;
const EARTH_SHAPE = `M6 ${LOW + 3} Q6 ${LOW - 7} 11 ${LOW - 7} Q14 ${LOW - 6} 14 ${LOW} L15 ${FLOOR - 6} Q16 ${FLOOR} 22 ${FLOOR} H${B + 1} V${HIGH + 18} H181 Q186 ${HIGH + 17} 186 ${HIGH + 10} L186.6 ${HIGH - 1} Q187 ${HIGH - 6} 190 ${HIGH - 6} Q194 ${HIGH - 5} 194 ${HIGH + 4} Q196 148 191 178 Q188 190 170 191 Q140 194.6 110 192 Q70 195.4 40 191.4 Q14 191 9 181 Q5 170 6 ${LOW + 3} Z`;
const poly = (p: P2[]) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z`;

/** Gate seen from the side: shut it is nearly edge-on, open its leaf lies along the wall. */
const Gate = ({ x, top, foot, open, wet }: { x: number; top: number; foot: number; open: number; wet: number }) => {
  const w = 4.4 + 7 * open;
  return <g {...line}><path d={poly([[x, top], [x + w, top], [x + w, foot], [x, foot]])} fill="#4B7F66" strokeWidth="2.6" /><path d={poly([[x, Math.max(top, wet)], [x + w, Math.max(top, wet)], [x + w, foot], [x, foot]])} fill="#2F5545" stroke="none" opacity="0.6" />
    <path d={range(Math.floor((foot - top) / 8)).map((i) => `M${x} ${top + 6 + i * 8} h${w}`).join("")} stroke="#86B79C" strokeWidth="1.4" fill="none" /><path d={`M${x + 1} ${foot} L${x + w - 1} ${top}`} stroke="#86B79C" strokeWidth="1.6" fill="none" />
    <path d={`M${x - 1.4} ${top} h${w + 2.8}`} strokeWidth="4.4" /><path d={`M${x} ${top - 8} v8 M${x + w} ${top - 8} v8 M${x - 0.6} ${top - 8} h${w + 1.2}`} fill="none" strokeWidth="1.8" stroke="#D8951A" /></g>;
};
const Signal = ({ x, y, green }: { x: number; y: number; green: number }) => <g {...line}><path d={`M${x} ${y} v-19`} strokeWidth="2.6" /><rect x={x - 3.6} y={y - 32} width="7.2" height="14" rx="2" fill="#2B2F3A" strokeWidth="1.8" /><circle cx={x} cy={y - 28.2} r="2.3" fill={blend(green, "#FF5148", "#5A2326")} strokeWidth="0.8" /><circle cx={x} cy={y - 22} r="2.3" fill={blend(green, "#1D4A34", "#3FD98A")} strokeWidth="0.8" /></g>;

const Barge = ({ x, y, t, wash }: { x: number; y: number; t: number; wash: number }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${SIZE})`} {...line}>
    {/* wheelhouse at the stern, blinds down; bicycle, chimney */}
    <path d="M9 -7 V-15 H27 V-7 Z" fill="#F6F8FB" strokeWidth="2.2" /><path d="M10 -15 L12 -25 H25 L27 -15 Z" fill={PAPER} strokeWidth="2.2" /><path d="M12.6 -16.4 L13.8 -23 H17.8 V-16.4 Z M19.4 -16.4 V-23 H23.6 L24.8 -16.4 Z" fill="#B9D3EE" strokeWidth="1.3" /><path d="M13 -18 h5 M13.4 -20 h4.4 M19.6 -18 h5 M19.6 -20 h4.6" stroke="#7F94B2" strokeWidth="0.9" /><path d="M10 -25.6 H27" strokeWidth="3.4" /><path d="M12 -12 h4 v3 h-4 Z M19 -12 h4 v3 h-4 Z" fill="#7F94B2" strokeWidth="1.1" />
    <path d="M4 -7 V-13 H7.4 V-7 Z" fill="#33425E" strokeWidth="1.6" />{speedAt(t) > 0.05 && [0, 1, 2].map((i) => { const k = ((t * 0.0225 + i / 3) % 1); return <circle key={i} cx={5.6 - k * 12} cy={-15 - k * 12} r={1.6 + k * 3.4} fill="#E9EEF4" strokeWidth="1" opacity={puff(k) * 0.85 * soft(speedAt(t), 0.05, 0.5)} />; })}
    <g fill="none" strokeWidth="1.3" transform="translate(-10.4 0)"><circle cx="41" cy="-9.6" r="2.7" /><circle cx="48" cy="-9.6" r="2.7" /><path d="M41 -9.6 L43.4 -13.4 H47 L48 -9.6 M43.4 -13.4 L45.2 -9.6 L47 -13.4 M42.6 -14.6 h2 M47 -13.4 l-0.6 -1.6 h1.8" stroke="#E5484D" /></g>
    {/* load of sand */}
    <path d="M41 -7 Q46 -15.4 50.4 -12.8 Q54.6 -15 58 -7 Z" fill="#E9C178" strokeWidth="1.9" /><path d="M45 -10.4 q2.4 -1.6 4.4 -0.6 M51 -10.8 q2.4 -0.8 3.8 1" fill="none" stroke="#C4954A" strokeWidth="1.1" />
    {/* hull */}
    <path d="M1 -7.4 H52 Q58 -8 63 -11 Q63 2 56 10.4 H6 Q1 9 0 3 Z" fill="#2B3142" strokeWidth="2.8" /><path d="M1 2.4 H61 Q59.6 6.8 56 10.4 H6 Q1 9 0.6 2.4 Z" fill="#A5453A" stroke="none" /><path d="M2 -4.6 H55 L61.4 -7.4" fill="none" stroke={PAPER} strokeWidth="1.5" /><path d="M1 2.4 H61" stroke={INK} strokeWidth="1" />{[16, 36].map((q) => <path key={q} d={`M${q} -6.4 v3 a1.7 2.6 0 1 0 0.1 0`} fill="#F08A3C" strokeWidth="1.2" />)}
    <path d="M39 -7 v-2.6 M37.6 -9.6 h2.8 M59.6 -9 v-2.6 M58.2 -11.6 h2.8" strokeWidth="2.2" />
    {wash > 0.05 && range(6).map((i) => { const k = (t * 0.0405 + i / 6) % 1; return <ellipse key={i} cx={-2 - k * 22} cy={4 - k * 3 + (i % 2) * 3} rx={2 + k * 5} ry={1.4 + k * 1.6} fill={PAPER} stroke="none" opacity={puff(k) * 0.8 * wash} />; })}
  </g>
);

export const WaterLockObject: Draw = ({ t }) => {
  const up = soft(t, 0, 24);
  const metre = levelAt(t);
  const y = LOW - metre * M; // water in the chamber
  const flow = streamAt(t);
  const [lower, upper, valve] = [lowerAt(t), upperAt(t), valveAt(t)];
  const x = REST + bargeAt(t);
  const v = speedAt(t);
  const leaving = t > OUTGO[0] ? Math.min(1, v / 2) : 0;
  const held = during(t, IN[1] + 4, OUTGO[0] - 2, 16, 14);
  const slack = flow * Math.sin((t - VALVE) * SURGE);
  // while it slides in it pushes the water in front of it a little higher
  const push = t > IN[0] && t < IN[1] ? v * 0.5 : 0;
  const ripple = (q: number, a: number) => Math.sin(q * 0.21 + t * 0.14) * a + Math.sin(q * 0.47 - t * 0.21) * a * 0.5;
  const surface = (from: number, to: number, level: number, a: number): P2[] => range(25).map((i) => { const q = from + ((to - from) * i) / 24; return [q, level + ripple(q, a)]; });
  const pool = (from: number, to: number, level: number, foot: number, a: number) => poly([...surface(from, to, level, a), [to, foot], [from, foot]]);
  const bobbing = ripple(x + 50, 0.35);
  const rope = (from: number, to: number) => { const deck: P2 = [x + from, y - 7.8 + bobbing]; const hook: P2 = [to, y - 13]; const sag = 2 + 5 * Math.max(0, (from < 40 ? 1 : -1) * slack); return `M${deck[0].toFixed(2)} ${deck[1].toFixed(2)} Q${((deck[0] + hook[0]) / 2).toFixed(2)} ${(Math.max(deck[1], hook[1]) + sag).toFixed(2)} ${hook[0]} ${hook[1].toFixed(2)}`; };
  const duct = `M150 ${HIGH + 14} V179 H${OUTLETS[0]}`;
  const dash = t * 2.2;
  return (
    <g opacity={soft(t, 0, 14)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><Own.clipPath id="wl-wet"><path d={`M${A} ${HIGH} H${B} V${FLOOR} H${A} Z`} /></Own.clipPath></defs>
      <g>
        {[[36, 26, 0.86], [112, 34, 0.6], [128, 18, 0.72]].map(([q, r, k], i) => <path key={q} d="M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z" fill={PAPER} {...line} strokeWidth={2.4 / k} transform={`translate(${(q + 5 * Math.sin(t / 70 + i)).toFixed(2)} ${r}) scale(${k})`} />)}
        {/* low meadow behind the lower water, high one behind the upper water */}
        <path d={`M9 ${LOW} Q8 139 18 137 Q38 131 ${A + 4} 134 V${LOW + 6} H12 Z`} fill="#8FC4A0" {...line} strokeWidth="2.6" /><path d={`M${A + 2} ${TOP + 6} Q74 ${TOP - 9} 100 ${TOP - 6} Q134 ${TOP - 13} 160 ${TOP - 7} Q184 ${TOP - 7} 190 ${TOP + 5} Q193 ${TOP + 12} 188 ${HIGH + 6} H${A + 2} Z`} fill="#A4D0AE" {...line} strokeWidth="2.6" />
        {[[13, 137, 0.6], [58, 134, 0.8]].map(([q, r, k]) => <path key={q} d="M-9 0 C-14 -2 -13 -10 -7 -10 C-6 -16 5 -16 6 -10 C13 -10 13 -1 8 0 Z" fill="#5FA96B" {...line} strokeWidth={2 / k} transform={`translate(${q} ${r + 1}) scale(${k})`} />)}
        {[108.6, 115.4, 122].map((q, i) => <g key={q} {...line} strokeWidth="1.8"><path d={`M${q} ${TOP} V${TOP - 8}`} strokeWidth="2.6" /><path d={`M${q} ${TOP - 6} C${q - 5} ${TOP - 14} ${q - 3.6} ${TOP - 28 - i * 2} ${q + Math.sin(t / 26 + i) * 0.8} ${TOP - 33 - i * 2} C${q + 3.6} ${TOP - 28 - i * 2} ${q + 5} ${TOP - 14} ${q} ${TOP - 6} Z`} fill="#4FA069" /></g>)}
        <g {...line} strokeWidth="1.8" transform={`translate(168 ${TOP - 4}) scale(1.25)`}><path d="M-7 0 L-4 -24 H4 L7 0 Z" fill="#F1E4CE" /><path d="M-5 -24 Q0 -33 5 -24 Z" fill="#A5453A" /><path d="M-1.6 0 v-6 h3.4 v6" fill="#5C3A22" strokeWidth="1.2" /><path d="M-1.4 -13 h2.8 v3.6 h-2.8 Z" fill="#BFDCFB" strokeWidth="1" /><g transform={`translate(0 -25) rotate(${(t * 1.6).toFixed(2)})`}>{range(4).map((i) => <g key={i} transform={`rotate(${i * 90})`}><path d="M0 0 V-19" strokeWidth="1.8" /><path d="M0 -6 H4.4 V-18.6 H0 Z" fill={PAPER} strokeWidth="1.2" /><path d="M0 -10 H4.4 M0 -14 H4.4" strokeWidth="0.7" /></g>)}<circle r="1.6" fill={INK} /></g></g>
        {/* lock keeper's house with green shutters and geraniums */}
        <g {...line} strokeWidth="2.2" transform="translate(9 0)"><path d={`M58 ${TOP} V${TOP - 22} H92 V${TOP} Z`} fill="#FFF1D8" /><path d={`M54 ${TOP - 21} L64 ${TOP - 37} H86 L96 ${TOP - 21} Z`} fill="#C4513B" /><path d={`M80 ${TOP - 33} v-9 h5 v9`} fill="#8E4A35" strokeWidth="1.7" /><path d={`M72 ${TOP} V${TOP - 14} H79 V${TOP} Z`} fill="#8A552F" strokeWidth="1.7" />{[61, 82].map((q) => <g key={q} strokeWidth="1.3"><path d={`M${q} ${TOP - 15} h7 v7 h-7 Z`} fill="#BFDCFB" /><path d={`M${q + 3.5} ${TOP - 15} v7`} /><path d={`M${q - 2.8} ${TOP - 15.4} h2.6 v7.8 h-2.6 Z M${q + 7.2} ${TOP - 15.4} h2.6 v7.8 h-2.6 Z`} fill="#3E8B5C" />{range(3).map((i) => <circle key={i} cx={q + 1 + i * 2.4} cy={TOP - 7} r="1.3" fill="#E5484D" strokeWidth="0.7" />)}</g>)}<circle cx="75.4" cy={TOP - 28} r="3.4" fill={PAPER} strokeWidth="1.3" /><path d={`M75.4 ${TOP - 28} v-2.2 M75.4 ${TOP - 28} l1.6 1`} strokeWidth="0.9" /></g>
        {/* a duck on the meadow */}
        <g transform={`translate(${(33 + Math.sin(t / 34) * 2).toFixed(2)} ${(141 + Math.max(0, Math.sin(t / 9)) * 0.5).toFixed(2)}) scale(0.8)`} {...line} strokeWidth="1.2"><path d="M-6 -1 Q-5 -5 0 -4 Q2 -4 2.4 -6 Q2.2 -9 5 -9 Q7.6 -8.6 7 -6 Q6.4 -3.6 5 -2 Q2 2 -3 1.4 Q-6 1 -6 -1 Z" fill="#8A6A48" /><path d="M2.2 -6.4 Q2.2 -9 5 -9 Q7.6 -8.6 7 -6 Q5 -4.6 2.4 -5.4 Z" fill="#2F8A5A" /><path d="M7 -7.2 l3 0.8 l-3 0.8 Z" fill="#FFC53D" strokeWidth="0.8" /><circle cx="5" cy="-7.2" r="0.6" fill={INK} stroke="none" /></g>
        {/* board with the plan from above: the V points to the higher water */}
        <g {...line}><path d="M17 136 V106 M50 134 V106" strokeWidth="4.4" /><path d="M17 135 V106 M50 133 V106" stroke="#C98D55" strokeWidth="1.8" /></g>
        <g {...line} transform="translate(0.6 14)"><path d="M5.4 63 L33.5 50 L61.6 63 Z" fill="#C4513B" strokeWidth="2.4" /><rect x="6" y="62" width="55" height="31" rx="2.4" fill="#F4F7FC" strokeWidth="2.8" /><path d="M9 69 H58 V86 H9 Z" fill="#7DB4E8" strokeWidth="1.2" /><path d={`M${PLAN(B)} 69 H58 V86 H${PLAN(B)} Z`} fill="#3F86C6" stroke="none" />{metre > 0.05 && <path d={`M${PLAN(A)} 69 H${PLAN(B)} V86 H${PLAN(A)} Z`} fill="#3F86C6" stroke="none" opacity={metre / 5} />}<path d="M9 69 H58 M9 86 H58" stroke={STONE} strokeWidth="2.2" />
          <path d={`M${PLAN(x).toFixed(2)} 72.6 h10.4 q3.4 1.4 4.4 4.9 q-1 3.5 -4.4 4.9 h-10.4 Z`} fill="#2B3142" strokeWidth="1" />
          {[[A, lower], [B, upper]].map(([q, k], i) => { const a = (18 + 72 * k) * (Math.PI / 180); return <path key={i} d={`M${PLAN(q)} 69 l${(9 * Math.sin(a)).toFixed(2)} ${(9 * Math.cos(a)).toFixed(2)} M${PLAN(q)} 86 l${(9 * Math.sin(a)).toFixed(2)} ${(-9 * Math.cos(a)).toFixed(2)}`} strokeWidth="2.4" />; })}</g>
        {/* far wall of the chamber: dry on top, dark and wet where the water stood */}
        <path d={`M${A} ${TOP} H${B + 14} V${FLOOR + 1} H${A} Z`} fill={STONE} {...line} strokeWidth="2.4" /><path d={`M${A} ${TOP + 1} H${B + 14}`} stroke="#E8E0D0" strokeWidth="2.6" />
        <Own.g clipPath="url(#wl-wet)"><rect x={A} y={HIGH} width={B - A} height="70" fill="#5D6B52" /><path d={range(6).map((i) => `M${A + 3 + i * 11} ${HIGH} q1.6 ${5 + rnd(i, 1) * 6} 3 0`).join("")} fill={STONE} /></Own.g>
        <g stroke={INK} strokeWidth="0.8" opacity="0.32" fill="none">{range(9).map((r) => <path key={r} d={`M${A} ${TOP + 8 + r * 7.6} H${B + 14} ${range(6).map((c) => `M${A + 8 + c * 12.6 + (r % 2) * 6} ${TOP + 0.4 + r * 7.6} v7.6`).join(" ")}`} />)}</g>
        {/* drops that run down while the wall is wet */}
        {range(9).map((i) => { const k = (t * 0.03 + rnd(i, 2)) % 1; const q = HIGH + 2 + k * k * (y - HIGH - 2); return y - HIGH > 6 && t > VALVE ? <path key={i} d={`M${A + 5 + i * 7.2} ${q.toFixed(2)} v2`} stroke="#CFE6FA" strokeWidth="1.2" strokeLinecap="round" opacity={0.8 * puff(k, 0.2) * soft(y - HIGH, 6, 16)} /> : null; })}
        {/* ladder, floating bollards in their slots */}
        <path d={`M82 ${TOP + 1} V${FLOOR} M87.6 ${TOP + 1} V${FLOOR}`} {...line} strokeWidth="1.7" /><path d={range(18).map((i) => `M82 ${TOP + 4 + i * 4} h5.6`).join("")} {...line} strokeWidth="1.3" />
        {[94, 126].map((q) => <g key={q} {...line}><path d={`M${q - 2.6} ${TOP + 2} V${FLOOR} H${q + 2.6} V${TOP + 2} Z`} fill="#3B4038" strokeWidth="1.4" /><rect x={q - 2} y={y - 15.4} width="4" height="7" rx="1.4" fill="#FFC53D" strokeWidth="1.4" /></g>)}
        {/* upper pool behind the upper gate */}
        <path d={pool(B, 189, HIGH, HIGH + 19, 0.45)} fill={WATER} stroke={INK} strokeWidth="1.8" /><path d={pool(11, A, LOW, FLOOR + 1, 0.45)} fill={WATER} stroke={INK} strokeWidth="1.8" />
        {upper > 0.02 && upper < 1 && <path d={`M${B - 9 * upper} ${HIGH + 2} q-8 3 -14 1`} fill="none" stroke={PAPER} strokeWidth="2.2" strokeLinecap="round" opacity={upper * (1 - upper) * 4} />}
        {/* light for the barges that go up, on its pier; rod of the valve with its gear */}
        <path d={`M53 ${LOW - 14} h10 l1 ${FLOOR - LOW + 15} h-12 Z`} fill={STONE} {...line} strokeWidth="1.8" /><Signal x={58} y={LOW - 14} green={greenInAt(t)} />
        <g {...line}><path d={`M150 ${152 - valve * 9} V${TOP - 8 - valve * 9}`} strokeWidth="3.6" /><path d={`M150 ${152 - valve * 9} V${TOP - 8 - valve * 9}`} stroke="#C6CFDC" strokeWidth="1.4" /><path d={`M143 ${TOP + 2} V${TOP - 5} H146.4`} strokeWidth="2.6" fill="none" /><g transform={`translate(146.4 ${TOP - 5}) rotate(${(-valve * 9 * 14).toFixed(2)})`}><circle r="3.6" fill="#FFC53D" strokeWidth="1.6" /><path d="M-3.6 0 H3.6 M0 -3.6 V3.6" strokeWidth="1" /></g></g>
        {/* chamber water behind the barge, gates, barge, water in front of it */}
        <path d={pool(A + 1, B + 1, y, FLOOR, 0.45 + flow * 0.5)} fill="#3F86C6" />
        <Gate x={A} top={TOP + 5} foot={FLOOR} open={lower} wet={HIGH} /><Gate x={B} top={TOP + 1} foot={HIGH + 18} open={upper} wet={HIGH} />
        <Barge x={x} y={y + bobbing - push * 0.3} t={t} wash={leaving} />
        {held > 0 && <g opacity={held}><path d={rope(31.2, 94)} fill="none" {...line} strokeWidth="2.4" /><path d={rope(31.2, 94)} fill="none" stroke="#E8D5A8" strokeWidth="1" /><path d={rope(47.6, 126)} fill="none" {...line} strokeWidth="2.4" /><path d={rope(47.6, 126)} fill="none" stroke="#E8D5A8" strokeWidth="1" /></g>}
        <path d={pool(A + 1, B + 1, y, FLOOR, 0.45 + flow * 0.5)} fill={WATER} opacity="0.62" /><path d={pool(11, A, LOW, FLOOR + 1, 0.45)} fill={WATER} opacity="0.62" />{t > OUTGO[0] - 30 && <path d={pool(B, 189, HIGH, HIGH + 19, 0.45)} fill={WATER} opacity={0.62 * soft(t, OUTGO[0] - 30, OUTGO[0])} />}
        <path d={`M${surface(A + 5, B, y, 0.45 + flow * 0.5).map((q) => q.map((n) => n.toFixed(2)).join(" ")).join("L")}`} fill="none" stroke="#D9EFFF" strokeWidth="1.8" strokeLinecap="round" /><path d={`M${surface(12, A - 1, LOW, 0.45).map((q) => q.map((n) => n.toFixed(2)).join(" ")).join("L")}M${surface(B + 6, 188, HIGH, 0.45).map((q) => q.map((n) => n.toFixed(2)).join(" ")).join("L")}`} fill="none" stroke="#D9EFFF" strokeWidth="1.8" strokeLinecap="round" />
        {/* bow wave while it moves */}
        {v > 0.1 && t < IN[1] && <path d={`M${x + 51} ${LOW - 1} q3 ${-2 - v} 6 0 M${x + 46} ${LOW + 2} q6 2.6 12 0`} fill="none" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" opacity={soft(v, 0.1, 0.9)} />}
        {/* the closed lower gate leaks in thin fans, more with every metre */}
        {metre > 0.2 && range(5).map((i) => { const q = LOW - 4 - i * 7.4; return q > y + 2 ? <path key={i} d={`M${A} ${q} q${-3 - metre * 0.7} ${2 + rnd(i, 5) * 2} ${-4 - metre * 0.8 + Math.sin(t * 0.18 + i) * 0.5} ${LOW - q}`} fill="none" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" opacity={0.85 * soft(metre, 0.2, 1) * soft(q - y, 2, 9)} /> : null; })}
        {/* cut ground with the side channel */}
        <path d={EARTH_SHAPE} fill={EARTH} {...line} strokeWidth="4" /><path d={`M${A - 4} ${FLOOR + 1.6} H${B + 2.6} V${HIGH + 19.6} H184`} fill="none" stroke="#D3C8B6" strokeWidth="4" /><path d="M172 142 q6 -2 14 0 M166 158 q9 3 20 0 M168 172 q8 -2 16 1 M30 184 q12 2 26 0 M96 188 q16 -2 30 0" fill="none" stroke="#A98460" strokeWidth="2" strokeLinecap="round" />{range(150).map((i) => { const [q, r] = [16 + rnd(i, 7) * 168, 136 + rnd(i, 8) * 52]; return r > (q < B + 8 ? FLOOR + 6 : 136) && Math.abs(r - 179) > 8 && Math.abs(q - 150) > 9 ? <circle key={i} cx={q} cy={r} r={0.8 + rnd(i, 9) * 1.5} fill="#6B4E36" /> : null; })}
        <g fill="none" strokeLinejoin="round"><path d={duct} stroke={INK} strokeWidth="11" /><path d={duct} stroke="#3F86C6" strokeWidth="7.4" />{OUTLETS.map((q) => <path key={q} d={`M${q} 178 V${FLOOR - 1}`} stroke={INK} strokeWidth="7" />)}{OUTLETS.map((q) => <path key={q} d={`M${q} 179 V${FLOOR - 1.4}`} stroke="#3F86C6" strokeWidth="4" />)}{flow > 0.03 && <path d={duct} stroke="#CFE9FF" strokeWidth="2" strokeDasharray="7 9" strokeDashoffset={-dash} strokeLinecap="round" opacity={0.35 + 0.65 * flow} />}</g>
        {/* valve: a plate lifted by a toothed rack */}
        <path d={`M144 ${152 - valve * 9} h12 v6 h-12 Z`} fill="#E5484D" {...line} strokeWidth="1.9" />
        {/* the water boils over the outlets */}
        {flow > 0.03 && OUTLETS.flatMap((q, k) => range(5).map((i) => { const u = (t * 0.0203 + i / 5 + k * 0.13) % 1; const yy = FLOOR - 2 - u * (FLOOR - y - 3); return <circle key={`${k}${i}`} cx={q + Math.sin(u * 9 + i * 2 + k) * (1.6 + 4 * u)} cy={yy} r={0.9 + 1.3 * u} fill="#E3F4FF" stroke="#2F6CA8" strokeWidth="0.6" opacity={flow * 0.95 * puff(u, 0.15)} />; }))}
        {/* fish */}
        {[[172, HIGH + 12, 1], [34, LOW + 12, -1]].map(([q, r], i) => <g key={i} transform={`translate(${(q + Math.sin(t / 40 + i * 2) * 8).toFixed(2)} ${r}) scale(${Math.tanh(Math.cos(t / 40 + i * 2) * 5).toFixed(3)} 1)`} {...line} strokeWidth="1"><path d="M-4 0 Q0 -3 4 0 Q0 3 -4 0 Z M-4 0 l-3 -2 v4 Z" fill="#F0B04A" /><circle cx="2" cy="-0.4" r="0.5" fill={INK} stroke="none" /></g>)}
        <Signal x={127.4} y={TOP} green={greenOutAt(t)} />
        {t > SHUT[1] - 4 && t < SHUT[1] + 26 && <path d={`M${A - 4} ${TOP + 2} l-4 -3 M${A + 10} ${TOP + 2} l4 -3 M${A + 3} ${TOP - 6} v-4`} {...line} strokeWidth="1.8" opacity={puff((t - SHUT[1] + 4) / 30)} />}
        {t > EQUAL && t < EQUAL + 40 && (() => { const k = (t - EQUAL) / 40; return <path d={`M${B - 10 - k * 14} ${HIGH} h${20 + k * 28}`} stroke="#FFE14D" strokeWidth="2.2" strokeLinecap="round" opacity={puff(k)} />; })()}
      </g>
    </g>
  );
};
