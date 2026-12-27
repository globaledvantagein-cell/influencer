import React from "react";
import { blend, lamp, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createView } from "./paperShapes";
import { Block, Line } from "./SolidParts";
import { type Ring, type Side, createProfile, growFrom, growUp, turnedDots } from "./solidShapes";

/**
 * Bank: a house with a portico. The steps settle, four Ionic columns grow one after the other, the gable with its laurel
 * sign comes down on them, the flag unrolls and the door opens on a lit hall.
 */
const [STONE, STONE_D, STONE_L] = ["#EFEBE1", "#C2BBAA", "#FFFFFF"];
const [WALL, WALL_D] = ["#DDD4C1", "#AFA48D"];
const LIT = "#FFD970";
const f = (n: number) => n.toFixed(2);

/* x right along the front, y away, z up; the house is turned so that we see its right side too */
const at = createView({ tilt: 12, far: 760, at: [89, 176.6], turn: 25, zoom: 1.03 });
const [FLOOR, TOP] = [15, 73]; // where the columns stand and end
const DEEP = 50;
const [EAVES, RIDGE] = [89, 120];
const front = (x0: number, z0: number, x1: number, z1: number, y: number): Dot[] => [at(x0, y, z1), at(x1, y, z1), at(x1, y, z0), at(x0, y, z0)];
const stone: Record<Side, string> = { top: STONE_L, front: STONE, right: STONE_D, left: STONE, back: STONE, bottom: "#8E8674" };

/* ---------------------------------------------------------------- column: foot rings, swelling shaft with flutes, scrolls */
const COLUMNS = [-46, -16, 16, 46];
const FLAT = 0.2;
const Column = ({ x, grow }: { x: number; grow: number }) => {
  if (grow < 0.01) return null;
  const [cx, foot] = at(x, 2, FLOOR);
  const tall = (foot - at(x, 2, TOP)[1]) * grow;
  const shaft: Ring[] = createProfile(-tall + 7, -4.4, (p) => 5 + 1.1 * Math.sin(Math.min(1, p * 1.2) * 1.45), 8);
  const strip = (from: number, to: number) => turnedDots(0, shaft, FLAT, from, to);
  return (
    <g transform={`translate(${f(cx)} ${f(foot)})`}>
      <Line dots={hull4(9.4, 0, 2.6)} fill={STONE} stroke={INK} width={2.6} />
      <Line dots={turnedDots(0, [[7, -5], [8, -4.4], [8.2, -3.2], [7.4, -2.2]], FLAT)} fill={STONE} stroke={INK} width={2} />
      <Line dots={strip(-90, 90)} fill={STONE} />
      <Line dots={strip(30, 60)} fill={blend(0.5, STONE, STONE_D)} /><Line dots={strip(60, 90)} fill={STONE_D} /><Line dots={strip(-62, -40)} fill={STONE_L} />
      {[-66, -42, -21, 0, 21, 42, 66].map((a) => <Line key={a} dots={turnedDots(0, shaft.slice(1, -1), FLAT, a - 2.4, a + 2.4)} fill="#A79E8A" />)}
      <Line dots={strip(-90, 90)} stroke={INK} width={2.3} />
      {/* capital: cushion with two scrolls, slab on it */}
      <g transform={`translate(0 ${f(-tall)})`} strokeLinejoin="round" strokeLinecap="round">
        <path d="M-7 3.4 H7 V8 Q0 10.4 -7 8 Z" fill={STONE} stroke={INK} strokeWidth="1.8" /><path d="M-3.6 5.4 q1.2 2.4 2.4 0 M1.2 5.4 q1.2 2.4 2.4 0" fill="none" stroke="#8E8674" strokeWidth="0.9" />
        {[-1, 1].map((s) => <g key={s} transform={`translate(${s * 7.4} 6.6) scale(${s} 1)`}><circle r="4" fill={s < 0 ? STONE_L : STONE} stroke={INK} strokeWidth="1.9" /><path d="M-3.4 -1.6 Q-0.4 -3.4 1.8 -1.2 Q2.6 1.8 0 1.9 Q-1.6 1.6 -1 0" fill="none" stroke={INK} strokeWidth="1" /></g>)}
        <path d="M-8 1.6 H8 V4 H-8 Z" fill={STONE} /><path d="M-7 4 H7" stroke={INK} strokeWidth="1.1" />
        <path d="M-10.4 -1 H10.4 V2.4 H-10.4 Z" fill={STONE_L} stroke={INK} strokeWidth="2.2" /><path d="M4 0 H9.4 V1.6 H4 Z" fill={STONE_D} />
      </g>
    </g>
  );
};
const hull4 = (r: number, y0: number, y1: number): Dot[] => [[-r, -y1], [r, -y1], [r, y0 + 1], [-r, y0 + 1]];

/* ---------------------------------------------------------------- windows on the front and on the side */
const Window = ({ on, glow }: { on: (u: number, z: number) => Dot; glow: number }) => {
  const box = (u0: number, z0: number, u1: number, z1: number) => [on(u0, z1), on(u1, z1), on(u1, z0), on(u0, z0)];
  return (
    <>
      <Line dots={box(-7.4, 28, 7.4, 60)} fill={STONE} stroke={INK} width={1.8} /><Line dots={box(-5.4, 30, 5.4, 58)} fill={blend(glow, "#8FB4E8", LIT)} stroke={INK} width={1.4} />
      <Line dots={[on(-4.6, 41), on(-1.4, 57), on(-4.6, 57)]} fill={PAPER} opacity={0.5} />
      <Line dots={[on(0, 30), on(0, 58)]} isOpen stroke={INK} width={1.2} /><Line dots={[on(-5.4, 49), on(5.4, 49)]} isOpen stroke={INK} width={1.2} /><Line dots={[on(-5.4, 39.6), on(5.4, 39.6)]} isOpen stroke={INK} width={1} />
      <Line dots={box(-9, 25.4, 9, 28)} fill={STONE_L} stroke={INK} width={1.5} /><Line dots={[on(-9, 61), on(0, 66), on(9, 61)]} fill={STONE_L} stroke={INK} width={1.5} />
    </>
  );
};

/** Letters of the word on the frieze as strokes, each 5 wide and 6 high. */
const LETTERS: Dot[][][] = [
  [[[0, 0], [0, 6], [2.8, 6], [3.8, 5.2], [3.8, 4], [2.8, 3.2], [0, 3.2]], [[2.8, 3.2], [4.2, 2.4], [4.2, 0.8], [3, 0], [0, 0]]],
  [[[0, 0], [2.3, 6], [4.6, 0]], [[0.9, 2.2], [3.7, 2.2]]],
  [[[0, 0], [0, 6], [4.2, 0], [4.2, 6]]],
  [[[0, 0], [0, 6]], [[4.2, 6], [0, 2.6]], [[1.4, 3.7], [4.4, 0]]],
];

const FLAG_LONG = 34;
const Flag = ({ t, out }: { t: number; out: number }) => {
  const wave = (u: number) => Math.sin(u * 0.2 - t / 9) * 2.4 * Math.min(1, u / 14);
  const edge = (v: number, from = 0, to = 1): Dot[] => Array.from({ length: to - from < 0.2 ? 2 : 25 }, (_, i) => { const u = (from + ((to - from) * i) / (to - from < 0.2 ? 1 : 24)) * FLAG_LONG * out; return [u, v + wave(u) + u * 0.05]; });
  const strip = (v0: number, v1: number, from = 0, to = 1) => [...edge(v0, from, to), ...edge(v1, from, to).reverse()];
  return (
    <>
      <Line dots={strip(0, 19.5)} stroke={INK} width={4.4} />
      {["#26262A", "#DD1F26", "#FFCE00"].map((colour, i) => <Line key={colour} dots={strip(i * 6.5, (i + 1) * 6.5)} fill={colour} stroke={colour} width={0.4} />)}
      {/* light and shade ride on the wave */}
      {Array.from({ length: 24 }, (_, i) => { const slope = Math.cos(((i + 0.5) / 24) * FLAG_LONG * out * 0.2 - t / 9); return <Line key={i} dots={strip(0, 19.5, i / 24, (i + 1) / 24)} fill={slope > 0 ? INK : PAPER} opacity={f3(Math.abs(slope) * (slope > 0 ? 0.24 : 0.2))} />; })}
    </>
  );
};
const f3 = (n: number) => Math.round(n * 1000) / 1000;

/** Street lamp on a pillar beside the steps. */
const Lamp = ({ x, glow }: { x: number; glow: number }) => {
  const [px, py] = at(x, -13, 15);
  return (
    <>
      <Block on={at} at={[x - 5, -19, 0]} size={[10, 12, 15]} tones={stone} line={3} inner={1.2} />
      <g transform={`translate(${f(px)} ${f(py)})`} strokeLinejoin="round">
        {glow > 0.01 && <circle cy="-29" r={f(8.6 + glow * 1.6)} fill={YELLOW_L} opacity={f(glow * 0.45)} />}
        <path d="M-4 1 H4 L1.6 -3 V-22 H-1.6 V-3 Z" fill="#3B4E48" stroke={INK} strokeWidth="1.9" /><path d="M-3.4 -22.4 H3.4 L2.4 -20 H-2.4 Z" fill="#3B4E48" stroke={INK} strokeWidth="1.4" /><path d="M-2.4 -12 H2.4" stroke={INK} strokeWidth="1.6" />
        <circle cy="-27.6" r="5.4" fill={blend(glow, "#EEF3FA", "#FFE9A6")} stroke={INK} strokeWidth="2" /><path d="M-3 -29.4 Q-2.4 -31 -0.6 -31.2" fill="none" stroke={PAPER} strokeWidth="1.3" strokeLinecap="round" /><path d="M0 -33 V-35.4" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </>
  );
};

export const BankObject: Draw = ({ t }) => {
  const base = soft(t, 0, 19);
  const roof = soft(t, 28, 48);
  const sign = soft(t, 40, 56);
  const flag = soft(t, 44, 63);
  const door = soft(t, 48, 67);
  const glow = soft(t, 36, 58) * (0.86 + 0.14 * lamp(t, 120));
  const CELLA = 17; // the wall behind the columns
  const turn = (door * 74 * Math.PI) / 180;
  const leaf = (s: 1 | -1, z0: number, z1: number, u0 = 0, u1 = 9): Dot[] => { const p = (u: number, z: number) => at(s * (9 - Math.cos(turn) * u), CELLA + Math.sin(turn) * u, z); return [p(u0, z1), p(u1, z1), p(u1, z0), p(u0, z0)]; };
  const mast = soft(t, 34, 48);
  const [mastX, mastY] = at(0, 6, RIDGE - 1);
  const gable = (k: number, y: number): Dot[] => [at(-66 * k, y, EAVES + (1 - k) * 7), at(0, y, EAVES + 31 * k + (1 - k) * 7), at(66 * k, y, EAVES + (1 - k) * 7)];
  const [signX, signY] = at(0, -8, EAVES + 11.5);
  return (
    <>
      <Line dots={[at(-76, -22, 0), at(80, -22, 0), at(86, 66, 0), at(-70, 66, 0)]} fill={INK} opacity={0.16} />
      <g {...growUp(base, 186)}>
        {/* steps all round */}
        {[0, 1, 2].map((k) => <Block key={k} on={at} at={[-76 + k * 6, -20 + k * 6, k * 5]} size={[152 - k * 12, DEEP + 36 - k * 12, 5]} tones={stone} line={4.6} inner={1.4} />)}
        {[0, 1].map((k) => <Line key={k} dots={[at(-70 + k * 6, -19.6 + k * 6, 5 * k + 5), at(20, -19.6 + k * 6, 5 * k + 5)]} isOpen stroke={PAPER} width={1.2} />)}
        {/* the hall: front wall in the shade of the portico, side wall in the dark tone */}
        <Block on={at} at={[-51, CELLA, FLOOR]} size={[102, DEEP - 10, TOP - FLOOR]} tones={{ ...stone, front: WALL, right: WALL_D }} line={4.4} inner={1.6} />
        <Line dots={front(-51, TOP - 7, 51, TOP, CELLA)} fill={WALL_D} />
        {[27, 39, 51, 63].map((z, i) => <React.Fragment key={z}><Line dots={[at(-51, CELLA, z), at(51, CELLA, z)]} isOpen stroke="#C6BBA4" width={0.9} /><Line dots={[at(51, CELLA, z), at(51, DEEP + 7, z)]} isOpen stroke="#978B73" width={0.9} />{[-44 + (i % 2) * 7, 38 + (i % 2) * 7].map((x) => <Line key={x} dots={[at(x, CELLA, z), at(x, CELLA, z + 12 > TOP ? TOP : z + 12)]} isOpen stroke="#C6BBA4" width={0.9} />)}</React.Fragment>)}
        {[-31, 31].map((x) => <Window key={x} on={(u, z) => at(x + u, CELLA, z)} glow={glow} />)}
        {[37].map((y) => <Window key={y} on={(u, z) => at(51, y + u * 1.6, z)} glow={glow} />)}
        {/* door: frame, lit hall with its lamp, two leaves that swing inwards */}
        <Line dots={front(-12, FLOOR, 12, 59, CELLA)} fill={STONE} stroke={INK} width={2} /><Line dots={front(-14.4, 58, 14.4, 62, CELLA)} fill={STONE_L} stroke={INK} width={1.7} />
        <Line dots={front(-9, FLOOR, 9, 56, CELLA)} fill={blend(door, "#3A2B22", "#FFE08A")} stroke={INK} width={1.6} />
        <Line dots={[at(-9, CELLA, FLOOR), at(9, CELLA, FLOOR), at(6, CELLA + 12, FLOOR), at(-6, CELLA + 12, FLOOR)]} fill="#B8493E" />
        {([-1, 1] as const).map((s) => (
          <React.Fragment key={s}>
            <Line dots={leaf(s, FLOOR, 56)} fill={s < 0 ? BLUE : BLUE_D} stroke={INK} width={1.7} />
            {[[19, 32], [36, 52]].map(([z0, z1]) => <Line key={z0} dots={leaf(s, z0, z1, 2, 7)} stroke={s < 0 ? BLUE_L : BLUE} width={1} />)}
            <Line dots={leaf(s, 33, 35.4, 6.6, 8.2)} fill={YELLOW} stroke={INK} width={0.8} />
          </React.Fragment>
        ))}
        {/* light falls out over the threshold */}
        <Line dots={[at(-9, CELLA, FLOOR), at(9, CELLA, FLOOR), at(14, -6, FLOOR), at(-14, -6, FLOOR)]} fill={YELLOW_L} opacity={f3(door * 0.55)} />
        <Lamp x={-66} glow={glow} />
        {COLUMNS.map((x, i) => <Column key={x} x={x} grow={soft(t, 9 + i * 5, 28 + i * 5)} />)}
        <Lamp x={66} glow={glow} />
      </g>

      {/* beam, gable and roof come down as one piece */}
      <g transform={`translate(0 ${f((1 - roof) * -26)})`}><g {...growFrom(soft(t, 16, 33), ...at(0, 0, TOP + 16))}>
        <Block on={at} at={[-60, -5, TOP]} size={[120, DEEP + 10, 13]} tones={{ ...stone, bottom: "#8E8674" }} line={4.6} inner={1.5} />
        {[-60, 60].map((x) => <Line key={x} dots={x < 0 ? [at(-60, -5, 75.6), at(60, -5, 75.6)] : [at(60, -5, 75.6), at(60, DEEP + 5, 75.6)]} isOpen stroke={x < 0 ? STONE_D : "#978B73"} width={1.2} />)}
        {LETTERS.map((strokes, i) => strokes.map((dots, k) => <Line key={`${i}${k}`} dots={dots.map(([u, v]) => at(-15.4 + i * 8.8 + u, -5, 76.8 + v))} isOpen stroke={INK} width={1.5} />))}
        {[-54, -48, -42, -36, -30, -24, 24, 30, 36, 42, 48, 54].map((x) => <Line key={x} dots={front(x - 1.2, 77.6, x + 1.2, 82.4, -5)} fill={STONE_D} />)}
        {/* cornice, the right slope of the roof with its rows of tiles, then the gable in front */}
        <Block on={at} at={[-66, -9, EAVES - 3]} size={[132, DEEP + 18, 3]} tones={stone} line={3.2} inner={1} />
        <Line dots={[at(0, -9, RIDGE), at(0, DEEP + 9, RIDGE), at(66, DEEP + 9, EAVES), at(66, -9, EAVES)]} fill={BLUE_D} stroke={INK} width={3.8} />
        {[0.2, 0.4, 0.6, 0.8].map((k) => <Line key={k} dots={[at(66 * k, -9, RIDGE - 31 * k), at(66 * k, DEEP + 9, RIDGE - 31 * k)]} isOpen stroke="#0F3F91" width={1.1} />)}
        {[0, 1, 2, 3, 4].flatMap((row) => [4, 16, 28, 40, 52].map((y) => <Line key={`${row}${y}`} dots={[at(66 * row * 0.2, y + (row % 2) * 6, RIDGE - 6.2 * row), at(66 * (row + 1) * 0.2, y + (row % 2) * 6, RIDGE - 6.2 * (row + 1))]} isOpen stroke="#0F3F91" width={0.9} />))}
        <Line dots={[at(3, -4, RIDGE - 1), at(3, DEEP + 6, RIDGE - 1)]} isOpen stroke={BLUE} width={2} />
        {Array.from({ length: 18 }, (_, i) => -59.5 + i * 7).map((x) => <Line key={x} dots={front(x - 1.4, 84.2, x + 1.4, 86.2, -6)} fill={STONE_L} stroke={INK} width={0.6} />)}
        <Line dots={gable(1, -9)} fill={BLUE} stroke={INK} width={3.8} /><Line dots={[at(0, -9, RIDGE), at(66, -9, EAVES), at(56, -9, EAVES + 2.4), at(0, -9, RIDGE - 3)]} fill={BLUE_D} /><Line dots={[at(-61, -9, EAVES + 1.4), at(-4, -9, RIDGE - 3)]} isOpen stroke={BLUE_L} width={1.6} />
        <Line dots={gable(0.8, -9)} fill={WALL} stroke={INK} width={1.7} /><Line dots={[...gable(0.8, -9).slice(1), at(40, -9, EAVES + 4), at(0, -9, RIDGE - 8.4)]} fill={WALL_D} opacity={0.7} />
        <Line dots={gable(1, -9)} stroke={INK} width={3.6} />
        {/* sign: a coin in a laurel wreath */}
        {sign > 0.01 && (
          <g transform={`translate(${f(signX)} ${f(signY)}) scale(${f(sign)}) skewY(-2)`} strokeLinecap="round" strokeLinejoin="round">
            {[-1, 1].map((s) => (
              <g key={s} transform={`scale(${s} 1)`}>
                <path d="M0 9.4 Q-11 8 -12 -4" fill="none" stroke={INK} strokeWidth="2.4" /><path d="M0 9.4 Q-11 8 -12 -4" fill="none" stroke={GREEN_D} strokeWidth="1" />
                {[[-5, 9, 60], [-9.4, 6, 30], [-12, 1.4, 5], [-12.4, -4, -15]].map(([x, y, a]) => <path key={a} d="M0 0 Q-4.4 -1.4 -4.6 -6 Q0.4 -4.4 0 0 Z" fill={GREEN} stroke={INK} strokeWidth="0.9" transform={`translate(${x} ${y}) rotate(${a - 40})`} />)}
              </g>
            ))}
            <circle cx="0.9" cy="0.8" r="7.4" fill={YELLOW_D} stroke={INK} strokeWidth="1.6" /><circle r="7.2" fill={YELLOW} stroke={INK} strokeWidth="1.5" /><circle r="5.2" fill="none" stroke={YELLOW_D} strokeWidth="0.9" /><path d="M-4.4 -3 Q-3 -5 -0.8 -5.2" fill="none" stroke={YELLOW_L} strokeWidth="1.3" /><path d="M-2.6 2.6 V-1 H2.6 V2.6 M-3.6 -1.4 L0 -3.6 L3.6 -1.4 Z M-3.6 2.8 H3.6" fill="none" stroke={INK} strokeWidth="1" />
          </g>
        )}
        <g transform={`translate(${f(mastX)} ${f(mastY)})`}>
          {/* the mast goes up when the roof lies in its place: before, it would reach over the picture */}
          {mast > 0.02 && <><path d={`M0 0 V${f(-34 * mast)}`} stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d={`M-0.4 0 V${f(-34 * mast)}`} stroke={STONE_L} strokeWidth="1.7" /></>}<path d="M-5 2 L-3 -4 H3 L5 2 Z" fill={STONE} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          {flag > 0.004 && <g transform={`translate(1.6 -32) scale(${f(soft(flag, 0, 0.3))})`}><Flag t={t} out={flag} /></g>}
          {mast > 0.02 && <circle cy={f(-2 - 34 * mast)} r="2.8" fill={YELLOW} stroke={INK} strokeWidth="1.6" />}
        </g>
      </g></g>
    </>
  );
};
