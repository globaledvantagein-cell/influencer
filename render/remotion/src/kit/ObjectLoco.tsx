import { BEATS, GEAR, cocksAt, gearAt, jerkAt, notchAt, sandAt, slipAt, steamAt, turnsAt, wayAt } from "./locoMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";

/**
 * A small steam engine leaves a halt in the morning: hiss, slipping wheels, sand, then beat after beat. Every rod of the
 * outside gear moves as it must (locoMotion.ts); a puff leaves the chimney at each beat of the cylinders. The cab is
 * empty; a clockwork moves the regulator. No railway's name anywhere.
 */
const [L, T, W, H] = [8, 8, 184, 184];
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const K = 0.94; // gear units to picture units
const RAIL = 168;
const AXLE: P2 = [80, RAIL - 15 * K];
const AXLES = [48.5, 80, 111.5];
const UNIT = 27; // picture units per metre of the way
const at = ([x, y]: P2): P2 => [AXLE[0] + x * K, AXLE[1] - y * K];
const GREEN = "#2E7D54";
const GREEN_D = "#1F5A3C";
const RED = "#E04A3C";
const STEEL = "#D5DCE7";

const Rod = ({ a, b, w = 3, fill = STEEL }: { a: P2; b: P2; w?: number; fill?: string }) => <g><path d={`M${a[0].toFixed(2)} ${a[1].toFixed(2)} L${b[0].toFixed(2)} ${b[1].toFixed(2)}`} stroke={INK} strokeWidth={w + 2} strokeLinecap="round" /><path d={`M${a[0].toFixed(2)} ${a[1].toFixed(2)} L${b[0].toFixed(2)} ${b[1].toFixed(2)}`} stroke={fill} strokeWidth={w * 0.72} strokeLinecap="round" /></g>;
const Pin = ({ p, r = 1.7 }: { p: P2; r?: number }) => <circle cx={p[0].toFixed(2)} cy={p[1].toFixed(2)} r={r} fill="#FFC53D" stroke={INK} strokeWidth="1" />;
const Wheel = ({ x, turn }: { x: number; turn: number }) => (
  <g transform={`translate(${x} ${AXLE[1]}) rotate(${turn.toFixed(2)})`} {...line}><circle r={15 * K} fill="#C6CFDC" strokeWidth="2.4" /><circle r={12.4 * K} fill="#5E1F1A" strokeWidth="1.2" />{range(10).map((i) => <path key={i} d={`M0 0 L0 ${-12 * K}`} stroke={RED} strokeWidth="1.9" transform={`rotate(${i * 36})`} />)}<path d={`M${-11.9 * K} -3.6 A${12.4 * K} ${12.4 * K} 0 0 0 ${-11.9 * K} 3.6 Q${-8.6 * K} 0 ${-11.9 * K} -3.6 Z`} fill={RED} strokeWidth="1.2" /><circle cx={7.5 * K} r="3.4" fill={RED} strokeWidth="1.2" /><circle r="3.6" fill={RED} strokeWidth="1.4" /><circle r="1.5" fill={STEEL} strokeWidth="0.8" /></g>
);

export const LocoObject: Draw = ({ t }) => {
  const up = back(t, 0, 13);
  const turn = turnsAt(t) * 360;
  const way = wayAt(t) * UNIT;
  const steam = steamAt(t);
  const slip = slipAt(t) * 30;
  const sand = sandAt(t);
  const cocks = cocksAt(t);
  const g = gearAt(turn % 360, notchAt(t));
  const speed = (wayAt(t + 0.5) - wayAt(t - 0.5)) * UNIT;
  const nod = 0.35 * steam * Math.cos((turn * Math.PI) / 90) * Math.min(1, t / 40);
  const jerk = jerkAt(t) + (t > 88 && t < 96 ? -0.6 * Math.sin((t - 88) * 0.9) : 0);
  const X = (x: number, depth = 1) => x - way * depth;
  const beatAge = BEATS.reduce((m, b) => (b <= t ? t - b : m), 99);
  const last = Math.exp(-beatAge / 4) * steam;
  const puffs = BEATS.filter((b) => b <= t && t - b < 74).map((b, i) => { const a = t - b; const strong = 0.55 + 0.45 * steamAt(b); const back_ = (wayAt(t) - wayAt(b)) * UNIT; return { key: b, x: 157 - back_ * 0.92 + Math.sin(b * 1.7 + a * 0.05) * a * 0.09, y: 58 - 46 * (1 - 0.9 ** a) * strong - a * 0.1, r: (3.6 + 11 * (1 - Math.exp(-a / 15))) * strong, a, i }; });
  const roar = Math.min(1, Math.max(0, (slip - 0.55) / 0.6)) * (t < 94 ? 1 : 0);
  const [pin, ecc, tail, block, top, foot, arm] = [g.pin, g.ecc, g.tail, g.block, g.top, g.foot, g.arm].map(at);
  const cross = at([g.cross, 0]);
  const valve = at([g.valve, GEAR.valve]);
  const pivot = at(GEAR.pivot);
  const other = at([GEAR.crank * Math.cos(((turn - 90) * Math.PI) / 180), -GEAR.crank * Math.sin(((turn - 90) * Math.PI) / 180)]);
  const bend = (px: number, k: number) => (((px % k) + k) % k);
  const [cylX, cylY] = at([64, 0]);
  return (
    <g opacity={ease(t, 0, 5)} transform={`translate(100 100) scale(${(0.72 + 0.28 * up).toFixed(4)}) translate(-100 -100)`}>
      <defs><linearGradient id="loco-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A9CDF2" /><stop offset="0.65" stopColor="#FFE9D0" /><stop offset="1" stopColor="#FFF6E8" /></linearGradient><clipPath id="loco-frame"><rect x={L} y={T} width={W} height={H} rx="15" /></clipPath></defs>
      <g clipPath="url(#loco-frame)">
        <rect x={L} y={T} width={W} height={H} fill="url(#loco-sky)" /><circle cx="46" cy="52" r="17" fill="#FFF3C4" opacity="0.7" /><circle cx="46" cy="52" r="10.4" fill="#FFD75E" />
        {/* land in three depths */}
        <path d={`M-10 150 V104 ${range(9).map((i) => `q${22} ${-16 - (i % 3) * 7} 44 0`).join(" ")} V150 Z`} fill="#A9C9D6" transform={`translate(${(-bend(way * 0.08, 132)).toFixed(2)} 0)`} /><path d={`M-10 160 V122 ${range(11).map((i) => `q18 ${-9 - (i % 2) * 7} 36 0`).join(" ")} V160 Z`} fill="#93C392" transform={`translate(${(-bend(way * 0.26, 72)).toFixed(2)} 0)`} />
        {range(9).map((i) => { const x = bend(i * 47 + 20 - way * 0.5, 423) - 60; const isHouse = i % 4 === 2; return x > -30 && x < 215 ? (isHouse ? <g key={i} transform={`translate(${x.toFixed(2)} 0)`} {...line} strokeWidth="1.8"><path d="M0 146 V126 H24 V146 Z" fill="#FFF1D8" /><path d="M-3 126 L6 114 H18 L27 126 Z" fill="#C4513B" /><path d="M4 131 h5 v5 h-5 Z M15 131 h5 v5 h-5 Z" fill="#8FC4F5" strokeWidth="1.1" /></g> : <g key={i} transform={`translate(${x.toFixed(2)} 0)`} {...line} strokeWidth="1.8"><path d="M0 148 V132" strokeWidth="3" /><path d={`M-10 134 C-17 126 -11 114 -5 114 C-2 106 9 108 9 116 C17 118 16 132 8 134 C2 138 -5 138 -10 134 Z`} fill={i % 2 ? "#5FA96B" : "#4F9B62"} /></g>) : null; })}
        <rect x="0" y="147" width="200" height="26" fill="#86BB84" />{range(14).map((i) => { const x = bend(i * 19 - way * 0.94, 266) - 24; return <path key={i} d={`M${x.toFixed(2)} 164 q-1 -4 -2.6 -5 M${x.toFixed(2)} 164 v-6 M${x.toFixed(2)} 164 q1 -4 2.6 -5`} fill="none" stroke="#4F9B62" strokeWidth="1.3" strokeLinecap="round" />; })}
        {/* the halt: platform with milk cans, lamp and bench; it stays behind */}
        {X(0) > -230 && <g transform={`translate(${X(0).toFixed(2)} 0)`} {...line}><path d="M-60 152 H150 V160 H-60 Z" fill="#C9BFAE" strokeWidth="2.2" /><path d="M-60 154.6 H150" stroke="#EFE8DA" strokeWidth="1.6" /><path d="M14 152 V112 M14 112 q0 -5 6 -5" fill="none" strokeWidth="2.6" /><path d="M16 107 h9 l-1.6 7 h-5.8 Z" fill="#FFE9A8" strokeWidth="1.7" /><path d="M-20 152 V126 H4 V152 Z" fill="#8A552F" strokeWidth="2.2" /><path d="M-25 127 L-8 116 L9 127 Z" fill="#C4513B" strokeWidth="2.2" /></g>}
        {/* signal: its arm drops, that is the sign to start */}
        {X(186) > -10 && <g transform={`translate(${X(186).toFixed(2)} 0)`} {...line}><path d="M0 160 V74" strokeWidth="4.4" /><path d="M0 160 V74" stroke="#F4F7FC" strokeWidth="1.8" /><g transform={`rotate(${(() => { const q = Math.max(0, t - 16); return q > 0 ? 42 * (1 - Math.exp(-q / 3) * Math.cos(q * 0.7)) : 0; })().toFixed(1)} 0 80)`}><path d="M-3 77 H-24 V83 H-3 Z" fill={RED} strokeWidth="1.9" /><path d="M-20 77 V83" stroke={PAPER} strokeWidth="2" /></g><circle cx="0" cy="80" r="3" fill="#33373F" strokeWidth="1.4" /></g>}
        {range(4).map((i) => { const x = bend(i * 92 + 60 - way * 0.86, 368) - 60; return x > -20 && x < 210 && way > 60 ? <g key={i} opacity={Math.min(1, (way - 60) / 40)} {...line}><path d={`M${x} 160 V84 M${x - 7} 90 h14`} strokeWidth="2.2" /></g> : null; })}
        {/* smoke behind the chimney */}
        {puffs.map((p) => <g key={p.key}><circle cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={(p.r + 0.9).toFixed(2)} fill="#8E99AB" opacity={0.7 * Math.min(1, (74 - p.a) / 34)} /><circle cx={p.x.toFixed(2)} cy={p.y.toFixed(2)} r={p.r.toFixed(2)} fill="#EDF1F7" opacity={Math.min(1, (74 - p.a) / 34)} /><circle cx={(p.x - p.r * 0.25).toFixed(2)} cy={(p.y - p.r * 0.3).toFixed(2)} r={(p.r * 0.6).toFixed(2)} fill={PAPER} opacity={Math.min(1, (74 - p.a) / 34)} /></g>)}
        {roar > 0.02 && range(7).map((i) => { const k = (t * 0.13 + i / 7) % 1; return <circle key={i} cx={157 + Math.sin(i * 2.3 + t * 0.6) * 3 * (0.4 + k)} cy={60 - 48 * k} r={3.4 + 7 * k} fill={i % 3 ? "#D9E0EA" : "#B9C4D3"} stroke="#8E99AB" strokeWidth="0.8" opacity={roar * (1 - k * 0.7)} />; })}
        {roar > 0.1 && range(5).map((i) => { const k = (t * 0.06 + i * 0.21) % 1; return <circle key={i} cx={157 + (i - 2) * 7 * k} cy={58 - 40 * k + 58 * k * k} r="1" fill="#FF8A3C" opacity={roar * (1 - k)} />; })}
        {/* track: ballast, sleepers, rail */}
        <path d={`M-4 ${RAIL + 2} H204 V200 H-4 Z`} fill="#B9AD9B" {...line} strokeWidth="2" />{range(17).map((i) => { const x = bend(i * 14 - way, 238) - 18; return <path key={i} d={`M${x.toFixed(2)} ${RAIL + 3} h8 v4.6 h-8 Z`} fill="#7A5638" {...line} strokeWidth="1.4" />; })}{range(26).map((i) => <circle key={i} cx={(bend(i * 9.4 - way, 244) - 20).toFixed(2)} cy={RAIL + 12 + rnd(i, 3) * 14} r={1 + rnd(i, 4) * 1.4} fill="#958A79" />)}<path d={`M-4 ${RAIL + 1.6} H204`} stroke={INK} strokeWidth="5" /><path d={`M-4 ${RAIL + 1} H204`} stroke={STEEL} strokeWidth="1.8" />
        <g transform={`translate(${jerk.toFixed(2)} ${nod.toFixed(2)})`}>
          {/* wagon behind */}
          <g {...line}><path d="M-40 154 V118 H9 V154 Z" fill="#C98A4E" strokeWidth="2.8" /><path d="M-6 118 V154 M-20 118 V154 M-40 130 H9 M-40 142 H9" strokeWidth="1.3" /><path d="M9 146 H20" strokeWidth="4" /></g>
          {/* other side of the gear, a quarter turn ahead, dark behind the wheels */}
          <path d={`M${other[0] - 31.5} ${other[1]} H${other[0] + 31.5}`} stroke="#3A2320" strokeWidth="4" strokeLinecap="round" />
          {AXLES.map((x) => <Wheel key={x} x={x} turn={turn} />)}
          {/* frame, buffer beams, steps */}
          <path d="M20 138 H172 V145 H20 Z" fill={RED} {...line} strokeWidth="2.6" /><path d="M170 134 H177 V152 H170 Z M16 134 H22 V152 H16 Z" fill={RED} {...line} strokeWidth="2.4" /><path d="M177 140 h6 M183 136 v8 M16 140 h-5" {...line} strokeWidth="3.4" /><path d="M28 145 V158 H38 V145 M27 152 H39" fill="none" {...line} strokeWidth="2.2" />
          {/* boiler with bands, smokebox, chimney, domes */}
          <g {...line}><path d="M66 98 H150 V134 H66 Z" fill={GREEN} strokeWidth="3" /><path d="M66 128 H150 V134 H66 Z" fill={GREEN_D} stroke="none" /><path d="M66 103 H148" stroke="#8CCBA8" strokeWidth="2.2" />{[90, 112, 134].map((x) => <path key={x} d={`M${x} 98 V134`} stroke="#FFC53D" strokeWidth="1.8" />)}<path d="M148 95 H166 Q171 95 171 100 V133 Q171 138 166 138 H148 Z" fill="#33373F" strokeWidth="3" /><path d="M171 104 q4 12 0 24" fill="#4B5260" strokeWidth="2" /><path d="M150.6 95 L152 66 H149.6 L148 58 H166 L164.4 66 H162 L163.4 95 Z" fill="#33373F" strokeWidth="2.8" /><path d="M147.6 58 H166.4" stroke="#FFC53D" strokeWidth="2.4" /><path d="M155 70 V91" stroke="#6B7484" strokeWidth="1.8" />
            <path d="M94 98 V88 Q94 79 101.6 79 Q109 79 109 88 V98 Z" fill="#FFC53D" strokeWidth="2.6" /><path d="M97.6 95 V88 Q97.6 83 100.6 82.6" fill="none" stroke="#FFF0BC" strokeWidth="1.8" /><path d="M121 98 V90 Q121 84 128 84 Q135 84 135 90 V98 Z" fill={GREEN} strokeWidth="2.6" /><path d="M125 84 h6" strokeWidth="3" /><path d="M101.6 79 v-4 M99 75 h5.2" strokeWidth="2" /></g>
          {/* safety valve sings, sand pipe */}
          {range(3).map((i) => { const k = (t * 0.05 + i / 3) % 1; return <circle key={i} cx={102 - speed * 6 * k + Math.sin(t * 0.3 + i) * 1.4} cy={73 - 13 * k} r={1 + 2.8 * k} fill={PAPER} stroke="#B9C4D3" strokeWidth="0.6" opacity={(1 - k) * 0.75} />; })}<path d={`M124 98 V138 L99.4 ${RAIL - 6}`} fill="none" {...line} strokeWidth="3.4" /><path d={`M124 98 V138 L99.4 ${RAIL - 6}`} fill="none" stroke="#C6CFDC" strokeWidth="1.3" />
          {sand > 0.02 && range(8).map((i) => { const k = (t * 0.17 + i / 8) % 1; return <circle key={i} cx={99 - 4 * k + (i % 3) - 1} cy={RAIL - 6 + 6.4 * k} r="0.9" fill="#E9C178" stroke="#A8803C" strokeWidth="0.3" opacity={sand} />; })}{sand > 0.1 && <path d={`M84 ${RAIL - 0.6} q8 -3 14 0`} fill="none" stroke="#E9C178" strokeWidth="2.4" strokeLinecap="round" opacity={sand} />}
          {/* side tank with a number, cab */}
          <g {...line}><path d="M62 106 H104 V138 H62 Z" fill={GREEN} strokeWidth="2.8" /><path d="M65.4 109.4 H100.6 V134.6 H65.4 Z" fill="none" stroke="#FFC53D" strokeWidth="1.3" /><path d="M75 115 h16 v13 h-16 Z" fill={RED} strokeWidth="1.8" /><path d="M79.6 118 h7 l-4 8" fill="none" stroke="#FFF0BC" strokeWidth="2.4" />
            <path d="M22 138 V78 H66 V138 Z" fill={GREEN} strokeWidth="3" /><path d="M17 78 Q44 66 71 78 V82 H17 Z" fill="#33373F" strokeWidth="2.8" /><path d="M30 86 H56 V108 H30 Z" fill="#24344F" strokeWidth="2.2" /><path d="M59 87 h4.6 v10 h-4.6 Z" fill="#8FC4F5" strokeWidth="1.5" /><path d="M26 112 H62 V134 H26 Z" fill="none" stroke="#FFC53D" strokeWidth="1.3" /><path d="M50 108 V97 M46.6 104 h8" strokeWidth="1.8" stroke="#C6CFDC" /><g transform={`rotate(${(34 * steam).toFixed(1)} 50 97)`}><path d="M50 97 L40 93" stroke={RED} strokeWidth="2.4" /></g></g>
          {/* glow of the fire under the grate, stronger at every beat */}
          <path d="M34 146 H60 L56 151 H38 Z" fill="#FF8A3C" opacity={0.35 + 0.3 * last} />
          {/* cylinder with steam chest */}
          <g {...line}><path d={`M${cylX - 1} ${cylY - 8.6} H${cylX + 25} V${cylY + 7} H${cylX - 1} Z`} fill={GREEN} strokeWidth="2.6" /><path d={`M${cylX + 1} ${valve[1] - 4.4} H${cylX + 23} V${cylY - 8.6} H${cylX + 1} Z`} fill={GREEN_D} strokeWidth="2.2" /><path d={`M${cylX + 4} ${cylY - 8.6} V${cylY + 7} M${cylX + 20} ${cylY - 8.6} V${cylY + 7}`} stroke="#FFC53D" strokeWidth="1.4" /></g>
          {/* slide bars, link and its bracket */}
          <path d={`M${at([36, 0])[0]} ${cylY - 5} H${cylX} M${at([36, 0])[0]} ${cylY + 5} H${cylX}`} {...line} strokeWidth="2.6" /><path d={`M${pivot[0] - 5} 138 H${pivot[0] + 5} L${pivot[0]} ${pivot[1]} Z`} fill={RED} {...line} strokeWidth="1.8" />
          {/* gear from the back to the front */}
          <Rod a={[pivot[0] + (pivot[0] - tail[0]) * 0.78, pivot[1] + (pivot[1] - tail[1]) * 0.78]} b={tail} w={4.4} /><Rod a={ecc} b={tail} w={2} /><Rod a={block} b={top} w={2.2} /><path d={`M${valve[0]} ${valve[1]} H${cylX + 3}`} {...line} strokeWidth="3.2" /><path d={`M${valve[0]} ${valve[1]} H${cylX + 3}`} stroke={STEEL} strokeWidth="1.3" /><Rod a={top} b={foot} w={2.4} /><Rod a={foot} b={arm} w={1.7} />
          <path d={`M${cross[0]} ${cross[1]} H${cylX + 2}`} {...line} strokeWidth="4" /><path d={`M${cross[0]} ${cross[1]} H${cylX + 2}`} stroke={STEEL} strokeWidth="1.8" /><path d={`M${cross[0] - 4} ${cross[1] - 4.4} h8.4 v8.8 h-8.4 Z`} fill="#8E99AB" {...line} strokeWidth="1.9" />
          {/* coupling rod stays level, connecting rod, return crank */}
          <Rod a={[pin[0] - 31.5, pin[1]]} b={[pin[0] + 31.5, pin[1]]} w={4} fill={RED} />{[-31.5, 31.5].map((d) => <Pin key={d} p={[pin[0] + d, pin[1]]} r={2.4} />)}<Rod a={pin} b={cross} w={4.4} fill={RED} /><Rod a={pin} b={ecc} w={2.6} />
          {[ecc, tail, pivot, block, top, foot, arm].map((p, i) => <Pin key={i} p={p} r={1.4} />)}<Pin p={pin} r={2.8} /><Pin p={cross} r={2} /><Pin p={valve} r={1.4} />
          {/* lamps */}
          <g {...line}><circle cx="174.6" cy="129" r="3.4" fill="#FFF0BC" strokeWidth="1.9" /><path d="M172.6 125.4 h4" strokeWidth="2" /></g>
        </g>
        {/* drain cocks blow flat clouds in the rhythm of the beats */}
        {cocks > 0.02 && range(8).map((i) => { const k = (t * 0.055 + i / 8) % 1; const s = i % 2 ? 1 : -1; return <circle key={i} cx={cylX + (s > 0 ? 22 : 2) + s * k * 26} cy={cylY + 10 + 3 * k + Math.sin(i * 3 + t * 0.2) * 1.4} r={1.8 + 6 * k} fill={PAPER} stroke="#B9C4D3" strokeWidth="0.8" opacity={cocks * (1 - k) * (0.55 + 0.45 * last)} />; })}
        {/* wheels that race: short lines round the rim */}
        {roar > 0.1 && AXLES.map((x) => <path key={x} d={`M${x - 15.5} ${RAIL - 3} q-4 -3 -4.6 -8 M${x + 15.5} ${RAIL - 25} q4 3 4.6 8`} fill="none" {...line} strokeWidth="1.5" opacity={roar * 0.8} />)}
      </g>
      <rect x={L} y={T} width={W} height={H} rx="15" fill="none" {...o} />
    </g>
  );
};
