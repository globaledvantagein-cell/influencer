import React from "react";
import { BLUE, BLUE_D, BLUE_L, GREEN, GREEN_D, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "../objectStyle";
import { FONT } from "../theme";
import { INK, mix, pick, range } from "../vfxTools";
import { alongWay, besideWay, box, clamp01, gearOf, hull, n1, n2, n4, open, oval, type P2, poly, TAU, type Way } from "./pack33Page";
import { ARM, HAMMER, type Works } from "./pack33Works";
import { bump, nudge, soft, soften } from "./softMotion";

/** The parts of the paper machine, drawn in pixels of the page. How they work: pack33Works.ts. */
export const WOOD = { lit: "#F8DFB6", body: "#E6BC84", dark: "#C48E52", deep: "#8F6233" };
export const STEEL = { lit: "#EEF2F8", body: "#B9C4D6", dark: "#7E8CA5" };
/** Things have a depth that goes up and to the right. */
const DEEP: P2 = [0.52, -0.34];
const slab = (front: readonly P2[], deep: number) => hull([...front, ...front.map(([x, y]): P2 => [x + DEEP[0] * deep, y + DEEP[1] * deep])]);
export const place = (x: number, y: number, a = 0, k = 1) => `translate(${n2(x)} ${n2(y)}) rotate(${n2((a * 180) / Math.PI)}) scale(${n4(k)})`;

/* ------------------------------------------------ what stands still */
const Bolt: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 5 }) => <><circle cx={n1(x)} cy={n1(y)} r={r} fill={STEEL.lit} stroke={INK} strokeWidth="2.4" /><path d={`M${n1(x - r * 0.5)} ${n1(y + r * 0.3)}L${n1(x + r * 0.5)} ${n1(y - r * 0.3)}`} stroke={INK} strokeWidth="1.8" /></>;
const Beam: React.FC<{ from: P2; to: P2; w: number; deep?: number }> = ({ from, to, w, deep = 16 }) => {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const [nx, ny] = [(-(to[1] - from[1]) / l) * w * 0.5, ((to[0] - from[0]) / l) * w * 0.5];
  const front: P2[] = [[from[0] + nx, from[1] + ny], [to[0] + nx, to[1] + ny], [to[0] - nx, to[1] - ny], [from[0] - nx, from[1] - ny]];
  const at = (k: number, u: number): P2 => [mix(from[0], to[0], k) + nx * u, mix(from[1], to[1], k) + ny * u];
  return <><path d={poly(slab(front, deep))} fill={WOOD.dark} stroke={INK} strokeWidth="4.5" /><path d={poly(front)} fill={WOOD.body} stroke={INK} strokeWidth="2.4" /><path d={open([at(0.08, -0.4), at(0.8, -0.4)]) + open([at(0.2, 0.3), at(0.92, 0.3)])} stroke={WOOD.dark} strokeWidth="2" fill="none" /></>;
};
/** A gutter in which something runs: far wall, bed, near lip. */
export const Gutter: React.FC<{ way: Way; q: number; tone?: [string, string, string] }> = ({ way, q, tone = [WOOD.lit, WOOD.body, WOOD.dark] }) => {
  const [far, near] = [open(besideWay(way, 5 * q)), open(besideWay(way, -17 * q))];
  return <g fill="none"><path d={far} stroke={INK} strokeWidth={n1(15 * q)} /><path d={near} stroke={INK} strokeWidth={n1(24 * q)} /><path d={far} stroke={tone[2]} strokeWidth={n1(8 * q)} /><path d={near} stroke={tone[1]} strokeWidth={n1(16 * q)} /><path d={open(besideWay(way, -12.5 * q))} stroke={tone[0]} strokeWidth={n1(4.5 * q)} /></g>;
};
export const Bench = React.memo(({ works, W, H }: { works: Works; W: number; H: number }) => {
  const { floor, q } = works;
  const back = floor - 30 * q;
  return (
    <>
      <path d={box(-20, back, W + 40, H)} fill={WOOD.body} /><path d={box(-20, back, W + 40, 8 * q)} fill={WOOD.lit} />
      <path d={box(-20, floor + 19, W + 40, H)} fill={WOOD.dark} /><path d={`M-20 ${n1(back)}H${W + 20}M-20 ${n1(floor + 19)}H${W + 20}`} stroke={INK} strokeWidth="5" />
      <path d={range(Math.ceil(W / 168) + 1).map((i) => { const x = i * 168 + 70 * pick(i, "bench"); return `M${n1(x)} ${n1(floor + 3)}q44 -5 96 1M${n1(x + 60)} ${n1(floor - 12 * q)}h70M${n1(x + 20)} ${n1(floor + 34)}q50 7 108 0`; }).join("")} stroke={WOOD.deep} strokeWidth="2.4" fill="none" opacity="0.6" />
    </>
  );
});
Bench.displayName = "Bench";
/** The wooden frame: rail for the cart, posts, gutter, pulleys. */
export const Frame = React.memo(({ works, isShort }: { works: Works; isShort: boolean }) => {
  const { rail, railAt, floor, track, gate, crank, q, cord, press, dock } = works;
  const top = floor - 14 * q;
  const hangers = (isShort ? [470, 600] : [330, 520]).map((x) => { const at = track.spots.reduce<P2>((best, p) => (Math.abs(p[0] - x) < 5 && p[1] > best[1] ? p : best), [x, 0]); return `M${x + 10} ${n1(railAt(x))}V${n1(at[1] + 12)}`; }).join("");
  const far = open(rail.map(([x, y]) => [x + 14 * q, y - 10 * q]));
  return (
    <>
      {isShort ? [44, 664].map((x) => <Beam key={x} from={[x, top]} to={[x, railAt(x) + 8]} w={24 * q} />) : <path d={[96, 660, 1240, 1330].map((x) => `M${x + 8} -20V${n1(railAt(x) - 4)}`).join("")} stroke={INK} strokeWidth="4" fill="none" />}
      <Beam from={isShort ? [900, top] : [dock[0] + 20, dock[1] + 14]} to={isShort ? [900, press[1] + 40] : [press[0] - 30, press[1] + 40]} w={22 * q} />
      <path d={hangers} stroke={INK} strokeWidth="9" /><path d={hangers} stroke={STEEL.body} strokeWidth="4" />
      <path d={far} stroke={INK} strokeWidth={n1(9 * q)} /><path d={far} stroke={STEEL.dark} strokeWidth={n1(4 * q)} />
      <path d={range(Math.floor((dock[0] + 60) / 62)).map((i) => { const x = -40 + i * 62; return open([[x, railAt(x)], [x + 14 * q, railAt(x) - 10 * q]]); }).join("")} stroke={INK} strokeWidth="6" />
      <Gutter way={track} q={q} />
      <Beam from={[crank[0], top + 6]} to={crank} w={17 * q} deep={10} />
      {cord.slice(1, -1).map(([x, y], i) => <g key={i}><circle cx={n1(x)} cy={n1(y)} r={n1(9 * q)} fill={YELLOW} stroke={INK} strokeWidth="3" /><circle cx={n1(x)} cy={n1(y)} r="2.4" fill={INK} /></g>)}
      <Bolt x={gate[0] - 14} y={gate[1] + 10} r={4} />
    </>
  );
});
Frame.displayName = "Frame";
/** The near rail, in front of the marble run. */
export const Rail = React.memo(({ works }: { works: Works }) => {
  const line = open(works.rail);
  return <><path d={line} stroke={INK} strokeWidth={n1(13 * works.q)} /><path d={line} stroke={STEEL.body} strokeWidth={n1(7 * works.q)} /><path d={line} stroke={STEEL.lit} strokeWidth={n1(2.4 * works.q)} transform={`translate(0 ${n1(-1.6 * works.q)})`} /></>;
});
Rail.displayName = "Rail";
const WHEEL = { big: gearOf(26, 100, 11, 74), hub: gearOf(12, 34, 8, 12), small: gearOf(12, 23, 7), mid: gearOf(20, 38, 7, 24), press: gearOf(16, 34, 7, 20) };
const SPOKES = range(5).map((j) => { const [c, s] = [Math.cos((j / 5) * TAU), Math.sin((j / 5) * TAU)]; return poly([[c * 30 - s * 9, s * 30 + c * 9], [c * 76 - s * 6, s * 76 + c * 6], [c * 76 + s * 6, s * 76 - c * 6], [c * 30 + s * 9, s * 30 - c * 9]]); }).join("");
/** Far away, pale: big wheels. */
export const FarWheels: React.FC<{ spots: readonly (readonly [number, number, number])[]; turn: number }> = ({ spots, turn }) => (
  <g stroke="#C5CEE6" strokeWidth="3.4" fill="#E2E7F6" fillRule="evenodd">
    {spots.map(([x, y, k], i) => <g key={i} transform={place(x, y, ((i % 2 ? -1 : 1) * turn * 0.16) / k + i, k)}><path d={WHEEL.big} /><path d={SPOKES} /><path d={WHEEL.hub} /></g>)}
  </g>
);

/* ------------------------------------------------ paper */
/** The form; `done` 0 to 1 = the mark of the stamp. */
export const Form: React.FC<{ done: number }> = ({ done }) => (
  <>
    <path d="M-52 -96H40L54 -82V0H-52Z" fill={PAPER} stroke={INK} strokeWidth="4.4" /><path d="M40 -96V-82H54Z" fill={PAPER_D} stroke={INK} strokeWidth="2.6" />
    <text x="-43" y="-75" fontFamily={FONT.display} fontWeight="700" fontSize="21" letterSpacing="1" fill={BLUE_D}>ANTRAG</text>
    <path d="M-43 -62H-4M-43 -50H-14M-43 -38H-6M-43 -26H-18" stroke="#A9B4C8" strokeWidth="4.4" /><path d="M-43 -12H-6" stroke={INK} strokeWidth="2" />
    <rect x="4" y="-70" width="42" height="60" rx="4" fill="#F1F4FA" stroke="#A9B4C8" strokeWidth="2" strokeDasharray="5 5" />
    {done > 0 && <g opacity={n2(done)}><circle cx="25" cy="-40" r="23" fill="none" stroke={GREEN} strokeWidth="5.4" /><circle cx="25" cy="-40" r="17" fill="none" stroke={GREEN} strokeWidth="1.8" /><path d="M15 -41L22 -33L35 -49" fill="none" stroke={GREEN} strokeWidth="6" /></g>}
  </>
);
const Card: React.FC<{ glint: number }> = ({ glint }) => {
  const x = mix(-54, 32, glint);
  return (
    <>
      <rect x="-54" y="-68" width="108" height="68" rx="9" fill={BLUE} stroke={INK} strokeWidth="4.4" /><path d="M-51.5 -12V-9Q-51.5 -2.5 -45 -2.5H45Q51.5 -2.5 51.5 -9V-12Z" fill={BLUE_D} /><path d="M-46 -61H18" stroke={BLUE_L} strokeWidth="4" />
      <circle cx="-28" cy="-35" r="16" fill={PAPER} stroke={INK} strokeWidth="2.6" /><path d="M-35.5 -35L-30 -29L-20 -41" fill="none" stroke={GREEN} strokeWidth="5.4" />
      <text x="-6" y="-27" fontFamily={FONT.display} fontWeight="700" fontSize="22" letterSpacing="0" fill="#FFFFFF">FERTIG</text><path d="M-5 -17H40" stroke={YELLOW} strokeWidth="4" />
      {glint > 0 && glint < 1 && <path d={poly([[x, -65], [x + 16, -65], [x + 4, -3], [x - 6, -3]])} fill="#FFFFFF" opacity={n2(0.42 * bump(glint, 0, 1))} />}
    </>
  );
};

/* ------------------------------------------------ what moves */
const COLOURS = [[BLUE, BLUE_D, BLUE_L], [YELLOW, YELLOW_D, YELLOW_L], [RED, RED_D, "#F07A7F"], ["#2C3A5C", "#131E36", "#5D71A3"]] as const;
export const Dominoes: React.FC<{ works: Works; t: number }> = ({ works, t }) => {
  const { tiles, floor, q } = works;
  const deep = 46 * q;
  const back = (p: P2): P2 => [p[0] + DEEP[0] * deep, p[1] + DEEP[1] * deep];
  return <>{tiles.map(({ x, h, d }, i) => {
    const a = works.tileAt(t, i);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (u: number, v: number): P2 => [x + u * c + v * s, floor + u * s - v * c]; // u along the foot, v up
    const front = [at(-d, 0), at(0, 0), at(0, h), at(-d, h)];
    const [body, dark, lit] = COLOURS[i % 4];
    const shows = (c * DEEP[0] + s * DEEP[1]) / Math.hypot(...DEEP);
    const isUp = shows > 0; // its right side looks at us until it leans over so far that we see it from the edge
    const wide = Math.min(1, Math.abs(shows) * 3);
    const [side, tone] = isUp ? [[front[1], front[2], back(front[2]), back(front[1])], body] : [[front[0], front[3], back(front[3]), back(front[0])], lit];
    const spot = (v: number, k: number): P2 => { const [p, r] = [side[0], side[1]]; return [mix(p[0], r[0], v) + DEEP[0] * deep * k, mix(p[1], r[1], v) + DEEP[1] * deep * k]; };
    return (
      <g key={i}>
        <path d={poly(hull([...front, ...front.map(back)]))} fill={isUp ? lit : dark} stroke={INK} strokeWidth="4.4" />
        <path d={poly(side)} fill={tone} stroke={INK} strokeWidth="2" /><path d={open([spot(0.5, 0.18), spot(0.5, 0.82)])} stroke="#FFFFFF" strokeWidth={n2(2.6 * wide)} /><path d={[[0.76, 0.5], [0.3, 0.32], [0.2, 0.7]].map(([v, k]) => { const [px, py] = spot(v, k); return oval(px, py, 3.2 * q * wide); }).join("")} fill="#FFFFFF" />
        <path d={poly(front)} fill={dark} stroke={INK} strokeWidth="2" />
      </g>
    );
  })}</>;
};
export const Marble: React.FC<{ x: number; y: number; r: number; turn: number; tone?: number }> = ({ x, y, r, turn, tone = 2 }) => {
  const [body, dark, lit] = COLOURS[tone];
  const w = Math.cos(turn);
  return <g transform={`translate(${n2(x)} ${n2(y)})`}><circle r={n1(r)} fill={body} stroke={INK} strokeWidth={n1(Math.max(1.6, r * 0.26))} /><path d={`M0 ${n1(-r * 0.84)}A${n2(Math.abs(w) * r * 0.84)} ${n1(r * 0.84)} 0 0 ${w > 0 ? 1 : 0} 0 ${n1(r * 0.84)}`} fill="none" stroke={dark} strokeWidth={n1(r * 0.24)} /><circle cx={n1(-r * 0.34)} cy={n1(-r * 0.38)} r={n1(r * 0.24)} fill={lit} /></g>;
};
export const CART = 1.3; // the cart and its form are drawn larger than the rest
export const Cart: React.FC<{ works: Works; t: number }> = ({ works, t }) => {
  const { q, rail, times } = works;
  const x = works.cartAt(t);
  const slope = Math.atan2(rail[1][1] - rail[0][1], rail[1][0] - rail[0][0]);
  const roll = x / (13 * q * CART);
  return (
    <g transform={place(x, works.railAt(x) - 4 * q, slope, q * CART)}>
      <g transform={`translate(62 -26) rotate(${n2(13 * works.bedAt(t))}) translate(-62 26)`}>
        <path d="M-60 -34H62L86 -52H-34Z" fill={WOOD.lit} stroke={INK} strokeWidth="4" /><path d="M-60 -34H62V-24H-60Z" fill={WOOD.body} stroke={INK} strokeWidth="4" /><path d="M62 -34L86 -52V-42L62 -24Z" fill={WOOD.dark} stroke={INK} strokeWidth="3" />
        {t < times.tips + 1 && <g transform="translate(-6 -36) matrix(1.05 0 -0.3 0.66 0 0)"><Form done={soft(t, times.stamped + 3, times.stamped + 9)} /></g>}
      </g>
      <path d="M-46 -24H52" stroke={INK} strokeWidth="8" /><path d="M-46 -24H52" stroke={RED} strokeWidth="3" />
      {[-34, 36].map((c) => <g key={c} transform={place(c, -13, roll)}><circle r="13" fill={STEEL.body} stroke={INK} strokeWidth="4" /><path d="M0 -9V9M-9 0H9" stroke={INK} strokeWidth="2.6" /><circle r="3.4" fill={YELLOW} /></g>)}
    </g>
  );
};
/** Guide, rack, wheels and the stamp itself; `part` = what stands behind the form and what comes down in front of it. */
export const Stamp: React.FC<{ works: Works; t: number; part: "back" | "front" }> = ({ works, t, part }) => {
  const { q, dock, times } = works;
  const wheel = works.wheelAt(t);
  const pin = soft(t, times.drops - 4, times.drops + 4);
  const at = place(dock[0], dock[1] + 1.2 * nudge(t - times.stamped, 5), 0, q);
  if (part === "back") return (
    <g transform={at}>
      <path d="M-78 -8V-226M88 -8V-226" stroke={INK} strokeWidth="17" /><path d="M-78 -8V-226M88 -8V-226" stroke={STEEL.body} strokeWidth="9" /><path d="M-80.5 -12V-222M85.5 -12V-222" stroke={STEEL.lit} strokeWidth="2.6" />
      <g transform={place(94, -164, -wheel * (12 / 20) + 0.12)}><path d={WHEEL.mid} fill={STEEL.body} fillRule="evenodd" stroke={INK} strokeWidth="3.6" /><path d="M-25 0H25M0 -25V25" stroke={INK} strokeWidth="9" /><path d="M-25 0H25M0 -25V25" stroke={STEEL.body} strokeWidth="4" /><circle r="8" fill={RED} stroke={INK} strokeWidth="3" /></g>
      <g transform={place(43, -188, wheel)}><path d={WHEEL.small} fill={YELLOW} stroke={INK} strokeWidth="3.6" /><circle r="6" fill={INK} /></g>
    </g>
  );
  return (
    <g transform={at}>
      <g transform={`translate(16 ${n2(-36 + works.stampAt(t) * 42)}) scale(1.12)`}>
        <path d="M-7 -198H7V-126H-7Z" fill={STEEL.body} stroke={INK} strokeWidth="4" /><path d={range(9).map((i) => `M7 ${-192 + i * 8}h6`).join("")} stroke={INK} strokeWidth="3.6" />
        <path d="M-20 -138Q-20 -146 0 -146Q20 -146 20 -138L30 -122V-114H-30V-122Z" fill={RED} stroke={INK} strokeWidth="4.4" /><path d="M8 -144Q19 -143 19 -137L28.500 -122V-116H16Z" fill={RED_D} />
        <path d="M-36 -114H36V-105Q36 -97 0 -97Q-36 -97 -36 -105Z" fill="#2C3A5C" stroke={INK} strokeWidth="4" /><path d="M-33 -103Q-28 -97 0 -97Q28 -97 33 -103" stroke={GREEN} strokeWidth="4.6" fill="none" />
      </g>
      <path d="M-94 -240H104V-214H-94Z" fill={BLUE_D} stroke={INK} strokeWidth="4.4" /><path d="M-94 -240H104V-228H-94Z" fill={BLUE} stroke={INK} strokeWidth="2.4" /><Bolt x={-79} y={-221} r={4} /><Bolt x={89} y={-221} r={4} />
      <path d={`M-52 -205H${n2(8 - pin * 22)}`} stroke={INK} strokeWidth="9" /><path d={`M-52 -205H${n2(8 - pin * 22)}`} stroke={YELLOW} strokeWidth="4" />
    </g>
  );
};
/** The press: takes the stamped form in and gives a card out. */
export const Press: React.FC<{ works: Works; t: number }> = ({ works, t }) => {
  const { q, press, dock, times } = works;
  const wheel = works.wheelAt(t);
  const lamp = soft(t, times.leaves - 4, times.leaves + 14);
  const [from, to]: P2[] = [[dock[0] + 94 * q, dock[1] - 164 * q], [press[0] + 40 * q, press[1] - 26 * q]];
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [nx, ny] = [(-(to[1] - from[1]) / l) * 12 * q, ((to[0] - from[0]) / l) * 12 * q];
  const belt = open([[from[0] + nx, from[1] + ny], [to[0] + nx, to[1] + ny]]) + open([[to[0] - nx, to[1] - ny], [from[0] - nx, from[1] - ny]]);
  return (
    <>
      <path d={belt} stroke={INK} strokeWidth={n1(7 * q)} fill="none" /><path d={belt} stroke={RED} strokeWidth={n1(2.6 * q)} strokeDasharray="9 9" strokeDashoffset={n1(-wheel * 9)} fill="none" />
      <g transform={place(press[0], press[1], 0, q * (1 + 0.025 * bump(t, times.enters + 2, times.leaves + 8)))}>
        <circle cx="-22" cy="-76" r="27" fill="#8FE0AE" opacity={n2(lamp * (0.5 + 0.1 * Math.sin(t / 19)))} />
        <path d="M-34 -64V-78A12 12 0 0 1 -10 -78V-64Z" fill={GREEN_D} stroke={INK} strokeWidth="3.6" /><path d="M-31 -66V-78A9 9 0 0 1 -13 -78V-66Z" fill="#5FE092" opacity={n2(lamp)} />
        {range(5).map((i) => { const p = clamp01((t - times.enters - 3 - i * 5) / 46); return p > 0 && p < 1 ? <circle key={i} cx={n1(24 + 14 * Math.sin(i * 2.1) + p * 16)} cy={n1(-74 - p * 62)} r={n1(5 + 15 * soften(p))} fill="#FFFFFF" stroke="#C5CEE6" strokeWidth="2.6" opacity={n2(bump(p, 0, 1) * 0.9)} /> : null; })}
        <path d="M-52 -58L-34 -70H72Q84 -70 84 -58V28L64 44Z" fill={YELLOW_D} stroke={INK} strokeWidth="5" /><path d="M-50 -58L-33 -69H72Q79 -69 81 -64L62 -52Z" fill={YELLOW_L} />
        <rect x="-62" y="-58" width="126" height="112" rx="14" fill={YELLOW} stroke={INK} strokeWidth="4.4" /><path d="M-48 -49H36" stroke={YELLOW_L} strokeWidth="5" />
        <path d="M-64 -38H-34Q-28 -38 -28 -30V-12Q-28 -4 -34 -4H-64Z" fill="#2A2F3F" stroke={INK} strokeWidth="3.6" /><path d="M26 10H66V46H26Q18 46 18 38V18Q18 10 26 10Z" fill="#2A2F3F" stroke={INK} strokeWidth="3.6" />
        <rect x="-50" y="8" width="56" height="36" rx="8" fill={BLUE} stroke={INK} strokeWidth="3.6" />
        {[-36, -9].map((x, i) => <g key={x} transform={place(x, 26, (i ? -1 : 1) * wheel)}><circle r="12.5" fill={STEEL.lit} stroke={INK} strokeWidth="3" /><path d="M0 -8V8" stroke={INK} strokeWidth="3" /></g>)}
        <g transform={place(40, -26, wheel * 0.75)}><path d={WHEEL.press} fill={RED} fillRule="evenodd" stroke={INK} strokeWidth="3.4" /><path d="M-20 0H20M0 -20V20" stroke={INK} strokeWidth="8" /><path d="M-20 0H20M0 -20V20" stroke={RED} strokeWidth="3.6" /><circle r="6" fill={INK} /></g>
      </g>
    </>
  );
};
/** The tray sinks under the card and lifts the green arm. */
export const Tray: React.FC<{ works: Works; t: number }> = ({ works, t }) => {
  const { q, tray, slideWay, times } = works;
  const at = alongWay(slideWay, works.cardAt(t) * slideWay.long);
  const rest = soft(t, times.lands - 12, times.lands + 16);
  const heavy = 5 * soft(t, times.lands - 2, times.lands + 12);
  const arm = soft(t, times.lands + 2, times.lands + 30);
  const lean = (1 - rest) * Math.sin(at.a) * 26 + rest * (1.1 * Math.sin((t - times.lands) / 27) - 4);
  return (
    <>
      <g transform={place(tray[0] - 98 * q, tray[1] + 4 * q, 0, q)}>
        <path d="M0 0V-92" stroke={INK} strokeWidth="10" /><path d="M0 0V-92" stroke={STEEL.body} strokeWidth="4.6" />
        <g transform={`translate(0 -88) rotate(${n2(mix(66, -42, arm))})`}><path d="M0 -9H48L60 0L48 9H0Z" fill={GREEN} stroke={INK} strokeWidth="4" /><path d="M8 0H42" stroke="#8FE0AE" strokeWidth="4" /></g><circle cy="-88" r="7" fill={YELLOW} stroke={INK} strokeWidth="3" />
      </g>
      <g transform={place(tray[0], tray[1] + heavy * q, 0, q * 1.3)}><path d="M-64 -20L-46 -42H92L74 -20Z" fill="#7A1015" stroke={INK} strokeWidth="4.4" /></g>
      {t >= times.leaves - 1 && (
        <g transform={`${place(at.x + 12 * q * rest, at.y + (heavy * 2 - 4) * q * rest, 0, q * mix(0.85, 1.75, rest))} rotate(${n2(lean)}) matrix(1 0 ${n4(-0.3 * (1 - rest))} ${n4(mix(0.66, 1, rest))} 0 0)`}>
          <Card glint={((t - times.lands - 40) / 44) % 4.5} />
        </g>
      )}
      <g transform={place(tray[0], tray[1] + heavy * q, 0, q * 1.3)}><path d="M-66 -21H74L92 -42V-14L74 10H-66Z" fill={RED_D} stroke={INK} strokeWidth="4.4" /><path d="M-66 -21H74V10H-66Z" fill={RED} stroke={INK} strokeWidth="4.4" /><path d="M-56 -12H40" stroke="#F07A7F" strokeWidth="4" /><rect x="-14" y="-9" width="34" height="13" rx="4" fill={PAPER} stroke={INK} strokeWidth="2.6" /></g>
    </>
  );
};
/** Pedal and cord. */
export const Pedal: React.FC<{ works: Works; t: number }> = ({ works, t }) => {
  const { q, pedal, cord, times, floor } = works;
  const plate = 0.52 * (1 - soft(t, times.drops - 8, times.drops + 2));
  const knee: P2 = [pedal[0] - 46 * q * Math.cos(plate), floor - 12 * q - 46 * q * Math.sin(plate)];
  const line = open([knee, ...cord.slice(1)]);
  return (
    <>
      <path d={line} fill="none" stroke={INK} strokeWidth="5.4" /><path d={line} fill="none" stroke={YELLOW_L} strokeWidth="2" />
      <g transform={place(pedal[0], floor, 0, q)}><path d="M-14 0L-8 -16H8L14 0Z" fill={STEEL.dark} stroke={INK} strokeWidth="4" /><g transform={`translate(0 -10) rotate(${n2((plate * 180) / Math.PI)})`}><path d="M-54 -5H8V5H-54Z" fill={GREEN} stroke={INK} strokeWidth="4" /><path d="M-48 -1H-8" stroke="#8FE0AE" strokeWidth="2.6" /></g><circle cy="-10" r="5" fill={YELLOW} stroke={INK} strokeWidth="2.6" /></g>
    </>
  );
};
/** Switch on the rail with its gate, and the bell crank with cup and hammer. */
export const Links: React.FC<{ works: Works; t: number }> = ({ works, t }) => {
  const { q, gate, crank, times, trip, railAt } = works;
  const gone = soft(t, times.switched - 4, times.switched + 5);
  const lever = `M0 0L${n1(12 + gone * 8)} ${n1(mix(-24, -5, gone))}`;
  const door = `M${n1(gate[0] + 22 * q)} ${n1(gate[1] - (22 + 24 * gone) * q)}v${n1(34 * q)}`;
  return (
    <>
      <path d={open([[trip, railAt(trip) + 6 * q], [gate[0] + 22 * q, gate[1] - (18 + 24 * gone) * q]])} stroke={INK} strokeWidth="4" fill="none" />
      <g transform={place(trip, railAt(trip) + 4 * q, 0, q)}><path d={lever} stroke={INK} strokeWidth="9" /><path d={lever} stroke={RED} strokeWidth="4" /><circle r="6" fill={STEEL.lit} stroke={INK} strokeWidth="3" /></g>
      <path d={door} stroke={INK} strokeWidth={n1(10 * q)} /><path d={door} stroke={RED} strokeWidth={n1(5 * q)} />
      <g transform={place(crank[0], crank[1], -works.crankAt(t), q)}>
        <path d={`M0 0H${-ARM + 14}M0 0V${HAMMER - 6}`} stroke={INK} strokeWidth="13" /><path d={`M0 0H${-ARM + 14}M0 0V${HAMMER - 6}`} stroke={STEEL.body} strokeWidth="6" />
        <path d={`M-16 ${HAMMER - 14}H14V${HAMMER + 10}H-16Z`} fill={RED} stroke={INK} strokeWidth="4.4" /><path d={`M14 ${HAMMER - 14}V${HAMMER + 10}H5V${HAMMER - 14}Z`} fill={RED_D} stroke={INK} strokeWidth="2.4" />
        <path d={`M${-ARM - 24} -14Q${-ARM - 22} 12 ${-ARM} 12Q${-ARM + 22} 12 ${-ARM + 24} -14Z`} fill={YELLOW} stroke={INK} strokeWidth="4.4" /><path d={`M${-ARM + 6} 10Q${-ARM + 21} 9 ${-ARM + 21} -12H${-ARM + 12}Z`} fill={YELLOW_D} />
      </g>
      <Bolt x={crank[0]} y={crank[1]} r={6} />
    </>
  );
};
export const MarbleOnWay: React.FC<{ works: Works; t: number }> = ({ works, t }) => {
  const { track, crank, q, times } = works;
  const s = works.marbleAt(t);
  const r = 15.5 * q;
  if (t < times.tipped) { const { x, y } = alongWay(track, s); return <Marble x={x} y={y - 9 * q} r={r} turn={s / r} />; }
  const a = -works.crankAt(t);
  const [u, v] = [-ARM * q, -8 * q];
  return <Marble x={crank[0] + u * Math.cos(a) - v * Math.sin(a)} y={crank[1] + u * Math.sin(a) + v * Math.cos(a)} r={r} turn={track.long / r} />;
};
/** Things left on the bench in front, so the picture has a near plane. */
export const Near = React.memo(({ W, H, isShort }: { W: number; H: number; isShort: boolean }) => (
  <g transform={isShort ? `translate(${W * 0.42} ${H - 4})` : `translate(${W * 0.47} ${H + 8})`}>
    <path d="M-150 0L-138 -13L62 -22V-6L-138 3Z" fill={YELLOW} stroke={INK} strokeWidth="4" /><path d="M62 -22L92 -15L62 -6Z" fill={WOOD.lit} stroke={INK} strokeWidth="4" /><path d="M82 -17.5L92 -15L82 -11.5Z" fill={INK} /><path d="M-138 -13L-150 0L-138 3Z" fill={RED} stroke={INK} strokeWidth="3" /><path d="M-132 -7L58 -15" stroke={YELLOW_D} strokeWidth="4" />
    <path d={gearOf(11, 23, 7, 8)} fill={STEEL.body} fillRule="evenodd" stroke={INK} strokeWidth="4" transform="translate(-250 -12) scale(1 0.55)" />
  </g>
));
Near.displayName = "Near";
