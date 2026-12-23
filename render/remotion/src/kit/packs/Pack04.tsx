import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { FONT } from "../theme";
import { INK, mix, type ObjectFx, OnObject, pick, ramp, range, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { CURTAIN, dustAt, edgeOf, foldDepth, lampAt, NODES, tasselAt, tieAt } from "./pack04Curtain";
import { beatAt, centreAt, during, type Facet, flyingCrane, FOLD, orderOf, paperAt, printOn, type Spot, turnInto, type View, wayAt } from "./pack04Origami";
import { bowAt, headAt, RIBBON, ribbonAt, RIM, scissorsAt, type Slice, spoolAt, springTo, stubAt, tagAt, tailAt } from "./pack04Ribbon";
import { curlOf, curlRadius, dotAt, type Drop, hangingAt, landAt, thrownAt } from "./pack04Streamers";
import { DIE, edgeRadius, fillAt, flameAt, meltAt, pathTo, SPOT, spoonAt, stampAt, streamAt, streamRadius, tailsAt, WAX, waxAt } from "./pack04Wax";

/**
 * Cloth and paper. Laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const n1 = (v: number) => v.toFixed(1);
const at = (x: number, y: number) => `${n1(x)} ${n1(y)}`;
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;

/**
 * The page in units of the object's board. A Short centres object and text in a box, `near` = first free line under the text.
 * 16:9 scales the object with the width of its headline (1.07 to 1.48 times), so an effect cannot know the edges of the page: there things stand on a
 * board between object and text (`foot` = its lower edge) that is wide enough for every size, and nothing passes the text.
 */
const roomOf = (size: number, W: number, H: number) => {
  if (W > H) return { isShort: false, left: -520, right: 720, foot: 213, near: 318 };
  const top = 812 - (size * 1.04 + mix(400, 250, ramp(size, 360, 600))) / 2;
  const [unit, half] = [size / 200, (W / 2 / size) * 200];
  return { isShort: true, left: 100 - half, right: 100 + half, foot: (H - top) / unit, near: (1345 - top) / unit };
};

/* ------------------------------------------------------------------ table (ribbon and wax) */
type Wood = { top: string; shine: string; grain: string; edge: string; low: string };
const BEECH: Wood = { top: "#E9BE86", shine: "#FBE3BE", grain: "#C9924F", edge: "#C48A48", low: "#A36D30" };
const WALNUT: Wood = { top: "#A8683A", shine: "#D79A66", grain: "#814A24", edge: "#7C4521", low: "#5A2E12" };
/** A table top along the foot of the page: lit back edge, grain, thick front edge. */
const Table: React.FC<{ from: number; to: number; top: number; foot: number; wood: Wood }> = ({ from, to, top, foot, wood }) => (
  <>
    <path d={`M${from - 6} ${n1(top)}H${to + 6}V${foot + 6}H${from - 6}Z`} fill={wood.top} stroke={INK} strokeWidth="2.800" />
    <path d={`M${from} ${n1(top + 2.6)}H${to}`} stroke={wood.shine} strokeWidth="2.600" />
    <path d={range(11).map((i) => { const y = top + 6 + pick(i, "tgY") * (foot - top - 24); const x = mix(from, to - 40, pick(i, "tgX")); return `M${at(x, y)}q14 ${n1(mix(-2, 2, pick(i, "tgQ")))} ${n1(mix(30, 64, pick(i, "tgL")))} 0`; }).join("")} fill="none" stroke={wood.grain} strokeWidth="1.300" />
    <path d={`M${from - 6} ${n1(foot - 13)}H${to + 6}V${foot + 6}H${from - 6}Z`} fill={wood.edge} stroke={INK} strokeWidth="2.400" />
    <path d={`M${from} ${n1(foot - 9)}H${to}`} stroke={wood.low} strokeWidth="3" strokeOpacity="0.6" />
  </>
);

/* ------------------------------------------------------------------ RibbonWrap */
type Satin = { face: string[]; back: string[]; hem: string };
const RED_SATIN: Satin = { face: ["#8F1420", "#AE1A27", "#CB2330", "#DD303B", "#EC4A50", "#F8736F", "#FFA79C"], back: ["#650D17", "#77121C", "#8B1823", "#9F202B", "#B02D36", "#BE3E45", "#C95357"], hem: "#FFD0C6" };

/** Pieces of ribbon in space: ink edge, seven tones of satin from the light, a fine woven line along both edges, `hasEnd` = cut like a swallow's tail. */
const RibbonStrip: React.FC<{ runs: Slice[][]; satin: Satin; hasEnd?: boolean; line?: number }> = ({ runs, satin, hasEnd, line = 2.4 }) => {
  const tones = satin.face.length;
  const paths: Record<string, string> = {};
  let all = "";
  let hem = "";
  const add = (d: string, slice: Slice) => {
    const tone = Math.max(0, Math.min(tones - 1, Math.round(((slice.lit + 1) / 2) * (tones - 1))));
    const color = (slice.isBack ? satin.back : satin.face)[tone];
    paths[color] = (paths[color] ?? "") + d;
    all += d;
  };
  for (const slices of runs) for (let i = 1; i < slices.length; i++) {
    const [a, b] = [slices[i - 1], slices[i]];
    add(`M${at(a.x - a.wx, a.y - a.wy)}L${at(b.x - b.wx, b.y - b.wy)}L${at(b.x + b.wx, b.y + b.wy)}L${at(a.x + a.wx, a.y + a.wy)}Z`, b);
    if (Math.hypot(b.wx, b.wy) > 3) for (const side of [-0.72, 0.72]) hem += `M${at(a.x + a.wx * side, a.y + a.wy * side)}L${at(b.x + b.wx * side, b.y + b.wy * side)}`;
  }
  const last = runs[runs.length - 1];
  if (hasEnd && last.length > 1) {
    const [a, b] = last.slice(-2);
    const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [ex, ey] = [((b.x - a.x) / far) * 6.5, ((b.y - a.y) / far) * 6.5];
    add(`M${at(b.x - b.wx, b.y - b.wy)}L${at(b.x - b.wx + ex, b.y - b.wy + ey)}L${at(b.x, b.y)}L${at(b.x + b.wx + ex, b.y + b.wy + ey)}L${at(b.x + b.wx, b.y + b.wy)}Z`, b);
  }
  return (
    <>
      <path d={all} fill={INK} stroke={INK} strokeWidth={line} />
      {Object.entries(paths).map(([color, d]) => <path key={color} d={d} fill={color} stroke={color} strokeWidth="0.5" />)}
      <path d={hem} fill="none" stroke={satin.hem} strokeWidth="0.7" strokeOpacity="0.6" strokeLinecap="butt" />
    </>
  );
};

/** One loop of the bow, to the right: the outside, its shaded lower half, a look into the loop, folds that run into the knot. */
const BowLoop: React.FC<{ satin: Satin }> = ({ satin: { face, back, hem } }) => (
  <g strokeWidth="2.4">
    <path d="M0 -3C9 -19 31 -29 43 -19C51 -11 48 6 39 11C28 15 10 9 0 4Z" fill={face[3]} stroke={INK} />
    <path d="M1 3.500C10 8 28 13.500 38.500 9.800C41 7 42 4 42 1C30 5.500 13 3 1 1Z" fill={face[1]} />
    <path d="M7 -10C16 -20 31 -25.500 40 -19.500C31 -19 18 -13 9 -5Z" fill={face[5]} />
    <path d="M14 -13C21 -18.500 30 -21.500 36 -20.200C29 -18.500 21 -14.500 15 -11Z" fill={face[6]} />
    <path d="M43 -19C35 -15 32.500 3 39 11C48 6 51 -11 43 -19Z" fill={back[1]} stroke={INK} strokeWidth="1.6" />
    <path d="M43.500 -15C39.500 -10 38.500 0 40.800 6.500C46 2 47.500 -8.500 43.500 -15Z" fill={back[4]} />
    <path d="M4 -4C11 -9 18 -11 25 -11.500M4 0.500C12 -1 20 -1 28 1M5 3C12 5 18 6.500 24 7" fill="none" stroke={INK} strokeWidth="1.1" strokeOpacity="0.55" />
    <path d="M6 -12.500C15 -22 31 -27 41 -19.500" fill="none" stroke={hem} strokeWidth="0.8" strokeOpacity="0.75" />
  </g>
);
/** A tail of the bow hangs from the knot and swings; it is cut like a swallow's tail. */
const tailSlices = (side: number, long: number, open: number, wag: number, t: number): Slice[] =>
  range(15).map((i) => {
    const k = i / 14;
    const wave = Math.sin(k * 5.2 - t * 0.09 + side) * 2.6 * k + wag * 7 * k * k;
    const turn = Math.sin(k * 4.6 + side * 0.9 - t * 0.05);
    return { x: side * (4 + 21 * k ** 0.8) * open + wave, y: 3 + long * k * open, wx: 5.8 * (0.6 + 0.4 * k) * Math.cos(turn * 0.7), wy: side * -1.7 * k, lit: turn * -side * 0.8 + 0.1, isBack: false, isFront: true, s: k };
  });

/** A gift: front, shaded side, lid with an edge, ribbon with its own shade and a small bow; stands with its foot at (0, 0). */
const Gift: React.FC<{ wide: number; tall: number; colors: readonly [string, string, string]; ribbon: readonly [string, string]; lift: number; pattern: "dots" | "stripes" }> = ({ wide, tall, colors: [paper, shade, light], ribbon, lift, pattern }) => {
  const w = wide / 2;
  const lid = tall * 0.24;
  const marks = pattern === "dots"
    ? range(15).map((i) => ellipse(-w + 6 + (i % 5) * (wide - 12) / 4, -tall + lid + 7 + Math.floor(i / 5) * ((tall - lid) / 3.1) - (i % 2) * 2, 1.5)).join("")
    : range(6).map((i) => `M${n1(-w + 4 + i * (wide - 8) / 5)} ${n1(-tall + lid)}V-1`).join("");
  return (
    <g stroke={INK} strokeWidth="2.4">
      <path d={`M${-w} ${n1(-tall)}H${w}V0H${-w}Z`} fill={paper} />
      <path d={marks} fill={pattern === "dots" ? light : "none"} stroke={pattern === "dots" ? "none" : light} strokeWidth="2.2" strokeLinecap="butt" />
      <path d={`M${n1(w * 0.62)} ${n1(-tall)}H${n1(w - 1.2)}V-1.200H${n1(w * 0.62)}Z`} fill={shade} fillOpacity="0.75" stroke="none" />
      <path d={`M-5 ${n1(-tall)}H5V0H-5Z`} fill={ribbon[0]} strokeWidth="1.6" /><path d={`M1.500 ${n1(-tall)}H4.200V-1H1.500Z`} fill={ribbon[1]} stroke="none" />
      <path d={`M${n1(-w + 1)} ${n1(-tall + lid + 1.5)}H${n1(w - 1)}`} stroke={INK} strokeOpacity="0.25" strokeWidth="3.4" strokeLinecap="butt" />
      <g transform={`translate(0 ${n1(-lift)}) rotate(${n1(lift * 0.7)} ${w} ${n1(-tall)})`}>
        <path d={`M${n1(-w - 3)} ${n1(-tall - 1)}H${n1(w + 3)}V${n1(-tall + lid)}H${n1(-w - 3)}Z`} fill={paper} />
        <path d={`M${n1(-w - 1.8)} ${n1(-tall + 0.6)}H${n1(w + 1.8)}V${n1(-tall + 3)}H${n1(-w - 1.8)}Z`} fill={light} stroke="none" />
        <path d={`M${n1(w * 0.66)} ${n1(-tall + 0.2)}H${n1(w + 1.8)}V${n1(-tall + lid - 1.2)}H${n1(w * 0.66)}Z`} fill={shade} fillOpacity="0.75" stroke="none" />
        <path d={`M-5 ${n1(-tall - 1)}H5V${n1(-tall + lid)}H-5Z`} fill={ribbon[0]} strokeWidth="1.6" />
        <g transform={`translate(0 ${n1(-tall - 2)})`} strokeWidth="1.8">
          <path d="M0 0C-4 -13 -19 -15 -18 -6C-17 1 -6 2 0 0ZM0 0C4 -13 19 -15 18 -6C17 1 6 2 0 0Z" fill={ribbon[0]} />
          <path d="M-4 -2C-7 -8 -13 -9 -14 -6C-13 -3 -8 -1.500 -4 -2ZM4 -2C7 -8 13 -9 14 -6C13 -3 8 -1.500 4 -2Z" fill={ribbon[1]} stroke="none" />
          <path d="M-3.500 -3.500H3.500V2.500H-3.500Z" fill={ribbon[0]} />
        </g>
      </g>
    </g>
  );
};
/** Two rolls of wrapping paper lie on the table, the front one with its loose edge. (0, 0) = under the middle of the back roll. */
const PaperRolls: React.FC = () => (
  <g stroke={INK} strokeWidth="2.400">
    <path d={ellipse(4, 1, 46, 4)} fill="#7A4E1E" fillOpacity="0.4" stroke="none" />
    <path d="M-40 -18H38Q43 -18 43 -9Q43 0 38 0H-40Z" fill="#1F6FEB" /><path d="M-40 -6H42.500Q42 0 38 0H-40Z" fill="#1554C0" stroke="none" /><path d="M-34 -14.500H36" stroke="#8FB8FA" strokeWidth="2" />
    <path d="M-26 -17L-31 -1M-12 -17L-17 -1M2 -17L-3 -1M16 -17L11 -1M30 -17L25 -1" stroke="#fff" strokeWidth="2.600" strokeOpacity="0.8" strokeLinecap="butt" />
    <path d={ellipse(-40, -9, 5, 9)} fill="#EAF2FF" /><path d={ellipse(-40, -9, 2.200, 4.500)} fill="#8A6232" strokeWidth="1.500" />
    <g transform="translate(10 -16) rotate(-3)">
      <path d="M-36 -15H30Q35 -15 35 -7.500Q35 0 30 0H-36Z" fill="#FFC53D" /><path d="M-36 -5H34.500Q34 0 30 0H-36Z" fill="#E09A17" stroke="none" /><path d="M-30 -12H28" stroke="#FFF1BF" strokeWidth="1.800" />
      <path d={range(9).map((i) => ellipse(-27 + i * 7, i % 2 ? -4.500 : -9.500, 1.700)).join("")} fill="#DD1F26" stroke="none" />
      <path d={ellipse(-36, -7.500, 4.200, 7.500)} fill="#FFF6DC" /><path d={ellipse(-36, -7.500, 1.900, 3.800)} fill="#8A6232" strokeWidth="1.500" />
    </g>
  </g>
);
/** Tailor's scissors, points to the left, screw at (0, 0). `open` = degrees of each blade. */
const Scissors: React.FC<{ open: number }> = ({ open }) => (
  <>
    {[1, -1].map((side) => (
      <g key={side} transform={`rotate(${n1(open * side)}) scale(1 ${side})`} stroke={INK} strokeWidth="2.2">
        <path d="M4 3.500L-20 2.500L-40 -0.500Q-22 -5 4 -4Z" fill="#DCE3EC" />
        <path d="M3 -1L-37 -0.800Q-20 -4 3 -3.200Z" fill="#fff" stroke="none" /><path d="M3 2.700L-20 1.700L-34 -0.200L3 0.600Z" fill="#A9B4C4" stroke="none" />
        <path d="M2 -4Q14 -5 20 -11Q27 -18 37 -16Q48 -13 46 -3Q43 6 32 5Q24 4 20 1Q14 -1 4 4Z" fill="#1F6FEB" />
        <path d="M27 -9Q33 -13 39 -10Q43 -7 40 -2.500Q36 1 30 -1Q23 -4 27 -9Z" fill="#EEF2FA" strokeWidth="1.800" />
        <path d="M8 -4Q17 -5.500 23 -11Q29 -15.500 36 -14" fill="none" stroke="#8FB8FA" strokeWidth="1.8" />
      </g>
    ))}
    <circle r="2.900" fill="#8793A6" stroke={INK} strokeWidth="1.6" /><path d="M-1.700 -1L1.700 1" stroke={INK} strokeWidth="1" />
  </>
);
/** A cardboard spool that stands on its rim: two discs with windows, the wound ribbon between them gets thinner. (0, 0) = middle of the front disc. */
const Spool: React.FC<{ radius: number; turn: number; satin: Satin }> = ({ radius, turn, satin }) => {
  const [dx, dy] = [10, -5.500]; // from the front disc to the back one
  const windows = range(5).map((i) => {
    const a = (i / 5) * Math.PI * 2;
    const spot = (r: number, w: number) => at(Math.cos(a + w) * r, Math.sin(a + w) * r);
    return `M${spot(13, -0.38)}A13 13 0 0 1 ${spot(13, 0.38)}L${spot(28.5, 0.46)}A28.500 28.500 0 0 0 ${spot(28.5, -0.46)}Z`;
  }).join("");
  const drum = `M${at(-radius * 0.48, -radius * 0.877)}l${dx} ${dy}A${n1(radius)} ${n1(radius)} 0 0 1 ${at(radius * 0.48 + dx, radius * 0.877 + dy)}l${-dx} ${-dy}Z`;
  return (
    <g stroke={INK} strokeWidth="2.4">
      <circle cx={dx} cy={dy} r={RIM} fill="#B98A4E" /><circle cx={dx} cy={dy} r={RIM - 4} fill="#D9B27A" stroke="none" />
      <path d={drum + ellipse(0, 0, radius)} fill={satin.face[2]} />
      <path d={range(4).map((i) => { const r = radius * (1 - i * 0.02) - 1; const a = -1.95 + i * 0.62; return `M${at(Math.cos(a) * r + 1, Math.sin(a) * r - 0.6)}l${dx - 2} ${dy + 1}`; }).join("")} stroke={satin.face[5]} strokeWidth="2.6" strokeOpacity="0.8" />
      <circle r={RIM} fill="none" strokeWidth="2.4" />
      <g transform={`rotate(${n1(turn)})`}>
        <path d={ellipse(0, 0, RIM) + windows} fillRule="evenodd" fill="#EBCB97" />
        <path d={ellipse(0, 0, RIM - 2.8)} fill="none" stroke="#B98A4E" strokeWidth="1.1" strokeDasharray="3 2.4" />
        <circle r="10.500" fill="#1F6FEB" strokeWidth="1.8" /><circle r="4" fill="#8A6232" strokeWidth="1.800" />
        <path d="M-7.500 -1.500A7.600 7.600 0 0 1 -1.500 -7.500M7.500 1.500A7.600 7.600 0 0 1 1.500 7.500" stroke="#fff" strokeWidth="1.300" fill="none" />
      </g>
      {/* the light stays where it is while the disc turns */}
      <path d={`M${at(-RIM + 5, -8)}A${RIM - 5} ${RIM - 5} 0 0 1 ${at(-8, -RIM + 5)}`} fill="none" stroke="#FFF3DC" strokeWidth="2.6" />
      <path d={`M${at(RIM - 3.4, 6)}A${RIM - 3} ${RIM - 3} 0 0 1 ${at(6, RIM - 3.4)}`} fill="none" stroke="#9A6E38" strokeWidth="3" strokeOpacity="0.55" />
    </g>
  );
};
const Glint: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (k <= 0 ? null : <path transform={`translate(${at(x, y)}) scale(${k.toFixed(2)}) rotate(${n1(k * 30)})`} d="M0 -9Q1 -1 9 0Q1 1 0 9Q-1 1 -9 0Q-1 -1 0 -9Z" fill="#fff" stroke={INK} strokeWidth="1.300" />);
/** 0 → 1 → 0 once in `every` frames, over 16 of them. */
const blink = (t: number, from: number, every: number) => (t < from ? 0 : Math.sin(Math.PI * Math.min(1, ((t - from) % every) / 16)));

/** A satin ribbon runs off its spool on the gift table, up the side of the page and twice round the object; it is cut, closes, and ties itself into a bow with a tag. */
export const RibbonWrap: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, left, right, foot, near } = roomOf(size, W, H);
  const satin = RED_SATIN;
  const side = isShort ? left + 9.500 : -238;
  const table = foot - (isShort ? 58 : 36);
  const stand = table + (isShort ? 24 : 17); // where things stand on the table
  const cut = isShort ? near + 40 : 106;
  const [turnY, rise] = isShort ? [236, 62] : [152, 150]; // where the ribbon turns to the object, and how high it swings
  // the way is measured once with a full spool; then the spool knows how much has left it
  const spoolX = side + 30;
  const spoolY = stand - RIM;
  const length = ribbonAt(RIBBON.tie, { start: [side, spoolY], side, turnY, rise }).at(-1)?.s ?? 1;
  const spool = spoolAt(t, length);
  const start = [spoolX - spool.away - spool.radius, spoolY] as const;
  const way = ribbonAt(t, { start, side, turnY, rise });
  const total = way[way.length - 1].s;
  const ringFrom = way.findIndex((slice, i) => i > 60 && slice.s >= 0);
  const lead = way[ringFrom - 1].s / total;
  const cutAt = way.findIndex((slice) => slice.y <= cut);
  const isCut = t >= RIBBON.cut;
  const head = headAt(t) * total;
  const tail = isCut ? Math.max(way[cutAt].s, tailAt(t, lead) * total) : 0;
  const drawn = way.filter((slice) => slice.s <= head && slice.s >= tail);
  const isRunning = head < total;
  const runs: Slice[][] = [];
  drawn.forEach((slice, i) => { if (!i || slice.isFront !== drawn[i - 1].isFront) runs.push(i ? [drawn[i - 1], slice] : [slice]); else runs[runs.length - 1].push(slice); });
  const strips = (isFront: boolean) => runs.filter((run) => run[run.length - 1].isFront === isFront).map((run, i) => {
    const isEnd = isRunning && run[run.length - 1] === drawn[drawn.length - 1];
    return (
      <g key={i}>
        {isFront && <path d={run.map((slice, q) => `${q ? "L" : "M"}${at(slice.x + 1.5, slice.y + 4.5)}`).join("")} fill="none" stroke={`url(#${id}s)`} strokeWidth={RIBBON.half * 2} strokeLinecap="butt" />}
        <RibbonStrip runs={[run]} satin={satin} hasEnd={isEnd} />
      </g>
    );
  });
  const bow = bowAt(t);
  const tag = tagAt(t);
  const scissors = scissorsAt(t);
  const come = 1 - springTo(t, 30, 0.6);
  const rest = { x: side + (isShort ? 118 : 118), y: table + (isShort ? 34 : 15) };
  const hold = { x: side + 20, y: cut };
  const lift = Math.sin(Math.PI * scissors.away) * (isShort ? 34 : 14);
  const isUp = 1 - scissors.away;
  const land = (from: number) => { const fall = ramp(t, from, from + 9) ** 2; const age = t - from - 9; return { y: (1 - fall) * -75 - Math.abs(Math.sin(age * 0.38)) * (age > 0 ? 9 * Math.exp(-age / 6) : 0), press: age > 0 ? 1 - 0.13 * Math.exp(-age / 5) * Math.cos(age * 0.7) : 1, lid: age > 0 ? 7 * Math.exp(-age / 7) * Math.abs(Math.sin(age * 0.42)) : 0, shade: fall }; };
  const gifts = [
    { x: isShort ? right - 56 : 306, wide: 62, tall: 50, from: 6, colors: ["#1F6FEB", "#1554C0", "#6FA3F7"], ribbon: ["#FFC53D", "#D98E12"], pattern: "stripes" },
    { x: isShort ? right - 126 : 243, wide: 34, tall: 30, from: 15, colors: ["#22A05A", "#17804A", "#8FD9AE"], ribbon: ["#FFF4D6", "#D8C79C"], pattern: "dots" },
  ] as const;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          {/* the ribbon's shadow lies on the object only, so it fades to both sides of it */}
          <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="25" x2="175" y1="0" y2="0"><stop offset="0" stopColor={INK} stopOpacity="0" /><stop offset="0.2" stopColor={INK} stopOpacity="0.3" /><stop offset="0.8" stopColor={INK} stopOpacity="0.3" /><stop offset="1" stopColor={INK} stopOpacity="0" /></linearGradient>
          <clipPath id={`${id}page`}><rect x={left} y={-400} width={right - left} height={foot + 410} /></clipPath>
        </defs>
        <g clipPath={`url(#${id}page)`}>
          <g transform={`translate(0 ${n1(come * 90)})`}>
            <Table from={left} to={right} top={table} foot={foot} wood={BEECH} />
            <path d={range(11).map((i) => `M${at(mix(isShort ? left + 80 : -90, isShort ? right - 10 : 330, pick(i, "sbX")), table + 7 + pick(i, "sbY") * 22)}l${n1(mix(2, 5, pick(i, "sbL")))} ${n1(mix(-1.6, 1.6, pick(i, "sbD")))}`).join("")} stroke={satin.face[3]} strokeWidth="2.200" strokeLinecap="butt" />
          </g>
          <g transform={`translate(${n1(side + (isShort ? 128 : 172))} ${n1(table + 9 + come * 90)})`}><PaperRolls /></g>
          {gifts.map((gift, i) => {
            const { y, press, lid, shade } = land(gift.from);
            return (
              <g key={i} transform={`translate(${n1(gift.x)} ${n1(stand + (i ? 8 : 0) + come * 90)}) scale(${isShort ? 1.35 : 1})`}>
                <path d={ellipse(4, 0, gift.wide * 0.62 * shade + 0.1, 4 * shade + 0.1)} fill="#7A4E1E" fillOpacity="0.45" />
                <g opacity={Math.min(1, shade * 5)} transform={`translate(0 ${n1(y)}) scale(${(2 - press).toFixed(3)} ${press.toFixed(3)})`}><Gift {...gift} lift={lid} /></g>
              </g>
            );
          })}
          <path d={ellipse(spoolX - spool.away + 7, stand + 0.5, 27, 4)} fill="#7A4E1E" fillOpacity="0.45" />
          {/* the ribbon comes out between the two discs, so the front one covers its beginning */}
          {isCut && <RibbonStrip runs={[stubAt(t, spoolY - cut, { start })]} satin={satin} hasEnd />}
          {strips(false)}
          <g transform={`translate(${at(spoolX - spool.away, spoolY)})`}><Spool radius={spool.radius} turn={spool.turn} satin={satin} /></g>
          <path d={ellipse(rest.x + 4, rest.y + 4, 38 * scissors.away + 0.1, 5 * scissors.away + 0.1)} fill="#7A4E1E" fillOpacity={0.4 * scissors.away} transform={`translate(0 ${n1(come * 90)})`} />
          <g transform={`translate(${at(mix(hold.x, rest.x, scissors.away), mix(hold.y, rest.y, scissors.away) - lift + come * 90)}) rotate(${n1(isUp * Math.sin(t * 0.3) * 1.200 + Math.sin(Math.PI * scissors.away) * 16)}) scale(1.2 ${(1.2 * mix(0.5, 1, Math.min(1, isUp * 2.500))).toFixed(3)})`}><Scissors open={scissors.open} /></g>
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {strips(true)}
        {bow.open > 0.02 && (
          <g transform="translate(100 151)">
            <g transform="translate(2 6)" opacity="0.28"><path d={`M${n1(-44 * bow.open)} -6Q${n1(-20 * bow.open)} -20 0 0Q${n1(20 * bow.open)} -20 ${n1(44 * bow.open)} -6Q${n1(30 * bow.open)} 14 0 5Q${n1(-30 * bow.open)} 14 ${n1(-44 * bow.open)} -6Z`} fill={INK} /></g>
            {[-1, 1].map((s) => <RibbonStrip key={s} runs={[tailSlices(s, 38, bow.open, bow.wag, t)]} satin={satin} hasEnd />)}
            {tag && (
              <g transform={`rotate(${n1(-30 - tag.angle * 0.5)})`}>
                <path d={`M0 0Q2 9 0 ${n1(14 * tag.fall)}`} fill="none" stroke={INK} strokeWidth="1.500" />
                <g transform={`translate(0 ${n1(12 * tag.fall)}) rotate(${n1(tag.angle * 0.22)}) scale(${mix(0.4, 1, tag.fall).toFixed(3)})`}>
                  <path d="M-6 0H6L12.500 7V37H-12.500V7Z" transform="translate(1.800 1.800)" fill={INK} stroke={INK} strokeWidth="2" />
                  <path d="M-6 0H6L12.500 7V37H-12.500V7Z" fill="#FFF4D6" stroke={INK} strokeWidth="2" /><path d="M8 3L11.500 7V36H7.500V3Z" fill="#EBD6A4" />
                  <circle cy="5.200" r="2.500" fill="#fff" stroke="#D98E12" strokeWidth="1.600" />
                  <path d="M0 21.500C-7 16.500 -6 11 -2.700 11Q-0.700 11 0 13.200Q0.700 11 2.700 11C6 11 7 16.500 0 21.500Z" fill="#DD1F26" />
                  <text y="31.500" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="8.200" fill={INK}>Für dich</text>
                </g>
              </g>
            )}
            {[-1, 1].map((s) => <g key={s} transform={`scale(${(s * bow.open).toFixed(3)} ${mix(0.55, 1, Math.min(1.2, bow.open)).toFixed(3)}) rotate(${n1(-4 + bow.wag * 5 * s)})`}><BowLoop satin={satin} /></g>)}
            <g transform={`scale(${mix(0.6, 1, Math.min(1.15, bow.open)).toFixed(3)})`}>
              <path d="M-7 -7.500Q0 -10 7 -7.500Q9.500 0 7 7.500Q0 10 -7 7.500Q-9.500 0 -7 -7.500Z" fill={satin.face[3]} stroke={INK} strokeWidth="2.400" />
              <path d="M-5.600 -6.200Q-1 -8 4 -7.200Q0 -5 -4.500 0Q-7 -3 -5.600 -6.200Z" fill={satin.face[6]} /><path d="M6 -4Q7.500 2 5.800 6.200Q0 8.300 -4 7Q4 4 6 -4Z" fill={satin.face[1]} />
              <path d="M-3.500 -8Q-1 0 -3 8.200M2.500 -8Q0.500 0 3 8.200" fill="none" stroke={INK} strokeWidth="1" strokeOpacity="0.5" />
            </g>
            <Glint x={-27} y={-19} k={blink(t, RIBBON.tie + 26, 74)} /><Glint x={33} y={-17} k={0.7 * blink(t, RIBBON.tie + 52, 74)} />
          </g>
        )}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ CurtainOpen */
const VELVET = ["#560812", "#78101B", "#991824", "#BB2230", "#D83842", "#F06A69"];
const FOLD_TONES = [3, 4, 5, 4, 3, 2, 1, 0, 1, 2]; // across one fold: a round front lit from the left, then the dark valley
const GOLD = { deep: "#B9780C", mid: "#EBA91F", light: "#FFD968", pale: "#FFF1BF" };
const RAIL = -27;
const HEM = 193;
const TIE_Y = 116;

/** The left half of the curtain; the right one is its mirror image. `reach` = where its edge ends, at the rail. */
const CurtainHalf: React.FC<{ t: number; outer: number; reach: number; folds: number; glow: number; id: string }> = ({ t, outer, reach, folds, glow, id }) => {
  const share = edgeOf(t);
  const tied = tieAt(t);
  const closed = 104 - outer;
  const rows = range(NODES);
  const yOf = (i: number) => mix(RAIL, HEM, i / (NODES - 1));
  const slim = reach - Math.min(72, (reach - outer) * 0.5); // where the cord holds it
  // the front edge: hanging free, then drawn in by the cord and falling out again below it
  const edge = rows.map((i) => {
    const y = yOf(i);
    const free = mix(104, reach, share[i]);
    const above = ramp(y, RAIL, TIE_Y);
    const held = y < TIE_Y ? mix(reach + 6, slim, above ** 2.2) : mix(slim, reach - 5, Math.sin(ramp(y, TIE_Y, HEM) * 1.35));
    return mix(free, Math.max(outer + 6, held), Math.min(1.08, tied));
  });
  const depth = rows.map((i) => foldDepth(closed, Math.max(10, edge[i] - outer), folds));
  const spot = (u: number, i: number) => {
    const wave = Math.sin(u * folds * Math.PI * 2) * (edge[i] - outer) * 0.006 + Math.sin(i * 0.5 - t * 0.045 + u * 9) * 0.9 * (i / NODES);
    const sag = i === NODES - 1 ? Math.min(5, depth[i] * 0.13) * Math.cos((u * folds - 0.25) * Math.PI * 2) : 0;
    return [mix(outer, edge[i], u) + wave, yOf(i) + sag] as const;
  };
  const paths = VELVET.map(() => "");
  const strips = folds * FOLD_TONES.length;
  for (let q = 0; q < strips; q++) {
    const [a, b] = [q / strips, Math.min(1, (q + 1.15) / strips)];
    paths[FOLD_TONES[q % FOLD_TONES.length]] += `M${rows.map((i) => at(...spot(a, i))).join("L")}L${rows.map((i) => at(...spot(b, NODES - 1 - i))).join("L")}Z`;
  }
  const across = range(strips + 1).map((q) => q / strips);
  const line = (u: number, from = 0) => `M${rows.slice(from).map((i) => at(...spot(u, i))).join("L")}`;
  const shape = `M${at(outer, RAIL)}L${rows.map((i) => at(...spot(1, i))).join("L")}L${[...across].reverse().map((u) => at(...spot(u, NODES - 1))).join("L")}Z`;
  const band = (up: number, down: number) => {
    const low = (u: number, lift: number) => { const [x, y] = spot(u, NODES - 1); return at(x, y - lift); };
    return `M${across.map((u) => low(u, up)).join("L")}L${[...across].reverse().map((u) => low(u, down)).join("L")}Z`;
  };
  const fringe = range(folds * 13).map((q) => { const [x, y] = spot((q + 0.5) / (folds * 13), NODES - 1); return `M${at(x, y - 1)}v${n1(6.5 + 0.8 * Math.sin(q * 2.1))}`; }).join("");
  const swing = tasselAt(t);
  const held = Math.round(((TIE_Y - RAIL) / (HEM - RAIL)) * (NODES - 1));
  const cordEnd = edge[held] + 1.5;
  return (
    <>
      <path d={ellipse((outer + edge[NODES - 1]) / 2 + 5, HEM + 4, (edge[NODES - 1] - outer) / 2 + 6, 5)} fill="#3B1C0A" fillOpacity="0.45" />
      <path d={shape} fill={VELVET[2]} stroke={INK} strokeWidth="5" />
      {paths.map((d, i) => <path key={i} d={d} fill={VELVET[i]} stroke={VELVET[i]} strokeWidth="0.35" />)}
      {/* lines in the valleys, not all the way: velvet has soft folds */}
      <path d={range(folds).map((q) => line((q + 0.76) / folds, q % 2 ? 3 : 0)).join("")} fill="none" stroke={INK} strokeWidth="1.3" strokeOpacity="0.55" />
      <path d={range(folds).map((q) => `M${rows.slice(2 + (q % 3), 12 + (q % 5)).map((i) => at(...spot((q + 0.27) / folds, i))).join("L")}`).join("")} fill="none" stroke="#FFA59C" strokeWidth="1.2" strokeOpacity="0.6" />
      {/* the stage light falls on the edge that faces it */}
      <path d={line(0.992)} fill="none" stroke={GOLD.light} strokeWidth="3.2" strokeOpacity={(0.85 * glow).toFixed(2)} />
      <path d={band(15, 5)} fill={GOLD.mid} stroke={INK} strokeWidth="1.4" />
      <path d={band(12.5, 10.5)} fill={GOLD.pale} /><path d={band(7, 5.4)} fill={GOLD.deep} />
      <path d={range(folds * 2).map((q) => { const [x, y] = spot((q + 0.5) / (folds * 2), NODES - 1); return `M${at(x, y - 12.2)}l2.2 2.600l-2.200 2.600l-2.200 -2.600Z`; }).join("")} fill="#BB2230" stroke={INK} strokeWidth="0.7" />
      <path d={fringe} stroke={INK} strokeWidth="2.8" strokeLinecap="butt" /><path d={fringe} stroke={GOLD.mid} strokeWidth="1.7" strokeLinecap="butt" />
      <path d={line(1)} fill="none" stroke={INK} strokeWidth="2.4" />
      {tied > 0.02 && (
        <g opacity={Math.min(1, tied * 4)}>
          <path d={`M${at(outer, TIE_Y - 14)}Q${at(mix(outer, cordEnd, 0.5), TIE_Y + 13)} ${at(cordEnd, TIE_Y - 1)}`} fill="none" stroke={INK} strokeWidth="8.500" />
          <path d={`M${at(outer, TIE_Y - 14)}Q${at(mix(outer, cordEnd, 0.5), TIE_Y + 13)} ${at(cordEnd, TIE_Y - 1)}`} fill="none" stroke={GOLD.mid} strokeWidth="5.600" />
          <path d={`M${at(outer, TIE_Y - 14)}Q${at(mix(outer, cordEnd, 0.5), TIE_Y + 13)} ${at(cordEnd, TIE_Y - 1)}`} fill="none" stroke={GOLD.pale} strokeWidth="5" strokeDasharray="1.700 3.400" strokeLinecap="butt" />
          <g transform={`translate(${at(cordEnd - 5, TIE_Y + 4)}) rotate(${n1(-swing)})`} stroke={INK} strokeWidth="1.8">
            <path d="M0 -5V9" strokeWidth="5" /><path d="M0 -5V9" stroke={GOLD.mid} strokeWidth="2.600" />
            <path d="M-6.500 17Q-9 31 -9.500 41Q0 45 9.500 41Q9 31 6.500 17Z" fill={GOLD.mid} />
            <path d="M-4 20L-5.500 41M-1.300 20L-1.800 42.500M1.400 20L1.900 42.500M4.200 20L5.600 41" stroke={GOLD.deep} strokeWidth="1.300" />
            <path d="M-5.600 21Q-7 31 -7.500 39" stroke={GOLD.pale} strokeWidth="1.700" fill="none" />
            <path d="M-6 9Q-8.500 14 -6 18.500H6Q8.500 14 6 9Q0 5.500 -6 9Z" fill={GOLD.light} /><path d="M-6.500 15.500H6.500" stroke={VELVET[3]} strokeWidth="2.400" strokeLinecap="butt" />
          </g>
        </g>
      )}
      <path d={shape} fill={`url(#${id}top)`} />
    </>
  );
};

/** The gathered cloth over the stage: swags with folds and a fringe, falling ends between them, a gilded moulding on top. */
const Valance: React.FC<{ from: number; to: number; count: number; t: number }> = ({ from, to, count, t }) => {
  const wide = (to - from) / count;
  const nudge = 1.6 * Math.exp(-Math.max(0, t - CURTAIN.opened) / 30) * Math.sin(Math.max(0, t - CURTAIN.opened) * 0.3);
  const curve = (i: number, k: number, drop: number) => { const x = from + i * wide; return `M${at(x + wide * 0.03 * (1 - k), RAIL - 3)}Q${at(x + wide / 2 + nudge * k, RAIL - 3 + drop * 2 * k)} ${at(x + wide * (1 - 0.03 * (1 - k)), RAIL - 3)}`; };
  const drop = 25;
  const all = (k: number) => range(count).map((i) => curve(i, k, drop)).join("");
  const ends = range(count + 1).map((i) => from + i * wide);
  return (
    <g>
      <path d={range(count).map((i) => curve(i, 1.12, drop)).join("")} fill="#30070C" fillOpacity="0.35" transform="translate(2 5)" />
      <path d={all(1)} fill={VELVET[2]} stroke={INK} strokeWidth="2.600" />
      <path d={all(0.86)} fill={VELVET[4]} /><path d={all(0.74)} fill={VELVET[1]} /><path d={all(0.66)} fill={VELVET[3]} />
      <path d={all(0.5)} fill={VELVET[4]} /><path d={all(0.4)} fill={VELVET[1]} /><path d={all(0.33)} fill={VELVET[3]} /><path d={all(0.17)} fill={VELVET[1]} />
      <path d={all(0.93) + all(0.58)} fill="none" stroke="#FF9C94" strokeWidth="1" strokeOpacity="0.7" />
      <path d={all(1)} fill="none" stroke={INK} strokeWidth="8.500" strokeLinecap="butt" transform="translate(0 2.500)" />
      <path d={all(1)} fill="none" stroke={GOLD.deep} strokeWidth="6.400" strokeLinecap="butt" transform="translate(0 2.500)" /><path d={all(1)} fill="none" stroke={GOLD.light} strokeWidth="6.400" strokeDasharray="1.700 1" strokeLinecap="butt" transform="translate(0 2.500)" />
      <path d={all(1)} fill="none" stroke={GOLD.pale} strokeWidth="1.600" />
      {ends.map((x, i) => (
        <g key={i} transform={`translate(${n1(x)} ${RAIL - 3}) rotate(${n1(nudge * 1.4)})`} strokeWidth="2">
          <path d="M-9 0H9L8 27L3.500 22L0 38L-3.500 22L-8 27Z" fill={VELVET[3]} stroke={INK} />
          <path d="M-4.500 0H-1L-2 24L-3.500 22L-6 25ZM5 0H8L7 25.500L3.500 22Z" fill={VELVET[1]} /><path d="M0.500 0H4L2.500 25L0 36Z" fill={VELVET[4]} />
          <path d="M-8 27L-3.500 22L0 38L3.500 22L8 27" fill="none" stroke={INK} strokeWidth="4.400" /><path d="M-8 27L-3.500 22L0 38L3.500 22L8 27" fill="none" stroke={GOLD.light} strokeWidth="2.200" />
        </g>
      ))}
      <path d={`M${from - 6} ${RAIL - 9}H${to + 6}V${RAIL + 1}H${from - 6}Z`} fill={GOLD.mid} stroke={INK} strokeWidth="2.600" />
      <path d={`M${from} ${RAIL - 6.600}H${to}`} stroke={GOLD.pale} strokeWidth="1.700" /><path d={`M${from} ${RAIL - 1.400}H${to}`} stroke={GOLD.deep} strokeWidth="2.200" />
      <path d={range(Math.floor((to - from) / 9)).map((i) => ellipse(from + 4.500 + i * 9, RAIL - 4, 1.500)).join("")} fill={GOLD.deep} />
      {ends.map((x) => <path key={x} transform={`translate(${n1(x)} ${RAIL - 4})`} d="M0 -5.500L6.500 0L0 5.500L-6.500 0Z" fill={GOLD.light} stroke={INK} strokeWidth="1.700" />)}
    </g>
  );
};

/** A stage lamp with barn doors, hangs at (0, 0), shines along +y before `turn`. */
const StageLamp: React.FC<{ turn: number; glow: number }> = ({ turn, glow }) => (
  <g stroke={INK} strokeWidth="2">
    <path d="M0 -14V-4" strokeWidth="3.400" /><path d="M-9 4V-3Q-9 -5 -7 -5H7Q9 -5 9 -3V4" fill="none" strokeWidth="2.400" />
    <g transform={`rotate(${n1(turn)})`}>
      <path d="M-6 -8Q0 -12 6 -8L8 11H-8Z" fill="#3A4560" /><path d="M2.500 -9.500L6 -8L8 11H3.800Z" fill="#242D43" stroke="none" />
      <path d="M-4.500 -4H4.500M-5 -0.500H5M-5.400 3H5.400" stroke="#8592B0" strokeWidth="1.200" />
      <path d="M-8 11L-13 20L-8.500 21L-6 13ZM8 11L13 20L8.500 21L6 13Z" fill="#242D43" strokeWidth="1.600" />
      <path d="M-8 11H8" strokeWidth="5" /><path d="M-7 11.500H7" stroke={GOLD.light} strokeWidth="2.800" strokeOpacity={(0.25 + 0.75 * glow).toFixed(2)} />
    </g>
  </g>
);

/** A row of theatre seats seen from behind; the light from the stage draws a warm line along their tops. */
const SeatRow: React.FC<{ y: number; from: number; to: number; wide: number; shift: number; shade: number; glow: number; first: number; reserved?: boolean }> = ({ y, from, to, wide, shift, shade, glow, first, reserved }) => {
  const count = Math.ceil((to - from) / wide) + 1;
  const tall = wide * 1.05;
  const xs = range(count).map((i) => from + (i + shift) * wide);
  const w = wide * 0.44;
  const each = (draw: (x: number) => string) => xs.map(draw).join("");
  const back = (x: number, inset: number, top: number) => `M${at(x - w + inset, y + tall)}V${n1(y + wide * 0.26 + top)}Q${at(x - w + inset, y + top)} ${at(x - w * 0.55, y + top)}Q${at(x, y + top - wide * 0.09)} ${at(x + w * 0.55, y + top)}Q${at(x + w - inset, y + top)} ${at(x + w - inset, y + wide * 0.26 + top)}V${n1(y + tall)}Z`;
  const rim = each((x) => `M${at(x - w + 1.800, y + wide * 0.24)}Q${at(x - w + 1.800, y + 1.500)} ${at(x - w * 0.55, y + 1.500)}Q${at(x, y + 1.500 - wide * 0.09)} ${at(x + w * 0.55, y + 1.500)}Q${at(x + w - 1.800, y + 1.500)} ${at(x + w - 1.800, y + wide * 0.24)}`);
  const plate = wide * 0.15;
  const middle = xs.reduce((best, x) => (Math.abs(x - 100) < Math.abs(best - 100) ? x : best), xs[0]);
  return (
    <g strokeWidth={2.200 + wide * 0.008} stroke={INK}>
      <path d={each((x) => `M${at(x - wide / 2 - wide * 0.05, y + tall)}V${n1(y + wide * 0.5)}Q${at(x - wide / 2, y + wide * 0.42)} ${at(x - wide / 2 + wide * 0.05, y + wide * 0.5)}V${n1(y + tall)}Z`)} fill="#8A4B22" />
      <path d={each((x) => back(x, 0, 0))} fill="#9C5426" />
      <path d={each((x) => back(x, wide * 0.07, wide * 0.075))} fill="#B4202E" strokeWidth="1.600" />
      <path d={each((x) => `M${at(x + w * 0.5, y + tall)}V${n1(y + wide * 0.16)}Q${at(x + w * 0.8, y + wide * 0.16)} ${at(x + w * 0.8, y + wide * 0.36)}V${n1(y + tall)}Z`)} fill="#8A1622" stroke="none" />
      <path d={each((x) => `M${at(x - w * 0.6, y + tall)}V${n1(y + wide * 0.3)}M${at(x + w * 0.62, y + tall)}V${n1(y + wide * 0.3)}`)} stroke="#7A111C" strokeWidth="1.500" fill="none" />
      <path d={each((x) => `M${at(x - w * 0.78, y + wide * 0.62)}Q${at(x - w * 0.82, y + wide * 0.24)} ${at(x - w * 0.42, y + wide * 0.2)}`)} stroke="#E8595C" strokeWidth="2.200" fill="none" />
      <path d={each((x) => range(5).map((q) => ellipse(x + (q - 2) * w * 0.36, y + wide * (0.062 - 0.028 * (1 - ((q - 2) / 2) ** 2)) - 1.200, 1.050)).join(""))} fill={GOLD.light} stroke="none" />
      <path d={each((x) => `M${at(x - plate, y + wide * 0.33)}h${n1(plate * 2)}v${n1(plate * 1.150)}h${n1(-plate * 2)}Z`)} fill={GOLD.light} strokeWidth="1.500" />
      <g fontFamily={FONT.display} fontWeight="700" fontSize={wide * 0.16} fill={INK} stroke="none" textAnchor="middle">{xs.map((x, i) => <text key={i} x={x} y={y + wide * 0.468}>{first + i}</text>)}</g>
      <path d={each((x) => back(x, 0, 0))} fill="#23060C" fillOpacity={shade} stroke="none" />
      <path d={rim} fill="none" stroke={GOLD.light} strokeWidth={1.500 + wide * 0.014} strokeOpacity={(0.12 + 0.88 * glow).toFixed(2)} />
      {reserved && (
        <g transform={`translate(${at(middle, y + wide * 0.17)}) scale(${n1(wide / 60)}) rotate(-4)`}>
          <path d="M-13 0Q0 -7 13 0" fill="none" strokeWidth="1.400" /><path d="M-22 0H22V22H-22Z" transform="translate(1.800 2.200)" fill={INK} />
          <path d="M-22 0H22V22H-22Z" fill="#FFF8E4" strokeWidth="1.800" /><path d="M-19.500 2.500H19.500V19.500H-19.500Z" fill="none" stroke="#D98E12" strokeWidth="1" />
          <text y="10.500" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="8.600" fill={INK} stroke="none">RESERVIERT</text>
          <path d="M0 11.800L1.400 14.500L4.400 14.900L2.200 17L2.800 19.900L0 18.500L-2.800 19.900L-2.200 17L-4.400 14.900L-1.400 14.500Z" fill="#DD1F26" stroke="none" />
        </g>
      )}
    </g>
  );
};

/** A velvet curtain hides the object, is drawn open on its rail and tied back; the lamps find the object, their light falls on the seats below. */
export const CurtainOpen: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, left, right, near } = roomOf(size, W, H);
  const [from, to] = [left - 8, right + 8];
  const reach = isShort ? left + 42 : -196;
  const folds = isShort ? 7 : 16;
  const come = 1 - springTo(t + 6, 34, 0.7);
  const lamps = [lampAt(t - CURTAIN.opened + 6, 0), lampAt(t - CURTAIN.opened + 6, 5)];
  const glow = (lamps[0] + lamps[1]) / 2;
  const floor = { back: 180, lip: 203 };
  const search = (i: number) => (i ? -1 : 1) * (26 * (1 - springTo(t - CURTAIN.opened - 6 - i * 7, 40, 0.5)) + 1.800 * Math.sin(t * 0.03 + i * 2));
  const hang = isShort ? 76 : 118;
  const beams = [-1, 1].map((s, i) => {
    const [x, y] = [100 + s * hang, 4];
    const aim = (Math.atan2(100 - x, 122 - y) * 180) / Math.PI + search(i); // degrees off straight down
    return { x, y, turn: -aim, glow: lamps[i] };
  });
  const boards = range(isShort ? 15 : 41).map((i, _, all) => { const k = i / (all.length - 1) - 0.5; return `M${at(100 + k * (to - from) * 0.8, floor.back)}L${at(100 + k * (to - from) * 1.250, floor.lip)}`; }).join("");
  const shells = range(isShort ? 7 : 19).map((i, _, all) => mix(left + 24, right - 24, i / (all.length - 1)));
  const rows = isShort
    ? [{ wide: 54, y: near + 6, shift: 0.1, shade: 0.12 }, { wide: 68, y: near + 53, shift: 0.62, shade: 0.24 }, { wide: 88, y: near + 113, shift: 0.05, shade: 0.4 }]
    : [{ wide: 60, y: near, shift: 0.33, shade: 0.12 }, { wide: 76, y: near + 48, shift: 0.16, shade: 0.24 }, { wide: 92, y: near + 108, shift: 0.24, shade: 0.4 }];
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <linearGradient id={`${id}beam`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="18" y2="185"><stop offset="0" stopColor="#FFC21F" stopOpacity="1" /><stop offset="0.5" stopColor="#FFD044" stopOpacity="0.7" /><stop offset="1" stopColor="#FFD75E" stopOpacity="0.3" /></linearGradient>
          <radialGradient id={`${id}pool`}><stop offset="0" stopColor="#FFE27A" stopOpacity="0.95" /><stop offset="0.6" stopColor="#FFD75E" stopOpacity="0.6" /><stop offset="1" stopColor="#FFD75E" stopOpacity="0" /></radialGradient>
        </defs>
        <path d={ellipse(100, 98, 128, 104)} fill={`url(#${id}pool)`} opacity={(0.75 * glow).toFixed(3)} />
        <path d={`M${from} ${floor.back}H${to}V${floor.lip}H${from}Z`} fill="#D9A15E" stroke={INK} strokeWidth="2.400" />
        <path d={`M${from} ${floor.back}H${to}V${floor.back + 7}H${from}Z`} fill="#8A5524" fillOpacity="0.4" />
        <path d={boards} stroke="#8F5A28" strokeWidth="1.300" />
        <path d={ellipse(100, 192, 98, 11)} fill={`url(#${id}pool)`} opacity={glow.toFixed(3)} />
        {beams.map(({ x, y, turn, glow: k }, i) => <path key={i} transform={`translate(${n1(x)} ${y}) rotate(${n1(turn)})`} d="M-7 13L-44 186Q0 200 44 186L7 13Z" fill={`url(#${id}beam)`} opacity={(0.8 * k).toFixed(3)} />)}
        {beams.map(({ x, y, turn, glow: k }, i) => <g key={i} transform={`translate(${n1(x)} ${y})`}><StageLamp turn={turn} glow={k} /></g>)}
        {glow > 0.02 && <path d={dustAt(t, isLite ? 14 : 34, pick).map(([x, y, r]) => ellipse(mix(18, 182, x), mix(20, 176, y), 0.1 + r * 1.500)).join("")} fill="#C98406" opacity={(0.7 * glow * Math.min(1, power)).toFixed(3)} />}
        <path d={`M${from} ${n1(near + 40 + come * 90)}H${to}V${n1(near + 260)}H${from}Z`} fill="#3A0E14" />
        {rows.map((row, i) => <g key={i} transform={`translate(0 ${n1(come * (60 + i * 50))})`}><SeatRow {...row} from={left} to={right} glow={glow * (1 - i * 0.18)} first={i * (isShort ? 10 : 30) + 1} reserved={i === (isShort ? 1 : 0)} /></g>)}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <defs><linearGradient id={`${id}top`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={RAIL} y2="60"><stop offset="0" stopColor="#2A0409" stopOpacity="0.65" /><stop offset="1" stopColor="#2A0409" stopOpacity="0" /></linearGradient></defs>
        <CurtainHalf t={t} outer={from} reach={reach} folds={folds} glow={glow} id={id} />
        <g transform="translate(200 0) scale(-1 1)"><CurtainHalf t={t} outer={from} reach={reach} folds={folds} glow={glow} id={id} /></g>
        <Valance from={left} to={right} count={isShort ? 4 : 13} t={t} />
        {/* front edge of the stage with its footlights */}
        <path d={`M${from} ${floor.lip}H${to}V${floor.lip + 8}H${from}Z`} fill="#A8202C" stroke={INK} strokeWidth="2.400" /><path d={`M${from} ${floor.lip + 2.200}H${to}`} stroke={GOLD.light} strokeWidth="2" />
        {shells.map((x, i) => {
          const k = lampAt(t - CURTAIN.opened + 14, Math.abs(i - (shells.length - 1) / 2));
          return (
            <g key={i} transform={`translate(${n1(x)} ${floor.lip + 1})`}>
              <path d="M-9 0L-17 -17H17L9 0Z" fill="#FFD75E" fillOpacity={(0.5 * k).toFixed(3)} />
              <path d="M-7.500 1.500Q-8 -7 0 -7.500Q8 -7 7.500 1.500Z" fill={GOLD.mid} stroke={INK} strokeWidth="1.800" /><path d="M-3.600 0.500L-2 -6M0 0.500V-6.500M3.600 0.500L2 -6" stroke={GOLD.deep} strokeWidth="1.200" /><path d="M-5.600 -2Q-5 -5.500 -1.500 -6" stroke={GOLD.pale} strokeWidth="1.300" fill="none" />
            </g>
          );
        })}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ WaxSeal */
const BLUE_SATIN: Satin = { face: ["#0E3F94", "#1450B4", "#1B62D4", "#2F7CF0", "#5795F5", "#86B4FA", "#BBD6FF"], back: ["#0A2F72", "#0D3985", "#114499", "#1850AE", "#2460C0", "#3872CE", "#4F84DA"], hem: "#EAF2FF" };
const BRASS = { deep: "#9A6A14", mid: "#D9A32E", light: "#F6D272", pale: "#FFF2C4" };
const HOT = { body: "#EE2B38", shade: "#C4121F", light: "#FF6E6C", shine: "#FFD9D2" };
const COLD = { body: "#BC1722", shade: "#870C16", light: "#DC414A", shine: "#F29A97" };

/** Lines and letters pressed into wax: a dark edge towards the light, a bright one away from it. */
const Pressed: React.FC<{ dark: string; light: string; body: string; children: React.ReactNode }> = ({ dark, light, body, children }) => (
  <>
    <g transform="translate(0.55 0.65)" stroke={dark} fill={dark}>{children}</g>
    <g transform="translate(-0.45 -0.55)" stroke={light} fill={light}>{children}</g>
    <g stroke={body} fill={body}>{children}</g>
  </>
);
/** The wax on the object: a thick puddle with tongues; after the stamp a raised rim round the picture of the seal. */
const WaxPuddle: React.FC<{ t: number; id: string }> = ({ t, id }) => {
  const { radius, pressed, cold, isOn } = waxAt(t);
  if (!isOn) return null;
  const tone = (name: keyof typeof HOT) => interpolateColors(cold, [0, 1], [HOT[name], COLD[name]]);
  const outline = (grow: number, dx = 0, dy = 0) => `M${range(72).map((i) => { const a = (i / 72) * Math.PI * 2; const r = edgeRadius(a, radius, pressed) * grow; return at(Math.cos(a) * r + dx, Math.sin(a) * r + dy); }).join("L")}Z`;
  const isLifted = t >= WAX.peel;
  const isFed = t < WAX.stop + 7;
  const ring = ((t * 0.09) % 1);
  return (
    <g>
      <path d={outline(1.02, 2.4, 4)} fill={INK} fillOpacity="0.28" />
      <path d={outline(1)} fill={tone("shade")} stroke={INK} strokeWidth="2.6" />
      <path d={outline(0.93, -0.8, -1.3)} fill={tone("body")} />
      <path d={outline(0.8, -1.4, -2)} fill={tone("light")} fillOpacity={(0.55 - 0.25 * cold).toFixed(2)} />
      <path d={outline(0.76, -0.3, -0.5)} fill={tone("body")} />
      {!isLifted && isFed && [ring, (ring + 0.5) % 1].map((k, i) => <path key={i} d={ellipse(0, 0, 3 + radius * 0.6 * k)} fill="none" stroke={tone("shine")} strokeWidth="1.100" strokeOpacity={(0.7 * (1 - k)).toFixed(2)} />)}
      {/* wet shine: a window of light on the upper left edge */}
      <g fill="none" stroke={tone("shine")} strokeOpacity={(0.95 - 0.35 * cold).toFixed(2)}>
        <path d={`M${range(9).map((i) => { const a = Math.PI * (1.08 + i * 0.045); const r = edgeRadius(a, radius, pressed) * 0.87; return at(Math.cos(a) * r, Math.sin(a) * r); }).join("L")}`} strokeWidth={2 + radius * 0.035} />
        <path d={`M${range(4).map((i) => { const a = Math.PI * (1.5 + i * 0.03); const r = edgeRadius(a, radius, pressed) * 0.87; return at(Math.cos(a) * r, Math.sin(a) * r); }).join("L")}`} strokeWidth={1.6 + radius * 0.03} />
      </g>
      {isLifted && (
        <g>
          <circle r={DIE + 0.6} fill={tone("shade")} /><circle cx="0.7" cy="0.9" r={DIE - 0.3} fill={tone("light")} /><circle cx="0.1" cy="0.2" r={DIE - 0.6} fill={tone("body")} />
          <path d={`M${at(-DIE * 0.7, -DIE * 0.7)}A${DIE} ${DIE} 0 0 1 ${at(DIE * 0.9, -DIE * 0.4)}A${DIE + 6} ${DIE + 6} 0 0 0 ${at(-DIE * 0.7, -DIE * 0.7)}Z`} fill={tone("shade")} fillOpacity="0.8" />
          <Pressed dark={tone("shade")} light={tone("shine")} body={tone("light")}>
            <path d={range(36).map((i) => ellipse(Math.cos((i / 36) * Math.PI * 2) * 18.200, Math.sin((i / 36) * Math.PI * 2) * 18.200, 0.62)).join("")} stroke="none" />
            <circle r="11" fill="none" strokeWidth="1" />
            <path d="M-6 0.500L-1.800 5L6.400 -5" fill="none" strokeWidth="3.200" />
            <text stroke="none" fontFamily={FONT.display} fontWeight="700" fontSize="5.300" textLength="81.500"><textPath href={`#${id}round`}>VERSIEGELT ★ SIGNED ★ SEALED ★</textPath></text>
          </Pressed>
        </g>
      )}
    </g>
  );
};
/** The brass stamp with its turned handle; its face lies at (0, 0). `flat` 1 = we look down on it, 0.3 = from the side. */
const Stamp: React.FC<{ flat: number }> = ({ flat }) => {
  const r = DIE + 1.2;
  const ry = r * flat;
  return (
    <g stroke={INK} strokeWidth="2.400">
      <path d={`M${-r} 0A${r} ${n1(ry)} 0 0 0 ${r} 0V-7H${-r}Z`} fill={BRASS.mid} />
      <path d={`M${n1(r * 0.45)} ${n1(ry * 0.88)}A${r} ${n1(ry)} 0 0 0 ${r} 0V-7H${n1(r * 0.45)}Z`} fill={BRASS.deep} stroke="none" /><path d={`M${-r + 2.500} 1V-6`} stroke={BRASS.pale} strokeWidth="2" />
      <path d={`M${-r} 0A${r} ${n1(ry)} 0 0 0 ${r} 0V-7H${-r}Z`} fill="none" />
      <path d={ellipse(0, -7, r, ry)} fill={BRASS.light} />
      <path d={ellipse(0, -7.500, r * 0.72, ry * 0.72)} fill="none" stroke={BRASS.deep} strokeWidth="1.200" /><path d={`M${n1(-r * 0.86)} ${n1(-7 - ry * 0.2)}A${n1(r * 0.88)} ${n1(ry * 0.88)} 0 0 1 ${n1(-r * 0.1)} ${n1(-7 - ry * 0.87)}`} fill="none" stroke={BRASS.pale} strokeWidth="2.200" />
      <path d="M-7.500 -8Q-6 -13 -5 -15H5Q6 -13 7.500 -8Q0 -4.500 -7.500 -8Z" fill={BRASS.mid} /><path d="M2.500 -14.500H4.500Q5.500 -12 6.500 -8.500L3 -7Z" fill={BRASS.deep} stroke="none" />
      <path d="M-5.500 -15H5.500V-19H-5.500Z" fill={BRASS.light} />
      <path d="M-5 -19Q-10 -25 -9.500 -34Q-9 -41 -6 -44Q-9 -48 -8.500 -54Q-7 -62 0 -62.500Q7 -62 8.500 -54Q9 -48 6 -44Q9 -41 9.500 -34Q10 -25 5 -19Z" fill="#9C4A23" />
      <path d="M1.500 -19.500Q6 -26 5.500 -34Q5 -40 2.500 -44Q5.500 -48 5 -54Q4.500 -59 1.500 -61.500Q6 -60.500 7.300 -54Q7.700 -48 4.500 -44Q8 -40 8.300 -34Q8.500 -26 4.500 -20Z" fill="#6E2F12" stroke="none" />
      <path d="M-6.500 -25Q-7.500 -33 -5.500 -39M-6 -51Q-5.500 -57 -2.500 -59.500" stroke="#E39A66" strokeWidth="2.400" fill="none" />
      <path d="M-6 -44Q0 -41.500 6 -44" fill="none" strokeWidth="1.500" /><path d="M-9.200 -31Q0 -28 9.200 -31" fill="none" stroke="#6E2F12" strokeWidth="1.200" />
    </g>
  );
};
/** Melting spoon with its lip at (0, 0) and the handle to the right. `flat` as with the stamp. */
const Spoon: React.FC<{ flat: number; tilt: number; melted: number; fill: number }> = ({ flat, tilt, melted, fill }) => {
  const ry = 13.500 * flat;
  const level = Math.max(0.12, fill);
  return (
    <g transform={`rotate(${n1(-tilt)})`} stroke={INK} strokeWidth="2.400">
      <path d="M27 -1Q36 -3 44 -3.500L46 0.500Q36 1.500 27 3Z" fill={BRASS.mid} />
      <path d="M43 -5.500Q60 -9.500 80 -7Q86 -5.500 86 -2.500Q86 1 80 2Q60 3.500 43 2Z" fill="#9C4A23" /><path d="M45 0Q62 1.500 80 0Q83 -0.500 84 -2Q83 1 80 1Q60 2.300 45 1Z" fill="#6E2F12" stroke="none" /><path d="M50 -5Q64 -7 78 -5" stroke="#E39A66" strokeWidth="1.800" fill="none" />
      <path d="M42 -6.500H48V3H42Z" fill={BRASS.light} strokeWidth="1.800" />
      <path d={`M1 0Q3 ${n1(mix(17, 15, flat))} 15 ${n1(mix(17, 15, flat))}Q28 ${n1(mix(17, 15, flat))} 29 0Z`} fill={BRASS.mid} />
      <path d={`M19 ${n1(mix(16, 14, flat))}Q27 13 28 2L24 3Q23 11 19 ${n1(mix(16, 14, flat))}Z`} fill={BRASS.deep} stroke="none" /><path d="M5.500 6Q7 11.500 11 13" stroke={BRASS.pale} strokeWidth="1.800" fill="none" />
      <path d={`M-1 0Q4 ${n1(-ry * 0.5)} 6 ${n1(-ry * 0.75)}A13.500 ${n1(ry)} 0 1 1 6 ${n1(ry * 0.75)}Q4 ${n1(ry * 0.5)} -1 0Z`} fill={BRASS.light} />
      <path d={`M2.500 0Q5 ${n1(-ry * 0.4)} 8 ${n1(-ry * 0.58)}A10.500 ${n1(ry * 0.77)} 0 1 1 8 ${n1(ry * 0.58)}Q5 ${n1(ry * 0.4)} 2.500 0Z`} fill="#6E4A0C" strokeWidth="1.200" />
      <g transform={`translate(${n1(tilt > 4 ? -1.500 : 0)} 0)`}>
        <path d={ellipse(15 - (1 - level) * 5, 0, 10 * Math.sqrt(level) * mix(0.55, 1, melted), Math.max(0.5, ry * 0.7 * Math.sqrt(level) * mix(0.55, 1, melted)))} fill={HOT.body} stroke="none" />
        {melted < 0.97 && range(5).map((i) => { const s = (1 - melted) ** 0.6 * mix(3.4, 4.600, pick(i, "wxs")); return <path key={i} d={ellipse(15 + (i - 2) * 3.700, -s * 0.5 + (i % 2) * 1.600, s, s * mix(0.62, 0.9, flat))} fill={i % 2 ? HOT.light : HOT.body} strokeWidth="1.200" />; })}
        {melted > 0.6 && <path d={`M${n1(9)} ${n1(-ry * 0.18)}Q12 ${n1(-ry * 0.45)} 17 ${n1(-ry * 0.46)}`} stroke={HOT.shine} strokeWidth="1.500" fill="none" strokeOpacity={(level * 0.9).toFixed(2)} />}
      </g>
    </g>
  );
};
/** Candle on a brass dish under a ring on legs; the flame warms the spoon. Foot at (0, 0), ring at y −66. */
const Burner: React.FC<{ t: number; id: string }> = ({ t, id }) => {
  const { lean, tall } = flameAt(t);
  const flame = (k: number) => `M0 0C${n1(-7 * k)} -2 ${n1(-6.500 * k)} ${n1(-10 * k)} ${n1(lean * 0.35 * k)} ${n1(-20 * tall * k)}C${n1(5 * k + lean * 0.2)} ${n1(-11 * k)} ${n1(7.500 * k)} -3 0 0Z`;
  return (
    <g stroke={INK} strokeWidth="2.400">
      <circle cy="-44" r="52" fill={`url(#${id}glow)`} stroke="none" opacity={(0.9 + (tall - 1) * 0.8).toFixed(3)} />
      <path d="M-17 -65L-25 -1M-25 -1H-30" fill="none" strokeWidth="6" /><path d="M-17 -65L-25 -1" stroke={BRASS.deep} strokeWidth="2.400" />
      <path d={ellipse(0, -1.500, 20, 4.500)} fill={BRASS.mid} /><path d="M-15 -2.500Q0 1 15 -2.500" stroke={BRASS.pale} strokeWidth="1.400" fill="none" />
      <path d="M-10.500 -31Q0 -34 10.500 -31V-3Q0 0 -10.500 -3Z" fill="#FFF3DA" /><path d="M4.500 -32H9.500V-3.200L4.500 -2Z" fill="#E8CE9E" stroke="none" />
      <path d="M-10.500 -30V-19Q-9 -15.500 -7.500 -19V-25Q-6 -28 -4.500 -25V-13Q-3 -9.500 -1.200 -13V-27M10.500 -30V-22Q9 -18.500 7.300 -22V-28" fill="#FFFBF0" strokeWidth="1.500" />
      <path d={ellipse(0, -31, 10.500, 2.700)} fill="#FFE2A0" strokeWidth="1.800" /><path d="M0 -31V-36" strokeWidth="1.800" />
      <g transform="translate(0 -34)"><path d={flame(1)} fill="#FF8A1F" strokeWidth="1.800" /><path d={flame(0.72)} fill="#FFC931" stroke="none" /><path d={flame(0.38)} fill="#FFF6CF" stroke="none" /></g>
      <path d="M17 -65L25 -1M25 -1H30" fill="none" strokeWidth="6" /><path d="M17 -65L25 -1" stroke={BRASS.light} strokeWidth="2.400" />
      <path d={ellipse(0, -65, 18.500, 4.600)} fill="none" strokeWidth="6" /><path d={ellipse(0, -65, 18.500, 4.600)} fill="none" stroke={BRASS.mid} strokeWidth="2.600" />
    </g>
  );
};
/** Letters that are done: a pile tied with string, and one that leans on it and shows its seal. Foot at (0, 0). */
const LetterPile: React.FC = () => (
  <g stroke={INK} strokeWidth="2.200">
    {range(5).map((i) => {
      const x = mix(-4, 4, pick(i, "lpx"));
      const y = -7 * (i + 1);
      return <g key={i} transform={`translate(${n1(x)} ${y})`}><path d="M-46 0H46V6.500H-46Z" fill={["#FFF8E8", "#FFFFFF", "#DCE8FC", "#FFF3D2", "#FFFFFF"][i]} /><path d="M-44 4.600H44" stroke="#B9C2D2" strokeWidth="1.700" /><path d="M-34 1.200H20" stroke="#fff" strokeWidth="1.200" /></g>;
    })}
    <path d="M-46 -35L-34 -44H54L46 -35Z" fill="#FFFFFF" /><path d="M-40 -36.500L10 -38L48 -43" fill="none" stroke="#B9C2D2" strokeWidth="1.400" />
    <path d="M-14 -44L-20 -35V0" fill="none" strokeWidth="4" /><path d="M-14 -44L-20 -35V0" fill="none" stroke="#D9B27A" strokeWidth="1.700" />
    <path d="M-18 -40Q-28 -50 -30 -43Q-29 -38 -18 -40Q-8 -51 -5 -45Q-6 -39 -18 -40" fill="none" stroke="#B98A4E" strokeWidth="2" />
    <g transform="translate(34 -1) rotate(-13)">
      <path d="M-34 -44H32V0H-34Z" transform="translate(3 2)" fill="#7A4E1E" fillOpacity="0.4" stroke="none" />
      <path d="M-34 -44H32V0H-34Z" fill="#FFFFFF" /><path d="M-34 0L-6 -23M32 0L4 -23" fill="none" strokeWidth="1.500" /><path d="M-34 -44L-1 -16L32 -44Z" fill="#EAF0FB" /><path d="M-1 -16L32 -44H22L-4 -20Z" fill="#CBD6EA" stroke="none" />
      <path d="M-8 -17Q-10 -23 -4 -24.500Q1 -27 5 -23Q9 -20 6.500 -15Q6 -9 -0.500 -9.500Q-7 -9 -8 -17Z" fill={COLD.body} strokeWidth="1.700" /><path d="M-3.800 -17L-1.600 -14.500L3 -19.500" fill="none" stroke={COLD.shine} strokeWidth="1.700" /><path d="M-6 -19Q-5 -22.500 -2 -23" fill="none" stroke={COLD.shine} strokeWidth="1.300" />
    </g>
  </g>
);
/** A tin with sticks of sealing wax, and loose pellets beside it. Foot at (0, 0). */
const WaxSticks: React.FC = () => (
  <g stroke={INK} strokeWidth="2.200">
    {([[-13, -9, "#E8323C", "#A8141A"], [-2, 3, "#FFC53D", "#D98E12"], [9, 12, "#2F7CF0", "#1554C0"]] as const).map(([x, lean, body, shade]) => (
      <g key={x} transform={`translate(${x} -14) rotate(${lean})`}><path d="M-4.500 0V-33H4.500V0Z" fill={body} /><path d="M1.200 0V-32H3.600V0Z" fill={shade} stroke="none" /><path d="M-2.600 -8V-30" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.500" /><path d="M0 -33V-39" strokeWidth="1.600" /></g>
    ))}
    <path d="M-21 -23H21L18 0H-18Z" fill="#3E4C6B" /><path d="M9 -22H20L17.200 -1H8Z" fill="#28334A" stroke="none" /><path d="M-22.500 -25H22.500V-20H-22.500Z" fill="#5A6A8E" /><path d="M-14 -15L-12.500 -4" stroke="#8FA0C4" strokeWidth="2" />
    {range(6).map((i) => <path key={i} transform={`translate(${n1(27 + i * 6.500 + pick(i, "wpx") * 3)} ${n1(-1 + pick(i, "wpy") * 11)})`} d="M-3.600 0L-1.800 -2H1.800L3.600 0L1.800 2H-1.800Z" fill={i % 3 === 1 ? "#FFC53D" : "#E8323C"} strokeWidth="1.300" />)}
  </g>
);

/** Red sealing wax is melted over a candle on the desk, poured onto the object over two ribbon ends, stamped, and cools to a seal with a raised picture. */
export const WaxSeal: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, left, right, foot } = roomOf(size, W, H);
  const desk = foot - (isShort ? 60 : 36);
  const stand = desk + (isShort ? 22 : 17);
  const come = (1 - springTo(t, 30, 0.65)) * 130;
  const big = isShort ? 1.28 : 0.86;
  const candle = isShort ? right - 66 : 258;
  const home = isShort ? left + 33 : -212;
  const [pots, pile] = isShort ? [7, 97] : [-160, -66];
  // the tools fly round the text, on a Short past the edge of the page
  const [spoonTurn, stampTurn] = isShort ? ([[right + 175, 190], [left - 175, 200]] as const) : ([[candle + 40, 10], [home + 20, 20]] as const);
  const spoon = spoonAt(t);
  const spoonStart = [candle - 15 * big, stand - 67 * big] as const;
  const [sx, sy] = pathTo(spoonStart, spoonTurn, [SPOT.x, SPOT.y - 60], spoon.out);
  const isSpoonUp = spoon.out > 0.5;
  const stamp = stampAt(t);
  const [px, py] = pathTo([home, stand + 1], stampTurn, [SPOT.x, SPOT.y], stamp.out);
  const isStampUp = stamp.out > 0.5;
  const high = stamp.high * stamp.out;
  const stream = streamAt(t);
  const drops = [WAX.stop + 9, WAX.stop + 16].map((from) => ((t - from) / 7) ** 2 * (t >= from ? 1 : 2)).filter((k) => k <= 1);
  const lip = SPOT.y - 60;
  const flow = range(13).map((i) => { const k = mix(stream.from, stream.to, i / 12); return { y: mix(lip, SPOT.y, k), r: streamRadius(k) * Math.min(1, (t - WAX.pour + 3) / 6), x: SPOT.x + (stream.to >= 1 ? Math.sin(t * 0.7 + k * 9) * 1.300 * Math.max(0, k - 0.72) * 3.500 : 0) }; });
  const hit = ramp(t, WAX.press, WAX.press + 9);
  const melted = meltAt(t);
  const spoonDrawing = <g transform={`translate(${at(sx, sy + (isSpoonUp ? 0 : come))})`}><g transform={`scale(${mix(big, 1.12, spoon.out).toFixed(3)})`}><Spoon flat={mix(0.34, 0.72, spoon.out)} tilt={spoon.tilt} melted={melted} fill={fillAt(t)} /></g></g>;
  const stampDrawing = <g transform={`translate(${at(px, py - high * 36 + (isStampUp ? 0 : come) - Math.abs(stamp.land) * 4)}) rotate(${n1(stamp.turn + Math.sin(Math.PI * stamp.out) * -14)}) scale(${(mix(big, 1, stamp.out) + 0.1 * high).toFixed(3)})`}><Stamp flat={mix(0.3, 0.9, stamp.out)} /></g>;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFB84A" stopOpacity="0.75" /><stop offset="0.55" stopColor="#FFC766" stopOpacity="0.32" /><stop offset="1" stopColor="#FFD58A" stopOpacity="0" /></radialGradient>
          <clipPath id={`${id}page`}><rect x={left} y={-400} width={right - left} height={foot + 410} /></clipPath>
        </defs>
        <g clipPath={`url(#${id}page)`}>
          <g transform={`translate(0 ${n1(come)})`}>
            <Table from={left} to={right} top={desk} foot={foot} wood={WALNUT} />
            <path d={ellipse(home + 6, stand + 3, 24 * big * (1 - stamp.out) + 0.1, 5 * (1 - stamp.out) + 0.1) + ellipse(candle + 5, stand + 1, 36 * big, 6) + ellipse(pile + 7, stand + 8, 60 * big, 6) + ellipse(pots - 7, stand + (isShort ? 14 : 6), 24 * big, 5)} fill="#2C1407" fillOpacity="0.4" />
            <g transform={`translate(${pile} ${n1(stand + 6)}) scale(${big})`}><LetterPile /></g>
            <g transform={`translate(${pots} ${n1(stand + (isShort ? 13 : 5))}) scale(${big})`}><WaxSticks /></g>
            <g transform={`translate(${n1(candle)} ${n1(stand)}) scale(${big})`}><Burner t={t} id={id} /></g>
          </g>
          {!isSpoonUp && spoonDrawing}
          {!isStampUp && stampDrawing}
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <defs><path id={`${id}round`} d="M0 13.200A13.200 13.200 0 1 1 0.010 13.200" /></defs>
        {[-1, 1].map((side, i) => {
          const { fall, wag } = tailsAt(t, i);
          if (fall <= 0) return null;
          const slices = range(15).map((q): Slice => {
            const k = q / 14;
            const bend = Math.sin(k * 5 + i + wag * 2) * 0.55 + Math.sin(t * 0.05 + i * 2 + k * 3) * 0.12 * k;
            const a = side * (0.52 + 0.1 * k + wag * 0.16 * k) + bend * 0.1;
            return { x: SPOT.x + Math.sin(a) * k * 54, y: SPOT.y + Math.cos(a) * k * 54 - (1 - fall) * 130, wx: Math.cos(a) * 7.200, wy: -Math.sin(a) * 7.200, lit: Math.sin(k * 7.500 + i * 1.500 + wag * 2) * 0.7, isBack: false, isFront: true, s: k };
          });
          return <g key={side} opacity={Math.min(1, fall * 3)}><path d={slices.map((slice, q) => `${q ? "L" : "M"}${at(slice.x + 2, slice.y + 3.500)}`).join("")} fill="none" stroke={INK} strokeOpacity="0.22" strokeWidth="14" strokeLinecap="butt" /><RibbonStrip runs={[slices]} satin={BLUE_SATIN} hasEnd /></g>;
        })}
        <g transform={`translate(${SPOT.x} ${SPOT.y})`}>
          <WaxPuddle t={t} id={id} />
          {hit > 0 && hit < 1 && <path d={range(10).map((i) => { const a = (i / 10) * Math.PI * 2 + 0.3; const [r0, r1] = [mix(31, 43, 1 - (1 - hit) ** 2), mix(35, 45, 1 - (1 - hit) ** 3)]; return `M${at(Math.cos(a) * r0, Math.sin(a) * r0)}L${at(Math.cos(a) * r1, Math.sin(a) * r1)}`; }).join("")} stroke={INK} strokeWidth="2.200" />}
          <Glint x={-22} y={-22} k={blink(t, WAX.off + 14, 80)} /><Glint x={25} y={13} k={0.6 * blink(t, WAX.off + 50, 80)} />
        </g>
        {t >= WAX.pour && stream.from < 1 && (
          <g>
            <path d={`M${flow.map(({ x, y, r }) => at(x - r, y)).join("L")}L${[...flow].reverse().map(({ x, y, r }) => at(x + r, y)).join("L")}Z`} fill={HOT.body} stroke={INK} strokeWidth="1.900" />
            <path d={`M${flow.map(({ x, y, r }) => at(x - r * 0.35, y)).join("L")}`} fill="none" stroke={HOT.shine} strokeWidth="1.200" /><path d={`M${flow.map(({ x, y, r }) => at(x + r * 0.55, y)).join("L")}`} fill="none" stroke={HOT.shade} strokeWidth="1.300" />
            {stream.to < 1 && <><path d={ellipse(SPOT.x, flow[12].y, 4, 4.800)} fill={HOT.body} stroke={INK} strokeWidth="1.900" /><path d={ellipse(SPOT.x - 1.300, flow[12].y - 0.500, 1, 1.600)} fill={HOT.shine} /></>}
          </g>
        )}
        {drops.map((k) => <path key={k} transform={`translate(${at(SPOT.x, mix(lip + 2, SPOT.y, k))})`} d="M0 -5.500Q3.400 0 0 2.600Q-3.400 0 0 -5.500Z" fill={HOT.body} stroke={INK} strokeWidth="1.400" />)}
        {isSpoonUp && <><path d={ellipse(SPOT.x + 26, SPOT.y + 20, 20 * ramp(spoon.out, 0.7, 1) + 0.1, 9 * ramp(spoon.out, 0.7, 1) + 0.1)} fill={INK} fillOpacity="0.12" />{spoonDrawing}</>}
        {isStampUp && <><path d={ellipse(SPOT.x + 3 + high * 9, SPOT.y + 4 + high * 12, DIE + 2, DIE + 1)} fill={INK} fillOpacity={(0.3 * ramp(stamp.out, 0.85, 1) * (1 - 0.5 * high)).toFixed(3)} />{stampDrawing}</>}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ OrigamiFold */
type Paper = { face: string; lit: string; dark: string; inside: string; print: string; mark: string };
const PAPERS: Paper[] = [
  { face: "#1F6FEB", lit: "#6FA8FF", dark: "#0F3F96", inside: "#FFFFFF", print: "#FFFFFF", mark: "#FFC53D" },
  { face: "#E5323B", lit: "#FF8C86", dark: "#8E1019", inside: "#FFFFFF", print: "#FFE3DE", mark: "#FFC53D" },
  { face: "#FFC22E", lit: "#FFE69A", dark: "#C27B07", inside: "#FFFFFF", print: "#FFFFFF", mark: "#DD1F26" },
  { face: "#25A862", lit: "#84DBA8", dark: "#0F6237", inside: "#FFFFFF", print: "#E9FBF0", mark: "#FFC53D" },
];
/** Blossoms and dots printed on the sheet, in the sheet's own measure (half a side = 1, stands on its corner). */
const PRINT = range(7).flatMap((i) => range(7).map((j) => {
  const [a, b] = [(i - 3) * 0.29, (j - 3) * 0.29];
  const [x, y] = [(a - b) * Math.SQRT1_2 * 1.02, (a + b) * Math.SQRT1_2 * 1.02];
  const isBlossom = (i + j) % 2 === 0;
  const round = (count: number, radius: (w: number) => number) => range(count).map((q): Spot => { const w = (q / count) * Math.PI * 2; return [x + Math.cos(w) * radius(w), y + Math.sin(w) * radius(w)]; });
  return { shape: isBlossom ? round(20, (w) => 0.062 + 0.024 * Math.cos(w * 5)) : round(6, () => 0.022), heart: isBlossom ? round(6, () => 0.02) : [] };
}));
const LIGHT = [-0.42, 0.62, 0.66] as const;

/** Folded paper in space: every piece gets its light from its own slope, the print runs over the creases, the inside is white. */
const Folded: React.FC<{ facets: Facet[]; view: View; scale: number; paper: Paper; isPrinted?: boolean; line: number }> = ({ facets, view, scale, paper, isPrinted, line }) => {
  const turn = turnInto(view);
  const drawn = facets.map((facet) => {
    const spots = facet.at.map(turn);
    const [a, b, c] = [spots[0], spots[1], spots[2]];
    const cross = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    const [sa, sb, sc] = facet.sheet;
    const onSheet = (sb[0] - sa[0]) * (sc[1] - sa[1]) - (sc[0] - sa[0]) * (sb[1] - sa[1]);
    const normal = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), cross] as const;
    const size = Math.hypot(...normal) || 1;
    const lit = ((normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]) / size) * Math.sign(cross || 1); // the side that we see
    const place = spots.map(([x, y]): Spot => [x * scale, -y * scale]);
    return { place, sheet: facet.sheet, part: facet.part, lit, isInside: !facet.isDouble && cross * onSheet < 0, depth: orderOf(facet, view), wide: Math.abs(cross) * scale * scale };
  }).filter((piece) => piece.wide > 0.4).sort((p, q) => p.depth - q.depth);
  // pieces of one part (a wing, the neck) are drawn together: ink round the part, only fine creases inside it
  const parts: (typeof drawn)[] = [];
  for (const piece of drawn) {
    const same = piece.part ? parts.find((part) => part[0].part === piece.part) : undefined;
    if (same) same.push(piece); else parts.push([piece]);
  }
  const outline = (place: Spot[]) => `M${place.map(([x, y]) => at(x, y)).join("L")}Z`;
  return (
    <>
      {parts.map((part, q) => (
        <g key={q}>
          <path d={part.map((piece) => outline(piece.place)).join("")} fill={INK} stroke={INK} strokeWidth={line * 2} />
          {part.map(({ place, sheet, lit, isInside }, i) => {
            const fill = interpolateColors(lit, [-0.3, 0.62, 1], isInside ? ["#9FB0CC", "#EEF3FB", "#FFFFFF"] : [paper.dark, paper.face, paper.lit]);
            const carried = (shape: Spot[]) => { const spots = printOn(shape, sheet, place); return spots.length > 2 ? outline(spots) : ""; };
            return (
              <g key={i}>
                <path d={outline(place)} fill={fill} stroke={isInside ? "#8FA0BF" : paper.dark} strokeWidth={line * 0.45} />
                {isPrinted && !isInside && <><path d={PRINT.map(({ shape }) => carried(shape)).join("")} fill={paper.print} fillOpacity={(0.55 + 0.4 * Math.max(0, lit)).toFixed(2)} /><path d={PRINT.map(({ heart }) => carried(heart)).join("")} fill={paper.mark} /></>}
              </g>
            );
          })}
        </g>
      ))}
    </>
  );
};

/** Dashed crease and a curved arrow, as in a folding book: both appear before the fold and go while it happens. Points in the paper's measure. */
const Hint: React.FC<{ t: number; from: number; scale: number; creases: string[]; arrow: string; head: readonly [number, number, number] }> = ({ t, from, scale, creases, arrow, head }) => {
  const seen = ramp(t, from - 9, from - 2) * (1 - ramp(t, from + 5, from + 11));
  if (seen <= 0) return null;
  const long = 260;
  return (
    <g transform={`scale(${n1(scale)} ${n1(-scale)})`} fill="none" opacity={seen.toFixed(2)} vectorEffect="non-scaling-stroke">
      <path d={creases.join("")} stroke="#fff" strokeWidth={4.6 / scale} /><path d={creases.join("")} stroke={INK} strokeWidth={1.900 / scale} strokeDasharray={`${5 / scale} ${4.200 / scale}`} />
      <path d={arrow} stroke="#fff" strokeWidth={7 / scale} pathLength={long} strokeDasharray={`${long * ramp(t, from - 8, from + 3)} ${long}`} /><path d={arrow} stroke="#DD1F26" strokeWidth={3.400 / scale} pathLength={long} strokeDasharray={`${long * ramp(t, from - 8, from + 3)} ${long}`} />
      {t > from + 1 && <path transform={`translate(${head[0]} ${head[1]}) rotate(${head[2]}) scale(${(1 / scale).toFixed(4)})`} d="M7 0L-5 6.500L-2 0L-5 -6.500Z" fill="#DD1F26" stroke="#fff" strokeWidth="1.400" />}
    </g>
  );
};

/** Cutting mat with its grid, seen from in front: sheets of paper, a folding bone, a finished boat. (0, 0) = middle of its front edge, 2 × 150 wide. */
const FoldingMat: React.FC<{ t: number; shadows: string }> = ({ t, shadows }) => {
  const wide = (k: number) => mix(172, 136, k); // half width from the front edge to the back
  const deep = (k: number) => -58 * (1 - (1 - k) ** 1.25);
  const lines = range(13).map((i) => { const x = (i - 6) / 6.5; return `M${at(x * wide(0), 0)}L${at(x * wide(1), deep(1))}`; }).join("") + range(5).map((i) => { const k = (i + 0.6) / 5.2; return `M${at(-wide(k), deep(k))}H${n1(wide(k))}`; }).join("");
  const boatRock = 1.2 * Math.sin(t * 0.05);
  return (
    <g stroke={INK} strokeWidth="2.400">
      <path d={ellipse(0, 9, 178, 6)} fill={INK} fillOpacity="0.16" stroke="none" />
      <path d={`M${at(-wide(1), deep(1))}H${wide(1)}L${wide(0)} 0V7H${-wide(0)}V0Z`} fill="#0F5A4B" /><path d={`M${at(-wide(1), deep(1))}H${wide(1)}L${wide(0)} 0H${-wide(0)}Z`} fill="#1E8A72" />
      <path d={lines} stroke="#8FD8C4" strokeWidth="1.100" strokeOpacity="0.7" /><path d={`M${at(-wide(1) + 7, deep(1) + 4)}H${wide(1) - 7}L${wide(0) - 9} -4H${-wide(0) + 9}Z`} fill="none" stroke="#C9F0E4" strokeWidth="1.500" />
      <path d={shadows} fill="#06382E" fillOpacity="0.4" stroke="none" />
      {/* the other sheets, fanned out */}
      <g transform="translate(108 -16)">
        <path d="M-38 6L-30 -22H26L36 6Z" transform="translate(4 4)" fill={INK} fillOpacity="0.3" stroke="none" />
        {[["#25A862", 9, 0], ["#FFC22E", 2, -3], ["#E5323B", -6, -6]].map(([color, turn, up]) => <g key={color} transform={`translate(0 ${up}) rotate(${turn})`}><path d="M-38 6L-30 -22H26L36 6Z" fill={color as string} strokeWidth="2" /><path d="M-31 2L-26 -18H20" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.500" /></g>)}
      </g>
      <g transform="translate(36 -10) rotate(-9)"><path d="M-24 3Q-28 -2 -20 -4L16 -5Q26 -4 27 -1Q26 3 16 3Z" transform="translate(2 3)" fill={INK} fillOpacity="0.3" stroke="none" /><path d="M-24 3Q-28 -2 -20 -4L16 -5Q26 -4 27 -1Q26 3 16 3Z" fill="#FFF4DC" strokeWidth="2" /><path d="M-19 -1.500L17 -2.500" stroke="#D9C08E" strokeWidth="1.500" /></g>
      <g transform={`translate(-112 -15) rotate(${n1(boatRock)}) scale(1.15)`}>
        <path d={ellipse(2, 3, 34, 4)} fill={INK} fillOpacity="0.3" stroke="none" />
        <path d="M0 -34L17 -9H-17Z" fill="#FFF6DC" /><path d="M0 -34L17 -9H3Z" fill="#E4D2A4" stroke="none" /><path d="M0 -34L3 -9" strokeWidth="1.400" />
        <path d="M-37 -20L-19 -9H19L37 -20L22 3H-22Z" fill="#FFC22E" /><path d="M37 -20L19 -9L4 3H22Z" fill="#D9920F" stroke="none" /><path d="M-32 -15.500L-19 -7.500H12" fill="none" stroke="#FFF0C0" strokeWidth="1.700" /><path d="M-37 -20L-19 -9H19L37 -20L22 3H-22Z" fill="none" />
      </g>
    </g>
  );
};

/** A printed square of paper is folded to a crane under the text, step by step; it beats its wings, flies up past the edge of the page and circles the object, others follow. */
export const OrigamiFold: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, left, foot, near } = roomOf(size, W, H);
  // a Short folds under the text, 16:9 beside the object; two smaller sheets follow the first one
  const mat = isShort ? { x: 100, y: foot - 9, k: 1 } : { x: -184, y: 204, k: 0.86 };
  const sheets = [
    { x: isShort ? 44 : -240, y: isShort ? near + 81 : 88, scale: isShort ? 56 : 62, delay: 0 },
    { x: isShort ? 164 : -128, y: isShort ? near + 78 : 112, scale: 29, delay: 36 },
    { x: isShort ? 237 : -60, y: isShort ? near + 52 : 84, scale: 29, delay: 72 },
  ].slice(0, isLite ? 1 : 3);
  const edge = isShort ? left - 34 : -290;
  const come = 1 - springTo(t + 2, 30, 0.7);
  const lookYaw = (own: number) => -0.32 * during(own, 8, 30) + 0.14 * Math.sin(own * 0.045) - 0.2 * during(own, FOLD.legs, 20);
  const lookPitch = (own: number) => 0.2 + 0.1 * during(own, FOLD.wings, 16);
  // folded paper is smaller, so we look closer
  const zoom = (own: number) => mix(1, 1.3, during(own, FOLD.collapse, 40)) * mix(1, 1.32, during(own, FOLD.legs, 24));
  const folding = sheets.map(({ x, y, scale, delay }, i) => {
    const own = t - delay;
    if (own < 0 || own >= FOLD.fly) return null;
    const sail = 1 - ramp(own, FOLD.fall, FOLD.fall + 17); // the sheet sails in from the side, rocking on the air
    const grown = scale * zoom(own);
    const hints = { t: own, scale: grown };
    return (
      <g key={i} transform={`translate(${at(x + 230 * sail ** 2 + 26 * Math.sin(sail * 7) * sail, y - centreAt(own) * grown + 1.6 * Math.sin(own * 0.08) - 40 * sail ** 2)})`}>
        <Folded facets={paperAt(own)} view={{ yaw: lookYaw(own) + sail * 1.1 * Math.cos(sail * 8), pitch: lookPitch(own) + sail * 0.7 * Math.sin(sail * 9), roll: 0.7 * sail * Math.sin(sail * 7 + 1) }} scale={grown} paper={PAPERS[i]} isPrinted={!i} line={i ? 1.500 : 1.900} />
        {!i && (
          <>
            <Hint {...hints} from={FOLD.collapse} creases={["M-1.38 0H1.38", "M-0.7 0.7L0.7 -0.7M-0.7 -0.7L0.7 0.7"]} arrow="M0.12 1.2C0.75 1.05 0.8 -0.7 0.2 -1.05" head={[0.2, -1.05, -140]} />
            <Hint {...hints} from={FOLD.petal + 1} creases={["M-0.41 -0.414H0.41", "M0 -1.38L0.4 -0.42M0 -1.38L-0.4 -0.42"]} arrow="M0.08 -1.3C0.75 -1.1 0.7 0 0.12 0.35" head={[0.12, 0.35, 150]} />
            <Hint {...hints} from={FOLD.narrow} creases={["M0 -1.4L0.262 -0.07M0 -1.4L-0.262 -0.07"]} arrow="M0.52 -0.5C0.5 -0.85 0.25 -0.9 0.08 -0.72" head={[0.08, -0.72, 145]} />
          </>
        )}
      </g>
    );
  });
  const flock = sheets.map(({ x, y, scale, delay }, i) => {
    const age = t - delay - FOLD.fly;
    if (age < 0) return null;
    // a small crane comes nearer while it climbs, so that all are the same size round the object
    return { i, age, scale: mix(scale, i ? 48 : 56, ramp(age, 10, 62)) * zoom(FOLD.fly), rise: beatAt(age).rise, bank: age < 62 ? 0.12 * Math.sin((age / 62) * Math.PI) : 0.1, ...wayAt(age, [x, y], edge, lookYaw(FOLD.fly)) };
  }).filter((bird) => bird !== null);
  const birds = (isFront: boolean) => flock.filter((bird) => bird.isFront === isFront).sort((a, b) => a.z - b.z).map(({ i, age, x, y, yaw, size: k, scale, rise, bank }) => (
    <g key={i} transform={`translate(${at(x, y - (rise + centreAt(FOLD.fly) * (1 - ramp(age, 0, 30))) * scale * k)})`}><Folded facets={flyingCrane(age)} view={{ yaw, pitch: lookPitch(FOLD.fly), roll: bank }} scale={scale * k} paper={PAPERS[i]} isPrinted={!i} line={Math.max(1, 1.900 * k)} /></g>
  ));
  const shadows = sheets.map(({ x, scale, delay }) => {
    const own = t - delay;
    const gone = ramp(own, FOLD.fly, FOLD.fly + 26);
    const wide = (scale / 56) * mix(62, 40, during(own, FOLD.collapse, 40)) * (1 - 0.7 * gone) * ramp(own, 0, 17);
    return gone < 1 && wide > 1 ? ellipse((x - mat.x) / mat.k, -22, wide, wide * 0.15) : "";
  }).join("");
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <g transform={`translate(${n1(mat.x)} ${n1(mat.y + come * 120)}) scale(${mat.k})`}><FoldingMat t={t} shadows={shadows} /></g>
        {folding}
        {birds(false)}
      </OnObject>
      <OnObject size={size} opacity={seen}>{birds(true)}</OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ PaperStreamers */
/** Matt paper: seven tones between a dark, a full and a light one. */
const paperOf = (dark: string, full: string, light: string): Satin => {
  const tones = (from: string, middle: string, to: string) => range(7).map((i) => interpolateColors(i, [0, 3.5, 6], [from, middle, to]));
  return { face: tones(dark, full, light), back: tones(interpolateColors(0.35, [0, 1], [dark, INK]), dark, full), hem: light };
};
const STREAMERS = [
  paperOf("#1449A8", "#2B78F0", "#9CC2FF"), paperOf("#9E1620", "#E8363F", "#FFA59E"), paperOf("#C27B07", "#FFC22E", "#FFEDB0"),
  paperOf("#0F6237", "#27AE66", "#98E3B8"), paperOf("#A32C6B", "#F062A2", "#FFC2DC"), paperOf("#5A3BA6", "#8E6BE8", "#D2C2FF"),
];
/** A roll of streamer seen from its side: the wound layers, the hole, its thickness; the light does not turn with it. */
const PaperRoll: React.FC<{ radius: number; turn: number; satin: Satin; deep?: number }> = ({ radius: r, turn, satin: { face, back }, deep = 6 }) => {
  const spiral = (from: number) => `M${range(49).map((i) => { const a = (i / 48) * Math.PI * 4 + from; const q = mix(r * 0.42, r * 0.95, i / 48); return at(Math.cos(a) * q, Math.sin(a) * q); }).join("L")}`;
  return (
    <g stroke={INK} strokeWidth="2.200">
      <path d={ellipse(deep, -deep * 0.55, r)} fill={face[1]} />
      <path d={`M${at(-r * 0.48, -r * 0.877)}l${deep} ${n1(-deep * 0.55)}L${at(r * 0.48 + deep, r * 0.877 - deep * 0.55)}l${-deep} ${n1(deep * 0.55)}Z`} fill={face[2]} stroke="none" />
      <path d={`M${at(-r * 0.48, -r * 0.877)}l${deep} ${n1(-deep * 0.55)}M${at(r * 0.48, r * 0.877)}l${deep} ${n1(-deep * 0.55)}`} />
      <path d={ellipse(0, 0, r)} fill={face[4]} />
      <g transform={`rotate(${n1(turn % 360)})`} fill="none"><path d={spiral(0)} stroke={face[1]} strokeWidth="1.300" /><path d={spiral(Math.PI)} stroke={face[6]} strokeWidth="1.100" /></g>
      <path d={ellipse(0, 0, r * 0.32)} fill={back[1]} strokeWidth="1.600" />
      <path d={`M${at(-r * 0.76, -r * 0.2)}A${n1(r * 0.79)} ${n1(r * 0.79)} 0 0 1 ${at(-r * 0.15, -r * 0.77)}`} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.800" />
    </g>
  );
};
/** A party hat of card with dots, a rim of paper and a tuft. Foot at (0, 0). */
const PartyHat: React.FC<{ tilt: number }> = ({ tilt }) => (
  <g transform={`rotate(${n1(tilt)} 24 0)`} stroke={INK} strokeWidth="2.400">
    <path d="M0 -58L25 -3Q0 7 -25 -3Z" fill="#8E6BE8" /><path d="M0 -58L25 -3Q18 0.500 10 2Z" fill="#5A3BA6" stroke="none" /><path d="M-2 -48L-18 -8" stroke="#D2C2FF" strokeWidth="2.400" />
    <path d={ellipse(-2, -35, 3) + ellipse(-9, -16, 3.600) + ellipse(5, -20, 3.400) + ellipse(13, -7, 3) + ellipse(-1, -4, 3)} fill="#FFC22E" strokeWidth="1.300" />
    <path d="M0 -58L25 -3Q0 7 -25 -3Z" fill="none" />
    <path d="M-27 -4Q-24 3 -20 -1Q-16 5 -11 1Q-6 7 0 2Q6 7 11 1Q16 5 20 -1Q24 3 27 -4" fill="none" stroke={INK} strokeWidth="6.500" /><path d="M-27 -4Q-24 3 -20 -1Q-16 5 -11 1Q-6 7 0 2Q6 7 11 1Q16 5 20 -1Q24 3 27 -4" fill="none" stroke="#F062A2" strokeWidth="3.400" />
    <path d={range(9).map((i) => { const a = -Math.PI * (0.02 + i * 0.12); return `M0 -57L${at(Math.cos(a) * 13, -57 + Math.sin(a) * 13)}`; }).join("")} strokeWidth="4.600" /><path d={range(9).map((i) => { const a = -Math.PI * (0.02 + i * 0.12); return `M0 -57L${at(Math.cos(a) * 12.500, -57 + Math.sin(a) * 12.500)}`; }).join("")} stroke="#FFC22E" strokeWidth="2.200" />
  </g>
);

/** Streamers fall unrolling from the top like yo-yos, curl up when they land, others are thrown across behind and in front of the object; dots jump on the dance floor. */
export const PaperStreamers: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, left, right, foot } = roomOf(size, W, H);
  const floor = foot - (isShort ? 74 : 38);
  const stand = floor + (isShort ? 40 : 24);
  const come = (1 - springTo(t + 4, 30, 0.65)) * 110;
  const top = isShort ? -140 : -190;
  const drops: (Drop & { color: number })[] = [
    { x: isShort ? left + 13 : -262, top, bottom: stand - 8, from: 2, roll: isShort ? 92 : 78, long: true, half: isShort ? 4.600 : 6, color: 0 },
    { x: isShort ? right - 14 : 314, top, bottom: stand - 2, from: 12, roll: isShort ? -78 : -62, long: true, half: isShort ? 4.600 : 6, color: 1 },
    { x: isShort ? left + 47 : -204, top, bottom: isShort ? 128 : 116, from: 22, roll: 0, long: false, half: 5, color: 2 },
    { x: isShort ? right - 45 : 270, top, bottom: isShort ? 96 : 84, from: 30, roll: 0, long: false, half: 5, color: 3 },
    ...(isShort || isLite ? [] : [{ x: -142, top, bottom: 62, from: 36, roll: 0, long: false, half: 5, color: 5 }, { x: 226, top, bottom: 34, from: 18, roll: 0, long: false, half: 5, color: 0 }]),
  ];
  const hanging = drops.map((drop) => ({ drop, satin: STREAMERS[drop.color], ...hangingAt(t, drop) }));
  const hits = drops.filter((drop) => drop.long).map((drop) => ({ x: drop.x, at: landAt(drop) }));
  const span = [left - 34, right + 34] as const;
  const back = thrownAt(t, { from: [span[0], 58], to: [span[1], 34], apex: -14, sag: 74, start: 46, long: 32, half: 5.400 });
  const front = thrownAt(t, { from: [span[0], isShort ? 118 : 84], to: [span[1], isShort ? 132 : 96], apex: isShort ? 40 : 20, sag: isShort ? 53 : 74, start: 74, long: 32, half: 5.400 });
  const beside = (isBack: boolean, { front: nearer, back: farther, roll }: ReturnType<typeof thrownAt>, satin: Satin) => (
    <g transform={isBack ? undefined : "translate(200 0) scale(-1 1)"}>
      <RibbonStrip runs={farther} satin={satin} line={2} /><RibbonStrip runs={nearer} satin={satin} line={2.200} />
      {roll && roll.x > span[0] && <g transform={`translate(${at(roll.x, roll.y)})`}><PaperRoll radius={roll.radius} turn={roll.turn} satin={satin} /></g>}
    </g>
  );
  const rows = 4;
  const tileY = (k: number) => mix(floor, foot + 6, k ** 1.5);
  const tileX = (i: number, k: number) => 100 + (i * (right - left) * (isShort ? mix(0.105, 0.19, k ** 1.5) : mix(0.045, 0.06, k)));
  const tiles = range(rows).flatMap((row) => range(isShort ? 12 : 24).filter((i) => (i + row) % 2 === 0).map((i) => { const [k0, k1, a] = [row / rows, (row + 1) / rows, i - (isShort ? 6 : 12)]; return `M${at(tileX(a, k0), tileY(k0))}L${at(tileX(a + 1, k0), tileY(k0))}L${at(tileX(a + 1, k1), tileY(k1))}L${at(tileX(a, k1), tileY(k1))}Z`; })).join("");
  const dots = STREAMERS.slice(0, 5).map((satin, color) => ({
    color: satin.face[4],
    d: range(isLite ? 8 : 20).map((i) => {
      const seed = i * 5 + color;
      const [x, y] = [mix(left + 4, right - 4, pick(seed, "pdx")), mix(floor + 6, foot - 5, pick(seed, "pdy") ** 0.8)];
      const high = dotAt(t, x, hits, pick(seed, "pdv"));
      const flat = high > 0 ? 0.25 + 0.75 * Math.abs(Math.cos(high * 0.3 + seed)) : 0.45;
      const born = ramp(t, 4 + pick(seed, "pdb") * 24, 26 + pick(seed, "pdb") * 40); // they drift down with the first rolls
      const sink = (1 - born) * -120;
      return born > 0 ? ellipse(x + Math.sin(sink * 0.06 + seed) * 7 * (1 - born), y - high + sink, 2.900, 2.900 * (born < 1 ? 0.3 + 0.7 * Math.abs(Math.cos(sink * 0.09 + seed)) : flat)) : "";
    }).join(""),
  }));
  const hat = hits[0].at + 14;
  const bump = t > hat ? 9 * Math.exp(-(t - hat) / 14) * Math.abs(Math.sin((t - hat) * 0.25)) : 0;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <g transform={`translate(0 ${n1(come)})`}>
          <path d={`M${left - 8} ${n1(floor)}H${right + 8}V${n1(foot + 8)}H${left - 8}Z`} fill="#F3F6FD" stroke={INK} strokeWidth="2.800" />
          <path d={tiles} fill="#B9CDF3" /><path d={`M${left - 8} ${n1(floor)}H${right + 8}`} stroke={INK} strokeWidth="2.800" /><path d={`M${left - 8} ${n1(floor + 3)}H${right + 8}`} stroke="#fff" strokeWidth="2" />
          {dots.map(({ color, d }) => <path key={color} d={d} fill={color} stroke={INK} strokeWidth="0.900" />)}
          <path d={ellipse(isShort ? 82 : -112, stand - 7, 34, 5) + ellipse(isShort ? 156 : 218, stand + 1, 40, 4.500)} fill="#23406F" fillOpacity="0.25" />
          <g transform={`translate(${isShort ? 78 : -116} ${n1(stand - 9)}) scale(${isShort ? 1.150 : 1})`}><PartyHat tilt={-3 - bump} /></g>
          {/* rolls that are still to be thrown */}
          {([[isShort ? 134 : 196, 0, 4, 40], [isShort ? 163 : 225, 1, 5, 200], [isShort ? 149 : 211, 2, 2, 110]] as const).map(([x, i, color, turn]) => <g key={i} transform={`translate(${x} ${n1(i === 2 ? stand - 38 : stand - 15)})`}><PaperRoll radius={14.500} turn={turn} satin={STREAMERS[color]} deep={9} /></g>)}
        </g>
        {beside(true, back, STREAMERS[4])}
        {hanging.map(({ drop, satin, front: nearer, back: farther, roll, foot: end }, i) => (
          <g key={i}>
            <RibbonStrip runs={farther} satin={satin} line={2} /><RibbonStrip runs={nearer} satin={satin} line={2.200} />
            {!drop.long && <g transform={`translate(${at(end[0], roll.y + roll.radius * 0.6)})`}><PaperRoll radius={roll.radius} turn={roll.turn} satin={satin} deep={7} /></g>}
          </g>
        ))}
        {hanging.filter(({ drop }) => drop.long).map(({ drop, satin, roll }, i) => {
          const y = drop.bottom + 11;
          const laid = curlOf({ half: 4.600, lead: (s) => [drop.x + Math.sign(drop.roll) * s, y - 3], length: Math.max(2, Math.abs(roll.along)), radius: curlRadius(t, landAt(drop) + 40, Math.max(2, Math.abs(roll.along)), 4.600), pitch: 17, phase: 1 });
          return (
            <g key={i}>
              <path d={ellipse(roll.x + 4, y + 1, roll.radius + 5, 3.500) + (Math.abs(roll.along) > 4 ? ellipse(drop.x + roll.along / 2, y + 2, Math.abs(roll.along) / 2, 3) : "")} fill="#23406F" fillOpacity={(0.3 * ramp(roll.y, drop.bottom - 140, drop.bottom)).toFixed(3)} />
              {Math.abs(roll.along) > 4 && <><RibbonStrip runs={laid.back} satin={satin} line={2} /><RibbonStrip runs={laid.front} satin={satin} line={2.200} /></>}
              <g transform={`translate(${at(roll.x, roll.y + 11 - roll.radius)})`}><PaperRoll radius={roll.radius} turn={roll.turn * (drop.roll < 0 && roll.along ? -1 : 1)} satin={satin} deep={7} /></g>
            </g>
          );
        })}
      </OnObject>
      <OnObject size={size} opacity={seen}>{beside(false, front, STREAMERS[2])}</OnObject>
    </>
  );
};

/** Effects of pack 04: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack04 = { scene: {}, object: { ribbonWrap: [RibbonWrap, 8], curtainOpen: [CurtainOpen, -4], waxSeal: [WaxSeal, 2], origamiFold: [OrigamiFold, 4], paperStreamers: [PaperStreamers, 4] } } satisfies Pack;
