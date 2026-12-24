import { BELL, COUNT, EVERY, FUNNEL, LIFT, LOOP, LOOPING, PLATES, R, RAILS, START, SWITCH, type Spot, marbleAt, sinceMark, switchAt } from "./marbleMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";

/**
 * Marble machine of wood and bent wire: screw lift, two ramps, loop, a seesaw that sends the marbles to the right and to
 * the left by turns, glass funnel, five sound plates, bell. Every marble rolls: its mark turns, the light on it stays.
 * All ways come from marbleMotion.ts.
 */
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const poly = (p: P2[]) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}`;
const WOOD = "#D9A066";
const WOOD_D = "#A86F3C";
const WIRE = "#C9D2DF";
const COATS: [string, string][] = [["#DCE3EC", "#8E99AB"], ["#FFC53D", "#C98A12"], ["#DCE3EC", "#8E99AB"], ["#3F86F2", "#1D4FA8"], ["#DCE3EC", "#8E99AB"], ["#E5484D", "#A8232A"]];

/** Two parallel wires with small ties; `down` = how far the marble's middle lies over them. */
const Rail = ({ points, down = R - 0.7, ties = 9 }: { points: P2[]; down?: number; ties?: number }) => {
  const shift = (k: number) => points.map((p, i): P2 => { const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / l) * k, p[1] + ((b[0] - a[0]) / l) * k]; });
  const [a, b] = [shift(down), shift(down + 2.3)];
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={range(Math.floor(points.length / ties)).map((i) => poly([a[i * ties], b[i * ties]])).join("")} stroke={INK} strokeWidth="1.7" /><path d={poly(b)} stroke={INK} strokeWidth="2.9" /><path d={poly(b)} stroke="#8E99AB" strokeWidth="1.1" /><path d={poly(a)} stroke={INK} strokeWidth="3.3" /><path d={poly(a)} stroke={WIRE} strokeWidth="1.5" /></g>;
};
const Marble = ({ m, coat }: { m: Spot; coat: [string, string] }) => (
  <g transform={`translate(${m.x.toFixed(2)} ${m.y.toFixed(2)}) scale(${((R / 10) * m.size).toFixed(4)})`}>
    <circle r="10" fill={coat[0]} /><path d="M-9 4.4 A10 10 0 0 0 9.4 3.4 A12 12 0 0 1 -9 4.4 Z" fill={coat[1]} /><g transform={`rotate(${((m.turn * 180) / Math.PI).toFixed(1)})`}><path d="M-7.6 0 Q-3.6 -4.6 0 0 T7.6 0" fill="none" stroke={coat[1]} strokeWidth="3" strokeLinecap="round" /></g><circle r="10" fill="none" stroke={INK} strokeWidth="4.6" /><circle cx="-3.4" cy="-4" r="2.4" fill={PAPER} />
  </g>
);
const Post = ({ x, y0, y1, w = 3.4 }: { x: number; y0: number; y1: number; w?: number }) => <g><path d={`M${x} ${y0} V${y1}`} stroke={INK} strokeWidth={w + 2.6} strokeLinecap="round" /><path d={`M${x} ${y0} V${y1}`} stroke={WOOD_D} strokeWidth={w} strokeLinecap="round" /></g>;

export const MarblesObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const all = range(COUNT).map((n) => ({ n, m: marbleAt(n, s) }));
  const inFunnel = all.filter((q) => q.m.place === "funnel");
  const others = all.filter((q) => q.m.place !== "funnel");
  const tip = switchAt(s);
  const passed = (mark: string) => Math.min(sinceMark(0, mark, s), sinceMark(1, mark, s));
  const inLoop = passed("run");
  const shiver = inLoop > 26 && inLoop < 54 ? 0.35 * Math.sin(s * 2.2) : 0;
  const bell = sinceMark(1, "bell", s);
  const swing = bell < 70 ? 17 * Math.sin(bell * 0.42) * Math.exp(-bell / 22) : 0;
  const plate = (i: number) => { const q = sinceMark(1, "plates", s) - 13 - i * 24; return q >= 0 && q < 24 ? q : null; };
  const click = (mark: string, x: number, y: number, dir: number) => { const q = passed(mark); return q < 8 ? <path d={`M${x + dir * (4 + q * 0.3)} ${y - 4} l${dir * 3.4} -2.4 M${x + dir * (4.6 + q * 0.3)} ${y} h${dir * 4}`} {...line} strokeWidth="1.6" opacity={1 - q / 8} /> : null; };
  const pitch = ((LIFT.low - LIFT.high) / 600) * EVERY;
  const rise = (s * (LIFT.low - LIFT.high)) / 600;
  const crank = s * 6;
  const { x: lx, y: ly, r } = LOOPING;
  const funnel = (k: number) => { const q = Math.max(3.4, FUNNEL.rx * k); const d = 0.4 * (900 / Math.max(11, k * 62) - 900 / 62) * 0.94; return { q, y: FUNNEL.y + d }; };
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(0 ${((1 - up) * 44).toFixed(2)})`}>
      {/* back board and frame of beech */}
      <path d="M9 12 Q9 6 15 6 H187 Q193 6 193 12 V190 H9 Z" fill="#F3E3C8" {...o} strokeWidth={4.4} /><path d="M14 16 V184 M188 16 V184" stroke="#E2C9A0" strokeWidth="2.4" /><g fill="none" stroke="#E4CDA6" strokeWidth="1.3" strokeLinecap="round"><path d="M40 20 Q90 15 150 21 M52 96 Q64 92 78 96 M136 88 Q156 84 176 89 M44 124 Q58 121 70 125 M34 142 Q42 139 50 142 M128 106 Q150 102 182 107" /></g>
      <path d="M4 186 H198 V195 H4 Z" fill={WOOD} {...o} strokeWidth={4.2} /><path d="M12 190.4 H96 M112 190.4 H184" stroke={WOOD_D} strokeWidth="1.8" strokeLinecap="round" />
      {/* shadows on the board: the farther in front, the more they are shifted */}
      <g fill="#8A5A2B" opacity="0.26">{others.map(({ n, m }) => <circle key={n} cx={m.x + 3.4} cy={m.y + 4.2} r={R} />)}</g><path d={poly(RAILS.run.map((p): P2 => [p[0] + 3.4, p[1] + 7]))} fill="none" stroke="#8A5A2B" strokeWidth="1.6" opacity="0.2" />
      {/* screw lift: the thread climbs, the marbles lie on it and lean on a rod */}
      <g {...line}><Post x={LIFT.x - 6} y0={20} y1={184} w={2.6} /><path d={`M${LIFT.x} 18 V184`} strokeWidth="6.4" /><path d={`M${LIFT.x} 18 V184`} stroke="#C6CFDC" strokeWidth="3" />{range(13).map((i) => { const y = LIFT.low + 4.2 - ((i * pitch + rise) % (13 * pitch)) + pitch * 0.5; return y > 24 && y < 186 ? <g key={i}><path d={`M${LIFT.x - 7} ${y - 3} Q${LIFT.x} ${y + 3.4} ${LIFT.x + 8.4} ${y - 0.4}`} fill="none" strokeWidth="4.6" /><path d={`M${LIFT.x - 7} ${y - 3} Q${LIFT.x} ${y + 3.4} ${LIFT.x + 8.4} ${y - 0.4}`} fill="none" stroke="#FFC53D" strokeWidth="2" /></g> : null; })}
        <path d={`M${LIFT.x + 9.6} 38 V172`} strokeWidth="2.6" /><path d={`M${LIFT.x + 9.6} 38 V172`} stroke={WIRE} strokeWidth="1" />
        {/* crank wheel, driven by a weight on a cord */}
        <g transform={`translate(${LIFT.x} 17)`}><path d={`M-8 0 V${24 + 6 * Math.sin((s / LOOP) * Math.PI * 2)}`} strokeWidth="1.4" /><path d={`M-10.6 ${24 + 6 * Math.sin((s / LOOP) * Math.PI * 2)} h5.4 l1 9 h-7.4 Z`} fill="#8E99AB" strokeWidth="1.6" /><g transform={`rotate(${crank})`}><circle r="8.4" fill="#E5484D" strokeWidth="2.6" /><path d="M-6 0 H6 M0 -6 V6" stroke="#FFB3A8" strokeWidth="1.8" /><circle cx="5.4" cy="0" r="1.8" fill="#FFC53D" strokeWidth="1.2" /></g><circle r="2" fill={INK} /></g></g>
      {/* ramps on posts, wooden stops at their ends */}
      <Post x={60} y0={35} y1={29} w={2} /><Post x={128} y0={43} y1={36} w={2} /><Rail points={RAILS.first} /><path d="M160.6 30 h6 v17 h-6 Z" fill={WOOD} {...line} strokeWidth="2.4" />
      <Rail points={[...RAILS.second].reverse()} /><path d="M33.6 52 h5.4 v17 h-5.4 Z" fill={WOOD} {...line} strokeWidth="2.4" />
      {/* wires that guide the marble down to the next level */}
      <path d={`M${163} 47 Q${165} 54 158 57.6 M36 69 Q34.6 ${START - 4} 38 ${START + 5}`} fill="none" {...line} strokeWidth="2.6" /><path d={`M${163} 47 Q${165} 54 158 57.6 M36 69 Q34.6 ${START - 4} 38 ${START + 5}`} fill="none" stroke={WIRE} strokeWidth="1" />
      {/* run and loop */}
      <g transform={`translate(${shiver.toFixed(2)} 0)`}><path d={`M${lx} ${ly - r - 4} V${ly - r - 14} M${lx - 12} ${ly - r - 14} H${lx + 12}`} {...line} strokeWidth="2.8" /><Rail points={RAILS.run.filter((_, i) => i % 3 === 0 || i === RAILS.run.length - 1)} ties={4} /></g><Post x={64} y0={112} y1={184} w={2.4} /><Post x={136} y0={139} y1={184} w={2.4} />
      {/* funnel of glass: rear half, marbles, front half */}
      <g {...line}><path d={`M${FUNNEL.x + 22} ${FUNNEL.y + 4} L188 ${FUNNEL.y + 12}`} strokeWidth="3.4" /><ellipse cx={FUNNEL.x} cy={FUNNEL.y} rx={FUNNEL.rx} ry={FUNNEL.ry} fill="#CDE6F7" strokeWidth="0" opacity="0.7" />{[0.82, 0.62, 0.44, 0.3].map((k) => { const { q, y } = funnel(k); return <ellipse key={k} cx={FUNNEL.x} cy={y} rx={q} ry={q * 0.336} fill="none" stroke="#7FB2D8" strokeWidth="1.1" opacity="0.85" />; })}</g>
      {inFunnel.map(({ n, m }) => <Marble key={n} m={m} coat={COATS[n % 6]} />)}
      <g {...line}><path d={`M${poly(range(12).map((i): P2 => { const k = 1 - (i / 11) * 0.82; const { q, y } = funnel(k); return [FUNNEL.x - q, y]; })).slice(1)} L${FUNNEL.x - 4.4} ${FUNNEL.y + 32} H${FUNNEL.x + 4.4} L${range(12).map((i) => { const k = 0.18 + (i / 11) * 0.82; const { q, y } = funnel(k); return `${(FUNNEL.x + q).toFixed(2)} ${y.toFixed(2)}`; }).join("L")} A${FUNNEL.rx} ${FUNNEL.ry} 0 0 1 ${FUNNEL.x - FUNNEL.rx} ${FUNNEL.y} Z`} fill="#BFE0F7" opacity="0.42" strokeWidth="0" /><path d={`${poly(range(12).map((i): P2 => { const k = 1 - (i / 11) * 0.82; const { q, y } = funnel(k); return [FUNNEL.x - q, y]; }))} L${FUNNEL.x - 4.4} ${FUNNEL.y + 32} M${FUNNEL.x + 4.4} ${FUNNEL.y + 32} L${range(12).map((i) => { const k = 0.18 + (i / 11) * 0.82; const { q, y } = funnel(k); return `${(FUNNEL.x + q).toFixed(2)} ${y.toFixed(2)}`; }).join("L")}`} fill="none" strokeWidth="2.6" /><ellipse cx={FUNNEL.x} cy={FUNNEL.y} rx={FUNNEL.rx} ry={FUNNEL.ry} fill="none" strokeWidth="2.8" /><path d={`M${FUNNEL.x - 12} ${FUNNEL.y + 4} Q${FUNNEL.x - 8} ${FUNNEL.y + 7.6} ${FUNNEL.x - 5.4} ${FUNNEL.y + 13}`} fill="none" stroke={PAPER} strokeWidth="2.2" /></g>
      {/* sound plates on their pins, each a tone higher */}
      {PLATES.map(([x, y], i) => { const q = plate(i); const dip = q !== null && q < 8 ? 1.1 * Math.sin((q / 8) * Math.PI) : 0; const w = 7.4 - i * 0.5; return <g key={i} {...line}><path d={`M${x} ${y + 2} V${y + 7}`} strokeWidth="2.4" /><path d={`M${x - w} ${y + dip} h${2 * w} v3.2 h${-2 * w} Z`} fill={["#E5484D", "#F08A3C", "#FFC53D", "#3DA56F", "#2F7FD0"][i]} strokeWidth="1.9" />{q !== null && q < 13 && [0, 1].map((k) => <path key={k} d={`M${x - 5 - k * 2} ${y + 7 + k * 2.6 + q * 0.3} q${5 + k * 2} ${3 + k} ${10 + k * 4} 0`} fill="none" strokeWidth="1.3" opacity={1 - q / 13} />)}</g>; })}
      <path d="M58 171.6 L138 146.4" {...line} strokeWidth="3" /><path d="M58 171.6 L138 146.4" stroke={WOOD_D} strokeWidth="1.2" />
      {/* bell */}
      <g {...line}><path d={`M${BELL.x - 9} ${BELL.y + 32} V${BELL.y - 12} Q${BELL.x - 9} ${BELL.y - 17} ${BELL.x - 3} ${BELL.y - 17} H${BELL.x}`} fill="none" strokeWidth="4.4" /><path d={`M${BELL.x - 9} ${BELL.y + 32} V${BELL.y - 12} Q${BELL.x - 9} ${BELL.y - 17} ${BELL.x - 3} ${BELL.y - 17} H${BELL.x}`} fill="none" stroke={WOOD_D} strokeWidth="1.8" /><g transform={`rotate(${swing.toFixed(2)} ${BELL.x} ${BELL.y - 17})`}><path d={`M${BELL.x} ${BELL.y - 17} v3`} strokeWidth="2" /><path d={`M${BELL.x - 8} ${BELL.y + 2} Q${BELL.x - 6} ${BELL.y - 1} ${BELL.x - 5.4} ${BELL.y - 6} Q${BELL.x - 4.8} ${BELL.y - 14} ${BELL.x} ${BELL.y - 14} Q${BELL.x + 4.8} ${BELL.y - 14} ${BELL.x + 5.4} ${BELL.y - 6} Q${BELL.x + 6} ${BELL.y - 1} ${BELL.x + 8} ${BELL.y + 2} Z`} fill="#FFC53D" strokeWidth="2.4" /><path d={`M${BELL.x - 2.6} ${BELL.y - 9} q0.4 -2.6 2 -3`} fill="none" stroke={PAPER} strokeWidth="1.5" /><circle cx={BELL.x} cy={BELL.y + 4} r="1.9" fill={INK} /></g>{bell < 30 && [0, 1].map((k) => <path key={k} d={`M${BELL.x + 12 + k * 3.6} ${BELL.y - 12 - k * 1.6} q${3 + k} ${5 + k} 0 ${10 + k * 3}`} fill="none" strokeWidth="1.6" opacity={1 - bell / 30} />)}</g>
      {/* way home */}
      <Rail points={[...RAILS.home].reverse()} ties={5} />
      {/* seesaw switch */}
      <g transform={`translate(${SWITCH.x - 2} ${SWITCH.y + 9}) rotate(${tip.toFixed(2)})`} {...line}><path d="M-13 -2.6 H13 V1 H-13 Z" fill="#2F7FD0" strokeWidth="2.2" /><path d="M-1.8 -2.6 V-14 H1.8 V-2.6 Z" fill="#5C9BE8" strokeWidth="1.9" /></g><circle cx={SWITCH.x - 2} cy={SWITCH.y + 9} r="2.4" fill="#FFC53D" {...line} strokeWidth="1.5" />
      {others.map(({ n, m }) => <Marble key={n} m={m} coat={COATS[n % 6]} />)}
      {click("stop1", 156, 41, 1)}{click("stop2", 44, 63, -1)}{click("switch", 154, 120, 1)}
    </g>
  );
};
