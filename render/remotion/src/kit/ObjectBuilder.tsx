import React from "react";
import { blend, lamp, puff, soft, toAndFro, toss } from "./calm";
import { type Draw, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, reach } from "./objectStyle";
import { type Dot, createView, straight } from "./paperShapes";
import { Line, Tube, Turned } from "./SolidParts";
import { curveDots } from "./solidShapes";

/**
 * Building: a wall of clinker in stretcher bond. Brick after brick lifts off the pallet, flies in an arc and is laid into
 * its mortar, always half a brick further than the row below; the line between the two laths moves up with every row, the
 * trowel goes along. When the last brick lies, the crane lowers a spirit level onto the wall and its bubble finds the middle.
 * Bricks are whole and solid from the first moment: they come from the pallet, not out of nothing.
 */
const [CLAY, CLAY_D, CLAY_L] = ["#C95A40", "#96382A", "#E88A6E"];
const TONES = [[CLAY, CLAY_D, CLAY_L], ["#D9694F", "#A2432F", "#F09B80"], ["#B94A34", "#842E20", "#DB7A60"]] as const;
const [MORTAR, MORTAR_D] = ["#D3D0C8", "#A9A598"];
const [WOOD, WOOD_D, WOOD_L] = ["#D2A066", "#9B6B38", "#EBC592"];
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F1F4F9"];

const view = createView({ tilt: 17, far: 760, at: [100, 181] });
const [LONG, TALL, THICK, JOINT] = [34.2, 9.9, 16, 2.5]; // brick 240 x 71 x 115 mm, joint about 10 mm
const PITCH = LONG + JOINT;
const ROW = TALL + JOINT;
const LEFT = -84;
const HALF = (LONG - JOINT) / 2;
const RIGHT = LEFT + 3 * PITCH + HALF;
const BASE = 2; // rows that stand already

const FIRST = 14;
const EVERY = 5;
const ROWS = 4;
const COUNT = 16;
const DONE = FIRST + COUNT * EVERY;
const LANDING = 24;

type Spot = { x: number; w: number };
/** Where the bricks of a row lie: the half brick is at the left end or at the right end by turns. */
const rowSpots = (row: number): Spot[] => (row % 2 ? [{ x: LEFT, w: HALF }, ...[0, 1, 2].map((i) => ({ x: LEFT + HALF + JOINT + i * PITCH, w: LONG }))] : [...[0, 1, 2].map((i) => ({ x: LEFT + i * PITCH, w: LONG })), { x: LEFT + 3 * PITCH, w: HALF }]);
const BRICKS = Array.from({ length: COUNT }, (_, n) => {
  const row = Math.floor(n / 4);
  const order = row % 2 ? 3 - (n % 4) : n % 4; // rows are laid to and fro
  return { n, row: row + BASE, ...rowSpots(row + BASE)[order], start: FIRST + n * EVERY };
});
/* the stack on the pallet: four layers, four deep; the upper ones go first, the near ones first */
const STACK_X = 51.5;
const stackSpot = (n: number) => { const layer = 3 - Math.floor(n / 4); const deep = n % 4; return { x: STACK_X, y: 1 + deep * (THICK + 0.8), z: 8.6 + layer * (TALL + 0.5) }; };

const Brick = ({ x, y, z, w, tone, line = 1.25 }: { x: number; y: number; z: number; w: number; tone: number; line?: number }) => {
  const [fill, dark, light] = TONES[tone % 3];
  const at = (u: number, v: number, h: number) => view(x + u, y + v, z + h);
  const front = [at(0, 0, TALL), at(w, 0, TALL), at(w, 0, 0), at(0, 0, 0)];
  const top = [at(0, THICK, TALL), at(w, THICK, TALL), at(w, 0, TALL), at(0, 0, TALL)];
  return (
    <>
      <Line dots={[...top.slice(0, 3), front[2], front[3], front[0]]} fill={fill} stroke={INK} width={line * 1.5} />
      <Line dots={top} fill={light} stroke={INK} width={line * 0.5} />
      <Line dots={[at(0.8, 0, 2.4), at(w - 0.8, 0, 2.4), at(w - 0.8, 0, 0.7), at(0.8, 0, 0.7)]} fill={dark} opacity={0.75} />
      <Line dots={[at(1.8, 0, TALL - 1.7), at(w * 0.55, 0, TALL - 1.7)]} isOpen stroke={light} width={1} />
      {/* pits and burnt spots, different on every brick */}
      {[[0.2, 0.44, 1.2], [0.47, 0.6, 0.8], [0.68, 0.38, 1.4], [0.86, 0.66, 0.8]].filter((_, i) => w > 20 || i % 2 === 0).map(([u, v, r], i) => { const [cx, cy] = at(((u + tone * 0.13) % 0.9) * w + 1.4, 0, v * TALL); return <ellipse key={i} cx={cx} cy={cy} rx={r} ry={r * 0.5} fill={dark} />; })}
    </>
  );
};

/** One finished course: mortar bed and joints first, set back a little, then the bricks. */
const Bed = ({ row, from, to }: { row: number; from: number; to: number }) => (to - from < 0.5 ? null : <Line dots={[view(from, 0.7, row * ROW + TALL * 0.9), view(to, 0.7, row * ROW + TALL * 0.9), view(to, 0.7, row * ROW - JOINT), view(from, 0.7, row * ROW - JOINT)]} fill={MORTAR} />);

const Pallet = () => (
  <>
    <Line dots={[view(46, -3), view(94, -3), view(98, 66), view(52, 66)]} fill={INK} opacity={0.2} />
    {[48, 66, 84].map((x) => <React.Fragment key={x}><Line dots={[view(x, -1, 5.4), view(x + 7, -1, 5.4), view(x + 7, -1, 0), view(x, -1, 0)]} fill={WOOD_D} stroke={INK} width={1.8} /></React.Fragment>)}
    <Line dots={[view(46.6, 68, 8), view(93, 68, 8), view(93, -1, 8), view(46.6, -1, 8)]} fill={WOOD} stroke={INK} width={2.6} />
    {[14, 31, 48].map((y) => <Line key={y} dots={[view(47, y, 8), view(92.6, y, 8)]} isOpen stroke={WOOD_D} width={1.6} />)}
    <Line dots={[view(46.6, -1, 8), view(93, -1, 8), view(93, -1, 5.2), view(46.6, -1, 5.2)]} fill={WOOD_L} stroke={INK} width={2} />
    {[51.6, 69.6, 87.6].map((x) => { const [cx, cy] = view(x, -1, 6.6); return <circle key={x} cx={cx} cy={cy} r="0.7" fill={INK} />; })}
  </>
);

const Lath = ({ x }: { x: number }) => {
  const at = (u: number, z: number) => view(x + u, -2.4, z);
  return (
    <>
      <Line dots={[at(-2.2, 86), at(2.2, 86), at(2.2, 0), at(-2.2, 0)]} fill={WOOD} stroke={INK} width={2.2} />
      <Line dots={[at(0.8, 84), at(1.4, 84), at(1.4, 1), at(0.8, 1)]} fill={WOOD_D} />
      {/* marks for the courses */}
      {Array.from({ length: 7 }, (_, i) => <Line key={i} dots={[at(-1.5, i * ROW + TALL), at(0.2, i * ROW + TALL)]} isOpen stroke={RED_D} width={0.9} />)}
    </>
  );
};

const Level = ({ bubble }: { bubble: number }) => (
  <>
    <path d="M-46 -13 H46 Q48 -13 48 -11 V-2 Q48 0 46 0 H-46 Q-48 0 -48 -2 V-11 Q-48 -13 -46 -13 Z" fill={YELLOW} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M-46.4 -3.4 H46.4 V-2 Q46.4 -1.6 46 -1.6 H-46 Q-46.4 -1.6 -46.4 -2 Z" fill={YELLOW_D} /><path d="M-42 -11 H-12 M12 -11 H34" stroke={YELLOW_L} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M-48 -11 Q-48 -13 -46 -13 H-43 V0 H-46 Q-48 0 -48 -2 Z M48 -11 Q48 -13 46 -13 H43 V0 H46 Q48 0 48 -2 Z" fill="#3B414E" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
    {/* measuring marks along the lower edge */}
    <path d={Array.from({ length: 27 }, (_, i) => `M${-39 + i * 3} 0 v${i % 5 ? -1.6 : -2.8}`).join(" ")} stroke={INK} strokeWidth="0.6" />
    <rect x="-13" y="-10.6" width="26" height="7.4" rx="3.7" fill="#CDEBA8" stroke={INK} strokeWidth="1.7" />
    <path d="M-10 -4.8 H10" stroke="#9FCB6E" strokeWidth="1.4" strokeLinecap="round" />
    <ellipse cx={bubble} cy="-7.3" rx="4.2" ry="2.3" fill="#F6FFE8" stroke={GREEN_D} strokeWidth="1" /><path d={`M${bubble - 2.2} -8 q1.2 -0.8 2.4 -0.6`} fill="none" stroke={PAPER} strokeWidth="0.8" strokeLinecap="round" />
    <path d="M-5.4 -10.6 V-3.2 M5.4 -10.6 V-3.2" stroke={INK} strokeWidth="1.1" />
    {[-31, 31].map((x) => <g key={x}><circle cx={x} cy="-6.8" r="4" fill="#CDEBA8" stroke={INK} strokeWidth="1.6" /><path d={`M${x} -10 V-8.6 M${x} -5 V-3.6 M${x - 3} -6.8 h1.4 M${x + 1.6} -6.8 h1.4`} stroke={INK} strokeWidth="0.8" /><circle cx={x} cy="-6.8" r="1.2" fill="#F6FFE8" stroke={GREEN_D} strokeWidth="0.7" /></g>)}
  </>
);

const Trowel = ({ load }: { load: number }) => (
  <>
    <path d="M-23 3.4 Q-22 0.6 -18.6 -0.8 L3 -7.4 Q6.6 -8 7 -4.6 L7.4 1.6 Q7.4 4.6 4 5 L-17.4 7 Q-22.6 7 -23 3.4 Z" fill={STEEL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M-20 3 L4 -3.6" stroke={STEEL_L} strokeWidth="1.5" strokeLinecap="round" /><path d="M-19 5.6 L5.4 3.4 L5.6 1.4 Z" fill={STEEL_D} />
    {load > 0.02 && <path d="M-17 1.4 Q-14 -6 -8 -5.6 Q-5.6 -9.6 0 -8 Q5 -6.6 4 -3 Q-6 1.6 -17 1.4 Z" fill={MORTAR} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" opacity={Math.min(1, load * 3)} transform={`scale(${(0.5 + 0.5 * load).toFixed(3)})`} />}
    <Tube dots={curveDots([[4, -1.4], [9, -5.4], [12, -8.6], [17, -8.4]], 6)} fill={STEEL_D} width={1.8} line={1.5} />
    <path d="M16 -11.4 Q25 -15.4 33.6 -14.4 Q36.6 -13.6 36.4 -11 Q36 -8.4 33 -8 Q25 -6.4 17 -6 Q14.6 -8.6 16 -11.4 Z" fill={WOOD_D} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" /><path d="M19 -11.4 Q26 -13.4 32.4 -12.6" fill="none" stroke={WOOD_L} strokeWidth="1.3" strokeLinecap="round" /><path d="M17.6 -11.6 L18.4 -6.4" stroke={STEEL} strokeWidth="1.6" />
  </>
);

export const BuilderObject: Draw = ({ t }) => {
  const swept = Math.min(t, DONE + 18) - FIRST - 12;
  const laid = Math.min(ROWS, Math.max(0, (t - FIRST - LANDING) / (EVERY * 4)));
  const height = (row: number) => row * ROW - JOINT; // underside of a course
  // the line moves on when a course is full
  const course = [0, 1, 2, 3].reduce((sum, r) => sum + soft(t, FIRST + LANDING + (r + 1) * EVERY * 4 - 12, FIRST + LANDING + (r + 1) * EVERY * 4 + 4), 0);
  const lineZ = (BASE + Math.min(ROWS - 1, course)) * ROW + TALL;
  /* trowel */
  const rest = reach(t, [DONE + 10, DONE + 42], [0, 1]);
  const sweep = LEFT + 14 + toAndFro(swept, EVERY * 4) * (RIGHT - LEFT - 30);
  const [wx, wy] = view(sweep, -4, (BASE + laid) * ROW + 6);
  const [tubX, tubY]: Dot = [33, 156];
  const [trowelX, trowelY, turn] = [wx + (tubX - wx) * rest, wy + (tubY - wy) * rest - toss(rest) * 14, -8 + Math.sin(t / 9) * 3 * (1 - rest) - rest * 52];
  /* crane: it carries the level over the wall, sets it down, lets go and hangs still */
  const over = reach(t, [10, DONE - 8], [146, 72]);
  const low = soft(t, DONE - 6, DONE + 34);
  const free = soft(t, DONE + 48, DONE + 82);
  const [wallX, wallY] = view((LEFT + RIGHT) / 2, 6, (BASE + ROWS) * ROW - JOINT + 0.6);
  const levelX = over + (wallX - over) * low;
  const levelY = 66 + (wallY - 66) * low;
  const hookY = levelY - 34 - free * 26;
  const sway = Math.sin(t / 21) * (0.9 * (1 - low) + 1.3 * free);
  const bubble = 7.6 * (1 - soft(t, DONE + 26, DONE + 66)) + Math.sin(t / 30) * 0.35;
  const slings: Dot[][] = [-1, 1].map((side) => [[levelX, hookY + 9], [levelX + side * (30 - free * 27), (levelY - 13) * (1 - free) + (hookY + 24) * free]]);
  return (
    <>
      {/* ground: sand and a kerb */}
      <Line dots={[view(-98, -7), view(98, -7), view(92, 74), view(-92, 74)]} fill="#E3D3B4" />
      <Line dots={[view(-98, -7), view(-60, -7), view(-62, 74), view(-92, 74)]} fill="#EFE3CB" />
      {[[-40, 40], [-10, 60], [22, 34], [34, 62], [-74, 62], [30, -3], [-6, -4.4]].map(([x, y]) => { const [cx, cy] = view(x, y); return <ellipse key={`${x}${y}`} cx={cx} cy={cy} rx="2" ry="0.8" fill="#BFA87C" />; })}
      <path d="M2.6 183 H197.4 V187.4 Q197.4 190.4 194.4 190.4 H5.6 Q2.6 190.4 2.6 187.4 Z" fill="#B89A66" />
      <Line dots={[view(-98, -7), [2.6, 187.6], [5.6, 190.4], [194.4, 190.4], [197.4, 187.6], view(98, -7), view(92, 74), view(-92, 74)]} stroke={INK} width={4} />
      <path d="M3 183 H197" stroke={INK} strokeWidth="1.8" />

      {/* crane: jib with its lattice, trolley, rope, hook block, slings */}
      <g transform={`translate(0 ${((1 - soft(t, 0, 16)) * -8).toFixed(2)})`} opacity={soft(t, 0, 10)}>
        <path d="M9 8 H191 M9 19 H191" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />
        <path d={Array.from({ length: 16 }, (_, i) => `M${11 + i * 11.1} 19 L${16.55 + i * 11.1} 8 L${22.1 + i * 11.1} 19`).join(" ")} fill="none" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d={Array.from({ length: 16 }, (_, i) => `M${11 + i * 11.1} 19 L${16.55 + i * 11.1} 8 L${22.1 + i * 11.1} 19`).join(" ")} fill="none" stroke={YELLOW_D} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M9 8 H191 M9 19 H191" stroke={YELLOW} strokeWidth="2.2" strokeLinecap="round" /><path d="M10 7.4 H190" stroke={YELLOW_L} strokeWidth="0.8" />
        <g transform={`translate(${levelX.toFixed(2)} 0)`}>
          <path d="M-12 17 H12 V24 Q12 26 10 26 H-10 Q-12 26 -12 24 Z" fill={RED} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" /><path d="M-9 23.6 H9" stroke={RED_D} strokeWidth="2" strokeLinecap="round" />
          {[-7.4, 7.4].map((x) => <g key={x} transform={`translate(${x} 19.4) rotate(${(levelX * 14).toFixed(1)})`}><circle r="3" fill={GREY} stroke={INK} strokeWidth="1.5" /><path d="M-2 0 H2" stroke={INK} strokeWidth="0.8" /></g>)}
        </g>
      </g>
      <g opacity={soft(t, 0, 10)} transform={`rotate(${sway.toFixed(3)} ${levelX.toFixed(2)} 26)`}>
        <path d={`M${levelX - 2.4} 26 V${hookY - 6} M${levelX + 2.4} 26 V${hookY - 6}`} stroke={INK} strokeWidth="1.5" />
        {slings.map((dots, i) => <Line key={i} dots={straight(dots[0], dots[1], 3)} isOpen stroke={INK} width={3.4} />)}
        {slings.map((dots, i) => <Line key={i} dots={straight(dots[0], dots[1], 3)} isOpen stroke="#E08A35" width={1.4} />)}
        <g transform={`translate(${levelX.toFixed(2)} ${hookY.toFixed(2)})`}>
          <path d="M-6 -7 H6 V0 Q6 3 3 3 H-3 Q-6 3 -6 0 Z" fill={YELLOW} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" /><path d="M-4 0.6 L0 -5 M0 1.4 L4 -4.4" stroke={INK} strokeWidth="1.5" />
          <path d="M0 3 V5.4 Q5.6 6 4.6 10 Q3 13.6 -1 12.6 Q-4.4 11.4 -4 8.4" fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" /><path d="M0 3 V5.4 Q5.6 6 4.6 10 Q3 13.6 -1 12.6 Q-4.4 11.4 -4 8.4" fill="none" stroke={STEEL} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </g>

      {/* pallet and what is still on it: far ones first, lower ones first */}
      <g opacity={soft(t, 0, 10)}>
        <Pallet />
        {[...BRICKS].sort((a, b) => stackSpot(a.n).z - stackSpot(b.n).z || stackSpot(b.n).y - stackSpot(a.n).y).map((b) => { const s = stackSpot(b.n); return t < b.start - 4 && <Brick key={b.n} x={s.x} y={s.y} z={s.z} w={b.w} tone={b.n % 3} />; })}
      </g>

      {/* the wall: shadow, courses that stand, courses that grow */}
      <g opacity={soft(t, 0, 10)}>
        <Line dots={[view(LEFT - 2, -3), view(RIGHT + 3, -3), view(RIGHT + 11, 20), view(LEFT + 6, 20)]} fill={INK} opacity={0.22} />
        {Array.from({ length: BASE }, (_, row) => <React.Fragment key={row}><Bed row={row} from={LEFT} to={RIGHT} />{rowSpots(row).map(({ x, w }, i) => <Brick key={x} x={x} y={0} z={row * ROW} w={w} tone={row * 2 + i} />)}</React.Fragment>)}
        {/* bed of mortar on the finished course, spread by the trowel */}
        {[0, 1, 2, 3].map((r) => { const p = soft(t, FIRST + r * EVERY * 4 + 2, FIRST + r * EVERY * 4 + LANDING + 14); const isBack = r % 2 === 1; const from = isBack ? RIGHT - (RIGHT - LEFT) * p : LEFT; const to = isBack ? RIGHT : LEFT + (RIGHT - LEFT) * p; const z = height(BASE + r); return p > 0.01 && <Line key={r} dots={[view(from, THICK - 1, z + JOINT), view(to, THICK - 1, z + JOINT), view(to, 0.5, z + JOINT), view(to, 0.5, z), view(from, 0.5, z), view(from, 0.5, z + JOINT)]} fill={MORTAR} stroke={MORTAR_D} width={0.7} />; })}
        {BRICKS.filter((b) => t >= b.start + LANDING).map((b) => {
          const isFromLeft = b.row % 2 === 0;
          const [jx, z] = [isFromLeft ? b.x - JOINT : b.x + b.w, b.row * ROW];
          const hasJoint = jx > LEFT && jx < RIGHT - 1;
          return <React.Fragment key={b.n}>{hasJoint && <Line dots={[view(jx - 0.2, 0.6, z + TALL * 0.94), view(jx + JOINT + 0.2, 0.6, z + TALL * 0.94), view(jx + JOINT + 0.2, 0.6, z), view(jx - 0.2, 0.6, z)]} fill={MORTAR} />}<Brick x={b.x} y={0} z={z} w={b.w} tone={b.n % 3} /></React.Fragment>;
        })}
        <Lath x={LEFT - 4.6} /><Lath x={RIGHT + 4.6} />
        {/* the line, tight between two clamps */}
        <Line dots={[view(LEFT - 4.6, -3, lineZ), view(RIGHT + 4.6, -3, lineZ)]} isOpen stroke={INK} width={1.9} />
        <Line dots={[view(LEFT - 4.6, -3, lineZ), view(RIGHT + 4.6, -3, lineZ)]} isOpen stroke="#FF7AB8" width={0.9} />
        {[LEFT - 4.6, RIGHT + 4.6].map((x) => { const [cx, cy] = view(x, -3, lineZ); return <rect key={x} x={cx - 3.4} y={cy - 2.4} width="6.8" height="4.8" rx="1" fill={RED} stroke={INK} strokeWidth="1.4" />; })}
      </g>
      {/* the level is always in front of the wall it comes down to: it never changes its place in the order */}
      <g transform={`rotate(${(low < 1 ? sway : 0).toFixed(3)} ${levelX.toFixed(2)} 26) translate(${levelX.toFixed(2)} ${levelY.toFixed(2)})`}><Level bubble={bubble} /></g>

      {/* bricks on their way: whole from the first moment; the one that left first stays in front */}
      {BRICKS.filter((b) => t >= b.start - 4 && t < b.start + LANDING).reverse().map((b) => {
        const p = (t - b.start + 4) / (LANDING + 4);
        const way = soft(p, 0.05, 1);
        const from = stackSpot(b.n);
        const lift = toss(soft(p, 0, 1)) * 26;
        return <Brick key={b.n} x={from.x + (b.x - from.x) * way} y={from.y + (0 - from.y) * soft(p, 0, 0.7)} z={from.z + (b.row * ROW - from.z) * way + lift} w={b.w} tone={b.n % 3} />;
      })}
      {/* a little dust where one has been set down */}
      {BRICKS.map((b) => { const p = (t - b.start - LANDING + 2) / 26; return p > 0 && p < 1 && [-1, 1].map((side) => { const [cx, cy] = view(b.x + b.w / 2 + side * (b.w / 2 + p * 5), -1, b.row * ROW + 1 + p * 3); return <ellipse key={`${b.n}${side}`} cx={cx} cy={cy} rx={3 * puff(p)} ry={1.7 * puff(p)} fill="#E9E4D8" stroke={MORTAR_D} strokeWidth="0.8" />; }); })}

      {/* tub with mortar, the trowel ends up in it */}
      <g opacity={soft(t, 0, 10)}>
        <ellipse cx="37" cy="181" rx="24" ry="4" fill={INK} opacity="0.24" />
        <Turned cx={35} profile={[[21, 162], [17, 178]]} flat={0.26} fill="#4A505E" dark="#23262E" light="#858D9D" line={3.4} top="#23262E" />
        <path d="M17.4 161.6 Q22 156.6 29 157.8 Q35 153.6 42 157 Q50 156.8 52.6 161.6 Q46 166.4 35 166.4 Q23 166.4 17.4 161.6 Z" fill={MORTAR} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d="M23 160.8 Q30 158.6 34 160.4 M38 159 Q44 158.6 47 161" fill="none" stroke={MORTAR_D} strokeWidth="1.3" strokeLinecap="round" /><path d="M25 162.8 Q32 164.6 40 163.4" fill="none" stroke={PAPER} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
      </g>
      <g transform={`translate(${trowelX.toFixed(2)} ${trowelY.toFixed(2)}) rotate(${turn.toFixed(2)})`}><Trowel load={(1 - rest) * (0.6 + 0.4 * lamp(swept, EVERY * 8))} /></g>
      {rest > 0.6 && <path d="M24.4 163.6 Q30 166.4 38 166 Q34 160.8 27 160.6 Z" fill={blend(0.3, MORTAR, PAPER_D)} opacity={soft(rest, 0.6, 1)} />}
    </>
  );
};
