import React from "react";
import { blend, loop, puff, soft, toAndFro, toss } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_L, reach } from "./objectStyle";
import { type Dot, cutTo, ring, roundRect } from "./paperShapes";
import { Box, Line, Tube, Turned } from "./SolidParts";
import { arcDots, createProfile, curveDots, floorView, hullOf, turnedDots } from "./solidShapes";

/**
 * Chef: a gas range at work under its hood. The pan dips and flicks by itself and the vegetables fly, tumble and land in it;
 * blue flames stand in a ring round each burner; the pot boils until its lid moves; bread bakes behind the glass; the
 * ladles on the rail swing in the draught.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#D2D8E2", "#98A2B3", "#F4F6FA"];
const [IRON, IRON_D, IRON_L] = ["#3B414E", "#1F232C", "#77808F"];
const [WOOD, WOOD_D, WOOD_L] = ["#B07A44", "#7A4F27", "#DDB07C"];
const [CARROT, CARROT_D] = ["#F08A2C", "#C9641C"];
const f = (n: number) => n.toFixed(2);

/* the range: x right, y away, z up */
const [LEFT, WIDE, DEEP, HIGH] = [-94, 188, 50, 47];
const at = (x: number, y: number, z: number) => floorView(x, y, z);
const face = (x0: number, z0: number, x1: number, z1: number, radius = 0): Dot[] => roundRect(x0, -z1, x1, -z0, radius, 5).map(([x, z]) => at(x, 0, -z));
const [POT, PAN]: Dot[] = [[-48, 25], [32, 25]];
const TOP = HIGH + 0.4;
const RACK = 11; // height of the grate above the hob
const [POT_X, POT_Y] = at(POT[0], POT[1], TOP + RACK + 1.6);
const [PAN_X, PAN_Y] = at(PAN[0], PAN[1], TOP + RACK + 1.6);

/** Burner: ring of flames, blue with a light heart; they lick a little, each at its own pace. */
const Flames = ({ x, y, r, t, on }: { x: number; y: number; r: number; t: number; on: number }) => (
  <>
    {Array.from({ length: 18 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 18 + 0.17;
      if (Math.cos(a) < -0.3 || on < 0.02) return null;
      const [fx, fy] = at(x + Math.sin(a) * r, y - Math.cos(a) * r, TOP + 2.6);
      const high = (9.6 + Math.sin(t / 8 + i * 1.9) * 0.9 + Math.sin(t / 13 + i * 0.7) * 0.8) * on;
      const lean = Math.sin(a) * 2.6;
      return <g key={i}><path d={`M${f(fx - 1.9)} ${f(fy)} Q${f(fx - 2.2 + lean * 0.4)} ${f(fy - high * 0.5)} ${f(fx + lean)} ${f(fy - high)} Q${f(fx + 2.2 + lean * 0.4)} ${f(fy - high * 0.5)} ${f(fx + 1.9)} ${f(fy)} Z`} fill={BLUE} stroke="#0F3F91" strokeWidth="0.7" strokeLinejoin="round" /><path d={`M${f(fx - 0.8)} ${f(fy)} Q${f(fx - 0.7)} ${f(fy - high * 0.36)} ${f(fx + lean * 0.4)} ${f(fy - high * 0.55)} Q${f(fx + 0.9)} ${f(fy - high * 0.36)} ${f(fx + 0.8)} ${f(fy)} Z`} fill="#BFE0FF" /></g>;
    })}
  </>
);
/** Cast iron grate with its burner cap. */
const Grate = ({ x, y, children }: { x: number; y: number; children: React.ReactNode }) => {
  const bar = (a: Dot, b: Dot, width = 2.4) => { const dots = [at(a[0], a[1], TOP + RACK), at(b[0], b[1], TOP + RACK)]; return <><Line dots={dots} isOpen stroke={INK} width={width + 1.6} /><Line dots={dots} isOpen stroke={IRON} width={width - 0.4} /></>; };
  return (
    <>
      <Line dots={ring(x, y, 19, 36).map(([u, v]) => at(u, v, TOP))} fill={STEEL_D} stroke={INK} width={1.2} /><Line dots={ring(x, y, 16.4, 36).map(([u, v]) => at(u, v, TOP))} fill="#77808F" />
      <Line dots={hullOf([...ring(x, y, 8, 24).map(([u, v]) => at(u, v, TOP)), ...ring(x, y, 8, 24).map(([u, v]) => at(u, v, TOP + 2))])} fill={IRON} stroke={INK} width={1.8} /><Line dots={ring(x, y, 6.4, 24).map(([u, v]) => at(u, v, TOP + 2.2))} fill={IRON_L} stroke={INK} width={0.8} />
      {children}
      {bar([x - 22, y - 21], [x - 22, y + 21])}{bar([x + 22, y - 21], [x + 22, y + 21])}
      {bar([x, y + 21], [x, y + 9])}{bar([x - 22, y + 21], [x + 22, y + 21])}{bar([x - 22, y], [x - 8, y])}{bar([x + 22, y], [x + 8, y])}{bar([x, y - 21], [x, y - 7])}
      {[[-22, -21], [22, -21], [0, -21]].map(([u, v]) => <Line key={u} dots={[at(x + u, y + v, TOP + RACK), at(x + u, y + v, TOP)]} isOpen stroke={INK} width={3.4} />)}
    </>
  );
};

/* ---------------------------------------------------------------- pan: a turned bowl, its handle to the right */
const PAN_FLAT = 0.34;
const PAN_SHAPE = createProfile(-15, 0, (p) => 32 - 8.4 * p ** 1.7);
const Pan = ({ children }: { children: React.ReactNode }) => (
  <>
    <Tube dots={[[29, -16], [39, -21], [50, -26.4]]} fill={IRON_L} width={3} line={1.9} />
    <path d="M41 -24.6 L58 -32.6 Q62.4 -33.6 63 -29.8 Q63 -27.6 60.6 -26.2 L43.8 -18.4 Q40.4 -18.4 39.8 -21 Q39.6 -23.4 41 -24.6 Z" fill={WOOD} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M43.6 -20 L60.6 -28" stroke={WOOD_D} strokeWidth="1.8" strokeLinecap="round" /><path d="M43.4 -24 L57 -30.4" stroke={WOOD_L} strokeWidth="1.3" strokeLinecap="round" /><circle cx="59.4" cy="-29.8" r="1.1" fill={INK} />
    <Turned cx={0} profile={PAN_SHAPE} flat={PAN_FLAT} fill={IRON} dark={IRON_D} light={IRON_L} line={3.6} />
    <Line dots={arcDots(0, PAN_SHAPE[0], PAN_FLAT)} fill={IRON_L} stroke={INK} width={2.8} /><Line dots={arcDots(0, [29.4, -14.6], PAN_FLAT)} fill={IRON_D} />
    <Line dots={arcDots(0, [24.6, -9.6], PAN_FLAT)} fill="#4A505E" />
    <Line dots={arcDots(0, [30.8, -15.2], PAN_FLAT, -150, -60, 20)} isOpen stroke={PAPER} width={1.1} />
    {children}
    {/* the near rim comes in front of what lies inside */}
    <Line dots={[...arcDots(0, [31, -15], PAN_FLAT, -90, 90, 40), ...arcDots(0, [29, -14.8], PAN_FLAT, 90, -90, 40)]} fill={IRON_L} /><Line dots={arcDots(0, [29.2, -14.8], PAN_FLAT, -90, 90, 40)} isOpen stroke={INK} width={1.1} />
  </>
);

/* ---------------------------------------------------------------- vegetables, each about 11 wide */
const VEGETABLES: { x: number; y: number; Item: React.FC }[] = [
  { x: -17, y: -12, Item: () => <><circle r="5.6" fill={RED} stroke={INK} strokeWidth="1.8" /><circle r="4" fill="#FF7D72" /><path d="M0 -3.4 V3.4 M-3 -1.7 L3 1.7 M-3 1.7 L3 -1.7" stroke={RED} strokeWidth="1.1" /><circle r="1.1" fill={YELLOW_L} /></> },
  { x: -6, y: -15, Item: () => <><path d="M-3 6 L-2.6 0 Q-7.4 0 -6.6 -4 Q-5.4 -7 -2 -6 Q1 -8.8 4 -6 Q7.6 -5 6.4 -1.2 Q5 1 2.4 0 L3 6 Z" fill={GREEN} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d="M-1.4 1 L-1.6 5 H1.6 L1.2 1 Z" fill="#9BD6A9" /><path d="M-4 -3.4 h1.6 M0.6 -5 h1.8 M3.2 -2.6 h1.4" stroke={GREEN_D} strokeWidth="1.3" strokeLinecap="round" /></> },
  { x: 7, y: -14, Item: () => <><circle r="5" fill={CARROT} stroke={INK} strokeWidth="1.8" /><circle r="3" fill="none" stroke={CARROT_D} strokeWidth="0.9" /><circle r="1" fill={YELLOW_L} /></> },
  { x: 18, y: -12, Item: () => <><path d="M-6 3 Q-6.4 -5.4 0 -5.6 Q6.4 -5.4 6 3 L3 4 Q3.4 -2 0 -2.2 Q-3.4 -2 -3 4 Z" fill={YELLOW} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d="M-4.4 1 Q-4.2 -3.6 -0.6 -4" fill="none" stroke={YELLOW_L} strokeWidth="1.1" strokeLinecap="round" /></> },
  { x: -11, y: -8.6, Item: () => <><path d="M-6.4 0.6 Q-6.4 -5.6 0 -5.8 Q6.4 -5.6 6.4 0.6 Q4 2 2 1.6 V5.4 H-2 V1.6 Q-4 2 -6.4 0.6 Z" fill="#EFE1CC" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d="M-4 0 Q0 1.6 4 0" fill="none" stroke="#B99C76" strokeWidth="1.1" strokeLinecap="round" /></> },
  { x: 2, y: -8, Item: () => <><path d="M-6 -3.6 H5 L6 3.6 H-5 Z" fill={RED} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d="M-4.4 1.6 H3.6" stroke={RED_D} strokeWidth="1.4" strokeLinecap="round" /><path d="M-4 -1.6 H1" stroke="#FF9AA0" strokeWidth="1.1" strokeLinecap="round" /></> },
  { x: 13, y: -8.4, Item: () => <><path d="M-6 0 Q0 -6 6 0 Q0 6 -6 0 Z" fill={GREEN} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" /><path d="M-4 0 H4" stroke="#9BD6A9" strokeWidth="1" strokeLinecap="round" /></> },
];
const EVERY = 104;

/* ---------------------------------------------------------------- pot */
const POT_SHAPE = createProfile(-30, 0, (p) => 23.4 - 1.6 * p ** 8);
const Pot = ({ t, lift }: { t: number; lift: number }) => (
  <g transform={`translate(${f(POT_X)} ${f(POT_Y)}) scale(0.92)`}>
    {[-1, 1].map((s) => <Tube key={s} dots={curveDots([[s * 22, -22], [s * 30, -23], [s * 32.4, -18.6], [s * 30, -14.6], [s * 22, -14.6]], 6)} fill={STEEL} light={STEEL_L} width={2.6} line={1.7} />)}
    <Turned cx={0} profile={POT_SHAPE} flat={0.3} fill={BLUE} dark={BLUE_D} light={BLUE_L} line={3.8}>
      <Line dots={turnedDots(0, [[23.4, -30], [23.4, -26.6]], 0.3)} fill={STEEL} stroke={INK} width={1.2} /><Line dots={turnedDots(0, [[23.4, -30], [23.4, -26.6]], 0.3, 46, 90)} fill={STEEL_D} />
    </Turned>
    <Line dots={arcDots(0, [22.6, -30], 0.3)} fill="#6B3F22" stroke={INK} width={2.4} />
    {/* steam out of the gap */}
    {[0, 1, 2].map((i) => { const p = loop(t, 26 + i * 27, 81); return p > 0 && <path key={i} d={`M${-12 + i * 11} ${f(-44 - p * 26)} q-4 -5 0 -10 t0 -9`} fill="none" stroke="#B7C0CE" strokeWidth={f(3.4 - p * 1.6)} strokeLinecap="round" opacity={puff(p, 0.35) * 0.75} />; })}
    <g transform={`translate(0 ${f(-lift)}) rotate(${f(lift * 0.8)} -22 -31)`}>
      <Turned cx={0} profile={[...createProfile(-41.6, -31.6, (p) => 2 + 21.6 * Math.sqrt(1 - (1 - p) ** 2.1)), [24.6, -31.4], [24.6, -30]]} flat={0.3} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={3.2} />
      <path d="M-1.6 -42 H1.6 V-45 H-1.6 Z" fill={IRON} stroke={INK} strokeWidth="1.6" /><path d="M-5 -47.6 Q-5 -50 0 -50 Q5 -50 5 -47.6 Q5 -45.2 0 -45.2 Q-5 -45.2 -5 -47.6 Z" fill={RED} stroke={INK} strokeWidth="2.2" /><path d="M-3 -48 Q-2.4 -49 -0.4 -49" fill="none" stroke="#FF9AA0" strokeWidth="1" strokeLinecap="round" />
      <circle cx="11" cy="-36.4" r="1.1" fill={INK} />
    </g>
  </g>
);

/* ---------------------------------------------------------------- hood */
const hood = (x: number, y: number, z = 0): Dot => [100 + x * (1 - y * 0.0016), 37 - z - y * 0.16];
const Hood = ({ t }: { t: number }) => (
  <>
    <Box on={hood} at={[-19, 18, 20]} size={[38, 24, 12.6]} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={5} />
    <path d="M89 4.4 V16 M92 4.4 V16" stroke={STEEL_L} strokeWidth="1.3" /><path d="M110 4.2 H117 V13 H110 Z" fill={STEEL_D} />
    <Line dots={[hood(-19, 18, 20.4), hood(19, 18, 20.4), hood(66, 0, 4), hood(-66, 0, 4)]} fill={STEEL} stroke={INK} width={4.6} />
    <Line dots={[hood(9, 18, 19.4), hood(18, 18, 19.4), hood(62, 0, 5), hood(34, 0, 5)]} fill={STEEL_D} /><Line dots={[hood(-17, 18, 19), hood(-59, 0, 5.4)]} isOpen stroke={PAPER} width={2} />
    {/* lower rim with its switches, lamps under it */}
    <Line dots={roundRect(33, 32.6, 167, 42, 2, 4)} fill={STEEL} stroke={INK} width={4} /><path d="M37 35.2 H120" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" /><path d="M148 34.6 H165 V40 H148 Z" fill={STEEL_D} />
    {[130, 136, 142].map((x, i) => <circle key={x} cx={x} cy="37.4" r="1.9" fill={i ? IRON : GREEN} stroke={INK} strokeWidth="1" />)}
    {[84, 116].map((x) => <path key={x} d={`M${x - 7} 43.6 H${x + 7} L${x + 5} 46 H${x - 5} Z`} fill={YELLOW_L} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />)}
    {/* rail and what hangs on it */}
    <path d="M41 43 V49 M75 43 V49" stroke={INK} strokeWidth="2.6" /><path d="M38 49 H78" stroke={INK} strokeWidth="4.2" strokeLinecap="round" /><path d="M39 48.8 H77" stroke={STEEL_L} strokeWidth="1.5" strokeLinecap="round" />
    {[45, 59, 72].map((x, k) => (
      <g key={x} transform={`rotate(${f(Math.sin(t / 25 + k * 0.8) * 2.6)} ${x} 48.6)`}>
        <path d={`M${x - 1.6} 51 Q${x - 2.6} 47 ${x} 46.6 Q${x + 2.4} 47 ${x + 0.4} 52 V${k === 2 ? 66 : 63}`} fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" /><path d={`M${x - 1.6} 51 Q${x - 2.6} 47 ${x} 46.6 Q${x + 2.4} 47 ${x + 0.4} 52 V${k === 2 ? 66 : 63}`} fill="none" stroke={STEEL} strokeWidth="1.6" strokeLinecap="round" />
        {k === 0 && <><path d={`M${x - 5.6} 62 H${x + 6.4} Q${x + 6} 70.4 ${x + 0.4} 70.6 Q${x - 5.4} 70.4 ${x - 5.6} 62 Z`} fill={STEEL} stroke={INK} strokeWidth="2" strokeLinejoin="round" /><path d={`M${x - 3.4} 64 Q${x - 2.8} 68 ${x - 0.4} 68.6`} fill="none" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" /></>}
        {k === 1 && <><path d={`M${x - 4.6} 60.6 H${x + 5.4} L${x + 6} 71.6 H${x - 5.2} Z`} fill={STEEL} stroke={INK} strokeWidth="2" strokeLinejoin="round" /><path d={`M${x - 2} 63 V69 M${x + 0.5} 63 V69 M${x + 3} 63 V69`} stroke={INK} strokeWidth="1.1" strokeLinecap="round" /></>}
        {k === 2 && <path d={`M${x + 0.4} 66 Q${x - 6} 74 ${x + 0.4} 80 Q${x + 6.8} 74 ${x + 0.4} 66 Z M${x + 0.4} 66 Q${x - 2.6} 74 ${x + 0.4} 80 Q${x + 3.4} 74 ${x + 0.4} 66 Z`} fill="none" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />}
      </g>
    ))}
  </>
);

const GLASS = face(-46, 7, 46, 27, 3.4);
export const ChefObject: Draw = ({ t }) => {
  const c = loop(t, 16, EVERY) * EVERY;
  const dip = reach(c, [0, 18, 34, 52, 70, 82, 98], [0, 3, -7, 0, 0, 2, 0]);
  const angle = reach(c, [0, 18, 34, 52, 70, 82, 98], [0, 3, -8, 0, 0, 1.6, 0]);
  const shown = soft(t, 0, 10);
  const fire = soft(t, 8, 26);
  const lift = toAndFro(t - 24, 34) * 1.7;
  const glow = 0.5 + 0.5 * Math.sin(t / 23);
  return (
    <>
      <g opacity={shown}>
        <g transform={`translate(0 ${f((1 - soft(t, 0, 18)) * -14)})`}><Hood t={t} /></g>
        {/* the range */}
        <Line dots={[[4, 188], [196, 188], [193, 192], [7, 192]]} fill={INK} opacity={0.25} />
        {[-86, 86].map((x) => <Line key={x} dots={[at(x - 4, 0, 0), at(x + 4, 0, 0), at(x + 3, 0, -4), at(x - 3, 0, -4)]} fill={IRON} stroke={INK} width={2.4} />)}
        <Box on={floorView} at={[LEFT, 0, 0]} size={[WIDE, DEEP, HIGH]} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={5} inner={1.8} />
        <Line dots={[at(LEFT + 3, 3, HIGH), at(LEFT + 5, DEEP - 3, HIGH), at(-6, DEEP - 3, HIGH), at(-6, 3, HIGH)]} fill={STEEL} opacity={0.75} /><Line dots={[at(6, 3, HIGH), at(6, DEEP - 3, HIGH), at(-LEFT - 5, DEEP - 3, HIGH), at(-LEFT - 3, 3, HIGH)]} fill={STEEL} opacity={0.75} />
        {/* front: strip with the knobs, oven with its door, drawer, side cupboards */}
        <Line dots={face(LEFT + 1, 33.4, -LEFT - 1, 46.4)} fill={STEEL_L} /><Line dots={[at(LEFT, 0, 33.4), at(-LEFT, 0, 33.4)]} isOpen stroke={INK} width={1.5} />
        <Line dots={face(LEFT + 1.4, 1, -LEFT - 1.4, 3.6)} fill={STEEL_D} />
        <Line dots={face(-LEFT - 12, 4, -LEFT - 1.4, 33)} fill={STEEL_D} opacity={0.6} />
        {[-76, -58, -36, 36, 58, 76].map((x, i) => {
          const isTurned = i === 1 || i === 4;
          const a = ((isTurned ? 70 * soft(t, 6, 22) : 0) * Math.PI) / 180;
          const [cx, cy] = at(x, 0, 40);
          return <g key={x} transform={`translate(${f(cx)} ${f(cy)})`}><circle cx="0.8" cy="1" r="5.4" fill={INK} opacity="0.3" /><circle r="5" fill={IRON} stroke={INK} strokeWidth="1.8" /><path d="M-3 -2.4 A3.8 3.8 0 0 1 0.6 -3.7" fill="none" stroke={IRON_L} strokeWidth="1" strokeLinecap="round" /><path d={`M0 0 L${f(Math.sin(a) * 4)} ${f(-Math.cos(a) * 4)}`} stroke={YELLOW} strokeWidth="1.8" strokeLinecap="round" /><path d="M-7 3.6 L-7.8 4.4 M0 -7 V-8 M7 3.6 L7.8 4.4" stroke={IRON} strokeWidth="1" strokeLinecap="round" /></g>;
        })}
        {(() => { const [cx, cy] = at(0, 0, 40); return <g transform={`translate(${f(cx)} ${f(cy)})`}><rect x="-15" y="-4.6" width="30" height="9.2" rx="1.6" fill="#1D2A25" stroke={INK} strokeWidth="1.6" /><path d="M-10 0 h7" stroke="#6EE7A0" strokeWidth="2" strokeLinecap="round" /><path d="M3 -1.8 q2 -1.4 0 -3 M6.6 -1.8 q2 -1.4 0 -3 M2 1.6 h6.6" transform="translate(0 1.6)" fill="none" stroke={CARROT} strokeWidth="1.1" strokeLinecap="round" /></g>; })()}
        <Line dots={face(-54, 3.8, 54, 32, 3)} fill={STEEL} stroke={INK} width={2.2} />
        <Line dots={GLASS} fill={blend(glow * fire, "#5A2410", "#7A3212")} stroke={INK} width={2.4} />
        {[11.6, 18.8].map((z) => <Line key={z} dots={[at(-44, 0, z), at(44, 0, z)]} isOpen stroke="#C08A5A" width={0.9} />)}
        {/* two loaves on the grid */}
        {[-20, 18].map((x) => { const [cx, cy] = at(x, 0, 12); return <g key={x} transform={`translate(${f(cx)} ${f(cy)})`}><path d="M-15 0 Q-17 -9.4 -7 -10.6 H7 Q17 -9.4 15 0 Z" fill="#D9924A" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" /><path d="M7 -10 Q15 -8.6 13.8 -0.8 H8 Q12 -6 7 -10 Z" fill="#A8642A" /><path d="M-8 -8.6 L-5 -3 M-1.4 -9 L1.6 -3.4 M5 -9 L8 -3.6" stroke="#F3C889" strokeWidth="1.8" strokeLinecap="round" /></g>; })}
        <Line dots={cutTo([[74, 120], [88, 120], [70, 190], [56, 190]], GLASS)} fill={PAPER} opacity={0.16} /><Line dots={cutTo([[93, 120], [97, 120], [79, 190], [75, 190]], GLASS)} fill={PAPER} opacity={0.16} />
        <Line dots={GLASS} stroke={INK} width={2.4} />
        <Line dots={[at(-46, -3, 29.8), at(46, -3, 29.8)]} isOpen stroke={INK} width={4.6} /><Line dots={[at(-46, -3, 30), at(46, -3, 30)]} isOpen stroke={STEEL_L} width={2} />
        {[-1, 1].map((s) => <React.Fragment key={s}><Line dots={s < 0 ? face(LEFT + 4, 5, -59, 31, 2) : face(59, 5, -LEFT - 4, 31, 2)} stroke={INK} width={1.5} /><Line dots={[at(s * 63, -1, 24), at(s * 63, -1, 13)]} isOpen stroke={INK} width={3.6} /><Line dots={[at(s * 63, -1, 23.6), at(s * 63, -1, 13.4)]} isOpen stroke={STEEL_L} width={1.4} /></React.Fragment>)}

        {[POT, PAN].map(([x, y]) => <Grate key={x} x={x} y={y}><Flames x={x} y={y} r={14.6} t={t} on={fire} /></Grate>)}
        <Pot t={t} lift={lift} />
        <g transform={`translate(${f(PAN_X)} ${f(PAN_Y + dip)}) rotate(${f(angle)} 60 -20)`}>
          <Pan>
            {VEGETABLES.map(({ x, y, Item }, i) => { const p = Math.min(1, Math.max(0, (c - 27 - i * 1.3) / (17 + (i % 3) * 4))); return (p <= 0 || p >= 1) && <g key={i} transform={`translate(${x} ${y}) rotate(${i * 40})`} opacity={soft(t, 4 + i, 12 + i)}><Item /></g>; })}
          </Pan>
        </g>
      </g>
      {/* what is in the air */}
      {VEGETABLES.map(({ x, y, Item }, i) => {
        const p = Math.min(1, Math.max(0, (c - 27 - i * 1.3) / (17 + (i % 3) * 4)));
        if (p <= 0 || p >= 1) return null;
        // it leaves and lands exactly where the tilted pan holds it: no hop at the change from pan to air
        const held = 1 - toss(p);
        const a = (angle * held * Math.PI) / 180;
        const [dx, dy] = [x - 60, y + 20];
        const [px, py] = [60 + dx * Math.cos(a) - dy * Math.sin(a), -20 + dx * Math.sin(a) + dy * Math.cos(a)];
        const drift = Math.sin(Math.PI * swell(p)) * (i - 3) * 2.6;
        return <g key={i} transform={`translate(${f(PAN_X + px + drift)} ${f(PAN_Y + py + dip * held - toss(p) * (30 + ((i * 13) % 17)))}) rotate(${f(angle * held + swell(p) * 360 * (i % 2 ? 1 : -1) + i * 40)})`}><Item /></g>;
      })}
    </>
  );
};
