import React from "react";
import { blend, lamp, soft, toAndFro } from "./calm";
import { Bird, Cloud, PlateBase, Prism, RoundTree, WallClock, arch, frontWall, polygon, rect, ribOf, sideWall, tonesOf, wallOf } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_L } from "./objectStyle";
import { type Dot, createView } from "./paperShapes";
import { Block, Line, Turned } from "./SolidParts";
import { type Ring, createProfile, growFrom, growUp } from "./solidShapes";

/**
 * Munich: the Frauenkirche as a model. Two brick towers climb storey by storey, their green domes swell on top and the
 * clocks start to run; the Alps stand behind in clear air, a blue tram goes past in front, a maypole stands beside it.
 */
const [BRICK, BRICK_D, BRICK_L] = ["#C56A4B", "#93442F", "#E39675"];
const [TILE, TILE_D] = ["#E07B45", "#B4552B"];
const [COPPER, COPPER_D, COPPER_L] = ["#6FB59A", "#47897A", "#C2EADB"];
const [STONE, STONE_D] = ["#EADFC8", "#BFAE8C"];
const [GLASS, LIT] = ["#33477A", "#FFD970"];
const f = (n: number) => n.toFixed(2);
const brick = { ...tonesOf(BRICK, BRICK_D, BRICK_L), bottom: "#6D3022" };

const at = createView({ tilt: 15, far: 900, at: [99, 168], turn: 19, zoom: 0.98 });
const TOWER = { wide: 29, storey: 17.6, floors: 5, octagon: 25 };
const EAVES = TOWER.storey * TOWER.floors;
const TOWERS = [-60, -12];
const NAVE = { x0: -52, x1: 30, y0: 12, y1: 66, eaves: 50, ridge: 93 };

/** One storey of a tower wall: corner strips, a row of small blind arches at its top, a slim window. */
const Storey: React.FC<{ on: ReturnType<typeof frontWall>; u0: number; z0: number; isDark?: boolean; glow: number; hasWindow: boolean }> = ({ on, u0, z0, isDark, glow, hasWindow }) => {
  const [u1, z1] = [u0 + TOWER.wide, z0 + TOWER.storey];
  const [light, dark] = isDark ? [BRICK, "#7A3524"] : [BRICK_L, BRICK_D];
  return (
    <>
      <Line dots={rect(on, u0 + 4, z0 + 0.8, u1 - 4, z1 - 2)} fill={isDark ? "#84392A" : "#B75E41"} stroke={dark} width={0.9} />
      {[0, 1, 2, 3, 4].map((i) => <Line key={i} dots={arch(on, u0 + 6.1 + i * 4.2, z1 - 5.4, z1 - 2.4, 1.4)} fill={dark} />)}
      {hasWindow && <Line dots={arch(on, (u0 + u1) / 2, z0 + 1.8, z0 + 10, 2)} fill={blend(glow, GLASS, LIT)} stroke={INK} width={1.1} />}
      <Line dots={[on(u0 + 0.6, z1 - 0.9), on(u1 - 0.6, z1 - 0.9)]} isOpen stroke={light} width={1.3} cap="butt" /><Line dots={[on(u0, z1), on(u1, z1)]} isOpen stroke={INK} width={0.9} />
    </>
  );
};

const Dome = ({ cx, low, size }: { cx: number; low: number; size: number }) => {
  /* the "Italian hood": it swells over its foot, then draws in to a small lantern with a ball */
  const outline = (p: number) => (p < 0.62 ? 15.4 * Math.sqrt(Math.max(0, 1 - ((0.62 - p) / 0.66) ** 2)) + 0.6 : 16 - 1.9 * ((p - 0.62) / 0.38) ** 2);
  const rings: Ring[] = createProfile(low - 20 * size, low, (p) => Math.max(2.4, outline(p)) * (0.7 + 0.3 * size), 14);
  const top = low - 20 * size;
  return (
    <>
      <Turned cx={cx} profile={rings} flat={0.26} fill={COPPER} dark={COPPER_D} light={COPPER_L} line={3.4} />
      {[-66, -42, -18, 6, 30, 54, 76].map((a) => <Line key={a} dots={ribOf(cx, rings, 0.26, a, 0.96)} isOpen stroke={a > 0 ? "#2F6A5D" : COPPER_D} width={1} />)}
      <Line dots={ribOf(cx, rings, 0.26, -52, 0.92).slice(3, 11)} isOpen stroke={PAPER} width={1.8} opacity={0.75} />
      <Turned cx={cx} profile={[[1.2, top - 8.4 * size], [2.9, top - 6 * size], [2.5, top - 4.6 * size], [2.5, top - 0.4], [3.6, top + 1.4]]} flat={0.26} fill={COPPER} dark={COPPER_D} light={COPPER_L} line={2.2} />
      <circle cx={f(cx)} cy={f(top - 11 * size)} r="2.5" fill={YELLOW} stroke={INK} strokeWidth="1.7" /><circle cx={f(cx - 0.7)} cy={f(top - 11.8 * size)} r="0.7" fill={PAPER} />
    </>
  );
};

const ChurchTower = ({ x, t, from }: { x: number; t: number; from: number }) => {
  const [y, w] = [-6, TOWER.wide];
  const [front, right] = [frontWall(at, y), sideWall(at, x + w)];
  const climb = soft(t, from, from + 30);
  const crown = soft(t, from + 20, from + 34);
  const swell = soft(t, from + 26, from + 44);
  const hour = 9 + soft(t, from + 30, from + 90) * 1.2 + t / 3200;
  const [cx, low] = at(x + w / 2, y + w / 2, EAVES + TOWER.octagon + 1);
  const high = EAVES * climb;
  const z = (v: number) => v * climb;
  const [onFront, onRight] = [(u: number, v: number) => front(u, z(v)), (u: number, v: number) => right(u, z(v))];
  return climb > 0.01 ? (
    <>
      {/* the belfry stands on the tower while that one still climbs */}
      {crown > 0.01 && (
        <g transform={`translate(0 ${(at(x + w / 2, y, high)[1] - at(x + w / 2, y, EAVES)[1]).toFixed(2)})`}><g {...growUp(crown, at(x + w / 2, y, EAVES)[1])}>
          <Prism on={at} ground={polygon(x + w / 2, y + w / 2, w * 0.515, 8)} z0={EAVES - 1} z1={EAVES + TOWER.octagon} fill={BRICK} dark={BRICK_D} light={BRICK_L} top={BRICK_D} line={3.2}>
            {(sides) => sides.map(({ from: a, to: b }) => {
              const wall = wallOf(at, a, b);
              if (wall(1, 0)[0] - wall(0, 0)[0] < 5) return null; // seen from its edge
              return (
                <React.Fragment key={a[0]}>
                  {[0.28, 0.72].map((u) => <Line key={u} dots={arch(wall, u, EAVES + 4, EAVES + 15.4, 0.15).map((p): Dot => p)} fill={GLASS} stroke={INK} width={0.9} />)}
                  <Line dots={[wall(0.04, EAVES + 1.6), wall(0.96, EAVES + 1.6)]} isOpen stroke={STONE} width={1.7} cap="butt" />
                  <Line dots={[wall(0.04, EAVES + 19.4), wall(0.96, EAVES + 19.4)]} isOpen stroke={STONE} width={2.4} cap="butt" />{[0.14, 0.38, 0.62, 0.86].map((u) => <Line key={u} dots={[wall(u, EAVES + 18.5), wall(u, EAVES + 20.3)]} isOpen stroke={BRICK_D} width={0.9} />)}
                </React.Fragment>
              );
            })}
          </Prism>
          {swell > 0.01 && <g {...growFrom(swell, cx, low)}><Dome cx={cx} low={low} size={1} /></g>}
        </g></g>
      )}
      <Block on={at} at={[x, y, 0]} size={[w, w, high]} tones={brick} line={3.8} inner={1.3} />
      {high > 8 && Array.from({ length: TOWER.floors }, (_, i) => {
        const glow = lamp(t + i * 40 + x, 260);
        const hasClock = i === TOWER.floors - 1;
        return (
          <React.Fragment key={i}>
            <Storey on={onRight} u0={y} z0={i * TOWER.storey} isDark glow={glow * 0.8} hasWindow={!hasClock} />
            <Storey on={onFront} u0={x} z0={i * TOWER.storey} glow={glow} hasWindow={!hasClock} />
          </React.Fragment>
        );
      })}
      {climb > 0.9 && <><WallClock on={right} u={y + w / 2} z={EAVES - 9.6} r={6.6 * soft(climb, 0.9, 1)} hour={hour} face="#E3E7EF" /><WallClock on={front} u={x + w / 2} z={EAVES - 9.6} r={6.6 * soft(climb, 0.9, 1)} hour={hour} /></>}
      {high > 8 && <><Line dots={[onFront(x, 1.6), onFront(x + w, 1.6)]} isOpen stroke={STONE_D} width={2.6} cap="butt" /><Line dots={[onRight(y, 1.6), onRight(y + w, 1.6)]} isOpen stroke="#94835F" width={2.6} cap="butt" /></>}
    </>
  ) : null;
};

/** The long nave behind: tall windows between buttresses under one steep tiled roof. */
const Nave = () => {
  const { x0, x1, y0, y1, eaves, ridge } = NAVE;
  const middle = (x0 + x1) / 2;
  const [right, slope] = [sideWall(at, x1), (y: number, k: number): Dot => at(middle + (x1 + 1.6 - middle) * k, y, ridge + (eaves - 1 - ridge) * k)];
  return (
    <>
      <Block on={at} at={[x0, y0, 0]} size={[x1 - x0, y1 - y0, eaves]} tones={brick} line={3.6} inner={1.2} />
      {[0, 1, 2, 3].map((i) => <React.Fragment key={i}><Line dots={arch(right, 29 + i * 10.4, 8, 44, 2.3, 1.5)} fill={GLASS} stroke={INK} width={1.1} /><Line dots={[right(29 + i * 10.4, 9), right(29 + i * 10.4, 41)]} isOpen stroke={BRICK_D} width={0.8} /></React.Fragment>)}
      {[1, 2, 3].map((i) => <Block key={i} on={at} at={[x1, 22.6 + i * 10.4, 0]} size={[2.6, 2.4, 36]} tones={{ ...brick, front: BRICK }} line={1.8} inner={0.7} />)}
      <Line dots={[at(x0 - 1.6, y0 - 1, eaves - 1), at(middle, y0 - 1, ridge), at(middle, y1, ridge), at(x1 + 1.6, y1, eaves - 1), at(x1 + 1.6, y0 - 1, eaves - 1)]} fill={BRICK} stroke={INK} width={3.4} />
      <Line dots={[slope(y0 - 1, 0), slope(y1, 0), slope(y1, 1), slope(y0 - 1, 1)]} fill={TILE} stroke={INK} width={1.3} />
      {[1, 2, 3, 4, 5].map((i) => <Line key={i} dots={[slope(y0, i / 6), slope(y1 - 1, i / 6)]} isOpen stroke={TILE_D} width={0.9} />)}{[0.1, 0.4, 0.72].map((k, i) => <Line key={k} dots={[slope(20 + i * 12, k), slope(20 + i * 12, k + 0.13)]} isOpen stroke={TILE_D} width={0.9} />)}
      {[0.3, 0.62].map((k, i) => <Line key={k} dots={[slope(33 + i * 11, k), slope(37 + i * 11, k), slope(37 + i * 11, k + 0.1), slope(33 + i * 11, k + 0.1)]} fill={INK} />)}
      {/* west front between the towers: portal, window over it, gable */}
      <Line dots={arch(frontWall(at, y0), -20.5, 26, 44, 5, 1.6)} fill={GLASS} stroke={INK} width={1.4} />{[-22.5, -18.5].map((u) => <Line key={u} dots={[at(u, y0, 27), at(u, y0, 40)]} isOpen stroke={BRICK_L} width={0.8} />)}
      <Line dots={arch(frontWall(at, y0), -20.5, 0, 21, 6.4, 1.5)} fill={STONE} stroke={INK} width={1.4} /><Line dots={arch(frontWall(at, y0), -20.5, 0, 17, 4.2, 1.5)} fill="#7B4A2A" stroke={INK} width={1.1} /><Line dots={[at(-20.5, y0, 0), at(-20.5, y0, 16)]} isOpen stroke={INK} width={0.9} />
    </>
  );
};

/** A row of peaks far away: light flank left, blue flank right, snow on top. */
const PEAKS: [x: number, z: number][] = [[-86, 8], [-72, 50], [-60, 38], [-40, 58], [-14, 40], [14, 56], [26, 46], [44, 78], [58, 56], [68, 64], [83, 8]];
const Alps = () => {
  const y = 74;
  const [on, foot] = [frontWall(at, y), 0];
  return (
    <>
      <Line dots={[on(-87, foot), ...PEAKS.map(([x, z]) => on(x, z)), on(84, foot)]} fill="#B7CBEA" stroke={INK} width={3} />
      {PEAKS.map(([x, z], i) => {
        const next = PEAKS[i + 1];
        const before = PEAKS[i - 1];
        if (!next || !before || z < next[1] || z < before[1]) return null;
        const down = (to: [number, number], k: number): Dot => on(x + (to[0] - x) * k, z + (to[1] - z) * k);
        const hang = Math.min(0.6, 12 / (z - Math.min(next[1], before[1])));
        return (
          <React.Fragment key={x}>
            <Line dots={[on(x, z - 0.8), down(next, 0.97), on(next[0] - 1, 2), on(x + 1, 2), on(x - 3, z * 0.55), on(x + 2, z * 0.76)]} fill="#8FA9D2" />
            <Line dots={[on(x, z - 1), down(before, hang), on(x - 3.6, z - 13), on(x - 0.6, z - 9), on(x + 2.6, z - 14.4), down(next, hang)]} fill={PAPER} stroke="#6F8CBD" width={0.8} />
          </React.Fragment>
        );
      })}
      <Line dots={[on(-86, 1), on(-86, 9), ...Array.from({ length: 22 }, (_, i) => on(-82 + i * 7.4, 12 + Math.sin(i * 1.9) * 3)), on(82, 7), on(82, 1)]} fill="#8CCB9C" stroke={INK} width={1.6} />
    </>
  );
};

/** The tram: two cars joined by bellows, blue with a white band, driver's window to the right. */
const TRAM = { y: -25, deep: 9.4, high: 18, car: 32 };
const Tram = ({ x, t }: { x: number; t: number }) => {
  const front = frontWall(at, TRAM.y);
  const { high, car, y, deep } = TRAM;
  const end = x + car * 2 + 3;
  return (
    <>
      <Line dots={[at(x, y - 1, 0), at(end, y - 1, 0), at(end + 3, y + deep, 0), at(x + 3, y + deep, 0)]} fill={INK} opacity={0.2} />
      <Block on={at} at={[x + car - 1, y + 1, 2.4]} size={[5, deep - 2, high - 4]} tones={{ top: "#4C5463", front: "#3A4254", right: INK, left: INK, back: INK, bottom: INK }} line={2} inner={0.8} />
      {[0, 1].map((c) => {
        const x0 = x + c * (car + 3);
        return (
          <g key={c}>
            <Block on={at} at={[x0, y, 1.4]} size={[car, deep, high]} tones={{ ...tonesOf(BLUE, BLUE_D, "#DDE3EE"), bottom: INK }} line={3} inner={1.1} />
            <Line dots={rect(front, x0 + 0.5, 6.2, x0 + car - 0.5, 8)} fill={PAPER} /><Line dots={rect(front, x0 + 0.5, 1.8, x0 + car - 0.5, 3)} fill={BLUE_D} />
            {(c ? [1.6, 7.6, 20.4] : [1.6, 13.4, 19.6, 25.6]).map((u) => <Line key={u} dots={rect(front, x0 + u, 9.4, x0 + u + 5, 16.4)} fill={GLASS} stroke={INK} width={0.9} />)}
            {(c ? [1.6, 7.6, 20.4] : [1.6, 13.4, 19.6, 25.6]).map((u) => <Line key={u} dots={[front(x0 + u + 1, 11), front(x0 + u + 3.4, 15.8)]} isOpen stroke={BLUE_L} width={0.9} />)}
            {(() => { const u = c ? 13.6 : 7.4; return <><Line dots={rect(front, x0 + u, 2.6, x0 + u + 5.6, 16.6)} fill={PAPER_D} stroke={INK} width={0.9} />{[0.7, 3.1].map((v) => <Line key={v} dots={rect(front, x0 + u + v, 5.4, x0 + u + v + 1.8, 15.6)} fill={GLASS} />)}<Line dots={[front(x0 + u + 2.8, 2.6), front(x0 + u + 2.8, 16.6)]} isOpen stroke={INK} width={0.7} /></>; })()}
            <Line dots={[front(x0 + 1.4, 18), front(x0 + car - 1.6, 18)]} isOpen stroke={BLUE_L} width={1} />
          </g>
        );
      })}
      {(() => { const nose = sideWall(at, end - 0.02); return <><Line dots={rect(nose, y + 1.4, 8.6, y + deep - 1.4, 16.6)} fill={GLASS} stroke={INK} width={0.9} />{[2, 7.2].map((v) => <Line key={v} dots={rect(nose, y + v - 0.5, 4, y + v + 0.7, 6)} fill={YELLOW_L} stroke={INK} width={0.6} />)}</>; })()}
      {/* collector on the roof */}
      <Block on={at} at={[x + 13, y + 2, high + 1.4]} size={[9, 5, 1.8]} tones={tonesOf("#B9C3D2", "#76839A", "#E8ECF3")} line={1.8} inner={0.7} />
      <Line dots={[at(x + 16, y + 4.6, high + 3), at(x + 21, y + 4.6, high + 7), at(x + 16.6, y + 4.6, high + 10.4 + Math.sin(t / 19) * 0.3)]} isOpen stroke={INK} width={2.8} /><Line dots={[at(x + 16, y + 4.6, high + 3), at(x + 21, y + 4.6, high + 7), at(x + 16.6, y + 4.6, high + 10.4 + Math.sin(t / 19) * 0.3)]} isOpen stroke={RED} width={1.1} /><Line dots={[at(x + 13.4, y + 4.6, high + 10.8 + Math.sin(t / 19) * 0.3), at(x + 19.8, y + 4.6, high + 10.8 + Math.sin(t / 19) * 0.3)]} isOpen stroke={INK} width={2.2} />
    </>
  );
};

/** A maypole: blue and white winding up the pole, a wreath, guild signs without words. */
const Maypole = ({ t }: { t: number }) => {
  const [x, foot] = at(70, -4, 0);
  const tall = 112;
  const sway = Math.sin(t / 30) * 1.4;
  return (
    <g transform={`translate(${f(x)} ${f(foot)})`} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="3" cy="0.4" rx="10" ry="2.6" fill={INK} opacity="0.2" /><path d="M-6.4 0.6 L-5 -5 H5 L6.4 0.6 Q0 3 -6.4 0.6 Z" fill={STONE} stroke={INK} strokeWidth="2.4" /><path d="M1.6 -4 H4.2 L5.2 0 Q3.6 0.9 1.6 1.1 Z" fill={STONE_D} />
      <path d={`M-2.6 -5 L-1.7 ${-tall} H1.7 L2.6 -5 Z`} fill={PAPER} stroke={INK} strokeWidth="2.4" />
      {Array.from({ length: 14 }, (_, i) => { const y0 = -9 - i * 7.2; const w = 2.5 - 0.8 * (-y0 / tall); return <path key={i} d={`M${f(-w)} ${f(y0)} L${f(w)} ${f(y0 - 3.4)} V${f(y0 - 6.4)} L${f(-w)} ${f(y0 - 3)} Z`} fill={BLUE} />; })}
      {[[-46, 12.6, 0], [-66, 11, 1], [-85, 9, 2]].map(([z, w, k]) => (
        <g key={z} transform={`translate(0 ${z})`}>
          <path d={`M${-w} 0 H${w}`} stroke={INK} strokeWidth="3" /><path d={`M${-w + 0.4} 0 H${w - 0.4}`} stroke="#B97A3E" strokeWidth="1.2" />
          {[-1, 1].map((s) => (
            <g key={s} transform={`translate(${f(s * (w - 3.6))} 1) rotate(${f(Math.sin(t / 26 + s + k) * 3)})`}>
              <path d="M-3.8 1 H3.8 V7 Q3.8 9.8 0 10.8 Q-3.8 9.8 -3.8 7 Z" fill={[YELLOW, PAPER, RED][(k + (s > 0 ? 1 : 0)) % 3]} stroke={INK} strokeWidth="1.5" />
              {[<path key="p" d="M-1.8 3.2 H1.8 M0 3.2 V8.2" stroke={INK} strokeWidth="1.2" />, <circle key="c" cy="5.4" r="1.9" fill="none" stroke={RED_D} strokeWidth="1.2" />, <path key="h" d="M-2 6.8 L0 3 L2 6.8 Z" fill={PAPER} stroke={INK} strokeWidth="0.8" />][(k + (s > 0 ? 1 : 0)) % 3]}
            </g>
          ))}
        </g>
      ))}
      <g transform={`translate(0 -98) rotate(${f(sway)} 0 -4)`}><ellipse rx="7.4" ry="2.7" fill="none" stroke={INK} strokeWidth="4.8" /><ellipse rx="7.4" ry="2.7" fill="none" stroke={GREEN} strokeWidth="2.4" /><ellipse rx="7.4" ry="2.7" fill="none" stroke="#7ED6A3" strokeWidth="1.1" strokeDasharray="1.3 2.8" />{[-6, 0, 6].map((u) => <path key={u} d={`M${u} ${u ? 1.6 : 2.7} l-0.9 5.6 M${u} ${u ? 1.6 : 2.7} l1.3 5`} stroke={u ? BLUE : RED} strokeWidth="1.3" />)}</g>
      <path d={`M0 ${-tall} V${-tall - 3}`} stroke={INK} strokeWidth="2.6" /><circle cy={-tall - 3.6} r="2.4" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
    </g>
  );
};

export const MunichObject: Draw = ({ t }) => {
  const [alps, nave, pole, tram] = [soft(t, 0, 24), soft(t, 4, 26), soft(t, 20, 38), soft(t, 24, 40)];
  const ride = -85 + toAndFro(t - 34, 190) * 99;
  const [poleX, poleY] = at(70, -4, 0);
  return (
    <>
      <Cloud t={t} x={79} y={14} size={0.56} /><Cloud t={t + 50} x={164} y={24} size={0.62} pace={76} />
      <Bird t={t} x={152} y={52} size={0.9} /><Bird t={t + 14} x={140} y={44} size={0.7} />
      <PlateBase on={at} box={[-88, -34, 84, 78]} top="#D8DCE4" front="#AEB6C4" right="#7F899A">
        {Array.from({ length: 11 }, (_, i) => -78 + i * 16).filter((x) => x < 80).map((x) => <Line key={x} dots={[at(x, -11, 0), at(x + 3, 72, 0)]} isOpen stroke="#B9C0CD" width={1} />)}{[4, 20, 40].map((y) => <Line key={y} dots={[at(-87, y, 0), at(83, y, 0)]} isOpen stroke="#B9C0CD" width={1} />)}
        <Line dots={[at(-87, -31, 0), at(83, -31, 0), at(83, -13, 0), at(-87, -13, 0)]} fill="#A3ACBB" />
        {[-26.6, -18.4].map((y) => <React.Fragment key={y}><Line dots={[at(-87, y, 0), at(83, y, 0)]} isOpen stroke={INK} width={2} cap="butt" /><Line dots={[at(-87, y, 0), at(83, y, 0)]} isOpen stroke={PAPER_D} width={0.8} cap="butt" /></React.Fragment>)}
      </PlateBase>
      <g {...growUp(alps, at(0, 74, 0)[1])}><Alps /></g>
      <g {...growUp(nave, at(0, 12, 0)[1])}><Nave /></g>
      {TOWERS.map((x, i) => <ChurchTower key={x} x={x} t={t} from={6 + i * 7} />)}
      <RoundTreeAt x={50} y={14} t={t} from={14} size={1} /><RoundTreeAt x={-77} y={6} t={t} from={18} size={1.1} />
      <g {...growFrom(pole, poleX, poleY)}><Maypole t={t} /></g>
      <g {...growFrom(tram, ...at(-54, -24, 0))}><Tram x={ride} t={t} /></g>
    </>
  );
};
const RoundTreeAt = ({ x, y, t, from, size }: { x: number; y: number; t: number; from: number; size: number }) => <g {...growFrom(soft(t, from, from + 16), ...at(x, y, 0))}><RoundTree at={at(x, y, 0)} t={t} size={size} tones={[GREEN, GREEN_D, "#7ED6A3"]} /></g>;
