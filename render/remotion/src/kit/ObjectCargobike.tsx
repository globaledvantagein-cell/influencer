import type React from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { soft } from "./calm";
import { Own } from "./ownIds";
import { Box, Cast, Cuboid, type Pt, Rod, type Tones, Turned3, type V, type View, Wire, createView, flatPath, range, ringOf, smooth } from "./officeSpace";
import { Slab, createPlane, groundShift, line, scatter } from "./officeParts";
import { isLockedAt, lidAt, sagAt, standAt, tripAt, wayAt } from "./cargobikeMotion";

/**
 * Delivery bike with a box before the rider ("Long John"): parcels go in, the lid shuts, it rolls. Sources: briefs/cargobike.md.
 * x forwards, y away from us, z up; 1 cm = 0.6. The bike keeps its place, the street runs under it.
 */
const FLOOR: Tones = { fill: "#C9D0DA", shade: "#8E99AA", light: "#DFE4EB" };
const LANE = "#C96F5E";
const FRAME: Tones = { fill: "#1FA08F", shade: "#13695E", light: "#7CDCCB" };
const RUBBER: Tones = { fill: "#343B47", shade: "#1F242D", light: "#5A6577" };
const STEEL: Tones = { fill: "#C3CCD8", shade: "#8793A5", light: "#F2F6FA" };
const DARK: Tones = { fill: "#454E5E", shade: "#292F3B", light: "#707C92" };
const CASE: Tones = { fill: "#F6B72C", shade: "#C08411", light: "#FFDC86" };
const CARTON: Tones = { fill: "#D9A66C", shade: "#AC7A42", light: "#EBC796" };
const LEATHER: Tones = { fill: "#8A5A34", shade: "#5C3A1E", light: "#C08F62" };
const LEAF: Tones = { fill: "#3DB574", shade: "#237A4B", light: "#8FE0AE" };
const [X0, X1, Y0, Y1] = [-80, 80, -26, 46];
const REAR = { x: -55, r: 21 };
const FRONT = { x: 60, r: 15.5 };
const BOX = { x0: -13, x1: 38, y0: -17, y1: 17, z0: 19, z1: 64 };
const WALL = 1.8;
/** Parcels: size, place on the pile, place in the box (their lower left near corners). The first to go is the highest. */
const PARCELS: { size: V; pile: V; stowed: V; tones: Tones }[] = [
  { size: [24, 20, 12], pile: [49, 21, 42], stowed: [-10, -9, 28], tones: CARTON },
  { size: [18, 24, 24], pile: [52, 19, 18], stowed: [17, -13, 34], tones: { fill: "#4E8DE8", shade: "#2C5FAE", light: "#9CC2FA" } },
  { size: [26, 26, 18], pile: [48, 18, 0], stowed: [-10.4, -13, 40], tones: CARTON },
];
const ABOVE = 72; // height of the lower side of a parcel at the top of its way

const Parcel = ({ view, index, t }: { view: View; index: number; t: number }) => {
  const { size: [a, b, c], pile, stowed, tones } = PARCELS[index];
  const trip = tripAt(index, t);
  const base = trip.isDown ? stowed[2] : pile[2];
  const at: V = [pile[0] + (stowed[0] - pile[0]) * trip.along, pile[1] + (stowed[1] - pile[1]) * trip.along, base + (ABOVE - base) * trip.height];
  const front = createPlane(view, [at[0], at[1] - 0.04, at[2]], [1, 0, 0], [0, 0, 1]);
  const top = createPlane(view, [at[0], at[1], at[2] + c + 0.04], [1, 0, 0], [0, 1, 0]);
  const side = createPlane(view, [at[0] + a + 0.04, at[1], at[2]], [0, 1, 0], [0, 0, 1]);
  return (
    <>
      <Box view={view} from={at} to={[at[0] + a, at[1] + b, at[2] + c]} tones={tones} outer={3} inner={1.2} />
      {/* tape over the top and a little down, label with lines, arrows for "this side up" */}
      <path d={top.rect(a / 2 - 2, 0.5, a / 2 + 2, b - 0.5)} fill={index === 1 ? "#D6E6FF" : "#F6E2BE"} {...line(0.6, tones.shade)} />
      <path d={front.rect(a / 2 - 2, c - 4.4, a / 2 + 2, c - 0.6)} fill={index === 1 ? "#BCD5FC" : "#EBD0A0"} {...line(0.6, tones.shade)} />
      <path d={side.round(b - 11, c - 9.4, b - 2.4, c - 2.6, 0.6)} fill="#FFFFFF" {...line(0.9)} />
      <path d={side.lines([[b - 8.6, c - 4.6, b - 4.8, c - 4.6], [b - 8.6, c - 6.8, b - 6, c - 6.8]])} fill="none" {...line(0.8, "#8B98AB")} />
      <path d={[3, 6.4].map((x) => front.path([[x, 2.4], [x, 6.6]], true) + front.path([[x - 1.2, 5.2], [x, 6.8], [x + 1.2, 5.2]], true)).join(" ")} fill="none" {...line(0.8, tones.shade)} />
    </>
  );
};

/** Wheel: tyre as a round tube, rim, crossing spokes, hub. */
const Wheel = ({ view, x, r, turn }: { view: View; x: number; r: number; turn: number }) => {
  const ring = (rr: number, dy = 0) => ringOf([x, dy, r], [0, 1, 0], rr, 72);
  const closed = (points: V[]) => [...points, points[0], points[1]];
  const spot = (rr: number, q: number, dy: number): V => [x + Math.cos(q) * rr, dy, r + Math.sin(q) * rr];
  const n = r > 18 ? 20 : 16;
  return (
    <>
      <path d={range(n).map((i) => { const q = turn + (i / n) * 2 * Math.PI; const lean = i % 4 < 2 ? 0.95 : -0.95; const dy = i % 2 ? 1.6 : -1.6; return view.d([spot(1.6, q + lean, dy), spot(r - 3.6, q, 0)], true); }).join(" ")} fill="none" {...line(0.75, "#6E7B8F")} />
      <Wire view={view} points={closed(ring(r - 1.5))} r={1.5} tones={RUBBER} outer={2.8} />
      <path d={view.d(ring(r - 3.5))} fill="none" {...line(2)} />
      <path d={view.d(ring(r - 3.5))} fill="none" {...line(1.1, STEEL.light)} />
      {/* reflectors between the spokes: they show that it turns */}
      {[0, Math.PI].map((q) => <path key={q} d={view.d([spot(r * 0.56, turn + q - 0.2, -0.6), spot(r * 0.72, turn + q - 0.16, -0.6), spot(r * 0.72, turn + q + 0.16, -0.6), spot(r * 0.56, turn + q + 0.2, -0.6)])} fill="#FF9F2E" {...line(0.8)} />)}
      <Turned3 view={view} foot={[x, 2.6, r]} axis={[0, -1, 0]} shape={[[0, 1.8], [5.2, 1.8]]} tones={STEEL} n={28} outer={1.8} inner={0.6} />
    </>
  );
};
/** Mudguard: a strip of tin that follows the tyre from `a` to `b` degrees. */
const Guard = ({ view, x, r, a, b }: { view: View; x: number; r: number; a: number; b: number }) => {
  const rows = range(17).map((i) => { const q = ((a + ((b - a) * i) / 16) * Math.PI) / 180; return [x + Math.cos(q) * (r + 1.8), r + Math.sin(q) * (r + 1.8)] as Pt; });
  const strip = (y0: number, y1: number): V[] => [...rows.map(([px, pz]): V => [px, y0, pz]), ...[...rows].reverse().map(([px, pz]): V => [px, y1, pz])];
  return <><path d={view.d(strip(-3, 3))} fill={FRAME.fill} {...line(2.6)} /><path d={view.d(strip(-2.6, -1))} fill={FRAME.light} /></>;
};

const Pedals = ({ view, turn, isFar }: { view: View; turn: number; isFar: boolean }) => {
  const c: V = [-32, isFar ? 4 : -4, 20];
  const q = turn + (isFar ? Math.PI : 0);
  const end: V = [c[0] + Math.cos(q) * 9.4, c[1], c[2] + Math.sin(q) * 9.4];
  return (
    <>
      <Rod view={view} from={c} to={end} r={0.9} tones={STEEL} outer={2} inner={0} n={14} />
      <Box view={view} from={[end[0] - 3, isFar ? c[1] : c[1] - 5.4, end[2] - 0.8]} to={[end[0] + 3, isFar ? c[1] + 5.4 : c[1], end[2] + 0.8]} tones={DARK} outer={1.8} inner={0.6} />
    </>
  );
};

/** Things at the roadside grow out of the ground at the front end and go down again at the rear end. */
const growth = (x: number) => soft(Math.min(X1 - 4 - x, x - X0 - 4), 0, 12);
const Tree = ({ view, x, p }: { view: View; x: number; p: number }) => (
  <>
    <path d={view.d(ringOf([x, 38, 0.05], [0, 0, 1], 5 * p, 32))} fill="#8E99AA" {...line(1)} />
    <Rod view={view} from={[x, 38, 0]} to={[x, 38, 34 * p]} r={1.9 * p} tones={LEATHER} outer={2.6} inner={0} />
    {/* crown of four balls; one dark outline round all of them */}
    {[true, false].map((isLine) => [[-5, 39, 38, 9.4], [6, 39, 40, 9], [0.6, 37, 49, 9.6], [1, 34, 38, 8.4]].map(([dx, y, z, r]) => <Turned3 key={`${dx}${isLine}`} view={view} foot={[x + dx * p, y, (z - r) * p]} shape={range(13).map((i): [number, number] => [r * p * (1 - Math.cos((i / 12) * Math.PI)), r * p * Math.sin((i / 12) * Math.PI)])} tones={LEAF} n={40} outer={isLine ? 3.4 : 0} inner={0} crease={80} />))}
  </>
);
const Lantern = ({ view, x, p }: { view: View; x: number; p: number }) => (
  <>
    <Rod view={view} from={[x, 40, 0]} to={[x, 40, 78 * p]} r={1.5 * p} tones={DARK} outer={2.6} inner={0} />
    <Turned3 view={view} foot={[x, 40, 0]} shape={[[0, 2.8 * p], [6 * p, 2.4 * p]]} tones={DARK} n={28} outer={2.2} inner={0.8} />
    <Turned3 view={view} foot={[x, 40, 78 * p]} shape={[[0, 3 * p], [7 * p, 4.4 * p]]} tones={{ fill: "#FFF0BF", shade: "#E9CC7D", light: "#FFFFFF" }} n={36} outer={2.4} inner={0.8} />
    <Turned3 view={view} foot={[x, 40, 85 * p]} shape={[[0, 5.4 * p], [3 * p, 1.4 * p]]} tones={DARK} n={36} outer={2.4} inner={0.8} />
  </>
);

export const CargobikeObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 24, pitch: 17, far: 900, look: [0, 0, 46], at: [97, 100], zoom: 1.03 });
  const ground = createPlane(view, [0, 0, 0.02], [1, 0, 0], [0, 1, 0]);
  const way = wayAt(t);
  const sag = -sagAt(t);
  const lid = lidAt(t);
  const lifted = (points: V[]) => points.map((q): V => [q[0], q[1], q[2] + sag]);
  const rod = (from: V, to: V, r: number, tones: Tones, outer = 2.6): React.ReactNode => <Rod view={view} from={[from[0], from[1], from[2] + sag]} to={[to[0], to[1], to[2] + sag]} r={r} tones={tones} outer={outer} inner={0} n={18} />;
  const every = 26; // joints of the paving
  const joints = range(8).map((i) => X0 + ((((i * every - way) % (8 * every)) + 8 * every) % (8 * every))).filter((x) => x > X0 + 2 && x < X1 - 2);
  const dashes = range(6).map((i) => X0 - 14 + ((((i * 34 - way) % 204) + 204) % 204)).map((x) => [Math.max(X0 + 1.5, x), Math.min(X1 - 1.5, x + 15)]).filter(([a, b]) => b - a > 0.4);
  const passing = (start: number) => { const total = 176; const x = X0 - 8 + ((((start - way) % total) + total) % total); return { x, p: growth(x) }; };
  const trees = [30, 118].map(passing);
  const lamp = passing(72);

  /* the box: opening, and the room above it into which the parcels sink */
  const z1 = BOX.z1 + sag;
  const rim: V[] = [[BOX.x0 + WALL, BOX.y0 + WALL, z1], [BOX.x1 - WALL, BOX.y0 + WALL, z1], [BOX.x1 - WALL, BOX.y1 - WALL, z1], [BOX.x0 + WALL, BOX.y1 - WALL, z1]];
  const [a, b, c] = rim.map(view.p);
  const mouth = flatPath([a, b, c, [c[0], -60], [a[0] - 60, -60], [a[0] - 60, a[1] - 40], a]);
  const near = createPlane(view, [BOX.x0, BOX.y0 - 0.05, BOX.z0 + sag], [1, 0, 0], [0, 0, 1]);
  const nose = createPlane(view, [BOX.x1 + 0.05, BOX.y0, BOX.z0 + sag], [0, 1, 0], [0, 0, 1]);
  const angle = (104 * Math.PI) / 180 * lid;
  /** A place on the lid: `u` from its hinge, `w` above its underside. */
  const onLid = (u: number, y: number, w: number): V => [BOX.x0 - 1 + u * Math.cos(angle) - w * Math.sin(angle), y, z1 - 0.7 + u * Math.sin(angle) + w * Math.cos(angle)];
  const lidBody = <><Cuboid view={view} at={(p, q, w) => onLid(p, BOX.y0 - 1 + q, w)} size={[54, 36, 3.4]} tones={CASE} outer={3.6} inner={1.4} />{lid > 0.5 && <path d={view.d([onLid(5, BOX.y0 + 3.6, -0.05), onLid(48, BOX.y0 + 3.6, -0.05), onLid(48, BOX.y1 - 3.6, -0.05), onLid(5, BOX.y1 - 3.6, -0.05)])} fill="#A87A1F" {...line(1.2)} />}</>;
  const isTopSeen = view.sees(onLid(26, 0, 3.4), [-Math.sin(angle), 0, Math.cos(angle)]);
  const trips = PARCELS.map((_, i) => tripAt(i, t));
  const inside = [0, 2, 1].filter((i) => trips[i].isDown);
  const stand = standAt(t);
  const leg = (y: number) => { const q = (-Math.PI / 2 - 0.12) + stand * -1.25; const top: V = [4, y, 17]; const foot: V = [top[0] + Math.cos(q) * 16.6, y, top[2] + Math.sin(q) * 16.6]; return <>{rod(top, foot, 1.1, DARK, 2.2)}{rod([foot[0] - 2.4, foot[1], foot[2]], [foot[0] + 2.4, foot[1], foot[2]], 1.1, DARK, 2.2)}</>; };
  const locked = isLockedAt(t);
  return (
    <g transform={`translate(0 ${(groundShift(view, [X1, Y0, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[X0, X1]} y={[Y0, Y1]} tones={FLOOR} />
      {/* red cycle track, kerb, paving that runs by */}
      <path d={ground.rect(X0, Y0, X1, 15)} fill={LANE} {...line(1.4)} />
      <path d={ground.rect(X0 + 0.8, 15, X1 - 0.8, 18)} fill="#EEF1F5" {...line(1)} />
      <path d={joints.map((x) => ground.lines([[x, 19.4, x, Y1 - 2]])).join(" ")} fill="none" {...line(1, FLOOR.shade)} />
      <path d={ground.lines([[X0 + 2, 32, X1 - 2, 32]])} fill="none" {...line(1, FLOOR.shade)} />
      <path d={dashes.map(([p, q]) => ground.rect(p, 10.6, q, 12.6)).join(" ")} fill="#FFFFFF" />
      <path d={range(26).map((i) => { const x = X0 + 2 + ((((scatter(i) * 156 - way) % 156) + 156) % 156); const y = Y0 + 4 + scatter(i + 40) * 32; const less = Math.min(1, (x - X0 - 2) / 4, (X1 - 2 - x) / 4); return ground.lines([[x, y, x + 1.6 * less, y]]); }).join(" ")} fill="none" {...line(0.8, "#A9523F")} />

      {trees.map(({ x, p }, i) => p > 0.02 && <Tree key={i} view={view} x={x} p={p} />)}
      {lamp.p > 0.02 && <Lantern view={view} x={lamp.x} p={lamp.p} />}

      {/* pile of parcels behind the bike */}
      {!trips[2].isDown && <Cast view={view} points={([[48, 18], [74, 18], [74, 44], [48, 44]] as Pt[]).map(([x, y]): V => [x, y, 0])} opacity={0.2 * (1 - trips[2].height)} />}
      {[2, 1, 0].filter((i) => trips[i].p === 0 || (!trips[i].isDown && trips[i].height < 0.9)).map((i) => <Parcel key={i} view={view} index={i} t={t} />)}

      {/* shadow of the bike */}
      <path d={view.d([[-74, -4, 0.03], [-14, -13, 0.03], [40, -13, 0.03], [74, -3, 0.03], [76, 4, 0.03], [42, 14, 0.03], [-12, 14, 0.03], [-72, 5, 0.03]])} fill={INK} opacity={0.26} />

      {/* rear part: wheel, guard, frame, chain, saddle, handlebar */}
      <Pedals view={view} turn={-way / 26} isFar />
      <Wheel view={view} x={REAR.x} r={REAR.r} turn={-way / REAR.r} />
      <Guard view={view} x={REAR.x} r={REAR.r} a={38} b={168} />
      {rod([-32, 2.4, 20], [REAR.x, 2.4, 21], 1, FRAME, 2.2)}
      {rod([-43.4, 0, 52], [REAR.x, -3, 21], 0.9, FRAME, 2.2)}
      {rod([-32, 0, 20], [-45.6, 0, 60], 1.7, FRAME)}
      {rod([-45.6, 0, 58], [-47, 0, 63], 1, STEEL, 2)}
      {rod([-41, 0, 46], [-21.6, 0, 42], 1.7, FRAME)}
      {rod([-32, 0, 20], [-20, 0, 21], 2, FRAME)}
      {rod([-18, 0, 18], [-25, 0, 62], 2, FRAME)}
      {/* battery on the seat tube, rear lamp, carrier */}
      <Cuboid view={view} at={(p, q, w) => [-33.6 + p - w * 0.34, -2.6 + q, 26 + w + sag]} size={[5, 5.2, 16]} tones={DARK} outer={2} inner={0.7} />
      {rod([-46, -3.4, 47.6], [-77, -3.4, 47.6], 0.8, DARK, 1.8)}
      {rod([-46, 3.4, 47.6], [-77, 3.4, 47.6], 0.8, DARK, 1.8)}
      {rod([-77, -3.4, 47.6], [-77, 3.4, 47.6], 0.8, DARK, 1.8)}
      {rod([-74, -3.4, 47.6], [REAR.x, -3.6, 21], 0.7, DARK, 1.6)}
      <Box view={view} from={[-79.4, -2.6, 42 + sag]} to={[-77, 2.6, 46.4 + sag]} tones={{ fill: "#E5382F", shade: "#A01D16", light: "#FF7D73" }} outer={1.8} inner={0.6} />
      {/* saddle */}
      <Turned3 view={view} foot={[-58, 0, 64.6 + sag]} axis={[1, 0, 0]} shape={range(17).map((k): [number, number] => { const p = k / 16; return [19 * p, 0.7 + 4 * Math.sin(Math.PI * Math.min(1, p * 1.55)) ** 0.8 * (p < 0.645 ? 1 : 0) + (p > 0.3 ? 1.1 * Math.sin((Math.PI * (p - 0.3)) / 0.72) : 0)]; })} tones={{ fill: LEATHER.fill, shade: LEATHER.fill, light: LEATHER.fill }} n={36} outer={2.4} inner={0} crease={80} />
      <path d={view.d(smooth(lifted([[-55.6, -2.6, 67.2], [-52, -3, 67.9], [-48, -2, 66.9]]), 6), true)} fill="none" {...line(1.3, LEATHER.light)} />
      {/* chain ring, chain in its guard, pedal */}
      <path d={view.d(lifted([[-28.6, -3.3, 16], [-30, -3.3, 14.2], [-34, -3.3, 14.2], [-55, -3.3, 18], [-57.4, -3.3, 19.4], [-57.4, -3.3, 22.6], [-55, -3.3, 24], [-34, -3.3, 26], [-30, -3.3, 25.6], [-28, -3.3, 22]]))} fill={DARK.fill} {...line(2)} />
      <path d={view.d(lifted([[-54, -3.4, 22.4], [-35, -3.4, 24.2]]), true)} fill="none" {...line(0.9, DARK.light)} />
      <path d={view.d(ringOf([-32, -3.5, 20 + sag], [0, 1, 0], 3, 32))} fill={STEEL.fill} {...line(1.2)} />
      <Pedals view={view} turn={-way / 26} isFar={false} />
      {/* handlebar: stem, bent bar, grips, bell, display */}
      {rod([-24.6, 0, 60], [-27, 0, 83], 1.4, STEEL, 2.2)}
      <Wire view={view} points={smooth(lifted([[-34, 15, 83], [-28, 12, 84.4], [-26, 5, 84], [-26, -5, 84], [-28, -12, 84.4], [-34, -15, 83]]), 6)} r={0.9} tones={STEEL} outer={2} />
      {[15, -15].map((y) => <g key={y}>{rod([-39, y * 1.07, 82.6], [-32.6, y * 0.98, 83.3], 1.5, LEATHER, 2)}</g>)}
      {rod([-26.4, -8, 84.4], [-32, -14, 80.6], 0.6, DARK, 1.4)}
      <Turned3 view={view} foot={[-26.6, -7, 85.4 + sag]} shape={[[0, 2.1], [1, 1.9], [2, 0.8]]} tones={STEEL} n={28} outer={1.6} inner={0} crease={80} />

      {/* long tube under the box, steering rod, far leg of the stand */}
      {leg(9)}
      {rod([-20, 0, 16.6], [44, 0, 16.6], 2.2, FRAME)}
      {rod([44, 0, 16.6], [50.6, 0, 40], 2.2, FRAME)}
      {rod([-19, -6, 14], [54, -6, 13.4], 0.6, STEEL, 1.5)}

      {/* box; lid behind it while it stands open */}
      {lid > 0.5 && lidBody}
      <Box view={view} from={[BOX.x0, BOX.y0, BOX.z0 + sag]} to={[BOX.x1, BOX.y1, z1]} tones={CASE} outer={4.2} inner={1.6} />
      {lid > 0 && (
        <>
          <Own.clipPath id="opening"><path d={view.d(rim)} /></Own.clipPath>
          <path d={view.d(rim)} fill="#6B4B10" {...line(1.3)} />
          <Own.g clipPath="url(#opening)">
            <path d={view.d([rim[0], rim[3], [rim[3][0], rim[3][1], BOX.z0], [rim[0][0], rim[0][1], BOX.z0]])} fill="#8A6216" />
            <path d={view.d([rim[3], rim[2], [rim[2][0], rim[2][1], BOX.z0], [rim[3][0], rim[3][1], BOX.z0]])} fill="#A87A1F" {...line(1)} />
          </Own.g>
          <Own.clipPath id="mouth"><path d={mouth} /></Own.clipPath>
          <Own.g clipPath="url(#mouth)">{inside.map((i) => <Parcel key={i} view={view} index={i} t={t} />)}</Own.g>
          <path d={flatPath([a, b, c], true)} fill="none" {...line(1.3)} />
        </>
      )}
      {trips.map((trip, i) => !trip.isDown && trip.height >= 0.9 && <Parcel key={i} view={view} index={i} t={t} />)}
      {/* its walls: ribs, sign of a parcel, reflecting stripe, lamp, lock */}
      <path d={near.lines([[3, 4, 48, 4], [3, 40.6, 48, 40.6]])} fill="none" {...line(1, CASE.shade)} />
      <path d={near.round(13, 11, 38, 35, 2)} fill="#FFFFFF" {...line(1.3)} />
      <path d={near.path([[25.5, 31], [33, 27.4], [33, 18.6], [25.5, 15], [18, 18.6], [18, 27.4]])} fill={CARTON.fill} {...line(1.2)} />
      <path d={near.path([[25.5, 31], [33, 27.4], [25.5, 23.8], [18, 27.4]])} fill={CARTON.light} {...line(1)} />
      <path d={`${near.lines([[25.5, 23.8, 25.5, 15]])}`} fill="none" {...line(1)} />
      <path d={near.path([[28.2, 29.6], [29.8, 28.9], [22.4, 25.3], [20.8, 26]])} fill="#FFFFFF" {...line(0.6)} />
      <path d={near.rect(2.4, 6.6, 48.6, 8.6)} fill="#FFFFFF" {...line(0.7)} />
      <path d={range(5).map((i) => near.rect(3 + i * 9.4, 6.8, 7.4 + i * 9.4, 8.4)).join(" ")} fill="#E5382F" />
      <path d={nose.round(5, 10, 29, 34, 2)} fill={CASE.fill} {...line(1.2)} />
      <path d={nose.rect(3, 4, 31, 6.4)} fill="#FFFFFF" {...line(0.7)} />
      <Turned3 view={view} foot={[BOX.x1, 0, 45 + sag]} axis={[1, 0, 0]} shape={[[0, 4.4], [3, 4], [3.4, 3.4]]} tones={DARK} caps={{ to: locked > 0.5 ? "#FFF2B8" : "#E9EEF4" }} n={40} outer={2.4} inner={0.8} />
      {lid <= 0.5 && lidBody}
      {lid <= 0.5 && isTopSeen && <path d={view.d([onLid(5, BOX.y0 + 4, 3.45), onLid(49, BOX.y0 + 4, 3.45), onLid(49, BOX.y1 - 4, 3.45), onLid(5, BOX.y1 - 4, 3.45)])} fill="none" {...line(1.2, CASE.shade)} />}
      <path d={near.round(23, 41.4, 28, 47.6, 0.8)} fill={STEEL.fill} {...line(1.1)} opacity={lid < 0.04 ? 1 : 0} />
      {lid < 0.04 && <path d={near.circle(25.5, 44, 1.2, 0.05, 20)} fill="#2EC46F" {...line(0.7)} />}
      {leg(-9)}

      {/* front: fork and wheel */}
      {rod([50.6, 0, 40], [52.8, 0, 47], 2.4, FRAME)}
      {rod([52, 3, 38], [FRONT.x, 3, FRONT.r], 1.1, FRAME, 2.2)}
      <Wheel view={view} x={FRONT.x} r={FRONT.r} turn={-way / FRONT.r} />
      <Guard view={view} x={FRONT.x} r={FRONT.r} a={12} b={150} />
      {rod([52, -3, 38], [FRONT.x, -3, FRONT.r], 1.1, FRAME, 2.2)}
      {rod([50.6, -3.2, 37.6], [50.6, 3.2, 37.6], 1.6, FRAME, 2.2)}
    </g>
  );
};
