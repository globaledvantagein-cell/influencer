import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Own } from "./ownIds";
import { Box, Cast, Cuboid, type Pt, Rod, type Tones, Turned3, type V, type View, Wire, createView, range, ringOf, smooth } from "./officeSpace";
import { Slab, createPlane, groundShift, line } from "./officeParts";
import { AXLE, OUT, type Place, TABLE_LOW, WHEEL, isNewOn, isOldOn, lampsAt, liftAt, movesAt, newWheelAt, oldWheelAt, swayAt, tableAt } from "./carworkshopMotion";

/**
 * Car on a two-post lift: it goes up, a roller table takes the front wheel off and brings the other one. Sources: briefs/carworkshop.md.
 * x along the car (nose to the right), y away from us, z up from the floor. The car is a side outline given its width, 1:41.
 */
const FLOOR: Tones = { fill: "#B9C2CF", shade: "#8791A2", light: "#D7DDE6" };
const POST: Tones = { fill: "#2F6FDE", shade: "#1C479A", light: "#79A8F7" };
const STEEL: Tones = { fill: "#C3CCD8", shade: "#8793A5", light: "#F2F6FA" };
const DARK: Tones = { fill: "#454E5E", shade: "#292F3B", light: "#707C92" };
const RUBBER: Tones = { fill: "#343B47", shade: "#1F242D", light: "#566072" };
const SIGNAL: Tones = { fill: "#F6B72C", shade: "#C08411", light: "#FFD771" };
const TROLLEY: Tones = { fill: "#E5842F", shade: "#A9560F", light: "#FFB878" };
const [PAINT, PAINT_D, PAINT_L] = ["#E8474C", "#AE2A30", "#FF8D8A"];
const [GLASS, GLASS_D] = ["#A9CBEE", "#5E86B4"];
const SILL = 6; // lowest edge of the body above the tyres' ground

/* ------------------------------------------------------- body of the car */
const S = 0.735;
const OUTLINE = ([[-71, 11], [-72, 18], [-71.6, 27], [-70, 33.6], [-68, 36], [-63.5, 45], [-59, 52.6], [-55, 55], [-42, 57], [-26, 57.8], [-10, 57.4], [2, 55.4], [6, 53.6], [18, 45], [30, 36.8], [33, 35.8], [46, 34.4], [57, 32], [65, 28.6], [69.6, 25], [72, 20], [72.6, 15], [72, 9.6], [69, 7.4]] as Pt[]).map(([x, z]): Pt => [x * S, z * S]);
/** The same outline as a curve; `part` = the piece of OUTLINE a point belongs to. */
const CURVE = OUTLINE.slice(0, -1).flatMap((_, i) => { const at = (k: number): V => { const [x, z] = OUTLINE[Math.min(OUTLINE.length - 1, Math.max(0, k))]; return [x, 0, z]; }; return smooth([at(i - 1), at(i), at(i + 1), at(i + 2)], 5).slice(5, 10).map((q) => ({ part: i, spot: [q[0], q[2]] as Pt })); });
CURVE.push({ part: OUTLINE.length - 1, spot: OUTLINE[OUTLINE.length - 1] });
const HALF = 21.6;
const BELT = 35 * S;
const halfAt = (x: number, z: number) => HALF - Math.max(0, z - BELT) * 0.3 - Math.max(0, x - 42) * 0.12 - Math.max(0, -47 - x) * 0.2;
/** A place on the skin: `u` -1 = near side, 1 = far side; nose and tail are round seen from above. */
const skin = (x: number, z: number, u: number): V => {
  const round = Math.abs(u) ** 2.6;
  const pull = x > 0 ? Math.max(0, Math.min(1, (x - 29) / 21)) * 6 : -Math.max(0, Math.min(1, (-x - 37) / 13)) * 4.4;
  return [x - pull * round, halfAt(x, z) * u, z];
};
const noseAt = (z: number) => { const low = OUTLINE.slice(17); for (let i = 1; i < low.length; i++) if (z >= low[i][1]) { const [[x0, z0], [x1, z1]] = [low[i - 1], low[i]]; return x0 + ((x1 - x0) * (z0 - z)) / (z0 - z1); } return 69 * S; };
const nose = (u: number, z: number): V => { const q = skin(noseAt(z), z, u); return [q[0] + 0.15, q[1], q[2]]; };
const nosePatch = (u0: number, z0: number, u1: number, z1: number): V[] => { const us = range(8).map((i) => u0 + ((u1 - u0) * i) / 7); return [...us.map((u) => nose(u, z1)), ...[...us].reverse().map((u) => nose(u, z0))]; };
const ACROSS = range(25).map((i) => -1 + i / 12);
const band = (a: Pt, b: Pt, from = -1, to = 1): V[] => { const us = ACROSS.map((u) => from + ((u + 1) / 2) * (to - from)); return [...us.map((u) => skin(a[0], a[1], u)), ...[...us].reverse().map((u) => skin(b[0], b[1], u))]; };
const near = (x: number, z: number): V => skin(x * S, z * S, -1);
const WINDOWS: Pt[][] = [
  [[-55.6, 51.2], [-50.4, 52.4], [-47, 37.6], [-61.4, 37.4]],
  [[-46, 53], [-22.8, 54.2], [-22.8, 37.6], [-42.8, 37.6]],
  [[-18.4, 54.2], [-3, 53.6], [3, 51.2], [17.6, 40.6], [18.6, 37.6], [-18.4, 37.6]],
];

/** A wheel whose outer face lies at `y`; `z` = its middle. Steel rim with holes, or cast rim with spokes. */
const Wheel = ({ view, x, y, z, turn, isCast, wide = 7 }: { view: View; x: number; y: number; z: number; turn: number; isCast: boolean; wide?: number }) => {
  const spot = (r: number, q: number, dy = 0): V => [x + Math.cos(q) * r, y + dy, z + Math.sin(q) * r];
  const disc = (r: number, dy = -0.05) => view.d(range(48).map((i) => spot(r, (i / 48) * 2 * Math.PI, dy)));
  const fifth = (i: number) => turn + (i * 2 * Math.PI) / 5;
  return (
    <>
      <Turned3 view={view} foot={[x, y + wide, z]} axis={[0, -1, 0]} shape={[[0, WHEEL - 0.9], [0.4, WHEEL - 0.4], [1.1, WHEEL], [wide - 1.1, WHEEL], [wide - 0.4, WHEEL - 0.4], [wide, WHEEL - 0.9]]} tones={RUBBER} n={64} outer={3.2} inner={0} />
      {range(28).map((i) => turn + (i * Math.PI) / 14).filter((q) => view.sees(spot(WHEEL, q, wide / 2), [Math.cos(q), 0, Math.sin(q)])).map((q) => <path key={q} d={view.d([spot(WHEEL + 0.05, q, 1.4), spot(WHEEL + 0.05, q + 0.09, wide / 2), spot(WHEEL + 0.05, q, wide - 1.4)], true)} fill="none" {...line(0.7, RUBBER.shade)} />)}
      <path d={disc(WHEEL - 1.5)} fill="none" {...line(0.7, RUBBER.light)} />
      {isCast ? (
        <>
          <path d={disc(6.4)} fill="#4A5364" {...line(1.3)} />
          {range(5).map((i) => { const q = fifth(i); return <path key={i} d={view.d([spot(1.6, q - 0.8, -0.1), spot(6.1, q - 0.24, -0.1), spot(6.1, q + 0.24, -0.1), spot(1.6, q + 0.8, -0.1)])} fill={STEEL.light} {...line(0.7)} />; })}
          <path d={disc(6.1, -0.1)} fill="none" {...line(0.8, STEEL.light)} />
          <path d={disc(1.9, -0.15)} fill={STEEL.fill} {...line(0.9)} />
        </>
      ) : (
        <>
          <path d={disc(6.4)} fill="#5E697C" {...line(1.3)} />
          <path d={disc(5.7, -0.1)} fill="none" {...line(0.6, "#8995A9")} />
          <path d={range(10).map((i) => { const q = fifth(i / 2); const c = spot(4.5, q); return view.d(range(16).map((k) => [c[0] + Math.cos((k / 16) * 2 * Math.PI) * 0.8, y - 0.1, c[2] + Math.sin((k / 16) * 2 * Math.PI) * 0.8] as V)); }).join(" ")} fill="#232936" />
          <path d={disc(2.8, -0.1)} fill="#8995A9" {...line(0.9)} />
          <path d={range(5).map((i) => view.d(ringOf(spot(1.9, fifth(i), -0.15), [0, 1, 0], 0.4, 12))).join(" ")} fill={INK} />
        </>
      )}
    </>
  );
};

/** Everything of the car but its near wheels; `up` = how high it hangs. */
const Body = ({ view, up, t }: { view: View; up: number; t: number }) => {
  const high = (points: V[]) => points.map((q): V => [q[0], q[1], q[2] + up]);
  const d = (points: V[], isOpen = false) => view.d(high(points), isOpen);
  const lit = lampsAt(t);
  const sideLine = CURVE.map((q) => skin(...q.spot, -1));
  // the true outline, with its hollow between windscreen and bonnet: side and all bands in one
  // where the skin of the nose turns away from us: one smooth line over the ends of the bands
  const edge = CURVE.filter((q) => q.part > 14).map((q) => range(21).map((k) => skin(...q.spot, 0.4 + k * 0.03)).reduce((a, b) => (view.p(b)[0] > view.p(a)[0] ? b : a)));
  const shape = [d(sideLine), ...CURVE.slice(0, -1).flatMap((a, i) => (a.part < 5 ? [] : [d(band(a.spot, CURVE[i + 1].spot))]))];
  const arch = (x: number, r = 11): V[] => range(25).map((i) => { const q = Math.PI * (1.09 - (i / 24) * 1.18); return [x + Math.cos(q) * r, -HALF - 0.05, Math.max(SILL - 0.3, WHEEL + Math.sin(q) * r)]; });
  const hub: V = [AXLE, -HALF + 2, WHEEL + up];
  return (
    <>
      <path d={shape.join(" ")} fill={INK} {...line(4.2)} />
      <path d={d(edge, true)} fill="none" {...line(4.2)} />
      {CURVE.slice(0, -1).map((a, k) => {
        const i = a.part;
        if (i < 6) return null;
        const fill = i < 12 ? PAINT_L : i < 14 ? GLASS : i < 18 ? blend(0.45, PAINT, PAINT_L) : i < 20 ? PAINT : blend((i - 19) / 4, PAINT, PAINT_D);
        return <path key={k} d={d(band(a.spot, CURVE[k + 1].spot))} fill={fill} {...line(0.5, fill)} />;
      })}
      <path d={[-0.5, 0.5].map((u) => d([[-50, 55.8], [-26, 57.6], [-6, 56.8]].map(([x, z]) => skin(x * S, z * S, u)), true)).join(" ")} fill="none" {...line(1, PAINT_D)} />
      {/* windscreen, wipers, bonnet */}
      <path d={d(band([6 * S, 53.6 * S], [33 * S, 35.8 * S]))} fill={PAINT_D} {...line(1.2)} />
      <path d={d(band([7.8 * S, 52.3 * S], [30.4 * S, 37 * S], -0.9, 0.9))} fill={GLASS} {...line(1.6)} />
      <path d={`${d([skin(6.6, 38, -0.7), skin(6.6, 38, -0.2), skin(19.6, 28.9, -0.44), skin(20.4, 28.3, -0.8)])} ${d([skin(6.6, 38, 0), skin(6.6, 38, 0.12), skin(20, 28.6, -0.1), skin(20, 28.6, -0.22)])}`} fill="#FFFFFF" opacity={0.6} />
      <path d={[-0.6, 0.14].map((u) => d([skin(22.8, 26.9, u), skin(18.8, 29.6, u + 0.5)], true)).join(" ")} fill="none" {...line(1.2)} />
      <path d={d([...range(11).map((i) => skin(33 * S, 35.8 * S, 0.7 - i * 0.156)), ...[[46, 34.4], [57, 32], [65, 28.6]].map(([x, z]) => skin(x * S, z * S, -0.86)), ...range(10).map((i) => skin(65 * S, 28.6 * S, -0.7 + i * 0.148))], true)} fill="none" {...line(1.1)} />
      <path d={[-0.44, 0.44].map((u) => d([[36, 35.6], [46, 34.4], [57, 32], [64, 29.2]].map(([x, z]) => skin(x * S, z * S, u)), true)).join(" ")} fill="none" {...line(1, PAINT_D)} />
      {/* near side: panel, sill, windows */}
      <path d={d([...sideLine, near(-69, 8)])} fill={PAINT} {...line(1.5)} />
      <path d={d([near(-71.6, 17), near(-40, 15), near(0, 14.6), near(40, 15), near(72.1, 16.6), near(71.8, 9.8), near(68.6, 7.9), near(-68.6, 8.4), near(-70.6, 11)])} fill={PAINT_D} />
      <path d={d([near(-68.6, 32), near(-40, 33.2), near(0, 33.2), near(34, 32.6), near(57, 29.6)], true)} fill="none" {...line(1.9, PAINT_L)} />
      <path d={d([near(-70, 21), near(-20, 20.4), near(30, 20.4), near(68, 21.6)], true)} fill="none" {...line(0.9)} />
      {WINDOWS.map((frame, i) => {
        const at = frame.map(([x, z]) => near(x, z));
        const seat: Pt[] = i === 1 ? [[-38, 38], [-38, 45], [-36, 48], [-31, 48], [-29.6, 45], [-29.6, 38]] : [[-12, 38], [-12, 45.4], [-10, 48.6], [-4.4, 48.6], [-3, 45.4], [-3, 38]];
        const [a, b] = [frame[0][0], i === 2 ? 1 : frame[2][0]];
        return (
          <g key={i}>
            <path d={d(at)} fill={i ? GLASS : GLASS_D} {...line(2.2)} />
            {i > 0 && <path d={d(seat.map(([x, z]) => near(x, z)))} fill={GLASS_D} />}
            {i > 0 && <path d={d([near(a + (b - a) * 0.5, 52.8), near(a + (b - a) * 0.72, 51.8), near(a + (b - a) * 0.46, 38.6), near(a + (b - a) * 0.24, 38.6)])} fill="#FFFFFF" opacity={0.55} />}
            <path d={d(at)} fill="none" {...line(1.4)} />
          </g>
        );
      })}
      {/* doors, handles, flap, lamps of the side */}
      <path d={[[near(-20.6, 56.6), near(-20.6, 9)], [near(-46.6, 36.6), near(-44, 32), near(-33, 24), near(-29, 17), near(-29, 9)], [near(20.4, 36.6), near(23.2, 30), near(22.2, 9)]].map((q) => d(q, true)).join(" ")} fill="none" {...line(1.1)} />
      {[[-27, 4.6], [-14, 7.4]].map(([u, long]) => <g key={u}><path d={d([near(u, 29.4), near(u + long, 29.4)], true)} fill="none" {...line(2.8)} /><path d={d([near(u + 0.4, 29.7), near(u + long - 0.4, 29.7)], true)} fill="none" {...line(1, PAINT_L)} /></g>)}
      <path d={d([near(-61, 30.8), near(-56.4, 30.8), near(-56.4, 26.2), near(-61, 26.2)])} fill="none" {...line(0.8)} />
      <path d={d([near(-69.8, 33), near(-65, 33), near(-66, 24), near(-71, 24)])} fill="#FFB84D" {...line(1.3)} />
      {/* nose: everything ends before the skin turns away from us, at 0.75 of its half width */}
      <path d={d(nosePatch(-0.98, 5.7, 0.56, 9.8))} fill="#3A4152" {...line(1.1)} />
      <path d={d(nosePatch(-0.46, 6.3, 0.36, 9))} fill={INK} />
      <path d={d(nosePatch(-0.5, 15, 0.5, 18.4))} fill={INK} />
      <path d={[16, 17.3].map((z) => d([-0.46, -0.2, 0.2, 0.46].map((u) => nose(u, z)), true)).join(" ")} fill="none" {...line(0.7, "#9AA5B8")} />
      <path d={d(nosePatch(-0.34, 10.9, 0.34, 13.8))} fill="#FFFFFF" {...line(1)} /><path d={d(nosePatch(-0.33, 11.1, -0.25, 13.6))} fill={POST.fill} />
      <path d={d([near(60, 29.4), ...nosePatch(-0.99, 15.4, -0.58, 20.1)])} fill={blend(lit, "#D5E2F2", "#FFF2B8")} {...line(1.5)} />
      <path d={d(nosePatch(-0.9, 16.3, -0.68, 19.1))} fill={blend(lit, "#FFFFFF", "#FFD24A")} {...line(0.8)} />
      {/* arches; in the front one hub, disc and calliper are seen while the wheel is off */}
      {[-AXLE, AXLE].map((x) => <path key={x} d={d(arch(x))} fill="#1C212B" {...line(1.7)} />)}
      <Own.clipPath id="arch"><path d={d([...arch(AXLE, 10.6), [AXLE + 9, -HALF, 1], [AXLE - 9, -HALF, 1]])} /></Own.clipPath>
      <Own.g clipPath="url(#arch)">
        <Wire view={view} points={smooth(range(9).map((i): V => [AXLE - 1 + (i % 2 ? 2.6 : -2.6), -HALF + 5, WHEEL + up + 3 + i * 1.3]), 5)} r={0.5} tones={SIGNAL} outer={1} />
        <Turned3 view={view} foot={[hub[0], hub[1] + 2, hub[2]]} axis={[0, -1, 0]} shape={[[0, 6.6], [1.4, 6.6]]} tones={STEEL} n={56} outer={2} inner={0.8} />
      <path d={range(10).map((i) => { const q = (i / 10) * 2 * Math.PI + 0.3; return view.d(ringOf([hub[0] + Math.cos(q) * 4.9, hub[1] + 0.55, hub[2] + Math.sin(q) * 4.9], [0, 1, 0], 0.4, 12)); }).join(" ")} fill="#6E7B8F" />
      </Own.g>
      <Cuboid view={view} at={(a, b, c) => [AXLE - 7.2 + a, hub[1] - 0.8 + b, hub[2] - 3.4 + c]} size={[3.4, 3, 6.8]} tones={{ fill: "#3FA9A0", shade: "#23716B", light: "#86D8D0" }} outer={1.6} inner={0.6} />
      <Turned3 view={view} foot={[hub[0], hub[1] + 0.6, hub[2]]} axis={[0, -1, 0]} shape={[[0, 3.2], [1.6, 3.2], [1.61, 1.4], [2.8, 1.3]]} tones={DARK} n={40} outer={1.6} inner={0.6} />
      {range(5).map((i) => { const q = (i / 5) * 2 * Math.PI + 0.5; return <Rod key={i} view={view} from={[hub[0] + Math.cos(q) * 2.3, hub[1] - 1, hub[2] + Math.sin(q) * 2.3]} to={[hub[0] + Math.cos(q) * 2.3, hub[1] - 2.4, hub[2] + Math.sin(q) * 2.3]} r={0.34} tones={STEEL} n={12} outer={0.9} inner={0} />; })}
      {/* mirror and aerial */}
      <Cuboid view={view} at={(a, b, c) => [13 + a, -HALF - 5 + b, 26.6 + up + c]} size={[3.8, 4.4, 4.6]} tones={{ fill: PAINT, shade: PAINT_D, light: PAINT_L }} outer={2.2} inner={0.8} />
      <Wire view={view} points={high(range(6).map((i): V => [-34 - i * 1.9 - 0.06 * i * i, 1, 57 * S + i * 1.7]))} r={0.3} tones={DARK} outer={1.1} />
    </>
  );
};

/** One post with its carriage and two arms. `side` -1 = near. */
const POSTS = { x0: -3.4, x1: 5.4, high: 86 };
const Post = ({ view, side, up }: { view: View; side: 1 | -1; up: number }) => {
  const [a, b] = side < 0 ? [-37, -30] : [30, 37];
  const face = createPlane(view, [0, a - 0.05, 0], [1, 0, 0], [0, 0, 1]);
  return (
    <>
      <Box view={view} from={[-9, a - 3, 0]} to={[11, b + 3, 1.6]} tones={DARK} outer={2.6} inner={0.9} />
      {[[-6.6, a - 0.8], [8.6, a - 0.8]].map(([x, y]) => <Turned3 key={x} view={view} foot={[x, y, 1.6]} shape={[[0, 1], [1, 1]]} tones={STEEL} n={24} outer={1.2} inner={0.4} />)}
      <Box view={view} from={[POSTS.x0, a, 1.6]} to={[POSTS.x1, b, POSTS.high]} tones={POST} outer={4} inner={1.4} />
      {side < 0 && (
        <>
          <path d={face.rect(-0.9, 6, 2.9, 67)} fill={POST.shade} {...line(1)} />
          <path d={face.rect(0.2, 6.6, 1.8, Math.max(7, up + 6))} fill={STEEL.fill} {...line(0.6)} />
          <Own.clipPath id="stripe"><path d={face.rect(POSTS.x0 + 0.6, 70, POSTS.x1 - 0.6, 80)} /></Own.clipPath>
          <path d={face.rect(POSTS.x0 + 0.6, 70, POSTS.x1 - 0.6, 80)} fill={SIGNAL.fill} />
          <Own.g clipPath="url(#stripe)"><path d={range(4).map((i) => face.path([[-6, 66 + i * 5], [8, 74 + i * 5], [8, 76.4 + i * 5], [-6, 68.4 + i * 5]])).join(" ")} fill={INK} /></Own.g>
          <path d={face.rect(POSTS.x0 + 0.6, 70, POSTS.x1 - 0.6, 80)} fill="none" {...line(1)} />
        </>
      )}
      {/* carriage */}
      <Box view={view} from={[POSTS.x0 - 1.4, side < 0 ? a - 1.4 : a - 1.8, up + 2]} to={[POSTS.x1 + 1.4, side < 0 ? b + 1.8 : b + 1.4, up + 15]} tones={DARK} outer={2.6} inner={1} />
      {side < 0 && [4.4, 12.4].map((z) => <path key={z} d={[-2.6, 4.6].map((x) => face.circle(x, up + z, 0.7, 1.5, 20)).join(" ")} fill={STEEL.fill} {...line(0.6)} />)}
    </>
  );
};
const Arms = ({ view, side, up }: { view: View; side: 1 | -1; up: number }) => (
  <>
    {[-19, 21].map((x) => (
      <g key={x}>
        <Rod view={view} from={[x < 0 ? 0 : 2, side * 31, up + 3.4]} to={[x, side * 17, up + 3.4]} r={1.7} tones={SIGNAL} outer={2.4} inner={0.8} />
        <Turned3 view={view} foot={[x, side * 17, up + 3]} shape={[[0, 2.6], [1.4, 2.6], [1.41, 2], [SILL - 3, 2]]} tones={DARK} n={32} outer={1.8} inner={0.6} />
      </g>
    ))}
  </>
);

/** Roller table: base on four castors, crossed legs, a top with rollers. */
const TABLE = { x0: AXLE - 10, x1: AXLE + 10, y0: -HALF - OUT - 2.4, y1: -HALF - 5 };
const Table = ({ view, top }: { view: View; top: number }) => {
  const { x0, x1, y0, y1 } = TABLE;
  const under = top - 1.8;
  const reach = Math.sqrt(Math.max(0, 33 ** 2 - (under - 1.2) ** 2)) / 33; // legs of a fixed length lean less the higher it is
  const mid = (x0 + x1) / 2;
  const half = 8.6 * (0.42 + 0.58 * reach);
  const legs = (y: number) => under > TABLE_LOW && (
    <>
      <Rod view={view} from={[mid - half, y, 1.8]} to={[mid + half, y, under]} r={0.75} tones={SIGNAL} outer={1.8} inner={0} n={14} />
      <Rod view={view} from={[mid + half, y, 1.8]} to={[mid - half, y, under]} r={0.75} tones={SIGNAL} outer={1.8} inner={0} n={14} />
      <Turned3 view={view} foot={[mid, y, (1.8 + under) / 2]} axis={[0, -1, 0]} shape={[[0, 1], [1.2, 1]]} tones={STEEL} n={20} outer={1.1} inner={0.4} />
    </>
  );
  return (
    <>
      <Box view={view} from={[x0, y0, 0.4]} to={[x1, y1, 1.6]} tones={DARK} outer={2.2} inner={0.8} />
      {legs(y1 - 1.6)}
      {legs(y0 + 1.6)}
      <Box view={view} from={[x0, y0, under]} to={[x1, y1, top - 0.4]} tones={SIGNAL} outer={2.2} inner={0.8} />
      {[mid - 6.4, mid - 3.4, mid + 3.4, mid + 6.4].map((x) => <Rod key={x} view={view} from={[x, y1 - 0.8, top - 0.3]} to={[x, y0 + 0.8, top - 0.3]} r={0.7} tones={STEEL} outer={1.2} inner={0} n={14} />)}
    </>
  );
};
/** A low holder in which a loose wheel stands. */
const Holder = ({ view, x, part }: { view: View; x: number; part: "behind" | "before" }) => {
  const y = part === "behind" ? -HALF - OUT + 7.4 : -HALF - OUT - 2;
  return <Box view={view} from={[x - 7, y, 0]} to={[x + 7, y + 1.4, 3.2]} tones={STEEL} outer={1.9} inner={0.7} />;
};

export const CarworkshopObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 25, pitch: 17, far: 900, look: [0, -8, 42], at: [98, 100], zoom: 1.04 });
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const up = liftAt(t);
  const [old, fresh] = [oldWheelAt(t), newWheelAt(t)];
  const loose = (q: Place, isCast: boolean) => <Wheel view={view} x={q.x} y={-HALF - 0.4 - q.out} z={q.bottom + WHEEL} turn={q.roll} isCast={isCast} />;
  const underWheel = (x: number, y: number) => <Cast view={view} points={ringOf([x, y + 3, 0], [0, 0, 1], [6, 4], 28)} opacity={0.2} />;
  const moves = movesAt(t);
  const box = createPlane(view, [7.6, -37.05, 34], [1, 0, 0], [0, 0, 1]);
  const drawer = createPlane(view, [-66, 24.95, 0], [1, 0, 0], [0, 0, 1]);
  const hang = swayAt(t);
  const bend = (k: number): V => [2 + hang * k * 1.6, -38.4, 0];
  return (
    <g transform={`translate(0 ${(groundShift(view, [68, -52, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-72, 68]} y={[-52, 42]} tones={FLOOR} />
      <path d={floor.lines([[-68, -48, -68, 38], [-68, 38, 64, 38], [64, 38, 64, -48], [64, -48, -68, -48]])} fill="none" {...line(1.7, SIGNAL.fill)} />
      {/* drain in the floor, shadow of the car: the higher it hangs, the wider and paler */}
      <path d={floor.rect(-14, -2.4, 16, 2.4)} fill={DARK.fill} {...line(1.2)} />
      <path d={floor.lines(range(9).map((i) => [-11 + i * 3, -1.4, -11 + i * 3, 1.4]))} fill="none" {...line(0.8, FLOOR.shade)} />
      <path d={view.d([[-50 + up * 0.1, -20, 0], [48 + up * 0.2, -20, 0], [51 + up * 0.2, 0, 0], [48 + up * 0.2, 22, 0], [-46, 22, 0], [-51, 0, 0]])} fill={INK} opacity={0.3 - 0.12 * (up / 33)} />

      {/* behind: tool trolley, tyres */}
      <Cast view={view} points={[[-66, 25, 0], [-42, 25, 0], [-42, 37, 0], [-66, 37, 0], [-42, 30, 22]]} />
      {[[-64, 27], [-44, 27]].map(([x, y]) => <Turned3 key={x} view={view} foot={[x, y + 1, 1.6]} axis={[0, -1, 0]} shape={[[0, 1.6], [1.6, 1.6]]} tones={RUBBER} n={28} outer={1.6} inner={0.5} />)}
      <Box view={view} from={[-66, 25, 3]} to={[-42, 37, 34]} tones={TROLLEY} outer={3.2} inner={1.2} />
      {range(4).map((i) => <g key={i}><path d={drawer.round(1.6, 5 + i * 7.1, 22.4, 11 + i * 7.1, 0.7)} fill={TROLLEY.light} {...line(0.9)} /><path d={drawer.lines([[7, 9 + i * 7.1, 17, 9 + i * 7.1]])} fill="none" {...line(1.3, STEEL.shade)} /></g>)}
      <Box view={view} from={[-65, 26, 34]} to={[-43, 36, 34.8]} tones={DARK} outer={1.6} inner={0.5} />
      <Rod view={view} from={[-62, 31, 35.6]} to={[-49, 29, 35.6]} r={0.7} tones={STEEL} outer={1.3} inner={0} n={14} />
      <Turned3 view={view} foot={[-49.6, 33.4, 34.8]} shape={[[0, 2], [5, 2], [5.01, 1], [6.4, 1]]} tones={{ fill: "#2EC46F", shade: "#17804A", light: "#8FE8B5" }} n={32} outer={1.5} inner={0.6} />
      <Cast view={view} points={ringOf([54, 26, 0], [0, 0, 1], 10, 28)} />
      {range(3).map((i) => <Turned3 key={i} view={view} foot={[54, 26, i * 6]} shape={range(11).map((k): [number, number] => [0.1 + 0.58 * k, 8.2 + 1.7 * Math.sin((k / 10) * Math.PI) ** 0.6])} tones={RUBBER} n={64} outer={2.4} inner={0} />)}
      <path d={view.d(ringOf([54, 26, 18], [0, 0, 1], 5.6, 48))} fill="#171B23" {...line(1.2, RUBBER.light)} />

      {/* lift, car */}
      <Post view={view} side={1} up={up} />
      {[-AXLE, AXLE].map((x) => <Wheel key={x} view={view} x={x} y={13.6} z={WHEEL + up} turn={0} isCast />)}
      <Arms view={view} side={1} up={up} />
      <Arms view={view} side={-1} up={up} />
      <Body view={view} up={up} t={t} />
      <Wheel view={view} x={-AXLE} y={-HALF - 0.4} z={WHEEL + up} turn={0.3} isCast />
      <Holder view={view} x={59} part="behind" />
      <Holder view={view} x={-47} part="behind" />
      {isNewOn(t) && loose(fresh, true)}

      {/* near post with its control box and the air hose */}
      <Post view={view} side={-1} up={up} />
      <Box view={view} from={[5.4, -37, 34]} to={[14.6, -31, 50]} tones={STEEL} outer={2.4} inner={0.9} />
      <path d={box.circle(0.7, 11, 1.4, 0, 28)} fill={blend(moves, "#2EC46F", "#FFC53D")} {...line(0.8)} />
      <path d={`${box.path([[3.2, 11.4], [5.6, 11.4], [4.4, 13.8]])} ${box.path([[3.2, 10], [5.6, 10], [4.4, 7.6]])}`} fill={DARK.fill} />
      <Turned3 view={view} foot={[10.2, -37, 37.6]} axis={[0, -1, 0]} shape={[[0, 1.6], [1.2, 1.6], [1.21, 2.2], [2.2, 1.9]]} tones={{ fill: "#E5382F", shade: "#A01D16", light: "#FF7D73" }} n={32} outer={1.4} inner={0.5} />
      <Wire view={view} points={smooth([[-6, -36, 64], [-8.4 + bend(0.3)[0] * 0.3, -37, 52], [-9 + bend(0.6)[0] * 0.5, -37, 36], [-6.4 + bend(1)[0] * 0.6, -37, 25]], 8)} r={0.6} tones={SIGNAL} outer={1.7} />
      <Rod view={view} from={[-4.8 + hang * 1, -37, 25]} to={[-4.6 + hang * 1.1, -37, 19]} r={1} tones={STEEL} outer={1.7} inner={0.5} n={16} />
      <Rod view={view} from={[-3.4, -37, 64]} to={[-7, -37, 64]} r={1} tones={STEEL} outer={1.7} inner={0.5} n={16} />

      {/* wheels that are loose, on the table and on the floor */}
      {underWheel(TABLE.x0 + 10, -36)}
      <Table view={view} top={tableAt(t)} />
      {!isNewOn(t) && <>{underWheel(fresh.x, -HALF - fresh.out)}{loose(fresh, true)}</>}
      {<>{!isOldOn(t) && underWheel(old.x, -HALF - old.out)}{loose(old, false)}</>}
      <Holder view={view} x={59} part="before" />
      <Holder view={view} x={-47} part="before" />
    </g>
  );
};
