import { butterflyAt, butterflyIn, canAt, flowerAt, plantAt, podAt, ripeAt, saladAt, tiltAt, tomatoSize, vineAt, waterAt, windAt } from "./allotmentMotion";
import { Body, Rod, Solid, Words, edge, line } from "./homeDrawing";
import { Cloud, Sun, chance, gardenFor } from "./homeGarden";
import { type Profile, look } from "./homeSpace";
import { type Draw, BLUE, INK, PAPER, YELLOW, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { soften, tint } from "./softSteps";

/** Allotment garden: shed, runner beans on poles, tomatoes, lettuces, a watering can. Movement: allotmentMotion.ts. */
const cam = look({ yaw: -15, pitch: 18, distance: 640, zoom: 1.06, target: [0, 30, 0], place: [101, 116] });
const { sin, cos, PI } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const ground = cam.sheet([0, 0.2, 0], [1, 0, 0], [0, 0, 1]);
const { Turf, Tuft, Flower } = gardenFor(cam, { left: -78, right: 78, back: -44, near: 44, deep: 11 }, windAt);
const [EARTH, EARTH_D] = ["#8A5A36", "#6B4326"];
const [LEAF, LEAF_D, LEAF_L] = ["#3FA35A", "#2B7A45", "#8FD67C"];

/* ---------------------------------------------------------------- shed */
const [S0, S1, BACK, FRONT] = [-70, -25, -40, -12];
const [EAVES, RIDGE] = [36, 58];
const MID = (BACK + FRONT) / 2;
const [BOARD, BOARD_D, BOARD_DD] = ["#79BDB6", "#4F938D", "#35706B"];
const [TILE, TILE_D, TILE_L] = ["#D9653B", "#A9431F", "#F08D63"];
const wall = upright(FRONT);
const gable = cam.sheet([S0, 0, 0], [0, 0, 1], [0, 1, 0]);
const Shed = () => {
  const over = 4;
  const slope = (z: number) => RIDGE + 1 - ((RIDGE - EAVES) * Math.abs(z - MID)) / (FRONT - MID);
  const [low, z1] = [slope(FRONT + over), FRONT + over];
  const [r0, r1] = [S0 - 1, S1 + 4];
  const at = (x: number, p: number): Vec3 => [x, RIDGE + 2 + (low - RIDGE - 1) * p, MID + (z1 - MID) * p];
  const roof = cam.path([at(r0, 0), at(r1, 0), at(r1, 1), at(r0, 1)]);
  const rim = cam.path([at(r0, 1), at(r1, 1), [r1, low - 2.4, z1], [r0, low - 2.4, z1]]);
  const rows = 6;
  return (
    <>
      <path d={ground.draw("M-70 -11 H-23 L-13 -20 H-25 Z")} fill={INK} opacity="0.16" />
      <path d={`${wall.rect(S0, 0, S1, EAVES)} ${gable.line([[BACK, 0], [BACK, EAVES], [MID, RIDGE], [FRONT, EAVES], [FRONT, 0]], false)}`} fill={INK} {...edge(4.2)} />
      <path d={gable.line([[BACK, 0], [BACK, EAVES], [MID, RIDGE], [FRONT, EAVES], [FRONT, 0]], false)} fill={BOARD_D} {...edge(1.3)} />
      {[-34, -28, -22, -17].map((z) => <path key={z} d={gable.line([[z, 1.4], [z, slope(z) - 4]])} {...line(0.9, BOARD_DD)} />)}
      <path d={wall.rect(S0, 0, S1, EAVES)} fill={BOARD} {...edge(1.3)} />
      {range(7).map((i) => { const x = S0 + ((i + 1) * (S1 - S0)) / 8; return <path key={i} d={wall.line([[x, 1.4], [x, EAVES - 2]])} {...line(0.9, BOARD_D)} />; })}
      {/* door with a heart cut out, window with cross and a box of flowers */}
      <path d={wall.rect(-66, 0, -51, 29)} fill={PAPER} {...edge(1.6)} /><path d={wall.rect(-63.4, 0, -53.6, 26.4)} fill="#E9B44C" {...edge(0.8)} />
      <path d={wall.draw("M-58.5 15.4 C-62.4 18.4 -60.8 21.4 -58.5 19.6 C-56.2 21.4 -54.6 18.4 -58.5 15.4 Z")} fill="#5E3518" />
      <path d={wall.line([[-61.8, 4], [-55.2, 8.6]])} {...line(1.2, "#B87D14")} />
      <path d={wall.disc(-54.8, 11.6, 0.9, 0.9, 32)} fill={INK} />
      <path d={wall.rect(-46, 10, -28, 28)} fill={PAPER} {...edge(1.6)} /><path d={wall.rect(-43.4, 13, -30.6, 25.4)} fill="#A9D8F2" {...edge(0.8)} />
      <path d={wall.draw("M-41.6 15 L-37 23.4 M-38.4 15 L-36.8 18")} {...line(1, "#E3F3FD")} />
      <path d={wall.line([[-37, 13], [-37, 25.4]])} {...line(1.3)} /><path d={wall.line([[-43.4, 19.4], [-30.6, 19.4]])} {...line(1.3)} />
      {range(5).map((i) => { const [a, b] = cam.at([-45 + i * 4, 12, FRONT + 2.4]); return <circle key={i} cx={a} cy={b} r="2" fill={i % 2 ? YELLOW : "#FF7FA0"} {...edge(1)} />; })}
      <Solid outer={2.2} inner={0.8} sides={(() => { const b = cam.box([-47, 7.6, FRONT], [-27, 11.2, FRONT + 4]); return [{ d: b.left, fill: "#7F5233" }, { d: b.front, fill: "#A06B42" }]; })()} />
      {/* roof: rows of tiles */}
      <path d={`${roof} ${rim}`} fill={INK} {...edge(4.2)} />
      <path d={roof} fill={TILE} />
      {range(rows).map((row) => <g key={row}>
        {row > 0 && <path d={cam.path([at(r0 + 0.6, row / rows), at(r1 - 0.6, row / rows)], true)} {...line(1.1, TILE_D)} />}
        {range(11).map((i) => { const x = r0 + 3 + i * 4.9 + (row % 2) * 2.4; return x < r1 - 2 && <path key={i} d={cam.path([at(x, (row + 0.18) / rows), at(x, (row + 0.86) / rows)], true)} {...line(1, TILE_D)} />; })}
      </g>)}
      {[[1, -60], [2, -34], [3, -56], [0, -40]].map(([row, x]) => <path key={x} d={cam.path([at(x, (row + 0.34) / rows), at(x + 3, (row + 0.34) / rows)], true)} {...line(1.3, TILE_L)} />)}
      <path d={rim} fill={PAPER} {...edge(1.1)} />
      <path d={roof} {...line(1.3)} />
    </>
  );
};
/** Sign with the number of the plot on a post beside the path. */
const Sign = () => {
  const face = upright(-6);
  return (
    <>
      <Rod d={cam.path([[-8.6, 0, -7], [-8.6, 22, -7]], true)} w={2} fill="#A06B42" o={1.3} />
      <path d={face.round(-17.6, 12, 0.4, 29, 1.4)} fill={PAPER} {...edge(2.6)} />
      <g transform={cam.sheet([-8.6, 22.6, -6], [1, 0, 0], [0, -1, 0]).lay(0, 0)}><Words size={4.4} spacing={0}>Parzelle</Words></g><g transform={cam.sheet([-8.6, 14.4, -6], [1, 0, 0], [0, -1, 0]).lay(0, 0)}><Words size={9.4} fill="#1554C0" spacing={0.1}>24</Words></g>
    </>
  );
};

/* ---------------------------------------------------------------- beds */
const Bed = ({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }) => {
  const b = cam.box([x0, 0, z0], [x1, 2.4, z1]);
  const top = cam.sheet([0, 2.4, 0], [1, 0, 0], [0, 0, 1]);
  return (
    <>
      <Solid outer={3.4} inner={1.1} sides={[{ d: b.left, fill: EARTH_D }, { d: b.front, fill: "#A06B42" }, { d: b.top, fill: EARTH }]} />
      {range(Math.floor((x1 - x0) / 6)).map((i) => <path key={i} d={top.line([[x0 + 4 + i * 6, z0 + 3 + 7 * chance(i + x0)], [x0 + 6 + i * 6, z0 + 3 + 7 * chance(i + x0)]])} {...line(1.1, EARTH_D)} />)}
    </>
  );
};
const SALADS = [-60, -45.5, -31, -16.5];
const Salad = ({ x, i, t }: { x: number; i: number; t: number }) => {
  const [a, b] = cam.at([x, 2.4, 20]);
  const k = 0.86 * saladAt(t, i);
  const isRed = i % 2 === 1;
  const [outer, inner, core] = isRed ? ["#9C4A6B", "#C06C8C", "#B9DB7A"] : ["#4FAE5C", "#8FD67C", "#D6F0A8"];
  const leaf = "M0 0.6 C-3.6 -0.4 -4.6 -4.2 -2.6 -7.6 C-1.8 -8.8 -0.8 -8 0 -8.8 C0.8 -8 1.8 -8.8 2.6 -7.6 C4.6 -4.2 3.6 -0.4 0 0.6 Z";
  return (
    <g transform={`translate(${a.toFixed(2)} ${b.toFixed(2)}) scale(${k.toFixed(3)})`}>
      <ellipse cx="1" cy="0.4" rx="7.6" ry="2.4" fill={INK} opacity="0.2" />
      {/* one outline round the whole head, inside only thin lines in its own dark tone */}
      {[-74, 74, -44, 44, -16, 16].map((w) => <path key={w} d={leaf} transform={`rotate(${w + windAt(t - x) * 1.4})`} {...line(3)} />)}
      {[-74, 74, -44, 44, -16, 16].map((w, j) => <path key={w} d={leaf} transform={`rotate(${w + windAt(t - x) * 1.4})`} fill={j < 4 ? outer : inner} stroke={isRed ? "#6B2A47" : LEAF_D} strokeWidth="0.8" strokeLinejoin="round" />)}
      <path d={leaf} transform="translate(0 0.8) scale(0.72 0.7)" fill={core} stroke={isRed ? "#6B2A47" : LEAF_D} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M0 -0.6 V-3.6" {...line(0.9, PAPER)} />
    </g>
  );
};

/* ---------------------------------------------------------------- runner beans */
const TOP: Vec3 = [22, 84, -20];
const FEET: Vec3[] = [[27, 0, -35], [8, 0, -24], [37, 0, -20], [18, 0, -6]];
const along = ([x, y, z]: Vec3, p: number): Vec3 => [x + (TOP[0] - x) * p, y + (TOP[1] - y) * p, z + (TOP[2] - z) * p];
const LEAFLET = "M0 0 C-2.4 -0.6 -3.2 -3.4 0 -6.6 C3.2 -3.4 2.4 -0.6 0 0 Z";
type LeafProps = { place: [number, number]; size: number; side: number; t: number; seed: number; isOutline?: boolean };
/** Three leaflets on a stalk. Drawn twice: first all outlines of a plant, then all colours, so that leaves do not blacken each other. */
const BeanLeaf = ({ place: [x, y], size, side, t, seed, isOutline }: LeafProps) => (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(side * 62 + 9 * windAt(t - seed * 5)).toFixed(2)}) scale(${size.toFixed(3)})`}>
    <path d="M0 0 V-3" {...(isOutline ? line(2.8) : line(1.2, LEAF_D))} />
    {[-52, 52, 0].map((w, i) => <path key={w} d={LEAFLET} transform={`translate(0 -2.2) rotate(${w}) scale(${i === 2 ? 1 : 0.86})`} {...(isOutline ? line(2.6) : { ...line(0.6, LEAF_D), fill: i === 2 ? LEAF_L : LEAF })} />)}
    {!isOutline && <path d="M0 -3.4 V-6.4" {...line(0.7, LEAF)} />}
  </g>
);
const Pole = ({ i, t }: { i: number; t: number }) => {
  const foot = FEET[i];
  const isRear = i < 1;
  const grown = vineAt(t, i);
  const turns = 5.4;
  const steps = 110;
  const spots = range(steps + 1).map((k) => { const p = (k / steps) * 0.97; const w = p * turns * 2 * PI + i * 1.7; const [x, y] = cam.at(along(foot, p)); const r = 2.3 - 1.1 * p; return { p, x: x + cos(w) * r, y: y - sin(w) * r * 0.3, isNear: sin(w) < 0.05 }; }).filter(({ p }) => p <= grown);
  const near = spots.slice(1).map((s, k) => (s.isNear ? `M${spots[k].x.toFixed(2)} ${spots[k].y.toFixed(2)} L${s.x.toFixed(2)} ${s.y.toFixed(2)}` : "")).join(" ");
  const leaves = range(isRear ? 0 : 6).map((k): LeafProps & { key: number } => {
    const p = 0.1 + k * 0.145 + (i === 3 ? 0.06 : 0);
    // the left pole has no leaf in front of the sign, the right one none in front of the tomatoes
    const side = (i === 1 && p < 0.36) ? 1 : (i === 2 && p < 0.45) ? -1 : (k + i) % 2 ? 1 : -1;
    return { key: k, place: cam.at(along(foot, p)), size: soften(grown, p, p + 0.13) * (1 - 0.35 * p), side, t, seed: k + i * 9 };
  }).filter(({ size }) => size > 0.02);
  return (
    <>
      {leaves.map(({ key, ...leaf }) => <BeanLeaf key={key} {...leaf} isOutline />)}
      <Rod d={cam.path([foot, along(foot, 1.13)], true)} w={1.9} fill="#C98F4C" shine="#EBC08A" o={1.1} />
      <path d={near} {...line(2.6)} /><path d={near} {...line(1.4, LEAF)} />
      {leaves.map(({ key, ...leaf }) => <BeanLeaf key={key} {...leaf} />)}
      {!isRear && [0.4, 0.66].map((p, k) => {
        const [x, y] = cam.at(along(foot, p));
        const side = (k + i) % 2 ? -1 : 1;
        const [open, pod] = [flowerAt(t, k * 2 + i), podAt(t, k * 2 + i)];
        const sway = 5 * windAt(t - k * 9 - i * 5);
        const long = `M0 0 C${side * 1.6} 3 ${side * 1.8} 7 ${side * 0.4} 10.6`;
        return (
          <g key={p} transform={`translate(${(x + side * 2.6).toFixed(2)} ${y.toFixed(2)})`}>
            {pod > 0.02 && <g transform={`rotate(${sway.toFixed(2)}) scale(${(0.2 + 0.8 * pod).toFixed(3)})`}><path d={long} {...line(3.7)} /><path d={long} {...line(2.1, "#8EDB5C")} /></g>}
            {/* flower of two petals */}
            {open > 0.02 && <g transform={`scale(${(1.15 * open).toFixed(3)})`}><path d="M0 0.6 C-4 1.6 -4.4 -3.4 -0.8 -2.8 C0.2 -5 4.4 -3 2.6 -0.2 C2 1 1 1 0 0.6 Z" fill="#F0392F" {...edge(1.3)} /><path d="M-0.8 -2.6 C-0.4 -1.6 -0.2 -0.8 0 0.2" {...line(0.7, "#A8141A")} /></g>}
          </g>
        );
      })}
    </>
  );
};
const Beans = ({ t }: { t: number }) => {
  const [x, y] = cam.at([TOP[0], TOP[1] - 0.6, TOP[2]]);
  return (
    <>
      <path d={ground.disc(22, -19, 21, 16, 44)} fill={INK} opacity="0.12" />
      {FEET.map(([a, , b], i) => <path key={i} d={ground.disc(a, b, 5.4, 3.8, 32)} fill={EARTH} {...edge(1.2)} />)}
      {FEET.map((_, i) => <Pole key={i} i={i} t={t} />)}
      <path d={`M${x - 2.8} ${y - 0.8} L${x + 2.8} ${y + 0.6} M${x - 2.6} ${y + 1.4} L${x + 2.6} ${y - 1.2}`} {...line(3.4)} /><path d={`M${x - 2.8} ${y - 0.8} L${x + 2.8} ${y + 0.6} M${x - 2.6} ${y + 1.4} L${x + 2.6} ${y - 1.2}`} {...line(1.5, "#F2E2B8")} />
    </>
  );
};

/* ---------------------------------------------------------------- tomatoes */
const PLANTS = [44.4, 63.6];
const FRUITS: [number, number, number][] = [[-4.4, -9.4, 3.3], [3.4, -11.6, 3.5], [-3.6, -19.6, 3.1], [4.4, -22, 3], [-1.6, -29, 2.6]];
const LEAVES = [[-0.4, -7, -80], [0.2, -15.6, 74], [-0.2, -17, -70], [0.4, -27, 58], [0, -31, -12]];
const FEATHER = "M0 0 C-1.6 -1.4 -3.6 -1.6 -4.4 -3.4 C-3.4 -4 -2.6 -4 -2 -3.8 C-3.2 -5.2 -3.4 -6.6 -2.8 -7.8 C-1.6 -7.4 -1 -7 -0.6 -6.4 C-0.6 -8 0 -9.2 0.6 -10 C1.4 -9 1.6 -7.6 1.4 -6.2 C2 -7 2.8 -7.4 3.8 -7.4 C4 -6 3.4 -4.6 2.4 -3.6 C3.2 -3.8 4 -3.6 4.6 -3 C3.8 -1.4 1.6 -1.2 0 0 Z";
const Tomato = ({ x, i, t }: { x: number; i: number; t: number }) => {
  const [a, b] = cam.at([x, 2.4, 13]);
  const k = plantAt(t);
  const lean = 1.3 * windAt(t - x);
  return (
    <g transform={`translate(${a.toFixed(2)} ${b.toFixed(2)})`}>
      <ellipse cx="2" cy="0.4" rx="7" ry="2.2" fill={INK} opacity="0.2" />
      <Rod d="M1.6 0.6 V-45.5" w={1.5} fill="#C98F4C" o={1.1} />
      <g transform={`rotate(${lean.toFixed(2)}) scale(${(0.94 * k).toFixed(3)} ${(1.08 * k).toFixed(3)})`}>
        {/* first one outline round the whole plant, then the leaves with thin lines in their own dark tone */}
        {[true, false].map((isOutline) => (
          <g key={String(isOutline)}>
            <path d="M0 0 C-1.4 -10 1.6 -20 0 -33" {...(isOutline ? line(4) : line(1.7, LEAF))} />
            {LEAVES.map(([p, q, w], j) => <path key={j} d={FEATHER} transform={`translate(${p} ${q}) rotate(${(w + 4 * windAt(t - x - j * 8)).toFixed(2)}) scale(0.92)`} {...(isOutline ? line(3) : { ...line(0.6, LEAF_D), fill: j % 2 ? LEAF : "#5DBB6A" })} />)}
          </g>
        ))}
        {FRUITS.map(([p, q, r], j) => {
          const ripe = ripeAt(t, j * 2 + i);
          const size = tomatoSize(t, j + i);
          const fill = ripe < 0.5 ? tint("#A8D45C", "#FF9A3C", ripe * 2) : tint("#FF9A3C", "#E8291F", ripe * 2 - 1);
          return (
            <g key={j} transform={`translate(${p} ${q}) scale(${size.toFixed(3)})`}>
              <circle r={r} fill={fill} {...edge(1.4)} />
              <path d={`M${-r * 0.55} ${-r * 0.1} A${r * 0.6} ${r * 0.6} 0 0 1 ${-r * 0.1} ${-r * 0.58}`} {...line(0.9, PAPER)} opacity="0.85" />
              <path d={`M0 ${-r + 0.4} L-1.6 ${-r + 1.4} M0 ${-r + 0.4} L1.7 ${-r + 1.2} M0 ${-r + 0.4} V${-r - 1.2}`} {...line(1, LEAF_D)} />
            </g>
          );
        })}
      </g>
    </g>
  );
};

/* ---------------------------------------------------------------- can, barrel, path */
const Can = ({ t }: { t: number }) => {
  const place = canAt(t);
  const [x, y] = cam.at(place);
  const tilt = tiltAt(t);
  const water = waterAt(t);
  const spout = "M-6.4 -3.4 L-16 -12.4";
  const high = soften(place[1], 0, 12);
  const [sx, sy] = cam.at([place[0], 0.2, place[2]]);
  // place of the rose in the picture while the can is tilted: the water starts there and falls straight down
  const w = (-34 * tilt * PI) / 180;
  const [px, py] = [-18.4, -14.6 + 6];
  const [rx, ry] = [x + px * cos(w) - py * sin(w), y - 6 + px * sin(w) + py * cos(w)];
  const [, floor] = cam.at([place[0] - 18, 3, place[2]]);
  return (
    <>
      <ellipse cx={sx + 1} cy={sy} rx={9 - 3 * high} ry={2.8 - high} fill={INK} opacity={0.2 - 0.08 * high} />
      {water > 0.02 && range(6).map((i) => {
        const u = (i - 2.5) * 1.7;
        const d = `M${(rx + u * 0.6).toFixed(2)} ${(ry + 1.4 - Math.abs(u) * 0.12).toFixed(2)} Q${(rx + u * 1.6 - 2.4).toFixed(2)} ${(ry + 5).toFixed(2)} ${(rx + u * 1.9 - 3.4).toFixed(2)} ${(floor - 1 + (i % 3)).toFixed(2)}`;
        return <path key={i} d={d} {...line(1.5, "#4FA7F0")} strokeDasharray="3.4 4.2" strokeDashoffset={(-t * 1.5 + i * 2.6).toFixed(2)} opacity={water} />;
      })}
      <g transform={`translate(${x.toFixed(2)} ${(y - 6).toFixed(2)}) rotate(${(-34 * tilt).toFixed(2)}) translate(0 6)`}>
        <path d="M5.4 -10.8 C13.6 -12 13.4 -2.4 6 -2.6" {...line(3.8)} /><path d="M5.4 -10.8 C13.6 -12 13.4 -2.4 6 -2.6" {...line(1.6, "#FFD36B")} />
        <path d="M-3.6 -12.4 C-3 -18.6 4 -18.6 4.4 -12.4" {...line(3.8)} /><path d="M-3.6 -12.4 C-3 -18.6 4 -18.6 4.4 -12.4" {...line(1.6, "#FFD36B")} />
        <Rod d={spout} w={2.4} fill={YELLOW} o={1.3} />
        <path d="M-14 -15.4 L-19.4 -10.6 L-19.8 -15.8 Z" fill="#E0A211" {...edge(1.7)} />
        <path d="M-6.6 -12.6 L-7.2 -0.6 C-4 1.4 4 1.4 7.2 -0.6 L6.6 -12.6 Z" fill={YELLOW} {...edge(2.6)} />
        <path d="M2.4 -11.6 L2.8 0 C4.6 -0.2 5.6 -0.6 6 -1 L5.5 -11.8 Z" fill="#E0A211" /><path d="M-4.6 -9.6 L-4.9 -3" {...line(1.3, "#FFF1BD")} />
        <ellipse cy="-12.6" rx="6.6" ry="1.9" fill="#7A5A10" {...edge(1.6)} />
      </g>
    </>
  );
};
const BARREL: Profile = [[0, 5], [6, 6], [12, 6.2], [17, 5.6]];
const Barrel = () => {
  const barrel = cam.turned(BARREL, -71, -4);
  return (
    <>
      <Body d={barrel.outline} fill={BLUE} w={3.2} /><path d={barrel.skin(-6, 46)} fill="#1554C0" /><path d={barrel.down(146, 3, 14, 0.9)} {...line(1.2, "#8FBBFF")} />
      {[5.6, 11.6].map((h) => <path key={h} d={barrel.hoop(h, 26, 154)} {...line(1.1, "#1554C0")} />)}
      <path d={barrel.ring(17, 0.86)} fill="#A9D8F2" {...edge(1.2)} />
    </>
  );
};
const Path = () => <>{[[2, 39], [3.4, 28], [2, 17], [3, 6], [0, -4]].map(([x, z], i) => <path key={i} d={ground.round(x - 7, z - 3.8, x + 7, z + 3.8, 2.6)} fill={i % 2 ? "#D8D2C6" : "#C6BFB2"} {...edge(1.4)} />)}</>;
const Butterfly = ({ t }: { t: number }) => {
  const come = butterflyIn(t);
  if (come <= 0) return null;
  const [dx, dy] = butterflyAt(t);
  const [x, y] = [214 - 62 * come + dx, 40 + 16 * come + dy];
  const flap = 0.62 + 0.38 * sin(t / 3.4);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(12 * cos(t / 47)).toFixed(2)})`}>
      {[-1, 1].map((side) => <g key={side} transform={`scale(${(side * flap).toFixed(3)} 1)`}><path d="M0.4 0 C2 -6 7.4 -6.4 7 -2.6 C6.8 -0.6 4 0.4 0.4 0.4 C4.6 0.4 5.6 4.4 3 4.8 C1.4 5 0.6 2.6 0.4 0.6 Z" fill="#FFE34D" {...edge(1.4)} /><circle cx="4.2" cy="-2.2" r="0.8" fill="#FF8A3C" /></g>)}
      <path d="M0 -2.4 V3.4" {...line(1.7)} />
    </g>
  );
};

export const AllotmentObject: Draw = ({ t }) => {
  const isFar = canAt(t)[2] < 6;
  return (
    <g opacity={ease(t, 0, 4)}>
      <Sun place={[174, 27]} size={0.9} t={t} />
      <Cloud place={[34 + 3 * sin(t / 60), 34]} size={0.86} />
      <Turf><Path /></Turf>
      <Tuft x={64} z={-32} t={t} /><Tuft x={50} z={-22} t={t} size={0.9} />
      <Shed />
      <Barrel />
      <Sign />
      <Beans t={t} />
      {isFar && <Can t={t} />}
      <Bed x0={35} x1={71} z0={5} z1={21} />
      {PLANTS.map((x, i) => <Tomato key={x} x={x} i={i} t={t} />)}
      <Bed x0={-70} x1={-8} z0={11} z1={27} />
      {SALADS.map((x, i) => <Salad key={x} x={x} i={i} t={t} />)}
      <Tuft x={-46} z={40} t={t} size={0.9} /><Flower x={-60} z={41} t={t} kind="daisy" /><Flower x={-31.6} z={41} t={t} kind="gentian" /><Tuft x={44} z={33} t={t} /><Flower x={58} z={30} t={t} kind="daisy" /><Tuft x={70} z={38} t={t} size={0.85} />
      {!isFar && <Can t={t} />}
      <Butterfly t={t} />
    </g>
  );
};
