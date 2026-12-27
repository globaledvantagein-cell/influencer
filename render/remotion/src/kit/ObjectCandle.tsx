import { DRIPS, GUST, LAPSE, LOOP, SNUFF, bellowsAt, capAt, draughtAt, dripAt, edgeAt, emberAt, flameAt, flamePoint, lapseAt, matchAt, matchFireAt, mattAt, part, poolAt, runAt, smokeAt } from "./candleMotion";
import { type Draw, INK, PAPER, back, ease } from "./objectStyle";
import { swell } from "./motion";
import { soften, tint } from "./softSteps";
import { Own } from "./ownIds";

/**
 * A candle and the small machine round it, all on one board. The flame has its real zones: a blue cup at the foot, a dark
 * brownish space round the wick, the bright yellow body, a thin veil. The wax glows from inside only near the top. A
 * jointed arm strikes a match on its box and lights the candle, the clock races while it burns down, bellows blow it out,
 * it catches again through its own smoke, a cap turns in on its post and puts it out. The light follows slowly and never
 * flickers. Shapes and times: candleMotion.ts.
 */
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
const POST = 130; // post of the cap, on the holder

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
  const smoky = s < 380 ? 1 - soften(s, 328, 347) : s > SNUFF ? 0.7 * (1 - part(s, SNUFF + 18, LOOP - 2)) : 0;
  const match = matchAt(s);
  const isSecond = s > 200;
  const target: P2 = isSecond ? [CX + 5, edge - 50] : [CX + 6, edge - 11];
  const matchEnd: P2 = [142 + (target[0] - 142) * match, 105 + (target[1] - 105) * match];
  const matchFire = matchFireAt(s);
  // the arm: two links of 29 from the post at the right to the holder of the match, elbow upwards
  const [bx, by] = [177, 70];
  const [hx, hy] = [matchEnd[0] + 30, matchEnd[1] + 6];
  const reachOut = Math.hypot(hx - bx, hy - by);
  const bow = Math.sqrt(Math.max(0, 29 * 29 - (reachOut / 2) ** 2)) / reachOut;
  const elbow: P2 = [(bx + hx) / 2 - (by - hy) * bow, (by + hy) / 2 + (bx - hx) * -bow];
  const cap = capAt(s);
  const capTurn = soften(cap, 0, 0.5); // first the arm turns over the candle, then it sinks
  const drop = soften(cap, 0.3, 1);
  const capY = 47 + (edge - 2 - 47) * drop;
  const capX = POST - (POST - CX) * capTurn;
  const run = runAt(s);
  const open = bellowsAt(s);
  const lapse = lapseAt(s) * (1 - part(s, SNUFF + 8, LOOP - 4)); // the candle grows again, the clock runs back
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs>
        <Own.radialGradient id="candle-glow" gradientUnits="userSpaceOnUse" cx={CX} cy={edge - 26} r="84"><stop offset="0" stopColor="#FFC24A" stopOpacity="0.85" /><stop offset="0.3" stopColor="#FFC765" stopOpacity="0.5" /><stop offset="0.65" stopColor="#FFD68E" stopOpacity="0.2" /><stop offset="1" stopColor="#FFE3B0" stopOpacity="0" /></Own.radialGradient>
        <Own.linearGradient id="candle-wax" gradientUnits="userSpaceOnUse" x1="0" y1={edge} x2="0" y2={edge + 34}><stop offset="0" stopColor="#FFB765" /><stop offset="0.45" stopColor="#FFD79C" stopOpacity="0.75" /><stop offset="1" stopColor="#FFE9C4" stopOpacity="0" /></Own.linearGradient>
        <Own.linearGradient id="candle-smoke" gradientUnits="userSpaceOnUse" x1="0" y1={edge - 104} x2="0" y2={edge - 8}><stop offset="0" stopColor="#8A93A8" stopOpacity="0" /><stop offset="0.45" stopColor="#8A93A8" stopOpacity="0.5" /><stop offset="1" stopColor="#7A8499" stopOpacity="0.85" /></Own.linearGradient>
        <Own.clipPath id="candle-body"><path d={`M${CX - HALF} ${edge} H${CX + HALF} V${FOOT + 2} H${CX - HALF} Z`} /></Own.clipPath>
      </defs>
      <g>
        <Own.circle cx={CX} cy={edge - 26} r="84" fill="url(#candle-glow)" opacity={light.toFixed(3)} />
        {/* the board everything stands on */}
        <path d="M13 176 H187 Q193 176 192 182 Q191 192 184 192 H16 Q9 192 8 182 Q7 176 13 176 Z" fill="#8A5A3A" {...line} strokeWidth="3.4" /><path d="M15 181 q40 -1.4 78 0.4 M150 181 q18 -1 35 0 M20 187 q30 1 52 0 M96 187.4 q40 -1.2 82 0" fill="none" stroke="#5F3B24" strokeWidth="1.2" strokeLinecap="round" />
        {/* left post: clock, bellows that open slowly and blow */}
        <g {...line}><path d="M26 176 V60" strokeWidth="6.4" /><path d="M26 174 V60" stroke={BRASS} strokeWidth="2.8" /><path d="M17 176 q9 -7 18 0 Z" fill={BRASS_D} strokeWidth="2.2" />
          <circle cx="26" cy="50" r="15" fill={BRASS} strokeWidth="2.8" /><circle cx="26" cy="50" r="11.6" fill="#F8F6EF" strokeWidth="1.4" /><path d="M26 50 V41" strokeWidth="2" transform={`rotate(${(lapse * 246).toFixed(3)} 26 50)`} /><path d="M26 50 V44" strokeWidth="2.6" transform={`rotate(${(120 + lapse * 20.5).toFixed(3)} 26 50)`} /><circle cx="26" cy="50" r="1.5" fill={INK} strokeWidth="0" />{range(12).map((i) => <path key={i} d="M26 39.8 v1.6" strokeWidth="1" transform={`rotate(${i * 30} 26 50)`} />)}</g>
        {(() => { const w = 4 + open * 11; const back_ = 15; const y = (x: number, k: number) => 92 + k * w * ((50 - x) / 34); const folds = range(7).map((i) => 18 + i * 4.6); return (
          <g {...line}><path d={`M50 92 L${back_} ${92 - w} Q${back_ - 4 + open * 2} 92 ${back_} ${92 + w} Z`} fill="#B4513A" strokeWidth="1.8" /><path d={folds.map((x) => `M${x} ${y(x, -1).toFixed(2)} q${(-2.4 - open).toFixed(2)} ${(y(x, 1) - 92).toFixed(2)} 0 ${(y(x, 1) - y(x, -1)).toFixed(2)}`).join(" ")} fill="none" stroke="#7C2F22" strokeWidth="1.3" />
            {[-1, 1].map((k) => <g key={k}><path d={`M50 ${92 + k * 1.2} L${back_ - 5} ${(y(back_ - 5, k) + k * 1.2).toFixed(2)}`} strokeWidth="6" /><path d={`M50 ${92 + k * 1.2} L${back_ - 5} ${(y(back_ - 5, k) + k * 1.2).toFixed(2)}`} stroke="#C98D55" strokeWidth="2.6" /></g>)}
            <path d="M48 87.6 L55 89 L66 90.4 V93.6 L55 95 L48 96.4 Z" fill={BRASS} strokeWidth="2" /><path d="M50 90 L63 91.4" stroke="#FBE3A2" strokeWidth="1.2" /></g>
        ); })()}
        {wind > 0.06 && range(5).map((i) => { const k = (s * 0.09 + i * 0.37) % 1; return <path key={i} d={`M${68 + k * 52} ${92 + (i - 2) * (2 + k * 5)} q4 ${i % 2 ? 1.6 : -1.6} 9 0`} fill="none" stroke="#7FA6D8" strokeWidth="1.7" strokeLinecap="round" opacity={(Math.min(1, (wind - 0.06) * 1.4) * Math.sin(k * Math.PI)).toFixed(3)} />; })}
        {/* right post with the match box */}
        <g {...line}><path d="M177 176 V70" strokeWidth="6.4" /><path d="M177 174 V70" stroke={BRASS} strokeWidth="2.8" /><path d="M168 176 q9 -7 18 0 Z" fill={BRASS_D} strokeWidth="2.2" /><path d="M156 117 H177" strokeWidth="5" /><path d="M156 117 H176" stroke={BRASS} strokeWidth="2" /><path d="M136 109.4 H159 V121 H136 Z" fill="#E5684A" strokeWidth="2.2" /><path d="M136.8 110.2 H158.2 V113.4 H136.8 Z" fill="#4A2E26" strokeWidth="0" /><path d="M141 117 h13" stroke="#FBE3A2" strokeWidth="1.8" /></g>
        {/* holder */}
        <ellipse cx={CX + 2} cy={FOOT + 12} rx="50" ry="7" fill="#1D120A" opacity="0.4" />
        <g {...line}><path d={`M${CX + 40} ${FOOT + 4} c14 -12 25 0 15 9 c-6 5 -14 2 -17 -3`} fill="none" strokeWidth="7" /><path d={`M${CX + 40} ${FOOT + 4} c14 -12 25 0 15 9 c-6 5 -14 2 -17 -3`} fill="none" stroke={BRASS} strokeWidth="3" /><path d={`M${CX - 45} ${FOOT + 1} Q${CX} ${FOOT + 7} ${CX + 45} ${FOOT + 1} Q${CX + 41} ${FOOT + 14} ${CX + 24} ${FOOT + 15} H${CX - 24} Q${CX - 41} ${FOOT + 14} ${CX - 45} ${FOOT + 1} Z`} fill={BRASS} strokeWidth="2.8" /><ellipse cx={CX} cy={FOOT + 1} rx="45" ry="6.4" fill={BRASS_D} strokeWidth="2.6" /><path d={`M${CX - 36} ${FOOT + 8} Q${CX - 30} ${FOOT + 11.6} ${CX - 14} ${FOOT + 12}`} fill="none" stroke="#FBE3A2" strokeWidth="2" /></g>
        {/* post of the cap, on the holder */}
        <g {...line}><path d={`M${POST} ${FOOT} V9`} strokeWidth="5.8" /><path d={`M${POST} ${FOOT} V9`} stroke={BRASS} strokeWidth="2.4" /><circle cx={POST} cy="9" r="3" fill={BRASS} strokeWidth="1.8" /></g>
        {/* candle */}
        <g {...line}><path d={`M${CX - HALF} ${edge} V${FOOT} Q${CX} ${FOOT + 5} ${CX + HALF} ${FOOT} V${edge} Z`} fill={WAX} strokeWidth="3" /><Own.g clipPath="url(#candle-body)"><path d={`M${CX + 9} ${edge} H${CX + HALF} V${FOOT + 4} H${CX + 5} Z`} fill={WAX_D} stroke="none" opacity="0.8" /><Own.rect x={CX - HALF} y={edge} width={HALF * 2} height="36" fill="url(#candle-wax)" stroke="none" opacity={light} /></Own.g></g>
        {/* wax that ran down: quick, then slow, then matt */}
        {DRIPS.map((d, i) => { const k = dripAt(i, s); if (k <= 0.0005) return null; const seen = Math.min(1, k * 14); const far = d.far * k; const [x, y0] = [CX + d.x, edge + 1]; const y1 = Math.min(FOOT - 1, y0 + far); const matt = mattAt(i, s); const w = d.w / 2; const head = 1 + 0.55 * k; return <g key={i} {...line} opacity={seen}><path d={`M${x - w - 1.6} ${y0 - 1.4} Q${x - w} ${y0 + 4} ${x - w * 0.8} ${(y0 + y1) / 2} Q${x - w * head} ${y1 - 4} ${x - w * head * 0.92} ${y1 - 1} A${w * head * 0.94} ${w * head * 0.94} 0 0 0 ${x + w * head * 0.92} ${y1 - 1} Q${x + w * head} ${y1 - 4} ${x + w * 0.8} ${(y0 + y1) / 2} Q${x + w} ${y0 + 4} ${x + w + 1.6} ${y0 - 1.4} Z`} fill={tint("#FFE2AE", "#FBF3DF", matt)} strokeWidth="1.8" /><path d={`M${x - w * 0.4} ${y0 + 5} V${Math.max(y0 + 6, y1 - 5)}`} stroke={PAPER} strokeWidth={1.7 - matt * 0.7} opacity={1 - matt * 0.55} /></g>; })}
        {range(4).map((i) => <path key={i} d={`M${CX - 24 + i * 14} ${FOOT + 1.6} q2 -5 6 -4.4 q5 0.4 5 5 Z`} fill="#FBF3DF" {...line} strokeWidth="1.7" />)}
        {/* bowl on top: soft rim, clear pool with the flame upside down in it, wick */}
        <ellipse cx={CX} cy={edge} rx={HALF} ry="5.4" fill="#FFF6E2" {...line} strokeWidth="2.6" /><ellipse cx={CX} cy={edge + 0.4} rx={Math.max(2.4, 18.2 * pool)} ry={Math.max(0.8, 4 * pool)} fill="#EBC07A" stroke="#C48A3C" strokeWidth="1" />{pool > 0.3 && <path opacity={Math.min(1, (pool - 0.3) * 6)} d={`M${CX - 12 * pool} ${edge - 0.8} q5 -2.2 10 -2.2`} fill="none" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" />}{burn > 0.1 && <ellipse cx={CX + 1} cy={edge + 2} rx="3" ry="1.9" fill="#FFF3C0" opacity={0.9 * Math.min(1, (burn - 0.1) * 3)} />}
        <path d={poly(wick, true)} fill="none" {...line} strokeWidth="3.2" />
        {/* smoke: a smooth thread that begins to swing and curls */}
        {smoky > 0 && smokeAge > 0 && [1, -1].map((side) => {
          const top = smokeAge * 4.4; const points = range(48).flatMap((i) => { const h = Math.min(i * 2.1, top - 0.01 + i * 1e-4); const q = smokeAt(h, smokeAge, s); if (!q || (side < 0 && h < 26)) return []; const away = wind * 16 * (h / 60); const grow = side < 0 ? Math.min(1, (h - 26) / 16) : 1; return [{ x: tip[0] + q.x * side * (side < 0 ? 0.7 : 1) + away, y: tip[1] - h, half: q.half * grow * (1 - 0.75 * soften(h, top - 16, top)) }]; });
          return points.length > 2 && <Own.path key={side} d={poly([...points.map((q): P2 => [q.x - q.half, q.y]), ...points.map((q): P2 => [q.x + q.half, q.y]).reverse()])} fill="url(#candle-smoke)" opacity={(smoky * Math.min(1, (92 - smokeAge) / 26) * (side < 0 ? 0.6 : 1)).toFixed(3)} strokeLinejoin="round" />;
        })}
        {burn > 0.004 && <Flame x={CX + 1} y={base} t={s} long={long} />}
        <path d={poly(wick, true)} fill="none" stroke="#241A16" strokeWidth="1.9" strokeLinecap="round" />{ember > 0.02 && <circle cx={tip[0]} cy={tip[1]} r="1.7" fill="#FF7A2E" opacity={ember} />}{ember > 0.02 && <circle cx={tip[0]} cy={tip[1]} r="0.8" fill="#FFE08A" opacity={ember} />}
        {/* specks of dust carried up by the warm air */}
        {light > 0.02 && range(7).map((i) => { const k = (s * 0.012 + i * 0.143) % 1; return <circle key={i} cx={CX + (i - 3) * 9 * (1 - k * 0.4) + Math.sin(s / 17 + i) * 3} cy={edge + 6 - k * 92} r="0.8" fill="#F0A43A" opacity={Math.sin(k * Math.PI) * 0.8 * light} />; })}
        {/* the flame runs down the smoke to the wick */}
        {run !== null && (() => { const x = tip[0] + (smokeAt(run * 46, 60, s)?.x ?? 0) * run; const y = tip[1] - run * 46; return <g opacity={soften(run, 0, 0.2) * soften(run, 1, 0.8)}><path d={`M${x} ${y} Q${(x + matchEnd[0]) / 2} ${(y + matchEnd[1]) / 2} ${matchEnd[0] - 2} ${matchEnd[1]}`} fill="none" stroke="#8FB0FF" strokeWidth="1.6" /><circle cx={x} cy={y} r="4.4" fill="#5C86FF" opacity="0.7" /><circle cx={x} cy={y} r="2.6" fill="#FFE9A0" /></g>; })()}
        {/* match on a jointed brass arm */}
        <g><g {...line}><path d={`M${bx} ${by} L${elbow[0].toFixed(2)} ${elbow[1].toFixed(2)} L${hx.toFixed(2)} ${hy.toFixed(2)}`} fill="none" strokeWidth="6.4" /><path d={`M${bx} ${by} L${elbow[0].toFixed(2)} ${elbow[1].toFixed(2)} L${hx.toFixed(2)} ${hy.toFixed(2)}`} fill="none" stroke={BRASS} strokeWidth="2.8" />{[[bx, by, 4.4], [...elbow, 3.6]].map(([x, y, q]) => <circle key={q} cx={x.toFixed(2)} cy={y.toFixed(2)} r={q} fill={BRASS} strokeWidth="1.9" />)}<path d={`M${matchEnd[0]} ${matchEnd[1]} L${matchEnd[0] + 32} ${matchEnd[1] + 6.4}`} strokeWidth="5.2" /><path d={`M${matchEnd[0]} ${matchEnd[1]} L${matchEnd[0] + 32} ${matchEnd[1] + 6.4}`} stroke="#E9C791" strokeWidth="2.4" /><path d={`M${hx - 2} ${hy} h7`} strokeWidth="7" /><path d={`M${hx - 2} ${hy} h7`} stroke={BRASS_D} strokeWidth="3.4" /><circle cx={matchEnd[0]} cy={matchEnd[1]} r="2.6" fill={tint("#D8383E", "#3A2A22", s < 200 ? soften(s, 8, 22) : s < 280 ? 1 - soften(s, 200, 230) : soften(s, 294, 308))} strokeWidth="1.4" /></g>{matchFire > 0.004 && <g transform={`translate(${matchEnd[0]} ${matchEnd[1] + 2}) scale(${matchFire.toFixed(4)}) skewX(${(16 * swell(match)).toFixed(2)}) scale(0.34)`}><path d="M0 4 C-15 -4 -12 -26 0 -56 C12 -26 15 -4 0 4 Z" fill="#FF9A2E" /><path d="M0 2 C-10 -5 -8 -22 0 -44 C8 -22 10 -5 0 2 Z" fill="#FFE08A" /><path d="M0 4 C-9 0 -10 -8 -8 -12 Q0 -4 8 -12 C10 -8 9 0 0 4 Z" fill="#3E6BFF" opacity="0.55" /></g>}</g>
        {/* cap that puts it out */}
        <g {...line}><path d={`M${POST} ${capY - 37} H${capX}`} strokeWidth="6" /><path d={`M${POST} ${capY - 37} H${capX}`} stroke={BRASS} strokeWidth="2.6" /><rect x={POST - 4} y={capY - 42} width="8" height="10" rx="2" fill={BRASS_D} strokeWidth="1.9" /><g transform={`translate(${(capX - CX).toFixed(2)} 0)`}><path d={`M${CX - 14} ${capY} L${CX - 3} ${capY - 34} Q${CX + 1} ${capY - 38} ${CX + 5} ${capY - 34} L${CX + 16} ${capY} Q${CX + 1} ${capY + 5} ${CX - 14} ${capY} Z`} fill={BRASS} strokeWidth="2.8" /><path d={`M${CX - 9} ${capY - 3} L${CX - 1} ${capY - 30}`} stroke="#FBE3A2" strokeWidth="2.4" /></g></g>
      </g>
    </g>
  );
};
