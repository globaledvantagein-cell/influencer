import React from "react";
import { blend, loop, puff, soft } from "./calm";
import { Pane, PlateBase, RoundTree, frontWall, rect, sideWall, tonesOf, type Wall } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, RED, RED_D, YELLOW, YELLOW_L } from "./objectStyle";
import { type Dot, createView, ring } from "./paperShapes";
import { Block, Line } from "./SolidParts";
import { growFrom, growUp } from "./solidShapes";

/**
 * House: a German family house with its garden. Lights come on window by window, the door swings open into a lit hall,
 * smoke drifts from the chimney, the bushes stir. A steep roof of red tiles with skylights, gutter and rain pipe, plastered
 * walls on a stone foot, shutters, flower boxes, a paved path, a picket fence and a letter box.
 */
const [WALL, WALL_D, WALL_L] = ["#FBF3E0", "#D9C9A8", "#FFFBF0"];
const [TILE, TILE_D, TILE_L] = ["#DB5B3E", "#A93C27", "#F28F72"];
const [WOOD, WOOD_D] = ["#A8693A", "#7A4726"];
const [LAWN, LAWN_D] = ["#8FD0A0", "#5EAE77"];
const LEAF: [string, string, string] = [GREEN, GREEN_D, "#7ED6A3"];
const f = (n: number) => n.toFixed(2);
const at = createView({ tilt: 17, far: 800, at: [101, 160], turn: 25, zoom: 1.04 });

const [X0, X1, Y0, Y1] = [-46, 32, -4, 52];
const [EAVES, RIDGE, MID] = [44, 95, (X0 + X1) / 2];
const STEEP = (RIDGE - EAVES) / (X1 - MID);
const [OUT, OVER] = [6, 5]; // how far the roof reaches over the side walls and over the gable
/** A spot on the right side of the roof: `k` 0 at the ridge, 1 at the gutter. */
const slope = (y: number, k: number, lift = 0): Dot => { const x = MID + (X1 + OUT - MID) * k; return at(x, y, RIDGE - (x - MID) * STEEP + lift + 3); };
const [front, right] = [frontWall(at, Y0), sideWall(at, X1)];

const TILES = Array.from({ length: 9 }, (_, r) => {
  const k = (r + 0.9) / 9.5;
  const wide = 5.1;
  const [from, to] = [Y0 - OVER + 1.8, Y1 + OVER - 1.8]; // the rows end before the edge of the roof
  const steps = Math.round((to - from) / 0.9);
  return Array.from({ length: steps + 1 }, (_, i): Dot => { const y = (i / steps) * (to - from); return slope(from + y, k + 0.028 * Math.abs(Math.sin(((y + (r % 2) * (wide / 2)) / wide) * Math.PI))); });
});

/** A window with folded back shutters and a box of flowers under it. */
const HouseWindow: React.FC<{ on: Wall; u: number; z: number; glow: number; t: number; isDark?: boolean; hasBox?: boolean }> = ({ on, u, z, glow, t, isDark, hasBox = true }) => {
  const [wide, high] = [11, 15];
  return (
    <>
      {[u - 7, u + wide + 1.4].map((a) => <React.Fragment key={a}><Line dots={rect(on, a, z - 1, a + 5.6, z + high + 1)} fill={isDark ? BLUE_D : BLUE} stroke={INK} width={1.5} />{Array.from({ length: 6 }, (_, i) => z + 1.6 + i * 2.4).map((v) => <Line key={v} dots={[on(a + 1.2, v), on(a + 4.4, v)]} isOpen stroke={isDark ? "#123A8C" : BLUE_L} width={0.9} />)}</React.Fragment>)}
      <Pane on={on} u={u} z={z} wide={wide} high={high} glow={glow} glass="#5E86C9" frame={isDark ? "#DDE3EE" : PAPER} line={1.5} />
      {glow > 0.05 && <g opacity={Math.min(1, glow * 1.5)}><Line dots={[on(u + 0.6, z + high - 0.6), on(u + 4, z + high - 0.6), on(u + 0.6, z + high * 0.42)]} fill={PAPER} /><Line dots={[on(u + wide - 0.6, z + high - 0.6), on(u + wide - 4, z + high - 0.6), on(u + wide - 0.6, z + high * 0.42)]} fill={PAPER} /></g>}
      {hasBox ? (
        <>
          {[0.6, 3.6, 6.6, 9.6].map((v, i) => { const sway = Math.sin(t / 22 + i * 1.7 + u) * 0.35; return <React.Fragment key={v}><Line dots={ring(...on(u + v + 0.4, z - 1), 2.1, 12)} fill={GREEN} stroke={INK} width={1} /><Line dots={ring(...on(u + v + sway, z + 0.8), 1.6, 14)} fill={[RED, YELLOW, PAPER, RED][i]} stroke={INK} width={0.9} /></React.Fragment>; })}
          <Line dots={rect(on, u - 1.6, z - 5.4, u + wide + 1.6, z - 1.8)} fill={isDark ? WOOD_D : WOOD} stroke={INK} width={1.7} /><Line dots={[on(u - 0.4, z - 2.9), on(u + wide * 0.6, z - 2.9)]} isOpen stroke="#D9A071" width={0.8} />
        </>
      ) : <Line dots={rect(on, u - 1.8, z - 2.8, u + wide + 1.8, z - 1)} fill="#C9C4B8" stroke={INK} width={1.3} />}
    </>
  );
};
const Bush: React.FC<{ x: number; y: number; size?: number; t: number }> = ({ x, y, size = 1, t }) => {
  const [u, v] = at(x, y);
  return (
    <g transform={`translate(${f(u)} ${f(v)}) scale(${size})`} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="1" cy="0.6" rx="13" ry="3" fill={INK} opacity="0.2" />
      <g transform={`rotate(${f(Math.sin(t / 21 + x) * 1.4)})`}><path d="M-12 0 Q-15 -7 -8.6 -9.4 Q-8 -15.4 -1 -14 Q5 -17 7 -10.6 Q14 -8.6 11.6 0 Q0 2.4 -12 0 Z" fill={GREEN} stroke={INK} strokeWidth="2.6" /><path d="M2.6 -0.4 Q8.6 -4 7 -9.4 Q12.6 -7 10.4 -0.8 Z" fill={GREEN_D} />{[[-6, -7], [0, -10.6], [0.6, -4]].map(([a, b]) => <path key={a} d={`M${a - 1.7} ${b} q1.7 -2.2 3.4 0`} fill="none" stroke="#7ED6A3" strokeWidth="1.2" />)}</g>
    </g>
  );
};
/** A picket fence along the front, from x `from` to `to`. */
const Fence = ({ from, to, y }: { from: number; to: number; y: number }) => {
  const count = Math.round((to - from) / 4.6);
  const on = frontWall(at, y);
  return (
    <>
      {[4, 9].map((z) => <Block key={z} on={at} at={[from, y + 0.8, z]} size={[to - from, 0.8, 1.6]} tones={tonesOf("#E4DAC4", "#B8AA8C", PAPER)} line={1.5} inner={0.4} />)}
      {Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count).map((x) => <Line key={x} dots={[on(x - 1.2, 0), on(x - 1.2, 11), on(x, 13.4), on(x + 1.2, 11), on(x + 1.2, 0)]} fill={PAPER} stroke={INK} width={1.4} />)}
    </>
  );
};

/** The entrance: a lit hall behind the leaf, which turns inwards round its left edge. */
const Entrance = ({ door }: { door: number }) => {
  const [u0, u1, z0, z1] = [MID - 7.4, MID + 7.4, 5, 34];
  const angle = door * 1.35;
  const leaf = (u: number, z: number): Dot => at(u0 + u * Math.cos(angle), Y0 + u * Math.sin(angle), z); // u from the hinge
  const wide = u1 - u0;
  const quad = (a: number, b: number, c: number, e: number): Dot[] => [leaf(a, e), leaf(c, e), leaf(c, b), leaf(a, b)];
  return (
    <>
      <Line dots={rect(front, u0 - 2.6, z0, u1 + 2.6, z1 + 2.8)} fill={PAPER} stroke={INK} width={2} />
      <Line dots={rect(front, u0, z0, u1, z1)} fill={blend(door, "#4A2F2A", YELLOW_L)} stroke={INK} width={1.2} />
      {/* hall: floor, back wall with a coat hook board and a shelf */}
      <g opacity={door}><Line dots={[front(u0, z0), front(u1, z0), front(u1, z0 + 3), front(u0 + 1.4, z0 + 5.4)]} fill="#C98B52" /><Line dots={[front(MID + 1, 25), front(u1 - 1.4, 25)]} isOpen stroke={WOOD_D} width={1.4} />{[2.2, 4.4].map((u) => <Line key={u} dots={[front(MID + u, 25), front(MID + u, 23)]} isOpen stroke={INK} width={1} />)}<Line dots={rect(front, MID + 2, z0 + 3, u1 - 1, z0 + 10)} fill={WOOD} stroke={INK} width={1} /></g>
      <Line dots={quad(0, z0, wide, z1)} fill={blend(door, RED, RED_D)} stroke={INK} width={1.7} />
      <Line dots={quad(wide * 0.18, z0 + 17, wide * 0.82, z1 - 3)} fill={blend(door, "#7FA6E4", YELLOW_L)} stroke={INK} width={1.1} /><Line dots={[leaf(wide / 2, z0 + 17), leaf(wide / 2, z1 - 3)]} isOpen stroke={INK} width={0.9} />
      {[0.18, 0.54].map((k) => <Line key={k} dots={quad(wide * k, z0 + 3, wide * (k + 0.28), z0 + 13.6)} fill={blend(door, RED_D, "#8A1218")} stroke={INK} width={0.8} />)}
      <Line dots={ring(...leaf(wide * 0.9, z0 + 15), 1.2, 14)} fill={YELLOW} stroke={INK} width={0.8} />
      {/* two steps and a small roof on brackets */}
      <Block on={at} at={[MID - 13, Y0 - 9, 0]} size={[26, 9, 2.4]} tones={tonesOf("#C9CFDB", "#8E98AA", "#E6EAF1")} line={2} inner={0.8} /><Block on={at} at={[MID - 11, Y0 - 5, 2.4]} size={[22, 5, 2.4]} tones={tonesOf("#C9CFDB", "#8E98AA", "#E6EAF1")} line={2} inner={0.8} />
      <Block on={at} at={[MID - 13, Y0 - 8, 39]} size={[26, 8, 2.4]} tones={tonesOf(TILE, TILE_D, TILE_L)} line={2.2} inner={0.8} />{[-11, 11].map((u) => <Line key={u} dots={[at(MID + u, Y0, 33), at(MID + u, Y0 - 6, 39)]} isOpen stroke={WOOD_D} width={2} />)}
    </>
  );
};

export const HouseObject: Draw = ({ t }) => {
  const door = soft(t, 24, 50);
  const lit = (from: number) => soft(t, from, from + 16);
  const [walls, roof] = [soft(t, 0, 24), soft(t, 18, 34)];
  const [chimneyX, chimneyY] = [MID + 8, 38];
  const foot = (x: number) => RIDGE + 3 - (x - MID) * STEEP; // height of the tiles at x
  const smoke = at(chimneyX + 4, chimneyY + 4, RIDGE + 17);
  const eave = [slope(Y0 - OVER, 1), slope(Y1 + OVER, 1)];
  /* the two boards of the gable meet at the ridge */
  const board = (x: number, drop: number) => at(x, Y0 - OVER, RIDGE + 3 - Math.abs(x - MID) * STEEP - drop);
  const [boardFrom, boardTo] = [X0 - OUT, X1 + OUT];
  const pipe = [at(X1 + OUT, Y0 - 1, EAVES - 7), at(X1 + 1, Y0 + 1.4, EAVES - 13), at(X1 + 1, Y0 + 1.4, 1)];
  return (
    <>
      <PlateBase on={at} box={[-72, -50, 66, 62]} top={LAWN} front={LAWN_D} right="#3F8A5A" high={5}>
        {Array.from({ length: 30 }, (_, i) => { const [u, v] = at(-68 + ((i * 47) % 130), -40 + ((i * 29) % 96)); return <path key={i} d={`M${f(u - 1.4)} ${f(v)} l0.6 -2.4 M${f(u + 0.6)} ${f(v)} l0.4 -3 M${f(u + 2)} ${f(v)} l1.2 -2`} stroke={LAWN_D} strokeWidth="0.9" strokeLinecap="round" />; })}
        {/* path of slabs to the door */}
        {[0, 1, 2, 3].map((i) => <Line key={i} dots={[at(MID - 8, -45 + i * 8.4), at(MID + 8, -45 + i * 8.4), at(MID + 8, -38 + i * 8.4), at(MID - 8, -38 + i * 8.4)]} fill="#D8DCE4" stroke="#8E98AA" width={1} />)}
      </PlateBase>
      <Line dots={[at(X0, Y0 - 1), at(X1 + 1, Y0 - 1), at(X1 + 9, Y1 + 4), at(X1 - 6, Y1 + 4)]} fill={INK} opacity={0.16} />
      {[[54, 40, 1.5], [-62, 30, 1.2]].map(([x, y, size], i) => <g key={x} {...growFrom(soft(t, 6 + i * 4, 22 + i * 4), ...at(x, y))}><RoundTree at={at(x, y)} t={t} size={size} tones={LEAF} /></g>)}
      {/* smoke: soft puffs that grow and thin out */}
      {[0, 1, 2, 3].map((i) => {
        const p = loop(t + 90, i * 30, 120);
        const there = puff(p, 0.3) * soft(t, 26, 44);
        return there > 0.004 && <circle key={i} cx={f(smoke[0] + Math.sin(p * 3 + 0.4) * 6 * p + p * 7)} cy={f(smoke[1] - 2 - p * 25)} r={f(2.6 + p * 4.4)} fill={PAPER} stroke={GREY} strokeWidth="1.6" opacity={there} />;
      })}
      <g {...growUp(walls, at(X0, Y0)[1])}>
        {/* side wall and gable wall on their stone foot */}
        <Line dots={[at(X0, Y0, 0), at(X0, Y0, EAVES), at(MID, Y0, RIDGE), at(MID, Y1, RIDGE), at(X1, Y1, EAVES), at(X1, Y1, 0), at(X1, Y0, 0)]} fill={WALL} stroke={INK} width={4.6} />
        <Line dots={rect(right, Y0, 0, Y1, EAVES + 1)} fill={WALL_D} stroke={INK} width={1.4} /><Line dots={rect(right, Y0 + 0.6, 0.6, Y1 - 0.6, 6)} fill="#9C968A" /><Line dots={[right(Y0, 6), right(Y1, 6)]} isOpen stroke={INK} width={0.9} />
        <Line dots={[front(X0, 0), front(X0, EAVES), front(MID, RIDGE), front(X1, EAVES), front(X1, 0)]} fill={WALL} stroke={INK} width={1.4} />
        <Line dots={rect(front, X0 + 0.8, 0.6, X1 - 0.6, 6)} fill="#C9C4B8" /><Line dots={[front(X0, 6), front(X1, 6)]} isOpen stroke={INK} width={0.9} />{[-40, -30, -21, 6, 15, 25].map((x, i) => <Line key={x} dots={[front(x, i % 2 ? 0.8 : 3), front(x, i % 2 ? 3 : 5.6)]} isOpen stroke="#8F897C" width={0.9} />)}<Line dots={[front(X0 + 1, 3), front(MID - 11, 3)]} isOpen stroke="#8F897C" width={0.8} /><Line dots={[front(MID + 12, 3), front(X1 - 1, 3)]} isOpen stroke="#8F897C" width={0.8} />
        {[[-40, 44], [-16, 48], [20, 45], [-26, 66], [6, 70]].map(([x, z]) => <Line key={x} dots={[front(x, z), front(x + 4, z)]} isOpen stroke="#E9DCC0" width={1.1} />)}
        <Line dots={[front(X0 + 1.4, 40), front(X0 + 1.4, 8)]} isOpen stroke={WALL_L} width={1.6} />
        <HouseWindow on={right} u={8} z={18} glow={lit(20)} t={t} isDark /><HouseWindow on={right} u={33} z={18} glow={lit(26)} t={t} isDark />
        <HouseWindow on={front} u={-37} z={18} glow={lit(14)} t={t} /><HouseWindow on={front} u={12} z={18} glow={lit(18)} t={t} />
        <HouseWindow on={front} u={MID - 5.5} z={52} glow={lit(23)} t={t} hasBox={false} />
        <Entrance door={door} />
      </g>
      {/* roof: tiles, ridge, skylights, chimney, gutter, the boards of the gable */}
      <g {...growUp(walls, at(X0, Y0)[1])}>
          <Line dots={[slope(Y0 - OVER, 0), slope(Y1 + OVER, 0), slope(Y1 + OVER, 1), slope(Y0 - OVER, 1)]} fill={TILE} stroke={INK} width={4.6} />
          {TILES.map((dots, i) => <Line key={i} dots={dots} isOpen stroke={i % 3 === 1 ? TILE_L : TILE_D} width={1} />)}
          <Line dots={[slope(Y0 - OVER, 0.03, 1), slope(Y1 + OVER, 0.03, 1)]} isOpen stroke={INK} width={4.4} /><Line dots={[slope(Y0 - OVER, 0.03, 1), slope(Y1 + OVER, 0.03, 1)]} isOpen stroke={TILE_L} width={2} />
          {[3, 23].map((y, i) => <React.Fragment key={y}><Line dots={[slope(y, 0.5, 0.6), slope(y + 11, 0.5, 0.6), slope(y + 11, 0.78, 0.6), slope(y, 0.78, 0.6)]} fill="#5E6878" stroke={INK} width={2} /><Line dots={[slope(y + 1.6, 0.535, 0.6), slope(y + 9.4, 0.535, 0.6), slope(y + 9.4, 0.745, 0.6), slope(y + 1.6, 0.745, 0.6)]} fill={blend(lit(28 + i * 5), "#7FA6E4", YELLOW_L)} stroke={INK} width={1} /><Line dots={[slope(y + 2.6, 0.71, 0.6), slope(y + 6, 0.56, 0.6)]} isOpen stroke={PAPER} width={1.1} opacity={0.8} /></React.Fragment>)}
          <Line dots={eave} isOpen stroke={INK} width={4.6} /><Line dots={eave} isOpen stroke="#9AA5B8" width={2} />
          <g {...growUp(roof, at(chimneyX, chimneyY, foot(chimneyX + 8))[1])}>
          {/* chimney: bricks down to the tiles, a lead collar round its foot, cap */}
          <Line dots={[at(chimneyX, chimneyY, foot(chimneyX)), at(chimneyX, chimneyY, RIDGE + 14), at(chimneyX + 8, chimneyY + 8, RIDGE + 14), at(chimneyX + 8, chimneyY + 8, foot(chimneyX + 8)), at(chimneyX + 8, chimneyY, foot(chimneyX + 8))]} fill="#C9553B" stroke={INK} width={3} />
          <Line dots={[at(chimneyX + 8, chimneyY, foot(chimneyX + 8)), at(chimneyX + 8, chimneyY, RIDGE + 14), at(chimneyX + 8, chimneyY + 8, RIDGE + 14), at(chimneyX + 8, chimneyY + 8, foot(chimneyX + 8))]} fill="#93382A" stroke={INK} width={1.1} />
          {[-3, 1, 5, 9].map((z, i) => { const x = chimneyX + (i % 2 ? 2.6 : 5.4); return <React.Fragment key={z}><Line dots={[at(chimneyX + 0.6, chimneyY, RIDGE + z), at(chimneyX + 8, chimneyY, RIDGE + z), at(chimneyX + 8, chimneyY + 7.4, RIDGE + z)]} isOpen stroke="#F0C9B4" width={0.8} />{i < 3 && <Line dots={[at(x, chimneyY, RIDGE + z), at(x, chimneyY, RIDGE + z + 4)]} isOpen stroke="#F0C9B4" width={0.8} />}</React.Fragment>; })}
          <Line dots={[at(chimneyX - 0.8, chimneyY - 0.4, foot(chimneyX - 0.8) + 3.4), at(chimneyX + 8.6, chimneyY - 0.4, foot(chimneyX + 8.6) + 3.4), at(chimneyX + 8.6, chimneyY + 8.6, foot(chimneyX + 8.6) + 3.4), at(chimneyX + 8.6, chimneyY + 8.6, foot(chimneyX + 8.6)), at(chimneyX + 8.6, chimneyY - 0.4, foot(chimneyX + 8.6)), at(chimneyX - 0.8, chimneyY - 0.4, foot(chimneyX - 0.8))]} fill="#9AA5B8" stroke={INK} width={1.5} />
          <Block on={at} at={[chimneyX - 1.4, chimneyY - 1.4, RIDGE + 13]} size={[10.8, 10.8, 2.6]} tones={tonesOf(GREY, "#7C8594", "#E6EAF1")} line={2.2} inner={0.8} />
          </g>
          <Line dots={[board(boardFrom, 0), board(MID, 0), board(boardTo, 0), board(boardTo, 7), board(MID, 7), board(boardFrom, 7)]} fill={WOOD} stroke={INK} width={3.2} /><Line dots={[board(boardFrom + 0.8, 1.7), board(MID, 1.7), board(boardTo - 0.8, 1.7)]} isOpen stroke="#D9A071" width={1.2} /><Line dots={[board(MID, 0), board(MID, 7)]} isOpen stroke={INK} width={1.2} />
      </g>
      {/* rain pipe at the corner */}
      <g {...growUp(walls, at(X1, Y0)[1])}><Line dots={pipe} isOpen stroke={INK} width={4} /><Line dots={pipe} isOpen stroke="#B6BFCD" width={1.7} /></g>
      {[[X0 - 6, Y0 - 5, 0.9], [X0 + 17, Y0 - 10, 0.72], [22, Y0 - 10, 0.86], [46, 10, 0.94]].map(([x, y, size], i) => <g key={x} {...growFrom(soft(t, 10 + i * 3, 24 + i * 3), ...at(x, y))}><Bush x={x} y={y} size={size} t={t} /></g>)}
      {/* light of the hall on the path */}
      {door > 0.02 && <Line dots={[at(MID - 7, Y0 - 9.4, 0.1), at(MID + 7, Y0 - 9.4, 0.1), at(MID + 13, Y0 - 26, 0.1), at(MID - 10, Y0 - 26, 0.1)]} fill={YELLOW_L} opacity={0.42 * door} />}
      {/* fence with an open gate way, letter box on its post */}
      <g {...growUp(soft(t, 16, 32), at(0, -42)[1])}>
        <Fence from={-69} to={MID - 12} y={-42} /><Fence from={MID + 12} to={63} y={-42} />
        <Block on={at} at={[MID - 24, -47, 0]} size={[3, 3, 14]} tones={tonesOf(WOOD, WOOD_D, "#D9A071")} line={2} inner={0.7} />
        <Block on={at} at={[MID - 28, -48.6, 14]} size={[11, 7, 9]} tones={tonesOf(BLUE, BLUE_D, BLUE_L)} line={2.4} inner={0.9} /><Line dots={rect(frontWall(at, -48.6), MID - 26.2, 19.4, MID - 18.8, 20.8)} fill={INK} /><Line dots={ring(...at(MID - 22.5, -48.6, 16.4), 0.9, 12)} fill={YELLOW} stroke={INK} width={0.6} />
      </g>
    </>
  );
};
