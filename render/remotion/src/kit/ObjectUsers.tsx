import React from "react";
import { soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createTurn, ring, roundRect } from "./paperShapes";
import { Disc, Mark, Patch, Slab, Tube } from "./SolidParts";
import { type Space, growFrom } from "./solidShapes";

/**
 * Users (team, colleagues, employers): three staff cards run out on their lanyards from a coat rail, swing, turn a little and
 * come to rest one after another. Each belongs to another job; its lines write themselves and it gets its tick.
 */
const [WOOD, WOOD_D, WOOD_L] = ["#C98F55", "#8F5C2C", "#EBC08D"];
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#7C8594", "#F4F6FA"];
const MINT = "#8EDBAF";
const f = (n: number) => n.toFixed(2);
const RAIL = 14;

type Colours = { fill: string; dark: string; light: string };
/** A flat ribbon between two points: woven edge lines and small marks along it. */
const Ribbon: React.FC<Colours & { from: Dot; to: Dot; wide: number }> = ({ from, to, wide, fill, dark, light }) => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const turn = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  return (
    <g transform={`translate(${f(from[0])} ${f(from[1])}) rotate(${f(turn)})`}>
      <path d={`M0 ${-wide / 2} H${f(long)} V${wide / 2} H0 Z`} fill={fill} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d={`M0 ${f(wide / 2 - 0.9)} H${f(long)}`} stroke={dark} strokeWidth="1.6" /><path d={`M4 0 H${f(long - 3)}`} stroke={light} strokeWidth="1.5" strokeDasharray="4 5" />
    </g>
  );
};

/** Signs of the three jobs, drawn on the coloured field round (0, 26). */
const Sign = ({ on: card, kind }: { on: Space; kind: number }) => {
  /** A little smaller than drawn, so that the field keeps an edge of colour round the sign. */
  const on: Space = (x, y, z = 0) => card(x * 0.82, 26.3 + (y - 26) * 0.82, z);
  const mark = (dots: Dot[], width = 3.6, stroke = PAPER, isClosed = false, fill = "none") => <><Mark on={on} z={0.6} dots={dots} stroke={INK} width={width + 2.6} isClosed={isClosed} /><Mark on={on} z={0.6} dots={dots} stroke={stroke} width={width} isClosed={isClosed} fill={fill} /></>;
  if (kind === 0) return <>{mark([[-7, 19], [-14, 26], [-7, 33]])}{mark([[7, 19], [14, 26], [7, 33]])}{mark([[2.6, 17], [-2.6, 35]], 3)}</>;
  if (kind === 1) return <><Mark on={on} z={0.6} dots={[[-4, 14.4], [4, 14.4], [4, 22], [11.6, 22], [11.6, 30], [4, 30], [4, 37.6], [-4, 37.6], [-4, 30], [-11.6, 30], [-11.6, 22], [-4, 22]]} isClosed fill={PAPER} stroke={INK} width={2.2} /><Mark on={on} z={0.6} dots={[[2.4, 23.6], [10, 23.6], [10, 28.4], [2.4, 28.4], [2.4, 36], [0.4, 36]]} stroke={PAPER_D} width={1.4} /></>;
  const jaw: Dot[] = [[-12, 37], [-14.4, 34.4], [1.4, 18.8], [0.4, 14.6], [3.6, 11.6], [8.4, 11], [5.6, 14.8], [6.4, 18.4], [10, 19.2], [13.6, 16.4], [13, 21.2], [10, 24.4], [5.4, 23.6], [-9.6, 39.2]];
  return <><Mark on={on} z={0.6} dots={jaw} isClosed fill={PAPER} stroke={INK} width={2.2} /><Mark on={on} z={0.6} dots={[[-10.4, 34.8], [4, 20.6]]} stroke={PAPER_D} width={1.5} /><Disc on={on} z={0.6} cx={-11} cy={36} r={1.1} fill={INK} /></>;
};

const CARDS: (Colours & { x: number; hang: number; size: number; at: number; kind: number })[] = [
  { x: 40, hang: 78, size: 0.98, at: 6, kind: 0, fill: BLUE, dark: BLUE_D, light: BLUE_L },
  { x: 160, hang: 78, size: 0.98, at: 11, kind: 1, fill: YELLOW, dark: YELLOW_D, light: YELLOW_L },
  { x: 100, hang: 92, size: 1.12, at: 1, kind: 2, fill: GREEN, dark: GREEN_D, light: MINT },
];
const HOLDER = roundRect(-31, -9, 31, 80, 6, 6);
const BARS = [0, 3.4, 5.4, 9, 12.2, 14, 17.6, 19.4];

export const UsersObject: Draw = ({ t }) => (
  <>
    {/* rail on the wall with three turned pegs */}
    <path d="M7 6 H193 V22 H7 Z" fill={WOOD} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" /><path d="M9.4 17.4 H190.6 V20 H9.4 Z" fill={WOOD_D} /><path d="M11 9.4 H120 M128 9.4 H140" stroke={WOOD_L} strokeWidth="1.8" strokeLinecap="round" /><path d="M20 13.6 H62 M118 14.4 H150" stroke={WOOD_D} strokeWidth="1" strokeLinecap="round" />
    {[14, 70, 130, 186].map((x) => <g key={x}><circle cx={x} cy="14" r="2.6" fill={STEEL} stroke={INK} strokeWidth="1.3" /><path d={`M${x - 1.4} 13 L${x + 1.4} 15`} stroke={INK} strokeWidth="1" /></g>)}
    {CARDS.map(({ x, hang: end, size, at, kind, ...colours }) => {
      const p = soft(t, at, at + 30);
      const hang = end - (1 - p) * 40;
      const calming = 1 - soft(t, at + 8, at + 64);
      const swing = calming * (kind === 1 ? -8 : kind === 0 ? 5 : 8) * soft(t, at, at + 12) + Math.sin(t / 28 + kind * 2) * 1.6;
      const on = createTurn({ at: [x, hang], yaw: -8 + Math.sin(t / 33 + kind * 2.1) * 9 + calming * 16, roll: -swing * 0.35, pitch: 4, far: 380 });
      const card: Space = (u, v, z = 0) => on(u * size, v * size, z * size);
      const tick = soft(t, 44 + kind * 9, 62 + kind * 9);
      const drawn = soft(t, 52 + kind * 9, 70 + kind * 9);
      const write = (row: number) => soft(t, at + 16 + row * 5, at + 32 + row * 5);
      const seal: Dot = [kind === 0 ? -20 : 20, 67];
      const ends: Dot[] = [[-5.4, 0.6], [-1.4, 4.8], [6.4, -4.4]].map(([u, v]) => [seal[0] + u, seal[1] + v]);
      const stop: Dot[] = drawn < 0.4 ? [ends[0], [ends[0][0] + (ends[1][0] - ends[0][0]) * (drawn / 0.4), ends[0][1] + (ends[1][1] - ends[0][1]) * (drawn / 0.4)]] : [ends[0], ends[1], [ends[1][0] + (ends[2][0] - ends[1][0]) * ((drawn - 0.4) / 0.6), ends[1][1] + (ends[2][1] - ends[1][1]) * ((drawn - 0.4) / 0.6)]];
      const ring0 = hang - 20 * size;
      return (
        <g key={kind} transform={`rotate(${f(swing)} ${x} ${RAIL})`}>
          <g {...growFrom(soft(t, at, at + 14), x, RAIL)}>
            {/* lanyard: two halves of the ribbon run together into a metal sleeve */}
            <Ribbon from={[x - 7, RAIL + 1]} to={[x - 1, ring0]} wide={6.4} {...colours} dark={colours.dark} fill={colours.dark} light={colours.fill} />
            <Ribbon from={[x + 7, RAIL + 1]} to={[x + 1, ring0]} wide={6.4} {...colours} />
            <path d={`M${x - 5} ${f(ring0 - 3)} H${x + 5} V${f(ring0 + 4)} H${x - 5} Z`} fill={STEEL} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" /><path d={`M${x - 3} ${f(ring0 - 0.6)} H${x + 1}`} stroke={STEEL_L} strokeWidth="1.3" strokeLinecap="round" />
            {/* swivel hook through the slot of the holder */}
            <Tube dots={[[x, ring0 + 4], [x, ring0 + 7]]} fill={STEEL_D} width={2.2} line={1.4} />
            <Slab on={card} dots={HOLDER} back={-4.5} front={0} fill="#C9D6EA" dark="#8FA1BE" light={PAPER} face="#E4ECF8" line={3}>
              {/* the card inside its clear holder */}
              <Patch on={card} box={[-27, -1, 27, 76]} round={3.4} fill={PAPER} stroke={INK} width={1.8} /><Mark on={card} dots={[[22, 9], [26, 9], [26, 73], [24, 75], [22, 75]]} isClosed fill={PAPER_D} />
              <Mark on={card} dots={[[-26.2, 9], [-26.2, 2], [-24, -0.2], [24, -0.2], [26.2, 2], [26.2, 9]]} isClosed fill={colours.fill} /><Mark on={card} dots={[[-27, 9], [27, 9]]} stroke={INK} width={1.4} /><Mark on={card} dots={[[-21, 4.4], [2, 4.4]]} stroke={PAPER} width={2.2} /><Disc on={card} cx={20} cy={4.4} r={1.9} fill={PAPER} />
              <Patch on={card} box={[-19, 12.6, 19, 40]} round={4} fill={colours.fill} stroke={INK} width={2.2} /><Mark on={card} dots={[[13, 14], [17, 16], [17.8, 36], [15, 39], [8, 39]]} isClosed fill={colours.dark} /><Mark on={card} dots={[[-16, 20], [-15, 16], [-6, 15.4]]} stroke={colours.light} width={1.8} />
              <Sign on={card} kind={kind} />
              <Mark on={card} dots={[[-19, 47.4], [-19 + 33 * write(0), 47.4]]} stroke={INK} width={write(0) > 0.02 ? 4 : 0} /><Mark on={card} dots={[[-19, 54.4], [-19 + 23 * write(1), 54.4]]} stroke={GREY} width={write(1) > 0.02 ? 3 : 0} />
              {BARS.map((b, i) => { const u = (kind === 0 ? -2 : -19) + b; return <Mark key={b} on={card} dots={[[u, 61], [u, 71]]} stroke={INK} width={i % 3 ? 1.1 : 2.1} />; })}
              {/* slot, light on the plastic */}
              <Patch on={card} box={[-8, -6.4, 8, -2.8]} round={1.7} fill="#F2EDE9" stroke={INK} width={1.6} /><Mark on={card} dots={[[-30, 50], [-30, 6], [-18, -8], [-6, -8]]} isClosed fill={PAPER} opacity={0.3} />
            </Slab>
            <Tube dots={[on(0, -8.6 * size - 4), on(1.6, -5 * size, 3), on(0.4, -3.4 * size, 3), on(-1.8, -5.4 * size, 3), on(-0.6, -8 * size - 2, 1)]} fill={STEEL} width={1.7} line={1.2} />
            {tick > 0.01 && (
              <>
                <Mark on={card} z={1} dots={ring(seal[0] + 0.8, seal[1] + 1, 12 * tick, 32)} isClosed fill={GREEN_D} stroke={INK} width={2.4} /><Disc on={card} z={3} cx={seal[0]} cy={seal[1]} r={11.6 * tick} fill={GREEN} stroke={INK} width={2} /><Mark on={card} z={3} dots={ring(seal[0], seal[1], 9 * tick, 32).slice(17, 26)} stroke={MINT} width={1.5} />
                {drawn > 0.02 && <><Mark on={card} z={3} dots={stop} stroke={INK} width={6} /><Mark on={card} z={3} dots={stop} stroke={PAPER} width={3.4} /></>}
              </>
            )}
          </g>
        </g>
      );
    })}
    {/* pegs in front of the ribbons */}
    {CARDS.map(({ x }) => <g key={x}><circle cx={x + 0.8} cy={RAIL + 1} r="6.2" fill={WOOD_D} stroke={INK} strokeWidth="2.4" /><circle cx={x} cy={RAIL} r="5.4" fill={WOOD} stroke={INK} strokeWidth="1.5" /><path d={`M${x - 3} ${RAIL - 1.4} Q${x - 2} ${RAIL - 3.6} ${x + 0.6} ${RAIL - 3.6}`} fill="none" stroke={WOOD_L} strokeWidth="1.5" strokeLinecap="round" /></g>)}
  </>
);
