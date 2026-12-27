import { useId } from "react";
import { Body, Solid, edge, line } from "./homeDrawing";
import { type Spot, look, roundedPoints, trace } from "./homeSpace";
import { type Draw, GREEN, GREEN_D, INK, PAPER, RED, YELLOW, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { DRAIN_PUFFS, PUFFS, alarmAt, burntAt, chamberSmoke, coilGlow, drainWay, handleTurn, lampAt, popAt, puffWay, soundWay, tiltAt } from "./smokedetectorMotion";
import { soften, tint } from "./softSteps";

/**
 * Smoke detector on the ceiling of a one-room flat, cut open in the plane z = 0: base plate with screws, board, battery, sounder and the
 * dark chamber with beam and receiver. Below it a sideboard with a toaster, a window that can be tilted, a radiator. The eye is at half
 * height, so one sees the ceiling from below and the sideboard from above. The movement is in smokedetectorMotion.ts.
 */
const cam = look({ yaw: -13, pitch: 0, distance: 290, zoom: 0.96, target: [0, 0, 0], place: [99, 97.6] });
const { sin, cos, PI, min, max } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const WALL = -44;
const [LEFT, RIGHT, CEILING, FLOOR] = [-80, 80, 68, -84];
const STEEL = { light: "#EDF1F6", middle: "#C3CBD7", dark: "#8D97A7" };
const WOOD = { light: "#E9C693", middle: "#D39A58", dark: "#A8713A" };
/** Upright sheets that look at us, with their y upwards. */
const upright = (z: number) => cam.sheet([0, 0, z], [1, 0, 0], [0, 1, 0]);
const cut = upright(0);
const wall = upright(WALL);

/* ---------------------------------------------------------------- the room */
const back = cam.box([LEFT, FLOOR, WALL - 5], [RIGHT, CEILING, WALL]);
const slab = cam.box([LEFT, CEILING, WALL - 5], [RIGHT, CEILING + 11, 0]);
const under = cam.path([[LEFT, CEILING, 0], [RIGHT, CEILING, 0], [RIGHT, CEILING, WALL], [LEFT, CEILING, WALL]]);
const floor = cam.box([LEFT, FLOOR - 5, WALL - 5], [RIGHT, FLOOR, 0]);
const Room = () => (
  <>
    <Solid outer={5} inner={1.6} sides={[
      { d: back.left, fill: "#B9C7DB" }, { d: back.front, fill: "#D9E4F2" }, { d: slab.left, fill: "#A7AEBA" }, { d: under, fill: "#C9D3E1" }, { d: slab.front, fill: "#C4CAD4" },
      { d: floor.left, fill: WOOD.dark }, { d: floor.top, fill: WOOD.light }, { d: floor.front, fill: WOOD.middle }]} />
    {/* the ceiling is cut: concrete with stones and two rods of steel */}
    {range(26).map((i) => { const [x, y] = [LEFT + 5 + i * 6 + ((i * 7) % 3), CEILING + 2.4 + ((i * 5) % 7)]; return <path key={i} d={cut.disc(x, y, 0.7 + ((i * 3) % 4) * 0.22, 0.6 + ((i * 5) % 3) * 0.2, 32)} fill={i % 3 ? "#9AA3B1" : "#E4E8EE"} />; })}
    {[-62, 62].map((x) => <path key={x} d={cut.disc(x, CEILING + 5.6, 1.6, 1.6, 32)} fill="#7B8798" {...edge(0.9)} />)}
    <path d={wall.rect(LEFT, FLOOR, RIGHT, FLOOR + 4.6)} fill={PAPER} {...edge(1)} />
    {[-33, -22, -11].map((z) => <path key={z} d={cam.path([[LEFT + 1.4, FLOOR, z], [RIGHT - 4, FLOOR, z]], true)} {...line(0.7, WOOD.dark)} />)}
  </>
);

/* ---------------------------------------------------------------- window and radiator */
const [W0, W1, WY0, WY1] = [-73, -33, -32, 24];
const Window = ({ t, id }: { t: number; id: string }) => {
  const lean = 0.44 * tiltAt(t);
  // the sash turns about its lower edge into the room
  const sash = cam.sheet([0, WY0 + 1, WALL + 0.8], [1, 0, 0], [0, cos(lean), sin(lean)]);
  const high = WY1 - WY0 + 0.4; // it laps over the frame, so no gap is seen while it is closed
  const frame = `${sash.round(W0 - 0.9, 0, W1 + 0.9, high, 1)} ${sash.round(W0 + 5, 5, W1 - 5, high - 5, 0.6)}`;
  const glass = sash.round(W0 + 5, 5, W1 - 5, high - 5, 0.6);
  const edgeTop = cam.path([sash.to(W0 - 0.9, high), sash.to(W1 + 0.9, high), [W1 + 0.4, WY1 + 0.4, WALL + 0.4], [W0 - 0.4, WY1 + 0.4, WALL + 0.4]]);
  // we stand further left: through the wedge at the left side one looks out into the open air
  const wedge = cam.path([sash.to(W0 - 0.9, 0), sash.to(W0 - 0.9, high), [W0 - 0.9, WY1 + 0.4, WALL + 0.4]]);
  const drift = 5 * sin(t / 90);
  const [hx, hy] = [W1 - 2, high / 2];
  const turn = PI * handleTurn(t);
  const [ax, ay] = [hx + 6 * sin(turn) * 0.9, hy - 6.4 * cos(turn)];
  const sill = cam.box([W0 - 4, WY0 - 4, WALL], [W1 + 4, WY0, WALL + 9]);
  return (
    <>
      <path d={wall.rect(W0 - 3.4, WY0 - 1, W1 + 3.4, WY1 + 3.4)} fill={PAPER} {...edge(2)} />
      <clipPath id={id}><path d={wall.rect(W0, WY0, W1, WY1)} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <path d={wall.rect(W0, WY0, W1, WY1)} fill="#8CC6F7" />
        <path d={wall.draw(`M${-66 + drift} 6 C${-68 + drift} 10 ${-63 + drift} 13 ${-60 + drift} 11 C${-58 + drift} 16 ${-50 + drift} 15 ${-49 + drift} 11 C${-45 + drift} 12 ${-43 + drift} 7 ${-46 + drift} 6 Z`)} fill={PAPER} />
        <path d={wall.draw("M-76 -20 L-64 -6 L-52 -20 Z")} fill="#D2553F" {...edge(1)} />
        <path d={wall.rect(-73, -34, -55, -20)} fill="#F3DDB0" {...edge(1)} />
        <path d={wall.rect(-67, -29, -61, -23)} fill="#7FA6D8" {...edge(0.8)} />
        <path d={wall.draw("M-54 -34 C-56 -24 -49 -16 -44 -18 C-38 -20 -32 -14 -30 -34 Z")} fill={GREEN} {...edge(1)} />
        <path d={wall.draw("M-46 -34 C-45 -28 -38 -26 -32 -27 V-34 Z")} fill={GREEN_D} />
      </g>
      <path d={wall.rect(W0, WY0, W1, WY1)} {...line(0.9)} />
      <path d={edgeTop} fill="#AEB9C9" {...edge(0.9)} />
      <path d={wedge} fill="#6FB1EA" {...edge(0.9)} />
      <path d={glass} fill="#DDF0FF" opacity="0.22" />
      <path d={sash.line([[W0 + 22, 23], [W0 + 27, 28]])} {...line(1.4, PAPER)} />
      <path d={sash.line([[W0 + 23, 17], [W0 + 33, 27]])} {...line(1.4, PAPER)} />
      <path d={frame} fill="#F7FAFD" fillRule="evenodd" {...edge(1.1)} />
      <path d={sash.line([[W0 + 2.8, 1.6], [W1 - 2.8, 1.6]])} {...line(0.9, "#CBD5E2")} />
      <path d={sash.round(hx - 1.2, hy - 2.6, hx + 1.2, hy + 2.6, 0.8)} fill={STEEL.middle} {...edge(0.9)} />
      <path d={sash.line([[hx, hy], [ax, ay]])} {...line(3.4)} />
      <path d={sash.line([[hx, hy], [ax, ay]])} {...line(1.7, STEEL.light)} />
      <Solid outer={3} inner={1.1} sides={[{ d: sill.left, fill: "#C5CFDC" }, { d: sill.front, fill: "#DCE4EE" }, { d: sill.top, fill: PAPER }]} />
    </>
  );
};
const Radiator = () => {
  const [z, low, high] = [WALL + 8, -76, -43];
  const pipe = cam.path([[-71, low + 3, z - 4], [-76, low + 3, z - 4], [-76, FLOOR + 1.4, z - 4]], true);
  return (
    <>
      <path d={pipe} {...line(3.4)} /><path d={pipe} {...line(1.6, STEEL.middle)} />
      <path d={upright(z - 4).round(-78.2, FLOOR - 0.6, -73.8, FLOOR + 1.6, 0.8)} fill={PAPER} {...edge(1)} />
      <path d={upright(z).rect(-70, low, -30.6, high)} fill="#94A1B4" {...edge(2.4)} />
      {range(7).map((i) => {
        const rib = cam.box([-70 + i * 5.7, low, z - 5], [-65.8 + i * 5.7, high, z]);
        return <g key={i}><path d={rib.front} fill="#F1F5FA" {...edge(0.7)} /><path d={upright(z).line([[-66.9 + i * 5.7, low + 1.4], [-66.9 + i * 5.7, high - 1.4]])} {...line(1, "#B4C0D0")} /></g>;
      })}
      {[low + 5, high - 5].map((y) => <path key={y} d={upright(z).line([[-69, y], [-33, y]])} {...line(0.8, "#9FACBE")} />)}
      <path d={upright(z).disc(-29.6, high - 5, 2.7, 2.7, 36)} fill={PAPER} {...edge(1.3)} />
      <path d={upright(z).line([[-29.6, high - 5], [-28.4, high - 3.6]])} {...line(0.8, RED)} />
    </>
  );
};

/* ---------------------------------------------------------------- sideboard, picture, cup */
const [TOP, S0, S1, S_NEAR] = [-51, -19, 77, -7];
const board = cam.box([S0 - 1.6, TOP - 3, WALL + 1], [S1 + 1.2, TOP, S_NEAR + 1.4]);
const chest = cam.box([S0, FLOOR + 5, WALL + 1], [S1, TOP - 3, S_NEAR]);
const front = upright(S_NEAR);
const surface = cam.sheet([0, TOP, 0], [1, 0, 0], [0, 0, 1]);
const Sideboard = () => (
  <>
    <path d={cam.path([[S0 + 1, FLOOR, S_NEAR + 2], [S1 - 3, FLOOR, S_NEAR + 2], [S1 - 3, FLOOR, WALL + 2], [S0 - 5, FLOOR, WALL + 2]])} fill={INK} opacity="0.18" />
    {[S0 + 4, S1 - 7].map((x) => { const leg = cam.box([x, FLOOR, S_NEAR - 4], [x + 3.4, FLOOR + 6, S_NEAR - 1]); return <Solid key={x} outer={2.8} inner={0.9} sides={[{ d: leg.left, fill: WOOD.middle }, { d: leg.front, fill: WOOD.dark }]} />; })}
    <Solid outer={3.6} inner={1.2} sides={[{ d: chest.left, fill: WOOD.dark }, { d: chest.front, fill: WOOD.middle }]} />
    {[0, 1, 2].map((i) => {
      const [x0, x1] = [S0 + 2.4 + i * 30.8, S0 + 30.8 + i * 30.8];
      return (
        <g key={i}>
          <path d={front.round(x0, FLOOR + 7.4, x1, TOP - 5.4, 1)} fill={i === 1 ? "#3F7BE0" : "#F4E3C6"} {...edge(1.1)} />
          <path d={front.line([[x0 + 1.6, FLOOR + 9.4], [x0 + 1.6, TOP - 7.2], [x1 - 1.8, TOP - 7.2]])} {...line(0.8, i === 1 ? "#8FB6F7" : PAPER)} />
          <path d={front.disc(i === 2 ? x0 + 4 : x1 - 4, -68, 1.5, 1.5, 32)} fill={YELLOW} {...edge(0.9)} />
        </g>
      );
    })}
    <Solid outer={3.6} inner={1.2} sides={[{ d: board.left, fill: WOOD.dark }, { d: board.front, fill: WOOD.middle }, { d: board.top, fill: WOOD.light }]} />
  </>
);
const Picture = () => (
  <>
    <path d={wall.rect(21, -16, 61, 18)} fill={INK} opacity="0.16" />
    <path d={wall.rect(19, -14, 59, 20)} fill={WOOD.middle} {...edge(2.6)} />
    <path d={wall.rect(22, -11, 56, 17)} fill={PAPER} {...edge(1)} />
    <path d={wall.rect(25, -8, 53, 14)} fill="#FFE3A6" />
    <path d={wall.disc(45, 7.6, 3, 3, 36)} fill="#FF9F5A" />
    <path d={wall.draw("M25 -2 L33 7 L38 1 L43 5 L53 -3 V-8 H25 Z")} fill="#6C93C9" />
    <path d={wall.draw("M30.4 4 L33 7 L35.4 4.1 L33.6 4.8 L32.4 3.6 Z")} fill={PAPER} />
    <path d={wall.draw("M25 -4 C32 -1 42 -7 53 -4 V-8 H25 Z")} fill={GREEN_D} />
    <path d={wall.rect(25, -8, 53, 14)} {...line(0.9)} />
  </>
);
const [CX, CZ] = [-9.4, -15];
const Cup = ({ t, id }: { t: number; id: string }) => {
  const circle = (y: number, r: number) => trace(range(40).map((i): Spot => cam.at([CX + cos((i * PI) / 20) * r, y, CZ + sin((i * PI) / 20) * r])));
  const points = [[TOP + 0.4, 3.8], [TOP + 10, 4.6]].flatMap(([y, r]) => range(40).map((i): Vec3 => [CX + cos((i * PI) / 20) * r, y, CZ + sin((i * PI) / 20) * r]));
  const side = upright(CZ);
  const [x, y] = cam.at([CX, TOP + 11, CZ]);
  const steps = range(21).map((i) => i / 20);
  const middle = (s: number) => x + sin(s * 5 - t / 13) * (0.4 + 2 * s);
  const wide = (s: number) => 0.3 + 1.7 * sin(PI * s ** 0.8);
  return (
    <>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y} x2="0" y2={y - 20}>
        <stop offset="0" stopColor={PAPER} stopOpacity="0" /><stop offset="0.35" stopColor={PAPER} stopOpacity="0.9" /><stop offset="1" stopColor={PAPER} stopOpacity="0" />
      </linearGradient>
      <path d={trace([...steps.map((s): Spot => [middle(s) - wide(s), y - s * 20]), ...steps.map((s): Spot => [middle(s) + wide(s), y - s * 20]).reverse()])} fill={`url(#${id})`} />
      <path d={surface.disc(CX + 2, CZ + 1, 6, 6)} fill={INK} opacity="0.2" />
      <path d={side.draw(`M${CX - 4} ${TOP + 8} C${CX - 9} ${TOP + 9} ${CX - 9} ${TOP + 2} ${CX - 4} ${TOP + 3}`)} {...line(3.4)} />
      <path d={side.draw(`M${CX - 4} ${TOP + 8} C${CX - 9} ${TOP + 9} ${CX - 9} ${TOP + 2} ${CX - 4} ${TOP + 3}`)} {...line(1.4, RED)} />
      <Body d={cam.silhouette(points)} fill={RED} w={3} />
      <path d={side.line([[CX - 2.8, TOP + 2.4], [CX - 3.2, TOP + 7.6]])} {...line(1, "#FF9A9A")} />
      <path d={circle(TOP + 10, 4.6)} fill="#5B3A22" {...edge(0.9)} />
    </>
  );
};

/* ---------------------------------------------------------------- toaster */
const [T0, T1, T_LOW, T_HIGH, T_BACK, T_NEAR] = [6, 50, TOP + 1.6, -23, -33, -11];
const face = upright(T_NEAR);
const shell = roundedPoints(T0, T_LOW, T1, T_HIGH, [2, 2, 8, 8]);
const toaster = cam.silhouette([T_BACK, T_NEAR].flatMap((z) => shell.map(([x, y]): Vec3 => [x, y, z])));
/** A slice stands in its slot; its lower part is hidden by the toaster that is drawn after it. */
const Slice = ({ z, up, burnt }: { z: number; up: number; burnt: number }) => {
  const d = (at: number, grow = 0) => upright(at).draw(`M${14 - grow} -44 V${-24 + up} C${10 - grow} ${-19 + up} ${14 - grow} ${-14.4 + up + grow} 19 ${-15 + up + grow} H35 C${40 + grow} ${-14.4 + up + grow} ${44 + grow} ${-19 + up} ${40 + grow} ${-24 + up} V-44 Z`);
  return (
    <>
      <path d={`${d(z - 3)} ${d(z)}`} fill={INK} {...edge(2.8)} />
      <path d={d(z - 3)} fill={tint("#A8642C", "#2E2019", burnt)} />
      <path d={d(z)} fill={tint("#B87333", "#33241C", burnt)} {...edge(0.7)} />
      <path d={upright(z).draw(`M16.4 -44 V${-24.4 + up} C13.6 ${-19.6 + up} 16 ${-16.8 + up} 19.6 ${-17 + up} H34.4 C38 ${-16.8 + up} 40.4 ${-19.6 + up} 37.6 ${-24.4 + up} V-44 Z`)} fill={tint("#F2C47C", "#6B4527", burnt)} />
      {[[20, -20, 1.5], [27, -19, 1.1], [33.4, -21, 1.6], [24, -23.4, 1], [30, -24, 1.3], [36, -25, 0.9], [18, -25, 1.1]].map(([x, y, r]) => <path key={x} d={upright(z).disc(x, y + up, r, r * 0.7, 32)} fill={tint("#D99A4E", "#3A2519", burnt)} />)}
    </>
  );
};
const Toaster = ({ t }: { t: number }) => {
  const up = 12.5 * popAt(t);
  const glow = coilGlow(t);
  const lever = -42 + 11 * popAt(t);
  return (
    <>
      <path d={wall.round(66, -36, 76, -26, 1.6)} fill={PAPER} {...edge(1.5)} />
      <path d={wall.disc(71, -31, 3.6, 3.6, 40)} fill="#D5DDE8" {...edge(0.8)} />
      <path d={cam.path([[50, -44, -24], [55, -46, -28], [60, -44, -34], [66, -38, -40], [71, -31, WALL]], true)} {...line(2.4)} />
      <path d={wall.disc(71, -31, 2.2, 2.2, 36)} fill="#3C4452" {...edge(0.9)} />
      <path d={surface.draw(`M${T0 + 3} ${T_NEAR + 2} H${T1 + 4} L${T1 + 6} ${T_BACK + 2} H${T0 + 2} Z`)} fill={INK} opacity="0.22" />
      {[T0 + 5, T1 - 8].map((x) => { const foot = cam.box([x, TOP, T_NEAR - 4], [x + 4, TOP + 2, T_NEAR - 1]); return <path key={x} d={foot.front} fill={INK} {...edge(1.4)} />; })}
      <Slice z={-26} up={up} burnt={burntAt(t)} />
      <Slice z={-17} up={up} burnt={burntAt(t)} />
      <path d={toaster} fill={INK} {...edge(3.4)} />
      <path d={toaster} fill="#F6F8FB" />
      <path d={cam.path([[T0 + 9, T_HIGH + 0.2, -22], [T1 - 9, T_HIGH + 0.2, -22]], true)} {...line(1, tint("#59606C", "#FF7A2E", glow))} />
      <path d={face.line(shell, false)} fill={STEEL.middle} {...edge(1.2)} />
      <path d={face.round(T0 + 0.6, T_LOW + 0.6, T1 - 0.6, T_LOW + 5, 1.4)} fill="#3C4452" />
      <path d={face.draw(`M${T0 + 2} ${T_LOW + 8} V${T_HIGH - 8} C${T0 + 2} ${T_HIGH - 3} ${T0 + 5} ${T_HIGH - 1.6} ${T0 + 8} ${T_HIGH - 1.6} H${T0 + 16} L${T0 + 8} ${T_LOW + 8} Z`)} fill={STEEL.light} />
      {[0, 1, 2].map((i) => <path key={i} d={face.line([[T0 + 13, -40 + i * 4], [T1 - 14, -40 + i * 4]])} {...line(0.9, STEEL.dark)} />)}
      {/* lever in its slit and the dial under it */}
      <path d={face.line([[T1 - 6, -42], [T1 - 6, -29]])} {...line(1.8)} />
      <path d={face.line([[T1 - 8.6, lever], [T1 - 3.4, lever]])} {...line(4.2)} />
      <path d={face.line([[T1 - 8.6, lever], [T1 - 3.4, lever]])} {...line(2.2, RED)} />
      <path d={face.disc(T0 + 7.4, -39, 2.6, 2.6, 36)} fill="#3C4452" {...edge(0.9)} />
      <path d={face.line([[T0 + 7.4, -39], [T0 + 8.8, -37.4]])} {...line(0.8, PAPER)} />
    </>
  );
};

/* ---------------------------------------------------------------- the detector, cut open */
const ring = (y: number, r: number) => range(33).map((i): Vec3 => [cos((i * PI) / 32) * r, y, -sin((i * PI) / 32) * r]);
/** Side line of its body: nearly upright down to the slots, then one round bend into the flat bottom (the same bend as BOWL below). */
const PROFILE: [number, number][] = [[CEILING, 47.8], [58, 47.6], ...range(13).map((i): [number, number] => { const s = i / 12; const mix = (a: number, b: number, c: number, d: number) => a * (1 - s) ** 3 + 3 * b * s * (1 - s) ** 2 + 3 * c * s * s * (1 - s) + d * s ** 3; return [mix(48, 41, 31.6, 31.6), mix(47.3, 47.3, 43, 31)]; })];
const half = cam.silhouette(PROFILE.flatMap(([y, r]) => ring(y, r)));
const bottom = cam.path(ring(31.6, 31));
const BOWL = "M-46.9 47 C-46.9 41 -43 32 -31 32 H31 C43 32 46.9 41 46.9 47 H44.2 C44 41.6 41 35 31 34.6 H-31 C-41 35 -44 41.6 -44.2 47 Z";
/** One upright bent slat of the labyrinth: light cannot pass it in a straight line, smoke can. */
const slats = (side: 1 | -1) => [38.6, 43, 47.4, 51.8].map((y) => `M${side * 18} ${y} L${side * 14.6} ${y + 1.9} L${side * 18} ${y + 3.8}`);
const GRAINS = range(22).map((i): [number, number, number] => [-11 + ((i * 37) % 100) * 0.24, 38.6 + ((i * 61) % 100) * 0.155, 0.45 + ((i * 7) % 4) * 0.16]);
const Detector = ({ t, id }: { t: number; id: string }) => {
  const [smoke, alarm, lamp] = [chamberSmoke(t), alarmAt(t), lampAt(t)];
  const [lx, ly] = cut.on(25, 31);
  return (
    <>
      <path d={cut.draw("M-54 68 C-40 65 40 65 54 68 Z")} fill={INK} opacity="0.12" />
      {/* light of the lamp on the wall behind it: under the lines, so they stay black */}
      <radialGradient id={id}><stop offset="0.3" stopColor="#FF5146" stopOpacity="0.75" /><stop offset="1" stopColor="#FF5146" stopOpacity="0" /></radialGradient>
      <circle cx={lx} cy={ly} r="15" fill={`url(#${id})`} opacity={lamp} />
      <path d={half} fill={INK} {...edge(3.6)} />
      <path d={half} fill="#D5DDE8" />
      <path d={bottom} fill="#B4C0D0" />
      {/* screws in their plugs, up into the ceiling */}
      {[-33, 33].map((x) => (
        <g key={x}>
          <path d={cut.round(x - 2.2, 68, x + 2.2, 77, 1)} fill="#E2574C" {...edge(0.9)} />
          <path d={cut.line([[x, 64.6], [x, 75.4]])} {...line(1.5, STEEL.light)} />
          {range(4).map((i) => <path key={i} d={cut.line([[x - 0.9, 69.6 + i * 1.7], [x + 0.9, 70.2 + i * 1.7]])} {...line(0.5, STEEL.dark)} />)}
        </g>
      ))}
      {/* what one sees in its back half: the inner wall with its slots */}
      <path d={cut.draw("M-46 64 V46 C-45 38 -41 33 -31 33 H31 C41 33 45 38 46 46 V64 Z")} fill="#515C6D" />
      <path d={cut.rect(-45.4, 47, 45.4, 56)} fill="#39424F" />
      {range(11).map((i) => <path key={i} d={cut.line([[-40 + i * 8, 47], [-40 + i * 8, 56]])} {...line(1.6, "#6D798B")} />)}
      {/* base plate, upper edge and lower bowl: their cut faces */}
      <path d={cut.round(-47.3, 64, 47.3, 68, 0.8)} fill="#F7FAFD" {...edge(1.2)} />
      {[-33, 33].map((x) => <path key={x} d={cut.round(x - 2.6, 62.6, x + 2.6, 64.4, 0.6)} fill={STEEL.middle} {...edge(0.8)} />)}
      {[-1, 1].map((s) => <path key={s} d={cut.draw(`M${s * 47.2} 64 V56.4 H${s * 44.4} V64 Z`)} fill="#F7FAFD" {...edge(1.2)} />)}
      {/* board with its parts */}
      <path d={cut.rect(-43, 58, 43, 60.4)} fill="#2FA866" {...edge(0.9)} />
      <path d={cut.line([[8.6, 59.2], [-29, 59.2]])} {...line(0.8, tint("#1C7A47", "#FFE27A", alarm))} />
      {[[-14, 5], [22, 4], [30, 6]].map(([x, w]) => <path key={x} d={cut.rect(x, 60.4, x + w, 62.6)} fill="#2B313C" {...edge(0.7)} />)}
      {[-22, 14].map((x) => <path key={x} d={cut.round(x, 60.4, x + 2.6, 63.2, 0.8)} fill="#7FB2F5" {...edge(0.7)} />)}
      {/* sounder: a brass disc over a cup, wires to the board */}
      <path d={cut.line([[-34, 47], [-34.6, 58]])} {...line(1.1, RED)} />
      <path d={cut.line([[-25, 47], [-24.6, 58]])} {...line(1.1, INK)} />
      <path d={cut.round(-39, 36.6, -21, 47, 1.6)} fill="#E8EDF4" {...edge(1.1)} />
      <path d={cut.round(-37, 36.6, -23, 43.4, 1)} fill="#39424F" />
      <path d={cut.rect(-38, 43.4 + 0.35 * alarm * sin(t / 2.6), -22, 45.6 + 0.35 * alarm * sin(t / 2.6))} fill="#FFC93C" {...edge(0.8)} />
      {/* battery */}
      <path d={cut.round(21.4, 40, 38.4, 53, 1.8)} fill="#3F7BE0" {...edge(1.2)} />
      <path d={cut.rect(33, 40.5, 36, 52.5)} fill={YELLOW} />
      <path d={cut.line([[23.6, 50.6], [31, 50.6]])} {...line(1.1, "#A9C8FB")} />
      <path d={cut.line([[25, 45.6], [29.4, 45.6]])} {...line(1.1, PAPER)} /><path d={cut.line([[27.2, 43.4], [27.2, 47.8]])} {...line(1.1, PAPER)} />
      <path d={cut.line([[29.6, 53], [29.6, 58]])} {...line(1.1, RED)} />
      {/* the dark chamber */}
      <path d={cut.round(-19, 36.4, 19, 57.6, 1.6)} fill="#171D28" {...edge(1.4)} />
      <path d={cut.draw("M-6.4 41 L17.6 44.2 V50 L-6.4 42.4 Z")} fill="#FF5146" opacity={0.42 + 0.3 * smoke} />
      {[-1, 1].flatMap((s) => slats(s as 1 | -1)).map((d) => <path key={d} d={cut.draw(d)} {...line(1.2, "#66738A")} />)}
      {GRAINS.map(([x, y, r], i) => {
        const [u, v] = [x + 1.6 * sin(t / 23 + i), y + 1.2 * sin(t / 19 + i * 2.3)];
        // a grain gets bright softly while it drifts through the beam
        const lit = soften(v, 40.2 + (u + 6) * 0.12, 41.4 + (u + 6) * 0.12) * (1 - soften(v, 42 + (u + 6) * 0.3, 43.2 + (u + 6) * 0.3)) * soften(u, -7, -5);
        return <path key={i} d={cut.disc(u, v, r * smoke, r * smoke, 32)} fill={tint("#8E9AAD", "#FFD0C9", lit)} />;
      })}
      {[[1, 43.2], [4, 44], [7, 44.6]].map(([x, y]) => <path key={x} d={cut.line([[x, y], [8.2 + (x - 4) * 0.25, 53]])} {...line(0.7, "#FF8A7F")} opacity={smoke} />)}
      {/* wall that keeps the beam away from the receiver */}
      <path d={cut.rect(-1.6, 49, 0.4, 57)} fill="#66738A" {...edge(0.6)} />
      <path d={cut.draw("M-13.6 39 H-9 C-6 39.4 -6 43.6 -9 44 H-13.6 Z")} fill="#FF8A7F" {...edge(0.9)} />
      <path d={cut.draw("M5 57 V54.6 C5.4 52.2 11 52.2 11.4 54.6 V57 Z")} fill={tint("#9DB7E8", "#FFE27A", smoke)} {...edge(0.9)} />
      <path d={cut.draw(BOWL)} fill="#F7FAFD" {...edge(1)} />
      {/* openings for the sound, test button, lamp */}
      {[-35, -31.4, -27.8, -24.2].map((x) => <path key={x} d={cut.line([[x, 32.2], [x, 34]])} {...line(1.5, "#39424F")} />)}
      <path d={cut.round(-9, 29.4, 9, 33.4, 1.4)} fill="#C3D3EA" {...edge(1.2)} />
      <path d={cut.draw("M21.6 33.4 V31 C22 28 28 28 28.4 31 V33.4 Z")} fill={tint("#8E2A2A", "#FF4A40", max(lamp, 0))} {...edge(1.1)} />
      <path d={cut.line([[23.6, 31.6], [23.9, 30.6]])} {...line(0.7, "#FFD0C9")} />
    </>
  );
};
/** Rings of sound from the openings under the sounder: they run outwards, thin out and are gone before the edge of the room. */
const Sound = ({ t }: { t: number }) => {
  const power = alarmAt(t);
  if (power <= 0) return null;
  return (
    <>
      {range(3).map((i) => {
        const way = soundWay(i, t);
        const r = 6 + 17 * way;
        const w = 2.3 * power * sin(PI * way) ** 0.7;
        return <path key={i} d={cut.arc(-45, 40, r, 176, 244)} {...line(w, RED)} opacity={soften(w, 0, 1)} />;
      })}
    </>
  );
};

/* ---------------------------------------------------------------- smoke */
/** A soft bend through points in space, 0 .. 1. */
const bend = (points: Vec3[]) => (s: number): Vec3 => {
  const [k, u] = [min(points.length - 2, Math.floor(s * (points.length - 1))), 0];
  const f = s * (points.length - 1) - k + u;
  const p = (i: number) => points[max(0, min(points.length - 1, i))];
  const mix = (n: number) => { const [a, b, c, d] = [p(k - 1)[n], p(k)[n], p(k + 1)[n], p(k + 2)[n]]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); };
  return [mix(0), mix(1), mix(2)];
};
/** Smoke rises first, then creeps along under the detector and the ceiling into the slots; more of it goes to the left. */
const RISING = [
  bend([[22, -24, -22], [20, -4, -18], [12, 14, -12], [-14, 25, -8], [-42, 27, -6], [-59, 42, -5], [-57, 57, -4], [-45, 52, -2]]),
  bend([[32, -24, -22], [33, -6, -18], [28, 10, -14], [38, 23, -9], [49, 33, -6], [51, 44, -4], [45, 51, -2]]),
  bend([[27, -24, -18], [28, -8, -16], [18, 8, -12], [-2, 22, -9], [-30, 27, -7], [-52, 36, -5], [-55, 50, -4], [-45, 52, -2]]),
];
/** Out through the gap at the upper edge of the tilted sash. */
const DRAIN = [
  bend([[4, 24, -10], [-16, 24, -14], [-34, 25, -20], [-48, 27, -28], [-54, 26, -40]]),
  bend([[-8, 21, -12], [-26, 22, -16], [-42, 25, -24], [-58, 27, -32], [-62, 26, -40]]),
];
/** Puffs without any edge: each one comes softly, grows on its way, gets small where it is drawn in and fades. Together they are one veil. */
const Puffs = ({ ways, way, count, t, id, strength = 1, fadeFrom = 0.84 }: { strength?: number; fadeFrom?: number; ways: ((s: number) => Vec3)[]; way: (i: number) => number; count: number; t: number; id: string }) => (
  <>
    <radialGradient id={id}>
      <stop offset="0" stopColor="#8391A6" stopOpacity="0.42" /><stop offset="0.5" stopColor="#8D9AAD" stopOpacity="0.25" /><stop offset="1" stopColor="#97A2B3" stopOpacity="0" />
    </radialGradient>
    {range(count).map((i) => {
      const s = way(i);
      const power = strength * soften(s, 0, 0.05) * (1 - soften(s, fadeFrom, 1));
      const [x, y] = cam.at(ways[[0, 1, 2, 0, 2][i % 5] % ways.length](s));
      // neighbours lie close together, so the stream sways as one
      const beside = 2.4 * sin(i * 0.21 + t / 26) * soften(s, 0, 0.3) * (1 - soften(s, 0.7, 0.95));
      const r = (3.4 + 6 * soften(s, 0, 0.6)) * (1 - 0.62 * soften(s, 0.66, 1)) * (0.84 + 0.16 * sin(i * 0.47));
      return <circle key={i} cx={x + beside} cy={y + 0.6 * beside} r={r} fill={`url(#${id})`} opacity={power} />;
    })}
  </>
);

/* ---------------------------------------------------------------- all together */
export const SmokedetectorObject: Draw = ({ t }) => {
  const id = useId();
  return (
    <g opacity={ease(t, 0, 5)}>
      <Room />
      <Window t={t} id={`${id}view`} />
      <Radiator />
      <Picture />
      <Sideboard />
      <Puffs ways={DRAIN} way={(i) => drainWay(i, t)} count={DRAIN_PUFFS} t={t} id={`${id}drain`} strength={0.6} fadeFrom={0.45} />
      <Toaster t={t} />
      <Cup t={t} id={`${id}steam`} />
      <Puffs ways={RISING} way={(i) => puffWay(i, t)} count={PUFFS} t={t} id={`${id}smoke`} />
      <Detector t={t} id={`${id}lamp`} />
      <Sound t={t} />
    </g>
  );
};
