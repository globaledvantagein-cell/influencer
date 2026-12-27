import { BEGIN, type Case, DOWN, FLOOR, HIGH, LOOP, RIDE, UP, brakeAt, cabinAt, caseAt, dingAt, doorAt, floorAt, nextCaseAt, part } from "./elevatorMotion";
import { type Draw, INK, PAPER, back, ease, o } from "./objectStyle";
import { during, soften, tint } from "./softSteps";
import { Own } from "./ownIds";

/**
 * A house cut open: a suitcase rolls into the elevator in the hall and rides up to the office on the third floor. In the
 * shaft: rails, five ropes over the grooved wheel, the counterweight that comes down while the cabin goes up, the hanging
 * cable, buffers in the pit. The rooms tell their own small stories; nobody is in them. Motion: elevatorMotion.ts.
 */
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const M = 32 / FLOOR; // units per metre
const GROUND = 184;
const floor = (k: number) => GROUND - 32 * k;
const [S0, S1] = [84, 120]; // shaft
const CAB = 88; // left side of the cabin
const WALLS = [["#FFE9C6", "#DCEBFA"], ["#D7EFE0", "#FFF1D2"], ["#FBDDD0", "#E3E0F5"], ["#DCEBFA", "#FFE9C6"], ["#E3E0F5", "#D7EFE0"]];

const Suitcase = ({ c }: { c: Case }) => (
  <g transform={`translate(${(S0 - c.x).toFixed(2)} ${(GROUND - c.y * M - 1.6).toFixed(2)})`} {...line}><path d="M3.4 -15.6 V-22 H7.4" fill="none" strokeWidth="1.9" /><path d="M-6 -15.4 H6 V-2.4 H-6 Z" fill="#1F6FEB" strokeWidth="2" /><path d="M-2.4 -15 V-3 M2.4 -15 V-3" stroke="#8AB4F8" strokeWidth="1.2" /><path d="M-3 -10.6 h6 v3.4 h-6 Z" fill="#FFC53D" strokeWidth="1.1" />{[-4, 4].map((x) => <g key={x} transform={`translate(${x} -1) rotate(${(-c.turn * 34).toFixed(3)})`}><circle r="1.7" fill="#33373F" strokeWidth="0.9" /><path d="M-1 0 H1" stroke="#C6CFDC" strokeWidth="0.8" /></g>)}</g>
);

export const ElevatorObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const y = GROUND - cabinAt(s) * M;
  const open = doorAt(s);
  const here = floorAt(s);
  const weight = GROUND - 9.8 - (FLOOR * HIGH - cabinAt(s)) * M; // foot of the counterweight
  const wheel = (cabinAt(s) * M * 57.3) / 7;
  const brake = brakeAt(s);
  const ding = dingAt(s);
  const [rises, sinks] = [UP, DOWN].map((a) => during(s, a - 14, a + RIDE + 4, 12));
  const tick = part(s, 224, 244) * (1 - part(s, 304, 322));
  const case1 = caseAt(s);
  const case2 = nextCaseAt(s);
  const steam = (x: number, y0: number) => range(3).map((i) => { const k = (s / 42 + i / 3) % 1; return <path key={i} d={`M${x + i * 2 - 2} ${y0 - k * 9} q1.6 -1.8 0 -3.6`} fill="none" stroke="#A9B5CC" strokeWidth="1.2" strokeLinecap="round" opacity={Math.sin(k * Math.PI)} />; });
  const room = (k: number, side: 0 | 1, node: React.ReactNode) => <g key={`${k}${side}`} transform={`translate(${side ? S1 + 3 : 15} ${floor(k)})`} {...line} strokeWidth="1.6">{node}</g>;
  return (
    <g opacity={ease(time, 0, 5)} transform={`translate(0 ${((1 - up) * 44).toFixed(2)})`}>
      {/* house: roof, walls, floors */}
      <path d={`M10 ${GROUND + 8} V24 H190 V${GROUND + 8} Z`} fill="#C4704A" {...o} strokeWidth={4.4} /><path d={`M78 24 V6 Q78 3 81 3 H123 Q126 3 126 6 V24 Z`} fill="#DDE3EC" {...line} strokeWidth="3.6" /><path d="M5 24 H195" {...line} strokeWidth="6.4" /><path d="M7 23.4 H193" stroke="#7C8695" strokeWidth="2" strokeLinecap="round" />
      {range(5).map((k) => <g key={k}><path d={`M15 ${floor(k) - 29} H${S0 - 3} V${floor(k)} H15 Z`} fill={WALLS[k][0]} /><path d={`M${S1 + 3} ${floor(k) - 29} H185 V${floor(k)} H${S1 + 3} Z`} fill={WALLS[k][1]} /><path d={`M15 ${floor(k)} H${S0 - 3} M${S1 + 3} ${floor(k)} H185 M15 ${floor(k) - 29} H${S0 - 3} M${S1 + 3} ${floor(k) - 29} H185`} {...line} strokeWidth="2.2" /></g>)}
      {/* ground floor: letter boxes and bicycle; parcels on a roller belt */}
      {room(0, 0, <><path d="M12 -22 h13 v9 h-13 Z M16.3 -22 v9 M20.6 -22 v9 M12 -17.5 h13" fill="#C6CFDC" strokeWidth="1.2" /><path d="M-1 0 V-21 H7 V0" fill="#8A552F" strokeWidth="1.9" /><circle cx="5" cy="-10" r="0.9" fill="#FFC53D" strokeWidth="0.8" /><path d="M43 -26 h9" strokeWidth="1.6" /><path d="M44 -26 l-2 5 h11 l-2 -5 Z" fill="#FFE08A" strokeWidth="1.3" /></>)}
      {room(0, 1, <><path d="M4 -9 H54 M4 -5 H54" strokeWidth="1.5" />{range(9).map((i) => <circle key={i} cx={6 + i * 6} cy="-7" r="1.8" fill="#C6CFDC" strokeWidth="1" />)}<path d="M8 -5 V0 M50 -5 V0" strokeWidth="1.8" />{range(3).map((i) => { const x = 8 + ((s * 0.14 + i * 19) % 57); return x < 52 ? <g key={i} opacity={during(x, 7.6, 52, 4)}><path d={`M${x - 4} -9.4 v-7 h8.4 v7 Z`} fill={["#D9A066", "#E9C791", "#C98A4E"][i]} strokeWidth="1.4" /><path d={`M${x} -16.4 v7`} strokeWidth="0.8" /></g> : null; })}</>)}
      {/* first floor: laundry; kitchen */}
      {room(1, 0, <><path d="M5 0 V-15 H18 V0 Z" fill="#F4F7FC" /><circle cx="11.5" cy="-7" r="4.4" fill="#8FC4F5" strokeWidth="1.3" /><g transform={`rotate(${s * (30 / 7)} 11.5 -7)`}><path d="M9 -7 q2.5 -2.4 5 0" fill="none" stroke="#E5484D" strokeWidth="1.8" /></g><path d="M23 -23 Q40 -19 58 -23" fill="none" strokeWidth="1.1" />{range(4).map((i) => <path key={i} d={`M${27 + i * 7.4} ${-21.4 + Math.sin((i + 1) * 0.7)} h5.4 v${8 + (i % 2) * 2} h-5.4 Z`} fill={["#E5484D", "#FFC53D", "#5CA0F2", "#6DB57E"][i]} strokeWidth="1.2" transform={`rotate(${Math.sin(s / 14 + i) * 2} ${30 + i * 7.4} -21)`} />)}</>)}
      {room(1, 1, <><path d="M5 0 V-11 H32 V0 Z" fill="#6DB57E" /><path d="M3.6 -11 H33.4" strokeWidth="2.6" /><path d="M10 -11 v-6 h10 v6 Z M7.6 -15.4 h2.4 M20 -15.4 h2.4" fill="#E5484D" strokeWidth="1.4" />{steam(15, -18)}<path d="M41 0 V-23 H54 V0 Z M41 -13 H54 M43.6 -19 v3 M43.6 -10 v4" fill="#DDE8F6" strokeWidth="1.5" /></>)}
      {/* second floor: living room; window seat with plant */}
      {room(2, 0, <><path d="M8 0 V-9 Q8 -12 11 -12 H34 Q37 -12 37 -9 V0 Z" fill="#7D6BC9" /><path d="M8 -5.4 H37 M22.5 -12 V-5.4" strokeWidth="1.1" /><path d="M46 0 V-19 M42.4 -19 L44 -25 H50 L51.6 -19 Z" fill="#FFE08A" strokeWidth="1.6" /><path d="M14 -25 h13 v8 h-13 Z" fill="#8FC4F5" strokeWidth="1.3" /><path d="M14 -17 l4 -5 l3 3 l2 -2 l4 4 Z" fill="#4F9B62" strokeWidth="0.9" /></>)}
      {room(2, 1, <><path d="M6 -7 H25 V-25 H6 Z M15.5 -7 V-25" fill="#BFE0FA" strokeWidth="1.6" /><path d="M4 0 V-6 H27 V0 Z" fill="#E9C791" /><path d="M33 0 V-24 H52 V0 Z M33 -16 H52 M33 -8 H52" fill="#B97F48" />{range(9).map((i) => <path key={i} d={`M${35.4 + (i % 5) * 3.2} ${-16.6 + Math.floor(i / 5) * 8} v-${5 - (i % 3) * 0.7}`} stroke={["#E5484D", "#1F6FEB", "#FFC53D", "#6DB57E"][i % 4]} strokeWidth="2.2" strokeLinecap="butt" />)}<path d="M44 -24 v-3 M44 -27 q-4 0 -4 -3 q4 0 4 3 q0 -4 4 -4 q0 4 -4 4" fill="#57AE62" strokeWidth="1" /></>)}
      {/* third floor: the office where the suitcase arrives */}
      {room(3, 0, <><path d="M-1 0 V-21 H6 V0" fill="#24344F" strokeWidth="1.9" /><path d="M12 -13 H28 M14 -13 V0 M26 -13 V0" strokeWidth="2" /><path d="M16 -14 V-22 H26 V-14 Z" fill="#CFE6FA" strokeWidth="1.4" /><path d={`M18 -16 l2 -2.4 l2 1.4 l2.6 -3.4`} fill="none" stroke="#2BAA6B" strokeWidth="1.4" /><path d="M40 -26 h16 v10 h-16 Z" fill={PAPER} strokeWidth="1.3" /><path d="M43 -18 v-2.4 M46.4 -18 v-4 M49.8 -18 v-5 M53 -18 v-6.4" stroke="#1F6FEB" strokeWidth="1.9" strokeLinecap="butt" /></>)}
      {room(3, 1, <><path d="M6 -12 H46 M10 -12 V0 M42 -12 V0" strokeWidth="2.2" />{[14, 26, 38].map((x) => <path key={x} d={`M${x - 3} 0 V-7 M${x - 3} -7 h6 M${x + 3} 0 V-7 M${x + 3} -7 v-8`} strokeWidth="1.6" />)}<path d="M18 -12.6 h7 v-1.6 h-7 Z M29 -12.6 v-3.4 h3.4 v3.4 Z" fill={PAPER} strokeWidth="1.1" />{steam(30.6, -17)}<path d="M12 -27 v4 M26 -27 v4 M40 -27 v4" strokeWidth="1.2" />{[12, 26, 40].map((x) => <path key={x} d={`M${x - 3} -20 L${x - 1.6} -23 H${x + 1.6} L${x + 3} -20 Z`} fill="#FFC53D" strokeWidth="1.1" />)}</>)}
      {/* under the roof: bedroom; telescope at the window */}
      {room(4, 0, <><path d="M8 0 V-14 M8 -4 H40 V0 M8 -8 H40 V-4" strokeWidth="2" /><path d="M10 -8 H38 V-4.6 H10 Z" fill="#5CA0F2" strokeWidth="1.3" /><path d="M10 -8 q0 -3.6 5 -3.6 q4 0 4 3.6 Z" fill={PAPER} strokeWidth="1.3" /><path d="M48 0 V-9 H57 V0 Z" fill="#B97F48" /><path d="M52 -9 v-5 M49 -14 l1.4 -4 h4 l1.4 4 Z" fill="#FFE08A" strokeWidth="1.3" /></>)}
      {room(4, 1, <><circle cx="42" cy="-16" r="9" fill="#BFE0FA" strokeWidth="1.9" /><path d="M42 -25 V-7 M33 -16 H51" strokeWidth="1.1" /><path d="M16 0 L21 -10 L26 0 M21 -10 V0" strokeWidth="1.7" fill="none" /><path d="M12 -8 L31 -16.6 L32.6 -13 L13.4 -5 Z" fill="#E5484D" strokeWidth="1.6" /></>)}
      {/* shaft: dark, numbers on the wall, rails with brackets, pit with buffers */}
      <path d={`M${S0 - 2.4} 24 V${GROUND + 8} H${S1 + 2.4} V24 Z`} fill="#4B5568" {...line} strokeWidth="3" />{range(5).map((k) => <text key={k} x="101" y={floor(k) - 12} textAnchor="middle" fontSize="10" fontWeight="800" fontFamily="Arial, sans-serif" fill="#7C89A6">{k || "E"}</text>)}<path d={`M${CAB - 2.2} 26 V${GROUND + 6} M${CAB + 23.2} 26 V${GROUND + 6}`} stroke="#97A3B8" strokeWidth="1.5" />{range(9).map((i) => <path key={i} d={`M${S0} ${40 + i * 17} h3 M${CAB + 23} ${40 + i * 17} h3`} stroke="#97A3B8" strokeWidth="1.3" />)}
      {[95, 102].map((x) => <path key={x} d={`M${x} ${GROUND + 7} v-5 l2 -1 l-4 -1 l4 -1 l-4 -1`} fill="none" stroke="#C6CFDC" strokeWidth="1.3" />)}
      {/* ropes from the cabin over the wheel to the counterweight; governor rope; hanging cable */}
      <g>{range(4).map((i) => <path key={i} d={`M${95.4 + i * 2} ${y - 27} V15`} stroke="#D9E0EA" strokeWidth="0.8" />)}{range(4).map((i) => <path key={i} d={`M${113 + i * 1.3} ${weight - 24} V15`} stroke="#D9E0EA" strokeWidth="0.7" />)}</g>
      {(() => { const low = (y + (GROUND - 1.5 * 32)) / 2 + 17; const foot = Math.max(y + 1, GROUND - 48); return <path d={`M91 ${y} V${Math.max(low - 4, y + 1).toFixed(2)} Q91 ${Math.min(GROUND + 5, Math.max(low, foot + 2)).toFixed(2)} 88.4 ${Math.min(GROUND + 5, Math.max(low, foot + 2)).toFixed(2)} Q86 ${Math.min(GROUND + 5, Math.max(low, foot + 2)).toFixed(2)} 86 ${Math.max(low - 4, GROUND - 48).toFixed(2)} V${GROUND - 48}`} fill="none" stroke="#F0B04A" strokeWidth="1.2" />; })()}
      {/* machine room: motor, wheel with grooves, brake shoes, small wheel of the governor */}
      <g {...line}><path d="M112 10 h11 v9 h-11 Z" fill="#2BAA6B" strokeWidth="2" /><path d="M114.6 12 v5 M117.6 12 v5 M120.6 12 v5" stroke="#8FDDB4" strokeWidth="1" /><path d="M86 22 H124" strokeWidth="2.6" /><g transform={`translate(103.4 13.4) rotate(${wheel.toFixed(3)})`}><circle r="7.6" fill="#FFC53D" strokeWidth="2.2" /><circle r="5.2" fill="none" strokeWidth="1" /><path d="M-5 0 H5 M0 -5 V5" strokeWidth="1.5" /></g>{[-1, 1].map((k) => <path key={k} d={`M${103.4 + k * (9 + brake * 1.2)} 9.4 q${k * 1.8} 4 0 8`} fill="none" stroke="#E5484D" strokeWidth="2.6" />)}<g transform={`translate(88 13) rotate(${(wheel * 2).toFixed(3)})`}><circle r="3.4" fill="#C6CFDC" strokeWidth="1.5" /><path d="M-2.4 0 H2.4" strokeWidth="1" /></g><circle cx="119.4" cy="7" r="1.6" fill={tint(tint("#5B6472", "#FFC53D", rises), "#3FD98A", sinks)} strokeWidth="0.9" /></g>
      {/* counterweight: frame with iron plates */}
      <g {...line}><path d={`M111.6 ${weight} V${weight - 24} H118.6 V${weight} Z`} fill="#8E99AB" strokeWidth="1.8" /><path d={range(6).map((i) => `M111.6 ${weight - 4 - i * 3.2} h7`).join("")} strokeWidth="0.9" /></g>
      {/* cabin with its light; doors belong to the floors and rise only where the cabin stands */}
      <g {...line}><path d={`M${CAB} ${y} V${y - 25} H${CAB + 21} V${y} Z`} fill="#FFF6DA" strokeWidth="2.6" /><path d={`M${CAB + 13} ${y - 21} h6 v12 h-6 Z`} fill="#CFE6FA" strokeWidth="1.1" /><path d={`M${CAB + 13.6} ${y - 11} l4 -7`} stroke={PAPER} strokeWidth="1.2" /><path d={`M${CAB + 2} ${y - 9} h9`} stroke="#A97A20" strokeWidth="1.6" /><path d={`M${CAB + 6.4} ${y - 24} h8`} stroke="#FFC53D" strokeWidth="2.4" /><path d={`M${CAB + 5} ${y - 25} L${98.4} ${y - 30} L${CAB + 16} ${y - 25}`} fill="none" strokeWidth="1.7" /><path d={`M${CAB - 0.6} ${y} H${CAB + 21.6}`} strokeWidth="3.2" />{[[CAB - 1.4, -23], [CAB + 22, -23], [CAB - 1.4, -3], [CAB + 22, -3]].map(([x, q]) => <rect key={`${x}${q}`} x={x - 1} y={y + q} width="2.2" height="3" fill="#33373F" strokeWidth="0.7" />)}</g>
      <Own.clipPath id="lift-house"><path d="M14 0 H190 V200 H14 Z" /></Own.clipPath><Own.g clipPath="url(#lift-house)">{s < 350 && <Suitcase c={case1} />}{case2 && <Suitcase c={case2} />}</Own.g>
      {range(5).map((k) => { const lift = k === here && Math.abs(cabinAt(s) - k * FLOOR) < 0.02 ? open * 22 : 0; const yy = floor(k); return <g key={k} {...line}><path d={`M${S0 - 3.6} ${yy} V${yy - 24} h2.6 V${yy} Z`} fill="#C6CFDC" strokeWidth="1.4" transform={`translate(0 ${(-lift).toFixed(2)})`} opacity={1 - soften(lift, 16, 22)} /><path d={`M${S0 - 13} ${yy - 28} h9 v5 h-9 Z`} fill="#23262D" strokeWidth="1.1" /><text x={S0 - 10.4} y={yy - 24} fontSize="4.2" fontWeight="700" textAnchor="middle" fontFamily="Arial, sans-serif" fill="#FFC53D" stroke="none">{here || "E"}</text>{rises + sinks > 0 && <path opacity={rises + sinks} d={rises > 0 ? `M${S0 - 7.4} ${yy - 24.4} l1.3 -2.4 l1.3 2.4 Z` : `M${S0 - 7.4} ${yy - 26.6} l1.3 2.4 l1.3 -2.4 Z`} fill="#3FD98A" />}</g>; })}
      {ding > 0 && [0, 1].map((i) => <path key={i} d={`M${S0 - 17 - i * 3} ${floor(here) - 27 - i} q${-2 - i} ${2 + i} 0 ${4 + i * 2}`} fill="none" {...line} strokeWidth="1.3" opacity={ding} />)}
      {/* arrived in the office */}
      {tick > 0.002 && <g opacity={Math.min(1, tick * 1.4)} transform={`translate(${S0 - 38} ${floor(3) - 33}) scale(${(0.6 + 0.4 * tick).toFixed(4)})`} {...line}><path d="M-9 -9 H9 V6 H3 L0 10 L-3 6 H-9 Z" fill="#2BAA6B" strokeWidth="2.2" /><path d="M-4.4 -1.6 L-1.2 1.6 L4.6 -5.2" fill="none" stroke={PAPER} strokeWidth="2.6" /></g>}
      <path d={`M4 ${GROUND + 9} H196`} {...o} strokeWidth={4.4} />
    </g>
  );
};
