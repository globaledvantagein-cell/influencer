import React from "react";
import { blend, lamp, puff, roll, soft, toAndFro } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, ring } from "./paperShapes";
import { Block, Disc, Floor, Line, Mark, Patch, Slab, Tube } from "./SolidParts";
import { type Space, floorView, partOf } from "./solidShapes";

/**
 * Warehouse: parcels ride out of a tunnel on a turning conveyor and through a scanning gate. The red beam reads each
 * parcel, the lamp turns green, the parcel gets its tick and rides on; a small robot carries a pallet along the shelves.
 */
const [CARD, CARD_D, CARD_L] = ["#DDA56A", "#B07A45", "#F2CB9A"];
const [ORANGE, ORANGE_D, ORANGE_L] = ["#FF9B3D", "#C96A15", "#FFC58A"];
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#7C8594", "#F4F6FA"];
const [DARK, DARK_D, DARK_L] = ["#3A3F4B", "#252932", "#5D6575"];
const MINT = "#7ED6A3";
const f = (n: number) => n.toFixed(2);
const CARTON = { top: CARD_L, front: CARD, left: "#CB9359", right: CARD_D, back: CARD, bottom: CARD_D };
const BLUES = { top: BLUE_L, front: BLUE, left: BLUE_D, right: BLUE_D, back: BLUE, bottom: BLUE_D };
const YELLOWS = { top: YELLOW_L, front: YELLOW, left: YELLOW_D, right: YELLOW_D, back: YELLOW, bottom: YELLOW_D };
const DARKS = { top: DARK_L, front: DARK, left: DARK_D, right: DARK_D, back: DARK, bottom: DARK_D };
const ORANGES = { top: ORANGE_L, front: ORANGE, left: ORANGE_D, right: ORANGE_D, back: ORANGE, bottom: ORANGE_D };

/* the line: tunnel from -92 to -70, open belt, tunnel from 70 to 92 */
const [EDGE, BELT_Z, GAP, SCAN] = [70, 38, 78, 6];
const KINDS = [{ wide: 42, deep: 20, high: 30 }, { wide: 32, deep: 18, high: 38 }, { wide: 48, deep: 22, high: 23 }];
const SHELF: [x: number, wide: number, high: number][] = [[-83, 27, 24], [-52, 20, 17], [-27, 22, 27], [2, 30, 20], [37, 19, 28], [60, 23, 21]];
const inBelt = (x: number) => Math.min(EDGE, Math.max(-EDGE, x));

/** A carton with its tape and label; whatever is still in a tunnel is cut off at the mouth of the tunnel. */
const Carton: React.FC<{ x: number; y: number; z: number; wide: number; deep: number; high: number; size?: number; hasLabel?: boolean; cut?: (x: number) => number; line?: number }> = ({ x, y, z, wide, deep, high, size = 1, hasLabel, cut = (n) => n, line = 3.6 }) => {
  const [left, right] = [cut(x - (wide * size) / 2), cut(x + (wide * size) / 2)];
  if (right - left < 0.6) return null;
  const tall = high * size;
  const face: Space = (u, v, w = 0) => floorView(cut(x + (u - wide / 2) * size), y - w, z + tall - v * size);
  const mid = [wide / 2 - 3.4, wide / 2 + 3.4];
  return (
    <>
      <Block on={floorView} at={[left, y, z]} size={[right - left, deep * size, tall]} tones={CARTON} line={line * (0.25 + 0.75 * size)} />
      {right - left > 5 && (
        <>
          <Line dots={[mid[0], mid[1]].flatMap((u, i): Dot[] => { const at = cut(x + (u - wide / 2) * size); const ends = [floorView(at, y, z + tall), floorView(at, y + deep * size, z + tall)]; return i ? ends.reverse() : ends; })} fill={YELLOW_L} opacity={0.9} />
          <Mark on={face} dots={[[mid[0], 0], [mid[1], 0], [mid[1], high * 0.24], [wide / 2 + 1.7, high * 0.2], [wide / 2, high * 0.25], [wide / 2 - 1.7, high * 0.2], [mid[0], high * 0.24]]} isClosed fill={YELLOW_L} stroke={INK} width={0.8} />
          <Mark on={face} dots={[[wide - 3, 2], [wide - 1, 2], [wide - 1, high - 1], [wide - 5, high - 1]]} isClosed fill={CARD_D} opacity={0.5} /><Mark on={face} dots={[[2, high - 2], [2, 2], [mid[0] - 2, 2]]} stroke={CARD_L} width={1.2} />
          {hasLabel && <><Mark on={face} dots={[[4, high - 14.6], [wide * 0.62, high - 14.6], [wide * 0.62, high - 3.4], [4, high - 3.4]]} isClosed fill={PAPER} stroke={INK} width={1.4} />{Array.from({ length: 7 }, (_, i) => 6.4 + (i * (wide * 0.62 - 10)) / 6).map((u, i) => <Mark key={u} on={face} dots={[[u, high - 12.6], [u, high - 6.6]]} stroke={INK} width={i % 3 ? 1 : 1.9} />)}<Mark on={face} dots={[[6.4, high - 4.8], [wide * 0.42, high - 4.8]]} stroke={INK} width={0.8} />
            {[wide - 9, wide - 4.6].map((u) => <Mark key={u} on={face} dots={[[u - 1.6, high - 9], [u, high - 11], [u + 1.6, high - 9]]} stroke={CARD_D} width={1.2} />)}</>}
        </>
      )}
    </>
  );
};

/** One of the two tunnels: `m` = -1 left, 1 right. Its mouth has a curtain of rubber strips. */
const Tunnel = ({ m, t }: { m: number; t: number }) => {
  const x = m < 0 ? -92 : EDGE;
  const mouth = (y: number, z: number) => floorView(m * EDGE, y, z);
  const face: Space = (u, v, w = 0) => floorView(x + u * 0.85, 0 - w, 92 - v);
  return (
    <>
      <Block on={floorView} at={[x, 0, 0]} size={[22, 36, 92]} tones={BLUES} line={4.6} />
      <Line dots={[mouth(3, BELT_Z), mouth(3, 84), mouth(33, 84), mouth(33, BELT_Z)]} fill={DARK_D} stroke={INK} width={1.8} />
      {[0, 1, 2, 3, 4].map((i) => { const y = 3 + i * 6; const sway = Math.sin(t / 14 + i) * 0.7; return <Line key={i} dots={[mouth(y, 84), mouth(y + 5.6, 84), mouth(y + 5.6 + sway, 50), mouth(y + sway, 50)]} fill={i % 2 ? DARK_L : DARK} stroke={INK} width={0.9} />; })}
      <Patch on={face} box={[4, 34, 22, 84]} round={1.6} stroke={INK} width={1.5} /><Mark on={face} dots={[[6, 82], [6, 36], [18, 36]]} stroke={BLUE_L} width={1.2} />{[42, 46, 50].map((v) => <Mark key={v} on={face} dots={[[8.4, v], [18, v]]} stroke={BLUE_D} width={1.6} />)}<Disc on={face} cx={18.4} cy={62} r={1.5} fill={STEEL} stroke={INK} width={1} />
      <Patch on={face} box={[5, 8, 21, 25]} round={1.6} fill={YELLOW} stroke={INK} width={1.6} /><Mark on={face} dots={m < 0 ? [[9, 12.4], [15.6, 16.5], [9, 20.6]] : [[10, 12.4], [16.6, 16.5], [10, 20.6]]} stroke={INK} width={2.4} />
      <Mark on={face} dots={[[2, 88], [2, 3], [20, 3]]} stroke={BLUE_L} width={1.4} />
    </>
  );
};

export const WarehouseObject: Draw = ({ t }) => {
  const belt = roll(t, 0) * 0.95;
  const first = Math.max(-2, Math.floor((belt - 190) / GAP));
  const parcels = [0, 1, 2, 3].map((i) => first + i).map((n) => ({ n, x: belt - n * GAP - 96, kind: KINDS[(n + 3) % 3] })).filter(({ x }) => x > -EDGE - 26);
  const near = parcels.reduce((a, b) => (Math.abs(b.x - SCAN) < Math.abs(a.x - SCAN) ? b : a), parcels[0]);
  const off = near.x - SCAN;
  const reading = (1 - soft(Math.abs(off), 6, 24)) * soft(t, 14, 26);
  // red while it reads, over yellow to green, and yellow again until the next parcel
  const signal = off < 7 ? blend(1 - soft(off < 0 ? -off * 0.4 : off, 2, 7), YELLOW, RED) : blend(soft(off, 7, 13) * (1 - soft(off, 28, 38)), YELLOW, MINT);
  const botX = Math.sin(t / 32) * 54;
  const lift = toAndFro(t, 56) * 8;
  const rack = soft(t, -12, 3);
  const [HEAD, SHELF_Z, RAIL_Z] = [92, 136, 90];
  const parcelTop = BELT_Z + near.kind.high;
  const beamY = 6 + toAndFro(t, 14) * 20;
  const isInGate = Math.abs(off) < near.kind.wide / 2 + 7;
  const [lampX, lampY] = floorView(SCAN, 16, HEAD + 11);
  return (
    <>
      <Floor fill="#C4CAD4" edge="#7C8594">
        <Line dots={[floorView(-93, 40), floorView(93, 40), floorView(92.4, 43), floorView(-92.4, 43)]} fill={YELLOW} /><Line dots={[floorView(-90, 0.6), floorView(90, 0.6), floorView(88, 38), floorView(-88, 38)]} fill={INK} opacity={0.13} />
      </Floor>
      {/* rack: back posts with braces, shelf, front posts, rail */}
      <g opacity={rack}>
        {[-84, 78].map((x) => <Block key={x} on={floorView} at={[x, 56, 0]} size={[5, 3, 158]} tones={BLUES} line={2.6} />)}
        <Tube dots={[floorView(-80, 58, 128), floorView(80, 58, 100)]} fill={STEEL_D} width={1.6} line={1.1} /><Tube dots={[floorView(80, 58, 128), floorView(-80, 58, 100)]} fill={STEEL_D} width={1.6} line={1.1} />
        <Block on={floorView} at={[-89, 44, SHELF_Z - 6]} size={[178, 15, 6]} tones={ORANGES} line={3.8} />
        <Block on={floorView} at={[-89, 44, RAIL_Z - 5]} size={[178, 15, 5]} tones={{ ...ORANGES, top: STEEL }} line={3.6} /><Line dots={[floorView(-90, 50, RAIL_Z), floorView(90, 50, RAIL_Z)]} isOpen stroke={STEEL_D} width={1.4} />
      </g>
      {SHELF.map(([x, wide, high], i) => { const p = soft(t, 1 + i * 1.6, i * 1.6 + 19); return p > 0.02 && <Carton key={x} x={x + wide / 2} y={46} z={SHELF_Z} wide={wide} deep={12} high={high} size={0.2 + 0.8 * p} line={3} />; })}
      {/* robot on the rail with its pallet */}
      <Block on={floorView} at={[botX - 19, 46, RAIL_Z + 3]} size={[38, 11, 9]} tones={BLUES} line={3} />
      <Tube dots={[floorView(botX - 10, 50, RAIL_Z + 12), floorView(botX - 10, 50, RAIL_Z + 14 + lift)]} fill={STEEL} width={2.2} line={1.4} cap="butt" /><Tube dots={[floorView(botX + 10, 50, RAIL_Z + 12), floorView(botX + 10, 50, RAIL_Z + 14 + lift)]} fill={STEEL} width={2.2} line={1.4} cap="butt" />
      <Block on={floorView} at={[botX - 17, 45, RAIL_Z + 13 + lift]} size={[34, 13, 3]} tones={{ ...CARTON, front: CARD_D }} line={2.6} /><Carton x={botX} y={46} z={RAIL_Z + 16 + lift} wide={25} deep={11} high={14} line={2.6} />
      {(() => { const face: Space = (u, v, w = 0) => floorView(botX - 19 + u, 46 - w, RAIL_Z + 12 - v); return <><Mark on={face} dots={[[4, 2.6], [15, 2.6]]} stroke={BLUE_L} width={1.6} /><Disc on={face} cx={31} cy={4} r={2.2} fill={blend(lamp(t, 60), MINT, GREEN_D)} stroke={INK} width={1.1} /><Patch on={face} box={[19, 2.4, 26, 5.6]} round={1} fill={DARK_D} /></>; })()}
      {[-13, 13].map((u) => { const [x, y] = floorView(botX + u, 45, RAIL_Z + 3.4); return <g key={u} transform={`translate(${f(x)} ${f(y)}) rotate(${f(botX * 14)})`}><circle r="3.4" fill={STEEL_D} stroke={INK} strokeWidth="1.8" /><path d="M-2 0 H2" stroke={INK} strokeWidth="1.1" /></g>; })}
      <g opacity={rack}>{[-89, 84].map((x) => <g key={x}><Block on={floorView} at={[x, 42, 0]} size={[5.4, 3, 162]} tones={BLUES} line={3} />{Array.from({ length: 12 }, (_, i) => 100 + i * 5).map((z) => { const [px, py] = floorView(x + 2.7, 42, z); return <circle key={z} cx={f(px)} cy={f(py)} r="0.9" fill={INK} />; })}</g>)}</g>

      {/* conveyor: legs, frame, belt with its marks, roller ends */}
      {[-52, 46].map((x) => <g key={x}><Block on={floorView} at={[x, 28, 0]} size={[6, 4, 30]} tones={DARKS} line={2.4} /><Block on={floorView} at={[x, 3, 0]} size={[7, 5, 30]} tones={{ ...DARKS, front: STEEL_D, top: STEEL }} line={3} /><Block on={floorView} at={[x - 3, 1, 0]} size={[13, 9, 2.4]} tones={DARKS} line={2.4} /></g>)}
      <Block on={floorView} at={[-EDGE, 2, 27]} size={[EDGE * 2, 32, 11]} tones={{ ...DARKS, top: "#4B5260" }} line={4.6} />
      {Array.from({ length: 11 }, (_, i) => -EDGE + ((belt + i * 13) % (EDGE * 2 + 3))).filter((x) => x < EDGE - 1).map((x) => <Line key={Math.round(x * 100)} dots={[floorView(x, 4, BELT_Z), floorView(x, 32, BELT_Z)]} isOpen stroke={DARK_L} width={1.5} />)}
      <Line dots={[floorView(-EDGE + 1, 3.4, BELT_Z), floorView(EDGE - 1, 3.4, BELT_Z)]} isOpen stroke={STEEL} width={2} />
      {Array.from({ length: 9 }, (_, i) => { const [x, y] = floorView(-62 + i * 15.5, 1.6, 32); return <g key={i} transform={`translate(${f(x)} ${f(y)}) rotate(${f(belt * 11)})`}><circle r="4" fill={STEEL} stroke={INK} strokeWidth="1.7" /><circle r="1.4" fill={STEEL_D} /><path d="M-2.8 0 H-1.4 M1.4 0 H2.8" stroke={INK} strokeWidth="1.2" /></g>; })}
      {[-1, 1].map((m) => <Tunnel key={m} m={m} t={t} />)}

      {/* gate: back post, light, parcels, front post and head */}
      <Block on={floorView} at={[SCAN - 6, 33, 27]} size={[12, 4, HEAD - 27]} tones={YELLOWS} line={3} />
      {parcels.map(({ n, x, kind }) => {
        const size = n < 0 ? 0.2 + 0.8 * soft(t, 1 - n * 2, 18 - n * 2) : 1;
        const told = soft(x - SCAN, 22, 38) * (1 - soft(x, EDGE - 22, EDGE - 8));
        const badge: Space = (u, v, w = 0) => floorView(x + kind.wide / 2 - 5 + u, 5 - w, BELT_Z + kind.high - 3 - v);
        const stroke = soft(x - SCAN, 28, 44);
        return (
          <g key={n}>
            <Carton x={x} y={8} z={BELT_Z} {...kind} size={size} cut={inBelt} hasLabel line={4} />
            {told > 0.02 && <><Slab on={badge} dots={ring(0, 0, 9.4 * told, 32)} back={0} front={2.6} fill={GREEN} dark={GREEN_D} light={MINT} line={1.9 * told}><Mark on={badge} z={2.6} dots={ring(0, 0, 7 * told, 32).slice(17, 25)} stroke={MINT} width={1.3} /></Slab>{stroke > 0.03 && ([[INK, 5], [PAPER, 2.8]] as const).map(([colour, width]) => <Mark key={colour} on={badge} z={2.6} dots={partOf([[-4.2, 0.4], [-1.2, 3.6], [4.6, -3.4]], stroke).map(([x, y]): Dot => [x * told, y * told])} stroke={colour} width={width * told} />)}</>}
          </g>
        );
      })}
      {reading > 0.02 && isInGate && (
        <>
          <Line dots={[floorView(SCAN, 14, HEAD - 6), floorView(SCAN, 19, HEAD - 6), floorView(SCAN, 28, parcelTop), floorView(SCAN, 8, parcelTop), floorView(SCAN, 8, BELT_Z + 3)]} fill={RED} opacity={0.26 * reading} />
          <Line dots={[floorView(SCAN - 9, beamY, parcelTop), floorView(SCAN + 9, beamY, parcelTop)].map(([x, y]): Dot => [x, y])} isOpen stroke={RED} width={2.2} opacity={reading} /><Line dots={[floorView(SCAN - 15, 7.6, BELT_Z + 9), floorView(SCAN + 15, 7.6, BELT_Z + 9)]} isOpen stroke={RED} width={2} opacity={reading} />
        </>
      )}
      <Block on={floorView} at={[SCAN - 6, -1, 27]} size={[12, 4, HEAD - 27]} tones={YELLOWS} line={3.4} />
      {[0, 1, 2, 3].map((i) => { const post: Space = (u, v, w = 0) => floorView(SCAN - 6 + u, -1 - w, HEAD - v); return <Mark key={i} on={post} dots={[[0.8, 18 + i * 12], [11.2, 12 + i * 12], [11.2, 18 + i * 12], [0.8, 24 + i * 12]]} isClosed fill={INK} />; })}
      <Block on={floorView} at={[SCAN - 14, -2, HEAD - 6]} size={[28, 40, 15]} tones={{ ...YELLOWS, front: YELLOW }} line={4} />
      {(() => { const face: Space = (u, v, w = 0) => floorView(SCAN - 14 + u, -2 - w, HEAD + 9 - v); return <><Patch on={face} box={[4, 3, 18, 11.6]} round={1.4} fill={DARK_D} stroke={INK} width={1.4} /><Mark on={face} dots={[[6.4, 7.4], [6.4 + 9 * Math.max(0.05, reading), 7.4]]} stroke={blend(reading, MINT, RED)} width={2.2} /><Disc on={face} cx={23} cy={5} r={1.6} fill={PAPER_D} stroke={INK} width={1} /><Disc on={face} cx={23} cy={10} r={1.6} fill={signal} stroke={INK} width={1} /></>; })()}
      {/* signal lamp */}
      <g transform={`translate(${f(lampX)} ${f(lampY)})`} strokeLinejoin="round"><circle cy="-6" r="12" fill={signal} opacity="0.2" /><path d="M-6.4 2 H6.4 V-1.4 H-6.4 Z" fill={STEEL} stroke={INK} strokeWidth="2.2" /><path d="M-5 -1.6 V-6 Q-5 -11.6 0 -11.6 Q5 -11.6 5 -6 V-1.6 Z" fill={signal} stroke={INK} strokeWidth="2.6" /><path d="M-2.4 -4.6 Q-2.6 -8.4 0 -9" fill="none" stroke={STEEL_L} strokeWidth="1.5" strokeLinecap="round" /></g>
      {off > 4 && off < 26 && [-1, 1].map((m) => <path key={m} d={`M${f(lampX + m * 11)} ${f(lampY - 11)} q${m * 4} 5 0 10`} fill="none" stroke={INK} strokeWidth={f(2.4 * puff((off - 4) / 22, 0.4))} strokeLinecap="round" />)}
    </>
  );
};
