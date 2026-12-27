import type React from "react";
import { Body, Rod, Solid, Words, edge, line } from "./homeDrawing";
import { type Profile, look, roundedPoints } from "./homeSpace";
import { Steam } from "./homeSteam";
import { type Piece, cloudAt, flapsAt, isOut, isRising, isThere, lampAt, leverAt, lidAt, ovenAt, shadeOf, steamAt, waterAt, wayOf } from "./kitchenetteMotion";
import { type Draw, BLUE, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, ease } from "./objectStyle";
import { Own } from "./ownIds";
import type { Vec3 } from "./physics";
import { tint } from "./softSteps";

/**
 * German flats are often let without a kitchen: an empty wall with taps, drain and the outlet for the cooker. Out of one carton comes a
 * whole kitchenette. The wall stands in the plane z = 0; 36 units = 60 cm. Movement: kitchenetteMotion.ts.
 */
const cam = look({ yaw: 20, pitch: 13, distance: 640, zoom: 0.97, target: [-2, 66, 20], place: [100, 97] });
const { sin, cos, PI } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const words = (x: number, y: number, z: number) => cam.sheet([x, y, z], [1, 0, 0], [0, -1, 0]).lay(0, 0);
const flat = (y: number) => cam.sheet([0, y, 0], [1, 0, 0], [0, 0, 1]);
const [LEFT, RIGHT, TOP, NEAR] = [-86, 82, 142, 58];
const [A, B, C, D] = [-70, -34, 2, 38]; // the three units side by side
const wall = upright(0);
const ground = flat(0);
const [WOOD, WOOD_D, WOOD_L] = ["#D9A45F", "#A8713A", "#EDC48A"];
const [STEEL, STEEL_D, STEEL_L] = ["#C3CBD7", "#8D97A7", "#EEF2F7"];
const CARD = "#D7A566";

/* ---------------------------------------------------------------- the empty room */
const stage = cam.box([LEFT, -7, -10], [RIGHT, 0, NEAR]);
const slab = cam.box([LEFT, 0, -10], [RIGHT, TOP, 0]);
const WINDOW = [54, 66, 75, 112] as const;
/** The view was drawn for a window further left; it moves along the wall with it. */
const VIEW = (() => { const [p, q] = [wall.on(50, 90), wall.on(56.6, 90)]; return `translate(${(q[0] - p[0]).toFixed(2)} ${(q[1] - p[1]).toFixed(2)})`; })();
const Room = ({ t }: { t: number }) => {
  const shift = cloudAt(t);
  const [u0, v0, u1, v1] = WINDOW;
  const sill = cam.box([u0 - 4, v0 - 5, 0], [u1 + 3.6, v0 - 2, 6]);
  return (
    <>
      <path d={`${stage.right} ${stage.front} ${stage.top} ${slab.right} ${slab.front} ${slab.top}`} fill={INK} {...edge(4.8)} />
      <path d={stage.right} fill={WOOD_D} {...edge(1.4)} /><path d={stage.front} fill="#C08B4B" {...edge(1.4)} /><path d={stage.top} fill={WOOD} {...edge(1.4)} />
      {/* floor boards */}
      {range(6).map((i) => <path key={i} d={ground.line([[LEFT + 3.6, 9 + i * 9], [RIGHT - 3, 9 + i * 9]])} {...line(0.8, WOOD_D)} />)}
      {range(7).flatMap((row) => range(4).map((i) => { const x = -62 + i * 52 + ((row * 23) % 40); return x < RIGHT - 4 ? <path key={`${row}-${i}`} d={ground.line([[x, 1 + row * 9], [x, Math.min(NEAR - 3.6, 8.6 + row * 9)]])} {...line(0.8, WOOD_D)} /> : null; }))}
      <path d={slab.right} fill="#C9B58E" {...edge(1.4)} /><path d={slab.top} fill="#FFF8E6" {...edge(1.4)} /><path d={slab.front} fill="#FBE7B6" {...edge(1.4)} />
      {/* lighter patches where the kitchen of the last tenant hung */}
      <path d={wall.rect(A + 1, 86, B - 1, 119)} fill="#FFF3D3" /><path d={wall.rect(C + 1, 86, D - 1, 119)} fill="#FFF3D3" />
      {/* tiles */}
      <path d={wall.rect(A - 1.6, 52, D + 9, 82)} fill={PAPER} {...edge(1.3)} />
      {[62, 72].map((y) => <path key={y} d={wall.line([[A - 0.6, y], [D + 8, y]])} {...line(0.8, "#C6D0DD")} />)}
      {range(11).map((i) => <path key={i} d={wall.line([[A + 9.4 + i * 10, 53], [A + 9.4 + i * 10, 81.2]])} {...line(0.8, "#C6D0DD")} />)}
      {[[2, 1], [5, 0], [8, 2]].map(([i, j]) => <path key={i} d={wall.rect(A - 0.2 + i * 10, 52.8 + j * 10, A + 9 + i * 10, 61.6 + j * 10)} fill="#BFE0F5" />)}
      <path d={wall.rect(LEFT + 1, 0, RIGHT, 6)} fill={PAPER} {...edge(1.1)} />
      <path d={wall.line([[LEFT + 2.4, 4.2], [RIGHT - 1.4, 4.2]])} {...line(0.6, "#C6D0DD")} />
      {/* rail for the wall cupboards */}
      {[[A + 3, B - 3], [C + 3, D - 3]].map(([a, b]) => <g key={a}><path d={wall.rect(a, 112, b, 115)} fill={STEEL} {...edge(1)} />{[a + 4, (a + b) / 2, b - 4].map((x) => <path key={x} d={wall.disc(x, 113.5, 0.8, 0.8, 32)} fill={INK} />)}</g>)}
      {/* window with a view */}
      <path d={wall.rect(u0 - 3, v0 - 2, u1 + 3, v1 + 3)} fill={PAPER} {...edge(1.8)} />
      <path d={wall.rect(u0, v0, u1, v1)} fill="#A9D6FA" />
      <Own.clipPath id="pane"><path d={wall.rect(u0, v0, u1, v1)} /></Own.clipPath>
      <Own.g clipPath="url(#pane)">
        <g transform={VIEW}>
        <path d={wall.draw(`M${50 + shift} 98 C${50 + shift} 103 ${54 + shift} 104 ${56 + shift} 101 C${58 + shift} 106 ${65 + shift} 104 ${65 + shift} 98 Z`)} fill={PAPER} />
        <path d={wall.draw("M44 60 V79 L51 87 L58 79 V60 Z")} fill="#F2C6A8" {...edge(1)} /><path d={wall.draw("M43 78 L51 87.6 L59 78 L58 76.6 L51 84 L44 76.6 Z")} fill="#D2623F" {...edge(0.8)} />
        <path d={wall.draw("M58 60 V74 L65 81 L72 74 V60 Z")} fill="#F6DFA8" {...edge(1)} /><path d={wall.draw("M57.4 73 L65 81.6 L72.6 73 L72 71.6 L65 78 L58 71.6 Z")} fill="#D2623F" {...edge(0.8)} />
        <path d={wall.rect(49, 73, 53, 78)} fill="#5E77A8" /><path d={wall.rect(63, 69, 67, 73.4)} fill="#5E77A8" />
        </g>
      </Own.g>
      <path d={wall.rect(u0, v0, u1, v1)} {...line(1)} />
      <path d={wall.line([[(u0 + u1) / 2, v0 + 0.6], [(u0 + u1) / 2, v1 - 0.6]])} {...line(3)} /><path d={wall.line([[(u0 + u1) / 2, v0 + 0.8], [(u0 + u1) / 2, v1 - 0.8]])} {...line(1.3, PAPER)} strokeLinecap="butt" />
      <Solid outer={2.4} inner={0.9} sides={[{ d: sill.right, fill: "#B9C4D3" }, { d: sill.front, fill: "#DDE5EE" }, { d: sill.top, fill: PAPER }]} />
      {/* outlet of the cooker, two taps and the drain: all that an empty kitchen has */}
      <path d={wall.round(B + 12, 24, B + 24, 36, 1.4)} fill={PAPER} {...edge(1.5)} /><path d={wall.disc(B + 18, 30, 2.6, 2.6, 32)} fill="#4A5363" {...edge(0.8)} />
      {[C + 9, C + 27].map((x, i) => (
        <g key={x}>
          <path d={wall.disc(x, 34, 3.6, 3.6, 36)} fill={STEEL_L} {...edge(1.1)} />
          <Rod d={cam.path([[x, 34, 0], [x, 34, 6], [x, 39, 6]], true)} w={1.9} fill={STEEL} shine={STEEL_L} o={0.9} />
          <path d={upright(8).disc(x, 34, 2.7, 2.7, 36)} fill={i ? BLUE : RED} {...edge(1)} />
        </g>
      ))}
      <Rod d={cam.path([[C + 18, 26, 0], [C + 18, 26, 7]], true)} w={4.4} fill="#A9B4C4" o={1.1} /><path d={upright(7.4).disc(C + 18, 26, 3, 3, 36)} fill="#4A5363" {...edge(1.1)} />
    </>
  );
};

/* ---------------------------------------------------------------- pieces: every one is drawn at its place */
const Knob = ({ x, y, z, high = 7 }: { x: number; y: number; z: number; high?: number }) => <><path d={cam.path([[x, y, z], [x, y + high, z]], true)} {...line(2.7)} /><path d={cam.path([[x, y + 0.2, z], [x, y + high - 0.2, z]], true)} {...line(1.2, STEEL_L)} /></>;
const UPPER = 18;
const [HIGH0, HIGH1] = [84, 120];
const wallBox = (x0: number, x1: number) => { const b = cam.box([x0, HIGH0, 0], [x1, HIGH1, UPPER]); return [{ d: b.right, fill: "#A9BBD0" }, { d: b.top, fill: PAPER }, { d: b.front, fill: "#F2F6FB" }]; };
/** Wall cupboard with two white doors. */
const Cups = () => {
  const face = upright(UPPER);
  const middle = (A + B) / 2;
  return (
    <>
      <Solid outer={4} inner={1.3} sides={wallBox(A, B - 0.4)} />
      <path d={face.line([[middle, HIGH0 + 0.8], [middle, HIGH1 - 0.8]])} {...line(1.4)} />
      {[[A + 3, middle - 3], [middle + 3, B - 3.4]].map(([a, c]) => <path key={a} d={face.line([[a + 1.6, HIGH0 + 3], [c, HIGH0 + 3], [c, HIGH1 - 5]])} {...line(0.9, "#C3D0E0")} />)}
      <Knob x={middle - 2.8} y={HIGH0 + 6} z={UPPER + 1.4} /><Knob x={middle + 2.8} y={HIGH0 + 6} z={UPPER + 1.4} />
    </>
  );
};
/** Wall cupboard with panes: plates and cups behind them. */
const Glass = () => {
  const face = upright(UPPER);
  const inside = upright(8);
  const middle = (C + D) / 2;
  const panes = [[C + 3.4, middle - 1.8], [middle + 1.8, D - 3.4]].map(([a, c]) => face.round(a, HIGH0 + 4, c, HIGH1 - 4, 1));
  const cup = (x: number, y: number, fill: string) => <g key={`${x}${y}`}><path d={inside.arc(x + 3, y + 2.6, 1.6, -90, 90)} {...line(1.5)} /><path d={inside.round(x - 3, y, x + 3, y + 5.4, 1)} fill={fill} {...edge(1.1)} /></g>;
  return (
    <>
      <Solid outer={4} inner={1.3} sides={wallBox(C, D)} />
      <Own.clipPath id="panes"><path d={panes.join(" ")} /></Own.clipPath>
      <Own.g clipPath="url(#panes)">
        <path d={face.rect(C, HIGH0, D, HIGH1)} fill="#7D93AE" />
        <path d={cam.path([[C, HIGH0 + 3, 2], [D, HIGH0 + 3, 2], [D, HIGH0 + 3, UPPER], [C, HIGH0 + 3, UPPER]])} fill="#C9D6E6" />
        <path d={upright(UPPER - 2).rect(C, HIGH0 + 16.2, D, HIGH0 + 18)} fill={PAPER} {...edge(0.9)} />
        {cup(C + 11, HIGH0 + 5.4, YELLOW)}{cup(C + 20, HIGH0 + 5.4, BLUE)}{cup(C + 30, HIGH0 + 5.4, RED)}
        {range(4).map((i) => <path key={i} d={inside.round(C + 6, HIGH0 + 20 + i * 2, C + 17, HIGH0 + 22 + i * 2, 0.9)} fill={i % 2 ? "#BFE0F5" : PAPER} {...edge(0.8)} />)}
        {cup(C + 25, HIGH0 + 20, PAPER)}{cup(C + 34, HIGH0 + 20, GREEN)}
        <path d={face.rect(C, HIGH0, D, HIGH1)} fill="#CFE8FB" opacity="0.22" />
        {[C + 5, middle + 4].map((x) => <path key={x} d={face.line([[x, HIGH0 + 14], [x + 8, HIGH0 + 29]])} {...line(1.3, PAPER)} opacity="0.8" />)}
      </Own.g>
      {panes.map((d) => <path key={d} d={d} {...line(1.2)} />)}
      <path d={face.line([[middle, HIGH0 + 0.8], [middle, HIGH1 - 0.8]])} {...line(1.2)} />
    </>
  );
};
/** Hood over the cooker: a flat slanted steel box with its pipe. */
const Hood = ({ t }: { t: number }) => {
  const [x0, x1] = [B + 1.6, C - 1.6];
  const pipe = cam.box([-24, 98, 2], [-8, 126, 14]);
  const slope = { front: cam.path([[-24.8, 99, 14], [-7.2, 99, 14], [x1, 91, 27], [x0, 91, 27]]), right: cam.path([[-7.2, 99, 14], [-7.2, 99, 2], [x1, 91, 0], [x1, 91, 27]]) };
  const lip = cam.box([x0, 87, 0], [x1, 91, 27]);
  const lamp = lampAt(t);
  return (
    <>
      <Solid outer={3.6} inner={1.2} sides={[{ d: pipe.right, fill: STEEL_D }, { d: pipe.front, fill: STEEL }, { d: pipe.top, fill: STEEL_L }]} />
      <Solid outer={3.6} inner={1.2} sides={[{ d: slope.right, fill: STEEL_D }, { d: slope.front, fill: STEEL_L }, { d: lip.right, fill: "#6C7686" }, { d: lip.front, fill: STEEL }]} />
      <path d={upright(14).line([[-21.4, 102], [-21.4, 123]])} {...line(1.1, PAPER)} />
      {range(3).map((i) => <path key={i} d={upright(27).disc(-22 + i * 3.4, 89, 0.9, 0.9, 32)} fill={i ? "#4A5363" : tint("#4A5363", "#FFD66B", lamp)} />)}
      <path d={upright(27).line([[-12, 89], [-3, 89]])} {...line(1.4, tint("#8D97A7", "#FFE9A6", lamp))} />
    </>
  );
};
const LOW = 52;
const FRONT = 36;
const Unit = ({ x0, x1 }: { x0: number; x1: number }) => {
  const foot = cam.box([x0, 0, 0], [x1, 7, 31]);
  const b = cam.box([x0, 6, 0], [x1, LOW, FRONT]);
  return <><Solid outer={3.6} inner={1.1} sides={[{ d: foot.right, fill: "#2B313C" }, { d: foot.front, fill: "#3C4554" }]} /><Solid outer={4} inner={1.3} sides={[{ d: b.right, fill: "#123F8F" }, { d: b.front, fill: BLUE }]} /></>;
};
const top = flat(LOW + 3.4);
const Worktop = ({ x0, x1 }: { x0: number; x1: number }) => {
  const b = cam.box([x0, LOW, 0], [x1, LOW + 3.4, FRONT + 2]);
  return (
    <>
      <Solid outer={3.8} inner={1.2} sides={[{ d: b.right, fill: "#8A5A2C" }, { d: b.front, fill: WOOD_D }, { d: b.top, fill: WOOD_L }]} />
      {[[9, 4, 20], [17, 12, 30], [31, 3, 26]].map(([z, a, c]) => <path key={z} d={top.line([[x0 + a, z], [x0 + c, z]])} {...line(0.8, "#D9A45F")} />)}
    </>
  );
};
const front = upright(FRONT);
/** Three drawers under a piece of worktop. */
const Drawers = () => (
  <>
    <Unit x0={A} x1={B - 0.4} />
    {[[7, 22.6], [22.6, 37.4], [37.4, LOW]].map(([a, b]) => (
      <g key={a}>
        <path d={front.rect(A, a, B - 0.4, b)} fill="#3D82F0" {...edge(1.2)} />
        <path d={front.line([[A + 2.4, a + 2.6], [A + 2.4, b - (b === LOW ? 3.8 : 2.4)], [B - 4, b - (b === LOW ? 3.8 : 2.4)]])} {...line(1, "#8FBBFF")} />
        <path d={cam.path([[A + 12, b - 5.6, FRONT + 1.6], [B - 12, b - 5.6, FRONT + 1.6]], true)} {...line(2.8)} /><path d={cam.path([[A + 12.2, b - 5.6, FRONT + 1.6], [B - 12.2, b - 5.6, FRONT + 1.6]], true)} {...line(1.2, STEEL_L)} />
      </g>
    ))}
    <Worktop x0={A - 0.6} x1={B - 0.2} />
  </>
);
const BOWL = top.round(C + 18.4, 10.4, C + 30.6, 28.6, 3);
/** Unit with the steel sink: bowl and ribbed drainer. */
const Basin = () => (
  <>
    <Unit x0={C} x1={D} />
    {[[C, (C + D) / 2], [(C + D) / 2, D]].map(([a, b], i) => (
      <g key={a}>
        <path d={front.rect(a, 7, b, LOW)} fill="#3D82F0" {...edge(1.2)} />
        <path d={front.line([[a + 2.4, 10.6], [a + 2.4, 48], [b - 2.8, 48]])} {...line(1, "#8FBBFF")} />
        <Knob x={i ? a + 5.6 : b - 3.4} y={35} z={FRONT + 1.4} high={9} />
      </g>
    ))}
    <Worktop x0={C} x1={D + 0.6} />
    <path d={top.round(C + 2.4, 6.6, D - 2, 32, 2.4)} fill={STEEL_L} {...edge(1.3)} />
    {range(5).map((i) => <path key={i} d={top.line([[C + 5, 11 + i * 4.2], [C + 14, 11 + i * 4.2]])} {...line(0.9, STEEL_D)} />)}
    <Own.clipPath id="bowl"><path d={BOWL} /></Own.clipPath>
    <Own.g clipPath="url(#bowl)">
      <path d={BOWL} fill={STEEL_D} />
      <path d={flat(LOW - 8).round(C + 18.4, 10.4, C + 30.6, 28.6, 3)} fill="#A9B4C4" />
      <path d={flat(LOW - 8).disc(C + 24.5, 20, 2, 2, 32)} fill="#4A5363" />
    </Own.g>
    <path d={BOWL} {...line(1.2)} />
  </>
);
/** Tap with one lever; the stream falls into the bowl. */
const TX = C + 24.5;
const Tap = ({ t }: { t: number }) => {
  const water = waterAt(t);
  const y = LOW + 3.4;
  const arch = cam.path([[TX, y + 1, 5], [TX, y + 13, 5], ...range(9).map((i): Vec3 => { const a = PI - (i / 8) * PI; return [TX, y + 13 + sin(a) * 6, 11 + cos(a) * 6]; }), [TX, y + 10, 17]], true);
  const [lx, ly] = cam.at([TX + 1.6, y + 5, 5]);
  return (
    <>
      <path d={top.disc(TX, 5.4, 3, 2.4, 36)} fill={STEEL} {...edge(1.1)} />
      {water > 0.02 && <><path d={cam.path([[TX, y + 10, 17], [TX, y + 10 - 12.6 * Math.min(1, water * 1.4), 17]], true)} {...line(1.9 * Math.min(1, water * 2), "#7CC4F5")} strokeLinecap="butt" /><path d={cam.path([[TX - 0.4, y + 9.4, 17], [TX - 0.4, y + 9.4 - 10 * water, 17]], true)} {...line(0.7 * water, PAPER)} /></>}
      <Rod d={arch} w={2.3} fill={STEEL} shine={PAPER} o={1.1} />
      <g transform={`translate(${lx.toFixed(2)} ${ly.toFixed(2)}) rotate(${(-22 * leverAt(t)).toFixed(2)})`}><path d="M0 0 L6 -1.4" {...line(3.4)} /><path d="M0 0 L6 -1.4" {...line(1.5, STEEL_L)} /></g>
    </>
  );
};
/** Cooker: glass with four rings, knobs, oven with its window. */
const [K0, K1] = [B + 0.4, C - 0.4];
const RINGS = [[B + 11.4, 11, 5.4], [B + 26.4, 11, 6], [B + 12, 26, 6.4], [B + 27.4, 26, 5.4]] as const;
const Cooker = ({ t }: { t: number }) => {
  const b = cam.box([K0, 0, 0], [K1, LOW + 3, FRONT + 1]);
  const face = upright(FRONT + 1);
  const heat = ovenAt(t);
  const pane = face.round(K0 + 5, 18, K1 - 5, 35, 1.8);
  return (
    <>
      <Solid outer={4} inner={1.3} sides={[{ d: b.right, fill: STEEL_D }, { d: b.top, fill: "#2B313C" }, { d: b.front, fill: "#E3E9F1" }]} />
      {RINGS.map(([x, z, r], i) => <g key={i}><path d={top.disc(x, z, r, r, 40)} fill={i === 2 ? tint("#39424F", "#E2543A", heat) : "#39424F"} stroke="#8D97A7" strokeWidth="0.8" /><path d={top.disc(x, z, r * 0.55, r * 0.55, 36)} fill="none" stroke={i === 2 ? tint("#6C7686", "#FFB37A", heat) : "#6C7686"} strokeWidth="0.7" /></g>)}
      {/* knobs and clock */}
      {[4.8, 10.4, 24.8, 30.4].map((x, i) => { const a = i === 1 ? heat * 2.2 : 0; return <g key={x}><path d={face.disc(K0 + x, 48, 2.2, 2.2, 36)} fill="#4A5363" {...edge(0.8)} /><path d={face.line([[K0 + x, 48], [K0 + x + sin(a) * 1.5, 48 + cos(a) * 1.5]])} {...line(0.8, PAPER)} /></g>; })}
      <path d={face.round(K0 + 14.2, 45.4, K0 + 21, 50.6, 0.8)} fill="#171D28" {...edge(0.8)} /><path d={face.line([[K0 + 15.9, 48], [K0 + 19.3, 48]])} {...line(1.1, tint("#4A5363", "#7BE3A6", heat))} />
      {/* oven */}
      <path d={face.rect(K0, 13, K1, 41.4)} fill="#C9D2DF" {...edge(1.2)} />
      <path d={pane} fill={tint("#2B313C", "#C65A24", heat)} />
      <Own.clipPath id="oven"><path d={pane} /></Own.clipPath>
      <Own.g clipPath="url(#oven)">
        <path d={face.draw(`M${K0 + 3} 17 V28 C${K0 + 9} 33.4 ${K1 - 9} 33.4 ${K1 - 3} 28 V17 Z`)} fill="#FFC45C" opacity={0.65 * heat} />
        <path d={face.line([[K0 + 5, 23], [K1 - 5, 23]])} {...line(0.9, tint("#5B6575", "#5C2A12", heat))} />
        <path d={face.draw(`M${K0 + 10} 23.6 C${K0 + 10} 30 ${K1 - 10} 30 ${K1 - 10} 23.6 Z`)} fill={tint("#4B3A30", "#D98A3D", heat)} {...edge(0.9)} />
        <path d={face.line([[K0 + 7, 21], [K0 + 13, 32]])} {...line(1.4, PAPER)} opacity="0.55" />
      </Own.g>
      <path d={pane} {...line(1.3)} />
      <path d={cam.path([[K0 + 6, 38.2, FRONT + 3.4], [K1 - 6, 38.2, FRONT + 3.4]], true)} {...line(3.2)} /><path d={cam.path([[K0 + 6.2, 38.2, FRONT + 3.4], [K1 - 6.2, 38.2, FRONT + 3.4]], true)} {...line(1.5, PAPER)} />
      <path d={face.rect(K0, 0, K1, 13)} fill="#C9D2DF" {...edge(1.1)} /><path d={face.line([[K0 + 12, 9.2], [K1 - 12, 9.2]])} {...line(1.2)} />
    </>
  );
};
const POT: Profile = [[0, 6.2], [0.8, 6.8], [9.6, 7]];
const LID: Profile = [[0, 7.4], [1, 7.4], [2.6, 4.6], [3.2, 1.4]];
const [PX, PZ] = [RINGS[2][0], RINGS[2][1]];
const Pot = ({ t }: { t: number }) => {
  const y = LOW + 3.6;
  const pot = cam.turned(POT, PX, PZ, y);
  const lid = cam.turned(LID, PX, PZ, y + 9.6 + lidAt(t));
  const handle = (s: 1 | -1) => { const [a, b] = [pot.spot(7.6, s > 0 ? 0 : 180), pot.spot(5, s > 0 ? 0 : 180)]; return `M${a[0].toFixed(2)} ${a[1].toFixed(2)} h${s * 3} v${(b[1] - a[1]).toFixed(2)} h${-s * 3}`; };
  const [kx, ky] = cam.at([PX, y + 14 + lidAt(t), PZ]);
  return (
    <>
      <path d={`${handle(1)} ${handle(-1)}`} {...line(3)} /><path d={`${handle(1)} ${handle(-1)}`} {...line(1.1, "#4A5363")} />
      <Body d={pot.outline} fill={RED} w={3} /><path d={pot.skin(-10, 40)} fill={RED_D} /><path d={pot.down(140, 1.6, 8.2, 0.9)} {...line(1.3, "#FF9A8F")} />
      <path d={pot.ring(9.6, 0.92)} fill="#4A5363" />
      <Body d={lid.outline} fill={STEEL} w={2.6} /><path d={lid.skin(-10, 40, 1, 3.2)} fill={STEEL_D} /><path d={lid.hoop(1, 100, 160, 0.86)} {...line(1, PAPER)} />
      <circle cx={kx} cy={ky} r="1.8" fill="#2B313C" {...edge(1.2)} />
    </>
  );
};
/** On the worktop: a board that leans on the tiles, a jar with spoons, a pot of herbs. */
const BOARD = roundedPoints(0, 0, 12, 20, 2);
const SPOONS: [number, number, string][] = [[-1.6, -8.8, "#C98F4C"], [0.4, -10.8, STEEL_L], [2, -8.2, "#E9BC7F"]];
const Things = ({ t }: { t: number }) => {
  const y = LOW + 3.4;
  const lean = cam.sheet([A + 3, y, 9], [1, 0, 0], [0, 0.96, -0.28]);
  const back = cam.sheet([A + 3, y, 7.4], [1, 0, 0], [0, 0.96, -0.28]);
  const jar = cam.turned([[0, 2.6], [6.4, 2.9]], A + 23, 11, y);
  const herb = cam.turned([[0, 2.6], [6, 3.6]], A + 9, 28.6, y);
  const [jx, jy] = jar.spot(6.4, 90, 0);
  const [hx, hy] = herb.spot(6, 90, 0);
  return (
    <>
      <path d={`${back.line(BOARD, false)} ${lean.line(BOARD, false)}`} fill={WOOD_D} {...edge(2.8)} /><path d={back.line(BOARD, false)} fill={WOOD_D} /><path d={lean.line(BOARD, false)} fill="#E9BC7F" {...edge(1.1)} />
      <path d={lean.disc(6, 16.6, 1.4, 1.4, 32)} fill={PAPER} {...edge(0.9)} />
      {[3.6, 8.4].map((u) => <path key={u} d={lean.line([[u, 3], [u, 12]])} {...line(0.8, "#C98F4C")} />)}
      {SPOONS.map(([u, v, fill]) => <g key={u}><path d={`M${jx} ${jy} L${jx + u} ${jy + v}`} {...line(2.2)} /><path d={`M${jx} ${jy} L${jx + u} ${jy + v}`} {...line(0.9, fill)} /><ellipse cx={jx + u} cy={jy + v - 1.4} rx="1.5" ry="2.2" fill={fill} {...edge(0.9)} /></g>)}
      <Body d={jar.outline} fill={YELLOW} w={2.6} /><path d={jar.hoop(4.4)} {...line(1, PAPER)} />
      {range(9).map((i) => { const a = -160 + i * 17.5; const r = 5.2 + (i % 3) * 1.5; const sway = 0.5 * sin(t / 22 + i); const [x, w] = [hx + cos((a * PI) / 180) * r * 0.86 + sway, hy + sin((a * PI) / 180) * r - 1]; return <g key={i}><path d={`M${hx} ${hy} L${x} ${w}`} {...line(0.9, GREEN_D)} /><ellipse cx={x} cy={w} rx="2.3" ry="1.7" fill={i % 2 ? GREEN : "#6CC26A"} {...edge(0.9)} transform={`rotate(${a + 90} ${x.toFixed(2)} ${w.toFixed(2)})`} /></g>; })}
      <Body d={herb.outline} fill="#D9743F" w={2.6} /><path d={herb.skin(0, 46)} fill="#A34E26" />
    </>
  );
};

/* ---------------------------------------------------------------- the carton */
const [X0, X1, Z0, Z1, HIGH] = [59, 76, 28, 45, 16];
const MOUTH = cam.at([(X0 + X1) / 2, HIGH - 4, (Z0 + Z1) / 2]);
const carton = cam.box([X0, 0, Z0], [X1, HIGH, Z1]);
const CartonBack = ({ t }: { t: number }) => {
  const a = ((250 * flapsAt(t)) * PI) / 180; // 0 = closed over the opening, then up and out
  const flap = (x: number, s: 1 | -1) => cam.path([[x, HIGH, Z0 + 0.4], [x, HIGH, Z1 - 0.4], [x + s * cos(a) * 8, HIGH + sin(a) * 8, Z1 - 0.4], [x + s * cos(a) * 8, HIGH + sin(a) * 8, Z0 + 0.4]]);
  return (
    <>
      <path d={ground.draw(`M${X0 - 5} ${Z1 + 1} H${X1 - 3} L${X1 + 2} ${Z0 + 2} H${X0 - 2} Z`)} fill={INK} opacity="0.17" />
      <path d={`${carton.right} ${carton.front} ${carton.top}`} fill={INK} {...edge(3.6)} />
      <path d={carton.top} fill="#6B4522" {...edge(1.1)} />
      <path d={flap(X0, 1)} fill="#E9BC7F" {...edge(1.8)} /><path d={flap(X1, -1)} fill="#C98F4C" {...edge(1.8)} />
    </>
  );
};
const CartonFront = () => {
  const face = upright(Z1);
  return (
    <>
      <path d={carton.right} fill="#A8713A" {...edge(1.2)} /><path d={carton.front} fill={CARD} {...edge(1.2)} />
      <path d={face.rect(X0 + 7, HIGH - 4.2, X0 + 10, HIGH - 0.8)} fill="#F2DDB2" />
      <g transform={words((X0 + X1) / 2, 5.6, Z1)}><Words size={6.2} fill="#5B3A1C">Küche</Words></g>
      <path d={face.line([[X0 + 4, 3], [X1 - 4, 3]])} {...line(0.9, "#8A5A2C")} />
    </>
  );
};

/* ---------------------------------------------------------------- all together */
type Part = { piece: Piece; middle: Vec3; Shape: React.FC<{ t: number }>; shade?: string };
const ORDER: Part[] = [
  { piece: "cups", middle: [(A + B) / 2, 102, 12], Shape: Cups, shade: wall.rect(A + 3, HIGH0 - 6, B + 4, HIGH0) },
  { piece: "hood", middle: [(B + C) / 2, 104, 12], Shape: Hood, shade: wall.rect(B + 4, HIGH0 - 6, C + 4, 87) },
  { piece: "glass", middle: [(C + D) / 2, 102, 12], Shape: Glass, shade: wall.draw(`M${C + 4} ${HIGH0 - 6} H${D + 6} V${HIGH1 - 6} H${D} V${HIGH0} H${C + 4} Z`) },
  { piece: "drawers", middle: [(A + B) / 2, 28, 18], Shape: Drawers },
  { piece: "cooker", middle: [(B + C) / 2, 28, 18], Shape: Cooker },
  { piece: "basin", middle: [(C + D) / 2, 28, 18], Shape: Basin, shade: ground.draw(`M${D} 0 H${D + 8} V30 L${D} 37 Z`) },
  { piece: "tap", middle: [TX, 62, 10], Shape: Tap },
  { piece: "pot", middle: [PX, 62, PZ], Shape: Pot },
  { piece: "board", middle: [A + 18, 64, 12], Shape: Things },
];
const Moving = ({ piece, middle, Shape, t }: Part & { t: number }) => {
  const own = cam.at(middle);
  const { size, x, y } = wayOf(piece, t, MOUTH, own);
  return <g transform={isThere(piece, t) ? undefined : `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${size.toFixed(4)}) translate(${(-own[0]).toFixed(2)} ${(-own[1]).toFixed(2)})`}><Shape t={t} /></g>;
};
export const KitchenetteObject: Draw = ({ t }) => {
  const shown = ORDER.filter(({ piece }) => isOut(piece, t));
  const [sx, sy] = cam.at([PX, LOW + 19.6, PZ]);
  return (
    <g opacity={ease(t, 0, 4)}>
      <Room t={t} />
      {shown.map(({ piece, shade }) => shade && <path key={piece} d={shade} fill={INK} opacity={0.16 * shadeOf(piece, t)} />)}
      {shown.filter(({ piece }) => isThere(piece, t)).map((part) => <Moving key={part.piece} {...part} t={t} />)}
      <Steam id="steam-a" from={[sx - 1.4, sy]} high={17} power={steamAt(t)} t={t} wide={1.9} tone="#9FB6CF" />
      <Steam id="steam-b" from={[sx + 3.4, sy + 1.6]} high={15} power={steamAt(t)} t={t + 40} wide={1.7} tone="#9FB6CF" />
      <CartonBack t={t} />
      {shown.filter(({ piece }) => isRising(piece, t)).map((part) => <Moving key={part.piece} {...part} t={t} />)}
      <CartonFront />
      {shown.filter(({ piece }) => !isThere(piece, t) && !isRising(piece, t)).map((part) => <Moving key={part.piece} {...part} t={t} />)}
    </g>
  );
};
