import React from "react";
import { roll, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createTurn, createView, ring, straight } from "./paperShapes";
import { Line, Tube, Turned } from "./SolidParts";
import { curveDots, growFrom, hullOf } from "./solidShapes";

/**
 * Shopping cart: a basket of welded wire on a frame of steel tube, wider and higher at the handle, with a flap for a
 * child, a coin lock on its chain and four castors. It rolls in, a coin goes into the lock, the groceries sink in one after
 * the other and the basket gives a little under each. Then it rolls on through the shop.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#7D8798", "#F4F6FA"];
const [RUBBER, RUBBER_L] = ["#2B2F38", "#5B6272"];
const [CRUST, CRUST_D, CRUST_L] = ["#D9924A", "#A8642A", "#F3C889"];
const [CARROT, CARROT_D] = ["#F08A2C", "#C9641C"];
const f = (n: number) => n.toFixed(2);

/* the cart: x forward, y down, z to our side; we see it from its handle, from the side and a little from above */
const turned = createTurn({ at: [101, 88], yaw: 33, pitch: 15, far: 640 });
const on = (x: number, y: number, z = 0): Dot => turned(x * 1.24, y * 1.24, z * 1.24);
type Spot = [x: number, y: number, z: number];
const mix = (a: Spot, b: Spot, p: number): Spot => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
const [BACK_TOP, FRONT_TOP, BACK_LOW, FRONT_LOW]: Spot[] = [[-40, -30, 25], [48, -24, 20], [-33, 13, 21], [42, 6, 16]];
const flip = ([x, y, z]: Spot): Spot => [x, y, -z];
type Wall = [topA: Spot, topB: Spot, lowA: Spot, lowB: Spot];
const NEAR: Wall = [BACK_TOP, FRONT_TOP, BACK_LOW, FRONT_LOW];
const FAR: Wall = [flip(BACK_TOP), flip(FRONT_TOP), flip(BACK_LOW), flip(FRONT_LOW)];
const REAR: Wall = [flip(BACK_TOP), BACK_TOP, flip(BACK_LOW), BACK_LOW];
const FRONT: Wall = [FRONT_TOP, flip(FRONT_TOP), FRONT_LOW, flip(FRONT_LOW)];
const FLOOR: Wall = [flip(BACK_LOW), flip(FRONT_LOW), BACK_LOW, FRONT_LOW];
/** Wires of one wall: upright ones and lying ones, all straight lines between its edges. */
const createWires = ([topA, topB, lowA, lowB]: Wall, upright: number, lying: number) => {
  const line = (a: Spot, b: Spot) => { const [p, q] = [on(...a), on(...b)]; return `M${f(p[0])} ${f(p[1])} L${f(q[0])} ${f(q[1])}`; };
  return {
    upright: Array.from({ length: upright - 1 }, (_, i) => line(mix(topA, topB, (i + 1) / upright), mix(lowA, lowB, (i + 1) / upright))).join(" "),
    lying: Array.from({ length: lying - 1 }, (_, i) => line(mix(topA, lowA, (i + 1) / lying), mix(topB, lowB, (i + 1) / lying))).join(" "),
  };
};
const WIRES = { near: createWires(NEAR, 12, 5), far: createWires(FAR, 12, 5), rear: createWires(REAR, 7, 5), front: createWires(FRONT, 7, 6), floor: createWires(FLOOR, 11, 5) };
const Wires = ({ of: { upright, lying }, isNear }: { of: { upright: string; lying: string }; isNear?: boolean }) => (isNear
  ? <><path d={lying} stroke={INK} strokeWidth="2.7" strokeLinecap="round" /><path d={lying} stroke={STEEL} strokeWidth="1.2" /><path d={upright} stroke={INK} strokeWidth="2.5" strokeLinecap="round" /><path d={upright} stroke={STEEL_L} strokeWidth="1.1" strokeLinecap="round" /></>
  : <><path d={lying} stroke={STEEL_D} strokeWidth="1.5" /><path d={upright} stroke={STEEL_D} strokeWidth="1.3" /></>);
const through = (spots: Spot[], parts = 6) => curveDots(spots.map((p) => on(...p)), parts);
const linear = (spots: Spot[]) => spots.map((p) => on(...p));

const HANDLE_X = -52;
const sideFrame = (s: 1 | -1): Dot[] => through([[HANDLE_X, -43, 26 * s], [-45, -37, 26 * s], [-41, -24, 25.4 * s], [-37, 14, 23 * s], [-36, 40, 22 * s], [-31, 47, 21.6 * s], [-18, 48, 21 * s], [40, 48, 17 * s]], 7);
const FRAMES = { near: sideFrame(1), far: sideFrame(-1) };
const RACK = Array.from({ length: 7 }, (_, i) => { const x = -26 + i * 10.4; const z = 21.4 - (x + 26) * 0.066; return [on(x, 48, -z), on(x, 48, z)]; });

/** A castor: plate, fork, wheel with its hub. */
const Castor = ({ x, z, spin }: { x: number; z: number; spin: number }) => {
  const disc = (r: number, at: number, parts = 24) => ring(0, 0, r, parts).map(([u, v]) => on(x - 2.4 + u, 60.4 + v, z + at));
  return (
    <>
      <Line dots={hullOf([...disc(7, -2), ...disc(7, 2)])} fill={RUBBER} stroke={INK} width={2.6} />
      <Line dots={disc(6.4, 2).slice(12, 20)} isOpen stroke={RUBBER_L} width={1.2} />
      <Line dots={disc(4.2, 2.1)} fill={STEEL} stroke={INK} width={1.1} />
      {[0, 1, 2].map((k) => { const a = spin + (k * Math.PI) / 3; return <Line key={k} dots={[on(x - 2.4 + Math.cos(a) * 3.8, 60.4 + Math.sin(a) * 3.8, z + 2.2), on(x - 2.4 - Math.cos(a) * 3.8, 60.4 - Math.sin(a) * 3.8, z + 2.2)]} isOpen stroke={STEEL_D} width={1.1} />; })}
      <Line dots={linear([[x - 4, 50, z + 3.4], [x + 5, 50, z + 3.4], [x - 0.4, 61.6, z + 3.4], [x - 4.4, 61.6, z + 3.4]])} fill={STEEL} stroke={INK} width={1.9} />
      <Line dots={linear([[x + 1.6, 51, z + 3.5], [x + 3.6, 51, z + 3.5], [x - 0.8, 61, z + 3.5], [x - 1.8, 61, z + 3.5]])} fill={STEEL_D} />
      <Line dots={linear([[x - 5.4, 49, z], [x + 6.4, 49, z]])} isOpen stroke={INK} width={5} /><Line dots={linear([[x - 5, 48.6, z], [x + 6, 48.6, z]])} isOpen stroke={STEEL} width={2} />
      <Line dots={ring(x - 2.4, 60.4, 1.3, 10).map(([u, v]) => on(u, v, z + 3.6))} fill={INK} />
    </>
  );
};

/* ---------------------------------------------------------------- groceries: each drawn round the middle of its foot */
const Milk = () => (
  <g strokeLinejoin="round">
    <path d="M-12 0 V-34 L-8 -44 H8 L14 -36 V-3 L5 2 Z" fill={PAPER} stroke={INK} strokeWidth="3" />
    <path d="M5 2 V-33 L14 -36 V-3 Z" fill={PAPER_D} stroke={INK} strokeWidth="1.3" /><path d="M5 -33 L8 -44 L14 -36 Z" fill="#C9D3E4" stroke={INK} strokeWidth="1.3" />
    <path d="M-12 -34 H5" stroke={INK} strokeWidth="1.3" /><rect x="-8.6" y="-48" width="17" height="4.6" rx="0.8" fill={PAPER} stroke={INK} strokeWidth="2" />
    <circle cx="-3" cy="-38.6" r="3.2" fill={RED} stroke={INK} strokeWidth="1.5" /><path d="M-4.6 -39.6 L-3.4 -40.4" stroke={PAPER} strokeWidth="1" strokeLinecap="round" />
    <path d="M-12 -17 Q-8 -22 -3.4 -18 T5 -19 V2 L-12 0 Z" fill={BLUE} stroke={INK} strokeWidth="1.3" /><path d="M5 -19 Q9 -23 14 -21 V-3 L5 2 Z" fill={BLUE_D} stroke={INK} strokeWidth="1.3" />
    <path d="M-8.4 -29.6 H1.6 M-8.4 -25.8 H-2" stroke={BLUE} strokeWidth="2" strokeLinecap="round" /><path d="M-9.6 -12 Q-7 -15 -4 -13" fill="none" stroke={BLUE_L} strokeWidth="1.6" strokeLinecap="round" />
  </g>
);
const Bread = () => (
  <g strokeLinejoin="round" transform="rotate(13)">
    <path d="M-7 -10 V-50 Q-6.4 -59 0 -59 Q6.6 -59 7 -50 V-10 Z" fill={CRUST} stroke={INK} strokeWidth="3" /><path d="M2.6 -57.4 Q5.6 -55.6 5.6 -50 V-10 H2 Z" fill={CRUST_D} />
    {[-52, -44, -36].map((y) => <path key={y} d={`M-4.8 ${y} Q-1 ${y + 0.6} 4 ${y + 6} Q-1 ${y + 5.2} -4.8 ${y} Z`} fill={CRUST_L} stroke={CRUST_D} strokeWidth="0.8" />)}
    <path d="M-10 -31 L-6 -29 L-2 -31.4 L2.4 -29 L6.4 -31.4 L10 -29.4 L8.4 0 H-8.4 Z" fill={PAPER} stroke={INK} strokeWidth="2.6" /><path d="M5.4 -29.8 L8.6 -28.4 L7 -1.2 H4 Z" fill={PAPER_D} /><path d="M-4 -25 V-4 M0.6 -25 V-4" stroke={PAPER_D} strokeWidth="1.1" />
    <path d="M-1 -10 V-20 M-1 -12 Q-5 -13 -5 -16 M-1 -12 Q3 -13 3 -16 M-1 -16 Q-4.4 -17 -4 -20 M-1 -16 Q2.4 -17 2 -20" fill="none" stroke={CRUST_D} strokeWidth="1.3" strokeLinecap="round" />
  </g>
);
const Carrots = () => (
  <g strokeLinejoin="round" transform="rotate(20)">
    {[[-5, -30, -27], [-1, -28, -8], [3, -30, 12], [6, -29, 30]].map(([x, y, a]) => <g key={a} transform={`translate(${x * 0.6} ${y + 3}) rotate(${a})`}><path d="M0 1 Q-5.4 -8 0 -21 Q5.4 -8 0 1 Z" fill={a > 0 ? GREEN_D : GREEN} stroke={INK} strokeWidth="1.7" /><path d="M0 0 V-15 M0 -5 L-2 -8 M0 -5 L2 -8 M0 -10 L-1.6 -12.6 M0 -10 L1.6 -12.6" stroke="#7FD6A0" strokeWidth="0.8" strokeLinecap="round" /></g>)}
    {[[-6, -8], [6, 8], [0, 0]].map(([x, a]) => <g key={x} transform={`translate(${x} -28) rotate(${-a * 0.6})`}><path d="M-5.6 1 Q0 -3.6 5.6 1 Q5.4 14 0 28 Q-5.4 14 -5.6 1 Z" fill={CARROT} stroke={INK} strokeWidth="2.4" /><path d="M3.8 1.4 Q3.6 12 0.6 22 Q1.6 10 1.6 0 Z" fill={CARROT_D} /><path d="M-4 5 h3.4 M-0.4 10 h2.8 M-3 14.6 h2.6" stroke={CARROT_D} strokeWidth="1.1" strokeLinecap="round" /><path d="M-3.4 2.6 V8" stroke="#FFC078" strokeWidth="1.2" strokeLinecap="round" /></g>)}
    <path d="M-9 -24.6 Q0 -21.4 9 -24.6" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" /><path d="M-9 -24.6 Q0 -21.4 9 -24.6" fill="none" stroke={BLUE_L} strokeWidth="1.8" strokeLinecap="round" />
  </g>
);
const Cheese = () => (
  <g strokeLinejoin="round">
    <path d="M-19 -3 V-14 L9 -25 L19 -15 V-1 L-14 2 Z" fill={YELLOW} stroke={INK} strokeWidth="3" /><path d="M-19 -14 L9 -25 L19 -15 Z" fill={YELLOW_L} stroke={INK} strokeWidth="1.4" />
    <path d="M-17.6 -5 L17.8 -4.4 V-1.8 L-14 0.8 Z" fill={YELLOW_D} opacity="0.7" />
    {[[-9, -8, 2.4], [2, -5, 1.7], [9.4, -9.4, 3], [-1, -11.4, 1.3], [14.4, -4, 1.3]].map(([x, y, r]) => <g key={x}><ellipse cx={x} cy={y} rx={r} ry={r * 0.9} fill={YELLOW_D} stroke={INK} strokeWidth="1" /><path d={`M${f(x - r * 0.5)} ${f(y + r * 0.4)} Q${x} ${f(y + r * 0.8)} ${f(x + r * 0.5)} ${f(y + r * 0.3)}`} fill="none" stroke={YELLOW_L} strokeWidth="0.8" strokeLinecap="round" /></g>)}
    <ellipse cx="4" cy="-18.6" rx="3" ry="1.3" fill={YELLOW_D} stroke={INK} strokeWidth="0.9" />
  </g>
);
const Apple = () => (
  <g strokeLinejoin="round" transform="translate(0 -11)">
    <path d="M0 -8.6 Q-3 -11 -7 -10 Q-13.6 -7.6 -11.8 1.6 Q-9.4 12 -3 11 Q0 9.8 3 11 Q9.4 12 11.8 1.6 Q13.6 -7.6 7 -10 Q3 -11 0 -8.6 Z" fill={RED} stroke={INK} strokeWidth="2.8" /><path d="M6.6 -8.8 Q11.6 -6.8 10.2 1.6 Q8.2 9.8 3.6 9.6 Q8.4 1 6.6 -8.8 Z" fill={RED_D} />
    <path d="M-9 -2 Q-9 -6.4 -5.6 -7.4" fill="none" stroke="#FF9AA0" strokeWidth="2" strokeLinecap="round" /><path d="M-4 -7.4 Q0 -4.8 4 -7.4" fill="none" stroke={RED_D} strokeWidth="1.4" strokeLinecap="round" />
    <path d="M0 -7.6 Q0 -12.6 2.6 -15" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" /><path d="M1.4 -12 Q6 -17 11 -14 Q8 -9.6 1.4 -12 Z" fill={GREEN} stroke={INK} strokeWidth="1.6" />
  </g>
);
const Tin = () => (
  <>
    <Turned cx={0} profile={[[10, -26], [10, 0]]} flat={0.28} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={3} top={STEEL_L} />
    <Turned cx={0} profile={[[10.2, -21.6], [10.2, -3.4]]} flat={0.28} fill={RED} dark={RED_D} light="#FF8A8F" line={1.4} />
    <ellipse cy="-26" rx="7.2" ry="1.9" fill="none" stroke={STEEL_D} strokeWidth="1" /><path d="M-1 -26 Q3 -29 5.4 -26.6" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    <ellipse cx="-0.6" cy="-9.6" rx="5.4" ry="5.2" fill={PAPER} stroke={INK} strokeWidth="1.1" /><circle cx="-0.6" cy="-9" r="2.9" fill={RED} stroke={INK} strokeWidth="0.9" /><path d="M-2.6 -12 L-0.6 -10.8 L1.4 -12" fill="none" stroke={GREEN_D} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);
const SINK = 26;
/* in the order in which they are drawn: far ones first */
const GROCERIES: { at: number; spot: Spot; turn: number; size: number; Item: React.FC }[] = [
  { at: 12, spot: [18, -2, -10], turn: 0, size: 1.12, Item: Milk }, { at: 21, spot: [-6, 3, -12], turn: 2, size: 1.05, Item: Bread }, { at: 30, spot: [37, -5, -2], turn: 0, size: 1.02, Item: Carrots },
  { at: 57, spot: [-22, -6, -5], turn: 0, size: 1.12, Item: Tin }, { at: 39, spot: [16, 0, 9], turn: -3, size: 1.02, Item: Cheese }, { at: 48, spot: [-9, -3, 10], turn: -9, size: 1, Item: Apple },
];
const FULL = 82;

/* ---------------------------------------------------------------- floor of the shop */
const floor = createView({ tilt: 24, far: 640, at: [100, 184] });
const wrap = (v: number, m: number) => ((v % m) + m) % m;
const Shop = ({ gone }: { gone: number }) => (
  <>
    <Line dots={[floor(-97, 0), floor(97, 0), floor(88, 58), floor(-88, 58)]} fill="#E9EDF4" />
    {Array.from({ length: 6 }, (_, i) => { const x = wrap(i * 33 - gone, 198) - 99; const seen = soft(94 - Math.abs(x), 0, 12); return seen > 0 && <Line key={i} dots={[floor(x, 1), floor(x * 0.94, 57)]} isOpen stroke="#AEB8C8" width={1.4} opacity={seen} />; })}
    {[13, 27, 42].map((y) => <Line key={y} dots={[floor(-96.6 + y * 0.155, y), floor(96.6 - y * 0.155, y)]} isOpen stroke="#AEB8C8" width={1.3} />)}
    <path d="M3 184 H197 V187.6 Q197 190.6 194 190.6 H6 Q3 190.6 3 187.6 Z" fill="#AEB8C8" />
    <Line dots={[floor(-97, 0), [3, 187.6], [6, 190.6], [194, 190.6], [197, 187.6], floor(97, 0), floor(88, 58), floor(-88, 58)]} stroke={INK} width={4} />
    <path d="M3.6 184 H196.4" stroke={INK} strokeWidth="1.8" />
  </>
);

export const CartObject: Draw = ({ t }) => {
  const come = soft(t, 0, 32);
  const gone = roll(t, FULL, 40) * 0.72;
  const live = soft(t, FULL, FULL + 40);
  const spin = (gone - (1 - come) * 34) / 8.6;
  const dip = GROCERIES.reduce((sum, { at }) => sum + swell((t - at - SINK + 9) / 26), 0) * 0.9;
  const coin = soft(t, 8, 32);
  const [lockX, lockY] = on(HANDLE_X + 0.5, -42, 13);
  const [seatA, seatB] = [on(-36, -27, -17), on(-36, -27, 17)];
  const castor = (x: number, z: number) => <Castor x={x} z={z} spin={spin} />;
  return (
    <>
      <Shop gone={gone} />
      <g {...growFrom(soft(t, 0, 20), 90, 178)}>
        <Line dots={hullOf(linear([[-42, 68, -22], [42, 68, -18], [48, 68, 17], [-34, 68, 25]]))} fill={INK} opacity={0.2} />
        {castor(-32, -21)}{castor(38, -16)}
        <Tube dots={FRAMES.far} fill={STEEL_D} width={2.6} line={1.7} />
        {/* rack for crates below */}
        {RACK.map((dots, i) => <React.Fragment key={i}><Line dots={dots} isOpen stroke={INK} width={3} /><Line dots={dots} isOpen stroke={STEEL} width={1.2} /></React.Fragment>)}
        <Tube dots={linear([[40, 48, -17], [40, 48, 17]])} fill={STEEL} width={2.6} line={1.7} />
        {castor(38, 17)}
        <g transform={`translate(0 ${f(dip)})`}>
          {/* struts that carry the basket */}
          {[-1, 1].map((s) => <Tube key={s} dots={through([[34, 48, 17 * s], [31, 30, 17 * s], [22, 11, 17.4 * s]])} fill={s < 0 ? STEEL_D : STEEL} width={2.4} line={1.6} />)}
          <Line dots={linear([BACK_LOW, FRONT_LOW, flip(FRONT_LOW), flip(BACK_LOW)])} fill={INK} opacity={0.1} />
          <Wires of={WIRES.floor} /><Wires of={WIRES.far} /><Wires of={WIRES.front} />
          <Tube dots={linear([flip(BACK_TOP), flip(FRONT_TOP), FRONT_TOP])} fill={STEEL} width={2.2} line={1.6} />
          {/* flap for a child, folded up against the rear */}
          <Line dots={linear([[-37, -29, -21], [-37, -29, 21], [-33.4, 0, 19], [-33.4, 0, -19]])} fill={RED} stroke={INK} width={2.4} />
          <Line dots={linear([[-37, -28, 12], [-37, -28, 20], [-33.6, -1, 18], [-33.6, -1, 12]])} fill={RED_D} />
          {[-9, 9].map((z) => <Line key={z} dots={linear([[-36, -20, z - 6], [-36, -20, z + 6], [-34.4, -7, z + 5.4], [-34.4, -7, z - 5.4]])} fill="#5A1015" stroke={INK} width={1.3} />)}
          <Line dots={straight([seatA[0], seatA[1] + 1.6], [seatB[0], seatB[1] + 1.6], 2)} isOpen stroke="#FF8A8F" width={1.4} />

          {GROCERIES.map(({ at, spot, turn, size, Item }, i) => {
            const p = soft(t, at, at + SINK);
            const [x, y] = on(...spot);
            return p > 0 && <g key={i} transform={`translate(${f(x)} ${f(y - (1 - p) * 50 + Math.sin(t / 13 + i * 1.7) * 0.4 * live)}) rotate(${f(turn + (1 - p) * 16 * (i % 2 ? 1 : -1) + Math.sin(t / 15 + i * 1.7) * 0.8 * live)}) scale(${f(size * (0.3 + 0.7 * soft(p, 0, 0.45)))})`} opacity={Math.min(1, p * 90)}><Item /></g>;
          })}

          <Wires of={WIRES.rear} isNear /><Wires of={WIRES.near} isNear />
          <Tube dots={linear([flip(BACK_LOW), BACK_LOW, FRONT_LOW, flip(FRONT_LOW)])} fill={STEEL} width={1.9} line={1.5} />
          <Tube dots={linear([BACK_LOW, BACK_TOP])} fill={STEEL} width={1.9} line={1.5} /><Tube dots={linear([FRONT_LOW, FRONT_TOP])} fill={STEEL} width={1.9} line={1.5} />
          <Tube dots={linear([flip(BACK_TOP), BACK_TOP, FRONT_TOP])} fill={STEEL} light={STEEL_L} width={2.6} line={1.7} />
          {/* little sign on the side */}
          <Line dots={linear([[8, -20, 23], [30, -18.4, 21.8], [29, -6, 21], [8.6, -7, 21.8]])} fill={PAPER} stroke={INK} width={2} />
          <Line dots={linear([[11, -17, 23], [27, -15.8, 22]])} isOpen stroke={RED} width={2.4} /><Line dots={linear([[11, -12.4, 23], [22, -11.7, 22]])} isOpen stroke="#AEB8C8" width={1.8} />
        </g>
        {castor(-32, 22)}
        <Tube dots={FRAMES.near} fill={STEEL} light={STEEL_L} width={3} line={1.8} />
        {/* bumper on the front corner */}
        <Line dots={linear([[37, 48, 17], [43, 48, 16.6]])} isOpen stroke={INK} width={8} /><Line dots={linear([[37.6, 48, 17], [42.4, 48, 16.6]])} isOpen stroke={RED} width={4} />

        {/* handle: tube, plastic grip, coin lock with its chain */}
        <Tube dots={linear([[HANDLE_X, -43, -26], [HANDLE_X, -43, 26]])} fill={STEEL} width={3.4} line={1.8} />
        <Line dots={linear([[HANDLE_X, -43, -21], [HANDLE_X, -43, 23]])} isOpen stroke={INK} width={10} /><Line dots={linear([[HANDLE_X, -43, -21], [HANDLE_X, -43, 23]])} isOpen stroke={RED} width={6} />
        <g transform="translate(-0.6 -1.6)"><Line dots={linear([[HANDLE_X, -43, -20], [HANDLE_X, -43, 22]])} isOpen stroke="#FF8A8F" width={1.4} /></g>
        <g transform={`translate(${f(lockX)} ${f(lockY)}) rotate(9)`}>
          <path d={`M2 6 Q${f(-5 + Math.sin(t / 21) * 0.8)} 20 ${f(1 + Math.sin(t / 21) * 1.2)} 27`} fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" /><path d={`M2 6 Q${f(-5 + Math.sin(t / 21) * 0.8)} 20 ${f(1 + Math.sin(t / 21) * 1.2)} 27`} fill="none" stroke={STEEL_L} strokeWidth="1.6" strokeDasharray="2.2 1.3" />
          <g transform={`translate(${f(1 + Math.sin(t / 21) * 1.2)} 27)`}><rect x="-2.6" y="-1" width="5.2" height="4" rx="1" fill={YELLOW} stroke={INK} strokeWidth="1.3" /><path d="M-1.2 3 H1.2 V7.4 H-1.2 Z" fill={STEEL} stroke={INK} strokeWidth="1.1" /></g>
          <g transform={`translate(${f(-9 - (1 - coin) * 16)} -1)`} opacity={Math.min(1, coin * 90)}><circle r="5.2" fill={YELLOW} stroke={INK} strokeWidth="1.9" /><circle r="3.2" fill={STEEL_L} stroke={YELLOW_D} strokeWidth="1" /><path d="M-3.8 -1.6 Q-3 -3.6 -1.2 -4" fill="none" stroke={YELLOW_L} strokeWidth="1" strokeLinecap="round" /></g>
          <rect x="-8" y="-8.4" width="16" height="14.8" rx="2.6" fill={RUBBER} stroke={INK} strokeWidth="2.4" /><path d="M-5.6 -6 H4.6" stroke={RUBBER_L} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M-8.4 -5 V3.4" stroke={INK} strokeWidth="2.6" strokeLinecap="round" /><circle cx="1.4" cy="-0.6" r="3.2" fill={STEEL} stroke={INK} strokeWidth="1.1" /><path d="M0 -0.6 H2.8" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
};
