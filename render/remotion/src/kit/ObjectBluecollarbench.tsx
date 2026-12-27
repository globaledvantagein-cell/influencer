import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Cuboid, type Pt, Rod, type Tones, Turned3, type V, createView, range, ringOf, roundedRect } from "./officeSpace";
import { type Plane, Slab, TICK, createPlane, groundShift, line } from "./officeParts";
import { asideAt, bubbleAt, dropAt, grooveAt, pressureAt, pushAt, rollAt, sheenAt, swingAt, tightAt, turnAt } from "./bluecollarbenchMotion";

/**
 * Bench of a plumber: a copper pipe in the vice is cut, a fitting with a gauge goes on, the pressure stays in the green.
 * Sources: briefs/bluecollarbench.md. x along the bench (and the pipe), y away from us, z up from the floor.
 */
const WOOD: Tones = { fill: "#D9A15F", shade: "#A46C35", light: "#EFC592" };
const STEEL: Tones = { fill: "#B4BFCD", shade: "#748195", light: "#E6EBF2" };
const FRAME: Tones = { fill: "#4C5A70", shade: "#313C4E", light: "#75859E" };
const CABINET: Tones = { fill: "#2F6FD0", shade: "#1F4C96", light: "#78A5F0" };
const COPPER: Tones = { fill: "#D9814A", shade: "#9A4E22", light: "#F9BC8E" };
const BRASS: Tones = { fill: "#E3B23F", shade: "#A87A14", light: "#FFE08F" };
const VICE: Tones = { fill: "#3E8A6E", shade: "#255C48", light: "#74BC9F" };
const CUTTER: Tones = { fill: "#E5483C", shade: "#A32A20", light: "#FF8A7C" };
const DARK: Tones = { fill: "#39424F", shade: "#222933", light: "#637084" };
const BOARD: Tones = { fill: "#D3DAE4", shade: "#98A4B5", light: "#EFF2F7" };
const FLOOR: Tones = { fill: "#CDD1D8", shade: "#9198A4", light: "#E1E4EA" };
const [TOP, PIPE, R] = [48, { y: 1, z: 68 }, 3.2]; // top of the bench; place and radius of the pipe
const [LEFT, CUT, END] = [-50, 8, 25]; // ends of the pipe, place of the cut
const GAUGE_WAY = 27;

type Shape = { points: Pt[]; fill: string; wide?: number };
/** A tool that hangs on the wall, with its soft shadow. */
const Hung = ({ on, x, y, shapes }: { on: Plane; x: number; y: number; shapes: Shape[] }) => (
  <g>
    <path d={shapes.map((q) => on.path(q.points.map(([a, b]) => [x + a + 1.3, y + b - 1.3]))).join(" ")} fill={INK} opacity={0.16} />
    {shapes.map((q, i) => <path key={i} d={on.path(q.points.map(([a, b]) => [x + a, y + b]))} fill={q.fill} {...line(q.wide ?? 1.5)} />)}
  </g>
);
const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const WRENCH: Shape[] = [
  { points: [[-2.2, -19], [2.2, -19], [2.8, 4], [-2.8, 4]], fill: CUTTER.fill },
  { points: [[-3.4, 4], [3.6, 4], [3.6, 7.4], [6.4, 9], [6.4, 12], [-1.4, 11], [-3.4, 8]], fill: STEEL.fill },
  { points: [[-1.8, 12.6], [6.8, 13.6], [6.4, 17], [0, 18.4], [-4.8, 15], [-4.8, 5.4], [-1.8, 5.4]], fill: STEEL.light },
];
const HAMMER: Shape[] = [
  { points: [[-1.9, -20], [1.9, -20], [1.5, 9], [-1.5, 9]], fill: WOOD.fill, wide: 1.2 },
  { points: [[-7.4, 9], [4, 9], [7.4, 11.4], [7.4, 13], [4, 14.6], [-7.4, 14.6]], fill: STEEL.fill },
];
const driver = (colour: string): Shape[] => [
  { points: [[-1.05, -5.4], [1.05, -5.4], [1.05, 0.6], [-1.05, 0.6]], fill: STEEL.fill, wide: 0.9 },
  { points: roundedRect(5, 9, 2.1, 6).map(([x, y]): Pt => [x - 2.5, y]), fill: colour },
  { points: [[-0.2, 2.4], [0.2, 2.4], [0.2, 5], [-0.2, 5]], fill: INK, wide: 0.5 },
];

export const BluecollarbenchObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 27, pitch: 21, far: 900, look: [0, 12, 54], at: [99, 99], zoom: 1.12 });
  const wall = createPlane(view, [0, 27.9, 0], [1, 0, 0], [0, 0, 1]);
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const [groove, drop, rolled, aside, push, pressure, tight] = [grooveAt(t), dropAt(t), rollAt(t), asideAt(t), pushAt(t), pressureAt(t), tightAt(t)];

  /* pipe: the part in the vice, the end that falls */
  const isCut = drop > 0;
  const pipe = (from: number, to: number, y = PIPE.y, z = PIPE.z) => (
    <>
      <Rod view={view} from={[from, y, z]} to={[to, y, z]} r={R} tones={COPPER} n={48} outer={3.4} inner={1.2} />
      <path d={view.d(ringOf([to + 0.05, y, z], [1, 0, 0], R * 0.66, 36))} fill="#5B2A12" {...line(0.8)} />
    </>
  );
  const fallen = { y: PIPE.y - 5 * rolled, z: PIPE.z - (PIPE.z - TOP - R) * drop };

  /* cutter: `out` points from the pipe to the knob, `side` to the open side of its C */
  const angle = turnAt(t) - 0.95;
  const out: V = [0, -Math.cos(angle), Math.sin(angle)];
  const side: V = [0, -Math.sin(angle), -Math.cos(angle)];
  const middle = CUT - 14.4 * aside;
  const place = (p: number, q: number, x: number): V => [middle + x, PIPE.y + out[1] * p + side[1] * q, PIPE.z + out[2] * p + side[2] * q];
  const block = (key: string, [p0, p1]: Pt, [q0, q1]: Pt, x: number, tones: Tones) => ({ key, y: place((p0 + p1) / 2, (q0 + q1) / 2, 0)[1], node: <Cuboid key={key} view={view} at={(a, b, c) => place(p0 + a, q0 + b, c - x)} size={[p1 - p0, q1 - q0, 2 * x]} tones={tones} outer={2.4} inner={0.9} /> });
  const press = 1.4 * (1 - groove);
  const parts = [
    block("rollers", [-8, -R - 0.4], [-4.6, 5], 3.2, CUTTER),
    block("spine", [-8, 9], [-8, -4.6], 3.2, CUTTER),
    block("head", [R + 2.4, 9], [-4.6, 3.4], 3.2, CUTTER),
    block("wheel", [R + 0.2, R + 2.4], [-1.6, 1.6], 0.7, STEEL),
    { key: "knob", y: place(16, 0, 0)[1], node: (
      <g key="knob">
        <Rod view={view} from={place(9, 0, 0)} to={place(12 + press, 0, 0)} r={1.2} tones={STEEL} outer={2} inner={0} />
        <Turned3 view={view} foot={place(11.4 + press, 0, 0)} axis={out} shape={[[0, 2.8], [1, 3.4], [6.4, 3.4], [7.4, 2.8]]} tones={DARK} outer={2.4} inner={0.7} n={36} />
      </g>
    ) },
  ].sort((a, b) => b.y - a.y);
  const cutter = (isNear: boolean) => parts.filter((q) => q.y < PIPE.y === isNear).map((q) => q.node);

  /* fitting with gauge: waits on a wooden block, is pushed over the end of the pipe */
  const gx = CUT - 3 + GAUGE_WAY * (1 - push);
  const dial = createPlane(view, [gx + 11, PIPE.y - 3.6, PIPE.z + 15.4], [1, 0, 0], [0, 0, 1]);
  const needle = ((225 - 215 * pressure) * Math.PI) / 180;
  const arc = (r: number, a0: number, a1: number, n: number): Pt[] => range(n + 1).map((i) => { const q = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [Math.cos(q) * r, Math.sin(q) * r]; });
  const sheen = Math.min(1, sheenAt(t) / 0.4);
  /** Strip of light on the glass, cut to its circle. */
  const strip = (from: number, wide: number): Pt[] => { const [r, a, b] = [7.2, Math.max(-7.1, from), Math.min(7.1, from + wide)]; const at = (x: number, sign: number): Pt => { const h = Math.sqrt(Math.max(0, r * r - x * x)) * sign; return [(x + h) * Math.SQRT1_2, (h - x) * Math.SQRT1_2]; }; return b <= a ? [] : [...range(9).map((i) => at(a + ((b - a) * i) / 8, 1)), ...range(9).map((i) => at(b - ((b - a) * i) / 8, -1))]; };
  const fitting = (
    <>
      <Rod view={view} from={[gx + 1.4, PIPE.y, PIPE.z]} to={[gx + 16, PIPE.y, PIPE.z]} r={4.3} tones={BRASS} n={48} outer={3} inner={1} />
      <Rod view={view} from={[gx + 11, PIPE.y, PIPE.z + 3.6]} to={[gx + 11, PIPE.y, PIPE.z + 10]} r={2} tones={BRASS} outer={2.4} inner={0} />
      <Turned3 view={view} foot={[gx, PIPE.y, PIPE.z]} axis={[1, 0, 0]} shape={[[0, 5.2], [3, 5.2]]} tones={BRASS} n={48} outer={2.8} inner={1} />
      <Turned3 view={view} foot={[gx + 16, PIPE.y, PIPE.z]} axis={[1, 0, 0]} shape={[[0, 5.2], [3, 5.2]]} tones={BRASS} n={6} crease={20} outer={2.8} inner={1} />
      <Turned3 view={view} foot={[gx + 11, PIPE.y + 2, PIPE.z + 15.4]} axis={[0, -1, 0]} shape={[[0, 9.2], [5.4, 9.2]]} tones={DARK} n={64} outer={3} inner={1} />
      <path d={dial.circle(0, 0, 7.8, 0, 56)} fill="#FFFFFF" {...line(1)} />
      {/* light that wanders over the glass */}
      {sheen > 0 && sheen < 1 && [[0, 4], [5.4, 1.6]].map(([x, wide]) => { const q = strip(-14 + 24 * sheen + x, wide); return q.length > 0 && <path key={x} d={dial.path(q)} fill="#BFDDF5" opacity={0.55} />; })}
      <path d={dial.path(arc(5.9, 60, -20, 14), true)} fill="none" {...line(1.9, blend(tight, "#8FD3AC", "#23B565"))} />
      <path d={dial.lines(range(9).map((i) => { const q = ((225 - i * 30.6) * Math.PI) / 180; return [Math.cos(q) * 3.9, Math.sin(q) * 3.9, Math.cos(q) * 4.7, Math.sin(q) * 4.7]; }))} fill="none" {...line(0.6, "#5B6880")} />
      <path d={dial.lines([[0, 0, Math.cos(needle) * 5.6, Math.sin(needle) * 5.6]])} fill="none" {...line(1.3, "#D8342F")} />
      <path d={dial.circle(0, 0, 1.1, 0, 24)} fill={INK} />
    </>
  );
  const waits = push < 0.02; // the fitting still stands to the right of the end that is cut off
  const plumb = (swingAt(t) * Math.PI) / 180;
  const bob = (along: number, across: number): Pt => [33 + Math.sin(plumb) * along + Math.cos(plumb) * across, 92 - Math.cos(plumb) * along + Math.sin(plumb) * across];
  const jaws = createPlane(view, [0, 0, 72.02], [1, 0, 0], [0, 1, 0]);
  const drawer = createPlane(view, [0, -12.05, 0], [1, 0, 0], [0, 0, 1]);

  return (
    <g transform={`translate(0 ${(groundShift(view, [62, -28, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-62, 62]} y={[-28, 38]} tones={FLOOR} />
      <path d={floor.lines([[-59, -6, 59, -6], [-59, 16, 59, 16], [-30, -25, -30, 35], [6, -25, 6, 35], [42, -25, 42, 35]])} fill="none" {...line(0.8, "#B9BEC8")} />
      <Cast view={view} points={[[-54, -18, 0], [54, -18, 0], [54, 24, 0], [-54, 24, 0]]} opacity={0.2} />

      {/* perforated wall with tools */}
      <Box view={view} from={[-52, 28, 43]} to={[52, 31, 106]} tones={BOARD} outer={4} inner={1.5} />
      <path d={range(7).flatMap((i) => range(13).map((k) => wall.circle(-47.5 + k * 7.9, 57 + i * 7.4, 0.62, 0, 10))).join(" ")} fill="#8B97A9" />
      <Hung on={wall} x={-42} y={84} shapes={WRENCH} />
      <Hung on={wall} x={-24} y={87} shapes={HAMMER} />
      {["#F2B33D", "#2F6FD0", "#E5483C"].map((colour, i) => <Hung key={colour} on={wall} x={-9.8 + i * 6.9} y={94} shapes={driver(colour)} />)}
      {/* spirit level with its bubble */}
      <Hung on={wall} x={33} y={98} shapes={[{ points: box(-16, -3.2, 16, 3.2), fill: "#F2C230" }, { points: box(-4, -1.7, 4, 1.7), fill: "#CDEB7A", wide: 1 }]} />
      <path d={wall.path(range(20).map((i): Pt => { const q = (i / 20) * 2 * Math.PI; return [33 + bubbleAt(t) * 0.9 + Math.cos(q) * 1.2, 98.1 + Math.sin(q) * 0.75]; }))} fill="#F7FFE0" {...line(0.5, "#6D8F1E")} />
      <path d={wall.lines([[31, 96.6, 31, 99.4], [35, 96.6, 35, 99.4]])} fill="none" {...line(0.6)} />
      {/* plumb line */}
      <path d={wall.path([bob(0, 0), bob(20, 0)], true)} fill="none" {...line(0.9, "#7A4E20")} />
      <path d={wall.path([bob(19, 0), bob(20, 1.4), bob(21, 2.6), bob(26, 2.6), bob(31, 0), bob(26, -2.6), bob(21, -2.6), bob(20, -1.4)])} fill={BRASS.fill} {...line(1.4)} />
      <path d={wall.path([bob(21.6, -1.2), bob(25.6, -1.2)], true)} fill="none" {...line(0.8, BRASS.light)} />
      <path d={[[33, 92], [-42, 97], [-24, 97.4], [-9.8, 101], [-2.9, 101], [4, 101]].map(([x, y]) => wall.circle(x, y, 0.8, 0.2, 14)).join(" ")} fill={INK} />

      {/* bench: legs, shelf with a crate of pipes, cabinet, top */}
      {[-52, 47].map((x) => <Box key={x} view={view} from={[x, 17, 0]} to={[x + 5, 22, 43]} tones={FRAME} outer={2.8} inner={1} />)}
      <Box view={view} from={[-49, -13, 9]} to={[6, 19, 12]} tones={WOOD} outer={2.8} inner={1} />
      <Box view={view} from={[-42, -7, 12]} to={[-8, 13, 27]} tones={CUTTER} outer={3} inner={1.2} />
      {(() => { const face = createPlane(view, [0, -7.05, 0], [1, 0, 0], [0, 0, 1]); return (
        <>
          <path d={face.lines([[-41, 22.6, -9, 22.6]])} fill="none" {...line(1.2)} />
          {[-35, -18].map((x) => <path key={x} d={face.rect(x, 20.4, x + 4, 25)} fill={STEEL.light} {...line(1)} />)}
          <path d={face.round(-30, 28.6, -20, 32.4, 1.7)} fill="none" {...line(3.4)} />
          <path d={face.round(-30, 28.6, -20, 32.4, 1.7)} fill="none" {...line(1.5, DARK.light)} />
        </>
      ); })()}
      <Box view={view} from={[10, -12, 2]} to={[48, 18, 43]} tones={CABINET} outer={3} inner={1.2} />
      {[2.8, 15, 27.2].map((z) => (
        <g key={z}>
          <path d={drawer.round(12.4, z, 45.6, z + 9.8, 1)} fill={CABINET.fill} {...line(1.2)} />
          <path d={drawer.round(22, z + 4.4, 36, z + 7, 1.2)} fill={STEEL.light} {...line(1)} />
        </g>
      ))}
      {[-52, 47].map((x) => <Box key={x} view={view} from={[x, -16, 0]} to={[x + 5, -11, 43]} tones={FRAME} outer={2.8} inner={1} />)}
      <Box view={view} from={[-54, -18, 43]} to={[54, 24, TOP]} tones={WOOD} outer={4} inner={1.5} />
      <path d={createPlane(view, [0, 0, TOP + 0.05], [1, 0, 0], [0, 1, 0]).lines([[-50, 17, -14, 17], [-6, 19.6, 30, 19.6], [-10, -13.4, 26, -13.4], [2, -8.6, 22, -8.6], [36, 14, 50, 14]])} fill="none" {...line(0.8, "#B77F43")} />

      {/* vice: base, slide, fixed jaw */}
      <Cast view={view} floor={TOP} points={[[-38, -12, TOP], [-16, -12, TOP], [-16, 14, TOP], [-38, 14, TOP], [-18, -8, TOP + 16]]} opacity={0.22} />
      <Turned3 view={view} foot={[-27, 4, TOP]} shape={[[0, 12], [3.4, 12]]} tones={VICE} outer={2.8} inner={1} n={56} />
      <Turned3 view={view} foot={[-27, 4, TOP + 3.4]} shape={[[0, 7.4], [4, 7.4]]} tones={{ fill: "#1B4638", shade: "#1B4638", light: "#1B4638" }} outer={0} inner={0} n={48} />
      <Box view={view} from={[-32, -9, TOP + 7]} to={[-22, 14, TOP + 12]} tones={VICE} outer={2.8} inner={1.1} />
      <Box view={view} from={[-37, PIPE.y + R, TOP + 9]} to={[-17, 15, 72]} tones={VICE} outer={2.8} inner={1.1} />
      <path d={jaws.rect(-36.4, PIPE.y + R + 0.7, -17.6, PIPE.y + R + 3.6)} fill={STEEL.light} />

      {/* shadow of the fitting on its way, wooden block it waits on */}
      <Cast view={view} floor={TOP} points={[gx, gx + 18].flatMap((x): V[] => [[x, PIPE.y - 4, PIPE.z], [x, PIPE.y + 4, PIPE.z]])} opacity={0.18} />
      <Cast view={view} floor={TOP} points={[[34, -6, TOP], [47, -6, TOP], [47, 8, TOP], [34, 8, TOP], [47, -6, 62]]} opacity={0.2} />
      <Box view={view} from={[34, -6, TOP]} to={[46, 8, PIPE.z - 5.4]} tones={WOOD} outer={2.8} inner={1.1} />

      {/* pipe with cutter, end that drops, fitting */}
      {cutter(false)}
      {pipe(LEFT, isCut ? CUT : END)}
      {!isCut && groove > 0.01 && <path d={view.d(ringOf([CUT, PIPE.y, PIPE.z], [1, 0, 0], R + 0.02, 48).filter((p) => view.sees(p, [0, p[1] - PIPE.y, p[2] - PIPE.z])), true)} fill="none" {...line(0.4 + 1.1 * groove, "#6A2F12")} />}
      {isCut && <Cast view={view} floor={TOP} points={[[CUT + 1, fallen.y - 3, TOP], [END + 1, fallen.y - 3, TOP], [END + 1, fallen.y + 3, TOP], [CUT + 1, fallen.y + 3, TOP]]} opacity={0.24 * drop} />}
      {waits && fitting}
      {isCut && pipe(CUT + 0.6, END, fallen.y, fallen.z)}
      {!waits && fitting}
      {cutter(true)}

      {/* moving jaw, screw and bar */}
      <Box view={view} from={[-37, -11, TOP + 8]} to={[-17, PIPE.y - R, 72]} tones={VICE} outer={2.8} inner={1.1} />
      <path d={jaws.rect(-36.4, PIPE.y - R - 3.6, -17.6, PIPE.y - R - 0.7)} fill={STEEL.light} />
      <Rod view={view} from={[-27, -11, TOP + 12]} to={[-27, -20, TOP + 12]} r={2.2} tones={STEEL} outer={2.6} inner={0.9} />
      <Rod view={view} from={[-33, -18, TOP + 4]} to={[-21, -18, TOP + 20]} r={1} tones={STEEL} outer={2.2} inner={0} />
      {[[-33, TOP + 4], [-21, TOP + 20]].map(([x, z]) => <Turned3 key={x} view={view} foot={[x, -18, z - 2.1]} shape={range(11).map((i): [number, number] => [2.1 - 2.1 * Math.cos((i / 10) * Math.PI), 2.1 * Math.sin((i / 10) * Math.PI)])} tones={DARK} outer={1.8} inner={0} n={36} crease={80} />)}

      {/* tick on the gauge */}
      {tight > 0.02 && <path d={dial.path(TICK.map(([a, b]): Pt => [a * 3.4 * tight, b * 3.4 * tight - 4.6]), true)} fill="none" {...line(1.5, "#23B565")} />}
    </g>
  );
};
