import React from "react";
import { blend, lamp, roll, soft, toAndFro } from "./calm";
import { HardHat } from "./HardHat";
import { BLUE, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_L, reach } from "./objectStyle";
import { type Dot, createTurn, ring, roundRect, straight } from "./paperShapes";
import { Floor, Line, Tube } from "./SolidParts";
import { curveDots, floorView, growFrom, hullOf } from "./solidShapes";

/**
 * Electrician: a distribution board with its door open. Breakers sit side by side on rails, wires leave them through
 * slotted ducts: brown for the phase, blue for neutral, green and yellow for earth. An insulated screwdriver tightens the
 * last clamp, the breakers are switched on one after the other, and the lamp on top begins to glow.
 */
const [SHEET, SHEET_D, SHEET_L] = ["#D5DAE3", "#A3ACBC", "#F4F6FA"];
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F4F6FA"];
const [BRASS, BRASS_D] = ["#E5B84B", "#A87C18"];
const [DUCT, DUCT_D] = ["#8F99AA", "#6B7484"];
const [BROWN, BROWN_L] = ["#8A4B22", "#C98250"];
const f = (n: number) => n.toFixed(2);

const turned = createTurn({ at: [93, 105], yaw: -7, pitch: 5, far: 700 });
const on = (x: number, y: number, z = 0): Dot => turned(x * 0.94, y * 0.94, z * 0.94);
const [W, H, D] = [44, 62, 12]; // half of the cabinet
const BACK = -D + 1;
const flat = (dots: Dot[], z = BACK) => dots.map(([x, y]) => on(x, y, z));
const rect = (x0: number, y0: number, x1: number, y1: number): Dot[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** The door turns round its right edge; u from the hinge outwards. */
const DOOR = (118 * Math.PI) / 180;
const door = (u: number, y: number, z = 0): Dot => on(W - Math.cos(DOOR) * u + Math.sin(DOOR) * z, y, D + Math.sin(DOOR) * u + Math.cos(DOOR) * z);
const onDoor = (dots: Dot[]) => dots.map(([u, y]) => door(u, y));

/* breakers: eight on the lower rail, on the upper one a wide residual current switch and four more */
const MODULE = 9.2;
const LOWER = Array.from({ length: 8 }, (_, i) => -W + 7.6 + i * MODULE);
const FIRST = 28;
const ON = 64;
const LIVE_WIRES = LOWER.map((x, i) => { const from: Dot = [x + 4.4, 14]; const slot: Dot = [x + 4.4 + (i - 4) * 0.2, 6]; return flat([from, [from[0], 11], slot], BACK + 4); });

const Breaker = ({ x, y, up }: { x: number; y: number; up: number }) => {
  const [z, tall] = [BACK + 6, 22];
  const at = (u: number, v: number, w = z) => on(x + u, y + v, w);
  const toggleY = 11.6 - up * 4.6;
  return (
    <>
      <Line dots={hullOf([at(0.3, 0), at(8.9, 0), at(8.9, tall), at(0.3, tall), at(0.3, 0, BACK), at(8.9, 0, BACK), at(8.9, tall, BACK), at(0.3, tall, BACK)])} fill={PAPER_D} stroke={INK} width={2} />
      <Line dots={[at(0.3, 0), at(8.9, 0), at(8.9, tall), at(0.3, tall)]} fill={PAPER} stroke={INK} width={1.1} />
      <Line dots={[at(7, 0.8), at(8.4, 0.8), at(8.4, tall - 0.8), at(7, tall - 0.8)]} fill={PAPER_D} />
      <Line dots={[at(0.8, 5.6), at(8.4, 5.6), at(8.4, 17), at(0.8, 17)]} fill={SHEET} />
      <Line dots={[at(2.2, 6.8), at(7, 6.8), at(7, 15.8), at(2.2, 15.8)]} fill="#3B414E" stroke={INK} width={0.9} />
      <Line dots={[at(2.8, toggleY - 0.6, z + 2.6), at(6.4, toggleY - 0.6, z + 2.6), at(6.4, toggleY + 3.2, z + 1), at(2.8, toggleY + 3.2, z + 1)]} fill={blend(up, "#4A505E", GREEN)} stroke={INK} width={1} />
      <Line dots={[at(3.3, toggleY + 0.2, z + 2.4), at(5.6, toggleY + 0.2, z + 2.4)]} isOpen stroke={blend(up, "#8790A0", "#A9E8C4")} width={0.8} />
      {[2.8, 19.4].map((v) => <Line key={v} dots={ring(4.6, v, 1.5, 12).map(([u, w]) => at(u, w))} fill={STEEL_D} stroke={INK} width={0.8} />)}
      <Line dots={[at(1.6, 18), at(3, 18)]} isOpen stroke={BLUE} width={0.8} />
    </>
  );
};

const Duct = ({ y }: { y: number }) => (
  <>
    <Line dots={hullOf([...flat(rect(-W + 5, y, W - 5, y + 7), BACK + 5), ...flat(rect(-W + 5, y, W - 5, y + 7))])} fill={DUCT_D} stroke={INK} width={2} />
    <Line dots={flat(rect(-W + 5, y, W - 5, y + 7), BACK + 5)} fill={DUCT} stroke={INK} width={1} />
    {Array.from({ length: 23 }, (_, i) => -W + 8 + i * 3.3).map((x) => <React.Fragment key={x}><Line dots={flat([[x, y + 0.4], [x, y + 2.2]], BACK + 5)} isOpen stroke={INK} width={0.9} /><Line dots={flat([[x, y + 4.8], [x, y + 6.6]], BACK + 5)} isOpen stroke={INK} width={0.9} /></React.Fragment>)}
    <Line dots={flat([[-W + 7, y + 3.5], [W - 14, y + 3.5]], BACK + 5)} isOpen stroke="#B9C2D0" width={1} />
  </>
);

/** Bar of brass with its clamps; one of the screws can be turned. */
const Bar = ({ x, y, count, colour, turn }: { x: number; y: number; count: number; colour: string; turn?: number }) => (
  <>
    <Line dots={flat(rect(x - 1.8, y - 3, x + count * 5.4 + 1, y + 3.4), BACK + 3)} fill={colour} stroke={INK} width={1.6} />
    <Line dots={flat(rect(x, y - 1.8, x + count * 5.4 - 0.8, y + 2), BACK + 4)} fill={BRASS} stroke={INK} width={1} /><Line dots={flat(rect(x, y + 0.9, x + count * 5.4 - 0.8, y + 2), BACK + 4)} fill={BRASS_D} />
    {Array.from({ length: count }, (_, i) => { const a = i === 0 && turn !== undefined ? turn : 0.5 + i * 1.1; const [cx, cy] = [x + 2.3 + i * 5.4, y]; return <React.Fragment key={i}><Line dots={flat(ring(cx, cy, 1.8, 14), BACK + 4.6)} fill={STEEL_L} stroke={INK} width={0.8} /><Line dots={flat([[cx - Math.cos(a) * 1.3, cy - Math.sin(a) * 1.3], [cx + Math.cos(a) * 1.3, cy + Math.sin(a) * 1.3]], BACK + 4.6)} isOpen stroke={INK} width={0.8} /></React.Fragment>; })}
  </>
);

const Wire = ({ dots, fill, light, flow, stripes }: { dots: Dot[]; fill: string; light: string; flow?: number; stripes?: string }) => (
  <>
    <Line dots={dots} isOpen stroke={INK} width={3.4} /><Line dots={dots} isOpen stroke={fill} width={1.9} />
    {stripes ? <Line dots={dots} isOpen stroke={stripes} width={1.9} dash="2.4 2.4" cap="butt" /> : <Line dots={dots} isOpen stroke={light} width={0.6} />}
    {flow !== undefined && <Line dots={dots} isOpen stroke={YELLOW_L} width={1.1} dash="1.6 7.4" shift={-flow} />}
  </>
);

/** Bulb with a glowing filament in its holder; (0, 0) = where the holder stands. */
const Bulb = ({ glow, t }: { glow: number; t: number }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {glow > 0 && [23.5, 18].map((r, i) => <circle key={r} cy="-27" r={r * (0.86 + 0.14 * glow) + Math.sin(t / 21 + i) * 0.5} fill={YELLOW_L} opacity={glow * (i ? 0.5 : 0.32)} />)}
    <path d="M-10 0 L-7.4 -4 H7.4 L10 0 Z" fill={SHEET_D} stroke={INK} strokeWidth="2.4" /><path d="M-6 -10 H6 V-3.4 H-6 Z" fill="#3B414E" stroke={INK} strokeWidth="2.2" /><path d="M-4 -8.4 V-5" stroke="#7D8798" strokeWidth="1.3" />
    <path d="M-5 -13.6 H5 V-10 H-5 Z" fill={STEEL} stroke={INK} strokeWidth="1.6" /><path d="M-4.6 -11.8 H4.6" stroke={STEEL_D} strokeWidth="0.9" />
    <path d="M-5 -13.4 Q-5.6 -18 -10 -22.4 Q-14.6 -28 -11.6 -34.4 Q-7.6 -40.6 0 -40.6 Q7.6 -40.6 11.6 -34.4 Q14.6 -28 10 -22.4 Q5.6 -18 5 -13.4 Z" fill={blend(glow, "#EAF1FB", "#FFF0B8")} stroke={INK} strokeWidth="3" />
    <path d="M8 -36.6 Q12.6 -30 9 -23.6 Q5.6 -20 3.8 -15 H1.6 Q3 -21 6.6 -25 Q10 -30 8 -36.6 Z" fill={blend(glow, "#C9D6EA", YELLOW)} opacity="0.75" />
    <path d="M-2.4 -14 V-22 L-5.4 -30 M2.4 -14 V-22 L5.4 -30" fill="none" stroke={INK} strokeWidth="1" />
    <path d="M-5.4 -30 L-3.4 -26.6 L-1.2 -31 L1.2 -26.6 L3.4 -31 L5.4 -30" fill="none" stroke={blend(glow, "#6B7484", "#FF8A1F")} strokeWidth={1.3 + glow * 0.9} />
    <path d="M-9 -30 Q-8.4 -35 -4.4 -37" fill="none" stroke={PAPER} strokeWidth="2.2" />
  </g>
);

/** The insulated screwdriver, tip at the origin, handle to the left. */
const Driver = ({ turn }: { turn: number }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M0 0 H-10" stroke={INK} strokeWidth="4.6" /><path d="M-0.4 0 H-10" stroke={STEEL_L} strokeWidth="1.8" />
    <path d="M-8 -2.6 H-31 V2.6 H-8 Z" fill={RED} stroke={INK} strokeWidth="2.2" /><path d="M-9 -1 H-30" stroke="#FF8A8F" strokeWidth="1" />
    <path d="M-30 -4.6 Q-32.6 -7.6 -37 -7.4 Q-41 -5.4 -44 -7.4 H-61 Q-68 -7.2 -68 0 Q-68 7.2 -61 7.4 H-44 Q-41 5.4 -37 7.4 Q-32.6 7.6 -30 4.6 Z" fill={RED} stroke={INK} strokeWidth="3" />
    {/* the grooves run round while it turns: they get narrow towards the edge */}
    {Array.from({ length: 6 }, (_, i) => { const a = turn + (i * Math.PI) / 3; return Math.cos(a) > 0.1 && <path key={i} d={`M-45 ${f(Math.sin(a) * 6)} H-60`} stroke={YELLOW} strokeWidth={f(2.6 * Math.cos(a))} opacity={soft(Math.cos(a), 0.1, 0.4)} />; })}
    <path d="M-32 4.4 Q-37 6 -41 4.4 Q-46 6 -60 5.8 Q-64 5.8 -65.6 3" fill="none" stroke={RED_D} strokeWidth="2" /><path d="M-46 -5.4 H-60" stroke="#FF8A8F" strokeWidth="1.3" />
    <path d="M-30.4 -4.4 V4.4" stroke={INK} strokeWidth="1.3" />
  </g>
);

export const ElectricianObject: Draw = ({ t }) => {
  const stand = soft(t, 0, 18);
  const work = reach(t, [8, 30, 70, 96], [0, 1, 1, 0.24]);
  const turn = toAndFro(t - 26, 24) * 2.4 * (1 - soft(t, 60, 72));
  const glow = soft(t, ON, ON + 24) * (0.94 + 0.06 * lamp(t, 88));
  const flow = roll(t, ON) * 0.32;
  const helmet = soft(t, 12, 32);
  const screw = on(-W + 9.9, -45, BACK + 4.6);
  const isLive = t > ON;
  return (
    <>
      <Floor fill="#D9C7A8" edge="#A78B5E">
        {[13, 27, 42].map((y) => <Line key={y} dots={[floorView(-96.6 + y * 0.155, y), floorView(96.6 - y * 0.155, y)]} isOpen stroke="#B99E72" width={1.2} />)}
        {[[-50, 0, 13], [30, 0, 13], [-10, 13, 27], [68, 13, 27], [-66, 27, 42], [36, 27, 42]].map(([x, a, b]) => <Line key={`${x}`} dots={[floorView(x, a), floorView(x * 0.985, b)]} isOpen stroke="#B99E72" width={1.2} />)}
        <Line dots={[floorView(-52, 8), floorView(52, 8), floorView(76, 26), floorView(-46, 26)]} fill={INK} opacity={0.2 * stand} />
      </Floor>

      <g {...growFrom(stand, 100, 178)}>
        {/* cable from the board to the lamp, lamp on top */}
        <g transform={`translate(${on(8, -H, -2).map(f).join(" ")})`}><Bulb glow={glow} t={t} /></g>
        <Tube dots={curveDots([on(17, -H, 0), on(18, -H - 9, 0), on(25, -H - 10, 0), on(27, -H, 0)], 8)} fill="#4A505E" width={2.2} line={1.4} />
        {[-W + 7, W - 7].map((x) => <Line key={x} dots={[on(x - 5, H, 2), on(x + 5, H, 2), on(x + 4, H + 5, 2), on(x - 4, H + 5, 2)]} fill="#4A505E" stroke={INK} width={2.6} />)}
        {/* cabinet: outside, folded rim, inside in shade */}
        <Line dots={hullOf([...flat(rect(-W, -H, W, H), D), ...flat(rect(-W, -H, W, H), -D)])} fill={SHEET} stroke={INK} width={5.4} />
        <Line dots={[on(-W, -H, -D), on(W, -H, -D), on(W, -H, D), on(-W, -H, D)]} fill={SHEET_L} stroke={INK} width={1.6} />
        <Line dots={[on(W, -H, D), on(W, -H, -D), on(W, H, -D), on(W, H, D)]} fill={SHEET_D} stroke={INK} width={1.6} />
        <Line dots={flat(rect(-W, -H, W, H), D)} fill={SHEET} stroke={INK} width={2} />
        <Line dots={flat(rect(-W + 3.6, -H + 3.6, W - 3.6, H - 3.6), D)} fill="#5B6577" stroke={INK} width={2} />
        <Line dots={[on(-W + 3.6, H - 3.6, D), on(W - 3.6, H - 3.6, D), on(W - 3.6, H - 3.6, BACK), on(-W + 3.6, H - 3.6, BACK)]} fill="#B4BDCB" stroke={INK} width={1} />
        <Line dots={[on(-W + 3.6, -H + 3.6, D), on(-W + 3.6, H - 3.6, D), on(-W + 3.6, H - 3.6, BACK), on(-W + 3.6, -H + 3.6, BACK)]} fill="#7D8798" stroke={INK} width={1} />
        <Line dots={flat(rect(-W + 3.6, -H + 3.6, W - 3.6, H - 3.6))} fill="#E9EDF4" stroke={INK} width={1.4} />
        <Line dots={flat(rect(-W + 3.6, -H + 3.6, W - 3.6, -H + 9))} fill="#C3CBD8" />
        <Line dots={flat([[-W + 2, -H + 1.9], [W - 12, -H + 1.9]], D)} isOpen stroke={PAPER} width={1.3} />

        {/* feed: a grey cable with its three wires */}
        <Tube dots={[on(30, -H + 3, BACK + 3), on(30, -H + 9, BACK + 3)]} fill="#4A505E" width={5} line={1.4} cap="butt" />
        <Wire dots={curveDots(flat([[28.4, -52], [28, -44], [24, -35], [23, -29]], BACK + 3), 6)} fill={BROWN} light={BROWN_L} flow={isLive ? flow : undefined} />
        <Wire dots={curveDots(flat([[30, -52], [31, -47], [32, -38], [31, -29]], BACK + 3), 6)} fill={BLUE} light={BLUE_L} />
        <Wire dots={curveDots(flat([[31.6, -52], [38, -47], [37, -24], [36.4, 6], [36, 32], [26, 41], [8, 41.6], [3.6, 47.6]], BACK + 2), 7)} fill={GREEN} light={GREEN} stripes={YELLOW} />
        <Bar x={-W + 7.6} y={-45} count={10} colour={BLUE} turn={turn} />
        {[1, 3, 4, 6, 8].map((i) => <Wire key={i} dots={curveDots(flat([[-W + 9.9 + i * 5.4, -42.6], [-W + 9.9 + i * 5.4, -38], [-W + 10.4 + i * 5.2, -33.4]], BACK + 4), 5)} fill={BLUE} light={BLUE_L} />)}
        <Duct y={-35} />

        {/* upper rail: residual current switch with its test key, then four breakers */}
        {[-16, 26].map((y) => <React.Fragment key={y}><Line dots={flat(rect(-W + 5, y - 3, W - 5, y + 3), BACK + 1)} fill={STEEL} stroke={INK} width={1.2} /><Line dots={flat([[-W + 6, y - 1.6], [W - 6, y - 1.6]], BACK + 1)} isOpen stroke={STEEL_L} width={0.9} /></React.Fragment>)}
        {[0, 1, 2, 3].map((i) => <Breaker key={i} x={-W + 7.6 + i * MODULE} y={-26} up={soft(t, FIRST - 6 + i * 3, FIRST + 10 + i * 3)} />)}
        {(() => {
          const [x, y, z] = [-W + 7.6 + 4 * MODULE + 2, -26, BACK + 6.4];
          const up = soft(t, FIRST - 12, FIRST + 4);
          const at = (dots: Dot[], w = z) => dots.map(([u, v]) => on(x + u, y + v, w));
          return (
            <>
              <Line dots={hullOf([...at(rect(0, 0, 27, 22)), ...at(rect(0, 0, 27, 22), BACK)])} fill={PAPER_D} stroke={INK} width={2} /><Line dots={at(rect(0, 0, 27, 22))} fill={PAPER} stroke={INK} width={1.1} /><Line dots={at(rect(23.6, 0.8, 26.4, 21.2))} fill={PAPER_D} />
              <Line dots={at(rect(1, 5.4, 26, 17))} fill={SHEET} /><Line dots={at(rect(14, 6.6, 22, 15.8))} fill="#3B414E" stroke={INK} width={0.9} /><Line dots={at(rect(15, 11.2 - up * 4.2, 21, 15 - up * 4.2), z + 2.4)} fill={blend(up, "#4A505E", BLUE)} stroke={INK} width={1} />
              <Line dots={at(roundRect(3.4, 6.8, 8.4, 11, 1, 3), z + 0.8)} fill={YELLOW} stroke={INK} width={1} /><Line dots={at([[3.4, 13.4], [11, 13.4]])} isOpen stroke={STEEL_D} width={0.9} /><Line dots={at([[3.4, 15.4], [9, 15.4]])} isOpen stroke={STEEL_D} width={0.9} />
              {[3.6, 10.2, 16.8, 23.4].flatMap((u) => [2.7, 19.4].map((v) => <Line key={`${u}${v}`} dots={at(ring(u, v, 1.4, 12))} fill={STEEL_D} stroke={INK} width={0.8} />))}
            </>
          );
        })()}
        <Duct y={2} />
        {LIVE_WIRES.map((dots, i) => <Wire key={i} dots={dots} fill={BROWN} light={BROWN_L} flow={isLive ? flow + i * 2 : undefined} />)}
        {LOWER.map((x, i) => <Breaker key={x} x={x} y={15} up={soft(t, FIRST + i * 3, FIRST + 16 + i * 3)} />)}
        <Bar x={-W + 7.6} y={50} count={8} colour={GREEN_D} />
        {[0, 2, 3, 5].map((i) => <Wire key={i} dots={curveDots(flat([[-W + 9.9 + i * 5.4, 47.6], [-W + 10 + i * 5.4, 43], [-W + 11 + i * 7.6, 38]], BACK + 4), 5)} fill={GREEN} light={GREEN} stripes={YELLOW} />)}

        {/* hinges and the open door: list of the circuits, warning sign, lock */}
        {[-44, 42].map((y) => <Line key={y} dots={[on(W + 0.6, y - 4, D), on(W + 0.6, y + 4, D)]} isOpen stroke={INK} width={3.4} />)}
        <Line dots={hullOf([...onDoor(rect(0, -H + 1, 80, H - 1)), ...rect(0, -H + 1, 80, H - 1).map(([u, y]) => door(u, y, 3))])} fill={SHEET_D} stroke={INK} width={4.4} />
        <Line dots={onDoor(rect(0, -H + 1, 80, H - 1))} fill={SHEET} stroke={INK} width={1.8} /><Line dots={onDoor(rect(4, -H + 5, 76, H - 5))} fill={SHEET_L} stroke={STEEL_D} width={1.2} />
        <Line dots={onDoor(rect(14, -48, 66, -2))} fill={PAPER} stroke={INK} width={2} /><Line dots={onDoor(rect(15, -47.2, 65, -40))} fill={BLUE} />
        {[-34, -28, -22, -16, -10].map((y, i) => <React.Fragment key={y}><Line dots={[door(20, y), door(28, y)]} isOpen stroke={BLUE} width={1.5} /><Line dots={[door(34, y), door(34 + [22, 26, 18, 24, 14][i], y)]} isOpen stroke={STEEL_D} width={1.4} /></React.Fragment>)}
        <Line dots={onDoor([[40, 7], [62, 40], [18, 40]])} fill={YELLOW} stroke={INK} width={2.4} /><Line dots={onDoor([[43, 15], [33, 28.6], [39, 28.6], [35.6, 37.4], [47, 25], [41, 25]])} fill={INK} />
        <Line dots={onDoor(ring(70, 0, 4, 16))} fill={STEEL} stroke={INK} width={1.4} /><Line dots={[door(70, -2), door(70, 2)]} isOpen stroke={INK} width={1.4} />
        {[-H + 1, H - 1].map((y) => <Line key={y} dots={straight(door(2, y), door(78, y), 2)} isOpen stroke={INK} width={1} />)}
      </g>

      <g transform={`translate(${f(screw[0] - (1 - work) * 7)} ${f(screw[1] + (1 - work) * 62)}) rotate(${f(-31 - (1 - work) * 22)}) scale(${f(0.2 + 0.8 * soft(t, 8, 22))})`} opacity={soft(t, 8, 10)}><Driver turn={turn * 1.4} /></g>
      <g transform={`translate(28 ${f(182 - (1 - helmet) * 20)}) scale(${f(0.92 * (0.2 + 0.8 * soft(helmet, 0, 0.6)))})`} opacity={Math.min(1, helmet * 90)}><HardHat /></g>
      {/* a ring of spare wire */}
      <g transform={`translate(166 179) scale(${f(0.2 + 0.8 * soft(t, 14, 28))})`} opacity={soft(t, 14, 16)}>
        <ellipse cx="2" cy="2" rx="21" ry="5" fill={INK} opacity="0.22" />
        {[0, -2.6, -5.2].map((y) => <React.Fragment key={y}><ellipse cy={y} rx="17" ry="5" fill="none" stroke={INK} strokeWidth="5" /><ellipse cy={y} rx="17" ry="5" fill="none" stroke={BROWN} strokeWidth="2.4" /></React.Fragment>)}
        <path d="M-14 -7.6 Q-6 -10.4 3 -10.2" fill="none" stroke={BROWN_L} strokeWidth="1" strokeLinecap="round" /><path d="M9 -10.4 L12.6 2.4" stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d="M9 -10.4 L12.6 2.4" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
        <path d="M16.6 -3 Q23 -5 24 -10" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d="M16.6 -3 Q23 -5 24 -10" fill="none" stroke={BROWN} strokeWidth="2" strokeLinecap="round" /><path d="M24 -10 L24.6 -13" stroke={INK} strokeWidth="2.6" strokeLinecap="round" /><path d="M24 -10 L24.6 -13" stroke={BRASS} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </>
  );
};
