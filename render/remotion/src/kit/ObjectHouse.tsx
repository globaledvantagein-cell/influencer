import React from "react";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { blend, loop, puff, soft } from "./calm";
import { Shape } from "./PaperParts";
import { type Dot, type Place, cutTo, linePath } from "./paperShapes";

/**
 * House: lights come on window by window, the door swings open into a lit hall, smoke drifts from the chimney, the bushes
 * stir. A small gabled house: blue tiles in staggered rows, barge boards that meet at the ridge, brick chimney with a
 * lead collar and a cap, plastered walls on a stone foot, windows with frames, shutters and flower boxes.
 */
const line = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const plain: Place = (u, v) => [u, v];
const WALL = "#FBF6EA";
const WALL_D = "#E4DAC4";
const GABLE: Dot[] = [[100, 37], [173, 103], [27, 103]];
const RIDGE = 37;
/** Tiles: rows of round-ended slates, every second row half a tile further, cut to the gable. */
const TILES = Array.from({ length: 5 }, (_, r) => {
  const y = 48 + r * 10.4;
  const half = ((y - RIDGE) / 66) * 73;
  const from = Math.ceil((-half + 3 - (r % 2) * 6) / 12);
  const to = Math.floor((half - 3 - (r % 2) * 6) / 12);
  return Array.from({ length: Math.max(0, to - from) }, (_, k) => { const x = 100 + (from + k) * 12 + (r % 2) * 6; return `M${x.toFixed(1)} ${y} q0.6 5.6 6 5.6 t6 -5.6`; }).join(" ");
}).join(" ");
const LEAVES: [number, number][] = [[-11, 3], [-3, -5], [6, -3], [12, 4], [2, 4]];

const Window: React.FC<{ x: number; lit: number; stir: number }> = ({ x, lit, stir }) => (
  <g {...line}>
    {/* shutters, folded back against the wall */}
    {[-1, 1].map((side) => (
      <g key={side}>
        <rect x={side < 0 ? x - 7.4 : x + 24} y="114" width="7.4" height="30" rx="0.8" fill={BLUE} strokeWidth="2.2" />
        <path d={`M${side < 0 ? x - 5.6 : x + 25.8} 119 h3.8 m-3.8 4 h3.8 m-3.8 4 h3.8 m-3.8 4 h3.8 m-3.8 4 h3.8 m-3.8 4 h3.8`} stroke={BLUE_D} strokeWidth="1.4" />
      </g>
    ))}
    <rect x={x} y="113" width="24" height="32" rx="1.4" fill={PAPER} strokeWidth="3.4" />
    <rect x={x + 3.4} y="116.4" width="17.2" height="25" fill={blend(lit, SKY, YELLOW)} strokeWidth="1.6" />
    <path d={`M${x + 4.4} 140 L${x + 13} 117.4 H${x + 18} L${x + 9.4} 140 Z`} fill={blend(lit, PAPER, YELLOW_L)} stroke="none" opacity="0.9" />
    {/* curtains seen against the light */}
    <path d={`M${x + 4.2} 117.2 H${x + 9} Q${x + 7.6} 124 ${x + 4.2} 127 Z M${x + 19.8} 117.2 H${x + 15} Q${x + 16.4} 124 ${x + 19.8} 127 Z`} fill={PAPER} stroke={GREY} strokeWidth="0.9" />
    <path d={`M${x + 12} 116.4 V141.4 M${x + 3.4} 127.4 H${x + 20.6}`} strokeWidth="2.2" strokeLinecap="butt" />
    {/* flower box */}
    <g transform={`rotate(${stir.toFixed(3)} ${x + 12} 148)`}>
      <path d={`M${x - 1} 149 q-1 -5 3 -5.4 q3 -3 6 0 q4 -3 7 0 q4 -3 6 0 q5 0.6 4 5.4 Z`} fill={GREEN} strokeWidth="2" />
      {[2.4, 9, 15.4, 22].map((dx, i) => <circle key={dx} cx={x + dx} cy={i % 2 ? 142.6 : 144.4} r="2.7" fill={[RED, YELLOW, PAPER, RED][i]} strokeWidth="1.5" />)}
    </g>
    <rect x={x - 3.4} y="147.4" width="30.8" height="7.6" rx="1.4" fill="#B4743F" strokeWidth="2.6" /><path d={`M${x} 149.8 h18`} stroke="#E8B47E" strokeWidth="1.4" />
  </g>
);
const Bush: React.FC<{ x: number; side: 1 | -1; stir: number }> = ({ x, side, stir }) => (
  <g transform={`translate(${x} 181) scale(${side} 1) rotate(${stir.toFixed(3)})`} {...line}>
    <path d="M-20 1 Q-25 -10 -14 -14 Q-13 -25 -2 -23 Q7 -28 11 -18 Q23 -15 19 1 Z" fill={GREEN} strokeWidth="4.2" />
    <path d="M3 -1.4 Q13 -6 11.4 -15.6 Q20 -12 17 -1.4 Z" fill={GREEN_D} stroke="none" />
    {LEAVES.map(([u, v], i) => <path key={i} d={`M${u - 2.6} ${v - 9} q2.6 -3.4 5.2 0`} fill="none" stroke={i === 3 ? GREEN : "#7ED6A3"} strokeWidth="1.7" />)}
  </g>
);

export const HouseObject: Draw = ({ t }) => {
  const door = soft(t, 20, 48);
  const lit = (at: number) => soft(t, at, at + 16);
  const stir = Math.sin(t / 15) * 1.6;
  // the door leaf turns on its left edge: narrower, its free edge comes towards us
  const angle = door * 1.12;
  const [dx, near] = [29 * Math.cos(angle), 1 + 0.16 * Math.sin(angle)];
  const leaf = (u: number, v: number): Dot => { const k = 1 + (near - 1) * u; return [86 + dx * u, 150 + (v - 150) * k]; };
  const quad = (u0: number, v0: number, u1: number, v1: number) => linePath([leaf(u0, v0), leaf(u1, v0), leaf(u1, v1), leaf(u0, v1)]);
  return (
    <>
      {/* smoke: soft puffs that grow and thin out */}
      {[0, 1, 2, 3].map((i) => {
        const p = loop(t + 66, i * 20, 80);
        const there = puff(p, 0.3) * soft(t, 0, 20);
        return there > 0.004 && <circle key={i} cx={145 + Math.sin(p * 3 + 0.4) * 9 * p + p * 8} cy={31 - p * 27} r={3.4 + p * 5.6} fill={PAPER} stroke={GREY} strokeWidth="1.8" opacity={there} />;
      })}
      {/* chimney: bricks, cap, collar */}
      <g {...line}>
        <rect x="135" y="42" width="20" height="46" fill="#C9553B" strokeWidth="4.4" />
        <path d="M148.6 44.4 H152.8 V86 H148.6 Z" fill="#9C3A25" stroke="none" />
        <path d="M137 50 H153 M137 56 H153 M137 62 H153 M137 68 H153 M142 44 V50 M148 50 V56 M142 56 V62 M148 62 V68 M142 68 V74" stroke="#F0C9B4" strokeWidth="1.1" strokeLinecap="butt" />
        <rect x="131" y="36" width="28" height="7.4" rx="1.6" fill={GREY} strokeWidth="3.4" /><path d="M134 38.4 h14" stroke={PAPER} strokeWidth="1.4" />
      </g>
      {/* walls: front, shade under the eaves and on the right, stone foot */}
      <rect x="38" y="96" width="124" height="85" fill={WALL} {...line} strokeWidth="5" />
      <path d="M152 98 H159.6 V179 H152 Z" fill={WALL_D} /><path d="M40.6 100 H159.4 V108.6 H40.6 Z" fill={INK} opacity="0.13" />
      <path d="M40.6 166 H159.4 V179 H40.6 Z" fill="#C9C4B8" /><path d="M40.6 166 H159.4 M40.6 172.6 H84 M118 172.6 H159.4 M54 166 V172.6 M70 172.6 V179 M130 166 V172.6 M144 172.6 V179" stroke="#8F897B" strokeWidth="1.3" />
      {/* gable: tiles cut to it, shaded half, round window */}
      <path d={linePath(GABLE)} fill={BLUE} />
      <Shape on={plain} dots={[[100, 37], [175, 37], [175, 103], [100, 103]]} within={GABLE} fill={BLUE_D} />
      <path d={TILES} fill="none" stroke={BLUE_L} strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
      <Shape on={plain} dots={[[20, 98], [180, 98], [180, 103], [20, 103]]} within={GABLE} fill={INK} opacity={0.18} />
      <circle cx="100" cy="76" r="12.6" fill={PAPER} {...line} strokeWidth="3.6" />
      <circle cx="100" cy="76" r="9.2" fill={blend(lit(8), SKY, YELLOW)} {...line} strokeWidth="1.8" />
      <path d="M94 81 L101.6 67.6 H105 L97.4 83 Z" fill={blend(lit(8), PAPER, YELLOW_L)} /><path d="M100 67 V85 M91 76 H109" stroke={INK} strokeWidth="2" />
      {/* barge boards: one strip from eave to eave, mitred at the ridge */}
      <path d="M13 104 L100 25 L187 104 L178.6 113 L100 41.6 L21.4 113 Z" fill={BLUE_D} {...line} strokeWidth="4.8" />
      <path d="M17.6 104.2 L100 29.4 L182.4 104.2 L180.4 106.4 L100 33.6 L19.6 106.4 Z" fill={BLUE_L} /><path d="M100 26.6 V40" stroke={INK} strokeWidth="1.8" />
      <Window x={49} lit={lit(15)} stir={stir} /><Window x={128} lit={lit(24)} stir={-stir} />
      {/* door: frame, lit hall with a coat hook board, leaf */}
      <g {...line}>
        <rect x="83" y="116" width="35" height="64" rx="1.6" fill={PAPER} strokeWidth="3.6" />
        <rect x="86" y="119" width="29" height="60" fill={blend(door, "#4A2F2A", YELLOW_L)} strokeWidth="1.8" />
        <g opacity={door}><path d="M87 168 H114 V178 H87 Z" fill="#C98B52" stroke="none" /><path d="M87 168 H114 M104 131 h8 M106 131 v3 M110 131 v3" strokeWidth="1.5" /><path d="M105 168 v-9 h7 v9" fill={GREEN} strokeWidth="1.5" /><path d="M100.6 120 v4" strokeWidth="1.4" /><circle cx="100.6" cy="126" r="2.4" fill={YELLOW} strokeWidth="1.3" /></g>
        <path d={quad(0, 119, 1, 179)} fill={RED} strokeWidth="2.8" />
        <path d={quad(0.16, 125, 0.84, 141)} fill={blend(door, SKY, "#A9C4F5")} strokeWidth="1.6" /><path d={linePath([leaf(0.5, 125), leaf(0.5, 141)], true)} strokeWidth="1.5" />
        <path d={`${quad(0.16, 147, 0.45, 172)} ${quad(0.55, 147, 0.84, 172)}`} fill={RED_D} strokeWidth="1.3" />
        <circle cx={leaf(0.9, 152)[0]} cy={leaf(0.9, 152)[1]} r="2.3" fill={YELLOW} strokeWidth="1.5" />
        {/* step */}
        <rect x="79" y="178" width="43" height="5.4" rx="1.6" fill={GREY} strokeWidth="2.8" /><path d="M83 180 h22" stroke={PAPER} strokeWidth="1.3" />
      </g>
      {door > 0 && <path d={linePath(cutTo([[87, 184], [114, 184], [126, 190], [80, 190]], [[70, 184], [140, 184], [140, 189], [70, 189]]))} fill={YELLOW_D} opacity={0.25 * door} />}
      <Bush x={33} side={-1} stir={stir} /><Bush x={168} side={1} stir={-stir} />
      <path d="M8 184 H192" {...line} strokeWidth="5" />
    </>
  );
};
