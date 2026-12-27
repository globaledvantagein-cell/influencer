import React from "react";
import { blend, lamp, soft } from "./calm";
import { Beam, Bird, Cloud, PlateBase, Prism, Waves, frontWall, rect, sideWall, tonesOf, type Wall } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, reach } from "./objectStyle";
import { createView } from "./paperShapes";
import { Block, Line } from "./SolidParts";
import { type Space, growFrom, growUp } from "./solidShapes";

/**
 * Hamburg: the harbour as a model. The Elbphilharmonie's glass wave stands on its brick warehouse and catches the light
 * pane by pane; a gantry crane carries a container from the quay to a ship that rides the swell, and later back again.
 */
const [BRICK, BRICK_D, BRICK_L] = ["#B5523C", "#84372A", "#D9826A"];
const [STONE, STONE_D, STONE_L] = ["#CDD3DE", "#929CAE", "#E8ECF3"];
const [NAVY, NAVY_D] = ["#2B3F70", "#1B294D"];
const [GLASS, GLASS_D, GLASS_L] = ["#8FB4EA", "#5D86C8", "#D6E6FF"];
const f = (n: number) => n.toFixed(2);
const at = createView({ tilt: 15, far: 900, at: [101, 168], turn: 16, zoom: 0.98 });

/* the concert hall */
const HALL = { x0: -89, x1: -17, y0: 10, y1: 54, quay: 7, brick: 50, plaza: 56 };
/** The roof line along the front (`k` 0..1 from left to right): hollow sails between high corners. */
const sail = (k: number, tips: [number, number][], hollow: number) => {
  const i = Math.max(1, tips.findIndex(([u]) => u >= k));
  const [[u0, z0], [u1, z1]] = [tips[i - 1], tips[i]];
  const p = (k - u0) / (u1 - u0);
  return z0 + (z1 - z0) * p - Math.sin(Math.PI * p) * hollow * (u1 - u0);
};
const FRONT_TIPS: [number, number][] = [[0, 126], [0.38, 105], [0.72, 109], [1, 117]];
const SIDE_TIPS: [number, number][] = [[0, 117], [1, 111]];
const roofFront = (k: number) => sail(k, FRONT_TIPS, 30);
const roofSide = (k: number) => sail(k, SIDE_TIPS, 15);
const curve = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count);

/** The glass skin of one side: panes that follow the roof, some with a white rounded opening, light running over them. */
const Skin: React.FC<{ on: Wall; from: number; to: number; cols: number; roof: (k: number) => number; t: number; isDark?: boolean }> = ({ on, from, to, cols, roof, t, isDark }) => {
  const [rows, step] = [7, (to - from) / cols];
  return (
    <>
      {Array.from({ length: cols }, (_, c) => Array.from({ length: rows }, (_, r) => {
        const [k0, k1] = [c / cols + 0.018, (c + 1) / cols - 0.018];
        const z0 = HALL.plaza + 2 + r * 9.2;
        const [a, b] = [Math.min(z0 + 7.6, roof(k0) - 3.4), Math.min(z0 + 7.6, roof(k1) - 3.4)];
        if (a < z0 + 2 && b < z0 + 2) return null;
        const u0 = from + k0 * (to - from);
        const u1 = from + k1 * (to - from);
        const shine = soft(Math.sin(t / 24 - c * 0.42 - r * 0.3 + (isDark ? 2 : 0)), 0.35, 1);
        const isWarm = (c * 7 + r * 5) % 9 === 0;
        const tone = blend(isWarm ? 0.75 : ((c * 3 + r * 5) % 4) / 5, isDark ? GLASS_D : GLASS, isWarm ? YELLOW_L : GLASS_L);
        const hasOpening = !isDark && (c * 5 + r * 3) % 7 === 2 && Math.min(a, b) > z0 + 7;
        return (
          <React.Fragment key={`${c}-${r}`}>
            <Line dots={[on(u0, z0), on(u0, Math.max(z0, a)), on(u1, Math.max(z0, b)), on(u1, z0)]} fill={blend(shine * 0.8, tone, PAPER)} />
            {hasOpening && (() => { const bow = Array.from({ length: 9 }, (_, i): [number, number] => { const q = (i / 8) * 2 - 1; return [(u0 + u1) / 2 + q * step * 0.47, z0 + 1 + 4.6 * q * q]; }); return <><Line dots={[...bow.map(([u, z]) => on(u, z)), on(u1, z0 + 7.4), on(u0, z0 + 7.4)]} fill={NAVY} /><Line dots={bow.map(([u, z]) => on(u, z))} isOpen stroke={PAPER} width={1.3} /></>; })()}
          </React.Fragment>
        );
      }))}
    </>
  );
};
const Warehouse = ({ t }: { t: number }) => {
  const { x0, x1, y0, y1, quay, brick } = HALL;
  const [front, right] = [frontWall(at, y0), sideWall(at, x1)];
  return (
    <>
      <Block on={at} at={[x0, y0, quay]} size={[x1 - x0, y1 - y0, brick - quay]} tones={tonesOf(BRICK, BRICK_D, BRICK_L)} line={4} inner={1.4} />
      {[front, right].map((on, s) => {
        const [from, cols, gap] = s ? [y0 + 3.4, 5, 8.4] : [x0 + 4.2, 9, 7.6];
        return (
          <React.Fragment key={s}>
            {[0, 1, 2, 3, 4].map((r) => <Line key={r} dots={[on(from - 2.4, 13.3 + r * 7.4), on(from + gap * cols - 3, 13.3 + r * 7.4)]} isOpen stroke={s ? "#6F2C21" : BRICK_D} width={0.7} />)}
            {Array.from({ length: cols }, (_, c) => [0, 1, 2, 3, 4].map((r) => <Line key={`${c}-${r}`} dots={rect(on, from + c * gap, 14.4 + r * 7.4, from + c * gap + 3.4, 17.8 + r * 7.4)} fill={blend(soft(lamp(t + ((c * 3 + r * 7) % 10) * 31, 310), 0.3, 1), NAVY_D, "#FFD970")} stroke={INK} width={0.8} />))}
          </React.Fragment>
        );
      })}
      <Line dots={rect(front, -57, quay, -45, 20)} fill={PAPER} stroke={INK} width={1.4} /><Line dots={rect(front, -55, quay, -47, 18)} fill={NAVY} stroke={INK} width={0.9} /><Line dots={[front(-51, quay), front(-51, 18)]} isOpen stroke={PAPER} width={0.9} />
      {/* open terrace between brick and glass */}
      <Block on={at} at={[x0 + 2, y0 + 2, brick]} size={[x1 - x0 - 4, y1 - y0 - 4, HALL.plaza - brick]} tones={{ ...tonesOf(NAVY, NAVY_D, NAVY), top: NAVY }} line={2.4} inner={0.8} />
      {Array.from({ length: 13 }, (_, i) => x0 + 5 + i * 5.2).map((x) => <Line key={x} dots={[at(x, y0 + 2, brick + 0.8), at(x, y0 + 2, HALL.plaza - 0.4)]} isOpen stroke={i2(x) ? "#FFE3A0" : GLASS_L} width={1.5} />)}
    </>
  );
};
const i2 = (x: number) => Math.round(x * 5) % 3 === 0;
const GlassWave = ({ t }: { t: number }) => {
  const { x0, x1, y0, y1, plaza } = HALL;
  const [front, right] = [frontWall(at, y0), sideWall(at, x1)];
  const ks = curve(36);
  const frontTop = ks.map((k) => front(x0 + k * (x1 - x0), roofFront(k)));
  const sideTop = ks.map((k) => right(y0 + k * (y1 - y0), roofSide(k)));
  const backTop = ks.map((k) => at(x0 + k * (x1 - x0), y1, roofFront(k)));
  return (
    <>
      <Line dots={[...frontTop, ...sideTop, ...[...backTop].reverse()]} fill={PAPER_D} stroke={INK} width={2.4} />
      {[0.22, 0.44, 0.66, 0.88].map((q) => <Line key={q} dots={ks.filter((k) => k < 0.6).map((k) => at(x0 + k * (x1 - x0), y0 + q * (y1 - y0), roofFront(k)))} isOpen stroke="#AEBBD2" width={0.9} />)}
      <Line dots={[...sideTop, right(y1, plaza), right(y0, plaza)]} fill="#46669E" stroke={INK} width={4} /><Line dots={[...frontTop, front(x1, plaza), front(x0, plaza)]} fill="#6C93CF" stroke={INK} width={4} />
      <Skin on={right} from={y0} to={y1} cols={7} roof={roofSide} t={t} isDark /><Skin on={front} from={x0} to={x1} cols={13} roof={roofFront} t={t} />
      <Line dots={sideTop} isOpen stroke={INK} width={4.6} /><Line dots={frontTop} isOpen stroke={INK} width={4.6} /><Line dots={sideTop} isOpen stroke={STONE} width={1.7} /><Line dots={frontTop} isOpen stroke={PAPER} width={1.9} />
      <Line dots={[front(x0, plaza), front(x1, plaza), right(y1, plaza)]} isOpen stroke={INK} width={3.6} /><Line dots={[front(x0, plaza + 0.3), front(x1, plaza + 0.3), right(y1, plaza + 0.3)]} isOpen stroke={PAPER} width={1.4} /><Line dots={[front(x1, plaza), front(x1, 116)]} isOpen stroke={INK} width={1.4} />
    </>
  );
};

/* a container: 10 wide, 22 long (away from us), 9.4 high */
const BOX = { wide: 10, long: 22, high: 9.4 };
const Container: React.FC<{ on: Space; x: number; y: number; z: number; tones: [string, string, string]; line?: number }> = ({ on, x, y, z, tones: [fill, dark, light], line = 2.4 }) => {
  const [front, right] = [frontWall(on, y), sideWall(on, x + BOX.wide)];
  return (
    <>
      <Block on={on} at={[x, y, z]} size={[BOX.wide, BOX.long, BOX.high]} tones={tonesOf(fill, dark, light)} line={line} inner={1} />
      {[0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((k) => <Line key={k} dots={[right(y + k * BOX.long, z + 1.2), right(y + k * BOX.long, z + BOX.high - 1.2)]} isOpen stroke={INK} width={0.6} />)}
      <Line dots={[front(x + 5, z + 0.8), front(x + 5, z + BOX.high - 0.8)]} isOpen stroke={INK} width={0.9} />{[3.4, 6.6].map((u) => <Line key={u} dots={[front(x + u, z + 1.2), front(x + u, z + BOX.high - 1.2)]} isOpen stroke={light} width={0.8} />)}{[3.4, 6.6].map((u) => <Line key={u} dots={[front(x + u - 0.7, z + 3.8), front(x + u + 0.9, z + 3.8)]} isOpen stroke={INK} width={0.9} />)}
    </>
  );
};
const [REDS, YELLOWS, BLUES, GREENS, GREYS]: [string, string, string][] = [[RED, RED_D, "#F4767B"], [YELLOW, YELLOW_D, YELLOW_L], [BLUE, BLUE_D, BLUE_L], [GREEN, GREEN_D, "#7ED6A3"], ["#D8DEE8", "#9AA5B8", PAPER]];

/* the ship lies along the quay with its bow to us; the crane reaches across it */
const SHIP = { x: 43, deck: 17, bay: -7 };
const slot = (i: number) => SHIP.x + 1.4 + i * 10.6;
const HULL: [number, number][] = [[SHIP.x + 17, -28], [SHIP.x + 26, -21], [SHIP.x + 34, -9], [SHIP.x + 34, 52], [SHIP.x, 52], [SHIP.x, -9], [SHIP.x + 8, -21]];
const ShipBack = ({ on, t }: { on: Space; t: number }) => {
  const bridge = frontWall(on, 38);
  return (
    <>
      <Prism on={on} ground={HULL} z0={0} z1={6} narrow={1.03} fill={RED} dark={RED_D} light="#F4767B" line={3} />
      <Prism on={on} ground={HULL} z0={6} z1={SHIP.deck} narrow={1.05} fill={NAVY} dark={NAVY_D} light="#4A64A0" top={STONE_D} line={2.2} />
      <Line dots={HULL.slice(0, 3).map(([x, y]) => on(x + (x - SHIP.x - 17) * 0.04, y - 0.8, 14.4))} isOpen stroke={PAPER} width={1.2} />
      <Line dots={[on(SHIP.x + 24, -23.6, 12.4), on(SHIP.x + 24, -23.6, 9.4), on(SHIP.x + 22.6, -24.6, 9.8)]} isOpen stroke={STONE} width={1.2} />
      {/* bridge house at the stern */}
      <Block on={on} at={[SHIP.x + 3, 38, SHIP.deck]} size={[28, 10, 36]} tones={tonesOf(PAPER, "#C3CBDA", PAPER)} line={3} inner={1.1} />
      <Block on={on} at={[SHIP.x + 13, 40, SHIP.deck + 41]} size={[9, 7, 8]} tones={tonesOf(RED, RED_D, "#F4767B")} line={2.4} inner={0.9} />
      <Block on={on} at={[SHIP.x - 1, 36.6, SHIP.deck + 34]} size={[36, 11, 7]} tones={tonesOf(PAPER, "#C3CBDA", PAPER)} line={2.8} inner={1} />
      {[0, 1, 2, 3, 4].map((i) => <Line key={i} dots={rect(frontWall(on, 36.6), SHIP.x + 1 + i * 6.6, SHIP.deck + 35.8, SHIP.x + 6.2 + i * 6.6, SHIP.deck + 39.4)} fill={blend(lamp(t + i * 30, 240), NAVY, "#FFD970")} stroke={INK} width={0.8} />)}
      {[0, 1, 2, 3].map((i) => <Line key={i} dots={rect(bridge, SHIP.x + 6 + i * 6, SHIP.deck + 28.4, SHIP.x + 8.6 + i * 6, SHIP.deck + 31)} fill={NAVY} stroke={INK} width={0.7} />)}
      {/* bays of containers, the one at the back first */}
      {[0, 1, 2].map((i) => [0, 1].map((r) => <Container key={`${i}-${r}`} on={on} x={slot(i)} y={15.6} z={SHIP.deck + r * BOX.high} tones={[[GREENS, YELLOWS, REDS], [BLUES, GREYS, GREENS]][r][i]} line={2} />))}
      {[0, 1].map((r) => [0, 1, 2].map((i) => <Container key={`${i}-${r}`} on={on} x={slot(i)} y={SHIP.bay} z={SHIP.deck + r * BOX.high} tones={[[REDS, BLUES, YELLOWS], [YELLOWS, GREYS, BLUES]][r][i]} />))}
    </>
  );
};

/* the gantry crane; it stands with four legs on the quay, its beam runs at y = 4 */
const CRANE = { x0: 0, x1: 27, front: -7.6, back: 17, beam: 73, apex: 98, mid: 4 };
const Legs = ({ y, tone }: { y: number; tone: string }) => {
  const { x0, x1, beam } = CRANE;
  const q = HALL.quay;
  return (
    <>
      <Beam dots={[at(x0 + 2, y, 34), at(x1 - 1, y, beam)]} tone={tone} width={1.5} />
      <Beam dots={[at(x0, y, 33), at(x1, y, 33)]} tone={tone} />
      {[[x0, x0 + 2], [x1, x1 - 1]].map(([low, high]) => <Beam key={low} dots={[at(low, y, q + 3), at(high, y, beam + 2)]} tone={tone} width={3} />)}
      {[x0, x1].map((x) => <g key={x}><Block on={at} at={[x - 4.4, y - 1.4, q + 1.4]} size={[8.8, 2.8, 3]} tones={tonesOf(YELLOW, YELLOW_D, YELLOW_L)} line={2} inner={0.8} />{[-2.6, 2.6].map((u) => { const [cx, cy] = at(x + u, y - 1.5, q + 1.5); return <circle key={u} cx={f(cx)} cy={f(cy)} r="1.6" fill={STONE_D} stroke={INK} strokeWidth="1.3" />; })}</g>)}
    </>
  );
};
const LOOP = 420;
export const HamburgObject: Draw = ({ t }) => {
  const [hall, wave, crane, ship] = [soft(t, 0, 20), soft(t, 14, 38), soft(t, 10, 32), soft(t, 14, 34)];
  const swell = Math.sin(t / 26) * 1.1;
  /* everything of the ship rides on the swell, the line where it meets the water stays */
  const onShip: Space = (x, y, z = 0) => at(x, y, z > 0.1 ? z + swell : z);
  /* one round: over to the ship, set down, wait; then the same way back */
  const c = Math.max(0, t - 38) % LOOP;
  const ride = reach(c, [0, 38, 92, 244, 298], [0, 0, 1, 1, 0]);
  const low = reach(c, [0, 8, 44, 82, 114, 122, 152, 180, 206, 214, 250, 288, 320, 328, 358, 388, 414], [1, 1, 0, 0, 1, 1, 0.45, 0.45, 1, 1, 0, 0, 1, 1, 0.45, 0.45, 1]);
  const isAboard = c >= 116 && c < 212;
  const isAshore = c < 8 || c >= 322;
  const from = { x: 8.5, z: HALL.quay };
  const to = { x: slot(1), z: SHIP.deck + 2 * BOX.high + swell };
  const hookX = from.x + (to.x - from.x) * ride;
  const rest = ride > 0.5 ? to.z : from.z;
  const hookZ = 52 + (rest - 52) * low; // underside of the container that hangs here
  const boxY = SHIP.bay;
  const { beam, apex, mid } = CRANE;
  const trolley = hookX + BOX.wide / 2;
  const Hung = <Container on={at} x={isAshore ? from.x : isAboard ? to.x : hookX} y={boxY} z={isAshore ? from.z : isAboard ? to.z : hookZ} tones={GREENS} />;
  const top = hookZ + BOX.high;
  return (
    <>
      <Cloud t={t} x={150} y={26} size={0.8} /><Cloud t={t + 70} x={92} y={20} size={0.5} pace={80} />
      <Bird t={t} x={70} y={34} size={0.9} wide={6} /><Bird t={t + 20} x={176} y={56} size={0.8} />
      <PlateBase on={at} box={[-92, -36, 86, 60]} top={BLUE} front={BLUE_D} right="#1A3FA0" high={6}>
        <Waves on={at} box={[-92, -36, 42, -17]} t={t} rows={3} tones={[BLUE_L, "#4C86F5"]} /><Waves on={at} box={[36, -36, 86, 60]} t={t + 40} rows={9} tones={[BLUE_L, "#4C86F5"]} />
        <Line dots={[at(-91, -35.2, -1.8), at(85, -35.2, -1.8)]} isOpen stroke={BLUE_L} width={1.1} opacity={0.7} />
      </PlateBase>
      <g {...growFrom(ship, ...at(SHIP.x + 17, 8, 0))}>
        <Line dots={[at(SHIP.x + 17, -32, 0), at(SHIP.x + 29.4, -23.6, 0), at(SHIP.x + 37.4, -10, 0), at(SHIP.x + 37.4, 54, 0), at(SHIP.x - 2, 54, 0), at(SHIP.x - 2, -10, 0), at(SHIP.x + 5.6, -23.6, 0)]} fill={PAPER} opacity={0.85} />
        <ShipBack on={onShip} t={t} />
        {isAboard && Hung}
      </g>
      {/* quay with its wall, rails and bollards */}
      <Block on={at} at={[-92, -17, 0]} size={[128, 77, HALL.quay]} tones={tonesOf("#AEB7C6", "#7F899A", STONE_L)} line={3.2} inner={1.3} />
      {Array.from({ length: 9 }, (_, i) => -80 + i * 14).map((x) => <Line key={x} dots={[at(x, -17, 0.8), at(x, -17, 6)]} isOpen stroke="#8390A5" width={0.9} />)}{[CRANE.front, CRANE.back].map((y) => <Line key={y} dots={[at(-10, y, HALL.quay), at(35, y, HALL.quay)]} isOpen stroke={STONE_D} width={1.7} />)}
      {[-84, -58, -32, -8].map((x) => { const [u, v] = at(x, -13.4, HALL.quay); return <g key={x} transform={`translate(${f(u)} ${f(v)})`}><path d="M-1.8 0.4 V-3.6 H1.8 V0.4 Z" fill={NAVY} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" /><ellipse cy="-3.8" rx="2.9" ry="1.2" fill="#4A64A0" stroke={INK} strokeWidth="1.3" /></g>; })}
      <g {...growUp(hall, at(HALL.x0, HALL.y0, HALL.quay)[1])}><Warehouse t={t} />{wave > 0.01 && <g {...growUp(wave, at(-50, HALL.y0, HALL.plaza)[1])}><GlassWave t={t} /></g>}</g>
      <g {...growUp(crane, at(CRANE.x0, CRANE.front, HALL.quay)[1])}>
        <Legs y={CRANE.back} tone={RED_D} />
        <Beam dots={[at(CRANE.x0 + 2, CRANE.back, beam), at(CRANE.x0 + 2, CRANE.front, beam)]} tone={RED_D} /><Beam dots={[at(CRANE.x1 - 1, CRANE.back, beam), at(CRANE.x1 - 1, CRANE.front, beam)]} tone={RED_D} />
        {isAshore && <g {...growFrom(soft(t, 18, 32), ...at(from.x + 5, boxY, from.z))}>{Hung}</g>}
        {!isAshore && !isAboard && Hung}
        {/* spreader on its ropes */}
        {[[-4, -5], [4, 5]].map(([a, b]) => <Line key={a} dots={[at(trolley + a, mid, beam - 1), at(trolley + b, mid, top + 1.6)]} isOpen stroke={INK} width={1} />)}
        <Block on={at} at={[hookX - 0.4, boxY + 1, top]} size={[BOX.wide + 0.8, BOX.long - 2, 1.8]} tones={tonesOf(YELLOW, YELLOW_D, YELLOW_L)} line={1.8} inner={0.7} />
        <Legs y={CRANE.front} tone={RED} />
        {/* beam over quay and ship, its mast and stays */}
        {[[CRANE.x0 - 14, 0], [44, 0], [80, 0]].map(([x]) => <Line key={x} dots={[at(12, mid, apex), at(x, mid, beam + 4)]} isOpen stroke={INK} width={1.8} />)}
        <Beam dots={[at(CRANE.x0 + 2, mid, beam + 3), at(12, mid, apex)]} /><Beam dots={[at(CRANE.x1 - 1, mid, beam + 3), at(12, mid, apex)]} />
        <Block on={at} at={[CRANE.x0 - 16, mid - 2, beam]} size={[100, 4, 4.4]} tones={tonesOf(RED, RED_D, "#F4767B")} line={2.8} inner={1} />
        {Array.from({ length: 13 }, (_, i) => -12 + i * 7.4).map((x) => <Line key={x} dots={[at(x, mid - 2, beam + 0.6), at(x + 3.7, mid - 2, beam + 3.8), at(x + 7.2, mid - 2, beam + 0.6)]} isOpen stroke={RED_D} width={1} />)}
        <Block on={at} at={[CRANE.x0 - 14, mid - 4, beam + 3.4]} size={[13, 8, 9]} tones={tonesOf(STONE, STONE_D, STONE_L)} line={2.4} inner={0.9} /><Line dots={rect(frontWall(at, mid - 4), CRANE.x0 - 11.6, beam + 6.6, CRANE.x0 - 6, beam + 10.4)} fill={NAVY} stroke={INK} width={0.8} />
        <Block on={at} at={[trolley - 6, mid - 3.4, beam - 3]} size={[12, 6.8, 3]} tones={tonesOf(YELLOW, YELLOW_D, YELLOW_L)} line={2} inner={0.8} /><Block on={at} at={[trolley + 6.6, mid - 3.4, beam - 7.4]} size={[6, 6, 7]} tones={tonesOf(PAPER, STONE_D, PAPER)} line={2} inner={0.8} /><Line dots={rect(frontWall(at, mid - 3.4), trolley + 7.6, beam - 6, trolley + 11.6, beam - 2.8)} fill={GLASS_D} />
        {(() => { const [u, v] = at(12, mid, apex + 1.6); return <circle cx={f(u)} cy={f(v)} r="2.5" fill={blend(lamp(t, 62), RED_D, "#FF5A60")} stroke={INK} strokeWidth="1.5" />; })()}
      </g>
      <Launch t={t} arrive={soft(t, 22, 38)} />
    </>
  );
};
/** A small harbour launch at the quay; it lies on its ropes and drifts a little. */
const Launch = ({ t, arrive }: { t: number; arrive: number }) => {
  const [x, y, bob] = [-58 + Math.sin(t / 47) * 5, -31, Math.sin(t / 21 + 1) * 0.5];
  const on: Space = (u, v, z = 0) => at(u, v, z > 0.1 ? z + bob : z);
  const deck: [number, number][] = [[x, y], [x + 26, y], [x + 35, y + 4.6], [x + 26, y + 9.2], [x, y + 9.2]];
  return (
    <g {...growFrom(arrive, ...at(x + 16, y, 0))}>
      <Line dots={[at(x - 2, y - 1.4, 0), at(x + 28, y - 1.4, 0), at(x + 38, y + 4.6, 0), at(x + 27, y + 11, 0), at(x - 2, y + 11, 0)]} fill={PAPER} opacity={0.85} />
      <Prism on={on} ground={deck} z0={0} z1={6} narrow={1.06} fill={GREEN_D} dark="#0E5A33" light={GREEN} top="#D8A86A" line={2.8} />
      <Line dots={[on(x - 0.6, y - 0.3, 4.6), on(x + 27, y - 0.3, 4.6), on(x + 36, y + 4.4, 4.6)]} isOpen stroke={PAPER} width={1.1} />
      <Block on={on} at={[x + 3, y + 1.6, 6]} size={[17, 6, 7]} tones={tonesOf(PAPER, "#C3CBDA", PAPER)} line={2.4} inner={0.8} />{[4.6, 9.6, 14.6].map((u) => <Line key={u} dots={rect(frontWall(on, y + 1.6), x + u, 8.4, x + u + 3.8, 11.6)} fill={NAVY} stroke={INK} width={0.8} />)}
      <Block on={on} at={[x + 2, y + 1, 13]} size={[19.4, 7.2, 1.6]} tones={tonesOf(RED, RED_D, "#F4767B")} line={1.9} inner={0.7} />
    </g>
  );
};
