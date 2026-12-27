import { type Draw, back as appearing, ease } from "./objectStyle";
import { Own } from "./ownIds";
import { blend } from "./calm";
import { Box, Cast, Cuboid, type Pt, Rod, type Tones, Turned3, type V, Wire, add, createView, flatPath, mul, range, smooth } from "./officeSpace";
import { Slab, createPlane, groundShift, line, scatter } from "./officeParts";
import { arcAt, breathAt, liftAt, seamAt, sparkAt, torchAt } from "./weldingbenchMotion";

/**
 * Welding bench: a carriage leads the torch along a seam between two steel plates, a strip curtain keeps the light in.
 * Sources: briefs/weldingbench.md. x along the seam, y away from us, z up from the floor.
 */
const STEEL: Tones = { fill: "#AEB9C8", shade: "#6F7C90", light: "#DDE4ED" };
const PLATE: Tones = { fill: "#8E9BAE", shade: "#5C687B", light: "#BCC7D6" };
const TABLE: Tones = { fill: "#5B687C", shade: "#3A4454", light: "#8390A5" };
const MACHINE: Tones = { fill: "#2F6BD0", shade: "#1D4590", light: "#7BA6F0" };
const CARRIAGE: Tones = { fill: "#F2872F", shade: "#B35A12", light: "#FFB878" };
const DARK: Tones = { fill: "#353D49", shade: "#1F252E", light: "#5E6A7C" };
const COPPER: Tones = { fill: "#D98246", shade: "#94501F", light: "#F6B586" };
const BOTTLE: Tones = { fill: "#9AA5B4", shade: "#667283", light: "#D3DAE4" };
const NECK: Tones = { fill: "#2F9A5C", shade: "#1C6339", light: "#6CC992" };
const FLOOR: Tones = { fill: "#C9CDD4", shade: "#8E95A1", light: "#DDE0E6" };
const STRIP = { fill: "#C2502F", light: "#E57B4C", lit: "#FFC27A" };
const [TOP, SEAM_X] = [45, 33]; // top of the table, half of the plates
const SEAM = { from: -33, long: 50 }; // the carriage runs ahead of the torch and has to stay on the table
const BENCH = { x: 52, y: 21 };
const CURTAIN = { x0: -56, x1: 36, y: 42, z0: 13, z1: 103, n: 9 };

/** A true curve (Bézier) from `a` to `d`, pulled by `b` and `c`. */
const curve = (a: V, b: V, c: V, d: V, n: number): V[] => range(n + 1).map((i) => { const p = i / n; const q = 1 - p; return add(add(mul(a, q ** 3), b, 3 * q * q * p), mul(c, 3 * q * p * p), 1).map((v, k) => v + d[k] * p ** 3) as V; });
/** Colour of steel from white hot to cold. */
const glowOf = (hot: number) => (hot > 0.55 ? blend((hot - 0.55) / 0.45, "#FF8A2A", "#FFF0A8") : hot > 0.2 ? blend((hot - 0.2) / 0.35, "#B5452A", "#FF8A2A") : blend(hot / 0.2, "#A7B2C2", "#B5452A"));

export const WeldingbenchObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 25, pitch: 25, far: 900, look: [-1, 13, 48], at: [99, 99], zoom: 1.1 });
  const floor = createPlane(view, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const plates = createPlane(view, [0, 0, TOP + 4.05], [1, 0, 0], [0, 1, 0]);
  const [arc, raised, breath] = [arcAt(t), liftAt(t), breathAt(t)];
  const x = SEAM.from + SEAM.long * torchAt(t);
  const tip: V = [x, 0, TOP + 6.4 + 5 * raised];
  const along: V = [-0.34, 0.22, 0.914]; // the torch leans back over the seam
  const up = (k: number): V => add(tip, along, k);
  const flame = view.p([x, 0, TOP + 4.6]);
  const [grip, bend]: V[] = [up(28), [-66 + (x - SEAM.from) * 0.05, 12, 62]];
  const reachUp = 26 + 0.3 * (x - SEAM.from); // the further the torch, the wider the bow
  const hose = [...curve(grip, add(grip, along, reachUp), add(bend, [0, 0, 1], reachUp + 4), bend, 40), ...curve(bend, add(bend, [0, 0, -1], 26), [-60, 0, 22], [-37, 0, 22], 26)];
  const face = createPlane(view, [0, -10.05, 0], [1, 0, 0], [0, 0, 1]);
  const post = (px: number) => (
    <g key={px}>
      <Box view={view} from={[px - 1.6, CURTAIN.y - 10, 0]} to={[px + 1.6, CURTAIN.y + 10, 3]} tones={STEEL} outer={2.4} inner={0.8} />
      <Rod view={view} from={[px, CURTAIN.y, 3]} to={[px, CURTAIN.y, 107]} r={1.7} tones={STEEL} outer={2.8} inner={0} />
    </g>
  );
  const wide = (CURTAIN.x1 - CURTAIN.x0) / CURTAIN.n;

  return (
    <g transform={`translate(0 ${(groundShift(view, [66, -32, -6]) + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Slab view={view} x={[-66, 66]} y={[-32, 58]} tones={FLOOR} />
      <path d={floor.lines([[-63, -8, 63, -8], [-63, 24, 63, 24], [-30, -29, -30, 55], [8, -29, 8, 55], [44, -29, 44, 55]])} fill="none" {...line(0.8, "#BCC1CA")} />

      {/* strip curtain on its frame; the strips near the arc catch its light */}
      <Cast view={view} points={[[CURTAIN.x0, 40, 0], [CURTAIN.x1, 40, 0], [CURTAIN.x1 + 4, 46, 0], [CURTAIN.x0 + 4, 46, 0]]} opacity={0.16} />
      {[CURTAIN.x0 - 3.4, CURTAIN.x1 + 3.4].map(post)}
      {range(CURTAIN.n).map((i) => {
        const x0 = CURTAIN.x0 + i * wide;
        const y = CURTAIN.y + (i % 2 ? -1.2 : 0.6);
        const near = Math.exp(-(((x0 + wide / 2 - x) / 22) ** 2)) * arc * breath;
        const strip = createPlane(view, [0, y, 0], [1, 0, 0], [0, 0, 1]);
        return (
          <g key={i}>
            <path d={strip.rect(x0 - 0.5, CURTAIN.z0, x0 + wide + 0.5, CURTAIN.z1)} fill={blend(near * 0.62, STRIP.fill, STRIP.lit)} {...line(1.7)} />
            <path d={strip.lines([[x0 + 2.4, CURTAIN.z0 + 4, x0 + 2.4, CURTAIN.z1 - 7]])} fill="none" {...line(1.2, blend(near * 0.5, STRIP.light, "#FFE2B0"))} />
          </g>
        );
      })}
      <Rod view={view} from={[CURTAIN.x0 - 3.4, CURTAIN.y - 1.4, 104]} to={[CURTAIN.x1 + 3.4, CURTAIN.y - 1.4, 104]} r={2} tones={STEEL} outer={2.8} inner={0.9} />

      {/* hose of the torch: it runs down beside the bench, further away than its left end */}
      <Wire view={view} points={hose} r={1.5} tones={DARK} outer={2.2} />

      {/* gas bottle with regulator */}
      <Cast view={view} points={range(28).map((i): V => [56 + Math.cos((i / 28) * 2 * Math.PI) * 9.4, 37 + Math.sin((i / 28) * 2 * Math.PI) * 9.4, 0])} />
      <Turned3 view={view} foot={[54, 38, 0]} shape={[[0, 8], [56, 8]]} tones={BOTTLE} outer={3.4} inner={1.2} />
      <Turned3 view={view} foot={[54, 38, 56]} shape={[...range(9).map((i): [number, number] => [9.4 * Math.sin((i / 8) * 1.2), 8 * Math.cos((i / 8) * 1.2)]), [13, 2.9]]} tones={NECK} crease={60} outer={3.4} inner={0} />
      <Turned3 view={view} foot={[54, 38, 69]} shape={[[0, 2.2], [5, 2.2]]} tones={COPPER} outer={2.2} inner={0.8} n={32} />
      <Rod view={view} from={[54, 38, 71]} to={[54, 31, 71]} r={1.4} tones={COPPER} outer={2} inner={0} />
      <Turned3 view={view} foot={[50.6, 33, 77]} axis={[0, -1, 0]} shape={[[0, 4.6], [2, 4.6]]} tones={STEEL} caps={{ to: "#FFFFFF" }} outer={2.4} inner={1} n={48} />
      <path d={createPlane(view, [50.6, 30.9, 77], [1, 0, 0], [0, 0, 1]).lines([[0, 0, 1.6, 2.4]])} fill="none" {...line(1, "#D8342F")} />
      <Rod view={view} from={[54, 33, 72]} to={[61, 33, 72]} r={1.2} tones={COPPER} outer={1.8} inner={0} />
      <Rod view={view} from={[61, 33, 70.6]} to={[61, 33, 82]} r={1.9} tones={{ fill: "#D6EDF8", shade: "#9CC4DA", light: "#F4FBFF" }} outer={2.2} inner={0.7} />

      {/* bench: legs, shelf with machine and reel of wire, top */}
      <Cast view={view} points={[[-BENCH.x, -BENCH.y, 0], [BENCH.x, -BENCH.y, 0], [BENCH.x, BENCH.y, 0], [-BENCH.x, BENCH.y, 0]]} opacity={0.2} />
      {[-BENCH.x + 3, BENCH.x - 8].map((px) => <Box key={px} view={view} from={[px, BENCH.y - 7, 0]} to={[px + 5, BENCH.y - 2, 40]} tones={TABLE} outer={2.8} inner={1} />)}
      <Box view={view} from={[-BENCH.x + 4, -BENCH.y + 4, 9]} to={[BENCH.x - 4, BENCH.y - 4, 12]} tones={STEEL} outer={2.8} inner={1} />
      <Turned3 view={view} foot={[24, 9, 22.4]} axis={[0, -1, 0]} shape={[[0, 10], [1.6, 10], [1.61, 6.4], [9, 6.4], [9.01, 10], [10.6, 10]]} tones={{ fill: "#E2B13C", shade: "#A67B14", light: "#FFD97A" }} outer={2.8} inner={1} n={56} />
      <path d={createPlane(view, [24, -1.65, 22.4], [1, 0, 0], [0, 0, 1]).circle(0, 0, 3.2)} fill={DARK.fill} {...line(1.1)} />
      <Box view={view} from={[-38, -10, 12]} to={[4, 12, 36]} tones={MACHINE} outer={3} inner={1.2} />
      <path d={face.round(-36, 14.4, 2, 33.8, 2)} fill="#E4E9F1" {...line(1.2)} />
      <path d={face.round(-33.4, 26, -20, 31.4, 1)} fill="#22304A" {...line(0.9)} />
      <path d={face.lines([[-31.4, 28.7, -31.4 + 9.4 * (0.3 + 0.7 * arc), 28.7]])} fill="none" {...line(1.7, blend(arc, "#5B708F", "#4FE08A"))} />
      {[-13.4, -3.8].map((cx, i) => (
        <g key={cx}>
          <path d={face.circle(cx, 27.6, 3.5)} fill={DARK.fill} {...line(1.1)} />
          <path d={face.lines([[cx, 27.6, cx + (i ? -1.5 : 1.7), 29.5]])} fill="none" {...line(1, "#FFFFFF")} />
        </g>
      ))}
      <path d={face.lines(range(4).map((i) => [-33, 16.8 + i * 2, -14, 16.8 + i * 2]))} fill="none" {...line(0.9, "#8E9AAC")} />
      <path d={face.circle(-5, 19, 2.5)} fill={DARK.shade} {...line(1)} />
      {[-BENCH.x + 3, BENCH.x - 8].map((px) => <Box key={px} view={view} from={[px, -BENCH.y + 2, 0]} to={[px + 5, -BENCH.y + 7, 40]} tones={TABLE} outer={2.8} inner={1} />)}
      <Box view={view} from={[-BENCH.x, -BENCH.y, 40]} to={[BENCH.x, BENCH.y, TOP]} tones={TABLE} outer={4.2} inner={1.6} />

      {/* rail with carriage, plates to be joined */}
      <Cast view={view} floor={TOP} points={[[-SEAM_X - 4, -14, TOP], [SEAM_X + 12, -14, TOP], [SEAM_X + 12, 12, TOP], [-SEAM_X - 4, 12, TOP]]} opacity={0.24} />
      <Box view={view} from={[-33, 14.4, TOP]} to={[48, 18.6, TOP + 2.4]} tones={STEEL} outer={2.2} inner={0.8} />
      <Box view={view} from={[-SEAM_X - 5, 0, TOP]} to={[SEAM_X + 9, 12, TOP + 4]} tones={PLATE} outer={2.8} inner={1.1} />
      <Box view={view} from={[-SEAM_X - 5, -13, TOP]} to={[SEAM_X + 9, 0, TOP + 4]} tones={PLATE} outer={2.8} inner={1.1} />
      {/* seam: scales, one over the other, glowing behind the torch */}
      {range(30).map((i) => {
        const p = i / 29;
        const { there, hot } = seamAt(t, p);
        const cx = SEAM.from + SEAM.long * p;
        return there > 0.02 && <path key={i} d={plates.path(range(24).map((k): Pt => [cx + Math.cos((k / 24) * 2 * Math.PI) * 1.7 * there, Math.sin((k / 24) * 2 * Math.PI) * 2.7 * there]))} fill={glowOf(hot)} {...line(0.6, blend(Math.min(1, hot * 2), "#4A5568", "#A33A14"))} />;
      })}
      {/* earth clamp on the plate */}
      <Wire view={view} points={smooth([[39, -11, TOP + 5.4], [39.6, -19, TOP + 4.6], [38.4, -25, TOP - 3], [37, -25, 30], [27, -22, 19.6], [12, -17, 17], [-5, -10.6, 19]], 8)} r={1} tones={DARK} outer={1.8} />
      <Cuboid view={view} at={(a, b, c): V => [37 + a, -16 + b, TOP + 4 + c]} size={[4, 9, 2.8]} tones={CARRIAGE} outer={2.2} inner={0.8} />

      {/* light on the plates, soft towards its edge */}
      {arc > 0.01 && (
        <>
          <Own.radialGradient id="glow"><stop offset="0" stopColor="#FFE49A" stopOpacity="0.95" /><stop offset="0.35" stopColor="#FFDD8A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFD67A" stopOpacity="0" /></Own.radialGradient>
          <Own.circle cx={flame[0].toFixed(2)} cy={flame[1].toFixed(2)} r={(12 * breath * (0.6 + 0.4 * arc)).toFixed(2)} fill="url(#glow)" opacity={arc} />
        </>
      )}

      {/* carriage */}
      <Cast view={view} floor={TOP} points={[[x + 6, 10, TOP], [x + 24, 10, TOP], [x + 24, 20, TOP], [x + 6, 20, TOP]]} opacity={0.2} />
      <Box view={view} from={[x + 5, 11.6, TOP + 2.4]} to={[x + 21, 21, TOP + 12.4]} tones={CARRIAGE} outer={3} inner={1.1} />
      {[9.4, 16.6].map((dx) => <path key={dx} d={createPlane(view, [x + dx, 11.5, TOP + 4.4], [1, 0, 0], [0, 0, 1]).circle(0, 0, 2.2)} fill={DARK.fill} {...line(1.1)} />)}
      <path d={createPlane(view, [x, 11.5, 0], [1, 0, 0], [0, 0, 1]).round(8, TOP + 8, 14, TOP + 10.6, 0.8)} fill={blend(arc, "#7A8798", "#4FE08A")} {...line(0.8)} />
      <Rod view={view} from={[x + 11, 16, TOP + 12.4]} to={[x + 11, 16, TOP + 24]} r={1.5} tones={STEEL} outer={2.2} inner={0} />
      <Rod view={view} from={[x + 11, 16, TOP + 22]} to={up(17)} r={1.5} tones={STEEL} outer={2.2} inner={0} />

      {/* arc: a small white core and six short rays that turn slowly */}
      {arc > 0.01 && <path d={range(6).map((i) => { const q = (i / 6) * 2 * Math.PI + t / 70; const [near, far] = [2.1, 3.4 + 1.5 * scatter(i + 11) + 0.5 * Math.sin(t / 16 + i * 2)]; return `M${(flame[0] + Math.cos(q) * near).toFixed(2)} ${(flame[1] + Math.sin(q) * near * 0.8).toFixed(2)} L${(flame[0] + Math.cos(q) * far).toFixed(2)} ${(flame[1] + Math.sin(q) * far * 0.8).toFixed(2)}`; }).join(" ")} fill="none" {...line(0.7, "#FFF3C4")} opacity={arc} />}
      {/* torch, arc, sparks */}
      <Rod view={view} from={up(0)} to={up(1.6)} r={0.5} tones={STEEL} outer={1.2} inner={0} />
      <Turned3 view={view} foot={up(1.4)} axis={along} shape={[[0, 1.7], [5.4, 2.3]]} tones={COPPER} outer={2.2} inner={0.8} n={32} />
      <Rod view={view} from={up(6.8)} to={up(14)} r={1.4} tones={STEEL} outer={2.2} inner={0} />
      <Turned3 view={view} foot={up(13)} axis={along} shape={[[0, 2.4], [1, 2.9], [14, 2.9], [15.6, 1.9]]} tones={DARK} outer={2.6} inner={0.8} n={32} />
      {arc > 0.01 && <circle cx={flame[0].toFixed(2)} cy={flame[1].toFixed(2)} r={(1.5 * arc * breath).toFixed(2)} fill="#FFFFFF" />}
      {range(9).map((i) => {
        const { p, bright } = sparkAt(t, i, 9);
        if (bright < 0.03) return null;
        // low bows to the front and to the sides, never up over the nozzle
        const q = -Math.PI * (0.02 + 0.96 * ((i * 4) % 9) / 8);
        const [fast, rise] = [11 + 8 * scatter(i + 40), 2.4 + 2.4 * scatter(i + 80)];
        const place = (k: number) => view.p([x + Math.cos(q) * (2.4 + fast * k), Math.sin(q) * (2.4 + fast * k) * 0.8, TOP + 4.8 + 4 * rise * k * (1 - k)]);
        return <path key={i} d={flatPath([place(Math.max(0, p - 0.1)), place(p)], true)} fill="none" {...line(0.95 - 0.35 * p, blend(p, "#FFD24A", "#E2502A"))} opacity={bright} />;
      })}
    </g>
  );
};
