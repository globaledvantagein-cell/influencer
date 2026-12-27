import React from "react";
import { blend, lamp, soft } from "./calm";
import { PlateBase, RoundTree, frontWall, rect, sideWall, tonesOf, type Wall } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createView } from "./paperShapes";
import { Block, Line } from "./SolidParts";
import { growFrom, growUp } from "./solidShapes";

/**
 * Office block: a tower of pale stone and a lower glass wing beside it. Windows light up floor by floor, blinds hang at
 * different heights, the flag on the roof waves, the glass doors slide open under a yellow awning, the fan of the cooling
 * unit turns. Roof with railing, unit and aerial; three trees and a bench stand outside.
 */
const [STONE, STONE_D, STONE_L] = ["#F4EFE4", "#C9C0AE", "#FFFDF6"];
const JOINT = "#D9D1C0";
const GLASS_D = "#3E6FC4";
const [STEEL, STEEL_D, STEEL_L] = ["#B9C3D2", "#76839A", "#E6EBF3"];
const LIT = "#FFD970";
const f = (n: number) => n.toFixed(2);
const stone = tonesOf(STONE, STONE_D, STONE_L);
const steel = tonesOf(STEEL, STEEL_D, STEEL_L);
const wood = tonesOf("#A8693A", "#7A4726", "#D9A071");
const at = createView({ tilt: 17, far: 800, at: [92, 165], turn: 25, zoom: 1.04 });

const TOWER = { x0: -56, x1: 12, y0: -8, y1: 40, foot: 26, floor: 18.4, floors: 4 };
const TOP = TOWER.foot + TOWER.floor * TOWER.floors + 4;
const WING = { x1: 60, y0: 2, y1: 36, high: 58 };
const BLINDS = [0.3, 0.75, 0.2, 0.5, 0, 0.6, 0.25, 0.85, 0.4, 0, 0.7, 0.3, 0.5, 0.15, 0.35, 0.6]; // how far each blind is let down

/** A deep-set window: reveal, two panes, a blind let down a little way, a sill that sticks out. */
const Window: React.FC<{ on: Wall; u: number; z: number; glow: number; blind: number; isDark?: boolean }> = ({ on, u, z, glow, blind, isDark }) => {
  const [wide, high] = [11.6, 11];
  const drop = blind * high;
  return (
    <>
      <Line dots={rect(on, u - 0.8, z - 0.6, u + wide + 0.8, z + high + 0.8)} fill={isDark ? "#A39A87" : "#D3CAB7"} stroke={INK} width={1.2} />
      <Line dots={rect(on, u, z, u + wide, z + high)} fill={blend(glow, isDark ? "#3F66AE" : "#5E8ADA", LIT)} stroke={INK} width={0.8} />
      <Line dots={[on(u + 1, z + 0.6), on(u + 3.8, z + high - 0.6), on(u + 5.2, z + high - 0.6), on(u + 2.6, z + 0.6)]} fill={PAPER} opacity={0.4} />
      {blind > 0 && <><Line dots={rect(on, u + 0.4, z + high - drop, u + wide - 0.4, z + high - 0.4)} fill={isDark ? "#D8DEE8" : PAPER} />{Array.from({ length: Math.floor(drop / 1.7) }, (_, i) => z + high - 1.6 - i * 1.7).map((v) => <Line key={v} dots={[on(u + 0.6, v), on(u + wide - 0.6, v)]} isOpen stroke="#AEB8C8" width={0.6} />)}<Line dots={[on(u + 0.4, z + high - drop), on(u + wide - 0.4, z + high - drop)]} isOpen stroke={INK} width={0.8} /></>}
      <Line dots={[on(u + wide / 2, z), on(u + wide / 2, z + high)]} isOpen stroke={INK} width={1.1} cap="butt" />
      <Line dots={[on(u - 1.6, z - 1.2), on(u + wide + 1.6, z - 1.2)]} isOpen stroke={INK} width={2.7} cap="butt" /><Line dots={[on(u - 1.2, z - 1.2), on(u + wide + 1.2, z - 1.2)]} isOpen stroke={isDark ? "#E2DAC9" : STONE_L} width={1.1} cap="butt" />
    </>
  );
};
/** The foot of big stones and the lines between the floors on one wall. */
const Courses: React.FC<{ on: Wall; u0: number; u1: number; isDark?: boolean }> = ({ on, u0, u1, isDark }) => {
  const { foot, floor } = TOWER;
  const joint = isDark ? "#968C76" : "#C4BAA4";
  const uprights = [0, 1, 2, 3].flatMap((r) => Array.from({ length: Math.floor((u1 - u0) / 11) }, (_, i) => [u0 + 5 + i * 11 + (r % 2) * 5.4, r * 5.6 + 0.6])).filter(([u]) => u < u1 - 2);
  return (
    <>
      <Line dots={rect(on, u0 + 0.8, 0.8, u1 - 0.8, foot - 3)} fill={isDark ? "#B3A992" : "#E3DAC6"} />
      {[5.6, 11.2, 16.8].map((z) => <Line key={z} dots={[on(u0 + 1, z), on(u1 - 1, z)]} isOpen stroke={joint} width={1} />)}{uprights.map(([u, z]) => <Line key={`${u}-${z}`} dots={[on(u, z), on(u, z + 5)]} isOpen stroke={joint} width={0.8} />)}
      <Line dots={[on(u0, foot - 2), on(u1, foot - 2)]} isOpen stroke={INK} width={3.4} cap="butt" /><Line dots={[on(u0 + 0.6, foot - 2), on(u1 - 0.6, foot - 2)]} isOpen stroke={isDark ? "#E2DAC9" : STONE_L} width={1.6} cap="butt" />
      {[1, 2, 3].map((r) => <Line key={r} dots={[on(u0 + 1, foot + r * floor - 1.4), on(u1 - 1, foot + r * floor - 1.4)]} isOpen stroke={isDark ? "#A89E8A" : JOINT} width={1.2} />)}
    </>
  );
};
const Tower = ({ t }: { t: number }) => {
  const { x0, x1, y0, y1, foot, floor, floors } = TOWER;
  const [front, right] = [frontWall(at, y0), sideWall(at, x1)];
  const lit = (r: number, c: number) => soft(t, 16 + r * 7 + c * 2.4, 34 + r * 7 + c * 2.4) * ((r * 5 + c * 3) % 7 === 4 ? 0.12 : 1);
  return (
    <>
      <Block on={at} at={[x0, y0, 0]} size={[x1 - x0, y1 - y0, TOP]} tones={stone} line={4.4} inner={1.5} />
      <Courses on={front} u0={x0} u1={x1} /><Courses on={right} u0={y0} u1={y1} isDark />
      {Array.from({ length: floors }, (_, r) => [0, 1, 2].map((c) => <Window key={`s${r}${c}`} on={right} u={y0 + 3.2 + c * 15} z={foot + 4 + r * floor} glow={lit(r, c + 4) * 0.85} blind={BLINDS[(r * 3 + c + 5) % 16]} isDark />))}
      {Array.from({ length: floors }, (_, r) => [0, 1, 2, 3].map((c) => <Window key={`f${r}${c}`} on={front} u={x0 + 4 + c * 16.2} z={foot + 4 + r * floor} glow={lit(r, c)} blind={BLINDS[r * 4 + c]} />))}
      {/* cornice in two steps */}
      <Block on={at} at={[x0 - 1.6, y0 - 1.6, TOP - 3]} size={[x1 - x0 + 3.2, y1 - y0 + 3.2, 3]} tones={stone} line={2.4} inner={0.9} />
      <Block on={at} at={[x0 - 3.4, y0 - 3.4, TOP]} size={[x1 - x0 + 6.8, y1 - y0 + 6.8, 4]} tones={tonesOf("#6B7690", "#4C5672", "#9AA5B8")} line={3.4} inner={1.2} />
      <Line dots={[at(x0 - 0.6, y0 - 0.6, TOP + 4), at(x1 + 0.6, y0 - 0.6, TOP + 4), at(x1 + 0.6, y1 + 0.6, TOP + 4), at(x0 - 0.6, y1 + 0.6, TOP + 4)]} fill="#7F8AA2" stroke={INK} width={1} />
    </>
  );
};
/** The railing along the front (`isSide` false) or the right edge of the roof. */
const Railing = ({ isSide }: { isSide?: boolean }) => {
  const { x0, x1, y0, y1 } = TOWER;
  const count = isSide ? 5 : 7;
  const spot = (i: number, high: number) => (isSide ? at(x1 + 1.6, y0 - 1.6 + ((y1 - y0 + 3) * i) / count, TOP + 4 + high) : at(x0 - 1.6 + ((x1 - x0 + 3.2) * i) / count, y0 - 1.6, TOP + 4 + high));
  return (
    <>
      {Array.from({ length: count + 1 }, (_, i) => <Line key={i} dots={[spot(i, 0), spot(i, 7.4)]} isOpen stroke={INK} width={1.3} />)}
      <Line dots={[spot(0, 4), spot(count, 4)]} isOpen stroke={INK} width={1} /><Line dots={[spot(0, 7.4), spot(count, 7.4)]} isOpen stroke={INK} width={1.8} />
    </>
  );
};
const Roof = ({ t }: { t: number }) => {
  const { x0, x1, y0, y1 } = TOWER;
  const z = TOP + 4;
  const mast = at(x0 + 10, y0 + 16, z);
  const cloth = (from: number): Dot[] => Array.from({ length: 11 }, (_, k): Dot => { const p = k / 10; return [mast[0] + 1.4 + p * 25, mast[1] - 31 + from + Math.sin(t / 13 - p * 4.6) * 2.4 * p + p * 1.4]; });
  const fan = at(x1 - 17, y0 + 22, z + 13);
  const aerial = at(x1 - 5, y1 - 6, z);
  return (
    <>
      <g transform={`translate(${f(aerial[0])} ${f(aerial[1])})`} strokeLinecap="round"><path d="M0 0 V-22 M-6 -19 H6 M-4.4 -14.6 H4.4 M-2.8 -10.4 H2.8" stroke={INK} strokeWidth="2.4" /><circle cy="-23" r="1.7" fill={blend(lamp(t, 62), RED_D, "#FF5A60")} stroke={INK} strokeWidth="1" /></g>
      <Line dots={[mast, [mast[0], mast[1] - 34]]} isOpen stroke={INK} width={4.6} /><Line dots={[mast, [mast[0], mast[1] - 33.6]]} isOpen stroke={STEEL_L} width={1.6} /><circle cx={f(mast[0])} cy={f(mast[1] - 35)} r="2.4" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
      <Line dots={[...cloth(0), ...cloth(14).reverse()]} fill={BLUE} stroke={INK} width={2.8} /><Line dots={[...cloth(9.6), ...cloth(12.8).reverse()]} fill={BLUE_D} /><Line dots={cloth(2.8).slice(1, 7)} isOpen stroke={BLUE_L} width={1.4} />
      {/* cooling unit with its fan */}
      <Block on={at} at={[x1 - 30, y0 + 14, z]} size={[26, 17, 13]} tones={steel} line={2.8} inner={1} />
      {[2.6, 5.4, 8.2, 11].map((v) => <Line key={v} dots={[at(x1 - 28, y0 + 14, z + v), at(x1 - 6, y0 + 14, z + v)]} isOpen stroke={STEEL_D} width={1.1} />)}
      <g transform={`translate(${f(fan[0])} ${f(fan[1])}) scale(1 0.36)`}><circle r="8.6" fill="#4C5672" stroke={INK} strokeWidth="1.8" />{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 0 L2.6 -7.4 A7.6 7.6 0 0 1 6.8 -3.4 Z" fill={STEEL_L} transform={`rotate(${f(a + t * 4)})`} />)}<circle r="2" fill={YELLOW} stroke={INK} strokeWidth="1" /></g>
      <Railing isSide /><Railing />
    </>
  );
};
/** The glass wing: panes from edge to edge, a light that wanders over them, a planted roof. */
const Wing = ({ t }: { t: number }) => {
  const [x0, { x1, y0, y1, high }] = [TOWER.x1, WING];
  const [front, right] = [frontWall(at, y0), sideWall(at, x1)];
  const pane = (on: Wall, u: number, z: number, wide: number, k: number, isDark: boolean) => {
    const glow = soft(t, 24 + k * 2.6, 42 + k * 2.6) * (k % 5 === 2 ? 0.1 : 0.95);
    return <React.Fragment key={k}><Line dots={rect(on, u, z, u + wide, z + 11.4)} fill={blend(glow * (isDark ? 0.85 : 1), isDark ? GLASS_D : "#8DB5F0", LIT)} stroke={INK} width={1} /><Line dots={[on(u + 1.6, z + 2), on(u + wide * 0.62, z + 9.6)]} isOpen stroke={PAPER} width={1.3} opacity={0.65} /></React.Fragment>;
  };
  const span = x1 - x0 - 8;
  const go = -14 + ((t * 0.42) % 130);
  return (
    <>
      <Block on={at} at={[x0, y0, 0]} size={[x1 - x0, y1 - y0, high]} tones={tonesOf(BLUE, BLUE_D, BLUE_L)} line={4} inner={1.4} />
      {[0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].map((c) => pane(front, x0 + 2.2 + c * 11.4, 4 + r * 13.2, 9.8, r * 4 + c, false)))}
      {[0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c) => pane(right, y0 + 1.8 + c * 10.6, 4 + r * 13.2, 9.2, r * 3 + c + 7, true)))}
      {go > 0 && go < span && <Line dots={[front(x0 + go, 3), front(x0 + go + 6, 3), front(Math.min(x1 - 1, x0 + go + 12), high - 2), front(Math.min(x1 - 1, x0 + go + 6), high - 2)]} fill={PAPER} opacity={0.28 * Math.sin((Math.PI * go) / span)} />}
      <Block on={at} at={[x0, y0 - 2, high]} size={[x1 - x0 + 2, y1 - y0 + 4, 4]} tones={tonesOf("#6B7690", "#4C5672", "#9AA5B8")} line={3} inner={1} />
      <Line dots={[at(x0 + 1, y0, high + 4), at(x1, y0, high + 4), at(x1, y1, high + 4), at(x0 + 1, y1, high + 4)]} fill="#8FD0A0" stroke={INK} width={0.9} />{[[26, 28], [40, 24], [18, 20], [30, 10], [8, 8]].map(([u, v]) => { const [a, b] = at(x0 + u, y0 + v, high + 4); return <path key={u} d={`M${f(a - 3.6)} ${f(b)} q0 -4.6 3.6 -4.8 q3.8 0.2 3.8 4.8 Z`} fill={GREEN} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />; })}
    </>
  );
};
/** The entrance in the foot of the tower: lit hall, two panes that slide apart, awning, steps. */
const Entrance = ({ t }: { t: number }) => {
  const y = TOWER.y0;
  const mid = (TOWER.x0 + TOWER.x1) / 2;
  const front = frontWall(at, y);
  const open = soft(t, 40, 62) * (1 - 0.6 * lamp(Math.max(0, t - 62), 230));
  const light = soft(t, 12, 32);
  const [half, high, z0] = [13, 17, 2.6];
  const hem = Array.from({ length: 31 }, (_, i): [number, number] => [mid - 19 + (i / 30) * 38, -1.8 * Math.abs(Math.sin((i / 30) * 6 * Math.PI))]);
  const top = (i: number) => at(mid - 17 + (i / 30) * 34, y, 28);
  return (
    <>
      <Line dots={rect(front, mid - half - 1.8, 0, mid + half + 1.8, high + 4)} fill="#4C5672" stroke={INK} width={2} />
      <Line dots={rect(front, mid - half, z0, mid + half, high + z0)} fill={blend(light, "#2B3350", YELLOW_L)} stroke={INK} width={1.1} />
      {/* hall: counter and lamp */}
      <Line dots={rect(front, mid - 5, z0, mid + 5, z0 + 6)} fill="#A65E33" stroke={INK} width={1} /><Line dots={[front(mid - 5.6, z0 + 6.2), front(mid + 5.6, z0 + 6.2)]} isOpen stroke={INK} width={1.7} /><Line dots={[front(mid, high + z0), front(mid, high + z0 - 3)]} isOpen stroke={INK} width={1} /><Line dots={[front(mid - 1.2, high + z0 - 2.4), front(mid + 1.2, high + z0 - 2.4), front(mid + 2.6, high + z0 - 4.6), front(mid - 2.6, high + z0 - 4.6)]} fill={YELLOW} stroke={INK} width={0.8} />
      {[-1, 1].map((s) => {
        /* each pane slides behind the wall at its side; only what is left in the opening is drawn */
        const inner = mid + s * open * 10.6;
        const outer = mid + s * half;
        const [a, b] = s < 0 ? [outer, inner] : [inner, outer];
        return <React.Fragment key={s}><Line dots={rect(front, a, z0, b, high + z0)} fill={BLUE_L} opacity={0.82} /><Line dots={rect(front, a, z0, b, high + z0)} stroke={INK} width={1.6} />{b - a > 6 && <Line dots={[front(a + 2, z0 + 3), front(a + 6, z0 + 13)]} isOpen stroke={PAPER} width={1.4} />}<Line dots={[front(inner + s * 1.4, z0 + 6), front(inner + s * 1.4, z0 + 11)]} isOpen stroke={INK} width={1.4} /></React.Fragment>;
      })}
      <Block on={at} at={[mid - 20, y - 10, 0]} size={[40, 10, 1.4]} tones={steel} line={2} inner={0.8} /><Block on={at} at={[mid - 17, y - 5, 1.4]} size={[34, 5, 1.4]} tones={steel} line={2} inner={0.8} />
      {/* awning: striped cloth, falling forward, scalloped hem */}
      <Line dots={[at(mid + 17, y, 28), at(mid + 19, y - 11, 21), at(mid + 19, y, 21)]} fill={YELLOW_D} stroke={INK} width={2} />
      <Line dots={[top(0), top(30), ...[...hem].reverse().map(([u, v]) => at(u, y - 11, 20.4 + v))]} fill={YELLOW} stroke={INK} width={3} />
      {[0, 2, 4].map((i) => <Line key={i} dots={[top(i * 5), top(i * 5 + 5), ...hem.slice(i * 5, i * 5 + 6).reverse().map(([u, v]) => at(u, y - 11, 20.6 + v))]} fill={PAPER} stroke={INK} width={0.8} />)}
      <Line dots={[top(0), top(30)]} isOpen stroke={INK} width={2.4} />
    </>
  );
};

export const BuildingObject: Draw = ({ t }) => {
  const [tower, wing, roof] = [soft(t, 0, 22), soft(t, 8, 28), soft(t, 22, 38)];
  const { x0, x1, y0, y1 } = TOWER;
  const top = at((x0 + x1) / 2, (y0 + y1) / 2, TOP + 4);
  return (
    <>
      <PlateBase on={at} box={[-72, -44, 72, 52]} top="#D8DCE4" front="#AEB6C4" right="#7F899A" high={5}>
        {Array.from({ length: 9 }, (_, i) => -64 + i * 16).map((x) => <Line key={x} dots={[at(x, -43), at(x, 51)]} isOpen stroke="#BFC6D2" width={1} />)}{[-34, -24, -14, 10, 30].map((y) => <Line key={y} dots={[at(-71, y), at(71, y)]} isOpen stroke="#BFC6D2" width={1} />)}
        <Line dots={[at(20, -28), at(68, -28), at(68, -12), at(20, -12)]} fill="#8FD0A0" stroke={INK} width={1.2} />
      </PlateBase>
      <Line dots={[at(-58, -9), at(62, -1), at(70, 40), at(20, 46)]} fill={INK} opacity={0.14} />
      <g {...growUp(wing, at(20, WING.y0)[1])}><Wing t={t} /></g>
      <g {...growUp(tower, at(x0, y0)[1])}><Tower t={t} /><Entrance t={t} /></g>
      {roof > 0.01 && <g {...growUp(roof, top[1] + 6)}><Roof t={t} /></g>}
      {[[-62, -24, 1.16], [30, -20, 1.06], [56, -20, 1.3]].map(([x, y, size], i) => <g key={x} {...growFrom(soft(t, 14 + i * 4, 30 + i * 4), ...at(x, y))}><RoundTree at={at(x, y)} t={t} size={size} tones={[GREEN, GREEN_D, "#7ED6A3"]} /></g>)}
      {/* bench on the pavement */}
      <g {...growFrom(soft(t, 24, 38), ...at(40, -36))}>
        {[30, 49].map((x) => <Block key={x} on={at} at={[x, -38, 0]} size={[2, 6, 5]} tones={steel} line={1.8} inner={0.6} />)}<Block on={at} at={[27, -31.6, 8]} size={[27, 1.4, 6]} tones={wood} line={2} inner={0.7} /><Block on={at} at={[27, -39, 5]} size={[27, 8, 1.8]} tones={wood} line={2.2} inner={0.8} />
      </g>
    </>
  );
};
