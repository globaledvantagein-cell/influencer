import React from "react";
import { blend, lamp, loop, puff, roll, soft, toss } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createView, ring } from "./paperShapes";
import { Block, Line, Mark, Tube, Turned } from "./SolidParts";
import { type Ring, type Side, type Space, createProfile } from "./solidShapes";

/**
 * University: a classicist main building goes up from the middle outwards (steps, portico with its gable, then the two
 * wings, then the clock tower with its copper dome). The clock hands sweep to their time, lights come on along the lecture
 * rooms, the banners unroll and stir, and graduates' caps are thrown up from the steps.
 */
const [STONE, STONE_D, STONE_L] = ["#EFEBE1", "#C2BBAA", "#FFFFFF"];
const [WALL, WALL_D] = ["#F3DFAE", "#CDB072"];
const [SLATE, SLATE_D, SLATE_L] = ["#56637E", "#3B4660", "#7E8CA8"];
const [COPPER, COPPER_D, COPPER_L] = ["#5DB7A3", "#3C8E7C", "#A9E2D5"];
const [WOOD, WOOD_D] = ["#9C6334", "#6E421D"];
const LIT = "#FFD970";
const f = (n: number) => n.toFixed(2);
const stone: Record<Side, string> = { top: STONE_L, front: STONE, right: STONE_D, left: STONE, back: STONE, bottom: "#8E8674" };
const stucco: Record<Side, string> = { ...stone, front: WALL, right: WALL_D };

/* x right along the front, y away, z up; the house is turned so that we see its right side too */
const at = createView({ tilt: 14, far: 900, at: [92, 179], turn: 19 });
const front = (x0: number, z0: number, x1: number, z1: number, y: number): Dot[] => [at(x0, y, z1), at(x1, y, z1), at(x1, y, z0), at(x0, y, z0)];
const side = (y0: number, z0: number, y1: number, z1: number, x: number): Dot[] => [at(x, y0, z1), at(x, y1, z1), at(x, y1, z0), at(x, y0, z0)];
const [EAVES, ATTIC, DEEP] = [54, 70, 34];
const [NEAR, HALL] = [-17, -6]; // front of the portico, wall behind its columns

/** A window on a wall; `on` = (across, up). The upper ones are round at the top. */
const Window: React.FC<{ on: (u: number, z: number) => Dot; z: number; glow: number; isArched?: boolean; wide?: number; line?: number }> = ({ on, z, glow, isArched, wide = 4, line = 1 }) => {
  const shape = (w: number, by: number): Dot[] => (isArched ? [on(-w, z - by), ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (i * Math.PI) / 8; return on(Math.cos(a) * w, z + 9.4 + Math.sin(a) * w * 1.05); }), on(w, z - by)] : [on(-w, z - by), on(-w, z + 12 + by), on(w, z + 12 + by), on(w, z - by)]);
  return (
    <>
      <Line dots={shape(wide + 1.7, 1.2)} fill={STONE} stroke={INK} width={1.1 * line} /><Line dots={shape(wide, 0)} fill={blend(glow, "#3E6FC4", LIT)} stroke={INK} width={1.2 * line} />
      <Line dots={[on(0, z), on(0, z + (isArched ? 13.2 : 12))]} isOpen stroke={INK} width={0.9 * line} /><Line dots={[on(-wide, z + 7), on(wide, z + 7)]} isOpen stroke={INK} width={0.9 * line} />
      <Line dots={[on(-wide - 2.4, z - 1.6), on(wide + 2.4, z - 1.6)]} isOpen stroke={INK} width={2.8 * line} cap="butt" /><Line dots={[on(-wide - 2, z - 1.6), on(wide + 2, z - 1.6)]} isOpen stroke={STONE_L} width={1.1 * line} cap="butt" />
    </>
  );
};

/** A wing from `x0`, 54 long: base, two rows of windows, cornice, slate roof with dormers. `up` = how far it has risen. */
const Wing = ({ x0, up, glow, hasEnd }: { x0: number; up: number; glow: (i: number) => number; hasEnd: boolean }) => {
  const x1 = x0 + 54;
  const roof = (k: number) => EAVES + 3 + (ATTIC - EAVES - 3) * k;
  const inset = (k: number) => 7 * k - 2;
  const slope = (k: number): [Dot, Dot, Dot] => [at(x0 + inset(k), inset(k), roof(k)), at(x1 - inset(k), inset(k), roof(k)), at(x1 - inset(k), DEEP - inset(k), roof(k))];
  const [a, b, c] = slope(0);
  const [d, e, g] = slope(1);
  return (
    <g transform={`translate(0 ${f((1 - up) * 20)})`} opacity={soft(up, 0, 0.03)}>
      <Block on={at} at={[x0, 0, 0]} size={[54, DEEP, EAVES]} tones={stucco} line={4} inner={1.4} />
      <Line dots={front(x0, 0, x1, 7, 0)} fill={STONE_D} stroke={INK} width={1.2} />{[1, 2, 3, 4, 5].map((i) => <Line key={i} dots={[at(x0 + i * 9, 0, 0.6), at(x0 + i * 9, 0, 6.6)]} isOpen stroke="#8E8674" width={0.9} />)}{hasEnd && <Line dots={side(0, 0, DEEP, 7, x1)} fill="#978B73" stroke={INK} width={1.2} />}
      <Line dots={front(x0, 27.6, x1, 30.2, 0)} fill={STONE_L} stroke={INK} width={0.9} />{hasEnd && <Line dots={side(0, 27.6, DEEP, 30.2, x1)} fill={STONE_D} stroke={INK} width={0.9} />}
      {[9.6, 27, 44.4].map((u, i) => <React.Fragment key={u}><Window on={(v, z) => at(x0 + u + v, 0, z)} z={11.4} glow={glow(i)} /><Window on={(v, z) => at(x0 + u + v, 0, z)} z={34.4} glow={glow(i + 3)} isArched /></React.Fragment>)}
      {hasEnd && [10, 24].map((u, i) => <React.Fragment key={u}><Window on={(v, z) => at(x1, u + v, z)} z={11.4} glow={glow(i + 2)} line={0.5} /><Window on={(v, z) => at(x1, u + v, z)} z={34.4} glow={glow(i + 4)} isArched line={0.5} /></React.Fragment>)}
      <Block on={at} at={[x0 - 2.4, -2.4, EAVES]} size={[58.8, DEEP + 4.8, 3]} tones={stone} line={3} inner={1} />{Array.from({ length: 13 }, (_, i) => x0 + 2 + i * 4.2).map((x) => <Line key={x} dots={front(x - 0.8, EAVES - 2.4, x + 0.8, EAVES - 0.4, -0.4)} fill={INK} />)}
      {/* roof: front, end, flat top */}
      <Line dots={[a, d, e, g, c, b]} fill={SLATE} stroke={INK} width={3.6} /><Line dots={[a, d, e, b]} fill={SLATE} />{hasEnd && <Line dots={[b, e, g, c]} fill={SLATE_D} />}<Line dots={[d, e, g, at(x0 + 5, DEEP - 5, ATTIC)]} fill={SLATE_L} stroke={INK} width={1.6} />
      {[0.25, 0.5, 0.75].map((k) => { const [p, q, r] = slope(k); return <React.Fragment key={k}><Line dots={[p, q]} isOpen stroke={SLATE_D} width={0.9} dash="4 1.6" shift={k * 11} />{hasEnd && <Line dots={[q, r]} isOpen stroke="#28324A" width={0.9} dash="4 1.6" shift={k * 7} />}</React.Fragment>; })}<Line dots={[b, e]} isOpen stroke={INK} width={1.6} />
      {[15, 39].map((u, i) => <g key={u}><Line dots={[at(x0 + u - 4.4, 0, 58), at(x0 + u - 4.4, 0, 64.4), at(x0 + u, 0, 68.4), at(x0 + u + 4.4, 0, 64.4), at(x0 + u + 4.4, 0, 58)]} fill={STONE_L} stroke={INK} width={1.6} /><Line dots={front(x0 + u - 2.2, 59.4, x0 + u + 2.2, 64.6, 0)} fill={blend(glow(i + 5), "#3E6FC4", LIT)} stroke={INK} width={1} /></g>)}
      <Line dots={[a, d, e, b]} stroke={INK} width={1.4} />
    </g>
  );
};

const Banner = ({ x, fill, dark, light, out, t }: { x: number; fill: string; dark: string; light: string; out: number; t: number }) => {
  const long = 34 * out;
  const edge = (u: number) => Array.from({ length: 9 }, (_, i): Dot => { const k = i / 8; const [px, py] = at(x + u, -2, 50 - long * k); return [px + Math.sin(t / 15 + x - k * 2.6) * 1.6 * k, py]; });
  const [left, middle, right] = [edge(0), edge(4.6), edge(9.2)];
  const [tipX, tipY] = middle[8];
  return out < 0.02 ? null : (
    <>
      <Line dots={[...left, [tipX, tipY - 3.4], ...right.reverse()]} fill={fill} stroke={INK} width={2.2} /><Line dots={[...edge(6.6), ...edge(8.4).reverse()]} fill={dark} /><Line dots={edge(1.8).slice(1, 6)} isOpen stroke={light} width={1.1} />
      <Tube dots={[at(x - 1.4, -2, 50.6), at(x + 10.6, -2, 50.6)]} fill={YELLOW} width={1.4} line={1.1} />
    </>
  );
};

/** Clipped bay tree in its pot. */
const Tree = ({ x, up }: { x: number; up: number }) => {
  const [px, py] = at(x, -13, 0);
  return (
    <g transform={`translate(${f(px)} ${f(py)}) scale(${f(0.2 + 0.8 * up)})`} strokeLinejoin="round" strokeLinecap="round" opacity={Math.min(1, up * 8)}>
      <ellipse cx="2" cy="0" rx="8" ry="2.2" fill={INK} opacity="0.22" /><path d="M0 -8 V-17" stroke={INK} strokeWidth="3.6" /><path d="M0 -8 V-17" stroke={WOOD} strokeWidth="1.4" /><path d="M-7.6 -21 C-10 -24 -7 -28 -5 -27.4 C-4 -31.6 2 -32 3.4 -29 C7 -29.6 9.6 -25 7.6 -22.4 C8.6 -18 4 -14.4 1 -15.6 C-3 -13.6 -8 -16.4 -7.6 -21 Z" fill={GREEN} stroke={INK} strokeWidth="2.4" /><path d="M4 -27 C7.4 -25 7.6 -18 2 -16.8 C5 -20 5.4 -23.6 4 -27 Z" fill={GREEN_D} /><path d="M-5 -22 Q-4.6 -25 -2 -26" fill="none" stroke="#7ED6A3" strokeWidth="1.6" />
      <path d="M-5 -8 H5 L3.6 0.6 H-3.6 Z" fill={RED} stroke={INK} strokeWidth="2.1" /><path d="M2 -7 H4 L3 0 H1.6 Z" fill={RED_D} /><path d="M-5.8 -8.4 H5.8" stroke={INK} strokeWidth="3" /><path d="M-5 -8.4 H5" stroke="#FF7A80" strokeWidth="1.1" />
    </g>
  );
};

/** A graduate's cap flying up from the steps and down again. */
const FlyingCap = ({ t, x, delay, drift }: { t: number; x: number; delay: number; drift: number }) => {
  const p = loop(t, 48 + delay * 1.8, 116) * 1.3;
  if (p <= 0 || p >= 1) return null;
  const size = 1.2 * Math.min(1, puff(p, 0.5) * 6);
  return (
    <g transform={`translate(${f(x + drift * p)} ${f(170 - toss(p) * 98)}) rotate(${f(Math.sin(p * 6) * 26 * Math.sign(drift))}) scale(${f(size)})`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M-10.5 -1 L0 -6.4 L10.5 -1 L5.6 2 V6 Q0 9.4 -5.6 6 V2 Z" fill={PAPER} stroke={PAPER} strokeWidth="5" />
      <path d="M-5.6 0 V5.6 Q0 9 5.6 5.6 V0 Z" fill="#20283A" stroke={INK} strokeWidth="1.6" /><path d="M-10.5 -1 L0 -6.4 L10.5 -1 L0 4.4 Z" fill="#3B4660" stroke={INK} strokeWidth="1.8" /><path d="M-7 -1.2 L0 -4.8" stroke={SLATE_L} strokeWidth="1.1" /><path d={`M0 -1 L7.4 1.4 q${f(Math.sin(t / 5 + x) * 1)} 2 0.4 4.4`} fill="none" stroke={INK} strokeWidth="2.6" /><path d={`M0 -1 L7.4 1.4 q${f(Math.sin(t / 5 + x) * 1)} 2 0.4 4.4`} fill="none" stroke={YELLOW} strokeWidth="1.3" /><circle cy="-1" r="1" fill={YELLOW} />
    </g>
  );
};

const [TOWER_Y, TOWER_TOP, DIAL_Z] = [8, 112, 94];
const [domeX, domeY] = at(0, TOWER_Y + 13, TOWER_TOP + 3);
const DOME: Ring[] = createProfile(domeY - 24, domeY, (p) => 17.4 * Math.sin(Math.acos(Math.max(0, 1 - p * 0.98)) * 0.985 + 0.02) + 0.4, 12);
const Dial = ({ on, t, sweep }: { on: Space; t: number; sweep: number }) => {
  const hand = (turns: number, long: number, wide: number, colour: string) => { const a = turns * 2 * Math.PI; return <Mark on={on} dots={[[-Math.sin(a) * 1.6, Math.cos(a) * 1.6], [Math.sin(a) * long, -Math.cos(a) * long]]} stroke={colour} width={wide} />; };
  return (
    <>
      <Mark on={on} dots={ring(0, 0, 11.6, 36)} isClosed fill={YELLOW} stroke={INK} width={2.2} /><Mark on={on} dots={ring(0, 0, 9.6, 36)} isClosed fill={PAPER} stroke={INK} width={1.2} />
      {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <Mark key={i} on={on} dots={[[Math.sin(a) * 7, -Math.cos(a) * 7], [Math.sin(a) * 8.6, -Math.cos(a) * 8.6]]} stroke={INK} width={i % 3 ? 0.8 : 1.6} />; })}
      {hand(sweep * (300 / 360), 5, 2.2, INK)}{hand(sweep + (roll(t, 60) * 0.4) / 360, 7.4, 1.4, RED)}<Mark on={on} dots={ring(0, 0, 1.2, 12)} isClosed fill={INK} />
    </>
  );
};

export const UniversityObject: Draw = ({ t }) => {
  const [steps, middle, wings, tower, banners] = [soft(t, 0, 16), soft(t, 5, 26), soft(t, 13, 35), soft(t, 20, 42), soft(t, 32, 51)];
  const sweep = soft(t, 30, 65);
  const glow = (first: number) => (i: number) => soft(t, 34 + (first + i) * 2, (first + i) * 2 + 48) * (0.9 + 0.1 * lamp(t + (first + i) * 17, 140));
  const [vaneX, vaneY] = [domeX, domeY - 24];
  const slope = (k: number, y: number) => at(39 * k, y, 88 - 27 * k);
  const gable = (k: number): Dot[] => [at(-39 * k, NEAR - 2, 61 + (1 - k) * 6), at(0, NEAR - 2, 61 + 27 * k + (1 - k) * 6), at(39 * k, NEAR - 2, 61 + (1 - k) * 6)];
  const crest: Space = (u, v) => at(u, NEAR - 2.4, 71 - v);
  return (
    <>
      <Line dots={[at(-92, -34, 0), at(94, -34, 0), at(98, 38, 0), at(-86, 38, 0)]} fill={INK} opacity={0.15} />
      {/* clock tower: shaft with corner stones, dial on two sides, cornice, copper dome, lantern, weather vane */}
      {tower > 0.01 && (
        <g transform={`translate(0 ${f((1 - tower) * 40)})`} opacity={soft(tower, 0, 0.03)}>
          <Block on={at} at={[-14, TOWER_Y, 50]} size={[28, 26, TOWER_TOP - 50]} tones={stucco} line={4} inner={1.4} />
          {[-14, 10.6].map((x) => Array.from({ length: 8 }, (_, i) => <Line key={`${x} ${i}`} dots={front(x < 0 ? x : x + (i % 2 ? 0 : -1.4), 72 + i * 4.8, x < 0 ? x + (i % 2 ? 3.4 : 4.8) : 14, 76 + i * 4.8, TOWER_Y)} fill={STONE} stroke="#A79E8A" width={0.7} />))}
          <Dial on={(u, v) => at(u, TOWER_Y - 0.4, DIAL_Z - v)} t={t} sweep={sweep} />{[78, 90, 102].map((z) => <Line key={z} dots={side(TOWER_Y + 9, z - 3, TOWER_Y + 17, z + 3, 14)} fill="#8C7443" stroke={INK} width={0.9} />)}
          <Block on={at} at={[-17, TOWER_Y - 3, TOWER_TOP]} size={[34, 32, 3]} tones={stone} line={3} inner={1.1} />
          <path d={`M${f(vaneX)} ${f(vaneY)} v-22`} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <Turned cx={domeX} profile={DOME} flat={0.25} fill={COPPER} dark={COPPER_D} light={COPPER_L} line={3.6} />
          <Turned cx={domeX} profile={[[5.4, vaneY - 7.4], [5.4, vaneY + 0.6], [6.4, vaneY + 1.8]]} flat={0.25} fill={STONE} dark={STONE_D} light={STONE_L} line={2.2} />{[-2.6, 1].map((u) => <path key={u} d={`M${f(vaneX + u)} ${f(vaneY + 0.6)} v-5 h2 v5 Z`} fill={blend(tower, "#3E6FC4", LIT)} stroke={INK} strokeWidth="0.8" />)}
          <path d={`M${f(vaneX - 7)} ${f(vaneY - 7.4)} Q${f(vaneX - 5)} ${f(vaneY - 12.4)} ${f(vaneX)} ${f(vaneY - 13)} Q${f(vaneX + 5)} ${f(vaneY - 12.4)} ${f(vaneX + 7)} ${f(vaneY - 7.4)} Q${f(vaneX)} ${f(vaneY - 5.4)} ${f(vaneX - 7)} ${f(vaneY - 7.4)} Z`} fill={COPPER} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" /><path d={`M${f(vaneX - 4)} ${f(vaneY - 8.6)} q1 -2 3 -2.6`} fill="none" stroke={COPPER_L} strokeWidth="1.2" strokeLinecap="round" />
          <path d={`M${f(vaneX - 5)} ${f(vaneY - 17)} h10`} stroke={INK} strokeWidth="1.8" strokeLinecap="round" /><g transform={`translate(${f(vaneX)} ${f(vaneY - 21.6)}) scale(${f(0.62 + 0.38 * Math.cos(t / 40))} 1)`}><path d="M-9 0 L-5 -3 V-0.9 H4 L2.6 -3.6 L9 -3.4 L7 0 L9 3.4 L2.6 3.6 L4 0.9 H-5 V3 Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" /></g>
        </g>
      )}
      <Wing x0={-86} up={wings} glow={glow(0)} hasEnd={false} />
      <Wing x0={32} up={wings} glow={glow(6)} hasEnd />
      <g><Banner x={-54} fill={BLUE} dark={BLUE_D} light={BLUE_L} out={banners} t={t} /><Banner x={42} fill={RED} dark={RED_D} light="#FF7A80" out={banners} t={t} /></g>

      {/* middle: roof behind the gable, hall wall, steps, columns, beam, gable with an open book */}
      <g transform={`translate(0 ${f((1 - steps) * 10)})`} opacity={soft(t, -3, 4)}>
        {[0, 1, 2].map((k) => <Block key={k} on={at} at={[-44 + k * 4, -31 + k * 4, k * 2.8]} size={[88 - k * 8, 30 - k * 4, 2.8]} tones={stone} line={3.4} inner={1.1} />)}
      </g>
      {middle > 0.01 && (
        <g transform={`translate(0 ${f((1 - middle) * -24)})`} opacity={soft(middle, 0, 0.03)}>
          <Block on={at} at={[-34, HALL, 8.4]} size={[68, 12, 46]} tones={{ ...stucco, front: "#E3CD98" }} line={3} inner={1.2} />
          {[-22, 0, 22].map((x, i) => <React.Fragment key={x}><Window on={(v, z) => at(x + v, HALL, z)} z={36} glow={glow(12)(i)} wide={5} /><Line dots={[at(x - 6.4, HALL, 8.6), ...Array.from({ length: 11 }, (_, k) => { const a = Math.PI - (k * Math.PI) / 10; return at(x + Math.cos(a) * 6.4, HALL, 23 + Math.sin(a) * 6.6); }), at(x + 6.4, HALL, 8.6)]} fill={i === 1 ? WOOD : blend(glow(2)(i), "#24427E", LIT)} stroke={INK} width={1.8} /></React.Fragment>)}
          {/* door: fanlight, two leaves with panels and handles */}
          <Line dots={[at(-6, HALL, 23), ...Array.from({ length: 9 }, (_, k) => { const a = Math.PI - (k * Math.PI) / 8; return at(Math.cos(a) * 5.4, HALL, 23 + Math.sin(a) * 5.6); }), at(6, HALL, 23)]} fill={blend(glow(0)(0), "#3E6FC4", LIT)} stroke={INK} width={1.2} /><Line dots={[at(0, HALL, 8.6), at(0, HALL, 28.6)]} isOpen stroke={INK} width={1.2} />{[-3.2, 3.2].map((x) => <React.Fragment key={x}><Line dots={front(x - 1.7, 10.6, x + 1.7, 15, HALL)} stroke={WOOD_D} width={0.9} /><Line dots={front(x - 1.7, 16.4, x + 1.7, 21.6, HALL)} stroke={WOOD_D} width={0.9} /></React.Fragment>)}{[-1.4, 1.4].map((x) => { const [px, py] = at(x, HALL, 16); return <circle key={x} cx={f(px)} cy={f(py)} r="0.8" fill={YELLOW} />; })}
          {[-22, 22].map((x) => <Line key={x} dots={[at(x, HALL, 8.6), at(x, HALL, 29)]} isOpen stroke={INK} width={1} />)}
          <Line dots={front(-34, 50, 34, 54, HALL)} fill={WALL_D} opacity={0.8} />
          {/* columns */}
          {[-32, -11, 11, 32].map((x) => (
            <g key={x}>
              <Tube dots={[at(x, NEAR + 3, 10), at(x, NEAR + 3, 52)]} fill={STONE} width={5.2} line={1.9} cap="butt" /><Line dots={[at(x + 1.7, NEAR + 3, 10), at(x + 1.7, NEAR + 3, 52)]} isOpen stroke={STONE_D} width={1.8} cap="butt" /><Line dots={[at(x - 1.6, NEAR + 3, 11), at(x - 1.6, NEAR + 3, 52)]} isOpen stroke={STONE_L} width={1.2} cap="butt" /><Line dots={[at(x, NEAR + 3, 12), at(x, NEAR + 3, 51)]} isOpen stroke="#A79E8A" width={0.7} />
              <Block on={at} at={[x - 4.4, NEAR, 8.4]} size={[8.8, 6, 2.4]} tones={stone} line={1.9} inner={0.8} /><Block on={at} at={[x - 4.8, NEAR - 0.4, 51]} size={[9.6, 6.4, 3]} tones={stone} line={1.9} inner={0.8} />
            </g>
          ))}
          <Block on={at} at={[-36, NEAR - 1, 54]} size={[72, 22, 4.6]} tones={stone} line={3.2} inner={1.1} />{Array.from({ length: 9 }, (_, i) => -28 + i * 7).map((x) => <Line key={x} dots={[at(x - 2.4, NEAR - 1, 56.3), at(x + 2.4, NEAR - 1, 56.3)]} isOpen stroke={STONE_D} width={1.7} cap="butt" />)}
          <Line dots={[slope(0, NEAR - 2), slope(0, 12), slope(1, 12), slope(1, NEAR - 2)]} fill={SLATE_D} stroke={INK} width={3} />{[0.25, 0.5, 0.75].map((k) => <Line key={k} dots={[slope(k, NEAR - 2), slope(k, 12)]} isOpen stroke="#28324A" width={0.9} dash="4 1.6" />)}
          <Block on={at} at={[-39, NEAR - 2, 58.6]} size={[78, 24, 2.4]} tones={stone} line={2.6} inner={0.9} />
          <Line dots={gable(1)} fill={STONE_L} stroke={INK} width={3.4} /><Line dots={gable(0.8)} fill={WALL} stroke={INK} width={1.4} /><Line dots={[gable(0.8)[1], gable(0.8)[2], at(20, NEAR - 2, 65), at(0, NEAR - 2, 81)]} fill={WALL_D} opacity={0.7} /><Line dots={gable(1)} stroke={INK} width={2.8} />
          {/* open book */}
          <Mark on={crest} dots={[[0, 5.4], [-5, 3.4], [-12, 4.4], [-12, -3.2], [-5, -4.2], [0, -1.8], [5, -4.2], [12, -3.2], [12, 4.4], [5, 3.4]]} isClosed fill={YELLOW} stroke={INK} width={1.9} /><Mark on={crest} dots={[[1, -1.4], [5, -3.2], [11, -2.4], [11, 3.4], [5, 2.4], [1, 4]]} isClosed fill={YELLOW_D} /><Mark on={crest} dots={[[0, -1.8], [0, 5.4]]} stroke={INK} width={1.3} />{[-0.8, 1.2].map((v) => <React.Fragment key={v}><Mark on={crest} dots={[[-9.4, v], [-3, v]]} stroke={INK} width={0.8} /><Mark on={crest} dots={[[3, v], [9.4, v]]} stroke={INK} width={0.8} /></React.Fragment>)}
          <Mark on={crest} dots={[[-10.6, -2], [-5, -2.8]]} stroke={YELLOW_L} width={1} />
        </g>
      )}
      <Tree x={-62} up={wings} /><Tree x={62} up={wings} />
      <FlyingCap t={t} x={78} delay={0} drift={-26} /><FlyingCap t={t} x={94} delay={5} drift={8} /><FlyingCap t={t} x={110} delay={10} drift={28} />
    </>
  );
};
