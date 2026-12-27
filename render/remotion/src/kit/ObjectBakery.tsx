import React from "react";
import { blend, loop, puff, soft } from "./calm";
import { PlateBase, frontWall, rect, sideWall, tonesOf } from "./cityParts";
import { type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW } from "./objectStyle";
import { type Dot, createView, layOn, ring } from "./paperShapes";
import { Block, Line, Tube } from "./SolidParts";
import { growFrom, growUp } from "./solidShapes";

/**
 * Bakery: a wooden baker's stall under a striped awning, a big pretzel on chains above it. The awning folds out, the bread
 * comes onto the shelves, and warm rolls travel one after another from the glowing deck oven onto the tray, where they
 * steam. In front the counter with its panels, a basket of baguettes, a glass bell with a cake, a slate and a flower tub.
 */
const [CRUST, CRUST_D, CRUST_L] = ["#D08A3E", "#9C5A22", "#F0BE74"];
const [WOOD, WOOD_D, WOOD_L] = ["#B4773F", "#7E4C25", "#DCA468"];
const [CREAM, CREAM_D] = ["#F7E6C6", "#D8BE92"];
const [STEEL, STEEL_D, STEEL_L] = ["#AEB8C8", "#7A8699", "#DCE2EC"];
const f = (n: number) => n.toFixed(2);
const at = createView({ tilt: 13, far: 760, at: [102, 176], turn: 21, zoom: 1.15 });

const [X0, X1, Y0, Y1] = [-66, 50, 0, 44];
const [COUNTER, TOP] = [35, 98];
const [back, side] = [frontWall(at, Y1), sideWall(at, X1)];
const [OVEN_X0, OVEN_X1, OVEN_Y] = [3, 46, 22];
const oven = frontWall(at, OVEN_Y);
const LAP = 26; // ticks between two rolls

/** A loaf seen from the side, its foot at (0, 0): crust, shade on the right, three cuts. */
const Loaf = ({ spot: [x, y], wide, p, kind = 0 }: { spot: Dot; wide: number; p: number; kind?: number }) => (
  <g {...growFrom(p, x, y)}>
    <g transform={`translate(${f(x)} ${f(y)})`} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${-wide} -0.4 C${-wide - 2.4} -8 ${-wide * 0.7} -12.4 0 -12.4 C${wide * 0.7} -12.4 ${wide + 2.4} -8 ${wide} -0.4 Q0 1 ${-wide} -0.4 Z`} fill={kind ? CRUST_D : CRUST} stroke={INK} strokeWidth="2.2" />
      <path d={`M${wide * 0.35} -11.4 C${wide * 0.9} -10.4 ${wide + 1} -6 ${wide - 1.2} -1.2 Q${wide * 0.5} -0.6 ${wide * 0.2} -0.6 C${wide * 0.7} -4 ${wide * 0.7} -8.4 ${wide * 0.35} -11.4 Z`} fill={kind ? "#7A4218" : CRUST_D} />
      {[-0.55, -0.05, 0.42].map((k) => <path key={k} d={`M${f(wide * k - 1.6)} -9.6 q3.6 1.6 3.4 5.4`} fill="none" stroke={kind ? CRUST : CRUST_L} strokeWidth="2" />)}
      {kind === 1 && [-0.7, -0.3, 0.2].map((k) => <path key={k} d={`M${f(wide * k)} -5 h0.1`} stroke={PAPER} strokeWidth="1.4" />)}
    </g>
  </g>
);
const Roll = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M-7.4 0 C-9.4 -5.4 -5.4 -9.2 0 -9.2 C5.4 -9.2 9.4 -5.4 7.4 0 Q0 1.6 -7.4 0 Z" fill="#E2A352" stroke={INK} strokeWidth="2.2" /><path d="M3 -8 C7 -6.4 7.6 -3 6 -0.6 Q3.6 0 1.8 0 C4.6 -2.4 5 -5.4 3 -8 Z" fill={CRUST_D} opacity="0.8" /><path d="M-4 -6.4 Q0 -3.4 3.4 -6.2" fill="none" stroke="#F9DDA6" strokeWidth="2" /><path d="M-5.4 -3.4 q0.2 -1.6 1.2 -2.4" fill="none" stroke="#FBE6BC" strokeWidth="1.2" />
  </g>
);

/* the pretzel: one rope, thick at the belly below, its two thin arms cross in the middle and end on the belly */
const [BELLY, LOOP_L, LOOP_R] = ["M-19 12 C-10 20 10 20 19 12", "M-3 17.4 C-26 15 -30 -10 -15.4 -15 C-3 -18 4.4 -2 11 13.4", "M3 17.4 C26 15 30 -10 15.4 -15 C3 -18 -4.4 -2 -11 13.4"];
const Pretzel = () => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {[LOOP_L, LOOP_R].map((d) => <React.Fragment key={d}><path d={d} stroke={INK} strokeWidth="9.6" /><path d={d} stroke={CRUST_D} strokeWidth="6" /><path d={d} stroke={CRUST} strokeWidth="4.6" transform="translate(-0.4 -0.6)" /></React.Fragment>)}
    <path d={BELLY} stroke={INK} strokeWidth="13" /><path d={LOOP_L} stroke={CRUST_D} strokeWidth="5.6" strokeDasharray="22 200" /><path d={LOOP_R} stroke={CRUST_D} strokeWidth="5.6" strokeDasharray="22 200" /><path d={BELLY} stroke={CRUST_D} strokeWidth="9.4" /><path d={BELLY} stroke={CRUST} strokeWidth="7.6" transform="translate(-0.4 -0.7)" />
    <path d="M-9 18 Q0 20.4 9 17.4 L7 20.4 Q0 22 -7 20.8 Z" fill={CRUST_L} stroke={CRUST_L} strokeWidth="1" />
    <path d="M-22 -3 C-22.4 -8 -20 -12 -15.4 -12.8 M12 -13 C16 -14.6 20 -12.6 21.6 -9" stroke={CRUST_L} strokeWidth="1.5" />
    {[[-21, 2], [-9, -11], [9, -11.4], [21.4, -2], [18, 7], [-14, 13.6], [-1, 14.6], [12, 14]].map(([x, y]) => <path key={x} d={`M${x} ${y} l1 0.5`} stroke={PAPER} strokeWidth="1.8" />)}
  </g>
);

/** The awning: `p` 0 = rolled in under the eaves, 1 = out. Cloth in stripes, a valance with round tongues, its right end. */
const Awning = ({ p, t }: { p: number; t: number }) => {
  const [x0, x1, count] = [X0 - 5, X1 + 5, 11];
  const [deep, drop] = [3 + 22 * p, 2 + 11 * p];
  const line = (x: number, k: number): Dot => at(x, Y0 - 1 - deep * k, TOP - 1 - drop * k);
  const hang = (x: number, z: number): Dot => at(x + Math.sin(t / 26 + x / 20) * 0.35 * p, Y0 - 1 - deep, TOP - 1 - drop - z);
  const wide = (x1 - x0) / count;
  const tongue = (i: number) => Array.from({ length: 11 }, (_, k): Dot => { const u = k / 10; return hang(x0 + (i + u) * wide, 4.4 + Math.sin(u * Math.PI) * 5); });
  return (
    <>
      <Line dots={[line(x0, 0), line(x1, 0), line(x1, 1), ...Array.from({ length: count }, (_, i) => tongue(count - 1 - i).reverse()).flat(), line(x0, 1)]} fill={RED} stroke={INK} width={4.6} />
      <Line dots={[line(x1, 0), at(x1, Y0 - 1, TOP - 1 - drop - 4), hang(x1, 4.4), line(x1, 1)]} fill={RED_D} stroke={INK} width={2} />
      {Array.from({ length: count }, (_, i) => {
        const [a, b] = [x0 + i * wide, x0 + (i + 1) * wide];
        const isRed = i % 2 === 0;
        return (
          <React.Fragment key={i}>
            <Line dots={[line(a, 0), line(b, 0), line(b, 1), line(a, 1)]} fill={isRed ? RED : PAPER} stroke={INK} width={0.8} />
            <Line dots={[line(a, 0), line(b, 0), line(b, 0.24), line(a, 0.24)]} fill={isRed ? "#F05A62" : "#FFFFFF"} />
            <Line dots={[hang(a, 0), hang(b, 0), ...tongue(i).reverse()]} fill={isRed ? RED_D : PAPER_D} stroke={INK} width={1.4} />
          </React.Fragment>
        );
      })}
      <Line dots={[line(x0, 1), line(x1, 1)]} isOpen stroke={INK} width={1.8} />
      <Line dots={[line(x0, 0), line(x1, 0), line(x1, 1), hang(x1, 4.4)]} isOpen stroke={INK} width={2.4} />
    </>
  );
};

/** Basket with baguettes on the counter, woven from two tones of willow. */
const Baguettes = ({ t }: { t: number }) => {
  const [x, y] = at(-49, -7, COUNTER);
  return (
    <g transform={`translate(${f(x)} ${f(y)})`} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="2" cy="0.4" rx="15" ry="2.6" fill={INK} opacity="0.25" />
      {[[-7, -15], [6, 13], [-1, -2]].map(([u, lean], i) => (
        <g key={u} {...growUp(soft(t, 6 + i * 4, 22 + i * 4), -6)}>
          <g transform={`rotate(${f(lean + Math.sin(t / 27 + i) * 0.5)} ${u} -6)`}>
            <path d={`M${u - 4} -4 V-34 Q${u - 3.8} -39 ${u} -39.4 Q${u + 3.8} -39 ${u + 4} -34 V-4 Z`} fill={CRUST} stroke={INK} strokeWidth="2.2" /><path d={`M${u + 1.2} -38 Q${u + 3} -37 ${u + 3} -34 V-4 H${u + 0.8} Z`} fill={CRUST_D} />
            {[-33, -27, -21].map((v) => <path key={v} d={`M${u - 2} ${v} l3.4 3`} stroke={CRUST_L} strokeWidth="2" />)}
          </g>
        </g>
      ))}
      <path d="M-14 -16 H14 L11 -0.6 Q0 1.6 -11 -0.6 Z" fill={WOOD_L} stroke={INK} strokeWidth="2.6" /><path d="M6 -15 H13 L10.4 -1 Q7 0 5 0 Z" fill={WOOD} />
      {[-12, -8.4, -4.8].map((v, r) => <path key={v} d={`M${-13 + r * 0.8} ${v} H${13 - r * 0.8}`} stroke={WOOD_D} strokeWidth="1" />)}
      {[-10, -5, 0, 5, 10].map((u) => <path key={u} d={`M${u} -14 L${u * 0.82} -1`} stroke={WOOD_D} strokeWidth="1.3" />)}
      <path d="M-15 -16 H15" stroke={INK} strokeWidth="5" /><path d="M-15 -16 H15" stroke={WOOD_L} strokeWidth="2.4" />
    </g>
  );
};

/** A cake with cherries under a glass bell. */
const CakeBell = () => {
  const [x, y] = at(-16, -7, COUNTER);
  return (
    <g transform={`translate(${f(x)} ${f(y)})`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M-13 -2.6 A13 2.4 0 0 0 13 -2.6 A13 2.4 0 0 0 -13 -2.6 Z M-4 -0.8 L-6 1 H6 L4 -0.8" fill={PAPER} stroke={INK} strokeWidth="1.8" />
      <path d="M-9 -12 V-3.4 Q0 -1 9 -3.4 V-12 Z" fill="#6B3A20" stroke={INK} strokeWidth="1.4" /><path d="M-9 -8.6 Q0 -6.4 9 -8.6" fill="none" stroke={PAPER} strokeWidth="1.8" /><ellipse cx="0" cy="-12" rx="9" ry="2" fill={PAPER} stroke={INK} strokeWidth="1.2" />
      {[-5.6, 0, 5.6].map((u) => <circle key={u} cx={u} cy="-13.6" r="1.8" fill={RED} stroke={INK} strokeWidth="0.9" />)}
      <path d="M-11.6 -3 V-13 C-11.6 -21 -6 -23.4 0 -23.4 C6 -23.4 11.6 -21 11.6 -13 V-3" fill="#CFE6FA" fillOpacity="0.28" stroke={INK} strokeWidth="1.8" /><path d="M-8.8 -7 V-13.4 Q-8.6 -18 -5 -20" fill="none" stroke="#FFFFFF" strokeWidth="1.8" /><circle cx="0" cy="-25.4" r="2" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
    </g>
  );
};

/** Deck oven: two glass doors in steel, dials, a hood; `warm` moves gently between 0 and 1. */
const Oven = ({ t }: { t: number }) => {
  const warm = 0.5 + 0.5 * Math.sin(t / 26);
  const tones = tonesOf(STEEL, STEEL_D, STEEL_L);
  return (
    <>
      <Block on={at} at={[OVEN_X0, OVEN_Y, 0]} size={[OVEN_X1 - OVEN_X0, Y1 - OVEN_Y - 1, 68]} tones={tones} line={3} inner={1.2} />
      {[[33, 48], [51, 58]].map(([z0, z1], i) => (
        <React.Fragment key={z0}>
          <Line dots={rect(oven, OVEN_X0 + 3, z0, OVEN_X1 - 3, z1)} fill={i ? "#5A2412" : blend(warm, "#E8742A", "#F59A3C")} stroke={INK} width={2} />
          {i === 0 && <>
            <Line dots={rect(oven, OVEN_X0 + 4, z0 + 1, OVEN_X1 - 4, z0 + 5)} fill={blend(warm, "#F7A83E", "#FFC96A")} /><Line dots={rect(oven, OVEN_X0 + 4, z1 - 3, OVEN_X1 - 4, z1 - 1)} fill="#B8481A" />
            {[8, 18, 28, 38].map((u) => <Line key={u} dots={Array.from({ length: 9 }, (_, k): Dot => oven(OVEN_X0 + u - 3.6 + k * 0.9, z0 + 3 + Math.sin((k / 8) * Math.PI) * 5))} fill={CRUST_D} stroke={INK} width={1} />)}
            <Line dots={[oven(OVEN_X0 + 7, z1 - 2), oven(OVEN_X0 + 15, z1 - 2), oven(OVEN_X0 + 10, z0 + 2), oven(OVEN_X0 + 5, z0 + 2)]} fill={PAPER} opacity={0.3} />
          </>}
          <Tube dots={[oven(OVEN_X0 + 8, z1 + (i ? -3.4 : 1.3)), oven(OVEN_X1 - 8, z1 + (i ? -3.4 : 1.3))]} fill={STEEL_L} width={1.4} line={1} />
        </React.Fragment>
      ))}
      {[8, 15, 22].map((u, i) => <React.Fragment key={u}><Line dots={ring(...oven(OVEN_X0 + u, 63.4), 2.3, 18)} fill={i === 1 ? RED : PAPER} stroke={INK} width={1.1} /><Line dots={[oven(OVEN_X0 + u, 63.4), oven(OVEN_X0 + u + 0.8, 65)]} isOpen stroke={INK} width={0.9} /></React.Fragment>)}
      <Line dots={rect(oven, OVEN_X1 - 14, 61.2, OVEN_X1 - 4, 65.8)} fill="#1E2A44" stroke={INK} width={1} /><Line dots={[oven(OVEN_X1 - 12, 63.4), oven(OVEN_X1 - 6, 63.4)]} isOpen stroke="#7ED6A3" width={1.4} dash="2 1.6" />
    </>
  );
};

export const BakeryObject: Draw = ({ t }) => {
  const walls = soft(t, 0, 16);
  const out = soft(t, 0, 28);
  const rise = (1 - walls) * (at(0, 0, 0)[1] - at(0, 0, TOP)[1]);
  const swing = Math.sin(t / 26) * 4.4;
  const k = Math.max(0, t - 16);
  const wood = tonesOf(WOOD, WOOD_D, WOOD_L);
  const counter = frontWall(at, -14);
  const [from, foot] = [oven(OVEN_X0 + 21, 36), at(0, 0, 0)[1]];
  const place = (i: number): Dot => at(7 + i * 11.6, -8, COUNTER + 3);
  const [hangX, hangY] = at(-8, 6, TOP + 36);
  const frame = [at(-34, 6, TOP + 4), at(-34, 6, TOP + 37), at(18, 6, TOP + 37), at(18, 6, TOP + 4)];
  return (
    <>
      <PlateBase on={at} box={[-76, -36, 62, 54]} top="#D9DEE8" front="#9AA5B8" right="#7C8799" high={5}>
        {[-58, -40, -22, -4, 14, 32, 50].map((x) => <Line key={x} dots={[at(x, -36), at(x, 54)]} isOpen stroke="#AEB8C8" width={1} />)}{[-22, -8].map((y) => <Line key={y} dots={[at(-76, y), at(62, y)]} isOpen stroke="#AEB8C8" width={1} />)}
      </PlateBase>
      <Line dots={[at(X0 - 3, -17), at(X1, -17), at(X1 + 9, 0), at(X1 + 9, Y1), at(X1, Y1)]} fill={INK} opacity={0.18} />
      <g {...growUp(walls, foot)}>
        {/* inside: back wall of boards, left wall, shelves with loaves */}
        <Line dots={[at(X0, Y0, 0), at(X0, Y0, TOP), at(X0, Y1, TOP), at(X1, Y1, TOP), at(X1, Y0, TOP), at(X1, Y0, 0)]} fill={CREAM} stroke={INK} width={4.6} />
        <Line dots={[at(X0, Y0, 0), at(X0, Y0, TOP), at(X0, Y1, TOP), at(X0, Y1, 0)]} fill={CREAM_D} stroke={INK} width={1.4} />
        {Array.from({ length: 9 }, (_, i) => X0 + 12 + i * 12).map((x) => <Line key={x} dots={[back(x, 0), back(x, TOP)]} isOpen stroke="#E6CFA2" width={1.1} />)}
        {[34, 53].map((z) => <React.Fragment key={z}>
          <Line dots={[back(-60, z - 1), back(0, z - 1), back(0, z - 6), back(-60, z - 6)]} fill="#C9AC7C" opacity={0.7} />
          <Block on={at} at={[-61, Y1 - 12, z - 2.4]} size={[61, 11, 2.4]} tones={wood} line={2.2} inner={0.8} />
        </React.Fragment>)}
      </g>
      {[[-48, 34, 12, 4, 0], [-22, 34, 11, 9, 1], [-49, 53, 10, 7, 1], [-29, 53, 8, 11, 0], [-11, 53, 8, 14, 0]].map(([x, z, wide, start, kind]) => <Loaf key={`${x}${z}`} spot={at(x, Y1 - 9, z)} wide={wide} kind={kind} p={soft(t, start + 6, start + 26)} />)}
      <g {...growUp(walls, foot)}>
        <Oven t={t} />
        {/* outside of the right wall: boards, corner post, a round window with a crossed bar */}
        <Line dots={rect(side, Y0, 0, Y1, TOP)} fill={CREAM_D} stroke={INK} width={2} />
        {[12, 24, 36, 48, 60, 72, 84].map((z) => <React.Fragment key={z}><Line dots={[side(Y0, z), side(Y1, z)]} isOpen stroke="#A98F62" width={1.1} /><Line dots={[side(Y0 + 4, z - 1.4), side(Y1 - 1, z - 1.4)]} isOpen stroke="#EFD9AE" width={0.8} /></React.Fragment>)}
        <Line dots={Array.from({ length: 32 }, (_, i): Dot => side(23 + Math.cos((i / 16) * Math.PI) * 12, 60 + Math.sin((i / 16) * Math.PI) * 12))} fill={WOOD} stroke={INK} width={2} /><Line dots={Array.from({ length: 32 }, (_, i): Dot => side(23 + Math.cos((i / 16) * Math.PI) * 9, 60 + Math.sin((i / 16) * Math.PI) * 9))} fill="#FFD98A" stroke={INK} width={1.2} /><Line dots={[side(23, 51), side(23, 69)]} isOpen stroke={WOOD_D} width={1.8} /><Line dots={[side(14, 60), side(32, 60)]} isOpen stroke={WOOD_D} width={1.8} />
        <Line dots={[side(4, 1), side(4, TOP - 1)]} isOpen stroke={INK} width={1} />
        {/* the posts of the opening */}
        {[X0, X1 - 4].map((x) => <Block key={x} on={at} at={[x, Y0 - 1.6, COUNTER]} size={[4, 4, TOP - COUNTER]} tones={wood} line={2.6} inner={1} />)}
        <Block on={at} at={[X0 - 3, Y0 - 3, TOP - 2]} size={[X1 - X0 + 6, Y1 + 6, 5]} tones={wood} line={3.4} inner={1.2} />
        {/* counter: panels, plinth, slab */}
        <Block on={at} at={[X0, -14, 0]} size={[X1 - X0, 16, COUNTER - 3]} tones={wood} line={4.2} inner={1.4} />
        {[0, 1, 2, 3, 4].map((i) => { const x = X0 + 4 + i * 22.6; return <React.Fragment key={x}><Line dots={rect(counter, x, 7, x + 18, 27)} fill={WOOD_D} stroke={INK} width={1.3} /><Line dots={rect(counter, x + 2, 9, x + 16.4, 25.4)} fill="#A56A36" /><Line dots={[counter(x + 2, 9), counter(x + 2, 25.4), counter(x + 16.4, 25.4)]} isOpen stroke={WOOD_L} width={1.2} /></React.Fragment>; })}
        <Line dots={rect(counter, X0 + 0.6, 0.4, X1 - 0.6, 3.8)} fill={WOOD_D} />
        {/* the ear of corn carved into the middle panel */}
        <Line dots={[counter(-8.6, 11), counter(-8.6, 22)]} isOpen stroke={YELLOW} width={1.2} />{[13.4, 16, 18.6, 21.2].map((z) => <React.Fragment key={z}><Line dots={[counter(-8.6, z - 1), counter(-11.4, z + 1.4)]} isOpen stroke={YELLOW} width={2} /><Line dots={[counter(-8.6, z - 1), counter(-5.8, z + 1.4)]} isOpen stroke={YELLOW} width={2} /></React.Fragment>)}
        <Block on={at} at={[X0 - 3, -17, COUNTER - 3]} size={[X1 - X0 + 6, 20, 3]} tones={tonesOf("#C98B52", WOOD, "#EBBE86")} line={3.6} inner={1.2} />
      </g>
      <g {...growFrom(soft(t, 6, 22), ...at(-49, -7, COUNTER))}><Baguettes t={t} /></g>
      <g {...growFrom(soft(t, 10, 26), ...at(-16, -7, COUNTER))}><CakeBell /></g>
      <g {...growFrom(soft(t, 4, 18), ...at(25, -8, COUNTER))}><Block on={at} at={[0, -14, COUNTER + 0.4]} size={[48, 11, 2]} tones={tonesOf(STEEL, STEEL_D, STEEL_L)} line={2.6} inner={1} /></g>
      {/* rolls: out of the oven in a soft bow onto the tray, the left one first */}
      {[0, 1, 2, 3].map((i) => {
        const p = soft(k, i * LAP, i * LAP + 42);
        const to = place(i);
        const [x, y] = [from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p - Math.sin(p * Math.PI) * 17];
        return k > i * LAP && <g key={i} transform={`translate(${f(x)} ${f(y)}) scale(${f(0.42 + p * 0.58)})`}><Roll /></g>;
      })}
      {[0, 1, 2].map((i) => {
        const p = loop(t, i * 30, 90);
        const [x, y] = place(i);
        return <path key={i} d={`M${f(x + 5)} ${f(y - 11 - p * 13)} q4 -4 0 -8 t0 -8`} fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" opacity={puff(p) * 0.9 * soft(t, 44, 66)} />;
      })}
      {/* awning and sign ride on the walls while these grow */}
      <g transform={`translate(0 ${f(rise)})`}>
      <Awning p={out} t={t} />
      {/* the sign: an iron frame on the roof, the pretzel on two chains */}
      <g {...growUp(soft(t, 5, 22), at(-8, 6, TOP + 3)[1])}>
        {[-34, 18].map((x) => <Line key={x} dots={ring(...at(x, 6, TOP + 3.4), 3.6, 18).map(([u, v]): Dot => [u, at(x, 6, TOP + 3.4)[1] + (v - at(x, 6, TOP + 3.4)[1]) * 0.4])} fill="#4A566B" stroke={INK} width={1.8} />)}
        <Tube dots={frame} fill="#5E6B82" light="#9FB0CC" width={3} line={1.8} />
        {[-34, 18].map((x, i) => <Line key={x} dots={[at(x, 6, TOP + 26), at(x + (i ? -11 : 11), 6, TOP + 36)]} isOpen stroke={INK} width={3} />)}
        <g transform={`rotate(${f(swing)} ${f(hangX)} ${f(hangY)})`}>
          {[-13, 13].map((u) => <React.Fragment key={u}><path d={`M${f(hangX + u)} ${f(hangY + 1)} v5`} stroke={INK} strokeWidth="2.6" strokeDasharray="1.6 1.7" /><circle cx={f(hangX + u)} cy={f(hangY + 0.6)} r="1.7" fill="#9FB0CC" stroke={INK} strokeWidth="1" /></React.Fragment>)}
          <g transform={`translate(${f(hangX)} ${f(hangY + 19.4)}) scale(0.86)`}><Pretzel /></g>
        </g>
      </g>
      </g>
      {/* slate with a drawn roll, tub with geraniums */}
      <g {...growFrom(soft(t, 12, 28), ...at(-52, -28))}>
        <Line dots={[at(-60, -24, 0), at(-44, -24, 0), at(-38, -20, 0), at(-54, -20, 0)]} fill={INK} opacity={0.2} />
        <Line dots={[at(-61, -29, 0), at(-59.6, -24, 25), at(-43.4, -24, 25), at(-42, -29, 0), at(-44.6, -29, 0), at(-45, -28, 3), at(-58, -28, 3), at(-58.4, -29, 0)]} fill={WOOD} stroke={INK} width={2.4} />
        <Line dots={[at(-58, -27.6, 5), at(-57.4, -24.4, 22.4), at(-45.6, -24.4, 22.4), at(-45, -27.6, 5)]} fill="#2C3A36" stroke={INK} width={1.2} />
        <g transform={layOn((u, v) => at(-51.5 + u, -26, 13.6 - v), 0, 0)} fill="none" stroke={PAPER} strokeWidth="0.9" strokeLinecap="round"><path d="M-4 2 C-5 -1.6 -2 -3 0 -3 C2 -3 5 -1.6 4 2 Z M-1.4 -1.6 L0.6 0.4 M-3.6 5 H3.6 M-2.4 -6 q0.8 -1 0 -2 M1.6 -6 q0.8 -1 0 -2" /></g>
      </g>
      <g {...growFrom(soft(t, 14, 30), ...at(55, -22))}>
        {(() => { const [x, y] = at(53, -24); return (
          <g transform={`translate(${f(x)} ${f(y)})`} strokeLinejoin="round" strokeLinecap="round">
            <ellipse cx="2" cy="0" rx="10" ry="2.4" fill={INK} opacity="0.22" /><g transform={`rotate(${f(Math.sin(t / 24) * 1.4)} 0 -10)`}><path d="M-9 -10 Q-12 -17 -6 -18.4 Q-4 -23.6 1 -21.6 Q7 -23 8 -17.4 Q12 -14 8.4 -10 Z" fill={GREEN} stroke={INK} strokeWidth="2" /><path d="M3 -10.4 Q8 -13 6.4 -18 Q10.6 -14.6 8 -10.4 Z" fill={GREEN_D} />{[[-6, -15], [-1, -19], [4.6, -17.6], [0.6, -13.6], [7, -13]].map(([u, v]) => <circle key={u} cx={u} cy={v} r="2" fill={RED} stroke={INK} strokeWidth="0.9" />)}</g>
            <path d="M-8 -10.4 H8 L6 -0.6 Q0 1 -6 -0.6 Z" fill="#C4643B" stroke={INK} strokeWidth="2.2" /><path d="M3.4 -9 H7 L5.4 -1 Q4 -0.6 2.8 -0.4 Z" fill="#934323" /><path d="M-9 -10.6 H9" stroke={INK} strokeWidth="4.4" /><path d="M-9 -10.6 H9" stroke="#DB8258" strokeWidth="1.8" />
          </g>
        ); })()}
      </g>
    </>
  );
};
