import { beerAt, bulbAt, foamAt, handleAt, pretzelSwing, slideAt, streamAt, wind } from "./beergardenMotion";
import { Body, Rod, Solid, edge, line } from "./homeDrawing";
import { chance } from "./homeGarden";
import { type Profile, type Spot, look, trace } from "./homeSpace";
import { type Bunch, Crown, bunchPath, chestnutLeaf } from "./homeTree";
import { type Draw, INK, PAPER, RED, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/** Beer garden: a folding table with benches on gravel, under a chestnut in flower; barrel, mug, pretzels on their stand. 50 units = 1 m, the things on the table are larger. Movement: beergardenMotion.ts. */
const cam = look({ yaw: -15, pitch: 15, distance: 700, zoom: 1.02, target: [0, 40, 0], place: [100, 123] });
const { sin, cos, PI } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const flat = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const ground = flat(0);
const [WOOD, WOOD_D, WOOD_DD, WOOD_L] = ["#E3A357", "#C07F38", "#8F5A24", "#F4C684"];
const [STEEL, STEEL_L] = ["#1F7A4D", "#4DB07C"];
const LEAF = { deep: "#1F6B3A", dark: "#2F8A48", middle: "#47A857", light: "#6CC26A" };

const HALF = 57;
type Bench = { y: number; z0: number; z1: number; thick: number; seams: number[] };
const TABLE: Bench = { y: 41, z0: -9, z1: 21, thick: 3, seams: [-2, 5.6, 13.4] };
const SEATS: Bench[] = [{ y: 19, z0: -26, z1: -13, thick: 2.6, seams: [-19.4] }, { y: 19, z0: 31, z1: 45, thick: 2.6, seams: [38.4] }];

/* ---------------------------------------------------------------- gravel */
const [LEFT, RIGHT, BACK, NEAR, DEEP] = [-74, 74, -80, 50, 9];
const slab = cam.box([LEFT, -DEEP, BACK], [RIGHT, 0, NEAR]);
const PEBBLES = range(64).map((i): [number, number, number] => [LEFT + 5 + chance(i) * (RIGHT - LEFT - 10), BACK + 4 + chance(i + 200) * (NEAR - BACK - 8), 0.7 + 0.8 * chance(i + 400)]);
const SPOTS = range(17).map((i) => ({ x: -58 + ((i * 37) % 118), z: -34 + ((i * 23) % 76), r: 3.4 + 3 * chance(i + 60) }));
const Gravel = ({ t }: { t: number }) => (
  <>
    <Solid outer={4.8} inner={1.5} sides={[{ d: slab.left, fill: "#C2A680" }, { d: slab.front, fill: "#A98B64" }, { d: slab.top, fill: "#EADFC9" }]} />
    <path d={upright(NEAR).line([[LEFT + 2, -3.4], [-40, -3], [-8, -3.8], [30, -3], [RIGHT - 2, -3.6]])} {...line(1, "#8A6E4A")} />
    {[[-62, -6], [-30, -6.4], [6, -6], [40, -6.2], [66, -6]].map(([x, y]) => <path key={x} d={upright(NEAR).disc(x, y, 2.2, 1.2, 32)} fill="#D9C7A8" stroke="#7F6543" strokeWidth="0.8" />)}
    {/* shade of the tree with spots of sun that wander with the leaves */}
    <path d={ground.disc(0, -8, 68, 50, 60)} fill="#C9B897" />
    {SPOTS.map(({ x, z, r }, i) => { const w = wind(t - i * 5); const size = r * (0.86 + 0.14 * sin(t / 31 + i * 1.7)); return <path key={i} d={ground.disc(x + 2.4 * w, z + 1.2 * w, size, size * 0.8, 32)} fill="#F3E9D4" />; })}
    {[TABLE, ...SEATS].map(({ z0, z1 }) => <path key={z0} d={ground.round(-HALF + 5, z0 + 4, HALF + 5, z1 + 4, 4)} fill="#B3A07C" />)}
    {PEBBLES.filter(([x, z], i) => i % 3 !== 2 || Math.hypot(x / 71, (z + 8) / 53) > 1).map(([x, z, r], i) => <path key={i} d={ground.disc(x, z, r, r * 0.85, 12)} fill={["#B5A382", "#9D8B6C", "#FBF4E6"][i % 3]} />)}
  </>
);

/* ---------------------------------------------------------------- the tree */
const [TX, TZ] = [8, -43];
const trunk = cam.turned([[0, 14], [3, 11], [10, 9], [40, 7.8], [74, 8.4], [90, 10]], TX, TZ);
const BARK = { middle: "#94806A", dark: "#6C5A48", light: "#B9A68E" };
const Trunk = () => (
  <>
    <path d={ground.disc(TX + 4, TZ + 2, 19, 9, 44)} fill={INK} opacity="0.18" />
    {/* roots that run into the ground */}
    <Body d={cam.path([[TX - 20, 0, TZ + 5], [TX - 11, 3, TZ + 6], [TX - 6, 9, TZ + 8], [TX, 5, TZ + 13], [TX + 3, 0, TZ + 17], [TX + 6, 4, TZ + 12], [TX + 10, 6, TZ + 7], [TX + 20, 0, TZ + 7]])} fill={BARK.middle} w={4.2} />
    <path d={trunk.outline} fill={INK} {...edge(4.4)} /><path d={trunk.outline} fill={BARK.middle} />
    <path d={trunk.skin(-10, 54)} fill={BARK.dark} /><path d={trunk.skin(130, 156, 4, 88)} fill={BARK.light} />
    {[[64, 4, 26], [64, 34, 58], [84, 12, 44], [84, 50, 84], [104, 2, 20], [104, 30, 70], [122, 14, 40], [122, 52, 86], [74, 62, 88]].map(([a, h0, h1]) => <path key={`${a}${h0}`} d={trunk.down(a, h0, h1, 0.94)} {...line(1, BARK.dark)} />)}
    {[[-1, -34, 74, 104], [1, 36, 78, 106]].map(([side, x, y0, y1]) => <Rod key={side} d={cam.path([[TX + side * 3, y0 - 8, TZ], [TX + side * 10, y0 + 4, TZ], [TX + x * 0.7, y0 + 16, TZ], [TX + x, y1, TZ]], true)} w={7} fill={BARK.middle} o={2.2} />)}
  </>
);
type Bush = { at: Spot; rx: number; ry: number; bows: number; tone: keyof typeof LEAF; sway: number };
const BUSHES: Bush[] = [
  { at: [100, 37], rx: 80, ry: 29, bows: 27, tone: "deep", sway: 0.5 },
  { at: [156, 44], rx: 31, ry: 20, bows: 15, tone: "dark", sway: 1.1 },
  { at: [45, 45], rx: 32, ry: 20, bows: 15, tone: "dark", sway: 1.1 },
  { at: [101, 48], rx: 43, ry: 18, bows: 17, tone: "dark", sway: 0.8 },
  { at: [128, 28], rx: 40, ry: 20, bows: 17, tone: "middle", sway: 0.9 },
  { at: [70, 27], rx: 44, ry: 21, bows: 18, tone: "middle", sway: 0.9 },
];
const LINES: Record<keyof typeof LEAF, string> = { deep: LEAF.deep, dark: "#1F6B3A", middle: "#2A7E44", light: LEAF.dark };
const CROWN = BUSHES.map(({ at, rx, ry, bows, tone }, i) => ({ d: bunchPath(at, rx, ry, bows, i * 31 + 5), fill: LEAF[tone], line: LINES[tone] }));
/** Leaves inside the bunches, tone on tone. */
const INNER = BUSHES.flatMap(({ at: [x, y], rx, ry, tone }, b) => (b === 0 ? [] : range(9).map((i) => {
  const a = i * 2.4 + b;
  const k = 0.24 + 0.5 * Math.sqrt((i + 0.5) / 9);
  return { b, d: chestnutLeaf([x + cos(a) * rx * k, y + sin(a) * ry * k + 3], (chance(i + b * 9) - 0.5) * 120, 8.6), fill: tone === "dark" ? (i % 3 ? "#3B9A50" : "#277A40") : i % 3 ? LEAF.light : "#3B9A50" };
})));
/** Candles of flowers on the outer side of the crown: [x, y, size, bunch]. */
const CANDLES: [number, number, number, number][] = [[42, 29, 1, 5], [66, 21, 1.1, 5], [92, 28, 1, 5], [120, 19, 1.1, 4], [146, 28, 1, 4], [30, 47, 0.9, 2], [60, 47, 0.9, 2], [102, 50, 0.9, 3], [140, 48, 0.9, 1], [170, 43, 0.9, 1]];
const dot = (x: number, y: number, r: number) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
/** Single flowers of a candle, smaller towards its tip. */
const FLORETS = [[-3.9, 0.4, 1.9], [-1.3, 1, 1.9], [1.4, 1, 1.9], [3.9, 0.3, 1.9], [-3, -2.8, 1.8], [0, -2.4, 1.8], [3, -2.9, 1.8], [-2.1, -5.7, 1.6], [0.6, -5.5, 1.6], [2.5, -6, 1.5], [-1.2, -8.4, 1.4], [1.2, -8.8, 1.4], [0, -11.2, 1.2], [0, -13.2, 0.9]];
const Candle = ({ x, y, size, t }: { x: number; y: number; size: number; t: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${(3.4 * wind(t - x * 0.2)).toFixed(2)}) scale(${size})`}>
    <path d={FLORETS.map(([u, v, r]) => dot(u, v, r + 1)).join(" ")} fill={INK} /><path d={FLORETS.map(([u, v, r]) => dot(u, v, r)).join(" ")} fill="#E6D3C4" />
    {FLORETS.map(([u, v, r], i) => <g key={i}><circle cx={u - 0.2} cy={v - 0.25} r={r * 0.78} fill={PAPER} />{i % 2 === 0 && <circle cx={u} cy={v} r="0.55" fill={i % 4 ? "#E8607A" : "#F2B33A"} />}</g>)}
  </g>
);
/** Leaves that hang from the lower side of the crown and move the most: [x, y, turn, size]. */
const HANGING: [number, number, number, number][] = [[24, 59, 200, 11], [40, 67, 172, 12.5], [58, 65, 190, 11], [76, 65, 166, 12], [123, 66, 192, 12], [140, 64, 170, 11.5], [157, 66, 186, 12.5], [175, 58, 158, 11]];
const shiftOf = (b: number, t: number): Spot => { const w = wind(t - BUSHES[b].at[0] * 0.12); return [w * BUSHES[b].sway, w * BUSHES[b].sway * 0.3]; };
const moved = ([x, y]: Spot) => `translate(${x.toFixed(2)} ${y.toFixed(2)})`;
const Foliage = ({ t }: { t: number }) => {
  const bunches: Bunch[] = CROWN.map((bunch, b) => ({ ...bunch, shift: shiftOf(b, t) }));
  return (
    <>
      <Crown bunches={bunches} />
      {INNER.map(({ b, d, fill }, i) => <path key={i} d={d} fill={fill} transform={moved(shiftOf(b, t))} />)}
      {CANDLES.map(([x, y, size, b]) => <g key={x} transform={moved(shiftOf(b, t))}><Candle x={x} y={y} size={size} t={t} /></g>)}
      {HANGING.map(([x, y, turn, size], i) => {
        const d = chestnutLeaf([0, 0], turn, size);
        return (
          <g key={x} transform={`translate(${(x + wind(t - x * 0.12)).toFixed(2)} ${y}) rotate(${(7 * wind(t - x * 0.2)).toFixed(2)})`}>
            <path d={d} fill={INK} {...edge(2.6)} /><path d={d} fill={i % 2 ? LEAF.middle : LEAF.light} />
            {[-42, 0, 42].map((a) => { const w = ((a + turn) * PI) / 180; const k = size * (a ? 0.6 : 0.72); return <path key={a} d={`M0 0 L${(sin(w) * k).toFixed(2)} ${(-cos(w) * k).toFixed(2)}`} {...line(0.7, LEAF.dark)} />; })}
          </g>
        );
      })}
    </>
  );
};
/* petals sail down to the gravel, one behind the other */
const PETALS = range(6).map((i) => ({ x: 20 + i * 27 + 9 * chance(i + 9), low: 158 + 16 * chance(i + 19), start: i * 71 }));
const FALL = 426;
const Petals = ({ t }: { t: number }) => (
  <>
    {PETALS.map(({ x, low, start }, i) => {
      const p = ((t + start) % FALL) / 260;
      if (p >= 1) return null;
      const size = soften(p, 0, 0.06) * soften(p, 1, 0.94);
      return <g key={i} transform={`translate(${(x + 7 * sin(p * 11 + i) + 5 * p).toFixed(2)} ${(70 + (low - 70) * p).toFixed(2)}) rotate(${(60 * sin(p * 13 + i)).toFixed(1)}) scale(${size.toFixed(3)})`}><path d="M-2.2 0 C-1.6 -2 1.6 -2 2.2 0 C1.4 1.7 -1.4 1.7 -2.2 0 Z" fill={PAPER} stroke="#B98A94" strokeWidth="0.7" /></g>;
    })}
  </>
);

/* ---------------------------------------------------------------- lights */
const CABLE: { from: Spot; till: Spot; sag: number; n: number }[] = [{ from: [18, 57], till: [100, 68], sag: 23, n: 7 }, { from: [100, 68], till: [182, 57], sag: 30, n: 7 }];
const cableAt = ({ from, till, sag }: (typeof CABLE)[number], p: number, t: number): Spot => [from[0] + (till[0] - from[0]) * p + 1.4 * wind(t) * 4 * p * (1 - p), from[1] + (till[1] - from[1]) * p + sag * 4 * p * (1 - p) * 0.62];
const COUNT = 14;
/** Where the bulbs hang on their cable: on the left one there is a gap for the knob of the pretzel stand. */
const PLACES = [[0.07, 0.19, 0.31, 0.41, 0.61, 0.74, 0.88], [0.07, 0.21, 0.36, 0.5, 0.64, 0.79, 0.93]];
const Lights = ({ t }: { t: number }) => (
  <>
    {CABLE.map((cable, c) => (
      <g key={c}>
        <path d={trace(range(25).map((i) => cableAt(cable, i / 24, t)), true)} {...line(1.5)} />
        {range(cable.n).map((i) => {
          const [x, y] = cableAt(cable, PLACES[c][i], t);
          const on = bulbAt(t, c * 7 + i, COUNT);
          return (
            <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(3 * wind(t - i * 3)).toFixed(2)})`}>
              <circle cy="4.8" r="3" fill={tint("#F3EBD6", "#FFD65C", on)} {...edge(1.4)} /><path d="M-1.4 0.2 H1.4 V2.2 H-1.4 Z" fill="#3A4250" {...edge(0.9)} />
              <path d="M-1.4 4.2 C-1.2 3.4 -0.6 3 0 2.9" {...line(0.8, PAPER)} />
            </g>
          );
        })}
      </g>
    ))}
  </>
);

/** Warm light round the bulbs. It lies behind everything, so that black lines stay black. */
const Glow = ({ t }: { t: number }) => <>{CABLE.flatMap((cable, c) => range(cable.n).map((i) => { const [x, y] = cableAt(cable, PLACES[c][i], t); return <Own.circle key={`${c}${i}`} cx={x} cy={y + 4.6} r="13" fill="url(#bulb)" opacity={bulbAt(t, c * 7 + i, COUNT)} />; }))}</>;

/* ---------------------------------------------------------------- table and benches: planks on folding steel */
const Furniture = ({ y, z0, z1, thick, seams }: Bench) => {
  const low = y - thick;
  const top = flat(y);
  const board = cam.box([-HALF, low, z0], [HALF, y, z1]);
  const [a, b] = [z0 + 2.6, z1 - 2.6];
  return (
    <>

      {[-1, 1].map((side) => {
        const x = side * (HALF - 11);
        const inward = x - side * 15;
        return (
          <g key={side}>
            <Rod d={cam.path([[x, 0, a], [x, low, a]], true)} w={2} fill={STEEL} o={1.2} />
            <Rod d={cam.path([[x, low * 0.42, (a + b) / 2], [inward, low, (a + b) / 2]], true)} w={1.4} fill={STEEL} o={1.1} />
            <Rod d={cam.path([[x, low * 0.42, a], [x, low * 0.42, b]], true)} w={1.6} fill={STEEL} o={1.1} />
            <Rod d={cam.path([[x, 0, b], [x, low, b]], true)} w={2.2} fill={STEEL} shine={STEEL_L} o={1.2} />
          </g>
        );
      })}
      <Solid outer={3.2} inner={1.1} sides={[{ d: board.left, fill: WOOD_DD }, { d: board.front, fill: WOOD_D }, { d: board.top, fill: WOOD }]} />
      <path d={top.rect(-HALF + 0.8, z0 + 0.8, HALF - 0.8, z0 + 2.4)} fill={WOOD_L} />
      {seams.map((z) => <path key={z} d={top.line([[-HALF + 1.6, z], [HALF - 1.6, z]])} {...line(0.9, WOOD_DD)} />)}
      {range(7).map((i) => { const z = z0 + 3 + ((i * 7.7) % (z1 - z0 - 6)); const x = -48 + i * 14.6; return <path key={i} d={top.line([[x, z], [x + 4, z + 0.5], [x + 9, z]])} {...line(0.7, WOOD_D)} />; })}
      {[-HALF + 11, HALF - 11].flatMap((x) => [z0 + 3, z1 - 3].map((z) => <path key={`${x}${z}`} d={top.disc(x, z, 0.9, 0.9, 16)} fill={WOOD_DD} />))}
    </>
  );
};

/* ---------------------------------------------------------------- what stands on the table */
const TOP = 41;
const board = flat(TOP);
/** Red and white cloth across the table; it hangs over the front edge. */
const [CX0, CX1, CZ1, CELL] = [-50, -26, 21.4, 4];
const Cloth = () => {
  const hang = upright(CZ1);
  const cells = (rows: number, at: (x: number, r: number) => string) => range(6).flatMap((i) => range(rows).filter((r) => (i + r) % 2 === 0).map((r) => at(CX0 + i * CELL, r))).join(" ");
  const drop = hang.draw(`M${CX0} ${TOP} V${TOP - 8.4} ${range(6).map((i) => `Q${CX0 + (i + 0.5) * CELL} ${TOP - 9.6} ${CX0 + (i + 1) * CELL} ${TOP - 8.4}`).join(" ")} V${TOP} Z`);
  return (
    <>
      <path d={`${board.rect(CX0, -9.4, CX1, CZ1)} ${drop}`} fill={INK} {...edge(2.4)} />
      <path d={board.rect(CX0, -9.4, CX1, CZ1)} fill={PAPER} /><path d={drop} fill="#E8E4E4" />
      <path d={cells(8, (x, r) => board.rect(x, -9.4 + r * 3.85, x + CELL, -9.4 + (r + 1) * 3.85))} fill="#E5393F" />
      <path d={cells(2, (x, r) => hang.rect(x, TOP - 0.3 - r * 4, x + CELL, TOP - (r + 1) * 4))} fill="#BC2228" />
    </>
  );
};
/** A pretzel that hangs by its upper bows; its thick belly is split and shows the pale crumb. About 28 wide. */
const CRUST = "#B9692A";
const ROPE = "M0 2.6 C-3.6 -0.6 -5 -3.6 -9 -3.8 C-15 -4 -16.4 3.6 -13 9 C-10 14.4 -5 16.8 0 16.8 C5 16.8 10 14.4 13 9 C16.4 3.6 15 -4 9 -3.8 C5 -3.6 3.6 -0.6 0 2.6";
const BELLY = "M-11.4 11.4 C-8 16.2 -4 17.2 0 17.2 C4 17.2 8 16.2 11.4 11.4";
const ARMS = ["M-1.4 1.4 C2 4.6 5.4 8.4 7.4 13.4", "M1.4 1.4 C-2 4.6 -5.4 8.4 -7.4 13.4"];
const Pretzel = () => (
  <>
    <path d={ROPE} {...line(7)} /><path d={BELLY} {...line(9)} />
    {ARMS.map((d) => <path key={d} d={d} {...line(6.2)} />)}
    <path d={ROPE} {...line(4.4, CRUST)} /><path d={BELLY} {...line(6.4, CRUST)} />
    <path d="M-8.4 16.3 C-5.6 18 -3 18.6 0 18.6 C3 18.6 5.6 18 8.4 16.3 C5.6 16 3 16.4 0 16.4 C-3 16.4 -5.6 16 -8.4 16.3 Z" fill="#F7DDAF" />
    {ARMS.map((d, i) => <g key={d}><path d={d} {...line(5.4)} strokeLinecap="butt" strokeDasharray="8.4 20" strokeDashoffset="-1.6" /><path d={d} {...line(3.6, CRUST)} /><path d={d} {...line(0.9, "#E0A05A")} transform={`translate(${i ? -0.9 : -0.7} -0.7)`} /></g>)}
    <path d="M-13.4 -0.4 C-13 -3 -11 -4.6 -8.6 -4.6 M4.8 -3.2 C6 -4.4 7.4 -4.9 9 -4.7" {...line(1, "#E8AE6C")} />
    {[[-12.8, 5.4], [-9.6, 11.4], [-10.4, -2.6], [-3.4, 14.6], [3, 14.8], [9.4, 11.2], [12.6, 4.6], [10.6, -2.8], [12.9, 0.4]].map(([x, y]) => <rect key={x} x={x - 0.6} y={y - 0.5} width="1.3" height="1.1" rx="0.3" fill={PAPER} />)}
  </>
);
const STAND: Vec3 = [-38, TOP, 5];
const Stand = ({ t }: { t: number }) => {
  const [x, y, z] = STAND;
  const foot = cam.turned([[0, 8.4], [1.8, 8.4]], x, z, y);
  const peg = cam.at([x, y + 31, z]);
  const [kx, ky] = cam.at([x, y + 36.6, z]);
  return (
    <>
      <path d={board.disc(x + 2.6, z + 1.4, 10, 6, 36)} fill={INK} opacity="0.18" />
      <Body d={foot.outline} fill={WOOD_D} w={2.6} /><path d={foot.ring(1.8, 0.96)} fill={WOOD_L} />
      <Rod d={cam.path([[x, y + 2, z], [x, y + 36, z]], true)} w={2.6} fill={WOOD_D} shine={WOOD_L} o={1.2} />
      <Rod d={cam.path([[x - 10, y + 32, z], [x + 10, y + 32, z]], true)} w={2.2} fill={WOOD_D} shine={WOOD_L} o={1.1} />
      <circle cx={kx} cy={ky} r="2.3" fill={RED} {...edge(1.4)} />
      <g transform={`translate(${peg[0].toFixed(2)} ${(peg[1] + 2.6).toFixed(2)}) rotate(${pretzelSwing(t).toFixed(2)})`}><Pretzel /></g>
    </>
  );
};

const [BARREL_X, STEP_H, TAP_X, MAT_X, ROW] = [36, 13, 15.4, -7, 6];
const GLASS: Profile = [[0, 6.6], [1.2, 7], [18, 6.6], [19.4, 6.9]];
const Mug = ({ t }: { t: number }) => {
  const x = TAP_X + (MAT_X - TAP_X) * slideAt(t);
  const mug = cam.turned(GLASS, x, ROW, TOP + 0.5);
  const [beer, foam] = [beerAt(t), foamAt(t)];
  const level = 1.6 + 13.6 * beer;
  const head = Math.min(19.2, level + 4.4 * foam);
  const [a, b] = [mug.spot(15.6, 180), mug.spot(4.4, 180)];
  const ear = `M${a[0]} ${a[1]} C${a[0] - 8.4} ${a[1] - 0.8} ${b[0] - 8} ${b[1] + 0.6} ${b[0]} ${b[1]}`;
  const { head: down, tail } = streamAt(t);
  const nose = cam.at([TAP_X, TOP + 21.4, ROW]);
  const goal = mug.spot(Math.max(1.6, head - 0.6), 90, 0);
  const onWay = (p: number) => `${(nose[0] + (goal[0] - nose[0]) * p).toFixed(2)} ${(nose[1] + (goal[1] - nose[1]) * p).toFixed(2)}`;
  const stream = `M${onWay(tail)} L${onWay(down)}`;
  const cap = soften(foam, 0.7, 1);
  const [rx, ry] = mug.spot(19.4, 90, 0);
  const wide = 6.9 * cam.scaleAt([x, TOP, ROW]);
  const crest = `M${rx - wide * 0.96} ${ry + 0.8} C${rx - wide * 1.1} ${ry - 4 * cap} ${rx - wide * 0.55} ${ry - 5.4 * cap} ${rx - wide * 0.38} ${ry - 3.8 * cap} C${rx - wide * 0.2} ${ry - 7 * cap} ${rx + wide * 0.4} ${ry - 6.6 * cap} ${rx + wide * 0.44} ${ry - 3.6 * cap} C${rx + wide * 0.8} ${ry - 5 * cap} ${rx + wide * 1.12} ${ry - 2.4 * cap} ${rx + wide * 0.96} ${ry + 0.8} C${rx + wide * 0.6} ${ry + 3} ${rx - wide * 0.6} ${ry + 3} ${rx - wide * 0.96} ${ry + 0.8} Z`;
  const crestShade = `M${rx + wide * 0.44} ${ry - 3.4 * cap} C${rx + wide * 0.8} ${ry - 4.6 * cap} ${rx + wide} ${ry - 2 * cap} ${rx + wide * 0.9} ${ry + 0.7} C${rx + wide * 0.5} ${ry + 2.5} ${rx} ${ry + 2.6} ${rx - wide * 0.2} ${ry + 2.2} C${rx + wide * 0.4} ${ry + 1.4} ${rx + wide * 0.6} ${ry - 1} ${rx + wide * 0.44} ${ry - 3.4 * cap} Z`;
  return (
    <>
      <path d={board.disc(x + 3, ROW + 1.6, 9.4, 5.4, 36)} fill={INK} opacity="0.2" />
      <path d={ear} {...line(5.6)} /><path d={ear} {...line(3, "#C6DEF0")} /><path d={ear} {...line(0.9, PAPER)} transform="translate(-0.7 -0.7)" />
      <Body d={mug.outline} fill="#D6E8F6" w={3.4} />
      <path d={mug.ring(19.4, 0.9)} fill="#BCD6EA" stroke={INK} strokeWidth="0.9" />
      {down > 0.01 && tail < 0.99 && <><path d={stream} {...line(2.6, "#C9780F")} /><path d={stream} {...line(1.5, "#FFC145")} /></>}
      {beer > 0.002 && (
        <>
          <path d={mug.skin(0, 180, 1.4, level)} fill="#F5AE27" /><path d={mug.skin(0, 40, 1.4, level)} fill="#D98912" />
          <path d={mug.skin(0, 180, level - 0.2, head)} fill="#FFF8E8" /><path d={mug.skin(0, 40, level - 0.2, head)} fill="#E9DCC0" />
          <path d={mug.ring(head, 0.9)} fill={PAPER} stroke="#D9C9A6" strokeWidth="0.7" />
        </>
      )}
      {/* pressed eyes of the glass, in two rows */}
      {[5.6, 11.6].flatMap((h, row) => [38, 68, 98, 128].map((angle) => {
        const covered = soften(level, h - 2.4, h + 2.4);
        const eye = trace(range(20).map((i): Spot => { const w = (i / 20) * PI * 2; return mug.spot(h + sin(w) * 2.3, angle + cos(w) * 11.5, 0.97); }));
        return <path key={`${row}${angle}`} d={eye} fill={tint("#E9F4FC", "#FFC650", covered)} stroke={tint("#93B6D0", "#D98A12", covered)} strokeWidth="0.8" />;
      }))}
      {beer > 0.5 && range(6).map((i) => { const p = (t / 74 + i * 0.37) % 1; const h = 2.4 + (level - 3.4) * p; const [u, v] = mug.spot(h, 40 + ((i * 47) % 100), 0.8); const r = 0.75 * soften(p, 0, 0.15) * soften(p, 1, 0.9) * soften(beer, 0.5, 0.8); return r > 0.02 && <circle key={i} cx={u} cy={v} r={r} fill="#FFE7A6" />; })}
      <path d={mug.down(148, 2.6, 17, 0.9)} {...line(1.3, PAPER)} opacity="0.9" />
      <path d={mug.hoop(18.4)} {...line(0.8, "#8FAFC8")} />
      {/* foam that stands over the rim */}
      {cap > 0.01 && <><path d={crest} fill={INK} {...edge(2.4 * cap)} /><path d={crest} fill={PAPER} /><path d={crestShade} fill="#EADFC8" /></>}
    </>
  );
};
const BRASS = { middle: "#E8B23A", dark: "#A97413", light: "#FFE59A" };
const Barrel = ({ t }: { t: number }) => {
  const stand = cam.box([BARREL_X - 12, TOP, ROW - 9], [BARREL_X + 12, TOP + STEP_H, ROW + 9]);
  const barrel = cam.turned(range(13).map((i) => [i * 2, 9.6 + 2.2 * sin((i / 12) * PI)] as [number, number]), BARREL_X, ROW, TOP + STEP_H);
  const lid = cam.turned([[0, 8.4], [0.6, 8.4]], BARREL_X, ROW, TOP + STEP_H + 23.2);
  const front = upright(ROW + 9);
  const [px, py] = barrel.spot(5, 180);
  const [nx, ny] = cam.at([TAP_X, TOP + 21.4, ROW]);
  const turn = 0.24 + 0.76 * (1 - handleAt(t));
  return (
    <>
      <path d={board.rect(BARREL_X - 9, ROW - 6, BARREL_X + 17, ROW + 12)} fill={INK} opacity="0.18" />
      <Solid outer={3} inner={1.1} sides={[{ d: stand.left, fill: WOOD_DD }, { d: stand.front, fill: WOOD_D }, { d: stand.top, fill: WOOD_L }]} />
      {[4.4, 8.8].map((h) => <path key={h} d={front.line([[BARREL_X - 10.6, TOP + h], [BARREL_X + 10.6, TOP + h]])} {...line(0.9, WOOD_DD)} />)}
      <path d={flat(TOP + STEP_H).disc(BARREL_X + 1, ROW + 0.6, 10.8, 8, 36)} fill={INK} opacity="0.25" />
      {/* tap of brass: pipe, body, nose, a handle that turns; the pipe goes into the barrel behind its edge */}
      <path d={`M${px + 4} ${py} H${nx} V${ny - 0.6}`} {...line(5.2)} strokeLinecap="butt" />
      <path d={`M${px + 4} ${py} H${nx} V${ny - 1.2}`} {...line(3, BRASS.middle)} strokeLinecap="butt" />
      <path d={`M${px - 2} ${py - 0.8} H${nx + 0.6}`} {...line(0.9, BRASS.light)} />
      <path d={`M${nx - 2.4} ${ny - 0.6} H${nx + 2.4}`} {...line(2.6)} /><path d={`M${nx - 2} ${ny - 0.6} H${nx + 2}`} {...line(1.1, BRASS.dark)} />
      <path d={`M${nx} ${py - 1.6} V${py - 5.6}`} {...line(3.4)} /><path d={`M${nx} ${py - 1.4} V${py - 5.6}`} {...line(1.5, BRASS.dark)} />
      <path d={`M${nx - 4 * turn} ${py - 6.4} H${nx + 3.4 * turn}`} {...line(4.2)} /><path d={`M${nx - 4 * turn} ${py - 6.4} H${nx + 3.4 * turn}`} {...line(2.2, BRASS.middle)} /><path d={`M${nx - 3.6 * turn} ${py - 7} H${nx + 1.4 * turn}`} {...line(0.8, BRASS.light)} />
      <Body d={barrel.outline} fill="#C98645" w={3.4} /><path d={barrel.skin(-8, 46)} fill="#9C5F28" /><path d={barrel.skin(134, 154, 1, 23)} fill="#E8AE6C" />
      {[62, 84, 106, 128].map((a) => <path key={a} d={barrel.down(a, 0.8, 23.4, 0.99)} {...line(0.9, "#8A4F1E")} />)}
      {[3.4, 20.4].map((h) => <g key={h}><path d={barrel.skin(-10, 190, h - 1.5, h + 1.5)} fill="#8D97A7" />{[-1.5, 1.5].map((e) => <path key={e} d={barrel.hoop(h + e, 3, 177)} {...line(1.1)} />)}<path d={barrel.hoop(h + 0.4, 112, 160)} {...line(0.9, "#DCE3EC")} /></g>)}
      <path d={barrel.ring(24, 0.94)} fill="#8A4F1E" {...edge(1)} /><path d={lid.ring(0.6)} fill="#E3A765" /><path d={lid.ring(0.6, 0.7)} {...line(0.7, "#B87637")} />

    </>
  );
};
/** Mat of cardboard with a green ring, no name of a brewery. */
const Mat = () => (
  <>
    <path d={board.disc(MAT_X, ROW, 11, 11, 44)} fill="#C9B48E" {...edge(1.5)} /><path d={flat(TOP + 0.6).disc(MAT_X, ROW, 10.6, 10.6, 44)} fill="#FFF6E2" /><path d={flat(TOP + 0.6).disc(MAT_X, ROW, 9.2, 9.2, 44)} {...line(0.8, "#2F8A48")} />
  </>
);

export const BeergardenObject: Draw = ({ t }) => (
  <g opacity={ease(t, 0, 4)} transform="translate(4.6 5.6) scale(0.94)">
    <Own.radialGradient id="bulb"><stop offset="0" stopColor="#FFE08A" stopOpacity="0.85" /><stop offset="0.5" stopColor="#FFDB7A" stopOpacity="0.3" /><stop offset="1" stopColor="#FFDB7A" stopOpacity="0" /></Own.radialGradient>
    <Glow t={t} />
    <Gravel t={t} />
    <Trunk />
    <Furniture {...SEATS[0]} />
    <Lights t={t} />
    <Foliage t={t} />
    <Furniture {...TABLE} />
    <Cloth />
    <Mat />
    <Stand t={t} />
    <Barrel t={t} />
    <Mug t={t} />
    <Furniture {...SEATS[1]} />
    <Petals t={t} />
  </g>
);
