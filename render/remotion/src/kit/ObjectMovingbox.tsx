import type React from "react";
import { type Side, Solid, Words, edge, line } from "./homeDrawing";
import { type Profile, add, look } from "./homeSpace";
import { CLOSE, DROPS, LABEL, LONG_IN, OPENED, PLANT, SHORT_IN, TAPE_LOW, TAPE_TOP, TIP, fallen, longFlap, plantLean, shortFlap } from "./movingboxMotion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/**
 * A removal box packs itself for a new life in Germany. Built like the real thing: a flat tube of corrugated board with four flaps at both
 * ends, short flaps folded in first, tape along the seam and round the edge, grip holes in the short sides, printed arrows. Every corner of
 * the board is a point in space, so flaps, holes and tape keep to it at every angle (movingboxMotion.ts moves it).
 */
const BOARD = "#D09C64";
const BOARD_D = "#B27F48";
const BOARD_L = "#E4BA88";
const INNER = "#A8743F";
const INNER_D = "#8C5D30";
const PRINT = "#6E4522";
const BOARD_LL = "#EFCDA2"; // what faces the light from above
const TAPE = "#EBC98F";
const TAPE_L = "#F7E3BC";

const cam = look({ yaw: -30, pitch: 30, distance: 620, zoom: 1.02, target: [0, 34, 0], place: [97, 133] });
const [W, D, H] = [88, 60, 58];
const FLAP = D / 2;
const THICK = 4.4;
const LID = 4.6; // short and long flaps on each other
const { sin, cos, PI } = Math;
const rad = (a: number) => (a * PI) / 180;

/** The whole box as a set of points: `open` 0 = flat, 1 = square; `tip` 90 = lying on its back, 0 = standing. */
const makeBox = (open: number, tip: number, flapsOut = 0) => {
  const slant = rad(1 + 89 * open);
  // it is turned up about its middle, so its near edge stays where it is; the flaps that lie in front need room
  const pivot = -D / 2 + ((D - FLAP * flapsOut) * tip) / 90;
  const [ct, st] = [cos(rad(tip)), sin(rad(tip))];
  const x0 = -W / 2 - (D * cos(slant)) / 2;
  /** x along the front, y up along the box, z from the back wall to the front one */
  const at = (x: number, y: number, z: number): Vec3 => { const deep = z * sin(slant); return [x0 + x + z * cos(slant), y * ct + deep * st, pivot - y * st + deep * ct]; };
  type Wall = { foot: (along: number) => [number, number]; out: [number, number]; long: number };
  const walls: Record<"front" | "back" | "left" | "right", Wall> = {
    front: { foot: (k) => [k, D], out: [0, 1], long: W },
    back: { foot: (k) => [k, 0], out: [0, -1], long: W },
    left: { foot: (k) => [0, k], out: [-1, 0], long: D },
    right: { foot: (k) => [W, k], out: [1, 0], long: D },
  };
  /** a flap of a wall at the top (up) or bottom, bent outwards by `angle`; read as along the wall, away from the crease */
  const flap = (name: keyof typeof walls, angle: number, isTop: boolean) => {
    const { foot, out, long } = walls[name];
    const [c, s] = [cos(rad(angle)), sin(rad(angle))];
    const point = (k: number, away: number, lift = 0): Vec3 => {
      const [x, z] = foot(k);
      const side = away * s - lift * c;
      const up = away * c + lift * s;
      return at(x + out[0] * side, isTop ? H + up : -up, z + out[1] * side);
    };
    const bent = soften(Math.abs(angle), 2, 30); // in line with its wall it shares the corners of the wall
    const inset = (name === "left" || name === "right" ? 1.4 : 0.4) * bent;
    const taper = inset + bent;
    // lift < 0 is the outer face of the board, whichever way the flap is bent
    return { point, face: (lift = 0) => cam.path([point(inset, 0, lift), point(long - inset, 0, lift), point(long - taper, FLAP - 0.4, lift), point(taper, FLAP - 0.4, lift)]), tipEdge: cam.path([point(taper, FLAP - 0.4), point(long - taper, FLAP - 0.4), point(long - taper, FLAP - 0.4, -THICK), point(taper, FLAP - 0.4, -THICK)]) };
  };
  const face = (name: keyof typeof walls) => { const { foot, long } = walls[name]; const p = (k: number, y: number) => at(foot(k)[0], y, foot(k)[1]); return cam.path([p(0, 0), p(long, 0), p(long, H), p(0, H)]); };
  // sheets to draw on: u to the right, v down, as one reads them from outside
  const sheetOf = (a: Vec3, b: Vec3, c: Vec3, wide: number, high: number) => cam.sheet(a, add(b, a, -1).map((v) => v / wide) as Vec3, add(c, a, -1).map((v) => v / high) as Vec3);
  return {
    at,
    flap,
    face,
    front: sheetOf(at(0, H, D), at(W, H, D), at(0, 0, D), W, H),
    left: sheetOf(at(0, H, 0), at(0, H, D), at(0, 0, 0), D, H),
    right: sheetOf(at(W, H, D), at(W, H, 0), at(W, 0, D), D, H),
    bottom: sheetOf(at(0, 0, D), at(W, 0, D), at(0, 0, 0), W, D),
  };
};
type Carton = ReturnType<typeof makeBox>;

/** Corrugated edge: a wave between two sheets. */
const Wave = ({ from, till, down }: { from: Vec3; till: Vec3; down: Vec3 }) => {
  const n = 34;
  // seen very flat the edge is only a line, a wave would lie on its outline
  const [[ax, ay], [bx, by], [cx, cy]] = [cam.at(from), cam.at(till), cam.at(add(from, down))];
  const high = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / Math.hypot(bx - ax, by - ay);
  if (high < 2.2) return null;
  return <path opacity={soften(high, 2.2, 3.4)} d={cam.path(Array.from({ length: n + 1 }, (_, i) => add(add(from, add(till, from, -1), i / n), down, i % 2 ? 0.3 : 0.7)), true)} {...line(0.6, BOARD_D)} />;
};

const GRIP = "M21 17 C17.5 17 17.5 24 21 24 L39 24 C42.5 24 42.5 17 39 17 Z";
/** The sign "this side up": two arrows on a bar, with its lower left corner at (u, v). */
const upSign = (u: number, v: number) => `${[2.85, 9.55].map((k) => `M${u + k - 1.2} ${v - 4} V${v - 13} H${u + k - 2.85} L${u + k} ${v - 18.4} L${u + k + 2.85} ${v - 13} H${u + k + 1.2} V${v - 4} Z`).join(" ")} M${u} ${v - 1.6} H${u + 12.4} V${v} H${u} Z`;
/** What is printed on the front and on the short side: arrows and a glass. */
const Print = ({ box }: { box: Carton }) => (
  <>
    {[5, 71.4].map((u) => <path key={u} d={box.front.draw(upSign(u, 33))} fill={PRINT} />)}
    <path d={box.front.draw("M6 40 H14 L13 46 C12.4 48.4 10.8 48.8 10.8 48.8 V52 H13.6 V53.6 H6.4 V52 H9.2 V48.8 C9.2 48.8 7.6 48.4 7 46 Z")} fill={PRINT} />
    <path d={box.front.draw("M10.4 40.6 L9 43 L11 44.4 L9.8 46.6")} {...line(0.7, BOARD)} />
    <path d={box.left.draw(GRIP)} fill={INNER_D} {...edge(1.6)} />
    <path d={box.left.draw("M19.4 19.2 C19.8 18.4 20.4 18.4 21 18.4 L39 18.4")} {...line(1.3, INK)} />
    <path d={box.left.draw(upSign(23.8, 46))} fill={PRINT} />
  </>
);

/** A strip of tape on a sheet: `from` and `till` along the seam. */
type Roll = { centre: Vec3; across: Vec3; along: Vec3; up: Vec3; turn: number; size: number };
const [ROLL_R, ROLL_W] = [9, 9.4];
/** The roll that runs along the seam and leaves its tape behind. */
const TapeRoll: React.FC<Roll> = ({ centre, across, along, up, turn, size }) => {
  if (size < 0.03) return null;
  const [ox, oy] = cam.at(centre);
  const ring = (r: number, side: number) => Array.from({ length: 28 }, (_, i) => { const w = (i / 28) * PI * 2; return add(add(add(centre, across, side), along, cos(w) * r), up, sin(w) * r); });
  const isFar = cam.seen(add(centre, across, 1))[2] < cam.seen(centre)[2];
  const near = (isFar ? -1 : 1) * (ROLL_W / 2);
  const mark = add(add(add(centre, across, near), along, cos(turn) * 7.4), up, -sin(turn) * 7.4);
  const [mx, my] = cam.at(mark);
  return (
    <g transform={`translate(${ox} ${oy}) scale(${size}) translate(${-ox} ${-oy})`}>
      <path d={cam.silhouette([...ring(ROLL_R, near), ...ring(ROLL_R, -near)])} fill={TAPE} {...edge(4)} />
      <path d={cam.path(ring(ROLL_R, near))} fill={TAPE_L} {...edge(1.6)} />
      <path d={cam.path(ring(7.2, near))} {...line(0.8, "#C79A55")} />
      <path d={cam.path(ring(5, near))} fill={BOARD_D} {...edge(1.4)} />
      <path d={cam.path(ring(3.8, near))} fill={INNER_D} />
      <circle cx={mx} cy={my} r="0.9" fill="#C79A55" />
    </g>
  );
};

/* ---------------------------------------------------------------- the things that go in, each with its foot at (x, y, z) */
const thing = (x: number, y: number, z: number, w: number, h: number, dp: number) => cam.box([x, y, z], [x + w, y + h, z + dp]);
const BOOKS = [
  { x: -38, z: -23, w: 40, dp: 29, h: 10, fill: BLUE, shade: BLUE_D, light: BLUE_L },
  { x: -37, z: -21, w: 37, dp: 27, h: 8, fill: RED, shade: RED_D, light: "#F0787C" },
  { x: -36, z: -22, w: 38, dp: 26, h: 10, fill: GREEN, shade: GREEN_D, light: "#7ED6A3" },
  { x: -34, z: -20, w: 33, dp: 24, h: 8, fill: YELLOW, shade: YELLOW_D, light: YELLOW_L },
];
const Book = ({ x, y, z, w, dp, h, fill, shade, light }: (typeof BOOKS)[number] & { y: number }) => {
  const b = thing(x, y, z, w, h, dp);
  const front = cam.sheet([x, y + h, z + dp], [1, 0, 0], [0, -1, 0]);
  const top = cam.sheet([x, y + h, z], [1, 0, 0], [0, 0, 1]);
  const side = cam.sheet([x, y + h, z], [0, 0, 1], [0, -1, 0]);
  return (
    <>
      <Solid outer={3.6} inner={1.3} sides={[{ d: b.left, fill: shade }, { d: b.front, fill }, { d: b.top, fill: light }]} />
      {/* block of pages at the head, seen on the left; the back with its bands in front */}
      <path d={side.rect(1.4, 1.5, dp - 1.6, h - 1.5)} fill={PAPER} {...edge(0.9)} />
      <path d={side.line([[2.4, h * 0.4], [dp - 2.6, h * 0.4]])} {...line(0.6, GREY)} />
      <path d={side.line([[2.4, h * 0.64], [dp - 2.6, h * 0.64]])} {...line(0.6, GREY)} />
      <path d={front.draw(`M4 0.8 V${h - 0.8} M6.6 0.8 V${h - 0.8} M${w - 4} 0.8 V${h - 0.8}`)} {...line(1, shade)} />
      <path d={front.rect(12, h * 0.28, w - 9, h * 0.72)} fill={PAPER} opacity="0.92" />
      <path d={front.line([[14, h / 2], [w - 13, h / 2]])} {...line(1.1, shade)} />
      <path d={top.round(5, 4, w - 5, dp - 4, 1)} {...line(0.9, shade)} />
    </>
  );
};
const MUG: Profile = [[0, 5], [0.8, 5.8], [12, 6.2], [12.6, 6]];
const Mug = ({ x, y, z }: { x: number; y: number; z: number }) => {
  const m = cam.turned(MUG, x, z, y);
  const ear = cam.sheet([x + 5.6, y + 12, z], [1, 0, 0], [0, -1, 0]);
  return (
    <>
      <path d={ear.draw("M0 2.4 C7.6 1.4 7.6 9.4 0 9")} {...line(5)} />
      <path d={ear.draw("M0 2.4 C7.6 1.4 7.6 9.4 0 9")} {...line(1.9, PAPER)} />
      <path d={m.outline} fill={PAPER} {...edge(3.6)} />
      <path d={m.skin(-20, 40)} fill={PAPER_D} />
      <path d={m.skin(0, 180, 4.4, 8)} fill={BLUE} />
      <path d={m.skin(-20, 40, 4.4, 8)} fill={BLUE_D} />
      <path d={m.ring(12.6)} fill={PAPER} {...edge(1.3)} />
      <path d={m.ring(12.4, 0.8)} fill="#8E99AB" />
    </>
  );
};
const LAMP_FOOT: Profile = [[0, 10], [2.2, 10], [3.6, 8.4], [4.6, 3]];
const LAMP_SHADE: Profile = [[31, 14.6], [32, 14.4], [50, 7.6], [50.6, 7.2]];
const Lamp = ({ x, y, z }: { x: number; y: number; z: number }) => {
  const [foot, shade] = [cam.turned(LAMP_FOOT, x, z, y), cam.turned(LAMP_SHADE, x, z, y)];
  const pole = (w: number, stroke: string = INK) => <path d={cam.path([[x, y + 4, z], [x, y + 33, z]], true)} {...line(w, stroke)} strokeLinecap="butt" />;
  return (
    <>
      <path d={foot.outline} fill={RED} {...edge(3.6)} />
      <path d={foot.skin(-10, 50, 0, 2.2)} fill={RED_D} />
      {pole(5.4)}
      {pole(2.4, YELLOW)}
      <path d={shade.outline} fill={YELLOW} {...edge(3.6)} />
      <path d={shade.skin(-24, 52)} fill={YELLOW_D} />
      <path d={shade.skin(126, 150)} fill={YELLOW_L} />
      <path d={shade.hoop(34)} {...line(1.2, "#B97F0A")} />
      <path d={shade.hoop(48)} {...line(1.1, "#B97F0A")} />
      <path d={shade.ring(50.6)} fill={YELLOW_L} {...edge(1.4)} />
      <path d={shade.ring(50.6, 0.66)} fill="#7A4F00" />
    </>
  );
};

/* ---------------------------------------------------------------- the plant: big leaves on bent stalks */
const POT: Profile = [[0, 7.4], [0.8, 8], [11.6, 9.8]];
const POT_RIM: Profile = [[11.6, 11], [16, 11.4]];
const LEAVES: [turn: number, long: number, size: number, tone: number][] = [[-64, 25, 1, 0], [58, 24, 1, 1], [-34, 34, 1.1, 1], [30, 35, 1.12, 0], [-4, 40, 1.2, 2], [-86, 21, 0.8, 1], [84, 21, 0.82, 0]];
const TONES = [[GREEN_D, GREEN], [GREEN, "#7ED6A3"], ["#1E9254", "#8FE0B0"]];
const Plant = ({ y, lean, t }: { y: number; lean: number; t: number }) => {
  const [pot, rim] = [cam.turned(POT, 0, 0, y), cam.turned(POT_RIM, 0, 0, y)];
  const [bx, by] = cam.at([0, y + 15, 0]);
  return (
    <>
      <path d={`${pot.outline} ${rim.outline}`} fill={INK} {...edge(4)} />
      <path d={pot.outline} fill={PAPER} />
      <path d={pot.skin(-14, 48)} fill={PAPER_D} />
      <path d={pot.skin(0, 180, 4, 7)} fill={BLUE} />
      <path d={pot.skin(-14, 48, 4, 7)} fill={BLUE_D} />
      <path d={rim.outline} fill={PAPER} {...edge(1.4)} />
      <path d={rim.skin(8, 48, 12.2, 15.6)} fill={PAPER_D} />
      <path d={rim.ring(16, 0.98)} fill={PAPER} />
      <path d={rim.ring(16, 0.82)} fill="#5B3A22" {...edge(1.4)} />
      {LEAVES.map(([turn, long, size, tone], i) => {
        const w = rad(turn + lean * (0.6 + long / 40) + sin(t / (24 + i * 3) + i * 1.9) * 1.5);
        const [x, h] = [bx + sin(w) * long, by - cos(w) * long * 0.94];
        const droop = turn * 1.25 + lean * 1.6 + sin(t / (21 + i * 2) + i) * 2.2;
        const stalk = `M${bx + turn * 0.03} ${by} Q${bx + sin(w) * long * 0.22} ${by - long * 0.62} ${x} ${h}`;
        const [fill, light] = TONES[tone];
        return (
          <g key={i}>
            <path d={stalk} {...line(4.4)} />
            <path d={stalk} {...line(1.8, GREEN)} />
            <g transform={`translate(${x} ${h}) rotate(${droop}) scale(${size})`}>
              <path d="M0 3 C-9.6 2.4 -10.4 -8.6 0 -17 C10.4 -8.6 9.6 2.4 0 3 Z" fill={fill} {...edge(2.8)} />
              <path d="M0 2 C-7.4 1.4 -8.6 -7.4 -0.6 -14.6 Z" fill={light} opacity="0.75" />
              <path d="M0 2 V-13 M0 -1.4 L4.4 -4.8 M0 -5.4 L4.2 -8.8 M0 -1.4 L-4.4 -4.8 M0 -5.4 L-4.2 -8.8" {...line(0.9, "#0F5E36")} />
            </g>
          </g>
        );
      })}
    </>
  );
};

/** A thing on its way down: it grows high above the box while it is already sinking, then it is let down to its place. */
const Falling: React.FC<{ t: number; from: number; middle: Vec3; way: number; children: (lift: number) => React.ReactNode }> = ({ t, from, middle, way, children }) => {
  const lift = (1 - fallen(t, from)) * way;
  const size = soften(t, from, from + 11);
  if (size < 0.03) return null;
  const [x, y] = cam.at(add(middle, [0, lift, 0]));
  return <g transform={size < 1 ? `translate(${x} ${y}) scale(${size}) translate(${-x} ${-y})` : undefined}>{children(lift)}</g>;
};

const Label = ({ box, t }: { box: Carton; t: number }) => {
  const p = soften(t, LABEL[0], LABEL[1]);
  if (p <= 0) return null;
  // it comes from in front of the box, seen in the same place all the time, and is pressed on
  const away = (1 - p) * 44;
  const turned = rad(-3 - (1 - p) * 5);
  const middle = box.front.to(43.5 - away * 0.5, 31.5 - away * 0.78);
  const u: Vec3 = [cos(turned), -sin(turned), 0];
  const v: Vec3 = [-sin(turned), -cos(turned), 0];
  const s = cam.sheet([middle[0], middle[1], middle[2] + away + 0.3], u, v);
  return (
    <g opacity={soften(t, LABEL[0], LABEL[0] + 3)}>
      {p < 1 && <path d={box.front.round(27 + away * 0.3, 22 + away * 0.3, 62 + away * 0.3, 46 + away * 0.3, 1.6)} fill={INK} opacity={0.18 * soften(p, 0, 0.6)} />}
      <path d={s.round(-22, -13, 22, 13, 1.8)} fill={PAPER} {...edge(2.2)} />
      <path d={s.round(-22, -13, 22, -4.6, [1.8, 1.8, 0, 0])} fill={RED} {...edge(1.3)} />
      <g transform={s.lay(0, -6.5)}><Words size={6.4} fill={PAPER} spacing={0.1}>NEUES ZUHAUSE</Words></g>
      <path d={s.draw("M-18.6 4 L-12.4 -2 L-6.2 4 M-16.6 3 V9.6 H-8.2 V3")} {...line(1.5, BLUE_D)} />
      <path d={s.draw("M-13.8 9.4 V5.4 H-11 V9.4 Z")} fill={BLUE_D} />
      {[[-1, 17], [3.4, 13], [7.8, 16]].map(([h, end]) => <path key={h} d={s.line([[-2, h], [end, h]])} {...line(1.3, GREY)} />)}
    </g>
  );
};

export const MovingboxObject: Draw = ({ t }) => {
  const tip = 90 * (1 - soften(t, TIP[0], TIP[1]));
  const box = makeBox(soften(t, OPENED[0], OPENED[1]), tip, 1 - soften(t, SHORT_IN[0], LONG_IN[1]));
  const { at, face, flap } = box;
  const isLying = tip > 0;
  const isShut = t > CLOSE[0];
  const isTight = isShut && t > TAPE_TOP[0] - 6; // both pairs lie flat
  const [long, short] = [longFlap(t), shortFlap(t)];

  // light from the upper left: every corner throws its shadow to the right, the further the higher it is
  const high = isShut ? H : H + FLAP * cos(rad(Math.min(90, long)));
  const corners = [0, W].flatMap((x) => [0, high].flatMap((y) => [0, D].map((z) => at(x, y, z))));
  const shadow = <path d={cam.silhouette(corners.map(([x, y, z]): Vec3 => [x + y * 0.24, 0, z + y * 0.03]))} fill={INK} opacity="0.2" />;

  /** One flap of the lid: its inside faces us while it is open, its outside when it is shut. */
  const lid = (name: "front" | "back" | "left" | "right", angle: number, isOneWithWall = false) => {
    const f = flap(name, angle, true);
    const outer = cam.sheet(f.point(0, 0), add(f.point(1, 0), f.point(0, 0), -1), add(f.point(0, 1), f.point(0, 0), -1)).isSeen();
    const isOutside = name === "front" || name === "left" ? !outer : outer;
    const outsideTone = name === "left" ? BOARD_L : tint(BOARD, BOARD_LL, -angle / 70);
    const lifted = angle < -60 ? (name === "front" || name === "back" ? 1.6 : 0) : 0; // the long flaps lie on the short ones
    const sides: Side[] = [{ d: f.face(-lifted), fill: isOutside ? outsideTone : INNER }, ...(angle > 20 ? [{ d: f.tipEdge, fill: BOARD_L }] : [])];
    const details = (
      <g key={name}>
        {isOneWithWall ? sides.map((side, i) => <path key={i} d={side.d} fill={side.fill} {...edge(i ? 1.3 : 2)} />) : <Solid outer={3.4} inner={1.3} sides={sides} />}
        {angle > 20 && <Wave from={f.point(3, FLAP - 0.4)} till={f.point((name === "front" || name === "back" ? W : D) - 3, FLAP - 0.4)} down={add(f.point(3, FLAP - 0.4, -THICK), f.point(3, FLAP - 0.4), -1)} />}
        <path d={cam.path([f.point(5, 3, -lifted), f.point((name === "front" || name === "back" ? W : D) - 5, 3, -lifted)], true)} {...line(1, isOutside ? BOARD_D : INNER_D)} />
      </g>
    );
    return { sides, details };
  };
  /** Walls and the open flaps that hang on them are one piece of board: one outline round all, thin creases inside. */
  const piece = (walls: Side[], flaps: ReturnType<typeof lid>[]) => (
    <>
      <path d={[...walls, ...flaps.flatMap((f) => f.sides)].map((side) => side.d).join(" ")} fill={INK} {...edge(4.8)} />
      {walls.map((side, i) => <path key={i} d={side.d} fill={side.fill} {...edge(1.6)} />)}
    </>
  );

  /* ---- lying: the tube opens, its bottom is folded in and taped, then it is tipped up */
  if (isLying) {
    const [shortIn, longIn] = [-90 * soften(t, SHORT_IN[0], SHORT_IN[1]), -90 * soften(t, LONG_IN[0], LONG_IN[1])];
    const lower = (name: "front" | "back" | "left" | "right", angle: number) => {
      const f = flap(name, angle, false);
      const isOutside = name === "front" || (name === "left" && angle > -60) || angle < -55;
      return <Solid key={name} outer={4.4} inner={1.5} sides={[{ d: f.face(name === "front" || name === "back" ? 0 : 1), fill: isOutside ? (name === "left" && angle > -60 ? BOARD_L : name === "front" ? tint(BOARD_LL, BOARD, -angle / 80) : BOARD) : name === "back" ? INNER : INNER_D }]} />;
    };
    const areShortIn = shortIn < -80;
    const isBottomSeen = box.bottom.isSeen();
    const order: ["front" | "back" | "left" | "right", number][] = areShortIn ? [["right", shortIn], ["left", shortIn], ["back", longIn], ["front", longIn]] : [["right", shortIn], ["back", longIn], ["left", shortIn], ["front", longIn]];
    const run = soften(t, TAPE_LOW[0], TAPE_LOW[1]);
    const reach = -9 + run * (W + 9);
    const onBottom = (u: number, out: number) => add(box.bottom.to(u, D / 2), add(at(0, -1, 0), at(0, 0, 0), -1), out);
    const upper = (name: "front" | "back" | "left" | "right"): Side => ({ d: flap(name, 0, true).face(), fill: name === "front" ? frontTone : name === "left" ? BOARD_L : name === "back" ? INNER : INNER_D });
    const frontTone = tint(BOARD, BOARD_LL, tip / 90); // it faces the light while the box lies
    return (
      <g opacity={ease(t, 0, 5)}>
        {shadow}
        <Solid outer={5} sides={[upper("right"), upper("back"), { d: face("right"), fill: INNER_D }, { d: face("back"), fill: INNER }]} />
        <Solid outer={5} sides={[upper("left"), upper("front"), { d: face("left"), fill: BOARD_L }, { d: face("front"), fill: frontTone }]} />
        <Print box={box} />
        {isBottomSeen && order.map(([name, angle]) => lower(name, angle))}
        {isBottomSeen && areShortIn && <path d={cam.path([at(1, 0, D / 2), at(W - 1, 0, D / 2)], true)} {...line(1.6)} opacity={soften(longIn, -80, -90)} />}
        {run > 0 && (
          <>
            <path d={box.left.rect(D / 2 - ROLL_W / 2, H - 9 * soften(run, 0, 0.12), D / 2 + ROLL_W / 2, H)} fill={TAPE} {...edge(1.2)} />
            {isBottomSeen && reach > 0 && <path d={box.bottom.rect(0, D / 2 - ROLL_W / 2, reach, D / 2 + ROLL_W / 2)} fill={TAPE_L} {...edge(1.2)} />}
            {isBottomSeen && reach > 6 && <path d={box.bottom.line([[3, D / 2 - 2], [reach - 3, D / 2 - 2]])} {...line(1.1, PAPER)} />}
          </>
        )}
        {t > TAPE_LOW[0] - 8 && t < TAPE_LOW[1] + 9 && (() => {
          const u = Math.max(2, reach);
          const out = ROLL_R + 26 * (1 - soften(t, TAPE_LOW[0] - 8, TAPE_LOW[0] + 1)) + 24 * soften(t, TAPE_LOW[1] - 1, TAPE_LOW[1] + 9);
          return <TapeRoll centre={onBottom(u, out)} across={add(at(0, 0, 1), at(0, 0, 0), -1)} along={add(at(1, 0, 0), at(0, 0, 0), -1)} up={add(at(0, -1, 0), at(0, 0, 0), -1)} turn={u / ROLL_R} size={soften(t, TAPE_LOW[0] - 8, TAPE_LOW[0] + 1) * soften(t, TAPE_LOW[1] + 9, TAPE_LOW[1])} />;
        })()}
      </g>
    );
  }

  /* ---- standing */
  let height = 1;
  const stack = BOOKS.map((book) => { const y = height; height += book.h; return { ...book, y }; });
  const taped = soften(t, TAPE_TOP[0], TAPE_TOP[1]);
  const top = cam.sheet([-W / 2, H + LID, -D / 2], [1, 0, 0], [0, 0, 1]);
  const way = -10 + taped * (W + 20); // up the left side, over the top, down on the right
  const nearFlaps = isShut ? [] : [lid("left", short, true), lid("front", long, true)];
  const plant = fallen(t, PLANT[0], PLANT[1] - PLANT[0]);
  return (
    <g>
      {shadow}
      {(() => { const flaps = isShut ? [] : [lid("back", long, true), lid("right", short, true)]; return <>{piece([{ d: face("right"), fill: INNER_D }, { d: face("back"), fill: INNER }], flaps)}{flaps.map((f) => f.details)}</>; })()}
      <path d={cam.path([at(W, H, 0), at(W, 4, 0)], true)} {...line(1.4)} />
      <path d={cam.path([at(W, H - 14, 24), at(W, H - 14, 38)], true)} {...line(5, "#5B3A1C")} />
      {t < CLOSE[1] + 34 && (
        <>
          {stack.map((book, i) => <Falling key={i} t={t} from={DROPS.books[i]} middle={[-18, book.y + 5, -8]} way={H + 22 - book.y}>{(lift) => <Book {...book} y={book.y + lift} />}</Falling>)}
          <Falling t={t} from={DROPS.lamp} middle={[24, 28, -9]} way={H + 8}>{(lift) => <Lamp x={24} y={2 + lift} z={-9} />}</Falling>
          <Falling t={t} from={DROPS.mug} middle={[-20, height + 6, -8]} way={34}>{(lift) => <Mug x={-20} y={height + lift} z={-8} />}</Falling>
        </>
      )}
      {piece([{ d: face("left"), fill: BOARD_L }, { d: face("front"), fill: BOARD }], nearFlaps)}
      <path d={box.front.rect(0.8, H - 7, W - 0.8, H - 0.8)} fill={BOARD_D} />
      <path d={box.front.line([[3, 3.4], [W - 26, 3.4]])} {...line(1.4, BOARD_L)} />
      <Print box={box} />
      <Label box={box} t={t} />
      {isTight && (() => { const b = cam.box([-W / 2, H, -D / 2], [W / 2, H + LID, D / 2]); return <><Solid outer={4.4} inner={1.3} sides={[{ d: b.left, fill: BOARD_L }, { d: b.front, fill: BOARD_L }, { d: b.top, fill: BOARD_LL }]} /><Wave from={[-W / 2, H, -D / 2]} till={[-W / 2, H, D / 2]} down={[0, LID, 0]} /><path d={top.line([[0.6, D / 2], [W - 0.6, D / 2]])} {...line(1.4)} />{[5, D - 5].map((v) => <path key={v} d={top.line([[6, v], [W - 6, v]])} {...line(1, BOARD)} />)}</>; })()}
      {nearFlaps.map((f) => f.details)}
      {isShut && !isTight && (["right", "left", "back", "front"] as const).map((name) => lid(name, name === "left" || name === "right" ? short : long).details)}
      {taped > 0 && (
        <>
          <path d={box.left.rect(D / 2 - ROLL_W / 2, Math.max(-2, -way), D / 2 + ROLL_W / 2, 10)} fill={TAPE} {...edge(1.2)} />
          {way > 0 && <path d={top.rect(0, D / 2 - ROLL_W / 2, Math.min(W, way), D / 2 + ROLL_W / 2)} fill={TAPE_L} {...edge(1.2)} />}
          {way > 8 && <path d={top.line([[3, D / 2 - 2.2], [Math.min(W, way) - 3, D / 2 - 2.2]])} {...line(1.1, PAPER)} />}
        </>
      )}
      {t > TAPE_TOP[0] - 9 && t < TAPE_TOP[1] + 9 && (() => {
        const u = Math.min(W + 2, Math.max(-2, way));
        const out = ROLL_R + 26 * (1 - soften(t, TAPE_TOP[0] - 9, TAPE_TOP[0] + 1)) + 24 * soften(t, TAPE_TOP[1] - 2, TAPE_TOP[1] + 9);
        return <TapeRoll centre={add(top.to(u, D / 2), [0, 1, 0], out)} across={[0, 0, 1]} along={[1, 0, 0]} up={[0, 1, 0]} turn={u / ROLL_R} size={soften(t, TAPE_TOP[0] - 9, TAPE_TOP[0] + 1) * soften(t, TAPE_TOP[1] + 9, TAPE_TOP[1])} />;
      })()}
      {plant > 0 && (
        <>
          <path d={top.disc(W / 2 + 4 + (1 - plant) * 8, D / 2, 12, 10)} fill={INK} opacity={0.3 * plant} />
          <Falling t={t} from={PLANT[0]} middle={[0, H + 30, 0]} way={30}>{(lift) => <Plant y={H + LID + lift} lean={plantLean(t)} t={t} />}</Falling>
        </>
      )}
    </g>
  );
};

