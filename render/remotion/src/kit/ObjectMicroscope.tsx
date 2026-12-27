import React from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Board, Box, Cast, Loft, type Pt, Rod, type Tones, Turned3, type V, type View, add, createView, cross, dot, flatPath, hull, mixV, mul, range, ringOf, smooth, unit } from "./officeSpace";
import { blurAt, knobsAt, lampAt, noseAt, stageAt, streamAt, viewAt } from "./microscopeMotion";

/**
 * Microscope with what one sees in it: the next objective turns in, the stage rises, the leaf cells get sharp. The objectives stand round a tilted
 * axis, so only one points straight down. Sources: briefs/microscope.md. x to the right, y away from us, z up from the table.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const CREAM: Tones = { fill: "#F1EDE4", shade: "#BFB8A8", light: "#FFFEFA" };
const DARK: Tones = { fill: "#434B5B", shade: "#282E39", light: "#6E7A90" };
const STEEL: Tones = { fill: "#C6CED9", shade: "#8A96A7", light: "#F6F9FC" };
const TABLE: Tones = { fill: "#5B8DD0", shade: "#3A649E", light: "#A9CBF2" };
const GLASS = "#D8EEF8";
const LEAF = "#7CC46A";
const AXIS = -10; // x of the optical axis
const [LOW, RISE] = [52, 8]; // stage: lowest height of its upper side, way up

/** Round corner or bow: points of a circle from one angle to another, degrees. */
const bow = (x: number, z: number, r: number, from: number, to: number, n = 14): Pt[] => range(n + 1).map((i) => { const q = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + Math.cos(q) * r, z + Math.sin(q) * r]; });
const curve = (points: Pt[]): Pt[] => smooth(points.map(([x, z]): V => [x, 0, z]), 24).map(([x, , z]) => [x, z]);
const ARM: Pt[] = [[16, 11], ...curve([[40, 11], [41.6, 36], [44, 58], [42.4, 78], [36, 96], [27.6, 109], [18, 116]]), [-14, 116], [-14, 102], ...curve([[4, 102], [13, 96.6], [20.6, 87], [24.6, 74], [23.6, 60], [18.6, 48], [16, 38]])];

/* ---------------------------------------------------------------- nosepiece */
const TILT = (24 * Math.PI) / 180;
const PIVOT: V = [AXIS, 0, 101];
const NOSE = unit([-Math.sin(TILT), -0.12, -Math.cos(TILT)]);
const turnRound = (v: V, axis: V, q: number): V => add(add(mul(v, Math.cos(q)), cross(axis, v), Math.sin(q)), axis, dot(axis, v) * (1 - Math.cos(q)));
const OBJECTIVES: { long: number; ring: string }[] = [{ long: 13, ring: "#E5484D" }, { long: 27, ring: "#3D7BE8" }, { long: 17, ring: "#F2B92E" }];
const Nose = ({ view, turn }: { view: View; turn: number }) => {
  const objectives = OBJECTIVES.map((q, i) => ({ ...q, to: unit(turnRound([0, 0, -1], NOSE, ((i * 120 - 240 + turn) * Math.PI) / 180)) })).sort((a, b) => view.depth(add(PIVOT, b.to, 20)) - view.depth(add(PIVOT, a.to, 20)));
  const drawn = objectives.map(({ long, ring, to }) => {
    const foot = add(PIVOT, to, 9);
    return (
      <g key={ring}>
        <Turned3 view={view} foot={foot} axis={to} shape={[[0, 5.4], [long - 5, 5.4]]} tones={STEEL} n={44} outer={2.8} inner={0.8} />
        <Turned3 view={view} foot={add(foot, to, long * 0.42)} axis={to} shape={[[0, 5.6], [2.4, 5.6]]} tones={{ fill: ring, shade: blend(0.3, ring, "#101828"), light: blend(0.35, ring, "#FFFFFF") }} n={44} outer={0} inner={0.7} />
        <Turned3 view={view} foot={add(foot, to, long - 5)} axis={to} shape={[[0, 5.2], [3.4, 3.2], [5, 3]]} tones={STEEL} n={44} outer={2.4} inner={0} crease={80} />
      </g>
    );
  });
  const behind = objectives.filter((q) => view.depth(add(PIVOT, q.to, 20)) > view.depth(add(PIVOT, NOSE, 20))).length;
  return (
    <>
      {drawn.slice(0, behind)}
      <Turned3 view={view} foot={add(PIVOT, NOSE, -2)} axis={NOSE} shape={range(13).map((i): [number, number] => [13.4 * Math.sin((i / 12) * 1.2), 13.4 * Math.cos((i / 12) * 1.2)])} tones={DARK} n={64} outer={3.2} inner={1} crease={50} />
      {drawn.slice(behind)}
    </>
  );
};

/* ---------------------------------------------------------------- what one sees */
const CELL = { w: 27, h: 14 };
const FieldOfView = ({ at: [x, y], r, blur, t }: { at: Pt; r: number; blur: number; t: number }) => {
  const id = React.useId();
  const cells = range(6).flatMap((row) => range(4).map((i): Pt => [(i - 2) * CELL.w + (row % 2 ? 9 : -4), (row - 3) * CELL.h + 1]));
  const turn = -0.16;
  const block = (cx: number, cy: number, grow: number) => { const [w, h, c] = [CELL.w / 2 - 0.4 + grow, CELL.h / 2 - 0.4 + grow, 3]; return flatPath(([[w - c, h - c, 0], [-w + c, h - c, 90], [-w + c, -h + c, 180], [w - c, -h + c, 270]] as const).flatMap(([a, b, from]) => range(7).map((k): Pt => { const q = ((from + k * 15) * Math.PI) / 180; return [cx + a + Math.cos(q) * c, cy + b + Math.sin(q) * c]; }))); };
  /** Grains go round along the walls of their cell. */
  const grains = cells.flatMap(([cx, cy], n) => range(7).map((i): Pt => {
    const [w, h] = [CELL.w - 8.4, CELL.h - 7.6];
    const way = (((i / 7 + 0.05 * Math.sin(i * 5 + n) + (n % 2 ? 1 : -1) * streamAt(t) + n * 0.13) % 1) + 1) % 1 * 2 * (w + h);
    const [a, b] = way < w ? [way, 0] : way < w + h ? [w, way - w] : way < 2 * w + h ? [2 * w + h - way, h] : [0, 2 * (w + h) - way];
    return [cx - w / 2 + a, cy - h / 2 + b];
  }));
  const dots = (grow: number) => grains.map(([a, b]) => `M${(a - 1.7 - grow).toFixed(2)} ${b.toFixed(2)} a${(1.7 + grow).toFixed(2)} ${(1.3 + grow).toFixed(2)} 0 1 0 ${(3.4 + 2 * grow).toFixed(2)} 0 a${(1.7 + grow).toFixed(2)} ${(1.3 + grow).toFixed(2)} 0 1 0 ${(-3.4 - 2 * grow).toFixed(2)} 0 Z`).join(" ");
  const sharp = 1 - blur;
  const off = 3.6 * blur; // out of focus: three pale pictures beside each other
  return (
    <>
      <circle cx={x} cy={y} r={r + 2.2} fill={INK} {...line(2.6)} />
      <circle cx={x} cy={y} r={r} fill="#E9F7D8" />
      <clipPath id={id}><circle cx={x} cy={y} r={r} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${x} ${y}) rotate(${((turn * 180) / Math.PI).toFixed(2)})`}>
          {[[-1, -0.5], [1, -0.5], [0, 0.9]].map(([a, b], i) => (
            <g key={i} transform={`translate(${(a * off).toFixed(2)} ${(b * off).toFixed(2)})`} opacity={i === 2 ? 1 - 0.55 * blur : 0.45 * Math.min(1, blur * 3)}>
              <path d={cells.map(([cx, cy]) => block(cx, cy, -1.6 * blur)).join(" ")} fill="#BFE5A2" />
              <path d={dots(1.1 * blur)} fill={blend(blur * 0.6, "#3E9A45", "#BFE5A2")} />
            </g>
          ))}
          <path d={cells.map(([cx, cy]) => block(cx, cy, 0)).join(" ")} fill="none" {...line(1.5, "#2F7A3A")} opacity={sharp ** 2} />
        </g>
      </g>
      <circle cx={x} cy={y} r={r} fill="none" {...line(1.5)} />
      <path d={`M${x - r * 0.72} ${y - r * 0.42} A${r * 0.84} ${r * 0.84} 0 0 1 ${x - r * 0.24} ${y - r * 0.8}`} fill="none" {...line(2.2, "#FFFFFF")} opacity={0.85} />
    </>
  );
};

const VIEW: Pt = [46, 53];
const VIEW_R = 33.5;
/** The eyepiece leans to the back and a little towards us, so that one sees its lens. */
const TUBE = unit([0.55, -0.3, 0.78]);
const MOUTH: V = [AXIS, 1, 116];
export const MicroscopeObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: -20, pitch: 15, far: 850, look: [0, 0, 74], at: [116, 98], zoom: 1.02 });
  const [x0, x1, y0, y1] = [-68, 56, -38, 32];
  const ground = 189 - Math.max(view.p([x0, y0, -7])[1], view.p([x1, y0, -7])[1]);
  const head = [100, 117].map((z) => ringOf([AXIS + 2, 0, z], [0, 0, 1], 13.2, 64));
  const lamp = lampAt(t);
  const stage = LOW + RISE * stageAt(t);
  const knobs = knobsAt(t);
  const seen = viewAt(t);
  const leaf = view.p([AXIS, 0, stage + 2]);
  const middle: Pt = [leaf[0] + (VIEW[0] - leaf[0]) * seen, leaf[1] + (VIEW[1] - leaf[1]) * seen]; // the picture grows out of the leaf
  const ringPath = (z: number, r: number) => view.d(ringOf([AXIS, 0, z], [0, 0, 1], r, 48));
  /** Knob on the side of the arm that looks at us, with ribs that show how it turns. */
  const knob = (z: number, r: number, from: number, long: number, turn: number) => {
    const x = 26;
    const rim = (q: number, y: number, k = 1): V => [x + Math.cos(q) * r * k, y, z + Math.sin(q) * r * k];
    const ribs = range(18).map((i) => ((i * 20 + turn) * Math.PI) / 180);
    return (
      <>
        <Turned3 view={view} foot={[x, from, z]} axis={[0, -1, 0]} shape={[[0, r], [long, r]]} tones={DARK} n={56} outer={3} inner={1} />
        <path d={ribs.filter((q) => view.sees(rim(q, from), [Math.cos(q), 0, Math.sin(q)])).map((q) => view.d([rim(q, from - 0.6), rim(q, from - long + 0.4)], true)).join(" ")} fill="none" {...line(0.9, DARK.shade)} />
        <path d={view.d([rim(ribs[0], from - long, 0.62), rim(ribs[0], from - long, 0.9)], true)} fill="none" {...line(1.3, "#FFFFFF")} />
      </>
    );
  };
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Box view={view} from={[x0, y0, -7]} to={[x1, y1, 0]} tones={TABLE} outer={5} inner={1.7} />
      <path d={view.d([[x0 + 5, y0 + 4, 0], [x1 - 5, y0 + 4, 0], [x1 - 5, y1 - 4, 0], [x0 + 5, y1 - 4, 0]])} fill="none" {...line(1, "#D3E5FA")} />

      {/* foot with lamp */}
      <Cast view={view} points={[[-32, -20, 0], [42, -20, 0], [42, 20, 0], [42, -20, 11], [42, 8, 28]]} opacity={0.2} />
      <Board view={view} shape={[[-34, 0], [43, 0], [43, 8], ...bow(40, 8, 3, 0, 90, 5), [-24, 11], [-34, 7]]} y={[-20, 20]} tones={CREAM} outer={4.4} />
      <path d={view.d([[12, -20.1, 5.6], [22, -20.1, 5.6]], true)} fill="none" {...line(2.6, blend(lamp, "#8A94A3", "#42C97A"))} />
      <Turned3 view={view} foot={[AXIS, 0, 10.6]} shape={[[0, 12.4], [8, 10.4]]} tones={DARK} n={64} outer={3.2} inner={1} />
      <path d={ringPath(18.6, 7.4)} fill={blend(lamp, "#93A3B5", "#FFF3B0")} {...line(1)} />
      {/* light from the lamp to the leaf */}
      {lamp > 0 && <path d={flatPath(hull([...ringOf([AXIS, 0, 18.7], [0, 0, 1], 6.4, 32), ...ringOf([AXIS, 0, stage - 15], [0, 0, 1], 4.4, 32)].map(view.p)))} fill="#FFE77A" opacity={0.75 * lamp} />}

      {/* arm, condenser and stage */}
      <Board view={view} shape={ARM} y={[-7.5, 7.5]} tones={CREAM} outer={4.4} />
      <Turned3 view={view} foot={[AXIS, 0, stage - 14.6]} shape={[[0, 6], [3, 8.4], [11, 8.4]]} tones={DARK} n={52} outer={3} inner={0} />
      <Box view={view} from={[8, -6, stage - 12]} to={[21, 6, stage - 4]} tones={DARK} outer={3} inner={0.9} />
      <Box view={view} from={[-34, -20, stage - 4]} to={[15, 20, stage]} tones={DARK} outer={3.8} inner={1.2} />
      {/* slide with the leaf under its cover glass, two clips */}
      <Box view={view} from={[-31, -6.5, stage]} to={[9, 6.5, stage + 1]} tones={{ fill: GLASS, shade: "#A9CBDD", light: "#ECF8FD" }} outer={2} inner={0.6} />
      <path d={view.d([[AXIS - 6, -5, stage + 1.1], [AXIS + 6, -5, stage + 1.1], [AXIS + 6, 5, stage + 1.1], [AXIS - 6, 5, stage + 1.1]])} fill="#FFFFFF" {...line(0.7, "#7FA9BF")} />
      <path d={ringPath(stage + 1.2, 3.8)} fill={blend(lamp * 0.45, LEAF, "#F6FF9A")} {...line(0.8, "#3A8A42")} />
      {[-27, 5].map((x) => <Rod key={x} view={view} from={[x, 13, stage + 2.2]} to={[x + (x < 0 ? 4.4 : -4.4), -4, stage + 2]} r={0.9} tones={STEEL} outer={1.9} inner={0} n={16} />)}
      {[-27, 5].map((x) => <Turned3 key={x} view={view} foot={[x, 13, stage]} shape={[[0, 2], [3.4, 2]]} tones={STEEL} n={32} outer={1.8} inner={0.6} />)}

      {/* from the leaf to its picture */}
      {seen > 0.02 && <path d={[[-0.5, 0.86], [0.96, 0.28]].map(([a, b]) => `M${leaf[0]} ${leaf[1]} L${(middle[0] + a * VIEW_R * seen).toFixed(1)} ${(middle[1] + b * VIEW_R * seen).toFixed(1)}`).join(" ")} fill="none" {...line(1.4, "#5A6A80")} strokeDasharray="4 3.4" />}
      <Nose view={view} turn={noseAt(t)} />
      {/* head with the inclined eyepiece */}
      <Loft view={view} rings={head} tones={CREAM} outer={4} inner={1.2} />
      <Turned3 view={view} foot={add(MOUTH, TUBE, -5)} axis={TUBE} shape={[[0, 6.8], [32, 6.8]]} tones={STEEL} n={56} outer={3.4} inner={1.1} />
      <Turned3 view={view} foot={add(MOUTH, TUBE, 6.4)} axis={TUBE} shape={[[0, 8.2], [3.4, 8.2]]} tones={DARK} n={56} outer={2.8} inner={0.9} />
      <Loft view={view} rings={head} tones={CREAM} outer={4} inner={1.2} isOpen />
      <Turned3 view={view} foot={add(MOUTH, TUBE, 25)} axis={TUBE} shape={[[0, 8], [13, 9.2]]} tones={DARK} n={64} outer={3.4} inner={1} />
      <path d={view.d(ringOf(add(MOUTH, TUBE, 38.1), TUBE, 6, 48))} fill="#BFE0F4" {...line(1)} />
      <path d={view.d(ringOf(add(MOUTH, TUBE, 38.1), TUBE, 5, 48).slice(26, 36), true)} fill="none" {...line(1.1, "#FFFFFF")} />

      {knob(33, 10, -7.5, 7, knobs.coarse)}
      {knob(33, 5.4, -14.5, 5, knobs.fine)}

      {/* dish with a leaf of waterweed */}
      <Turned3 view={view} foot={[-49, -23, 0]} shape={[[0, 12.6], [3.4, 13]]} tones={{ fill: GLASS, shade: "#A9CBDD", light: "#ECF8FD" }} n={60} outer={2.8} inner={0.9} />
      <path d={range(5).map((i) => {
        const q = -0.5 + i * 1.257;
        const from: V = [-49, -23, 3.6];
        const tip = add(from, [Math.cos(q), Math.sin(q), 0], 10.4);
        const edge = (k: number, side: number) => add(mixV(from, tip, k), [-Math.sin(q), Math.cos(q), 0], side * 2.9 * Math.sin(Math.PI * k ** 0.8) ** 1.5);
        return view.d([...range(13).map((n) => edge(n / 12, 1)), ...range(13).map((n) => edge(1 - n / 12, -1))]);
      }).join(" ")} fill={LEAF} {...line(0.9, "#2F7A3A")} />

      {seen > 0.02 && <g opacity={Math.min(1, seen * 4)} transform={`translate(${middle[0].toFixed(2)} ${middle[1].toFixed(2)}) scale(${seen.toFixed(4)}) translate(${-VIEW[0]} ${-VIEW[1]})`}><FieldOfView at={VIEW} r={VIEW_R} blur={blurAt(t)} t={t} /></g>}
    </g>
  );
};
