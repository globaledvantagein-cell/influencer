import { DRIPS, GUST, LAPSE, LOOP, SNUFF, capAt, draughtAt, dripAt, edgeAt, emberAt, flameAt, flamePoint, matchAt, mattAt, part, poolAt, runAt, smokeAt } from "./candleMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";

/**
 * A candle in a dark room. The flame has its real zones: a blue cup at the foot, a dark brownish space round the wick, the
 * bright yellow body, a thin veil. The wax glows from inside only near the top. It is lit by a match on an arm, burns down
 * in a time lapse, is blown out by the window, catches again through its own smoke and is put out by a cap. The light
 * of the room follows slowly and never flickers. Shapes and times: candleMotion.ts.
 */
const [L, T, W, H] = [8, 8, 184, 184];
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const [CX, FOOT, HALF] = [92, 164, 21];
const WAX = "#F6EBD3";
const WAX_D = "#D9C49C";
const BRASS = "#E2B04A";
const BRASS_D = "#A67820";
const LONG = 60;

/** Flame outline, `k` = share of the full width, from the share `a` to `b` of the height. */
const flameShape = (x: number, y: number, t: number, long: number, k: number, a = 0, b = 1) => { const p = range(23).map((i) => { const s = a + ((b - a) * i) / 22; const q = flamePoint(s, t, long); return { x: x + q.x, y: y - s * long, half: q.half * k * (a > 0 || b < 1 ? Math.sin((i / 22) * Math.PI) ** 0.4 : 1) }; }); return poly([...p.map((q): P2 => [q.x - q.half, q.y]), ...p.map((q): P2 => [q.x + q.half, q.y]).reverse()]); };
const Flame = ({ x, y, t, long }: { x: number; y: number; t: number; long: number }) => (
  <g strokeLinejoin="round">
    <path d={flameShape(x, y + 1, t, long * 1.06, 1.3)} fill="#8C95FF" opacity="0.16" /><path d={flameShape(x, y, t, long, 1)} fill="#FF9A2E" /><path d={flameShape(x, y, t, long * 0.94, 0.8)} fill="#FFC94A" /><path d={flameShape(x, y - long * 0.12, t, long * 0.74, 0.62)} fill="#FFF0AE" />
    <path d={flameShape(x, y - long * 0.02, t, long * 0.42, 0.72)} fill="#A8541B" opacity="0.42" /><path d={flameShape(x, y + 0.6, t, long, 1.02, 0, 0.17)} fill="#5C8BFF" opacity="0.72" />
  </g>
);

export const CandleObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const edge = FOOT - edgeAt(s);
  const burn = flameAt(s);
  // the room answers slowly: mean of the last frames, so nothing flickers
  const light = range(9).reduce((v, i) => v + Math.min(1, flameAt(Math.max(0, s - i))), 0) / 9;
  const pool = poolAt(s);
  const wind = draughtAt(s);
  const age = part(s, LAPSE[0], LAPSE[1]) * (1 - part(s, SNUFF + 8, LOOP - 4));
  const bendTo = 2 + 5.4 * age;
  const wick: P2[] = range(9).map((i) => { const k = i / 8; return [CX + bendTo * k * k, edge + 1.4 - 10 * k + 2.4 * age * k * k]; });
  const tip = wick[8];
  const ember = emberAt(s);
  const long = LONG * burn;
  const base = edge - 1.6;
  const smokeAge = s < 380 ? s - GUST - 5 : s - SNUFF - 1;
  const smoky = s < 335 ? 1 : s > SNUFF ? 0.7 * (1 - part(s, SNUFF + 18, LOOP - 2)) : 0;
  const match = matchAt(s);
  const isSecond = s > 200;
  const matchEnd: P2 = isSecond ? [CX + 5 + (1 - match) * 112, edge - 50] : [CX + 6 + (1 - match) * 112, edge - 11];
  const matchFire = isSecond ? 1 : 1 - part(s, 46, 58);
  const cap = capAt(s);
  const capY = edge - 2 - (1 - cap) * 108;
  const run = runAt(s);
  const sash = part(s, GUST - 6, GUST + 2) - part(s, GUST + 34, GUST + 58);
  const blow = 9 * wind * Math.sin(s * 0.42) + 13 * wind;
  const lapse = part(s, LAPSE[0], LAPSE[0] + 10) - part(s, LAPSE[1] - 8, LAPSE[1]);
  const moon = 6 * part(s, LAPSE[0], LAPSE[1]) * (1 - part(s, SNUFF, LOOP));
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs>
        <linearGradient id="candle-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1D2650" /><stop offset="1" stopColor="#2B3063" /></linearGradient>
        <radialGradient id="candle-glow" gradientUnits="userSpaceOnUse" cx={CX} cy={edge - 26} r="118"><stop offset="0" stopColor="#FFC569" stopOpacity="0.95" /><stop offset="0.35" stopColor="#D9772E" stopOpacity="0.62" /><stop offset="0.75" stopColor="#8A3F3A" stopOpacity="0.28" /><stop offset="1" stopColor="#5A2F4A" stopOpacity="0" /></radialGradient>
        <linearGradient id="candle-wax" gradientUnits="userSpaceOnUse" x1="0" y1={edge} x2="0" y2={edge + 34}><stop offset="0" stopColor="#FFB765" /><stop offset="0.45" stopColor="#FFD79C" stopOpacity="0.75" /><stop offset="1" stopColor="#FFE9C4" stopOpacity="0" /></linearGradient>
        <linearGradient id="candle-smoke" gradientUnits="userSpaceOnUse" x1="0" y1={edge - 104} x2="0" y2={edge - 8}><stop offset="0" stopColor="#E9EEF7" stopOpacity="0" /><stop offset="0.45" stopColor="#E9EEF7" stopOpacity="0.42" /><stop offset="1" stopColor="#F4F7FC" stopOpacity="0.85" /></linearGradient>
        <clipPath id="candle-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath><clipPath id="candle-body"><path d={`M${CX - HALF} ${edge} H${CX + HALF} V${FOOT + 2} H${CX - HALF} Z`} /></clipPath>
      </defs>
      <g clipPath="url(#candle-frame)">
        <rect x={L} y={T} width={W} height={H} fill="url(#candle-room)" />
        {/* window with the moon, sash, curtain */}
        <g {...line}><path d="M143 22 H187 V88 H143 Z" fill="#33508F" strokeWidth="3.4" /><circle cx={171 - moon} cy={44 - moon * 0.5} r="8.6" fill="#FFF6DA" strokeWidth="0" /><circle cx={174.6 - moon} cy={42 - moon * 0.5} r="7.4" fill="#33508F" strokeWidth="0" />{[[150, 32], [156, 52], [179, 70], [163, 74]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="0.9" fill={PAPER} strokeWidth="0" />)}<path d="M143 82 Q155 74 166 80 T187 77 V88 H143 Z" fill="#1E2F5E" strokeWidth="1.4" />
          <g transform={`translate(143 0) scale(${(1 - 0.62 * sash).toFixed(3)} 1) translate(-143 0) skewY(${(sash * 7).toFixed(2)})`}><path d="M146 25 H184 V85 H146 Z M165 25 V85 M146 55 H184" fill="none" strokeWidth="5" /><path d="M146 25 H184 V85 H146 Z M165 25 V85 M146 55 H184" fill="none" stroke="#C9D3E8" strokeWidth="2" /></g>
          <path d="M139 88 H191 V94 H139 Z" fill="#C9D3E8" strokeWidth="2.6" /><path d="M136 18 H192" strokeWidth="4.4" /><path d={`M138 19 Q152 21 157 19 Q${154 - blow * 0.5} 46 ${150 - blow} 66 Q${148 - blow * 1.3} 80 ${149 - blow * 1.7} ${98 - Math.abs(blow) * 0.5} L${134 - blow * 1.7} ${97 - Math.abs(blow) * 0.5} Q${137 - blow} 60 138 19 Z`} fill="#7C4E8C" strokeWidth="2.4" /><path d={`M144 20 Q${145 - blow * 0.6} 56 ${139 - blow * 1.6} ${95 - Math.abs(blow) * 0.5} M151 20 Q${150 - blow * 0.6} 56 ${144.6 - blow * 1.6} ${95 - Math.abs(blow) * 0.5}`} fill="none" stroke="#A67BB5" strokeWidth="1.4" /></g>
        {/* picture on the wall, table */}
        <g {...line} strokeWidth="2.4"><path d="M20 34 H56 V62 H20 Z" fill="#6E4A2E" /><path d="M24 38 H52 V58 H24 Z" fill="#5C7A94" strokeWidth="1.4" /><path d="M24 58 L33 46 L39 52 L45 43 L52 58 Z" fill="#33485E" strokeWidth="1.2" /></g>
        <path d={`M0 ${FOOT + 4} H200 V200 H0 Z`} fill="#5C3B27" {...line} strokeWidth="2.8" /><path d={`M0 ${FOOT + 12} H200 M0 ${FOOT + 20} H200`} stroke="#452A1A" strokeWidth="1.3" />
        <rect x={L} y={T} width={W} height={H} fill="url(#candle-glow)" opacity={(0.9 * light).toFixed(3)} />
        {lapse > 0.02 && <g opacity={lapse} {...line}><circle cx="38" cy="92" r="13" fill="#F4F7FC" strokeWidth="2.6" /><path d={`M38 92 V83`} strokeWidth="2.4" transform={`rotate(${(s - LAPSE[0]) * 2.05} 38 92)`} /><path d="M38 92 V86" strokeWidth="2.8" transform={`rotate(${120 + (s - LAPSE[0]) * 0.17} 38 92)`} /><circle cx="38" cy="92" r="1.5" fill={INK} />{range(12).map((i) => <path key={i} d="M38 81.4 v1.6" strokeWidth="1.1" transform={`rotate(${i * 30} 38 92)`} />)}</g>}
        {/* holder */}
        <ellipse cx={CX + 2} cy={FOOT + 12} rx="50" ry="7" fill="#1D120A" opacity="0.4" />
        <g {...line}><path d={`M${CX + 40} ${FOOT + 4} c14 -12 25 0 15 9 c-6 5 -14 2 -17 -3`} fill="none" strokeWidth="7" /><path d={`M${CX + 40} ${FOOT + 4} c14 -12 25 0 15 9 c-6 5 -14 2 -17 -3`} fill="none" stroke={BRASS} strokeWidth="3" /><path d={`M${CX - 45} ${FOOT + 1} Q${CX} ${FOOT + 7} ${CX + 45} ${FOOT + 1} Q${CX + 41} ${FOOT + 14} ${CX + 24} ${FOOT + 15} H${CX - 24} Q${CX - 41} ${FOOT + 14} ${CX - 45} ${FOOT + 1} Z`} fill={BRASS} strokeWidth="2.8" /><ellipse cx={CX} cy={FOOT + 1} rx="45" ry="6.4" fill={BRASS_D} strokeWidth="2.6" /><path d={`M${CX - 36} ${FOOT + 8} Q${CX - 30} ${FOOT + 11.6} ${CX - 14} ${FOOT + 12}`} fill="none" stroke="#FBE3A2" strokeWidth="2" /></g>
        {/* candle */}
        <g {...line}><path d={`M${CX - HALF} ${edge} V${FOOT} Q${CX} ${FOOT + 5} ${CX + HALF} ${FOOT} V${edge} Z`} fill={WAX} strokeWidth="3" /><g clipPath="url(#candle-body)"><path d={`M${CX + 9} ${edge} H${CX + HALF} V${FOOT + 4} H${CX + 5} Z`} fill={WAX_D} stroke="none" opacity="0.8" /><rect x={CX - HALF} y={edge} width={HALF * 2} height="36" fill="url(#candle-wax)" stroke="none" opacity={light} /></g></g>
        {/* wax that ran down: quick, then slow, then matt */}
        {DRIPS.map((d, i) => { const k = dripAt(i, s); if (k <= 0.01) return null; const far = d.far * k; const [x, y0] = [CX + d.x, edge + 1]; const y1 = Math.min(FOOT - 1, y0 + far); const matt = mattAt(i, s); const w = d.w / 2; const head = 1 + 0.55 * k; return <g key={i} {...line}><path d={`M${x - w - 1.6} ${y0 - 1.4} Q${x - w} ${y0 + 4} ${x - w * 0.8} ${(y0 + y1) / 2} Q${x - w * head} ${y1 - 4} ${x - w * head * 0.92} ${y1 - 1} A${w * head * 0.94} ${w * head * 0.94} 0 0 0 ${x + w * head * 0.92} ${y1 - 1} Q${x + w * head} ${y1 - 4} ${x + w * 0.8} ${(y0 + y1) / 2} Q${x + w} ${y0 + 4} ${x + w + 1.6} ${y0 - 1.4} Z`} fill={matt > 0.5 ? "#FBF3DF" : "#FFE2AE"} strokeWidth="1.8" /><path d={`M${x - w * 0.4} ${y0 + 5} V${Math.max(y0 + 6, y1 - 5)}`} stroke={PAPER} strokeWidth={1.7 - matt * 0.7} opacity={1 - matt * 0.55} /></g>; })}
        {range(4).map((i) => <path key={i} d={`M${CX - 24 + i * 14} ${FOOT + 1.6} q2 -5 6 -4.4 q5 0.4 5 5 Z`} fill="#FBF3DF" {...line} strokeWidth="1.7" />)}
        {/* bowl on top: soft rim, clear pool with the flame upside down in it, wick */}
        <ellipse cx={CX} cy={edge} rx={HALF} ry="5.4" fill="#FFF6E2" {...line} strokeWidth="2.6" /><ellipse cx={CX} cy={edge + 0.4} rx={Math.max(2.4, 18.2 * pool)} ry={Math.max(0.8, 4 * pool)} fill="#EBC07A" stroke="#C48A3C" strokeWidth="1" />{pool > 0.4 && <path d={`M${CX - 12 * pool} ${edge - 0.8} q5 -2.2 10 -2.2`} fill="none" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" />}{burn > 0.3 && <ellipse cx={CX + 1} cy={edge + 2} rx="3" ry="1.9" fill="#FFF3C0" opacity="0.9" />}
        <path d={poly(wick, true)} fill="none" {...line} strokeWidth="3.2" />
        {/* smoke: a smooth thread that begins to swing and curls */}
        {smoky > 0 && smokeAge > 0 && [1, -1].map((side) => {
          const points = range(48).flatMap((i) => { const h = i * 2.1; const q = smokeAt(h, smokeAge, s); if (!q || (side < 0 && h < 26)) return []; const away = wind * 16 * (h / 60); const grow = side < 0 ? Math.min(1, (h - 26) / 16) : 1; return [{ x: tip[0] + q.x * side * (side < 0 ? 0.7 : 1) + away, y: tip[1] - h, half: q.half * grow * (h > smokeAge * 4.4 - 9 ? 0.6 : 1) }]; });
          return points.length > 2 && <path key={side} d={poly([...points.map((q): P2 => [q.x - q.half, q.y]), ...points.map((q): P2 => [q.x + q.half, q.y]).reverse()])} fill="url(#candle-smoke)" opacity={(smoky * Math.min(1, (92 - smokeAge) / 26) * (side < 0 ? 0.6 : 1)).toFixed(3)} strokeLinejoin="round" />;
        })}
        {burn > 0.03 && <Flame x={CX + 1} y={base} t={s} long={long} />}
        <path d={poly(wick, true)} fill="none" stroke="#241A16" strokeWidth="1.9" strokeLinecap="round" />{ember > 0.02 && <circle cx={tip[0]} cy={tip[1]} r="1.7" fill="#FF7A2E" opacity={ember} />}{ember > 0.02 && <circle cx={tip[0]} cy={tip[1]} r="0.8" fill="#FFE08A" opacity={ember} />}
        {/* specks of dust carried up by the warm air */}
        {light > 0.5 && range(7).map((i) => { const k = (s * 0.012 + i * 0.143) % 1; return <circle key={i} cx={CX + (i - 3) * 9 * (1 - k * 0.4) + Math.sin(s / 17 + i) * 3} cy={edge + 6 - k * 92} r="0.8" fill="#FFE7B0" opacity={Math.sin(k * Math.PI) * 0.8} />; })}
        {/* the flame runs down the smoke to the wick */}
        {run !== null && (() => { const x = tip[0] + (smokeAt(run * 46, 60, s)?.x ?? 0) * run; const y = tip[1] - run * 46; return <g><path d={`M${x} ${y} Q${(x + matchEnd[0]) / 2} ${(y + matchEnd[1]) / 2} ${matchEnd[0] - 2} ${matchEnd[1]}`} fill="none" stroke="#8FB0FF" strokeWidth="1.6" /><circle cx={x} cy={y} r="4.4" fill="#5C86FF" opacity="0.7" /><circle cx={x} cy={y} r="2.6" fill="#FFE9A0" /></g>; })()}
        {/* match on a jointed brass arm */}
        {match > 0.005 && <g><g {...line}><path d={`M${matchEnd[0] + 30} ${matchEnd[1] + 6} L${matchEnd[0] + 62} ${matchEnd[1] + 1} L210 ${matchEnd[1] + 26}`} fill="none" strokeWidth="6.4" /><path d={`M${matchEnd[0] + 30} ${matchEnd[1] + 6} L${matchEnd[0] + 62} ${matchEnd[1] + 1} L210 ${matchEnd[1] + 26}`} fill="none" stroke={BRASS} strokeWidth="2.8" /><circle cx={matchEnd[0] + 62} cy={matchEnd[1] + 1} r="3.6" fill={BRASS} strokeWidth="1.9" /><path d={`M${matchEnd[0]} ${matchEnd[1]} L${matchEnd[0] + 32} ${matchEnd[1] + 6.4}`} strokeWidth="5.2" /><path d={`M${matchEnd[0]} ${matchEnd[1]} L${matchEnd[0] + 32} ${matchEnd[1] + 6.4}`} stroke="#E9C791" strokeWidth="2.4" /><circle cx={matchEnd[0]} cy={matchEnd[1]} r="2.6" fill="#3A2A22" strokeWidth="1.4" /></g>{matchFire > 0.05 && <g transform={`translate(${matchEnd[0]} ${matchEnd[1] + 2}) scale(${matchFire.toFixed(3)}) skewX(${(match < 0.98 ? 16 : 0)}) scale(0.34)`}><path d="M0 4 C-15 -4 -12 -26 0 -56 C12 -26 15 -4 0 4 Z" fill="#FF9A2E" /><path d="M0 2 C-10 -5 -8 -22 0 -44 C8 -22 10 -5 0 2 Z" fill="#FFE08A" /><path d="M0 4 C-9 0 -10 -8 -8 -12 Q0 -4 8 -12 C10 -8 9 0 0 4 Z" fill="#3E6BFF" opacity="0.55" /></g>}</g>}
        {/* cap that puts it out */}
        {cap > 0.01 && <g {...line}><path d={`M${CX + 1} ${capY - 34} Q${CX - 6} ${capY - 60} ${CX - 40} ${capY - 72} L${CX - 90} ${capY - 84}`} fill="none" strokeWidth="6.4" /><path d={`M${CX + 1} ${capY - 34} Q${CX - 6} ${capY - 60} ${CX - 40} ${capY - 72} L${CX - 90} ${capY - 84}`} fill="none" stroke={BRASS} strokeWidth="2.8" /><path d={`M${CX - 14} ${capY} L${CX - 3} ${capY - 34} Q${CX + 1} ${capY - 38} ${CX + 5} ${capY - 34} L${CX + 16} ${capY} Q${CX + 1} ${capY + 5} ${CX - 14} ${capY} Z`} fill={BRASS} strokeWidth="2.8" /><path d={`M${CX - 9} ${capY - 3} L${CX - 1} ${capY - 30}`} stroke="#FBE3A2" strokeWidth="2.4" /></g>}
      </g>
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
    </g>
  );
};
