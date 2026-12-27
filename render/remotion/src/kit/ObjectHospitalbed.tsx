import { type Draw, back as appearing, ease } from "./objectStyle";
import { blend, soft } from "./calm";
import { Box, Cast, Cuboid, Loft, flatPath, hull, type Pt, Rod, type Tones, Turned3, type V, Wire, createView, range, roundedRect, smooth } from "./officeSpace";
import { Slab, createPlane, groundShift, line } from "./officeParts";
import { backAt, dropAt, motorAt, sweepAt, swingAt } from "./hospitalbedMotion";

/**
 * Empty hospital bed that raises its back part; drip stand and monitor behind it.
 * Sources: briefs/hospitalbed.md. x from the head (left) to the foot, y away from us (0 = our side of the bed), z up.
 */
const STEEL: Tones = { fill: "#B9C3D1", shade: "#7C889B", light: "#EEF2F7" };
const BOARD: Tones = { fill: "#4E9FD8", shade: "#2B6A9E", light: "#93CBF0" };
const SHEET: Tones = { fill: "#F5F8FC", shade: "#CBD6E5", light: "#F5F8FC" }; // cloth has two tones only
const PILLOW: Tones = { fill: "#FFFFFF", shade: "#DCE4EF", light: "#FFFFFF" };
const BLANKET: Tones = { fill: "#59C2AE", shade: "#3FA592", light: "#7FD6C5" };
const PLASTIC: Tones = { fill: "#F2F4F8", shade: "#BFC8D6", light: "#FFFFFF" };
const DARK: Tones = { fill: "#343C49", shade: "#1F252E", light: "#5C6879" };
const FLOOR: Tones = { fill: "#CBD9DC", shade: "#93A6AB", light: "#E4EDEF" };
const FLUID: Tones = { fill: "#CDEBFA", shade: "#93C3DE", light: "#F1FAFF" };
const [GREEN, BLUE] = ["#4FE08A", "#58B8FF"];
const [WIDE, HINGE, TOP, FOAM] = [48, -8, 38, 10]; // width of the bed, hinge of the back part, height of the frame, thickness of the mattress
const BACK_LONG = 50;
const SCREEN = { x0: 4, x1: 42, z0: 76, z1: 102 };

/** One beat of the heart: rest, small wave, sharp peak, round wave, rest. */
/** Half a wave of the given width and height from x on. */
const hump = (x: number, wide: number, high: number): Pt[] => range(9).map((i) => [x + (i / 8) * wide, high * Math.sin((i / 8) * Math.PI) ** 1.5]);
const BEAT: Pt[] = [[0, 0], ...hump(1.2, 2.4, 1.1), [4.4, 0], [4.8, -0.9], [5.6, 7.4], [6.4, -2], [6.9, 0], ...hump(7.8, 3.2, 2), [12, 0]];
const HEART: Pt[] = range(3).flatMap((k) => BEAT.map(([x, y]): Pt => [x + k * 12, y])).slice(0, -1);
const WAVE: Pt[] = range(141).map((i): Pt => { const q = (i / 48) * 2 * Math.PI; return [i * 0.25, 1.9 + 1.7 * Math.sin(q) + 0.55 * Math.sin(2 * q + 0.5)]; });
/** The part of a line between two values of x. */
const between = (points: Pt[], from: number, to: number): Pt[] => {
  const cut = (x: number): Pt | undefined => { const i = points.findIndex((p, k) => k > 0 && points[k - 1][0] <= x && p[0] >= x); if (i < 0) return undefined; const [a, b] = [points[i - 1], points[i]]; return [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1)]; };
  const [first, last] = [cut(from), cut(to)];
  return [...(first ? [first] : []), ...points.filter(([x]) => x > from && x < to), ...(last ? [last] : [])];
};

export const HospitalbedObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 27, pitch: 21, far: 900, look: [0, 20, 54], at: [99, 99], zoom: 1 });
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const q = (backAt(t) * Math.PI) / 180;
  const [motor, sweep, drop, swing] = [motorAt(t), sweepAt(t), dropAt(t), swingAt(t)];
  const turned = soft(backAt(t), 12, 40); // the raised face turns away from the light, little by little
  /** On the back part: a from its upper end to the hinge, b away from us, c up from the frame. */
  const onBack = (a: number, b: number, c: number): V => [HINGE - (BACK_LONG - a) * Math.cos(q) + c * Math.sin(q), b, TOP + (BACK_LONG - a) * Math.sin(q) + c * Math.cos(q)];
  const onSeat = (a: number, b: number, c: number): V => [HINGE + a, b, TOP + c];
  /** A soft slab with round corners: from (a0, b0) to (a1, b1), between the heights c0 and c1. */
  const cushion = (at: (a: number, b: number, c: number) => V, [a0, b0, a1, b1]: number[], [c0, c1]: number[], r: number, tones: Tones, outer: number, round = 1.6) => {
    const rings = [[c0, round], [c0 + round * 0.5, 0.3], [c0 + round, 0], [c1 - round, 0], [c1 - round * 0.4, round * 0.35], [c1, round * 1.3]].map(([c, inset]) => roundedRect(a1 - a0 - 2 * inset, b1 - b0 - 2 * inset, r, 12).map(([x, y]) => at(a0 + inset + x, b0 + inset + y, c)));
    return (
      <>
        <Loft view={view} rings={rings} tones={tones} caps={{ to: at === onBack ? blend(turned, tones.light, tones.shade) : tones.light }} outer={outer} inner={0} crease={80} isSoft={at === onBack} />
        {/* the outline once more on top, in one line: the round skin bites small teeth into it */}
        <path d={flatPath(hull(rings.flat().map(view.p)))} fill="none" {...line(Math.max(1.3, outer * 0.36))} />
      </>
    );
  };
  const plate = (x0: number, x1: number, z0: number, z1: number, tones: Tones) => <Loft view={view} rings={[x0, x1].map((x) => roundedRect(WIDE + 4, z1 - z0, 7, 8).map(([y, z]): V => [x, y - 2, z0 + z]))} tones={tones} outer={3.6} inner={1.3} />;
  const castor = (x: number, y: number) => (
    <g key={`${x} ${y}`}>
      <Box view={view} from={[x - 2, y - 2, 8]} to={[x + 2, y + 2, 13]} tones={STEEL} outer={2.4} inner={0.8} />
      <Turned3 view={view} foot={[x, y - 1.8, 5]} axis={[0, 1, 0]} shape={[[0, 5], [3.6, 5]]} tones={DARK} outer={2.6} inner={0.9} n={40} />
      <path d={createPlane(view, [0, y - 1.85, 0], [1, 0, 0], [0, 0, 1]).circle(x, 5, 2.2, 0, 32)} fill={STEEL.light} {...line(0.9)} />
    </g>
  );
  const rail = createPlane(view, [0, -3.05, 0], [1, 0, 0], [0, 0, 1]);
  const fold = createPlane(view, [HINGE, -3.05, TOP], [1, 0, 0], [0, 0, 1]);
  /** Side rail that turns with the back part. */
  const grip = (a0: number, a1: number, c0: number, c1: number) => view.d(roundedRect(a1 - a0, c1 - c0, Math.min(2.4, (c1 - c0) / 2), 6).map(([a, c]) => onBack(a0 + a, -4.05, c0 + c)));
  const glass = createPlane(view, [SCREEN.x0, 43.95, SCREEN.z0], [1, 0, 0], [0, 0, 1]);
  const head = sweep * 36;
  const curve = (points: Pt[], up: number, colour: string) => (
    <path d={[between(points, 0, Math.max(0.1, head)), between(points, Math.min(35, head + 3.4), 35)].filter((p) => p.length > 1).map((p) => glass.path(p.map(([x, y]) => [x + 1.5, y + up]), true)).join(" ")} fill="none" {...line(1.05, colour)} />
  );
  const tube = smooth([[-66, 29, 83], [-66.1, 29, 75], [-65 + swing * 0.4, 28.6, 69 + swing * 0.2], [-60.6 + swing * 0.4, 28.6, 67.4], [-56.8, 29, 71.4], [-56, 29.4, 79.6]], 10);

  return (
    <g transform={`translate(0 ${(groundShift(view, [74, -16, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-74, 74]} y={[-16, 62]} tones={FLOOR} />
      <path d={floor.lines([[-71, 6, 71, 6], [-71, 28, 71, 28], [-44, -13, -44, 59], [-15, -13, -15, 59], [14, -13, 14, 59], [43, -13, 43, 59]])} fill="none" {...line(0.8, "#C4D3D7")} />

      {/* monitor: its pole is clamped to the far side of the frame */}
      <Rod view={view} from={[23, 50.4, 34]} to={[23, 50.4, 76]} r={1.7} tones={STEEL} outer={2.6} inner={0} />
      <Loft view={view} rings={[52, 44].map((y) => roundedRect(44, 32, 3.4, 6).map(([x, z]): V => [1 + x, y, 73 + z]))} tones={PLASTIC} caps={{ to: PLASTIC.fill }} outer={3.4} inner={1.2} />
      <path d={glass.round(0, 0, 38, 26, 1.6)} fill="#13202E" {...line(1.3)} />
      <path d={glass.lines([[1.4, 11.4, 36.6, 11.4]])} fill="none" {...line(0.5, "#2C4258")} />
      {curve(HEART, 15.4, GREEN)}
      {curve(WAVE, 3.6, BLUE)}

      {/* chassis: castors, base, lifting unit */}
      <Cast view={view} points={[[-60, 0, 0], [62, 0, 0], [62, WIDE, 0], [-60, WIDE, 0]]} opacity={0.2} />
      {[[-46, WIDE - 5], [46, WIDE - 5]].map(([x, y]) => castor(x, y))}
      <Box view={view} from={[-50, 4, 12]} to={[50, WIDE - 4, 16]} tones={STEEL} outer={3.2} inner={1.1} />
      {[-24, 24].map((x) => <Box key={x} view={view} from={[x - 7, 12, 16]} to={[x + 7, WIDE - 12, 31]} tones={PLASTIC} outer={2.8} inner={1} />)}
      {[[-46, 4], [46, 4]].map(([x, y]) => castor(x, y))}
      {plate(-65, -61, 27, 66, BOARD)}
      {/* drip: its pole is clamped to the head board */}
      <Rod view={view} from={[-62, 32, 40]} to={[-63, 32, 121]} r={1.3} tones={STEEL} outer={2.4} inner={0} />
      <Wire view={view} points={smooth([[-58, 31, 115.6], [-58.4, 31, 119.4], [-63, 32, 121], [-67.6, 31, 119.4], [-68, 30, 115.6]], 7)} r={0.8} tones={STEEL} outer={2} />
      {/* bag, drip chamber, tube */}
      <Loft view={view} rings={[[-1.4, 1.2], [0, 0], [1.4, 1.2]].map(([y, inset]) => roundedRect(14 - 2 * inset, 21 - 2 * inset, 3, 7).map(([x, z]): V => [-73 + inset + x, 29 + y, 94 + inset + z]))} tones={FLUID} caps={{ from: "#E3F4FD" }} outer={2.6} inner={0} />
      <path d={createPlane(view, [-66, 27.5, 94], [1, 0, 0], [0, 0, 1]).path([[-5, 2.4], [5, 2.4], [5, 14], [-5, 14]])} fill="#A8DCF6" />
      <path d={createPlane(view, [-66, 27.45, 94], [1, 0, 0], [0, 0, 1]).round(-3.6, 5, 3.6, 11, 0.8)} fill="#FFFFFF" {...line(0.7)} />
      <path d={createPlane(view, [-66, 27.4, 94], [1, 0, 0], [0, 0, 1]).lines([[-1.8, 9, 1.8, 9], [-1.8, 7, 0.8, 7]])} fill="none" {...line(0.7, "#58A9D6")} />
      <Wire view={view} points={tube} r={0.7} tones={FLUID} outer={1.4} />
      <Turned3 view={view} foot={[-66, 29, 83]} shape={[[0, 1], [1, 2.2], [9, 2.2], [10, 1]]} tones={FLUID} outer={1.9} inner={0} n={28} />
      {(() => {
        const chamber = createPlane(view, [-66, 26.7, 83], [1, 0, 0], [0, 0, 1]);
        const r = 0.35 + 0.65 * drop.grown;
        return (
          <>
            <path d={chamber.rect(-1.7, 1, 1.7, 3.2)} fill="#58B0E0" />
            {drop.grown > 0.02 && <path d={chamber.circle(0, 8.6 - r - 4.6 * drop.fallen, r, 0, 24)} fill="#58B0E0" opacity={drop.fallen > 0.9 ? (1 - drop.fallen) * 10 : 1} />}
          </>
        );
      })()}
      <Box view={view} from={[-67.8, 27, 72.4]} to={[-64.4, 30.4, 77.4]} tones={PLASTIC} outer={1.7} inner={0.6} />
      {/* free end of the tube with its cap, hung on a small hook */}
      <Rod view={view} from={[-63, 32, 86.4]} to={[-55.6, 29.4, 86.4]} r={0.8} tones={STEEL} outer={1.5} inner={0} />
      <Turned3 view={view} foot={[-56, 29.4, 79.4]} shape={[[0, 0.9], [1, 1.7], [5.4, 1.7], [6.6, 1]]} tones={BOARD} outer={1.7} inner={0} n={28} />
      <Box view={view} from={[-66, 29.4, 60]} to={[-60, 34.6, 64.4]} tones={STEEL} outer={2} inner={0.7} />

      <Box view={view} from={[-61, 0, 31]} to={[61, WIDE, TOP - 1]} tones={STEEL} outer={3.4} inner={1.2} />

      {/* strut that pushes the back part up */}
      {backAt(t) > 3 && <Rod view={view} from={[-34, 6, TOP - 1]} to={onBack(18, 6, -1)} r={1.6} tones={STEEL} outer={2.4} inner={0} />}
      {/* back part: frame, mattress, pillow, side rail */}
      <Cuboid view={view} at={(a, b, c) => onBack(4 + a, 1 + b, c - 2)} size={[BACK_LONG - 9, WIDE - 2, 2]} tones={STEEL} outer={2} inner={0.8} />
      {cushion(onBack, [1.4, 0.6, BACK_LONG + 1, WIDE - 0.6], [0, FOAM], 3, SHEET, 3.4)}
      {cushion(onBack, [3.6, 5, 22, WIDE - 14], [FOAM - 1, FOAM + 6.4], 6, PILLOW, 2.8, 2.6)}
      <Cuboid view={view} at={(a, b, c) => onBack(12 + a, -4 + b, -1 + c)} size={[32, 2.4, 17]} tones={PLASTIC} outer={2.8} inner={1} />
      <path d={`${grip(16, 26, 9, 13.4)} ${grip(30, 40, 9, 13.4)}`} fill="#8FA0B6" {...line(1.1)} />
      <path d={grip(16, 40, 2.6, 5.4)} fill={BOARD.fill} {...line(0.9)} />

      {/* seat and legs: mattress, blanket with its edge turned over */}
      {cushion(onSeat, [0, 0.6, 68, WIDE - 0.6], [0, FOAM], 3, SHEET, 3.4)}
      {cushion(onSeat, [16, -2.4, 69, WIDE + 1.6], [-1, FOAM + 2], 3, BLANKET, 3, 1.8)}
      <path d={fold.path([[12, 0], [23.4, 0], [23.4, FOAM + 3], [12, FOAM + 3]])} fill={SHEET.fill} {...line(2)} />
      <path d={fold.lines([[15.8, 2, 15.8, FOAM + 2], [19.6, 2, 19.6, FOAM + 2]])} fill="none" {...line(0.8, SHEET.shade)} />
      {cushion(onSeat, [12, -3, 23.4, WIDE + 1.8], [FOAM + 1.4, FOAM + 4.2], 1.2, SHEET, 2, 1.2)}
      <path d={[15.8, 19.6].map((a) => view.d([onSeat(a, 0, FOAM + 4.25), onSeat(a, WIDE - 3.4, FOAM + 4.25)], true)).join(" ")} fill="none" {...line(0.8, SHEET.shade)} />
      {/* hinge of the back part on the front beam */}
      <path d={rail.circle(HINGE, TOP - 3.4, 2.1)} fill={STEEL.light} {...line(1.3)} />
      <path d={rail.circle(HINGE, TOP - 3.4, 0.7, 0, 20)} fill={DARK.fill} />
      {/* handset on the frame */}
      <path d={rail.round(8, 22.6, 17.4, 36.6, 2)} fill={DARK.fill} {...line(2)} />
      <path d={rail.path([[9.8, 30.6], [15.6, 30.6], [12.7, 34.6]])} fill={blend(motor, "#8FA0B6", GREEN)} {...line(0.8)} />
      <path d={rail.path([[9.8, 28.2], [15.6, 28.2], [12.7, 24.4]])} fill="#8FA0B6" {...line(0.8)} />
      {plate(61, 65, 27, 60, BOARD)}
      <path d={createPlane(view, [65.05, 0, 0], [0, 1, 0], [0, 0, 1]).round(12, 44, 36, 52, 2.6)} fill={BOARD.light} {...line(1.2)} />
    </g>
  );
};
