import React from "react";
import { blend, soft, toAndFro } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, beat } from "./objectStyle";
import { Own } from "./ownIds";
import { createTurn, linePath, ring, roundRect } from "./paperShapes";
import { Disc, Line, Mark, Patch, Slab, Tube } from "./SolidParts";
import type { Space } from "./solidShapes";

/**
 * Driver: a truck comes up the road and drives towards us, seen a little from its left. The cab rocks on its springs, clouds
 * slide over the windscreen, the wipers sweep, the wheels turn, lane marks run away under it, and the headlamps greet.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#7C8594", "#F4F6FA"];
const [TYRE, TYRE_D, TYRE_L] = ["#2E333E", "#1B1E26", "#5A6170"];
const [ROAD, ROAD_D] = ["#646C7B", "#474E5B"];
const ROSE = "#FF8A8F";
const [WIDE, GROUND, FRONT] = [51, 86, 13]; // half of the cab, how far the road lies below the middle of the picture, its front edge
const GLASS = roundRect(-44, -45, 44, 0, [7, 7, 4, 4], 6);
const f = (n: number) => n.toFixed(2);

/** A wheel whose axle runs across the truck; `x` is its inner side, `z` how far back it stands. */
const Wheel: React.FC<{ on: Space; x: number; z: number; r: number; turned: number }> = ({ on, x, z, r, turned }) => {
  const wheel: Space = (u, v, w = 0) => on(x + w, GROUND - r + v, z - u);
  const wide = 15;
  return (
    <Slab on={wheel} dots={ring(0, 0, r, 40)} back={0} front={wide} fill={TYRE} dark={TYRE_D} light={TYRE_L} line={2.6}>
      <Disc on={wheel} z={wide} cx={0} cy={0} r={r * 0.84} stroke={TYRE_L} width={1} />
      <Disc on={wheel} z={wide} cx={0} cy={0} r={r * 0.62} fill={STEEL} stroke={INK} width={2} /><Disc on={wheel} z={wide} cx={0} cy={0} r={r * 0.24} fill={STEEL_D} stroke={INK} width={1.4} />
      {[0, 60, 120, 180, 240, 300].map((a) => { const b = ((a - turned) * Math.PI) / 180; return <Disc key={a} on={wheel} z={wide} cx={Math.cos(b) * r * 0.43} cy={Math.sin(b) * r * 0.43} r={1.2} fill={INK} />; })}
    </Slab>
  );
};
/** The tread that looks at us: grooves across it, wandering as it turns. */
const Tread: React.FC<{ on: Space; x: number; z: number; r: number; turned: number }> = ({ on, x, z, r, turned }) => (
  <>{Array.from({ length: 5 }, (_, i) => ((i * 17 + turned) % 85) - 8).filter((a) => a > -4 && a < 70).map((a) => { const b = (a * Math.PI) / 180; const [v, w] = [GROUND - r + Math.sin(b) * r, z + Math.cos(b) * r]; return <Line key={Math.round(a * 10)} dots={[on(x + 2, v, w), on(x + 6, v + 1.6, w), on(x + 9, v + 1.6, w), on(x + 13, v, w)]} isOpen stroke={TYRE_L} width={1.6 * Math.max(0.2, Math.cos(b))} />; })}</>
);

export const DriverObject: Draw = ({ t }) => {
  const arrive = soft(t, 0, 32);
  const rock = Math.sin(t / 9) * 0.7 + Math.sin(t / 14) * 0.9;
  const on = createTurn({ at: [92, 92], yaw: -17, pitch: 9, far: 620 });
  const cab: Space = (x, y, z = 0) => on(x, y + rock, z);
  const body: Space = (x, y, z = 0) => on(x, y + rock * 0.4, z);
  /** The right side of the cab and of the box: u from the front backwards, y down. */
  const door: Space = (u, y, w = 0) => cab(WIDE + 1 + w, y, -u);
  const wall: Space = (u, y, w = 0) => body(56 + w, y, -52 - u);
  const turned = t * 7;
  const lit = swell(beat(t, 40, 96, 60));
  const wipe = toAndFro(t - 26, 30) * 74 - 82;
  const cloud = (t * 0.4) % 150;
  const glass = (u: number, v: number) => cab(u, v, 0.6);
  const [hangX, hangY] = glass(0, -44);
  const [wheelX, wheelY] = glass(20, 4);
  return (
    <>
      {/* road with its edge lines and lane marks, which run away from us */}
      <Line dots={[on(-82, GROUND, FRONT), on(78, GROUND, FRONT), on(78, GROUND, -170), on(-82, GROUND, -170)]} fill={ROAD} stroke={INK} width={4} />
      <Line dots={[on(-82, GROUND, FRONT), on(78, GROUND, FRONT), on(78, GROUND + 5, FRONT), on(-82, GROUND + 5, FRONT)]} fill={ROAD_D} stroke={INK} width={4} />
      {[-76, 72].map((x) => <Line key={x} dots={[on(x - 1.6, GROUND, FRONT - 2), on(x + 1.6, GROUND, FRONT - 2), on(x + 1.6, GROUND, -168), on(x - 1.6, GROUND, -168)]} fill={PAPER} />)}
      {Array.from({ length: 5 }, (_, i) => FRONT - 2 - ((t * 1.7 + i * 40) % 200)).map((z) => { const [from, to] = [Math.min(FRONT - 2, z + 22), Math.max(-168, z)]; return from - to > 1 && [-64, 63].map((x) => <Line key={`${x} ${Math.round(z * 10)}`} dots={[on(x - 2, GROUND, from), on(x + 2, GROUND, from), on(x + 2, GROUND, to), on(x - 2, GROUND, to)]} fill={YELLOW} />); })}

      <g transform={`translate(${f(112 - 112 * (0.34 + 0.66 * arrive))} ${f(150 - 150 * (0.34 + 0.66 * arrive))}) scale(${f(0.34 + 0.66 * arrive)})`} opacity={soft(t, -6, 4)}>
        <Line dots={[on(-54, GROUND, 8), on(56, GROUND, 8), on(64, GROUND, -165), on(-50, GROUND, -165)]} fill={INK} opacity={0.42} />
        {/* wheels of the box, underride guard */}
        <Wheel on={on} x={-54} z={-138} r={16} turned={turned} /><Wheel on={on} x={39} z={-138} r={16} turned={turned} /><Wheel on={on} x={39} z={-104} r={16} turned={turned} />
        <Line dots={[on(54, 60, -52), on(54, 60, -88), on(54, 74, -88), on(54, 74, -52)]} fill={STEEL_D} stroke={INK} width={2.2} /><Line dots={[on(54, 66, -53), on(54, 66, -87)]} isOpen stroke={STEEL} width={2} />

        {/* the box */}
        <Slab on={body} dots={roundRect(-56, -80, 56, 58, 2, 3)} back={-166} front={-50} fill={PAPER} dark="#B4BECF" light={PAPER} face={PAPER} line={2.9}>
          <Mark on={body} z={-50} dots={[[-50, 50], [-50, -76], [50, -76]]} stroke={PAPER_D} width={1.6} />
        </Slab>
        {[20, 40, 60, 80, 100].map((u) => <Mark key={u} on={wall} dots={[[u, -78], [u, 56]]} stroke={STEEL_D} width={0.9} />)}
        <Mark on={wall} dots={[[1.4, -30], [114, -30], [114, -4], [1.4, -4]]} isClosed fill={BLUE} /><Mark on={wall} dots={[[1.4, 1], [114, 1], [114, 7], [1.4, 7]]} isClosed fill={YELLOW} /><Mark on={wall} dots={[[8, 50], [108, 50]]} stroke={RED} width={2.4} />{[24, 62, 100].map((u) => <Disc key={u} on={wall} cx={u} cy={55} r={2} fill={YELLOW} stroke={INK} width={1} />)}
        {/* lamps along the roof edge of the box: a light wanders over them */}
        {[-46, -23, 0, 23, 46].map((x, i) => <Disc key={x} on={body} z={-49} cx={x} cy={-72.6} r={2.6} fill={blend(Math.max(0, Math.cos(Math.PI * 2 * (t / 80 - i / 5))) ** 2, YELLOW_D, YELLOW_L)} stroke={INK} width={1.3} />)}

        {/* front wheels, mirrors behind the cab edge */}
        {[-51, 37].map((x) => <g key={x}><Wheel on={on} x={x} z={-20} r={17} turned={turned} /><Tread on={on} x={x} z={-20} r={17} turned={turned} /></g>)}
        {[-1, 1].map((m) => (
          <g key={m}>
            {[-42, -14].map((y) => <Tube key={y} dots={[cab(m * 49, y, -8), cab(m * 63, y + 2, -4)]} fill={TYRE_L} width={2.2} line={1.5} />)}
            <Slab on={cab} dots={roundRect(m * 64 - 6.4, -48, m * 64 + 6.4, -8, 4, 5)} back={-9} front={-2} fill={RED} dark={RED_D} light={ROSE} line={2.5}><Patch on={cab} z={-2} box={[m * 64 - 3.4, -20, m * 64 + 3.4, -12.6]} round={1.4} fill={blend(lit, YELLOW, YELLOW_L)} stroke={INK} width={1.2} /><Mark on={cab} z={-2} dots={[[m * 64 - 3.6, -26], [m * 64 - 3.6, -43], [m * 64 + 1, -45]]} stroke={ROSE} width={1.5} /></Slab>
          </g>
        ))}
        {/* horns and roof fairing */}
        {[-24, 24].map((x) => <g key={x}><Tube dots={[cab(x, -63, -26), cab(x, -64, -14)]} fill={STEEL} light={STEEL_L} width={3} line={1.6} /><Slab on={cab} dots={ring(x, -64, 5, 24)} back={-14} front={-10} fill={YELLOW} dark={YELLOW_D} light={YELLOW_L} line={1.6}><Disc on={cab} z={-10} cx={x} cy={-64} r={2.8} fill={INK} /></Slab></g>)}

        {/* the cab */}
        <Slab on={cab} dots={roundRect(-WIDE, -59, WIDE, 62, [11, 11, 3, 3], 7)} back={-46} front={0} fill={RED} dark={RED_D} light={ROSE} line={3.2}>
          <Mark on={cab} dots={[[-41, -55], [24, -55]]} stroke={ROSE} width={2} /><Mark on={cab} dots={[[44, 2], [49.6, 2], [49.6, 34], [44, 34]]} isClosed fill={RED_D} opacity={0.6} />
          {/* windscreen */}
          <Mark on={cab} dots={GLASS} isClosed fill="#2E4F8F" stroke={INK} width={4} />
          <Own.clipPath id="driver-glass"><path d={linePath(GLASS.map(([u, v]) => glass(u, v)))} /></Own.clipPath>
          <Own.g clipPath="url(#driver-glass)">
            {/* seats, wheel, the little tree that swings from the mirror */}
            {[-22, 20].map((x) => <g key={x}><Patch on={cab} box={[x - 11, -17, x + 11, 14]} round={5} fill="#1D356B" /><Patch on={cab} box={[x - 6, -27, x + 6, -18.6]} round={3} fill="#1D356B" /></g>)}
            <g transform={`rotate(${f(Math.sin(t / 24) * 13)} ${f(wheelX)} ${f(wheelY)})`} fill="none" stroke={INK}><circle cx={f(wheelX)} cy={f(wheelY)} r="14.5" strokeWidth="4.4" /><path d={`M${f(wheelX - 13)} ${f(wheelY - 1)} H${f(wheelX + 13)}`} strokeWidth="4" /></g>
            {[0, 75].map((k) => { const [x, y] = glass(-68 + ((cloud + k) % 150), -27 + (k ? 9 : 0)); return <path key={k} d="M-16 6 Q-24 6 -22 -1 Q-20 -6 -13 -5 Q-10 -13 -1 -11 Q8 -15 12 -6 Q20 -7 20 0 Q20 6 13 6 Z" fill={SKY} opacity="0.55" transform={`translate(${f(x)} ${f(y)})`} />; })}
            <Mark on={cab} dots={[[-10, -46], [10, -46], [8, -40], [-8, -40]]} isClosed fill={TYRE} stroke={INK} width={1.6} />
            <g transform={`translate(${f(hangX)} ${f(hangY + 4)}) rotate(${f(Math.sin(t / 15) * 9)})`} strokeLinejoin="round"><path d="M0 0 V9" stroke={INK} strokeWidth="1.6" /><path d="M0 7 L6.4 16 H3.4 L8 24 H1.8 V28 H-1.8 V24 H-8 L-3.4 16 H-6.4 Z" fill={GREEN} stroke={INK} strokeWidth="1.9" /><path d="M1 10 L4.4 15 H1.4 L5.4 23 H1 Z" fill={GREEN_D} /></g>
            <Mark on={cab} dots={[[-36, 2], [-12, -47], [-1, -47], [-25, 2]]} isClosed fill={PAPER} opacity={0.24} /><Mark on={cab} dots={[[-18, 2], [6, -47], [10, -47], [-14, 2]]} isClosed fill={PAPER} opacity={0.24} />
          </Own.g>
          <Mark on={cab} dots={GLASS} isClosed stroke={INK} width={3.4} />
          {/* wipers */}
          {[-9, 34].map((x) => { const [px, py] = cab(x, 2.4, 2); return <g key={x} transform={`translate(${f(px)} ${f(py)}) rotate(${f(wipe)})`} strokeLinecap="round"><path d="M0 0 V-25" stroke={INK} strokeWidth="2.4" /><path d="M1.4 -11 V-37" stroke={INK} strokeWidth="3.6" /><path d="M1.4 -12 V-36" stroke={TYRE_L} strokeWidth="1" /><circle r="2.6" fill={STEEL_D} stroke={INK} strokeWidth="1.4" /></g>; })}
          {/* grille */}
          <Patch on={cab} box={[-27, 8, 27, 36]} round={3.4} fill={TYRE_D} stroke={INK} width={2.6} />{[13, 19, 25, 31].map((v) => <Mark key={v} on={cab} dots={[[-23, v], [23, v]]} stroke={STEEL_D} width={2.4} />)}{[13, 19, 25, 31].map((v) => <Mark key={v} on={cab} dots={[[-23, v - 0.7], [23, v - 0.7]]} stroke={STEEL} width={0.8} />)}
        </Slab>
        {/* sun visor */}
        <Slab on={cab} dots={roundRect(-46, -53, 46, -44.6, 3, 4)} back={0} front={9} fill="#3A4152" dark={TYRE_D} light={TYRE_L} line={2}><Mark on={cab} z={9} dots={[[-41, -50.6], [20, -50.6]]} stroke={TYRE_L} width={1.4} /></Slab>
        {/* door, side window, handle, step */}
        <Mark on={door} dots={[[6, -45], [40, -45], [40, 40], [6, 40]]} isClosed stroke={INK} width={1.7} /><Mark on={door} dots={[[9, -41], [37, -41], [37, -8], [9, -2]]} isClosed fill="#2E4F8F" stroke={INK} width={2.2} /><Mark on={door} dots={[[13, -8], [25, -40], [31, -40], [19, -8]]} isClosed fill={PAPER} opacity={0.26} /><Mark on={door} dots={[[28, 6], [36, 6]]} stroke={INK} width={3.4} /><Mark on={door} dots={[[28, 6], [36, 6]]} stroke={STEEL} width={1.4} /><Mark on={door} dots={[[9, 18], [37, 18]]} stroke={ROSE} width={1} opacity={0.7} /><Mark on={door} dots={[[4, 48], [42, 48], [42, 53], [4, 53]]} isClosed fill={TYRE} stroke={INK} width={1.4} />

        {/* bumper with headlamps, number plate, fog lamps */}
        <Slab on={cab} dots={roundRect(-55, 37, 55, 68, [4, 4, 7, 7], 5)} back={-6} front={5} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={2.8}>
          <Mark on={cab} z={5} dots={[[-49, 62.6], [49, 62.6]]} stroke={STEEL_D} width={3} /><Mark on={cab} z={5} dots={[[-50, 40.4], [20, 40.4]]} stroke={STEEL_L} width={1.8} />
          <Patch on={cab} z={5} box={[-19, 45, 19, 56]} round={1.6} fill={PAPER} stroke={INK} width={2} /><Mark on={cab} z={5} dots={[[-18, 46], [-13, 46], [-13, 55], [-18, 55]]} isClosed fill={BLUE} />{[[-9, -2], [2, 7], [10, 15]].map(([a, b]) => <Mark key={a} on={cab} z={5} dots={[[a, 50.6], [b, 50.6]]} stroke={INK} width={2.4} />)}
          {[-1, 1].map((m) => (
            <g key={m}>
              <Patch on={cab} z={5} box={[m * 38 - 12, 43, m * 38 + 12, 58]} round={4} fill={blend(lit, "#DCE6F6", YELLOW_L)} stroke={INK} width={2.4} />
              <Disc on={cab} z={5} cx={m * 41} cy={50.4} r={5} fill={blend(lit, SKY, PAPER)} stroke={INK} width={1.6} /><Disc on={cab} z={5} cx={m * 41} cy={50.4} r={2.4} fill={blend(lit, BLUE_L, YELLOW)} /><Disc on={cab} z={5} cx={m * 31} cy={50.4} r={3} fill={blend(lit, YELLOW, YELLOW_L)} stroke={INK} width={1.2} /><Mark on={cab} z={5} dots={[[m * 38 - 9, 46], [m * 38 - 3, 46]]} stroke={PAPER} width={1.3} />
            </g>
          ))}
        </Slab>
        {lit > 0.02 && [-1, 1].map((m) => { const [x, y] = cab(m * 41, 50.4, 6); return <g key={m}><circle cx={f(x)} cy={f(y)} r={f(16 * lit)} fill={YELLOW_L} opacity="0.35" />{(m < 0 ? [150, 180, 210] : [-30, 0, 30]).map((a) => { const b = (a * Math.PI) / 180; return <path key={a} d={`M${f(x + Math.cos(b) * 17)} ${f(y + Math.sin(b) * 17)} L${f(x + Math.cos(b) * (17 + 8 * lit))} ${f(y + Math.sin(b) * (17 + 8 * lit))}`} stroke={YELLOW} strokeWidth={f(3 * lit)} strokeLinecap="round" />; })}</g>; })}
      </g>
    </>
  );
};
