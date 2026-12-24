import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { LOADS, type Load, beamAt, humAt, isLevel, loadAt, panAt } from "./scaleMotion";

/**
 * Beam scale of brass on a wooden box: salary on the left, costs on the right (rent, shopping, travel), until a little
 * savings jar brings the balance. Knife edges, stirrups and rings are drawn as they are built; the beam's swing and the
 * hanging pans come from scaleMotion.ts.
 */
const BRASS = "#E6B84E";
const BRASS_D = "#A97A20";
const BRASS_L = "#FBE3A2";
const WOOD = "#8A552F";
const WOOD_L = "#B97F48";
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const RAD = Math.PI / 180;
const [CX, CY, ARM, HANG] = [100, 38, 65, 72];

const Coin = ({ y }: { y: number }) => <g transform={`translate(0 ${y})`}><path d="M-5.6 -1.6 V0.6 A5.6 1.9 0 0 0 5.6 0.6 V-1.6 Z" fill={BRASS_D} {...line} strokeWidth="1.3" /><ellipse cy="-1.6" rx="5.6" ry="1.9" fill="#FFD768" {...line} strokeWidth="1.3" /></g>;
/** The things on the pans; their foot is at (0, 0). */
const Thing = ({ what }: { what: Load["what"] }) => {
  if (what === "salary") return <g {...line} strokeWidth="2.2"><path d="M-14 0 L-10.6 -12.6 H10.6 L14 0 Z" fill="#FFC53D" /><path d="M-10.6 -12.6 L-7.6 -16 H13.4 L10.6 -12.6 Z" fill="#FFE59A" /><path d="M10.6 -12.6 L13.4 -16 L17 -3.4 L14 0 Z" fill="#D8951A" /><path d="M3.4 -9.4 A4 4 0 1 0 3.4 -3 M-4.8 -7.4 H1.4 M-4.8 -5.2 H0.8" fill="none" strokeWidth="1.9" /></g>;
  if (what === "house") return <g {...line} strokeWidth="2"><path d="M-6.4 0 V-9 H6.4 V0 Z" fill="#FFF1D8" /><path d="M-9 -8.6 L0 -17.4 L9 -8.6 Z" fill="#C4513B" /><path d="M-2 0 V-5.4 H2 V0 Z" fill="#7A4A2A" strokeWidth="1.3" /><path d="M3.4 -15.4 V-19 H6 V-12.6" fill="#8E4A35" strokeWidth="1.4" /></g>;
  if (what === "bag") return <g {...line} strokeWidth="2"><path d="M-6.6 0 L-5.8 -11 H5.8 L6.6 0 Z" fill="#E9C791" /><path d="M-4.4 -11 C-5 -16.6 -1.6 -17 -1 -11 Z" fill="#6DB57E" strokeWidth="1.4" /><path d="M0.6 -11 V-17.4 q3 0.6 2.8 6.4 Z" fill="#F0B04A" strokeWidth="1.4" /><circle cx="4.4" cy="-12" r="2.2" fill="#E5484D" strokeWidth="1.3" /><path d="M-6.2 -7.4 H6.2" stroke="#B98A4E" strokeWidth="1.3" /></g>;
  if (what === "ticket") return <g {...line} strokeWidth="1.9"><path d="M-6 0 V-9.4 Q-6 -12.4 -3 -12.4 H3 Q6 -12.4 6 -9.4 V0 Z" fill="#E5484D" /><path d="M-4 -10 H4 V-5.6 H-4 Z" fill="#CFE6FA" strokeWidth="1.2" /><path d="M0 -10 V-5.6" strokeWidth="0.9" /><path d="M-6 -3.6 H6" stroke="#FFD0C8" strokeWidth="1.1" /><circle cx="-3.4" cy="-1.8" r="0.8" fill={PAPER} stroke="none" /><circle cx="3.4" cy="-1.8" r="0.8" fill={PAPER} stroke="none" /></g>;
  if (what === "coin") return <Coin y={0} />;
  return <g {...line} strokeWidth="2"><path d="M-6.6 -1.6 V-10 Q-6.6 -12.6 -4 -13 H4 Q6.6 -12.6 6.6 -10 V-1.6 Q6.6 0 5 0 H-5 Q-6.6 0 -6.6 -1.6 Z" fill="#CFE8F7" opacity="0.92" />{[[-3, -1.6], [2.6, -1.8], [-0.4, -4], [3, -5], [-3.2, -5.2]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="2.6" ry="1.3" fill="#FFD768" strokeWidth="0.9" />)}<path d="M-5.6 -13 H5.6 V-16 H-5.6 Z" fill="#2BAA6B" strokeWidth="1.8" /><path d="M-2 -14.6 H2" strokeWidth="1.4" /><path d="M-4.6 -3 V-9" stroke={PAPER} strokeWidth="1.3" /></g>;
};

export const ScaleObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const angle = beamAt(t);
  const hum = humAt(t);
  const a = angle * RAD;
  const end = (side: -1 | 1): P2 => [CX + side * ARM * Math.cos(a), CY + side * ARM * Math.sin(a)];
  const Side = ({ side }: { side: -1 | 1 }) => {
    const [x, y] = end(side);
    const swing = panAt(side < 0 ? 0 : 1, t);
    const coins = LOADS.filter((l) => l.what === "coin");
    return (
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-swing).toFixed(2)})`} {...line}>
        {/* stirrup over the knife edge, ring, hook, three chains */}
        <path d="M-4 1 V-4.6 Q0 -8 4 -4.6 V1" fill="none" strokeWidth="4.4" /><path d="M-4 1 V-4.6 Q0 -8 4 -4.6 V1" fill="none" stroke={BRASS} strokeWidth="1.8" /><path d="M-4.4 1 H4.4 L0 6 Z" fill={BRASS_D} strokeWidth="1.6" /><circle cy="8.6" r="2.7" fill="none" strokeWidth="1.8" />
        {[-1, 0, 1].map((k) => <path key={k} d={`M0 11 L${k * 23} ${HANG - 1 + (k ? 0 : 3)}`} fill="none" strokeWidth="2.6" strokeDasharray="0.1 3.5" />)}{[-1, 0, 1].map((k) => <path key={k} d={`M0 11 L${k * 23} ${HANG - 1 + (k ? 0 : 3)}`} fill="none" strokeWidth="0.9" />)}
        <ellipse cy={HANG} rx="26" ry="5.6" fill={BRASS_D} strokeWidth="2.6" /><ellipse cy={HANG + 0.8} rx="22" ry="3.8" fill="#C4932F" stroke="none" />
        {LOADS.filter((l) => l.side === side).map((l) => { const q = loadAt(l, t); if (!q) return null; const pile = l.what === "coin" ? coins.indexOf(l) * 3.1 : 0; const deep = l.what === "house" || l.what === "ticket" ? -0.6 : 1.8; return <g key={l.at} transform={`translate(${l.x} ${(HANG + deep - pile - q.high - q.hop).toFixed(2)}) rotate(${(q.high > 0 ? q.high * 0.35 * (l.x > 0 ? 1 : -1) : 0).toFixed(1)})`} opacity={q.high > 0 ? Math.min(1, (46 - q.high) / 8) : 1}><Thing what={l.what} /></g>; })}
        <path d={`M-26 ${HANG} Q-23 ${HANG + 12} -8 ${HANG + 13} H8 Q23 ${HANG + 12} 26 ${HANG} Q0 ${HANG + 11} -26 ${HANG} Z`} fill={BRASS} strokeWidth="2.6" /><path d={`M-20 ${HANG + 6.4} Q-14 ${HANG + 10} -5 ${HANG + 10.6}`} fill="none" stroke={BRASS_L} strokeWidth="1.9" />
      </g>
    );
  };
  const level = isLevel(t);
  const glow = Math.max(0, 1 - Math.abs(t - 404) / 13);
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(${hum.toFixed(2)} ${((1 - up) * 44).toFixed(2)})`}>
      {/* box with a drawer full of weights */}
      <path d="M34 160 H166 L172 166 V192 H28 V166 Z" fill={WOOD} {...o} strokeWidth={4.2} /><path d="M30 167 H170" stroke={INK} strokeWidth="2.2" /><path d="M36 163.6 H164" stroke={WOOD_L} strokeWidth="2" strokeLinecap="round" /><path d="M42 171 H158 V188 H42 Z" fill="#9C6538" {...line} strokeWidth="2.4" /><path d="M50 176 q12 -2 24 0 M118 183 q14 2 30 0 M52 184 q8 1.6 16 0" fill="none" stroke={WOOD} strokeWidth="1.2" /><circle cx="100" cy="179.6" r="3.4" fill={BRASS} {...line} strokeWidth="1.8" /><path d="M36 192 v3.4 h9 v-3.4 M155 192 v3.4 h9 v-3.4" fill={WOOD} {...line} strokeWidth="2.6" />
      {/* a row of brass weights, each a cube root of the one before */}
      {([[47, 9.4], [58.6, 7.6], [68.4, 6], [76.4, 4.6]] as P2[]).map(([x, w]) => <g key={x} {...line}><path d={`M${x - w / 2} 160 V${160 - w * 1.05} H${x + w / 2} V160 Z`} fill={BRASS} strokeWidth="1.7" /><path d={`M${x - w * 0.2} ${160 - w * 1.05} v${-w * 0.22} M${x + w * 0.2} ${160 - w * 1.05} v${-w * 0.22}`} strokeWidth="1.2" /><circle cx={x} cy={160 - w * 1.44} r={w * 0.27} fill={BRASS} strokeWidth="1.4" /><path d={`M${x - w * 0.26} ${160 - w * 0.86} V${160 - w * 0.3}`} stroke={BRASS_L} strokeWidth="1.2" /></g>)}
      {/* column, scale with eleven lines behind the pointer */}
      <g {...line}><path d="M86 160 Q88 153 95 151 H105 Q112 153 114 160 Z" fill={BRASS} strokeWidth="2.6" /><path d="M96.6 151 L97.6 52 H102.4 L103.4 151 Z" fill={BRASS} strokeWidth="2.6" /><path d="M98.6 148 L99.2 56" stroke={BRASS_L} strokeWidth="1.4" />{[70, 132].map((y) => <path key={y} d={`M95 ${y} h10 v4 h-10 Z`} fill={BRASS_D} strokeWidth="1.8" />)}<path d="M93 48 H107 L104 54 H96 Z" fill={BRASS_D} strokeWidth="2" /><path d={`M97 ${CY + 2} V48 H103 V${CY + 2}`} fill="#3B4038" strokeWidth="1.8" /></g>
      <path d="M81 116 Q100 122 119 116 V127 Q100 133 81 127 Z" fill="#FFF8E8" {...line} strokeWidth="2.2" />{range(11).map((i) => { const k = (i - 5) / 5; const y = 117 + 3.1 * (1 - k * k); return <path key={i} d={`M${100 + k * 15.6} ${y} v${i % 5 ? 3 : 5}`} stroke={i === 5 ? "#E5484D" : INK} strokeWidth={i === 5 ? 1.8 : 1} strokeLinecap="round" />; })}
      {glow > 0 && <path d={`M100 113 V130`} stroke="#3FD98A" strokeWidth={3 + 3 * glow} strokeLinecap="round" opacity={0.75 * glow} />}
      {/* pins that stop the beam */}
      {[-1, 1].map((k) => <g key={k} {...line}><path d={`M${CX + k * 3} 64 L${CX + k * 24} ${CY + 14}`} strokeWidth="3.4" /><path d={`M${CX + k * 3} 64 L${CX + k * 24} ${CY + 14}`} stroke={BRASS_D} strokeWidth="1.3" /><circle cx={CX + k * 24} cy={CY + 12} r="1.9" fill={INK} /></g>)}
      <Side side={-1} /><Side side={1} />
      {/* beam: open frame, knife edge, pointer; adjusting nut at its right end */}
      <g transform={`rotate(${angle.toFixed(3)} ${CX} ${CY})`} {...line}><path d={`M${CX - 2.2} ${CY} L${CX} ${CY + 84} L${CX + 2.2} ${CY} Z`} fill="#E5484D" strokeWidth="1.3" /><path d={`M${CX - ARM - 4} ${CY - 1.6} Q${CX - 34} ${CY - 4} ${CX - 8} ${CY - 6.4} H${CX + 8} Q${CX + 34} ${CY - 4} ${CX + ARM + 4} ${CY - 1.6} V${CY + 1.8} Q${CX + 34} ${CY + 4} ${CX + 8} ${CY + 5.4} H${CX - 8} Q${CX - 34} ${CY + 4} ${CX - ARM - 4} ${CY + 1.8} Z`} fill={BRASS} strokeWidth="2.6" />{[-1, 1].map((k) => <path key={k} d={`M${CX + k * 12} ${CY - 2.6} Q${CX + k * 34} ${CY - 1.9} ${CX + k * 54} ${CY - 0.4} Q${CX + k * 34} ${CY + 1.9} ${CX + k * 12} ${CY + 2.4} Z`} fill="#F3EDE4" strokeWidth="1.3" />)}<path d={`M${CX - 56} ${CY - 2.9} Q${CX - 30} ${CY - 4.6} ${CX - 10} ${CY - 5}`} fill="none" stroke={BRASS_L} strokeWidth="1.3" />
        <path d={`M${CX - 4.4} ${CY - 4} H${CX + 4.4} L${CX} ${CY + 5} Z`} fill="#C6CFDC" strokeWidth="1.7" />{[-1, 1].map((k) => <path key={k} d={`M${CX + k * ARM - 3} ${CY + 1.6} H${CX + k * ARM + 3} L${CX + k * ARM} ${CY - 4.4} Z`} fill="#C6CFDC" strokeWidth="1.3" />)}<path d={`M${CX + ARM + 4} ${CY} h7`} strokeWidth="2.2" /><path d={`M${CX + ARM + 6} ${CY - 3} h3.4 v6 h-3.4 Z`} fill={BRASS_D} strokeWidth="1.4" /><path d={`M${CX - 5} ${CY - 6} Q${CX} ${CY - 15} ${CX + 5} ${CY - 6} Z`} fill={BRASS} strokeWidth="2" /></g>
      {/* dust and lines where something lands */}
      {LOADS.map((l) => { const q = t - l.at; if (q < 0 || q > 9) return null; const [x, y] = end(l.side); const k = q / 9; return <path key={l.at} d={`M${x + l.x - l.w / 2 - 3 - k * 3} ${y + HANG - 2} l-4 -2.4 M${x + l.x + l.w / 2 + 3 + k * 3} ${y + HANG - 2} l4 -2.4`} {...line} strokeWidth="1.7" opacity={1 - k} />; })}
      {level && (() => { const k = back(t, 394, 408); return <g transform={`translate(100 13) scale(${k.toFixed(3)})`} {...line}><circle r="9.4" fill="#2BAA6B" strokeWidth="2.6" /><path d="M-4.4 0.4 L-1.2 3.6 L4.8 -3.4" fill="none" stroke={PAPER} strokeWidth="2.8" /></g>; })()}
    </g>
  );
};
