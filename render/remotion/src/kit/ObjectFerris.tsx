import { BEGIN, LOOP, SEATS, lightAt, nightAt, smoothAt, swingAt, wheelAt } from "./ferrisMotion";
import { type Draw, INK, PAPER, back, ease } from "./objectStyle";
import { soften, tint } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * Ferris wheel on a German fair, from golden evening into the night: two rims with lattice spokes, eighteen gondolas that
 * swing each in its own way (ferrisMotion.ts), rubber tyres that push the rim, lights that come on spoke by spoke, and
 * their glow on the wet cobbles. The fairground is an island of cobbles that stands free: the sun sinks behind one stall,
 * the full moon rises behind the other, steel and stone turn blue. Nobody is in the picture; a forgotten balloon tears
 * loose when the wheel brakes and flies away.
 */
const [CX, CY, R] = [100, 87, 64];
const GROUND = 170;
const STEEL = "#F2F5FB";
const COATS = [["#E5484D", "#A8232A"], ["#FFC53D", "#D08F12"], ["#1F6FEB", "#1550AE"]];
const RAD = Math.PI / 180;
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const at = (deg: number, r: number, x = 0, y = 0): P2 => [CX + x + Math.sin(deg * RAD) * r, CY + y - Math.cos(deg * RAD) * r];
const p = (q: P2) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
const CLOUD = "M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z";
/** Colour a by day, colour b by night. */
const blend = (a: string, b: string, k: number) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k)).join(" ")})`;
const GROUNDS = `M7 175 Q5 166.4 20 165 Q100 162.4 180 165 Q195 166.4 193 175 Q191 181.4 170 183.4 Q100 187 30 183.4 Q9 181.4 7 175 Z`;
const SIDE = `M7 174 H193 V180 Q191 190 166 191.6 Q140 194.6 112 193.6 Q80 195.6 50 193 Q9 190.6 7 180 Z`;
const STARS: [number, number, number][] = [[15, 21, 5.4], [35, 12, 3.8], [27, 37, 3.4], [11, 54, 4], [166, 13, 4.2], [149, 10, 3], [189, 62, 3.6], [185, 92, 4.6], [13, 90, 4.4], [188, 122, 3.4], [12, 122, 3.2], [52, 9, 3]];

/** One of the two rims with its spokes. */
const Rim = ({ turn, x, y, isBack, night }: { turn: number; x: number; y: number; isBack: boolean; night: number }) => {
  const paint = blend(isBack ? "#A9B5CC" : STEEL, isBack ? "#5A6A98" : "#8C9ACB", night);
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
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-swing).toFixed(3)})`} {...line} strokeWidth="1.7">
    {lamp > 0 && <path d="M-7 3 L-4 -4 H4 L7 3 Z" fill="#FFE9A8" stroke="none" opacity={0.75 * lamp} />}
    <path d="M0 -6 V4 M-6 4 L-4.4 -4 M6 4 L4.4 -4" fill="none" strokeWidth="1.5" />
    <path d="M-7.6 3.4 H7.6 C7.4 8.6 5 11 2.4 11 H-2.4 C-5 11 -7.4 8.6 -7.6 3.4 Z" fill={coat[0]} /><path d="M2.2 4 H7 C6.8 8.2 4.8 10.4 2.4 10.4 Z" fill={coat[1]} stroke="none" /><path d="M-7.6 3.4 H7.6" stroke={PAPER} strokeWidth="1.3" /><path d="M-7.9 3.2 H7.9" strokeWidth="1.2" />
    <path d="M-8 -4 Q-5.4 -9.4 0 -10.6 Q5.4 -9.4 8 -4 q-1.4 1.6 -2.7 0 q-1.4 1.6 -2.7 0 q-1.3 1.6 -2.6 0 q-1.3 1.6 -2.6 0 q-1.4 1.6 -2.7 0 q-1.4 1.6 -2.7 0 Z" fill={PAPER} /><path d="M-2.4 -4.2 Q-2 -8.4 0 -10.2 Q2 -8.4 2.4 -4.2 Z M-7.4 -4.4 Q-5.6 -8 -3 -9.4 Q-5 -7 -5.2 -4.3 Z M7.4 -4.4 Q5.6 -8 3 -9.4 Q5 -7 5.2 -4.3 Z" fill={coat[0]} stroke="none" /><circle cy="-11" r="1" fill="#FFE08A" strokeWidth="0.9" />
    <circle r="1.5" fill="#C6CFDC" strokeWidth="1.1" transform={`rotate(${swing + t})`} />
  </g>
);

const STEPS = 16;
export const FerrisObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const turn = wheelAt(s);
  const night = nightAt(s);
  const wind = Math.sin((s / LOOP) * Math.PI * 14);
  const seats = range(SEATS).map((i) => { const a = turn + (i * 360) / SEATS; const [x, y] = at(a, R, 2, -1); return { i, a, x, y, swing: swingAt(i, s) }; });
  // lights in so many fine steps of brightness that none is seen; one path per colour and step
  const lamps: Record<string, string> = {};
  let bulbs = "";
  const glow: string[] = [];
  range(SEATS).forEach((i) => { const a = turn + (i * 360) / SEATS; range(7).forEach((k) => { const q = (k + 1) / 7; const v = lightAt(i, q, s); const step = Math.round(v * STEPS); const [x, y] = at(a, 10 + q * (R - 12)); bulbs += `M${x.toFixed(2)} ${y.toFixed(2)}h0`; if (!step) return; const tone = k === 6 ? "w" : ["y", "r", "b"][(i + (k >> 1)) % 3]; const key = `${tone}${step}`; const spot = `M${x.toFixed(2)} ${y.toFixed(2)}h0`; lamps[key] = (lamps[key] ?? "") + spot; const g = Math.round(6 * smoothAt(v, 0.4, 0.9)); if (g) glow[g] = (glow[g] ?? "") + spot; }); range(3).forEach((k) => { const v = lightAt(i, 1, s - 6 - k * 2); const step = Math.round(v * STEPS); const [x, y] = at(a + 5 + k * 5, R); bulbs += `M${x.toFixed(2)} ${y.toFixed(2)}h0`; if (step) { lamps[`w${step}`] = (lamps[`w${step}`] ?? "") + `M${x.toFixed(2)} ${y.toFixed(2)}h0`; } }); });
  const TONE: Record<string, string> = { w: "#FFF3B8", y: "#FFC928", r: "#FF5B56", b: "#5AA2FF" };
  const lit = smoothAt(s, 70, 150) * (1 - smoothAt(s, 392, 414));
  const loose = s - 252; // the balloon
  const holder = seats[s < 330 ? 4 : 1];
  const balloon = (x: number, y: number, lean: number, k: number) => <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${lean.toFixed(3)}) scale(${k.toFixed(4)})`} {...line}><path d="M0 0 Q2 -6 0 -12" fill="none" strokeWidth="1.1" /><path d="M0 -12 C-7 -15 -7.4 -26 0 -27 C7.4 -26 7 -15 0 -12 Z" fill="#E5484D" strokeWidth="1.9" /><path d="M-3.4 -21.6 q0.6 -3 3 -3.4" fill="none" stroke={PAPER} strokeWidth="1.5" /><path d="M-1.4 -11 L0 -12.6 L1.4 -11 Z" fill="#A8232A" strokeWidth="1.1" /></g>;
  const stall = (x: number, a: string, isLeft: boolean) => <g transform={`translate(${x} ${GROUND})`} {...line} strokeWidth="1.9"><path d="M2 2 V-13 H28 V2 Z" fill="#8A552F" /><path d="M5 -4 V-12 H25 V-4 Z" fill={tint("#53361F", "#FFE08A", lit)} /><path d="M3 -4 H27 V2 H3 Z" fill="#BB8049" /><path d="M-1 -12 L3 -22 H27 L31 -12 Z" fill={PAPER} />{range(3).map((i) => <path key={i} d={`M${3.6 + i * 9.4} -12.4 L${6.6 + i * 7.6} -21.4 h4 L${9 + i * 9.4} -12.4 Z`} fill={a} stroke="none" />)}<path d={range(6).map((i) => `M${-1 + i * 5.33} -12 a2.66 2.6 0 0 0 5.33 0`).join("")} fill={a} strokeWidth="1.4" />{isLeft ? <path d="M9 -5 v-3 a2 2 0 0 1 4 0 v3 M17 -5 v-4 h4 v4" fill="#E8B777" strokeWidth="1.2" /> : <path d="M9 -5 a3 2.4 0 0 1 6 0 Z M18 -5 l2 -5 l2 5 Z" fill="#FFC53D" strokeWidth="1.2" />}</g>;
  return (
    <g opacity={ease(time, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><Own.clipPath id="ferris-ground"><path d={GROUNDS} /></Own.clipPath></defs>
      <g>
        {STARS.map(([x, y, r], i) => { const k = smoothAt(night, 0.5 + 0.035 * i, 0.62 + 0.035 * i); return k > 0.01 ? <path key={i} d={range(8).map((q) => { const a = (q * Math.PI) / 4; const l = q % 2 ? r * 0.42 : r; return `${q ? "L" : "M"}${(Math.sin(a) * l).toFixed(2)} ${(-Math.cos(a) * l).toFixed(2)}`; }).join("") + "Z"} fill="#FFD75E" {...line} strokeWidth="1.3" transform={`translate(${x} ${y}) rotate(${(8 * Math.sin(s / 34 + i * 2)).toFixed(3)}) scale(${k.toFixed(4)})`} /> : null; })}
        {/* the evening sun sinks behind the left stall, the full moon comes up behind the right one, stars pop out */}
        {night < 0.98 && <g opacity={1 - soften(night, 0.7, 0.98)} transform={`translate(17 ${(62 + 104 * night).toFixed(2)})`}>{range(10).map((i) => <path key={i} d="M0 -12.4 V-15.4" stroke="#F2A81D" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${i * 36 + s * 0.3})`} opacity={1 - night} />)}<circle r="9.4" fill={blend("#FFD75E", "#FF8A4A", Math.min(1, night * 1.6))} {...line} strokeWidth="2.6" /></g>}
        {night > 0.02 && <g opacity={soften(night, 0.02, 0.3)} transform={`translate(183 ${(166 - 134 * night).toFixed(2)})`} {...line}><circle r="9.4" fill="#FFF3CF" strokeWidth="2.6" /><circle cx="-3.2" cy="-2.6" r="2.1" fill="#EBDDB0" stroke="none" /><circle cx="3" cy="3" r="1.6" fill="#EBDDB0" stroke="none" /><circle cx="3.4" cy="-4" r="1" fill="#EBDDB0" stroke="none" /></g>}
        {[[30, 22, 0.66], [171, 20, 0.6]].map(([x, y, k], i) => { const show = 1 - smoothAt(night, 0.1, 0.5); return show > 0.01 ? <path key={x} d={CLOUD} fill={blend("#FFFFFF", "#F6C9A8", Math.min(1, night * 3))} {...line} strokeWidth={2 / k} transform={`translate(${(x + Math.sin((s / LOOP) * Math.PI * 2 + i) * 4).toFixed(2)} ${y}) scale(${k})`} opacity={show.toFixed(3)} /> : null; })}
        {/* round trees behind the stalls */}
        {[[31, 1.1], [150, 0.95], [168, 1.2], [186, 0.75]].map(([x, k], i) => <g key={x} transform={`translate(${x} ${GROUND}) scale(${k})`} {...line} strokeWidth="1.9"><path d="M0 0 V-18" strokeWidth="3.2" /><path d="M-10 -14 C-17 -22 -11 -34 -5 -34 C-2 -42 9 -40 9 -32 C17 -30 16 -16 8 -14 C2 -10 -5 -10 -10 -14 Z" fill={blend(i % 2 ? "#5FA96B" : "#4F9B62", i % 2 ? "#2C5A5C" : "#264E57", night)} /></g>)}
        {/* island of cobbles, wet: the lights stand in them upside down */}
        <path d={SIDE} fill={blend("#A97B52", "#5E5170", night)} {...line} strokeWidth="4" /><path d={GROUNDS} fill={blend("#A9ADBE", "#424E80", night)} {...line} strokeWidth="3" />
        <Own.g clipPath="url(#ferris-ground)"><g stroke={INK} strokeWidth="0.9" opacity="0.35" fill="none">{range(5).map((r) => <path key={r} d={range(25).map((i) => `M${4 + i * 8 + (r % 2) * 4} ${GROUND + r * 4.6} q3.4 -2.6 6.8 0`).join("")} />)}</g>
        {lit > 0.02 && <g strokeLinecap="round" opacity={0.75 * lit}>{range(17).map((i) => <path key={i} d={`M${29 + i * 8.8} ${GROUND + 5 + (i % 3) * 2} v${5 + ((i * 5) % 7)}`} stroke={[TONE.y, TONE.r, TONE.b, TONE.w][i % 4]} strokeWidth="2.4" opacity={0.45 + 0.4 * Math.sin(s / 11 + i * 2)} />)}</g>}</Own.g>
        {/* rear legs and rim */}
        <g fill="none" strokeLinecap="round"><path d={`M${CX + 5} ${CY - 2} L70 ${GROUND} M${CX + 5} ${CY - 2} L136 ${GROUND}`} stroke={INK} strokeWidth="5.4" /><path d={`M${CX + 5} ${CY - 2} L70 ${GROUND} M${CX + 5} ${CY - 2} L136 ${GROUND}`} stroke={blend("#A9B5CC", "#5A6A98", night)} strokeWidth="2.4" /></g>
        <Rim turn={turn} x={5} y={-2} isBack night={night} />
        <Rim turn={turn} x={0} y={0} isBack={false} night={night} />
        {/* lamps: small glass bulbs with a dark rim, so that they also read on a light page */}
        {glow.map((d, g) => <path key={g} d={d} stroke="#FFC23A" strokeWidth="8.4" strokeLinecap="round" opacity={(0.26 * night * g) / 6} />)}<path d={bulbs} stroke={INK} strokeWidth={2.5 + night * 1.5} strokeLinecap="round" /><path d={bulbs} stroke="#B4BDD3" strokeWidth={1.1 + night * 1.2} strokeLinecap="round" />
        {Object.entries(lamps).map(([key, d]) => <path key={key} d={d} stroke={TONE[key[0]]} strokeWidth={1.3 + night * 1.4} strokeLinecap="round" opacity={(0.05 + (0.95 * Number(key.slice(1))) / STEPS).toFixed(3)} />)}
        {seats.map((g) => <Gondola key={g.i} x={g.x} y={g.y} swing={g.swing} coat={COATS[g.i % 3]} lamp={lit} t={0} />)}
        {/* front legs, hub */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={`M${CX} ${CY} L62 ${GROUND + 2} M${CX} ${CY} L134 ${GROUND + 2} M79 ${CY + 45} H117 M70.6 ${CY + 65} L117 ${CY + 45} M125.4 ${CY + 65} L79 ${CY + 45}`} stroke={INK} strokeWidth="5.8" /><path d={`M${CX} ${CY} L62 ${GROUND + 2} M${CX} ${CY} L134 ${GROUND + 2} M79 ${CY + 45} H117 M70.6 ${CY + 65} L117 ${CY + 45} M125.4 ${CY + 65} L79 ${CY + 45}`} stroke={blend(STEEL, "#AAB6DE", night)} strokeWidth="2.6" /></g>
        <circle cx={CX} cy={CY} r="9.6" fill="#FFC53D" {...line} strokeWidth="2.8" /><g transform={`rotate(${turn.toFixed(3)} ${CX} ${CY})`}>{range(6).map((i) => <circle key={i} cx={CX + Math.cos((i * Math.PI) / 3) * 6} cy={CY + Math.sin((i * Math.PI) / 3) * 6} r="1.1" fill={INK} />)}<path d={`M${CX} ${CY - 3.6} L${CX + 1.1} ${CY - 1.1} L${CX + 3.6} ${CY} L${CX + 1.1} ${CY + 1.1} L${CX} ${CY + 3.6} L${CX - 1.1} ${CY + 1.1} L${CX - 3.6} ${CY} L${CX - 1.1} ${CY - 1.1} Z`} fill={PAPER} stroke={INK} strokeWidth="0.9" /></g>
        {/* platform with the tyres that push the rim: they turn the other way */}
        <g {...line} strokeWidth="1.7">{[82, 91.5, 104.5, 114].map((x) => { const y = CY + Math.sqrt((R + 4.6) ** 2 - (x - CX) ** 2); return <g key={x} transform={`translate(${x} ${y.toFixed(2)}) rotate(${(-turn * (R / 3.4)).toFixed(3)})`}><circle r="3.4" fill="#2B2F3A" /><circle r="1.5" fill="#C6CFDC" strokeWidth="0.9" /><path d="M0 -3.4 V-1.6 M0 3.4 V1.6" stroke="#8E99AB" strokeWidth="0.9" /></g>; })}</g>
        <path d={`M56 ${GROUND - 9} H142 L148 ${GROUND + 3} H50 Z`} fill="#BB8049" {...line} strokeWidth="2.4" /><path d={`M54 ${GROUND - 5} H144 M52 ${GROUND - 1} H146`} stroke="#8A552F" strokeWidth="1.2" /><path d={`M88 ${GROUND - 9} H110 L113 ${GROUND + 3} H85 Z`} fill="#E5484D" {...line} strokeWidth="1.9" /><path d={`M87 ${GROUND - 5} H111 M86 ${GROUND - 1} H112`} stroke="#A8232A" strokeWidth="1.2" />
        {stall(13, "#1F6FEB", true)}{stall(157, "#E5484D", false)}
        {/* ticket booth with its signal lamp */}
        <g {...line} strokeWidth="1.8"><path d={`M47 ${GROUND + 2} V${GROUND - 20} H58 V${GROUND + 2} Z`} fill="#FFC53D" /><path d={`M45 ${GROUND - 20} L52.5 ${GROUND - 27} L60 ${GROUND - 20} Z`} fill="#E5484D" /><path d={`M49.4 ${GROUND - 16} H55.6 V${GROUND - 9} H49.4 Z`} fill={tint("#BFDCFB", "#FFF0BC", lit)} /><circle cx="52.5" cy={GROUND - 29} r="2" fill={tint("#E5484D", "#2BAA6B", soften(s, 8, 22) * (1 - soften(s, 218, 236)))} strokeWidth="1.2" /></g>
        {/* strings of bulbs from two poles at the ends of the ground */}
        <path d={`M11 ${GROUND + 4} V139 M189 ${GROUND + 4} V139`} {...line} strokeWidth="3.4" /><path d={`M11 ${GROUND + 3} V140 M189 ${GROUND + 3} V140`} stroke="#C98D55" strokeWidth="1.2" strokeLinecap="round" />
        {(() => { const sag = 7 + wind * 0.7; const d = `M11 140 Q30 ${146 + sag * 0.4} 50 ${GROUND - 28} M146 ${GROUND - 20} Q170 ${146 + sag * 0.4} 189 140`; const spots = [0.15, 0.4, 0.65, 0.88].flatMap((q): P2[] => { const f = (a: number, b: number, c: number) => a * (1 - q) ** 2 + 2 * b * q * (1 - q) + c * q * q; return [[f(11, 30, 50), f(140, 146 + sag * 0.4, GROUND - 28)], [f(146, 170, 189), f(GROUND - 20, 146 + sag * 0.4, 140)]]; }); return <g><path d={d} fill="none" stroke={INK} strokeWidth="1.3" />{spots.map(([x, y], i) => <g key={i}>{lit > 0 && <circle cx={x} cy={y + 2} r="5" fill="#FFC23A" opacity={0.3 * lit} />}<circle cx={x} cy={y + 2} r="1.8" fill={tint(PAPER, "#FFD24A", lit)} stroke={INK} strokeWidth="1" /></g>)}</g>; })()}
        {/* forgotten balloon: it hangs on a gondola, tears loose at the brake and sails away */}
        {(loose < 0 || s > 396) && balloon(holder.x + 5, holder.y - 4, wind * 4 - holder.swing * 0.5, loose < 0 ? 1 : smoothAt(s, 396, 416))}
        {loose >= 0 && loose < 96 && (() => { const q = loose; const held = wind * 4 - seats[4].swing * 0.5; const rise = 0.35 * q * soften(q, -10, 30) + 0.012 * q * q; const y0 = seats[4].y - 4; const free = y0 - 22; const far = 1 - 0.55 * smoothAt(q, 20, 90); return balloon(seats[4].x + 5 + 3 * Math.sin(q * 0.09) * soften(q, 0, 16), y0 - free * Math.tanh(rise / free), held + (9 * Math.cos(q * 0.09) - held) * soften(q, 0, 22), far * (1 - smoothAt(q, 74, 96))); })()}
        {loose > -4 && loose < 20 && <g {...line} strokeWidth="1.5" opacity={swell((loose + 4) / 24)}><path d={`M${holder.x + 1} ${holder.y - 9 - loose * 0.3} l-3 -3 M${holder.x + 9} ${holder.y - 9 - loose * 0.3} l3 -3`} /></g>}
      </g>

    </g>
  );
};
