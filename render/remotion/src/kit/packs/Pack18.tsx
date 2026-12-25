import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import { minJerk } from "../objectStyle";
import type { Pack } from "./pack";
import { hump, soft as ease } from "./packTiming";
import { type Page, pageOf, pageOfObject } from "./pack10Page";
import { between, closed, type Dot, ellipseShape, open, partOf, type Place, shapeOf, soft, stamp } from "./pack18Shapes";
import { branchAt, BUNCH, DANCE, danceAt, DANCERS, EIGHT, type Flyer, heartOf, holdsAt, HOLE, leftAt, LET_GO, pickersAt, planOf, pointedAt, scoutAt, scoutsOf, settlersAt, sizeOf, swarmAt, swayAt, trailOf } from "./pack18Bees";
import { caterpillarAt, guestsAt, heroAt, heroNear, type Moth, type Segment, skyAt, SPOT, stemOf, strippedAt, TIMES, trembleAt, visitorsAt, wingsOf } from "./pack18Butterflies";
import { firefliesAt, type Fly, lampAt, nightOf, owlAt, swarmLightAt } from "./pack18Fireflies";
import { bubblesAt, crabAt, type Fish, LENGTH, levelAt, schoolAt, stripedAt, surfaceAt, TIDE } from "./pack18School";
import { carrierAt, cordAt, flockAt, type Goose, groundAt, liftAt, passedAt, PLANK, SHORE, TIGHT, wingAt } from "./pack18Geese";

/**
 * Animals. How they move, and where the numbers come from, is told in the motion file of each effect; here they are drawn.
 */
const n1 = (v: number) => v.toFixed(2);
const oval = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
const box = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
/** The page in units of pack10Page.ts: its edges, and the words with a margin. */
const edgesOf = (page: Page, zone: SceneFx["zone"], W: number) => {
  const px = page.isShort ? 3 : 2.18;
  const half = zone ? Math.min(page.isShort ? 161 : 378, zone.text.half / px) : W / 3 / px;
  return page.isShort ? { left: -80, right: 280, top: -119, foot: 521, words: { half, top: 212, bottom: 330 } } : { left: -340, right: 540, top: -89, foot: 406, words: { half, top: 206, bottom: 306 } };
};

/* ------------------------------------------------------------------ GeeseFormation */
const GOOSE = { back: "#8E8B94", light: "#BDB9BC", belly: "#ECE7E1", dark: "#5B5963", bill: "#F58A2B", leg: "#EE8E94" };
const FEATHER = { upperFlight: "#454A5C", upperCovert: "#A9B4C6", underFlight: "#6E7689", underCovert: "#D3D8E2" };
/** Neck, body and tail of a goose that flies to the right, 100 long. */
const GooseBody = React.memo<{ line: number; hasBand: boolean; look: number }>(function GooseBody({ line, hasBand, look }) {
  // one of the flock: the same bird without the finest marks
  if (!hasBand) return (
    <>
      <path d="M-20 8L-40 7.500L-45 5.500" stroke={INK} strokeWidth={2.4 + line} fill="none" /><path d="M-20 8L-40 7.500L-45 5.500" stroke={GOOSE.leg} strokeWidth="2.200" fill="none" />
      <path d="M41 -11.500L50.500 -7.300C50.500 -5.400 45 -4.600 40 -5.400Z" fill={GOOSE.bill} stroke={INK} strokeWidth={line} />
      <path d="M43.500 -12.200C40.500 -16 34 -15.500 30.500 -12C25 -9.500 19 -10 14 -10.500C0 -13 -16 -11 -28 -6L-50 -6.500L-51.500 -2L-49 1.500L-31 4C-20 9.800 -4 11.500 8 8C18 4 21 -.5 26 -3.200C31 -4.800 37 -4 42 -5.300Z" fill={GOOSE.back} stroke={INK} strokeWidth={line} />
      <path d="M-49 -5L-32 -4.500L-31 1C-16 3.500 2 5 19 .5C16 4.500 12.500 6.600 8 8C-4 11 -20 9 -31 3.600L-48 1Z" fill={GOOSE.belly} />
      <path d="M-34 -5.500L-46.500 -5.500L-47.500 -1.500L-34 .5ZM36.300 -10.600a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z" fill={INK} opacity="0.85" />
    </>
  );
  return (
    <>
      <path d="M-20 8L-40 7.500L-45 5.500M-22 6.500L-41 5" stroke={INK} strokeWidth={2.4 + line} fill="none" /><path d="M-20 8L-40 7.500L-45 5.500M-22 6.500L-41 5" stroke={GOOSE.leg} strokeWidth="2.200" fill="none" />
      <path d="M-28 -6L-50 -6.500L-51.500 -2L-49 1.500L-30 4Z" fill="#F7F5F2" stroke={INK} strokeWidth={line} />
      <path d="M-34 -5.500L-46.500 -5.500L-47.500 -1.500L-46 .8L-34 1.500Z" fill={GOOSE.dark} />
      <g transform={`rotate(${n1(look)} 24 -5)`}>
        <path d="M41 -11.500L50.500 -7.300C50.500 -5.400 45 -4.600 40 -5.400Z" fill={GOOSE.bill} stroke={INK} strokeWidth={line} />
        <path d="M43.500 -12.200C40.500 -16 34 -15.500 30.500 -12C25 -9.500 19 -9.500 8 -10.500L10 6C18 3.500 21 -.5 26 -3.200C31 -4.800 37 -4 42 -5.300Z" fill={GOOSE.back} stroke={INK} strokeWidth={line} />
        <path d="M24 -10L20 -2.500M28 -11L24.500 -4.500M20 -9.800L15 0M32 -11.800L29 -5" stroke={GOOSE.dark} strokeWidth="1" opacity="0.7" /><path d="M41 -6.200L49.500 -6.600" stroke={INK} strokeWidth=".7" />
        <path d={oval(38.2, -10.6, 2.1)} fill={GOOSE.bill} /><path d={oval(38.4, -10.6, 1.45)} fill={INK} /><path d={oval(38.9, -11.1, 0.5)} fill="#fff" />
      </g>
      <path d="M14 -10.500C0 -13 -16 -11 -31 -6.500L-31 4C-20 9.800 -4 11.500 8 8C15 5.500 18.500 1.500 21 -1.800C22 -5 19 -9 14 -10.500Z" fill={GOOSE.back} />
      <path d="M-31 1C-16 3.500 2 5 19 0.500C16 4.500 12.500 6.600 8 8C-4 11.500 -20 9.800 -31 4Z" fill={GOOSE.belly} />
      <path d="M14 -10.500C0 -13 -16 -11 -31 -6.500M-31 4C-20 9.800 -4 11.500 8 8C15 5.500 18.500 1.500 21 -1.800" fill="none" stroke={INK} strokeWidth={line} />
      <path d="M-18 1C-16 4 -16 6 -18 8M-11 2C-9 5 -9 7 -11 9.500M-4 2.500C-2 5 -2 8 -4 10M3 2.500C5 5 5 7 3 9" fill="none" stroke={GOOSE.dark} strokeWidth="1.100" opacity="0.65" />
      <path d="M12 -8.800C0 -11 -14 -9.500 -27 -5.600" fill="none" stroke={GOOSE.light} strokeWidth="1.800" />
      {hasBand && <><path d="M19 -9.500C17.500 -3 14 4 9 8.500" fill="none" stroke={INK} strokeWidth={5 + line * 1.6} /><path d="M19 -9.500C17.500 -3 14 4 9 8.500" fill="none" stroke="#DD1F26" strokeWidth="5" /><path d="M17.600 -8C16 -2.500 13 3 8.600 7" fill="none" stroke="#FFC53D" strokeWidth="1.300" /></>}
    </>
  );
});
const WingPart: React.FC<{ side: 1 | -1; goose: Goose; line: number }> = ({ side, goose, line }) => {
  const { upper, under, lines } = wingAt(side, goose.turns, goose.pitch, goose.power);
  const big = (dots: Dot[]) => dots.map(([x, y]): Dot => [x * 100, y * 100]);
  const path = (parts: Dot[][]) => parts.map((p) => closed(big(p))).join("");
  const far = side < 0;
  return (
    <>
      <path d={path(upper.flight) + path(under.flight)} fill="none" stroke={INK} strokeWidth={line * 2} />
      {[[under, FEATHER.underFlight, FEATHER.underCovert] as const, [upper, FEATHER.upperFlight, FEATHER.upperCovert] as const].map(([face, flight, covert]) => face.flight.length > 0 && (
        <React.Fragment key={flight}><path d={path(face.flight)} fill={flight} stroke={flight} strokeWidth=".4" /><path d={path(face.covert)} fill={covert} stroke={covert} strokeWidth=".4" /></React.Fragment>
      ))}
      <path d={lines.map((l) => open(big(l))).join("")} fill="none" stroke={far ? "#2B3040" : "#1B2030"} strokeWidth={line * 0.45} opacity="0.75" />
    </>
  );
};
/** A goose in flight; `line` = width of its outline on the page. */
const FlyingGoose: React.FC<{ goose: Goose; line: number; hasBand?: boolean }> = ({ goose, line, hasBand = false }) => {
  const { x, y, size, turns, power, tilt, seed } = goose;
  const own = (line / size) * 100;
  return (
    <g transform={`translate(${n1(x)} ${n1(y + liftAt(turns, power) * size)}) rotate(${n1(tilt)}) scale(${(size / 100).toFixed(4)})`}>
      <WingPart side={-1} goose={goose} line={own} />
      <GooseBody line={own} hasBand={hasBand} look={Math.sin(turns / 2.2 + seed * 2) * 5 - tilt * 0.6} />
      <WingPart side={1} goose={goose} line={own} />
    </g>
  );
};
/** A cord with a light side, drawn as three lines on top of each other. */
const Cord: React.FC<{ d: string; wide?: number }> = ({ d, wide = 2 }) => (
  <><path d={d} fill="none" stroke={INK} strokeWidth={wide + 1.8} /><path d={d} fill="none" stroke="#D9A860" strokeWidth={wide} /><path d={d} fill="none" stroke="#8A5527" strokeWidth={wide * 0.8} strokeDasharray=".9 2.600" strokeLinecap="butt" /></>
);
/** The hero object travels on a swing that two geese carry. */
export const GeeseFormation: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const isWide = W > H;
  const geese = ([0, 1] as const).map((n) => carrierAt(n, t, isWide));
  const knots: Dot[] = [[100 - PLANK.half + 7, PLANK.y - 1], [100 + PLANK.half - 7, PLANK.y - 1]];
  const ringOf = (g: Goose): Dot => { const a = (g.tilt * Math.PI) / 180; const [x, y] = [0.1 * g.size, (0.09 + liftAt(g.turns, g.power)) * g.size]; return [g.x + x * Math.cos(a) - y * Math.sin(a), g.y + x * Math.sin(a) + y * Math.cos(a)]; };
  const cords = geese.map((g, n) => {
    const rest = carrierAt(n as 0 | 1, 400, isWide);
    const long = Math.hypot(rest.x + 7 - knots[n][0], rest.y + 5 - knots[n][1]);
    return soft(cordAt(t, knots[n], ringOf(g), long, t - TIGHT[n]));
  });
  const picked = [ease(t, 14, 30), ease(t, 14, 30)]; // before that the goose has not reached the end of its cord
  const isBehind = [false, t < 26]; // then it is beside the plank
  const swing = Math.sin(t / 20) * 6 * (1 - ramp(t, 60, 140) * 0.6);
  const { y, half } = PLANK;
  const at = (n: 0 | 1) => <FlyingGoose goose={geese[n]} line={1.7} hasBand />;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <path d={`M${100 - half + 9} ${y - 10}H${100 + half - 9}L${100 + half} ${y}H${100 - half}Z`} fill="#E9BE86" stroke={INK} strokeWidth="2.600" />
        <path d={`M34 ${y - 7}H92M108 ${y - 7.6}H160M20 ${y - 3.6}H70M120 ${y - 3.4}H176`} stroke="#C98E54" strokeWidth="1.200" />
        {isBehind[1] && at(1)}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <path d={`M${100 - half} ${y}H${100 + half}V${y + 7}Q${100 + half} ${y + 9} ${100 + half - 2} ${y + 9}H${100 - half + 2}Q${100 - half} ${y + 9} ${100 - half} ${y + 7}Z`} fill="#C98E54" stroke={INK} strokeWidth="2.600" />
        <path d={`M14 ${y + 2.2}H186`} stroke="#F7DDB4" strokeWidth="1.500" /><path d={`M30 ${y + 6}H66M74 ${y + 5}H118M130 ${y + 6.4}H168`} stroke="#8A5527" strokeWidth="1.200" />
        {knots.map((_, n) => picked[n] > 0 && <g key={n} opacity={picked[n].toFixed(3)}><Cord d={cords[n]} /></g>)}
        {knots.map(([x, top], n) => (
          <g key={n}>
            {/* the cord runs through the plank; its end hangs down and swings */}
            <g transform={`translate(${n1(x)} ${n1(top + 11)}) rotate(${n1(swing + n * 3)})`}><Cord d="M0 -1L0 9" wide={1.8} /><path d="M-2.600 8.500H2.600L3.600 16L1.300 14.800L0 16.600L-1.300 14.800L-3.600 16Z" fill="#DD1F26" stroke={INK} strokeWidth="1.300" /></g>
            <path d={oval(x, top, 4.6, 3.4)} fill="#E8BE7C" stroke={INK} strokeWidth="1.600" /><path d={`M${x - 2.6} ${top + 1}Q${x} ${top - 2.6} ${x + 2.6} ${top + 0.6}`} fill="none" stroke="#8A5527" strokeWidth="1.200" />
          </g>
        ))}
        {at(0)}
        {!isBehind[1] && at(1)}
      </OnObject>
    </>
  );
};

const LAND = { near: "#7FB05A", nearDark: "#5F9145", mid: "#A7CB7C", midDark: "#8DB766", far: "#C9DDB0", rock: "#9FB0CC", rockDark: "#7C8FB0", sea: "#4C9CC0", seaDark: "#2F7EA6" };
const HOUSE = { wall: "#FBF3E2", shade: "#E3D3B8", beam: "#7A4A2A", roof: "#D2593C", roofDark: "#A8402B" };
/** A half-timbered house `w` wide on the ground at 0, 0. */
const TimberHouse: React.FC<{ x: number; y: number; w: number; h: number; seed: number }> = ({ x, y, w, h, seed }) => {
  const beams = `M0 ${-h}H${w}M0 ${-h / 2}H${w}M${w / 2} ${-h}V0M0 ${-h / 2}L${w / 4} 0M${w} ${-h / 2}L${w * 0.75} 0`;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`}>
      <path d={box(0, -h, w, h + 6)} fill={HOUSE.wall} stroke={INK} strokeWidth="1.700" /><path d={box(w * 0.78, -h, w * 0.22, h + 5)} fill={HOUSE.shade} />
      <path d={beams} fill="none" stroke={HOUSE.beam} strokeWidth="1.500" />
      <path d={`M-3 ${-h}L${w * 0.5} ${-h - w * 0.72}L${w + 3} ${-h}Z`} fill={seed % 2 ? HOUSE.roofDark : HOUSE.roof} stroke={INK} strokeWidth="1.700" /><path d={`M${w * 0.5} ${-h - w * 0.72}L${w + 3} ${-h}H${w * 0.72}Z`} fill={INK} opacity="0.18" />
      <path d={range(4).map((i) => box(w * (i % 2 ? 0.62 : 0.16), -h + (i < 2 ? 2.4 : h / 2 + 2.4), w * 0.2, h * 0.26)).join("") + box(w * 0.42, -h - w * 0.3, w * 0.16, w * 0.18)} fill="#FFD66B" stroke={INK} strokeWidth="1" />
    </g>
  );
};
const FIR = shapeOf("M0 -30L7 -19L4.500 -19.500L10 -10L6 -10.600L12 0L-12 0L-6 -10.600L-10 -10L-4.500 -19.500L-7 -19Z");
const Firs: React.FC<{ at: readonly (readonly [number, number])[]; foot: number }> = ({ at, foot }) => {
  const trees = at.map(([x, k]) => ({ x, k, y: foot - groundAt(x) - 3 * k }));
  return (
    <>
      <path d={trees.map(({ x, y, k }) => `M${n1(x)} ${n1(y - 1)}v${n1(7 * k)}`).join("")} stroke={INK} strokeWidth="4.400" /><path d={trees.map(({ x, y, k }) => `M${n1(x)} ${n1(y - 1)}v${n1(6 * k)}`).join("")} stroke="#8A5527" strokeWidth="2" />
      <path d={trees.map((p) => stamp(FIR, p)).join("")} fill="#2C7A55" stroke={INK} strokeWidth="1.700" />
      <path d={trees.map(({ x, y, k }) => `M${n1(x + 1)} ${n1(y - 27 * k)}L${n1(x + 6 * k)} ${n1(y - 19 * k)}L${n1(x + 3 * k)} ${n1(y - 19 * k)}L${n1(x + 9 * k)} ${n1(y - 10.6 * k)}L${n1(x + 4 * k)} ${n1(y - 10.6 * k)}L${n1(x + 11 * k)} ${n1(y - 0.6)}H${n1(x + 1)}Z`).join("")} fill="#185C3E" />
      <path d={trees.map(({ x, y, k }) => `M${n1(x - 2 * k)} ${n1(y - 22 * k)}l${n1(-3 * k)} ${n1(4 * k)}M${n1(x - 4 * k)} ${n1(y - 13.500 * k)}l${n1(-3 * k)} ${n1(4 * k)}M${n1(x - 6 * k)} ${n1(y - 4.500 * k)}h${n1(4 * k)}`).join("")} stroke="#8FD0A4" strokeWidth="1.300" />
    </>
  );
};
/** Land that never changes: drawn once and only pushed along. */
const FarLand = React.memo<{ foot: number }>(function FarLand({ foot }) {
  const y = foot - 66;
  const peaks = [[-380, 34], [-338, 62], [-306, 44], [-272, 74], [-236, 48], [-206, 66], [-170, 40], [-132, 70], [-104, 50], [-66, 80], [-34, 52], [-4, 72], [26, 44], [58, 66], [92, 38], [122, 46], [156, 24], [190, 28], [226, 12], [262, 0]].map(([x, h]) => [x, h * 0.84]);
  const rim = peaks.map(([x, h]): Dot => [x, y - h]);
  const snow = peaks.flatMap(([x, h], i) => {
    if (h < 40) return [];
    const side = (j: number) => { const [px, ph] = peaks[j] ?? [x, 0]; const q = Math.min(0.62, 19 / Math.max(1, h - ph)); return [x + (px - x) * q, y - h + (h - ph) * q] as const; };
    const [[ax, ay], [bx, by]] = [side(i - 1), side(i + 1)];
    return [`M${n1(x)} ${n1(y - h)}L${n1(bx)} ${n1(by)}L${n1(mix(ax, bx, 0.72))} ${n1(Math.min(ay, by) - 4)}L${n1(mix(ax, bx, 0.5))} ${n1(Math.max(ay, by) + 4)}L${n1(mix(ax, bx, 0.28))} ${n1(Math.min(ay, by) - 3)}L${n1(ax)} ${n1(ay)}Z`];
  }).join("");
  return (
    <>
      <path d={`${closed([...rim, [262, y + 40], [-380, y + 40]])}`} fill={LAND.rock} stroke={INK} strokeWidth="1.700" />
      <path d={peaks.map(([x, h], i) => { const [bx, bh] = peaks[i + 1] ?? [x, h]; return h > bh ? `M${x} ${y - h}L${bx} ${y - bh}L${n1(mix(x, bx, 0.9))} ${y + 10}L${n1(x - 4)} ${y - h * 0.4}Z` : ""; }).join("")} fill={LAND.rockDark} opacity="0.75" />
      <path d={snow} fill="#fff" stroke={INK} strokeWidth="1.100" />
      <path d={`M-400 ${y - 6}${range(80).map((i) => { const x = -400 + i * 20; return `L${x} ${n1(y - 5 - 5 * Math.sin(i * 0.9) * (1 - ramp(x, 200, 420)) - 3 * Math.sin(i * 2.3))}`; }).join("")}L1200 ${y + 40}H-400Z`} fill={LAND.far} stroke={INK} strokeWidth="1.300" />
    </>
  );
});
const midAt = (x: number) => 45 + (1 - ramp(x, 240, 460)) * (9 * Math.sin(x / 38) + 4 * Math.sin(x / 17 + 2)) - 9 * ramp(x, 380, 520);
const MidLand = React.memo<{ foot: number }>(function MidLand({ foot }) {
  const xs = range(150).map((i) => -360 + i * 10);
  const fields = [[-300, "#F4D35E"], [-190, "#D9C27A"], [-86, "#F4D35E"], [10, "#8DB766"], [104, "#F4D35E"], [196, "#D9C27A"], [292, "#F4D35E"], [380, "#8DB766"], [470, "#D9C27A"], [566, "#F4D35E"], [664, "#8DB766"], [770, "#F4D35E"]] as const;
  const on = (x: number, q: number, down: number): Dot => [x + q - down * 0.9, foot - midAt(x + q) + down];
  return (
    <>
      <path d={`${open(xs.map((x): Dot => [x, foot - midAt(x)]))}V${foot}H-360Z`} fill={LAND.mid} stroke={INK} strokeWidth="1.500" />
      {["#F4D35E", "#D9C27A", "#8DB766"].map((color) => <path key={color} d={fields.filter(([, own]) => own === color).map(([x]) => closed([[0, 3], [17, 3], [34, 3], [52, 3], [60, 15], [40, 15], [18, 15], [-4, 15]].map(([q, down]) => on(x, q, down)))).join("")} fill={color} />)}
      <path d={fields.map(([x]) => range(4).map((i) => open([on(x, 8 + i * 13, 3.6), on(x, 4 + i * 15, 14.4)])).join("")).join("")} stroke={INK} strokeWidth=".8" opacity="0.28" />
      <path d={range(43).map((i) => { const x = -340 + i * 33 + pick(i, "mid-tree") * 18; const r = 3.4 + pick(i, "mid-r") * 2.6; return oval(x, foot - midAt(x) - r * 0.5, r, r * 1.05); }).join("")} fill="#5E9A5A" stroke={INK} strokeWidth="1.100" />
      {/* a village with its church */}
      {([["M-22 0V-7H-10V0ZM12 0V-8H25V0ZM-6 0V-15H2V0Z", HOUSE.wall], ["M-24 -7L-16 -13L-8 -7ZM10 -8L18.500 -14.500L27 -8Z", HOUSE.roof], ["M-7.500 -15L-2 -29L3.500 -15Z", "#5B6C8F"]] as const).map(([d, color]) => <path key={color} d={[-150, 236, 520, 716].map((x) => stamp(shapeOf(d.replace(/([-\d.]+) ([-\d.]+)V([-\d.]+)H([-\d.]+)V([-\d.]+)Z/g, "$1 $2L$1 $3L$4 $3L$4 $5Z")), { x, y: foot - midAt(x) + 3, k: 1 })).join("")} fill={color} stroke={INK} strokeWidth="1.100" />)}
    </>
  );
});
const VINES = range(5).flatMap((row) => range(9 + row).map((i): Dot => [232 + i * 8.4 - row * 5, 7 + row * 8]));
const AlpineLand = React.memo<{ foot: number }>(function AlpineLand({ foot }) {
  const on = (x: number) => foot - groundAt(x);
  return (
    <>
      <Firs foot={foot} at={[[-322, 1.3], [-300, 1.6], [-272, 1.2], [-150, 1.5], [-126, 1.15], [-70, 1.5], [-48, 1.15], [92, 1.4], [116, 1.05], [172, 1.25]]} />
      {/* alpine hut with its balcony */}
      {[-222, 34].map((x) => (
        <g key={x} transform={`translate(${x} ${n1(on(x) + 3)})`}>
          <path d="M-17 0V-13H17V0Z" fill="#F7F1E3" stroke={INK} strokeWidth="1.700" /><path d="M-17 -13V-25H17V-13Z" fill="#B5743F" stroke={INK} strokeWidth="1.700" /><path d="M-17 -21H17M-17 -17H17" stroke="#7A4A2A" strokeWidth="1" />
          <path d="M-26 -22L0 -38L26 -22L23 -19.500L0 -33L-23 -19.500Z" fill="#7A4A2A" stroke={INK} strokeWidth="1.700" /><path d="M-19 -13H19V-9.500H-19Z" fill="#C98E54" stroke={INK} strokeWidth="1.200" /><path d={range(8).map((i) => oval(-15 + i * 4.3, -14, 2)).join("")} fill="#E0402E" stroke={INK} strokeWidth=".7" />
          <path d="M-9 -23H-3V-17H-9ZM4 -23H10V-17H4ZM-3 -7.500H3V0H-3Z" fill="#FFD66B" stroke={INK} strokeWidth="1.100" />
        </g>
      ))}
    </>
  );
});
const RhineLand = React.memo<{ foot: number }>(function RhineLand({ foot }) {
  const on = (x: number) => foot - groundAt(x);
  return (
    <>
      {/* the river Rhine cuts through below the castle */}
      <path d={`M352 ${n1(on(352) + 1)}C372 ${n1(on(352) + 10)} 356 ${foot - 8} 384 ${foot + 8}H466C440 ${foot - 6} 428 ${n1(on(404) + 9)} 404 ${n1(on(404) + 1)}Z`} fill={LAND.sea} stroke={INK} strokeWidth="1.700" /><path d={`M370 ${foot - 14}h16M392 ${foot - 7}h20M384 ${foot - 20}h9M418 ${foot - 1}h18`} stroke="#fff" strokeWidth="1.500" opacity="0.8" />
      {/* vines in rows on the castle hill */}
      <path d={VINES.map(([x, down]) => { const y = on(x) + down; return y < foot - 3 ? `M${n1(x)} ${n1(y)}v-4.500` : ""; }).join("")} stroke="#7A4A2A" strokeWidth="1" /><path d={VINES.map(([x, down]) => { const y = on(x) + down; return y < foot - 3 ? oval(x, y - 5, 2.9, 2.2) : ""; }).join("")} fill="#3F8A44" stroke={INK} strokeWidth=".7" />
      <g transform={`translate(285 ${n1(on(285) + 4)})`}>
        <path d="M-30 0V-17H30V0Z" fill="#E9DFCB" stroke={INK} strokeWidth="1.700" /><path d="M12 0V-17H30V0Z" fill="#C9BA9E" /><path d="M-30 -17V-20H-26V-17M-22 -17V-20H-18V-17M18 -17V-20H22V-17M26 -17V-20H30V-17" fill="#E9DFCB" stroke={INK} strokeWidth="1.300" />
        <path d="M-15 0V-32H-1V0Z" fill="#F4EBD9" stroke={INK} strokeWidth="1.700" /><path d="M4 0V-25H15V0Z" fill="#E9DFCB" stroke={INK} strokeWidth="1.700" /><path d="M-18 -32L-8 -50L2 -32ZM1.500 -25L9.500 -38L17.500 -25Z" fill="#4A6FB0" stroke={INK} strokeWidth="1.700" />
        <path d="M-8 -50V-57L-1 -54.600L-8 -52.400" fill="#DD1F26" stroke={INK} strokeWidth="1.100" /><path d="M-10 -26H-6V-20H-10ZM-10 -14H-6V-8H-10ZM8 -20H11V-15H8ZM-25 -11H-21V-6H-25ZM21 -11H25V-6H21Z" fill="#4B3B2C" />
      </g>
    </>
  );
});
const TownLand = React.memo<{ foot: number }>(function TownLand({ foot }) {
  const on = (x: number) => foot - groundAt(x);
  return (
    <>
      {/* the old town: gables, a church, a round tree */}
      <path d={[[496, 9], [610, 8], [628, 10]].map(([x, r]) => oval(x, on(x) - r * 1.1, r, r * 1.15)).join("")} fill="#4E9A57" stroke={INK} strokeWidth="1.700" />
      <g transform={`translate(560 ${n1(on(560) + 3)})`}><path d="M-8 0V-36H8V0Z" fill="#EFE3CC" stroke={INK} strokeWidth="1.700" /><path d="M2 0V-36H8V0Z" fill="#CDBC9B" /><path d="M-10 -36C-10 -46 -4 -46 -2 -52L0 -66L2 -52C4 -46 10 -46 10 -36Z" fill="#4E9E93" stroke={INK} strokeWidth="1.700" /><path d={oval(0, -28, 4.2)} fill="#fff" stroke={INK} strokeWidth="1.200" /><path d="M0 -28V-31M0 -28H2.200" stroke={INK} strokeWidth="1" /></g>
      {[[506, 22, 22], [530, 20, 27], [570, 23, 24], [594, 19, 19]].map(([x, w, h], i) => <TimberHouse key={x} x={x} y={on(x + w / 2) + 4} w={w} h={h} seed={i} />)}
    </>
  );
});
const CoastLand = React.memo<{ foot: number }>(function CoastLand({ foot }) {
  const on = (x: number) => foot - groundAt(x);
  return (
    <>
      {/* sheep on the dike and the lighthouse behind it */}
      <g transform={`translate(826 ${n1(on(826) + 5)})`}>
        <path d="M-9 0L-6.500 -56H6.500L9 0Z" fill="#fff" stroke={INK} strokeWidth="1.800" /><path d="M-8.500 -12L-7.900 -25H7.900L8.500 -12ZM-7.300 -37L-6.700 -49H6.700L7.300 -37Z" fill="#DD1F26" stroke={INK} strokeWidth="1.300" /><path d="M3 0L2.400 -56H6.500L9 0Z" fill={INK} opacity="0.16" />
        <path d="M-10 -56H10V-59H-10Z" fill={INK} /><path d="M-5 -59V-68H5V-59Z" fill="#FFE07A" stroke={INK} strokeWidth="1.500" /><path d="M-7 -68L0 -76L7 -68Z" fill="#DD1F26" stroke={INK} strokeWidth="1.500" /><path d="M-2.500 0V-7Q0 -10 2.500 -7V0Z" fill="#4B3B2C" />
      </g>
      {([["M-3.500 -1L-3.500 3M3 -1L3 3", "none", 1.5], ["M-6 -4Q-7 -8 -3 -8.500Q0 -10.500 3 -8.500Q7 -8 6 -4Q5 -.5 0 -1Q-5 -.5 -6 -4Z", "#fff", 1.3], ["M5 -8L9.500 -7.500L9 -4.500L5.500 -4.500Z", "#4B3B2C", 0.8]] as const).map(([d, color, wide]) => <path key={d} d={[742, 760, 779, 798].map((x) => stamp(shapeOf(d), { x, y: on(x) + 1, k: 1 })).join("")} fill={color} stroke={INK} strokeWidth={wide} />)}
    </>
  );
});
const Ground = React.memo<{ foot: number }>(function Ground({ foot }) {
  const xs = range(120).map((i) => -360 + i * 10.3);
  const on = (x: number) => foot - groundAt(x);
  return (
    <>
      <path d={`${open(xs.filter((x) => x < SHORE + 10).map((x): Dot => [x, on(x)]))}Q${SHORE + 26} ${foot - 9} ${SHORE + 64} ${foot + 8}H-360Z`} fill={LAND.near} stroke={INK} strokeWidth="2" />
      <path d={`${open(xs.filter((x) => x < SHORE - 14).map((x): Dot => [x, foot - groundAt(x + 30) * 0.42]))}L${SHORE + 4} ${foot + 8}H-360Z`} fill={LAND.nearDark} opacity="0.6" />
      {/* the beach */}
      <path d={`M806 ${foot + 8}Q838 ${n1(on(838) + 6)} ${n1(SHORE + 9)} ${n1(on(SHORE + 9) + 0.8)}Q${SHORE + 26} ${foot - 8} ${SHORE + 62} ${foot + 8}Z`} fill="#F1DCA5" /><path d={`M836 ${foot - 4}h.01M850 ${foot - 7}h.01M862 ${foot}h.01M846 ${foot + 1}h.01M872 ${foot - 1}h.01`} stroke="#C9A861" strokeWidth="1.800" />
      <path d={range(60).map((i) => { const x = -350 + i * 20 + pick(i, "tuft") * 14; const y = foot - groundAt(x) * mix(0.35, 0.85, pick(i, "tuft-y")); return x < SHORE - 20 && (x < 340 || x > 470) ? `M${n1(x - 2.5)} ${n1(y - 4)}L${n1(x)} ${n1(y)}L${n1(x + 0.6)} ${n1(y - 5.5)}M${n1(x)} ${n1(y)}L${n1(x + 3.4)} ${n1(y - 3.6)}` : ""; }).join("")} fill="none" stroke="#38703A" strokeWidth="1.200" />
    </>
  );
});
/** Pieces of the land and from where to where they reach; only those in the picture are drawn. */
const PIECES = [[AlpineLand, -350, 195], [RhineLand, 190, 475], [TownLand, 475, 640], [CoastLand, 735, 850]] as const;
/** The sea at the end of the way: rows of waves that run towards the shore, a sailing boat and a buoy. */
const NorthSea: React.FC<{ from: number; to: number; foot: number; t: number }> = ({ from, to, foot, t }) => {
  if (to <= from) return null;
  const wave = (down: number, high: number, slow: number) => range(Math.ceil((to - from) / 9) + 1).map((i): Dot => { const x = Math.min(to, from + i * 9); return [x, foot - 20 + down - high * Math.abs(Math.sin((x - from) / 26 + t / slow + down)) ** 1.6]; });
  return (
    <>
      <path d={`${open(wave(-2, 4.5, 19))}V${foot + 8}H${n1(from)}Z`} fill="#8CC5DA" stroke={INK} strokeWidth="1.700" />
      <path d={`${open(wave(5, 5, 15))}V${foot + 8}H${n1(from)}Z`} fill={LAND.sea} stroke={INK} strokeWidth="1.700" /><path d={open(wave(7.4, 5, 15))} fill="none" stroke="#fff" strokeWidth="1.600" opacity="0.85" />
      <path d={`${open(wave(14, 5.5, 12))}V${foot + 8}H${n1(from)}Z`} fill={LAND.seaDark} stroke={INK} strokeWidth="1.700" /><path d={open(wave(16.6, 5.5, 12))} fill="none" stroke="#fff" strokeWidth="1.600" opacity="0.7" />
    </>
  );
};
const CLOUD = shapeOf("M-24 6C-33 6 -34 -5 -25 -6C-24 -14 -13 -17 -7 -11C-3 -20 12 -19 14 -9C22 -13 32 -5 27 1C28 5 25 6 21 6Z");
/** Clouds pass between the flock and the land; they come back in from the right for ever. */
const cloudsAt = (t: number, { left, right }: { left: number; right: number }, rows: readonly (readonly [at: number, y: number, k: number])[]) => rows.map(([at, y, k], i) => {
  const wide = right - left + 120;
  const x = (((at * wide - passedAt(t) * 0.3 * k - t * 0.12) % wide) + wide) % wide;
  return { x: left - 60 + x, y: y + Math.sin(t / 40 + i) * 1.5, k };
});
/** The land passes below, from the Alps to the North Sea, and a flock of geese finds its V. */
const GeeseJourney: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort } = page;
  const { left, right, foot } = edgesOf(page, zone, W);
  const passed = passedAt(t);
  const rise = (k: number) => 1 - (1 - minJerk(ramp(t, 0, 40))) * k;
  // a wide page shows the land smaller, so that it stays below the words
  const [scale, zero] = isShort ? [1, 0] : [0.8, -360];
  const world = `translate(${n1(isShort ? 0 : left)} ${foot}) scale(${scale}) translate(${-zero} ${-foot})`;
  const [from, to] = isShort ? [left, right] : [zero, zero + (right - left) / scale];
  const push = (share: number) => `translate(${n1(-passed * share)} ${n1((1 - rise(1)) * 110 * (1.4 - share))})`;
  const field = isShort ? { x: 244, y: 385, step: 54, near: 15, far: 14, size: 41 } : { x: -112, y: 106, step: 52, near: 26, far: 21, size: 50 };
  const flock = flockAt(t, field);
  const clouds = cloudsAt(t, { left, right }, isShort ? [[0.12, 352, 0.62], [0.55, 366, 0.5], [0.86, 346, 0.8]] : [[0.05, 40, 1], [0.3, 168, 0.7], [0.72, 128, 0.8], [0.88, 20, 1.15], [0.6, -40, 0.75]]);
  const sail = SHORE + 150 - passed;
  return (
    <Full opacity={seen}>
      <g transform={page.to}>
        <path d={clouds.map((c) => stamp(CLOUD, { ...c, x: c.x + 2, y: c.y + 3 })).join("")} fill="#C5D3EC" /><path d={clouds.map((c) => stamp(CLOUD, c)).join("")} fill="#fff" stroke={INK} strokeWidth="1.700" />
        <g transform={world}>
          <g transform={push(0.18)}><FarLand foot={foot} /></g>
          <g transform={push(0.45)}><MidLand foot={foot} /></g>
          <NorthSea from={Math.max(from - 10, SHORE - 30 - passed)} to={to + 10} foot={foot} t={t} />
          <g transform={push(1)}>
            {PIECES.slice(0, 1).map(([Piece, a, b]) => b > from + passed && a < to + passed && <Piece key={a} foot={foot} />)}
            <Ground foot={foot} />
            {PIECES.slice(1).map(([Piece, a, b]) => b > from + passed && a < to + passed && <Piece key={a} foot={foot} />)}
          </g>
          {/* the windmill turns, and turns to nobody */}
          <g transform={`translate(${n1(682 - passed)} ${n1(foot - groundAt(682) + 3)})`}>
            <path d="M-11 0L-7 -34H7L11 0Z" fill="#fff" stroke={INK} strokeWidth="1.700" /><path d="M3 0L2 -34H7L11 0Z" fill="#CBD3E2" /><path d="M-8.500 -34Q0 -46 8.500 -34Z" fill="#8A5527" stroke={INK} strokeWidth="1.700" /><path d="M-3 0V-9H3V0ZM-2.500 -22H2.500V-17H-2.500Z" fill="#7A4A2A" stroke={INK} strokeWidth="1.100" />
            <g transform={`translate(0 -37) rotate(${n1(t * 2.6)})`}><path d={range(4).map((i) => { const a = (i * Math.PI) / 2; return `M0 0L${n1(Math.cos(a) * 31)} ${n1(Math.sin(a) * 31)}`; }).join("")} stroke={INK} strokeWidth="2.200" /><path d={range(4).map((i) => { const a = (i * Math.PI) / 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const q = (x: number, y: number): Dot => [x * c - y * s, x * s + y * c]; return closed([q(8, 0), q(30, 0), q(30, 7), q(8, 7)]); }).join("")} fill="#F3E3C2" stroke={INK} strokeWidth="1.300" /><circle r="2.400" fill="#DD1F26" stroke={INK} strokeWidth="1.200" /></g>
          </g>
          {sail < to + 40 && (
            <g transform={`translate(${n1(sail)} ${n1(foot - 15 + Math.sin(t / 14) * 1.5)}) rotate(${n1(Math.sin(t / 17) * 5)})`}><path d="M-13 0H15L10 8H-9Z" fill="#DD1F26" stroke={INK} strokeWidth="1.700" /><path d="M0 0V-38" stroke={INK} strokeWidth="2" /><path d="M2 -36Q17 -18 15 -4H2Z" fill="#fff" stroke={INK} strokeWidth="1.500" /><path d="M-2 -32Q-12 -16 -12 -4H-2Z" fill="#FFC53D" stroke={INK} strokeWidth="1.500" /></g>
          )}
        </g>
        {/* the shadows of the flock run over the ground */}
        <path d={flock.map(({ x, size: long, depth }) => oval(x - 26, foot - 7 + depth * 1.2, long * 0.24, 1.7)).join("")} fill={INK} opacity={(0.22 * ramp(t, 60, 100)).toFixed(2)} />
        {flock.map((goose) => <FlyingGoose key={goose.seed} goose={goose} line={1.25} />)}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ BeeTrails */
const BEE = { amber: "#F5A623", light: "#FFD27A", fur: "#A8702E", dark: "#2A1A10", wing: "#E3EFFB", edge: "#6F86A8" };
const FROM_ABOVE = {
  body: [...ellipseShape(0, 2.3, 2.15, 3.3), ...ellipseShape(0, -1.9, 1.75, 1.6), ...ellipseShape(0, -4.2, 1.3, 1.05)],
  belly: ellipseShape(0, 2.3, 1.9, 3),
  fur: ellipseShape(0, -1.9, 1.6, 1.45),
  dark: [...shapeOf("M-2.000 1.300L2.000 1.300L2.100 2.500L-2.100 2.500ZM-1.900 3.500L1.900 3.500L1.500 4.600L-1.500 4.600Z"), ...ellipseShape(0, -4.2, 1.2, 0.95)],
  wings: shapeOf("M-.5 -1.700C-3.200 -.6 -4.200 3 -3 5.200C-1.600 5 -.6 1.600 -.5 -1.700ZM.5 -1.700C3.200 -.6 4.200 3 3 5.200C1.600 5 .6 1.600 .5 -1.700Z"),
};
const FROM_SIDE = {
  body: [...shapeOf("M.8 -.6C-1.500 -2 -4.800 -1.200 -6.200 1.800C-6.600 2.900 -6.200 3.300 -5.200 3.300C-2.200 3.600 .4 2.600 1.200 1Z"), ...ellipseShape(1.7, -0.3, 1.9, 1.75), ...ellipseShape(4.1, 0.3, 1.25, 1.35)],
  belly: shapeOf("M.6 -.4C-1.500 -1.600 -4.600 -.9 -5.900 1.900C-6.200 2.700 -5.900 3 -5.100 3C-2.300 3.200 .2 2.300 1 .9Z"),
  fur: ellipseShape(1.7, -0.3, 1.7, 1.55),
  dark: [...shapeOf("M-1.500 -1.350L-.2 -.9L.2 2.200L-1.300 2.700ZM-3.900 -.6L-2.700 -1.150L-2.500 2.900L-4 3.050ZM-5.900 1.900L-5.100 .7L-4.900 3L-5.600 3Z"), ...ellipseShape(4.1, 0.3, 1.15, 1.25)],
  legs: shapeOf("M1 1.200L.2 3.400L-.8 4.200M2.200 1.300L2 3.300L1.200 4.300M4.600 -.8L6 -2M4.300 -.9L5.200 -2.500"),
  wingUp: shapeOf("M1.600 -1.700C.6 -5.400 -1.600 -7.600 -3.400 -7.200C-4.200 -5.400 -1.600 -2.300 1.600 -1.700ZM1.600 -1.600C-.6 -3.400 -3.800 -4.200 -4.700 -3.200C-4 -1.700 -1 -1.200 1.600 -1.600Z"),
  wingDown: shapeOf("M1.600 -1.700C3.600 -4.800 3.400 -7.800 1.900 -8.700C.2 -7.600 -.2 -4 1.600 -1.700ZM1.600 -1.600C.4 -4 -2 -5.900 -3.300 -5.500C-3 -3.500 -.8 -1.700 1.600 -1.600Z"),
};
type BeeShapes = { body: typeof FROM_SIDE.body; belly: typeof FROM_SIDE.body; fur: typeof FROM_SIDE.body; dark: typeof FROM_SIDE.body };
/** Many bees as a few paths; those that touch belong in different groups. */
const Bees: React.FC<{ shapes: BeeShapes; places: Place[]; line: number; legs?: string; wings: string; clear?: number }> = ({ shapes, places, line, legs, wings, clear = 0.72 }) => {
  const all = (shape: BeeShapes["body"]) => places.map((p) => stamp(shape, p)).join("");
  return (
    <>
      {legs && <path d={legs} fill="none" stroke={BEE.dark} strokeWidth={line} />}
      <path d={all(shapes.body)} fill={BEE.dark} stroke={INK} strokeWidth={line * 1.7} />
      <path d={all(shapes.belly)} fill={BEE.amber} /><path d={all(shapes.fur)} fill={BEE.fur} /><path d={all(shapes.dark)} fill={BEE.dark} />
      <path d={wings} fill={BEE.wing} fillOpacity={clear} stroke={BEE.edge} strokeWidth={line * 0.7} strokeOpacity={Math.min(1, clear * 1.6)} />
    </>
  );
};
/** The wings between their two positions, from up to down. */
const WINGS = range(33).map((i) => between(FROM_SIDE.wingUp, FROM_SIDE.wingDown, i / 32));
const wingsAt = (turn: number) => WINGS[Math.round((0.5 - 0.5 * Math.cos(turn)) * 32)];
/** Bees in the air: the wings beat in slow motion, each bee in its own time. */
const FlyingBees: React.FC<{ flyers: Flyer[]; t: number }> = ({ flyers, t }) => {
  if (!flyers.length) return null;
  const places = flyers.map(({ x, y, k, way, tilt }): Place => ({ x, y, k, angle: tilt * 0.8, way }));
  return <Bees shapes={FROM_SIDE} places={places} line={0.75} legs={places.map((p) => stamp(FROM_SIDE.legs, p)).join("")} wings={places.map((p, i) => stamp(wingsAt(t * 0.8 + Number(flyers[i].key.replace(/\D/g, "")) * 2.4), p)).join("")} />;
};
/** Dashed lines behind the scouts: grey while they only look, golden when the way leads to the house. */
const BeeTrailsOf: React.FC<{ page: Page; layer: Flyer["layer"]; t: number }> = ({ page, layer, t }) => (
  <>
    {(["grey", "gold"] as const).map((color) => {
      const scouts = scoutsOf(page).filter((scout) => scout.color === color);
      const fade = color === "grey" ? 1 - ease(t, 128, 156) : 1 - ease(t, 210, 244);
      const d = scouts.flatMap((scout) => trailOf(scout, t, layer).map(open)).join("");
      return d && fade > 0 && <path key={color} d={d} fill="none" stroke={color === "grey" ? "#7C8AA6" : "#E08A00"} strokeWidth={color === "grey" ? 2 : 2.6} strokeDasharray="5 6.500" opacity={(fade * 0.95).toFixed(2)} />;
    })}
  </>
);
const TWIG = { bark: "#7A5236", light: "#B98A62", dark: "#4E3220" };
const BLOSSOM = range(5).flatMap((i) => { const a = (i * Math.PI * 2) / 5; return ellipseShape(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 2.5, 2.4); });
const TWIG_LEAF = shapeOf("M0 0C3 -5 10 -6 16 -1C11 4 4 4 0 0Z");
/** An apple branch in bloom; `long` = how far it reaches from its root. */
const AppleBranch = React.memo<{ long: number }>(function AppleBranch({ long }) {
  const at = (q: number): Dot => [long * q, 10 * Math.sin(q * 5.2) * (1 - q) - 7 * q];
  const rim = (side: 1 | -1) => range(21).map((i): Dot => { const q = i / 20; const [x, y] = at(q); return [x, y + side * (mix(9, 1.4, q ** 0.8) + Math.sin(i * 2.1) * 0.6)]; });
  const twigs = [[0.2, -1, 34], [0.36, 1, 20], [0.55, -1, 30], [0.72, 1, 20], [0.84, -1, 24]].map(([q, up, far]) => { const [x, y] = at(q); return { from: [x, y] as Dot, to: [x + far * 0.75, y + up * far * 0.6] as Dot, bend: [x + far * 0.5, y + up * far * 0.18] as Dot }; });
  const leaves = twigs.flatMap(({ from, to }, i) => [0.5, 0.78, 1].map((q, j): Place => ({ x: mix(from[0], to[0], q), y: mix(from[1], to[1], q), k: 0.95 + 0.25 * pick(i * 3 + j, "twig-k"), angle: Math.atan2(to[1] - from[1], to[0] - from[0]) + [-0.9, 0.9, 0.1][j] })));
  leaves.push(...[0.12, 0.28, 0.46, 0.64, 0.93, 1].map((q, i): Place => ({ x: at(q)[0], y: at(q)[1] + (i % 2 ? 3 : -3), k: 1.05, angle: q === 1 ? 0 : i % 2 ? 0.9 : -0.9 })));
  const flowers = [[0.14, -11], [0.24, -20], [0.31, -7], [0.42, 9], [0.5, -9], [0.6, -21], [0.66, -14], [0.78, 9], [0.88, -14], [0.97, -5]].map(([q, up], i): Place => ({ x: at(q)[0] + 9, y: at(q)[1] + up, k: 1.15 + 0.4 * pick(i, "blossom"), angle: i }));
  const all = (shape: typeof BLOSSOM, list: Place[]) => list.map((p) => stamp(shape, p)).join("");
  const stalks = twigs.map(({ from, bend, to }) => `M${n1(from[0])} ${n1(from[1])}Q${n1(bend[0])} ${n1(bend[1])} ${n1(to[0])} ${n1(to[1])}`).join("");
  return (
    <>
      <path d={stalks} fill="none" stroke={INK} strokeWidth="4.600" /><path d={stalks} fill="none" stroke={TWIG.bark} strokeWidth="2.200" />
      <path d={closed([...rim(-1), ...rim(1).reverse()])} fill={TWIG.bark} stroke={INK} strokeWidth="2.400" />
      <path d={open(rim(1).map(([x, y]): Dot => [x, y - 2.2]).slice(0, 18))} stroke={TWIG.dark} strokeWidth="2.200" fill="none" /><path d={open(rim(-1).map(([x, y]): Dot => [x, y + 2.4]).slice(0, 17))} stroke={TWIG.light} strokeWidth="1.700" fill="none" strokeDasharray="17 5 7 6" />
      <path d={all(TWIG_LEAF, leaves)} fill="#5BA64B" stroke={INK} strokeWidth="1.500" /><path d={leaves.map((p) => stamp(shapeOf("M0 0C4 4 11 4 16 -1Z"), p)).join("")} fill="#3D8440" /><path d={leaves.map((p) => stamp(shapeOf("M1.500 -.5L13 -1.200"), p)).join("")} stroke="#CFEAB0" strokeWidth=".8" />
      <path d={all(BLOSSOM, flowers)} fill="#FFE3EA" stroke={INK} strokeWidth="1.900" paintOrder="stroke" /><path d={flowers.map((p) => range(5).map((i) => stamp(ellipseShape(Math.cos(i * 1.257) * 4.1, Math.sin(i * 1.257) * 4.1, 1.2, 1.1), p)).join("")).join("")} fill="#F59BB4" />
      <path d={flowers.map((p) => oval(p.x, p.y, 1.9 * p.k)).join("")} fill="#FFC53D" stroke={INK} strokeWidth=".8" />
    </>
  );
});
/** The bunch of bees on its branch, with the scouts that dance on it. */
const Swarm: React.FC<{ t: number; plan: ReturnType<typeof planOf> }> = ({ t, plan }) => {
  const left = leftAt(t);
  const { run, back } = DANCE;
  if (left <= 0) return null;
  const groups = range(6).map((g) => BUNCH.filter((bee) => bee.group === g && holdsAt(bee, t) > 0).map((bee): Place => ({ x: bee.x + Math.sin(t / 14 + bee.i * 2.4) * 0.45, y: bee.y + Math.sin(t / 18 + bee.i) * 0.5, k: 1.12 * holdsAt(bee, t), angle: bee.angle + Math.sin(t / 15 + bee.i * 1.7) * 0.1 })));
  const way = pointedAt(plan);
  return (
    <>
      <path d={closed(heartOf(left))} fill="#7B4A14" stroke={INK} strokeWidth="2.600" />
      {groups.map((places, g) => places.length > 0 && <Bees key={g} shapes={FROM_ABOVE} places={places} line={0.75} clear={0.3} wings={places.map((p) => stamp(FROM_ABOVE.wings, p)).join("")} />)}
      <path d={closed([...heartOf(left).slice(0, 13), [12, 90 * sizeOf(left)], [16, 40 * sizeOf(left)], [20, 0]])} fill={INK} opacity="0.2" />
      {DANCERS.filter(({ from, to }) => t >= from && t < to).map(({ x, y, k, from, to }) => {
        const u = t - from;
        const bee = danceAt(u);
        const ink = ramp(u, 2, run + back);
        const body: Place = { x: bee.x, y: bee.y, k: 1.25, angle: bee.angle + bee.wag * 0.28 * Math.sin(t * 0.85) };
        return (
          <g key={from} transform={`translate(${x} ${y}) rotate(${n1((way * 180) / Math.PI)}) scale(${k})`} opacity={(ease(u, 0, 14) * (1 - ease(t, to - 14, to))).toFixed(3)}>
            {/* the others make room for the dancer */}
            <ellipse rx="11.500" ry="13" fill="#7B4A14" /><ellipse rx="10" ry="11.500" fill="#94601F" />
            <path d={open(partOf(EIGHT, 0.02 + ink * 0.98))} fill="none" stroke="#FFD98A" strokeWidth="1.300" strokeDasharray="1.600 2.600" />
            <path d={`M0 ${DANCE.long / 2}V${-DANCE.long / 2 + 1}M-2.600 ${-DANCE.long / 2 + 3.4}L0 ${-DANCE.long / 2}L2.600 ${-DANCE.long / 2 + 3.4}`} fill="none" stroke="#FFC53D" strokeWidth="1.900" />
            <Bees shapes={FROM_ABOVE} places={[body]} line={0.8} wings={stamp(FROM_ABOVE.wings, body)} />
            {bee.wag > 0.05 && <path opacity={ease(bee.wag, 0.05, 0.8).toFixed(3)} d={[-1, 1].map((side) => `M${side * 6.5} ${n1(bee.y - 1)}q${side * 2} 2.500 0 5M${side * 9.5} ${n1(bee.y - 2)}q${side * 2.600} 3.500 0 7`).join("")} fill="none" stroke="#FFF0C4" strokeWidth="1.100" />}
          </g>
        );
      })}
    </>
  );
};
const DAISY = range(8).flatMap((i) => { const a = (i * Math.PI) / 4; return ellipseShape(Math.cos(a) * 3, Math.sin(a) * 3, 1.5, 1.4); });
/** The grass below the branch, with the two places the scouts do not like: an old boot and a nest box that is too small. */
const BeeLawn = React.memo<{ isShort: boolean; left: number; right: number; foot: number }>(function BeeLawn({ isShort, left, right, foot }) {
  const { lawn, boot, box: nest } = planOf(isShort);
  const top = (x: number) => lawn + 3 * Math.sin(x / 41) + 1.6 * Math.sin(x / 17 + 1);
  const blades = (count: number, down: number, seed: string) => range(count).map((i) => { const x = mix(left, right, (i + pick(i, seed)) / count); const y = top(x) + down; const h = mix(7, 14, pick(i, `${seed}h`)); const lean = (pick(i, `${seed}l`) - 0.4) * 7; return `M${n1(x - 1.8)} ${n1(y + 2)}Q${n1(x - 0.6)} ${n1(y - h * 0.6)} ${n1(x + lean)} ${n1(y - h)}Q${n1(x + 1.6)} ${n1(y - h * 0.4)} ${n1(x + 1.8)} ${n1(y + 2)}Z`; }).join("");
  const daisies = range(isShort ? 8 : 18).map((i): Place => { const x = mix(left + 10, right - 10, (i + 0.2 + 0.6 * pick(i, "daisy")) / (isShort ? 8 : 18)); return { x, y: top(x) - 6 - 9 * pick(i, "daisy-y"), k: 1 + 0.4 * pick(i, "daisy-k"), angle: i }; });
  return (
    <>
      <path d={blades(isShort ? 46 : 110, 1, "lawn-a")} fill="#6FAE52" stroke={INK} strokeWidth="1.300" />
      {/* the nest box on its pole */}
      <g transform={`translate(${nest[0]} ${nest[1]})`}>
        <path d={`M-3 22H3V${lawn - nest[1] + 8}H-3Z`} fill="#B98A62" stroke={INK} strokeWidth="1.800" /><path d={`M1 23V${lawn - nest[1] + 6}`} stroke="#7A5236" strokeWidth="1.500" />
        <path d="M-15 -14L0 -23L15 -14V24H-15Z" fill="#8FC3C9" stroke={INK} strokeWidth="2.200" /><path d="M9 -17L15 -13.500V24H9Z" fill="#5E979F" /><path d="M-13 -4H8M-13 6H8M-13 16H8" stroke="#5E979F" strokeWidth="1" />
        <path d="M-20 -12L0 -26L20 -12L16.500 -8.500L0 -20L-16.500 -8.500Z" fill="#D2593C" stroke={INK} strokeWidth="2" /><circle r="4.600" cy="2" cx="-1" fill={INK} /><path d="M-4.400 .4A4.600 4.600 0 0 1 2 -1" stroke="#fff" strokeWidth="1" fill="none" /><path d="M-1 11V15" stroke={INK} strokeWidth="3.600" /><path d="M-1 11V14.500" stroke="#B98A62" strokeWidth="1.600" />
      </g>
      {/* the old boot */}
      <g transform={`translate(${boot[0]} ${boot[1]})`}>
        <path d="M-14 -38L6 -40L5 -20C8 -13 22 -13 26 -6C27.500 -3 27 1 26 3H-13C-15 -10 -12 -22 -14 -38Z" fill="#A05A34" stroke={INK} strokeWidth="2.200" /><path d="M1 -39L6 -40L5 -20C8 -13 22 -13 26 -6L26 0C16 -8 2 -8 0 -18Z" fill="#7B4024" />
        <path d="M-14.500 3H26.500V7.500H11L9 5.500H1V7.500H-14Z" fill="#3A2A20" stroke={INK} strokeWidth="1.800" /><path d={`M-15 -38C-12 -43 4 -45 7 -40C4 -36 -11 -35 -15 -38Z`} fill="#3A2215" stroke={INK} strokeWidth="1.900" />
        <path d="M4 -33L-3 -31M5 -27L-3 -25M5 -21L-2 -18.500" stroke="#F2E3C2" strokeWidth="1.700" /><path d="M-3 -31C-12 -30 -12 -24 -7 -25M-10 -8L-4 -10" fill="none" stroke="#F2E3C2" strokeWidth="1.300" /><path d="M16 -12L20 -9.500L17 -7" fill="none" stroke={INK} strokeWidth="1.200" />
      </g>
      <path d={`${open(range(31).map((i): Dot => { const x = mix(left, right, i / 30); return [x, top(x)]; }))}V${foot + 8}H${left}Z`} fill="#8CC463" stroke={INK} strokeWidth="2.200" />
      <path d={`${open(range(31).map((i): Dot => { const x = mix(left, right, i / 30); return [x, top(x + 60) + 9]; }))}V${foot + 8}H${left}Z`} fill="#6FAE52" />
      <path d={daisies.map(({ x, y }) => `M${n1(x)} ${n1(y)}Q${n1(x + 1)} ${n1(y + 8)} ${n1(x - 0.5)} ${n1(top(x) + 5)}`).join("")} fill="none" stroke="#2F6A34" strokeWidth="1.500" /><path d={daisies.map((p) => stamp(DAISY, p)).join("")} fill="#fff" stroke={INK} strokeWidth="1.500" paintOrder="stroke" /><path d={daisies.map(({ x, y, k }) => oval(x, y, 1.9 * k)).join("")} fill="#FFC53D" stroke={INK} strokeWidth=".8" />
      <path d={blades(isShort ? 30 : 74, 10, "lawn-b")} fill="#4E9342" stroke={INK} strokeWidth="1.300" />
    </>
  );
});
/** A swarm hangs in an apple tree, its scouts find the house, dance for it, and everybody moves in. */
const BeeSwarm: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort } = page;
  const { left, right, foot } = edgesOf(page, zone, W);
  const plan = planOf(isShort);
  const come = minJerk(ramp(t, 0, 36));
  const turn = branchAt(t) - 2.6;
  const flyers = [...scoutsOf(page).flatMap((scout) => scoutAt(scout, t) ?? []), ...swarmAt(page, t), ...pickersAt(plan, t)].filter(({ layer }) => layer === "page");
  const [reach, high] = [plan.hang[0] - plan.root[0], plan.hang[1] - plan.root[1]];
  // blossoms that the branch shakes off when it swings up: they sink at 20 units a second and rock
  const petals = range(16).flatMap((i): Place[] => { const age = t - LET_GO.to + 14 - pick(i, "fall-at") * 26; const y = plan.root[1] + 6 + age * 0.95 * mix(0.8, 1.2, pick(i, "fall-v")); return age < 0 || y > plan.lawn + 6 ? [] : [{ x: mix(plan.root[0] + 30, plan.tip[0], pick(i, "fall-x")) + Math.sin(age / 12 + i) * 7, y, k: 1.2 * ease(age, 0, 14) * ease(plan.lawn + 6 - y, 0, 14), angle: Math.sin(age / 12 + i) * 1.2, squeeze: 0.4 + 0.5 * Math.cos(age / 15 + i) ** 2 }]; });
  return (
    <Full opacity={seen}>
      <g transform={page.to}>
        <g transform={`translate(0 ${n1((1 - come) * 60)})`}><BeeLawn isShort={isShort} left={left - 6} right={right + 6} foot={foot} /></g>
        <BeeTrailsOf page={page} layer="page" t={t} />
        <g transform={`translate(${n1(plan.root[0] - (1 - come) * 260)} ${plan.root[1]}) rotate(${turn.toFixed(2)})`}>
          <g transform={`translate(${reach} ${high + 2}) rotate(${(swayAt(t) - turn).toFixed(2)})`}><Swarm t={t} plan={plan} /></g>
          <AppleBranch long={plan.tip[0] - plan.root[0]} />
        </g>
        {petals.length > 0 && <path d={petals.map((p) => stamp(ellipseShape(0, 0, 2.6, 2), p)).join("")} fill="#FFD3DE" stroke={INK} strokeWidth=".9" />}
        <FlyingBees flyers={flyers} t={t} />
      </g>
    </Full>
  );
};
/** The house of the swarm: scouts look at it, the cloud flies round it and goes in through the round window. */
export const BeeTrails: React.FC<ObjectFx> = ({ size, room, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOfObject(size, room, W, H);
  const flyers = [...scoutsOf(page).flatMap((scout) => scoutAt(scout, t) ?? []), ...swarmAt(page, t), ...settlersAt(page, t)];
  const on = (layer: Flyer["layer"]) => flyers.filter((flyer) => flyer.layer === layer);
  const [x, y] = [page.x(HOLE[0]), page.y(HOLE[1])];
  const lived = ease(t, 262, 330);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind><g transform={page.to}><BeeTrailsOf page={page} layer="back" t={t} /><FlyingBees flyers={on("back")} t={t} /></g></OnObject>
      <OnObject size={size} opacity={seen}>
        <g transform={page.to}>
          <BeeTrailsOf page={page} layer="front" t={t} />
          {/* the window hums and glows once somebody lives there */}
          {lived > 0 && range(3).map((i) => { const a = (t / 78 + i / 3) % 1; return <path key={i} d={oval(x, y, (13 + a * 17) * page.k)} fill="none" stroke="#FFC53D" strokeWidth="2" opacity={(0.85 * lived * hump(a, 1)).toFixed(3)} />; })}
          <FlyingBees flyers={on("front")} t={t} />
        </g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Butterflies */
type Mark = readonly [d: string, fill: string, stroke?: number];
const FORE_TAIL = "M9 2C16 13 30 34 39 51C40.500 56 36 58.500 31.500 56C24 50 13 46 4 44C2 30 0 14 1 3Z";
const HIND_TAIL = "M3 3C2.500 18 2 30 -2 38C-8 42.500 -14 41.500 -18 38C-22 36.500 -25 36.500 -28 38C-35 42.500 -43 44 -44.500 40.500C-44 36.500 -35 33.500 -30.500 29C-31.500 22 -32 14 -28 7C-20 2 -8 2 3 3Z";
const FORE = "M8 2C18 12 30 29 33.500 41C35 47 29 49 23 45.500C16 42 9 40.500 3 37C1 24 0 12 1 3Z";
const HIND = "M3 3C3 16 2 27 -3 34C-12 41 -24 37 -29.500 28C-33 18 -28 7 -20 3C-12 1 -4 1 3 3Z";
const dots = (list: readonly (readonly [number, number, number, number?])[]) => list.map(([x, y, rx, ry]) => oval(x, y, rx, ry ?? rx)).join("");
const VEINS = "M6 4L30 43M4 6L23 45M3 8L14 41M0 6L0 33M-3 5L-10 37M-6 5L-20 34M-9 5L-28 26";
/** The kinds: swallowtail, peacock, brimstone, common blue, red admiral. `upper` and `under` = marks from the lowest to the highest. */
const KINDS: { body: string; upper: Mark[]; under: Mark[] }[] = [
  {
    body: "#2B2A33",
    upper: [
      [HIND_TAIL + FORE_TAIL, "#FBDD55", 2.2], ["M9 2C16 13 30 34 39 51C40.500 56 36 58.500 31.500 56C24 50 13 46 4 44L3.400 34.500C12 36.500 23 40 32 45C29 36 17 21 6.500 9L1 3Z", "#23222B"], ["M9 3C12 9 15 13 19 18C12 19.500 5 18 1.600 15.500L1 3ZM21 24L25 23L30 34L25 36ZM14 25L17 24L20 32L16 33Z", "#23222B"],
      ["M2.200 28C1.500 32 0 35.500 -2 38C-8 42.500 -14 41.500 -18 38C-22 36.500 -25 36.500 -28 38C-35 42.500 -43 44 -44.500 40.500C-44 36.500 -35 33.500 -30.500 29C-31.500 23 -32 17 -30 11C-26 16 -25 22 -22 25.500C-15 30.500 -5 30.500 2.200 28Z", "#23222B"],
      [dots([[35, 52, 1.9], [28.500, 49.500, 1.9], [22, 46.200, 1.8], [15.500, 43.400, 1.8], [8.500, 41.200, 1.8], [-3, 34.500, 1.9], [-10, 37.500, 2, 1.7], [-17, 35, 1.9], [-23, 33.500, 1.7]]), "#FBDD55"], [dots([[-3.500, 30.800, 2.300, 1.7], [-10.500, 32.600, 2.500, 1.8], [-17.500, 30.600, 2.300, 1.8], [-22.500, 27.800, 1.900, 1.7]]), "#5C9CF5"],
      [oval(-27, 23.5, 3.4, 3.8), "#E03A2C", 1.1], ["M6 5L21 40M5 7L13 37M2 7L3 26M-2 5L-6 28M-6 5L-14 28M-10 5L-22 23", "none", 0.9],
    ],
    under: [[HIND_TAIL + FORE_TAIL, "#F6E48C", 2.2], ["M39 51C40.500 56 36 58.500 31.500 56C24 50 13 46 4 44L3.600 39.500C14 41.500 25 45 33 50ZM-2 38C-8 42.500 -14 41.500 -18 38C-22 36.500 -25 36.500 -28 38C-26 34 -22 33 -18 34C-13 37 -7 37 -1 34.500Z", "#4A4552"], [dots([[-4, 30, 2.400, 1.8], [-11, 31.500, 2.500, 1.8], [-18, 29.500, 2.300, 1.8]]), "#6E9BD8"], [oval(-26, 24, 3, 3.4), "#E0673C", 1], ["M7 4L30 46M5 6L22 46M3 7L12 43M0 6L1 38M-3 5L-9 37M-6 5L-18 33M-9 5L-27 22M12 15L17 13M18 25L24 23", "none", 1.1]],
  },
  {
    body: "#5A2A1C",
    upper: [[HIND + FORE, "#C8452C", 2.4], ["M33.500 41C35 47 29 49 23 45.500C16 42 9 40.500 3 37L2.800 33C12 36 22 39 30 43ZM-3 34C-12 41 -24 37 -29.500 28C-31.500 22 -31 15 -28 10C-26 18 -25 25 -19 30C-13 33.500 -7 32.500 -2 30ZM15 11L20 17L15 21L12 15Z", "#4A2620"], [dots([[24, 34.500, 5.600, 6.400], [-15.500, 25, 6.600, 5.800]]), "#F7D560", 1.2], [dots([[25, 36, 3.600, 4.300], [-15.500, 25, 4.600, 4]]), "#3F6FD8", 0.8], [dots([[26, 37, 1.200], [-14, 24, 1.500], [-17.500, 26.500, 1.1]]), "#EAF2FF"]],
    under: [[HIND + FORE, "#4B3430", 2.4], [`${VEINS}M4 24Q14 26 25 36M-2 24Q-14 26 -26 20`, "none", 1.1]],
  },
  {
    body: "#6C6A4A",
    upper: [["M8 2C18 12 28 27 36 42.500C28 44 16 41 3 38C1 24 0 12 1 3ZM3 3C3 16 2 27 -3 35C-12 38 -21 38 -31 32.500C-32 20 -28 7 -20 3C-12 1 -4 1 3 3Z", "#FCE24F", 2.4], ["M3 3C3 16 2 27 -3 35C-12 38 -21 38 -31 32.500C-27 28 -16 22 -8 12Z", "#F0C52C"], [dots([[18, 26, 1.900], [-13, 22, 2.200]]), "#F0822C", 0.6], [VEINS, "none", 0.7]],
    under: [["M8 2C18 12 28 27 36 42.500C28 44 16 41 3 38C1 24 0 12 1 3ZM3 3C3 16 2 27 -3 35C-12 38 -21 38 -31 32.500C-32 20 -28 7 -20 3C-12 1 -4 1 3 3Z", "#DDE28A", 2.4], [VEINS, "none", 1]],
  },
  {
    body: "#3C4A78",
    upper: [[HIND + FORE, "#FFFFFF", 2.4], ["M7 3C16 13 27 28 30 39C28 43.500 14 39 4 34.500L2 5ZM2 5C2 16 1 25 -3.500 31C-12 36 -22 33 -26.500 26C-29 18 -25 8 -19 5Z", "#4E86F0", 1.8], ["M2 5C2 16 1 25 -3.500 31C-12 36 -19 34 -23 30C-14 28 -6 18 -2 5Z", "#3568D4"], [VEINS, "none", 0.7]],
    under: [[HIND + FORE, "#DCD2C2", 2.4], [dots([[24, 38, 2], [16, 34, 2], [9, 31, 2], [-6, 27, 2], [-14, 28, 2], [-21, 23, 2], [-11, 17, 1.800], [12, 21, 1.800]]), "#3A3540", 0.8], [dots([[-12, 33, 1.800], [-19, 31, 1.800], [-5, 32, 1.800]]), "#F0822C"]],
  },
  {
    body: "#2B2428",
    upper: [[HIND + FORE, "#33262A", 2.4], ["M13 8L19 14C18 22 12 31 3.600 36.500L3.400 30C9 26 13 18 13 8ZM-3 34C-12 41 -24 37 -29.500 28L-26.500 23C-21 31 -11 33.500 -1.500 29Z", "#E5482E"], [dots([[24, 30, 3.400, 2.400], [29, 38, 1.900], [25, 41, 1.700], [20, 40, 1.500]]), "#FFFFFF"], [dots([[-8, 33.500, 1.200], [-15, 34, 1.200], [-21, 31, 1.200]]), "#23222B"]],
    under: [[HIND + FORE, "#6B5A52", 2.4], ["M13 8L19 14C18 22 12 31 3.600 36.500L3.400 30C9 26 13 18 13 8Z", "#E58A6E"], [VEINS, "none", 1]],
  },
];
/** One wing, drawn once; turning and closing it only changes the group round it. */
const WingArt = React.memo<{ species: number; isUpper: boolean }>(function WingArt({ species, isUpper }) {
  return <>{KINDS[species][isUpper ? "upper" : "under"].map(([d, fill, stroke], i) => <path key={i} d={d} fill={fill} stroke={stroke ? INK : "none"} strokeWidth={stroke} paintOrder={fill === "none" ? undefined : "stroke"} strokeOpacity={fill === "none" ? 0.7 : 1} />)}</>;
});
/** A butterfly 60 long before it is scaled: far wing, body, near wing. */
const Butterfly: React.FC<{ moth: Moth }> = ({ moth }) => {
  const { x, y, k, angle, grown, species, flip, rest } = moth;
  const { far, near } = wingsOf(moth);
  // wet wings are short and creased; a wing seen from its edge is still a thin line
  const wing = ({ wide, isUpper }: { wide: number; isUpper: boolean }) => (
    <g transform={`matrix(${grown.toFixed(3)} ${((1 - grown) * 0.3 * Math.sign(wide)).toFixed(3)} ${((1 - Math.abs(wide)) * 0.16).toFixed(3)} ${((wide < 0 ? -1 : 1) * Math.max(0.07, Math.abs(wide)) * grown).toFixed(3)} 0 0)`}><WingArt species={species} isUpper={isUpper} /></g>
  );
  const body = (
    <g transform={`scale(1 ${flip.toFixed(3)})`}>
      {/* the legs: folded back in the air, on the ground when it sits */}
      {[["M8 -1Q4 7 -8 8M4 -1Q-2 6 -13 6", 1 - rest] as const, ["M9 0L13 8L11 13M5 1L5 9L1 13M0 1L-5 8L-9 11", rest] as const].map(([d, shown]) => shown > 0 && <path key={d} d={d} fill="none" stroke={INK} strokeWidth="1.500" opacity={shown.toFixed(3)} />)}
      <path d="M17 -1.500C24 -3 30 -8 34 -14M17 .5C25 0 32 -3 38 -8" fill="none" stroke={INK} strokeWidth="1.300" /><path d={`${oval(34.4, -14.6, 1.7)}${oval(38.4, -8.6, 1.7)}`} fill={INK} />
      <path d="M12 -4C16 -5 20 -3 20 0C20 3 16 4.500 12 4C6 6 -2 5 -8 3.500C-16 4 -24 2.500 -27 0C-24 -3 -16 -4 -8 -3.500C-2 -5.500 6 -6 12 -4Z" fill={KINDS[species].body} stroke={INK} strokeWidth="1.900" />
      <path d="M10 -2.600C4 -3.800 -2 -3.600 -7 -2.200M-11 -2L-11 2.600M-15 -2L-15 2.600M-19 -1.800L-19 2" stroke="#E9C77A" strokeWidth="1.200" fill="none" /><path d={oval(16.500, -1, 1.700, 2)} fill={INK} /><path d={oval(17, -1.700, 0.7)} fill="#fff" />
    </g>
  );
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(angle)}) scale(${k.toFixed(3)})`}>
      {wing(far)}
      {near.isUpper ? <>{wing(near)}{body}</> : <>{body}{wing(near)}</>}
    </g>
  );
};
const LARVA = { green: "#9BCB52", light: "#CBE68A", shade: "#6FA03A", dot: "#F59A2C" };
/** The green caterpillar with its black bands; the part of it that has slipped out of the skin is no longer drawn. */
const Caterpillar: React.FC<{ segments: Segment[]; look: number; from?: number }> = ({ segments, look, from = 0 }) => {
  // where the skin has just come to, the segment draws in instead of vanishing
  const left = segments.filter(({ i }) => i > from - 1).map((q) => ({ ...q, r: q.r * Math.min(1, q.i + 1 - from) }));
  if (!left.length) return null;
  const head = Math.max(0, 1 - from);
  const at = (q: Segment): Dot => [q.s, -q.up - q.r];
  const bodies = (grow: number) => [...left].reverse().map((q) => oval(at(q)[0], at(q)[1], q.r * 0.86 + grow, q.r + grow)).join("");
  return (
    <>
      {/* three pairs of pointed legs in front, soft ones with suckers behind */}
      <path d={left.filter(({ i }) => i > 0 && i < 4 && i >= from).map((q) => `M${n1(q.s)} ${n1(-q.up - 3)}L${n1(q.s + 1.5)} ${n1(-q.up)}L${n1(q.s + 3)} ${n1(-q.up * 0.9 + 0.8)}`).join("")} fill="none" stroke={INK} strokeWidth="1.900" />
      <path d={left.filter(({ i }) => i >= from && [5, 6, 7, 8, 11].includes(i)).map((q) => `M${n1(q.s - 2.4)} ${n1(-q.up - 4)}L${n1(q.s - 2)} ${n1(-q.up + 0.6)}H${n1(q.s + 2)}L${n1(q.s + 2.4)} ${n1(-q.up - 4)}Z`).join("")} fill={LARVA.shade} stroke={INK} strokeWidth="1.500" />
      <path d={bodies(1.1)} fill={INK} /><path d={bodies(-0.3)} fill={LARVA.green} />
      <path d={left.map((q) => { const [x, y] = at(q); return `M${n1(x - q.r * 0.6)} ${n1(y + q.r * 0.45)}Q${n1(x)} ${n1(y + q.r * 0.9)} ${n1(x + q.r * 0.6)} ${n1(y + q.r * 0.45)}`; }).join("")} fill="none" stroke={LARVA.shade} strokeWidth="2.200" />
      <path d={left.filter(({ i }) => i > 0).map((q) => { const [x, y] = at(q); return `M${n1(x + 0.6)} ${n1(y - q.r * 0.92)}Q${n1(x + 2.200)} ${n1(y)} ${n1(x + 0.6)} ${n1(y + q.r * 0.72)}`; }).join("")} fill="none" stroke={INK} strokeWidth="2.700" />
      <path d={left.filter(({ i }) => i > 0).map((q) => { const [x, y] = at(q); return dots([[x + 1.1, y - q.r * 0.6, 1.15], [x + 1.700, y - q.r * 0.08, 1.15], [x + 1.300, y + q.r * 0.42, 1.1]]); }).join("")} fill={LARVA.dot} />
      <path d={left.map((q) => { const [x, y] = at(q); return `M${n1(x - q.r * 0.42)} ${n1(y - q.r * 0.66)}q1 -1 2 -1.200`; }).join("")} fill="none" stroke={LARVA.light} strokeWidth="1.300" />
      {head > 0 && <g transform={`translate(${n1(segments[0].s + 1)} ${n1(-segments[0].up - 6.4)}) rotate(${n1(look)} -4 0) scale(${head.toFixed(3)})`}><path d={oval(1.5, 0.3, 5, 5.7)} fill={LARVA.green} stroke={INK} strokeWidth="1.700" /><path d="M1 -5.200V-1M4 -4V-1M1.500 2.500Q4 4.500 5.800 3" fill="none" stroke={INK} strokeWidth="1.500" /><path d={dots([[4, 0.8, 1.3], [1.4, 1, 0.8]])} fill={INK} /><path d={oval(4.400, 0.4, 0.45)} fill="#fff" /></g>}
    </>
  );
};
const SHELL = "M0 0C3 -5 9 -9.500 17 -11.500C23 -13 27 -16.500 31 -16.500C35 -16 38 -12.500 41 -11.800L48 -14.500L45.500 -8L49 -3L42 -.5C33 4.500 17 6 7 3Z";
/** The chrysalis on its silk belt: `shown` = it comes out of the skin, `ripe` = the wings show through, `isOpen` = empty. */
const Chrysalis: React.FC<{ t: number }> = ({ t }) => {
  if (t < TIMES.skin) return null;
  const bare = ramp(t, TIMES.skin, TIMES.bare);
  const ripe = ramp(t, TIMES.ripe, TIMES.opens - 4);
  const crack = minJerk(ramp(t, TIMES.opens - 4, TIMES.opens + 20));
  const empty = ease(t, TIMES.opens + 2, TIMES.opens + 22);
  return (
    <g transform={`translate(${SPOT.tail} -3) rotate(${n1(-13 + trembleAt(t))}) scale(${n1(1.05)} ${(1.05 * mix(0.8, 1, bare)).toFixed(3)})`} opacity={ease(t, TIMES.skin, TIMES.skin + 14).toFixed(3)}>
      <path d="M-4 3L2 -1.500" stroke={INK} strokeWidth="4" /><path d="M-4 3L2 -1.500" stroke="#F4F1E4" strokeWidth="1.800" />
      <path d={SHELL} fill={interpolateColors(empty, [0, 1], ["#A9CC62", "#D9CFA4"])} stroke={INK} strokeWidth="2.200" />
      <path d="M2 1C9 5 33 3.500 42 -1.500C40 -6 24 -1 14 -2C8 -2.500 4 -2 2 1Z" fill={interpolateColors(empty, [0, 1], ["#7FA844", "#B5A777"])} />
      {ripe > 0 && empty < 1 && (
        <g opacity={(ripe * 0.92 * (1 - empty)).toFixed(3)}>
          <path d="M17 -9.500C24 -11 29 -13.500 33 -13C37 -8 38 -4 34 -1.500C27 1 20 1.500 15 -1Z" fill="#F6CF45" /><path d="M21 -10L24 .5M27 -12L29 0M32 -13L33.500 -1.500" stroke={INK} strokeWidth="2.200" /><path d="M16 -1C22 2 30 1 35 -2" stroke={INK} strokeWidth="2.600" fill="none" /><path d={dots([[20, -0.6, 0.9], [25, 0, 0.9], [30, -0.8, 0.9]])} fill="#5C9CF5" />
        </g>
      )}
      <path d="M7 -7.500C8.500 -4 8.500 0 7.500 3M11.500 -9.500C13 -5 13 0 12 4.300M16 -11C17.500 -6 17.500 0 16.500 4.600" fill="none" stroke={INK} strokeWidth="1.100" opacity="0.65" />
      <path d="M19 -11C25 -8 36 -8 42 -10" fill="none" stroke={INK} strokeWidth="1" opacity="0.5" /><path d="M10 -8.200C16 -11 24 -12.500 30 -14.800" fill="none" stroke="#F3F7C8" strokeWidth="1.900" opacity="0.9" />
      {crack > 0 && <g opacity={ease(crack, 0, 0.16).toFixed(3)}><path d="M31 -16.500C35 -16 38 -12.500 41 -11.800L46 -13.800L45 -8L47.500 -3.500L42 -.5L36 -5Z" fill="#4A3B22" stroke={INK} strokeWidth="1.800" /><g transform={`translate(31 -16) rotate(${n1(-105 * crack)}) translate(-31 16)`}><path d="M31 -16.500C35 -16 38 -12.500 41 -11.800L48 -14.500L45.500 -8L38 -7Z" fill="#E4DBB2" stroke={INK} strokeWidth="1.800" /></g></g>}
      {/* the belt of silk */}
      <path d={`M13 11C17 4 22 -6 ${n1(25)} -14.500`} fill="none" stroke={INK} strokeWidth="2.600" /><path d="M13 11C17 4 22 -6 25 -14.500" fill="none" stroke="#fff" strokeWidth="1.200" />
    </g>
  );
};
const FENNEL = { stem: "#79A84E", light: "#B9D888", dark: "#4C7A35", bloom: "#F7CE3E", bloomDark: "#D99A1E" };
/** A feathery leaf: a rib that bends down, with threads on both sides that get shorter towards its end. */
const frond = (x: number, y: number, angle: number, long: number) => {
  const at = (q: number): Dot => [x + Math.cos(angle) * long * q, y + Math.sin(angle) * long * q + long * 0.28 * q * q];
  const threads = range(6).flatMap((i) => { const q = 0.22 + i * 0.135; const [px, py] = at(q); const far = long * (0.36 - 0.24 * q); return [-1, 1].map((side) => { const a = angle + 0.45 * q + side * 0.75; return `M${n1(px)} ${n1(py)}l${n1(Math.cos(a) * far)} ${n1(Math.sin(a) * far)}`; }); });
  return soft(range(5).map((i) => at(i / 4))) + threads.join("");
};
/** A flower head of fennel: rays from one point, each with a small tuft; drawn once. */
const Umbel = React.memo<{ wide: number; seed: number }>(function Umbel({ wide, seed }) {
  const rays = range(11).map((i) => { const q = i / 5 - 1; return [q * wide, -wide * (0.98 - 0.42 * q * q) + pick(i + seed * 20, "umbel") * 4] as const; });
  const tufts = rays.flatMap(([x, y], i) => range(6).map((j) => { const a = j * 1.047 + i; const far = wide * 0.075; return [x + Math.cos(a) * far * 1.2, y + Math.sin(a) * far * 0.8] as const; }));
  return (
    <>
      <path d={rays.map(([x, y]) => `M0 0Q${n1(x * 0.35)} ${n1(y * 0.55)} ${n1(x)} ${n1(y)}`).join("")} fill="none" stroke={INK} strokeWidth="3.400" /><path d={rays.map(([x, y]) => `M0 0Q${n1(x * 0.35)} ${n1(y * 0.55)} ${n1(x)} ${n1(y)}`).join("")} fill="none" stroke={FENNEL.stem} strokeWidth="1.700" />
      <path d={tufts.map(([x, y]) => oval(x, y, wide * 0.075)).join("")} fill={FENNEL.bloom} stroke={INK} strokeWidth="2.200" paintOrder="stroke" />
      <path d={rays.map(([x, y]) => oval(x, y + wide * 0.03, wide * 0.09, wide * 0.05)).join("")} fill={FENNEL.bloomDark} /><path d={tufts.filter((_, i) => i % 2 === 0).map(([x, y]) => oval(x - 0.6, y - 0.8, wide * 0.024)).join("")} fill="#FFF3B4" />
    </>
  );
});
/** A plant that grows from below and rocks softly: stalk, feathery leaves, flower head. */
const Fennel: React.FC<{ x: number; foot: number; high: number; wide: number; lean: number; seed: number; t: number; at: number }> = ({ x, foot, high, wide, lean, seed, t, at }) => {
  const grown = 1 - (1 - ramp(t, at, at + 34)) ** 3;
  if (grown <= 0) return null;
  const sway = Math.sin(t / 26 + seed * 2) * 2.2;
  const [tx, ty] = [lean * high + sway * 2, -high];
  const stalk = `M0 0Q${n1(lean * high * 0.2)} ${n1(ty * 0.55)} ${n1(tx)} ${n1(ty)}`;
  const fronds = [0.26, 0.46, 0.66].map((q, i) => { const side = (i + seed) % 2 ? 1 : -1; return frond(mix(0, tx, q * q), ty * q, side > 0 ? -0.62 : Math.PI + 0.62, 30 - i * 5); }).join("");
  return (
    <g transform={`translate(${x} ${n1(foot + (1 - grown) * high * 1.3)})`}>
      <path d={fronds} fill="none" stroke={INK} strokeWidth="2.600" /><path d={stalk} fill="none" stroke={INK} strokeWidth="4.400" /><path d={fronds} fill="none" stroke={FENNEL.dark} strokeWidth="1.500" /><path d={stalk} fill="none" stroke={FENNEL.stem} strokeWidth="2.800" />
      <g transform={`translate(${n1(tx)} ${n1(ty)}) rotate(${n1((Math.atan(lean) * 180) / Math.PI + sway)})`}><Umbel wide={wide} seed={seed} /></g>
    </g>
  );
};
/** The stem the story happens on: ribs, a knot with feathery leaves, one leaf that has been eaten from. */
const StoryStem = React.memo<{ long: number }>(function StoryStem({ long }) {
  const wide = (s: number) => mix(7.5, 3.6, s / long);
  const rim = (side: 1 | -1) => range(16).map((i): Dot => { const s = -14 + ((long + 14) * i) / 15; return [s, 4 + side * wide(s) * 0.5 + Math.sin(s / 38) * 1.2]; });
  const tuft = (s: number, up: 1 | -1, k: number) => [0.5, 1.15].map((a, i) => frond(s, 4, -up * a, k * (30 - i * 7))).join("");
  const leaves = tuft(18, -1, 1.2) + tuft(78, -1, 1.1) + tuft(150, -1, 0.7) + tuft(212, 1, 0.9);
  return (
    <>
      <path d={leaves} fill="none" stroke={INK} strokeWidth="2.700" /><path d={leaves} fill="none" stroke={FENNEL.dark} strokeWidth="1.400" />
      <path d={closed([...rim(-1), ...rim(1).reverse()])} fill={FENNEL.stem} stroke={INK} strokeWidth="2.400" />
      <path d={open(rim(1).map(([x, y]): Dot => [x, y - 1.500]))} fill="none" stroke={FENNEL.dark} strokeWidth="1.700" /><path d={open(rim(-1).map(([x, y]): Dot => [x, y + 1.600]))} fill="none" stroke={FENNEL.light} strokeWidth="1.300" />
      <path d={[18, 78, 150, 212].map((s) => `M${s - 2} ${n1(4 - wide(s) * 0.75)}Q${s + 2.500} 4 ${s - 2} ${n1(4 + wide(s) * 0.75)}`).join("")} fill="none" stroke={INK} strokeWidth="2.200" />
      <g transform={`translate(${long} 4) rotate(62)`}><Umbel wide={26} seed={9} /></g>
      {/* dew: a drop hangs where water collects */}
      <path d="M62 8.500C64 11 65.500 13 65.500 15A3.500 3.500 0 0 1 58.500 15C58.500 13 60 11 62 8.500ZM170 6.500C171.500 8.500 172.600 10 172.600 11.600A2.600 2.600 0 0 1 167.400 11.600C167.400 10 168.500 8.500 170 6.500Z" fill="#CFEFFB" stroke={INK} strokeWidth="1.400" /><path d={dots([[60.800, 14, 0.9], [169.200, 11, 0.7]])} fill="#fff" />
    </>
  );
});
/** The whole life of a butterfly on one stem below the words. */
const ButterflyLife: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort } = page;
  const { foot } = edgesOf(page, zone, W);
  const stem = stemOf(isShort);
  const come = minJerk(ramp(t, 0, 38));
  const hero = t < heroNear(isShort) ? heroAt(page, t) : null;
  const first = caterpillarAt(t, 0, TIMES.stops, SPOT.tail + 38);
  const next = caterpillarAt(t, 236, 318, 62);
  const plants = isShort
    ? [[250, 128, 34, -0.12, 1, 6], [-58, 66, 24, 0.1, 2, 14], [206, 64, 23, 0.14, 3, 20], [38, 56, 21, -0.1, 4, 26], [140, 42, 18, 0.12, 5, 30]]
    : [[-296, 74, 28, 0.08, 1, 6], [-196, 58, 23, -0.1, 2, 12], [-86, 50, 20, 0.12, 3, 18], [22, 44, 18, -0.08, 4, 22], [150, 48, 19, 0.1, 5, 16], [262, 54, 21, -0.1, 6, 20], [368, 62, 24, 0.1, 7, 12], [506, 268, 40, -0.12, 8, 6], [440, 74, 27, -0.1, 9, 10]];
  return (
    <Full opacity={seen}>
      <g transform={page.to}>
        {skyAt(isShort, t).map(({ i, isSun, x, y, turn, seen: shown }) => (
          <g key={i} transform={`translate(${n1(x)} ${n1(y)})`} opacity={shown.toFixed(3)}>{isSun
            ? <><path transform={`rotate(${n1(turn)})`} d={range(10).map((q) => { const a = q * 0.6283; return `M${n1(Math.cos(a) * 16)} ${n1(Math.sin(a) * 16)}L${n1(Math.cos(a) * 21)} ${n1(Math.sin(a) * 21)}`; }).join("")} stroke="#F0A21E" strokeWidth="3" /><circle r="11.500" fill="#FFC53D" stroke={INK} strokeWidth="2.200" /><path d="M-7 -3A7.500 7.500 0 0 1 -1 -7.500" fill="none" stroke="#FFF0C4" strokeWidth="2.200" /></>
            : <><path d="M4 -12A12.500 12.500 0 1 0 10 8A10.500 10.500 0 0 1 4 -12Z" fill="#C9D6F2" stroke={INK} strokeWidth="2.200" /><path d={dots([[-5, -1, 1.7], [-2, 6, 1.2], [-3, -6.500, 1]])} fill="#93A6CF" /></>}</g>
        ))}
        {plants.map(([x, high, wide, lean, seed, at]) => <Fennel key={seed} x={x} foot={foot + 4} high={high} wide={wide} lean={lean} seed={seed} t={t} at={at} />)}
        <g transform={`translate(${n1(stem.at[0] - (1 - come) * 330)} ${n1(stem.at[1] + (1 - come) * 90)}) rotate(${stem.turn}) scale(${stem.scale})`}>
          <StoryStem long={stem.long} />
          <Chrysalis t={t} />
          {t < TIMES.bare && <Caterpillar {...first} from={strippedAt(t)} />}
          {t > TIMES.bare - 14 && <path opacity={ease(t, TIMES.bare - 14, TIMES.bare + 2).toFixed(3)} d={`M${SPOT.tail - 9} 0q-3 -5 1 -6q4 -3 6 1q3 3 0 5Z`} fill="#4A4552" stroke={INK} strokeWidth="1.500" />}
          {t > 236 && <g opacity={ease(t, 236, 254).toFixed(3)}><Caterpillar {...next} /></g>}
        </g>
        {hero && <Butterfly moth={hero} />}
        {visitorsAt(isShort, t).map((moth) => <Butterfly key={moth.key} moth={moth} />)}
      </g>
    </Full>
  );
};
/** Butterflies come to the object and sit down on it in the sun, the new one on top. */
export const Butterflies: React.FC<ObjectFx> = ({ size, room, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOfObject(size, room, W, H);
  const hero = t >= heroNear(page.isShort) ? heroAt(page, t) : null;
  const moths = [...guestsAt(page, t), ...(hero ? [hero] : [])];
  const sitting = moths.filter(({ rest }) => rest > 0);
  return (
    <OnObject size={size} opacity={seen}>
      <g transform={page.to}>
        {sitting.map(({ key, x, y, k, lift, rest }) => <path key={key} d={oval(x + 3, y + 5, 34 * k * Math.max(0.25, Math.cos((lift * Math.PI) / 180)), 20 * k)} fill={INK} opacity={(0.2 * rest).toFixed(3)} />)}
        {moths.map((moth) => <Butterfly key={moth.key} moth={moth} />)}
      </g>
    </OnObject>
  );
};

/* ------------------------------------------------------------------ Fireflies */
const NIGHT = { far: "#8EA4CF", mid: "#5B78AE", near: "#2E4C7C", deep: "#1B3158", front: "#101F3D", leaf: ["#4C6EA3", "#2F5085", "#1D3765"], vein: "#7FA3D6", glow: "#E4FF5C", warm: "#FFE66B" };
const GLOWFLY = {
  body: shapeOf("M4 -.8C2 -2.400 -2 -2.300 -4.600 -.6C-5 .6 -4 1.500 -2.600 1.600L2.600 1.500C4 1.200 4.600 .2 4 -.8Z"),
  neck: ellipseShape(3.3, -0.1, 1.5, 1.4),
  wings: shapeOf("M1.600 -1.600C1 -5 -1 -7.200 -2.800 -7C-3.600 -5 -1.400 -2.400 1.600 -1.600ZM1.600 -1.600C-.8 -3.600 -4 -4.600 -4.900 -3.600C-4 -2 -1.200 -1.400 1.600 -1.600Z"),
};
/** Fireflies: halo and streak of light first, the insect on top, its lamp at the tail. */
const GlowFlies: React.FC<{ id: string; flies: Fly[]; t: number }> = ({ id, flies, t }) => {
  if (!flies.length) return null;
  const places = flies.map(({ x, y, k, way, rest }): Place => ({ x, y, k: 1.05 * k, angle: mix(-0.35, -0.9, rest), way }));
  const lampOf = (p: Place): Dot => { const [c, s] = [Math.cos(p.angle ?? 0) * p.k, Math.sin(p.angle ?? 0) * p.k]; return [p.x - (p.way ?? 1) * (3.6 * c + 0.5 * s), p.y - 3.6 * s + 0.5 * c]; };
  const lamps = places.map(lampOf);
  return (
    <>
      {flies.map(({ i, light, k }, n) => <circle key={i} cx={n1(lamps[n][0])} cy={n1(lamps[n][1])} r={n1((9 + 19 * light) * k)} fill={`url(#${id}h)`} opacity={(0.3 + 0.7 * light).toFixed(2)} />)}
      <path d={places.map((p) => stamp(GLOWFLY.body, p)).join("")} fill="#2B2536" stroke={INK} strokeWidth="1.100" /><path d={places.map((p) => stamp(GLOWFLY.neck, p)).join("")} fill="#E8745A" stroke={INK} strokeWidth=".7" />
      <path d={places.map((p, n) => (flies[n].rest < 1 ? stamp(GLOWFLY.wings, { ...p, squeeze: (0.68 + 0.32 * Math.sin(t * 0.8 + flies[n].i * 2.4)) * (1 - flies[n].rest) }) : "")).join("")} fill="#DCE8FF" fillOpacity="0.75" stroke="#7E92B8" strokeWidth=".5" />
      <path d={lamps.map(([x, y], n) => oval(x, y, (1.7 + 1.5 * flies[n].light) * flies[n].k)).join("")} fill={NIGHT.glow} stroke="#6E8A1E" strokeWidth=".6" /><path d={lamps.map(([x, y], n) => (flies[n].light > 0.2 ? oval(x, y, 1.4 * ease(flies[n].light, 0.2, 0.9) * flies[n].k) : "")).join("")} fill="#fff" />
    </>
  );
};
const GlowPaint: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    <radialGradient id={`${id}h`}><stop offset="0" stopColor="#F6FF9E" stopOpacity="0.98" /><stop offset="0.22" stopColor={NIGHT.glow} stopOpacity="0.8" /><stop offset="0.55" stopColor="#B9DE3A" stopOpacity="0.32" /><stop offset="1" stopColor="#9CC82E" stopOpacity="0" /></radialGradient>
    <radialGradient id={`${id}w`}><stop offset="0" stopColor="#FFF7B0" stopOpacity="0.95" /><stop offset="0.45" stopColor={NIGHT.warm} stopOpacity="0.55" /><stop offset="1" stopColor="#E8C93A" stopOpacity="0" /></radialGradient>
    <radialGradient id={`${id}s`}><stop offset="0.55" stopColor="#0F1D3A" stopOpacity="0.72" /><stop offset="0.82" stopColor="#0F1D3A" stopOpacity="0.5" /><stop offset="1" stopColor="#0F1D3A" stopOpacity="0" /></radialGradient>
  </defs>
);
const HAZEL = shapeOf("M0 0C3 -9 14 -16 26 -13C33 -11 39 -5 46 0C39 5 33 11 26 13C14 16 3 9 0 0Z");
const HAZEL_VEINS = shapeOf("M2 0L42 0M9 0L17 -9M17 0L26 -9.500M25 0L33 -7M9 0L17 9M17 0L26 9.500M25 0L33 7");
/** A bush at night: three rings of leaves, light and far ones behind, dark ones in front. `lit` = how much light falls on it. */
const NightBush = React.memo<{ wide: number; high: number; seed: number; grown: number; lit: number }>(function NightBush({ wide, high, seed, grown, lit }) {
  const rings = [{ count: 22, far: 0.66, k: 1.12 }, { count: 19, far: 0.47, k: 1.06 }, { count: 15, far: 0.26, k: 1 }];
  return (
    <>
      <path d={range(9).map((i) => { const a = i * 0.698 + 0.3 + seed; return `M0 0Q${n1(Math.cos(a) * wide * 0.5)} ${n1(Math.sin(a) * high * 0.4)} ${n1(Math.cos(a + 0.12) * wide * 0.9 * grown)} ${n1(Math.sin(a + 0.12) * high * 0.9 * grown)}`; }).join("")} fill="none" stroke={INK} strokeWidth="3" />
      {rings.map(({ count, far, k }, ring) => {
        const open = Math.min(1, Math.max(0, grown * 1.5 - (2 - ring) * 0.22));
        const leaves = range(count).map((i): Place => { const own = pick(i + ring * 40 + seed * 300, "bush"); const a = ((i + own * 0.5) / count) * Math.PI * 2; const r = far * (0.92 + 0.2 * own) * open; return { x: Math.cos(a) * wide * r, y: Math.sin(a) * high * r, k: k * (wide / 125) * mix(0.8, 1.08, own) * open, angle: Math.atan2(Math.sin(a) * high, Math.cos(a) * wide) + (own - 0.5) * 0.7 }; });
        return (
          <g key={ring}>
            <path d={leaves.map((p) => stamp(HAZEL, p)).join("")} fill={NIGHT.leaf[ring]} stroke={INK} strokeWidth="1.900" />
            <path d={leaves.map((p) => stamp(HAZEL_VEINS, p)).join("")} fill="none" stroke={NIGHT.vein} strokeWidth=".9" opacity={ring === 2 ? 0.4 : 0.6} />
            {lit > 0.02 && ring < 2 && <path d={leaves.map((p) => stamp(HAZEL_VEINS, p)).join("")} fill="none" stroke={NIGHT.glow} strokeWidth="1.300" opacity={(lit * (ring ? 0.85 : 0.5)).toFixed(2)} />}
          </g>
        );
      })}
      <path d={oval(0, 0, wide * 0.5 * grown, high * 0.52 * grown)} fill={NIGHT.leaf[2]} />
    </>
  );
});
/** A brown owl on its post; `turn` = where the head looks (-1 left, 1 right). */
const Owl: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const { turn, blink, puff } = owlAt(t);
  const eye = (side: 1 | -1) => { const ex = side * 6.4 + turn * 3.6; const wide = 1 - 0.32 * Math.max(0, side * turn); return <g key={side}><ellipse cx={n1(ex)} cy="-38" rx={n1(6.6 * wide)} ry="6.800" fill="#F1E3C8" stroke={INK} strokeWidth="1.300" /><ellipse cx={n1(ex + turn * 0.6)} cy="-38" rx={n1(4.6 * wide)} ry={n1(4.7 * (1 - blink) + 0.4)} fill="#FFC53D" stroke={INK} strokeWidth="1.200" /><ellipse cx={n1(ex + turn * 1.6)} cy="-38" rx={n1(2.5 * wide)} ry={n1(2.7 * (1 - blink))} fill={INK} /><circle cx={n1(ex + turn * 1.6 - 0.9)} cy={n1(-39 + blink)} r={n1(0.9 * (1 - blink))} fill="#fff" /></g>; };
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-5 -4L-8 13L0 10L7 14L5 -4Z" fill="#6A4D37" stroke={INK} strokeWidth="1.700" />
      <path d={`M-14 -32C-18 -20 ${n1(-16 - puff * 0.5)} -6 -6 1H6C${n1(16 + puff * 0.5)} -6 18 -20 14 -32Z`} fill="#94704E" stroke={INK} strokeWidth="2" />
      <path d="M-8 -28C-11 -16 -8 -5 0 -1C8 -5 11 -16 8 -28Z" fill="#E9D6B4" /><path d="M-5 -24l2 3l2 -3M1 -24l2 3l2 -3M-6 -17l2 3l2 -3M0 -17l2 3l2 -3M-4 -10l2 3l2 -3M2 -10l2 3l2 -3" fill="none" stroke="#7A5638" strokeWidth="1.300" />
      <path d="M-14 -30C-18 -18 -16 -8 -9 0C-7 -10 -8 -20 -14 -30ZM14 -30C18 -18 16 -8 9 0C7 -10 8 -20 14 -30Z" fill="#7A5638" stroke={INK} strokeWidth="1.500" /><path d="M-5 1V4.500M-2.500 1V4.500M2.500 1V4.500M5 1V4.500" stroke="#F0A21E" strokeWidth="2" />
      <path d={`M-14 -36C-15 -46 ${n1(-12 + turn)} -50 ${n1(-11 + turn * 2)} -53C-6 -49 6 -49 ${n1(11 + turn * 2)} -53C${n1(12 + turn)} -50 15 -46 14 -36C13 -28 -13 -28 -14 -36Z`} fill="#A98259" stroke={INK} strokeWidth="2" />
      <path d={`M${n1(turn * 3 - 6)} -46L${n1(turn * 4)} -40L${n1(turn * 3 + 6)} -46`} fill="none" stroke="#6A4D37" strokeWidth="1.700" />
      {eye(-1)}{eye(1)}
      <path d={`M${n1(turn * 4.4 - 1.8)} -35.500H${n1(turn * 4.4 + 1.8)}L${n1(turn * 5)} -30.500Z`} fill="#F0A21E" stroke={INK} strokeWidth="1" />
    </g>
  );
};
/** An old storm lantern: the glass goes up, five fireflies move in, it goes down again and shines. */
const StormLantern: React.FC<{ id: string; x: number; y: number; t: number; children: React.ReactNode }> = ({ id, x, y, t, children }) => {
  const { up, light } = lampAt(t);
  return (
    <>
      <ellipse cx={x} cy={y + 2} rx="84" ry="17" fill={`url(#${id}w)`} opacity={(light * 0.95).toFixed(2)} />
      <circle cx={x} cy={y - 26} r="66" fill={`url(#${id}w)`} opacity={light.toFixed(2)} />
      <g transform={`translate(${x} ${y})`}>
        <path d="M-17 -12C-24 -40 -14 -58 0 -58C14 -58 24 -40 17 -12" fill="none" stroke={INK} strokeWidth="5" /><path d="M-17 -12C-24 -40 -14 -58 0 -58C14 -58 24 -40 17 -12" fill="none" stroke="#C6432F" strokeWidth="2.200" />
        <path d={`M-19 -40C-26 -68 -10 ${-78} 0 -78C10 -78 26 -68 19 -40`} fill="none" stroke={INK} strokeWidth="2.600" /><path d="M-5 -78.500H5" stroke="#B98A62" strokeWidth="3.600" />
        <path d={`M-9 ${n1(-12 - up)}C-15 ${n1(-19 - up)} -15 ${n1(-33 - up)} -8 ${n1(-41 - up)}H8C15 ${n1(-33 - up)} 15 ${n1(-19 - up)} 9 ${n1(-12 - up)}Z`} fill={interpolateColors(light, [0, 0.4], ["#A9BEDF", "#FFF3A0"])} fillOpacity={(0.55 + 0.4 * light).toFixed(2)} stroke={INK} strokeWidth="1.700" />
      </g>
      {children}
      <g transform={`translate(${x} ${y})`}>
        <path d={`M-8.500 ${n1(-18 - up)}C-11 ${n1(-24 - up)} -10 ${n1(-31 - up)} -6.500 ${n1(-36 - up)}`} fill="none" stroke="#fff" strokeWidth="2" opacity="0.9" /><path d={`M-12 ${n1(-22 - up)}H12M-12 ${n1(-31 - up)}H12`} stroke={INK} strokeWidth="1.100" />
        <path d={`M-9 ${n1(-41 - up)}L-6 -52H6L9 ${n1(-41 - up)}Z`} fill="#C6432F" stroke={INK} strokeWidth="1.700" /><path d="M-7 -52Q0 -61 7 -52Z" fill="#E2604A" stroke={INK} strokeWidth="1.700" />
        <path d="M-12 -12H12L16 -7V0Q0 4 -16 0V-7Z" fill="#C6432F" stroke={INK} strokeWidth="2" /><path d="M6 -12H12L16 -7V0Q12 1.800 6 2.200Z" fill="#8E2A1D" /><path d="M-12 -7.500H3" stroke="#F2917E" strokeWidth="1.700" /><circle cx="-8" cy="-3" r="2" fill="#F0C46A" stroke={INK} strokeWidth="1" />
      </g>
    </>
  );
};
/** The land at night in paper layers: hills, a wood, a meadow with ferns and toadstools. */
const NightLand = React.memo<{ isShort: boolean; left: number; right: number; foot: number }>(function NightLand({ isShort, left, right, foot }) {
  const { hills, ground, post, owl } = nightOf(isShort);
  const line = (y: number, high: number, slow: number, seed: number) => range(41).map((i): Dot => { const x = mix(left, right, i / 40); return [x, y + high * Math.sin(x / slow + seed) + high * 0.4 * Math.sin((x / slow) * 2.3 + seed * 2)]; });
  const area = (dots: Dot[]) => `${open(dots)}V${foot + 8}H${left}Z`;
  const k = isShort ? 1 : 0.62;
  const firs = (count: number, y: number, size: number, seed: number) => range(count).map((i): Place => { const own = pick(i + seed * 50, "night-fir"); return { x: mix(left, right, (i + own) / count), y: y + 5 * Math.sin(i * 1.9), k: size * mix(0.7, 1.35, own) }; });
  const wide = right - left;
  const [farFirs, nearFirs] = [firs(Math.round(wide / 17), hills + 24 * k, 0.85 * k, 1), firs(Math.round(wide / 23), hills + 48 * k, 1.35 * k, 2)];
  const meadow = line(ground, 4 * k, 46, 1);
  const blades = (count: number, y: number, size: number, seed: string) => range(count).map((i) => { const own = pick(i, seed); const x = mix(left, right, (i + own) / count); const h = size * mix(0.55, 1.2, pick(i, `${seed}h`)); const lean = (pick(i, `${seed}l`) - 0.45) * h * 0.8; return `M${n1(x - 1.9)} ${n1(y + 4)}Q${n1(x - 0.5)} ${n1(y - h * 0.6)} ${n1(x + lean)} ${n1(y - h)}Q${n1(x + 1.8)} ${n1(y - h * 0.4)} ${n1(x + 1.9)} ${n1(y + 4)}Z`; }).join("");
  const ferns = (isShort ? [[-62, 0.9], [66, 0.62], [262, 1]] : [[-322, 1], [-150, 0.6], [96, 0.55], [262, 0.7], [520, 1]]).flatMap(([x, size]) => [-1.15, -0.62, -0.1, 0.42, 0.98].map((a) => frond(x, foot - 5, a - Math.PI / 2, 48 * size)));
  const caps = isShort ? [[44, 504, 1], [58, 509, 0.7], [226, 507, 0.85]] : [[-120, 396, 0.9], [-106, 399, 0.6], [214, 397, 0.8], [330, 399, 0.6]];
  return (
    <>
      <path d={area(line(hills, 9 * k, 58, 0.4))} fill={NIGHT.far} stroke={INK} strokeWidth="1.300" />
      <path d={farFirs.map((p) => stamp(FIR, p)).join("")} fill={NIGHT.mid} stroke={INK} strokeWidth="1.200" /><path d={area(line(hills + 21 * k, 3 * k, 40, 2))} fill={NIGHT.mid} />
      <path d={nearFirs.map((p) => stamp(FIR, p)).join("")} fill={NIGHT.near} stroke={INK} strokeWidth="1.500" /><path d={nearFirs.map(({ x, y, k: q }) => `M${n1(x - 2 * q)} ${n1(y - 22 * q)}l${n1(-3 * q)} ${n1(4 * q)}M${n1(x - 5 * q)} ${n1(y - 12 * q)}l${n1(-3 * q)} ${n1(3.5 * q)}`).join("")} stroke={NIGHT.far} strokeWidth="1.200" opacity="0.7" />
      <path d={area(line(hills + 45 * k, 3 * k, 52, 3))} fill={NIGHT.near} />
      <path d={blades(Math.round(wide / 7), ground + 3, 15 * k + 3, "night-a")} fill={NIGHT.deep} stroke={INK} strokeWidth="1" />
      <path d={area(meadow)} fill={NIGHT.deep} stroke={INK} strokeWidth="1.900" /><path d={open(meadow.map(([x, y]): Dot => [x, y + 3]))} fill="none" stroke={NIGHT.mid} strokeWidth="1.500" opacity="0.8" />
      {/* the fence: two posts, a rail that has come down */}
      <path d={`M${owl[0] - 40} ${n1(owl[1] + 30 * k + 14)}L${owl[0] + 58} ${n1(owl[1] + 44 * k + 12)}`} stroke={INK} strokeWidth="9.500" /><path d={`M${owl[0] - 40} ${n1(owl[1] + 30 * k + 14)}L${owl[0] + 58} ${n1(owl[1] + 44 * k + 12)}`} stroke="#7A5C48" strokeWidth="5.500" />
      <path d={`M${owl[0] - 7} ${post}V${owl[1] + 3}L${owl[0]} ${owl[1] - 1}L${owl[0] + 7} ${owl[1] + 3}V${post}Z`} fill="#8C6B53" stroke={INK} strokeWidth="2" /><path d={`M${owl[0] + 2.500} ${owl[1] + 2}V${post}M${owl[0] - 3} ${owl[1] + 12}V${owl[1] + 40 * k}`} stroke="#5E4435" strokeWidth="1.700" />
      <path d={ferns.join("")} fill="none" stroke={INK} strokeWidth="4" /><path d={ferns.join("")} fill="none" stroke="#3F6E8C" strokeWidth="1.900" />
      <path d={caps.map(([x, y, q]) => `M${n1(x - 2.6 * q)} ${n1(y + 2)}V${n1(y - 11 * q)}H${n1(x + 2.6 * q)}V${n1(y + 2)}Z`).join("")} fill="#E8E2F0" stroke={INK} strokeWidth="1.400" /><path d={caps.map(([x, y, q]) => `M${n1(x - 11 * q)} ${n1(y - 9 * q)}Q${n1(x - 9 * q)} ${n1(y - 21 * q)} ${n1(x)} ${n1(y - 21 * q)}Q${n1(x + 9 * q)} ${n1(y - 21 * q)} ${n1(x + 11 * q)} ${n1(y - 9 * q)}Q${n1(x)} ${n1(y - 6 * q)} ${n1(x - 11 * q)} ${n1(y - 9 * q)}Z`).join("")} fill="#B9405A" stroke={INK} strokeWidth="1.600" /><path d={caps.flatMap(([x, y, q]) => [[-5, -13, 1.7], [1, -17, 1.900], [6, -12, 1.500]].map(([dx, dy, r]) => oval(x + dx * q, y + dy * q, r * q))).join("")} fill="#fff" />
    </>
  );
});
/** Night over the lower page: fireflies wander, light a lantern, and most of them fly up to the object. */
const FireflyNight: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort } = page;
  const { left, right, foot } = edgesOf(page, zone, W);
  const night = nightOf(isShort);
  const come = 1 - minJerk(ramp(t, 0, 44));
  const flies = firefliesAt(page, t).filter(({ isAtObject }) => !isAtObject);
  const inLamp = flies.filter(({ isInLamp }) => isInLamp);
  const lamp = lampAt(t).light;
  const moon: Dot = isShort ? [214, 378 + come * 90] : [430, 34 + come * 60];
  const front = isShort ? 48 : 118;
  const blades = (seed: string, high: number) => range(front).map((i) => { const own = pick(i, seed); const x = mix(left, right, (i + own) / front); const h = high * mix(0.5, 1.15, pick(i, `${seed}h`)); const lean = (pick(i, `${seed}l`) - 0.45) * h * 0.7 + Math.sin(t / 25 + x / 40) * 2; return `M${n1(x - 2.2)} ${foot + 6}Q${n1(x - 0.5)} ${n1(foot - h * 0.6)} ${n1(x + lean)} ${n1(foot - h)}Q${n1(x + 2)} ${n1(foot - h * 0.4)} ${n1(x + 2.2)} ${foot + 6}Z`; }).join("");
  return (
    <Full opacity={seen}>
      <GlowPaint id={id} />
      <g transform={page.to}>
        <g transform={`translate(${moon[0]} ${n1(moon[1])})`}><circle r="22" fill="#FFF1B8" stroke={INK} strokeWidth="2" /><path d={dots([[-8, -6, 4.2, 3.6], [5, 4, 5.4, 4.6], [8, -10, 2.8], [-6, 9, 3]])} fill="#EBD68A" /><path d="M-17 -6A18 18 0 0 1 -5 -17" fill="none" stroke="#fff" strokeWidth="2" /></g>
        {!isShort && <><g transform="translate(-348 -20)"><NightBush wide={118} high={128} seed={3} grown={1 - come} lit={0} /></g><g transform="translate(566 116)"><NightBush wide={84} high={62} seed={5} grown={1 - come} lit={0} /></g></>}
        <g transform={`translate(0 ${n1(come * 160)})`}>
          <NightLand isShort={isShort} left={left - 6} right={right + 6} foot={foot} />
          <Owl x={night.owl[0]} y={night.owl[1]} t={t} />
          <StormLantern id={id} x={night.lamp[0]} y={night.lamp[1]} t={t}><GlowFlies id={id} flies={inLamp} t={t} /></StormLantern>
        </g>
        <GlowFlies id={id} flies={flies.filter(({ isInLamp }) => !isInLamp)} t={t} />
        <g transform={`translate(0 ${n1(come * 40)})`}><path d={blades("night-b", isShort ? 26 : 17)} fill={NIGHT.front} stroke={INK} strokeWidth="1" />{lamp > 0.02 && <ellipse cx={night.lamp[0]} cy={foot} rx="60" ry="9" fill={`url(#${id}w)`} opacity={(lamp * 0.45).toFixed(2)} />}</g>
      </g>
    </Full>
  );
};
/** The object lies in the dark of a bush until the fireflies sit down round it and flash together. */
export const Fireflies: React.FC<ObjectFx> = ({ size, room, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOfObject(size, room, W, H);
  const flies = firefliesAt(page, t).filter(({ isAtObject }) => isAtObject);
  const here = ease(flies.reduce((sum, { rest }) => sum + rest, 0), 0, 18);
  const pulse = swarmLightAt(t) * here;
  const grown = minJerk(ramp(t, 0, 40));
  const lit = Math.round((0.25 * here + 0.75 * pulse) * 200) / 200; // too fine to see, so the bush rests while nothing changes
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <GlowPaint id={`${id}b`} />
        <g transform="translate(98 93)"><NightBush wide={134} high={84} seed={1} grown={grown} lit={lit} /></g>
        <ellipse cx="98" cy="97" rx="146" ry="112" fill={`url(#${id}bw)`} opacity={(0.25 * here + 0.7 * pulse).toFixed(2)} />
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <GlowPaint id={id} />
        <ellipse cx="98" cy="96" rx={n1(122 * grown)} ry={n1(100 * grown)} fill={`url(#${id}s)`} opacity={((1 - 0.72 * here - 0.28 * pulse) * 0.8).toFixed(2)} />
        <ellipse cx="98" cy="98" rx="120" ry="108" fill={`url(#${id}w)`} opacity={(0.22 * pulse).toFixed(2)} />
        <g transform={page.to}><GlowFlies id={id} flies={flies} t={t} /></g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ FishSchool */
const SEA = { top: "#D3F1F3", mid: "#A3DCE3", low: "#4FA9BD", deep: "#256F8C", weed: "#2F8F6A", weedDark: "#1D6650", sand: "#F0D9A4", sandDark: "#D3B374" };
/** Drawings of a small fish, 1 long from nose (0.5) to tail (-0.5), scaled by 100. */
const FISH = {
  body: shapeOf("M50 1C40 -15 18 -23 -4 -18C-16 -15 -26 -9 -32 -4L-32 5C-24 10 -14 16 -2 18C18 21 40 14 50 1Z"),
  belly: shapeOf("M49 3C38 8 12 9 -30 2L-32 5C-24 10 -14 16 -2 18C18 21 40 14 49 3Z"),
  stripe: shapeOf("M36 -7C16 -11 -8 -8 -31 -1.500L-31 1.500C-8 -3 16 -4 37 -1.500Z"),
  tail: shapeOf("M-28 0L-50 -19C-47 -8 -45 -3 -43 0C-45 4 -47 10 -50 21Z"),
  fins: shapeOf("M12 -20C4 -32 -10 -30 -17 -15C-8 -18 2 -20 12 -20ZM2 18C-4 28 -14 27 -18 15ZM16 4C8 6 3 11 2 17C10 16 16 11 19 6Z"),
  eye: ellipseShape(34, -4, 6, 6), pupil: ellipseShape(35.5, -4, 3.4, 3.6), gill: shapeOf("M24 -13C19 -6 19 4 23 12"),
};
type FishPlace = { x: number; y: number; k: number; way: number; tilt: number; seen: number; beat: number };
/** A drawing at the place of a fish: narrow when it swims towards us; the tail beats, seen from the side as narrow and wide. */
const fishPath = (shape: typeof FISH.body, { x, y, k, way, tilt, seen, beat }: FishPlace, isTail = false) => {
  const fan = isTail ? 0.55 + 0.45 * Math.sin(beat * Math.PI * 2) ** 2 : 1;
  const [c, s] = [Math.cos(tilt) * k * 0.01, Math.sin(tilt) * k * 0.01];
  let out = "";
  for (const { sign, at } of shape) {
    out += sign;
    for (let i = 0; i < at.length; i += 2) { const px = (isTail ? -28 + (at[i] + 28) * fan : at[i]) * seen; const py = at[i + 1]; out += `${i ? " " : ""}${n1(x + (px * c - py * s) * way)} ${n1(y + px * s + py * c)}`; }
  }
  return out;
};
const SKIN = { school: { back: "#2F78D6", belly: "#DDF0FF", stripe: "#FFD24A", fin: "#1C57AE" }, hero: { back: "#FF8A2B", belly: "#FFD9A6", stripe: "#FFFFFF", fin: "#E55B1E" } };
const FishGroup: React.FC<{ places: FishPlace[]; skin: (typeof SKIN)["school"]; line: number }> = ({ places, skin, line }) => {
  const all = (shape: typeof FISH.body, isTail = false) => places.map((p) => fishPath(shape, p, isTail)).join("");
  return (
    <>
      <path d={all(FISH.tail, true) + all(FISH.fins)} fill={skin.fin} stroke={INK} strokeWidth={line} />
      <path d={all(FISH.body)} fill={skin.back} stroke={INK} strokeWidth={line} />
      <path d={all(FISH.belly)} fill={skin.belly} /><path d={all(FISH.stripe)} fill={skin.stripe} />
      <path d={all(FISH.eye)} fill="#fff" stroke={INK} strokeWidth={line * 0.55} /><path d={all(FISH.pupil)} fill={INK} /><path d={all(FISH.gill)} fill="none" stroke={INK} strokeWidth={line * 0.55} opacity="0.7" />
    </>
  );
};
/** The school from far to near: some fish share their paths, the one that has found it is drawn by itself. */
const School: React.FC<{ fish: Fish[] }> = ({ fish }) => {
  const groups: { isHero: boolean; list: Fish[] }[] = [];
  for (const one of fish) {
    const last = groups[groups.length - 1];
    if (one.i === 0) groups.push({ isHero: true, list: [one] });
    else if (!last || last.isHero || last.list.length >= 7) groups.push({ isHero: false, list: [one] });
    else last.list.push(one);
  }
  return (
    <>
      {groups.map(({ isHero, list }, g) => {
        const places = list.map((q): FishPlace => ({ ...q, k: q.k * (isHero ? LENGTH.hero : LENGTH.school) }));
        return (
          <g key={isHero ? "hero" : g}>
            <FishGroup places={places} skin={SKIN[isHero ? "hero" : "school"]} line={isHero ? 1.5 : 1.1} />
            {isHero && <path d={fishPath(shapeOf("M20 -19C14 -8 14 8 19 17L11 18.500C6 8 6 -9 12 -20ZM-12 -16C-17 -6 -17 6 -12 15.500L-19 12C-23 4 -23 -5 -19 -12.500Z"), places[0])} fill="#fff" stroke={INK} strokeWidth=".9" />}
          </g>
        );
      })}
    </>
  );
};
const Striped: React.FC<{ isShort: boolean; t: number }> = ({ isShort, t }) => {
  const places = stripedAt(isShort, t).map((q): FishPlace => ({ ...q, k: isShort ? 50 : 40, way: 1, seen: 1 }));
  if (!places.length) return null;
  const all = (shape: typeof FISH.body, isTail = false) => places.map((p) => fishPath(shape, p, isTail)).join("");
  return (
    <>
      <FishGroup places={places} skin={{ back: "#7FA06A", belly: "#EEF0CF", stripe: "#7FA06A", fin: "#D2553A" }} line={1.6} />
      <path d={all(shapeOf("M18 -19.500C14 -12 13 -4 14 2L9 2C7 -5 8 -13 11 -20ZM3 -19.500C0 -12 -1 -4 0 3L-5 3C-7 -5 -6 -13 -4 -18ZM-12 -16C-14 -10 -15 -3 -14 3L-18 2C-20 -4 -19 -9 -17 -14Z"))} fill="#33523A" />
    </>
  );
};
/** Weed that the swell moves: each blade bends more towards its tip, the bend runs upwards. */
const Weeds: React.FC<{ at: readonly (readonly [x: number, high: number])[]; foot: number; t: number }> = ({ at, foot, t }) => {
  const blades = at.flatMap(([x, high], i) => range(4).map((b) => ({ x: x + (b - 1.5) * 6, h: high * mix(0.6, 1, pick(i * 5 + b, "weed")), seed: i + b * 0.7, b })));
  const middle = (h: number, seed: number) => range(7).map((q): Dot => { const s = q / 6; return [Math.sin(t / 22 + seed - s * 2.4) * h * 0.13 * s + Math.sin(seed * 3) * h * 0.12 * s * s, -h * s]; });
  const shape = (wide: number) => (list: typeof blades) => list.map(({ x, h, seed }) => { const spine = middle(h, seed); const rim = (side: 1 | -1) => spine.map(([dx, dy], q): Dot => [x + dx + side * wide * Math.sin(Math.PI * Math.min(1, 0.28 + q / 8.4)) * (q === 6 ? 0.1 : 1), foot + dy]); return `${soft(rim(-1))}L${soft(rim(1).reverse()).slice(1)}Z`; }).join("");
  return (
    <>
      {[0, 1].map((shade) => { const mine = blades.filter(({ b }) => b % 2 === shade); return <g key={shade}><path d={shape(3.6)(mine)} fill={shade ? SEA.weed : SEA.weedDark} stroke={INK} strokeWidth="1.500" /><path d={mine.map(({ x, h, seed }) => soft(middle(h, seed).slice(0, 6).map(([dx, dy]): Dot => [x + dx, foot + dy]))).join("")} fill="none" stroke="#8ED6A4" strokeWidth=".9" opacity={shade ? 0.8 : 0.4} /></g>; })}
    </>
  );
};
/** The sea bed: sand with ripples, stones, a starfish, and what somebody has lost: a slate from a school. */
const SeaBed = React.memo<{ isShort: boolean; left: number; right: number; foot: number }>(function SeaBed({ isShort, left, right, foot }) {
  const top = foot - (isShort ? 24 : 18);
  const rim = range(31).map((i): Dot => { const x = mix(left, right, i / 30); return [x, top + 4 * Math.sin(x / 45 + 1) + 1.6 * Math.sin(x / 17)]; });
  const [slate, stones, star] = isShort ? [[146, 498], [[-58, 502, 1.1], [-30, 508, 0.7], [250, 506, 0.9], [92, 510, 0.5]], [34, 508]] : [[36, 390], [[-300, 394, 0.9], [-276, 398, 0.55], [470, 394, 0.95], [-150, 398, 0.5], [262, 398, 0.6]], [-60, 397]];
  return (
    <>
      <path d={`${open(rim)}V${foot + 8}H${left}Z`} fill={SEA.sand} stroke={INK} strokeWidth="2.200" />
      <path d={range(isShort ? 14 : 34).map((i) => { const x = mix(left + 8, right - 24, (i + pick(i, "ripple")) / (isShort ? 14 : 34)); const y = top + 9 + 10 * pick(i, "ripple-y"); return `M${n1(x)} ${n1(y)}q5 -3 10 0t10 0`; }).join("")} fill="none" stroke={SEA.sandDark} strokeWidth="1.500" />
      {/* the slate leans on a stone, chalk letters on it */}
      <g transform={`translate(${slate[0]} ${slate[1]}) scale(${isShort ? 1 : 0.8}) rotate(-9)`}>
        <path d="M22 6C16 -8 26 -24 40 -22C54 -20 58 -4 54 6Z" fill="#7F92A8" stroke={INK} strokeWidth="1.900" /><path d="M44 -21C54 -18 57 -4 54 6H44C50 -4 50 -12 44 -21Z" fill="#5D6F86" />
        <path d="M-32 4V-38H32V4Z" fill="#C98E54" stroke={INK} strokeWidth="2.200" /><path d="M-27 -1V-33H27V-1Z" fill="#2F4A44" stroke={INK} strokeWidth="1.500" /><path d="M-30 -36H29" stroke="#F0C994" strokeWidth="1.500" /><path d="M-24 -30L-8 -30" stroke="#5C7C74" strokeWidth="2" />
        <path d="M-22 -8L-16.500 -25L-11 -8M-20 -13.500H-13M-5 -8V-25C3 -25 3 -17 -4 -17C5 -17 5 -8 -5 -8M21 -22C14 -28 9 -21 10 -15C11 -7 18 -6 22 -11" fill="none" stroke="#F4F6EC" strokeWidth="2.200" />
        <path d="M-32 -38l5 5M32 -38l-5 5M-32 4l5 -5M32 4l-5 -5" stroke={INK} strokeWidth="1.200" /><path d="M-40 6L-50 3.500" stroke={INK} strokeWidth="5" /><path d="M-40 6L-50 3.500" stroke="#fff" strokeWidth="2.600" />
      </g>
      <path d={stones.map(([x, y, k]) => `M${n1(x - 20 * k)} ${y + 4}C${n1(x - 22 * k)} ${n1(y - 12 * k)} ${n1(x - 8 * k)} ${n1(y - 22 * k)} ${n1(x + 4 * k)} ${n1(y - 18 * k)}C${n1(x + 18 * k)} ${n1(y - 15 * k)} ${n1(x + 23 * k)} ${n1(y - 4 * k)} ${n1(x + 20 * k)} ${y + 4}Z`).join("")} fill="#8FA2B8" stroke={INK} strokeWidth="1.900" /><path d={stones.map(([x, y, k]) => `M${n1(x + 5 * k)} ${n1(y - 17 * k)}C${n1(x + 18 * k)} ${n1(y - 14 * k)} ${n1(x + 22 * k)} ${n1(y - 4 * k)} ${n1(x + 19 * k)} ${y + 3}H${n1(x + 6 * k)}C${n1(x + 12 * k)} ${n1(y - 4 * k)} ${n1(x + 11 * k)} ${n1(y - 11 * k)} ${n1(x + 5 * k)} ${n1(y - 17 * k)}Z`).join("")} fill="#64778F" /><path d={stones.map(([x, y, k]) => `M${n1(x - 14 * k)} ${n1(y - 7 * k)}Q${n1(x - 11 * k)} ${n1(y - 14 * k)} ${n1(x - 4 * k)} ${n1(y - 15 * k)}`).join("")} fill="none" stroke="#D5E0EC" strokeWidth="1.700" />
      <g transform={`translate(${star[0]} ${star[1]}) rotate(12) scale(1 .72)`}><path d={closed(range(10).map((i): Dot => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 5 : 12.5; return [Math.cos(a) * r, Math.sin(a) * r]; }))} fill="#F0695A" stroke={INK} strokeWidth="1.900" /><path d={range(5).map((i) => { const a = (i * Math.PI * 2) / 5 - Math.PI / 2; return oval(Math.cos(a) * 4, Math.sin(a) * 4, 0.9) + oval(Math.cos(a) * 7.500, Math.sin(a) * 7.500, 0.8); }).join("")} fill="#FFD9C4" /></g>
    </>
  );
});
const Crab: React.FC<{ isShort: boolean; y: number; t: number }> = ({ isShort, y, t }) => {
  const { x, legs, walks, wave } = crabAt(isShort, t);
  const leg = (side: 1 | -1) => range(3).map((i) => { const step = Math.sin(legs + i * 2.1 + (side > 0 ? 1 : 0)) * Math.min(1, walks * 2); return `M${side * 8} ${-5 + i * 1.5}L${n1(side * (15 + i * 1.500))} ${n1(-9 + i * 2 - Math.max(0, step) * 3)}L${n1(side * (18 + i) + step * 2)} ${n1(1 - Math.max(0, step) * 3)}`; }).join("");
  const claw = (side: 1 | -1) => { const lift = side > 0 ? wave * 9 : wave * 3; return `M${side * 9} -9L${side * 15} ${n1(-15 - lift)}`; };
  const pinch = (side: 1 | -1) => { const lift = side > 0 ? wave * 9 : wave * 3; const [px, py] = [side * 16, -18 - lift]; return `M${px} ${n1(py + 4)}C${n1(px - side * 6)} ${n1(py)} ${n1(px - side * 4)} ${n1(py - 8)} ${n1(px + side)} ${n1(py - 8)}L${n1(px + side)} ${n1(py - 2)}L${n1(px + side * 5)} ${n1(py - 7)}C${n1(px + side * 8)} ${n1(py - 2)} ${n1(px + side * 5)} ${n1(py + 4)} ${px} ${n1(py + 4)}Z`; };
  return (
    <g transform={`translate(${n1(x)} ${y}) scale(${isShort ? 0.95 : 0.8})`}>
      <path d={leg(-1) + leg(1) + claw(-1) + claw(1)} fill="none" stroke={INK} strokeWidth="3.800" /><path d={leg(-1) + leg(1) + claw(-1) + claw(1)} fill="none" stroke="#E0533A" strokeWidth="1.800" />
      <path d={pinch(-1) + pinch(1)} fill="#F0695A" stroke={INK} strokeWidth="1.600" /><path d="M-4 -12V-17M4 -12V-17" stroke={INK} strokeWidth="1.900" />
      <path d="M-13 -7C-13 -14 13 -14 13 -7C12 -1 6 0 0 0C-6 0 -12 -1 -13 -7Z" fill="#E0533A" stroke={INK} strokeWidth="1.900" /><path d="M-9 -9.500C-5 -11.500 3 -11.500 7 -10" fill="none" stroke="#FFB19C" strokeWidth="1.500" /><path d="M-3 -3.500Q0 -2 3 -3.500" fill="none" stroke={INK} strokeWidth="1.200" />
      <path d={oval(-4, -18, 2.3) + oval(4, -18, 2.3)} fill="#fff" stroke={INK} strokeWidth="1.200" /><path d={oval(-3.6, -18, 1.1) + oval(4.4, -18, 1.1)} fill={INK} />
    </g>
  );
};
const waterLine = (left: number, right: number, t: number, level: number, down = 0) => range(46).map((i): Dot => { const x = mix(left, right, i / 45); return [x, surfaceAt(x, t, level) + down]; });
/** The sea under the words: one small fish is alone until a school comes by; the tide takes them all up to the object. */
const SchoolSea: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort } = page;
  const { left, right, foot, words } = edgesOf(page, zone, W);
  const come = 1 - minJerk(ramp(t, 0, 36));
  const level = levelAt(page, t);
  const fish = schoolAt(page, t).filter(({ layer }) => layer === "page");
  const bed = foot - (isShort ? 24 : 18);
  const deepAt = isShort ? 350 : 322; // here the water gets darker, below the words
  const atWords = ease(level, words.top - 30, words.top - 6) * (1 - ease(level, words.bottom + 4, words.bottom + 26)); // there the line stays pale
  const bubbles = bubblesAt(isShort ? [[-63, 484], [252, 480], [268, 492]] : [[-304, 380], [506, 376], [-318, 390]], t, level);
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}a`} gradientUnits="userSpaceOnUse" x1="0" y1={isShort ? -20 : -50} x2="0" y2={deepAt}><stop offset="0" stopColor={SEA.top} /><stop offset="1" stopColor={SEA.mid} /></linearGradient>
        <linearGradient id={`${id}d`} gradientUnits="userSpaceOnUse" x1="0" y1={deepAt - 22} x2="0" y2={foot}><stop offset="0" stopColor={SEA.low} stopOpacity="0" /><stop offset="0.45" stopColor={SEA.low} stopOpacity="0.75" /><stop offset="1" stopColor={SEA.deep} /></linearGradient>
        <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1="0" y1={level} x2="0" y2={bed}><stop offset="0" stopColor="#fff" stopOpacity="0.6" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <g transform={page.to}>
        <g transform={`translate(0 ${n1(come * 190)})`}>
          <path d={`${open(waterLine(left - 6, right + 6, t, level))}V${foot + 8}H${left - 6}Z`} fill={`url(#${id}a)`} />
          <path d={`M${left - 6} ${Math.max(deepAt - 22, level + 8)}H${right + 6}V${foot + 8}H${left - 6}Z`} fill={`url(#${id}d)`} />
          {/* light falls in from above and wanders */}
          <path d={range(isShort ? 4 : 8).map((i) => { const x = mix(left, right, (i + 0.3) / (isShort ? 4 : 8)) + Math.sin(t / 47 + i * 2) * 16; const wide = 9 + 7 * Math.sin(t / 31 + i * 1.7); const y = level + 6; return `M${n1(x)} ${n1(y)}h${n1(wide + 9)}L${n1(x - (bed - y) * 0.3 + wide * 3)} ${bed}h${n1(-wide * 3 - 6)}Z`; }).join("")} fill={`url(#${id}l)`} />
          <path d={open(waterLine(left - 6, right + 6, t, level))} fill="none" stroke={INK} strokeWidth="2.200" opacity={(1 - 0.78 * atWords).toFixed(3)} /><path d={open(waterLine(left - 6, right + 6, t, level, 3.6))} fill="none" stroke="#fff" strokeWidth="2.400" />
          <Weeds at={isShort ? [[-66, 92], [262, 70], [84, 44]] : [[-322, 64], [-206, 44], [118, 40], [356, 46], [520, 74]]} foot={bed + 8} t={t} />
          <SeaBed isShort={isShort} left={left - 6} right={right + 6} foot={foot} />
          <Crab isShort={isShort} y={foot - (isShort ? 10 : 7)} t={t} />
        </g>
        {come < 0.02 && <Striped isShort={isShort} t={t} />}
        <path d={bubbles.map(({ x, y, r }) => oval(x, y, r)).join("")} fill="#E9FAFC" fillOpacity="0.7" stroke={INK} strokeWidth="1" /><path d={bubbles.map(({ x, y, r }) => oval(x - r * 0.3, y - r * 0.35, r * 0.3)).join("")} fill="#fff" />
        <g opacity={ease(t, 26, 46).toFixed(3)}><School fish={fish} /></g>
      </g>
    </Full>
  );
};
/** The school swims round the object, half of it behind, as soon as the tide has come up to it. */
export const FishSchool: React.FC<ObjectFx> = ({ size, room, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOfObject(size, room, W, H);
  const fish = schoolAt(page, t).filter(({ layer }) => layer !== "page");
  const level = levelAt(page, t);
  const passing = ease(214 - level, 0, 22) * (1 - ease(t, TIDE.to + 4, TIDE.to + 34));
  const bubbles = bubblesAt([[page.x(30), page.y(176)], [page.x(168), page.y(170)], [page.x(104), page.y(70)]], t, level, TIDE.to);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind><g transform={page.to}><School fish={fish.filter(({ layer }) => layer === "back")} /></g></OnObject>
      <OnObject size={size} opacity={seen}>
        <g transform={page.to}>
          {/* the surface climbs up the object in front of it */}
          {passing > 0 && [[0, INK, 2.2], [3.6, "#fff", 2.4]].map(([down, color, wide]) => <path key={color} d={open(waterLine(page.x(-8), page.x(208), t, level, Number(down)))} fill="none" stroke={String(color)} strokeWidth={wide} opacity={passing.toFixed(3)} />)}
          <path d={bubbles.map(({ x, y, r }) => oval(x, y, r)).join("")} fill="#E9FAFC" fillOpacity="0.7" stroke={INK} strokeWidth="1" />
          <School fish={fish.filter(({ layer }) => layer === "front")} />
        </g>
      </OnObject>
    </>
  );
};

/** Effects of pack 18: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack18 = {
  scene: { geeseFormation: GeeseJourney, beeTrails: BeeSwarm, butterflies: ButterflyLife, fireflies: FireflyNight, fishSchool: SchoolSea },
  object: { geeseFormation: [GeeseFormation, 2], beeTrails: [BeeTrails, 10], butterflies: [Butterflies, 10], fireflies: [Fireflies, 10], fishSchool: [FishSchool, 10] },
} satisfies Pack;
