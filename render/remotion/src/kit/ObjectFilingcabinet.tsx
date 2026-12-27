import React from "react";
import { BLUE, BLUE_D, type Draw, GREY, INK, PAPER, PAPER_D, RED, back, ease } from "./objectStyle";
import { Box, Cast, Rod, Sheet3, type Tones, Turned3, type V, type View, createView, cross, range, ringOf, roundedRect, sub, unit } from "./officeSpace";
import { drawerAt, flapAt, keyAt, leafAt, paperAt, riseAt, swingAt, tagAt } from "./filingcabinetMotion";

/**
 * Steel filing cabinet with two drawers on telescopic rails and hanging folders. Built after photos of an office cabinet (briefs/filingcabinet.md).
 * x to the right, y away from us (0 = front of the body, an open drawer comes to y < 0), z up from the floor.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const STEEL: Tones = { fill: "#AEBBCB", shade: "#7F8FA5", light: "#D5DEE9" };
const INSIDE: Tones = { fill: "#8896AB", shade: "#66748A", light: "#A5B2C4" };
const RAIL: Tones = { fill: "#D9DFE8", shade: "#9AA5B5", light: "#F6F8FB" };
const CHROME: Tones = { fill: "#C6CED9", shade: "#7D8798", light: "#FFFFFF" };
const BRASS: Tones = { fill: "#E3B341", shade: "#B07C1B", light: "#F8E09A" };
const DARK = "#2B323D";

const [W, D, H] = [31, 84, 104]; // half the width, depth, height
const PLINTH = 11;
const LOW: [number, number] = [12, 49]; // drawer fronts: lower and upper edge
const HIGH: [number, number] = [51, 91];
const BOX = { half: 26, deep: 72, floor: 54, side: 83 }; // the upper drawer
const HANG = 85; // height of the rail the hooks ride on
const FOLDER = { half: 25, tall: 30 };
type Folder = { label: string; colour: string; dark: string; tab: number };
const FOLDERS: Folder[] = [ // from the back to the front
  { label: "Rente", colour: "#F2B33D", dark: "#C98A1E", tab: 1 },
  { label: "Vertrag", colour: BLUE, dark: BLUE_D, tab: 0 },
  { label: "Steuer", colour: "#2FA58E", dark: "#1D7766", tab: 2 },
  { label: "Miete", colour: "#F2B33D", dark: "#C98A1E", tab: 1 },
  { label: "Visum", colour: "#E4572E", dark: "#B03E1C", tab: 0 },
  { label: "Bank", colour: BLUE, dark: BLUE_D, tab: 2 },
];
const CHOSEN = 1;
const LIFT = 53;
const plate = (x: number, z: number, w: number, h: number, r: number, y: number, steps = 5) => roundedRect(w, h, r, steps).map(([a, b]): V => [x + a, y, z - b]);
const Words = ({ view, o, u = [1, 0, 0], v = [0, 0, -1], size, fill = INK, children }: { view: View; o: V; u?: V; v?: V; size: number; fill?: string; children: string }) => (
  <g transform={view.lay(o, u, v)}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={size} fill={fill}>{children}</text></g>
);

/* ---------------------------------------------------------------- front of a drawer: panel, bow handle, frame with its card */
const Front = ({ view, z, y, card }: { view: View; z: [number, number]; y: number; card: string }) => {
  const mid = (z[0] + z[1]) / 2;
  const face = y - 3.6;
  return (
    <>
      <Box view={view} from={[-W + 1.2, face, z[0]]} to={[W - 1.2, y, z[1]]} tones={STEEL} outer={3.6} inner={1.3} />
      {/* pressed edge */}
      <path d={view.d(plate(-W + 4, z[1] - 2.8, 2 * W - 8, z[1] - z[0] - 5.6, 2, face))} fill="none" {...line(1, STEEL.shade)} />
      <path d={view.d([[-W + 5, face, z[1] - 3.6], [W - 5, face, z[1] - 3.6]], true)} fill="none" {...line(1, STEEL.light)} />
      {/* card holder */}
      <path d={view.d(plate(-12, mid + 14, 24, 10, 1.4, face - 0.3))} fill={CHROME.fill} {...line(1.6)} />
      <path d={view.d(plate(-9.8, mid + 12.4, 19.6, 6.8, 0.6, face - 0.5))} fill="#FFF9E6" {...line(0.9)} />
      <Words view={view} o={[0, face - 0.5, mid + 6.9]} size={6.4}>{card}</Words>
      {/* bow handle and its shade */}
      <path d={view.d([[-10.6, face, mid - 8.6], [13.6, face, mid - 8.6], [13.6, face, mid - 5.4], [-10.6, face, mid - 5.4]])} fill={INK} opacity="0.2" />
      {[-12, 12].map((x) => <Rod key={x} view={view} from={[x, face, mid - 3]} to={[x, face - 4.6, mid - 3]} r={1.5} tones={CHROME} outer={2.6} inner={0} />)}
      <Rod view={view} from={[-13.4, face - 4.8, mid - 3]} to={[13.4, face - 4.8, mid - 3]} r={1.7} tones={CHROME} outer={2.8} inner={0.8} />
    </>
  );
};

/* ---------------------------------------------------------------- a hanging folder: two halves on a fold, each with a bar whose hooks ride on the rails */
const HangingFolder = ({ view, folder, y, lift, swing, flap = 0, paper = 0, dim = 0 }: { view: View; folder: Folder; y: number; lift: number; swing: number; flap?: number; paper?: number; dim?: number }) => {
  const { half, tall } = FOLDER;
  const lean = (swing * Math.PI) / 180;
  const top = HANG + lift;
  const fold: V = [0, y + Math.sin(lean) * tall, top - Math.cos(lean) * tall];
  const open = (flap * Math.PI) / 180;
  /** `s` = way up from the fold; the half that opens starts 2.4 in front of the other one. */
  const rear = (x: number, s: number): V => [x, fold[1] - Math.sin(lean) * s, fold[2] + Math.cos(lean) * s];
  const near = (x: number, s: number): V => { const q = lean + open + 0.07; const bend = Math.sin(Math.min(1, s / tall) * Math.PI) * 0.9 * Math.min(1, flap / 60); return [x, fold[1] - 0.6 - Math.sin(q) * s, fold[2] + Math.cos(q) * s - bend]; };
  const bar = (at: (x: number, s: number) => V, isFar: boolean) => (
    <>
      {/* the card is folded over its bar: only the ends of the bar show */}
      {(isFar ? [-1] : [-1, 1]).map((s) => { const d = view.d([at(s * (half + 0.6), tall - 0.9), at(s * (half + 2.4), tall - 0.9)], true); return <g key={s}><path d={d} fill="none" {...line(3)} /><path d={d} fill="none" {...line(1.5, CHROME.fill)} /></g>; })}
    </>
  );
  const tabX = [-15, 0, 15][folder.tab];
  const sheetAt = (x: number, s: number): V => { const p = rear(x, 1.5 + s + paper * 0.6); return [p[0], p[1] - 0.7 - paper * 0.6, p[2]]; };
  const [wide, high] = [21.5, 27]; // the contract inside: half its width, its height
  const bars = [[-17, 18.6, 34], [-17, 15.8, 30], [-17, 13, 34], [-17, 10.2, 24]];
  return (
    <>
      <Sheet3 view={view} at={(u, v) => rear((u * 2 - 1) * half, v * tall)} n={1} front={folder.colour} back={folder.dark} outer={2.2} shade={0.3} level={0.3} />
      {/* tab: clear sleeve with its paper */}
      <path d={view.d([[tabX - 9.4, -0.5], [tabX + 9.4, -0.5], [tabX + 8.4, 5.8], [tabX - 8.4, 5.8]].map(([x, s]) => rear(x, tall + s)))} fill={PAPER} {...line(1.4)} />
      <Words view={view} o={rear(tabX, tall + 1.2)} size={4.6}>{folder.label}</Words>
      {bar(rear, false)}
      {flap > 1 && (
        <>
          <Sheet3 view={view} at={(u, v) => { const p = sheetAt((u * 2 - 1) * wide, v * high); return [p[0] + 1.6, p[1] + 1.1, p[2] - 0.8]; }} n={1} front={PAPER_D} back={PAPER_D} outer={1.6} level={0.2} />
          <Sheet3 view={view} at={(u, v) => sheetAt((u * 2 - 1) * wide, v * high)} n={1} front={PAPER} back={PAPER_D} outer={1.8} level={0.2} />
          <Words view={view} o={sheetAt(3, high - 5.8)} size={5.2}>ARBEITSVERTRAG</Words>
          <path d={bars.map(([x, s, len]) => view.d([sheetAt(x, s), sheetAt(x + len, s)], true)).join(" ")} fill="none" {...line(1, GREY)} />
          <path d={`${view.d([sheetAt(-17, 4.4), sheetAt(-4, 4.4)], true)} ${view.d([sheetAt(4, 4.4), sheetAt(17, 4.4)], true)}`} fill="none" {...line(0.8)} />
          <path d={[-16, 5].map((x) => view.d(range(16).map((i) => sheetAt(x + i * 0.72, 5.8 + Math.sin(i * 1.25 + x) * (1.3 - i * 0.05))), true)).join(" ")} fill="none" {...line(1, BLUE)} />
          {/* paper clip */}
          <path d={view.d([[-18.4, high - 4], [-18.4, high + 0.6], [-15.6, high + 0.6], [-15.6, high - 5.6], [-19.6, high - 5.6], [-19.6, high - 1]].map(([x, s]) => { const p = sheetAt(x, s); return [p[0], p[1] - 0.2, p[2]] as V; }), true)} fill="none" {...line(1.1, RED)} />
        </>
      )}
      <Sheet3 view={view} at={(u, v) => near((u * 2 - 1) * half, v * tall)} n={8} front={folder.colour} back={folder.colour} outer={2.2} shade={0.5} level={0.5} />
      {flap > 60 && <path d={[-14, -7, 0, 7, 14].map((x) => view.d([near(x - 1.8, tall - 4), near(x + 1.8, tall - 4)], true)).join(" ")} fill="none" {...line(1.1, folder.dark)} />}
      {bar(near, flap > 60)}
      {dim > 0 && <path d={`${view.d([rear(-half, tall), rear(half, tall), near(half, 2), near(-half, 2)])} ${view.d([rear(tabX - 9.4, tall), rear(tabX - 8.4, tall + 5.8), rear(tabX + 8.4, tall + 5.8), rear(tabX + 9.4, tall)])}`} fill={DARK} opacity={dim} />}
    </>
  );
};

/* ---------------------------------------------------------------- plant on the top */
const POT: V = [13, 60, H];
const LEAVES = [[-2.6, 20, 0.9], [2.4, 21, 0.75], [-1.6, 25, 0.45], [1.3, 26, 0.35], [0.3, 28, 0.12], [-0.5, 22, 0.95], [3.1, 19, 1.05]]; // direction, length, how far it leans out
const Plant = ({ view, t }: { view: View; t: number }) => {
  const leaves = LEAVES.map(([way, long, out], i) => {
    const lean = out + (leafAt(i, t) * Math.PI) / 180;
    const stem = (s: number): V => { const q = lean * (0.35 + 0.65 * s); return [POT[0] + Math.cos(way) * Math.sin(q) * long * s, POT[1] + Math.sin(way) * Math.sin(q) * long * s, POT[2] + 11 + Math.cos(q) * long * s]; };
    const side = unit(cross(sub(stem(1), stem(0.3)), view.ahead)); // the blade turns its face to us
    const wide = (s: number) => 4 * Math.sin(Math.PI * Math.min(1, Math.max(0, (s - 0.22) / 0.78)) ** 0.75);
    const edge = (k: number) => range(13).map((j) => { const s = 0.22 + (0.78 * j) / 12; const p = stem(s); const w = wide(s) * k; return [p[0] + side[0] * w, p[1] + side[1] * w, p[2] + side[2] * w] as V; });
    return { i, depth: view.depth(stem(0.7)), stem: view.d(range(8).map((j) => stem(j / 7)), true), rib: view.d(range(9).map((j) => stem(0.24 + (0.68 * j) / 8)), true), full: view.d([...edge(1), ...edge(-1).reverse()]), half: view.d([...edge(-1), ...range(13).map((j) => stem(0.22 + (0.78 * (12 - j)) / 12))]) };
  }).sort((a, b) => b.depth - a.depth);
  return (
    <>
      <path d={view.d(ringOf([POT[0] + 3, POT[1] - 1, H], [0, 0, 1], 8.6, 32))} fill={INK} opacity="0.22" />
      <Turned3 view={view} foot={POT} shape={[[0, 5.6], [8.4, 7.4], [8.5, 8.3], [11.6, 8.3]]} tones={{ fill: "#E0703F", shade: "#A94A22", light: "#F29A6E" }} outer={3.6} inner={1.3} caps={{ to: "#4A3326" }} />
      {leaves.map((q) => (
        <React.Fragment key={q.i}>
          <path d={q.stem} fill="none" {...line(2)} />
          <path d={q.full} fill="#3FA066" {...line(2)} />
          <path d={q.half} fill="#2B7A4B" />
          <path d={q.rib} fill="none" {...line(0.9, "#1D5A36")} />
          <path d={q.full} fill="none" {...line(0.8)} />
        </React.Fragment>
      ))}
    </>
  );
};

export const FilingcabinetObject: Draw = ({ t }) => {
  const appear = back(t, 0, 13);
  const open = drawerAt(t);
  const view = createView({ turn: 31, pitch: 24, far: 620, look: [0, 12, 62], at: [104, 104], zoom: 1.12 });
  const ground = 188 - Math.max(view.p([-W, 0, 0])[1], view.p([W, 0, 0])[1]) - 2;
  const lift = riseAt(t) * LIFT;
  const isClear = lift > FOLDER.tall + 8;
  const flap = flapAt(t);
  const places = FOLDERS.map((_, i) => BOX.deep - 9 - i * 9.6 - open);
  const inside = (y: number) => Math.min(-0.2, y); // the body hides what is still in it
  const drawFolder = (i: number) => <HangingFolder key={i} view={view} folder={FOLDERS[i]} y={places[i]} lift={i === CHOSEN ? lift : 0} swing={swingAt(i, t) * (i === CHOSEN ? 1 - riseAt(t) : 1)} flap={i === CHOSEN ? flap : 0} paper={i === CHOSEN ? paperAt(t) : 0} dim={(i === CHOSEN && lift > 0.1 ? 0 : 1) * 0.55 * Math.min(1, Math.max(0, 1 + (places[i] + 1) / 9))} />;
  const railZ = BOX.floor + 13;
  const key = (keyAt(t) * Math.PI) / 180;
  const lock: V = [W - 5.6, -0.6, H - 6.6];
  const blade = (a: number, b: number, y: number): V => [lock[0] + Math.cos(key) * a - Math.sin(key) * b, lock[1] - y, lock[2] + Math.sin(key) * a + Math.cos(key) * b];
  const tag = (tagAt(t) * Math.PI) / 180;
  const ring: V = [lock[0], lock[1] - 9.4, lock[2] - 2.2];
  const tagOn = (a: number, b: number): V => [ring[0] + Math.sin(tag) * b + Math.cos(tag) * a, ring[1], ring[2] - Math.cos(tag) * b + Math.sin(tag) * a];
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Cast view={view} points={[[-W, 0, 0], [W, 0, 0], [W, D, 0], [-W, D, 0], [-W, 0, 40], [W, 0, 40], [W, D, 40], [-W, D, 40]]} />

      {/* body on its plinth */}
      <Box view={view} from={[-W + 2, 2, 0]} to={[W - 2, D - 2, PLINTH]} tones={{ fill: "#4A5463", shade: "#333B47", light: "#4A5463" }} outer={4.6} inner={1.6} />
      <Box view={view} from={[-W, 0, PLINTH]} to={[W, D, H]} tones={STEEL} outer={5} inner={2} />
      {/* side: pressed field and a magnet with a note */}
      <path d={view.d([[W, 7, H - 7], [W, D - 7, H - 7], [W, D - 7, PLINTH + 8], [W, 7, PLINTH + 8]])} fill="none" {...line(1.1, "#6A7A91")} />
      <path d={view.d([[W, 8.4, H - 8.4], [W, 8.4, PLINTH + 9]], true)} fill="none" {...line(0.9, STEEL.fill)} />
      <path d={view.d([[W + 0.2, 26, 80], [W + 0.2, 52, 80], [W + 0.2, 52, 54], [W + 0.2, 26, 54]].map(([x, y, z]): V => [x, y + 1.6, z - 1.6]))} fill={INK} opacity="0.2" />
      <path d={view.d([[W + 0.2, 26, 80], [W + 0.2, 52, 80], [W + 0.2, 52, 54], [W + 0.2, 26, 54]])} fill="#FFE08A" {...line(1.6)} />
      <path d={[[31, 70, 16], [31, 65.4, 12], [31, 60.8, 15]].map(([y, z, len]) => view.d([[W + 0.3, y, z], [W + 0.3, y + len, z]], true)).join(" ")} fill="none" {...line(1.2, "#A87A1E")} />
      <Turned3 view={view} foot={[W + 0.4, 39, 77]} axis={[1, 0, 0]} shape={[[0, 3], [1.8, 2.7]]} tones={{ fill: RED, shade: "#A5161C", light: "#F0565A" }} caps={{ to: RED }} outer={2.2} inner={0.8} />

      {/* holes of the drawers */}
      <path d={view.d([[-W + 1.6, 0, HIGH[1]], [W - 1.6, 0, HIGH[1]], [W - 1.6, 0, HIGH[0]], [-W + 1.6, 0, HIGH[0]]])} fill={DARK} {...line(1.8)} />
      <path d={view.d([[-W + 1.6, 0, LOW[1]], [W - 1.6, 0, LOW[1]], [W - 1.6, 0, LOW[0]], [-W + 1.6, 0, LOW[0]]])} fill={DARK} {...line(1.8)} />
      <Front view={view} z={LOW} y={-0.4} card="ARCHIV" />

      {/* lock with its key */}
      <path d={view.d(plate(-W + 5, H - 4, 15, 5, 2.4, -0.1))} fill={STEEL.light} {...line(1.2)} />
      <Turned3 view={view} foot={[lock[0], 0, lock[2]]} axis={[0, -1, 0]} shape={[[0, 3], [1, 2.6]]} tones={CHROME} outer={2} inner={0.8} />

      <Plant view={view} t={t} />

      {/* upper drawer: far side, folders from the back to the front, near side on its rail, front */}
      {open > 0.3 && (
        <>
          <path d={view.d([[-BOX.half, -0.2, BOX.floor], [BOX.half, -0.2, BOX.floor], [BOX.half, -open, BOX.floor], [-BOX.half, -open, BOX.floor]])} fill={INSIDE.shade} {...line(2.4)} />
          <path d={view.d([[-BOX.half, -0.2, BOX.floor], [-BOX.half, -0.2, BOX.side], [-BOX.half, -open, BOX.side], [-BOX.half, -open, BOX.floor]])} fill={INSIDE.fill} {...line(2.4)} />
          <Rod view={view} from={[-BOX.half - 0.4, -0.2, BOX.side]} to={[-BOX.half - 0.4, -open, BOX.side]} r={0.9} tones={RAIL} outer={1.8} inner={0} />
          {FOLDERS.map((_, i) => (places[i] < 0 && !(i === CHOSEN && isClear) ? drawFolder(i) : null))}
          {/* near side with the parts of the telescopic rail */}
          <Box view={view} from={[BOX.half, -open, BOX.floor]} to={[BOX.half + 1.4, inside(BOX.deep - open), BOX.side]} tones={STEEL} outer={3} inner={1.2} />
          <Rod view={view} from={[BOX.half + 0.6, -0.2, BOX.side + 0.6]} to={[BOX.half + 0.6, -open, BOX.side + 0.6]} r={0.9} tones={RAIL} outer={1.8} inner={0} />
          <path d={view.d([[BOX.half + 1.5, -open + 2, railZ + 2], [BOX.half + 1.5, -0.2, railZ + 2], [BOX.half + 1.5, -0.2, railZ - 2], [BOX.half + 1.5, -open + 2, railZ - 2]])} fill={RAIL.fill} {...line(1.2)} />
          <path d={range(9).map((i) => view.d(ringOf([BOX.half + 1.6, -open * (0.55 + i * 0.047), railZ], [1, 0, 0], 0.8, 10))).join(" ")} fill={CHROME.shade} {...line(0.5)} />
          <Box view={view} from={[BOX.half + 1.5, -open * 0.54, railZ - 3.2]} to={[BOX.half + 3, -0.2, railZ + 3.2]} tones={RAIL} faces={{ c1: INK }} outer={2.4} inner={1} />
          <path d={view.d([[BOX.half + 3, -open * 0.54 + 2, railZ], [BOX.half + 3, -0.6, railZ]], true)} fill="none" {...line(1, RAIL.shade)} />
        </>
      )}
      <Front view={view} z={HIGH} y={-open - 0.4} card="A – Z" />
      {isClear && drawFolder(CHOSEN)}

      {/* key and its tag hang in front of the body */}
      <path d={view.d([blade(-0.8, -1.6, 1), blade(0.8, -1.6, 1), blade(0.8, 1.6, 1), blade(-0.8, 1.6, 1)])} fill={INK} />
      <Rod view={view} from={[lock[0], lock[1] - 1, lock[2]]} to={[lock[0], lock[1] - 7, lock[2]]} r={0.9} tones={BRASS} outer={1.8} inner={0} n={12} />
      <path d={`${view.d(ringOf([lock[0], lock[1] - 7.4, lock[2]], [0, 1, 0], 1, 6).map((_, i) => { const q = (i / 6) * 2 * Math.PI; return blade(Math.cos(q) * 3.6, Math.sin(q) * 2.6, 7.4); }))}`} fill={BRASS.fill} {...line(1.6)} />
      <path d={view.d([tagOn(0, 0), tagOn(0, 3)], true)} fill="none" {...line(1)} />
      <path d={view.d([[-2, 3.8], [0, 2.4], [2, 3.8], [2, 10], [-2, 10]].map(([a, b]) => tagOn(a, b)))} fill={RED} {...line(1.4)} />
    </g>
  );
};

