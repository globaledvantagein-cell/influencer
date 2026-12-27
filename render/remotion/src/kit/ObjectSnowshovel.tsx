import { useId } from "react";
import { Rod, Solid, edge, line } from "./homeDrawing";
import { chance } from "./homeGarden";
import { type Spot, hull, look, softened, trace } from "./homeSpace";
import { BLUE, BLUE_D, BLUE_L, type Draw, INK, PAPER, RED, RED_D, YELLOW, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { HALF_LANE, HEAP, LANES, bucketAt, bucketTilt, clearedTill, flakeFall, grainFall, gritLevel, hasLoad, heapSize, loadAt, loadFall, shovelTurn, tipAt } from "./snowshovelMotion";
import { soften, tint } from "./softSteps";

/**
 * Winter morning in front of a house: snow on the pavement, a blue snow shovel that clears a path in two lanes, a heap, a bucket of grit,
 * a window with an arch of candles, a door with a step, icicles at the eaves. The movement is in snowshovelMotion.ts.
 */
const cam = look({ yaw: -14, pitch: 35, distance: 800, zoom: 1.03, target: [0, 30, 0], place: [100, 122] });
const { sin, cos, PI, abs, max, min } = Math;
const rad = (a: number) => (a * PI) / 180;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const SNOW = { top: "#F6FAFF", side: "#C9DAF1", deep: "#A6BEE2" };
const STONE = { top: "#A9B1BE", side: "#7C8595", line: "#8993A3" };
const WOOD = { middle: "#C78D52", dark: "#8E5C2C", light: "#EBC189" };
const [LEFT, RIGHT, WALL, NEAR] = [-74, 74, -42, 42];
const ground = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);
const front = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);

/* ---------------------------------------------------------------- the house */
const facade = front(WALL);
const HIGH = 82;
const Candles = ({ t }: { t: number }) => (
  <>
    {/* an arch of candles, as it stands in many windows in winter; its light lies behind it */}
    {range(7).map((i) => { const a = rad(14 + (i * 152) / 6); const [x, y] = facade.on(27 + cos(a) * 12.4, 38.6 + sin(a) * 12.4); return <circle key={i} cx={x} cy={y - 5.6} r={3.6 + 0.3 * sin(t / (6 + (i % 3)) + i * 2)} fill="#FFF3B8" />; })}
    <path d={facade.draw("M13 38.4 H41")} {...line(3)} />
    <path d={facade.draw("M13 38.4 H41")} {...line(1.4, WOOD.middle)} />
    <path d={facade.arc(27, 38.6, 12.4, 6, 174)} {...line(2.8)} />
    <path d={facade.arc(27, 38.6, 12.4, 6, 174)} {...line(1.3, WOOD.middle)} />
    {range(7).map((i) => {
      const a = rad(14 + (i * 152) / 6);
      const [x, y] = facade.on(27 + cos(a) * 12.4, 38.6 + sin(a) * 12.4);
      const glow = 0.92 + 0.08 * sin(t / (6 + (i % 3)) + i * 2);
      return (
        <g key={i}>
          <path d={`M${x} ${y - 0.6} V${y - 3.4}`} {...line(2.6)} />
          <path d={`M${x} ${y - 0.6} V${y - 3.4}`} {...line(1.3, PAPER)} />
          <path d={`M${x} ${y - 4} C${x - 1.5} ${y - 5} ${x - 0.8} ${y - 6.6} ${x} ${y - 7.8 * glow} C${x + 0.8} ${y - 6.6} ${x + 1.5} ${y - 5} ${x} ${y - 4} Z`} fill="#FF9A2E" />
        </g>
      );
    })}
  </>
);
/** A cap of snow on something: soft and uneven above, flat below. */
const cap = (x0: number, x1: number, y: number, high: number, sheet = facade, seed = 0) => {
  const n = max(4, Math.round((x1 - x0) / 9));
  const top = range(n + 1).map((i): Spot => [x0 + ((x1 - x0) * i) / n, y + high * (i === 0 || i === n ? 0.5 : 0.8 + 0.4 * chance(i + seed))]);
  return sheet.line([[x0, y], ...softened([[x0 - 0.8, y + high * 0.2], ...top, [x1 + 0.8, y + high * 0.2]], 3), [x1, y]], false);
};
/** Snow on the eaves: a thick layer whose lower edge hangs over in soft waves. */
const ROOF_X = range(61).map((i) => LEFT - 4 + ((RIGHT - LEFT + 8) * i) / 60);
const ROOF_TOP = HIGH + 12;
const ROOF_FRONT = ROOF_X.map((x): Vec3 => [x, ROOF_TOP + 0.6 * sin(x / 11), WALL + 10]);
const ROOF_FOOT = [...ROOF_X].reverse().map((x): Vec3 => [x, HIGH + 5 + 0.9 * sin(x / 5.2) + 0.4 * sin(x / 2.9 + 1), WALL + 10.4]);
const ROOF_BACK = [...ROOF_X].reverse().map((x): Vec3 => [x, ROOF_TOP + 0.6 * sin(x / 11), WALL - 7]);
const ROOF_END: Vec3[] = [ROOF_BACK[60], ROOF_FRONT[0], ROOF_FOOT[60], [LEFT - 4, HIGH + 4, WALL - 7]];
/** Chimney on the roof with a cap of snow; its smoke is soft at both ends. */
const [CHX, CHZ] = [-44, WALL - 2];
const Chimney = ({ t, id }: { t: number; id: string }) => {
  const stack = cam.box([CHX - 6, ROOF_TOP - 2, CHZ - 4], [CHX + 6, ROOF_TOP + 11, CHZ + 4]);
  const cover = cam.box([CHX - 7, ROOF_TOP + 11, CHZ - 5], [CHX + 7, ROOF_TOP + 14, CHZ + 5]);
  const face = front(CHZ + 4);
  const [x, y] = cam.at([CHX, ROOF_TOP + 14, CHZ]);
  const middle = (s: number) => x + 5 * s + sin(s * 5 - t / 15) * (0.4 + 3.4 * s);
  const wide = (s: number) => 1 + 3.6 * sin(PI * s ** 0.8);
  const steps = range(25).map((i) => i / 24);
  const high = 21;
  return (
    <>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y - high}>
        <stop offset="0" stopColor="#A9B6C8" stopOpacity="0.1" />
        <stop offset="0.3" stopColor="#A9B6C8" stopOpacity="0.6" />
        <stop offset="1" stopColor="#A9B6C8" stopOpacity="0" />
      </linearGradient>
      <path d={trace([...steps.map((s): Spot => [middle(s) - wide(s), y - s * high]), ...steps.map((s): Spot => [middle(s) + wide(s), y - s * high]).reverse()])} fill={`url(#${id})`} />
      <Solid outer={3.4} inner={1} sides={[{ d: stack.left, fill: "#D98468" }, { d: stack.front, fill: "#B95D43" }]} />
      {[2, 6].map((h) => <path key={h} d={face.line([[CHX - 5.4, ROOF_TOP + h], [CHX + 5.4, ROOF_TOP + h]])} {...line(0.8, "#8B3F2C")} />)}
      {[[-1, 2, 6], [3, 6, 10], [-3.6, 6, 10]].map(([u, a, b]) => <path key={u} d={face.line([[CHX + u, ROOF_TOP + a], [CHX + u, ROOF_TOP + b]])} {...line(0.8, "#8B3F2C")} />)}
      <Solid outer={3} inner={1} sides={[{ d: cover.left, fill: "#DCE8F8" }, { d: cover.front, fill: SNOW.side }, { d: cover.top, fill: SNOW.top }]} />
    </>
  );
};
const House = ({ t }: { t: number }) => {
  const wall = cam.box([LEFT, 0, WALL - 5], [RIGHT, HIGH, WALL]);
  const eave = cam.box([LEFT - 3, HIGH, WALL - 6], [RIGHT + 3, HIGH + 5, WALL + 9]);
  const sill = cam.box([5, 30, WALL], [49, 32.4, WALL + 5]);
  const [lx, ly] = cam.at([-12, 56, WALL]);
  return (
    <>
      <Solid outer={5} inner={1.4} sides={[{ d: wall.left, fill: "#F2C98A" }, { d: wall.front, fill: "#E7B36C" }]} />
      <path d={facade.rect(LEFT + 0.8, 0, RIGHT - 0.8, 11)} fill="#9AA3B2" {...edge(1.2)} />
      {[[-66, 24, 7], [-70, 60, 6], [58, 22, 8], [62, 62, 7], [-14, 72, 9], [56, 44, 6]].map(([x, y, long]) => <path key={`${x}${y}`} d={facade.line([[x, y], [x + long, y]])} {...line(1, "#D49C50")} />)}
      <path d={facade.rect(LEFT + 0.8, HIGH - 5, RIGHT - 0.8, HIGH - 0.6)} fill={INK} opacity="0.16" />
      {/* door with a glass pane, handle and letter slot */}
      <path d={facade.rect(-56, 4, -26, 63)} fill={PAPER} {...edge(2)} />
      <path d={facade.rect(-52.6, 4, -29.4, 59.6)} fill="#2C7A57" {...edge(1.3)} />
      <path d={facade.round(-48, 35, -34, 55, 1.4)} fill="#FFE39A" {...edge(1.3)} />
      <path d={facade.line([[-41, 35], [-41, 55]])} {...line(1.2)} />
      <path d={facade.round(-48, 9, -34, 29, 1)} fill="#236547" {...edge(1)} />
      <path d={facade.rect(-52, 4.4, -50.6, 59)} fill="#4FA57F" />
      <path d={facade.line([[-32.4, 31], [-32.4, 36]])} {...line(2.6)} />
      <path d={facade.line([[-32.4, 31], [-32.4, 36]])} {...line(1.1, YELLOW)} />
      {/* window with curtains and the arch */}
      <path d={facade.rect(6, 33, 48, 69)} fill={PAPER} {...edge(2)} />
      <path d={facade.rect(9.4, 36, 44.6, 66)} fill="#FFDB85" {...edge(1.3)} />
      <path d={facade.draw("M10 65.4 H20 C19 56 14 50 10 48 Z")} fill="#F7F0E2" stroke="#D9C9A8" strokeWidth="0.8" />
      <path d={facade.draw("M44 65.4 H34 C35 56 40 50 44 48 Z")} fill="#F7F0E2" stroke="#D9C9A8" strokeWidth="0.8" />
      <Candles t={t} />
      <path d={facade.line([[27, 36], [27, 66]])} {...line(3)} />
      <path d={facade.line([[27, 36], [27, 66]])} {...line(1.4, PAPER)} />
      <Solid outer={2.4} inner={0.9} sides={[{ d: sill.left, fill: "#D5DBE5" }, { d: sill.front, fill: "#B9C2CF" }, { d: sill.top, fill: PAPER }]} />
      <path d={cap(5.4, 48.6, 32.2, 3.8, front(WALL + 4), 5)} fill={SNOW.top} {...edge(1)} />
      {/* lamp beside the door */}
      <circle cx={lx} cy={ly + 2} r="11" fill="#FFF0B0" opacity="0.42" />
      <path d={facade.round(-22, 59, -19, 71, 1)} fill="#4A5363" {...edge(1.1)} />
      <path d={facade.line([[-20.4, 68], [-11.8, 68]])} {...line(2.6)} />
      <path d={facade.draw("M-20.4 61.6 Q-15.4 62.4 -14.6 67.4")} {...line(1.2)} />
      <path d={facade.line([[-20.4, 68], [-11.8, 68]])} {...line(1, "#7B8798")} />
      <path d={`M${lx} ${ly - 7} V${facade.on(-12, 68)[1]}`} {...line(1.1)} />
      <path d={`M${lx - 4} ${ly - 4} H${lx + 4} L${lx + 2.8} ${ly + 5} H${lx - 2.8} Z`} fill="#FFE07A" {...edge(1.1)} />
      <path d={`M${lx} ${ly - 4} V${ly + 5}`} {...line(0.7)} />
      <path d={`M${lx - 5} ${ly - 4} L${lx} ${ly - 7.6} L${lx + 5} ${ly - 4} Z`} fill="#4A5363" {...edge(1.1)} />
      <path d={`M${lx - 2} ${ly + 6} H${lx + 2}`} {...line(1.6)} />
      {/* eaves with icicles and a thick cap of snow */}
      {range(11).map((i) => { const x = LEFT + 5 + i * 13.8 + 4 * chance(i); const long = 5 + 4 * chance(i + 20) + (i % 4 === 1 ? 5 : 0); const d = front(WALL + 8).draw(`M${x - 2.2} ${HIGH + 0.6} C${x - 1.4} ${HIGH - long * 0.4} ${x - 0.4} ${HIGH - long * 0.7} ${x} ${HIGH - long} C${x + 0.4} ${HIGH - long * 0.7} ${x + 1.4} ${HIGH - long * 0.4} ${x + 2.2} ${HIGH + 0.6} Z`); return <g key={i}><path d={d} fill={INK} {...edge(1.6)} /><path d={d} fill="#EAF4FF" /></g>; })}
      <Solid outer={4} inner={1.3} sides={[{ d: eave.left, fill: "#B44A3C" }, { d: eave.front, fill: "#96362B" }]} />
      <Solid outer={4} inner={1.1} sides={[{ d: cam.path(ROOF_END), fill: "#DCE8F8" }, { d: cam.path([...ROOF_FRONT, ...ROOF_FOOT]), fill: SNOW.side }, { d: cam.path([...ROOF_FRONT, ...ROOF_BACK]), fill: SNOW.top }]} />
    </>
  );
};

/* ---------------------------------------------------------------- pavement and snow */
const slab = cam.box([LEFT, -5, WALL], [RIGHT, 0, NEAR]);
const [PATH_BACK, PATH_NEAR] = [LANES[0] - HALF_LANE, LANES[1] + HALF_LANE];
const Pavement = () => (
  <>
    <Solid outer={5} inner={1.4} sides={[{ d: slab.left, fill: "#949DAC" }, { d: slab.front, fill: STONE.side }, { d: slab.top, fill: STONE.top }]} />
    {[-6, 5, 16, 27].map((z) => <path key={z} d={ground.line([[LEFT + 1, z], [RIGHT - 1, z]])} {...line(0.9, STONE.line)} />)}
    {range(4).flatMap((row) => range(9).map((i) => { const x = LEFT + 6 + i * 17 + (row % 2) * 8.5; return x < RIGHT - 1 && <path key={`${row}${i}`} d={ground.line([[x, -17 + row * 11], [x, -6 + row * 11]])} {...line(0.9, STONE.line)} />; }))}
    {[[-50, 9], [-22, 0], [8, 21], [36, 10], [-36, 22], [60, 2]].map(([x, z]) => <path key={x} d={ground.line([[x, z], [x + 5, z + 0.6]])} {...line(1.1, "#C2C9D4")} />)}
  </>
);
const DEPTH = 6; // of the snow
/** The snow never ends in a straight line: small waves along an edge. */
const wave = (x: number, seed: number) => 0.9 * sin(x / 6.1 + seed) + 0.5 * sin(x / 2.7 + seed * 2);
const steps = (a: number, b: number) => range(37).map((i) => a + ((b - a) * i) / 36);
type Edge = (x: number) => number;
/** A piece of the layer of snow between two edges, from x0 to x1: its top, its front and its left end. */
const Layer = ({ x0, x1, back, near, hasFront }: { x0: number; x1: number; back: Edge; near: Edge; hasFront: boolean }) => {
  if (x1 - x0 < 0.4) return null;
  const xs = steps(x0, x1);
  const top = [...xs.map((x): Vec3 => [x, DEPTH, back(x)]), ...[...xs].reverse().map((x): Vec3 => [x, DEPTH, near(x)])];
  const face = [...xs.map((x): Vec3 => [x, DEPTH, near(x)]), ...[...xs].reverse().map((x): Vec3 => [x, 0.2, near(x) + 0.5])];
  const end: Vec3[] = [[x0, DEPTH, back(x0)], [x0, DEPTH, near(x0)], [x0 - 0.6, 0.2, near(x0) + 0.4], [x0 - 0.6, 0.2, back(x0)]];
  return <Solid outer={2.6} inner={0.9} sides={[{ d: cam.path(end), fill: "#DCE8F8" }, hasFront && { d: cam.path(face), fill: SNOW.side }, { d: cam.path(top), fill: SNOW.top }]} />;
};
const BACK_EDGE: Edge = (x) => PATH_BACK + wave(x, 1);
const MIDDLE: Edge = (x) => (PATH_BACK + PATH_NEAR) / 2 + 0.6 * wave(x, 4);
const NEAR_EDGE: Edge = (x) => PATH_NEAR + wave(x, 7);
const Marks = ({ of }: { of: [number, number, number][] }) => <>{of.map(([x, z, long]) => <path key={`${x}${z}`} d={cam.sheet([0, DEPTH, 0], [1, 0, 0], [0, 0, 1]).draw(`M${x} ${z} C${x + long * 0.3} ${z - 1.4} ${x + long * 0.7} ${z - 1.4} ${x + long} ${z}`)} {...line(1.2, SNOW.side)} />)}</>;
/** Loose clods of snow, each a little different, about 4 units in radius. */
const CLODS = range(6).map((i) => {
  const spots = range(9).map((k): Spot => { const a = rad(k * 40 + 12 * chance(i * 9 + k)); const r = 3.5 + 1.1 * chance(i * 17 + k + 3); return [cos(a) * r, sin(a) * r * 0.88]; });
  const middle = (a: Spot, b: Spot) => `${((a[0] + b[0]) / 2).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)}`;
  return `M${middle(spots[8], spots[0])} ${spots.map((spot, k) => `Q${spot[0].toFixed(2)} ${spot[1].toFixed(2)} ${middle(spot, spots[(k + 1) % 9])}`).join(" ")} Z`;
});
/** A heap on the snow: only its upper edge has a line, its foot runs out into the snow around it. Size 1 is about 42 wide and 16 high. */
const RIDGE = "M-23 2 C-20 1.8 -18.6 -0.4 -17 -3 C-15.8 -5.4 -13.4 -5 -12 -7.8 C-10.2 -11.6 -7.6 -11 -5 -13 C-1.6 -15.2 2.6 -14.8 5 -12.6 C6.8 -11.4 9 -10.8 10.6 -8.4 C12 -6.2 14.4 -5.8 15.8 -3.4 C17.2 -0.8 19.6 1.8 23 2";
const LUMPS: [number, number, number][] = [[-14, 3.4, 2.8], [10, 3.8, 3.1], [16, 2, 2], [-5, -4.6, 2.3]];
const Heap = ({ at, size }: { at: Vec3; size: number }) => {
  const [x, y] = cam.at(at);
  const ink = min(1, 0.45 + 0.6 * size);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${size.toFixed(3)})`}>
      {/* the same edge a little higher, in ink: a line that is thick on top and runs out thin at both feet */}
      <path d={`${RIDGE} Z`} transform={`translate(0 ${(-0.2 * ink) / size}) matrix(1 0 0 ${(1 + (0.075 * soften(size, 0.5, 1)) / size).toFixed(4)} 0 ${((-0.2 * ink) / size).toFixed(3)})`} fill={INK} {...edge((1.6 * ink) / size)} />
      <path d={`${RIDGE} C15 5.4 -15 5.4 -23 2 Z`} fill={SNOW.top} />
      <path d="M5 -12.4 C6.8 -11 9 -10.4 10.4 -8.2 C11.8 -6 14.2 -5.4 15.4 -3.2 C16.8 -0.6 18.6 1.6 21 2.2 C14 4.2 6 4.4 -4 4 C2 2.6 8 0.4 7.4 -3.6 C7 -6.6 3.8 -8.4 5 -12.4 Z" fill={SNOW.side} />
      <path d="M-11.4 -3 C-10.4 -5 -8.6 -5.4 -7.4 -7.4 M-3.4 -10.4 C-2.4 -12 -1 -12.6 0.4 -12.4 M-8.6 1.4 C-6.6 0 -4 0 -2 0.8" {...line(1.2, SNOW.side)} />
      <path d={RIDGE} {...line((1.6 * ink) / size)} />
      {LUMPS.map(([u, v, full], i) => [u, v, full * (i < 2 ? 1 : soften(size, 0.5, 0.75))]).map(([u, v, r], i) => r > 0.02 && <g key={u} transform={`translate(${u} ${v}) scale(${r / 4})`}><path d={CLODS[i]} fill={SNOW.top} stroke="#7F9CC8" strokeWidth={(4 / r) * ((0.75 * ink * min(1, r)) / size)} strokeLinejoin="round" /><path d="M3.4 -1 C3.6 2 1 3.6 -2.4 3 C0.4 2 2.4 1 3.4 -1 Z" fill={SNOW.side} /></g>)}
    </g>
  );
};
/* ---------------------------------------------------------------- the shovel */
/** Side view of the blade, from its front edge backwards and up. */
const BLADE = softened([[0, 0], [-6, 0.2], [-12, 1.2], [-16.4, 5], [-18, 10], [-18.4, 15]], 2);
type Frame = (a: number, b: number, w: number) => Vec3;
const shovelFrame = (t: number): Frame => {
  const [[x, y, z], turn] = [tipAt(t), rad(shovelTurn(t))];
  const [c, s] = [cos(turn), sin(turn)];
  return (a, b, w) => [x + a * c - b * s, y + a * s + b * c, z + w];
};
const WIDE = 7.6;
const Shovel = ({ put }: { put: Frame }) => {
  const quads = BLADE.slice(1).map(([a, b], i) => {
    const [c, d] = BLADE[i];
    const corners = [put(c, d, -WIDE), put(c, d, WIDE), put(a, b, WIDE), put(a, b, -WIDE)];
    const [p, q, r] = corners.map(cam.at);
    const isInside = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) > 0;
    return { d: cam.path(corners), isInside, depth: cam.seen(put((a + c) / 2, (b + d) / 2, 0))[2], slope: i / BLADE.length };
  }).sort((a, b) => a.depth - b.depth);
  const rib = (w: number) => cam.path(BLADE.slice(2, -2).map(([a, b]) => put(a, b, w)), true);
  const shaft = cam.path([put(-13, 7, 0), put(-33, 53, 0)], true);
  const socket = cam.path([put(-13.6, 6.4, 0), put(-19.4, 21.6, 0)], true);
  const grip = cam.path([put(-34, 55, -5), put(-34, 55, 5)], true);
  const fork = cam.path([put(-34, 55, -5), put(-31.4, 49, 0), put(-34, 55, 5)], true);
  const outline = quads.map(({ d }) => d).join(" ");
  const handle = (
    <>
      <Rod d={shaft} w={2.6} fill={WOOD.middle} shine={WOOD.light} o={1.3} />
      <Rod d={fork} w={1.7} fill="#4A5363" o={1.2} />
      <Rod d={grip} w={2.8} fill={RED} shine="#FF9A9A" o={1.2} />
    </>
  );
  return (
    <>
      {handle}
      <path d={outline} fill={INK} {...edge(3.2)} />
      {quads.map(({ d, isInside, slope }) => <path key={d} d={d} fill={isInside ? (slope > 0.55 ? BLUE : BLUE_L) : BLUE_D} stroke={isInside ? (slope > 0.55 ? BLUE : BLUE_L) : BLUE_D} strokeWidth="0.4" />)}
      {[-4, 0, 4].map((w) => <path key={w} d={rib(w)} {...line(0.8, BLUE_D)} />)}
      <path d={cam.path([put(0, 0, -WIDE), put(0, 0, WIDE)], true)} {...line(1.3, "#DDE3EA")} />
      <Rod d={socket} w={3.2} fill={BLUE_D} o={1.1} />
    </>
  );
};
/** Clods on the blade (backwards, up, across, radius): they lie close together as one lump and fall one after another when the blade tips. */
const LOAD: [number, number, number, number][] = [[-11, 5.4, -3, 5.2], [-4.4, 3.4, -3.4, 3.4], [-8, 7.6, 0, 4.6], [-10.6, 4.4, 3, 4], [-4.6, 3.6, 2.4, 4.4], [-7.4, 3, 4, 2.6]];
/** Where each clod lands beside the middle of the heap, and how much later than the first one it starts: they fall side by side. */
const LANDING: [number, number][] = [[-13, 0.22], [12, 0.04], [0, 0.12], [-7, 0.16], [6, 0], [-2, 0.26]];
const Load = ({ t, put }: { t: number; put: Frame }) => {
  if (!hasLoad(t)) return null;
  const [size, fall] = [loadAt(t), loadFall(t)];
  const clods = LOAD.map(([a, b, w, r], i) => {
    const [beside, later] = LANDING[i];
    const way = soften(fall, later, later + 0.72);
    const from = put(a * (0.5 + 0.5 * size), b * size, w);
    const to: Vec3 = [HEAP[0] + beside, DEPTH + 9 - 0.42 * abs(beside), HEAP[2] + 5];
    const [x, y] = cam.at([from[0] + (to[0] - from[0]) * way ** 0.75, from[1] + (to[1] - from[1]) * way ** 1.7, from[2] + (to[2] - from[2]) * way]);
    const scale = (r / 4) * size * (1 - soften(way, 0.8, 1)) * 1.12;
    // its line turns from ink to the blue of the lumps when it becomes a part of the heap
    return { d: CLODS[i], scale, ink: tint("#141414", "#C9DAF1", soften(way, 0.74, 0.9)), place: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(way * 50 * (i % 2 ? 1 : -1)).toFixed(1)}) scale(${scale.toFixed(3)})` };
  }).filter(({ scale }) => scale > 0.02);
  // the near rim of the blade lies in front of the snow as long as the snow lies in the blade; clods that slide out pass in front of it
  const hold = 1 - soften(fall, 0, 0.1);
  const rim = cam.path(BLADE.map(([a, b]) => put(a, b, WIDE)), true);
  return (
    <>
      {clods.map(({ d, scale, ink, place }) => <path key={d} d={d} transform={place} fill={ink} {...edge((2.4 * min(1, scale * 2)) / scale)} stroke={ink} />)}
      {clods.map(({ d, place }) => <g key={d} transform={place}><path d={d} fill={SNOW.top} /><path d="M3.6 -1 C3.8 2 1 3.8 -2.6 3.2 C0.4 2 2.6 1 3.6 -1 Z" fill={SNOW.side} /></g>)}
      {hold > 0.01 && <g opacity={hold}><path d={rim} {...line(2.6)} /><path d={rim} {...line(1.2, BLUE_L)} /></g>}
    </>
  );
};

/* ---------------------------------------------------------------- bucket and grit */
const Bucket = ({ t }: { t: number }) => {
  const id = useId();
  const [[x, y, z], tilt] = [bucketAt(t), rad(-bucketTilt(t))];
  const [c, s] = [cos(tilt), sin(tilt)];
  // it turns round its middle, so it does not swing out while it tips
  const put = (a: number, b: number, w: number): Vec3 => [x + a * c - (b - 6) * s, y + 6 + a * s + (b - 6) * c, z + w];
  const ring = (r: number, h: number) => range(40).map((i) => put(cos(rad(i * 9)) * r, h, sin(rad(i * 9)) * r));
  const mouth = ring(7.4, 13);
  const isOpen = (() => { const [p, q, r] = [mouth[0], mouth[10], mouth[20]].map(cam.at); return (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) > 0; })();
  const body = trace(hull([...ring(5.4, 0), ...mouth].map(cam.at)));
  const swing = 0.4 + 0.1 * sin(t / 9);
  const bow = cam.path(range(25).map((i): Vec3 => { const a = rad(i * 7.5); const [px, py, pz] = put(cos(a) * 7.4, 13 + sin(a) * 9 * swing, sin(a) * 6); return [px, py, pz]; }), true);
  const band = (h: number) => { const r = 5.4 + (2 * h) / 13; const all = ring(r, h).filter((p) => { const middle = put(0, h, 0); return cam.seen(p)[2] > cam.seen(middle)[2]; }); return all; };
  return (
    <>
      {!isOpen && <Rod d={bow} w={1} fill="#B9C2CF" o={1} />}
      <path d={body} fill={INK} {...edge(3)} />
      <path d={body} fill={RED} />
      <path d={trace(hull([...ring(5.4, 0).slice(0, 8), ...ring(7.4, 13).slice(0, 8), ...ring(5.4, 0).slice(34), ...ring(7.4, 13).slice(34)].map(cam.at)))} fill={RED_D} />
      {band(10.4).length > 2 && <path d={cam.path(band(10.4).slice(0, 20), true)} {...line(0.9, "#7E0F14")} />}
      {isOpen && <path d={cam.path(mouth)} fill={RED_D} {...edge(1.2)} />}
      {isOpen && <clipPath id={id}><path d={cam.path(mouth)} /></clipPath>}
      {isOpen && <g clipPath={`url(#${id})`}><path d={cam.path(ring(5 + (2 * gritLevel(t)) / 13, gritLevel(t)))} fill="#8D7A66" stroke="#6E5B49" strokeWidth="0.8" /></g>}
      {isOpen && <path d={cam.path(mouth)} {...line(1.2)} />}
      {isOpen && <Rod d={bow} w={1} fill="#B9C2CF" o={1} />}
    </>
  );
};
const GRAINS = range(90).map((i) => { const x = -70 + (i * 142) / 89; return { x, z: PATH_BACK + 3 + (PATH_NEAR - PATH_BACK - 6) * chance(i * 3 + 2), size: 0.62 + 0.5 * chance(i + 7), fill: ["#6E5B49", "#8D7A66", "#5A4C40"][i % 3] }; });
const Grit = ({ t, isFlying }: { t: number; isFlying: boolean }) => (
  <>
    {GRAINS.map(({ x, z, size, fill }, i) => {
      const way = grainFall(x, t);
      if (way <= 0 || way < 1 !== isFlying) return null;
      const [bx, by] = [bucketAt(t)[0] + 9, bucketAt(t)[1] + 1];
      const [a, b] = cam.at([bx + (x - bx) * way, by + (0.4 - by) * way ** 1.7, 10 + (z - 10) * way]);
      return <circle key={i} cx={a} cy={b} r={size * min(1, way * 6)} fill={fill} />;
    })}
  </>
);
/** Even spread without clusters: steps of an irrational length. */
const spread = (i: number, step: number) => (i * step + 0.31) % 1;
const FLAKES = range(30).map((i) => ({ i, x: -71 + 142 * spread(i, 0.7549), z: -30 + 68 * spread(i, 0.5698), size: [0.75, 1.15, 1.7][i % 3] }));
/** Snowflakes behind or before the things on the pavement; each one falls down to the ground under it. */
const Flakes = ({ t, isBehind }: { t: number; isBehind: boolean }) => (
  <>
    {FLAKES.filter(({ z }) => z < 0 === isBehind).map(({ i, x, z, size }) => {
      const way = flakeFall(i, t);
      const ground = z > PATH_BACK && z < PATH_NEAR ? 0.3 : DEPTH;
      const [a, b] = cam.at([x + 3 * sin(t / 26 + i), ground + (80 - ground) * (1 - way), z]);
      const r = size * soften(way, 0, 0.12) * soften(way, 1, 0.95);
      return <circle key={i} cx={a} cy={b} r={r} fill={PAPER} stroke="#9DB6DC" strokeWidth={0.45 * min(1, r)} />;
    })}
  </>
);

/* ---------------------------------------------------------------- all together */
export const SnowshovelObject: Draw = ({ t }) => {
  const id = useId();
  const put = shovelFrame(t);
  const [, high, z] = tipAt(t);
  const [first, second] = [clearedTill(0, t), clearedTill(1, t)];
  const step = cam.box([-60, 0, WALL], [-22, 5, WALL + 12]);
  // while it works in the first lane, the snow of the second one lies in front of it
  const isBehind = high < 12 && z < 10;
  const isAtHeap = z < -8;
  const shovel = <><Shovel put={put} /><Load t={t} put={put} /></>;
  const [bx, by, bz] = bucketAt(t);
  const isHome = bz < -10;
  const lane = (k: 0 | 1) => <Layer x0={k ? second : first} x1={RIGHT} back={k ? MIDDLE : BACK_EDGE} near={k ? NEAR_EDGE : MIDDLE} hasFront={k === 0} />;
  return (
    <g opacity={ease(t, 0, 5)}>
      <Pavement />
      <House t={t} />
      <Chimney t={t} id={`${id}smoke`} />
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={cam.at([0, 0, -30])[1]} x2="0" y2={cam.at([0, 0, -5])[1]}>
        <stop offset="0" stopColor="#FFD98A" stopOpacity="0.55" />
        <stop offset="1" stopColor="#FFD98A" stopOpacity="0" />
      </linearGradient>
      <Grit t={t} isFlying={false} />
      <Layer x0={LEFT + 0.4} x1={RIGHT} back={() => WALL + 0.6} near={BACK_EDGE} hasFront />
      <path d={cam.sheet([0, DEPTH, 0], [1, 0, 0], [0, 0, 1]).draw("M4 -40 H48 L58 -9 H0 Z")} fill={`url(#${id})`} />
      <Marks of={[[-70, -18, 8], [-8, -14, 7], [22, -20, 8]]} />
      <Solid outer={2.8} inner={1} sides={[{ d: step.left, fill: "#C2C9D4" }, { d: step.front, fill: "#8993A3" }, { d: step.top, fill: "#B4BCC8" }]} />
      <path d={cam.sheet([0, 5, 0], [1, 0, 0], [0, 0, 1]).rect(-52, WALL + 2, -30, WALL + 9)} fill="#7A5A3A" {...edge(1)} />
      {isHome && by < 30 && <path d={cam.sheet([0, DEPTH, 0], [1, 0, 0], [0, 0, 1]).disc(bx + 1.6, bz + 1, 8, 6, 40)} fill={INK} opacity={0.16 * (1 - soften(by, 6, 26))} />}
      {isHome && <Bucket t={t} />}
      <Flakes t={t} isBehind />
      {isAtHeap && <Shovel put={put} />}
      <Heap at={[HEAP[0], DEPTH - 1, HEAP[2] + 4]} size={1.12 * heapSize(t)} />
      {isAtHeap && <Load t={t} put={put} />}
      {lane(0)}
      {!isHome && <path d={ground.disc(max(LEFT + 9, min(RIGHT - 9, bx)) + 2, 10, 8, 5.4, 40)} fill={INK} opacity={0.2 * soften(bz, -8, 6)} />}
      {isBehind && !isAtHeap && shovel}
      {lane(1)}
      {!isBehind && !isAtHeap && high < 12 && shovel}
      <Layer x0={LEFT + 0.4} x1={RIGHT} back={NEAR_EDGE} near={(x) => NEAR - 0.6 + 0.4 * wave(x, 9)} hasFront />
      <Marks of={[[-60, 34, 9], [-20, 36, 8], [26, 33, 9], [54, 37, 7]]} />
      {!isBehind && !isAtHeap && high >= 12 && shovel}
      <Grit t={t} isFlying />
      {!isHome && <Bucket t={t} />}
      <Flakes t={t} isBehind={false} />
    </g>
  );
};
