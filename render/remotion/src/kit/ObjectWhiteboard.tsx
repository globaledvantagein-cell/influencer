import React from "react";
import { BLUE_D, type Draw, INK, RED, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cuboid, type Pt, Rod, type Tones, Turned3, type V, type View, add, createView, mixV, range, ringOf, sub, unit } from "./officeSpace";
import { BLUE_PEN, DRAWN, NOTE_WORD, RED_PEN, SPONGE, type Uv, airAt, fetchedAt, lightAt, noteAt, wipedAt, writingAt } from "./whiteboardMotion";

/**
 * Mobile whiteboard with a mind map about the way to a job. Everything written is made of single lines on the board, so the tip of a marker is always
 * exactly at the end of its line. Sources: briefs/whiteboard.md. x to the right, y away from us (0 = face of the board), z up from the floor.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const SILVER: Tones = { fill: "#C9D1DC", shade: "#8E99AA", light: "#EEF2F7" };
const PLASTIC: Tones = { fill: "#5B6677", shade: "#3B4452", light: "#7E8A9D" };
const DARK: Tones = { fill: "#434B59", shade: "#272C36", light: "#69748A" };
const WHITE: Tones = { fill: "#F4F6FA", shade: "#C3CCD9", light: "#FFFFFF" };
const FACE = "#FDFEFF";
const RED_INK = "#D3202B";
const BLUE_INK = "#1F57D6";
const [W, H] = [150, 100];
const TOP = 144;
const TRAY = TOP - H - 5.6; // upper side of the tray
const on = ([u, v]: Uv, near = 0): V => [u - W / 2, -near, TOP - v];

const Writing = ({ view, strokes, colour, w = 2 }: { view: View; strokes: Uv[][]; colour: string; w?: number }) => <path d={strokes.map((stroke) => view.d(stroke.map((q) => on(q, 0.1)), true)).join(" ")} fill="none" {...line(w, colour)} />;

/** A marker: from its tip along `to`; the cap sits on its tail while it writes. */
const Pen = ({ view, tip, to, ink }: { view: View; tip: V; to: V; ink: Tones }) => {
  const at = (s: number) => add(tip, to, s);
  const part = (from: number, shape: [number, number][], tones: Tones, inner = 0.8) => <Turned3 view={view} foot={at(from)} axis={to} shape={shape} tones={tones} n={36} outer={2.6} inner={inner} />;
  const isAway = view.depth(at(20)) > view.depth(tip); // which end is nearer to us
  const parts = [
    <React.Fragment key="nose">{part(0, [[0, 0.55], [1.3, 0.8], [1.5, 1.3], [5, 1.9]], ink, 0)}</React.Fragment>,
    <React.Fragment key="body">{part(5, [[0, 2.3], [17, 2.3]], WHITE)}</React.Fragment>,
    <React.Fragment key="cap">{part(22, [[0, 2.7], [7, 2.6], [7.8, 2]], ink)}</React.Fragment>,
  ];
  // two bands on the body, on the side that looks at us
  const band = (s: number) => { const ring = ringOf(at(s), to, 2.35, 32); const isSeen = ring.map((q) => view.sees(q, sub(q, at(s)))); const first = isSeen.findIndex((q, i) => q && !isSeen[(i + 31) % 32]); return first < 0 ? "" : view.d(range(32).map((i) => (first + i) % 32).filter((i) => isSeen[i]).map((i) => ring[i]), true); };
  return <>{isAway ? [...parts].reverse() : parts}<path d={[8.4, 18.6].map(band).join(" ")} fill="none" {...line(1.1, ink.fill)} strokeLinecap="butt" /></>;
};
const inkTones = (colour: string): Tones => ({ fill: colour, shade: blend(0.35, colour, "#0A1020"), light: blend(0.3, colour, "#FFFFFF") });

/** One block: its top and its side are too narrow for lines of their own, so they are only a light and a dark edge. */
const Sponge = ({ view, at }: { view: View; at: V }) => (
  <>
    <Cuboid view={view} at={(a, b, c) => [at[0] - 11 + a, at[1] - 9 + b, at[2] - 5 + c]} size={[22, 9, 10]} tones={{ fill: "#F2B33D", shade: "#BE8018", light: "#FFD582" }} outer={2.6} inner={0} />
    <path d={[-0.4, 2.2].map((c) => view.d([[at[0] - 7.4, at[1] - 9.1, at[2] + c], [at[0] + 7.4, at[1] - 9.1, at[2] + c]], true)).join(" ")} fill="none" {...line(1, "#BE8018")} />
  </>
);

/** Swivel castor, turned so that one sees the wheel from its side, with the fork that holds it. */
const Castor = ({ view, at }: { view: View; at: V }) => {
  const axis = unit([0.42, -0.9, 0.0]);
  const hub = add([at[0], at[1], 4.3], axis, 2.7);
  return (
    <>
      <Turned3 view={view} foot={add([at[0], at[1], 4.3], axis, -1.6)} axis={axis} shape={[[0, 4.3], [3.2, 4.3]]} tones={DARK} n={56} outer={2.6} inner={0} />
      <path d={view.d(ringOf(add([at[0], at[1], 4.3], axis, 1.7), axis, 2.7, 40))} fill={SILVER.shade} {...line(0.9)} />
      <Rod view={view} from={hub} to={[hub[0], hub[1], 9.4]} r={1.1} tones={SILVER} outer={2} inner={0} />
      <path d={view.d(ringOf(add(hub, axis, 0.8), axis, 0.7, 32))} fill={INK} />
    </>
  );
};
const Side = ({ view, s }: { view: View; s: number }) => {
  const x = s * 83.4;
  const box = (from: V, to: V, tones: Tones) => <Box view={view} from={from} to={to} tones={tones} outer={3.6} inner={1.1} />;
  return (
    <>
      <Castor view={view} at={[x, 27, 0]} />
      {box([x - 2.6, 5, 8], [x + 2.6, 30, 12], SILVER)}
      {box([x - 2.4, 0.6, 12], [x + 2.4, 5.4, 108], SILVER)}
      {box([x - 2.6, -28, 8], [x + 2.6, 5, 12], SILVER)}
      <Castor view={view} at={[x, -25, 0]} />
      <Turned3 view={view} foot={[x, -0.8, 94]} axis={[0, -1, 0]} shape={[[0, 3.6], [3.4, 3.6], [4.2, 2.8]]} tones={PLASTIC} n={48} outer={2.6} inner={0.8} />
    </>
  );
};

export const WhiteboardObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 13, pitch: 10, far: 900, look: [0, 0, 74], at: [100, 104], zoom: 1.06 });
  const ground = 189 - Math.max(view.p([-82, -29, 0])[1], view.p([82, -29, 0])[1]);
  const rect = (u0: number, v0: number, u1: number, v1: number, near = 0.05) => view.d(([[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as Uv[]).map((q) => on(q, near)));

  /* markers */
  const HOLD = unit([0.68, -0.42, 0.6]);
  const penAt = (name: "contacts" | "interview", pen: typeof BLUE_PEN, home: V) => {
    const { strokes, tip, lift } = writingAt(name, pen, t);
    const k = fetchedAt(pen, t);
    const work = on(tip, 0.4 + lift * 2.4);
    const place = mixV(home, work, k);
    // on its way it keeps clear of the board
    const clear: V = [place[0], place[1] - 11 * Math.sin(Math.min(1, Math.max(0, k)) * Math.PI), place[2]];
    return { strokes: t < pen.write ? [] : strokes, tip: clear, to: unit(mixV([1, 0, 0], HOLD, k)) };
  };
  const blue = penAt("contacts", BLUE_PEN, [-59, -4.6, TRAY + 2.6]);
  const red = penAt("interview", RED_PEN, [-27, -4.6, TRAY + 2.6]);

  /* sponge */
  const wiped = wipedAt(t);
  const s = fetchedAt(SPONGE, t);
  const spongeHome: V = [52, -0.6, TRAY + 5];
  const raw = mixV(spongeHome, on(wiped[wiped.length - 1], 0.4), s);
  const sponge: V = [raw[0], raw[1] - 9 * Math.sin(Math.min(1, Math.max(0, s)) * Math.PI), raw[2]];
  const isWiping = t > SPONGE.write;
  const wipe = view.d(wiped.map((q) => on(q, 0.12)), true);

  /* note */
  const grow = noteAt(t);
  const size = 22;
  const air = airAt(t);
  const [nu, nv] = [93.5, 67.5];
  const note = (a: number, b: number): V => { const q = 0.05; const [x, y] = [(a - 0.5) * size, b * size]; return on([nu + 13.5 + x * Math.cos(q) - y * Math.sin(q), nv + x * Math.sin(q) + y * Math.cos(q)], 0.3 + b * b * 4.2 * air); };
  const noteEdge = [note(0, 0), note(1, 0), ...range(9).map((i) => note(1, (i + 1) / 9)), ...range(9).map((i) => note(0, 1 - i / 9))];
  const [middleX, middleY] = view.p(note(0.5, 0.5));
  const shift = lightAt(t);

  const mitre = ([[0, 0], [W, 0], [W, H], [0, H]] as Pt[]).map(([u, v]) => view.d([on([u, v]), on([u + (u ? 4.4 : -4.4), v + (v ? 4.4 : -4.4)])], true)).join(" ");
  const isPenLow = (tool: typeof BLUE_PEN) => fetchedAt(tool, t) < 0.02;
  const pens = [{ ...blue, ink: inkTones(BLUE_INK), tool: BLUE_PEN }, { ...red, ink: inkTones(RED_INK), tool: RED_PEN }].map((p, i) => ({ isLow: isPenLow(p.tool), draw: <Pen key={i} view={view} tip={p.tip} to={p.to} ink={p.ink} /> }));
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Side view={view} s={-1} />
      <Box view={view} from={[-80, 1, 17]} to={[80, 5, 21]} tones={SILVER} outer={3.4} inner={1} />
      {/* board: frame, white face, corners */}
      <Box view={view} from={[-W / 2 - 4.6, 0, TOP - H - 4.6]} to={[W / 2 + 4.6, 5, TOP + 4.6]} tones={SILVER} outer={5} inner={1.4} />
      <path d={mitre} fill="none" {...line(1)} />
      <path d={rect(0, 0, W, H)} fill={FACE} {...line(1.8)} />
      <path d={`${view.d([on([1.6, H - 1.6]), on([1.6, 1.6]), on([W - 1.6, 1.6])], true)}`} fill="none" {...line(1.2, "#D5DDE8")} />

      {/* light of the window on the enamel */}
      <path d={[[27, 43], [46, 52]].map(([a, b]) => view.d(([[a + 26 + shift, 0.9], [b + 26 + shift, 0.9], [b - 18 + shift, H - 0.9], [a - 18 + shift, H - 0.9]] as Uv[]).map((q) => on(q, 0.15)))).join(" ")} fill="#BFD6F2" opacity={0.2} />
      {/* what is written; faint rests of an old drawing */}
      <path d={[view.d([on([120, 44]), on([128, 40]), on([136, 43]), on([141, 39])], true), view.d([on([118, 49]), on([138, 48])], true)].join(" ")} fill="none" {...line(1.5, "#E9EEF5")} />
      <Writing view={view} strokes={DRAWN.job} colour={INK} w={2.4} />
      <Writing view={view} strokes={DRAWN.cv} colour="#1F8A5B" />
      <Writing view={view} strokes={DRAWN.later} colour="#66717F" />
      {isWiping && (
        <g fill="none">
          <path d={wipe} {...line(13, FACE)} strokeLinecap="square" />
          {/* haze of old ink: one soft bent stroke for each way of the sponge */}
          <path d={wiped.slice(1).map((q, i) => (q[1] === wiped[i][1] ? view.d(range(13).map((n) => { const u = wiped[i][0] + ((q[0] - wiped[i][0]) * n) / 12; return on([u, q[1] + 1.6 * Math.sin(((u - 90) / 49) * Math.PI) - 0.6], 0.12); }), true) : "")).join(" ")} {...line(4.2, "#F0F4F9")} />
        </g>
      )}
      <Writing view={view} strokes={blue.strokes} colour={BLUE_INK} />
      <Writing view={view} strokes={red.strokes} colour={RED_INK} />

      {/* spare magnets */}
      {[[143, 34, RED], [143, 44, "#F2B33D"], [143, 54, "#2FA58E"]].map(([u, v, colour]) => <Turned3 key={v} view={view} foot={on([u as number, v as number], 0.1)} axis={[0, -1, 0]} shape={[[0, 3.3], [2.2, 3.3]]} tones={inkTones(colour as string)} n={40} outer={2.2} inner={0.7} />)}

      {/* note */}
      {grow > 0.05 && (
        <g transform={`translate(${middleX} ${middleY}) scale(${grow}) translate(${-middleX} ${-middleY})`}>
          <path d={view.d([note(0.03, 0.1), note(1.03, 0.1), add(note(1.05, 1), [0.6, 0, -0.8], 1 + air), add(note(0.05, 1), [0.6, 0, -0.8], 1 + air)])} fill={INK} opacity={0.2} />
          <path d={view.d(noteEdge)} fill="#FFE066" {...line(2.4)} />
          <path d={view.d([note(0.04, 0.04), note(0.96, 0.04), note(0.96, 0.2), note(0.04, 0.2)])} fill="#F2C93A" />
          <path d={view.d([note(0.05, 0.8), note(0.95, 0.8), note(0.95, 0.955), note(0.05, 0.955)])} fill="#FFEB99" />
          <path d={NOTE_WORD.map((stroke) => view.d(stroke.map(([u, v]) => note(0.1 + u / 32.5, 0.41 + v / 30)), true)).join(" ")} fill="none" {...line(1.35, BLUE_D)} />
        </g>
      )}

      {/* tray with what lies on it */}
      <Box view={view} from={[-65, -9, TRAY - 3]} to={[65, 0, TRAY]} tones={SILVER} outer={3.6} inner={1.2} />
      {s < 0.02 && <Sponge view={view} at={sponge} />}
      {pens.filter((p) => p.isLow).map((p) => p.draw)}
      <Pen view={view} tip={[35, -4.6, TRAY + 2.6]} to={[-1, 0, 0]} ink={inkTones("#1F8A5B")} />
      <Box view={view} from={[-65, -10.4, TRAY - 3]} to={[65, -9, TRAY + 1.4]} tones={SILVER} outer={2.8} inner={0.8} />
      {[-67, 63].map((x) => <Box key={x} view={view} from={[x, -11, TRAY - 3.6]} to={[x + 4.4, 0, TRAY + 2.2]} tones={PLASTIC} outer={2.6} inner={0} />)}

      <Side view={view} s={1} />
      {s >= 0.02 && <Sponge view={view} at={sponge} />}
      {pens.filter((p) => !p.isLow).map((p) => p.draw)}
    </g>
  );
};
