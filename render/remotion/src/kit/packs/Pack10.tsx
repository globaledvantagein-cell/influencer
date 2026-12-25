import React, { useId } from "react";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { blend, soft } from "./softMotion";
import { chargeAt, FALL, fanTurnAt, grownAt, heightAt, layoutOf, liveAt, type Part, type Point, segmentsAt, TIME as BOARD, type Trace } from "./pack10Circuit";
import { bitAt, BITS, BODIES, FROM, heapOf, type Kind, type Piece, pieceAt, punchesOf, SAVED } from "./pack10Media";
import { FLIES, flightAt, hopAt, humAt, loadsOf, morseOf, offsetAt, placeOn, plantedAt, pointOn, type Pole, type Scene, sceneOf, sincePassed, type Span, type Spot, START } from "./pack10Network";
import { pageOf, pageOfObject } from "./pack10Page";
import { type Cable, catAt, fanAt as fanSpin, laidAt, type Lead, PLUGGED, pushedAt, type Rack, rollAt, sceneOf as rackSceneOf, swapAt, TIME as SWAP, U as U_HIGH, type Unit, WIDE as RACK_WIDE, worksAt } from "./pack10Rack";
import { chadAt, fedAt, GLYPHS, HALF, keyAt, PITCH, ROWS as KEY_ROWS, runs, settingOf, signOf, speedAt, spotOn, type Tape, TIME as TAPE } from "./pack10Tape";

/**
 * Data you can touch. Laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const fine = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${fine(x - rx)} ${fine(y)}a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(rx * 2)} 0a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(-rx * 2)} 0Z`;
const block = (x: number, y: number, wide: number, tall: number, r = 0) => {
  const c = Math.min(r, wide / 2, tall / 2);
  return `M${fine(x + c)} ${fine(y)}h${fine(wide - 2 * c)}q${fine(c)} 0 ${fine(c)} ${fine(c)}v${fine(tall - 2 * c)}q0 ${fine(c)} ${fine(-c)} ${fine(c)}h${fine(2 * c - wide)}q${fine(-c)} 0 ${fine(-c)} ${fine(-c)}v${fine(2 * c - tall)}q0 ${fine(-c)} ${fine(c)} ${fine(-c)}Z`;
};
const LABEL = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle" } as const;

/* ------------------------------------------------------------------ CircuitTrace */
const GOLD = { rim: "#8A5710", body: "#E3A233", light: "#FFE2A0" };
const LIVE = "#1F6FEB";
const LAMPS = [["#22A05A", "#9BF0BE", "#0F6B39"], ["#F5A300", "#FFE48A", "#9C6200"], ["#1F6FEB", "#A9CDFF", "#1148A5"], ["#DD1F26", "#FFB0AE", "#8F1218"]] as const;
const BANDS = [["#8B4A1C", "#141414", "#DD1F26", "#E3A233"], ["#F5A300", "#7A3FA0", "#8B4A1C", "#E3A233"], ["#DD1F26", "#DD1F26", "#141414", "#E3A233"], ["#22A05A", "#1F6FEB", "#F5A300", "#E3A233"]];

/** Copper on the board and the current in it. Traces that are complete share one path: a dash pattern starts anew in each of them. */
const Traces: React.FC<{ traces: Trace[]; t: number; wide: number }> = ({ traces, t, wide }) => {
  const seen = traces.map((trace) => ({ ...trace, grown: grownAt(trace, t), lit: liveAt(trace, t), flows: soft(t - trace.live - trace.long / trace.runs, 0, 18) })).filter((trace) => trace.grown > 0);
  const bundle = (lengthOf: (s: (typeof seen)[number]) => number) => {
    const begun = seen.filter((s) => lengthOf(s) > 0);
    const whole = begun.filter((s) => lengthOf(s) >= s.long).map((s) => s.d).join("");
    // a line that begins is thin, or its round end would be there at once
    return { lines: [...(whole ? [{ d: whole, dash: undefined, k: 1 }] : []), ...begun.filter((s) => lengthOf(s) < s.long).map((s) => ({ d: s.d, dash: `${fine(lengthOf(s))} 2000`, k: Math.min(1, lengthOf(s) / 12) }))] };
  };
  const [copper, current] = [bundle((s) => s.grown), bundle((s) => s.lit)];
  const draw = (lines: typeof copper.lines, stroke: string, strokeWidth: number, more: React.SVGProps<SVGPathElement> = {}) => lines.map(({ d, dash, k }, i) => <path key={i} d={d} stroke={stroke} strokeWidth={fine(strokeWidth * k)} strokeDasharray={dash} {...more} />);
  const flowing = [{ opacity: 1, d: seen.filter(({ flows }) => flows >= 1).map(({ d }) => d).join("") }, ...seen.filter(({ flows }) => flows > 0 && flows < 1).map(({ d, flows }) => ({ opacity: flows, d }))];
  return (
    <g fill="none">
      {draw(copper.lines, GOLD.rim, wide)}
      {draw(copper.lines, GOLD.body, wide * 0.6)}
      {draw(copper.lines, GOLD.light, wide * 0.17, { transform: `translate(${fine(-wide * 0.1)} ${fine(-wide * 0.13)})` })}
      {draw(current.lines, LIVE, wide * 1.9, { opacity: 0.2 })}
      {draw(current.lines, LIVE, wide * 0.66)}
      {flowing.map(({ d, opacity }, i) => d && <path key={i} d={d} stroke="#CFE0FB" strokeWidth={wide * 0.34} strokeDasharray="3 11" strokeDashoffset={fine(-t * 0.9)} opacity={opacity.toFixed(3)} />)}
    </g>
  );
};
/** A solder joint: flux ring, tin with a sharp highlight. It flows out once the part lies on it. */
const Solder: React.FC<{ at: Point[]; r: number; age: number }> = ({ at, r, age }) => {
  const grown = r * soft(age, FALL - 6, FALL + 18);
  if (grown <= 0) return null;
  return (
    <>
      <path d={at.map(([x, y]) => ellipse(x, y, grown)).join("")} fill="#C3CEE1" stroke={INK} strokeWidth={fine(Math.min(1.1, grown))} />
      <path d={at.map(([x, y]) => ellipse(x - r * 0.28, y - r * 0.3, grown * 0.34)).join("")} fill="#fff" />
    </>
  );
};
const Resistor: React.FC<{ tone: number }> = ({ tone }) => (
  <>
    <path d="M-20 0H20" stroke={INK} strokeWidth="3.2" /><path d="M-19 0H19" stroke="#C3CEE1" strokeWidth="1.5" />
    <path d="M-12 -4.500Q-12 -6 -9.500 -6Q-7 -6 -6 -4.800H6Q7 -6 9.500 -6Q12 -6 12 -4.500V4.500Q12 6 9.500 6Q7 6 6 4.800H-6Q-7 6 -9.500 6Q-12 6 -12 4.500Z" fill={tone % 2 ? "#7CB8D9" : "#E9D2A4"} stroke={INK} strokeWidth="1.8" />
    {BANDS[tone % 4].map((color, i) => <path key={i} d={`M${[-9, -3.6, 0.6, 9][i]} ${i % 3 ? -4.2 : -5.2}V${i % 3 ? 4.2 : 5.2}`} stroke={color} strokeWidth="2.3" strokeLinecap="butt" />)}
    <path d="M-10.500 -3.400Q-9 -4.200 -7 -3.200H7Q9 -4.200 10.500 -3.400" fill="none" stroke="#fff" strokeWidth="1.3" opacity="0.75" />
  </>
);
/** An electrolytic capacitor from above: sleeve with the stripe at its minus side, aluminium top with the scored cross that lets steam out. */
const Can: React.FC<{ tone: number; charge: number }> = ({ tone, charge }) => (
  <>
    <circle r="11.500" fill={tone % 3 === 1 ? "#20304F" : "#1554C0"} stroke={INK} strokeWidth="1.9" />
    <path d="M7.800 -7.800A11 11 0 0 1 7.800 7.800L5.800 5.800A8.200 8.200 0 0 0 5.800 -5.800Z" fill="#CFE0FB" />
    <circle r="8.200" fill="#DDE3EE" stroke={INK} strokeWidth="1.1" />
    <path d="M-7.200 2.600A7.600 7.600 0 0 0 5.400 5.200L3.900 3.700A5.500 5.500 0 0 1 -5.200 1.800Z" fill="#A9B5CB" />
    <path d="M-4.600 -4.600L4.600 4.600M4.600 -4.600L-4.600 4.600" stroke="#7C89A3" strokeWidth="1.2" />
    <path d="M-5.800 -2.600A6.400 6.400 0 0 1 -1.500 -6.200" fill="none" stroke="#fff" strokeWidth="1.5" />
    {charge > 0 && <path d={ellipse(0, 0, 14.5)} fill="none" stroke={LIVE} strokeWidth="1.8" strokeDasharray={`${fine(charge * 91)} 100`} opacity="0.8" />}
  </>
);
const Lamp: React.FC<{ tone: number; on: number }> = ({ tone, on }) => {
  const [body, light, dark] = LAMPS[tone % 4];
  return (
    <>
      {on > 0 && <circle r={fine(9 + 7 * on)} fill={body} opacity={fine(0.34 * on)} />}
      {on > 0.3 && <path opacity={soft(on, 0.3, 0.7).toFixed(3)} d={range(8).map((i) => { const a = (i / 8) * Math.PI * 2 + 0.39; const [c, s] = [Math.cos(a), Math.sin(a)]; return `M${fine(c * 11.5)} ${fine(s * 11.5)}L${fine(c * (11.5 + 8.4 * (on - 0.3)))} ${fine(s * (11.5 + 8.4 * (on - 0.3)))}`; }).join("")} stroke={body} strokeWidth="1.9" />}
      <path d="M-5.500 5.500A7.800 7.800 0 1 1 5.500 5.500Z" fill={dark} stroke={INK} strokeWidth="1.8" />
      <circle r="5.600" fill={blend(dark, body, soft(on, 0, 0.4))} /><circle r="5.600" fill={light} opacity={fine(0.12 + on * 0.75)} />
      <path d="M-1.600 1.800V-1.600L1.800 -.4V2" fill="none" stroke={INK} strokeWidth=".9" opacity={fine(0.6 - on * 0.5)} />
      <path d="M-4.200 -1.400A4.500 4.500 0 0 1 -.8 -4.300" fill="none" stroke="#fff" strokeWidth="1.500" />
    </>
  );
};
const Chip: React.FC<{ wide?: number; tall?: number; pins?: number; name?: string }> = ({ wide = 26, tall = 18, pins = 5, name }) => {
  const at = range(pins).map((i) => ((i + 0.5) / pins - 0.5) * (wide - 4));
  return (
    <>
      <path d={at.map((x) => `M${fine(x)} ${-tall / 2 - 4.5}V${tall / 2 + 4.5}`).join("")} stroke={INK} strokeWidth="3.4" strokeLinecap="butt" />
      <path d={at.map((x) => `M${fine(x)} ${-tall / 2 - 3.8}V${tall / 2 + 3.8}`).join("")} stroke="#C3CEE1" strokeWidth="1.700" strokeLinecap="butt" />
      <path d={block(-wide / 2, -tall / 2, wide, tall, 2)} fill="#22304E" stroke={INK} strokeWidth="1.9" />
      <path d={`M${-wide / 2 + 2} ${-tall / 2 + 2.2}H${wide / 2 - 2}`} stroke="#6E83AE" strokeWidth="1.4" />
      <path d={`M${-wide / 2} -3A3 3 0 0 1 ${-wide / 2} 3Z`} fill="#0C1628" /><circle cx={-wide / 2 + 5.5} cy={tall / 2 - 4} r="1.300" fill="#8FA2C6" />
      {name ? <text y={fine(tall * 0.17)} fontSize={fine(tall * 0.46)} fill="#fff" letterSpacing=".6" {...LABEL}>{name}</text> : <path d={`M${-wide * 0.2} -1.500H${wide * 0.34}M${-wide * 0.2} 2.500H${wide * 0.2}`} stroke="#8FA2C6" strokeWidth="1.300" />}
    </>
  );
};
const Crystal = () => (
  <>
    <path d={block(-14, -7, 28, 14, 7)} fill="#8E9CB8" stroke={INK} strokeWidth="1.900" /><path d={block(-11.500, -5, 23, 9.500, 4.700)} fill="#DDE3EE" />
    <path d="M-8.500 -3H5" stroke="#fff" strokeWidth="1.400" /><text y="2.800" fontSize="6.600" fill="#47536D" {...LABEL}>16.000</text>
  </>
);
/** A ring core wound with copper wire. */
const Coil = () => (
  <>
    <circle r="12" fill="#3E4A63" stroke={INK} strokeWidth="1.900" /><circle r="4.600" fill="#EEF0F6" stroke={INK} strokeWidth="1.500" />
    {([["#7A3A0C", 3.4], ["#D9772B", 2.1]] as const).map(([color, wide]) => <path key={color} d={range(12).map((i) => { const a = (i / 13.5) * Math.PI * 2 + 0.6; return `M${fine(Math.cos(a) * 4.8)} ${fine(Math.sin(a) * 4.8)}L${fine(Math.cos(a + 0.16) * 12.4)} ${fine(Math.sin(a + 0.16) * 12.4)}`; }).join("")} stroke={color} strokeWidth={wide} />)}
  </>
);
const PADS: Record<Part["kind"], Point[]> = { resistor: [[-19, 0], [19, 0]], can: [], led: [[-9, 4], [9, 4]], chip: [], crystal: [[-17, 0], [17, 0]], via: [], coil: [[-12, 9], [12, 9]] };
/** Outline of a part on the board, `k` times its size: for its shadow and for the field printed under it. */
const outlineOf = ({ kind, x, y, turn }: Part, k: number) => {
  const boxes: Partial<Record<Part["kind"], [number, number, number]>> = { resistor: [24, 12, 4], chip: [28, 24, 2], crystal: [28, 14, 7] };
  const box = boxes[kind];
  if (kind === "via" || k <= 0.01) return "";
  if (!box) return ellipse(x, y, { can: 12, led: 8, coil: 12.5 }[kind as "can" | "led" | "coil"] * k);
  const [wide, tall] = turn ? [box[1], box[0]] : box;
  return block(x - (wide * k) / 2, y - (tall * k) / 2, wide * k, tall * k, box[2] * k);
};
/** What lies flat on the board: the printed fields (they grow just before the part comes) and the shadows of the parts, close under those that lie. */
const Print: React.FC<{ parts: Part[]; t: number }> = ({ parts, t }) => (
  <>
    <path d={parts.map((part) => outlineOf(part, part.k * 1.18 * soft(t - part.born, -28, -2))).join("")} fill="#fff" stroke="#8FA0BF" strokeWidth="1.300" strokeDasharray="3 2.400" />
    <path d={parts.filter((part) => t > part.born).map((part) => { const up = heightAt(t - part.born); return outlineOf({ ...part, x: part.x + (2.4 + up * 0.55) * part.k, y: part.y + (3 + up * 0.75) * part.k }, part.k * soft(t - part.born, 0, 18)); }).join("")} fill={INK} opacity="0.2" />
  </>
);
/** A part comes down on its place: the nearer to the eye, the bigger, and its shadow runs in under it. */
const Placed: React.FC<{ part: Part; t: number }> = ({ part: { kind, x, y, k, turn, born, live, tone, tag, isTagAbove }, t }) => {
  const age = t - born;
  if (kind === "via") {
    const grown = soft(age, -20, 8);
    return <g transform={`translate(${fine(x)} ${fine(y)}) scale(${(grown * k).toFixed(3)})`}><circle r="6" fill={GOLD.body} stroke={GOLD.rim} strokeWidth="1.600" /><circle r="2.500" fill="#4A3410" /><path d="M-3.900 -1.500A4.200 4.200 0 0 1 -1 -4" fill="none" stroke={GOLD.light} strokeWidth="1.300" /></g>;
  }
  // the board is printed before the parts come: a white field with the outline and the number of the part
  const print = soft(age, -28, -8);
  const up = heightAt(age);
  const on = chargeAt(t - live);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} opacity={print}>
      <g transform={`rotate(${turn})`}>
        <Solder at={PADS[kind]} r={3.6} age={age} />
      </g>
      <text x={turn ? -13 : 0} y={turn ? 3 : isTagAbove ? (kind === "chip" || kind === "can" ? -19 : -14.5) : 23} fontSize="8.500" fill="#6A7DA3" {...LABEL}>{tag}</text>
      {age > 0 && (
          <g transform={`rotate(${fine(turn + up * 0.5 * (tone % 2 ? 1 : -1))}) scale(${(1 + up * 0.012).toFixed(4)})`} opacity={soft(age, 0, 14).toFixed(3)}>
            {kind === "resistor" && <Resistor tone={tone} />}
            {kind === "can" && <Can tone={tone} charge={on} />}
            {kind === "led" && <Lamp tone={tone >> 1} on={on * (0.86 + 0.14 * Math.sin(t * 0.055 - y * 0.05))} />}
            {kind === "chip" && <Chip />}
            {kind === "crystal" && <Crystal />}
            {kind === "coil" && <Coil />}
          </g>
      )}
    </g>
  );
};
const SEGMENTS = ["M-4.600 -10.500H4.600", "M6 -9V-1.500", "M6 1.500V9", "M-4.600 10.500H4.600", "M-6 1.500V9", "M-6 -9V-1.500", "M-4.600 0H4.600"];
const Display: React.FC<{ at: Point; t: number; born: number }> = ({ at: [x, y], t, born }) => {
  const up = heightAt(t - born);
  const words = segmentsAt(t);
  const lit = soft(t - BOARD.live - 6, 0, 16);
  const all = (isOn: boolean) => words.map((bits, i) => <path key={i} d={SEGMENTS.filter((_, q) => ((bits >> q) & 1) === (isOn ? 1 : 0)).join("")} transform={`translate(${-28 + i * 18.7} 0) skewX(-6)`} />);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`} opacity={soft(t - born, 0, 14).toFixed(3)}>
      <path d={block(-42, -20, 84, 40, 3)} fill={INK} opacity="0.2" transform={`translate(${fine(3 + up * 0.55)} ${fine(4 + up * 0.75)})`} />
      <g transform={`scale(${(1 + up * 0.012).toFixed(3)})`}>
        <path d={range(9).map((i) => `M${-34 + i * 8.5} -23V23`).join("")} stroke={INK} strokeWidth="4" strokeLinecap="butt" /><path d={range(9).map((i) => `M${-34 + i * 8.5} -22.200V22.200`).join("")} stroke="#C3CEE1" strokeWidth="2" strokeLinecap="butt" />
        <path d={block(-42, -20, 84, 40, 3)} fill="#2A3550" stroke={INK} strokeWidth="2.200" />
        <path d={block(-38.500, -16.500, 77, 33, 2)} fill="#141B2D" /><path d="M-40 -18H40" stroke="#6E83AE" strokeWidth="1.500" />
        <g fill="none" stroke="#3A3142" strokeWidth="3">{all(false)}</g>
        <g fill="none" stroke="#FF5A3C" strokeWidth="6.500" opacity={fine(0.28 * lit)}>{all(true)}</g>
        <g fill="none" stroke="#FF6A48" strokeWidth="3.100" opacity={lit.toFixed(3)}>{all(true)}</g>
        <path d="M-38 15L-26 -16H-14L-26 15Z" fill="#fff" opacity="0.07" />
      </g>
    </g>
  );
};
const Battery: React.FC<{ at: Point; t: number; born: number }> = ({ at: [x, y], t, born }) => {
  const up = heightAt(t - born);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`} opacity={soft(t - born, -20, 0).toFixed(3)}>
      <circle r="31" fill="#fff" stroke="#8FA0BF" strokeWidth="1.300" strokeDasharray="4 3" />
      <path d="M-30 -9H-23V9H-30ZM30 -9H23V9H30Z" fill={GOLD.body} stroke={GOLD.rim} strokeWidth="1.600" />
      {t > born && <g opacity={soft(t - born, 0, 14).toFixed(3)}>
        <circle cx={fine(3 + up * 0.55)} cy={fine(4 + up * 0.75)} r="27" fill={INK} opacity="0.2" />
        <g transform={`scale(${(1 + up * 0.012).toFixed(3)}) rotate(${fine(-8 + up)})`}>
          <circle r="26" fill="#8E9CB8" stroke={INK} strokeWidth="2.200" /><circle r="23" fill="#C3CEE1" />
          <circle r="20.500" fill="#E9EEF7" stroke="#8E9CB8" strokeWidth="1.300" />
          <path d="M-17 -10A20 20 0 0 1 9 -18L-4 18A20 20 0 0 1 -14 13Z" fill="#fff" opacity="0.7" />
          <path d="M0 -14V-4M-5 -9H5" stroke="#47536D" strokeWidth="2.600" /><text y="11" fontSize="13" fill="#47536D" {...LABEL}>3 V</text>
        </g>
      </g>}
      <path d="M-34 -6.500H-19Q-16 0 -19 6.500H-34ZM34 -6.500H19Q16 0 19 6.500H34Z" fill="#DDE3EE" stroke={INK} strokeWidth="1.700" />
      <path d="M-32 -4H-21M22 -4H32" stroke="#fff" strokeWidth="1.500" />
    </g>
  );
};
/** The switch is pushed over slowly; its field turns green on the way. */
const SlideSwitch: React.FC<{ at: Point; t: number }> = ({ at: [x, y], t }) => {
  const over = soft(t, BOARD.power - 20, BOARD.power + 6);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`} opacity={soft(t, 18, 36).toFixed(3)}>
      <path d={block(-19, -8, 42, 22, 3)} fill={INK} opacity="0.18" />
      <path d={block(-21, -11, 42, 22, 3)} fill="#C3CEE1" stroke={INK} strokeWidth="2" /><path d="M-18 -8.300H18" stroke="#fff" strokeWidth="1.500" />
      <path d={block(-14, -5.500, 28, 11, 2)} fill={blend("#7C89A3", "#22A05A", soft(over, 0.3, 0.9))} stroke={INK} strokeWidth="1.500" />
      <path d={block(-14 + over * 14, -8, 14, 16, 2)} fill="#22304E" stroke={INK} strokeWidth="1.700" /><path d={range(3).map((i) => `M${fine(-10.5 + over * 14 + i * 3.5)} -5V5`).join("")} stroke="#8FA2C6" strokeWidth="1.300" />
      <text y="23" fontSize="8.500" fill="#6A7DA3" {...LABEL}>ON</text>
    </g>
  );
};

/** The pin strip the object stands on: both arms of the loop begin here. */
const Dock: React.FC<{ t: number; on: number }> = ({ t, on }) => {
  const come = soft(t, 0, 28);
  const pins = range(15).map((i) => 37 + i * 9);
  return (
    <g transform={`translate(100 0) scale(${come.toFixed(3)} 1) translate(-100 0)`}>
      <path d={block(29, 184, 148, 21, 3)} fill={INK} opacity="0.18" />
      <path d={pins.map((x) => `M${x} 179V206`).join("")} stroke={GOLD.rim} strokeWidth="4.200" /><path d={pins.map((x) => `M${x} 179.500V205.500`).join("")} stroke={GOLD.body} strokeWidth="2.400" />
      <path d={block(26, 181, 148, 21, 3)} fill="#22304E" stroke={INK} strokeWidth="2.200" /><path d="M29 183.500H171" stroke="#6E83AE" strokeWidth="1.700" />
      <path d={pins.map((x) => block(x - 2.6, 188.5, 5.2, 8, 1)).join("")} fill="#0C1628" /><path d={pins.map((x) => `M${x} 190.500V194.500`).join("")} stroke={blend(GOLD.body, "#6FA3F7", on)} strokeWidth="2.200" />
    </g>
  );
};
/** A small fan: it runs up once there is current, and turns too fast to see its blades. */
const Fan: React.FC<{ at: Point; t: number; born: number }> = ({ at: [x, y], t, born }) => {
  const up = heightAt(t - born);
  const turn = fanTurnAt(t - BOARD.live - 8);
  const fast = soft(t, BOARD.live + 14, BOARD.live + 84);
  const blades = range(7).map((i) => { const a = (i / 7) * Math.PI * 2 + turn; const spot = (r: number, w: number) => `${fine(Math.cos(a + w) * r)} ${fine(Math.sin(a + w) * r)}`; return `M${spot(6, -0.3)}Q${spot(13, -0.15)} ${spot(18.5, 0.25)}L${spot(18, 0.85)}Q${spot(12, 0.6)} ${spot(6, 0.4)}Z`; }).join("");
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`} opacity={soft(t - born, 0, 14).toFixed(3)}>
      <path d={block(-24, -24, 48, 48, 6)} fill={INK} opacity="0.2" transform={`translate(${fine(3 + up * 0.55)} ${fine(4 + up * 0.75)})`} />
      <g transform={`scale(${(1 + up * 0.012).toFixed(3)})`}>
        <path d={block(-24, -24, 48, 48, 6)} fill="#47536D" stroke={INK} strokeWidth="2.200" /><path d="M-19 -21.500H19M-21.500 -19V19" stroke="#8FA2C6" strokeWidth="1.500" />
        <circle r="20.500" fill="#141B2D" stroke={INK} strokeWidth="1.600" />
        <path d={blades} fill="#8FA2C6" stroke={INK} strokeWidth="1.200" opacity={fine(1 - fast * 0.45)} />
        <g fill="none" stroke="#C6D3EC" opacity={fine(fast * 0.5)}>{[10, 14, 17.5].map((r, i) => <path key={r} d={`M${r} 0A${r} ${r} 0 1 1 0 ${-r}`} strokeWidth="1.800" transform={`rotate(${fine((turn * 57.3 * 0.31 + i * 130) % 360)})`} />)}</g>
        <circle r="6.800" fill="#DDE3EE" stroke={INK} strokeWidth="1.700" /><path d="M-3.600 -1.500A4 4 0 0 1 0 -4" fill="none" stroke="#fff" strokeWidth="1.500" />
        <path d={[-1, 1].flatMap((a) => [-1, 1].map((b) => ellipse(a * 19.5, b * 19.5, 2.3))).join("")} fill="#C3CEE1" stroke={INK} strokeWidth="1.100" />
      </g>
    </g>
  );
};

/** The page is a white circuit board, the object its heart: traces grow out of it, parts fall into place, the current stops at a gap, the missing part closes it. */
export const CircuitTrace: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { loop, bus, rays, fan, parts, battery, switch: key, gap, display, lamps, holes, fanAt, starts } = layoutOf(page);
  const missing = t - BOARD.gap + FALL - 2;
  const closed = soft(t, BOARD.live - 4, BOARD.live + 14);
  // it hangs over its place for a moment, then it is let down
  const waits = 1 - soft(missing, -8, 22);
  const hover = heightAt(missing) + Math.sin(t * 0.09) * 4 * waits;
  const come = soft(t, 44, 68);
  const ring = ramp(t, BOARD.gap - 6, BOARD.gap + 34);
  const glow = chargeAt(t - BOARD.live - 34, 13);
  const pads = [-1, 1].map((side) => block(gap[0] + side * 34 - 6, gap[1] - 8, 12, 16, 2)).join("");
  const wait = 0.5 - 0.5 * Math.cos(Math.max(0, t - BOARD.power - 8) * 0.13);
  return (
      <Full opacity={seen}>
        <defs>
          <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="100" cy="102" r="128"><stop offset="0.35" stopColor="#6FA3F7" stopOpacity="0.55" /><stop offset="0.75" stopColor="#6FA3F7" stopOpacity="0.16" /><stop offset="1" stopColor="#6FA3F7" stopOpacity="0" /></radialGradient>
        </defs>
        <g transform={page.to}><g transform={page.object}><circle cx="100" cy="102" r="128" fill={`url(#${id}g)`} opacity={glow.toFixed(3)} /></g></g>
        <g transform={page.to}>
        {holes.map(([x, y], i) => <g key={i} opacity={soft(t, 6 + i * 3, 26 + i * 3).toFixed(3)}><circle cx={x} cy={y} r="11" fill={GOLD.body} stroke={GOLD.rim} strokeWidth="1.800" /><circle cx={x} cy={y} r="6.500" fill="#B9C3D8" stroke={GOLD.rim} strokeWidth="1.300" /><path d={`M${x - 8.6} ${y - 1}A8.700 8.700 0 0 1 ${x - 1} ${y - 8.6}`} fill="none" stroke={GOLD.light} strokeWidth="1.700" /></g>)}
        <Traces traces={isLite ? rays : [...bus, ...rays]} t={t} wide={3.4} />
        <Traces traces={fan} t={t} wide={3} />
        <Traces traces={loop} t={t} wide={5.4} />
        <Print parts={parts} t={t} />
        {parts.map((part, i) => <Placed key={i} part={part} t={t} />)}
        <path d={starts.map(([x, y]) => ellipse(x, y, 4.6 * soft(t, 2, 26))).join("")} fill={GOLD.body} stroke={GOLD.rim} strokeWidth="1.500" />
        <path d={starts.map(([x, y]) => ellipse(x, y, 1.9)).join("")} fill="#4A3410" opacity={soft(t, 12, 28).toFixed(3)} />
        <g transform={page.object}><Dock t={t} on={glow} /></g>
        <Fan at={fanAt} t={t} born={70} />
        <Battery at={battery} t={t} born={30} />
        <SlideSwitch at={key} t={t} />
        <Display at={display} t={t} born={64} />
        {lamps.map(([x, y], i) => { const age = t - 60 - i * 2; const up = heightAt(age); return age > 0 && <g key={i} transform={`translate(${fine(x)} ${fine(y)})`} opacity={soft(age, 0, 14).toFixed(3)}><path d={ellipse(1.8 + up * 0.5, 2.6 + up * 0.7, 7.5)} fill={INK} opacity="0.2" /><g transform={`scale(${(1 + up * 0.012).toFixed(3)})`}><Lamp tone={[0, 0, 0, 1, 1, 2, 2][i]} on={chargeAt(t - BOARD.live - 14 - i * 3) * (0.72 + 0.28 * Math.sin(t * 0.075 - i * 0.7))} /></g></g>; })}
        {/* the gap: two bare pads, a dashed outline that asks for the part */}
        <g opacity={soft(t, 36, 58).toFixed(3)}>
          <path d={block(gap[0] - 27, gap[1] - 15, 54, 30, 3)} fill={blend("#FFF4D6", "#FFFFFF", closed)} stroke={blend("#D93025", "#8FA0BF", closed)} strokeWidth={fine(1.6 + wait * 1.2)} strokeDasharray="5 3.500" />
          <path d={pads} fill={GOLD.body} stroke={GOLD.rim} strokeWidth="1.700" />
        </g>
        {come > 0 && (
          <g transform={`translate(${fine(gap[0])} ${fine(gap[1])})`} opacity={come.toFixed(3)}>
            <path d={block(-30, -17, 60, 34, 3)} fill={INK} opacity={fine(0.24 - hover * 0.0016)} transform={`translate(${fine(3 + hover * 0.4)} ${fine(4 + hover * 0.42)})`} />
            <g transform={`scale(${(1 + hover * 0.006).toFixed(4)}) rotate(${fine(Math.sin(t * 0.06) * 4 * waits)})`}>
              <path d="M-38 -6H-26V6H-38ZM38 -6H26V6H38Z" fill="#C3CEE1" stroke={INK} strokeWidth="1.800" /><path d="M-36 -3.500H-28M28 -3.500H36" stroke="#fff" strokeWidth="1.500" />
              <Chip wide={56} tall={31} pins={8} name="SKILL" />
            </g>
          </g>
        )}
        {ring > 0 && ring < 1 && <g fill="none" stroke={LIVE}><path d={range(12).map((i) => { const a = (i / 12) * Math.PI * 2 + 0.26; const [c, s] = [Math.cos(a) * 1.5, Math.sin(a)]; const [from, to] = [mix(26, 46, soft(ring, 0, 1)), mix(28, 56, soft(ring, 0, 0.9))]; return `M${fine(gap[0] + c * from)} ${fine(gap[1] + s * from)}L${fine(gap[0] + c * to)} ${fine(gap[1] + s * to)}`; }).join("")} strokeWidth={fine(3.2 * Math.min(1, (1 - ring) * 1.6))} opacity={(soft(ring, 0, 0.3) * (1 - soft(ring, 0.5, 1))).toFixed(3)} /></g>}
        <Solder at={[[gap[0] - 37, gap[1]], [gap[0] + 37, gap[1]]]} r={5} age={missing} />
        </g>
      </Full>
  );
};

/* ------------------------------------------------------------------ NetworkPulse */
const WOOD = { dark: "#6B4423", body: "#A06A38", light: "#CE9A62" };
const FIELDS = ["#CFE3B4", "#EBD98C", "#A9CF8B", "#7DB76A"];
const wirePath = (span: Span, t: number, loads?: { k: number; pull: number }[]) => {
  const steps = Math.max(8, Math.round((span.to[0] - span.from[0]) / 9) || 8);
  return `M${range(Math.abs(steps) + 1).map((i) => pointOn(span, i / Math.abs(steps), t, loads).map(fine).join(" ")).join("L")}`;
};
/** The signs of the message on one stretch of the line. */
const Message: React.FC<{ d: string; start: number; speed: number; t: number; k?: number }> = ({ d, start, speed, t, k = 1 }) => {
  if (sincePassed(t, start) < 0) return null;
  const dash = { strokeDasharray: morseOf(speed), strokeDashoffset: fine(offsetAt(t, start, speed)), strokeLinecap: "butt", fill: "none", d } as const;
  return <><path {...dash} stroke="#6FA3F7" strokeWidth={9 * k} opacity="0.45" /><path {...dash} stroke="#1554C0" strokeWidth={5 * k} /><path {...dash} stroke="#D6E6FF" strokeWidth={1.6 * k} /></>;
};
const Insulator: React.FC<{ x: number; y: number; on: number }> = ({ x, y, on }) => (
  <g transform={`translate(${fine(x)} ${fine(y)})`}>
    <path d="M0 0V-5" stroke={INK} strokeWidth="2.600" />
    <path d="M-3.800 -4.500H3.800L3 -8.500Q3 -13 0 -13Q-3 -13 -3 -8.500Z" fill={blend("#F4F7FC", "#A9CDFF", on)} stroke={INK} strokeWidth="1.500" />
    <path d="M-3.400 -7.500H3.400" stroke={INK} strokeWidth="1" /><path d="M-1.400 -11V-9" stroke="#fff" strokeWidth="1.300" />
  </g>
);
/** A pole of the row that comes from the village. */
const FarPole: React.FC<{ pole: Pole; t: number }> = ({ pole: { x, foot, tall, born }, t }) => {
  const { lift, lean, seen } = plantedAt(t - born, tall);
  if (t < born) return null;
  const k = tall / 60;
  return (
    <g transform={`translate(${fine(x)} ${fine(foot - lift)}) rotate(${lean.toFixed(2)}) scale(${k.toFixed(3)})`} opacity={seen.toFixed(3)}>
      <path d="M-4 0H26L10 -3Z" fill={INK} opacity="0.18" /><path d="M-7 1Q0 -4 8 1Z" fill="#8A6A3C" stroke={INK} strokeWidth="1.500" />
      <path d="M-2.600 0L-2 -62H2L2.600 0Z" fill={WOOD.body} stroke={INK} strokeWidth="1.900" /><path d="M1 -1V-61" stroke={WOOD.dark} strokeWidth="1.200" />
      <path d="M-7 -52L0 -44L7 -52" fill="none" stroke={INK} strokeWidth="1.300" /><path d="M-11 -54H11V-51H-11Z" fill={WOOD.body} stroke={INK} strokeWidth="1.600" />
      <path d="M-10.500 -54V-59H-7V-54ZM7 -54V-59H10.500V-54Z" fill="#F4F7FC" stroke={INK} strokeWidth="1.300" /><path d="M-1.900 -57V-62H1.900V-57Z" fill="#F4F7FC" stroke={INK} strokeWidth="1.300" />
    </g>
  );
};
/** A tall pole near the eye: tarred foot, grain, climbing irons, two arms with their braces, the cable clamped to its side. */
const NearPole: React.FC<{ scene: Scene; index: 0 | 1; t: number }> = ({ scene, index, t }) => {
  const { x, foot, tall, born } = scene.near[index];
  const { lift, lean, seen } = plantedAt(t - born, tall);
  if (t < born) return null;
  const top = -tall;
  const at = (y: number) => y - foot; // heights on the page seen from the foot of the pole
  const arms = index === 0 ? [scene.arm + 4, scene.low + 4] : [scene.arm + 4];
  const on = humAt(t, index === 0 ? scene.legs.climb.start : scene.legs.down.start);
  const cable = index === 0 ? `M12 ${fine(at(scene.low - 4))}Q3 ${fine(at(scene.low + 3))} 3.500 ${fine(at(scene.low - 16))}V${fine(at(scene.arm + 18))}Q3.500 ${fine(at(scene.arm + 2))} 9 ${fine(at(scene.arm - 8))}` : `M5 ${fine(at(scene.arm - 8))}Q-3.500 ${fine(at(scene.arm + 2))} -3.500 ${fine(at(scene.arm + 18))}V-34Q-4 -22 -14 -18L${fine(scene.box[0] + 20 - x)} -14`;
  return (
    <g transform={`translate(${fine(x)} ${fine(foot - lift)}) rotate(${lean.toFixed(3)})`} opacity={seen.toFixed(3)}>
      <path d={`M-5 0L-3.700 ${fine(top)}H3.700L5 0Z`} fill={WOOD.body} stroke={INK} strokeWidth="2.200" />
      <path d={`M1.600 -1L1.300 ${fine(top + 1.5)}H3L4 -1Z`} fill={WOOD.dark} opacity="0.65" /><path d={`M-3.300 -4L-2.300 ${fine(top + 4)}`} stroke={WOOD.light} strokeWidth="1.500" />
      <path d={range(Math.floor(tall / 34) - 1).map((i) => `M${fine(-1.6 + pick(i, "nwGrain") * 2.4)} ${fine(-34 - i * 34 - pick(i, "nwGrainY") * 14)}v${fine(-7 - pick(i, "nwGrainL") * 9)}`).join("")} stroke={WOOD.dark} strokeWidth="1" />
      <path d="M-5 0L-4.600 -42H4.600L5 0Z" fill="#33291F" stroke={INK} strokeWidth="2" /><path d="M-3 -4L-2.700 -38" stroke="#6D5A48" strokeWidth="1.300" />
      {/* irons to climb up on, left and right in turn */}
      <path d={range(Math.floor((tall - 90) / 24)).map((i) => { const side = i % 2 ? 1 : -1; const y = -62 - i * 24; return `M${side * 3} ${y}h${side * 5.5}v-3`; }).join("")} fill="none" stroke={INK} strokeWidth="2" />
      <path d={`M-4.400 ${fine(top + 1)}Q0 ${fine(top - 6)} 4.400 ${fine(top + 1)}Z`} fill="#7C89A3" stroke={INK} strokeWidth="1.700" />
      <path d={block(-4.6, -78, 9.2, 13, 1.5)} fill="#FFC53D" stroke={INK} strokeWidth="1.400" /><text y="-68.500" fontSize="9" fill={INK} {...LABEL}>{index ? 48 : 47}</text>
      {arms.map((y, q) => (
        <g key={y} transform={`translate(${q ? 3 : 0} ${fine(at(y))}) scale(${q ? 0.75 : 1})`}>
          <path d="M-14 4L0 21L14 4" fill="none" stroke={INK} strokeWidth="2.200" />
          <path d={block(-24, -3, 48, 7, 1.5)} fill={WOOD.body} stroke={INK} strokeWidth="2" /><path d="M-22 -1H22" stroke={WOOD.light} strokeWidth="1.300" /><path d="M-22 2.300H22" stroke={WOOD.dark} strokeWidth="1.300" />
          <circle r="1.700" cy=".5" fill={INK} />
          {(q ? [12] : index ? [-17, -9, 5, 13] : [-13, -5, 9, 17]).map((dx) => <Insulator key={dx} x={dx} y={-3} on={on * (dx === (index ? 5 : 9) || q ? 1 : 0)} />)}
        </g>
      ))}
      <path d={cable} fill="none" stroke={INK} strokeWidth="2.600" opacity={soft(t, born + 26, born + 48).toFixed(3)} />
      <Message d={cable} speed={scene.speed} start={index === 0 ? scene.legs.climb.start : scene.legs.down.start} t={t} k={0.85} />
    </g>
  );
};
/** A barn swallow: blue back, red throat, long fork. On the wire it looks round, in the air it beats its wings. `open` = how far it is in flight, `faces` = -1 left ... 1 right, in between it turns. */
const Swallow: React.FC<{ x: number; y: number; k: number; faces: number; open: number; beat: number; look: number; lean: number }> = ({ x, y, k, faces, open, beat, look, lean }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${(faces * k).toFixed(3)} ${k.toFixed(3)}) rotate(${fine(mix(lean, 58, open))})`} stroke={INK} strokeWidth="1.300">
    {open < 1 && <path d="M-.6 -1V1.500M2 -1V1.500" strokeWidth="1.200" opacity={(1 - open).toFixed(3)} />}
    <path d="M-3 -3L-9.500 7.500L-5.800 4.500L-7 11L-.5 -.5Z" fill="#16336E" />
    <path d="M5 -14Q9 -12 7.500 -5.500Q5.500 .8 .5 .3Q-4 -1 -4 -6Q-3.500 -12.500 1 -15Z" fill="#F8F2E6" />
    <path d="M4.500 -15Q-4.500 -14 -5 -5Q-6 0 -7.500 4Q-1.500 1.500 .5 -4Q2 -9.500 6 -12Z" fill="#1F4FA8" />
    {open > 0 && <path d={`M0 -9Q${fine(-9 * open)} ${fine(-9 - beat * 15 * open)} ${fine(-19 * open)} ${fine(mix(-8, -4 - beat * 19, open))}Q${fine(-10 * open)} ${fine(mix(-5, -2 - beat * 5, open))} -1 -3Z`} fill="#16336E" strokeWidth={fine(1.3 * Math.min(1, open * 4))} />}
    <g transform={`rotate(${fine(look)} 4 -15)`}>
      <circle cx="4.800" cy="-15.500" r="4.700" fill="#1F4FA8" /><path d="M5 -11.200Q9 -11.500 9.200 -15L6 -15Q4 -13.500 5 -11.200Z" fill="#D2452F" strokeWidth=".8" />
      <path d="M9.200 -16.500L12.500 -15L9.300 -14.300Z" fill={INK} strokeWidth=".8" /><circle cx="6.500" cy="-16.700" r="1.050" fill="#fff" stroke="none" /><circle cx="6.800" cy="-16.600" r=".6" fill={INK} stroke="none" />
    </g>
    <path d="M-2.800 -9.500Q-3 -5 -5.500 -.5" fill="none" stroke="#6FA3F7" strokeWidth="1.100" />
  </g>
);
/** The yellow phone box at the end of the line: its light goes on and its bell rings when the message is there. */
const PhoneBox: React.FC<{ at: Spot; k: number; fall: number; t: number; rings: number }> = ({ at: [x, y], k, fall, t, rings }) => {
  const { lift, lean, seen } = plantedAt(t - 54, 150);
  if (t < 54) return null;
  // it rings: a calm sway and waves of sound, no trembling
  const sways = rings * Math.sin(t * 0.2) * 0.7;
  const glass = blend("#CFE6F5", "#FFF0A8", soft(rings, 0, 0.6));
  const sound = (t * 0.028) % 1;
  return (
    <g transform={`translate(${fine(x)} ${fine(y - lift * fall)}) scale(${k}) rotate(${(lean + sways).toFixed(3)})`} opacity={seen.toFixed(3)}>
      <path d="M-22 1H50L34 -5H22Z" fill={INK} opacity="0.16" />
      <path d="M-22 0V-98H22V0Z" fill="#FFC53D" stroke={INK} strokeWidth="2.400" /><path d="M14 -1V-97H20.700V-1Z" fill="#E0A211" />
      <path d="M-25 -97H25V-111Q25 -114 22 -114H-22Q-25 -114 -25 -111Z" fill="#FFD66B" stroke={INK} strokeWidth="2.400" /><path d="M-22.500 -111H20" stroke="#FFF0C4" strokeWidth="1.600" />
      <path d={block(-19, -108.5, 38, 9, 1.5)} fill={INK} /><text y="-101" fontSize="8.600" letterSpacing=".9" fill="#FFF4D6" {...LABEL}>TELEFON</text>
      <path d="M-16.500 -92H12V-6H-16.500Z" fill={glass} stroke={INK} strokeWidth="1.800" />
      {/* the telephone inside, with its receiver on the hook, and the book under it */}
      <path d={block(-9, -72, 15, 23, 2)} fill="#47536D" stroke={INK} strokeWidth="1.500" /><path d={range(9).map((i) => `M${-1 + (i % 3) * 2.6} ${-60 + Math.floor(i / 3) * 3}h.01`).join("")} stroke="#fff" strokeWidth="1.500" /><path d="M-1.500 -67H4" stroke="#9BF0BE" strokeWidth="2.600" />
      <g transform={`translate(${fine(-6.4 + sways)} ${fine(-61 - rings * (1 - Math.cos(t * 0.2)))})`}><path d="M0 -7Q-3.500 0 0 7" fill="none" stroke={INK} strokeWidth="5" /><path d="M0 -7Q-3.500 0 0 7" fill="none" stroke="#DD1F26" strokeWidth="2.700" /></g>
      <path d="M-6 -53Q-13 -44 -4 -41T2 -48" fill="none" stroke={INK} strokeWidth="1.500" /><path d="M-13 -38H9V-35H-13Z" fill="#7C89A3" stroke={INK} strokeWidth="1.300" /><path d="M-8 -38V-43H4V-38Z" fill="#1F6FEB" stroke={INK} strokeWidth="1.300" />
      <path d="M-16.500 -63H12M-16.500 -34H12M-2.300 -92V-6" stroke={INK} strokeWidth="1.300" opacity="0.55" /><path d="M-14 -66L-4 -90M-14 -40L-8 -56" stroke="#fff" strokeWidth="2.600" opacity="0.8" />
      <path d="M16.800 -54V-42" stroke={INK} strokeWidth="2.800" /><path d="M-22 -3H22" stroke={INK} strokeWidth="1.600" />
      {rings > 0 && [0, 1, 2, 3].map((i) => { const r = 28 + (i + sound) * 8; return <path key={i} d={[-1, 1].map((side) => `M${fine(side * r * 0.94)} ${fine(-106 - r * 0.42)}A${fine(r)} ${fine(r)} 0 0 ${side > 0 ? 1 : 0} ${fine(side * r * 0.94)} ${fine(-106 + r * 0.42)}`).join("")} fill="none" stroke="#D93025" strokeWidth="2.600" opacity={(rings * Math.sin((Math.PI * (i + sound)) / 4) ** 2).toFixed(3)} />; })}
    </g>
  );
};
const House: React.FC<{ x: number; y: number; k: number; roof: string; lit: number; isChurch?: boolean }> = ({ x, y, k, roof, lit, isChurch }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k})`} stroke={INK} strokeWidth="1.500">
    {isChurch && <><path d="M-13 0V-27H-4V0Z" fill="#F7F1E3" /><path d="M-15 -26L-8.500 -44L-2 -26Z" fill="#47536D" /><path d="M-8.500 -44V-49M-10.700 -47H-6.300" strokeWidth="1.200" /><circle cx="-8.500" cy="-20" r="2.200" fill="#fff" strokeWidth="1" /></>}
    <path d="M-10 0V-11H10V0Z" fill="#FBF6EA" /><path d="M4 0V-11H10V0Z" fill="#DCD3C0" stroke="none" /><path d="M-12.500 -10L-7.500 -20H7.500L12.500 -10Z" fill={roof} />
    <path d="M-6.500 -7.500H-2.500V-3.500H-6.500ZM1.500 -7.500H5.500V-3.500H1.500Z" fill={blend("#8FB2DC", "#FFC53D", lit)} strokeWidth="1" />
  </g>
);

/** Pole after pole is set up from a far village to the object, birds settle on the wires, then a message in Morse code runs along the whole line and rings the phone at its end. */
export const NetworkPulse: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort } = page;
  const scene = sceneOf(page);
  const { far, spans, main, birds, legs, box, village, horizon, ground } = scene;
  const [left, right, deep] = isShort ? [-120, 320, 640] : [-380, 580, 520];
  const come = 1 - soft(t, 0, 36);
  const rise = (k: number) => `translate(0 ${fine(come * (40 + k * 60))})`;
  const hills = [0, 1, 2, 3].map((i) => {
    const base = horizon + [-4, 6, 22, 66][i] * (isShort ? 1 : 0.42);
    const tall = [13, 4, 6, 8][i] * (isShort ? 1 : 0.6);
    const line = range(25).map((q) => { const x = mix(left, right, q / 24); return `${fine(x)} ${fine(base - tall * (Math.sin(x * 0.021 + i * 2.2) * 0.6 + Math.sin(x * 0.047 + i * 4.1) * 0.4))}`; }).join("L");
    return `M${line}L${right} ${deep}L${left} ${deep}Z`;
  });
  const strung = (span: Span) => soft(t, span.born, span.born + 20).toFixed(3);
  const appears = soft(t, 0, 20).toFixed(3);
  const loads = main.map((_, i) => loadsOf(scene, i, t));
  const rings = sincePassed(t, legs.down.start + legs.down.long);
  const bell = rings < 0 ? 0 : soft(rings, 0, 14) * (1 - soft(rings, 74, 110)) * (0.7 + 0.3 * Math.cos((rings * Math.PI * 2) / 44));
  // the object answers while the message is passing behind it
  const middle = legs.main.start + legs.main.long / 2;
  const hears = humAt(t, middle);
  const spread = (t * 0.045) % 1;
  const tufts = range(isLite ? 18 : 46).map((i) => ({ x: mix(left + 40, right - 40, (i + pick(i, "nwTuft")) / (isLite ? 18 : 46)), y: ground + (isShort ? 6 + pick(i, "nwTuftY") * 18 : 3 + pick(i, "nwTuftY") * 7), long: mix(7, 19, pick(i, "nwTuftL")), tone: i % 3 }));
  return (
    <Full opacity={seen}>
      <defs><radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="100" cy="100" r="118"><stop offset="0.3" stopColor="#6FA3F7" stopOpacity="0.6" /><stop offset="1" stopColor="#6FA3F7" stopOpacity="0" /></radialGradient></defs>
      <g transform={page.to}><g transform={page.object}><circle cx="100" cy="100" r="118" fill={`url(#${id}g)`} opacity={hears.toFixed(3)} /></g></g>
      <g transform={page.to}>
        {/* the land: far hills, a field of corn, meadows */}
        <g transform={rise(0)} opacity={appears}>
          <path d={hills[0]} fill="#BCD0EE" stroke="#8CA3CC" strokeWidth="1.500" />
          <path d={hills[1]} fill={FIELDS[0]} stroke="#7FA05E" strokeWidth="1.500" />
          {[[-52, 0, 0.8, "#C8502F", 0], [-26, 3, 0.95, "#A8451F", 1], [2, 1, 0.85, "#D9603A", 0], [24, 4, 1.05, "#B34A26", 0], [50, 1, 0.75, "#C8502F", 0]].map(([dx, dy, k, roof, church], i) => <House key={i} x={village[0] + Number(dx) * (isShort ? 1 : 0.9)} y={village[1] + 2 + Number(dy)} k={Number(k) * (isShort ? 1 : 0.86)} roof={String(roof)} isChurch={church === 1} lit={soft(t, START - 38 + i * 6, START - 16 + i * 6)} />)}
          <path d={[-66, -40, 14, 38, 66, 74].map((dx, i) => ellipse(village[0] + dx, village[1] - 2 + (i % 2) * 4, 6.5, 8)).join("")} fill="#4E8A4A" stroke={INK} strokeWidth="1.300" />
        </g>
        <g transform={rise(0.5)} opacity={appears}>
          <path d={hills[2]} fill={FIELDS[1]} stroke="#B59A3E" strokeWidth="1.600" />
          <path d={range(17).map((i) => { const x = mix(left, right, i / 16); const y = horizon + 24 * (isShort ? 1 : 0.42); return `M${fine(village[0] + (x - village[0]) * 0.32)} ${fine(y + 2)}L${fine(village[0] + (x - village[0]) * 1.5)} ${fine(y + 74)}`; }).join("")} stroke="#CDB455" strokeWidth="1.800" fill="none" opacity="0.8" />
        </g>
        {far.slice(0, 3).map((pole, i) => <FarPole key={i} pole={pole} t={t} />)}
        <g transform={rise(1)} opacity={appears}>
          <path d={hills[3]} fill={FIELDS[2]} stroke="#5E9450" strokeWidth="1.800" />
          <path d={range(26).map((i) => { const x = mix(left, right, pick(i, "nwBlade")); const y = horizon + (isShort ? 84 : 42) + pick(i, "nwBladeY") * (isShort ? 48 : 26); return `M${fine(x)} ${fine(y)}l-2 -5M${fine(x)} ${fine(y)}l1 -6M${fine(x)} ${fine(y)}l4 -4`; }).join("")} stroke="#5E9450" strokeWidth="1.400" fill="none" />
        </g>
        <FarPole pole={far[3]} t={t} />
        {spans.map((span, i) => t > span.born && <g key={i} opacity={strung(span)}><path d={wirePath(span, t)} fill="none" stroke={INK} strokeWidth={0.9 + i * 0.25} /><Message d={wirePath(span, t)} speed={scene.speed} start={legs.spans[i].start} t={t} k={0.5 + i * 0.1} /></g>)}
        {main.map((span, i) => t > span.born && <g key={i} opacity={strung(span)}><path d={wirePath(span, t, loads[i])} fill="none" stroke={INK} strokeWidth="1.900" />{i === 2 && <Message d={wirePath(span, t, loads[i])} speed={scene.speed} start={legs.main.start} t={t} />}</g>)}
        <g transform={rise(1.4)} opacity={appears}>
          <path d={`M${left} ${ground - 8}Q${mix(left, right, 0.3)} ${ground - 20} ${mix(left, right, 0.55)} ${ground - 9}T${right} ${ground - 13}V${deep}H${left}Z`} fill={FIELDS[3]} stroke="#417A3A" strokeWidth="2" />
        </g>
        <NearPole scene={scene} index={0} t={t} />
        <NearPole scene={scene} index={1} t={t} />
        <PhoneBox at={box} k={isShort ? 1.1 : 0.86} fall={isShort ? 1 : 0.2} t={t} rings={bell} />
        {birds.map((bird, i) => {
          const flight = flightAt(bird, i, t);
          if (t < bird.lands - FLIES) return null;
          const [x, y] = pointOn(main[bird.span], bird.k, t, loads[bird.span]);
          const hop = hopAt(sincePassed(t, placeOn(scene, bird)));
          const looks = 4 - 30 * soft(Math.sin(t * 0.05 + i * 2.3), 0.25, 0.8);
          // it comes in facing the middle of the page and turns round on the wire
          const faces = mix(bird.k < 0.5 ? 1 : -1, bird.faces, soft(t - bird.lands, 4, 30));
          return <Swallow key={i} x={x + flight.dx} y={y + flight.dy - hop * 13} k={bird.size} faces={faces} open={Math.max(flight.open, 0.85 * soft(hop, 0, 0.7))} beat={hop > 0 ? Math.sin(t * 0.55) : flight.beat} look={looks} lean={Math.sin(t * 0.055 + i) * 5 - hop * 18} />;
        })}
        {/* grass and flowers in front of the poles */}
        <g transform={rise(1.8)} opacity={soft(t, 4, 26).toFixed(3)}>
          {["#417A3A", "#5E9E4C", "#2F6A34"].map((color, tone) => <path key={color} d={tufts.filter((q) => q.tone === tone).map(({ x, y, long }) => { const sway = Math.sin(t * 0.06 + x * 0.04) * 2.5; return range(3).map((b) => `M${fine(x + b * 3 - 4)} ${fine(y)}Q${fine(x + b * 3 - 4 + sway * 0.3)} ${fine(y - long * 0.6)} ${fine(x + (b - 1) * 6 + sway)} ${fine(y - long * (b === 1 ? 1 : 0.75))}`).join(""); }).join("")} stroke={color} strokeWidth="2.200" fill="none" />)}
          {tufts.filter((_, i) => i % 4 === 1).map(({ x, y, long }, i) => { const sway = Math.sin(t * 0.06 + x * 0.04) * 3; const top = y - long - 6; return <g key={i}><path d={`M${fine(x)} ${fine(y)}Q${fine(x)} ${fine(y - long * 0.6)} ${fine(x + sway)} ${fine(top)}`} fill="none" stroke="#2F6A34" strokeWidth="1.600" /><path d={range(4).map((q) => { const a = q * 1.57 + 0.6; return ellipse(x + sway + Math.cos(a) * 2.4, top + Math.sin(a) * 2.2, 2.7); }).join("")} fill={i % 2 ? "#4C7FE0" : "#E0402E"} stroke={INK} strokeWidth="1" /><circle cx={fine(x + sway)} cy={fine(top)} r="1.500" fill={INK} /></g>; })}
        </g>
        {hears > 0 && [0, 1, 2].map((i) => { const r = (74 + (i + spread) * 11) * page.k; const [cx, cy] = [100, page.y(100)]; return <path key={i} d={[-1, 1].map((side) => `M${fine(cx + side * r * 0.92)} ${fine(cy - r * 0.4)}A${fine(r)} ${fine(r)} 0 0 ${side > 0 ? 1 : 0} ${fine(cx + side * r * 0.92)} ${fine(cy + r * 0.4)}`).join("")} fill="none" stroke="#1F6FEB" strokeWidth="3.200" opacity={(hears * Math.sin((Math.PI * (i + spread)) / 3) ** 2).toFixed(3)} />; })}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ ServerLights */
const STEEL = { dark: "#1B2436", body: "#2C3A58", light: "#47587E", pale: "#DDE3EE", edge: "#8FA2C6" };
const OKAY = "#2FC574";
const ALARM = "#FF5A3C";
/** Marks in one path: `at` are places, `draw` what stands there. */
const marks = <T,>(at: readonly T[], draw: (place: T, i: number) => string) => at.map(draw).join("");
/** A row of lamps in three paths: `state` = 0 off, up to 0.25 waking up, then from dim to 1 = bright. The bright ones are bigger and have a glow. */
const Lamps: React.FC<{ at: Spot[]; state: (i: number) => number; r: number; color: string }> = ({ at, state, r, color }) => (
  <>
    <path d={marks(at, ([x, y]) => ellipse(x, y, r))} fill="#0C1628" />
    <path d={marks(at, ([x, y], i) => { const on = state(i); return on > 0.25 ? ellipse(x, y, r * (0.7 + 1.74 * (on - 0.25))) : ""; })} fill={color} opacity="0.3" />
    <path d={marks(at, ([x, y], i) => { const on = state(i); return on > 0 ? ellipse(x, y, r * (0.72 * Math.min(1, on * 4) + 0.37 * Math.max(0, on - 0.25))) : ""; })} fill={color} />
  </>
);
const Face: React.FC<{ high: number; pale?: boolean }> = ({ high, pale }) => (
  <>
    <path d={block(0.8, 0.8, RACK_WIDE - 1.6, high - 1.6, 1.8)} fill={pale ? "#C3CEE1" : STEEL.body} stroke={INK} strokeWidth="1.700" />
    <path d={`M3 2.600H${RACK_WIDE - 3}`} stroke={pale ? "#fff" : "#6E83AE"} strokeWidth="1.300" /><path d={`M3 ${fine(high - 2.6)}H${RACK_WIDE - 3}`} stroke={INK} strokeWidth="1.300" opacity="0.3" />
    <path d={marks([4.8, RACK_WIDE - 4.8], (x) => ellipse(x, 5.2, 1.7) + ellipse(x, high - 5.2, 1.7))} fill={STEEL.pale} stroke={INK} strokeWidth=".9" />
  </>
);
const PORTS = range(24).map((i) => 18 + i * 7.4 + Math.floor(i / 6) * 2.6);
const BAYS = range(8).map((i) => 13 + i * 23.1);
/** Work of one lamp that wakes up at the age `from`. */
const wakingAt = (age: number, from: number, seed: number, t: number) => { const woken = soft(age, from, from + 16); return woken * (0.25 + 0.75 * woken * worksAt(seed, t)); };
/** Disks in their drawers: grille, lever, a light edge. */
const Disks: React.FC<{ at: number[]; high: number; lever?: number }> = ({ at, high, lever = 0 }) => (
  <>
    <path d={marks(at, (x) => block(x, 4, 21.5, high - 8, 1.5))} fill="#A9B5CB" stroke={INK} strokeWidth="1.400" />
    <path d={marks(at, (x) => marks(range(9), (i) => `M${fine(x + 4.5 + (i % 3) * 4)} ${fine(9.5 + Math.floor(i / 3) * 3.6)}h.01`))} stroke="#47536D" strokeWidth="2" />
    <path d={marks(at, (x) => `M${fine(x + 3.5)} ${fine(high - 13)}H${fine(x + 18 + lever * 3)}V${fine(high - 8.5 + lever * 3)}H${fine(x + 3.5)}Z`)} fill="#1F6FEB" stroke={INK} strokeWidth="1.200" />
    <path d={marks(at, (x) => `M${fine(x + 2)} 5.800h16`)} stroke="#fff" strokeWidth="1.200" />
  </>
);
const Panel: React.FC<{ unit: Unit; t: number; swap?: ReturnType<typeof swapAt> }> = ({ unit: { kind, high, wakes, seed }, t, swap }) => {
  const age = t - wakes;
  const on = soft(age, 0, 20);
  const middle = high / 2;
  if (kind === "patch" || kind === "switch") {
    const isSwitch = kind === "switch";
    return (
      <>
        <Face high={high} pale={!isSwitch} />
        <path d={marks(PORTS, (x) => `M${fine(x - 2.8)} ${fine(middle + 5)}V${fine(middle - 1)}H${fine(x - 1.3)}V${fine(middle - 2.6)}H${fine(x + 1.3)}V${fine(middle - 1)}H${fine(x + 2.8)}V${fine(middle + 5)}Z`)} fill="#0C1628" stroke={isSwitch ? STEEL.edge : "#47536D"} strokeWidth=".8" />
        {isSwitch
          ? <Lamps at={PORTS.map((x): Spot => [x, 5.2])} state={(i) => wakingAt(age, i * 0.8, i + seed * 7, t)} r={1.25} color={OKAY} />
          : <path d={marks(range(4), (i) => block(14 + i * 47, 3.6, 43, 3.6, 1))} fill="#fff" />}
      </>
    );
  }
  if (kind === "storage") {
    return (
      <>
        <Face high={high} />
        <path d={block(11, 2.8, 189, high - 5.6, 1.5)} fill="#0C1628" />
        <Disks at={BAYS.filter((_, i) => !(swap && i === 5))} high={high} />
        <Lamps at={BAYS.filter((_, i) => !(swap && i === 5)).map((x): Spot => [x + 17.8, 10])} state={(i) => wakingAt(age, i * 1.5, i + seed * 5, t)} r={1.5} color="#4F9BFF" />
        <Lamps at={BAYS.filter((_, i) => !(swap && i === 5)).map((x): Spot => [x + 17.8, 16.5])} state={(i) => soft(age, i * 1.5, i * 1.5 + 20)} r={1.5} color={OKAY} />
      </>
    );
  }
  if (kind === "server") {
    return (
      <>
        <Face high={high} pale={seed % 2 === 0} />
        <path d={block(16, 4.5, 96, high - 9, 1.5)} fill={STEEL.dark} stroke={INK} strokeWidth="1" />
        <path d={marks(range(46), (i) => `M${fine(19.5 + (i % 23) * 4 + (i > 22 ? 2 : 0))} ${i > 22 ? fine(high - 7.2) : 7.4}h.01`)} stroke={STEEL.edge} strokeWidth="2.200" />
        <path d={marks([118, 146], (x) => block(x, 4.8, 25, high - 9.6, 1))} fill={STEEL.light} stroke={INK} strokeWidth="1.200" /><path d={marks([118, 146], (x) => `M${x + 3} ${fine(high - 7.5)}H${x + 15}`)} stroke="#A9CDFF" strokeWidth="1.700" />
        <Lamps at={[[139.5, 8], [167.5, 8], [178, 7]]} state={(i) => wakingAt(age, i * 3, i + seed * 3, t)} r={1.5} color={["#FFC53D", OKAY][seed % 2]} />
        <circle cx="190" cy={middle} r="4.400" fill={blend(STEEL.dark, "#D6E6FF", on)} stroke={blend(INK, "#1F6FEB", on)} strokeWidth="1.500" /><path d={`M190 ${fine(middle - 2.6)}V${fine(middle)}`} stroke={blend(STEEL.edge, "#1F6FEB", on)} strokeWidth="1.400" />
      </>
    );
  }
  if (kind === "blade") {
    const turn = fanSpin(age);
    const fast = soft(age, 10, 84);
    const fans = [33, 71, 109, 147].map((x): Spot => [x, middle]);
    return (
      <>
        <Face high={high} />
        <path d={marks(fans, ([x, y]) => ellipse(x, y, 15.6))} fill="#0C1628" stroke={INK} strokeWidth="1.300" />
        <path d={marks(fans, ([x, y], f) => marks(range(6), (i) => { const a = turn * (f % 2 ? 1 : 1.07) + f + (i / 6) * Math.PI * 2; const spot = (r: number, w: number) => `${fine(x + Math.cos(a + w) * r)} ${fine(y + Math.sin(a + w) * r)}`; return `M${spot(4, 0)}Q${spot(9, 0)} ${spot(14, 0.35)}L${spot(13.6, 0.85)}Q${spot(9, 0.6)} ${spot(4, 0.7)}Z`; }))} fill="#8FA2C6" opacity={fine(1 - fast * 0.4)} />
        <path d={marks(fans, ([x, y]) => ellipse(x, y, 4.2))} fill="#C3CEE1" stroke={INK} strokeWidth="1.200" />
        <path d={marks(fans, ([x, y]) => ellipse(x, y, 9.4) + `M${fine(x - 15.6)} ${fine(y)}h31.200M${fine(x)} ${fine(y - 15.6)}v31.200`)} fill="none" stroke={STEEL.edge} strokeWidth="1" opacity="0.8" />
        <Lamps at={range(6).map((i): Spot => [177 + (i % 2) * 8, 9 + Math.floor(i / 2) * 10])} state={(i) => wakingAt(age, i * 2, i + seed * 3, t)} r={2} color="#4F9BFF" />
      </>
    );
  }
  const charge = soft(age, 4, 64);
  return (
    <>
      <Face high={high} />
      <path d={block(16, 6, 92, high - 12, 2.5)} fill={blend("#33415F", "#CFE6FF", on)} stroke={INK} strokeWidth="1.700" />
      {on > 0 && <g opacity={on.toFixed(3)}><text x="62" y={fine(middle + 1.5)} fontSize="16.500" letterSpacing=".6" fill="#1148A5" {...LABEL}>24/7 ONLINE</text><path d={marks(range(12), (i) => { const full = Math.min(1, charge * 12 - i); return full > 0 ? block(21.5 + i * 6.9, high - 13.5, 5 * full, 3.6, 0.6) : ""; })} fill="#1F6FEB" /></g>}
      <path d="M20 9L40 9L30 28L19 28Z" fill="#fff" opacity="0.14" />
      <path d={marks(range(5), (i) => `M${120 + i * 8} 9V${fine(high - 9)}`)} stroke={INK} strokeWidth="3.600" /><path d={marks(range(5), (i) => `M${120.8 + i * 8} 9.500V${fine(high - 9.5)}`)} stroke={STEEL.light} strokeWidth="1.200" />
      <circle cx="182" cy={fine(middle)} r="10.500" fill={STEEL.dark} stroke={INK} strokeWidth="1.700" /><circle cx="182" cy={fine(middle)} r="7.600" fill="none" stroke={blend(STEEL.edge, OKAY, on)} strokeWidth="2.200" />
      <path d={`M182 ${fine(middle - 4)}V${fine(middle)}M179 ${fine(middle - 2)}A4 4 0 1 0 185 ${fine(middle - 2)}`} fill="none" stroke="#fff" strokeWidth="1.500" />
    </>
  );
};
/** The bay of the disk that fails: a red lamp, the old one is drawn out and falls, a new one is pushed in and filled. */
const HotSwap: React.FC<{ t: number; high: number; wakes: number }> = ({ t, high, wakes }) => {
  const swap = swapAt(t);
  const x = BAYS[5];
  const beat = 0.5 + 0.5 * Math.cos((t - SWAP.fails) * 0.12);
  const wakesUp = soft(t, wakes, wakes + 18).toFixed(3);
  const lampOf = (color: string, warns: number) => <g opacity={wakesUp}><circle cx="17.800" cy="13" r={fine(2.6 + warns * (0.4 + beat * 3.4))} fill={color} opacity="0.35" /><circle cx="17.800" cy="13" r="2.300" fill={color} stroke={INK} strokeWidth=".7" /></g>;
  const place = (front: number, dx: number, dy: number, turn: number) => `translate(${fine(x + 10.75 + dx)} ${fine(high / 2 + dy + front * 5)}) rotate(${fine(turn)}) scale(${(1 + front * 0.2).toFixed(4)}) translate(-10.750 ${fine(-high / 2)})`;
  const { old, fresh } = swap;
  return (
    <>
      <path d={block(x, 4, 21.5, high - 8, 1.5)} fill="#05080F" stroke={INK} strokeWidth="1.200" /><path d={`M${fine(x + 5)} 8V${fine(high - 8)}M${fine(x + 16.5)} 8V${fine(high - 8)}`} stroke="#33415F" strokeWidth="1.300" />
      {fresh.seen > 0 && (
        <g transform={place(fresh.front, 0, 0, 0)} opacity={fresh.seen.toFixed(3)}>
          <path d={block(2, 8, 21.5, high - 8, 1.5)} fill={INK} opacity={fine(0.35 * soft(fresh.front, 0, 0.3))} />
          <Disks at={[0]} high={high} lever={fresh.front} />
          {lampOf(blend("#FFB52E", OKAY, swap.isWhole), 1 - swap.isWhole)}
          {swap.filled > 0 && swap.isWhole < 1 && <path d={`M3 ${fine(high - 5.6)}h${fine(15.5 * swap.filled)}`} stroke={OKAY} strokeWidth={fine(2.4 * Math.min(1, swap.filled * 8))} opacity={(1 - swap.isWhole).toFixed(3)} />}
        </g>
      )}
      {old.dy < 330 && (
        <g transform={place(old.front, old.dx, old.dy, old.turn)} opacity={(1 - soft(old.dy, 200, 320)).toFixed(3)}>
          <path d={block(2, 8, 21.5, high - 8, 1.5)} fill={INK} opacity={fine(0.35 * soft(old.front, 0, 0.3))} />
          <Disks at={[0]} high={high} lever={old.front} />
          {lampOf(blend(OKAY, ALARM, swap.fails), swap.fails)}
        </g>
      )}
    </>
  );
};
/** Asleep on the warm top of the rack, rolled up, tail over the edge. */
const Cat: React.FC<{ x: number; t: number }> = ({ x, t }) => {
  const { breath, tail, eye, ear } = catAt(t);
  const tip = `Q${fine(74 + tail * 0.3)} 6 ${fine(70 + tail * 0.6)} 22T${fine(76 + tail * 1.3)} 38`;
  return (
    <g transform={`translate(${fine(x)} -8.500)`} strokeLinejoin="round">
      <path d={`M58 -7Q72 -8 72 4${tip}`} fill="none" stroke={INK} strokeWidth="10" /><path d={`M58 -7Q72 -8 72 4${tip}`} fill="none" stroke="#E9964A" strokeWidth="6.400" /><path d={`M${fine(70 + tail * 0.6)} 21L${fine(70.5 + tail * 0.75)} 26M${fine(72.6 + tail)} 31L${fine(76 + tail * 1.3)} 38`} stroke="#FBE3C4" strokeWidth="6.400" />
      <path d={`M12 0Q8 ${fine(-24 - breath * 1.1)} 38 ${fine(-26 - breath * 1.4)}Q68 ${fine(-25 - breath)} 68 -6Q68 0 60 0Z`} fill="#E9964A" stroke={INK} strokeWidth="2.200" />
      <path d={`M31 ${fine(-25 - breath * 1.4)}Q34 -20 31 -15M41 ${fine(-25.5 - breath * 1.4)}Q45 -20 42 -14M51 ${fine(-24 - breath * 1.2)}Q55 -19 52 -13`} fill="none" stroke="#B4631F" strokeWidth="3" />
      <path d="M44 -1Q47 -13 57 -12Q66 -11 65 -1Z" fill="#F2A95F" stroke={INK} strokeWidth="1.500" />
      <g transform={`translate(0 ${fine(breath * -0.5)})`}>
        <path d={`M5 -16L${fine(4 - ear * 0.05)} ${fine(-26 + ear * 0.1)}L13 -20ZM21 -20L30 ${fine(-26 + ear * 0.3)}L29 -15Z`} fill="#E9964A" stroke={INK} strokeWidth="2" /><path d="M6.800 -18.500L6.600 -22.500L10.500 -20.500ZM24.500 -20L28 -22.500L27.500 -18Z" fill="#F7B7A3" />
        <path d="M2 -9Q2 -21 17 -21Q32 -21 32 -9Q32 0 17 0Q2 0 2 -9Z" fill="#F2A95F" stroke={INK} strokeWidth="2.200" />
        <path d="M10 -3.500Q10 -8 17 -8Q24 -8 24 -3.500Q22 -1.200 17 -1.200Q12 -1.200 10 -3.500Z" fill="#FFF1DC" /><path d="M17 -20.500V-16M12.500 -19.800L13.500 -16M21.500 -19.800L20.500 -16" stroke="#B4631F" strokeWidth="2.200" />
        <path d="M6.500 -10.500Q9.500 -8 12.500 -10.500" fill="none" stroke={INK} strokeWidth="1.700" />
        {eye < 0.3 && <path d="M21.500 -10.500Q24.500 -8 27.500 -10.500" fill="none" stroke={INK} strokeWidth="1.700" opacity={(1 - soft(eye, 0, 0.3)).toFixed(3)} />}
        {eye > 0 && <g opacity={soft(eye, 0, 0.2).toFixed(3)}><ellipse cx="24.500" cy="-10.800" rx="3.200" ry={fine(3.2 * eye)} fill="#D9F29B" stroke={INK} strokeWidth="1.400" /><path d={`M24.500 ${fine(-10.8 - 2 * eye)}V${fine(-10.8 + 2 * eye)}`} stroke={INK} strokeWidth="1.500" /></g>}
        <path d="M15.500 -7.200H18.500L17 -5.600Z" fill="#D2553F" stroke={INK} strokeWidth=".9" /><path d="M17 -5.600Q15.500 -3 13.800 -4M17 -5.600Q18.500 -3 20.200 -4M8 -6L-1 -7.500M8 -4.500L-.5 -3.500M26 -6L35 -7.500M26 -4.500L34.500 -3.500" fill="none" stroke={INK} strokeWidth="1" />
      </g>
    </g>
  );
};
const RackView: React.FC<{ rack: Rack; t: number }> = ({ rack, t }) => {
  const { away, lean } = rollAt(t);
  const { high, k } = rack;
  const x = rack.x + away * rack.from;
  const turn = (-(away * rack.from) / k / 8) * 57.3;
  const last = rack.units.find((u) => u.kind === "storage");
  const base = high + 9;
  const loops = PORTS.filter((_, i) => i % 3 !== 1).map((px, i) => ({ px, i }));
  const top = rack.units[0];
  return (
    <g transform={`translate(${fine(x)} ${fine(rack.y)}) scale(${k})`}>
      <path d={`M-14 ${base + 14}H252L228 ${base + 5}H-4Z`} fill={INK} opacity="0.17" />
      {/* castors, then the box with its right side in the shade */}
      {[8, RACK_WIDE - 8].map((cx) => <g key={cx} transform={`translate(${cx} ${base + 6})`}><path d="M-5 -8H5L3.500 0H-3.500Z" fill="#7C89A3" stroke={INK} strokeWidth="1.700" /><circle r="7.200" cy="1" fill="#33291F" stroke={INK} strokeWidth="1.900" /><path d="M-4 1H4M0 -3V5" transform={`rotate(${fine(turn)} 0 1)`} stroke="#A9B5CB" strokeWidth="1.700" /></g>)}
      <path d={`M${RACK_WIDE + 9} -8L${RACK_WIDE + 24} -17V${base - 9}L${RACK_WIDE + 9} ${base}Z`} fill="#141B2D" stroke={INK} strokeWidth="2.200" /><path d={marks(range(5), (i) => `M${RACK_WIDE + 14} ${fine(24 + i * 9)}l6 -3.500`)} stroke={STEEL.light} strokeWidth="1.700" />
      <path d={`M-9 -8L6 -17H${RACK_WIDE + 24}L${RACK_WIDE + 9} -8Z`} fill="#5C6E97" stroke={INK} strokeWidth="2.200" />
      <path d={`M-9 -8H${RACK_WIDE + 9}V${base}H-9Z`} fill="#0F1626" stroke={INK} strokeWidth="2.400" />
      <path d={`M-9 -8H${RACK_WIDE + 9}V0H-9ZM-9 ${high}H${RACK_WIDE + 9}V${base}H-9Z`} fill={STEEL.light} stroke={INK} strokeWidth="1.900" /><path d={`M-7 -5.800H${RACK_WIDE + 7}M-7 ${high + 2.2}H${RACK_WIDE + 7}`} stroke={STEEL.edge} strokeWidth="1.400" />
      <path d={`M-9 0H0V${high}H-9ZM${RACK_WIDE} 0H${RACK_WIDE + 9}V${high}H${RACK_WIDE}Z`} fill={STEEL.light} stroke={INK} strokeWidth="1.500" />
      <path d={marks(range(Math.round(high / 6.43)), (i) => `M-4.500 ${fine(3.2 + i * 6.43)}h.01M${RACK_WIDE + 4.5} ${fine(3.2 + i * 6.43)}h.01`)} stroke="#0C1628" strokeWidth="2.600" strokeLinecap="butt" />
      {rack.units.map((unit) => {
        const age = t - unit.born;
        if (age < 0) return null;
        const front = pushedAt(age);
        const isSwap = unit === last && rack.from > 0;
        return (
          <g key={unit.y} transform={`translate(0 ${fine(unit.y + front * 13)}) translate(${RACK_WIDE / 2} ${fine(unit.high / 2)}) scale(${(1 + front * 0.14).toFixed(3)}) translate(${-RACK_WIDE / 2} ${fine(-unit.high / 2)})`} opacity={soft(age, 0, 14).toFixed(3)}>
            {front > 0 && <path d={block(4, 6 + front * 14, RACK_WIDE, unit.high, 2)} fill={INK} opacity={fine(0.3 * soft(front, 0, 0.3))} />}
            <Panel unit={unit} t={t} swap={isSwap ? swapAt(t) : undefined} />
          </g>
        );
      })}
      {/* short cords from the patch panel to the switch under it */}
      {t > top.born + 28 && [0, 1, 2, 3].map((c) => { const come = soft(t, top.born + 28 + c * 4, top.born + 60 + c * 4); if (come <= 0) return null; const d = marks(loops.filter(({ i }) => i % 4 === c), ({ px, i }) => { const y = 12.5; const down = y + (U_HIGH) * come; const bow = 4 + (i % 3) * 2.4; return `M${fine(px)} ${y}C${fine(px + bow)} ${fine(y + 9)} ${fine(px + bow)} ${fine(down + 9)} ${fine(px)} ${fine(down)}`; }); return <g key={c} fill="none" opacity={soft(come, 0, 0.25).toFixed(3)}><path d={d} stroke={INK} strokeWidth="3.300" /><path d={d} stroke={["#1F6FEB", "#FFC53D", "#22A05A", "#DD1F26"][c]} strokeWidth="1.800" /></g>; })}
      {last && rack.from > 0 && t > last.born + 28 && <g transform={`translate(0 ${fine(last.y)})`}><HotSwap t={t} high={last.high} wakes={last.wakes} /></g>}
      {rack.hasCat && <g transform={`rotate(${fine(lean * 1.6)} 150 -8)`}><Cat x={122} t={t} /></g>}
    </g>
  );
};
/** A network cable with its clear plug; when it is in, light runs along it. */
const NetCable: React.FC<{ cable: Cable; t: number; k: number }> = ({ cable, t, k }) => {
  if (t < cable.born) return null;
  const { long, x, y, turn } = laidAt(cable, t);
  const d = `M${cable.points.map(([px, py]) => `${fine(px)} ${fine(py)}`).join("L")}`;
  const flows = soft(t - cable.born - PLUGGED, 0, 24);
  const dash = `${fine(long)} 3000`;
  return (
    <g fill="none">
      <path d={d} stroke={INK} strokeWidth="6" strokeDasharray={dash} strokeLinecap="butt" /><path d={d} stroke={cable.color} strokeWidth="3.500" strokeDasharray={dash} strokeLinecap="butt" />
      <path d={d} stroke="#fff" strokeWidth=".9" opacity="0.55" strokeDasharray={dash} strokeLinecap="butt" transform="translate(-.7 -.7)" />
      {flows > 0 && <path d={d} stroke="#fff" strokeWidth="2.600" strokeDasharray="7 46" strokeDashoffset={fine(-(t - cable.born) * 2.4)} opacity={flows.toFixed(3)} />}
      <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(turn)}) scale(${k.toFixed(3)})`} stroke={INK} opacity={soft(t - cable.born, 0, 12).toFixed(3)}>
        <path d="M-15 -2.800H-7V-4.500H6V4.500H-7V2.800H-15Z" fill={cable.color} strokeWidth="1.500" /><path d="M-5 -4H6V4H-5Z" fill="#E6F0FC" strokeWidth="1.300" /><path d="M2 -2.600V2.600M4 -2.600V2.600" stroke="#E3A233" strokeWidth="1.100" /><path d="M4 -4.500L-4 -7.200" strokeWidth="1.700" />
      </g>
    </g>
  );
};
/** The router the object stands on: aerials behind it, sockets at both ends, a row of lamps. */
const Router: React.FC<{ t: number; cables: Cable[] }> = ({ t, cables }) => {
  const come = soft(t, 4, 34);
  // the first lamp is for the first cable, then one more for every cable that is in
  const lampAt = (i: number) => soft(t - cables[Math.max(0, i - 1)].born - PLUGGED, 0, 20);
  return (
    <g transform={`translate(100 0) scale(${come.toFixed(3)} 1) translate(-100 0)`}>
      {[-1, 1].map((side) => <g key={side} transform={`translate(${100 + side * 58} 186) rotate(${fine(side * (17 + Math.sin(t * 0.05) * 0.5) * come)})`}><path d={block(-4.5, -84, 9, 84, 4.5)} fill="#2C3A58" stroke={INK} strokeWidth="2.200" /><path d="M-1.500 -78V-14" stroke="#8FA2C6" strokeWidth="1.500" /><circle r="6" fill="#47587E" stroke={INK} strokeWidth="2" /></g>)}
      <path d={block(32, 189, 142, 17, 7)} fill={INK} opacity="0.17" />
      <path d={block(28, 184, 144, 18, 7)} fill="#F4F7FC" stroke={INK} strokeWidth="2.400" /><path d="M31 196.500Q100 200.500 169 196.500Q167 201 162 201H38Q33 201 31 196.500Z" fill="#C3CEE1" /><path d="M36 186.800H164" stroke="#fff" strokeWidth="1.700" />
      <path d={[-1, 1].map((side) => block(side < 0 ? 26 : 165, 187, 9, 12, 1.5)).join("")} fill="#0C1628" stroke={INK} strokeWidth="1.300" />
      <path d={marks(range(5), (i) => ellipse(78 + i * 11, 193, 2.6))} fill="#A9B5CB" stroke={INK} strokeWidth="1" />
      <path d={marks(range(5).filter((i) => lampAt(i) > 0), (i) => ellipse(78 + i * 11, 193, lampAt(i) * (i ? 1.5 + worksAt(i + 60, t) : 2.5)))} fill={OKAY} />
    </g>
  );
};

/** A German socket: round well, two holes, the earth clips above and below. */
const Schuko = () => (
  <>
    <circle r="13" fill="#DDE3EE" stroke={INK} strokeWidth="1.700" /><path d="M-10 -5A11 11 0 0 1 10 -5" fill="none" stroke="#A9B5CB" strokeWidth="2" />
    <path d={ellipse(-5, 0, 1.9) + ellipse(5, 0, 1.9)} fill={INK} /><path d="M-2 -12.500H2V-8H-2ZM-2 12.500H2V8H-2Z" fill="#E3A233" stroke={INK} strokeWidth="1" />
  </>
);
/** A strip of sockets for a wide page; the switch at its end lights up when both leads are in. */
const PowerStrip: React.FC<{ at: Spot; t: number }> = ({ at: [x, y], t }) => {
  const on = soft(t, SWAP.power - 6, SWAP.power + 14);
  return (
    <g transform={`translate(${x} ${fine(y + (1 - soft(t, 8, 44)) * 90)})`}>
      <path d={block(-106, -17, 220, 42, 9)} fill={INK} opacity="0.17" /><path d={block(-110, -20, 220, 40, 9)} fill="#F8FAFD" stroke={INK} strokeWidth="2.400" /><path d="M-103 14.500H103" stroke="#C3CEE1" strokeWidth="5" /><path d="M-101 -17H101" stroke="#fff" strokeWidth="1.700" />
      {[-82, -49, -16, 17, 50, 82].map((dx, i) => i === 3 ? <g key={dx} transform={`translate(${dx} 0)`}><path d={block(-9, -13, 18, 26, 3)} fill={blend("#8F1218", "#FF4A3A", on)} stroke={INK} strokeWidth="1.900" /><path d={`M-6 ${fine(mix(1, -10, on))}H6`} stroke="#FFC2BA" strokeWidth="2.200" /><path d="M0 -7V-2M-3 7A3 3 0 1 0 3 7A3 3 0 1 0 -3 7" fill="none" stroke="#fff" strokeWidth="1.500" /></g> : <g key={dx} transform={`translate(${dx} 0)`}><Schuko /></g>)}
    </g>
  );
};
/** The plug is held in front of the socket, then pushed in slowly: it gets smaller and its shadow closes in; a soft ring of light when it is home. */
const MainsLead: React.FC<{ lead: Lead; t: number; k: number }> = ({ lead: { way, bend: [a, b, c], socket: [x, y] }, t, k }) => {
  const pull = 1 - soft(t, SWAP.plug, SWAP.plug + 28);
  const home = ramp(t, SWAP.plug + 20, SWAP.plug + 60);
  const cord = `${way}C${a.map(fine).join(" ")} ${fine(b[0])} ${fine(b[1] + pull * 26)} ${fine(c[0])} ${fine(c[1] + pull * 26)}`;
  return (
    <g opacity={soft(t, 26, 44).toFixed(3)}>
      <path d={cord} fill="none" stroke={INK} strokeWidth={6.5 * k} /><path d={cord} fill="none" stroke="#47536D" strokeWidth={3.4 * k} />
      <circle cx={fine(x + 3 + pull * 6)} cy={fine(y + 4 + pull * 34)} r={fine(11.5 * k * (1 + pull * 0.35))} fill={INK} opacity="0.2" />
      <g transform={`translate(${fine(x + pull * 3)} ${fine(y + pull * 26)}) scale(${(k * (1 + pull * 0.35)).toFixed(3)})`}><circle r="11.500" fill="#33415F" stroke={INK} strokeWidth="2.200" /><path d="M-6.500 -5.500A8.500 8.500 0 0 1 3 -7.800" fill="none" stroke="#8FA2C6" strokeWidth="1.900" /><path d="M-3 -5V5M0 -5.500V5.500M3 -5V5" stroke="#141B2D" strokeWidth="1.500" /></g>
      {home > 0 && home < 1 && <path d={marks(range(9), (i) => { const angle = (i / 9) * Math.PI * 2 + 0.3; const [cos, sin] = [Math.cos(angle), Math.sin(angle)]; return `M${fine(x + cos * mix(19, 28, home))} ${fine(y + sin * mix(19, 28, home))}L${fine(x + cos * mix(22, 36, home))} ${fine(y + sin * mix(22, 36, home))}`; })} stroke="#F5A300" strokeWidth={fine(3 * (1 - 0.6 * home))} opacity={Math.sin(Math.PI * soft(home, 0, 1)).toFixed(3)} />}
    </g>
  );
};

/** A server rack rolls in with a cat asleep on it, units are pushed in and wake up, cables climb to the router under the object; a disk fails, is swapped, and nothing stops. */
export const ServerLights: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { racks, cables, leads, strip } = rackSceneOf(page);
  const online = soft(t, SWAP.online, SWAP.online + 44);
  const waves = [0, 1, 2].map((i) => { const age = t - SWAP.online - i * 36; const k = (Math.max(0, age) / 108) % 1; return { r: (74 + k * 62) * page.k, seen: Math.sin(Math.PI * k) ** 1.6 }; });
  return (
      <Full opacity={seen}>
        <defs><radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="100" cy="104" r="124"><stop offset="0.35" stopColor="#55D08E" stopOpacity="0.5" /><stop offset="1" stopColor="#55D08E" stopOpacity="0" /></radialGradient></defs>
        <g transform={page.to}><g transform={page.object}><circle cx="100" cy="104" r="124" fill={`url(#${id}g)`} opacity={fine(online * (0.85 + 0.15 * Math.sin(t * 0.07)))} /></g></g>
        <g transform={page.to}>
          <g fill="none" stroke="#22A05A" strokeWidth="4">{waves.map(({ r, seen: isSeen }, i) => isSeen > 0.02 && <path key={i} d={[-1, 1].map((side) => { const [cx, cy] = [100, page.y(104)]; return `M${fine(cx + side * r * 0.88)} ${fine(cy - r * 0.48)}A${fine(r)} ${fine(r)} 0 0 ${side > 0 ? 1 : 0} ${fine(cx + side * r * 0.88)} ${fine(cy + r * 0.48)}`; }).join("")} opacity={isSeen.toFixed(3)} />)}</g>
          {strip ? <PowerStrip at={strip} t={t} /> : leads.map(({ socket: [x, y] }, i) => <g key={i} opacity={soft(t, 18, 38).toFixed(3)} transform={`translate(${x} ${y})`}><path d={block(-16, -16, 36, 36, 5)} fill={INK} opacity="0.16" /><path d={block(-18, -18, 36, 36, 5)} fill="#F8FAFD" stroke={INK} strokeWidth="2.200" /><Schuko /></g>)}
          {leads.map((lead, i) => <MainsLead key={i} lead={lead} t={t - i * 5} k={strip ? 0.86 : 1} />)}
          {racks.map((rack, i) => <RackView key={i} rack={rack} t={t} />)}
          <g transform={page.object}><Router t={t} cables={cables} /></g>
          {cables.map((cable, i) => <NetCable key={i} cable={cable} t={t} k={1} />)}
        </g>
      </Full>
  );
};

/* ------------------------------------------------------------------ DataRain */
const CARD_WORDS = "ENGLISH JOBS IN GERMANY";
const PUNCHES = punchesOf(CARD_WORDS);
const CARD_TONES = ["#F6E4B0", "#F7C9BE", "#BFDDF2", "#CDE8BF"];
const TINTS = ["#1F6FEB", "#DD1F26", "#22A05A", "#FFC53D", "#8E5BD0"];
/** Lines of writing on a label. */
const writing = (x: number, y: number, wide: number, lines: number, step: number) => marks(range(lines), (i) => `M${fine(x)} ${fine(y + i * step)}h${fine(wide * [1, 0.7, 0.85][i % 3])}`);
const MediaFace: React.FC<{ kind: Kind; tone: number; t: number; turn: number }> = ({ kind, tone, t, turn }) => {
  const tint = TINTS[tone % TINTS.length];
  if (kind === "card") return (
    <>
      <path d="M-27 -14.500H32.500V14.500H-32.500V-9Z" fill={CARD_TONES[tone % 4]} stroke={INK} strokeWidth="1.500" />
      <text x="-24" y="-9.800" fontSize="4.200" fill="#6B5A34" {...LABEL} textAnchor="start" letterSpacing=".55">{CARD_WORDS}</text>
      <path d={marks(PUNCHES, ([column, row]) => `M${fine(-28.5 + column * 2.5)} ${fine(-7.4 + row * 1.85)}h1.500v1.400h-1.500Z`)} fill="#2C2A33" />
      <path d={marks(range(5), (i) => `M-30 ${fine(-3.2 + i * 3.7)}H30`)} stroke={INK} strokeWidth=".4" opacity="0.22" /><path d="M-25.500 -13H31" stroke="#fff" strokeWidth="1" opacity="0.8" />
    </>
  );
  if (kind === "reel") return (
    <>
      <circle r="36" fill="#C3CEE1" stroke={INK} strokeWidth="2.200" /><circle r="31" fill="#5B3A29" stroke={INK} strokeWidth="1.300" /><path d={ellipse(0, 0, 27) + ellipse(0, 0, 23) + ellipse(0, 0, 19)} fill="none" stroke="#7D5743" strokeWidth="1.100" />
      {/* the front flange with its three windows */}
      <path fillRule="evenodd" d={`${ellipse(0, 0, 36)}${marks(range(3), (i) => { const a = i * 2.094 - 1.57; const spot = (r: number, w: number) => `${fine(Math.cos(a + w) * r)} ${fine(Math.sin(a + w) * r)}`; return `M${spot(16, -0.62)}L${spot(30.5, -0.78)}A30.500 30.500 0 0 1 ${spot(30.5, 0.78)}L${spot(16, 0.62)}A16 16 0 0 0 ${spot(16, -0.62)}Z`; })}`} fill="#E9EEF7" stroke={INK} strokeWidth="1.500" />
      <circle r="11" fill={tint} stroke={INK} strokeWidth="1.700" /><circle r="4.600" fill="#0C1628" /><path d="M0 -11V-7M9.500 5.500L6 3.500M-9.500 5.500L-6 3.500" stroke="#fff" strokeWidth="1.900" /><path d="M-24 -23A33 33 0 0 1 -5 -33" fill="none" stroke="#fff" strokeWidth="2.200" />
    </>
  );
  if (kind === "floppy") return (
    <>
      <path d="M-23 -23H23V-12H20.500V-8H23V23H-23Z" fill="#262C3A" stroke={INK} strokeWidth="1.700" /><path d="M-21 -21.300H21" stroke="#5B6786" strokeWidth="1.300" />
      <path d={block(-19, -19.5, 30, 13, 1)} fill="#FBF6EA" /><path d="M-19 -19.500H11V-16.500H-19Z" fill={tint} /><path d={writing(-16, -13.5, 22, 2, 3.6)} stroke="#7C89A3" strokeWidth="1" />
      <circle cy="3" r="8.600" fill="#8A8FA0" stroke={INK} strokeWidth="1.400" /><circle cy="3" r="5.600" fill="#EDEAF2" stroke={INK} strokeWidth="1.200" /><path d={block(-2.6, 13, 5.2, 9, 2.6)} fill="#6B4A3A" stroke={INK} strokeWidth="1.200" /><path d={ellipse(10.5, 1, 1.1)} fill="#EDEAF2" />
    </>
  );
  if (kind === "disk") return (
    <>
      <path d="M-16 -16.500H12.500L16 -13V16.500H-16Z" fill={["#1F4FA8", "#2C3648", "#B3271E", "#1E7D4C"][tone % 4]} stroke={INK} strokeWidth="1.600" /><path d="M-14 -14.800H11" stroke="#fff" strokeWidth="1.100" opacity="0.5" />
      <path d="M-9 -16H8.500V-4.500H-9Z" fill="#C3CEE1" stroke={INK} strokeWidth="1.200" /><path d="M2.500 -14.500H6.500V-6.500H2.500Z" fill="#2C3648" /><path d="M-7 -14V-6.500" stroke="#fff" strokeWidth="1.300" />
      <path d={block(-12, 0, 24, 16, 1)} fill="#FBF6EA" stroke={INK} strokeWidth=".9" /><path d="M-12 .8H12V3.200H-12Z" fill={tint} /><path d={writing(-9.5, 6.5, 18, 3, 3.3)} stroke="#7C89A3" strokeWidth="1" /><path d="M-14.800 12.500h1.600v2h-1.600Z" fill="#0C1628" />
    </>
  );
  if (kind === "cassette") return (
    <>
      <path d={block(-19, -12.5, 38, 25, 2)} fill={tone % 2 ? "#2C3648" : "#E9E4D8"} stroke={INK} strokeWidth="1.600" /><path d={block(-15.5, -9.7, 31, 16, 1.2)} fill={tint} stroke={INK} strokeWidth="1" /><path d="M-14 -7.800H14" stroke="#fff" strokeWidth="2.200" />
      <path d={block(-11.5, -4.5, 23, 7.6, 3.8)} fill="#FBF6EA" stroke={INK} strokeWidth="1.100" /><path d="M-3.500 -3H3.500V1.600H-3.500Z" fill="#5B3A29" />
      {[-7.2, 7.2].map((x) => <g key={x} transform={`translate(${x} -.7) rotate(${fine(turn * 2)})`}><circle r="2.900" fill="#fff" stroke={INK} strokeWidth="1" /><path d="M0 -2.700V-1.300M2.300 1.400L1.200 .7M-2.300 1.400L-1.200 .7" stroke={INK} strokeWidth=".9" /></g>)}
      <path d="M-11 12.300L-8.500 7.500H8.500L11 12.300Z" fill="#00000022" stroke={INK} strokeWidth="1" /><path d={ellipse(-5, 10.3, 0.9) + ellipse(5, 10.3, 0.9)} fill={INK} />
    </>
  );
  if (kind === "disc") {
    // the tracks bend the light: the colours keep their place in the room while the disc turns
    const beam = (a: number, wide: number) => `M${fine(Math.cos(a - wide) * 6.5)} ${fine(Math.sin(a - wide) * 6.5)}L${fine(Math.cos(a - wide) * 20)} ${fine(Math.sin(a - wide) * 20)}A20 20 0 0 1 ${fine(Math.cos(a + wide) * 20)} ${fine(Math.sin(a + wide) * 20)}L${fine(Math.cos(a + wide) * 6.5)} ${fine(Math.sin(a + wide) * 6.5)}Z`;
    const still = (-turn * Math.PI) / 180 + Math.sin(t * 0.05 + tone) * 0.16;
    return (
      <>
        <circle r="21" fill="#DCE4F0" stroke={INK} strokeWidth="1.600" />
        {["#FF9C8F", "#FFD98A", "#A5E3B0", "#8FC3FF", "#C7A8F0"].map((color, i) => <path key={color} d={beam(still - 0.95 + i * 0.27, 0.15) + beam(still + 2.19 + i * 0.27, 0.15)} fill={color} />)}
        <path d={beam(still + 0.75, 0.13) + beam(still + 3.89, 0.13)} fill="#fff" /><circle r="6.800" fill="#F4F7FC" stroke="#8FA2C6" strokeWidth="1.100" /><circle r="3.100" fill="#7C89A3" stroke={INK} strokeWidth="1.200" /><circle r="17.500" fill="none" stroke="#fff" strokeWidth=".9" opacity="0.7" />
      </>
    );
  }
  if (kind === "video") return (
    <>
      <path d={block(-32, -17.5, 64, 35, 2)} fill="#232836" stroke={INK} strokeWidth="1.800" /><path d="M-30 -15.500H30" stroke="#5B6786" strokeWidth="1.400" />
      <path d={block(-27, -11, 12, 21, 1.5) + block(15, -11, 12, 21, 1.5)} fill="#8FA2C6" stroke={INK} strokeWidth="1.200" /><path d={ellipse(-21, -0.5, 4.6) + ellipse(21, -0.5, 4.6)} fill="#F4F7FC" stroke={INK} strokeWidth="1.300" />
      <path d={block(-12, -12, 24, 23, 1)} fill="#FBF6EA" stroke={INK} strokeWidth="1" /><path d="M-12 -12H12V-7.500H-12Z" fill={tint} /><path d={writing(-9, -3, 17, 4, 3.7)} stroke="#7C89A3" strokeWidth="1.100" />
    </>
  );
  if (kind === "drive") return (
    <>
      <path d={block(-25.5, -18, 51, 36, 2.2)} fill="#A9B5CB" stroke={INK} strokeWidth="1.800" /><path d="M-23 -16H23" stroke="#fff" strokeWidth="1.500" />
      <circle cx="-6" cy="0" r="14.500" fill="#C3CEE1" stroke="#7C89A3" strokeWidth="1.300" /><circle cx="-6" cy="0" r="4.200" fill="#8E9CB8" stroke={INK} strokeWidth="1.100" /><path d="M-17 -5A12 12 0 0 1 -8 -12" fill="none" stroke="#fff" strokeWidth="1.500" />
      <path d={block(3, -12, 19, 21, 1)} fill="#FBF6EA" stroke={INK} strokeWidth="1" /><path d="M3 -12H22V-7.500H3Z" fill={tint} /><path d={writing(5.5, -3.5, 13, 3, 3.4)} stroke="#7C89A3" strokeWidth="1" />
      <path d={marks([[-22.5, -15], [22.5, -15], [-22.5, 15], [22.5, 15]] as const, ([x, y]) => ellipse(x, y, 1.6))} fill="#fff" stroke={INK} strokeWidth=".9" /><path d={marks(range(8), (i) => `M${-8 + i * 3} 18V14.500`)} stroke="#E3A233" strokeWidth="1.500" />
    </>
  );
  if (kind === "chip") return (
    <>
      <path d="M-9 -11.500H4.500L9 -7V11.500H-9Z" fill={tone % 2 ? "#1F4FA8" : "#2C3648"} stroke={INK} strokeWidth="1.500" /><path d={marks(range(5), (i) => `M${fine(-6 + i * 2.6)} -9V-5.500`)} stroke="#F5C04A" strokeWidth="1.500" strokeLinecap="butt" />
      <path d={block(-6.5, -2.5, 13, 11, 1)} fill="#FBF6EA" /><path d="M-6.500 -2.500H6.500V.5H-6.500Z" fill={tint} /><text y="7" fontSize="5.800" fill={INK} {...LABEL}>64 GB</text>
    </>
  );
  return (
    <>
      <path d="M-22 -5H-10V5H-22Z" fill="#DDE3EE" stroke={INK} strokeWidth="1.700" /><path d="M-19.500 -2.800h2.600v2h-2.600ZM-19.500 1h2.600v2h-2.600Z" fill={INK} />
      <path d={block(-11, -7.5, 33, 15, 4)} fill="#1F6FEB" stroke={INK} strokeWidth="1.900" /><path d="M-7 -5H15" stroke="#A9CDFF" strokeWidth="1.500" /><path d="M-8 6H16Q20 6 20.500 2L20.500 -1Q19 3 14 3H-8Z" fill="#1148A5" />
      <text x="2" y="3.200" fontSize="8" fill="#fff" {...LABEL}>64 GB</text><circle cx="17" r="2.400" fill={blend("#1148A5", "#9BF0BE", soft(t, FROM - 12, FROM + 6))} stroke={INK} strokeWidth="1" />{t > FROM - 12 && <circle cx="17" r={fine(4.4 + Math.sin(t * 0.1) * 1.2)} fill="#2FC574" opacity={fine(0.4 * soft(t, FROM - 12, FROM + 6))} />}
    </>
  );
};
const Medium: React.FC<{ piece: Piece; t: number }> = ({ piece, t }) => {
  if (t < piece.lands - piece.lasts) return null;
  const { x, y, turn, flip } = pieceAt(piece, t);
  const isBack = flip < 0;
  const thin = Math.max(0.12, Math.abs(flip));
  const { wide, tall } = BODIES[piece.kind];
  const lies = soft(t, piece.lands - 12, piece.lands + 4);
  const round = piece.kind === "disc" || piece.kind === "reel";
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(turn)}) scale(1 ${thin.toFixed(3)})`}>
      {lies > 0 && <path d={round ? ellipse(2, 3, wide / 2) : block(-wide / 2 + 2, -tall / 2 + 3, wide, tall, 2)} fill={INK} opacity={fine(0.24 * lies)} />}
      {isBack && piece.kind !== "disc"
        ? <><path d={block(-wide / 2, -tall / 2, wide, tall, 2)} fill={piece.kind === "card" ? "#D9C48C" : "#5C6A88"} stroke={INK} strokeWidth="1.600" /><path d={`M${-wide / 2 + 3} ${-tall / 2 + 3}H${wide / 2 - 3}`} stroke="#fff" strokeWidth="1.200" opacity="0.5" /></>
        : <MediaFace kind={piece.kind} tone={piece.tone} t={t} turn={turn} />}
    </g>
  );
};

/** Seventy years of data carriers rain down past the object and pile up, from the punched card to the memory card; a small stick lands on top and everything streams through it into the object. */
export const DataRain: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { pieces, streams, stick } = heapOf(page);
  const shown = isLite ? pieces.filter((_, i) => i % 2 === 0) : pieces;
  const fills = soft(t, FROM + 60, FROM + 110);
  const bits = streams.flatMap((stream, s) => range(isLite ? BITS / 2 : BITS).map((i) => ({ i: i + s * BITS, bit: bitAt(stream, i, t) })));
  const saved = soft(t, SAVED, SAVED + 30);
  return (
      <Full opacity={seen * soft(t, 0, 20)}>
        <defs><radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="100" cy="102" r="122"><stop offset="0.3" stopColor="#5B93F5" stopOpacity="0.85" /><stop offset="1" stopColor="#6FA3F7" stopOpacity="0" /></radialGradient></defs>
        <g transform={page.to}><g transform={page.object}><circle cx="100" cy="102" r="122" fill={`url(#${id}g)`} opacity={(fills * (0.85 + 0.15 * Math.sin(t * 0.06))).toFixed(3)} /></g></g>
        <g transform={page.to}>
          <ellipse cx="100" cy={page.isShort ? 498 : 390} rx={page.isShort ? 176 : 390} ry="9" fill={INK} opacity={(0.13 * ramp(t, 20, 60)).toFixed(3)} />
          {shown.map((piece, i) => <Medium key={i} piece={piece} t={t} />)}
          <g opacity={soft(t, stick.lands - stick.lasts, stick.lands - stick.lasts + 18).toFixed(3)}><Medium piece={stick} t={t} /></g>
          <g fill="none">
            {TINTS.map((color, c) => {
              const mine = bits.filter(({ i, bit }) => bit && i % TINTS.length === c);
              const d = marks(mine, ({ bit }) => { if (!bit) return ""; const h = 4.6 * bit.size; const w = 2.9 * bit.size; return bit.isOne ? `M${fine(bit.x - w * 0.8)} ${fine(bit.y - h * 0.5)}L${fine(bit.x)} ${fine(bit.y - h)}V${fine(bit.y + h)}` : ellipse(bit.x, bit.y, w, h); });
              return <g key={color}><path d={d} stroke={INK} strokeWidth="4.600" /><path d={d} stroke={c === 3 ? "#FFC53D" : color} strokeWidth="2.500" /></g>;
            })}
          </g>
          {/* all is saved */}
          {saved > 0 && (
            <g transform={`translate(${fine(page.x(205))} ${fine(page.y(34))}) scale(${(0.6 + 0.4 * saved).toFixed(4)})`} opacity={saved.toFixed(3)}>
              <circle cx="2" cy="3" r="16" fill={INK} opacity="0.2" /><circle r="16" fill="#22A05A" stroke={INK} strokeWidth="2.600" /><path d="M-11 -5.500A12.300 12.300 0 0 1 -1 -12.300" fill="none" stroke="#9BF0BE" strokeWidth="2" />
              <path d="M-7 .5L-2 5.800L7.500 -5.500" fill="none" stroke="#fff" strokeWidth="4.200" strokeDasharray={`${fine(26 * soft(t, SAVED + 16, SAVED + 44))} 40`} opacity={soft(t, SAVED + 16, SAVED + 22).toFixed(3)} />
            </g>
          )}
        </g>
      </Full>
  );
};

/* ------------------------------------------------------------------ CodeTyping */
const PAPER = { front: "#FFE9A6", shade: "#EFD283", back: "#DDBE74", backShade: "#C7A65C" };
const HOUSE = { body: "#5F8F8B", dark: "#3C6562", light: "#8FBDB6", cream: "#F6EFDC" };
const TRACKS = [-0.8, -0.56, -0.14, 0.1, 0.34]; // the five rows of holes, the feed holes run between the second and the third
/** The part of the tape that lies behind the object, or the part before it: paper, edges, holes, print. */
const TapeLayer: React.FC<{ tape: Tape; fed: number; t: number; isFront: boolean }> = ({ tape, fed, t, isFront }) => {
  // when the motor runs, single holes cannot be followed: as on film they melt into lines along the tape
  const blurs = soft(speedAt(t), 0.8, 11);
  const end = Math.min(fed, tape.long);
  const steps = Math.floor(end / tape.step);
  const samples = range(steps + 2).map((i) => {
    const s = Math.min(end, i * tape.step);
    const [low, high] = [spotOn(tape, s, -1, t, end), spotOn(tape, s, 1, t, end)];
    const [before, after] = [spotOn(tape, Math.max(0, s - 2), 0, t, end), spotOn(tape, Math.min(tape.long, s + 2), 0, t, end)];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    // how much of its breadth is seen, and which side: above 0 the printed one
    const seen = (dx * (high[1] - low[1]) - dy * (high[0] - low[0])) / (Math.hypot(dx, dy) * HALF * 2 || 1);
    return { low, high, seen, isHere: tape.isFront[Math.min(tape.isFront.length - 1, i)] === isFront };
  });
  const fills = { front: "", shade: "", back: "", backShade: "" };
  let [edges, shadow] = ["", ""];
  let start = 0;
  const kindOf = (i: number) => { const { seen, isHere } = samples[i]; return !isHere ? "" : seen > 0 ? (seen > 0.72 ? "front" : "shade") : seen < -0.72 ? "back" : "backShade"; };
  const dot = ([x, y]: readonly [number, number]) => `${fine(x)} ${fine(y)}`;
  for (let i = 1; i <= samples.length; i++) {
    const kind = kindOf(start);
    if (i < samples.length - 1 && kindOf(i) === kind) continue;
    const last = Math.min(i, samples.length - 1);
    if (kind && last > start) {
      const part = samples.slice(start, last + 1);
      const [top, bottom] = [part.map((q) => dot(q.high)).join("L"), part.map((q) => dot(q.low)).reverse().join("L")];
      fills[kind as keyof typeof fills] += `M${top}L${bottom}Z`;
      edges += `M${top}M${bottom}`;
      if (isFront) shadow += `M${top}L${bottom}Z`;
    }
    start = i;
    if (i >= samples.length - 1) break;
  }
  const streaks = blurs <= 0 ? "" : [...TRACKS, -0.35].map((track) => samples.map(({ isHere, seen }, i) => {
    if (!isHere || Math.abs(seen) < 0.3) return "";
    const isFirst = !i || !samples[i - 1].isHere || Math.abs(samples[i - 1].seen) < 0.3;
    return `${isFirst ? "M" : "L"}${dot(spotOn(tape, Math.min(end, i * tape.step), track, t, end))}`;
  }).join("")).join("");
  const tip = samples[samples.length - 1];
  if (tip.isHere && fed < tape.long) edges += `M${dot(tip.low)}L${dot(tip.high)}`;
  let [holes, feeds, print] = ["", "", ""];
  const first = Math.max(0, Math.floor((fed - tape.long) / PITCH));
  for (let n = first; (n + 0.5) * PITCH < fed; n++) {
    const s = fed - (n + 0.5) * PITCH;
    const sample = samples[Math.min(samples.length - 1, Math.round(s / tape.step))];
    if (!sample?.isHere || Math.abs(sample.seen) < 0.3 || s > tape.long) continue;
    const sign = signOf(n);
    sign.holes.forEach((track) => { holes += `M${dot(spotOn(tape, s, TRACKS[track - 1], t, end))}h.01`; });
    feeds += `M${dot(spotOn(tape, s, -0.35, t, end))}h.01`;
    if (sample.seen > 0.6) (GLYPHS[sign.print] ?? []).forEach((stroke) => { print += `M${stroke.map(([gx, gy]) => dot(spotOn(tape, s - (gx - 1) * 1.15, 0.93 - gy * 0.105, t, end))).join("L")}`; });
  }
  return (
    <>
      {isFront && <path d={shadow} fill={INK} opacity="0.2" transform="translate(2.500 5)" />}
      {(Object.keys(fills) as (keyof typeof fills)[]).map((kind) => fills[kind] && <path key={kind} d={fills[kind]} fill={PAPER[kind]} stroke={PAPER[kind]} strokeWidth=".7" />)}
      <path d={edges} fill="none" stroke={INK} strokeWidth="1.700" />
      {streaks && <path d={streaks} fill="none" stroke="#7A6640" strokeWidth="1.500" opacity={fine(0.42 * blurs)} />}
      <g opacity={(1 - blurs * 0.86).toFixed(3)}><path d={holes} fill="none" stroke="#2B2620" strokeWidth="1.750" /><path d={feeds} fill="none" stroke="#2B2620" strokeWidth=".9" /></g>
      <path d={print} fill="none" stroke="#1F3E8A" strokeWidth=".72" opacity={(1 - blurs * 0.9).toFixed(3)} />
    </>
  );
};
const KEYS = KEY_ROWS.flatMap((row, r) => [...row].map((key, i) => ({ key, x: -76 + r * 6 + i * 15.6, y: -47 + r * 14.6 })));
/** The machine: housing with the page it types, German keyboard, tape punch at its side with the roll of blank tape and the box for the chads. */
const Teleprinter: React.FC<{ t: number; fed: number }> = ({ t, fed }) => {
  const { key, deep } = keyAt(t);
  const fast = runs(t);

  const page = 10 + Math.min(1, fed / 1040) * 22;
  const start = soft(t, TAPE.run - 12, TAPE.run + 2) * (1 - soft(t, TAPE.run + 6, TAPE.run + 26));
  const roll = -fed / 17;
  const on = soft(t, TAPE.types - 14, TAPE.types + 4);
  const down = (k: string) => (k === key ? deep * 3 : 0);
  const chads = range(26).map((i) => ({ i, chad: chadAt(i, t) }));
  const level = Math.min(17, fed / 62);
  const cap = (x: number, y: number) => ellipse(x, y, 6.3, 5.7);
  return (
    <g>
      <path d="M-134 1H112L96 -8H-122Z" fill={INK} opacity="0.17" />
      {/* the page it types on, rising from the slot */}
      <path d={`M-46 -100V${fine(-110 - page)}Q0 ${fine(-114 - page)} 46 ${fine(-110 - page)}V-100Z`} fill="#fff" stroke={INK} strokeWidth="1.900" />
      <path d={range(4).filter((i) => fed > i * 260).map((i) => `M-38 ${fine(-106 - page + i * 7.5)}h${fine([52, 38, 60, 30][i] * Math.min(1, i ? fed / 260 - i : 1))}`).join("")} stroke="#1F3E8A" strokeWidth="2" strokeDasharray="7 2.500 14 2.500" strokeLinecap="butt" opacity={ramp(page, 11, 14)} />
      <path d="M-86 -58L-80 -101Q-78 -112 -67 -112H67Q78 -112 80 -101L86 -58Z" fill={HOUSE.body} stroke={INK} strokeWidth="2.400" /><path d="M58 -110.500H67Q77 -110.500 78.500 -100L84 -59H66Z" fill={HOUSE.dark} opacity="0.55" /><path d="M-76 -101Q-75 -108.500 -66 -108.500H48" fill="none" stroke={HOUSE.light} strokeWidth="2.400" />
      <path d={block(-52, -108, 104, 8, 4)} fill="#17302E" stroke={INK} strokeWidth="1.500" />
      <path d={`M${fine(-40 * Math.cos(fed / 120))} -107.500V-100.500`} stroke="#C3CEE1" strokeWidth="5" strokeLinecap="butt" />
      <path d={block(-48, -90, 96, 15, 2)} fill={INK} /><path d={block(-46.5, -88.5, 93, 12, 1)} fill="none" stroke={HOUSE.light} strokeWidth=".9" /><text y="-78.700" fontSize="11" letterSpacing="1.700" fill={HOUSE.cream} {...LABEL}>FERNSCHREIBER</text>
      <path d={range(6).map((i) => `M${54 + i * 4} -94L${55.5 + i * 4} -80`).join("")} stroke="#17302E" strokeWidth="1.900" /><circle cx="-64" cy="-83" r="5" fill={blend("#2F6A4C", "#9BF0BE", on)} stroke={INK} strokeWidth="1.700" /><circle cx="-64" cy="-83" r="8.500" fill="#2FC574" opacity={fine(0.3 * on)} />
      {/* keyboard deck, nearer to the eye */}
      <path d="M-90 -61H90L99 -9Q99.500 -2 92 -2H-92Q-99.500 -2 -99 -9Z" fill={HOUSE.light} stroke={INK} strokeWidth="2.400" /><path d="M-98 -11Q-98.500 -3.200 -92 -3.200H92Q98.500 -3.200 98 -11L97.400 -14H-97.400Z" fill={HOUSE.dark} opacity="0.6" /><path d="M-87.500 -58.500H87.500" stroke="#D5EAE5" strokeWidth="1.900" />
      <path d={block(-86, -56, 158, 50, 4)} fill="#24403E" stroke={INK} strokeWidth="1.700" />
      <path d={KEYS.map(({ x, y }) => ellipse(x, y + 3.4, 6.3, 5.7)).join("")} fill="#0E1F1E" />
      <path d={KEYS.filter((k) => k.key !== key).map(({ x, y }) => cap(x, y)).join("")} fill={HOUSE.cream} stroke={INK} strokeWidth="1.400" /><path d={KEYS.filter((k) => k.key === key).map(({ x, y }) => cap(x, y + deep * 3)).join("")} fill={blend(HOUSE.cream, "#FFC53D", deep * 1.6)} stroke={INK} strokeWidth="1.400" />
      <g fill={INK} fontSize="7.800" {...LABEL}>{KEYS.map(({ key: k, x, y }) => <text key={k} x={fine(x)} y={fine(y + 2.8 + down(k))} fontSize={k === ">" || k === "<" ? 5 : undefined}>{k === ">" ? "1.." : k === "<" ? "A.." : k}</text>)}</g>
      <path d={block(-46, -9.4 + down(" "), 78, 5.6, 2.8)} fill={blend(HOUSE.cream, "#FFC53D", key === " " ? deep * 1.6 : 0)} stroke={INK} strokeWidth="1.300" />
      {/* the red key starts the motor */}
      <circle cx="82" cy="-29" r="8.500" fill="#0E1F1E" /><circle cx="82" cy={fine(-31.5 + start * 3)} r="7.800" fill={blend("#C7281E", "#FF5A3C", fast)} stroke={INK} strokeWidth="1.700" /><path d={`M79.500 ${fine(-35.3 + start * 3)}L86 ${fine(-31.5 + start * 3)}L79.500 ${fine(-27.7 + start * 3)}Z`} fill="#fff" />
      {fast > 0 && <circle cx="82" cy="-31" r={fine(12 + Math.sin(t * 0.11) * 1.5)} fill="none" stroke="#FF5A3C" strokeWidth="2" opacity={fine(0.6 * fast)} />}
      {/* roll of blank tape over the punch */}
      <path d="M-108 -101V-120" stroke={INK} strokeWidth="6" /><path d="M-108 -101V-120" stroke="#7C89A3" strokeWidth="2.800" />
      <g transform={`translate(-108 -119) rotate(${fine((roll * 57.3) % 360)})`}><circle r="18" fill={PAPER.shade} stroke={INK} strokeWidth="2.200" /><path d={ellipse(0, 0, 15) + ellipse(0, 0, 12.2) + ellipse(0, 0, 9.4)} fill="none" stroke={PAPER.backShade} strokeWidth="1" /><circle r="6.400" fill="#1F6FEB" stroke={INK} strokeWidth="1.700" /><path d="M0 -5V5M-5 0H5" stroke="#fff" strokeWidth="1.700" /></g>
      <path d="M-90.500 -115Q-88 -104 -95 -92" fill="none" stroke={INK} strokeWidth="4" /><path d="M-90.500 -115Q-88 -104 -95 -92" fill="none" stroke={PAPER.front} strokeWidth="1.700" />
      <path d={block(-128, -99, 40, 99, 4)} fill="#7C89A3" stroke={INK} strokeWidth="2.300" /><path d="M-94 -96V-3H-90V-96Z" fill="#47536D" opacity="0.7" /><path d="M-125 -96H-96" stroke="#DDE3EE" strokeWidth="1.800" />
      <path d={block(-130, -94, 9, 24, 2)} fill="#0C1628" stroke={INK} strokeWidth="1.500" /><path d={block(-119, -90 + fast * (1.5 + 1.2 * Math.sin(t * 0.4)) + deep * 3, 20, 13, 2)} fill="#DDE3EE" stroke={INK} strokeWidth="1.500" /><path d="M-115 -73H-103M-115 -69H-103" stroke="#47536D" strokeWidth="1.500" />
      {/* the box where the chads fall, behind glass */}
      <path d={block(-123, -62, 27, 57, 3)} fill="#E6F0FC" stroke={INK} strokeWidth="1.700" />
      {level > 0.3 && <path d={`M-121.500 -7V${fine(-7 - level * 0.8)}Q-109.500 ${fine(-10 - level * 1.7)} -97.500 ${fine(-7 - level * 0.8)}V-7Z`} fill={PAPER.shade} stroke={PAPER.backShade} strokeWidth="1" />}
      <path d={range(Math.ceil(level * 2.4)).map((i) => ellipse(-119.5 + pick(i, "tpHeapX") * 20, -8.5 - pick(i, "tpHeapY") * level * 0.8, 1.2 * Math.min(1, level * 2.4 - i))).join("")} fill="#fff" stroke={PAPER.backShade} strokeWidth=".6" />
      <path d={chads.map(({ i, chad }) => { const r = chad ? chad.size * (1.3 - (i % 3) * 0.15) * (1 - soft(chad.y, 42 - level, 50 - level)) : 0; return chad && r > 0.02 ? ellipse(-109.5 + chad.x * 1.4, -60 + chad.y, r) : ""; }).join("")} fill={PAPER.front} stroke="#8A6A2A" strokeWidth=".6" />
      <path d="M-119.500 -58V-24" stroke="#fff" strokeWidth="2.600" opacity="0.9" />
    </g>
  );
};
/** A German teleprinter types a small program that never ends; its punched tape climbs the page and winds round the object. */
export const CodeTyping: React.FC<ObjectFx> = ({ size, duration, room, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOfObject(size, room, W, H);
  const { tape, machine } = settingOf(page);
  const fed = fedAt(t);
  // heavy: it comes up slowly and stands
  const come = 1 - soft(t, 0, 40);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <g transform={page.to || undefined}>
          {fed > 0 && <TapeLayer tape={tape} fed={fed} t={t} isFront={false} />}
          <g transform={`translate(${page.isShort ? machine.x : fine(machine.x + come * 260)} ${fine(machine.y + (page.isShort ? come * 190 : 0))}) scale(${machine.k})`}><Teleprinter t={t} fed={fed} /></g>
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <g transform={page.to || undefined}>{fed > 0 && <TapeLayer tape={tape} fed={fed} t={t} isFront />}</g>
      </OnObject>
    </>
  );
};

export const pack10 = { scene: { circuitTrace: CircuitTrace, dataRain: DataRain, networkPulse: NetworkPulse, serverLights: ServerLights }, object: { codeTyping: [CodeTyping, 0] } } satisfies Pack;
