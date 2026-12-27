import React from "react";
import { roll, soft } from "./calm";
import { HardHat } from "./HardHat";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREY, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { Own } from "./ownIds";
import type { Dot } from "./paperShapes";
import { Block, Box, Floor, Line } from "./SolidParts";
import { type Side, type Space, floorView, growFrom } from "./solidShapes";

/**
 * Tools (Ausbildung, skilled trades): a steel box lands, its two catches spring open and the lid swings back; hammer,
 * spanner, screwdriver and folding rule come up out of it, and a pair of cogs behind them begins to turn. A safety helmet
 * is put down in front of the corner.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#B9C2D0", "#7C8594", "#F1F4F9"];
const [ASH, ASH_D, ASH_L] = ["#D9A468", "#A9713A", "#F2CF9E"];
const RED_L = "#F0797E";
const f = (n: number) => n.toFixed(2);

/* the box: x right, y away, z up; its front stands 12 behind the edge of the floor */
const [X, Y, WIDE, DEEP, HIGH] = [-80, 12, 138, 40, 39];
const [LIFT, LID, WALL] = [2.6, 8, 2.4]; // feet, thickness of the lid, thickness of the walls
const at = (x: number, y: number, z = 0) => floorView(X + x, Y + y, LIFT + z);
const face = (x0: number, z0: number, x1: number, z1: number): Dot[] => [at(x0, 0, z1), at(x1, 0, z1), at(x1, 0, z0), at(x0, 0, z0)];

/** Cog with teeth that get narrower outwards, drawn round (0, 0). */
const cogDots = (teeth: number, r: number, out: number): Dot[] => Array.from({ length: teeth }, (_, i) => [[0, r], [0.2, r + out], [0.46, r + out], [0.66, r], [0.83, r]].map(([k, far]): Dot => { const a = ((i + k) * 2 * Math.PI) / teeth; return [Math.cos(a) * far, Math.sin(a) * far]; })).flat();
const [BIG, SMALL] = [cogDots(12, 21, 5), cogDots(8, 13.4, 5)];
const Cog: React.FC<{ dots: Dot[]; r: number; angle: number; fill: string; dark: string; light: string; holes: number; hub: number }> = ({ dots, r, angle, fill, dark, light, holes, hub }) => (
  <>
    <g transform={`translate(1.5 2) rotate(${f(angle)})`}><Line dots={dots} fill={dark} stroke={INK} width={2.8} /></g>
    <g transform={`rotate(${f(angle)})`}><Line dots={dots} fill={fill} stroke={INK} width={2.2} /></g>
    {/* light stays where it is while the cog turns */}
    <path d={`M${f(-r * 0.86)} 0 A${f(r * 0.86)} ${f(r * 0.86)} 0 0 1 0 ${f(-r * 0.86)}`} fill="none" stroke={light} strokeWidth="2.2" strokeLinecap="round" /><path d={`M${f(r * 0.86)} 0 A${f(r * 0.86)} ${f(r * 0.86)} 0 0 1 0 ${f(r * 0.86)}`} fill="none" stroke={dark} strokeWidth="2.2" strokeLinecap="round" />
    <g transform={`rotate(${f(angle)})`}>
      {Array.from({ length: holes }, (_, i) => <g key={i} transform={`rotate(${(i * 360) / holes})`}><circle cx={r * 0.57} r={r * 0.17} fill={INK} /><circle cx={r * 0.57} r={r * 0.1} fill="#5B6577" /></g>)}
    </g>
    <circle r={hub} fill={STEEL} stroke={INK} strokeWidth="2.2" /><g transform={`rotate(${f(angle)})`}><path d={`M-1.4 ${f(-hub)} H1.4 V${f(-hub * 0.4)} H-1.4 Z`} fill={INK} /></g><circle r={hub * 0.45} fill={STEEL_L} stroke={INK} strokeWidth="1.3" />
  </>
);

/* each tool stands on (0, 0) deep in the box and reaches up */
const Hammer = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M-3.4 4 L-4.8 -20 Q-4 -38 -3.6 -52 H3.6 Q4 -38 4.8 -20 L3.4 4 Z" fill={ASH} stroke={INK} strokeWidth="2.8" /><path d="M1 2 L2 -20 Q1.4 -40 1.4 -50 H2.6 Q3 -36 3.6 -20 L2.6 2 Z" fill={ASH_D} /><path d="M-2.4 -4 L-3 -20 Q-2.4 -36 -2 -46" fill="none" stroke={ASH_L} strokeWidth="1.3" />
    {/* head: face on the right, claw with its slit on the left */}
    <path d="M-5.4 -67 Q-17 -70 -27 -57.4 Q-29 -54 -26 -53.6 Q-17 -60 -7.4 -57.4 L-5.6 -51 H5.6 L6 -55.4 H11.4 V-53 Q11.4 -51.4 13 -51.4 H18.4 Q20 -51.4 20 -53 V-68.4 Q20 -70 18.4 -70 H13 Q11.4 -70 11.4 -68.4 V-66 H5.4 Q0 -69.4 -5.4 -67 Z" fill={STEEL} stroke={INK} strokeWidth="3.2" />
    <path d="M-7 -59.4 L-4.4 -53 H4.6 L5 -57.4 H18.4 V-53.2 H13.2 V-57.4 H5 Q0 -58.6 -7 -59.4 Z" fill={STEEL_D} /><path d="M-24 -56.4 Q-16 -62.4 -9.4 -61.6" fill="none" stroke={INK} strokeWidth="1.3" />
    <path d="M-19.6 -62.8 Q-13 -67 -6 -64.6 Q0 -66.6 5 -63.6 H11" fill="none" stroke={STEEL_L} strokeWidth="1.9" /><path d="M14 -67.6 V-55" stroke={STEEL_L} strokeWidth="1.6" /><path d="M-2 -67.6 H2" stroke={INK} strokeWidth="2" />
  </g>
);
const Spanner = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M-4 4 V-44 Q-12.4 -48 -12 -57.6 Q-11.4 -65 -5.4 -68 V-57 L0 -53.8 L5.4 -57 V-68 Q11.4 -65 12 -57.6 Q12.4 -48 4 -44 V4 Z" fill={STEEL} stroke={INK} strokeWidth="3" />
    <path d="M1.6 3 V-42 Q10 -46 10.2 -57 Q9.8 -62.6 7 -65 V-56.4 L0.8 -52 V3 Z" fill={STEEL_D} /><path d="M-2.4 -2 V-38" stroke={STEEL_L} strokeWidth="1.5" /><path d="M-10 -56 Q-9.6 -61 -7.4 -63" fill="none" stroke={STEEL_L} strokeWidth="1.5" />
    <path d="M-1.2 -36 V-14 M1.6 -36 V-14" stroke={INK} strokeWidth="0.9" />
  </g>
);
const Driver = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M0 4 V-30" stroke={INK} strokeWidth="5" strokeLinecap="butt" /><path d="M-0.4 4 V-30" stroke={STEEL_L} strokeWidth="2" strokeLinecap="butt" />
    <path d="M-4.4 -28 Q-7.4 -31 -7.4 -35 Q-5.6 -38 -7.6 -42 V-56 Q-7.4 -63.6 0 -63.6 Q7.4 -63.6 7.6 -56 V-42 Q5.6 -38 7.4 -35 Q7.4 -31 4.4 -28 Z" fill={BLUE} stroke={INK} strokeWidth="3" />
    <path d="M3.4 -61.4 Q6 -60 6 -56 V-42 Q4 -38 5.8 -35 Q5.8 -32 3.6 -29.4 H1.8 Q3.4 -36 2.4 -42 V-58 Z" fill={BLUE_D} /><path d="M-0.4 -58 V-43" stroke={YELLOW} strokeWidth="2.2" /><path d="M-4.6 -56 V-43 M-4.6 -34 L-3.4 -31" stroke={BLUE_L} strokeWidth="1.7" /><path d="M-4 -29.4 H4" stroke={INK} strokeWidth="1.2" />
  </g>
);
/** Folding rule: three limbs with joints, marks along one edge. */
const LIMBS: [Dot, Dot][] = [[[8, 4], [-6, -31]], [[-6, -31], [11, -54]], [[11, -54], [-1, -69]]];
const Rule = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {LIMBS.map(([[x0, y0], [x1, y1]], i) => {
      const long = Math.hypot(x1 - x0, y1 - y0);
      return (
        <g key={i} transform={`translate(${x0} ${y0}) rotate(${f((Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI)})`}>
          <path d={`M-3 -3.4 H${f(long + 3)} Q${f(long + 4.4)} 0 ${f(long + 3)} 3.4 H-3 Q-4.4 0 -3 -3.4 Z`} fill={YELLOW} stroke={INK} strokeWidth="2.6" /><path d={`M-2 2.2 H${f(long + 2)}`} stroke={YELLOW_D} strokeWidth="1.6" /><path d={`M4 -1.8 H${f(long - 5)}`} stroke={YELLOW_L} strokeWidth="1" />
          {Array.from({ length: Math.floor((long - 7) / 2.4) }, (_, k) => <path key={k} d={`M${f(4 + k * 2.4)} -3 v${k % 5 ? 2 : 3.6}`} stroke={INK} strokeWidth="0.75" strokeLinecap="butt" />)}
        </g>
      );
    })}
    {[[-6, -31], [11, -54]].map(([x, y]) => <React.Fragment key={x}><circle cx={x} cy={y} r="2.6" fill={STEEL} stroke={INK} strokeWidth="1.2" /><circle cx={x} cy={y} r="0.8" fill={INK} /></React.Fragment>)}
  </g>
);

const TOOLS: { x: number; y: number; from: number; tilt: number; Item: React.FC }[] = [
  { x: 122, y: 27, from: 26, tilt: 3, Item: Rule }, { x: 69, y: 26, from: 21, tilt: 1, Item: Spanner }, { x: 96, y: 22, from: 24, tilt: 6, Item: Driver }, { x: 32, y: 17, from: 18, tilt: -8, Item: Hammer },
];
const LID_TONES: Record<Side, string> = { top: RED_L, bottom: "#8E1319", front: RED, back: RED_D, left: RED, right: RED_D };

export const ToolsObject: Draw = ({ t }) => {
  const land = soft(t, 0, 19);
  const open = soft(t, 13, 36);
  const a = (open * 106 * Math.PI) / 180;
  const helmet = soft(t, 34, 55);
  const cogs = soft(t, 22, 43);
  const turn = roll(t, 30, 36) * 0.9;
  const idle = Math.sin(t / 19);
  /** Points of the lid: y runs from its front edge (-DEEP) to the hinge (0), z is its thickness. */
  const lid: Space = (x, y, z = 0) => at(x, DEEP + y * Math.cos(a) + z * Math.sin(a), HIGH - y * Math.sin(a) + z * Math.cos(a));
  const stand: Dot = at(37, 34, 0);
  const catches = soft(t, 9, 20);
  const handle = (
    <>{[[INK, 5.4], ["#3B414E", 2.4]].map(([colour, width]) => <Line key={colour} dots={[lid(51, -21, LID), lid(53, -21, LID + 7), lid(85, -21, LID + 7), lid(87, -21, LID)]} isOpen stroke={colour as string} width={width as number} />)}</>
  );
  return (
    <>
      <Floor fill="#C9D2E0" edge="#8790A0">
        {[[-80, 26], [-30, 52], [30, 6], [78, 40], [84, 12]].map(([x, y]) => { const [gx, gy] = floorView(x, y); return <path key={x} d={`M${f(gx)} ${f(gy)} h8 M${f(gx + 11)} ${f(gy)} h2`} stroke="#A9B4C6" strokeWidth="1.3" strokeLinecap="round" />; })}
        <Line dots={[at(-3, -2, -LIFT), at(WIDE + 8, -2, -LIFT), at(WIDE + 26, 24, -LIFT), at(WIDE + 6, DEEP, -LIFT), at(4, DEEP, -LIFT)]} fill={INK} opacity={0.2 * land} />
      </Floor>
      <g {...growFrom(land, 90, 182)}>
        {open > 0.55 && handle}
        {[8, WIDE - 14].map((x) => <Line key={x} dots={[at(x, 1, 0), at(x + 6, 1, 0), at(x + 5.4, 1, -LIFT), at(x + 0.6, 1, -LIFT)]} fill="#3B414E" stroke={INK} width={2.2} />)}
        {/* back and inside of the box, then the lid behind everything that comes out */}
        <Box on={at} at={[0, 0, 0]} size={[WIDE, DEEP, HIGH]} fill={RED} dark={RED_D} light={RED_L} line={5} inner={1.6} />
        <Line dots={[at(WALL, WALL, HIGH), at(WIDE - WALL, WALL, HIGH), at(WIDE - WALL, DEEP - WALL, HIGH), at(WALL, DEEP - WALL, HIGH)]} fill="#4E0B0F" stroke={INK} width={1.4} />
        <Line dots={[at(WALL, DEEP - WALL, HIGH), at(WIDE - WALL, DEEP - WALL, HIGH), at(WIDE - WALL, DEEP - WALL, HIGH - 10), at(WALL, DEEP - WALL, HIGH - 10)]} fill="#8E1319" />
        {open > 0.02 && (
          <Block on={lid} at={[0, -DEEP, 0]} size={[WIDE, DEEP, LID]} tones={LID_TONES} line={5} inner={1.5}>
            {(sides) => (
              <>
                {sides.includes("bottom") && (
                  <>
                    <Line dots={[lid(4, -DEEP + 4), lid(WIDE - 4, -DEEP + 4), lid(WIDE - 4, -3), lid(4, -3)]} fill="#6B0E13" stroke={INK} width={1.3} /><Line dots={[lid(6, -DEEP + 5.4), lid(WIDE * 0.7, -DEEP + 5.4)]} isOpen stroke="#C2444A" width={1.6} />
                    {/* clip strip with three spare bits */}
                    <Line dots={[lid(14, -20), lid(34, -20), lid(34, -15), lid(14, -15)]} fill="#3B414E" stroke={INK} width={1.2} />{[17, 24, 31].map((x) => <React.Fragment key={x}><Line dots={[lid(x, -26), lid(x, -13)]} isOpen stroke={INK} width={2.8} /><Line dots={[lid(x, -25.4), lid(x, -13.6)]} isOpen stroke={STEEL} width={1.2} /></React.Fragment>)}
                  </>
                )}
              </>
            )}
          </Block>
        )}
        <Own.clipPath id="tools-box"><path d={`M0 -40 H200 V${f(at(0, 0, 3)[1])} H0 Z`} /></Own.clipPath>
        <Own.g clipPath="url(#tools-box)">
          {/* cogs on their stand */}
          <g transform={`translate(${f((1 - cogs) * 26)} ${f((1 - cogs) * 118)})`}>
            {[[INK, 9], [STEEL, 4]].map(([colour, width]) => <path key={colour} d={`M${f(stand[0] + 15)} ${f(stand[1])} V62 L42 44 M${f(stand[0] + 15)} 62 L83.4 28`} fill="none" stroke={colour as string} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />)}
            <g transform="translate(42 44)"><Cog dots={BIG} r={21} angle={turn} fill={YELLOW} dark={YELLOW_D} light={YELLOW_L} holes={5} hub={5.4} /></g>
            <g transform="translate(79.6 28.6)"><Cog dots={SMALL} r={13.4} angle={-turn * 1.5 + 5} fill={BLUE} dark={BLUE_D} light={BLUE_L} holes={4} hub={4} /></g>
          </g>
          {TOOLS.map(({ x, y, from, tilt, Item }, i) => { const [px, py] = at(x, y, 6); return <g key={x} transform={`translate(${f(px)} ${f(py + (1 - soft(t, from, from + 21)) * 84)}) rotate(${f(tilt + idle * (i % 2 ? 0.6 : -0.6))}) scale(1.08)`}><Item /></g>; })}
        </Own.g>
        {/* front wall again, over the tools: pressed panel, seam, rivets, plate, catches */}
        <Line dots={[at(0, 0, HIGH), at(WIDE, 0, HIGH), at(WIDE - WALL, WALL, HIGH), at(WALL, WALL, HIGH)]} fill={RED_L} stroke={INK} width={1.2} />
        <Line dots={face(0, 0, WIDE, HIGH)} fill={RED} />
        <Line dots={face(WIDE - 13, 0, WIDE, HIGH)} fill={RED_D} /><Line dots={face(0, 0, WIDE, 4)} fill={RED_D} /><Line dots={[at(3, 0, HIGH - 2.6), at(WIDE - 18, 0, HIGH - 2.6)]} isOpen stroke={RED_L} width={2} />
        <Line dots={face(8, 6.4, WIDE - 8, 26.4)} stroke={INK} width={1.3} /><Line dots={[at(9.4, 0, 7.6), at(9.4, 0, 25), at(WIDE - 20, 0, 25)]} isOpen stroke={RED_L} width={1.3} />
        <Line dots={[at(0, 0, 0), at(0, 0, HIGH), at(WIDE, 0, HIGH), at(WIDE, 0, 0)]} stroke={INK} width={2.6} /><Line dots={[at(0, 0, HIGH), at(0, 0, 0), at(WIDE, 0, 0), at(WIDE, 0, HIGH)]} isOpen stroke={INK} width={5} />
        {[4, WIDE - 4].flatMap((x) => [4.6, HIGH - 7].map((z) => { const [cx, cy] = at(x, 0, z); return <circle key={`${x}${z}`} cx={cx} cy={cy} r="1.5" fill={STEEL_L} stroke={INK} strokeWidth="1" />; }))}
        <Line dots={face(49, 9.4, 89, 23.4)} fill={PAPER} stroke={INK} width={2} />
        <path d={`M${f(at(54, 0, 19)[0])} ${f(at(54, 0, 19)[1])} h15 m-15 5 h10`} stroke={GREY} strokeWidth="2" strokeLinecap="round" /><path d={`M${f(at(74, 0, 16)[0])} ${f(at(74, 0, 16)[1])} l3 3 l6 -7`} fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {[28, WIDE - 28].map((x) => {
          const [cx, cy] = at(x, 0, HIGH - 6);
          return (
            <g key={x} transform={`translate(${f(cx)} ${f(cy)})`} strokeLinejoin="round">
              <path d="M-5 -2.4 H5 V8.6 H-5 Z" fill={STEEL_D} stroke={INK} strokeWidth="1.7" /><circle cy="6" r="1.1" fill={INK} />
              {/* the clasp turns down on its pin and hangs */}
              <g transform={`translate(0 2) scale(1 ${f(1 - 2 * catches)})`}><path d="M-4 0 H4 L4.6 -9 Q0 -11 -4.6 -9 Z" fill={STEEL} stroke={INK} strokeWidth="1.8" /><path d="M-2.4 -1.6 L-2.8 -7.6" stroke={STEEL_L} strokeWidth="1.3" strokeLinecap="round" /></g><path d="M-5.4 2 H5.4" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
            </g>
          );
        })}
        {open <= 0.02 && <Block on={lid} at={[0, -DEEP, 0]} size={[WIDE, DEEP, LID]} tones={LID_TONES} line={5} inner={1.5} />}
        {open <= 0.55 && handle}
      </g>
      <g transform={`translate(163 ${f(184.6 - (1 - helmet) * 40)}) rotate(${f((1 - helmet) * 14)}) scale(${f(0.98 * (0.2 + 0.8 * soft(helmet, 0, 0.6)))})`} opacity={Math.min(1, helmet * 90)}><HardHat /></g>
    </>
  );
};
