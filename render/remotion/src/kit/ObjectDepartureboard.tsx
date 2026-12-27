import { useId } from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { FONT } from "./theme";
import { blend } from "./calm";
import { Box, Cast, Cuboid, Rod, type Tones, type V, createView, range } from "./officeSpace";
import { Label, Slab, createPlane, groundShift, line } from "./officeParts";
import { CELLS, CITIES, cellAt, lampAt, secondsAt } from "./departureboardMotion";

/**
 * Departure board of a station with falling leaves: three rows, one drum per letter. It stands on the platform on two steel tubes, a bench below.
 * Sources: briefs/departureboard.md. x to the right, y away from us, z up; the front of the board is at y = 0. We look from the left.
 */
const CASE: Tones = { fill: "#25418F", shade: "#182C66", light: "#5472C8" };
const STEEL: Tones = { fill: "#AEB9C8", shade: "#748195", light: "#E8EDF4" };
const WOOD: Tones = { fill: "#C98A4B", shade: "#96602B", light: "#E9B77E" };
const STONE: Tones = { fill: "#C4C9D2", shade: "#8C94A3", light: "#E3E6EC" };
const LEAF = { upper: "#2B313C", lower: "#363D4A", letter: "#FFF6DC" };
const [GREEN, AMBER] = ["#4FE08A", "#FFC53D"];
const [LEFT, RIGHT, LOW, HIGH, DEEP] = [-61, 61, 43, 120, 17];
const CELL = { wide: 14, high: 16.4, x: -47.6, step: 15.3, z: 92.2, down: 18.5 };

/** One letter: halves of the old and the new one, and the leaf that falls between them. Drawn flat round (0, 0), y down. */
const Letter = ({ from, to, fall, id }: { from: string; to: string; fall: number; id: string }) => {
  const [w, h] = [CELL.wide / 2, CELL.high / 2];
  const turn = Math.cos(Math.PI * fall);
  /** `part` is the upper (-1) or lower (1) half of a letter; `flat` = 1 lies flat, less = it leans towards us. */
  const half = (letter: string, part: 1 | -1, flat: number, dim: number) => (
    <g transform={`scale(1 ${flat.toFixed(4)})`}>
      <path d={part < 0 ? `M${-w} -0.25 V${-h + 1.2} Q${-w} ${-h} ${-w + 1.2} ${-h} H${w - 1.2} Q${w} ${-h} ${w} ${-h + 1.2} V-0.25 Z` : `M${-w} 0.25 V${h - 1.2} Q${-w} ${h} ${-w + 1.2} ${h} H${w - 1.2} Q${w} ${h} ${w} ${h - 1.2} V0.25 Z`} fill={blend(dim, part < 0 ? LEAF.upper : LEAF.lower, "#0D1016")} />
      {letter !== " " && <g clipPath={`url(#${id}${part < 0 ? "u" : "l"})`}><text textAnchor="middle" y={6} fontFamily={FONT.display} fontWeight={700} fontSize={13.9} fill={blend(dim, LEAF.letter, "#6D6A60")}>{letter}</text></g>}
    </g>
  );
  return (
    <>
      <rect x={-w} y={-h} width={CELL.wide} height={CELL.high} rx={1.2} fill={INK} {...line(1.5)} />
      {half(fall > 0 ? to : from, -1, 1, fall > 0 ? 0.5 * (1 - fall) : 0)}
      {half(from, 1, 1, fall > 0 ? 0.45 * fall : 0)}
      {fall > 0 && turn > 0.02 && half(from, -1, turn, 0.35 * (1 - turn))}
      {fall > 0 && turn < -0.02 && half(to, 1, -turn, 0.35 * (1 + turn))}
      {fall > 0 && Math.abs(turn) < 0.98 && <path d={`M${-w} ${(-h * turn).toFixed(2)} H${w}`} fill="none" {...line(0.9)} />}
      <path d={`M${-w} 0 H${w}`} fill="none" {...line(0.7)} />
      {/* bearings of the drum */}
      <path d={`M${-w - 0.1} -1.3 V1.3 M${w + 0.1} -1.3 V1.3`} fill="none" {...line(1.5, "#7C8798")} />
    </>
  );
};

export const DepartureboardObject: Draw = ({ t }) => {
  const id = useId();
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: -25, pitch: 16, far: 780, look: [0, 4, 58], at: [101, 99], zoom: 1.12 });
  const front = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 0, 1]);
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const clock = { x: 46.6, z: 110.9, r: 5.6 };
  const hand = (degrees: number, long: number, tail = 0): [number, number, number, number] => { const q = ((90 - degrees) * Math.PI) / 180; return [clock.x - Math.cos(q) * tail, clock.z - Math.sin(q) * tail, clock.x + Math.cos(q) * long, clock.z + Math.sin(q) * long]; };
  const plank = (x0: number, x1: number, at: (b: number, c: number) => [number, number], size: [number, number]) => <Cuboid view={view} at={(a, b, c): V => { const [y, z] = at(b, c); return [x0 + a, y, z]; }} size={[x1 - x0, ...size]} tones={WOOD} outer={2.2} inner={0.9} />;

  return (
    <g transform={`translate(0 ${(groundShift(view, [-64, -36, -9]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <clipPath id={`${id}u`}><rect x={-CELL.wide / 2} y={-CELL.high / 2} width={CELL.wide} height={CELL.high / 2 - 0.25} /></clipPath>
      <clipPath id={`${id}l`}><rect x={-CELL.wide / 2} y={0.25} width={CELL.wide} height={CELL.high / 2 - 0.25} /></clipPath>
      {/* platform: paving, strip with ribs that a cane can feel, white line along the edge */}
      <Slab view={view} x={[-64, 64]} y={[-36, 34]} tones={STONE} high={9} />
      <path d={floor.lines([[-60, 6, 60, 6], [-30, -14, -30, 32], [2, -14, 2, 32], [34, -14, 34, 32]])} fill="none" {...line(0.9, "#B0B7C4")} />
      <path d={floor.rect(-59, -32.6, 59, -28.8)} fill="#FFFFFF" />
      <path d={floor.rect(-59, -25.6, 59, -16.4)} fill="#F2F4F8" {...line(1, "#8C94A3")} />
      <path d={floor.lines(range(3).map((i) => [-57, -23.4 + i * 2.4, 57, -23.4 + i * 2.4]))} fill="none" {...line(0.55, "#A9B2C0")} />

      {/* tubes, bench */}
      <Cast view={view} points={[[-44, 6, 0], [44, 6, 0], [44, 12, 0], [-44, 12, 0]]} opacity={0.14} />
      {[43, -43].map((x) => (
        <g key={x}>
          <Box view={view} from={[x - 7, 0, 0]} to={[x + 7, 16, 2.6]} tones={{ ...STEEL, light: STEEL.fill }} outer={2.4} inner={0.7} />
          <path d={[-1, 1].map((side) => createPlane(view, [x, 3.4, 2.65], [1, 0, 0], [0, 1, 0]).circle(side * 4.4, 0, 0.9, 0, 24)).join(" ")} fill={STEEL.shade} {...line(0.5)} />
          <Rod view={view} from={[x, 9, 2]} to={[x, 9, LOW]} r={2.7} tones={STEEL} outer={3.4} inner={0} />
        </g>
      ))}
      <Cast view={view} points={[[-29, -8, 0], [19, -8, 0], [19, 10, 0], [-29, 10, 0]]} opacity={0.2} />
      {[12, -22].map((x) => (
        <g key={x}>
          <Box view={view} from={[x - 2, 5.4, 0]} to={[x + 2, 8.6, 28]} tones={STEEL} faces={{ a0: STEEL.shade }} outer={2.4} inner={0} />
          <Box view={view} from={[x - 2, -8, 0]} to={[x + 2, -4.8, 14]} tones={STEEL} faces={{ a0: STEEL.shade }} outer={2.4} inner={0} />
        </g>
      ))}
      {[17, 26.2].map((z) => <g key={z}>{plank(-30, 20, (b, c) => [3.4 + b + (z + c - 14) * 0.12, z + c], [1.8, 5])}</g>)}
      {[0.6, -9].map((y) => <g key={y}>{plank(-30, 20, (b, c) => [y + b, 14 + c], [8, 2.4])}</g>)}

      {/* board */}
      <Box view={view} from={[LEFT, 0, LOW]} to={[RIGHT, DEEP, HIGH]} tones={CASE} outer={5} inner={1.7} />
      <path d={range(4).map((i) => view.d([[LEFT, 4 + i * 3.1, 52], [LEFT, 4 + i * 3.1, 66]], true)).join(" ")} fill="none" {...line(0.8, CASE.shade)} />
      <path d={front.round(LEFT + 2.4, LOW + 2.4, RIGHT - 2.4, 101.8, 1.6)} fill="#10162A" {...line(1.4)} />
      {/* head: train, word, clock */}
      <path d={front.round(-57.6, 105.2, -42.4, 116.6, 2.6)} fill="#FFFFFF" {...line(1.4)} />
      <path d={front.round(-55.8, 110.8, -51, 114.8, 0.9)} fill="#25418F" />
      <path d={front.round(-49.4, 110.8, -44.6, 114.8, 0.9)} fill="#25418F" />
      <path d={[-54.2, -45.8].map((x) => front.circle(x, 108, 1.1, 0, 20)).join(" ")} fill={AMBER} {...line(0.6)} />
      <path d={front.lines([[-56, 103.6, -44, 103.6]])} fill="none" {...line(1.3, "#FFFFFF")} />
      <Label on={front} x={-38} y={110.8} size={14.4} fill="#FFFFFF" anchor="start">Abfahrt</Label>
      <path d={front.circle(clock.x, clock.z, clock.r + 1.2, 0, 72)} fill="#FFFFFF" {...line(1.7)} />
      <path d={range(12).map((i) => { const [c, s] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]; return front.lines([[clock.x + c * 5, clock.z + s * 5, clock.x + c * 5.5, clock.z + s * 5.5]]); }).join(" ")} fill="none" {...line(0.7)} />
      <path d={front.lines([hand(304, 2.3)])} fill="none" {...line(1.5)} />
      <path d={front.lines([hand(45, 4.1)])} fill="none" {...line(0.9)} />
      <path d={front.lines([hand(secondsAt(t), 3.9, 1.3)])} fill="none" {...line(0.55, "#D8342F")} />
      <path d={front.circle(clock.x, clock.z, 0.8, 0, 20)} fill="#D8342F" />

      {/* rows of letters */}
      {CITIES.map((city, row) => (
        <g key={city}>
          <path d={front.circle(-55.6, CELL.z - row * CELL.down, 2, 0, 28)} fill={blend(lampAt(t, row), "#2A3A4E", GREEN)} {...line(1)} />
          {range(CELLS).map((cell) => <g key={cell} transform={view.lay(front.at(CELL.x + CELL.wide / 2 - 3 + cell * CELL.step, CELL.z - row * CELL.down), [1, 0, 0], [0, 0, -1])}><Letter id={id} {...cellAt(t, row, cell)} /></g>)}
        </g>
      ))}
    </g>
  );
};
