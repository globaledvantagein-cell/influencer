import React from "react";
import { during, soft } from "./calm";
import { HardHat } from "./HardHat";
import { swell } from "./motion";
import { BLUE_D, BLUE_L, type Draw, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createTurn, ring, roundRect } from "./paperShapes";
import { Block, Disc, Line, Mark, Patch, Plate, Slab, Tube } from "./SolidParts";
import { type Space, curveDots, growFrom, partOf } from "./solidShapes";

/**
 * Engineer: a gear train on a blueprint. A pencil draws the plan, three real gears are set on it, and a spanner turns the
 * big one stroke by stroke: it pushes the nut a sixth of a turn, lifts off, swings back and grips again. The two small gears
 * mesh with it, tooth in gap, and run the other way round. A white helmet lies in front.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#7C8594", "#F4F6FA"];
const [WOOD, WOOD_D, WOOD_L] = ["#C98F55", "#8F5C2C", "#EBC08D"];
const f = (n: number) => n.toFixed(2);
const RAD = Math.PI / 180;
const spin = (dots: Dot[], angle: number, [cx, cy]: Dot = [0, 0], size = 1): Dot[] => { const [c, s] = [Math.cos(angle * RAD) * size, Math.sin(angle * RAD) * size]; return dots.map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]); };

/* ---------------------------------------------------------------- gears: all teeth have the same size, so they mesh; tooth 0 looks along x */
const MODULE = 4.4;
const pitchOf = (teeth: number) => (teeth * MODULE) / 2;
const gearDots = (teeth: number): Dot[] => {
  const r = pitchOf(teeth);
  return Array.from({ length: teeth }, (_, i) => [[-0.27, -4.6], [-0.2, 0.4], [-0.115, 3.7], [0.115, 3.7], [0.2, 0.4], [0.27, -4.6], [0.5, -4.9]].map(([k, out]): Dot => { const a = ((i + k) * 2 * Math.PI) / teeth; return [Math.cos(a) * (r + out), Math.sin(a) * (r + out)]; })).flat();
};
type Gear = { teeth: number; at: Dot; from: number; dots: Dot[]; fill: string; dark: string; light: string; holes: number; comes: number };
const BIG: Gear = { teeth: 20, at: [-25, 2], from: 0, dots: gearDots(20), fill: STEEL, dark: STEEL_D, light: STEEL_L, holes: 5, comes: 8 };
/** A gear driven by the big one, at the angle `from` round it. */
const drivenGear = (teeth: number, from: number, look: Pick<Gear, "fill" | "dark" | "light" | "holes" | "comes">): Gear => { const far = pitchOf(BIG.teeth) + pitchOf(teeth); return { teeth, from, dots: gearDots(teeth), at: [BIG.at[0] + Math.cos(from * RAD) * far, BIG.at[1] + Math.sin(from * RAD) * far], ...look }; };
const GEARS = [BIG, drivenGear(10, 30, { fill: YELLOW, dark: YELLOW_D, light: YELLOW_L, holes: 4, comes: 14 }), drivenGear(8, -38, { fill: RED, dark: RED_D, light: "#FF8A8F", holes: 0, comes: 18 })];
/** How a driven gear stands when the big one has turned by `big`: one of its gaps takes the tooth that looks at it. */
const angleOf = ({ teeth, from }: Gear, big: number) => (-BIG.teeth / teeth) * (big - from) + from + 180 + 180 / teeth;
const [BACK, FRONT] = [5, 13];

const GearWheel: React.FC<{ gear: Gear; angle: number; size: number; on: Space }> = ({ gear: { teeth, at, dots, fill, dark, light, holes }, angle, size, on }) => {
  const r = pitchOf(teeth);
  const isBig = r > 30;
  const put = (own: Dot[]) => spin(own, angle, at, size);
  const [inner, outer] = [r * 0.4, r - (isBig ? 11 : 7)];
  const hole = (i: number): Dot[] => { const wide = 180 / holes - (isBig ? 13 : 17); const side = (far: number, isBack = false) => Array.from({ length: 9 }, (_, k): Dot => { const a = ((i * 360) / holes + (isBack ? 1 : -1) * (wide - (k * wide) / 4)) * RAD; return [Math.cos(a) * far, Math.sin(a) * far]; }); return [...side(outer), ...side(inner, true)]; };
  return (
    <>
      <Plate on={on} dots={put(dots)} back={BACK} front={FRONT} fill={fill} dark={dark} line={4.4 * (0.2 + 0.8 * size)} slices={5}>
        <Mark on={on} z={FRONT} dots={ring(at[0], at[1], (r - 7) * size, 48)} isClosed stroke={dark} width={isBig ? 1.6 : 0} /><Mark on={on} z={FRONT} dots={ring(at[0], at[1], (r - (isBig ? 7.4 : 5.6)) * size, 48).slice(26, 37)} stroke={light} width={isBig ? 2.4 : 1.8} />
        {Array.from({ length: holes }, (_, i) => { const own = put(hole(i)); return <g key={i}><Mark on={on} z={FRONT} dots={own} isClosed fill={dark} stroke={INK} width={2.2} /><Line dots={own.map(([x, y]) => { const [u, v] = on(x, y, FRONT); const [cu, cv] = on(at[0], at[1], FRONT); const [bu, bv] = on(x, y, BACK); return [u + (bu - u) * 0.6 + (cu - u) * 0.05, v + (bv - v) * 0.6 + (cv - v) * 0.05]; })} fill="#123F96" /><Mark on={on} z={FRONT} dots={own} isClosed stroke={INK} width={1.8} /></g>; })}
        {isBig && Array.from({ length: holes }, (_, i) => { const [[x, y]] = put([[Math.cos(((i + 0.5) * 2 * Math.PI) / holes) * 27, Math.sin(((i + 0.5) * 2 * Math.PI) / holes) * 27]]); return <g key={i}><Disc on={on} z={FRONT} cx={x} cy={y} r={2.2 * size} fill={STEEL_L} stroke={INK} width={1.2} /></g>; })}
        <Disc on={on} z={FRONT} cx={at[0]} cy={at[1]} r={r * 0.36 * size} fill={fill} stroke={INK} width={2} />
      </Plate>
    </>
  );
};

/** Open spanner along x: the jaw round (0, 0) opens to the left, its flats 9 from the middle; the ring end is at 78. */
const SPANNER: Dot[] = [
  ...curveDots([[-9.6, -9.2], [-9, -14], [-3, -17.6], [7, -18.6], [16, -14.6], [22, -7.6]], 5), ...curveDots([[30, -5.4], [58, -5.2], [68, -7.6], [76, -10.6], [85, -7.6], [88.4, 0], [85, 7.6], [76, 10.6], [68, 7.6], [58, 5.2], [30, 5.4]], 4),
  ...curveDots([[22, 7.6], [16, 14.6], [7, 18.6], [-3, 17.6], [-9, 14], [-9.6, 9.2]], 5), [4, 9.2], [9, 6], [11, 0], [9, -6], [4, -9.2],
];
const HEXAGON = Array.from({ length: 6 }, (_, i): Dot => [Math.cos(i * 60 * RAD) * 10.2, Math.sin(i * 60 * RAD) * 10.2]);
const PEN_RING = ring(BIG.at[0], BIG.at[1], 58, 72);
PEN_RING.push(PEN_RING[0]);
const PLAN: { dots: Dot[]; from: number; to: number; width: number; dash?: string }[] = [
  { dots: PEN_RING, from: 8, to: 62, width: 1.6 }, { dots: [[BIG.at[0], -68], [BIG.at[0], 68]], from: 18, to: 44, width: 1.1 }, { dots: [[-84, BIG.at[1]], [84, BIG.at[1]]], from: 22, to: 48, width: 1.1 },
  { dots: [[-83, -61], [33, -61]], from: 26, to: 52, width: 1.4 }, { dots: [[-78, -64], [-83, -61], [-78, -58]], from: 26, to: 34, width: 1.4 }, { dots: [[28, -64], [33, -61], [28, -58]], from: 44, to: 54, width: 1.4 },
  { dots: [[52, -62], [80, -62]], from: 34, to: 46, width: 2.2 }, { dots: [[52, -55], [74, -55]], from: 40, to: 52, width: 2.2 }, { dots: [[52, -48], [78, -48]], from: 46, to: 58, width: 2.2 },
  { dots: [[-83, 48], [-62, 48], [-62, 66], [-83, 66], [-83, 48]], from: 30, to: 56, width: 1.3 }, { dots: [[-79, 54], [-67, 54]], from: 44, to: 54, width: 1.3 }, { dots: [[-79, 60], [-70, 60]], from: 48, to: 58, width: 1.3 },
];

export const EngineerObject: Draw = ({ t }) => {
  const come = soft(t, 0, 21);
  const on = createTurn({ at: [98, 88 + (1 - come) * 13], yaw: -9 + Math.sin(t / 46) * 2, pitch: 6 + (1 - come) * 34, far: 560 });
  // a stroke: push, lift off, swing back, grip
  const since = t - 30;
  const n = since < 0 ? 0 : Math.floor(since / 84);
  const u = since < 0 ? 0 : since - n * 84;
  const [push, swing] = [soft(u, 0, 48), soft(u, 52, 80)];
  const turned = (n + push) * 60;
  const lift = (1 - soft(t, 16, 30)) * 34 + 15 * soft(u, 48, 57) * (1 - soft(u, 75, 84));
  const handle = 75 + 60 * (push - swing);
  const line = soft(t, 8, 62);
  const pen = partOf(PEN_RING, line);
  const [penX, penY] = on(...pen[pen.length - 1], 1);
  const penThere = during(t, 6, 76, 10, 12);
  const [hat, spanner] = [soft(t, 26, 45), soft(t, 14, 28)];
  const jaw: Space = (x, y, z = 0) => { const [[px, py]] = spin([[x, y]], handle, BIG.at); return on(px, py, z + lift); };
  return (
    <>
      {/* legs of the drawing board */}
      <Line dots={[[24, 187], [182, 187], [172, 181], [34, 181]]} fill={INK} opacity={0.16} />
      {[34, 160].map((x) => <g key={x}><Tube dots={[[x + 7, 150], [x + 11, 183]]} fill={WOOD_D} width={5} line={2} cap="butt" /><Tube dots={[[x, 150], [x - 4, 189]]} fill={WOOD} light={WOOD_L} width={8} line={2.4} cap="butt" /><path d={`M${x - 9.4} 189.4 h11`} stroke={INK} strokeWidth="3.4" strokeLinecap="round" /></g>)}

      <Slab on={on} dots={roundRect(-92, -76, 92, 76, 4, 4)} back={-8} front={-1} fill={WOOD} dark={WOOD_D} light={WOOD_L} line={3}>
        <Mark on={on} z={-1} dots={[[-91, 60], [-91, -73], [60, -73]]} stroke={WOOD_L} width={1.6} />
        {/* the plan: blue paper with its grid, held by four pins; one corner curls */}
        <Mark on={on} z={-1} dots={[[-87, -68], [90, -68], [90, 73], [-85, 73]]} isClosed fill={WOOD_D} opacity={0.6} />
        <Mark on={on} dots={[[-89, -71], [89, -71], [89, 71], [-76, 71], [-89, 58]]} isClosed fill={BLUE_D} stroke={INK} width={2.4} />
        {Array.from({ length: 11 }, (_, i) => -75 + i * 15).map((x) => <Mark key={x} on={on} dots={[[x, -70], [x, x < -76 ? 58 : 70]]} stroke={BLUE_L} width={0.7} opacity={0.42} />)}{Array.from({ length: 9 }, (_, i) => -60 + i * 15).map((y) => <Mark key={y} on={on} dots={[[y > 58 ? -77 : -88, y], [88, y]]} stroke={BLUE_L} width={0.7} opacity={0.42} />)}
        <Mark on={on} dots={[[-85.4, 56], [-85.4, -67.4], [85.4, -67.4], [85.4, 67.4], [-74, 67.4]]} stroke={BLUE_L} width={1.3} />
        <Mark on={on} dots={[[-89, 58], [-78.6, 60.4], [-76, 71]]} isClosed fill={SKY} stroke={INK} width={2} />
        {PLAN.map(({ dots, from, to, width }, i) => { const p = soft(t, from, to); return p > 0.01 && <Mark key={i} on={on} dots={partOf(dots, p)} stroke={i === 0 ? PAPER : SKY} width={width} />; })}
        {[[-83, -65], [83, -65], [83, 65]].map(([x, y]) => <g key={`${x} ${y}`}><Disc on={on} cx={x + 1.4} cy={y + 1.8} r={4} fill="#0B2C6B" opacity={0.6} /><Disc on={on} z={2} cx={x} cy={y} r={3.8} fill={RED} stroke={INK} width={1.6} /><Disc on={on} z={2} cx={x - 1.1} cy={y - 1.2} r={1.1} fill="#FF9DA2" /></g>)}
      </Slab>
      {/* ledge with a rubber */}
      <Block on={(x, y, z = 0) => on(x, 78 - z, 9 - y)} at={[-72, 0, 0]} size={[144, 9, 5]} tones={{ top: WOOD_L, front: WOOD, left: WOOD, right: WOOD_D, back: WOOD, bottom: WOOD_D }} line={3.4} />

      {GEARS.map((gear) => <Line key={gear.teeth} dots={ring(gear.at[0] + 4, gear.at[1] + 5, (pitchOf(gear.teeth) + 2) * soft(t, gear.comes, gear.comes + 20), 40).map(([x, y]) => on(x, y))} fill="#0B2C6B" opacity={0.45} />)}
      {[2, 1, 0].map((i) => { const gear = GEARS[i]; const p = soft(t, gear.comes, gear.comes + 20); return p > 0.02 && <GearWheel key={i} gear={gear} on={on} size={0.3 + 0.7 * p} angle={i === 0 ? turned : angleOf(gear, turned)} />; })}
      {GEARS.slice(1).map((gear, i) => { const p = soft(t, gear.comes + 6, gear.comes + 22); const [x, y] = gear.at; return p > 0.02 && <Slab key={gear.teeth} on={on} dots={spin(ring(0, 0, 4.4 * p, 24), 0, gear.at)} back={FRONT} front={FRONT + 4} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={1.6}><Mark on={on} z={FRONT + 4} dots={spin([[-2.6, 0], [2.6, 0]], angleOf(GEARS[i + 1], turned), [x, y])} stroke={INK} width={1.3} /></Slab>; })}

      {/* nut on its washer, spanner */}
      {soft(t, 14, 28) > 0.02 && (
        <>
          <Disc on={on} z={FRONT} cx={BIG.at[0]} cy={BIG.at[1]} r={14.4 * soft(t, 14, 28)} fill={STEEL_L} stroke={INK} width={1.8} />
          <Slab on={on} dots={spin(HEXAGON, turned + 75, BIG.at, soft(t, 14, 28))} back={FRONT} front={FRONT + 9} fill={RED} dark={RED_D} light="#FF8A8F" line={1.8}><Disc on={on} z={FRONT + 9} cx={BIG.at[0]} cy={BIG.at[1]} r={5 * soft(t, 14, 28)} fill={STEEL} stroke={INK} width={1.6} /><Disc on={on} z={FRONT + 9} cx={BIG.at[0]} cy={BIG.at[1]} r={2.6 * soft(t, 14, 28)} stroke={STEEL_D} width={0.9} /></Slab>
        </>
      )}
      {spanner > 0.02 && (
        <g {...growFrom(Math.min(1, spanner * 1.6), ...on(BIG.at[0], BIG.at[1], FRONT))}>
          <Line dots={SPANNER.map(([x, y]) => { const [[px, py]] = spin([[x, y]], handle, BIG.at); return on(px + 3 + lift * 0.4, py + 4 + lift * 0.5, FRONT); })} fill={INK} opacity={0.24} />
          <Plate on={jaw} dots={SPANNER} back={FRONT + 2} front={FRONT + 6} fill={PAPER_D} dark={STEEL_D} line={4.4} slices={3}>
            <Mark on={jaw} z={FRONT + 6} dots={[[26, 1.4], [64, 1.2], [64, 3.4], [26, 3.6]]} isClosed fill="#A9B2C1" /><Mark on={jaw} z={FRONT + 6} dots={[[24, -3.2], [62, -3]]} stroke={PAPER} width={1.8} /><Mark on={jaw} z={FRONT + 6} dots={curveDots([[-5, -13.6], [4, -15.8], [13, -12.4], [18, -7]], 4)} stroke={PAPER} width={1.8} />
            <Disc on={jaw} z={FRONT + 6} cx={77} cy={0} r={5} fill={BLUE_D} stroke={INK} width={2} /><Patch on={jaw} z={FRONT + 6} box={[34, -1.4, 52, 1.6]} round={1.2} stroke={STEEL_D} width={0.9} />
          </Plate>
        </g>
      )}
      {/* the nut stands higher than the jaw while it is gripped: the same nut, so nothing changes when the spanner lifts off */}
      {soft(t, 14, 28) > 0.98 && lift < 6 && <Slab on={on} dots={spin(HEXAGON, turned + 75, BIG.at, 0.99)} back={FRONT + 6} front={FRONT + 9} fill={RED} dark={RED_D} light="#FF8A8F" line={1.8}><Disc on={on} z={FRONT + 9} cx={BIG.at[0]} cy={BIG.at[1]} r={5} fill={STEEL} stroke={INK} width={1.6} /><Disc on={on} z={FRONT + 9} cx={BIG.at[0]} cy={BIG.at[1]} r={2.6} stroke={STEEL_D} width={0.9} /></Slab>}

      {/* the pencil that draws the plan */}
      {penThere > 0.02 && (
        <g transform={`translate(${f(penX)} ${f(penY)}) rotate(28) scale(${f(penThere)})`} strokeLinejoin="round">
          <path d="M-4.6 -48 H4.6 V-13 L0 0 L-4.6 -13 Z" fill={YELLOW} stroke={INK} strokeWidth="2.8" /><path d="M1.6 -46 H3.4 V-13 H1.6 Z" fill={YELLOW_D} /><path d="M-1.8 -40 V-15" stroke={YELLOW_L} strokeWidth="1.3" /><path d="M-4.6 -13 L0 0 L4.6 -13 Q2.4 -10.6 0 -13 Q-2.4 -10.6 -4.6 -13 Z" fill="#F4D6AE" stroke={INK} strokeWidth="2" /><path d="M-1.6 -4.6 L0 0 L1.6 -4.6 Z" fill={INK} />
          <path d="M-4.6 -48 Q-4.6 -54 0 -54 Q4.6 -54 4.6 -48 Z" fill="#FF8A8F" stroke={INK} strokeWidth="2.4" /><path d="M-4.6 -48 H4.6 V-43 H-4.6 Z" fill={STEEL} stroke={INK} strokeWidth="1.8" />
        </g>
      )}
      {hat > 0.02 && <g transform={`translate(160 189) scale(${f(0.2 + 0.8 * hat)}) translate(0 ${f(-swell(hat) * 3)})`}><HardHat fill={PAPER} dark={PAPER_D} light={SKY} /></g>}
    </>
  );
};
