import type React from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend, soft } from "./calm";
import { Own } from "./ownIds";
import { Box, Cast, Cuboid, type Pt, Rod, type Tones, Turned3, type V, type View, add, createView, cross, range, unit } from "./officeSpace";
import { Label, type Plane, Slab, createPlane, groundShift, line } from "./officeParts";
import { ROUND, STOP_WAY, doorAt, indicatorAt, pressAt, rockAt, speedAt, steerAt, stopAt, wayAt } from "./buscockpitMotion";

/**
 * Driver's place of a city bus, the front of the bus cut open: we stand behind the driver's seat and look out at the street. Sources: briefs/buscockpit.md.
 * x to the right (doors), y forwards, z up; 1 cm = 0.52. The street behind the glass has a perspective of its own: `street`.
 */
const SHELL: Tones = { fill: "#E3E8EF", shade: "#AEB8C7", light: "#FFFFFF" };
const DASH: Tones = { fill: "#4A5468", shade: "#2D3443", light: "#69758C" };
const FLOOR: Tones = { fill: "#7D8798", shade: "#5A6475", light: "#8E99AB" };
const BLACK: Tones = { fill: "#343B47", shade: "#1F242D", light: "#5A6577" };
const YELLOW: Tones = { fill: "#F6C62C", shade: "#BE8E0E", light: "#FFE483" };
const CLOTH: Tones = { fill: "#3F74D8", shade: "#274E9C", light: "#80A9F4" };
const STEEL: Tones = { fill: "#C3CCD8", shade: "#8793A5", light: "#F2F6FA" };
const RED: Tones = { fill: "#E5382F", shade: "#A01D16", light: "#FF7D73" };
const [WIDE, DEEP, HIGH] = [64, 78, 106];
const PANE = { x0: -59, x1: 58, z0: 47, z1: 101 };
const DOOR = { y0: 14, y1: 66, z0: 2, z1: 98 };

/* ------------------------------------------------------- the street */
const EYE = { x: -14, z: 83, k: 60, high: 2.2 }; // vanishing point in the pane, size of a metre at one metre, eye above the road
const NEAREST = 3;
/** A place of the street: metres to the right, up, ahead. */
const street = (w: number, h: number, ahead: number, nearest = NEAREST): Pt => { const s = EYE.k / Math.max(nearest, ahead); return [EYE.x + w * s, EYE.z + (h - EYE.high) * s]; };
const FAR = 90;
const HOUSES = [{ wall: "#F2C79A", side: "#D9A673", high: 11 }, { wall: "#BFD3EA", side: "#93AECB", high: 13.5 }, { wall: "#F0E3C4", side: "#D3C299", high: 9.5 }];
const LONG = ROUND / 3; // of a house

const Street = ({ on, way }: { on: Plane; way: number }) => {
  const d = (points: Pt[], isOpen = false) => on.path(points, isOpen);
  const strip = (w0: number, w1: number, h = 0): Pt[] => [street(w0, h, NEAREST), street(w0, h, FAR), street(w1, h, FAR), street(w1, h, NEAREST)];
  const houses = range(20).map((i) => ({ i, from: i * LONG - (way % LONG) - LONG, kind: (i + Math.floor(way / LONG)) % 3 })).filter((q) => q.from < FAR && q.from + LONG > NEAREST + 0.2).reverse();
  const dashes = range(18).map((i) => i * LONG - (way % LONG)).filter((a) => a < 70 && a + 2.4 > NEAREST);
  const stop = STOP_WAY + 5 - way + (way > STOP_WAY + 3.2 ? ROUND : 0); // it leaves the pane before it is 1.8 m away
  const grown = 1 - soft(stop, 12, 16);
  const wall = (side: 1 | -1) => houses.map(({ i, from, kind }) => {
    const [a, b] = [Math.max(NEAREST, from), Math.min(FAR, from + LONG)];
    const w = side > 0 ? 6.2 : -9.4;
    const { wall: colour, side: dark, high } = HOUSES[(kind + (side > 0 ? 0 : 1)) % 3];
    const windows = range(3).flatMap((floor) => range(2).map((k) => ({ h: 1 + floor * 3.2, at: from + 1.1 + k * 2.6 }))).filter((q) => q.at > NEAREST && q.at + 1.4 < 46 && q.h + 1.9 < high - 0.6);
    return (
      <g key={`${side}${i}`}>
        <path d={d([street(w, 0, a), street(w, 0, b), street(w, high, b), street(w, high, a)])} fill={side > 0 ? colour : dark} {...line(Math.min(1, 7 / a), a > 24 ? "#5B6880" : INK)} />
        <path d={windows.map((q) => d([street(w, q.h, q.at), street(w, q.h, q.at + 1.4), street(w, q.h + 1.9, q.at + 1.4), street(w, q.h + 1.9, q.at)])).join(" ")} fill={side > 0 ? "#6E9CCB" : "#557FAC"} {...line(Math.min(0.6, 4 / a), "#3E4B60")} />
      </g>
    );
  });
  const pole = (w: number, h: number): Pt => street(w, h * grown, stop, 1);
  const s = (EYE.k / Math.max(1, stop)) * grown;
  const [sx, sz] = pole(3.35, 2.75);
  return (
    <>
      <path d={on.rect(PANE.x0, PANE.z0, PANE.x1, PANE.z1)} fill="#BFE0FA" />
      <path d={d([[-30, EYE.z], [-24, EYE.z + 5], [-19, EYE.z + 3.4], [-15, EYE.z + 6.4], [-11, EYE.z + 4], [-6, EYE.z + 5], [0, EYE.z]])} fill="#7DBE93" />
      <path d={d([[PANE.x0, EYE.z - 0.6], [PANE.x1, EYE.z - 0.6], [PANE.x1, PANE.z0], [PANE.x0, PANE.z0]])} fill="#C9CFD8" />
      <path d={d(strip(-6.4, 2))} fill="#6B7587" />
      <path d={`${d(strip(1.84, 2.04))} ${d(strip(-6.44, -6.24))}`} fill="#F4F7FB" />
      <path d={dashes.map((a) => d([street(-2.3, 0, Math.max(NEAREST, a)), street(-2.3, 0, a + 2.4), street(-2.1, 0, a + 2.4), street(-2.1, 0, Math.max(NEAREST, a))])).join(" ")} fill="#FFFFFF" />
      {wall(-1)}
      {wall(1)}
      {/* the sign of the stop: yellow disc, green ring and H */}
      {grown > 0.03 && (
        <>
          <path d={d([pole(3.35, 0), pole(3.35, 2.5)], true)} fill="none" {...line(Math.max(1.2, 0.17 * s))} />
          <path d={d([pole(3.35, 0), pole(3.35, 2.5)], true)} fill="none" {...line(Math.max(0.5, 0.08 * s), "#A9B5C6")} />
          <path d={on.circle(sx, sz, 0.46 * s, 0, 40)} fill="#1F9D57" {...line(0.8)} />
          <path d={on.circle(sx, sz, 0.36 * s, 0, 40)} fill="#FFD43B" />
          <path d={on.lines([[sx - 0.15 * s, sz - 0.2 * s, sx - 0.15 * s, sz + 0.2 * s], [sx + 0.15 * s, sz - 0.2 * s, sx + 0.15 * s, sz + 0.2 * s], [sx - 0.15 * s, sz, sx + 0.15 * s, sz]])} fill="none" {...line(Math.max(0.3, 0.085 * s), "#1F9D57")} />
        </>
      )}
    </>
  );
};

/** What is seen through the doors: pavement, wall of the houses with shop windows, and the shelter of the stop. */
const Outside = ({ view, way }: { view: View; way: number }) => {
  const scale = 20; // a metre here
  const shift = (metres: number) => { const total = ROUND * scale; const y = ((((metres - way) * scale) % total) + total) % total; return y > total / 2 ? y - total : y; };
  const facade = createPlane(view, [104, 0, 0], [0, 1, 0], [0, 0, 1]);
  const mid = 40;
  const shelter = shift(STOP_WAY) + mid;
  const shops = range(3).map((i) => shift((i + 0.5) * LONG + STOP_WAY) + mid);
  return (
    <>
      <path d={view.d([[WIDE, -60, -3], [106, -60, -3], [106, 140, -3], [WIDE, 140, -3]])} fill="#D5DAE2" />
      <path d={view.d([[WIDE, -60, -3], [WIDE + 7, -60, -3], [WIDE + 7, 140, -3], [WIDE, 140, -3]])} fill="#EEF1F5" {...line(0.8, "#9AA5B8")} />
      <path d={facade.rect(-80, -3, 160, 130)} fill="#F0E3C4" />
      <path d={facade.rect(-80, -3, 160, 10)} fill="#C9B489" />
      {shops.map((y, i) => <g key={i}><path d={facade.rect(y - 26, 16, y + 26, 76)} fill="#8FBDE6" {...line(1.4)} /><path d={facade.path([[y - 18, 17], [y - 4, 75], [y + 6, 75], [y - 8, 17]])} fill="#D6EAFB" /><path d={facade.rect(y - 30, 76, y + 30, 88)} fill={["#2EA59B", "#E5842F", "#7E57D6"][i]} {...line(1.4)} /></g>)}
      {/* shelter: posts, roof, back of glass, bench, timetable */}
      {Math.abs(shelter - mid) < 110 && (
        <>
          <path d={view.d([[92, shelter - 26, 0], [92, shelter + 26, 0], [92, shelter + 26, 82], [92, shelter - 26, 82]])} fill="#D8F0F4" opacity={0.9} {...line(1.2)} />
          <Box view={view} from={[84, shelter - 14, 18]} to={[91, shelter + 18, 21]} tones={{ fill: "#C98B4B", shade: "#955F28", light: "#E7B47C" }} outer={2.2} inner={0.8} />
          {[-11, 15].map((y) => <Rod key={y} view={view} from={[88, shelter + y, -3]} to={[88, shelter + y, 18]} r={1} tones={STEEL} outer={1.8} inner={0} n={14} />)}
          <path d={createPlane(view, [91.9, shelter - 22, 34], [0, 1, 0], [0, 0, 1]).round(0, 0, 13, 26, 1)} fill="#FFFFFF" {...line(1.2)} />
          <path d={createPlane(view, [91.9, shelter - 22, 34], [0, 1, 0], [0, 0, 1]).lines(range(5).map((i) => [2.4, 4 + i * 3.6, 10.6, 4 + i * 3.6]))} fill="none" {...line(0.8, "#8B98AB")} />
          <Box view={view} from={[74, shelter - 30, 82]} to={[94, shelter + 30, 86]} tones={BLACK} outer={2.6} inner={0.9} />
        </>
      )}
    </>
  );
};

/** A leaf of the door: frame with a long pane; it lies `out` outside the wall and `slid` along it. */
const Leaf = ({ view, y0, y1, out, slid }: { view: View; y0: number; y1: number; out: number; slid: number }) => {
  const p = createPlane(view, [WIDE + 1 + out * 3, slid, 0], [0, 1, 0], [0, 0, 1]);
  return (
    <>
      <path d={`${p.rect(y0, DOOR.z0, y1, DOOR.z1)} ${p.round(y0 + 3.4, DOOR.z0 + 9, y1 - 3.4, DOOR.z1 - 4, 2)}`} fillRule="evenodd" fill={BLACK.fill} {...line(1.5)} />
      <path d={p.round(y0 + 3.4, DOOR.z0 + 9, y1 - 3.4, DOOR.z1 - 4, 2)} fill="#CFE6F7" opacity={0.28} />
      <path d={p.path([[y0 + 6, 40], [y1 - 5, 78], [y1 - 5, 88], [y0 + 6, 50]])} fill="#FFFFFF" opacity={0.4} />
      <path d={p.lines([[y0 + 2, DOOR.z0 + 5, y1 - 2, DOOR.z0 + 5]])} fill="none" {...line(1, BLACK.light)} />
    </>
  );
};

/** A mirror as it hangs on its arm before the pane; its glass shows the side of the bus and the road behind. */
const OutMirror = ({ on, x, side, way, low }: { on: Plane; x: number; side: 1 | -1; way: number; low: number }) => (
  <>
    <path d={on.lines([[x, 103, x, 88 - low]])} fill="none" {...line(3.6)} />
    <path d={on.lines([[x, 103, x, 92 - low]])} fill="none" {...line(1.7, "#8995A9")} />
    <path d={on.round(x - 6.4, 69 - low, x + 6.4, 92 - low, 3)} fill={BLACK.fill} {...line(2)} />
    <path d={on.round(x - 4.8, 70.8 - low, x + 4.8, 90.2 - low, 1.8)} fill="#CBE4F8" {...line(0.9)} />
    <path d={on.path(([[x - 4.6, 78], [x + 4.6, 78], [x + 4.6, 72.4], [x + 3.4, 71], [x - 3.4, 71], [x - 4.6, 72.4]] as Pt[]).map(([a, b]) => [a, b - low]))} fill="#6B7587" />
    <path d={on.path(([[4.6, 88], [0.6, 80], [1, 76], [4.6, 71.8]] as Pt[]).map(([a, b]) => [x - side * a, b - low]))} fill={YELLOW.fill} {...line(0.7)} />
    <path d={range(2).map((i) => { const p = ((way * 0.5 + i) % 2) / 2; return on.lines([[x + side * (1 + 1.6 * (1 - p)), 77 - low - 5 * (1 - p), x + side * (0.9 + 1.4 * (1 - p)), Math.min(77.6, 78 - 5 * (1 - p)) - low]]); }).join(" ")} fill="none" {...line(0.7, "#FFFFFF")} />
  </>
);

const Gauge = ({ on, x, y, r, share }: { on: Plane; x: number; y: number; r: number; share: number }) => {
  const q = ((220 - 260 * share) * Math.PI) / 180;
  return (
    <>
      <path d={on.circle(x, y, r)} fill="#10151F" {...line(1.2)} />
      <path d={range(9).map((i) => { const a = ((220 - 260 * (i / 8)) * Math.PI) / 180; return on.lines([[x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86]]); }).join(" ")} fill="none" {...line(0.6, "#E9EEF4")} />
      <path d={on.lines([[x, y, x + Math.cos(q) * r * 0.72, y + Math.sin(q) * r * 0.72]])} fill="none" {...line(1, "#FF6A4D")} />
      <path d={on.circle(x, y, r * 0.16, 0, 16)} fill="#E9EEF4" />
    </>
  );
};

/** Steering wheel: nearly flat as in a bus, with a hub and three spokes; its far half lies behind the hub, the near one before it. */
const HUB: V = [-33, 45, 51];
const SteeringWheel = ({ view, degrees }: { view: View; degrees: number }) => {
  const axis = unit([0, -0.56, 0.83]);
  const q0 = (-degrees * Math.PI) / 180;
  const u: V = [1, 0, 0];
  const v = cross(axis, u);
  const spot = (r: number, q: number, up = 0): V => add(add(add(HUB, u, Math.cos(q) * r), v, Math.sin(q) * r), axis, up);
  const R = 14.6;
  const rim = view.d(range(64).map((i) => spot(R, (i / 64) * 2 * Math.PI)));
  return (
    <>
      <Rod view={view} from={[HUB[0], HUB[1] + 11, 0]} to={add(HUB, axis, -1)} r={3} tones={DASH} outer={2.8} inner={1} />
      {/* spokes with their thickness, hub, rim */}
      {[Math.PI, 0, -Math.PI / 2].map((a) => <path key={a} d={view.d([spot(2.4, a + q0 - 0.7), spot(R - 0.6, a + q0 - 0.13), spot(R - 0.6, a + q0 + 0.13), spot(2.4, a + q0 + 0.7)])} fill={BLACK.light} {...line(1.5)} />)}
      <path d={rim} fill="none" {...line(5)} />
      <path d={rim} fill="none" {...line(2.7, BLACK.fill)} />
      <path d={view.d(range(24).map((i) => spot(R + 0.3, 1.2 + (i / 23) * 1.9, 0.6)), true)} fill="none" {...line(0.9, "#8995A9")} />
      <Turned3 view={view} foot={add(HUB, axis, -1.4)} axis={axis} shape={[[0, 4.6], [1.8, 4.6], [2.6, 3.8]]} tones={BLACK} n={44} outer={2} inner={0.7} />
      <path d={view.d([spot(1.5, q0 + Math.PI / 2 - 0.5, 1.3), spot(1.5, q0 + Math.PI / 2 + 0.5, 1.3)], true)} fill="none" {...line(1, "#8995A9")} />
    </>
  );
};

const Seat = ({ view }: { view: View }) => {
  const at = (dx: number, dy: number, dz: number): V => [-33 + dx, 10 + dy, dz];
  const lean = (z: number) => -z * 0.12;
  const back = createPlane(view, at(-12, -0.15 + lean(8) + 0.4, 22), [1, 0, 0], [0, -0.12, 1]);
  return (
    <>
      <Cast view={view} points={[at(-11, 0, 0), at(11, 0, 0), at(11, 20, 0), at(-11, 20, 0)]} opacity={0.24} />
      <Box view={view} from={at(-9, 2, 0)} to={at(9, 18, 4)} tones={BLACK} outer={2.6} inner={0.9} />
      {/* bellows of the air spring */}
      {range(3).map((i) => <Box key={i} view={view} from={at(-7 + (i % 2) * 1, 4, 4 + i * 3)} to={at(7 - (i % 2) * 1, 16, 7 + i * 3)} tones={BLACK} outer={1.8} inner={0.7} />)}
      <Cuboid view={view} at={(a, b, c) => at(-12 + a, b, 13 + c + b * 0.08)} size={[24, 23, 6.6]} tones={CLOTH} outer={3.2} inner={1.2} />
      {/* arm rests point forwards: both lie behind the back */}
      <Cuboid view={view} at={(a, b, c) => at(12.6 + a, 1 + b, 28 + c)} size={[3.6, 17, 3]} tones={BLACK} outer={2.4} inner={0.8} />
      <Cuboid view={view} at={(a, b, c) => at(-16.6 + a, 1 + b, 28 + c)} size={[3.6, 17, 3]} tones={BLACK} outer={2.4} inner={0.8} />
      <Cuboid view={view} at={(a, b, c) => at(-12 + a, b + lean(c), 17 + c)} size={[24, 5, 29]} tones={CLOTH} outer={3.4} inner={1.2} />
      <Cuboid view={view} at={(a, b, c) => at(-7 + a, b + lean(c + 31), 47.4 + c)} size={[14, 4.4, 8.6]} tones={CLOTH} outer={3} inner={1.1} />
      <path d={back.round(2.4, -1.4, 21.6, 20.6, 2.4)} fill={BLACK.fill} {...line(1.3)} />
      <path d={back.lines(range(4).map((i) => [6, 3 + i * 4.4, 18, 3 + i * 4.4]))} fill="none" {...line(1, BLACK.light)} />
    </>
  );
};

export const BuscockpitObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: -30, pitch: 21, far: 760, look: [0, 38, 50], at: [101, 100], zoom: 1.12 });
  const way = wayAt(t);
  const rock = rockAt(t);
  const front = createPlane(view, [0, DEEP - 0.05, 0], [1, 0, 0], [0, 0, 1]);
  const right = createPlane(view, [WIDE - 0.05, 0, 0], [0, 1, 0], [0, 0, 1]);
  const floor = createPlane(view, [0, 0, 0.02], [1, 0, 0], [0, 1, 0]);
  const pane = front.round(PANE.x0, PANE.z0, PANE.x1, PANE.z1, 5);
  const [open, lit, fast] = [doorAt(t), stopAt(t), speedAt(t)];
  const arrow = indicatorAt(t);
  const half = (DOOR.y0 + DOOR.y1) / 2;
  const slide = open * (half - DOOR.y0 - 2.6);

  /* instrument panel before the driver, turned towards us and leaning back */
  const face = createPlane(view, [-55, 60.4, 42], [1, 0, 0], [0, 0.6, 0.8]);
  const sign = createPlane(view, [-2, 69.9, 104], [1, 0, 0], [0, 0, 1]);
  const stopBox = createPlane(view, [23.4, 9.15, 56], [1, 0, 0], [0, 0, 1]);
  const press = pressAt(t);
  const button = (x: number, y: number, colour: string) => face.round(x, y, x + 3, y + 2.6, 0.5) && <path key={`${x} ${y}`} d={face.round(x, y, x + 3, y + 2.6, 0.5)} fill={colour} {...line(0.7)} />;
  const pole = (x: number, y: number, z1: number): React.ReactNode => <Rod view={view} from={[x, y, 0]} to={[x, y, z1]} r={1.5} tones={YELLOW} outer={2.8} inner={0} />;

  return (
    <g transform={`translate(0 ${(groundShift(view, [-WIDE - 3, -4, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-WIDE - 3, WIDE + 3]} y={[-4, DEEP + 4]} tones={SHELL} />
      <g transform={`translate(0 ${rock.toFixed(3)})`}>
        <path d={floor.rect(-WIDE, 2.4, WIDE, DEEP)} fill={FLOOR.fill} {...line(1.4)} />
        <path d={range(7).map((i) => floor.lines([[-12 + i * 10.4, 5, -12 + i * 10.4, DEEP - 2]])).join(" ")} fill="none" {...line(0.7, FLOOR.shade)} />

        {/* right wall with the doors */}
        <path d={right.rect(7.6, 0, DEEP, HIGH)} fill={INK} {...line(5)} />
        <path d={right.rect(7.6, 0, DEEP, HIGH)} fill={SHELL.shade} {...line(1.4)} />
        <Own.clipPath id="doorway"><path d={right.rect(DOOR.y0, DOOR.z0, DOOR.y1, DOOR.z1)} /></Own.clipPath>
        <Own.g clipPath="url(#doorway)">
          <Outside view={view} way={way} />
          <Leaf view={view} y0={DOOR.y0} y1={half} out={soft(open, 0, 0.16)} slid={-slide} />
          <Leaf view={view} y0={half} y1={DOOR.y1} out={soft(open, 0, 0.16)} slid={slide} />
        </Own.g>
        <path d={right.rect(DOOR.y0, DOOR.z0, DOOR.y1, DOOR.z1)} fill="none" {...line(2.2)} />
        <path d={right.lines([[DOOR.y0 - 6, 24, DOOR.y0 - 6, 74]])} fill="none" {...line(4)} />
        <path d={right.lines([[DOOR.y0 - 6, 24, DOOR.y0 - 6, 74]])} fill="none" {...line(1.9, YELLOW.fill)} />
        <path d={floor.rect(WIDE - 4.4, DOOR.y0, WIDE - 0.6, DOOR.y1)} fill={YELLOW.fill} {...line(1)} />

        {/* front: wall below, pane with the street, header */}
        <path d={front.rect(-WIDE, 0, WIDE, HIGH)} fill={INK} {...line(5)} />
        <path d={front.rect(-WIDE, 0, WIDE, HIGH)} fill={SHELL.fill} {...line(1.4)} />
        <Own.clipPath id="pane"><path d={pane} /></Own.clipPath>
        <Own.g clipPath="url(#pane)">
          <Street on={front} way={way} />
          <OutMirror on={front} x={-48} low={0} side={-1} way={way} />
          <OutMirror on={front} x={47} low={16} side={1} way={way} />
          <path d={`${front.path([[-34, 45], [-14, 103], [-5, 103], [-25, 45]])} ${front.path([[-20, 45], [0, 103], [3, 103], [-17, 45]])}`} fill="#FFFFFF" opacity={0.2} />
          {/* wipers at rest, sun blind */}
          <path d={`${front.lines([[2, 45, 33, 50], [-52, 45, -14, 51]])}`} fill="none" {...line(2.2)} />
          <path d={front.rect(-41, 93, -9, 103)} fill="#4F5B70" {...line(1.4)} />
          <path d={front.lines([[-39, 95.4, -11, 95.4]])} fill="none" {...line(0.9, "#7D8AA1")} />
        </Own.g>
        <path d={pane} fill="none" {...line(2.8)} />
        {/* panel under the pane at the entrance: heater slots, first aid sign */}
        <path d={front.round(14, 8, 52, 38, 2)} fill={SHELL.shade} {...line(1.3)} />
        <path d={front.lines(range(4).map((i) => [19, 13 + i * 3.4, 37, 13 + i * 3.4]))} fill="none" {...line(1.2, "#7D889A")} />
        <path d={front.round(41, 25, 49, 34, 1)} fill="#1F9D57" {...line(1)} />
        <path d={`${front.rect(44.1, 26.6, 45.9, 32.4)} ${front.rect(42.1, 28.6, 47.9, 30.4)}`} fill="#FFFFFF" />
        <Box view={view} from={[-WIDE, 70, 101]} to={[WIDE, DEEP + 2, 114]} tones={SHELL} outer={4} inner={1.5} />
        <path d={sign.round(-19, 2, 19, 11.4, 1.4)} fill="#171B23" {...line(1.4)} />
        <Label on={sign} x={0} y={6.7} size={7} fill={blend(lit, "#4A3A22", "#FFB52E")} weight={700} spacing={0.5}>WAGEN HÄLT</Label>
        {/* inner mirror under the header */}
        <Rod view={view} from={[-1, 69, 103]} to={[-1, 66, 99]} r={0.8} tones={BLACK} outer={1.8} inner={0} n={14} />
        <Cuboid view={view} at={(a, b, c) => [-9 + a, 64 + b, 90 + c]} size={[16, 2, 9]} tones={BLACK} outer={2.2} inner={0.8} />
        <path d={createPlane(view, [-9, 63.95, 90], [1, 0, 0], [0, 0, 1]).round(1.2, 1.2, 14.8, 7.8, 0.9)} fill="#CBE4F8" {...line(0.7)} />
        <path d={createPlane(view, [-9, 63.95, 90], [1, 0, 0], [0, 0, 1]).path([[3, 1.6], [7, 7.4], [9.4, 7.4], [5.4, 1.6]])} fill="#FFFFFF" />

        {/* dashboard: body, hood over the instruments, instruments */}
        <Box view={view} from={[-WIDE + 1, 58, 0]} to={[-7, DEEP - 0.4, 40]} tones={DASH} outer={3.4} inner={1.3} />
        <Cuboid view={view} at={(a, b, c) => [-WIDE + 1 + a, 58 + b + (b < 1 ? c * 0.72 : 0), 40 + c]} size={[56, 19, 9]} tones={DASH} outer={3.4} inner={1.3} />
        <path d={face.round(6, 0.4, 41, 9.6, 1.4)} fill="#1F2632" {...line(1.2)} />
        <Gauge on={face} x={12} y={5} r={4} share={0.08 + 0.5 * fast} />
        <Gauge on={face} x={35} y={5} r={4} share={0.18 + 0.34 * fast + 0.04 * Math.sin(t / 15) * fast} />
        <path d={face.round(17.6, 1.6, 29.4, 8.4, 0.8)} fill="#0E1B2C" {...line(0.8)} />
        {([-1, 1] as const).map((side) => <path key={side} d={face.path(([[1.8, 0], [0, 1.8], [0, 0.8], [-1.8, 0.8], [-1.8, -0.8], [0, -0.8], [0, -1.8]] as Pt[]).map(([a, b]): Pt => [23.5 + side * (3 + a), 5 + b]))} fill={arrow.side === side ? blend(arrow.lit, "#24503A", "#4BE38A") : "#24503A"} />)}
        {[[1, 1.4], [1, 5.6], [43.4, 1.4], [43.4, 5.6]].map(([x, y], i) => button(x, y, [STEEL.fill, "#FFC53D", STEEL.fill, RED.fill][i]))}

        {/* wing with door buttons, ticket printer and tray for coins */}
        <Cuboid view={view} at={(a, b, c) => { const k = c > 0 ? 1 : 0; return [-9 + a * (k ? 1 : 1) + b * 0.247, 40 + b, c * (k ? 1 : 0) + 0]; }} size={[13, 30, 40]} tones={DASH} outer={3.2} inner={1.2} />
        <Cuboid view={view} at={(a, b, c) => [-9 + a + b * 0.247 - 0, 52 + b, 40 + c]} size={[13, 14, 15]} tones={BLACK} outer={2.6} inner={1} />
        <path d={createPlane(view, [-9, 51.95, 40], [1, 0, 0], [0, 0, 1]).round(1.6, 5.6, 11.4, 13.4, 0.8)} fill="#2B6CB8" {...line(1)} />
        <path d={createPlane(view, [-9, 51.95, 40], [1, 0, 0], [0, 0, 1]).lines([[3, 11, 10, 11], [3, 9, 8, 9], [3, 7.2, 9.4, 7.2]])} fill="none" {...line(0.9, "#CFE6FF")} />
        <path d={createPlane(view, [-9, 51.95, 40], [1, 0, 0], [0, 0, 1]).lines([[2.4, 3, 10.6, 3]])} fill="none" {...line(1.4)} />
        <path d={createPlane(view, [-9, 51.9, 40], [1, 0, 0], [0, 0, 1]).path([[3.4, 2.8], [9.6, 2.8], [9.6, 0.8], [8.6, 1.6], [7.5, 0.8], [6.5, 1.6], [5.5, 0.8], [4.4, 1.6], [3.4, 0.8]])} fill="#FFFFFF" {...line(0.8)} />
        {[0, 1].map((i) => <Turned3 key={i} view={view} foot={[-5 + i * 5.6, 44, 40]} shape={[[0, 2.3], [1.5, 2.2]]} tones={i ? { fill: blend(open, "#2B6A48", "#3EE07F"), shade: "#17804A", light: blend(open, "#4C8C68", "#B5FFD3") } : RED} n={28} outer={1.6} inner={0.6} />)}

        <SteeringWheel view={view} degrees={steerAt(t)} />
        {/* pedals are under the dashboard; seat */}
        <Seat view={view} />

        {/* pole with the STOP button */}
        <Rod view={view} from={[28, 69, 102]} to={[28, 12, 102]} r={1.4} tones={YELLOW} outer={2.8} inner={0} />
        {pole(28, 12, 104)}
        <Cuboid view={view} at={(a, b, c) => [23.4 + a, 9.2 + b * 1, 56 + c]} size={[9.2, 5.6, 15]} tones={YELLOW} outer={2.8} inner={1} />
        <Turned3 view={view} foot={[27.1, 9.2, 61]} axis={[0, -1, 0]} shape={[[0, 2.3], [1.5 - 0.9 * press, 2.1], [1.8 - 0.9 * press, 1.7]]} tones={{ fill: blend(lit, "#D8342C", "#FF5A48"), shade: "#A01D16", light: blend(lit, "#FF7D73", "#FFC2B4") }} n={40} outer={1.7} inner={0.6} />
        <path d={stopBox.round(0.8, 9.9, 7.6, 13.9, 0.6)} fill={blend(lit, "#5A1613", "#FF3B2B")} {...line(0.8)} />
        <Label on={stopBox} x={4.2} y={11.9} size={2.7} fill="#FFFFFF" weight={700}>STOP</Label>
      </g>
    </g>
  );
};
