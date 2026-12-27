import React from "react";
import { BLUE, BLUE_D, type Draw, GREY, INK, PAPER, RED, RED_D, back, ease } from "./objectStyle";
import { Box, Cuboid, Loft, Rod, type Pt, type Tones, Turned3, type V, type View, createView, flatPath, hull, range, ringOf, roundedRect } from "./officeSpace";
import { CARD, DIVE, LEDGE, camAt, cardAt, hammerAt, isOutAt, joltAt, leverAt, markAt, minuteAt, pendulumAt, teethAt } from "./timeclockMotion";

/**
 * An old time clock (Stechuhr) and its rack of cards on a wall. Oak case with dial and pendulum above, the printing works below behind a pane: a card
 * drops into the slot, the lever is pulled, the hammer prints a mark in the row of the day, the card goes back to its place. Built after
 * photos (briefs/timeclock.md). x to the right, z up, the wall is y = 0, everything stands out towards us (y < 0).
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const OAK: Tones = { fill: "#A9673A", shade: "#7A4522", light: "#CC8C58" };
const OAK_D: Tones = { fill: "#8E5430", shade: "#64381C", light: "#B4743F" };
const BRASS: Tones = { fill: "#E3B341", shade: "#B07C1B", light: "#F8E09A" };
const STEEL: Tones = { fill: "#C6CED9", shade: "#8D97A8", light: "#F1F4F9" };
const DARK = "#3A2A22";
const CREAM = "#FBF1D8";

const [CX, CW] = [-52, 68]; // middle and width of the clock
const [UPPER, LOWER] = [-20, -36]; // fronts of the upper and the lower part of the case
const SLOT_Y = -28;
const TOP = 146;
const DIAL: V = [CX, UPPER, 111];
const DIAL_R = 20;
const SX = CX - 7; // middle of the slot; the wheels have their place to the right of it
/** Points on the front of the clock from its middle axis. */
const front = (x: number, z: number, y = UPPER): V => [CX + x, y, z];
const circle = (o: V, r: number, n = 40) => ringOf(o, [0, -1, 0], r, n);
const plate = (x: number, z: number, w: number, h: number, r: number, y: number) => roundedRect(w, h, r).map(([a, b]): V => [x + a, y, z - b]);

/* ---------------------------------------------------------------- wheels */
const wheel = (o: V, r: number, teeth: number, turn: number): V[] => range(teeth * 4).map((i) => { const q = ((i + 0.5) / (teeth * 4)) * 2 * Math.PI + (turn * Math.PI) / 180; const k = i % 4 < 2 ? r + 0.9 : r - 0.9; return [o[0] + Math.cos(q) * k, o[1], o[2] + Math.sin(q) * k]; });
const Wheel = ({ view, o, r, teeth, turn, tones = BRASS, holes = 4 }: { view: View; o: V; r: number; teeth: number; turn: number; tones?: Tones; holes?: number }) => (
  <>
    <path d={view.d(wheel([o[0] + 0.5, o[1] + 1, o[2] - 0.6], r, teeth, turn))} fill={tones.shade} {...line(1.5)} />
    <path d={view.d(wheel(o, r, teeth, turn))} fill={tones.fill} {...line(0.9)} />
    <path d={range(holes).map((i) => { const q = ((i + 0.5) / holes) * 2 * Math.PI + (turn * Math.PI) / 180; return view.d(circle([o[0] + Math.cos(q) * r * 0.5, o[1], o[2] + Math.sin(q) * r * 0.5], r * 0.17, 12)); }).join(" ")} fill={DARK} {...line(0.6)} />
    <path d={view.d(circle(o, r * 0.2, 14))} fill={tones.light} {...line(0.7)} />
  </>
);

/* ---------------------------------------------------------------- card: `a` across, `b` down from its upper edge */
const DAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const [HEAD, ROWS, ROW] = [9.6, 14.4, 5.6]; // lower edge of the coloured head, of the headings; height of a row
export const TODAY = 3;
const Card = ({ view, at, from = 0, to = CARD.h, head = RED, mark = 0, done = TODAY, outer = 3.4 }: { view: View; at: (a: number, b: number) => V; from?: number; to?: number; head?: string; mark?: number; done?: number; outer?: number }) => {
  if (to - from < 0.4) return null;
  const { w, h } = CARD;
  // two cut corners at the top, two round ones below; only the part from `from` to `to` is seen
  const whole: Pt[] = [[2.6, 0], [w - 2.6, 0], [w, 2.6], [w, h - 1.6], [w - 0.5, h - 0.5], [w - 1.6, h], [1.6, h], [0.5, h - 0.5], [0, h - 1.6], [0, 2.6]];
  const shape: Pt[] = [];
  whole.forEach((p, i) => {
    const q = whole[(i + 1) % whole.length];
    if (p[1] >= from && p[1] <= to) shape.push(p);
    [from, to].sort((x, y) => (q[1] > p[1] ? x - y : y - x)).forEach((edge) => { if ((p[1] - edge) * (q[1] - edge) < 0) shape.push([p[0] + ((q[0] - p[0]) * (edge - p[1])) / (q[1] - p[1]), edge]); });
  });
  const cut = (b: number) => Math.min(to, Math.max(from, b));
  const has = (b: number, air = 0.6) => b > from + air && b < to - air;
  const across = (b: number, a0 = 1.2, a1 = w - 1.2) => (has(b) ? view.d([at(a0, b), at(a1, b)], true) : "");
  const down = (a: number, b0: number, b1: number) => (cut(b1) - cut(b0) > 0.8 ? view.d([at(a, cut(b0 + 0.2)), at(a, cut(b1 - 0.6))], true) : "");
  const words = (a: number, b: number, size: number, text: string, fill: string = INK) => {
    if (!has(b - size * 0.35, size * 0.5)) return null;
    const o = at(a, b);
    const [u, v] = [at(a + 1, b), at(a, b + 1)];
    return <g key={text} transform={view.lay(o, [u[0] - o[0], u[1] - o[1], u[2] - o[2]], [v[0] - o[0], v[1] - o[1], v[2] - o[2]])}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize={size} fill={fill}>{text}</text></g>;
  };
  const outline = view.d(shape.map(([a, b]) => at(a, b)));
  // no line where the card goes on out of sight (slot, pocket, pane)
  const isCut = (b: number) => (from > 0 && Math.abs(b - from) < 0.001) || (to < h && Math.abs(b - to) < 0.001);
  const cutSide = shape.findIndex((p, i) => isCut(p[1]) && isCut(shape[(i + 1) % shape.length][1]));
  const sides = cutSide < 0 ? outline : view.d([...shape.slice(cutSide + 1), ...shape.slice(0, cutSide + 1)].map(([a, b]) => at(a, b)), true);
  const stamp = (a: number, row: number, k: number, fill: string) => { const b = ROWS + ROW * (row + 0.5); return k > 0 && has(b, 1.2) ? <path key={`${a}${row}`} d={`${view.d([at(a, b - 0.9), at(a + 2.4, b - 0.9)], true)} ${view.d([at(a + 4.2, b - 0.9), at(a + 6.6, b - 0.9)], true)} ${view.d([at(a, b + 0.9), at(a + 2.4, b + 0.9)], true)} ${view.d([at(a + 4.2, b + 0.9), at(a + 6.6, b + 0.9)], true)}`} fill="none" {...line(1.5, fill)} opacity={k} /> : null; };
  return (
    <>
      <path d={sides} fill="none" {...line(outer)} strokeLinecap={from > 0 || to < h ? "butt" : "round"} />
      <path d={outline} fill={CREAM} />
      {cut(HEAD) - from > 0.3 && from < 2.6 && <path d={view.d([at(2.6, 0), at(w - 2.6, 0), at(w, 2.6), at(w, cut(HEAD)), at(0, cut(HEAD)), at(0, 2.6)])} fill={head} />}
      {has(5, 1.6) && <path d={view.d([at(4, 3), at(w - 4, 3), at(w - 4, 7.6), at(4, 7.6)])} fill={CREAM} {...line(0.7)} />}
      <path d={[HEAD, ROWS, ...range(6).map((i) => ROWS + ROW * (i + 1))].map((b) => across(b, 0.4, w - 0.4)).join(" ")} fill="none" {...line(0.8)} />
      <path d={[7.2, 17.6].map((a) => down(a, HEAD, h - 2)).join(" ")} fill="none" {...line(0.8)} />
      {words(12.4, 13.6, 3.5, "KOMMT", BLUE_D)}
      {words(22.6, 13.6, 3.5, "GEHT", RED_D)}
      {DAYS.map((day, i) => words(3.7, ROWS + ROW * (i + 0.5) + 1.4, 4, day))}
      {range(done).flatMap((row) => [stamp(9, row, 1, BLUE), stamp(19.4, row, row === 1 ? 0.9 : 1, BLUE)])}
      {stamp(9, TODAY, mark, BLUE)}
      <path d={sides} fill="none" {...line(1)} strokeLinecap="butt" />
    </>
  );
};

/* ---------------------------------------------------------------- rack */
const [RX, RW] = [-6, 70]; // its left edge and width
const RACK_TOP = 138;
const LIPS = [104, 80, 56, 32, 8]; // lower edges of what is seen of the cards, row by row
const COLUMNS = [RX + 4.6, RX + 35.4];
const SEEN = 20; // of a card in the rack
const HOME_PLACE = { row: 2, column: 0 };
const HEADS = [["#2FA58E", BLUE], [BLUE, "#E08A2E"], [RED, "#2FA58E"], ["#E08A2E", BLUE], ["#2FA58E", RED]];
const rackCard = (row: number, column: number, out = 0) => (a: number, b: number): V => [COLUMNS[column] + a, -6.5 + (b / CARD.h) * 2.4, LIPS[row] + SEEN - b + out];
const Pocket = ({ view, row }: { view: View; row: number }) => <Box view={view} from={[RX + 3, -10, LIPS[row] - 4.4]} to={[RX + RW - 2.8, -5.4, LIPS[row]]} tones={STEEL} faces={{ c1: INK }} outer={1.8} inner={1} />;

export const TimeclockObject: Draw = ({ t }) => {
  const appear = back(t, 0, 13);
  const view = createView({ turn: 13, pitch: 9, far: 800, look: [-11, -10, 74], at: [100, 104], zoom: 1.17 });
  const card = cardAt(t);
  const isOut = isOutAt(t);
  const mark = markAt(t);
  const rest = rackCard(HOME_PLACE.row, HOME_PLACE.column);
  // from the rack to over the slot in one bow towards us
  const cardPlace = (a: number, b: number): V => {
    const p = rest(a, b);
    const rise = (1 - card.rack) * (CARD.h - SEEN + 2);
    const goal: V = [SX - CARD.w / 2 + a, SLOT_Y, LEDGE + CARD.h - DIVE + card.high - b];
    const bow = Math.sin(card.over * Math.PI);
    const lean = bow * 0.12;
    const [da, db] = [a - CARD.w / 2, b - CARD.h / 2];
    return [p[0] + (goal[0] - p[0]) * card.over + db * lean, p[1] + (goal[1] - p[1]) * card.over - bow * 26, p[2] + rise + (goal[2] - p[2] - rise) * card.over - da * lean + bow * 5];
  };
  const isInSlot = card.over > 0.999;
  const visible = isInSlot ? Math.min(CARD.h, CARD.h - DIVE + card.high - 1.5) : CARD.h; // above the ledge
  const jolt = joltAt(t);

  /* hands */
  const minutes = minuteAt(t);
  const hand = (angle: number, tip: number, tail: number, wide: number): V[] => { const q = (angle * Math.PI) / 180; const on = (r: number, s: number): V => [DIAL[0] + Math.sin(q) * r + Math.cos(q) * s, DIAL[1] - 1.4, DIAL[2] + Math.cos(q) * r - Math.sin(q) * s]; return [on(-tail, wide * 0.7), on(tip * 0.72, wide), on(tip, 0), on(tip * 0.72, -wide), on(-tail, -wide * 0.7)]; };
  const stroke = (i: number, r0: number, r1: number) => { const q = (i * 6 * Math.PI) / 180; return view.d([[DIAL[0] + Math.sin(q) * r0, DIAL[1] - 0.8, DIAL[2] + Math.cos(q) * r0], [DIAL[0] + Math.sin(q) * r1, DIAL[1] - 0.8, DIAL[2] + Math.cos(q) * r1]], true); };

  /* pendulum behind the upper pane */
  const swing = (pendulumAt(t) * Math.PI) / 180;
  const bob: V = [CX + Math.sin(swing) * 46, UPPER + 5, 113 - Math.cos(swing) * 46];
  const pane = plate(CX - 21, 85.4, 42, 28, 2, UPPER);
  const inPane = (v: V): V => [Math.min(CX + 20, Math.max(CX - 20, v[0])), v[1], Math.min(84.4, v[2])];

  /* works behind the lower pane */
  const teeth = teethAt(t);
  const cam = camAt(t);
  const GEARS: V = [CX + 17.2, LOWER + 6, 34.6];
  const hammer = hammerAt(t);
  const tilt = ((1 - hammer) * 46 * Math.PI) / 180;
  const row = LEDGE + CARD.h - DIVE - (ROWS + ROW * (TODAY + 0.5)); // height of today's row when the card stands on its stop
  const arm = (r: number, dx = 0): V => [SX + dx, SLOT_Y - 1.6 - Math.sin(tilt) * r * 0.42, 14 + (row - 14) * (r / 22) * Math.cos(tilt * 0.8)];
  const lever = leverAt(t);
  const PIVOT: V = [CX + CW / 2, SLOT_Y + 6, 30];
  const leverOn = (r: number, dx = 5): V => { const q = ((52 - lever * 58) * Math.PI) / 180; return [PIVOT[0] + dx, PIVOT[1] - Math.cos(q) * r, PIVOT[2] + Math.sin(q) * r]; };
  const window_ = plate(CX - 27, 44, 54, 35.6, 3, LOWER);
  const rim = plate(CX - 29.4, 46.4, 58.8, 40.4, 4.6, LOWER);

  return (
    <g transform={`translate(${jolt.toFixed(3)} ${((1 - appear) * 26 - 5.5).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      {/* shadows on the wall */}
      <path d={flatPath(hull([[CX - CW / 2, 0], [CX + CW / 2 + 9, 0], [CX + CW / 2 + 9, TOP - 8], [CX - CW / 2, TOP - 8]].map(([x, z]) => view.p([x, 0, z - 8]))))} fill={INK} opacity="0.16" />
      <path d={flatPath(hull([[RX, 0], [RX + RW + 5, 0], [RX + RW + 5, RACK_TOP], [RX, RACK_TOP]].map(([x, z]) => view.p([x, 0, z - 5]))))} fill={INK} opacity="0.16" />

      {/* rack: board, sides, then the rows from top to bottom, each one stands in front of the last */}
      <path d={flatPath(hull([RX, RX + RW].flatMap((x) => [-11, 0].flatMap((y) => [0, RACK_TOP].map((z) => view.p([x, y, z]))))))} fill={INK} {...line(5)} />
      <Box view={view} from={[RX, -4, 0]} to={[RX + RW, 0, RACK_TOP]} tones={OAK} faces={{ b0: OAK_D.shade }} outer={0} inner={1.2} />
      <Box view={view} from={[RX, -11, 0]} to={[RX + RW, -3.4, LIPS[4] - 4.4]} tones={OAK} outer={0} inner={1.2} />
      <Box view={view} from={[RX, -11, 0]} to={[RX + 2.8, -3.4, RACK_TOP]} tones={OAK} outer={0} inner={1.2} />
      {LIPS.map((_, r) => (
        <React.Fragment key={r}>
          {[0, 1].map((c) => {
            if (r === HOME_PLACE.row && c === HOME_PLACE.column) return isOut ? null : <Card key={c} view={view} at={cardPlace} to={Math.min(CARD.h, SEEN + (1 - card.rack) * (CARD.h - SEEN + 2))} head={RED} mark={mark} outer={2.6} />;
            return <Card key={c} view={view} at={rackCard(r, c)} to={SEEN} head={HEADS[r][c]} done={1 + ((r + c) % 3)} outer={2.6} />;
          })}
          <Pocket view={view} row={r} />
        </React.Fragment>
      ))}
      <Box view={view} from={[RX + RW - 2.8, -11, 0]} to={[RX + RW, 0, RACK_TOP - 4]} tones={OAK} outer={0} inner={1.2} />
      <Box view={view} from={[RX, -11, RACK_TOP - 10]} to={[RX + RW, 0, RACK_TOP]} tones={OAK} outer={0} inner={1.4} />
      <path d={view.d(plate(RX + 18, RACK_TOP - 1.8, 34, 6.6, 1, -11))} fill={BRASS.light} {...line(1.2)} />
      <g transform={view.lay([RX + 35, -11, RACK_TOP - 6.9], [1, 0, 0], [0, 0, -1])}><text textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="5.6" letterSpacing="0.5" fill={INK}>KARTEN</text></g>

      {/* clock: consoles, upper case with cornice */}
      {[-24, 18].map((x) => <Box key={x} view={view} from={[CX + x, -22, -6]} to={[CX + x + 6, 0, 0]} tones={OAK_D} outer={4} inner={1.4} />)}
      <Box view={view} from={[CX - CW / 2 + 3, UPPER, LEDGE - 4]} to={[CX + CW / 2 - 3, 0, TOP - 8]} tones={OAK} />
      <Box view={view} from={[CX - CW / 2 - 1, UPPER - 3, TOP - 9]} to={[CX + CW / 2 + 1, 0, TOP - 4]} tones={OAK_D} outer={4.4} inner={1.6} />
      <Box view={view} from={[CX - CW / 2 - 4, UPPER - 6, TOP - 4]} to={[CX + CW / 2 + 4, 0, TOP]} tones={OAK} outer={4.4} inner={1.6} />
      <path d={[[-27, 60, 26], [27.4, 66, 44], [-28.4, 104, 26], [28.6, 122, 12]].map(([x, z, len]) => view.d([front(x, z), front(x + 0.5, z + len / 2), front(x, z + len)], true)).join(" ")} fill="none" {...line(1, OAK.shade)} />

      {/* dial */}
      <Turned3 view={view} foot={[DIAL[0], UPPER, DIAL[2]]} axis={[0, -1, 0]} shape={[[0, DIAL_R + 2.6], [2.4, DIAL_R + 1.4]]} tones={BRASS} outer={3.6} inner={1.6} n={80} />
      <path d={view.d(circle([DIAL[0], UPPER - 2.4, DIAL[2]], DIAL_R - 0.8, 80))} fill={CREAM} {...line(1.6)} />
      <path d={range(60).filter((i) => i % 5).map((i) => stroke(i, 17, 18.4)).join(" ")} fill="none" {...line(0.7)} />
      <path d={range(12).map((i) => stroke(i * 5, i % 3 ? 14.8 : 13.6, 18.4)).join(" ")} fill="none" {...line(2.1)} strokeLinecap="butt" />
      <path d={view.d(circle([DIAL[0], DIAL[1] - 0.8, DIAL[2]], 11, 72))} fill="none" {...line(0.7, GREY)} />
      <path d={view.d(hand(240 + minutes / 2, 10.2, 3, 1.6))} fill={INK} {...line(1)} />
      <path d={view.d(hand(minutes * 6, 16, 4, 1.1))} fill={INK} {...line(0.8)} />
      <path d={view.d(circle([DIAL[0], DIAL[1] - 1.6, DIAL[2]], 1.9, 16))} fill={BRASS.fill} {...line(1)} />
      <path d={view.d(range(10).map((i) => { const q = 3.6 + i * 0.1; return [DIAL[0] + Math.cos(q) * 12.2, DIAL[1] - 2, DIAL[2] - Math.sin(q) * 12.2]; }), true)} fill="none" {...line(2.4, PAPER)} opacity="0.85" />

      {/* pane with the pendulum */}
      <path d={view.d(pane)} fill={DARK} {...line(2.4)} />
      <path d={view.d([inPane([CX + Math.sin(swing) * 27, UPPER + 5, 84.4]), bob], true)} fill="none" {...line(3)} />
      <path d={view.d([inPane([CX + Math.sin(swing) * 27, UPPER + 5, 84.4]), bob], true)} fill="none" {...line(1.4, BRASS.fill)} />
      <Turned3 view={view} foot={bob} axis={[0, -1, 0]} shape={[[0, 6.6], [1.4, 6.8], [2.4, 5]]} tones={BRASS} outer={2.2} inner={1} />
      <path d={view.d([front(-18, 61.4), front(-8.4, 84), front(-3.4, 84), front(-13, 61.4)])} fill={PAPER} opacity="0.14" />
      <path d={view.d(pane)} fill="none" {...line(2.4)} />

      {/* lower case; its lid slopes a little to the slot */}
      <Loft view={view} rings={[CX - CW / 2, CX + CW / 2].map((x) => [[LOWER, 2], [LOWER + 1, 0], [0, 0], [0, LEDGE + 3], [UPPER, LEDGE + 3], [LOWER + 2, LEDGE], [LOWER, LEDGE - 2]].map(([y, z]): V => [x, y, z]))} tones={OAK} crease={50} inner={1.6} />
      <Box view={view} from={[CX - CW / 2 - 1.4, LOWER - 1.4, 0]} to={[CX + CW / 2 + 1.4, -1, 4]} tones={OAK_D} outer={3.6} inner={1.4} />
      {/* brass funnel of the slot */}
      <path d={view.d([[SX - 18, SLOT_Y - 4.6, LEDGE + 1.3], [SX + 18, SLOT_Y - 4.6, LEDGE + 1.3], [SX + 18, SLOT_Y + 4.6, LEDGE + 1.9], [SX - 18, SLOT_Y + 4.6, LEDGE + 1.9]])} fill={BRASS.fill} {...line(1.6)} />
      <path d={view.d([[SX - 15.6, SLOT_Y - 1.8, LEDGE + 1.4], [SX + 15.6, SLOT_Y - 1.8, LEDGE + 1.4], [SX + 15.6, SLOT_Y + 1.8, LEDGE + 1.6], [SX - 15.6, SLOT_Y + 1.8, LEDGE + 1.6]])} fill={INK} />

      {/* works: brass frame, wheels, type wheels, the lower end of the card, hammer */}
      <path d={view.d(rim)} fill={BRASS.fill} {...line(2)} />
      <path d={view.d(window_)} fill={DARK} {...line(1.6)} />
      <path d={view.d([[CX - 25, LOWER + 1, 40.4], [CX + 25, LOWER + 1, 40.4]], true)} fill="none" {...line(1, "#5B4436")} />
      <Wheel view={view} o={GEARS} r={6.1} teeth={12} turn={teeth * 30} />
      <Wheel view={view} o={[GEARS[0] + 0.4, GEARS[1], GEARS[2] - 10.3]} r={4.2} teeth={8} turn={-teeth * 45 + 10} tones={STEEL} holes={3} />
      {/* cam on the shaft of the lever: once round for every stamp */}
      <path d={view.d(range(30).map((i): V => { const q = (i / 30) * 2 * Math.PI - (cam * Math.PI) / 180; const r = 2.6 + 2.2 * (i / 30); return [GEARS[0] + Math.cos(q) * r, LOWER + 4, 14.2 + Math.sin(q) * r]; }))} fill={BRASS.light} {...line(1.1)} />
      <path d={view.d(circle([GEARS[0], LOWER + 3.8, 14.2], 1.2, 14))} fill={BRASS.shade} {...line(0.7)} />
      {isInSlot && <Card view={view} at={cardPlace} from={Math.max(0, visible + 11.5)} mark={mark} outer={2} />}
      {[-1, 1].map((s) => <Box key={s} view={view} from={[SX + s * 15.4 - 0.9, SLOT_Y - 2, 11]} to={[SX + s * 15.4 + 0.9, SLOT_Y - 1, 43]} tones={STEEL} outer={1.8} inner={0.7} />)}
      <Box view={view} from={[SX - 16.4, SLOT_Y - 2, 9.6]} to={[SX + 16.4, SLOT_Y + 1, 11.8]} tones={STEEL} faces={{ c1: INK }} outer={1.8} inner={0.7} />
      <Rod view={view} from={arm(0)} to={arm(20)} r={1.1} tones={STEEL} outer={2} inner={0} />
      <Cuboid view={view} at={(a, b, c) => { const p = arm(22, a - 6.4); return [p[0], p[1] - 2.4 + b, p[2] - 2.6 + c]; }} size={[12.8, 2.4, 5.2]} tones={{ fill: "#5A6270", shade: "#343A46", light: "#8D97A8" }} outer={2} inner={0.9} />
      <path d={view.d(circle(arm(0), 1.8, 14))} fill={BRASS.fill} {...line(1)} />
      <path d={view.d([[CX - 23, LOWER, 24], [CX - 10, LOWER, 42.6], [CX - 5, LOWER, 42.6], [CX - 23, LOWER, 17]])} fill={PAPER} opacity="0.13" />
      <path d={view.d(window_)} fill="none" {...line(1.6)} />
      {[[-27.2, 44.2], [27.2, 44.2], [-27.2, 8.2], [27.2, 8.2]].map(([x, z]) => <path key={`${x}${z}`} d={view.d(circle([CX + x, LOWER - 0.4, z], 0.9, 10))} fill={BRASS.shade} {...line(0.6)} />)}

      {/* lever at the right side */}
      <Turned3 view={view} foot={PIVOT} axis={[1, 0, 0]} shape={[[0, 5], [2.4, 5], [2.5, 2.6], [6.4, 2.6]]} tones={BRASS} outer={3} inner={1.1} n={24} />
      <Rod view={view} from={leverOn(0)} to={leverOn(23)} r={1.5} tones={STEEL} outer={3} inner={0} />
      <Turned3 view={view} foot={leverOn(21)} axis={[0, leverOn(1)[1] - leverOn(0)[1], leverOn(1)[2] - leverOn(0)[2]]} shape={[[0, 1.8], [1.2, 3.2], [4, 3.9], [6.8, 3.2], [8, 1.6]]} tones={{ fill: "#3C414B", shade: "#23262D", light: "#7B8494" }} outer={3} inner={0} n={44} />

      {isOut && card.over < 1 && <path d={view.d([[0, 0], [CARD.w, 0], [CARD.w, CARD.h], [0, CARD.h]].map(([a, b]): V => { const p = cardPlace(a, b); return [p[0] + 5, Math.min(-11, p[1] + 16), p[2] - 7]; }))} fill={INK} opacity={0.16} />}
      {/* the card on its way, and the part of it that stands out of the slot */}
      {isOut && <Card view={view} at={cardPlace} to={visible} mark={mark} outer={3.4} />}
      {isOut && isInSlot && visible < CARD.h && (
        <>
          <path d={view.d([[SX - 15.6, SLOT_Y, LEDGE + 1.5], [SX + 15.6, SLOT_Y, LEDGE + 1.5], [SX + 15.6, SLOT_Y - 1.8, LEDGE + 1.4], [SX - 15.6, SLOT_Y - 1.8, LEDGE + 1.4]])} fill={INK} />
          <path d={view.d([[SX - 18, SLOT_Y - 4.6, LEDGE + 1.3], [SX + 18, SLOT_Y - 4.6, LEDGE + 1.3], [SX + 18, SLOT_Y - 1.8, LEDGE + 1.4], [SX - 18, SLOT_Y - 1.8, LEDGE + 1.4]])} fill={BRASS.fill} {...line(1.2)} />
        </>
      )}
    </g>
  );
};
