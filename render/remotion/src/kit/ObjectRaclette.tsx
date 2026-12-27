import type React from "react";
import { useId } from "react";
import { Body, Solid, Words, edge, line } from "./homeDrawing";
import { Flame } from "./homeFlame";
import { type Spot, hull, look, roundedPoints, trace } from "./homeSpace";
import { type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { PAN_IN, TRAY, bubbleAt, glowAt, isInside, leftPan, meltAt, onPlate, panPlace, panTilt, ribbonHead, ribbonTail, sizzle } from "./racletteMotion";
import { soften, tint } from "./softSteps";

/**
 * Raclette on a wooden table: device with a grooved grill plate, a glowing coil and three little pans, a plate with potatoes, gherkins and
 * pearl onions, slices of cheese on a board, a jar, a tea light and a lamp above. The movement is in racletteMotion.ts.
 */
const cam = look({ yaw: -14, pitch: 31, distance: 780, zoom: 1.02, target: [0, 20, 0], place: [100, 128] });
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const IRON = { top: "#454B57", light: "#5E6673", dark: "#2E333D" };
const STEEL = "#B9C2CF";
const WOOD = { light: "#E9C693", middle: "#D9A45F", dark: "#A8713A" };
const CHEESE = { raw: "#FFE08A", side: "#E5B64A", melted: "#FFD55E", shine: "#FFF3C4", brown: "#C9812E" };
const level = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);

/** A flat body with rounded corners that lies level: its silhouette, its top, and the strip of its front. */
const slab = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, r: number) => {
  const spots = roundedPoints(x0, z0, x1, z1, r);
  return { body: cam.silhouette([y0, y1].flatMap((y) => spots.map(([x, z]): Vec3 => [x, y, z]))), top: level(y1).round(x0, z0, x1, z1, r) };
};
const Slab = ({ of, side, top, outer = 3.6, inner = 1.2 }: { of: { body: string; top: string }; side: string; top: string; outer?: number; inner?: number }) => (
  <>
    <path d={of.body} fill={INK} {...edge(outer)} />
    <path d={of.body} fill={side} />
    <path d={of.top} fill={top} {...edge(inner)} />
  </>
);

/* ---------------------------------------------------------------- table and lamp */
const [LEFT, RIGHT, BACK, NEAR] = [-77, 77, -44, 50];
const table = cam.box([LEFT, -6, BACK], [RIGHT, 0, NEAR]);
const ground = level(0);
const Table = ({ glow }: { glow: number }) => (
  <>
    <Solid outer={5} inner={1.6} sides={[{ d: table.left, fill: WOOD.middle }, { d: table.front, fill: WOOD.dark }, { d: table.top, fill: WOOD.light }]} />
    {[-25, -6, 13, 32].map((z) => <path key={z} d={ground.line([[LEFT + 1.6, z], [RIGHT - 1.6, z]])} {...line(1, WOOD.dark)} />)}
    {[[-72, -38, 18], [-74, -2, 20], [40, -35, 26], [-30, 44, 30], [58, 6, 14], [-74, 43, 16]].map(([x, z, long]) => <path key={`${x}${z}`} d={ground.draw(`M${x} ${z} C${x + long * 0.3} ${z - 1.8} ${x + long * 0.6} ${z + 1.6} ${x + long} ${z - 0.4}`)} {...line(0.9, WOOD.middle)} />)}
    {/* light that falls from the coil onto the table in front of the device */}
    <path d={ground.draw("M-30 6 H52 C56 18 44 25 11 25 C-22 25 -34 18 -30 6 Z")} fill="#FF9A3C" opacity={0.26 * glow} />
    <path d={ground.round(-35, -36, 68, 11, 6)} fill={INK} opacity="0.16" />
  </>
);
const [LAMP_X, LAMP_Z, LAMP_Y] = [14, -14, 88];
/** A dome: a quarter of an ellipse, then the socket. */
const shade = cam.turned([...range(13).map((i): [number, number] => [14.6 * sin(rad(i * 6.4)), 21 * cos(rad(i * 6.4))]), [14.7, 3.6], [18.4, 3.2]], LAMP_X, LAMP_Z, LAMP_Y);
const rose = cam.turned([[0, 4], [2.4, 4.6]], LAMP_X, LAMP_Z, 130);
const ceiling = cam.box([LAMP_X - 24, 132.4, LAMP_Z - 9], [LAMP_X + 24, 136, LAMP_Z + 9]);
const Lamp = ({ id }: { id: string }) => {
  const [x, y] = cam.at([LAMP_X, LAMP_Y, LAMP_Z]);
  const wide = 21 * cam.scaleAt([LAMP_X, LAMP_Y, LAMP_Z]);
  const long = cam.at([LAMP_X, P_TOP, D_BACK - 2])[1] - y - 3; // it fades out before the grill
  return (
    <>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y + long}>
        <stop offset="0" stopColor="#FFE9A8" stopOpacity="0.75" />
        <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
      </linearGradient>
      <path d={`M${x - wide + 1} ${y + 1} L${x - wide - 9} ${y + long} H${x + wide + 9} L${x + wide - 1} ${y + 1} Z`} fill={`url(#${id})`} />
      <path d={cam.path([[LAMP_X, LAMP_Y + 17, LAMP_Z], [LAMP_X, 131, LAMP_Z]], true)} {...line(1.1)} />
      <Body d={rose.outline} fill={STEEL} w={2.4} />
      <Solid outer={3} inner={1} sides={[{ d: ceiling.left, fill: "#E9EDF4" }, { d: ceiling.front, fill: "#CBD3E0" }, { d: ceiling.top, fill: PAPER }]} />
      <path d={shade.ring(0.2, 0.97)} fill="#FFF3C4" {...edge(3)} />
      <path d={shade.outline} fill={INK} {...edge(3.6)} />
      <path d={shade.outline} fill={RED} />
      <path d={shade.skin(-10, 52, 0, 14.4)} fill={RED_D} />
      <path d={shade.down(138, 2.4, 12, 0.86)} {...line(1.8, "#FF8A8A")} />
      <path d={shade.skin(-10, 190, 14.7, 18.4)} fill={STEEL} {...edge(1)} />
    </>
  );
};

/* ---------------------------------------------------------------- pans */
type PanSpace = { put: (u: number, h: number, w: number) => Vec3; sheet: (h: number) => ReturnType<typeof cam.sheet> };
/** A pan standing on `place`, tipped over its left edge by `tilt` degrees; u to its right, h out of it, w towards its handle. */
const panSpace = ([x, y, z]: Vec3, tilt: number): PanSpace => {
  const [c, s] = [cos(rad(tilt)), sin(rad(tilt))];
  const put = (u: number, h: number, w: number): Vec3 => [x + u * c - h * s, y + u * s + h * c, z + w];
  return { put, sheet: (h) => cam.sheet(put(0, h, 0), [c, s, 0], [0, 0, 1]) };
};
const [HALF, DEEP, HIGH] = [10.6, 10, 3.4];
const rimSpots = roundedPoints(-HALF, -DEEP, HALF, DEEP, 3.4);
const footSpots = roundedPoints(-HALF + 1.6, -DEEP + 1.6, HALF - 1.6, DEEP - 1.6, 2.6);
const Pan = ({ space, children }: { space: PanSpace; children?: React.ReactNode }) => {
  const { put, sheet } = space;
  const all = [...rimSpots.map(([u, w]) => put(u, HIGH, w)), ...footSpots.map(([u, w]) => put(u, 0, w))].map(cam.at);
  const body = trace(hull(all));
  const handle = cam.path([put(0, 2.6, DEEP + 1), put(0, 3.6, DEEP + 20)], true);
  const grip = cam.path([put(0, 3, DEEP + 7), put(0, 3.6, DEEP + 20)], true);
  return (
    <>
      <path d={handle} {...line(4.4)} />
      <path d={body} fill={INK} {...edge(3)} />
      <path d={body} fill={IRON.dark} />
      <path d={sheet(HIGH).round(-HALF, -DEEP, HALF, DEEP, 3.4)} fill={IRON.light} {...edge(0.9)} />
      <path d={sheet(0.8).round(-HALF + 1.6, -DEEP + 1.6, HALF - 1.6, DEEP - 1.6, 2.6)} fill={IRON.dark} />
      {children}
      <path d={handle} {...line(2.2, STEEL)} />
      <path d={grip} {...line(6)} />
      <path d={grip} {...line(3.4, IRON.top)} />
      <path d={grip} {...line(0.9, "#8C95A5")} transform="translate(-0.8 -0.4)" />
    </>
  );
};
/** Cheese in a pan: a slice with sharp corners that sinks, fills the pan, bubbles and gets brown spots; `gone` = how much ran out to the left. */
const SPOTS: [number, number, number][] = [[-4.6, -3.4, 1.8], [3.6, -4.6, 1.3], [5, 2.6, 1.9], [-2.4, 4.2, 1.4], [0.6, -0.4, 1]];
const PanCheese = ({ space, melt, gone, t, seed }: { space: PanSpace; melt: number; gone: number; t: number; seed: number }) => {
  const film = <path d={space.sheet(1).draw("M6 -2.4 C2 -3.6 -4 -3 -9.4 -4 C-10 -1 -10 1.6 -9.4 4 C-4 3 2 3.8 5 1.6 C7 0.6 7.4 -1.6 6 -2.4 Z")} fill={CHEESE.side} opacity={0.75 * soften(gone, 0.3, 0.7)} />;
  if (gone > 0.985) return film;
  const [half, r] = [7.4 + 1.3 * melt, 0.3 + 3 * melt];
  const right = half - 2 * half * gone;
  const spots = roundedPoints(-half, -half + 0.4, half, half - 0.4, r).map(([u, w]): Spot => [Math.min(right + 0.5 * sin(w * 0.8), u), w + 0.3 * melt * sin(u * 0.7 + t / 13)]);
  const [low, top] = [space.sheet(0.9), space.sheet(2.6 - 0.5 * melt)];
  /** A spot gets smaller while the edge of the cheese passes it. */
  const left = (u: number) => soften(right - u, 0.6, 5);
  const rest = 1 - soften(gone, 0, 0.12);
  return (
    <>
      {film}
      <path d={low.line(spots, false)} fill={CHEESE.side} {...edge(1.5 * rest)} strokeOpacity={rest > 0.02 ? 1 : 0} />
      <path d={top.line(spots, false)} fill={tint(CHEESE.raw, CHEESE.melted, melt)} {...edge(0.7 * rest)} strokeOpacity={rest > 0.02 ? 1 : 0} />
      {melt < 0.9 && [[-3.6, -3], [3.8, -1.4], [-1.4, 3.6], [4.6, 4.2], [0.6, -5]].map(([u, w]) => <path key={u} d={top.disc(u, w, 0.8 * (1 - melt), 0.7 * (1 - melt), 32)} fill={CHEESE.side} />)}
      {SPOTS.map(([u, w, full]) => [u, w, full * soften(melt, 0.6, 1) * left(u)]).map(([u, w, size]) => size > 0.02 && <path key={u} d={top.disc(u, w, size, size * 0.75, 32)} fill={CHEESE.brown} opacity="0.75" />)}
      {gone < 0.2 && range(5).map((i) => { const size = 1.5 * bubbleAt(t, i + seed) * soften(melt, 0.35, 0.8) * (1 - soften(gone, 0, 0.18)); const [u, w] = [-5 + ((i * 37 + seed * 11) % 100) / 10, -5 + ((i * 61 + seed * 29) % 100) / 10]; return size > 0.03 && <path key={i} d={top.disc(u, w, size, size * 0.92, 32)} fill={CHEESE.shine} stroke={CHEESE.side} strokeWidth="0.5" />; })}
      {gone < 0.7 && <path d={top.line([[-half + 1.6, 4], [-half + 1.6, -half + 3], [-half + 3, -half + 1.8]])} {...line(0.9 * soften(melt, 0.2, 0.7) * (1 - soften(gone, 0.3, 0.68)) + 0.01, CHEESE.shine)} />}
    </>
  );
};

/* ---------------------------------------------------------------- the device */
const [D_LEFT, D_RIGHT, D_BACK, D_NEAR] = [-30, 52, -36, 4];
const tray = slab(D_LEFT - 3, D_BACK, D_RIGHT + 8, D_NEAR + 1, 2.4, 6.4, 2);
const [wallLeft, wallRight] = [cam.box([D_LEFT - 4, 5, D_BACK], [D_LEFT, 29, D_NEAR]), cam.box([D_RIGHT, 5, D_BACK], [D_RIGHT + 9, 29, D_NEAR])];
const [P_LEFT, P_RIGHT, P_TOP] = [D_LEFT - 6, D_RIGHT + 11, 33];
const grill = slab(P_LEFT, D_BACK - 2, P_RIGHT, D_NEAR + 3, 28.6, P_TOP, 6);
const plateTop = level(P_TOP);
const panel = cam.sheet([D_RIGHT + 4.5, 0, D_NEAR], [1, 0, 0], [0, 1, 0]);
const DeviceBack = ({ glow }: { glow: number }) => (
  <>
    {[[D_LEFT, D_NEAR - 2], [D_RIGHT + 5, D_NEAR - 2]].map(([x, z]) => { const foot = cam.turned([[0, 2.6], [3, 2.6]], x, z); return <Body key={x} d={foot.outline} fill={IRON.dark} w={2.6} />; })}
    <Slab of={tray} side="#A81F25" top={tint("#59606C", "#A2563A", 0.7 * glow)} />
    <Solid outer={3} inner={1.1} sides={[{ d: wallRight.left, fill: tint(IRON.dark, "#8E4028", glow) }, { d: wallRight.front, fill: RED }]} />
    <path d={panel.disc(0, 13, 3, 3, 44)} fill={STEEL} {...edge(1.3)} />
    <path d={panel.line([[0, 13], [1.5, 15]])} {...line(1)} />
    <path d={panel.disc(0, 21, 1.1, 1.1, 32)} fill={tint("#7A1A1E", "#FFB84D", soften(glow, 0.1, 0.5))} {...edge(0.9)} />
  </>
);
const COIL = [-1, -9].map((z) => cam.path([[D_LEFT + 1, 19.6, z], [D_RIGHT - 1, 19.6, z]], true));
const Coil = ({ glow }: { glow: number }) => (
  <>
    {COIL.map((d) => (
      <g key={d}>
        <path d={d} {...line(8, "#FF7A2E")} opacity={0.28 * glow} />
        <path d={d} {...line(3.2)} />
        <path d={d} {...line(1.7, tint("#6A5550", "#FF6A2B", glow))} />
        <path d={d} {...line(0.6, "#FFE1A0")} opacity={glow} />
      </g>
    ))}
  </>
);
/** A flat piece of food on the grill plate: its dark edge below, its face above. */
const Food = ({ x, z, turn, d, fill, side, children }: { x: number; z: number; turn: number; d: string; fill: string; side: string; children?: (on: (d: string) => string) => React.ReactNode }) => {
  const [c, s] = [cos(rad(turn)), sin(rad(turn))];
  const [low, high] = [P_TOP + 0.2, P_TOP + 2].map((y) => cam.sheet([x, y, z], [c, 0, s], [-s, 0, c]).draw(d));
  const top = cam.sheet([x, P_TOP + 2, z], [c, 0, s], [-s, 0, c]);
  return (
    <>
      <path d={`${low} ${high}`} fill={INK} {...edge(2.6)} />
      <path d={low} fill={side} {...edge(0.4)} stroke={side} />
      <path d={high} fill={fill} {...edge(0.7)} />
      {children?.(top.draw)}
    </>
  );
};
const MUSHROOM = "M-6 0.6 C-6.4 -4.6 -3 -6.6 0 -6.6 C3 -6.6 6.4 -4.6 6 0.6 C5.6 2 3.4 1.8 2.2 0.8 L2.6 5 C2.4 6.6 -2.4 6.6 -2.6 5 L-2.2 0.8 C-3.4 1.8 -5.6 2 -6 0.6 Z";
const BACON = "M-11 -2.6 C-7.6 -4.6 -4.4 -0.8 0 -2.8 C4 -4.6 7 -1 11 -2.8 L11 2.4 C7 4.2 4 0.6 0 2.4 C-4.4 4.4 -7.6 0.6 -11 2.6 Z";
const RING = "M0 -5.4 C2.6 -7 6.4 -5 5.6 -1.8 C7.4 1 5.4 5 2 4.6 C0 6.6 -4.6 6 -4.8 2.8 C-7.4 1 -6.4 -4 -3 -4.4 C-2.2 -5.4 -1 -5.8 0 -5.4 Z";
const PepperRing = ({ x, z, fill, dark, shine }: { x: number; z: number; fill: string; dark: string; shine: string }) => {
  const [low, high] = [P_TOP + 0.6, P_TOP + 2.4].map((y) => cam.sheet([x, y, z], [1, 0, 0], [0, 0, 1]).draw(RING));
  return <><path d={`${low} ${high}`} {...line(4.4)} /><path d={low} {...line(2.2, dark)} /><path d={high} {...line(2, fill)} /><path d={high} {...line(0.5, shine)} transform="translate(-0.3 -0.3)" /></>;
};
const Grill = ({ t }: { t: number }) => {
  const shake = (i: number, node: React.ReactNode) => <g key={i} transform={`translate(0 ${sizzle(t, i).toFixed(3)})`}>{node}</g>;
  const mushroom = (x: number, z: number, turn: number) => (
    <Food x={x} z={z} turn={turn} d={MUSHROOM} fill="#F6E7CC" side="#B98E5B">
      {(on) => <><path d={on("M-4.4 -0.4 C-4.4 -3.4 -2 -4.8 0 -4.8 C2 -4.8 4.4 -3.4 4.4 -0.4 C2 -2 -2 -2 -4.4 -0.4 Z")} fill="#C79C6A" /><path d={on("M0 0.4 V4.4")} {...line(0.6, "#C79C6A")} /></>}
    </Food>
  );
  const bacon = (x: number, z: number, turn: number) => (
    <Food x={x} z={z} turn={turn} d={BACON} fill="#D2483F" side="#8E2A25">
      {(on) => <><path d={on("M-10.4 -0.6 C-7.6 -2.2 -4.4 1 0 -0.6 C4 -2.2 7 0.8 10.4 -0.8")} {...line(1.3, "#FFDCC8")} /><path d={on("M-10.2 1.4 C-7.6 -0.4 -4.4 3 0 1.2 C4 -0.4 7 2.8 10.2 1.2")} {...line(0.5, "#FFB9A0")} /></>}
    </Food>
  );
  return (
    <>
      <Slab of={grill} side={IRON.dark} top={IRON.top} />
      <path d={plateTop.round(P_LEFT + 2.6, D_BACK + 0.6, P_RIGHT - 2.6, D_NEAR + 0.4, 4)} {...line(0.9, IRON.dark)} />
      {range(17).map((i) => P_LEFT + 8 + i * 5.1).map((x) => <g key={x}><path d={plateTop.line([[x, D_BACK + 4], [x, D_NEAR - 3]])} {...line(1.5, IRON.dark)} /><path d={plateTop.line([[x + 1.1, D_BACK + 4], [x + 1.1, D_NEAR - 3]])} {...line(0.6, IRON.light)} /></g>)}
      {shake(0, bacon(-10, -28, 4))}
      {shake(1, <PepperRing x={16} z={-26} fill="#FF4B45" dark={RED_D} shine="#FFC1BA" />)}
      {shake(2, mushroom(34, -26, 14))}
      {shake(3, mushroom(-24, -13, -18))}
      {shake(4, <PepperRing x={50} z={-18} fill={YELLOW} dark={YELLOW_D} shine="#FFF1BD" />)}
      {shake(5, <PepperRing x={-3} z={-11} fill="#3FBF74" dark={GREEN_D} shine="#BDF0CF" />)}
      {shake(6, bacon(20, -10, -6))}
      {shake(7, mushroom(41, -7, 24))}
    </>
  );
};

/* ---------------------------------------------------------------- the plate with the meal */
const [PX, PZ] = [-52, 23];
const Dish = () => {
  const dish = cam.turned([[0, 18.6], [3.6, 18.6]], PX, PZ);
  const round = (y: number, r: number) => range(60).map((i): Vec3 => [PX + cos(rad(i * 6)) * r, y, PZ + sin(rad(i * 6)) * r]);
  const body = cam.silhouette([...round(0.4, 12), ...round(3.6, 18.6)]);
  return (
    <>
      <path d={ground.disc(PX + 2.6, PZ + 1.8, 18.4, 18, 60)} fill={INK} opacity="0.18" />
      <path d={body} fill={INK} {...edge(3)} />
      <path d={body} fill="#CBD5E4" />
      <path d={dish.ring(3.6)} fill={PAPER} {...edge(1)} />
      <path d={dish.ring(3.6, 0.9)} {...line(0.9, "#3F7BE0")} />
      <path d={dish.ring(2.6, 0.72)} fill="#E8EDF5" />
    </>
  );
};
/** Boiled in its skin and cut in half: brown skin round a yellow face. */
const Potato = ({ u, w, size, turn }: { u: number; w: number; size: number; turn: number }) => {
  const [x, y] = cam.at([PX + u, 5.4, PZ + w]);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn}) scale(${size})`}>
      <path d="M-8 -1 C-8 -6.4 -3 -7 0.6 -6.4 C5 -6.6 8.6 -4 8.2 0 C8.4 4.6 4 6.4 0 6 C-4.4 6.4 -8 3.4 -8 -1 Z" fill="#B27A3E" {...edge(1.4 / size)} />
      <path d="M-6.6 -2 C-6.4 -5.4 -2.6 -5.8 0.6 -5.2 C4.4 -5.4 7 -3.4 6.8 -0.8 C6.6 2.4 3 3 0 2.6 C-3.6 3 -6.8 1.4 -6.6 -2 Z" fill="#FFE59A" stroke="#D8A94E" strokeWidth="0.7" />
      <path d="M-4.6 -2.6 C-3.8 -4.2 -1.6 -4.2 0 -4" {...line(0.9, "#FFF6D2")} />
      <path d="M-4 4.4 L-3.4 4.6 M1.4 4.9 L2 4.8 M5 3.4 L5.4 3" {...line(0.8, "#7F5226")} />
    </g>
  );
};
const Gherkin = ({ x, y, turn, size = 1, w = 1.5 }: { x: number; y: number; turn: number; size?: number; w?: number }) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn}) scale(${size})`}>
    <path d="M-6 0.8 C-6.4 -2.2 -2.6 -3 0.4 -2.6 C4 -2.8 6.6 -1.4 6.2 1 C5.8 3 2.4 2.8 0 2.4 C-3 3 -5.8 3 -6 0.8 Z" fill="#6E9E35" {...edge(w / size)} />
    <path d="M-5 1 C-3 2 3 1.6 5.2 1.2 C4.4 2.2 2 2 0 1.8 C-2.4 2.2 -4.4 2.2 -5 1 Z" fill="#4C7422" />
    {[[-3.6, -0.6], [-0.8, -1.4], [2.2, -1.2], [4, 0], [0.6, 0.4]].map(([u, v]) => <circle key={u} cx={u} cy={v} r="0.5" fill="#B5D67A" />)}
  </g>
);
const Meal = () => {
  const [gx, gy] = cam.at([PX + 9, 5, PZ - 9]);
  return (
    <>
      <Gherkin x={gx - 2} y={gy - 2.4} turn={-16} />
      <Gherkin x={gx + 2} y={gy + 1.4} turn={8} />
      <Potato u={-7} w={-6} size={0.92} turn={-12} />
      <Potato u={5.6} w={0.6} size={0.9} turn={10} />
      <Potato u={-5.4} w={5.6} size={0.94} turn={4} />
      {[[12, 6.4], [8.4, 10.4], [13.4, 1]].map(([u, w]) => { const [x, y] = cam.at([PX + u, 5, PZ + w]); return <g key={u}><circle cx={x} cy={y} r="2.5" fill="#FBF8EC" {...edge(1.4)} /><path d={`M${x - 1.2} ${y - 0.6} Q${x - 0.6} ${y - 1.5} ${x + 0.4} ${y - 1.4} M${x - 0.6} ${y + 1.4} Q${x + 1.2} ${y + 1.2} ${x + 1.5} ${y - 0.2}`} {...line(0.5, "#B9B79A")} /></g>; })}
    </>
  );
};
const GOAL: Vec3 = [PX - 1.4, 10, PZ];
const LAYER = "M-12 -3 C-12.4 -8 -6 -9.6 0 -8.6 C7 -9.4 12.4 -6 12.6 -1 C13.4 3 11 5 9.6 4.8 C9 8.4 6.2 8.4 5.8 5.6 C3.4 6.6 1.8 7 0.8 9.4 C-0.4 12 -3.6 11 -3.6 7.4 C-6 7.4 -8 6.4 -8.4 4.4 C-11.8 3.8 -12.4 0 -12 -3 Z";
/** Cheese that has run over the potatoes: a thick layer with round edges and drops. */
const Layer = ({ t }: { t: number }) => {
  const grown = onPlate(t);
  if (t <= 186) return null;
  const [x, y] = cam.at(GOAL);
  const size = 0.02 + 0.44 * soften(t, 186, 192) + 0.54 * grown;
  return (
    <g transform={`translate(${x.toFixed(2)} ${(y + 1.4).toFixed(2)}) scale(${(size * 0.96).toFixed(3)} ${(size * 0.84).toFixed(3)})`}>
      <path d={LAYER} fill={CHEESE.side} {...edge((2.2 / size) * Math.min(1, size * 2.4))} />
      <path d={LAYER} fill={CHEESE.melted} transform="translate(-0.3 -0.8) scale(0.96)" />
      <path d="M-9.4 -3.4 C-8.6 -6.4 -4 -7.2 -0.6 -6.6" {...line(1.4, CHEESE.shine)} />
      {[[-3.4, 0.4, 2.6, 1.5], [5.4, -3, 2, 1.2], [4.4, 2.6, 1.4, 0.9], [-7, -0.6, 1, 0.7]].map(([u, v, a, b]) => <ellipse key={u} cx={u} cy={v} rx={a} ry={b} fill={CHEESE.brown} opacity="0.72" />)}
      <path d="M-1.6 7.6 C-1.8 8.8 -1.4 9.6 -0.8 9.4" {...line(0.8, CHEESE.shine)} />
    </g>
  );
};
/** Cheese that runs from the pan over its rim and falls onto the plate; it is one stream with the cheese in the pan, so it has no line there. */
const Ribbon = ({ t, space }: { t: number; space: PanSpace }) => {
  const [head, tail] = [ribbonHead(t), ribbonTail(t)];
  if (head <= 0 || tail >= 0.85) return null;
  const [[ax, ay], [bx, by]] = [cam.at(space.put(-HALF - 0.2, HIGH - 0.4, 0)), cam.at(GOAL)];
  const [cx, cy] = cam.at(space.put(-HALF + 5 - 4.4 * soften(leftPan(t), 0.35, 0.85), 2.2 + soften(leftPan(t), 0.35, 0.85), 0));
  const RIM = 0.16; // this share of the way lies inside the pan
  const at = (s: number): Spot => { if (s < RIM) return [cx + ((ax - cx) * s) / RIM, cy + ((ay - cy) * s) / RIM]; const p = (s - RIM) / (1 - RIM); return [ax + (bx - ax) * (1 - (1 - p) ** 2), ay + (by - ay) * p]; };
  const stream = (from: number, till: number) => trace(range(25).map((i) => at(from + ((Math.max(till, from) - from) * i) / 24)), true);
  // where it meets the cheese on the plate its line ends earlier, so both are one mass
  const landed = soften(head, 0.86, 1);
  const start = Math.max(tail, Math.min(head, RIM * 0.75));
  const [d, outline] = [stream(tail, head - 0.06 * landed), stream(start, head - 0.2 * landed)];
  const wide = 1.4 + 3.6 * soften(t, 180, 192) * (1 - 0.7 * soften(t, 204, 216)) * (1 - soften(tail, 0.62, 0.86));
  const ink = (wide + 2.4) * (1 - soften(tail, 0.6, 0.8));
  return <><path d={outline} {...line(ink)} /><path d={d} {...line(wide, CHEESE.melted)} /><path d={d} {...line(wide * 0.26, CHEESE.shine)} transform={`translate(${-wide * 0.22} 0)`} /></>;
};

/* ---------------------------------------------------------------- what else stands on the table */
const board = slab(20, 25, 56, 45, 0, 2.6, 3);
const Board = () => (
  <>
    <path d={ground.round(21, 27, 59, 47, 3)} fill={INK} opacity="0.18" />
    <Slab of={board} side={WOOD.dark} top={WOOD.middle} outer={3.2} />
    <path d={level(2.6).draw("M23 30 C30 28.8 36 31 53 29.6 M23 41 C32 42.4 42 40 53 41.4")} {...line(0.8, WOOD.dark)} />
    {range(5).map((i) => {
      const one = slab(24 + i * 4.4, 28 + (i % 2) * 0.8, 36.6 + i * 4.4, 40.6 + (i % 2) * 0.8, 2.6 + i * 0.9, 4.4 + i * 0.9, 0.6);
      return <g key={i}><Slab of={one} side={CHEESE.side} top={CHEESE.raw} outer={2.2} inner={0.7} />{[[3, 4], [8, 8.4], [9.6, 3]].map(([u, w]) => <path key={u} d={level(4.4 + i * 0.9).disc(24 + i * 4.4 + u, 28 + (i % 2) * 0.8 + w, 0.8, 0.7, 32)} fill={CHEESE.side} />)}</g>;
    })}
  </>
);
const [JX, JZ] = [-60, -22];
const jar = cam.turned([[0, 6.2], [1.4, 7], [18, 7], [20.6, 5.6], [22, 5.6]], JX, JZ);
const jarLid = cam.turned([[0, 6.3], [4, 6.3]], JX, JZ, 21.6);
const Jar = () => {
  const face = cam.sheet([JX - 1.1, 10.4, JZ + 6.8], [0.97, 0, 0.24], [0, -1, 0]);
  const [x, y] = cam.at([JX, 0, JZ + 5]);
  return (
    <>
      <path d={ground.disc(JX + 2, JZ + 1.4, 8, 7.4, 48)} fill={INK} opacity="0.18" />
      <path d={jar.outline} fill={INK} {...edge(3.2)} />
      <path d={jar.outline} fill="#D6E8B4" />
      {[[-4.4, -11.6, 88], [2.6, -11.4, 91], [-0.9, -10.6, 90]].map(([u, v, turn]) => <Gherkin key={u} x={x + u} y={y + v} turn={turn} size={0.98} w={0.8} />)}
      <path d={jar.skin(-20, 200, 4.6, 14.4)} fill={PAPER} {...edge(1)} />
      <path d={jar.skin(-20, 200, 4.6, 6.2)} fill={GREEN} />
      <g transform={face.lay(0, 1)}><Words size={4.7} spacing={0}>Gurken</Words></g>
      <path d={jar.down(150, 2, 4, 0.86)} {...line(0.9, PAPER)} />
      <path d={jarLid.outline} fill={INK} {...edge(2.6)} />
      <path d={jarLid.outline} fill="#C79A2E" />
      <path d={jarLid.ring(4)} fill={YELLOW} {...edge(0.9)} />
    </>
  );
};
const [TX, TZ] = [67, 27];
const cup = cam.turned([[0, 4.8], [7, 6]], TX, TZ);
const TeaLight = ({ t }: { t: number }) => {
  const [x, y] = cam.at([TX, 5, TZ]);
  return (
    <>
      <path d={ground.disc(TX + 1.6, TZ + 1.2, 6.6, 6, 48)} fill={INK} opacity="0.18" />
      <path d={cup.outline} fill={INK} {...edge(2.8)} />
      <path d={cup.outline} fill="#7FB8F0" />
      <path d={cup.skin(-10, 60)} fill="#4F8BD0" />
      <path d={cup.ring(7)} fill="#CFE6FF" {...edge(1.1)} />
      <path d={cup.ring(5.4, 0.8)} fill="#FFF7DF" stroke="#D9C9A0" strokeWidth="0.6" />
      <path d={`M${x} ${y - 0.4} V${y - 2.6}`} {...line(0.9)} />
      <Flame x={x} y={y - 1.8} size={0.62} lean={0.5 * sin(t / 9) + 0.3 * sin(t / 4.3)} stretch={1 + 0.06 * sin(t / 5.7)} />
      <path d={cup.down(142, 1.4, 5.6, 0.86)} {...line(1, "#D9ECFF")} />
    </>
  );
};
/** Thin steam that rises from the food; it fades at both ends. */
const Steam = ({ from, high, power, t, id }: { from: Vec3; high: number; power: number; t: number; id: string }) => {
  if (power <= 0) return null;
  const [x, y] = cam.at(from);
  const middle = (s: number) => x + sin(s * 4.6 - t / 14 + from[0]) * (0.5 + 4.4 * s) + s * 3;
  const wide = (s: number) => 0.4 + 2.6 * sin(PI * s ** 0.8);
  const steps = range(25).map((i) => i / 24);
  return (
    <>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y - high}>
        <stop offset="0" stopColor={PAPER} stopOpacity="0" />
        <stop offset="0.35" stopColor={PAPER} stopOpacity={0.8 * power} />
        <stop offset="1" stopColor={PAPER} stopOpacity="0" />
      </linearGradient>
      <path d={trace([...steps.map((s): Spot => [middle(s) - wide(s), y - s * high]), ...steps.map((s): Spot => [middle(s) + wide(s), y - s * high]).reverse()])} fill={`url(#${id})`} />
    </>
  );
};

/* ---------------------------------------------------------------- all together */
export const RacletteObject: Draw = ({ t }) => {
  const id = useId();
  const glow = glowAt(t);
  const space = panSpace(panPlace(t), panTilt(t));
  const moving = <Pan space={space}><PanCheese space={space} melt={meltAt(0, t)} gone={leftPan(t)} t={t} seed={3} /></Pan>;
  const [sx, , sz] = panPlace(t);
  const lifted = panPlace(t)[1];
  return (
    <g opacity={ease(t, 0, 5)}>
      <Lamp id={`${id}lamp`} />
      <Table glow={glow} />
      <Jar />
      <DeviceBack glow={glow} />
      {[11, 38].map((x, i) => { const place = panSpace([x, TRAY, PAN_IN], 0); return <Pan key={x} space={place}><PanCheese space={place} melt={meltAt(i + 1, t)} gone={0} t={t} seed={i * 4 + 7} /></Pan>; })}
      <path d={ground.round(sx - 10, sz - 8, sx + 13, sz + 12, 4)} fill={INK} opacity={0.2 * soften(sz, 8, 20) * (1 - 0.6 * soften(lifted, 4, 34))} />
      {isInside(t) && moving}
      <Coil glow={glow} />
      <Solid outer={3} inner={1.1} sides={[{ d: wallLeft.left, fill: "#F0555A" }, { d: wallLeft.front, fill: RED }]} />
      <Grill t={t} />
      {[[-10, 34, -27, 24], [34, 34, -25, 22], [16, 34, -24, 26]].map(([x, y, z, high]) => <Steam key={x} from={[x, y, z]} high={high} power={glow} t={t} id={`${id}steam${x}`} />)}
      <Dish />
      <Meal />
      <Layer t={t} />
      <Steam from={[PX - 2, 14, PZ]} high={34} power={onPlate(t)} t={t} id={`${id}meal`} />
      <Board />
      <TeaLight t={t} />
      {!isInside(t) && moving}
      <Ribbon t={t} space={space} />
    </g>
  );
};
