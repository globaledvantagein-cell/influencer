import React from "react";
import { blend, loop, puff, soft } from "./calm";
import { Pane, PlateBase, arch, frontWall, rect, sideWall, tonesOf, type Wall } from "./cityParts";
import { BLUE, BLUE_D, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, SKY, YELLOW, YELLOW_L } from "./objectStyle";
import { type Dot, createView, ring } from "./paperShapes";
import { Block, Line, Tube } from "./SolidParts";
import { type Space, curveDots, growFrom } from "./solidShapes";

/**
 * Flat: a Berlin tenement house of the years round 1900, built storey by storey: rusticated ground floor with a shop and
 * an arched street door, the ornate first floor with pediments and an iron balcony, a plainer second floor with a cat on
 * the sill, a dentil cornice, a slate mansard with dormers, and the bare brick fire wall at the side. Lamps come on room by
 * room, then the hanging sign turns over from its red lines to a green tick.
 */
const [STUCCO, STUCCO_D, STUCCO_L] = ["#F6E3B4", "#D9BC7C", "#FFF4D6"];
const [STONE, STONE_D] = ["#D9C39A", "#B79C6B"];
const [SLATE, SLATE_D, SLATE_L] = ["#4B5872", "#333D52", "#7787A6"];
const [BRICK, BRICK_D] = ["#B5583F", "#8C3F2D"];
const [WOOD, WOOD_D] = ["#8A5A3A", "#5E3A22"];
const f = (n: number) => n.toFixed(2);
const at = createView({ tilt: 13, far: 800, at: [106, 174], turn: 24, zoom: 1.25 });

const [X0, X1, Y0, Y1] = [-46, 38, 0, 36];
const FLOORS = [0, 32, 61, 85, 109]; // where the storeys and the roof begin and end
const START = [0, 8, 14, 20];
const TRIM = tonesOf(PAPER, "#C9CFDB", "#FFFFFF");
const SILL = "#D5DAE4";

/** Geraniums in a box under a window. */
const FlowerBox = ({ on, u, z, wide, t }: { on: Wall; u: number; z: number; wide: number; t: number }) => (
  <>
    {Array.from({ length: Math.round(wide / 3.4) }, (_, i) => u + 1.7 + i * 3.4).map((x, i) => <React.Fragment key={x}><Line dots={ring(...on(x, z + 0.6), 2.4, 12)} fill={i % 2 ? GREEN_D : GREEN} stroke={INK} width={0.9} /><Line dots={ring(...on(x + Math.sin(t / 22 + i * 1.7) * 0.3, z + 2.6), 1.6, 12)} fill={i % 2 ? YELLOW : RED} stroke={INK} width={0.8} /></React.Fragment>)}
    <Line dots={rect(on, u - 0.6, z - 3.6, u + wide + 0.6, z)} fill={WOOD} stroke={INK} width={1.5} /><Line dots={[on(u + 0.4, z - 1), on(u + wide - 1, z - 1)]} isOpen stroke="#C08A5A" width={0.8} />
  </>
);
/** Curtains that show when the lamp is on. */
const Curtains = ({ on, u, z, wide, high, glow }: { on: Wall; u: number; z: number; wide: number; high: number; glow: number }) => (
  <>{[0, 1].map((k) => { const [a, b, c] = k ? [wide - 0.4, wide - 3.8, wide - 1.4] : [0.4, 3.8, 1.4]; return <Line key={k} dots={[on(u + a, z + high - 0.4), on(u + b, z + high - 0.4), on(u + b * 0.8 + a * 0.2, z + high * 0.55), on(u + c, z + high * 0.2), on(u + a, z + high * 0.2)]} fill={blend(glow, "#8FB0DE", PAPER)} />; })}</>
);

export const FlatObject: Draw = ({ t }) => {
  const up = START.map((from) => soft(t, from, from + 21));
  /** Height on the growing house: every storey pushes up those above it. */
  const heightAt = (z: number) => up.reduce((sum, p, i) => sum + p * Math.max(0, i === 3 ? z - FLOORS[3] : Math.min(z, FLOORS[i + 1]) - FLOORS[i]), 0);
  const on: Space = (x, y, z = 0) => at(x, y, heightAt(z));
  const [front, side] = [frontWall(on, Y0), sideWall(on, X1)];
  const lamp = (from: number) => soft(t, from, from + 14);
  const live = soft(t, 50, 69);
  const is = (i: number) => up[i] > 0.12; // a storey shows its parts as soon as there is room for them
  const roof = (x: number, y: number, k: number): Dot => { const [mx, my] = [(X0 + X1) / 2, (Y0 + Y1) / 2]; const [wx, wy] = [(X1 - X0) / 2 + 2, (Y1 - Y0) / 2 + 2]; const s = 1 - 0.09 * k; const sy = 1 - 0.36 * k; return on(mx + (x - mx) * (wx / ((X1 - X0) / 2)) * s, my + (y - my) * (wy / ((Y1 - Y0) / 2)) * sy, FLOORS[3] + 4 + 21 * k); };
  const slope = (x: number, k: number, lift = 0): Dot => { const [a, b] = roof(x, Y0, k); return [a, b - lift]; };
  const pedestal = (z: number) => <Block on={on} at={[X0 - 2, Y0 - 2, z]} size={[X1 - X0 + 4, Y1 + 2, 3]} tones={TRIM} line={2.6} inner={0.9} />;
  const wall = (i: number, fill: string, dark: string) => (
    <>
      <Line dots={[on(X0, Y0, FLOORS[i]), on(X0, Y0, FLOORS[i + 1]), on(X1, Y0, FLOORS[i + 1]), on(X1, Y1, FLOORS[i + 1]), on(X1, Y1, FLOORS[i]), on(X1, Y0, FLOORS[i])]} fill={fill} stroke={INK} width={4.4} />
      <Line dots={rect(side, Y0, FLOORS[i], Y1, FLOORS[i + 1])} fill={BRICK} stroke={INK} width={1.4} />
      {is(i) && Array.from({ length: Math.floor((FLOORS[i + 1] - FLOORS[i]) / 4.6) }, (_, r) => FLOORS[i] + 4.6 * (r + 1)).map((z, r) => <React.Fragment key={z}><Line dots={[side(Y0 + 5, z), side(Y1 - 0.6, z)]} isOpen stroke={BRICK_D} width={0.9} />{[0, 1, 2].map((k) => <Line key={k} dots={[side(9 + k * 10 + (r % 2) * 5, z), side(9 + k * 10 + (r % 2) * 5, z - 4.6)]} isOpen stroke={BRICK_D} width={0.8} />)}</React.Fragment>)}
      <Line dots={rect(side, Y0 + 0.4, FLOORS[i] + 0.4, Y0 + 4.6, FLOORS[i + 1] - 0.4)} fill={dark} />
    </>
  );
  const [wx, wy] = [[-37.5, -11.5, 14.5], 14]; // left edges of the windows, their width
  const turn = soft(t, 48, 67) * Math.PI;
  const sign = (u: number, z: number, d = 0): Dot => at(X0 - 14 + u * Math.cos(turn) + d * Math.sin(turn), -1 + u * Math.sin(turn) - d * Math.cos(turn), z);
  const signUp = soft(t, 30, 44);
  const isBlank = Math.cos(turn) > 0;
  const drift = loop(t, 56, 150);
  const [treeX, treeY] = at(54, -14);
  const smoke = on(-24, 20, FLOORS[4] + 20);
  return (
    <>
      <PlateBase on={at} box={[-72, -36, 66, 42]} top="#D3D9E4" front="#9AA5B8" right="#7C8799" high={5}>
        <Line dots={[at(-72, -36), at(66, -36), at(66, -25), at(-72, -25)]} fill="#7B8597" /><Line dots={[at(-72, -25), at(66, -25)]} isOpen stroke={PAPER} width={2.6} /><Line dots={[at(-72, -24), at(66, -24)]} isOpen stroke="#8A95A9" width={1} />
        {[-56, -38, -20, -2, 16, 34, 52].map((x) => <Line key={x} dots={[at(x, -24), at(x, -2)]} isOpen stroke="#B4BECD" width={1} />)}<Line dots={[at(-72, -13), at(66, -13)]} isOpen stroke="#B4BECD" width={1} />
        {[-60, -30, 0, 30].map((x) => <Line key={x} dots={[at(x, -31.4), at(x + 13, -31.4)]} isOpen stroke={PAPER} width={1.6} />)}
        <Line dots={[at(X0, -3), at(X1, -3), at(X1 + 10, 4), at(X1 + 10, Y1), at(X1, Y1)]} fill={INK} opacity={0.17} />
      </PlateBase>

      {/* ground floor: stone blocks, cellar lights, shop, street door with bells */}
      {wall(0, STONE, STONE_D)}
      {is(0) && <>
        <Line dots={rect(front, X0 + 0.6, 0.4, X1 - 0.4, 5)} fill={STONE_D} />
        {[5, 11.6, 18.2, 24.8].map((z, r) => <React.Fragment key={z}><Line dots={[front(X0 + 1, z), front(X1 - 0.6, z)]} isOpen stroke="#9E8250" width={1.1} />{[-43, 1, 4, 30, 34].map((x, i) => <Line key={x} dots={[front(x + ((r + i) % 2) * 2, z), front(x + ((r + i) % 2) * 2, z + 6.6)]} isOpen stroke="#9E8250" width={0.9} />)}</React.Fragment>)}
        {[-34, -14].map((x) => <React.Fragment key={x}><Line dots={rect(front, x, 1, x + 9, 4)} fill={INK} /><Line dots={[1.8, 4.5, 7.2].map((u) => front(x + u, 2.5))} isOpen stroke={GREY} width={0.9} dash="0.8 3" /></React.Fragment>)}
        {/* shop window with loaves, its door, a striped awning */}
        <Line dots={rect(front, -40, 5.6, -1, 27)} fill={WOOD} stroke={INK} width={2.2} />
        <Line dots={rect(front, -38, 8, -14, 25)} fill={blend(lamp(24), SKY, YELLOW_L)} stroke={INK} width={1.3} /><Line dots={rect(front, -11.4, 6.4, -3, 25)} fill={blend(lamp(24), SKY, YELLOW_L)} stroke={INK} width={1.3} />
        <Line dots={[front(-38, 11), front(-14, 11)]} isOpen stroke={WOOD_D} width={1.6} />
        {[-34, -26, -18].map((x, i) => <Line key={x} dots={Array.from({ length: 9 }, (_, k): Dot => front(x - 3 + k * 0.75, 11.6 + Math.sin((k / 8) * Math.PI) * 4.6))} fill={["#C98B4A", "#A9672F", "#C98B4A"][i]} stroke={INK} width={1.1} />)}
        <Line dots={[front(-37, 9), front(-31, 9), front(-26, 24), front(-32, 24)]} fill={PAPER} opacity={0.35} /><Line dots={rect(front, -11.4, 6.4, -3, 12)} fill={WOOD_D} stroke={INK} width={1} /><Line dots={ring(...front(-10, 15), 0.9, 10)} fill={YELLOW} stroke={INK} width={0.6} />
        {(() => {
          const [x0, wide, count] = [-42, 43 / 9, 9];
          const cloth = (x: number, k: number, z = 0): Dot => on(x, Y0 - 9 * k, 29 - 7 * k - z);
          const tongue = (i: number) => Array.from({ length: 7 }, (_, k): Dot => cloth(x0 + (i + k / 6) * wide, 1, 1.6 + Math.sin((k / 6) * Math.PI) * 2.4));
          return (
            <>
              <Line dots={[cloth(x0, 0), cloth(x0 + 43, 0), cloth(x0 + 43, 1), ...Array.from({ length: count }, (_, i) => tongue(count - 1 - i).reverse()).flat(), cloth(x0, 1)]} fill={BLUE} stroke={INK} width={3.4} />
              {Array.from({ length: count }, (_, i) => { const [a, b] = [x0 + i * wide, x0 + (i + 1) * wide]; return <React.Fragment key={i}><Line dots={[cloth(a, 0), cloth(b, 0), cloth(b, 1), cloth(a, 1)]} fill={i % 2 ? PAPER : BLUE} stroke={INK} width={0.5} /><Line dots={[cloth(a, 1), cloth(b, 1), ...tongue(i).reverse()]} fill={i % 2 ? PAPER_D : BLUE_D} stroke={INK} width={0.9} /></React.Fragment>; })}
            </>
          );
        })()}
        {/* street door: stone arch with keystone, fanlight, two leaves with panels, step */}
        <Line dots={arch(front, 17.4, 1, 28, 10.4)} fill={PAPER} stroke={INK} width={2} /><Line dots={arch(front, 17.4, 1, 25.4, 7.8)} fill={GREEN} stroke={INK} width={1.6} />
        <Line dots={[...arch(front, 17.4, 17.6, 24.8, 7.2)]} fill={blend(lamp(26), "#3E6FC4", "#FFD970")} stroke={INK} width={1} />{[-4.6, 0, 4.6].map((u) => <Line key={u} dots={[front(17.4, 17.6), front(17.4 + u, u ? 22.4 : 24.6)]} isOpen stroke={INK} width={0.9} />)}
        <Line dots={[front(17.4, 1), front(17.4, 17.6)]} isOpen stroke={INK} width={1.1} />{[[10.9, 3], [18.8, 3], [10.9, 10.4], [18.8, 10.4]].map(([u, z]) => <Line key={`${u}${z}`} dots={rect(front, u, z, u + 5, z + 5.4)} fill={GREEN_D} stroke={INK} width={0.8} />)}<Line dots={ring(...front(18.4, 9.2), 1, 12)} fill={YELLOW} stroke={INK} width={0.7} />
        <Line dots={[front(15.8, 24.4), front(15, 30), front(19.8, 30), front(19, 24.4)]} fill={PAPER_D} stroke={INK} width={1.2} />
        <Block on={at} at={[6, -5, 0]} size={[23, 5, 1.8]} tones={tonesOf(PAPER_D, "#A9B3C4", PAPER)} line={1.8} inner={0.7} />
        <Line dots={rect(front, 30.2, 11, 35, 20)} fill={GREY} stroke={INK} width={1.3} />{[13, 15.2, 17.4].map((z, i) => <React.Fragment key={z}><Line dots={[front(31, z), front(33, z)]} isOpen stroke={PAPER} width={1} /><Line dots={ring(...front(34, z), 0.7, 10)} fill={i === 1 ? blend(live, INK, YELLOW) : INK} /></React.Fragment>)}
      </>}
      {/* first floor: pilasters, pediments, balcony */}
      {wall(1, STUCCO, STUCCO_D)}
      {pedestal(FLOORS[1] - 3)}
      {is(1) && <>
        {[-44.6, -19, 6.4, 33.6].map((x) => <React.Fragment key={x}><Line dots={rect(front, x, 32.4, x + 3.4, 57)} fill={PAPER} stroke={INK} width={1.1} /><Line dots={[front(x - 0.8, 56.6), front(x + 4.2, 56.6)]} isOpen stroke={INK} width={2.2} /></React.Fragment>)}
        {[0, 2].map((i) => <React.Fragment key={i}><Pane on={front} u={wx[i]} z={37} wide={wy} high={15} glow={lamp(28 + i * 2)} glass="#3E6FC4" line={1.4} hasShine={false} /><Curtains on={front} u={wx[i]} z={37} wide={wy} high={15} glow={lamp(28 + i * 2)} /></React.Fragment>)}
        <Pane on={front} u={wx[1]} z={32.6} wide={wy} high={19.6} glow={lamp(30)} glass="#3E6FC4" line={1.4} />
        {wx.map((u) => <React.Fragment key={u}><Line dots={[front(u - 2.6, 54), front(u + wy / 2, 59.6), front(u + wy + 2.6, 54)]} fill={PAPER} stroke={INK} width={1.8} /><Line dots={[front(u + 4, 55.2), front(u + wy / 2, 57.4), front(u + wy - 4, 55.2)]} fill={PAPER_D} /></React.Fragment>)}
        <FlowerBox on={front} u={wx[0]} z={37} wide={wy} t={t} />
        {/* balcony: slab on brackets, an iron rail in front of the glass door */}
        {[-12.6, 2.4].map((x) => <Line key={x} dots={[on(x, 0, 31), on(x, -8, 31), on(x, -6, 28.4), on(x, 0, 25)]} fill={PAPER_D} stroke={INK} width={1.4} />)}
        <Block on={on} at={[-16, -10, 31]} size={[23, 10, 2.2]} tones={TRIM} line={2.2} inner={0.8} />
        {Array.from({ length: 8 }, (_, i) => -15 + i * 3).map((x, i) => <Line key={x} dots={i % 2 ? curveDots([on(x, -9.4, 33), on(x + 1.1, -9.4, 35.6), on(x - 1.1, -9.4, 38.6), on(x, -9.4, 41.4)], 4) : [on(x, -9.4, 33), on(x, -9.4, 41.6)]} isOpen stroke={INK} width={1.4} />)}
        {[0, 3, 6].map((y) => <Line key={y} dots={[on(6.4, -9 + y, 33), on(6.4, -9 + y, 41.6)]} isOpen stroke={INK} width={1.2} />)}
        <Line dots={[on(-15.4, -9.4, 41.8), on(6.4, -9.4, 41.8), on(6.4, 0, 41.8)]} isOpen stroke={INK} width={2.4} />
        {[-14, -10.8, 1, 4.2].map((x, i) => <Line key={x} dots={ring(...on(x + Math.sin(t / 25 + i) * 0.3, -9.4, 43.2), 2.6, 14)} fill={i % 2 ? GREEN_D : GREEN} stroke={INK} width={1} />)}{[-12.6, 2.8].map((x) => <Line key={x} dots={ring(...on(x, -9.4, 45), 1.5, 12)} fill={RED} stroke={INK} width={0.8} />)}
      </>}
      {/* second floor: plain windows, the cat on the middle sill, a small window in the fire wall */}
      {wall(2, STUCCO, STUCCO_D)}
      {pedestal(FLOORS[2] - 2)}
      {is(2) && <>
        {wx.map((u, i) => <React.Fragment key={u}><Line dots={rect(front, u - 2, 64.4, u + wy + 2, 82.6)} fill={STUCCO_L} stroke={STUCCO_D} width={1} /><Pane on={front} u={u} z={66.4} wide={wy} high={14.4} glow={lamp([38, 35, 41][i])} glass="#3E6FC4" sill={SILL} line={1.4} hasShine={false} /><Curtains on={front} u={u} z={66.4} wide={wy} high={14.4} glow={lamp([38, 35, 41][i])} /></React.Fragment>)}
        <Pane on={side} u={16} z={67} wide={8} high={10} glow={lamp(43)} glass="#3E6FC4" sill={SILL} line={1.2} />
        {(() => { const [x, y] = front(-4.6, 65.6); const wag = Math.sin(t / 24) * 2.4; return <g transform={`translate(${f(x)} ${f(y)})`} strokeLinecap="round"><path d={`M-4 -0.6 Q${f(-8 + wag)} 5 ${f(-5 + wag)} 9.6`} fill="none" stroke={INK} strokeWidth="2" /><path d="M-5 0 Q-5.4 -6.6 -1 -7.2 L-1.2 -10.4 L0.8 -8.8 H3 L5 -10.4 V-6.8 Q5.6 -3 4.6 0 Z" fill={INK} /><circle cx="0.6" cy="-6.6" r="0.7" fill={YELLOW} /><circle cx="3.4" cy="-6.6" r="0.7" fill={YELLOW} /></g>; })()}
      </>}
      {/* roof: steep slate, dormers, chimneys, aerial, smoke */}
      <Line dots={[roof(X0, Y0, 0), roof(X0, Y0, 1), roof(X0, Y1, 1), roof(X1, Y1, 1), roof(X1, Y1, 0), roof(X1, Y0, 0)]} fill={SLATE} stroke={INK} width={4.4} />
      <Line dots={[roof(X0, Y0, 1), roof(X0, Y1, 1), roof(X1, Y1, 1), roof(X1, Y0, 1)]} fill={SLATE_L} stroke={INK} width={1.3} /><Line dots={[roof(X1, Y0, 0), roof(X1, Y0, 1), roof(X1, Y1, 1), roof(X1, Y1, 0)]} fill={SLATE_D} stroke={INK} width={1.3} />
      {is(3) && <>
        {[0.2, 0.4, 0.6, 0.8].map((k, r) => <React.Fragment key={k}><Line dots={[slope(X0 + 1, k), slope(X1 - 1, k)]} isOpen stroke={SLATE_L} width={1} />{Array.from({ length: 13 }, (_, i) => X0 + 4 + i * 6.4 + (r % 2) * 3.2).filter((x) => x < X1 - 1).map((x) => <Line key={x} dots={[slope(x, k - 0.2), slope(x, k)]} isOpen stroke={SLATE_D} width={0.9} />)}</React.Fragment>)}
        {[-24, 16].map((x, i) => {
          const d = (u: number, z: number, y = -2): Dot => on(x + u, y, FLOORS[3] + 4 + z);
          const curve = Array.from({ length: 9 }, (_, k): Dot => { const a = Math.PI - (k / 8) * Math.PI; return [Math.cos(a) * 7.6, 12 + Math.sin(a) * 4.4]; });
          return <React.Fragment key={x}>
            <Line dots={[d(7.6, 1), ...curve.slice(4).reverse().map(([u, z]) => d(u, z)), ...curve.slice(4).map(([u, z]) => d(u, z, 5)), d(7.6, 1, 3)]} fill={SLATE_D} stroke={INK} width={2} />
            <Line dots={[d(-7.6, 1), ...curve.map(([u, z]) => d(u, z)), d(7.6, 1)]} fill={PAPER} stroke={INK} width={2.2} />
            <Pane on={(u, z) => d(u, z)} u={-4.6} z={3} wide={9.2} high={9} glow={lamp(44 + i * 3)} glass="#3E6FC4" line={1.2} hasShine={false} />
          </React.Fragment>;
        })}
        {[[-28, 14], [14, 20]].map(([x, h]) => <React.Fragment key={x}><Block on={on} at={[x, 18, FLOORS[4]]} size={[9, 7, h - 6]} tones={tonesOf(BRICK, BRICK_D, "#D98468")} line={2.6} inner={0.9} /><Block on={on} at={[x - 1, 17, FLOORS[4] + h - 6]} size={[11, 9, 2]} tones={TRIM} line={2} inner={0.7} />{[2.6, 6.6].map((u) => <Line key={u} dots={rect(frontWall(on, 21), x + u - 1.2, FLOORS[4] + h - 4, x + u + 1.2, FLOORS[4] + h)} fill={RED} stroke={INK} width={1.4} />)}</React.Fragment>)}
        <Line dots={[on(-4, 18, FLOORS[4]), on(-4, 18, FLOORS[4] + 15)]} isOpen stroke={INK} width={1.8} />{[13, 10].map((z, i) => <Line key={z} dots={[on(-9 + i, 18, FLOORS[4] + z), on(1 - i, 18, FLOORS[4] + z)]} isOpen stroke={INK} width={1.5} />)}
      </>}
      {/* main cornice with dentils and its gutter */}
      <Block on={on} at={[X0 - 4, Y0 - 5, FLOORS[3]]} size={[X1 - X0 + 8, Y1 + 5, 4]} tones={TRIM} line={3.4} inner={1.1} />
      {up[3] > 0.3 && Array.from({ length: 17 }, (_, i) => X0 + 1 + i * 5).map((x) => <Line key={x} dots={rect(frontWall(on, Y0 - 1), x, FLOORS[3] - 2.6, x + 2.4, FLOORS[3] - 0.2)} fill={PAPER} stroke={INK} width={0.8} />)}
      {[0, 1, 2].map((i) => { const p = loop(t + 60, i * 40, 120); const there = puff(p, 0.3) * live; return there > 0.004 && <circle key={i} cx={f(smoke[0] + p * 9 + Math.sin(p * 4) * 2)} cy={f(smoke[1] - p * 11)} r={f(2 + p * 3.6)} fill={PAPER} stroke={GREY} strokeWidth="1.3" opacity={there} />; })}

      {/* the hanging sign turns over: red lines, then a tick */}
      {signUp > 0 && <g {...growFrom(signUp, ...at(X0, -1, 55))}>
        <Tube dots={[at(X0, -1, 55), at(X0 - 26, -1, 55)]} fill="#5E6B82" light="#9FB0CC" width={1.8} line={1.4} /><Line dots={curveDots([at(X0, -1, 45), at(X0 - 5, -1, 47), at(X0 - 8, -1, 54.4)], 6)} isOpen stroke={INK} width={1.8} /><Line dots={ring(...at(X0 - 26, -1, 55), 1.7, 14)} fill={YELLOW} stroke={INK} width={1.1} />
        {[-7, 7].map((u) => <Line key={u} dots={[sign(u * Math.cos(turn), 50), at(X0 - 14 + u * Math.cos(turn), -1 + u * Math.sin(turn), 54.4)]} isOpen stroke={INK} width={1.4} />)}
        <Line dots={[sign(-11, 50, -0.8), sign(11, 50, -0.8), sign(11, 29, -0.8), sign(-11, 29, -0.8)]} fill={isBlank ? PAPER_D : GREEN_D} stroke={INK} width={4} />
        <Line dots={[sign(-11, 50, 0.8), sign(11, 50, 0.8), sign(11, 29, 0.8), sign(-11, 29, 0.8)]} fill={isBlank ? PAPER : GREEN} stroke={INK} width={1.8} />
        {isBlank ? [44.6, 39.6, 34.6].map((z, i) => <Line key={z} dots={[sign(-7, z, 1), sign(i === 2 ? 1.6 : 7, z, 1)]} isOpen stroke={RED} width={2.4} />)
          : <Line dots={[sign(6.4, 39.6, -1), sign(1.8, 34.4, -1), sign(-6.6, 45, -1)]} isOpen stroke={PAPER} width={3.8} />}
      </g>}

      {/* street tree with its guard, a leaf that comes down, a street lamp */}
      <g {...growFrom(soft(t, 24, 46), treeX, treeY)}>
        <g transform={`translate(${f(treeX)} ${f(treeY)})`} strokeLinejoin="round" strokeLinecap="round">
          <ellipse cx="2" cy="0.6" rx="13" ry="3.2" fill={INK} opacity="0.2" /><ellipse cx="0" cy="0.4" rx="9" ry="2.6" fill={WOOD_D} stroke={INK} strokeWidth="1.4" />
          <path d="M0 0 V-34 M0 -22 L-7 -31 M0 -25 L6 -33" stroke={INK} strokeWidth="7" /><path d="M0 -0.4 V-34 M0 -22 L-7 -31 M0 -25 L6 -33" stroke={WOOD} strokeWidth="3.4" />
          <g transform={`rotate(${f(Math.sin(t / 27) * 1.4)} 0 -28)`}><path d="M-15 -34 C-22 -39 -18 -49 -11 -49 C-11 -59 5 -62 8 -54 C17 -55 21 -44 15 -39 C17 -31 7 -27 1 -31 C-5 -26 -14 -28 -15 -34 Z" fill={GREEN} stroke={INK} strokeWidth="3.4" /><path d="M10 -52 C17 -51 18 -42 12.4 -38.6 C14 -32 6 -29.6 2 -32.8 C10 -35 12.6 -44 10 -52 Z" fill={GREEN_D} /><path d="M-12 -40 Q-12 -46 -6.6 -47 M-3 -53 Q0 -56 4 -54.6" fill="none" stroke="#7ED6A3" strokeWidth="2" /><path d="M-5 -38 q2.4 -2.6 5 0 M1 -46 q2.4 -2.6 5 0" fill="none" stroke={GREEN_D} strokeWidth="1.5" /></g>
          <path d="M-7 0 V-11 M7 0 V-11 M-2.4 1.6 V-9.4 M2.4 1.6 V-9.4 M-8 -10.6 Q0 -7.6 8 -10.6 M-8 -4.6 Q0 -1.6 8 -4.6" fill="none" stroke={INK} strokeWidth="1.7" />
          {t > 60 && <path d="M0 -3 Q3.4 -1 0 3 Q-3.4 -1 0 -3 Z" fill={YELLOW} stroke={INK} strokeWidth="1.1" transform={`translate(${f(-9 + Math.sin(drift * 9) * 5)} ${f(-26 + drift * 25)}) rotate(${f(drift * 260)}) scale(${f(puff(drift, 0.12) > 0 ? Math.min(1, puff(drift, 0.12) * 3) : 0)})`} />}
        </g>
      </g>
      {/* a clipped box tree in a tub beside the shop */}
      <g {...growFrom(soft(t, 10, 28), ...at(-59, -14))}>
        {(() => { const [x, y] = at(-59, -14); return (
          <g transform={`translate(${f(x)} ${f(y)})`} strokeLinejoin="round" strokeLinecap="round">
            <ellipse cx="2" cy="0.4" rx="8" ry="2.2" fill={INK} opacity="0.22" /><path d="M0 -9 V-15" stroke={INK} strokeWidth="4.4" /><path d="M0 -9 V-15" stroke={WOOD} strokeWidth="2" />
            <g transform={`rotate(${f(Math.sin(t / 25) * 1.2)} 0 -10)`}><circle cx="0" cy="-22" r="8.4" fill={GREEN} stroke={INK} strokeWidth="2.6" /><path d="M3 -29 A7.4 7.4 0 0 1 -3 -15.4 C3 -17 5.4 -23 3 -29 Z" fill={GREEN_D} /><path d="M-5 -22 Q-4.6 -26 -1.4 -27.4" fill="none" stroke="#7ED6A3" strokeWidth="1.8" /></g>
            <path d="M-6.4 -9.4 H6.4 L5 -0.4 Q0 1 -5 -0.4 Z" fill="#C4643B" stroke={INK} strokeWidth="2.2" /><path d="M2.6 -8.4 H5.6 L4.4 -0.8 Q3.4 -0.4 2.2 -0.2 Z" fill="#934323" /><path d="M-7 -9.6 H7" stroke={INK} strokeWidth="4" /><path d="M-7 -9.6 H7" stroke="#DB8258" strokeWidth="1.6" />
          </g>
        ); })()}
      </g>
    </>
  );
};
