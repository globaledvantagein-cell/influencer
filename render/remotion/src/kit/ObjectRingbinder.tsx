import React from "react";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, YELLOW, back, ease } from "./objectStyle";
import { soft } from "./calm";
import { Box, Cast, Cuboid, type Pt, Sheet3, type Tones, type V, type View, Wire, createView, hull, flatPath, mixV, range, ringOf, roundedRect } from "./officeSpace";
import { HOME, SHEETS, SHUT, TIP, archAt, clampAt, coverAt, leverAt, pullAt, pushAt, sheetAt, tipAt } from "./ringbinderMotion";

/**
 * A German lever arch file (Ordner). It lies open with its spine towards us: the mechanism sits on the back cover, applications fly onto the posts,
 * lever, clamp and cover close, and the file stands up in a row with others. Built after photos (briefs/ringbinder.md); 1 mm = 0.34 units.
 * Own measures of a file: `a` = up along the spine from its lower edge, `b` = through its thickness from the back cover, `c` = away from the spine.
 */
const [H, W, D] = [108, 27, 97];
const BOARD = 2.4; // thickness of the covers
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const STEEL: Tones = { fill: "#C6CED9", shade: "#8D97A8", light: "#F1F4F9" };
const LINING = "#D3D8E1";
const LINING_D = "#B4BCCA";
type Place = (a: number, b: number, c: number) => V;
type Look = { name: string; width: number; board: Tones; head: string; isMarbled?: boolean };
const MAIN: Look = { name: "BEWERBUNG", width: W, board: { fill: BLUE, shade: BLUE_D, light: BLUE_L }, head: YELLOW };
const ROW: Look[] = [
  { name: "MIETE", width: 18, board: { fill: GREEN, shade: GREEN_D, light: "#5CC48A" }, head: PAPER_D },
  { name: "STEUER", width: W, board: { fill: "#3C414B", shade: "#262A32", light: "#6B7280" }, head: RED, isMarbled: true },
];

/* ---------------------------------------------------------------- parts that lie flat on a side of the file */
/** A slot with a metal rim, long side along `c`; the arches catch in the two of them. */
const Slot = ({ view, at, a, c }: { view: View; at: (a: number, c: number) => V; a: number; c: number }) => {
  const rim = (grow: number) => view.d(roundedRect(13 + grow * 2, 5 + grow * 2, 2.5 + grow).map(([x, y]) => at(a - 2.5 - grow + y, c - 6.5 - grow + x)));
  return <><path d={rim(2)} fill={STEEL.light} {...line(1.3)} /><path d={rim(0)} fill="#343A46" {...line(0.9)} /></>;
};
/** Inside of a board: the coloured cover is folded round its edges, the grey lining lies on it. */
const Lining = ({ view, at, x0 = 2.6, c0, c1 }: { view: View; at: (a: number, c: number) => V; x0?: number; c0: number; c1: number }) => <path d={view.d([at(x0, c0), at(H - 3, c0), at(H - 3, c1), at(x0, c1)])} fill={LINING} {...line(1.1)} />;
/** The printed label: coloured head, ruled field with the name, foot line. Text runs from the top of the file down. */
const Label = ({ view, at, look, top = 96, foot = 34 }: { view: View; at: (a: number, b: number) => V; look: Look; top?: number; foot?: number }) => {
  const [b0, b1] = [4, look.width - 4];
  const field = (a0: number, a1: number, k = 0) => view.d([at(a0, b0 + k), at(a0, b1 - k), at(a1, b1 - k), at(a1, b0 + k)]);
  const middle = (b0 + b1) / 2;
  const size = look.width > 20 ? 9.3 : 8;
  const o = at((top - 10 + foot + 5) / 2, middle);
  const [u, up] = [at((top - 10 + foot + 5) / 2 - 1, middle), at((top - 10 + foot + 5) / 2, middle - 1)];
  return (
    <>
      <path d={field(foot, top)} fill={PAPER} {...line(1.8)} />
      <path d={field(top - 9, top - 0.6, 0.6)} fill={look.head} />
      <path d={view.d([at(top - 9.4, b0), at(top - 9.4, b1)], true)} {...line(1.4)} />
      <path d={view.d([at(foot + 4.4, b0), at(foot + 4.4, b1)], true)} {...line(1.2)} />
      {look.width > 20 && <path d={[0.14, 0.86].map((k) => { const b = b0 + (b1 - b0) * k; return view.d([at(foot + 6.4, b), at(top - 11.4, b)], true); }).join(" ")} {...line(0.7, GREY)} />}
      <g transform={view.lay(o, [u[0] - o[0], u[1] - o[1], u[2] - o[2]], [up[0] - o[0], up[1] - o[1], up[2] - o[2]])}>
        <text textAnchor="middle" y={size * 0.35} fontFamily="Barlow Condensed" fontWeight="700" fontSize={size} fill={INK}>{look.name}</text>
      </g>
    </>
  );
};
/** The finger hole with its metal ring. `deep` = what is seen through it. */
const FingerHole = ({ view, at, b, deep }: { view: View; at: (a: number, b: number) => V; b: number; deep: string }) => {
  const r = b > 10 ? 6.6 : 5.4;
  const ring = (r: number) => view.d(range(32).map((i) => { const q = (i / 32) * 2 * Math.PI; return at(20 + Math.cos(q) * r, b + Math.sin(q) * r); }));
  return (
    <>
      <path d={ring(r)} fill={STEEL.fill} {...line(1.3)} />
      <path d={ring(r - 1.9)} fill={deep} {...line(1.1)} />
      <path d={view.d(range(9).map((i) => { const q = -1.45 + i * 0.16; return at(20 + Math.cos(q) * (r - 0.95), b + Math.sin(q) * (r - 0.95)); }), true)} fill="none" {...line(1, PAPER)} />
    </>
  );
};
/** Marbled paper: small cloudy spots in two greys, one in every field of a loose grid, so they cover the side evenly and stay clear of its edges. */
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const SPOTS = range(13 * 11).map((i) => {
  const [a, c] = [6.5 + ((i % 13) + 0.18 + rnd(i, 1) * 0.64) * 7.7, 8.5 + (Math.floor(i / 13) + 0.18 + rnd(i, 2) * 0.64) * 7.7];
  const [r, turn, long] = [0.7 + rnd(i, 3) * 1.1, rnd(i, 4) * 3, 1.2 + rnd(i, 5) * 1.3];
  return { isPale: rnd(i, 6) > 0.6, points: range(7).map((k): Pt => { const q = (k / 7) * 2 * Math.PI; const [x, y] = [Math.cos(q) * r * long, Math.sin(q) * r * (0.75 + 0.5 * rnd(i, 10 + k))]; return [a + x * Math.cos(turn) - y * Math.sin(turn), c + x * Math.sin(turn) + y * Math.cos(turn)]; }) };
});
const Marble = ({ view, at }: { view: View; at: (a: number, c: number) => V }) => <>{[false, true].map((isPale) => <path key={`${isPale}`} fill={isPale ? "#6E7685" : "#454B57"} d={SPOTS.filter((q) => q.isPale === isPale).map((q) => view.d(q.points.map(([a, c]) => at(a, c)))).join(" ")} />)}</>;

/* ---------------------------------------------------------------- a shut file */
const cornersOf = (place: Place, w: number) => [0, H].flatMap((a) => [0, w].flatMap((b) => [0, D].map((c) => place(a, b, c))));
/** The outer line of a file is drawn before all of them, so neighbours in a row share one thin line. */
const outlineOf = (view: View, place: Place, w: number) => flatPath(hull(cornersOf(place, w).map(view.p)));
const ShutFile = ({ view, place, look, pile = 0.72 }: { view: View; place: Place; look: Look; pile?: number }) => {
  const w = look.width;
  const cover: Tones = look.board;
  const front = (a: number, c: number) => place(a, w, c);
  const spine = (a: number, b: number) => place(a, b, 0);
  const seesEnd = (a: number, k: 1 | -1) => { const [o, u] = [place(a, w / 2, D / 2), place(a + k, w / 2, D / 2)]; return view.sees(o, [u[0] - o[0], u[1] - o[1], u[2] - o[2]]); };
  const isTopSeen = seesEnd(H, 1);
  const end = isTopSeen ? H - 5.4 : 3;
  const paper = (b: number, c: number) => place(end, b, c);
  const seen = Math.abs(view.p(front(54, D))[0] - view.p(front(54, 0))[0]) + Math.abs(view.p(front(54, D))[1] - view.p(front(54, 0))[1]) * 0.25;
  const wide = soft(seen, 26, 34); // small things on the front cover only while it is not seen from its edge
  const inside = BOARD + (w - BOARD * 2) * pile;
  return (
    <>
      <path d={outlineOf(view, place, w)} fill="#3E4655" {...line(2.2)} />
      <Cuboid view={view} at={(a, b, c) => place(a, b, c)} size={[H, BOARD, D]} tones={cover} outer={0} inner={1.2} />
      {/* paper edges between the covers */}
      <path d={view.d([paper(BOARD, 5), paper(inside, 5), paper(inside, D - 6), paper(BOARD, D - 6)])} fill={PAPER} {...line(1.4)} />
      <path d={range(Math.round(w / 5)).map((i) => { const b = BOARD + ((i + 1) * (inside - BOARD)) / (Math.round(w / 5) + 1); return view.d([paper(b, 7), paper(b, D - 8)], true); }).join(" ")} {...line(0.8, GREY)} />
      <Cuboid view={view} at={(a, b, c) => place(a, w - BOARD + b, c)} size={[H, BOARD, D]} tones={cover} outer={0} inner={1.2} />
      {look.isMarbled && wide > 0 && <g opacity={wide}><Marble view={view} at={front} /></g>}
      {look.isMarbled && <path d={view.d([front(0, 0), front(H, 0), front(H, 5), front(0, 5)])} fill={look.board.shade} {...line(1.4)} />}
      <path d={view.d([front(4, 5), front(H - 2, 5)], true)} {...line(1.2, look.board.shade)} />
      {wide > 0 && <g opacity={wide}>{[40.4, 67.6].map((a) => <React.Fragment key={a}><Slot view={view} at={front} a={a} c={14.5} /><path d={view.d([front(a, 9.6), front(a, 19)], true)} {...line(1.7, STEEL.light)} /></React.Fragment>)}</g>}
      <path d={view.d([front(0, 0), front(3, 0), front(3, D), front(0, D)])} fill={STEEL.fill} {...line(1.3)} />
      <Cuboid view={view} at={(a, b, c) => place(a, b, c)} size={[H, w, BOARD]} tones={cover} outer={0} inner={0.9} />
      <Label view={view} at={spine} look={look} />
      <FingerHole view={view} at={spine} b={w / 2} deep="#2A303C" />
      <path d={view.d([spine(0, 0), spine(3, 0), spine(3, w), spine(0, w)])} fill={STEEL.fill} {...line(1.3)} />
    </>
  );
};

/* ---------------------------------------------------------------- the open file: lower edge at x = 0, spine fold at y = 0 */
const MIDDLE = -54; // middle of the mechanism
const HOLES = [MIDDLE - 13.6, MIDDLE + 13.6];
const [SHAFT_Y, POST_Y, POST_H] = [4.6, 21, 12];
const BASE = BOARD + 0.9; // top of the plate
/** One arch, seen from its shaft: way towards the post, height. */
const ARCH: Pt[] = [[0, 0], [-0.7, 6], [-0.6, 12], [0.6, 18], [3.4, 22.6], [7.6, 24.2], [12, 23.6], [15.4, 20.6], [16.8, 16], [17, POST_H]];
const archPoint = (k: number): Pt => { const s = Math.min(0.9999, Math.max(0, k)) * (ARCH.length - 1); const i = Math.floor(s); const [p, q] = [ARCH[i], ARCH[i + 1]]; return [p[0] + (q[0] - p[0]) * (s - i), p[1] + (q[1] - p[1]) * (s - i)]; };
const swing = ([y, z]: Pt, x: number, open: number): V => { const q = (open * 72 * Math.PI) / 180; return [x, SHAFT_Y + y * Math.cos(q) - z * Math.sin(q), BASE + 0.8 + y * Math.sin(q) + z * Math.cos(q)]; };

const [SHEET_X0, SHEET_X1, SHEET_Y0, SHEET_Y1] = [-103.4, -5.2, POST_Y - 4, POST_Y + 65.5];
const PILE = 3.4; // papers that are in it already
const TITLES = ["Zeugnis", "Zertifikat", "Anschreiben", "Lebenslauf"];
const COLOURS = [PAPER, "#FFF4D6", PAPER, PAPER];
const Page = ({ view, at, kind }: { view: View; at: (u: number, v: number) => V; kind: number }) => {
  // the text of a page runs away from the holes; its top is on the left. (r, s): along the text, down the page
  const on = (r: number, s: number) => at(s / 101, r / 71);
  const bar = (r: number, s: number, len: number) => view.d([on(r, s), on(r + len, s)], true);
  const o = on(13, 15);
  const [u, v] = [on(14, 15), on(13, 16)];
  return (
    <>
      <path d={HOLES.map((x) => view.d(range(14).map((i) => { const q = (i / 14) * 2 * Math.PI; return on(4 + Math.cos(q) * 1.5, x - SHEET_X0 + Math.sin(q) * 1.5); }))).join(" ")} fill={LINING_D} {...line(0.9)} />
      <g transform={view.lay(o, [u[0] - o[0], u[1] - o[1], u[2] - o[2]], [v[0] - o[0], v[1] - o[1], v[2] - o[2]])}><text fontFamily="Inter" fontWeight="700" fontSize="7" fill={INK}>{TITLES[kind]}</text></g>
      <path d={bar(13, 19.6, 34)} {...line(1.6, BLUE)} />
      {kind === 3 && <path d={[[13, 28, 13], [13, 46, 16], [13, 70, 12]].map(([r, s, l]) => bar(r, s, l)).join(" ")} {...line(1.8, BLUE_D)} />}
      <path d={(kind === 3 ? [[31, 28, 30], [31, 33, 24], [31, 38, 28], [31, 46, 26], [31, 51, 31], [31, 56, 20], [31, 61, 27], [31, 70, 30], [31, 75, 22], [31, 80, 26]] : [[13, 30, 20], [13, 42, 48], [13, 47, 44], [13, 52, 50], [13, 57, 30], [13, 66, 46], [13, 71, 50], [13, 76, 24]]).map(([r, s, l]) => bar(r, s, l)).join(" ")} {...line(1, GREY)} />
      {kind < 2 && <path d={view.d(range(22).map((i) => { const q = (i / 22) * 2 * Math.PI; return on(53 + Math.cos(q) * 5, 88 + Math.sin(q) * 5); }))} fill={kind ? RED : BLUE_L} {...line(1.2)} />}
    </>
  );
};

const OpenFile = ({ view, t }: { view: View; t: number }) => {
  const arch = archAt(t);
  const lever = leverAt(t);
  const shut = coverAt(t);
  const slide = clampAt(t);
  const alpha = Math.min(1, shut * 1.6) * (Math.PI / 2);
  const beta = shut * Math.PI;
  const [ey, ez] = [-W * Math.cos(alpha), W * Math.sin(alpha)];
  // spine: `s` from the back cover on, `n` = through the board, 0 = outer side
  const spine = (x: number, s: number, n: number): V => [x, -s * Math.cos(alpha) + n * Math.sin(alpha), s * Math.sin(alpha) + n * Math.cos(alpha)];
  const cover = (x: number, r: number, n: number): V => [x, ey - r * Math.cos(beta) + n * Math.sin(beta), ez + r * Math.sin(beta) + n * Math.cos(beta)];
  const board = MAIN.board;
  const seesInside = (at: (x: number, r: number, n: number) => V) => { const [o, u] = [at(-54, 40, BOARD), at(-54, 40, BOARD + 1)]; return view.sees(o, [u[0] - o[0], u[1] - o[1], u[2] - o[2]]); };
  const sheets = range(SHEETS).map((i) => ({ i, pose: sheetAt(i, t) })).filter((q) => q.pose);
  const top = BASE + PILE + sheets.length * 0.35;
  const post = (x: number, from: number) => from < BASE + POST_H - 0.3 && <Wire key={x} view={view} points={[[x, POST_Y, from], [x, POST_Y, BASE + POST_H]]} r={1.35} tones={STEEL} outer={1.8} />;
  const placeOf = (i: number) => {
    const pose = sheetAt(i, t)!;
    const q = (pose.turn * Math.PI) / 180;
    const [cx, cy] = [(SHEET_X0 + SHEET_X1) / 2, (SHEET_Y0 + SHEET_Y1) / 2];
    return (u: number, v: number): V => {
      const [x, y] = [SHEET_X0 + (SHEET_X1 - SHEET_X0) * u - cx, SHEET_Y0 + (SHEET_Y1 - SHEET_Y0) * v - cy];
      return [cx + pose.x + x * Math.cos(q) - y * Math.sin(q), cy + pose.y + x * Math.sin(q) + y * Math.cos(q), BASE + PILE + (i + 1) * 0.35 + pose.z - pose.droop * 10 * Math.abs(v - 0.45) ** 2 + pose.droop * 1.4];
    };
  };
  /* the clamp rides on the arches: parked on their flat top, then over the bend and down the posts */
  const seat = (() => {
    const k = 0.56 + 0.44 * Math.min(1, slide / 0.55);
    const p = swing(archPoint(k), 0, arch);
    const down = Math.max(0, (slide - 0.55) / 0.45);
    const [a, b] = [swing(archPoint(k - 0.03), 0, arch), swing(archPoint(Math.min(1, k + 0.03)), 0, arch)];
    const angle = Math.atan2(b[2] - a[2], b[1] - a[1]) * (1 - soft(down, 0, 1));
    const upright = -Math.PI / 2;
    return { y: p[1], z: p[2] + (top + 0.6 - p[2]) * down, lean: down > 0 ? upright * (1 - soft(down, 0, 0.5)) : angle };
  })();
  // its plate stands square to the wire; at the bottom it lies flat on the paper
  const clampPlace = (a: number, b: number, c: number): V => { const [r, h] = [b - 2.8, c]; const q = seat.lean; return [MIDDLE - 22 + a, seat.y + r * Math.cos(q) - h * Math.sin(q), seat.z + r * Math.sin(q) + h * Math.cos(q)]; };
  const clamp = (
    <>
      <Cuboid view={view} at={clampPlace} size={[44, 5.6, 1.3]} tones={STEEL} outer={2.4} inner={1} />
      <Cuboid view={view} at={(a, b, c) => clampPlace(14 + a, 0.9 + b, 1.3 + c)} size={[16, 3.8, 1.2]} tones={{ fill: "#3C414B", shade: "#23262D", light: "#5A6270" }} outer={1.4} inner={0.8} />
      <path d={[18.6, 22, 25.4].map((a) => view.d([clampPlace(a, 1.8, 2.5), clampPlace(a, 3.8, 2.5)], true)).join(" ")} {...line(0.9, GREY)} />
    </>
  );
  const arches = HOLES.map((x) => <Wire key={x} view={view} points={range(37).map((i) => swing(archPoint(i / 36), x, arch))} r={1.35} tones={STEEL} outer={1.9} />);
  const q = lever * 1.75; // radians: a little past upright, so it stays there
  const pivot: V = [MIDDLE - 7, SHAFT_Y + 7.5, BASE + 1.6];
  const along = (r: number, dy = 0, up = 0): V => [pivot[0] + r * Math.cos(q) - up * Math.sin(q), pivot[1] + dy, pivot[2] + r * Math.sin(q) + up * Math.cos(q)];
  const crank = swing([6.4, 1.4], 0, arch * 0.42);
  return (
    <>
      <Cast view={view} points={[[-H, 0, 0], [0, 0, 0], [0, D, 0], [-H, D, 0], [-H, ey, ez], [0, ey, ez], cover(-H, D, 0), cover(0, D, 0)]} />
      {/* outline of the lying parts together, then each */}
      <Cuboid view={view} at={(a, b, c) => [-H + a, b, c]} size={[H, D, BOARD]} tones={board} inner={1.8} />
      <Lining view={view} at={(a, c) => [-a, c, BOARD]} x0={3.6} c0={1.4} c1={D - 3} />
      <path d={view.d([[-2.8, 0, BOARD], [0, 0, BOARD], [0, D, BOARD], [-2.8, D, BOARD]])} fill={STEEL.fill} {...line(1.1)} />
      {/* plate of the mechanism with its rivets */}
      <path d={view.d(roundedRect(40, 22, 2.6).map(([x, y]): V => [MIDDLE - 20 + x, 25 - y, BASE]))} fill={INK} {...line(3)} />
      <path d={view.d(roundedRect(40, 22, 2.6).map(([x, y]): V => [MIDDLE - 20 + x, 25 - y, BASE]))} fill={STEEL.light} {...line(0.6)} />
      <path d={view.d(roundedRect(35, 6, 1.6).map(([x, y]): V => [MIDDLE - 17.5 + x, 22.4 - y, BASE]))} fill={STEEL.fill} {...line(0.9, STEEL.shade)} />
      {[[-17.6, 8], [17.6, 8], [-5, 21.6], [5, 21.6]].map(([x, y]) => <path key={`${x}${y}`} d={view.d(ringOf([MIDDLE + x, y, BASE], [0, 0, 1], 1.3, 14))} fill={STEEL.shade} {...line(0.9)} />)}
      <path d={view.d(roundedRect(7.4, 6, 0.8).map(([x, y]): V => [MIDDLE + 5 + x, 11.6 - y, BASE]))} fill={BLUE} {...line(0.9)} />
      {/* earlier papers with their dividers */}
      {[RED, YELLOW, GREEN].map((fill, i) => <Box key={fill} view={view} from={[-96 + i * 17, SHEET_Y1 - 2, BASE + 0.3 + i * 0.5]} to={[-82 + i * 17, SHEET_Y1 + 3.4, BASE + 0.9 + i * 0.5]} tones={{ fill, shade: fill, light: fill }} outer={3} inner={1.2} />)}
      {HOLES.map((x) => post(x, BASE))}
      <Box view={view} from={[SHEET_X0 - 0.6, SHEET_Y0, BASE]} to={[SHEET_X1 + 0.6, SHEET_Y1, BASE + PILE]} tones={{ fill: PAPER, shade: PAPER_D, light: PAPER }} outer={2.2} inner={1.1} />
      <path d={[0.34, 0.68].flatMap((k) => [view.d([[SHEET_X0 + 1, SHEET_Y0 - 0.1, BASE + PILE * k], [SHEET_X1 - 1, SHEET_Y0 - 0.1, BASE + PILE * k]], true), view.d([[SHEET_X1 + 0.6, SHEET_Y0 + 1, BASE + PILE * k], [SHEET_X1 + 0.6, SHEET_Y1 - 1, BASE + PILE * k]], true)]).join(" ")} {...line(0.7, GREY)} />
      <Page view={view} at={(u, v) => [SHEET_X0 + (SHEET_X1 - SHEET_X0) * u, SHEET_Y0 + (SHEET_Y1 - SHEET_Y0) * v, BASE + PILE]} kind={2} />
      {HOLES.map((x) => post(x, BASE + PILE))}
      {/* the shaft: one wire with both arches, cranked in the middle */}
      <Wire view={view} points={[[HOLES[0], SHAFT_Y, BASE + 0.8], [HOLES[0] + 5, SHAFT_Y, BASE + 0.8], [MIDDLE - 5, SHAFT_Y + crank[1] * 0.45, crank[2]], [MIDDLE + 5, SHAFT_Y + crank[1] * 0.45, crank[2]], [HOLES[1] - 5, SHAFT_Y, BASE + 0.8], [HOLES[1], SHAFT_Y, BASE + 0.8]]} r={1.1} tones={STEEL} outer={1.6} />
      {/* lever with its roller and thumb plate */}
      <Wire view={view} points={[along(0), along(9), along(27)]} r={1.2} tones={STEEL} outer={1.9} />
      <path d={view.d(ringOf(along(6), [0, 1, 0], 1.9, 16))} fill="#5A6270" {...line(1.3)} />
      <Cuboid view={view} at={(a, b, c) => along(25 + a, b - 2.6, c - 0.4)} size={[9, 5.2, 1]} tones={STEEL} outer={2.2} inner={1} />
      {HOLES.map((x) => <Box key={x} view={view} from={[x - 1.8, SHAFT_Y - 1.8, BASE]} to={[x + 1.8, SHAFT_Y + 1.6, BASE + 1.6]} tones={STEEL} outer={2} inner={1} />)}
      {arch < 0.5 && slide > 0.55 ? null : arch > 0.02 ? <>{arches}{clamp}</> : null}
      {sheets.map(({ i, pose }) => {
        const at = placeOf(i);
        const isFlying = pose!.z > 0.4;
        return (
          <g key={i} opacity={pose!.there}>
            {isFlying && <path d={view.d([at(0, 0), at(1, 0), at(1, 1), at(0, 1)].map(([x, y]): V => [x + pose!.z * 0.42, y + pose!.z * 0.12, BASE + PILE + i * 0.35]))} fill={INK} opacity={0.16} />}
            <Sheet3 view={view} at={at} n={isFlying ? 12 : 1} front={COLOURS[i]} back={PAPER_D} outer={isFlying ? 3.4 : 2} />
            <Page view={view} at={at} kind={i} />
          </g>
        );
      })}
      {sheets.length > 0 && HOLES.map((x) => { const last = sheets[sheets.length - 1].pose!; const z = last.there < 1 || last.z > 13 ? top - 0.35 : top + last.z; return post(x, last.z > 13 ? 99 : z); })}
      {(arch <= 0.02 || (sheets.length > 0 && arch < 0.5)) && !(arch > 0.02) && <>{arches}{clamp}</>}
      {/* spine and front cover, folding over */}
      <Cuboid view={view} at={(a, b, c) => spine(-H + a, b, c)} size={[H, W, BOARD]} tones={board} outer={5} inner={1.3} />
      {seesInside(spine) ? <><Lining view={view} at={(a, c) => spine(-a, c, BOARD)} c0={1.4} c1={W - 1.4} />{[6.6, 4.7].map((r) => <path key={r} d={view.d(range(28).map((i) => { const k = (i / 28) * 2 * Math.PI; return spine(-20 + Math.cos(k) * r, W / 2 + Math.sin(k) * r, BOARD); }))} fill={r > 5 ? STEEL.light : "#4A5262"} {...line(1.3)} />)}</> : <><Label view={view} at={(a, b) => spine(-a, b, 0)} look={MAIN} /><FingerHole view={view} at={(a, b) => spine(-a, b, 0)} b={W / 2} deep="#2A303C" /></>}
      <Cuboid view={view} at={(a, b, c) => cover(-H + a, b, c)} size={[H, D, BOARD]} tones={board} outer={5} inner={1.3} />
      {seesInside(cover) ? (
        <>
          <Lining view={view} at={(a, c) => cover(-a, c, BOARD)} x0={3.6} c0={1.4} c1={D - 3} />
          {[-40.4, -67.6].map((x) => <Slot key={x} view={view} at={(a, c) => cover(-a, c, BOARD)} a={-x} c={14.5} />)}
          <path d={view.d([cover(-2.8, 0, BOARD), cover(0, 0, BOARD), cover(0, D, BOARD), cover(-2.8, D, BOARD)])} fill={STEEL.fill} {...line(1.1)} />
          {/* printed index */}
          <path d={view.d([cover(-98, 32, BOARD), cover(-12, 32, BOARD), cover(-12, 86, BOARD), cover(-98, 86, BOARD)])} fill={PAPER} {...line(1.4)} />
          <path d={view.d([cover(-98, 32, BOARD), cover(-12, 32, BOARD), cover(-12, 41, BOARD), cover(-98, 41, BOARD)])} fill={BLUE_L} {...line(1.2)} />
          <path d={[50, 59, 68, 77].map((r) => view.d([cover(-86.6, r, BOARD), cover(-13.6, r, BOARD)], true)).join(" ")} {...line(0.8, GREY)} />
          <path d={[45.5, 54.5, 63.5, 72.5, 81.5].map((r) => view.d([cover(-95.4, r, BOARD), cover(-91, r, BOARD)], true)).join(" ")} {...line(1.4, BLUE)} />
          <path d={view.d([cover(-88, 32, BOARD), cover(-88, 86, BOARD)], true)} {...line(1)} />
        </>
      ) : (
        <>
          {[40.4, 67.6].map((a) => <Slot key={a} view={view} at={(x, c) => cover(-x, c, 0)} a={a} c={14.5} />)}
          <path d={view.d([cover(-3, 0, 0), cover(0, 0, 0), cover(0, D, 0), cover(-3, D, 0)])} fill={STEEL.fill} {...line(1.3)} />
        </>
      )}
    </>
  );
};
const FRONT = -46; // the row stands nearer to us than the open file

export const RingbinderObject: Draw = ({ t }) => {
  const appear = back(t, 0, 13);
  const walk = soft(t, TIP - 2, HOME + 6);
  const view = createView({ turn: 9 + walk * 13, pitch: 38 - walk * 8, far: 1300, look: mixV([-27, -16, 14], [30, -4, 46], walk), at: [98.5, 100], zoom: 0.94 + 0.24 * walk });
  const tip = tipAt(t) * (Math.PI / 2);
  const push = pushAt(t);
  const x0 = 10 + push * 1.6; // the row gives way a little
  const away = soft(t, TIP - 20, TIP + 20) * (-28 + push * 12.6);
  const pull = pullAt(t);
  const place: Place = (a, b, c) => [away - a * Math.cos(tip) + b * Math.sin(tip), c + FRONT * soft(t, SHUT + 24, HOME - 14) - pull * 15, a * Math.sin(tip) + b * Math.cos(tip)];
  let x = x0;
  const row = ROW.map((look) => { const at = x; x += look.width; return { look, at, place: ((a, b, c) => [at + b, c + FRONT, a]) as Place }; });
  const isShut = t >= TIP;
  // the lowest corner always stands on the same height of the picture: first the open cover, later the files
  const lowest = (points: V[]) => Math.max(...points.map((v) => view.p(v)[1]));
  const shutDown = soft(t, SHUT + 2, TIP - 2);
  const ground = 188 - (lowest([[-H, -W - D, 0], [0, -W - D, 0]]) * (1 - shutDown) + lowest([...cornersOf(place, W), ...row.flatMap((q) => cornersOf(q.place, q.look.width))]) * shutDown);
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Cast view={view} points={row.flatMap((q) => cornersOf(q.place, q.look.width))} />
      {isShut && <Cast view={view} points={cornersOf(place, W)} />}
      {isShut ? <path d={outlineOf(view, place, W)} fill={INK} {...line(5)} /> : <OpenFile view={view} t={t} />}
      {row.map((q) => <path key={q.look.name} d={outlineOf(view, q.place, q.look.width)} fill={INK} {...line(5)} />)}
      {isShut && <ShutFile view={view} place={place} look={MAIN} pile={0.62} />}
      {row.map((q) => <ShutFile key={q.look.name} view={view} place={q.place} look={q.look} pile={q.look.isMarbled ? 0.8 : 0.66} />)}
    </g>
  );
};
