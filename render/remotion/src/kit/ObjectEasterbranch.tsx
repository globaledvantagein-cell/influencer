import { air, eggSwing, eggWay, loadAt, openAt } from "./easterbranchMotion";
import { Body, Rod, edge, line } from "./homeDrawing";
import { chance } from "./homeGarden";
import { type Profile, type Spot, look, softened, trace } from "./homeSpace";
import type { Vec3 } from "./physics";
import { type Draw, BLUE, BLUE_D, GREEN, INK, PAPER, RED, YELLOW, YELLOW_D, ease } from "./objectStyle";
import { soften, tint } from "./softSteps";

/** Easter branches: willow with catkins and forsythia in a painted vase, eggs from a nest are hung on them. The twigs are flat drawings that bend; table, vase, nest and paint pots stand in space. Movement: easterbranchMotion.ts. */
const cam = look({ yaw: -10, pitch: 20, distance: 640, target: [0, 0, 0], place: [100, 155] });
const { sin, cos, PI, hypot, max } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const [WOOD, WOOD_D, WOOD_L] = ["#D9A068", "#A86B3A", "#EFC596"];
const table = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);

/* ---------------------------------------------------------------- table with a linen mat */
const plate = cam.turned([[-8, 82], [0, 82]], 0, 0);
const TOP = table.disc(0, 0, 82, 82, 120);
const PLATE = cam.silhouette([0, -8].flatMap((y) => range(120).map((i): Vec3 => [cos((i / 60) * PI) * 82, y, sin((i / 60) * PI) * 82])));
const Table = () => (
  <>
    <Body d={PLATE} fill={WOOD_D} w={4.8} />
    <path d={TOP} fill={WOOD} {...edge(1.3)} />
    {[-52, -34, -16, 2, 20, 38, 56].map((z) => { const half = Math.sqrt(73 * 73 - z * z) - (z > 40 ? 5 : 0); return <path key={z} d={table.line([[-half, z], [half, z]])} {...line(0.9, "#BE8450")} />; })}
    {[[-60, -8, 14], [44, -28, 16], [-40, 47, 18], [34, 62, 14], [-22, -44, 14], [54, 30, 10]].map(([x, z, long]) => <path key={x} d={table.line([[x, z], [x + long * 0.5, z + 1], [x + long, z]])} {...line(1, WOOD_L)} />)}
    <path d={plate.hoop(-4, 118, 160)} {...line(1.2, "#C98A52")} />
  </>
);
const MAT = { x: -14, z: 2, r: 32 };
const Mat = () => (
  <>
    <path d={trace(range(120).map((i): Spot => { const a = (i / 120) * PI * 2; const r = MAT.r + 1.4 * Math.abs(sin(a * 12)); return table.on(MAT.x + cos(a) * r, MAT.z + sin(a) * r); }))} fill="#FBF6EA" {...edge(1.7)} />
    <path d={table.disc(MAT.x, MAT.z, 28, 28, 60)} {...line(1, "#7FB0E3")} /><path d={table.disc(MAT.x, MAT.z, 25.4, 25.4, 60)} {...line(0.8, "#C9D6E6")} />
    {range(24).map((i) => { const a = (i / 24) * PI * 2; return <path key={i} d={table.disc(MAT.x + cos(a) * 29.7, MAT.z + sin(a) * 29.7, 0.9, 0.9, 10)} fill="#C9BBA0" />; })}
    <path d={table.disc(MAT.x + 5, MAT.z + 1, 19, 12, 44)} fill={INK} opacity="0.16" />
  </>
);

/* ---------------------------------------------------------------- vase */
const VASE: Profile = [[0, 9.6], [1.6, 10.6], [8, 14.2], [15, 16.8], [22, 17.4], [29, 15.4], [35, 11.6], [40, 9], [44, 9], [47, 10.8]];
const vase = cam.turned(softened(VASE), MAT.x, MAT.z);
/** A small shape painted on the vase: points in degrees and height round (angle, height). */
const painted = (angle: number, h: number, spots: Spot[]) => trace(spots.map(([a, b]) => vase.spot(h + b, angle - a)));
const circleSpots = (ra: number, rh: number, n = 24): Spot[] => range(n).map((i) => [cos((i / n) * PI * 2) * ra, sin((i / n) * PI * 2) * rh]);
const Vase = () => (
  <>
    <Body d={vase.outline} fill="#FFF7E8" w={4.4} />
    {[[6.4, 9], [31.6, 34]].map(([a, b]) => <path key={a} d={vase.skin(-20, 200, a, b)} fill={BLUE} />)}
    <path d={vase.skin(-20, 200, 0.4, 3)} fill={BLUE_D} />
    {/* row of blossoms between two bands, like on painted farm pottery */}
    {[20, 55, 90, 125, 160].map((a) => (
      <g key={a}>
        {range(6).map((i) => { const w = (i * PI) / 3; return <path key={i} d={painted(a + cos(w) * 9, 20.4 + sin(w) * 2.8, circleSpots(4.6, 1.5, 16))} fill={BLUE} />; })}
        <path d={painted(a, 20.4, circleSpots(4.4, 1.4, 16))} fill={YELLOW} />
      </g>
    ))}
    {[37, 72, 107, 142].map((a) => <g key={a}><path d={painted(a, 25.6, circleSpots(2.6, 0.9, 14))} fill={RED} /><path d={painted(a, 14.8, circleSpots(2.6, 0.9, 14))} fill={GREEN} /><path d={painted(a, 20.2, [[0, 3.4], [3, 0], [0, -3.4], [-3, 0]])} fill={GREEN} /></g>)}
    <path d={vase.skin(-10, 42)} fill={INK} opacity="0.16" />
    <path d={vase.down(138, 24.6, 30, 0.93)} {...line(2, PAPER)} />
    <path d={vase.ring(47, 0.86)} fill="#5B4632" {...edge(1.3)} />
  </>
);
/** The front of the rim lies before the stems. */
const Rim = () => <path d={`${trace(range(25).map((i) => vase.spot(47, 180 - i * 7.5, 0.97)), true)} L${trace(range(25).map((i) => vase.spot(43.6, i * 7.5, 0.97)), true).slice(1)} Z`} fill="#FFF7E8" />;
const RimLine = () => <path d={vase.hoop(47, 8, 172, 0.95)} {...line(1.5)} />;

/* ---------------------------------------------------------------- twigs: bent lines from the mouth of the vase */
const [MX, MY] = vase.spot(47, 90, 0);
type Twig = { spots: Spot[]; soft: number; eggs: number[]; w: number; from?: [twig: number, at: number] };
/** Eggs weigh the more on a twig the further out they hang; a side twig moves with the place it grows from. */
const TWIGS: Twig[] = [
  { spots: [[MX - 4, MY + 3], [62, 84], [38, 67], [12, 60]], soft: 5, eggs: [0], w: 2.5 },
  { spots: [[MX - 2, MY + 3], [74, 72], [60, 36], [50, 9]], soft: 3, eggs: [], w: 2.8 },
  { spots: [[MX, MY + 3], [90, 70], [98, 38], [96, 9]], soft: 3, eggs: [2], w: 2.6 },
  { spots: [[MX + 3, MY + 3], [108, 74], [130, 36], [145, 9]], soft: 3, eggs: [3], w: 2.8 },
  { spots: [[MX + 5, MY + 3], [114, 88], [146, 72], [186, 66]], soft: 5, eggs: [5], w: 2.5 },
  { spots: [[0, 0], [-10, -10], [-22, -15], [-36, -16]], soft: 4, eggs: [1], w: 1.8, from: [1, 0.44] },
  { spots: [[0, 0], [12, -6], [24, -8], [40, -8]], soft: 4, eggs: [4], w: 1.8, from: [3, 0.5] },
  { spots: [[0, 0], [-4, -10], [-14, -18], [-18, -27]], soft: 1, eggs: [], w: 1.6, from: [2, 0.42] },
  { spots: [[0, 0], [4, -9], [12, -15], [15, -24]], soft: 1, eggs: [], w: 1.6, from: [2, 0.62] },
  { spots: [[0, 0], [4, -8], [5, -15], [12, -23]], soft: 1.4, eggs: [], w: 1.6, from: [4, 0.84] },
];
const SHARE = [0.5, 0.9, 0.62, 0.78, 0.84, 0.47]; // where on its twig egg i hangs
const bezier = (s: Spot[], p: number): Spot => { const q = 1 - p; const k = [q * q * q, 3 * q * q * p, 3 * q * p * p, p * p * p]; return [0, 1].map((a) => s.reduce((sum, spot, i) => sum + spot[a] * k[i], 0)) as Spot; };
const spotOn = (t: number, twig: number, p: number): Spot => {
  const { spots, soft, eggs, from } = TWIGS[twig];
  const [x, y] = bezier(spots, p);
  const [ox, oy] = from ? spotOn(t, ...from) : [0, 0];
  const load = eggs.reduce((sum, egg) => sum + loadAt(t, egg), 0);
  return [ox + x + 0.32 * soft * p * p * air(t - twig * 7), oy + y + p * p * (soft * 0.9 * load + 0.16 * soft * air(t - twig * 7 - 9))];
};
const wayOf = (t: number, twig: number, till = 1) => trace(range(19).map((i) => spotOn(t, twig, (i / 18) * till)), true);
/** The twig as a body that gets thinner towards its tip. */
const bodyOf = (t: number, twig: number) => {
  const spots = range(21).map((i) => spotOn(t, twig, i / 20));
  const rim = (side: 1 | -1) => spots.map(([x, y], i): Spot => { const [[a, b], [c, d]] = [spots[Math.max(0, i - 1)], spots[Math.min(20, i + 1)]]; const long = hypot(c - a, d - b) || 1; const half = (TWIGS[twig].w / 2) * (1 - 0.45 * (i / 20)) * side; return [x - ((d - b) / long) * half, y + ((c - a) / long) * half]; });
  return trace([...rim(1), ...rim(-1).reverse()]);
};
const BARK = "#8A5A34";
const Twigs = ({ t }: { t: number }) => {
  const order = [5, 6, 7, 8, 9, 0, 4, 1, 3, 2];
  return (
    <>
      {order.map((k) => <path key={k} d={bodyOf(t, k)} fill={INK} {...edge(2.2)} />)}
      {order.map((k) => <g key={`b${k}`}><path d={bodyOf(t, k)} fill={BARK} stroke={BARK} strokeWidth="0.3" /><path d={wayOf(t, k, 0.92)} {...line(0.7, "#C08A58")} transform="translate(-0.5 -0.4)" /></g>)}
    </>
  );
};
/** A catkin: brown cap, silver fur, at last a breath of yellow pollen. */
const Catkin = ({ t, twig, p, side, order }: { t: number; twig: number; p: number; side: 1 | -1; order: number }) => {
  const [[x, y], [u, v]] = [spotOn(t, twig, p), spotOn(t, twig, Math.min(1, p + 0.05))];
  const a = (Math.atan2(u - x, y - v) * 180) / PI;
  const open = openAt(t, order);
  const long = 3.4 + 4.6 * open;
  const half = 1.7 + 1.1 * open;
  const fur = `M0 0 C${-half * 1.2} ${-long * 0.2} ${-half * 1.1} ${-long * 0.86} 0 ${-long} C${half * 1.1} ${-long * 0.86} ${half * 1.2} ${-long * 0.2} 0 0 Z`;
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(a + side * 34).toFixed(2)})`}>
      <path d={fur} fill={INK} {...edge(2)} /><path d={fur} fill={tint("#8A5A34", "#EEF1F4", soften(open, 0.05, 0.5))} />
      <path d={`M${half * 0.2} ${-long * 0.12} C${half * 1} ${-long * 0.3} ${half * 0.9} ${-long * 0.8} ${half * 0.1} ${-long * 0.92} C${half * 0.5} ${-long * 0.6} ${half * 0.4} ${-long * 0.4} ${half * 0.2} ${-long * 0.12} Z`} fill={tint("#6B4022", "#C3CBD6", soften(open, 0.05, 0.5))} />
      {[[-0.5, 0.5], [0.1, 0.74], [0.42, 0.42], [-0.2, 0.28]].map(([b, h]) => <circle key={h} cx={b * half} cy={-h * long} r={0.55 * soften(open, 0.6, 1)} fill="#F2C93A" />)}
      <path d="M-1.9 0.6 C-1.8 -1 -1 -2 0 -2.4 C1 -2 1.8 -1 1.9 0.6 C0.8 1.3 -0.8 1.3 -1.9 0.6 Z" fill="#8A4A2A" {...edge(0.9)} />
    </g>
  );
};
/** Blossom of the forsythia: four narrow petals; closed it is a yellow drop. */
const Blossom = ({ t, twig, p, turn, order }: { t: number; twig: number; p: number; turn: number; order: number }) => {
  const [x, y] = spotOn(t, twig, p);
  const open = openAt(t, order);
  const long = 2.4 + 3 * open;
  const petals = [0, 1, 2, 3].map((i) => { const a = ((turn + (i - 1.5) * (14 + 76 * open)) * PI) / 180; const to = (across: number, out: number) => `${(cos(a) * across + sin(a) * out).toFixed(2)} ${(sin(a) * across - cos(a) * out).toFixed(2)}`; return `M${to(0, 0)} C${to(-1.7, long * 0.4)} ${to(-1.2, long)} ${to(0, long)} C${to(1.2, long)} ${to(1.7, long * 0.4)} ${to(0, 0)} Z`; }).join(" ");
  return (
    <g transform={`translate(${(x + sin((turn * PI) / 180) * 1.4).toFixed(2)} ${(y - cos((turn * PI) / 180) * 1.4).toFixed(2)})`}>
      <path d={petals} fill={INK} {...edge(1.8)} /><path d={petals} fill={YELLOW} /><circle r={0.9 * open} fill={YELLOW_D} />
    </g>
  );
};
/** A small fresh leaf. */
const Leaf = ({ t, twig, p, turn }: { t: number; twig: number; p: number; turn: number }) => {
  const [x, y] = spotOn(t, twig, p);
  const size = 0.35 + 0.65 * openAt(t, 0.4 + p * 0.5);
  return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(turn + 4 * air(t - p * 20)).toFixed(2)}) scale(${size.toFixed(3)})`}><path d="M0 0 C-2.6 -2 -2.2 -6 0 -8 C2.2 -6 2.6 -2 0 0 Z" fill="#6CC26A" {...edge(1)} /><path d="M0 -0.6 V-6" {...line(0.6, "#2F8A48")} /></g>;
};
const CATKINS = [0, 1, 3, 5, 6].flatMap((twig) => [0.36, 0.5, 0.63, 0.75, 0.87, 0.98].filter((p) => !(TWIGS[twig].from && p < 0.45)).map((p, i) => ({ twig, p, side: ((i + twig) % 2 ? 1 : -1) as 1 | -1, order: (i * 0.13 + twig * 0.07) % 1 })));
const BLOSSOMS = [2, 4, 7, 8, 9].flatMap((twig) => (TWIGS[twig].from ? [0.45, 0.72, 1] : [0.32, 0.43, 0.54, 0.65, 0.76, 0.88, 1]).map((p, i) => ({ twig, p, turn: (i % 2 ? 60 : -60) + 50 * (chance(i + twig * 8) - 0.5), order: (i * 0.11 + twig * 0.05) % 1 })));
const LEAVES = [[4, 0.4, 150], [4, 0.7, 20], [2, 0.5, 70], [2, 0.78, -70], [7, 0.8, -100], [8, 0.7, 100], [9, 0.72, 110], [0, 0.42, -150], [1, 0.3, 80], [3, 0.34, -70]];

/* ---------------------------------------------------------------- eggs */
const [EGG_W, EGG_H] = [7.6, 10.2];
/** Half the width of an egg at height v (-1 = tip above, 1 = below). */
const halfAt = (v: number) => EGG_W * Math.sqrt(max(0, 1 - v * v)) * (1 + 0.13 * v);
const EGG = trace([...range(33).map((i): Spot => { const v = -cos((i / 32) * PI); return [halfAt(v), v * EGG_H]; }), ...range(31).map((i): Spot => { const v = cos(((i + 1) / 32) * PI); return [-halfAt(v), v * EGG_H]; })]);
const SHADE = trace([...range(25).map((i): Spot => { const v = -0.9 + (i * 1.88) / 24; return [halfAt(v), v * EGG_H]; }), ...range(25).map((i): Spot => { const v = 0.98 - (i * 1.88) / 24; return [halfAt(v) * (0.42 + 0.25 * v * v), v * EGG_H]; })]);
/** A height line round the egg; it hangs through a little, because the egg is round. */
const round = (v: number, k = 1): Spot[] => range(13).map((i) => { const u = -1 + i / 6; return [halfAt(v) * u * k, v * EGG_H + 1.7 * (1 - u * u)]; });
const band = (v0: number, v1: number) => trace([...round(v0), ...round(v1).reverse()]);
const zigzag = (v0: number, v1: number, n: number) => trace(range(n).map((i): Spot => { const u = -0.84 + (1.68 * i) / (n - 1); const v = i % 2 ? v0 : v1; return [halfAt(v) * u, v * EGG_H + 1.7 * (1 - u * u)]; }), true);
const dotsAt = (v: number, n: number, r: number, fill: string) => range(n).map((i) => { const u = n === 1 ? 0 : -0.72 + (1.44 * i) / (n - 1); return <circle key={`${v}${i}`} cx={halfAt(v) * u} cy={v * EGG_H + 1.7 * (1 - u * u)} r={r * (1 - 0.25 * u * u)} fill={fill} />; });
const EGGS: { fill: string; paint: React.ReactNode }[] = [
  { fill: YELLOW, paint: <><path d={band(-0.62, -0.42)} fill="#2F8A48" /><path d={band(0.36, 0.56)} fill="#2F8A48" /><path d={`M-6 1.4 C-3 -2 -1 4.6 1.6 1.4 C3 -0.4 4.6 0 6 1`} {...line(1.1, "#2F8A48")} />{[[-3.8, -0.8], [0.4, 4], [4, -1.6]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.3" fill="#E5393F" />)}</> },
  { fill: "#2F6FE4", paint: <><path d={band(-0.5, -0.36)} fill={YELLOW} /><path d={band(0.4, 0.54)} fill={YELLOW} />{[-4, 1, 5].map((x, k) => <path key={x} d={range(4).map((i) => { const a = (i * PI) / 4; const r = k === 1 ? 3 : 2.2; return `M${x + cos(a) * r} ${1.4 + sin(a) * r} L${x - cos(a) * r} ${1.4 - sin(a) * r}`; }).join(" ")} {...line(0.9, PAPER)} />)}{dotsAt(0.68, 4, 0.75, PAPER)}{dotsAt(-0.68, 3, 0.75, PAPER)}</> },
  { fill: "#E5393F", paint: <><path d={band(-0.34, 0.3)} fill="#FFF7E8" /><path d={zigzag(-0.2, 0.16, 8)} {...line(1.4, "#E5393F")} />{dotsAt(-0.58, 4, 0.85, "#FFF7E8")}{dotsAt(0.52, 5, 0.95, "#FFF7E8")}</> },
  { fill: "#2FA866", paint: <><path d={band(-0.08, 0.1)} fill="#FFF7E8" />{[-0.48, 0.5].map((v) => <path key={v} d={zigzag(v - 0.12, v + 0.12, 7)} {...line(1.2, "#FFF7E8")} />)}{dotsAt(0.01, 5, 0.7, "#E5393F")}</> },
  { fill: "#F2853A", paint: <>{[-0.6, -0.2, 0.2, 0.6].map((v) => <path key={v} d={band(v - 0.08, v + 0.08)} fill="#FFF1D6" />)}{dotsAt(0, 4, 0.8, "#FFF1D6")}{dotsAt(0.4, 4, 0.8, "#FFF1D6")}</> },
  { fill: "#8E63D2", paint: <>{[-0.56, -0.14, 0.28, 0.66].map((v, k) => <g key={v}>{dotsAt(v, k % 2 ? 5 : 4, 1.1, k % 2 ? "#FFD9F0" : YELLOW)}</g>)}</> },
  { fill: "#A9D4F5", paint: dotsAt(0.1, 5, 0.9, PAPER) },
  { fill: "#F6EBDD", paint: null },
];
const RIBBON = 8.4; // from the twig to the tip of an egg
/** Origin: where the ribbon lies on the twig; for an egg without ribbon its own middle. */
const Egg = ({ i, turn }: { i: number; turn: number }) => (i >= SHARE.length ? (
  <g transform={`rotate(${turn})`}><path d={EGG} fill={INK} {...edge(3.2)} /><path d={EGG} fill={EGGS[i].fill} />{EGGS[i].paint}<path d={SHADE} fill={INK} opacity="0.17" /><path d="M-4.6 -3.4 C-4.2 -5.6 -3.2 -7 -1.8 -7.9" {...line(1.4, PAPER)} /></g>
) : (
  <g transform={`rotate(${turn.toFixed(2)})`}>
    <path d={`M0 -0.6 C-2.6 1.6 -1.8 ${RIBBON - 2} 0 ${RIBBON} C1.8 ${RIBBON - 2} 2.6 1.6 0 -0.6 Z`} {...line(2.2)} />
    <path d={`M0 -0.6 C-2.6 1.6 -1.8 ${RIBBON - 2} 0 ${RIBBON} C1.8 ${RIBBON - 2} 2.6 1.6 0 -0.6 Z`} {...line(1, "#FF8FB0")} />
    <g transform={`translate(0 ${RIBBON + EGG_H})`}>
      <path d={EGG} fill={INK} {...edge(3.2)} /><path d={EGG} fill={EGGS[i].fill} />{EGGS[i].paint}
      <path d={SHADE} fill={INK} opacity="0.17" />
      <path d="M-4.6 -3.4 C-4.2 -5.6 -3.2 -7 -1.8 -7.9" {...line(1.4, PAPER)} />
    </g>
    {[-1, 1].map((side) => <ellipse key={side} cx={side * 2.7} cy={RIBBON - 0.5} rx="2.5" ry="1.5" transform={`rotate(${side * -16} 0 ${RIBBON})`} fill="#FF8FB0" {...edge(1)} />)}
    <circle cy={RIBBON} r="1.3" fill="#E8607A" {...edge(0.9)} />
  </g>
));

/* ---------------------------------------------------------------- nest */
const NEST = { x: 46, z: 20 };
const nest = cam.turned([[0, 17], [2, 18], [13, 22.4], [14.6, 22.4]], NEST.x, NEST.z);
const LIES: Spot[] = [[-11, -6.4], [1, -8.4], [12.6, -6.6], [-5.6, -1.6], [7.4, -1.4], [0.6, 2.4], [-9, -3], [9, -4.6]]; // eggs in the nest, seen from the middle of its rim
const SLOT = [3, 0, 5, 1, 2, 4, 6, 7]; // egg i lies in this place; the last two stay in the nest
const [NX, NY] = nest.spot(14.6, 90, 0);
const TURN = [18, -8, 14, -24, 6, 28, -32, 24];
/** The ribbon goes round the twig: its left half lies over it, the twig over its right half. `down` = how far it is laid on. */
const Threaded = ({ t, i, at, turn }: { t: number; i: number; at: Spot; turn: number }) => {
  const twig = TWIGS.findIndex(({ eggs }) => eggs.includes(i));
  const reach = 0.055 * soften(eggWay(t, i).down, 0, 0.6);
  if (reach < 0.002) return null;
  const piece = trace(range(7).map((k) => spotOn(t, twig, SHARE[i] + reach * (k / 3 - 1))), true);
  const wide = TWIGS[twig].w * (1 - 0.45 * SHARE[i]);
  const half = `M0 -0.6 C-2.6 1.6 -1.8 ${RIBBON - 2} 0 ${RIBBON - 1}`;
  return (
    <>
      <path d={piece} {...line(wide + 2.2)} strokeLinecap="butt" /><path d={piece} {...line(wide, BARK)} strokeLinecap="butt" /><path d={piece} {...line(0.7, "#C08A58")} strokeLinecap="butt" transform="translate(-0.5 -0.4)" />
      <g transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)}) rotate(${turn.toFixed(2)})`}><path d={half} {...line(2.2)} /><path d={half} {...line(1, "#FF8FB0")} /></g>
    </>
  );
};
const eggSpot = (t: number, i: number): { at: Spot; turn: number; isFree: boolean } => {
  if (i >= SHARE.length) return { at: [NX + LIES[SLOT[i]][0], NY + LIES[SLOT[i]][1]], turn: TURN[i], isFree: false };
  const { up, over, down } = eggWay(t, i);
  const twig = TWIGS.findIndex(({ eggs }) => eggs.includes(i));
  const goal = spotOn(t, twig, SHARE[i]);
  const [sx, sy] = [NX + LIES[SLOT[i]][0], NY + LIES[SLOT[i]][1] - RIBBON - EGG_H + 3];
  const top = Math.min(sy - 40, goal[1] + 6);
  const y = sy + (top - sy) * up;
  // over the twig first, then down on it
  return { at: [sx + (goal[0] - sx) * over, y + (goal[1] - 2.6 - y) * over + 2.6 * down], turn: TURN[i] * (1 - up) + eggSwing(t, i), isFree: up > 0.62 };
};
const Straw = ({ isFront }: { isFront: boolean }) => (
  <>
    {range(isFront ? 15 : 13).map((i) => {
      if (!isFront && i === 4) return null; // no tip looks out over the blue egg that stays
      const a = isFront ? 6 + i * 12 : 186 + i * 14;
      const [x, y] = nest.spot(14, a, 0.93);
      const [lean, high] = [3 * (chance(i + (isFront ? 0 : 50)) - 0.5) * 2, isFront ? 5 + 3 * chance(i + 9) : 7 + 4 * chance(i + 70)];
      const d = `M${x - 1.6} ${y + 1.6} Q${x - 0.6 + lean * 0.3} ${y - high * 0.6} ${x + lean} ${y - high} Q${x + 1.4 + lean * 0.2} ${y - high * 0.4} ${x + 1.6} ${y + 1.6} Z`;
      return <Body key={i} d={d} fill={i % 3 ? "#7CCB6B" : "#4DA658"} w={1.5} />;
    })}
  </>
);
const Nest = ({ children }: { children: React.ReactNode }) => (
  <>
    <path d={table.disc(NEST.x + 4, NEST.z + 2, 23, 20, 44)} fill={INK} opacity="0.18" />
    <path d={nest.ring(14.6)} fill="#7A4A22" {...edge(3.4)} />
    <Straw isFront={false} />
    {children}
    <Straw isFront />
    {/* woven side; the front of the rim covers the feet of the straw */}
    <path d={nest.skin(-20, 200, 0, 14.6)} fill={INK} {...edge(3.4)} /><path d={nest.skin(-20, 200, 0, 14.6)} fill="#D9A45C" /><path d={nest.skin(-20, 40, 0, 14.6)} fill="#B67C38" />
    {[2.4, 5.4, 8.4, 11.4].map((h, row) => range(12).map((i) => { const a = 12 + i * 13.6 + (row % 2) * 6.8; return a < 160 && <path key={`${h}${i}`} d={trace([a, a + 5, a + 10].map((w, k) => nest.spot(h + (k === 1 ? 0.9 : -0.2), w, 0.99)), true)} {...line(1.1, "#8A5A24")} />; }))}
    <path d={nest.skin(-20, 200, 12.6, 15.4)} fill="#E8BE80" {...edge(1.4)} />
    {range(11).map((i) => <path key={i} d={trace([nest.spot(12.9, 14 + i * 14.6, 0.99), nest.spot(15, 19 + i * 14.6, 0.99)], true)} {...line(1, "#A86B3A")} />)}
  </>
);

/* ---------------------------------------------------------------- paint pots, brush, fallen blossoms */
const Pots = () => (
  <>
    {([[-56, 22, RED, "#A8141A"], [-44, 36, BLUE, BLUE_D]] as const).map(([x, z, fill]) => {
      const pot = cam.turned([[0, 6], [9, 6.6]], x, z);
      return (
        <g key={x}>
          <path d={table.disc(x + 2.4, z + 1, 8, 7, 32)} fill={INK} opacity="0.18" />
          <Body d={pot.outline} fill="#E9EFF6" w={2.8} /><path d={pot.skin(-10, 46)} fill="#B9C7D8" /><path d={pot.skin(-20, 200, 1.6, 6.4)} fill={fill} /><path d={pot.skin(-10, 46, 1.6, 6.4)} fill={INK} opacity="0.2" />
          <path d={pot.ring(9, 0.88)} fill={fill} {...edge(1.1)} /><path d={pot.down(142, 1.6, 7.6, 0.9)} {...line(1, PAPER)} />
        </g>
      );
    })}
    <path d={table.line([[-24, 56], [8, 47]])} {...line(3, INK)} opacity="0.16" transform="translate(1.4 1.6)" />
    <Rod d={table.line([[-22, 55], [2, 48.6]])} w={2} fill="#E8B23A" shine="#FFF0BC" o={1.1} /><Rod d={table.line([[3, 48.4], [8, 47]])} w={2.4} fill="#B9C2CF" o={1.1} />
    <Body d={trace([table.on(8.6, 45.4), table.on(13, 44.4), table.on(17.6, 45.4), table.on(13.4, 47.4), table.on(9.2, 48.2)])} fill={BLUE} w={2} />
    {[[24, 58, 20], [-2, 62, 80], [-71, -4, 40]].map(([x, z, turn]) => { const [a, b] = table.on(x, z); const d = range(4).map((i) => { const w = ((turn + i * 90) * PI) / 180; const to = (u: number, v: number) => `${(a + cos(w) * u + sin(w) * v).toFixed(2)} ${(b + (sin(w) * u - cos(w) * v) * 0.5).toFixed(2)}`; return `M${to(0, 0)} C${to(-1.8, 2)} ${to(-1.4, 5)} ${to(0, 5)} C${to(1.4, 5)} ${to(1.8, 2)} ${to(0, 0)} Z`; }).join(" "); return <Body key={x} d={d} fill={YELLOW} w={1.6} />; })}
  </>
);

export const EasterbranchObject: Draw = ({ t }) => {
  const eggs = EGGS.map((_, i) => ({ i, ...eggSpot(t, i) })).sort((a, b) => LIES[SLOT[a.i]][1] - LIES[SLOT[b.i]][1]);
  const drawEgg = ({ i, at, turn }: (typeof eggs)[number]) => <g key={i} transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)})`}><Egg i={i} turn={turn} /></g>;
  // nothing grows where a loop lies on the twig or behind an egg, or it would look out all round it
  const farEnough = (x: number, y: number) => SHARE.every((_, i) => { const [ex, ey] = spotOn(999, TWIGS.findIndex(({ eggs: own }) => own.includes(i)), SHARE[i]); return hypot(x - ex, y - ey) > 5.4 && hypot((x - ex) / 13, (y - ey - RIBBON - EGG_H) / 15.5) > 1; });
  const isClear = ({ twig, p }: { twig: number; p: number }) => farEnough(...spotOn(999, twig, p));
  return (
    <g opacity={ease(t, 0, 4)} transform="translate(3.2 1.4) scale(0.965)">
      <Table />
      <Mat />
      <Vase />
      <Twigs t={t} />
      {LEAVES.map(([twig, p, turn], i) => <Leaf key={i} t={t} twig={twig} p={p} turn={turn} />)}
      {BLOSSOMS.filter(isClear).map((blossom, i) => <Blossom key={i} t={t} {...blossom} />)}
      {CATKINS.filter(isClear).map((catkin, i) => <Catkin key={i} t={t} {...catkin} />)}
      <Rim /><RimLine />
      <Pots />
      <Nest>{eggs.filter(({ isFree }) => !isFree).map(drawEgg)}</Nest>
      {eggs.filter(({ isFree }) => isFree).map((egg) => <g key={egg.i}>{drawEgg(egg)}<Threaded t={t} i={egg.i} at={egg.at} turn={egg.turn} /></g>)}
    </g>
  );
};
