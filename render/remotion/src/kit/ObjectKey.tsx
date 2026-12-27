import { during, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, linePath, lightStripe } from "./paperShapes";
import { Line } from "./SolidParts";
import { arcDots } from "./solidShapes";

/**
 * Keys to a home: a brass key with its cuts and grooves, a steel one with round pits and a plastic head, and a little red
 * house in enamel on a chain, all on one split ring. They swing in as pendulums of different length (the short chain
 * quicker than the long key), come to rest and then hang in the slightest draught. A light runs down the brass key once.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F4F6FA"];
const [BRASS, BRASS_D, BRASS_L] = [YELLOW, YELLOW_D, YELLOW_L];
const BRONZE = "#8A6108";
const RING: { at: Dot; r: number } = { at: [100, 40], r: 26 };

/* the brass key hangs from (0, 0): head, neck with its shoulder, blade with the cuts on its right */
const CUTS = [5.2, 2.4, 4.6, 1.2, 3.6, 5.4]; // depth of each cut
const bladeEdge = (from: number, step: number): Dot[] => CUTS.flatMap((deep, i): Dot[] => { const y = from + i * step; return [[7.4, y], [7.4 - deep, y + step * 0.34], [7.4 - deep, y + step * 0.58], [7.4, y + step * 0.92]]; });
const BLADE: Dot[] = [[-7.4, 33], [7.4, 33], [7.4, 39], ...bladeEdge(40, 8.4), [7.4, 91.6], [1.4, 99], [-3, 99], [-7.4, 94]];
const HEAD = "M-6 -8 H6 Q11 -8 13.6 -3.6 L20 6.6 Q22.4 11 20 15.4 L13.6 26 Q11.6 30 7.4 30 V35 H-7.4 V30 Q-11.6 30 -13.6 26 L-20 15.4 Q-22.4 11 -20 6.6 L-13.6 -3.6 Q-11 -8 -6 -8 Z";
const EYE = "M-5.4 0 A5.4 5.4 0 1 0 5.4 0 A5.4 5.4 0 1 0 -5.4 0 Z";
const GLINT = [[-7.4, 34], [7.4, 34], [7.4, 96], [-7.4, 96]] as Dot[];

/** The thickness of a flat thing: its shape a little to the lower right in the tone of the edge, both within one ink line. */
const Edge = ({ shapes, fill }: { shapes: string[]; fill: string }) => (
  <>
    {[0, 0.7, 1.4, 2.1, 2.8].map((k) => <g key={k} transform={`translate(${k} ${k * 0.72})`}>{shapes.map((d) => <path key={d} d={d} fill={INK} fillRule="evenodd" stroke={INK} strokeWidth="6.6" strokeLinejoin="round" />)}</g>)}
    {[2.8, 2.1, 1.4, 0.7].map((k) => <g key={k} transform={`translate(${k} ${k * 0.72})`}>{shapes.map((d) => <path key={d} d={d} fill={fill} fillRule="evenodd" stroke={fill} strokeWidth="1.4" strokeLinejoin="round" />)}</g>)}
  </>
);

const BrassKey = ({ glint, shine }: { glint: number; shine: number }) => (
  <>
    {/* thickness: the same shapes once more, a little to the lower right, in the dark tone */}
    <Edge shapes={[linePath(BLADE), HEAD + EYE]} fill={BRONZE} />
    <Line dots={BLADE} fill={BRASS} stroke={INK} width={1.7} />
    {/* two milled grooves, each with a dark and a light side; bevels of the cuts */}
    <path d="M-3.6 35 V95 M1.2 35 V78" stroke={BRONZE} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M-2.6 36 V95 M2 36 V77" stroke={BRASS_L} strokeWidth="0.9" strokeLinecap="round" />
    <path d="M-6 36 V92.6" stroke={BRASS_L} strokeWidth="1.3" strokeLinecap="round" />
    {CUTS.map((deep, i) => <path key={i} d={`M${7 - deep} ${40 + i * 8.4 + 2.9} L${5.4 - deep} ${40 + i * 8.4 + 3.8} V${40 + i * 8.4 + 4.4} L${7 - deep} ${40 + i * 8.4 + 4.9}`} fill="none" stroke={BRONZE} strokeWidth="0.9" strokeLinejoin="round" />)}
    {glint > 0 && glint < 1 && <Line dots={lightStripe(GLINT, glint, 5, 14)} fill={PAPER} opacity={0.75 * shine} />}
    <path d={HEAD + EYE} fillRule="evenodd" fill={BRASS} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M6 -6 Q10 -6 12 -2.6 L18.4 7.4 Q20 11 18.4 14.6 L12.2 25 Q10.4 28.2 7 28.2 L5 28.2 Q12 21 12.4 11 Q12.4 1 6 -6 Z" fill={BRASS_D} />
    <path d="M-17.4 12.6 Q-18.8 10 -17.2 7.4 L-11.4 -2" fill="none" stroke={BRASS_L} strokeWidth="2.4" strokeLinecap="round" />
    {/* raised border and the field in the middle, turned like a coin */}
    <path d="M-11.6 13 A11.6 11.6 0 0 0 11.6 13" fill="none" stroke={BRONZE} strokeWidth="1.3" strokeLinecap="round" />
    <circle cy="16.6" r="7.4" fill={BRASS} stroke={BRONZE} strokeWidth="1.3" />
    <path d="M-4 18.6 V14.8 L0 11.6 L4 14.8 V18.6 Q4 20.4 2.4 20.4 H-2.4 Q-4 20.4 -4 18.6 Z" fill={BRASS_D} stroke={BRONZE} strokeWidth="0.9" strokeLinejoin="round" /><path d="M-1.2 20 V16.8 H1.2 V20" fill={BRASS_L} stroke={BRONZE} strokeWidth="0.7" />
    <path d="M-6.2 -1.6 A6.6 6.6 0 0 1 4.6 -4.6" fill="none" stroke={BRASS_L} strokeWidth="1.1" strokeLinecap="round" />
    <path d="M-7 31.6 H7" stroke={BRONZE} strokeWidth="1.2" />
  </>
);

/* the steel key: flat bar with round pits, the head in blue plastic with a steel eyelet */
const BAR = "M-6.4 28 H6.4 V82 L2.6 87.4 H-2.6 L-6.4 82 Z";
const PITS: [x: number, y: number, r: number][] = [[-2.6, 39, 1.9], [2.6, 44, 1.4], [-2.6, 49.4, 1.3], [2.6, 54.6, 2], [-2.6, 60, 1.8], [2.6, 65.4, 1.3], [-2.6, 70.8, 2], [2.6, 76, 1.7]];
const CAP = "M-9 -8 H9 Q17 -8 17 0 V15 Q17 27 8 29 V33 H-8 V29 Q-17 27 -17 15 V0 Q-17 -8 -9 -8 Z";
const SteelKey = () => (
  <>
    <Edge shapes={[BAR]} fill={STEEL_D} /><Edge shapes={[CAP + EYE]} fill="#0F3F91" />
    <path d={BAR} fill={STEEL} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M3.4 30 H5 V81.4 L2 86 H1 L3.4 81 Z" fill={STEEL_D} /><path d="M-5 32 V80" stroke={STEEL_L} strokeWidth="1.4" strokeLinecap="round" />
    {PITS.map(([x, y, r]) => <g key={y}><circle cx={x} cy={y} r={r + 0.5} fill={STEEL_D} stroke={INK} strokeWidth="0.8" /><path d={`M${x + r * 0.8} ${y + r * 0.4} A${r} ${r} 0 0 1 ${x - r * 0.2} ${y + r}`} fill="none" stroke={STEEL_L} strokeWidth="0.8" strokeLinecap="round" /></g>)}
    <path d={CAP + EYE} fillRule="evenodd" fill={BLUE} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M9 -6.4 Q15.4 -6.4 15.4 0 V15 Q15.4 25.8 6.6 27.6 V31.4 H3 V26.6 Q10.8 22 10.8 10 Q10.8 0 9 -6.4 Z" fill={BLUE_D} />
    <path d="M-14 13 V1 Q-14 -5 -8.6 -5" fill="none" stroke={BLUE_L} strokeWidth="2.2" strokeLinecap="round" />
    {[11, 14.6, 18.2, 21.8].map((y) => <path key={y} d={`M-8 ${y} H8`} stroke="#0F3F91" strokeWidth="1.5" strokeLinecap="round" />)}
    <circle r="6.2" fill="none" stroke={INK} strokeWidth="1" /><circle r="5.6" fill="none" stroke={STEEL} strokeWidth="1.2" />
  </>
);

/** A link of the chain: seen flat or on its edge, one after the other. */
const Link = ({ y, isFlat }: { y: number; isFlat: boolean }) => (isFlat
  ? <g transform={`translate(0 ${y})`}><ellipse rx="3.4" ry="5" fill="none" stroke={INK} strokeWidth="4.2" /><ellipse rx="3.4" ry="5" fill="none" stroke={STEEL} strokeWidth="1.7" /><path d="M-3.4 -1.6 Q-3 -4 -1.4 -4.6" fill="none" stroke={PAPER} strokeWidth="0.9" strokeLinecap="round" /></g>
  : <g transform={`translate(0 ${y})`}><path d="M0 -4.6 V4.6" stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d="M0 -4.4 V4.4" stroke={STEEL} strokeWidth="1.8" strokeLinecap="round" /></g>);

/* the house: metal frame filled with enamel; walls narrower than the roof */
const HOUSE = "M0 34 L25.4 55.6 Q27 57.2 25 59 L21.4 59 V88 Q21.4 92 17.4 92 H-17.4 Q-21.4 92 -21.4 88 V59 L-25 59 Q-27 57.2 -25.4 55.6 L-13.4 45.4 V38.6 H-6.8 V39.8 Z";
const House = () => (
  <>
    <Link y={5} isFlat /><Link y={12} isFlat={false} /><Link y={19} isFlat />
    <Edge shapes={[HOUSE]} fill={STEEL_D} />
    <circle cy="29.4" r="5" fill="none" stroke={INK} strokeWidth="5.4" /><circle cy="29.4" r="5" fill="none" stroke={STEEL} strokeWidth="2.4" /><path d="M-4.6 27.6 Q-3.6 25 -1 24.6" fill="none" stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" />
    <path d={HOUSE} fill={STEEL} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
    {/* enamel fields: roof, walls, chimney, each with its metal bridge round it */}
    <path d="M0 38 L21.6 56.4 H-21.6 Z" fill={RED} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" /><path d="M0 38 L21.6 56.4 H10 L-3 40.6 Z" fill={RED_D} />
    <path d="M-17.4 54 L-2.4 41.4" stroke="#FF8A8F" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M-10.8 41.2 H-9.4 V42 L-10.8 43.2 Z" fill={RED_D} stroke={INK} strokeWidth="0.9" />
    <path d="M-18.6 59.6 H18.6 V87.4 Q18.6 89.2 16.8 89.2 H-16.8 Q-18.6 89.2 -18.6 87.4 Z" fill={PAPER} stroke={INK} strokeWidth="1.2" /><path d="M12.6 60.2 H18 V87.4 Q18 88.6 16.8 88.6 H12.6 Z" fill={PAPER_D} />
    {[-15.4, 7.2].map((x) => <g key={x}><rect x={x} y="63.6" width="8.2" height="9" rx="0.8" fill={SKY} stroke={INK} strokeWidth="1.3" /><path d={`M${x + 4.1} 63.6 V72.6 M${x} 68 H${x + 8.2}`} stroke={INK} strokeWidth="0.9" /><path d={`M${x + 1.2} 66.6 L${x + 2.8} 64.8`} stroke={PAPER} strokeWidth="0.9" strokeLinecap="round" /><path d={`M${x - 0.8} 73.8 H${x + 9}`} stroke={INK} strokeWidth="1.5" strokeLinecap="round" /></g>)}
    <path d="M-5 89 V71 Q-5 66 0 66 Q5 66 5 71 V89 Z" fill={BLUE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" /><path d="M1.8 67.4 Q4 68.4 4 71 V88.4 H1.8 Z" fill={BLUE_D} /><circle cx="-2.4" cy="79.4" r="1" fill={YELLOW} stroke={INK} strokeWidth="0.6" />
    <path d="M-15.4 78 H-7.6 M-15.4 81.4 H-9 M-15.4 84.8 H-7.6 M8.4 78 H12 M8.4 81.4 H12 M8.4 84.8 H11" stroke={PAPER_D} strokeWidth="1.1" strokeLinecap="round" />
    <path d="M-3.4 34.4 A5 5 0 0 0 3.4 34.4" fill="none" stroke={INK} strokeWidth="5.4" /><path d="M-3.4 34.2 A5 5 0 0 0 3.4 34.2" fill="none" stroke={STEEL} strokeWidth="2.4" />
  </>
);

/** The split ring: one wire wound twice, its two ends seen side by side at the upper right. */
const arcOf = (r: number, from: number, to: number) => arcDots(RING.at[0], [r, RING.at[1]], 1, from, to, 48);
const RingPart = ({ from, to }: { from: number; to: number }) => (
  <>
    <Line dots={arcOf(RING.r, from, to)} isOpen stroke={INK} width={10.6} cap="butt" />
    <Line dots={arcOf(RING.r + 1.8, from, to)} isOpen stroke={STEEL} width={3} cap="butt" />
    <Line dots={arcOf(RING.r - 1.8, from, to)} isOpen stroke={STEEL_D} width={2.8} cap="butt" />
    <Line dots={arcOf(RING.r + 0.1, from, to)} isOpen stroke={INK} width={1.1} cap="butt" />
  </>
);

export const KeyObject: Draw = ({ t }) => {
  const drop = soft(t, 0, 22);
  // free swing that dies out, then a breath of air; a longer pendulum is slower
  const swing = (size: number, pace: number, phase: number) => size * Math.cos(t / pace + phase) * Math.exp(-t / 30) + Math.sin(t / (pace * 1.8) + phase) * 1.4;
  const shine = during(t, 44, 92, 12, 12);
  const on = (angle: number): Dot => { const a = (angle * Math.PI) / 180; return [RING.at[0] + Math.sin(a) * RING.r, RING.at[1] + Math.cos(a) * RING.r]; };
  const [brass, steel, house] = [on(-34), on(2), on(36)];
  return (
    <g transform={`translate(-14.4 ${(2 - (1 - drop) * 14).toFixed(2)}) scale(1.15)`} opacity={soft(drop, 0, 0.35)}>
      <RingPart from={-180} to={186} />
      <Line dots={arcOf(RING.r + 1.8, -158, -108)} isOpen stroke={PAPER} width={1.4} />
      <Line dots={arcOf(RING.r + 1.8, -100, -92)} isOpen stroke={PAPER} width={1.4} />
      {/* where the wire ends: a cut across the outer turn, another across the inner one */}
      <Line dots={[arcOf(RING.r + 0.2, 142, 143)[0], arcOf(RING.r + 3.6, 142, 143)[0]]} isOpen stroke={INK} width={1.5} />
      <Line dots={[arcOf(RING.r - 3.4, 122, 123)[0], arcOf(RING.r, 122, 123)[0]]} isOpen stroke={INK} width={1.5} />
      <g transform={`translate(${steel.map((v) => v.toFixed(2)).join(" ")}) rotate(${(1 + swing(12, 13, 1.1)).toFixed(3)})`}><SteelKey /></g>
      <RingPart from={-2} to={31} />
      <g transform={`translate(${house.map((v) => v.toFixed(2)).join(" ")}) rotate(${(-25 + swing(10, 12, 2.2)).toFixed(3)})`}><House /></g>
      <g transform={`translate(${brass.map((v) => v.toFixed(2)).join(" ")}) rotate(${(25 + swing(-15, 14, 0)).toFixed(3)})`}><BrassKey glint={soft(t, 44, 92)} shine={shine} /></g>
      <RingPart from={-38} to={4} />
    </g>
  );
};
