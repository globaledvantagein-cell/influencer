import { BEGIN, BLADE, FIRST, IN, LENGTH, LINE, LOOP, NOSE, OPEN, PINS, PITCH, TURN, boltAt, depthAt, doorAt, gapAt, plugAt, profile } from "./lockMotion";
import { type Draw, INK, PAPER, back, ease } from "./objectStyle";
import { during, soften } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * A lock, twice: above, the cylinder cut open along the key, with pins, springs and the edge line on which they have to
 * meet; below, the same lock in the door, seen from the front: the turning nose draws the bolt, and light falls through
 * the gap. Positions come from lockMotion.ts.
 */
const K = 2.62; // units per millimetre, upper view
const FACE = 113; // front of the cylinder
const MID = 39; // axis of the plug
const SPINE = MID - 4 * K; // back of the key
const EDGE = SPINE + LINE * K; // where plug and housing meet
const DRIVER = 5.4;
const BRASS = "#E6BE5E";
const BRASS_D = "#C9983A";
const BRASS_DD = "#96681C";
const STEEL = "#CBD3DF";
const STEEL_D = "#8E99AB";
const DOOR = "#4E86C6";
type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const BLADE_SHAPE = (() => { const low = range(105).map((i): P2 => { const s = (i / 104) * BLADE; return [s * K, profile(s) * K]; }); return poly([[0, 0], [(BLADE - 1.6) * K, 0], [BLADE * K, 1.4 * K], ...low.reverse()]); })();
const Hatch = ({ id }: { id: string }) => <Own.pattern id={id} width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 V4.4" stroke={BRASS_DD} strokeWidth="1" opacity="0.55" /></Own.pattern>;

export const LockObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = back(time, 0, 13);
  const s = Math.max(0, t) % LOOP;
  const depth = depthAt(s);
  const angle = plugAt(s);
  const flat = Math.cos((angle * Math.PI) / 180);
  const squash = Math.sign(flat || 1) * Math.max(0.06, Math.abs(flat));
  const isTurning = angle > 0.5;
  const shoulder = FACE - (BLADE - depth) * K;
  const pin = range(PINS).map((i) => ({ i, x: FACE + (FIRST + PITCH * i) * K, gap: gapAt(i, s) }));
  const lit = (i: number) => soften(s, IN - 2 + i * 2, IN + 10 + i * 2) * (1 - soften(s, 300, 320));
  const bolt = boltAt(s);
  const door = doorAt(s);
  const [cx, cy] = [56, 147]; // cylinder in the door
  const pull = -28.7 * bolt;
  const shift = -7 * door;
  const click = (at: number) => { const k = (s - at + 5) / 26; return k > 0 && k < 1 ? k : null; };
  const spring = (x: number, y0: number, y1: number) => poly(range(13).map((k): P2 => [x + (k === 0 || k === 12 ? 0 : k % 2 ? 2.9 : -2.9), y0 + ((y1 - y0) * k) / 12]), true);
  return (
    <g opacity={ease(time, 0, 5)}>
      <defs><Hatch id="lock-hatch" /><Own.clipPath id="lock-gap"><path d="M137 111 H147 V190 H137 Z" /></Own.clipPath></defs>
      {/* upper view: cylinder cut along the key */}
      <g transform={`translate(${((1 - up) * 50).toFixed(2)} 0)`}>
        {(() => { const body = `M${FACE} 12 H193 V${EDGE + 13.6 * K} Q193 ${EDGE + 14.6 * K} 190 ${EDGE + 14.6 * K} H${FACE + 3} Q${FACE} ${EDGE + 14.6 * K} ${FACE} ${EDGE + 13.6 * K} Z`; return <><path d={body} fill={BRASS_D} {...line} strokeWidth="4" /><Own.path d={body} fill="url(#lock-hatch)" /></>; })()}
        {/* chambers with springs, closing plugs and the long steel pins */}
        {pin.map(({ i, x, gap }) => { const top = EDGE + gap * K; const low = EDGE + 12 * K; return (
          <g key={i} strokeLinejoin="round"><rect x={x - 3.95} y={EDGE - 1} width="7.9" height={12 * K + 1} fill="#5B3D12" stroke={INK} strokeWidth="1.4" /><path d={spring(x, top + DRIVER * K, low)} fill="none" stroke={INK} strokeWidth="2.5" /><path d={spring(x, top + DRIVER * K, low)} fill="none" stroke="#E7ECF4" strokeWidth="1.1" /><rect x={x - 4.6} y={low} width="9.2" height="5" fill={BRASS_DD} stroke={INK} strokeWidth="1.4" /></g>
        ); })}
        {/* plug: brass bar with the keyway; it turns as one body with key and short pins */}
        <rect x={FACE - 3} y={2 * MID - EDGE} width="77" height={2 * (EDGE - MID)} fill={BRASS} {...line} strokeWidth="2.6" /><path d={`M${FACE + 1} ${2 * MID - EDGE + 3} H${FACE + 68}`} stroke="#FBE9B4" strokeWidth="2.4" strokeLinecap="round" />
        {/* cam on the inner end */}
        <path d={`M187 ${MID - 9} H196 V${MID + 9} H187 Z`} fill={STEEL_D} {...line} strokeWidth="2.4" /><path d={`M188.6 ${MID} H195 V${(MID + 26 * flat).toFixed(2)} H188.6 Z`} fill={STEEL} {...line} strokeWidth="2.2" />
        {/* the key is a sheet of metal 2.5 mm thick: seen on its edge a bar is left */}
        {Math.abs(flat) < 0.6 && <g {...line} strokeWidth="2.4" opacity={1 - soften(Math.abs(flat), 0.25, 0.6)}><rect x={shoulder} y={MID - 2.2} width={BLADE * K} height="4.4" rx="1.4" fill={STEEL_D} /><rect x={shoulder - 32.4} y={MID - 3.4} width="33" height="6.8" rx="3" fill={STEEL} strokeWidth="3" /><path d={`M${shoulder - 28} ${MID - 1} H${shoulder - 6}`} stroke={PAPER} strokeWidth="1.8" /></g>}
        <g transform={`translate(0 ${MID}) scale(1 ${squash.toFixed(4)}) translate(0 ${-MID})`}>
          <path d={`M${FACE - 3} ${SPINE - 1.4} H${FACE + 66} V${SPINE + 8.7 * K} H${FACE - 3} Z`} fill="#6B4A17" stroke={INK} strokeWidth="1.3" />
          {pin.map(({ i, x }) => <rect key={i} x={x - 3.95} y={SPINE + 8} width="7.9" height={EDGE - SPINE - 8} fill="#6B4A17" />)}
          {/* key */}
          <g transform={`translate(${shoulder.toFixed(2)} ${SPINE})`} {...line}>
            <path d={BLADE_SHAPE} fill={STEEL} strokeWidth="2.4" /><path d={`M2 ${2.6 * K} H${(BLADE - 3) * K}`} stroke={STEEL_D} strokeWidth="2" /><path d={`M2 ${0.9 * K} H${(BLADE - 4) * K}`} stroke={PAPER} strokeWidth="1.5" />
            <path d={`M0 -4 V${8 * K + 4} H-5 C-8 ${8 * K + 12} -20 ${8 * K + 13} -28 ${8 * K + 5} C-34 ${6 * K} -34 ${2 * K} -28 -5 C-20 -13 -8 -12 -5 -4 Z`} fill={STEEL} strokeWidth="3.4" /><path d={`M-28 ${2 * K} C-28 -2 -20 -7 -13 -5`} fill="none" stroke={PAPER} strokeWidth="2.6" /><circle cx="-22" cy={4 * K} r="5" fill="#F3EDE4" strokeWidth="2.6" />
          </g>
          {/* short pins with their cones, each of another length */}
          {pin.map(({ i, x, gap }) => { const end = EDGE + (isTurning ? 0 : gap * K); const tip = end - LENGTH[i] * K; return <g key={i} {...line}><path d={poly([[x - 0.8, tip], [x + 0.8, tip], [x + 3.4, tip + 1.08 * K], [x + 3.4, end - 0.5], [x - 3.4, end - 0.5], [x - 3.4, tip + 1.08 * K]])} fill="#E5484D" strokeWidth="1.7" /><path d={`M${x - 1.6} ${tip + 1.4 * K} V${end - 2.4}`} stroke="#FFB3A8" strokeWidth="1.3" /></g>; })}
        </g>
        {/* long steel pins; at rest they stand across the edge like bolts */}
        {pin.map(({ i, x, gap }) => { const top = EDGE + gap * K; return <g key={i} {...line}><rect x={x - 3.4} y={top + 0.4} width="6.8" height={DRIVER * K - 0.4} rx="1" fill={STEEL} strokeWidth="1.7" /><path d={`M${x - 1.5} ${top + 3} V${top + DRIVER * K - 3}`} stroke={PAPER} strokeWidth="1.4" /></g>; })}
        {/* the edge line lights up, gap by gap */}
        {pin.map(({ i, x }) => lit(i) > 0 && <path key={i} d={`M${x - 5.2} ${EDGE} H${x + 5.2}`} stroke={INK} strokeWidth="5" strokeLinecap="round" opacity={lit(i)} />)}{pin.map(({ i, x }) => lit(i) > 0 && <path key={i} d={`M${x - 5.2} ${EDGE} H${x + 5.2}`} stroke="#FFE14D" strokeWidth="2.8" strokeLinecap="round" opacity={lit(i)} />)}
        {click(IN) !== null && <path d={`M${FACE - 6} ${MID - 25 - 4 * click(IN)!} v-4 M${FACE - 13 - 3 * click(IN)!} ${MID - 22} l-3 -3 M${FACE + 1 + 3 * click(IN)!} ${MID - 32} l3 -3`} {...line} strokeWidth="2" opacity={swell(click(IN)!)} />}
      </g>
      {/* lower view: the same lock in its door */}
      <g transform={`translate(0 ${((1 - up) * 60).toFixed(2)})`}>
        {/* light in the gap when the door gives way */}
        <path d="M128 112 H150 V190 H128 Z" fill="#3A2A20" />{door > 0 && <path d="M128 112 H150 V190 H128 Z" fill="#FFD96B" opacity={door} />}
        {/* door leaf, cut open where the lock case sits */}
        <g transform={`translate(${shift.toFixed(2)} 0)`}>
          <path d="M8 110 H138 V191 H8 Z" fill={DOOR} {...line} strokeWidth="4.4" /><path d="M14 116 H132 V185 H14 Z" fill="none" stroke="#86B4E6" strokeWidth="1.8" />
          <path d="M22 118 H133 V188 H22 Z" fill="#DDE4EE" {...line} strokeWidth="2.6" /><path d="M25 121 H130 V185 H25 Z" fill="none" stroke="#B2BDCD" strokeWidth="1.2" />{[[27, 123], [128, 123], [27, 183], [128, 183]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="2" fill={STEEL_D} stroke={INK} strokeWidth="1" /><path d="M-1.2 0 H1.2" stroke={INK} strokeWidth="0.8" transform={`translate(${x} ${y}) rotate(${i * 47})`} /></g>)}
          {/* nose of the cylinder goes round behind; for a while it stands in the notch of the bolt */}
          <g transform={`rotate(${(-angle).toFixed(3)} ${cx} ${cy})`}><path d={`M${cx - 6.6} ${cy} L${cx - 4} ${cy + NOSE - 1} Q${cx} ${cy + NOSE + 3} ${cx + 4} ${cy + NOSE - 1} L${cx + 6.6} ${cy} Z`} fill={BRASS} {...line} strokeWidth="2.4" /></g>
          {/* bolt with two teeth */}
          <g transform={`translate(${pull.toFixed(2)} 0)`} {...line}><path d={`M64 ${cy - NOSE - 5} H161 V${cy - NOSE + 11} H86 V${cy - NOSE + 7.6} H75.6 V${cy - NOSE + 3} H65.2 V${cy - NOSE + 7.6} H59 V${cy - NOSE - 5} Z`} fill={STEEL} strokeWidth="2.8" /><path d={`M90 ${cy - NOSE - 1.4} H156`} stroke={PAPER} strokeWidth="2" /></g>
          {/* cylinder with its leg, plug and the end of the key */}
          <path d={`M${cx - 7} ${cy + 9} V${cy + 32} Q${cx} ${cy + 38} ${cx + 7} ${cy + 32} V${cy + 9} A13 13 0 1 0 ${cx - 7} ${cy + 9} Z`} fill={BRASS_D} {...line} strokeWidth="2.8" /><circle cx={cx} cy={cy} r="9.4" fill={BRASS} {...line} strokeWidth="2.2" />
          {(() => { const far = Math.min(1, Math.max(0, 1 - depth / BLADE)); return <g transform={`rotate(${(-angle).toFixed(3)} ${cx} ${cy})`}><path d={`M${cx} ${cy - 5} V${cy + 5.6}`} stroke={INK} strokeWidth="3.4" strokeLinecap="round" />{depth > 0 && <g opacity={1 - far * 0.7}><path d={`M${cx} ${cy - 14} V${cy + 14}`} stroke={INK} strokeWidth="8" strokeLinecap="round" /><path d={`M${cx} ${cy - 14} V${cy + 14}`} stroke={STEEL} strokeWidth="4" strokeLinecap="round" /><path d={`M${cx - 0.8} ${cy - 13} V${cy + 3}`} stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" /></g>}</g>; })()}
          {isTurning && s < TURN[1] && s > TURN[0] && <path d={`M${cx + 21} ${cy + 9} A22.8 22.8 0 0 0 ${cx + 21} ${cy - 9}`} fill="none" {...line} strokeWidth="2" opacity={0.8 * during(s, TURN[0], TURN[1], 16)} />}
          {/* lever handle */}
          <path d="M101 152 H126 Q130 152 130 156 Q130 160 126 160 H103" fill={STEEL} {...line} strokeWidth="2.8" transform={`rotate(${(24 * (door > 0 && s < 232 ? Math.sin(Math.min(1, door) * Math.PI) : 0)).toFixed(3)} 100 156)`} /><circle cx="99" cy="156" r="7.6" fill={STEEL} {...line} strokeWidth="2.8" /><circle cx="97" cy="153.6" r="1.8" fill={PAPER} />
        </g>
        {/* frame with the strike plate */}
        <path d="M145 110 H192 V191 H145 Z" fill="#F4F6FA" {...line} strokeWidth="4.4" /><path d="M153 114 V188 M184 114 V188" stroke="#C5CEDF" strokeWidth="2.4" />
        <path d={`M145 ${cy - NOSE - 9} H166 V${cy - NOSE + 15} H145 Z`} fill={STEEL_D} {...line} strokeWidth="2.4" /><path d={`M145 ${cy - NOSE - 6} H162 V${cy - NOSE + 12} H145 Z`} fill="#2B2F3A" />
        <g transform={`translate(${(pull + shift).toFixed(2)} 0)`}><path d={`M145 ${cy - NOSE - 5} H161 V${cy - NOSE + 11} H145 Z`} fill={STEEL} {...line} strokeWidth="2.8" opacity={1 - soften(-pull, 8, 20)} /></g>
        <circle cx="156" cy={cy - NOSE + 22} r="2" fill={STEEL_D} stroke={INK} strokeWidth="1.1" />
        {door > 0.02 && <path d={`M${145 - 7 * door} 191 L${145 - 26 * door} 197 H${152} L145 191 Z`} fill="#FFD96B" opacity={0.6 * door} />}
        {click(144) !== null && <path d={`M118 ${cy - NOSE - 14 - 3 * click(144)!} v-3.4 M110 ${cy - NOSE - 12} l-2.6 -3 M126 ${cy - NOSE - 12} l2.6 -3`} {...line} strokeWidth="1.9" opacity={swell(click(144)!)} />}
        {s > OPEN + 20 && s < OPEN + 56 && (() => { const k = (s - OPEN - 20) / 36; return <path d="M0 -1 L0.17 -0.17 L1 0 L0.17 0.17 L0 1 L-0.17 0.17 L-1 0 L-0.17 -0.17 Z" fill={PAPER} stroke={INK} strokeWidth="0.16" transform={`translate(140 172) scale(${(swell(k) * 7).toFixed(4)})`} />; })()}
      </g>
    </g>
  );
};
