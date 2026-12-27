import type React from "react";
import { Body, Rod, Solid, edge, line } from "./homeDrawing";
import { Cloud, MEADOW, Sun, gardenFor } from "./homeGarden";
import { type Spot, add, look, trace } from "./homeSpace";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { ARM, HEAD, HOLD, armAngle, dryerTurn, isHung, pieceAcross, pieceStart, pieceUp, ringHeight, turnSpeed, wind } from "./rotarydryerMotion";
import { soften, tint } from "./softSteps";

/**
 * Rotary clothes dryer on a lawn: pole in a ground sleeve, sliding ring, struts, four arms with rows of line, washing with pegs, a basket,
 * a watering can and a picket fence. Cloth is drawn point by point on a hanging surface that swings. The movement is in rotarydryerMotion.ts.
 */
const cam = look({ yaw: -13, pitch: 16, distance: 800, zoom: 1.1, target: [0, 40, 0], place: [100, 112] });
const { sin, cos, PI, max, min } = Math;
const rad = (a: number) => (a * PI) / 180;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const STEEL = "#B9C2CF";
const STEEL_D = "#7C8797";
const [LEFT, RIGHT, BACK, NEAR] = [-76, 76, -36, 42];
const { Turf, Tuft, Flower } = gardenFor(cam, { left: LEFT, right: RIGHT, back: BACK, near: NEAR, deep: 12 }, wind);
const floor = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);

/* ---------------------------------------------------------------- lawn, fence, watering can */
const Lawn = ({ open }: { open: number }) => (
  <Turf>
    <path d={floor.draw("M-74 -30 C-46 -24 -36 -8 -54 4 C-64 10 -70 8 -74 8 Z")} fill={MEADOW.light} />
    <path d={floor.draw("M74 34 C56 34 40 26 50 14 C58 6 68 10 74 8 Z")} fill={MEADOW.light} />
    <path d={floor.draw("M-74 40 C-60 30 -34 32 -20 40 Z")} fill={MEADOW.dark} opacity="0.45" />
    {/* the shade of the dryer grows while it opens */}
    <path d={floor.disc(5, 5, 7 + 43 * open, 3 + 24 * open, 60)} fill={INK} opacity="0.15" />
    <path d={floor.disc(0, 0, 8.4, 6.6, 44)} fill="#C9CED6" {...edge(1.4)} />
    <path d={floor.disc(0, 0, 5, 4, 44)} fill="#9AA3B2" />
  </Turf>
);
const hedge = cam.sheet([0, 0, -31], [1, 0, 0], [0, 1, 0]);
const PICKETS = range(12).map((i) => { const x = -69.3 + i * 12.6; return hedge.draw(`M${x - 3.2} 0.4 V20 L${x} 24.4 L${x + 3.2} 20 V0.4 Z`); });
const Fence = () => (
  <>
    {[6, 15].map((y) => <path key={y} d={hedge.rect(-74, y, 74, y + 3.2)} fill="#C5CEDC" {...edge(1.8)} />)}
    {PICKETS.map((d) => <path key={d} d={d} fill={INK} {...edge(2.8)} />)}
    {PICKETS.map((d, i) => (
      <g key={d}>
        <path d={d} fill={PAPER} />
        <path d={hedge.draw(`M${-69.3 + i * 12.6 + 1.4} 0.8 V22.4 L${-69.3 + i * 12.6 + 3.2} 20 V0.8 Z`)} fill="#D5DCE8" />
        {[7.6, 16.6].map((y) => <path key={y} d={hedge.disc(-69.3 + i * 12.6 - 0.6, y, 0.6, 0.6, 32)} fill={STEEL_D} />)}
      </g>
    ))}
  </>
);
const [CX, CZ] = [-52, 17];
const can = cam.turned([[0, 7.8], [1, 8.4], [13, 7.2], [14, 7.6]], CX, CZ);
const Can = () => {
  const spout = cam.path([[CX - 7, 3.4, CZ + 1], [CX - 13, 8, CZ + 2], [CX - 18, 16, CZ + 3]], true);
  const [a, b] = cam.at([CX - 19, 17.4, CZ + 3.2]);
  const handle = cam.path(range(25).map((i): Vec3 => { const w = rad(14 + i * 6.2); return [CX + cos(w) * 6.6, 14 + sin(w) * 8.4, CZ]; }), true);
  const grip = cam.path(range(17).map((i): Vec3 => { const w = rad(-80 + i * 10); return [CX + 7 + cos(w) * 6, 7 + sin(w) * 4.6, CZ]; }), true);
  return (
    <>
      <path d={floor.disc(CX + 4, CZ + 2, 13, 6.4, 48)} fill={INK} opacity="0.2" />
      <Rod d={spout} w={2.6} fill="#1F9C5B" shine="#7FE0A8" />
      <g transform={`translate(${a.toFixed(2)} ${b.toFixed(2)}) rotate(-34)`}>
        <Body d="M-1.4 2.2 L-4 -1.6 H4 L1.4 2.2 Z" fill="#1F9C5B" w={2.4} />
        <ellipse cx="0" cy="-1.8" rx="4" ry="1.3" fill="#BFEBD0" {...edge(1.1)} />
      </g>
      <Rod d={grip} w={1.7} fill="#17804A" />
      <path d={can.outline} fill={INK} {...edge(3.4)} />
      <path d={can.outline} fill="#1F9C5B" />
      <path d={can.skin(-10, 52, 0.4, 13.6)} fill="#17804A" />
      <path d={can.down(142, 2.4, 11.6, 0.82)} {...line(1.5, "#7FE0A8")} />
      <path d={can.ring(14, 0.8)} fill="#0F5A35" {...edge(1.1)} />
      {[3, 10.6].map((h) => <path key={h} d={can.hoop(h)} {...line(0.9, "#0F5A35")} />)}
      <Rod d={handle} w={1.7} fill="#1F9C5B" shine="#7FE0A8" />
    </>
  );
};

/* ---------------------------------------------------------------- the dryer */
const OFFSET = 3; // the joints of arms and struts sit a little outside the middle of the pole
const pole = cam.turned([[0, 2.9], [40, 2.9], [40.1, 2.2], [HEAD + 1, 2.2]], 0, 0);
const sleeve = cam.turned([[0, 4.2], [4.6, 3.8]], 0, 0);
const headCap = cam.turned([[0, 4], [3.4, 4], [5, 2.4]], 0, 0, HEAD - 1.6);
/** Place on the arm k at `s` units from its joint. */
type Frame = { on: (k: number, s: number) => Vec3; joint: (k: number, height: number) => Vec3; ring: number };
const frameAt = (t: number): Frame => {
  const [turn, up, ring] = [dryerTurn(t), rad(armAngle(t)), ringHeight(t)];
  const joint = (k: number, height: number, out = OFFSET): Vec3 => { const a = rad(45 + 90 * k + turn); return [cos(a) * out, height, sin(a) * out]; };
  return { ring, joint, on: (k, s) => joint(k, ring + s * sin(up), OFFSET + s * cos(up)) };
};
/** Places of the lines on an arm; the inner ones are thinner, so the middle stays clear. */
const ROWS = [0.5, 0.67, 0.83, 0.985];
const rowLine = (row: number) => 0.55 + 0.55 * soften(row, 0.5, 0.985);
const Arm = ({ k, frame }: { k: number; frame: Frame }) => {
  const d = cam.path([frame.on(k, 0), frame.on(k, ARM)], true);
  const [x, y] = cam.at(frame.on(k, ARM));
  return (
    <>
      <Rod d={cam.path([frame.joint(k, HEAD), frame.on(k, HOLD)], true)} w={1.7} fill="#DDE3EA" o={0.8} />
      <Rod d={d} w={2.4} fill={STEEL} shine="#EEF2F7" />
      {[HOLD, ...ROWS.slice(0, 3).map((row) => row * ARM)].map((s) => { const [a, b] = cam.at(frame.on(k, s)); return <circle key={s} cx={a} cy={b} r="0.75" fill={INK} />; })}
      <circle cx={x} cy={y} r="2.3" fill={BLUE} {...edge(1.5)} />
    </>
  );
};
const Pole = ({ ring }: { ring: number }) => {
  const slide = cam.turned([[0, 4.4], [5, 4.4]], 0, 0, ring - 2.6);
  return (
    <>
      <path d={pole.outline} fill={INK} {...edge(3.2)} />
      <path d={pole.outline} fill={STEEL} />
      <path d={pole.skin(-10, 60)} fill={STEEL_D} />
      <path d={pole.down(140, 1, HEAD - 2, 0.7)} {...line(0.9, "#EEF2F7")} />
      <path d={pole.hoop(40)} {...line(1.1)} />
      <path d={sleeve.outline} fill={GREEN} {...edge(2)} />
      <path d={headCap.outline} fill={BLUE} {...edge(2)} />
      <path d={slide.outline} fill={BLUE} {...edge(2.2)} />
      <path d={slide.skin(-10, 56, 0.4, 4.6)} fill={BLUE_D} />
      <path d={slide.down(140, 1, 4, 0.8)} {...line(0.9, BLUE_L)} />
    </>
  );
};

/* ---------------------------------------------------------------- washing */
/** Cloth that hangs from its upper edge: x across, y down; `to` gives the place in space. */
type Drape = { to: (x: number, y: number) => Vec3; isOutside: boolean; shade: number; t: number };
/** Draws a path (absolute M L H V Q Z) on the hanging cloth; straight lines are cut into short ones, so they bend with it. */
const onDrape = ({ to }: Drape, d: string) => {
  let [a, b] = [0, 0];
  return (d.match(/[MLHVQZ][^MLHVQZ]*/g) ?? []).map((part) => {
    const [command, n] = [part[0], (part.slice(1).match(/-?\d*\.?\d+/g) ?? []).map(Number)];
    if (command === "Z") return "Z";
    const spots: Spot[] = command === "H" ? [[n[0], b]] : command === "V" ? [[a, n[0]]] : range(n.length / 2).map((i) => [n[2 * i], n[2 * i + 1]]);
    const end = spots[spots.length - 1];
    const bent = command === "M" || command === "Q" ? spots : range(20).map((i): Spot => [a + ((end[0] - a) * (i + 1)) / 20, b + ((end[1] - b) * (i + 1)) / 20]);
    [a, b] = end;
    return `${command === "M" || command === "Q" ? command : "L"}${bent.map(([x, y]) => cam.at(to(x, y)).map((v) => v.toFixed(2)).join(" ")).join(" ")}`;
  }).join(" ");
};
const dotOn = (x: number, y: number, r: number) => `M${range(32).map((i) => `${(x + cos(rad(i * 11.25)) * r).toFixed(2)} ${(y + sin(rad(i * 11.25)) * r).toFixed(2)}`).join(" L")} Z`;
const box = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0} H${x1} V${y1} H${x0} Z`;

type Piece = { side: number; place: number; at: number; wide: number; long: number; fill: string; dark: string; outline: string; pegs: number[]; marks: (on: (d: string) => string, tone: (fill: string, dark: string) => string, isOutside: boolean) => React.ReactNode };
const shirt = "M-6.4 -1 Q0 5 6.4 -1 L10 -1 L18 8.4 L12.6 14 L10 11.6 V35 H-10 V11.6 L-12.6 14 L-18 8.4 L-10 -1 Z";
const sock = "M-4 -1 H4 V13 Q4 16 7 17.4 Q11 20 8.6 23.4 Q6 26 1 24 Q-4 21.6 -4 16 Z";
const Shirt = ({ on, tone, bands, fill, dark }: { on: (d: string) => string; tone: (fill: string, dark: string) => string; bands: [number, number][]; fill: string; dark: string }) => (
  <>
    {bands.map(([a, b]) => <path key={a} d={on(box(-10, a, 10, b))} fill={tone(fill, dark)} />)}
    <path d={on("M-7.6 -0.6 Q0 6.8 7.6 -0.6")} {...line(1, INK)} />
    <path d={on("M-10 11.6 L-10.6 2.6")} {...line(1, INK)} />
    <path d={on("M10 11.6 L10.6 2.6")} {...line(1, INK)} />
    <path d={on("M-9 32.4 H9")} {...line(0.7, INK)} opacity="0.45" />
  </>
);
const PIECES: Piece[] = [
  {
    side: 0, place: 0, at: 0, wide: 62, long: 42, fill: PAPER, dark: "#C9D3E4", outline: box(-31, -1, 31, 42), pegs: [-28, -9.5, 9.5, 28],
    marks: (on, tone) => (
      <>
        {range(3).flatMap((row) => range(row % 2 ? 5 : 6).map((i) => <path key={`${row}${i}`} d={on(dotOn((row % 2 ? -20 : -25) + i * 10, 8 + row * 10, 2.1))} fill={tone(BLUE_L, BLUE)} />))}
        <path d={on(box(-30.6, 35, 30.6, 38))} fill={tone(BLUE, BLUE_D)} />
      </>
    ),
  },
  { side: 1, place: 0, at: -19, wide: 36, long: 35, fill: "#8A63E8", dark: "#6340B8", outline: shirt, pegs: [-8.4, 8.4], marks: (on, tone) => <Shirt on={on} tone={tone} bands={[[13.6, 15.6], [18, 20], [22.4, 24.4], [26.8, 28.8]]} fill={PAPER} dark="#CFC6E6" /> },
  { side: 1, place: 1, at: 19, wide: 36, long: 35, fill: "#22A565", dark: "#17804A", outline: shirt, pegs: [-8.4, 8.4], marks: (on, tone) => <Shirt on={on} tone={tone} bands={[[16, 18.4], [20.4, 22.8]]} fill={YELLOW} dark={YELLOW_D} /> },
  {
    side: 2, place: 0, at: -21, wide: 22, long: 46, fill: "#3E6FC4", dark: "#2A4F94", outline: "M-10 -1 H10 L11 14 L10.4 46 H3 L0 17 L-3 46 H-10.4 L-11 14 Z", pegs: [-8, 8],
    marks: (on, _tone, isOutside) => (
      <>
        <path d={on("M-10.2 3 H10.2")} {...line(1, INK)} />
        <path d={on("M0 3 V18")} {...line(0.9, INK)} />
        {isOutside && <path d={on("M-9.6 9.6 Q-5 9 -4.4 3.4 M9.6 9.6 Q5 9 4.4 3.4 M1.8 4.4 V10 Q1.8 12 0.6 12.6")} {...line(0.8, "#F2B84B")} />}
        {!isOutside && <path d={on("M-8 7 H-2.6 V12 L-5.3 14 L-8 12 Z M8 7 H2.6 V12 L5.3 14 L8 12 Z")} {...line(0.8, "#F2B84B")} />}
        {[-1, 1].map((s) => <path key={s} d={on(`M${s * 9.6} 42.6 H${s * 3.6}`)} {...line(0.8, "#F2B84B")} />)}
        {[-1, 1].map((s) => <path key={s} d={on(`M${s * 6.2} 20 L${s * 6.8} 36`)} {...line(1.8, "#8DB1EC")} opacity="0.7" />)}
      </>
    ),
  },
  ...[4, 22].map((at, i): Piece => ({
    side: 2, place: 1 + i, at, wide: 12, long: 25, fill: YELLOW, dark: YELLOW_D, outline: sock, pegs: [0],
    marks: (on, tone) => (
      <>
        {[5, 10].map((y) => <path key={y} d={on(box(-3.8, y, 3.8, y + 2.4))} fill={tone(BLUE, BLUE_D)} />)}
        <path d={on("M7 17.4 Q11 20 8.6 23.4 Q7.4 24.6 5.6 24.9 Q4.6 20 7 17.4 Z")} fill={tone(BLUE, BLUE_D)} />
        <path d={on("M-3.8 2 H3.8")} {...line(0.8, INK)} />
      </>
    ),
  })),
  {
    side: 3, place: 0, at: -18, wide: 34, long: 41, fill: "#38B6D8", dark: "#23829E", outline: box(-17, -1, 17, 41), pegs: [-14, 0, 14],
    marks: (on, tone) => (
      <>
        {[[27, 31], [33, 34.4]].map(([a, b]) => <path key={a} d={on(box(-16.6, a, 16.6, b))} fill={tone(PAPER, "#C9D3E4")} />)}
        <path d={on("M-15.6 38 H15.6")} {...line(0.8, INK)} opacity="0.5" />
      </>
    ),
  },
  {
    side: 3, place: 1, at: 20, wide: 26, long: 31, fill: PAPER, dark: "#D9DDE8", outline: box(-13, -1, 13, 31), pegs: [-10.4, 10.4],
    marks: (on, tone) => (
      <>
        {[-9, -1.6, 5.8].map((x) => <path key={x} d={on(box(x, -0.6, x + 3.2, 30.6))} fill={tone(RED, RED_D)} opacity="0.55" />)}
        {[4, 11.4, 18.8, 26.2].map((y) => <path key={y} d={on(box(-12.6, y, 12.6, y + 3.2))} fill={tone(RED, RED_D)} opacity="0.55" />)}
      </>
    ),
  },
];
const PEGS = [RED, YELLOW, BLUE, GREEN];

/* ---------------------------------------------------------------- basket */
const [BX, BZ, BH] = [50, 27, 15];
const basketAt = (x: number, y: number, z: number): Vec3 => { const k = 0.86 + (0.14 * y) / BH; return [BX + x * k, y, BZ + z * k]; };
const [HALF_X, HALF_Z] = [15.5, 8.6];
const side = (points: [number, number, number][]) => cam.path(points.map(([x, y, z]) => basketAt(x, y, z)));
const BasketInside = () => (
  <>
    <path d={floor.line([[BX - 15, BZ - 7], [BX + 17, BZ - 7], [BX + 22, BZ + 9], [BX - 10, BZ + 9]], false)} fill={INK} opacity="0.2" />
    <path d={side([[-HALF_X, BH, -HALF_Z], [HALF_X, BH, -HALF_Z], [HALF_X, BH, HALF_Z], [HALF_X, 0, HALF_Z], [-HALF_X, 0, HALF_Z], [-HALF_X, 0, -HALF_Z]])} fill={INK} {...edge(4.4)} />
    <path d={side([[-HALF_X, BH, -HALF_Z], [HALF_X, BH, -HALF_Z], [HALF_X, BH, HALF_Z], [-HALF_X, BH, HALF_Z]])} fill="#B8475B" />
    <path d={side([[-HALF_X, BH, -HALF_Z], [HALF_X, BH, -HALF_Z], [HALF_X, BH - 4, -HALF_Z], [-HALF_X, BH - 4, -HALF_Z]])} fill="#D9657A" />
  </>
);
const SLOTS = range(7).map((i) => -11.4 + i * 3.8);
const BasketFront = () => (
  <>
    <Solid outer={1.6} inner={1.6} sides={[
      { d: side([[-HALF_X, BH, -HALF_Z], [-HALF_X, BH, HALF_Z], [-HALF_X, 0, HALF_Z], [-HALF_X, 0, -HALF_Z]]), fill: "#FFA3B1" },
      { d: side([[-HALF_X, BH, HALF_Z], [HALF_X, BH, HALF_Z], [HALF_X, 0, HALF_Z], [-HALF_X, 0, HALF_Z]]), fill: "#F27A8D" },
    ]} />
    {SLOTS.map((x) => <path key={x} d={cam.path([basketAt(x, 3, HALF_Z), basketAt(x, 8.6, HALF_Z)], true)} {...line(1.5, "#8E2F42")} />)}
    {[-4.4, 0, 4.4].map((z) => <path key={z} d={cam.path([basketAt(-HALF_X, 3.4, z), basketAt(-HALF_X, 8.6, z)], true)} {...line(1.1, "#8E2F42")} />)}
    <path d={side([[-HALF_X - 0.8, BH, HALF_Z + 0.8], [HALF_X + 0.8, BH, HALF_Z + 0.8], [HALF_X + 0.8, BH - 2.6, HALF_Z + 0.8], [-HALF_X - 0.8, BH - 2.6, HALF_Z + 0.8]])} fill="#FFB9C4" {...edge(1.4)} />
    <path d={side([[-HALF_X - 0.8, BH, -HALF_Z], [-HALF_X - 0.8, BH, HALF_Z + 0.8], [-HALF_X - 0.8, BH - 2.6, HALF_Z + 0.8], [-HALF_X - 0.8, BH - 2.6, -HALF_Z]])} fill="#FFD3DA" {...edge(1.4)} />
  </>
);
/** What still lies in the basket: a soft heap of every piece that sinks when the piece is taken out. */
const HEAP: Spot[] = [[-1, -3], [-9, -2.6], [8, -2.4], [-10, 2.6], [10.4, 3], [4.6, 3.6], [-4, 3.4], [1, 1]];
const Heap = ({ t }: { t: number }) => (
  <>
    {PIECES.map((piece, i) => {
      const gone = soften(t, pieceStart(piece.side, piece.place) - 4, pieceStart(piece.side, piece.place) + 9);
      if (gone >= 1) return null;
      const [x, y] = cam.at([BX + HEAP[i][0], BH - 1.5 - 11 * gone, BZ + HEAP[i][1]]);
      const d = `M${x - 6.6} ${y + 5} C${x - 8.4} ${y - 1} ${x - 5} ${y - 5} ${x - 1} ${y - 4.6} C${x + 4} ${y - 5.8} ${x + 8} ${y - 1} ${x + 6.6} ${y + 5} Z`;
      return <g key={i}><Body d={d} fill={piece.fill} w={2.2} /><path d={`M${x - 3.4} ${y - 1.4} Q${x} ${y - 2.6} ${x + 2.6} ${y + 0.6}`} {...line(0.9, piece.dark)} /></g>;
    })}
  </>
);

/* ---------------------------------------------------------------- all together */
export const RotarydryerObject: Draw = ({ t }) => {
  const frame = frameAt(t);
  const speed = turnSpeed(t);
  /** The outer line of a side, from its left to its right end as seen from outside. */
  const rope = (k: number, row = ROWS[3]): [Vec3, Vec3] => [frame.on((k + 1) % 4, row * ARM), frame.on(k, row * ARM)];
  const isNear = (k: number) => { const [a, b] = rope(k).map(cam.at); return a[0] < b[0]; };
  const drape = (piece: Piece): Drape => {
    const [a, b] = rope(piece.side);
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const [across, out]: [Vec3, Vec3] = [[(b[0] - a[0]) / long, 0, (b[2] - a[2]) / long], [-(b[2] - a[2]) / long, 0, (b[0] - a[0]) / long]];
    const start = pieceStart(piece.side, piece.place);
    const [up, side_] = [pieceUp(t, start), pieceAcross(t, start)];
    const goal = add(add(a, add(b, a, -1), 0.5), across, piece.at);
    const from: Vec3 = [BX + HEAP[PIECES.indexOf(piece)][0] * 0.4, 12, BZ];
    const origin: Vec3 = [from[0] + (goal[0] - from[0]) * side_, from[1] + (goal[1] - from[1]) * up, from[2] + (goal[2] - from[2]) * side_];
    // it rises folded, as wide as the basket allows, and unfolds on the way
    const size = min(0.85, 23 / piece.wide) + (1 - min(0.85, 23 / piece.wide)) * soften(up, 0.35, 0.95);
    const high = min(0.8, 10 / piece.long) + (1 - min(0.8, 10 / piece.long)) * soften(up, 0.3, 1);
    const phase = piece.side * 1.7 + piece.at * 0.1;
    // turning throws the washing outwards a little and lets it trail; in flight it hangs behind too
    const swing = 0.05 + 0.07 * wind(t - piece.side * 5) + min(0.16, Math.abs(speed) * 0.026) + 0.3 * sin(PI * side_) * (side_ < 1 ? 1 : 0);
    const trail = max(-0.16, min(0.16, speed * 0.025)) + 0.03 * wind(t - 4 - piece.side * 3);
    const to = (x: number, y: number): Vec3 => {
      const deep = max(0, y) / piece.long;
      const sag = piece.pegs.length > 1 ? 1.1 * (1 - ((2 * x) / piece.wide) ** 2) * (1 - deep) : 0;
      const wave = (1.1 + 0.6 * Math.abs(wind(t))) * deep * sin(x * 0.21 + t / 11 + phase);
      const fall = (y + sag) * high;
      return add(add(add(origin, across, x * size - trail * max(0, y) * high), out, fall * sin(swing * (0.5 + 0.5 * deep)) + wave * size), [0, -1, 0], fall * cos(swing));
    };
    const isOutside = isNear(piece.side);
    const sign = isOutside ? 1 : -1;
    return { to, isOutside, t, shade: max(0, min(1, 0.5 - 0.62 * sign * (out[0] * -0.6 + out[2] * 0.8))) };
  };
  const washing = (piece: Piece) => {
    const cloth = drape(piece);
    const on = (d: string) => onDrape(cloth, d);
    const tone = (fill: string, dark: string) => tint(fill, dark, cloth.shade);
    const outline = on(piece.outline);
    // seen from the side a piece is only a few units wide: its lines get thinner, or they would run together
    const [left, right] = [-0.5, 0.5].map((x) => cam.at(cloth.to(x * piece.wide, 8))[0]);
    const narrow = min(1, 0.4 + Math.abs(right - left) / piece.wide);
    return (
      <g key={`${piece.side}${piece.place}`}>
        <path d={outline} fill={INK} {...edge(1.2 + 1.3 * narrow)} />
        <path d={outline} fill={tone(piece.fill, piece.dark)} />
        {piece.wide > 24 && piece.pegs.map((x) => <path key={x} d={on(`M${x * 0.95 - 0.9} 3 L${x * 0.8} ${piece.long * 0.5} L${x * 0.95 + 0.9} 3 Z`)} fill={INK} opacity="0.1" />)}
        {piece.marks(on, tone, cloth.isOutside)}
        {piece.pegs.map((x, i) => { const d = on(`M${x} -2.8 L${x} 2.6`); return <g key={x}><path d={d} {...line(1.2 + 1.9 * narrow)} /><path d={d} {...line(0.5 + 1.1 * narrow, PEGS[(i + piece.side + piece.place) % 4])} /></g>; })}
      </g>
    );
  };
  const hung = (k: number) => PIECES.filter((piece) => piece.side === k && isHung(t, pieceStart(piece.side, piece.place)));
  const flying = PIECES.filter((piece) => t > pieceStart(piece.side, piece.place) && !isHung(t, pieceStart(piece.side, piece.place)));
  const depth = (p: Vec3) => cam.seen(p)[2];
  const sides = range(4).sort((a, b) => depth(add(...rope(a))) - depth(add(...rope(b))));
  const arms = range(4).sort((a, b) => depth(frame.on(a, ARM)) - depth(frame.on(b, ARM)));
  const ropes = (k: number, rows = ROWS) => rows.map((row) => <path key={`${k}${row}`} d={trace(rope(k, row).map(cam.at), true)} {...line(rowLine(row))} />);
  const open = soften(t, 10, 44);
  return (
    <g opacity={ease(t, 0, 5)}>
      <g transform="translate(27 22) scale(0.85)"><Sun place={[0, 0]} size={0.8} t={t} /></g>
      <Cloud place={[155 + 3 * sin(t / 90), 17]} size={0.8} />
      <Lawn open={open} />
      <Fence />
      {[[-62, -22], [-30, -24], [26, -22], [66, -20]].map(([x, z]) => <Tuft key={x} x={x} z={z} t={t} />)}
      {/* the outer line of a far side runs behind its washing and pegs */}
      {sides.filter((k) => !isNear(k)).map((k) => <g key={k}>{ropes(k, [ROWS[3]])}{hung(k).map(washing)}</g>)}
      {arms.slice(0, 2).map((k) => <Arm key={k} k={k} frame={frame} />)}
      {sides.slice(0, 2).map((k) => ropes(k, isNear(k) ? ROWS : ROWS.slice(0, 3)))}
      <Pole ring={frame.ring} />
      {arms.slice(2).map((k) => <Arm key={k} k={k} frame={frame} />)}
      {sides.slice(2).map((k) => ropes(k, isNear(k) ? ROWS : ROWS.slice(0, 3)))}
      <Can />
      {sides.filter(isNear).map((k) => <g key={k}>{hung(k).map(washing)}</g>)}
      <BasketInside />
      {flying.map(washing)}
      <Heap t={t} />
      <BasketFront />
      {[[-70, 38], [-38, 39], [-22, 37.6], [-6, 39.6], [12, 38.6], [28, 40], [71, 38]].map(([x, z]) => <Tuft key={x} x={x} z={z} t={t} />)}
      <Flower x={-62} z={35} t={t} kind="daisy" />
      <Flower x={-30} z={36} t={t} kind="gentian" />
      <Flower x={4} z={35} t={t} kind="daisy" />
      <Flower x={20} z={36} t={t} kind="gentian" />
    </g>
  );
};
