import { LOOP, SEATS, lightAt, nightAt, smoothAt, swingAt, wheelAt } from "./ferrisMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";

/**
 * Ferris wheel on a German fair, from golden evening into the night: two rims with lattice spokes, eighteen gondolas that
 * swing each in its own way (ferrisMotion.ts), rubber tyres that push the rim, lights that come on spoke by spoke, and
 * their glow on the wet cobbles. Nobody is in the picture; a forgotten balloon tears loose when the wheel brakes.
 */
const [L, T, W, H] = [8, 8, 184, 184];
const [CX, CY, R] = [98, 87, 64];
const GROUND = 170;
const STEEL = "#F2F5FB";
const COATS = [["#E5484D", "#A8232A"], ["#FFC53D", "#D08F12"], ["#1F6FEB", "#1550AE"]];
const RAD = Math.PI / 180;
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const at = (deg: number, r: number, x = 0, y = 0): P2 => [CX + x + Math.sin(deg * RAD) * r, CY + y - Math.cos(deg * RAD) * r];
const p = (q: P2) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };

/** One of the two rims with its spokes. */
const Rim = ({ turn, x, y, isBack, night }: { turn: number; x: number; y: number; isBack: boolean; night: number }) => {
  const paint = isBack ? "#A9B5CC" : STEEL;
  const dim = 1 - night * 0.55; // at night the lamps count, not the steel
  const spokes = range(SEATS).map((i) => { const a = turn + (i * 360) / SEATS; return `M${p(at(a - 1.6, 9, x, y))}L${p(at(a - 0.7, R - 6, x, y))}M${p(at(a + 1.6, 9, x, y))}L${p(at(a + 0.7, R - 6, x, y))}`; }).join("");
  const lace = range(SEATS).map((i) => { const a = turn + (i * 360) / SEATS; return range(6).map((k) => `M${p(at(a + (k % 2 ? 1.5 : -1.5) * (1 - k * 0.09), 14 + k * 7.6, x, y))}L${p(at(a + (k % 2 ? -1.4 : 1.4) * (1 - k * 0.09), 21.6 + k * 7.6, x, y))}`).join("") + `M${p(at(a, R - 6, x, y))}L${p(at(a + 10, R, x, y))}L${p(at(a + 20, R - 6, x, y))}`; }).join("");
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx={CX + x} cy={CY + y} r={R} stroke={INK} strokeWidth="4" /><circle cx={CX + x} cy={CY + y} r={R - 6} stroke={INK} strokeWidth="3" /><path d={spokes} stroke={INK} strokeWidth="1.9" /><path d={lace} stroke={INK} strokeWidth="1.5" />
      <circle cx={CX + x} cy={CY + y} r={R} stroke={paint} strokeWidth="1.8" /><circle cx={CX + x} cy={CY + y} r={R - 6} stroke={paint} strokeWidth="1.1" /><path d={spokes} stroke={paint} strokeWidth="0.7" opacity={dim} />
    </g>
  );
};

const Gondola = ({ x, y, swing, coat, lamp, t }: { x: number; y: number; swing: number; coat: string[]; lamp: number; t: number }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-swing).toFixed(2)})`} {...line} strokeWidth="1.7">
    {lamp > 0.05 && <path d="M-7 3 L-4 -4 H4 L7 3 Z" fill="#FFE9A8" stroke="none" opacity={0.75 * lamp} />}
    <path d="M0 -6 V4 M-6 4 L-4.4 -4 M6 4 L4.4 -4" fill="none" strokeWidth="1.5" />
    <path d="M-7.6 3.4 H7.6 C7.4 8.6 5 11 2.4 11 H-2.4 C-5 11 -7.4 8.6 -7.6 3.4 Z" fill={coat[0]} /><path d="M2.2 4 H7 C6.8 8.2 4.8 10.4 2.4 10.4 Z" fill={coat[1]} stroke="none" /><path d="M-7.6 3.4 H7.6" stroke={PAPER} strokeWidth="1.3" /><path d="M-7.9 3.2 H7.9" strokeWidth="1.2" />
    <path d="M-8 -4 Q-5.4 -9.4 0 -10.6 Q5.4 -9.4 8 -4 q-1.4 1.6 -2.7 0 q-1.4 1.6 -2.7 0 q-1.3 1.6 -2.6 0 q-1.3 1.6 -2.6 0 q-1.4 1.6 -2.7 0 q-1.4 1.6 -2.7 0 Z" fill={PAPER} /><path d="M-2.4 -4.2 Q-2 -8.4 0 -10.2 Q2 -8.4 2.4 -4.2 Z M-7.4 -4.4 Q-5.6 -8 -3 -9.4 Q-5 -7 -5.2 -4.3 Z M7.4 -4.4 Q5.6 -8 3 -9.4 Q5 -7 5.2 -4.3 Z" fill={coat[0]} stroke="none" /><circle cy="-11" r="1" fill="#FFE08A" strokeWidth="0.9" />
    <circle r="1.5" fill="#C6CFDC" strokeWidth="1.1" transform={`rotate(${swing + t})`} />
  </g>
);

export const FerrisObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const turn = wheelAt(s);
  const night = nightAt(s);
  const wind = Math.sin((s / LOOP) * Math.PI * 14);
  const seats = range(SEATS).map((i) => { const a = turn + (i * 360) / SEATS; const [x, y] = at(a, R, 2, -1); return { i, a, x, y, swing: swingAt(i, s) }; });
  // lights in four steps of brightness, one path per colour and step
  const lamps: Record<string, string> = {};
  const glow = { a: "" };
  range(SEATS).forEach((i) => { const a = turn + (i * 360) / SEATS; range(7).forEach((k) => { const q = (k + 1) / 7; const v = lightAt(i, q, s); const step = Math.round(v * 4); if (!step) return; const [x, y] = at(a, 10 + q * (R - 12)); const tone = k === 6 ? "w" : ["y", "r", "b"][(i + (k >> 1)) % 3]; const key = `${tone}${step}`; const spot = `M${x.toFixed(1)} ${y.toFixed(1)}h0`; lamps[key] = (lamps[key] ?? "") + spot; if (step > 2) glow.a += spot; }); range(3).forEach((k) => { const v = lightAt(i, 1, s - 6 - k * 2); const step = Math.round(v * 4); if (step) { const [x, y] = at(a + 5 + k * 5, R); lamps[`w${step}`] = (lamps[`w${step}`] ?? "") + `M${x.toFixed(1)} ${y.toFixed(1)}h0`; } }); });
  const TONE: Record<string, string> = { w: "#FFF6D8", y: "#FFD24A", r: "#FF6B66", b: "#7DB4FF" };
  const lit = smoothAt(s, 70, 150) * (1 - smoothAt(s, 392, 414));
  const loose = s - 252; // the balloon
  const holder = seats[s < 330 ? 4 : 1];
  const balloon = (x: number, y: number, lean: number, k: number) => <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${lean.toFixed(1)}) scale(${k.toFixed(3)})`} {...line}><path d="M0 0 Q2 -6 0 -12" fill="none" strokeWidth="1.1" /><path d="M0 -12 C-7 -15 -7.4 -26 0 -27 C7.4 -26 7 -15 0 -12 Z" fill="#E5484D" strokeWidth="1.9" /><path d="M-3.4 -21.6 q0.6 -3 3 -3.4" fill="none" stroke={PAPER} strokeWidth="1.5" /><path d="M-1.4 -11 L0 -12.6 L1.4 -11 Z" fill="#A8232A" strokeWidth="1.1" /></g>;
  const stall = (x: number, a: string, isLeft: boolean) => <g transform={`translate(${x} ${GROUND})`} {...line} strokeWidth="1.9"><path d="M2 2 V-13 H28 V2 Z" fill="#8A552F" /><path d="M5 -4 V-12 H25 V-4 Z" fill={lit > 0.4 ? "#FFE08A" : "#53361F"} /><path d="M3 -4 H27 V2 H3 Z" fill="#BB8049" /><path d="M-1 -12 L3 -22 H27 L31 -12 Z" fill={PAPER} />{range(3).map((i) => <path key={i} d={`M${3.6 + i * 9.4} -12.4 L${6.6 + i * 7.6} -21.4 h4 L${9 + i * 9.4} -12.4 Z`} fill={a} stroke="none" />)}<path d={range(6).map((i) => `M${-1 + i * 5.33} -12 a2.66 2.6 0 0 0 5.33 0`).join("")} fill={a} strokeWidth="1.4" />{isLeft ? <path d="M9 -5 v-3 a2 2 0 0 1 4 0 v3 M17 -5 v-4 h4 v4" fill="#E8B777" strokeWidth="1.2" /> : <path d="M9 -5 a3 2.4 0 0 1 6 0 Z M18 -5 l2 -5 l2 5 Z" fill="#FFC53D" strokeWidth="1.2" />}</g>;
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs>
        <linearGradient id="ferris-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8DB7EE" /><stop offset="0.55" stopColor="#FBD9B4" /><stop offset="1" stopColor="#FFB06A" /></linearGradient><linearGradient id="ferris-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#15204A" /><stop offset="0.7" stopColor="#33427F" /><stop offset="1" stopColor="#6A5A93" /></linearGradient>
        <linearGradient id="ferris-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1B2450" stopOpacity="0" /><stop offset="0.5" stopColor="#1B2450" /><stop offset="1" stopColor="#1B2450" /></linearGradient>
        <clipPath id="ferris-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath>
      </defs>
      <g clipPath="url(#ferris-frame)">
        <rect x={L} y={T} width={W} height={H} fill="url(#ferris-day)" /><rect x={L} y={T} width={W} height={H} fill="url(#ferris-night)" opacity={night} />
        {night > 0.3 && range(24).map((i) => <circle key={i} cx={12 + rnd(i, 1) * 176} cy={12 + rnd(i, 2) * 96} r={0.5 + rnd(i, 3) * 0.7} fill={PAPER} opacity={Math.max(0, Math.min(1, (night - 0.45 - rnd(i, 4) * 0.35) * 4)) * 0.9} />)}
        <g opacity={night}><circle cx="162" cy={52 - night * 16} r="12" fill="#FFF3CF" /><circle cx="158" cy={49 - night * 16} r="2.4" fill="#EBDDB0" /><circle cx="165" cy={56 - night * 16} r="1.7" fill="#EBDDB0" /></g>
        {[[36, 30, 1], [150, 24, 0.8], [96, 16, 0.6]].map(([x, y, k], i) => <path key={x} d="M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z" fill={PAPER} opacity={0.75 - night * 0.62} transform={`translate(${x + Math.sin((s / LOOP) * Math.PI * 2 + i) * 6} ${y}) scale(${k})`} />)}
        {/* far town and trees */}
        <path d={`M${L} ${GROUND} V152 H24 L28 126 L32 152 H40 V158 H56 V150 L62 144 L68 150 V158 H132 V148 L139 141 L146 148 V156 H164 V150 L170 144 L176 150 V158 H${L + W} V${GROUND} Z`} fill="#8F8FB5" /><path d={`M${L} ${GROUND + 2} V162 ${range(12).map((i) => `q8 ${-9 - (i % 3) * 3} 16 0`).join(" ")} V${GROUND + 2} Z`} fill="#4E7A5C" stroke={INK} strokeWidth="1.8" />
        <rect x={L} y="118" width={W} height="54" fill="url(#ferris-haze)" opacity={0.6 * night} />
        {/* cobbles, wet: the lights stand in them upside down */}
        <rect x={L} y={GROUND} width={W} height="30" fill="#8B8FA3" /><rect x={L} y={GROUND} width={W} height="30" fill="#1B2450" opacity={0.55 * night} /><path d={`M${L} ${GROUND} H${L + W}`} stroke={INK} strokeWidth="2.4" />
        <g stroke={INK} strokeWidth="0.9" opacity="0.35" fill="none">{range(4).map((r) => <path key={r} d={range(24).map((i) => `M${L + ((i * 8 + (r % 2) * 4) % W)} ${GROUND + 5 + r * 5} q3.4 -2.6 6.8 0`).join("")} />)}</g>
        {lit > 0.02 && <g strokeLinecap="round" opacity={0.6 * lit}>{range(17).map((i) => <path key={i} d={`M${28 + i * 8.8} ${GROUND + 4 + (i % 3) * 2} v${6 + ((i * 5) % 7)}`} stroke={[TONE.y, TONE.r, TONE.b, TONE.w][i % 4]} strokeWidth="2.4" opacity={0.45 + 0.4 * Math.sin(s / 11 + i * 2)} />)}</g>}
        {/* rear legs and rim */}
        <g fill="none" strokeLinecap="round"><path d={`M${CX + 5} ${CY - 2} L70 ${GROUND} M${CX + 5} ${CY - 2} L136 ${GROUND}`} stroke={INK} strokeWidth="5.4" /><path d={`M${CX + 5} ${CY - 2} L70 ${GROUND} M${CX + 5} ${CY - 2} L136 ${GROUND}`} stroke="#A9B5CC" strokeWidth="2.4" /></g>
        <Rim turn={turn} x={5} y={-2} isBack night={night} />
        <Rim turn={turn} x={0} y={0} isBack={false} night={night} />
        {/* lights */}
        <path d={glow.a} stroke="#FFE9A8" strokeWidth="8" strokeLinecap="round" opacity={0.24 * night} />
        {Object.entries(lamps).map(([key, d]) => <path key={key} d={d} stroke={TONE[key[0]]} strokeWidth={2.2 + night * 0.9} strokeLinecap="round" opacity={0.25 + 0.1875 * Number(key[1])} />)}
        {seats.map((g) => <Gondola key={g.i} x={g.x} y={g.y} swing={g.swing} coat={COATS[g.i % 3]} lamp={lit} t={0} />)}
        {/* front legs, hub */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={`M${CX} ${CY} L62 ${GROUND + 2} M${CX} ${CY} L134 ${GROUND + 2} M79 ${CY + 45} H117 M70.6 ${CY + 65} L117 ${CY + 45} M125.4 ${CY + 65} L79 ${CY + 45}`} stroke={INK} strokeWidth="5.8" /><path d={`M${CX} ${CY} L62 ${GROUND + 2} M${CX} ${CY} L134 ${GROUND + 2} M79 ${CY + 45} H117 M70.6 ${CY + 65} L117 ${CY + 45} M125.4 ${CY + 65} L79 ${CY + 45}`} stroke={STEEL} strokeWidth="2.6" /></g>
        <circle cx={CX} cy={CY} r="9.6" fill="#FFC53D" {...line} strokeWidth="2.8" /><g transform={`rotate(${turn.toFixed(2)} ${CX} ${CY})`}>{range(6).map((i) => <circle key={i} cx={CX + Math.cos((i * Math.PI) / 3) * 6} cy={CY + Math.sin((i * Math.PI) / 3) * 6} r="1.1" fill={INK} />)}<path d={`M${CX} ${CY - 3.6} L${CX + 1.1} ${CY - 1.1} L${CX + 3.6} ${CY} L${CX + 1.1} ${CY + 1.1} L${CX} ${CY + 3.6} L${CX - 1.1} ${CY + 1.1} L${CX - 3.6} ${CY} L${CX - 1.1} ${CY - 1.1} Z`} fill={PAPER} stroke={INK} strokeWidth="0.9" /></g>
        {/* platform with the tyres that push the rim: they turn the other way */}
        <g {...line} strokeWidth="1.7">{[82, 91.5, 104.5, 114].map((x) => { const y = CY + Math.sqrt((R + 4.6) ** 2 - (x - CX) ** 2); return <g key={x} transform={`translate(${x} ${y.toFixed(2)}) rotate(${(-turn * (R / 3.4)).toFixed(1)})`}><circle r="3.4" fill="#2B2F3A" /><circle r="1.5" fill="#C6CFDC" strokeWidth="0.9" /><path d="M0 -3.4 V-1.6 M0 3.4 V1.6" stroke="#8E99AB" strokeWidth="0.9" /></g>; })}</g>
        <path d={`M56 ${GROUND - 9} H142 L148 ${GROUND + 3} H50 Z`} fill="#BB8049" {...line} strokeWidth="2.4" /><path d={`M54 ${GROUND - 5} H144 M52 ${GROUND - 1} H146`} stroke="#8A552F" strokeWidth="1.2" /><path d={`M88 ${GROUND - 9} H110 L113 ${GROUND + 3} H85 Z`} fill="#E5484D" {...line} strokeWidth="1.9" /><path d={`M87 ${GROUND - 5} H111 M86 ${GROUND - 1} H112`} stroke="#A8232A" strokeWidth="1.2" />
        {stall(14, "#1F6FEB", true)}{stall(156, "#E5484D", false)}
        {/* ticket booth with its signal lamp */}
        <g {...line} strokeWidth="1.8"><path d={`M47 ${GROUND + 2} V${GROUND - 20} H58 V${GROUND + 2} Z`} fill="#FFC53D" /><path d={`M45 ${GROUND - 20} L52.5 ${GROUND - 27} L60 ${GROUND - 20} Z`} fill="#E5484D" /><path d={`M49.4 ${GROUND - 16} H55.6 V${GROUND - 9} H49.4 Z`} fill={lit > 0.4 ? "#FFF0BC" : "#BFDCFB"} /><circle cx="52.5" cy={GROUND - 29} r="2" fill={s > 14 && s < 238 ? "#2BAA6B" : "#E5484D"} strokeWidth="1.2" /></g>
        {/* string of bulbs with little flags */}
        {(() => { const sag = 7 + wind * 0.7; const d = `M${L} 142 Q30 ${152 + sag * 0.4} 50 ${GROUND - 28} M146 ${GROUND - 20} Q170 ${150 + sag * 0.4} ${L + W} 140`; const spots = [0.15, 0.4, 0.65, 0.88].flatMap((q): P2[] => { const f = (a: number, b: number, c: number) => a * (1 - q) ** 2 + 2 * b * q * (1 - q) + c * q * q; return [[f(L, 30, 50), f(142, 152 + sag * 0.4, GROUND - 28)], [f(146, 170, L + W), f(GROUND - 20, 150 + sag * 0.4, 140)]]; }); return <g><path d={d} fill="none" stroke={INK} strokeWidth="1.3" />{spots.map(([x, y], i) => <g key={i}>{lit > 0.05 && <circle cx={x} cy={y + 2} r="5" fill="#FFE9A8" opacity={0.3 * lit} />}<circle cx={x} cy={y + 2} r="1.8" fill={lit > 0.3 ? "#FFE08A" : PAPER} stroke={INK} strokeWidth="1" /></g>)}</g>; })()}
        {/* forgotten balloon: it hangs on a gondola, tears loose at the brake and sails away */}
        {(loose < 0 || s > 396) && balloon(holder.x + 5, holder.y - 4, wind * 4 - holder.swing * 0.5, loose < 0 ? 1 : smoothAt(s, 396, 416))}
        {loose >= 0 && loose < 96 && (() => { const q = loose; const [x, y] = [seats[4].x + 5 + q * 0.12 + 5 * Math.sin(q * 0.09), seats[4].y - 4 - 0.35 * q - 0.012 * q * q]; return balloon(x, y, 9 * Math.cos(q * 0.09), 1); })()}
        {loose > 0 && loose < 12 && <g {...line} strokeWidth="1.5" opacity={1 - loose / 12}><path d={`M${holder.x + 1} ${holder.y - 9 - loose * 0.3} l-3 -3 M${holder.x + 9} ${holder.y - 9 - loose * 0.3} l3 -3`} /></g>}
      </g>
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
    </g>
  );
};
