import React from "react";
import { blend, lamp, soft, toAndFro } from "./calm";
import { Beam, Bird, Cloud, PlateBase, Prism, RoundTree, Waves, arch, frontWall, polygon, rect, sideWall, tonesOf, type Wall } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_L } from "./objectStyle";
import { type Dot, createView, cutTo } from "./paperShapes";
import { Block, Line } from "./SolidParts";
import { type Space, growFrom, growUp } from "./solidShapes";

/**
 * Cologne: the cathedral as a model. Its two spires climb in stages, the great west window lights up pane by pane, a
 * red train goes to and fro over the three arches of the Rhine bridge, a white ferry crosses in front.
 */
const [STONE, STONE_D, STONE_L] = ["#BDB4A8", "#877C70", "#E2DBD0"];
const [LEAD, LEAD_D] = ["#8E9BAF", "#65718A"];
const [SPAN, SPAN_D] = ["#6FB59A", "#47897A"];
const NAVY = "#23355F";
const HOLE = "#3A3F55";
const f = (n: number) => n.toFixed(2);
const stone = { ...tonesOf(STONE, STONE_D, STONE_L), bottom: "#5F564D" };
const at = createView({ tilt: 15, far: 900, at: [102, 167], turn: 22, zoom: 0.98 });
const GROUND = 7;
const COLOURS = [RED, YELLOW, BLUE_L, GREEN, "#F28A2E", BLUE];

/** A small pointed turret: a square foot and a slim spire with a knob. */
const Pinnacle: React.FC<{ x: number; y: number; z: number; tall: number; wide?: number; line?: number }> = ({ x, y, z, tall, wide = 3, line = 1.7 }) => {
  const [top, high] = [at(x, y, z + tall), z + tall * 0.42];
  return (
    <>
      <Block on={at} at={[x - wide / 2, y - wide / 2, z]} size={[wide, wide, tall * 0.42]} tones={stone} line={line} inner={0.6} />
      <Prism on={at} ground={[[x - wide * 0.66, y - wide * 0.66], [x + wide * 0.66, y - wide * 0.66], [x + wide * 0.66, y + wide * 0.66], [x - wide * 0.66, y + wide * 0.66]]} z0={high} z1={z + tall} narrow={0.05} fill={STONE} dark={STONE_D} light={STONE_L} line={line} inner={0.6} />
      <circle cx={f(top[0])} cy={f(top[1])} r={f(line * 0.8)} fill={STONE_L} stroke={INK} strokeWidth="1" />
    </>
  );
};

/** A pointed window with its bars; `glow` lights the glass. */
const Lancet: React.FC<{ on: Wall; u: number; z0: number; z1: number; wide: number; glow: number; isDark?: boolean; bars?: number }> = ({ on, u, z0, z1, wide, glow, isDark, bars = 1 }) => (
  <>
    <Line dots={arch(on, u, z0 - 1.2, z1 + 2, wide + 1.3, 1.7)} fill={isDark ? "#9C9084" : STONE_L} stroke={INK} width={1} /><Line dots={arch(on, u, z0, z1, wide, 1.7)} fill={blend(glow, NAVY, "#FFD36B")} stroke={INK} width={0.9} />
    {Array.from({ length: bars }, (_, i) => u - wide + (2 * wide * (i + 1)) / (bars + 1)).map((p) => <Line key={p} dots={[on(p, z0), on(p, z1 - wide * 1.15)]} isOpen stroke={isDark ? "#9C9084" : STONE_L} width={0.9} cap="butt" />)}
    <Line dots={[on(u - wide * 0.82, z1 - wide * 1.5), on(u, z1 - wide * 0.75), on(u + wide * 0.82, z1 - wide * 1.5)]} isOpen stroke={isDark ? "#9C9084" : STONE_L} width={0.8} />
  </>
);

const TOWER = { wide: 27, y: 0, first: 42, second: 74, octagon: 92, tip: 139 };
/** One face of a tower: strips at the corners, two storeys of tall windows under small gables. */
const TowerFace = ({ on, u0, isDark, glow }: { on: Wall; u0: number; isDark?: boolean; glow: number }) => {
  const [w, light, dark] = [TOWER.wide, isDark ? "#A3978A" : STONE_L, isDark ? "#6B6156" : "#A0958A"];
  const middle = u0 + w / 2;
  return (
    <>
      {[[u0, u0 + 4.4], [u0 + w - 4.4, u0 + w]].map(([a, b]) => <React.Fragment key={a}><Line dots={rect(on, a, GROUND, b, TOWER.second)} fill={isDark ? "#958A7D" : "#CDC5B9"} stroke={INK} width={0.9} />{[14, 24, 34, 46, 56, 66].map((z) => <Line key={z} dots={arch(on, (a + b) / 2, z, z + 7, 0.9, 1.7)} fill={dark} />)}</React.Fragment>)}
      <Lancet on={on} u={middle - 4.5} z0={47} z1={69} wide={2.9} glow={glow} isDark={isDark} /><Lancet on={on} u={middle + 4.5} z0={47} z1={69} wide={2.9} glow={glow} isDark={isDark} />
      {/* portal with its steep gable, a window above it */}
      <Lancet on={on} u={middle} z0={27} z1={39.6} wide={5} glow={glow} isDark={isDark} bars={3} />
      <Line dots={[on(middle - 8.6, 19), on(middle, 35), on(middle + 8.6, 19)]} fill={light} stroke={INK} width={1.2} /><Line dots={[on(middle - 5, 20.6), on(middle, 30), on(middle + 5, 20.6)]} fill={dark} />
      <Line dots={arch(on, middle, GROUND, 24, 6.4, 1.5)} fill={isDark ? "#958A7D" : "#CDC5B9"} stroke={INK} width={1.1} /><Line dots={arch(on, middle, GROUND, 21.4, 4.4, 1.5)} fill="#6B4127" stroke={INK} width={1} /><Line dots={[on(middle, GROUND), on(middle, 20)]} isOpen stroke={INK} width={0.8} />
      {[TOWER.first, TOWER.second - 1.4].map((z) => <React.Fragment key={z}><Line dots={[on(u0, z), on(u0 + w, z)]} isOpen stroke={INK} width={3.2} cap="butt" /><Line dots={[on(u0 + 0.4, z), on(u0 + w - 0.4, z)]} isOpen stroke={light} width={1.5} cap="butt" /></React.Fragment>)}
    </>
  );
};

/** A spire of open stonework: eight ribs, rings between them, holes, knobs up the edges, a stone flower on top. */
const Spire = ({ x, y }: { x: number; y: number }) => {
  const { octagon, tip } = TOWER;
  const ground = polygon(x, y, 11.6, 8);
  const [topX, topY] = at(x, y, tip);
  const point = ([px, py]: [number, number], q: number): Dot => at(x + (px - x) * (1 - q * 0.96), y + (py - y) * (1 - q * 0.96), octagon + (tip - octagon) * q);
  return (
    <Prism on={at} ground={ground} z0={octagon} z1={tip} narrow={0.04} fill={STONE} dark={STONE_D} light={STONE_L} line={3} inner={1.2}>
      {(sides) => (
        <>
          {sides.map(({ from: a, to: b }) => {
            const mix = (u: number, q: number): Dot => { const [p, r] = [point(a, q), point(b, q)]; return [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u]; };
            if (mix(1, 0)[0] - mix(0, 0)[0] < 4) return null; // seen from its edge
            return (
              <React.Fragment key={a[0]}>
                {[0.03, 0.17, 0.31, 0.45, 0.59].map((q) => <React.Fragment key={q}><Line dots={[mix(0.2, q + 0.02), mix(0.2, q + 0.075), mix(0.5, q + 0.115), mix(0.8, q + 0.075), mix(0.8, q + 0.02)]} fill={HOLE} /><Line dots={[mix(0, q), mix(1, q)]} isOpen stroke={INK} width={0.8} /></React.Fragment>)}
              </React.Fragment>
            );
          })}
          {sides.flatMap(({ from: a }, i) => [0.1, 0.24, 0.38, 0.52, 0.66, 0.8].map((q) => { const [u, v] = point(a, q); return (i === 0 || i === sides.length - 1 || i === 2) && <circle key={`${i}-${q}`} cx={f(u)} cy={f(v)} r="1.15" fill={STONE_L} stroke={INK} strokeWidth="0.8" />; }))}
          {[0.1, 0.24, 0.38, 0.52, 0.66, 0.8].map((q) => { const [u, v] = point(sides[sides.length - 1].to, q); return <circle key={q} cx={f(u)} cy={f(v)} r="1.15" fill={STONE_D} stroke={INK} strokeWidth="0.8" />; })}
          <g transform={`translate(${f(topX)} ${f(topY)})`} strokeLinecap="round"><path d="M0 1 V-9 M-3.4 -4.6 H3.4" stroke={INK} strokeWidth="3.6" /><path d="M0 1 V-8.8 M-3.2 -4.6 H3.2" stroke={STONE_L} strokeWidth="1.4" /></g>
        </>
      )}
    </Prism>
  );
};
const Tower = ({ x, t, from }: { x: number; t: number; from: number }) => {
  const { wide: w, y, second, octagon } = TOWER;
  const [body, crown, spire] = [soft(t, from, from + 24), soft(t, from + 14, from + 30), soft(t, from + 22, from + 42)];
  const [cx, cy] = [x + w / 2, y + w / 2];
  const glow = 0.25 + 0.6 * lamp(t + x * 2, 280);
  return body > 0.01 ? (
    <g {...growUp(body, at(cx, y, GROUND)[1])}>
      {crown > 0.01 && (
        <g {...growUp(crown, at(cx, y, second)[1])}>
          <Pinnacle x={x + 2.6} y={y + w - 2.6} z={second} tall={22} />
          {spire > 0.01 && <g {...growUp(spire, at(cx, cy, octagon)[1])}><Spire x={cx} y={cy} /></g>}
          <Pinnacle x={x + w - 2.6} y={y + w - 2.6} z={second} tall={22} />
          <Prism on={at} ground={polygon(cx, cy, 12.6, 8)} z0={second - 1} z1={octagon} fill={STONE} dark={STONE_D} light={STONE_L} top={STONE_D} line={2.8} inner={1}>
            {(sides) => sides.map(({ from: a, to: b }) => {
              const on: Wall = (u, z) => at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z);
              return on(1, 0)[0] - on(0, 0)[0] > 5 && <React.Fragment key={a[0]}><Line dots={arch(on, 0.5, second + 2, octagon - 3, 0.26, 7)} fill={HOLE} stroke={INK} width={0.9} /><Line dots={[on(0.5, second + 2), on(0.5, octagon - 5)]} isOpen stroke={STONE_L} width={0.8} /></React.Fragment>;
            })}
          </Prism>
          {[[x + 2.6, y + 2.6], [x + w - 2.6, y + 2.6]].map(([u, v]) => <Pinnacle key={u} x={u} y={v} z={second} tall={24} wide={3.6} />)}
        </g>
      )}
      <Block on={at} at={[x, y, GROUND]} size={[w, w, second - GROUND]} tones={stone} line={3.8} inner={1.3} />
      <TowerFace on={sideWall(at, x + w)} u0={y} isDark glow={glow * 0.7} /><TowerFace on={frontWall(at, y)} u0={x} glow={glow} />
    </g>
  ) : null;
};

/* the church between and behind the towers */
const [LEFT, RIGHT, MIDDLE] = [-86, -32, -45.5];
const Nave = () => {
  const [eaves, ridge, y1] = [62, 88, 66];
  const wallX = MIDDLE + 14;
  const slope = (y: number, k: number): Dot => at(MIDDLE + 15.4 * k, y, ridge + (eaves - ridge) * k);
  const aisle = sideWall(at, RIGHT + 24);
  return (
    <>
      <Block on={at} at={[MIDDLE - 14, 20, GROUND]} size={[28, y1 - 20, eaves - GROUND]} tones={stone} line={3.2} inner={1.1} />
      {[33, 43, 53, 62].map((y) => <Lancet key={y} on={sideWall(at, wallX)} u={y} z0={40} z1={56} wide={2.6} glow={0.35} isDark />)}
      <Line dots={[slope(18, 0), slope(y1, 0), slope(y1, 1), slope(18, 1)]} fill={LEAD} stroke={INK} width={3.2} />
      {[26, 34, 42, 50, 58].map((y) => <Line key={y} dots={[slope(y, 0.04), slope(y, 0.96)]} isOpen stroke={LEAD_D} width={1} />)}<Line dots={[slope(19, 0.03), slope(y1 - 1, 0.03)]} isOpen stroke="#C5CFDF" width={1.5} />
      {/* small spire over the crossing */}
      <Prism on={at} ground={polygon(MIDDLE, 50, 4.6, 8)} z0={ridge - 4} z1={ridge + 6} fill={LEAD} dark={LEAD_D} light="#C5CFDF" line={2} inner={0.7} /><Prism on={at} ground={polygon(MIDDLE, 50, 5, 8)} z0={ridge + 6} z1={ridge + 29} narrow={0.05} fill={LEAD} dark={LEAD_D} light="#C5CFDF" line={2} inner={0.7} />
      {(() => { const [u, v] = at(MIDDLE, 50, ridge + 30); return <circle cx={f(u)} cy={f(v)} r="1.8" fill={YELLOW} stroke={INK} strokeWidth="1.2" />; })()}
      {/* aisle with its windows, buttresses and flying arches */}
      <Block on={at} at={[wallX, 25, GROUND]} size={[RIGHT + 24 - wallX, y1 - 25, 26]} tones={{ ...stone, top: LEAD }} line={2.8} inner={1} />
      {[33.6, 43.6, 53.6].map((y) => <Lancet key={y} on={aisle} u={y + 1.4} z0={13} z1={29} wide={2.8} glow={0.45} isDark />)}
      {[60, 50, 40, 30].map((y) => (
        <React.Fragment key={y}>
          <Line dots={[at(RIGHT + 24, y, 46), at(RIGHT + 14, y, 54), at(wallX, y, 58), at(wallX, y, 53.4), at(RIGHT + 15, y, 48.6), at(RIGHT + 24, y, 40)]} fill={STONE} stroke={INK} width={1.6} />
          <Block on={at} at={[RIGHT + 22.6, y - 1.4, GROUND]} size={[4, 2.8, 36]} tones={stone} line={1.8} inner={0.7} /><Pinnacle x={RIGHT + 24.6} y={y} z={GROUND + 36} tall={13} wide={2.6} line={1.4} />
        </React.Fragment>
      ))}
    </>
  );
};
/** The great west window between the towers; its panes light up one after another. */
const West = ({ t }: { t: number }) => {
  const front = frontWall(at, 5);
  const [z0, z1, wide] = [35, 63, 8.4];
  const glass = arch(front, MIDDLE, z0 + 0.3, z1 - 0.8, wide - 0.6, 1.55);
  return (
    <>
      <Line dots={[front(LEFT + 25, GROUND), front(LEFT + 25, 68), front(MIDDLE, 95), front(RIGHT + 2, 68), front(RIGHT + 2, GROUND)]} fill={STONE} stroke={INK} width={3.4} />
      <Line dots={[front(MIDDLE - 11, 69.6), front(MIDDLE, 88), front(MIDDLE + 11, 69.6)]} fill="#A0958A" stroke={INK} width={1.1} />{[-6, 0, 6].map((u) => <Line key={u} dots={arch(front, MIDDLE + u, 71, 79 - Math.abs(u) * 0.7 + 1, 1.7, 1.7)} fill={HOLE} />)}
      <Line dots={arch(front, MIDDLE, z0 - 1.6, z1 + 2.4, wide + 1.7, 1.55)} fill={STONE_L} stroke={INK} width={1.3} /><Line dots={arch(front, MIDDLE, z0, z1, wide, 1.55)} fill={NAVY} stroke={INK} width={1.1} />
      {[0, 1, 2, 3].map((c) => [0, 1, 2, 3, 4, 5].map((r) => {
        const u = MIDDLE - wide + 0.5 + c * 4.05;
        const z = z0 + 0.6 + r * 4.6;
        const p = soft(t, 44 + (c + r * 4) * 1.5, 58 + (c + r * 4) * 1.5);
        const pane = cutTo(rect(front, u, z, u + 3.5, z + 4), glass);
        return pane.length > 2 && <Line key={`${c}${r}`} dots={pane} fill={blend(p, "#3A4F86", COLOURS[(c * 5 + r * 3) % 6])} opacity={0.82 + 0.18 * lamp(t + c * 40 + r * 23, 200)} />;
      }))}
      {[-4.05, 0, 4.05].map((u) => <Line key={u} dots={[front(MIDDLE + u - 0.02, z0), front(MIDDLE + u - 0.02, z1 - 1 - Math.abs(u) * 1.1)]} isOpen stroke={STONE_L} width={0.9} cap="butt" />)}
      <Line dots={[front(MIDDLE - 9.6, 21), front(MIDDLE, 41), front(MIDDLE + 9.6, 21)]} fill={STONE_L} stroke={INK} width={1.4} /><Line dots={[front(MIDDLE - 5.6, 23), front(MIDDLE, 35), front(MIDDLE + 5.6, 23)]} fill="#A0958A" />
      <Line dots={arch(front, MIDDLE, GROUND, 28, 8.4, 1.4)} fill="#CDC5B9" stroke={INK} width={1.2} /><Line dots={arch(front, MIDDLE, GROUND, 25, 6, 1.4)} fill="#6B4127" stroke={INK} width={1} /><Line dots={[front(MIDDLE, GROUND), front(MIDDLE, 23)]} isOpen stroke={INK} width={1} />{[-3.4, 3.4].map((u) => <Line key={u} dots={[front(MIDDLE + u, GROUND + 1), front(MIDDLE + u, 18)]} isOpen stroke="#9C6334" width={0.9} />)}
    </>
  );
};

/* the railway bridge over the river: three steel arches on stone piers */
const BRIDGE = { x0: 5, bay: 22.6, y0: 40, y1: 51, deck: 19, rise: 23 };
const Arches = ({ y, tone, isFront }: { y: number; tone: string; isFront?: boolean }) => {
  const { x0, bay, deck, rise } = BRIDGE;
  const bow = (x: number, i: number): number => deck + 3 + rise * (1 - (((x - x0 - i * bay) / bay) * 2 - 1) ** 2);
  return (
    <>
      {[0, 1, 2].map((i) => {
        const from = x0 + i * bay;
        return (
          <React.Fragment key={i}>
            {(isFront ? [1, 2, 3] : [1, 2, 3, 4, 5]).map((k) => { const x = from + (k * bay) / (isFront ? 4 : 6); return <Line key={k} dots={[at(x, y, deck + 2), at(x, y, bow(x, i))]} isOpen stroke={INK} width={1.2} />; })}
            <Beam dots={Array.from({ length: 21 }, (_, k): Dot => { const x = from + (k / 20) * bay; return at(x, y, bow(x, i)); })} tone={tone} width={2.6} />
          </React.Fragment>
        );
      })}
    </>
  );
};
const Bridge = ({ ride, isIn }: { ride: number; isIn: number }) => {
  const { x0, bay, y0, y1, deck } = BRIDGE;
  const end = x0 + bay * 3;
  const [front, long, z] = [frontWall(at, y0 + 2), 29, deck + 3];
  const cars = [0, 1].map((i) => ride + i * (long / 2 + 0.8));
  return (
    <>
      {[0, 1, 2, 3].map((i) => <Block key={i} on={at} at={[x0 + i * bay - 2.6 - (i === 3 ? 1 : 0), y0 - 2, 0]} size={[5.2, y1 - y0 + 4, deck]} tones={stone} line={2.4} inner={0.9} />)}
      <Arches y={y1} tone={SPAN_D} />
      <Block on={at} at={[x0 - 2, y0, deck]} size={[end - x0 + 3, y1 - y0, 3]} tones={tonesOf(SPAN, SPAN_D, "#C5CFDF")} line={2.6} inner={1} />
      {isIn > 0.01 && (
        <g {...growFrom(isIn, ...at(ride + long / 2, y0, deck + 3))}>
          {cars.map((x, i) => (
            <g key={i}>
              <Block on={at} at={[x, y0 + 2, z]} size={[long / 2, 7, 11.4]} tones={tonesOf(RED, RED_D, "#D8DEE8")} line={2.2} inner={0.8} />
              {[1.4, 5.8, 10.2].map((u) => <Line key={u} dots={rect(front, x + u, z + 5.2, x + u + 3.2, z + 8.8)} fill={NAVY} stroke={INK} width={0.7} />)}<Line dots={rect(front, x + 0.3, z + 2, x + long / 2 - 0.3, z + 3.2)} fill={PAPER} />
            </g>
          ))}
          <Line dots={rect(sideWall(at, ride + long + 0.82), y0 + 3.2, z + 5, y0 + 8, z + 9.4)} fill={NAVY} stroke={INK} width={0.7} />
        </g>
      )}
      <Arches y={y0} tone={SPAN} isFront />
    </>
  );
};
/** A ferry with a bow at both ends, so it never has to turn. */
const Ferry = ({ x, t }: { x: number; t: number }) => {
  const [y, bob] = [-29, Math.sin(t / 23) * 0.6];
  const on: Space = (u, v, z = 0) => at(u, v, z > 0.1 ? z + bob : z);
  const front = frontWall(on, y + 2);
  const hull: [number, number][] = [[x + 7, y], [x + 35, y], [x + 42, y + 5.4], [x + 35, y + 10.8], [x + 7, y + 10.8], [x, y + 5.4]];
  return (
    <>
      <Line dots={[at(x + 6, y - 1.6, 0), at(x + 36, y - 1.6, 0), at(x + 45, y + 5.4, 0), at(x + 36, y + 12, 0), at(x + 6, y + 12, 0), at(x - 3, y + 5.4, 0)]} fill={PAPER} opacity={0.85} />
      <Prism on={on} ground={hull} z0={0} z1={5.6} narrow={1.05} fill={BLUE_D} dark="#1A3FA0" light={BLUE} top="#D8A86A" line={2.8} />
      <Block on={on} at={[x + 8, y + 2, 5.6]} size={[26, 7, 7]} tones={tonesOf(PAPER, "#C3CBDA", PAPER)} line={2.4} inner={0.9} />{[9.6, 14.6, 19.6, 24.6].map((u) => <Line key={u} dots={rect(front, x + u, 7.8, x + u + 3.6, 11)} fill={NAVY} stroke={INK} width={0.7} />)}{[30].map((u) => <Line key={u} dots={rect(front, x + u, 6, x + u + 2.6, 11.4)} fill={RED} stroke={INK} width={0.7} />)}
      <Block on={on} at={[x + 7, y + 1.2, 12.6]} size={[28, 8.6, 1.4]} tones={tonesOf(PAPER, "#C3CBDA", PAPER)} line={1.9} inner={0.7} /><Block on={on} at={[x + 16.6, y + 3, 14]} size={[8.8, 5, 5]} tones={tonesOf(PAPER, "#C3CBDA", PAPER)} line={2} inner={0.7} /><Line dots={rect(frontWall(on, y + 3), x + 17.8, 15.6, x + 24.2, 18)} fill={NAVY} />
      <Line dots={[on(x + 21, y + 5.4, 19), on(x + 21, y + 5.4, 27)]} isOpen stroke={INK} width={1.5} />
      <Line dots={[on(x + 21, y + 5.4, 26.8), on(x + 24, y + 5.4, 26.2 + Math.sin(t / 15) * 0.7), on(x + 28, y + 5.4, 26.8 + Math.sin(t / 15 + 1) * 0.7), on(x + 28, y + 5.4, 23.2 + Math.sin(t / 15 + 1) * 0.7), on(x + 24, y + 5.4, 22.6 + Math.sin(t / 15) * 0.7), on(x + 21, y + 5.4, 23.2)]} fill={RED} stroke={INK} width={1.1} />
    </>
  );
};

export const CologneObject: Draw = ({ t }) => {
  const [nave, west, bridge, boat] = [soft(t, 0, 24), soft(t, 4, 28), soft(t, 8, 30), soft(t, 18, 36)];
  const ride = 8 + toAndFro(t - 34, 150) * 33;
  const sail = -66 + toAndFro(t - 38, 330) * 84;
  return (
    <>
      <Cloud t={t} x={62} y={20} size={0.46} pace={76} /><Cloud t={t + 50} x={158} y={34} size={0.84} />
      <Bird t={t} x={136} y={62} /><Bird t={t + 9} x={152} y={70} size={0.8} />
      <PlateBase on={at} box={[-90, -36, 76, 70]} top={BLUE} front={BLUE_D} right="#1A3FA0" high={6}>
        <Waves on={at} box={[-90, -36, 14, -13]} t={t} rows={3} tones={[BLUE_L, "#4C86F5"]} /><Waves on={at} box={[6, -36, 76, 70]} t={t + 40} rows={10} tones={[BLUE_L, "#4C86F5"]} />
      </PlateBase>
      <g {...growUp(bridge, at(BRIDGE.x0, BRIDGE.y0, 0)[1])}><Bridge ride={ride} isIn={soft(t, 24, 38)} /></g>
      <Block on={at} at={[-90, -14, 0]} size={[94, 84, GROUND]} tones={tonesOf("#C9C2B7", "#948A7E", "#E8E3DA")} line={3.2} inner={1.2} />
      {[-9, -3].map((y) => <Line key={y} dots={[at(-89, y, GROUND), at(3, y, GROUND)]} isOpen stroke="#C9C2B7" width={0.9} />)}{Array.from({ length: 8 }, (_, i) => -80 + i * 11).map((x) => <React.Fragment key={x}><Line dots={[at(x, -13, GROUND), at(x, -1, GROUND)]} isOpen stroke="#C9C2B7" width={0.9} /><Line dots={[at(x - 4, -14, 1), at(x - 4, -14, 6)]} isOpen stroke="#A79D90" width={0.8} /></React.Fragment>)}
      <g {...growUp(nave, at(-30, 25, GROUND)[1])}><Nave /></g>
      <Tower x={LEFT} t={t} from={4} />
      <g {...growUp(west, at(MIDDLE, 5, GROUND)[1])}><West t={t} /></g>
      <Tower x={RIGHT} t={t} from={9} />
      {[[-83, -10, 0.6], [-1, 14, 0.8], [0, -8, 0.7]].map(([x, y, size], i) => <g key={x} {...growFrom(soft(t, 18 + i * 4, 32 + i * 4), ...at(x, y, GROUND))}><RoundTree at={at(x, y, GROUND)} t={t} size={size} tones={[GREEN, GREEN_D, "#7ED6A3"]} /></g>)}
      <g {...growFrom(boat, ...at(sail + 21, -29, 0))}><Ferry x={sail} t={t} /></g>
      {[[-61, 5], [-33, 3]].map(([x, k]) => { const [u, v] = at(x, -11.6, GROUND); return <g key={x} transform={`translate(${f(u)} ${f(v)})`} opacity={soft(t, 14, 17)}><path d="M0 0 V-13" stroke={INK} strokeWidth="2.2" /><circle cy="-15" r="2.7" fill={blend(soft(t, 40 + k, 62 + k), PAPER, YELLOW_L)} stroke={INK} strokeWidth="1.5" /></g>; })}
    </>
  );
};
