import React from "react";
import { blend, loop, puff, soft } from "./calm";
import { PlateBase, tonesOf } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createView, lightStripe } from "./paperShapes";
import { Block, Line, Tube } from "./SolidParts";
import { growFrom, growUp, hullOf } from "./solidShapes";

/**
 * Car on the Autobahn: a small yellow hatchback on a piece of motorway. The car keeps its place while road marks, posts,
 * trees and the blue motorway sign come by at the speed at which its wheels turn; the body rides softly on its springs and
 * the headlamps come on. The body is a true side outline (437 cm long, 145 cm high, wheelbase 264 cm, 179 cm wide), given
 * its width: sides that lean in above the belt line, a nose that is round seen from above.
 */
const [GLASS, GLASS_D] = ["#A9CBEE", "#5E86B4"];
const [RUBBER, RUBBER_L, RIM, RIM_D] = ["#2A2F3A", "#4A5160", "#DCE2EC", "#8D97A8"];
const [ROAD, ROAD_D, LAWN, LAWN_D] = ["#7B8597", "#59627A", "#8FD0A0", "#5EAE77"];
const f = (n: number) => n.toFixed(2);
const at = createView({ tilt: 15, far: 760, at: [99, 171], turn: 25 });

const [X0, X1, Y0, Y1] = [-82, 82, -44, 50]; // the piece of road
const AXLES = [-44, 43];
const WHEEL = 12.4;
const BELT = 35;

/* ---------------------------------------------------------------- body: outline from the side, tail to nose */
const OUTLINE: Dot[] = [[-71, 11], [-72, 18], [-71.6, 27], [-70, 33.6], [-68, 36], [-63.5, 45], [-59, 52.6], [-55, 55], [-42, 57], [-26, 57.8], [-10, 57.4], [2, 55.4], [6, 53.6], [18, 45], [30, 36.8], [33, 35.8], [46, 34.4], [57, 32], [65, 28.6], [69.6, 25], [72, 20], [72.6, 15], [72, 9.6], [69, 7]];
/** Half the width at a spot of the outline: straight below the belt line, leaning in above it, drawn in at both ends. */
const halfAt = (x: number, z: number) => (z > BELT ? 29.4 - (z - BELT) * 0.3 : 29.4) - Math.max(0, x - 58) * 0.12 - Math.max(0, -64 - x) * 0.2;
/** A spot on the skin: `u` -1 = near side, 1 = far side; nose and tail are round seen from above. */
const skin = (x: number, z: number, u: number, out = 0): Dot => {
  const round = Math.abs(u) ** 2.6;
  const pull = x > 0 ? Math.max(0, Math.min(1, (x - 40) / 28)) * 8 : -Math.max(0, Math.min(1, (-x - 50) / 18)) * 6;
  return at(x - pull * round + out, halfAt(x, z) * u, z);
};
const near = (x: number, z: number) => skin(x, z, -1);
const ACROSS = Array.from({ length: 13 }, (_, i) => -1 + i / 6);
/** The skin between two spots of the outline, from the near to the far side. */
const band = (a: Dot, b: Dot, from = -1, to = 1): Dot[] => { const us = ACROSS.map((u) => from + ((u + 1) / 2) * (to - from)); return [...us.map((u) => skin(a[0], a[1], u)), ...[...us].reverse().map((u) => skin(b[0], b[1], u))]; };
/** x of the nose at height z. */
const noseAt = (z: number) => { const low = OUTLINE.slice(17); for (let i = 1; i < low.length; i++) if (z >= low[i][1]) { const [[x0, z0], [x1, z1]] = [low[i - 1], low[i]]; return x0 + ((x1 - x0) * (z0 - z)) / (z0 - z1); } return 69; };
const nose = (u: number, z: number): Dot => skin(noseAt(z), z, u, 0.2);
const nosePatch = (u0: number, z0: number, u1: number, z1: number): Dot[] => { const us = Array.from({ length: 7 }, (_, i) => u0 + ((u1 - u0) * i) / 6); return [...us.map((u) => nose(u, z1)), ...[...us].reverse().map((u) => nose(u, z0))]; };
const body = hullOf([...OUTLINE.map(([x, z]) => near(x, z)), ...OUTLINE.map(([x, z]) => skin(x, z, 1)), ...band([72, 12], [69, 7])]);

/* windows of the near side, clockwise from the upper left */
const WINDOWS: Dot[][] = [
  [[-55.6, 51.6], [-50, 52.6], [-46.4, 37.4], [-61.8, 37.2]],
  [[-46, 53], [-22.6, 54.4], [-22.6, 37.4], [-42.6, 37.4]],
  [[-18.6, 54.4], [-3, 53.8], [3, 51.4], [18, 40.6], [19, 37.4], [-18.6, 37.4]],
];

/** A wheel at the near side: tyre with its width and tread, five-spoked rim, brake disc behind it. */
const Wheel = ({ x, angle, y = -29.6, part }: { x: number; angle: number; y?: number; part: "tread" | "face" }) => {
  const spot = (r: number, a: number, dy = 0): Dot => at(x + Math.cos(a) * r, y + dy, WHEEL + Math.sin(a) * r);
  const disc = (r: number, dy = 0, parts = 36) => Array.from({ length: parts }, (_, i) => spot(r, (i / parts) * 2 * Math.PI, dy));
  if (part === "tread") return (
    <>
      <Line dots={hullOf([...disc(WHEEL), ...disc(WHEEL, 9)])} fill={RUBBER} stroke={INK} width={3} />
      {Array.from({ length: 24 }, (_, i) => angle + (i * Math.PI) / 12).map((a, i) => { const out = Math.cos(a); return out > 0.05 && <Line key={i} dots={[spot(WHEEL - 0.2, a, 1), spot(WHEEL - 0.2, a, 7)]} isOpen stroke={RUBBER_L} width={1} />; })}
    </>
  );
  return (
    <>
      <Line dots={disc(WHEEL)} fill={RUBBER} stroke={INK} width={2.6} /><Line dots={disc(WHEEL - 1.8)} stroke={RUBBER_L} width={0.9} />
      <Line dots={disc(8.4)} fill={RIM_D} stroke={INK} width={1.4} /><Line dots={disc(5.4, 1)} fill="#6A7487" />
      {[0, 1, 2, 3, 4].map((i) => { const a = angle + (i * 2 * Math.PI) / 5; return <Line key={i} dots={[spot(2, a - 0.8), spot(8, a - 0.2), spot(8, a + 0.2), spot(2, a + 0.8)]} fill={RIM} stroke={INK} width={0.8} />; })}
      <Line dots={disc(8.2)} stroke={RIM} width={1.1} /><Line dots={disc(2.5, 0, 20)} fill={YELLOW} stroke={INK} width={1} />
    </>
  );
};

const Mirror = ({ u }: { u: number }) => { const [x, y] = [20, u * 32.4]; return <><Line dots={[at(x, y - u * 3, 37.6), at(x, y + u * 2, 38.6)]} isOpen stroke={INK} width={4} /><Block on={at} at={[x - 2.6, u > 0 ? y : y - 5.4, 37]} size={[5, 5.4, 6]} tones={tonesOf(YELLOW, YELLOW_D, YELLOW_L)} line={2.6} inner={0.9} /></>; };

/** A German reflector post: white, black slanted band, reflector. */
const Post = ({ x, y }: { x: number; y: number }) => (
  <><Block on={at} at={[x - 1.4, y, 0]} size={[2.8, 2, 14]} tones={tonesOf(PAPER, "#B9C3D2", PAPER)} line={2} inner={0.6} /><Line dots={[at(x - 1.4, y, 8.4), at(x + 1.4, y, 9.4), at(x + 1.4, y, 12.4), at(x - 1.4, y, 11.4)]} fill={INK} /></>
);
const Tree = ({ x, y, size, t }: { x: number; y: number; size: number; t: number }) => {
  const [u, v] = at(x, y);
  return (
    <g transform={`translate(${f(u)} ${f(v)}) scale(${size})`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 0 V-12" stroke={INK} strokeWidth="5.4" /><path d="M0 -0.4 V-12" stroke="#9C6334" strokeWidth="2.4" />
      <g transform={`rotate(${f(Math.sin(t / 25 + size * 9) * 1.2)} 0 -10)`}>{[[-9, 12, 14], [-19, 9.6, 12], [-28, 7, 11]].map(([b, w, h]) => <React.Fragment key={b}><path d={`M0 ${b - h} L${w} ${b} Q0 ${b + 2.6} ${-w} ${b} Z`} fill={GREEN} stroke={INK} strokeWidth="2.4" /><path d={`M0.6 ${b - h + 2} L${w - 1.4} ${b - 0.4} Q${w * 0.5} ${b + 0.6} ${w * 0.24} ${b + 0.8} Z`} fill={GREEN_D} /><path d={`M${-w * 0.62} ${b - 2.4} L${-w * 0.3} ${b - h * 0.55}`} stroke="#7ED6A3" strokeWidth="1.4" /></React.Fragment>)}</g>
    </g>
  );
};
/** The blue sign of the motorway on two posts. */
const Sign = ({ x, y }: { x: number; y: number }) => {
  const board = (u: number, z: number): Dot => at(x + u, y - 1, z + 28);
  const bar = (dots: Dot[], width: number) => <Line dots={dots.map(([u, z]) => board(u, z))} isOpen stroke={PAPER} width={width} />;
  return (
    <>
      {[-12, 12].map((u) => <Tube key={u} dots={[at(x + u, y + 1, 0), at(x + u, y + 1, 90)]} fill="#AEB8C8" light="#E6EAF1" width={2.2} line={1.6} />)}
      <Block on={at} at={[x - 21, y - 1, 66]} size={[42, 1.8, 30]} tones={tonesOf(BLUE, BLUE_D, BLUE_L)} line={3.6} inner={1} />
      <Line dots={[board(-19, 40), board(-19, 66), board(19, 66), board(19, 40)]} stroke={PAPER} width={1.4} />
      {bar([[-13.4, 43], [-10.6, 62.6]], 2.6)}{bar([[-3, 43], [-5.8, 62.6]], 2.6)}{bar([[-15.6, 57.6], [-1, 57.6]], 2.6)}
      {bar([[9.6, 43], [9.6, 61]], 3)}{bar([[4.6, 56.4], [9.6, 62], [14.6, 56.4]], 3)}
    </>
  );
};

export const CarObject: Draw = ({ t }) => {
  const way = t; // how far the road has gone by
  const ride = Math.sin(t / 15) * 0.35 + Math.sin(t / 27) * 0.5;
  const lit = soft(t, 46, 68);
  const arrive = (1 - soft(t, 0, 44)) * -22;
  const [backX, backY] = at(-30, 0);
  /** Things at the roadside come up out of the ground at the front end and go down at the rear end. */
  const passing = (start: number, every: number, half: number) => { const x = X1 - ((((way + start) % every) + every) % every); const room = Math.min(X1 - half - x, x - X0 - half); return { x: Math.min(X1 - half, Math.max(X0 + half, x)), p: soft(room, 0, 15) }; };
  const dashes = [0, 1, 2, 3, 4, 5].map((i) => { const x = X1 + 14 - ((way + i * 34) % 204); return [Math.max(X0 + 1, x - 14), Math.min(X1 - 1, x)]; }).filter(([a, b]) => b - a > 0.6);
  return (
    <>
      <PlateBase on={at} box={[X0, Y0, X1, Y1]} top={ROAD} front={ROAD_D} right="#444C61" high={6}>
        <Line dots={[at(X0, 38), at(X1, 38), at(X1, Y1), at(X0, Y1)]} fill={LAWN} /><Line dots={[at(X0, 38), at(X1, 38)]} isOpen stroke={LAWN_D} width={1.6} />
        <Line dots={[at(X0 + 1, 34), at(X1 - 1, 34)]} isOpen stroke={PAPER} width={2} />
        {dashes.map(([a, b], i) => <Line key={i} dots={[at(a, -39), at(b, -39), at(b, -36.6), at(a, -36.6)]} fill={PAPER} />)}
        <Line dots={[at(X0, Y0 + 0.6, -3), at(X1, Y0 + 0.6, -3)]} isOpen stroke="#3E465A" width={0.8} />
      </PlateBase>
      {[[20, 1.75], [84, 1.35], [126, 1.95]].map(([start, size]) => { const { x, p } = passing(start, 164, 20); return p > 0 && <g key={start} {...growFrom(p, ...at(x, 46))}><Tree x={x} y={46} size={size} t={t} /></g>; })}
      {(() => { const { x, p } = passing(-14, 246, 23); return p > 0 && <g {...growUp(p, at(x, 43)[1])}><Sign x={x} y={43} /></g>; })()}
      {/* guard rail on its posts, reflector posts in front of it */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => { const { x, p } = passing(i * 23.43, 164, 3); return p > 0 && <g key={i} {...growUp(p, at(x, 40)[1])}><Block on={at} at={[x - 1.4, 40, 0]} size={[2.8, 2, 10]} tones={tonesOf("#9AA5B8", "#6A7487", "#DCE2EC")} line={1.8} inner={0.6} /></g>; })}
      <Block on={at} at={[X0 + 2, 38.6, 7.4]} size={[X1 - X0 - 4, 1.6, 5.6]} tones={tonesOf("#C3CBD8", "#8D97A8", "#E6EAF1")} line={2.6} inner={0.8} /><Line dots={[at(X0 + 3, 38.6, 10.2), at(X1 - 3, 38.6, 10.2)]} isOpen stroke="#7A8699" width={1.2} />
      {[0, 1].map((i) => { const { x, p } = passing(40 + i * 82, 164, 3); return p > 0 && <g key={i} {...growUp(p, at(x, 36)[1])}><Post x={x} y={36} /></g>; })}

      <g {...growFrom(soft(t, 0, 20), backX, backY)}>
        <g transform={`translate(${f(arrive * Math.cos(0.436))} ${f(-arrive * Math.sin(0.436) * Math.sin(0.262) * -1)})`}>
          <Line dots={[at(-70, -30), at(68, -30), at(75, -20), at(75, 24), at(66, 30), at(-66, 30)]} fill={INK} opacity={0.34} />
          {/* light of the lamps on the road */}
          <Line dots={[at(76, -22, 0.1), at(76, 22, 0.1), at(81.6, 26, 0.1), at(81.6, -27, 0.1)]} fill={YELLOW_L} opacity={lit * 0.5} />
          <Wheel x={AXLES[1]} y={20} angle={-way / WHEEL} part="tread" />{AXLES.map((x) => <Wheel key={x} x={x} angle={-way / WHEEL} part="tread" />)}
          <g transform={`translate(0 ${f(ride)})`}>
            <Line dots={body} fill={YELLOW} stroke={INK} width={5} />
            {/* roof, windscreen, bonnet, nose: bands from side to side */}
            {OUTLINE.slice(0, -1).map((a, i) => {
              const b = OUTLINE[i + 1];
              if (i < 7) return null;
              const fill = i < 11 ? YELLOW_L : i < 14 ? GLASS : i < 18 ? blend(0.45, YELLOW, YELLOW_L) : i < 20 ? YELLOW : blend((i - 19) / 4, YELLOW, YELLOW_D);
              return <Line key={i} dots={band(a, b)} fill={fill} stroke={fill} width={0.5} />;
            })}
            {/* roof: ribs, edge of the windscreen, aerial */}
            {[-0.5, 0.5].map((u) => <Line key={u} dots={[[-50, 55.8], [-26, 57.8], [-6, 56.8]].map(([x, z]) => skin(x, z, u))} isOpen stroke={YELLOW_D} width={1.2} />)}
            <Line dots={band([6, 53.6], [33, 35.8]).map((dot) => dot)} stroke={INK} width={2.2} />
            <Line dots={band([7.4, 52.6], [31, 36.6], -0.92, 0.92)} fill={GLASS} stroke="#3E465A" width={1.6} />
            <Line dots={[skin(9, 51.6, -0.7), skin(9, 51.6, -0.2), skin(27, 39, -0.44), skin(29, 37.6, -0.86)]} fill={PAPER} opacity={0.55} /><Line dots={[skin(9, 51.6, 0), skin(9, 51.6, 0.12), skin(27, 39, -0.1), skin(27, 39, -0.22)]} fill={PAPER} opacity={0.55} />
            {/* steering wheel and headrests behind the glass, wipers in front of it */}
            {[-0.42, 0.42].map((u) => <Line key={u} dots={[skin(13, 48.4, u - 0.17), skin(13, 48.4, u + 0.17), skin(20, 43.6, u + 0.2), skin(20, 43.6, u - 0.2)]} fill={GLASS_D} />)}
            {[-0.66, 0.1].map((u) => <Line key={u} dots={[skin(31.6, 36.4, u), skin(26, 40, u + 0.56)]} isOpen stroke={INK} width={1.6} />)}
            {/* bonnet: edges, two folds */}
            <Line dots={band([33, 35.8], [65, 28.6], -0.86, 0.86)} stroke={INK} width={1.4} />{[-0.44, 0.44].map((u) => <Line key={u} dots={[[36, 35.6], [46, 34.4], [57, 32], [64, 29.2]].map(([x, z]) => skin(x, z, u))} isOpen stroke={YELLOW_D} width={1.3} />)}
            <Line dots={[[38, 35.4], [46, 34.4], [56, 32.2]].map(([x, z]) => skin(x, z, -0.68))} isOpen stroke="#FFF4C9" width={2} />
            {/* near side: panel, shade along the sill, windows */}
            <Line dots={[...OUTLINE.map(([x, z]) => near(x, z)), near(-69, 7.6)]} fill={YELLOW} stroke={INK} width={1.8} />
            <Line dots={[near(-71.8, 17), near(-40, 15), near(0, 14.6), near(40, 15), near(72.2, 16.6), near(72, 9.6), near(69, 7), near(-69, 7.6), near(-71, 11)]} fill={YELLOW_D} />
            <Line dots={[near(-69, 32), near(-40, 33.2), near(0, 33.2), near(34, 32.6), near(58, 29.4)]} isOpen stroke={YELLOW_L} width={2.6} />
            <Line dots={[near(-70.6, 21), near(-20, 20.4), near(30, 20.4), near(68, 21.6)]} isOpen stroke={INK} width={1.2} /><Line dots={[near(-70, 19.4), near(-20, 18.8), near(30, 18.8), near(68, 20)]} isOpen stroke="#8E6410" width={1} />
            {WINDOWS.map((frame, i) => {
              const inside = frame.map(([x, z]) => near(x, z));
              const shine = lightStripe(frame, loop(t, -i * 10, 160), 9, -9);
              return (
                <React.Fragment key={i}>
                  <Line dots={inside} fill={i ? GLASS : GLASS_D} stroke={INK} width={3} />
                  {i > 0 && <Line dots={(i === 1 ? [[-38, 38], [-38, 45], [-36, 48], [-31, 48], [-29.6, 45], [-29.6, 38]] : [[-12, 38], [-12, 45.4], [-10, 48.6], [-4.4, 48.6], [-3, 45.4], [-3, 38]]).map(([x, z]) => near(x, z))} fill={GLASS_D} />}
                  {i === 2 && <Line dots={[near(10, 38), near(8, 42), near(9.6, 44.4)]} isOpen stroke={GLASS_D} width={2} />}
                  {shine.length > 2 && <Line dots={shine.map(([x, z]) => near(x, z))} fill="#F2F9FF" opacity={0.85} />}
                  <Line dots={inside} stroke={INK} width={1.8} />
                </React.Fragment>
              );
            })}
            {/* doors, handles, tank flap, rear lamp, front lamp round the corner */}
            <Line dots={[near(-20.6, 57), near(-20.6, 30), near(-20.6, 10)]} isOpen stroke={INK} width={1.5} /><Line dots={[near(-46.6, 37), near(-44, 32), near(-33, 24), near(-29, 17), near(-29, 10)]} isOpen stroke={INK} width={1.5} /><Line dots={[near(20.6, 37), near(23.4, 30), near(22.4, 10)]} isOpen stroke={INK} width={1.5} />
            {[-31, 5].map((x) => { const u = x < 0 ? x : x - 19; return <React.Fragment key={x}><Line dots={[near(u, 28.6), near(u + 7.4, 28.6)]} isOpen stroke={INK} width={3.8} /><Line dots={[near(u + 0.4, 28.9), near(u + 7, 28.9)]} isOpen stroke={YELLOW_L} width={1.3} /></React.Fragment>; })}
            <Line dots={[near(-61.6, 31), near(-56.4, 31), near(-56.4, 26.2), near(-61.6, 26.2)]} stroke={INK} width={1.1} />
            <Line dots={[near(-70.4, 33.4), near(-65, 33.4), near(-66, 24), near(-71.8, 24)]} fill={RED} stroke={INK} width={1.8} /><Line dots={[near(-70.8, 28.4), near(-65.6, 28.4), near(-66, 24.8), near(-71.4, 24.8)]} fill={RED_D} />
            <Line dots={[near(-67.4, 12), near(-60.6, 12)]} isOpen stroke={RED} width={2} />
            {/* nose: lamps, grille, number plate without a number, lower inlet, fog lamps */}
            <Line dots={nosePatch(-0.99, 7.4, 0.99, 13.4)} fill="#3A4152" stroke={INK} width={1.4} />
            <Line dots={nosePatch(-0.46, 8.4, 0.46, 12)} fill={INK} />{[9.6, 11].map((z) => <Line key={z} dots={[-0.44, -0.2, 0.2, 0.44].map((u) => nose(u, z))} isOpen stroke="#7A8699" width={0.8} />)}
            <Line dots={nosePatch(-0.5, 20.6, 0.5, 25)} fill={INK} stroke={INK} width={1.4} />{[21.8, 23.4].map((z) => <Line key={z} dots={[-0.46, -0.2, 0.2, 0.46].map((u) => nose(u, z))} isOpen stroke="#9AA5B8" width={1} />)}
            <Line dots={nosePatch(-0.34, 14.6, 0.34, 18.8)} fill={PAPER} stroke={INK} width={1.4} /><Line dots={nosePatch(-0.33, 14.9, -0.25, 18.5)} fill={BLUE} />
            {[-1, 1].map((k) => (
              <React.Fragment key={k}>
                <Line dots={k < 0 ? [near(60, 29.6), ...nosePatch(-0.99, 21, -0.58, 27.4)] : nosePatch(0.58, 21, 0.99, 27.4)} fill={blend(lit, "#D5E2F2", "#FFF2B8")} stroke={INK} width={2} />
                <Line dots={k < 0 ? nosePatch(-0.9, 22.2, -0.68, 26) : nosePatch(0.68, 22.2, 0.9, 26)} fill={blend(lit, PAPER, YELLOW)} stroke={INK} width={1} />
                <Line dots={nosePatch(k * 0.8 - 0.09, 9, k * 0.8 + 0.09, 11.8)} fill={blend(lit, SKY, YELLOW_L)} stroke={INK} width={1} />
              </React.Fragment>
            ))}
            {/* arches of the near side */}
            {AXLES.map((x) => <Line key={x} dots={[...Array.from({ length: 25 }, (_, i): Dot => { const a = Math.PI * (1.08 - (i / 24) * 1.16); return at(x + Math.cos(a) * 15.4, -29.4, WHEEL + Math.sin(a) * 15.4); })]} fill="#1C212B" stroke={INK} width={2.2} />)}
            <Mirror u={-1} /><Mirror u={1} />
            {(() => { const [x, y] = skin(-46, 57, 0.1); const bow = Math.sin(t / 16) * 0.9; return <><path d={`M${f(x)} ${f(y)} Q${f(x - 5)} ${f(y - 9)} ${f(x - 13 + bow)} ${f(y - 17)}`} fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" /><circle cx={f(x)} cy={f(y)} r="2" fill={INK} /></>; })()}
          </g>
          {AXLES.map((x) => <Wheel key={x} x={x} angle={-way / WHEEL} part="face" />)}
          {/* breath of the exhaust */}
          {[0, 1, 2].map((i) => { const p = loop(t, i * 20, 60); const [x, y] = at(-73, -14, 7); return <circle key={i} cx={f(x - 2 - p * 7)} cy={f(y - p * 6)} r={f(1.4 + p * 2.8)} fill={PAPER} stroke={INK} strokeWidth="1.3" opacity={puff(p, 0.25) * 0.85} />; })}
        </g>
      </g>
    </>
  );
};
