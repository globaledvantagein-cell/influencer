import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { COLORS, FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { ellipse, type Kitchen, kitchenOf, n1, open, ROOM_ON_LONG, SPARE, swing } from "./pack14Board";
import { burstAt, dustedAt, flourHopAt, HOP_HIGH, mixerAt, plateLiftAt, POUR, printAt, type Puff, sieveAt, siftAt } from "./pack14Flour";
import { type Art, artAt, BUBBLES, DROPS, jugAt, milkBand, mixedAt, POUR_LONG, PULL_LONG, WHISK_ON, whiskAt } from "./pack14Milk";
import { brownAt, BUTTER_ON, butterAt, crumbsAt, glowAt, LEVER_DOWN, leverAt, objectHopAt, POP, slotOf, toastAt, toasterHopAt, TOASTS } from "./pack14Toast";

/**
 * Kitchen. A worktop stands in the free part of the page, machines, springs and gravity do the work.
 * Every effect has two parts with one name and one clock: `scene` lies behind everything and knows where the words are,
 * `object` moves the hero object and draws in front of it. Laws and numbers are in the motion file of each effect.
 */
type Shape = { d: string; fill: string };
const Shapes: React.FC<{ list: Shape[] }> = ({ list }) => <>{list.map(({ d, fill }, i) => d && <path key={i} d={d} fill={fill} />)}</>;
/** Steam in the flat style: threads that wind more and more on their way up and get thinner; `x`, `y` = where they rise. */
const Steam: React.FC<{ t: number; x: number; y: number; high: number; threads?: number; wide?: number; seed: string; opacity?: number }> = ({ t, x, y, high, threads = 3, wide = 14, seed, opacity = 1 }) => {
  const paths = range(threads).map((i) => {
    const every = 62;
    const age = (t + (i * every) / threads + pick(i, seed) * 9) % every;
    const head = 1 - Math.exp(-age / 24);
    const tail = ramp(age, 18, every) ** 1.4;
    const at = (q: number) => [x + (i - (threads - 1) / 2) * wide + Math.sin(q * 7 - age * 0.09 + i * 2.1) * (1.5 + q * 7), y - q * high] as const;
    return { i, d: open(range(9).map((n) => at(mix(tail, head, n / 8)))), seen: Math.min(1, age / 8) * (1 - ramp(age, every - 20, every)) };
  });
  return <g fill="none" opacity={opacity}>{paths.map(({ i, d, seen }) => <g key={i} opacity={seen.toFixed(2)}><path d={d} stroke="#8E97AE" strokeWidth="5.200" /><path d={d} stroke="#fff" strokeWidth="2.600" /></g>)}</g>;
};

/** The worktop: beech boards with a front edge; on a Short cupboard doors under it down to the foot of the page. It is pushed in at the start. */
const Worktop: React.FC<{ kitchen: Kitchen; t: number; children: React.ReactNode }> = ({ kitchen: { isShort, left, right, foot, ground }, t, children }) => {
  const [x0, x1] = [left - SPARE, right + SPARE];
  const [back, front] = isShort ? [ground - 9, ground + 6] : [ground - 11, ground + 6];
  const deep = isShort ? 6 : 5;
  const rise = isShort ? (1 - EASE.out(ramp(t, 0, 20))) * (foot - ground + 40) : 0;
  const open16 = isShort ? 1 : EASE.out(ramp(t, 0, 22));
  const doors = isShort ? range(5).map((i) => x0 + ((x1 - x0) * (i + 0.5)) / 5) : [];
  return (
    <>
      <g transform={isShort ? `translate(0 ${n1(rise)})` : `translate(${n1(100 * (1 - open16))} 0) scale(${open16.toFixed(4)} 1)`}>
        {isShort && <>
          <path d={`M${x0} ${front}H${x1}V${foot + SPARE}H${x0}Z`} fill="#4F78B8" />
          <path d={`M${x0} ${front + deep}H${x1}V${front + deep + 5}H${x0}Z`} fill="#2C4A7E" />
          <path d={doors.map((x) => `M${n1(x)} ${front + deep}V${foot + SPARE}`).join("")} stroke={INK} strokeWidth="2" />
          <path d={doors.map((x) => `M${n1(x - 26)} ${n1(front + deep + 5)}h14M${n1(x + 12)} ${n1(front + deep + 5)}h14`).join("")} stroke={INK} strokeWidth="4.600" /><path d={doors.map((x) => `M${n1(x - 26)} ${n1(front + deep + 4.600)}h14M${n1(x + 12)} ${n1(front + deep + 4.600)}h14`).join("")} stroke="#E9D9A8" strokeWidth="2" />
        </>}
        <path d={`M${x0} ${n1(back)}H${x1}V${n1(front)}H${x0}Z`} fill="#EBC48C" />
        <path d={range(16).map((i) => { const x = mix(x0, x1 - 60, pick(i, "wgx")); const y = mix(back + 2.500, front - 1.500, ((i * 0.618) % 1)); const w = mix(22, 80, pick(i, "wgw")); return `M${n1(x)} ${n1(y)}q${n1(w / 2)} ${n1(mix(-1.500, 1.500, pick(i, "wgb")))} ${n1(w)} 0`; }).join("")} fill="none" stroke="#D3A266" strokeWidth="1.100" />
        <path d={`M${x0} ${n1(back + 1.200)}H${x1}`} stroke="#F8DEB4" strokeWidth="1.600" />
        <path d={`M${x0} ${n1(front)}H${x1}V${n1(front + deep)}H${x0}Z`} fill="#C08A4E" />
        <path d={`M${x0} ${n1(back)}H${x1}M${x0} ${n1(front)}H${x1}M${x0} ${n1(front + deep)}H${x1}`} stroke={INK} strokeWidth="2.200" />
      </g>
      <g transform={rise ? `translate(0 ${n1(rise * 1.300)})` : undefined}>{children}</g>
    </>
  );
};
/** Place A or B on the worktop: middle of its ground line is 0 0. */
const Place: React.FC<{ kitchen: Kitchen; at: "a" | "b"; pop?: number; children: React.ReactNode }> = ({ kitchen: { ground, size, ...rest }, at, pop = 1, children }) => (
  <g transform={`translate(${n1(rest[at])} ${n1(ground)}) scale(${size.toFixed(4)} ${(size * pop).toFixed(4)})`}>{children}</g>
);
const Shadow: React.FC<{ x: number; y?: number; rx: number; ry?: number }> = ({ x, y = 0, rx, ry = 4.500 }) => <path d={ellipse(x, y, rx, ry)} fill={INK} opacity="0.2" />;
/** Moves the hero object itself: `x`, `y` in board units, `turn` in degrees round its foot. */
const MoveObject: React.FC<{ id: string; size: number; x?: number; y: number; turn?: number }> = ({ id, size, x = 0, y, turn = 0 }) => (
  <>
    <i id={id} style={{ display: "none" }} />
    <style>{`[data-scene-object]:has(~ #${id}) { translate: ${((x * size) / 200).toFixed(2)}px ${((y * size) / 200).toFixed(2)}px; rotate: ${turn.toFixed(2)}deg; transform-origin: 50% 94%; }`}</style>
  </>
);
const cleanId = (id: string) => id.replace(/:/g, "");

/* ------------------------------------------------------------------ ToastPop */
/** Outline of a slice of toasting bread, foot at 0 0, 52 wide and 48 high. */
const SLICE = "M-20 0Q-23 0 -23 -3V-24C-31 -30 -28 -46 -13 -46Q0 -50 13 -46C28 -46 31 -30 23 -24V-3Q23 0 20 0Z";
const CRUMB_SLICE = "M-18 -3Q-19.500 -3 -19.500 -5V-26C-26 -31 -23 -42.500 -12 -42.500Q0 -46 12 -42.500C23 -42.500 26 -31 19.500 -26V-5Q19.500 -3 18 -3Z";
const PORES = (n: number, seed: string, r: number) => range(n).map((i) => ellipse(mix(-18, 18, pick(i, `${seed}x`)), mix(-39, -6, (i * 0.618 + pick(i, `${seed}y`) * 0.2) % 1), mix(0.4, 1, pick(i, `${seed}r`)) * r, mix(0.3, 0.7, pick(i, `${seed}r`)) * r)).join("");
const SMALL_PORES = PORES(16, "tp", 1.500);
const BIG_PORES = PORES(70, "tb", 0.620);
/** Marks the heating wires burn into the bread: what a new job is about. */
const BRANDS = [
  "M-9 -29h18v14h-18ZM-4 -29v-4h8v4M-9 -23h18M-1 -23v3h2v-3", // briefcase
  "M-10 -31h20v15h-20ZM-10 -31L0 -22L10 -31", // letter
  "M-11 -23L0 -33L11 -23M-8 -25V-13H8V-25M-2 -13v-7h4v7", // house
  "M-10 -22L-3 -15L10 -31", // tick
];
const breadTones = (brown: number) => ({
  crust: interpolateColors(brown, [0, 1], ["#D9974C", "#9A5522"]), side: interpolateColors(brown, [0, 1], ["#A86A2C", "#6E3A14"]),
  crumb: interpolateColors(brown, [0, 0.5, 1], ["#FFF1D2", "#FBD793", "#E9A850"]), rim: interpolateColors(brown, [0, 1], ["#F6DDB0", "#C97F33"]), pore: interpolateColors(brown, [0, 1], ["#E8CD9C", "#B9722C"]),
});
const Toast: React.FC<{ i: number; brown: number }> = ({ i, brown }) => {
  const tone = breadTones(brown);
  return (
    <>
      <path d={SLICE} transform="translate(3 1.500)" fill={tone.side} stroke={INK} strokeWidth="2.400" />
      <path d={SLICE} fill={tone.crust} stroke={INK} strokeWidth="2.200" />
      <path d={CRUMB_SLICE} fill={tone.rim} /><path d={CRUMB_SLICE} transform="translate(0 -3) scale(.86 .87)" fill={tone.crumb} />
      <path d={SMALL_PORES} fill={tone.pore} />
      <path d="M-24 -33Q-23 -43 -12 -43.500" fill="none" stroke="#fff" strokeWidth="1.800" opacity="0.55" />
      {brown > 0.1 && <path d={BRANDS[i % BRANDS.length]} fill="none" stroke="#6B3410" strokeWidth="2.900" opacity={brown.toFixed(2)} />}
    </>
  );
};
/** Chrome body, foot at 0 0, 156 wide and 104 high. Drawn in two halves so that slices can stand between them. */
const ToasterBack: React.FC<{ id: string; glow: number }> = ({ id, glow }) => (
  <>
    <path d="M-66 -88Q-62 -106 -44 -106H44Q62 -106 66 -88Z" fill="#C6D1E4" stroke={INK} strokeWidth="2.600" />
    <path d="M-58 -98H58" stroke="#fff" strokeWidth="1.600" opacity="0.8" />
    {[[-101, 52], [-93, 57]].map(([y, w]) => <g key={y}><path d={`M${-w} ${y}H${w}`} stroke={INK} strokeWidth="7" /><path d={`M${-w} ${y}H${w}`} stroke={`url(#${id}slot)`} strokeWidth="4" /><path d={`M${-w} ${y}H${w}`} stroke="#FF7A21" strokeWidth="3.600" opacity={glow.toFixed(2)} /></g>)}
  </>
);
const ToasterFront: React.FC<{ id: string; t: number; lever: number; glow: number }> = ({ id, t, lever, glow }) => {
  const isOn = t >= LEVER_DOWN && t < POP;
  const tick = isOn ? ramp(t, LEVER_DOWN, POP) : t < LEVER_DOWN ? 0 : 1;
  const dial = -130 + 260 * (1 - Math.floor(tick * 20) / 20) * ramp(t, 14, 24);
  return (
    <>
      <path d="M-60 -8h16v8h-16ZM44 -8h16v8h-16Z" fill="#2A3350" stroke={INK} strokeWidth="2.200" />
      {/* lever in its slot on the right side */}
      <path d="M77 -78V-30" stroke={INK} strokeWidth="7" /><path d="M77 -78V-30" stroke="#5C6A8C" strokeWidth="3" />
      <g transform={`translate(0 ${n1(-74 + lever * 40)})`} stroke={INK} strokeWidth="2.200"><path d="M74 -3h13v6h-13Z" fill="#AEBBD3" /><rect x="84" y="-7" width="15" height="14" rx="5" fill={COLORS.red} /><path d="M87 -3.500h8" stroke="#FFB4AA" strokeWidth="2.200" /></g>
      <path d="M-70 -7Q-75 -8 -76 -14L-73 -66Q-72 -89 -54 -89H54Q72 -89 73 -66L76 -14Q75 -7 70 -7Z" fill={`url(#${id}chrome)`} stroke={INK} strokeWidth="2.800" />
      {/* the kitchen mirrored in the chrome: a dark horizon, a window, the worktop */}
      <path d="M-73.500 -58Q-30 -49 0 -52T73.500 -58L74.500 -40Q30 -36 0 -37T-74.500 -40Z" fill="#5C6E96" opacity="0.75" /><path d="M-74.500 -36Q0 -31 74.500 -36L75.500 -24Q0 -18 -75.500 -24Z" fill="#E8C391" opacity="0.8" />
      <path d="M-56 -80h12l-2 15h-12ZM-41 -80h9l-2 15h-9Z" fill="#fff" opacity="0.92" /><path d="M-64 -78Q-68 -70 -69 -56" fill="none" stroke="#fff" strokeWidth="3" />
      <path d="M66 -76Q70 -66 71 -44L72 -20" fill="none" stroke="#6B7A9C" strokeWidth="3.500" opacity="0.7" />
      {/* red light of the wires on the upper edge */}
      {glow > 0.02 && <path d="M-54 -86H54" stroke="#FF8A2B" strokeWidth="4" opacity={(glow * 0.9).toFixed(2)} />}
      {/* panel: dial that runs back click by click, lamp, two keys */}
      <g stroke={INK} strokeWidth="2">
        <circle cx="42" cy="-31" r="14" fill="#F3F6FB" /><path d={range(9).map((i) => { const a = ((-130 + i * 32.5 - 90) * Math.PI) / 180; return `M${n1(42 + Math.cos(a) * 10.500)} ${n1(-31 + Math.sin(a) * 10.500)}L${n1(42 + Math.cos(a) * 12.500)} ${n1(-31 + Math.sin(a) * 12.500)}`; }).join("")} strokeWidth="1.200" />
        <g transform={`translate(42 -31) rotate(${n1(dial)})`}><circle r="8" fill="#33415F" /><path d="M0 -7.500V-1" stroke="#FFD23F" strokeWidth="2.600" /></g>
        {glow > 0.05 && <circle cx="16" cy="-31" r="8" fill="#FF5A36" stroke="none" opacity={(0.35 * glow).toFixed(2)} />}
        <circle cx="16" cy="-31" r="4.200" fill={interpolateColors(glow, [0, 1], ["#7B2B22", "#FF5136"])} />
        <rect x="-16" y="-35" width="20" height="8" rx="3" fill="#DCE4F1" />
      </g>
      <path d="M-62 -17H-22M-58 -12H-26" stroke="#7888AA" strokeWidth="1.600" />
    </>
  );
};
/** Toast rack, a cup of coffee, and the morning paper with the job pages. */
const RACK = { x: -46, y: -13, dx: 21, dy: 2.500 };
const RackWire: React.FC<{ i: number }> = ({ i }) => {
  const [x, y] = [RACK.x + (i - 0.5) * RACK.dx, 1 + (i - 0.5) * RACK.dy];
  const d = `M${n1(x - 25)} ${n1(y - 9)}V${n1(y - 27)}Q${n1(x - 25)} ${n1(y - 39)} ${n1(x)} ${n1(y - 39)}T${n1(x + 25)} ${n1(y - 27)}V${n1(y - 9)}`;
  return <g fill="none"><path d={d} stroke={INK} strokeWidth="5" /><path d={d} stroke="#C9D3E6" strokeWidth="2.200" /></g>;
};
const Newspaper: React.FC = () => (
  <g stroke={INK} strokeWidth="2.200">
    <path d="M-78 -6L-70 -96L22 -104L30 -6Z" fill="#DAD6CB" /><path d="M-74 -5L-67 -92L26 -99L33 -5Z" fill="#FBF8EF" />
    <g transform="translate(-20 -52) skewX(-3) skewY(-4.500)" strokeWidth="1.500" fill="none">
      <text x="0" y="-25" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="21" letterSpacing="1.500" fill={INK} stroke="none">JOBS TODAY</text>
      <path d="M-41 -21.500H41M-41 -19H41" strokeWidth="1.100" />
      <path d={range(7).map((i) => `M-41 ${-13 + i * 5.400}h${i % 3 === 2 ? 15 : 24}M17 ${-13 + i * 5.400}h${i % 3 === 1 ? 17 : 24}`).join("")} stroke="#8A8776" />
      <path d="M-12 -14h24v20h-24Z" fill="#CFE0FB" /><path d="M-7 -5h14v8h-14ZM-3 -5v-3h6v3" fill={COLORS.blue} strokeWidth="1.300" /><path d={range(4).map((i) => `M-12 ${11 + i * 5.400}h${i === 3 ? 14 : 24}`).join("")} stroke="#8A8776" />
    </g>
  </g>
);
const CoffeeCup: React.FC<{ t: number }> = ({ t }) => (
  <g stroke={INK} strokeWidth="2.400">
    <Steam t={t} x={0} y={-46} high={34} threads={2} wide={13} seed="tcst" />
    <ellipse cx="0" cy="-2" rx="37" ry="7" fill="#DCE6F6" /><ellipse cx="0" cy="-4" rx="24" ry="4" fill="#B7C6E0" stroke="none" />
    <path d="M23 -34q17 -3 15 10t-20 11" fill="none" strokeWidth="8.500" /><path d="M23 -34q17 -3 15 10t-20 11" fill="none" stroke="#3B7DF0" strokeWidth="4" />
    <path d="M-26 -40Q-25 -6 -10 -4H10Q25 -6 26 -40Z" fill="#3B7DF0" /><path d="M10 -5Q24 -8 25.500 -39H15Q15 -14 4 -5Z" fill="#1A4DB3" stroke="none" /><path d="M-20 -33Q-19 -17 -12 -10" fill="none" stroke="#9FC3FF" strokeWidth="3.400" />
    <ellipse cx="0" cy="-40" rx="26" ry="7" fill="#EDF3FF" /><ellipse cx="0" cy="-39" rx="21.500" ry="4.900" fill="#5A2F16" strokeWidth="1.500" /><path d="M-13 -39.500Q-4 -42.500 8 -41" fill="none" stroke="#A86B3C" strokeWidth="1.800" />
  </g>
);
/** Bread is toasted below while the big slice behind the object gets brown with it; at the pop toast and object jump. */
const ToastBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const kitchen = kitchenOf(zone, W, H);
  const { a, b, size, room, isShort } = kitchen;
  const [lever, glow, brown, lift] = [leverAt(t), glowAt(t), brownAt(t), toasterHopAt(t)];
  const away = (b - a) / size; // from place A to place B in their own units
  const homeOf = (i: number) => ({ x: away + RACK.x + i * RACK.dx, y: RACK.y + i * RACK.dy });
  const toasts = range(TOASTS).map((i) => ({ i, ...toastAt(i, t, homeOf(i), isShort ? 1 : 1.250) }));
  const shake = t > POP - 40 && t < POP ? Math.sin(t * 2.4) * 0.7 * ramp(t, POP - 40, POP) : 0;
  const body = `translate(${n1(shake)} ${n1(-Math.max(0, lift))}) scale(1 ${(1 + Math.min(0, lift) * 0.02).toFixed(4)})`;
  const pieceOf = (toast: (typeof toasts)[number]) => <g key={toast.i} transform={`translate(${n1(toast.x)} ${n1(toast.y)}) rotate(${n1(toast.turn)} 0 -23) scale(${(1 + toast.near * 0.22).toFixed(3)})`}><Toast i={toast.i} brown={brown} /></g>;
  const stays = (isFront: boolean) => toasts.filter((q) => !q.isFlying && !q.isHome && slotOf(q.i).isFront === isFront).map(pieceOf);
  const crumbs = t > POP ? crumbsAt(t - POP, isLite ? 14 : 34) : [];
  const arrive = (from: number) => EASE.outBack(ramp(t, from, from + 14));
  // the big slice behind the object: 4.2 times a slice, lower where the brand mark is close
  const high = Math.min(4.250, (192 + room - 14) / 48);
  const tone = breadTones(brown);
  const jump = objectHopAt(t, Math.min(18, room * 0.45));
  const { melt, runs } = butterAt(t);
  const drip = (x: number, top: number, wide: number, delay: number, far: number) => { const long = runs(delay, far); return long < 1 ? "" : `M${n1(x - wide)} ${n1(top)}Q${n1(x - wide * 0.7)} ${n1(top + long * 0.5)} ${n1(x - wide * 0.8)} ${n1(top + long)}A${n1(wide * 0.8)} ${n1(wide * 0.95)} 0 0 0 ${n1(x + wide * 0.8)} ${n1(top + long)}Q${n1(x + wide * 0.7)} ${n1(top + long * 0.5)} ${n1(x + wide)} ${n1(top)}Z`; };
  const pat = Math.sqrt(1 - melt * 0.75) * 15;
  const drop = EASE.in(ramp(t, BUTTER_ON - 12, BUTTER_ON));
  const [bx, by] = [181, 36 + melt * 4];
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}chrome`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#F7FAFF" /><stop offset="0.3" stopColor="#C3CFE3" /><stop offset="0.62" stopColor="#8D9DBE" /><stop offset="0.8" stopColor="#DDE5F2" /><stop offset="1" stopColor="#95A4C2" /></linearGradient>
        <linearGradient id={`${id}slot`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#121A2E" /><stop offset="1" stopColor="#3A2430" /></linearGradient>
        <linearGradient id={`${id}butter`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#FFF2A0" /><stop offset="1" stopColor="#FFC93A" /></linearGradient>
      </defs>
      <g transform={kitchen.place}>
        <g transform={`translate(0 ${n1(-jump * 1.250)})`} opacity={ramp(t, 0, 8)}>
          <Steam t={t} x={34} y={22} high={room + 8} threads={3} wide={13} seed="tst" opacity={ramp(t, POP + 6, POP + 30)} />
          <g transform={`translate(100 198) scale(${(high * 0.985 * EASE.outBack(ramp(t, 0, 18))).toFixed(4)} ${(high * EASE.outBack(ramp(t, 0, 18))).toFixed(4)})`}>
            <path d={SLICE} transform="translate(1.800 .7)" fill={tone.side} stroke={INK} strokeWidth=".9" /><path d={SLICE} fill={tone.crust} stroke={INK} strokeWidth=".8" />
            <path d={CRUMB_SLICE} transform="translate(0 -.2) scale(1.050 1.030)" fill={tone.rim} /><path d={CRUMB_SLICE} transform="translate(0 -1.600) scale(.95 .95)" fill={tone.crumb} />
            <path d={BIG_PORES} fill={tone.pore} />
            {/* the heating wires leave darker stripes */}
            <path d={range(6).map((i) => `M${i ? -17.500 : -14} ${n1(-8 - i * 6.200)}q8 ${i % 2 ? 0.6 : -0.6} 17.500 0t${i ? 17.500 : 14} 0`).join("")} fill="none" stroke="#A85F1E" strokeWidth="1.500" opacity={(0.42 * brown).toFixed(3)} />
            <path d="M-26.200 -33Q-25.500 -43 -13 -44.200" fill="none" stroke="#fff" strokeWidth=".8" opacity="0.6" />
          </g>
          {drop > 0 && <g transform={`translate(0 ${n1((1 - drop) * -(room + 20))})`} opacity={ramp(drop, 0, 0.3)}>
            {/* butter: a film that spreads, two threads that run down, and the pat that sinks into it */}
            <path d={drip(bx - 7, by + 6, 4.200, 14, 74) + drip(bx + 5, by + 6, 5, 4, 118) + ellipse(bx, by + 5, 12 + melt * 7, 6 + melt * 5)} fill="#C98A12" transform="translate(1.200 1.600)" opacity="0.7" />
            <path d={drip(bx - 7, by + 6, 4.200, 14, 74) + drip(bx + 5, by + 6, 5, 4, 118) + ellipse(bx, by + 5, 12 + melt * 7, 6 + melt * 5)} fill="#FFD75A" />
            <path d={runs(4, 118) > 14 ? `M${n1(bx + 3)} ${n1(by + 14)}V${n1(by + runs(4, 118))}` : ""} stroke="#FFF6C4" strokeWidth="1.700" />
            <g transform={`translate(${bx} ${n1(by)}) rotate(-8)`} stroke={INK} strokeWidth="2"><path d={`M${n1(-pat)} ${n1(-pat * 0.35)}L0 ${n1(-pat * 0.75)}L${n1(pat)} ${n1(-pat * 0.35)}V${n1(pat * 0.25)}L0 ${n1(pat * 0.7)}L${n1(-pat)} ${n1(pat * 0.25)}Z`} fill="#FFDF6B" /><path d={`M${n1(-pat)} ${n1(-pat * 0.35)}L0 ${n1(pat * 0.05)}L${n1(pat)} ${n1(-pat * 0.35)}L0 ${n1(-pat * 0.75)}Z`} fill="#FFF3AE" strokeWidth="1.400" /><path d={`M0 ${n1(pat * 0.05)}V${n1(pat * 0.7)}`} strokeWidth="1.400" /></g>
          </g>}
        </g>
        <Worktop kitchen={kitchen} t={t}>
          <Place kitchen={kitchen} at="b" pop={arrive(12)}>
            <g transform="translate(26 -4) scale(.98)"><Newspaper /></g>
            <Shadow x={2} y={2} rx={62} />
            {/* rack: foot, back wires, the slices, front wires */}
            <path d={`M${RACK.x - 34} -4L${RACK.x + 72} 7`} stroke={INK} strokeWidth="6" /><path d={`M${RACK.x - 34} -4L${RACK.x + 72} 7`} stroke="#C9D3E6" strokeWidth="2.800" />
            <RackWire i={0} />
          </Place>
          <Place kitchen={kitchen} at="a">
            <Shadow x={2} y={1} rx={82 - Math.max(0, lift) * 0.6} ry={6} />
            {/* cord to the edge of the page */}
            <path d="M-70 -12Q-88 2 -128 -1" fill="none" stroke={INK} strokeWidth="5" /><path d="M-70 -12Q-88 2 -128 -1" fill="none" stroke="#46557A" strokeWidth="2" />
            <g transform={body}><ToasterBack id={id} glow={glow} />{stays(false)}</g>
            <g transform={body}>{stays(true)}<ToasterFront id={id} t={t} lever={lever} glow={glow} /></g>
            {glow > 0.02 && t < POP + 8 && <Steam t={t} x={0} y={-110} high={46} threads={3} wide={24} seed="tsm" opacity={ramp(t, LEVER_DOWN + 30, POP)} />}
          </Place>
          {range(TOASTS).map((i) => (
            <React.Fragment key={i}>
              <Place kitchen={kitchen} at="a">{toasts[i].isHome && pieceOf(toasts[i])}</Place>
              <Place kitchen={kitchen} at="b" pop={arrive(12)}><RackWire i={i + 1} /></Place>
            </React.Fragment>
          ))}
          <Place kitchen={kitchen} at="b" pop={arrive(20)}><g transform="translate(62 5) scale(.8)"><CoffeeCup t={t} /></g></Place>
          <Place kitchen={kitchen} at="a">
            {toasts.filter(({ isFlying }) => isFlying).map(pieceOf)}
            <path d={crumbs.map(({ x, y, r }) => ellipse(x, y, r, r * 0.8)).join("")} fill="#B8702C" stroke={INK} strokeWidth="0.700" />
          </Place>
        </Worktop>
      </g>
    </Full>
  );
};
/** The object jumps with the toast; crumbs of the big slice fall in front of it. */
const ToastFront: React.FC<ObjectFx> = ({ size, duration, room = ROOM_ON_LONG, ...fx }) => {
  const id = cleanId(useId());
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const jump = objectHopAt(t, Math.min(18, room * 0.45));
  const age = t - POP;
  const crumbs = age > 0 && age < 60 ? range(18).map((i) => { const [x, y0] = [mix(4, 196, pick(i, "ofx")), mix(20, 120, pick(i, "ofy"))]; const y = y0 - 2.200 * age + 0.2 * age * age; return y < 196 ? ellipse(x + (x - 100) * 0.006 * age, y, mix(1, 2.600, pick(i, "ofr"))) : ""; }).join("") : "";
  return (
    <>
      <MoveObject id={id} size={size} y={-jump} turn={swing(age, 2.400, 0.35, 0.12)} />
      <OnObject size={size} opacity={seen}>{crumbs && <path d={crumbs} fill="#B8702C" stroke={INK} strokeWidth="0.800" />}</OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ FlourCloud */
/** A cloud in the flat style: all puffs together in four layers, outline, shade, body and light, so they become one shape. */
const Cloud: React.FC<{ puffs: Puff[]; opacity?: number }> = ({ puffs, opacity }) => {
  const all = (grow: number, k: number, dx: number, dy: number) => puffs.filter(({ r }) => r > 0.8).map(({ x, y, r }) => ellipse(x + r * dx, y + r * dy, r * k + grow)).join("");
  if (!puffs.length) return null;
  return <g opacity={opacity}><path d={all(1.700, 1, 0, 0)} fill="#57607E" /><path d={all(0, 1, 0, 0)} fill="#DCD2C2" /><path d={all(0, 0.86, -0.12, -0.13)} fill="#F4EDE0" /><path d={all(0, 0.62, -0.24, -0.28)} fill="#FFFFFF" /></g>;
};
const up = (puffs: Puff[], x: number, y: number, floor = 1e4): Puff[] => puffs.map((q) => ({ x: x + q.x, y: Math.min(y - q.y, floor - q.r - 2), r: q.r }));
const SLATE = { x: 100, y: 97, r: 103 };
/** What the burst writes on the slate: rays of grains, thrown out from the object, thick near it and thin outside. */
const FLOUR_RAYS = range(30).map((i) => {
  const angle = ((i + mix(-0.25, 0.25, pick(i, "fra"))) / 30) * Math.PI * 2;
  const long = i % 2 ? mix(78, 88, pick(i, "frl")) : mix(90, 98, pick(i, "frl"));
  const wide = i % 2 ? 0.032 : 0.062;
  const at = (r: number, a: number) => `${n1(SLATE.x + Math.cos(a) * r)} ${n1(SLATE.y + Math.sin(a) * r)}`;
  return `M${at(46, angle - wide * 1.300)}L${at(long, angle - wide * 0.7)}Q${at(long + 3, angle)} ${at(long, angle + wide * 0.7)}L${at(46, angle + wide * 1.300)}Z`;
}).join("");
const FLOUR_GRAINS = (part: number) => range(230).filter((i) => i % 2 === part).map((i) => { const a = pick(i, "fga") * Math.PI * 2; const r = mix(50, 100, Math.sqrt(pick(i, "fgr"))); return `M${n1(SLATE.x + Math.cos(a) * r)} ${n1(SLATE.y + Math.sin(a) * r)}h.01`; }).join("");
const GRAINS = [FLOUR_GRAINS(0), FLOUR_GRAINS(1)];
/** What the baker leaves on the crust, seen flat, 64 wide round 0 0. */
const MARK = "M-30 2L0 -27L30 2L24 7L20 3V27H-20V3L-24 7ZM-6 27V11H6V27Z";
const HEART = "M0 14C-12 5 -14 -1 -9 -5S0 -5 0 0S5 -9 9 -5S12 5 0 14Z";
const Stencil: React.FC<{ lift: number; dust: number }> = ({ lift, dust }) => (
  <g transform={`translate(0 ${n1(-49 - lift * 50)})`}>
    <g transform="scale(1 .5)">
      <path d={`${ellipse(0, 3, 47)}${MARK}`} fill="#55658A" fillRule="evenodd" stroke={INK} strokeWidth="2.600" />
      <path d={`${ellipse(0, 0, 47)}${MARK}`} fill="#B9C6DC" fillRule="evenodd" stroke={INK} strokeWidth="2.400" />
      <path d={`${ellipse(0, 0, 42)}${MARK}`} fill="#fff" fillRule="evenodd" opacity={(dust * 0.92).toFixed(2)} />
      <path d={range(40).map((i) => { const a = pick(i, "fsa") * 6.300; return `M${n1(Math.cos(a) * mix(34, 45, pick(i, "fsr")))} ${n1(Math.sin(a) * mix(34, 45, pick(i, "fsr")))}h.01`; }).join("")} stroke="#fff" strokeWidth="3" opacity={dust.toFixed(2)} />
    </g>
    <path d="M-47 0V-8M47 0V-8" stroke={INK} strokeWidth="3" />
  </g>
);
/** Rye loaf under a frame: sieve on springs, cam motor, and the cut-out plate on two cords. */
const LoafStation: React.FC<{ t: number; isLite: boolean }> = ({ t, isLite }) => {
  const [{ shake, turn, run }, dust, lift] = [sieveAt(t), dustedAt(t), plateLiftAt(t)];
  const cam = (turn * Math.PI) / 180;
  const plateY = -49 - lift * 50;
  return (
    <>
      <Shadow x={2} y={2} rx={84} ry={7} />
      {/* frame, back: posts and beam */}
      <g stroke={INK} strokeWidth="2.400">
        <path d="M-84 0V-186h9V0ZM75 0V-186h9V0Z" fill="#8FA0C2" /><path d="M-92 0v-6h25v6ZM67 0v-6h25v6Z" fill="#5A6B91" />
        <path d="M-92 -188H92v11H-92Z" fill="#B4C1D8" /><path d="M-88 -185H88" stroke="#fff" strokeWidth="1.800" />
      </g>
      {/* cords of the plate over two rollers */}
      <path d={`M-47 -177V${n1(plateY - 8)}M47 -177V${n1(plateY - 8)}M-47 -190H47`} stroke={INK} strokeWidth="1.600" fill="none" />
      <path d={ellipse(-47, -182, 5) + ellipse(47, -182, 5)} fill="#FFC53D" stroke={INK} strokeWidth="2" />
      {/* the loaf on its wooden peel */}
      <path d="M-74 -2H74L66 5H-66Z" fill="#D9A65F" stroke={INK} strokeWidth="2.200" />
      <path d="M-65 -30C-68 -74 -30 -80 0 -80S68 -74 65 -30C65 -6 44 -2 0 -2S-65 -6 -65 -30Z" fill="#7A4120" stroke={INK} strokeWidth="2.800" />
      <path d="M62 -46C66 -8 40 -4 0 -4C-20 -4 -40 -5 -52 -12C-20 -8 46 -10 62 -46Z" fill="#55290F" />
      <path d="M-58 -44C-54 -66 -32 -74 -12 -75" fill="none" stroke="#B97443" strokeWidth="4.500" /><path d="M-56 -26q10 9 26 11M58 -30q-8 10 -22 13M-14 -10q12 3 30 1" fill="none" stroke="#C98B54" strokeWidth="2.400" />
      <path d={range(34).map((i) => { const a = pick(i, "lfa") * 6.300; const r = Math.sqrt(pick(i, "lfr")); return `M${n1(Math.cos(a) * 58 * r)} ${n1(-42 + Math.sin(a) * 30 * r)}h.01`; }).join("")} stroke="#A8673A" strokeWidth="1.900" />
      {/* the mark: flour that fell through the plate, denser with every shake */}
      <g transform="translate(0 -49) scale(1 .5)" opacity={dust.toFixed(3)}><path d={MARK} fill="#FFFDF6" stroke="#E7D9C4" strokeWidth="1.500" /><path d={HEART} transform="translate(0 -3) scale(.55)" fill="#7A4120" opacity={lift > 0.1 ? 1 : 0} /></g>
      {dust > 0.05 && <path d={range(isLite ? 20 : 60).map((i) => { const side = i % 2 ? 1 : -1; return `M${n1(side * mix(48, 63, pick(i, "ldx")))} ${n1(mix(-60, -20, pick(i, "ldy")))}h.01`; }).join("")} stroke="#FFFDF6" strokeWidth="1.700" opacity={dust.toFixed(2)} />}
      <Stencil lift={lift} dust={dust} />
      {/* falling flour, then the sieve that lets it go */}
      <path d={siftAt(t, isLite ? 50 : 130, 41, plateY < -80 ? 40 : 84, 2.300).map(({ x, y }) => `M${n1(x)} ${n1(-131 + y)}v2.600`).join("")} stroke="#B7AD9B" strokeWidth="2.200" /><path d={siftAt(t, isLite ? 50 : 130, 41, plateY < -80 ? 40 : 84, 2.300).map(({ x, y }) => `M${n1(x)} ${n1(-131 + y)}v2.200`).join("")} stroke="#fff" strokeWidth="1.300" />
      <path d={range(5).map((i) => `L${n1(-60 + shake * 0.5 + (i % 2 ? 4 : -4))} ${-174 + i * 5}`).join("").replace("L", "M") + range(5).map((i) => `L${n1(60 + shake * 0.5 + (i % 2 ? 4 : -4))} ${-174 + i * 5}`).join("").replace("L", "M")} fill="none" stroke={INK} strokeWidth="1.800" />
      <g transform={`translate(${n1(shake)} 0)`} stroke={INK} strokeWidth="2.600">
        <path d="M-52 -152V-136Q-52 -127 0 -127T52 -136V-152Z" fill="#E2B26B" /><path d="M30 -128.500Q52 -130 52 -136V-152H38Z" fill="#B47C39" stroke="none" />
        <ellipse cx="0" cy="-152" rx="52" ry="11" fill="#F3D299" /><ellipse cx="0" cy="-151" rx="45" ry="8" fill="#FFFDF6" strokeWidth="1.800" /><path d="M-30 -152Q-8 -160 14 -154T38 -150" fill="none" stroke="#D8CDB9" strokeWidth="2" />
        <path d="M-66 -152h14v7h-14ZM52 -152h14v7h-14Z" fill="#8C5A24" strokeWidth="2" />
      </g>
      {/* cam motor on the right post pushes the sieve */}
      <path d={`M${n1(66 + shake)} -148L${n1(80 + Math.sin(cam) * 5)} ${n1(-148 - Math.cos(cam) * 5)}`} stroke={INK} strokeWidth="4.500" /><circle cx="80" cy="-148" r="10" fill={COLORS.red} stroke={INK} strokeWidth="2.400" /><circle cx={n1(80 + Math.sin(cam) * 5)} cy={n1(-148 - Math.cos(cam) * 5)} r="3" fill="#FFD23F" stroke={INK} strokeWidth="1.600" />
      <circle cx="-79.500" cy="-112" r="3.200" fill={run > 0.1 ? "#4BD07E" : "#33415F"} stroke={INK} strokeWidth="1.600" />
    </>
  );
};
/** Glass hopper and a red stand mixer: flour runs down into the bowl, the hook makes dough of it. */
const MixerStation: React.FC<{ id: string; t: number }> = ({ id, t }) => {
  const { poured, turn, dough, run } = mixerAt(t);
  const isPouring = t > POUR.from && t < POUR.to + 5;
  const level = mix(-180, -142, poured);
  const half = 24 - Math.max(0, level + 158) * 1.050; // the funnel gets narrower
  const [jx, jy] = [run * Math.sin(t * 1.700) * 0.7, run * Math.cos(t * 2.100) * 0.5];
  const streamTop = -125 + Math.max(0, t - POUR.to) ** 2 * 2.200;
  const puffs = range(9).flatMap((i) => { const from = POUR.from + 8 + i * 8; const a = t - from; if (a < 0 || a > 46) return []; const way = Math.sqrt(a / 46); const side = i % 2 ? 1 : -1; return [{ x: -34 + side * (12 + way * mix(14, 40, pick(i, "mpx"))), y: -66 - way * mix(12, 38, pick(i, "mpy")), r: (3 + way * 10) * (1 - ramp(a, 22, 46)) }]; });
  return (
    <>
      <Shadow x={0} y={2} rx={82} ry={7} />
      {/* hopper on its post */}
      <g stroke={INK} strokeWidth="2.400">
        <path d="M-88 0V-178h8V0Z" fill="#8FA0C2" /><path d="M-94 0v-6h20v6Z" fill="#5A6B91" /><path d="M-84 -168H-70M-84 -146H-66" stroke={INK} strokeWidth="6" />
        <path d="M-70 -186H-18V-158L-38 -132V-126H-50V-132L-70 -158Z" fill="#E6F0FB" />
        {level < -134 && <path d={`M${n1(-44 - half)} ${n1(level)}Q-52 ${n1(level - 5 + poured * 9)} -44 ${n1(level + poured * 3)}T${n1(-44 + half)} ${n1(level)}${level < -158 ? "L-20 -158" : ""}L-40 -133H-48${level < -158 ? "L-68 -158" : ""}Z`} fill="#FFFDF6" strokeWidth="1.500" />}
        <path d="M-64 -182V-160L-52 -144" fill="none" stroke="#fff" strokeWidth="3.500" /><path d="M-74 -190H-14V-184H-74Z" fill="#FFC53D" />
        <path d={`M${n1(-54 + ramp(t, POUR.from - 6, POUR.from) * 12 - ramp(t, POUR.to, POUR.to + 4) * 12)} -129h16v5h-16Z`} fill={COLORS.red} strokeWidth="1.800" />
      </g>
      {/* mixer: column and foot */}
      <g transform={`translate(${n1(jx)} ${n1(jy)})`} stroke={INK} strokeWidth="2.700">
        <path d="M-62 0Q-66 -13 -50 -14H30L36 -78H78L82 -12Q83 0 74 0Z" fill={`url(#${id}red)`} /><path d="M58 -76H76L80 -12Q81 -2 74 -2H62Z" fill="#8E1420" stroke="none" />
        {/* hook and planet head */}
        <path d={`M-30 -86V${-58}`} stroke={INK} strokeWidth="9" /><path d="M-30 -86V-58" stroke="#C9D3E6" strokeWidth="4.500" />
        <ellipse cx="-30" cy="-62" rx="41" ry="9" fill="#73809F" />
        <path d={`M-66 ${n1(-62 - poured * 2)}Q-50 ${n1(-66 - poured * 7 * (1 - dough))} -30 ${n1(-63 - poured * 3)}T6 -62Q-2 -54 -30 -54T-66 -62Z`} fill="#FFFDF6" strokeWidth="1.500" opacity={poured > 0.1 ? 1 : 0} />
        {dough > 0.02 && <g transform={`translate(-30 -60) scale(${mix(0.5, 1, dough).toFixed(3)})`}><path d={open(range(25).map((i) => { const a = (i / 24) * Math.PI * 2; const r = 1 + 0.1 * Math.sin(a * 3 + turn) + 0.05 * Math.sin(a * 5 - turn * 1.700); return [Math.cos(a) * 30 * r, Math.sin(a) * (Math.sin(a) > 0 ? 6 : 17) * r] as const; }))} fill="#F3DDAE" /><path d={`M${n1(-16 + Math.sin(turn) * 8)} -6q8 -7 18 -2M${n1(4 + Math.sin(turn) * 8)} 1q6 -3 12 0`} fill="none" stroke="#CFA96A" strokeWidth="2.200" /></g>}
        <g transform={`translate(${n1(-30 + Math.sin(turn) * 9)} -72)`}><path d="M0 -14V0Q0 7 7 7T13 1" fill="none" stroke={INK} strokeWidth="8" /><path d="M0 -14V0Q0 7 7 7T13 1" fill="none" stroke="#DCE4F1" strokeWidth="3.800" /></g>
        {/* steel bowl */}
        <path d="M-71 -62Q-70 -16 -46 -14H-14Q10 -16 11 -62Q8 -52 -30 -52T-71 -62Z" fill={`url(#${id}bowl)`} /><path d="M-62 -48Q-59 -28 -48 -20" fill="none" stroke="#fff" strokeWidth="4" /><path d="M-30 -39q14 0 34 -4" fill="none" stroke="#E0323F" strokeWidth="3" opacity="0.5" />
        <path d="M11 -52q14 -2 12 10t-17 10" fill="none" strokeWidth="6.500" /><path d="M11 -52q14 -2 12 10t-17 10" fill="none" stroke="#B9C4DA" strokeWidth="2.600" />
        {/* head */}
        <path d="M-48 -92Q-50 -114 -28 -116H56Q82 -114 82 -92T60 -74H-28Q-47 -74 -48 -92Z" fill={`url(#${id}red)`} /><path d="M-26 -76H60Q80 -77 80 -92Q66 -82 -44 -84Q-40 -76 -26 -76Z" fill="#8E1420" stroke="none" /><path d="M-38 -104Q-34 -111 -22 -111H30" fill="none" stroke="#FF9C94" strokeWidth="4" />
        <path d="M-49 -99h-7v14h7" fill="#C9D3E6" /><path d="M10 -101H48" stroke="#fff" strokeWidth="3" /><circle cx="64" cy="-94" r="6" fill="#F3F6FB" strokeWidth="2" /><path d={`M64 -94L${n1(64 + Math.sin(run * 2.200) * 4.500)} ${n1(-94 - Math.cos(run * 2.200) * 4.500)}`} strokeWidth="2" />
        <circle cx="66" cy="-42" r="5" fill={run > 0.1 ? "#4BD07E" : "#F2B632"} strokeWidth="2" />
      </g>
      {isPouring && streamTop < -66 && <g><path d={`M-49 ${n1(streamTop)}H-39L${n1(-37 + Math.sin(t) * 0.8)} -66H-52Z`} fill="#FFFDF6" stroke={INK} strokeWidth="1.700" /><path d={range(3).map((i) => `M${-46 + i * 2.600} ${n1(streamTop + ((t * 5 + i * 17) % 40))}v8`).join("")} stroke="#D8CDB9" strokeWidth="1.400" /></g>}
      <Cloud puffs={puffs} />
    </>
  );
};
/** A slate behind the object, flour at its foot: it jumps, lands, and when the cloud has gone its mark is on the slate. */
const FlourBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const kitchen = kitchenOf(zone, W, H);
  const { age, rising, along } = burstAt(t);
  const print = printAt(t);
  const fit = Math.min(1, (198 + kitchen.room - 12) / 206);
  const wave = 40 + 62 * EASE.out(ramp(age, 0, 26)); // the flour gets to the rim a little later than to the middle
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}red`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#F0474A" /><stop offset="1" stopColor="#C31D2B" /></linearGradient>
        <linearGradient id={`${id}bowl`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#8896B4" /><stop offset="0.25" stopColor="#F1F5FB" /><stop offset="0.6" stopColor="#A9B6CF" /><stop offset="1" stopColor="#66759A" /></linearGradient>
        <radialGradient id={`${id}slate`} cx="0.38" cy="0.3" r="0.8"><stop offset="0" stopColor="#4A5878" /><stop offset="1" stopColor="#222B42" /></radialGradient>
        <clipPath id={`${id}wave`}><circle cx={SLATE.x} cy={SLATE.y} r={n1(wave)} /></clipPath>
      </defs>
      <g transform={kitchen.place}>
        <g transform={`translate(100 200) scale(${(fit * EASE.outBack(ramp(t, 0, 18))).toFixed(4)}) translate(-100 -200)`}>
          <circle cx={SLATE.x + 3} cy={SLATE.y + 3} r={SLATE.r} fill="#141A2B" stroke={INK} strokeWidth="2.600" /><circle cx={SLATE.x} cy={SLATE.y} r={SLATE.r} fill={`url(#${id}slate)`} stroke={INK} strokeWidth="2.600" />
          <path d={range(9).map((i) => { const a = pick(i, "sla") * 6.300; const r = mix(20, 82, pick(i, "slr")); return `M${n1(SLATE.x + Math.cos(a) * r)} ${n1(SLATE.y + Math.sin(a) * r)}l${n1(mix(8, 24, pick(i, "sll")))} ${n1(mix(-5, 3, pick(i, "slb")))}`; }).join("")} stroke="#5F6F93" strokeWidth="1.200" /><path d="M18 40A100 100 0 0 1 70 4" fill="none" stroke="#8FA0C6" strokeWidth="3" opacity="0.8" />
          {print > 0 && <g clipPath={`url(#${id}wave)`}><path d={FLOUR_RAYS} fill="#fff" opacity={(print * 0.9).toFixed(3)} /><path d={GRAINS[0]} stroke="#fff" strokeWidth="1.500" opacity={print.toFixed(3)} /><path d={GRAINS[1]} stroke="#E6DFD2" strokeWidth="2.600" opacity={print.toFixed(3)} /></g>}
        </g>
        {/* heap of flour at the foot, pressed flat by the landing */}
        <g transform={`translate(100 ${200}) scale(${n1(ramp(t, 2, 20))} 1)`}><path d={`M-92 0Q-70 ${n1(mix(-15, -7, ramp(age, 0, 4)))} -38 ${n1(mix(-13, -4, ramp(age, 0, 4)))}T38 ${n1(mix(-13, -4, ramp(age, 0, 4)))}T92 0Q50 7 0 7T-92 0Z`} fill="#FFFDF6" stroke={INK} strokeWidth="2" /><path d="M-70 1Q-30 5.500 30 4T76 0" fill="none" stroke="#D8CDB9" strokeWidth="2.600" /></g>
        <Cloud puffs={[...up(rising, 100, 192), ...up(along, 100, 200, kitchen.words.top - 2)]} />
        <Worktop kitchen={kitchen} t={t}>
          <Place kitchen={kitchen} at="a" pop={EASE.outBack(ramp(t, 8, 24))}><MixerStation id={id} t={t} /></Place>
          <Place kitchen={kitchen} at="b" pop={EASE.outBack(ramp(t, 14, 30))}><LoafStation t={t} isLite={isLite} /></Place>
        </Worktop>
      </g>
    </Full>
  );
};
const FlourFront: React.FC<ObjectFx> = ({ size, duration, room = ROOM_ON_LONG, ...fx }) => {
  const id = cleanId(useId());
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { age, front } = burstAt(t);
  // fine flour goes on sinking through the air after the cloud, held up by it: 1 unit per frame
  const fine = age > 6 ? range(34).flatMap((i) => { const a = age - 6 - pick(i, "ffd") * 50; if (a < 0) return []; const y = mix(-10, 60, pick(i, "ffy")) + a * mix(0.7, 1.200, pick(i, "ffv")); return y < 194 ? [`M${n1(mix(-6, 206, pick(i, "ffx")) + Math.sin(a * 0.07 + i) * 5)} ${n1(y)}h.01`] : []; }).join("") : "";
  return (
    <>
      <MoveObject id={id} size={size} y={-flourHopAt(t, Math.min(HOP_HIGH, room * 0.45))} turn={swing(age, 1.600, 0.5, 0.14)} />
      <OnObject size={size} opacity={seen}>
        {/* the front lip of the heap */}
        <g transform={`translate(100 200) scale(${n1(ramp(t, 2, 20))} 1)`}><path d={`M-84 2Q-60 ${n1(mix(-7, -12, ramp(age, 0, 5)))} -30 -1T30 -1T84 2Q40 8 0 8T-84 2Z`} fill="#FFFDF6" stroke={INK} strokeWidth="2" /><path d="M-56 4Q-20 7 46 3" fill="none" stroke="#D8CDB9" strokeWidth="2.200" /></g>
        <Cloud puffs={up(front, 100, 200, 210)} />
        {fine && <><path d={fine} stroke="#7F88A3" strokeWidth="3.600" /><path d={fine} stroke="#fff" strokeWidth="2.200" /></>}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ MilkInCoffee */
const CUP_TOP = { x: 100, y: 97, r: 97 };
const inCup = (list: readonly (readonly [number, number])[], { x, y, r }: { x: number; y: number; r: number }, flat = 1) => (list.length ? `${open(list.map(([px, py]) => [x + px * r, y + py * r * flat] as const))}Z` : "");
const CUPS: Record<Art, { body: string; dark: string; light: string }> = { leaf: { body: "#E5383B", dark: "#9C1621", light: "#FF9C94" }, heart: { body: "#2F9E68", dark: "#176341", light: "#A6E3C2" } };
const SURFACE = { x: -14, y: -76, r: 61 };
const TILT = 0.54; // the cups are seen from above at an angle
/** Steel jug, seen from the side, tip of its spout at 0 0; `lean` = degrees it is tipped, the milk in it stays level. */
const Jug: React.FC<{ id: string; lean: number }> = ({ id, lean }) => (
  <g transform={`rotate(${n1(-lean)})`} stroke={INK} strokeWidth="2.500">
    <path d="M44 14q21 -2 18 18t-23 17" fill="none" strokeWidth="7.500" /><path d="M44 14q21 -2 18 18t-23 17" fill="none" stroke="#B9C4DA" strokeWidth="3" />
    <path d="M0 0Q10 3 10 14Q2 28 3 50Q3 57 10 57H40Q47 57 47 50Q48 28 42 14L43 -1Q22 6 0 0Z" fill={`url(#${id}steel)`} />
    <path d="M36 12Q42 30 40 54" fill="none" stroke="#66759A" strokeWidth="5" opacity="0.7" /><path d="M13 20Q9 34 10 48" fill="none" stroke="#fff" strokeWidth="4" />
    <path d="M0 0Q22 7 43 -1Q22 -8 0 0Z" fill="#5F6E92" strokeWidth="2" /><path d="M5 0Q22 4 38 -.500Q22 -4 5 0Z" fill="#FFFDF6" stroke="none" />
  </g>
);
/** One cup on its saucer; a jug on a rail pours a picture into it. */
const ArtCup: React.FC<{ id: string; t: number; art: Art }> = ({ id, t, art }) => {
  const { shapes, spot, isPouring, flow, poured, age } = artAt(art, t);
  const { lean, near } = jugAt(art, t);
  const paint = CUPS[art];
  const level = { ...SURFACE, y: SURFACE.y + (1 - poured) * 7, r: SURFACE.r * mix(0.94, 1, poured) };
  const [px, py] = [level.x + spot[0] * level.r, level.y + spot[1] * level.r * TILT];
  const jx = mix(34, px, near);
  const jy = -132 + near * 2 + Math.sin(t * 0.5) * 0.3 * near;
  const front = Math.max(0, age) * 7; // the first milk falls down to the coffee
  const ring = (age * 0.022) % 0.5;
  return (
    <>
      <Shadow x={-8} y={3} rx={86} ry={7} />
      {/* rail and slider that carries the jug */}
      <g stroke={INK} strokeWidth="2.200"><path d="M76 2V-186h8V2Z" fill="#8FA0C2" /><path d="M68 4v-7h24v7Z" fill="#5A6B91" /><path d="M-88 -190H90v9H-88Z" fill="#C9D3E6" /><path d="M-84 -187.500H86" stroke="#fff" strokeWidth="1.500" /><path d="M-88 -192v13M90 -192v13" strokeWidth="5" /></g>
      {/* saucer */}
      <g stroke={INK} strokeWidth="2.500"><ellipse cx="-12" cy="-6" rx="78" ry="17" fill="#B9C6DC" /><ellipse cx="-12" cy="-9" rx="78" ry="17" fill="#F7FAFF" /><ellipse cx="-12" cy="-8" rx="46" ry="9" fill="#C9D5EA" strokeWidth="1.500" /></g>
      {/* spoon and a biscuit on the saucer */}
      <path d="M36 -14L66 -6" stroke={INK} strokeWidth="5.500" /><path d="M36 -14L66 -6" stroke="#C9D3E6" strokeWidth="2.400" />
      {/* cup: handle, body, rim, coffee */}
      <path d="M40 -66q30 -10 28 13t-38 25" fill="none" stroke={INK} strokeWidth="13" /><path d="M40 -66q30 -10 28 13t-38 25" fill="none" stroke={paint.body} strokeWidth="7.500" /><path d="M46 -64q20 -4 18 10" fill="none" stroke={paint.light} strokeWidth="2.200" />
      <path d="M-81 -76Q-78 -26 -40 -10H12Q50 -26 53 -76Z" fill={paint.body} stroke={INK} strokeWidth="2.800" /><path d="M51 -66Q46 -26 12 -11.500H-18Q28 -22 34 -58Z" fill={paint.dark} /><path d="M-72 -54Q-66 -30 -46 -19" fill="none" stroke={paint.light} strokeWidth="5" />
      <ellipse cx={SURFACE.x} cy={SURFACE.y} rx="67" ry={67 * TILT} fill="#F7FAFF" stroke={INK} strokeWidth="2.800" />
      <ellipse cx={SURFACE.x} cy={SURFACE.y + 1} rx="61.500" ry={61.5 * TILT} fill="#C3CEE2" stroke={INK} strokeWidth="1.500" />
      <g clipPath={`url(#${id}cup)`}>
        <path d={ellipse(level.x, level.y, level.r, level.r * TILT)} fill="#6B3416" /><path d={ellipse(level.x, level.y, level.r * 0.95, level.r * 0.95 * TILT)} fill="#A9622B" /><path d={ellipse(level.x, level.y - 1, level.r * 0.8, level.r * 0.78 * TILT)} fill="#B9713A" />
        <path d={range(24).map((i) => { const a = pick(i, "crm") * 6.300; const r = level.r * mix(0.3, 0.92, pick(i, "crr")); return `M${n1(level.x + Math.cos(a) * r)} ${n1(level.y + Math.sin(a) * r * TILT)}h.01`; }).join("")} stroke="#8A4A1E" strokeWidth="1.900" />
        {shapes.map(({ points, isMilk }, i) => <path key={i} d={inCup(points, level, TILT)} fill={isMilk ? "#FFFAEC" : "#A9622B"} stroke={isMilk ? "#D9A469" : "none"} strokeWidth="1.300" />)}
        {isPouring && age > 6 && [0, 0.5].map((o) => { const k = (ring + o) % 1; return <path key={o} d={ellipse(px, py, 5 + k * 30, (5 + k * 30) * TILT)} fill="none" stroke="#fff" strokeWidth="1.600" opacity={(0.55 * (1 - k)).toFixed(2)} />; })}
      </g>
      <path d="M-70 -92Q-52 -106 -26 -109.500" fill="none" stroke="#fff" strokeWidth="2.400" />
      {/* the stream: a thread that gets thinner as it falls faster */}
      {isPouring && (() => { const end = Math.min(py, jy + front); const w = 3.600 * flow; return <path d={`M${n1(jx - w)} ${n1(jy + 1)}Q${n1(jx - w * 0.5)} ${n1(mix(jy, end, 0.4))} ${n1(px - w * 0.55)} ${n1(end)}A${n1(w * 0.55)} ${n1(w * 0.5)} 0 0 0 ${n1(px + w * 0.55)} ${n1(end)}Q${n1(jx + w * 0.6)} ${n1(mix(jy, end, 0.4))} ${n1(jx + w)} ${n1(jy + 1)}Z`} fill="#FFFDF4" stroke={INK} strokeWidth="1.800" />; })()}
      {/* slider: rod down to a pin through the jug's rim */}
      <g stroke={INK}><path d={`M${n1(jx + 16)} -184L${n1(jx + 16)} ${n1(jy - 12)}`} strokeWidth="6" /><path d={`M${n1(jx + 16)} -184L${n1(jx + 16)} ${n1(jy - 12)}`} stroke="#C9D3E6" strokeWidth="2.600" /><path d={`M${n1(jx + 2)} -195h28v18h-28Z`} fill="#FFC53D" strokeWidth="2.200" /><path d={ellipse(jx + 8, -177, 2.800) + ellipse(jx + 24, -177, 2.800)} fill="#33415F" strokeWidth="1.400" /></g>
      <g transform={`translate(${n1(jx)} ${n1(jy)})`}><Jug id={id} lean={lean} /></g>
      <circle cx={n1(jx + 16)} cy={n1(jy - 11)} r="4.500" fill="#FFC53D" stroke={INK} strokeWidth="2" />
      <Steam t={t} x={SURFACE.x - 26} y={-96} high={44} threads={2} wide={22} seed={`milk${art}`} opacity={ramp(age, POUR_LONG + PULL_LONG + 14, POUR_LONG + PULL_LONG + 34)} />
    </>
  );
};
/** Wire whisk on an arm, hub at 0 0. */
const WHISK = "M0 0L46 0M46 0C54 -13 80 -13 86 0S54 13 46 0M46 0C56 -5 78 -5 86 0S56 5 46 0";
/** The object stands in the middle of a big cup seen from above: drops of milk fall in, whisks draw them out to spirals. */
const MilkBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const kitchen = kitchenOf(zone, W, H);
  const fit = Math.min(1, (200 + kitchen.room - 10) / 213);
  const mixed = mixedAt(t);
  const drops = range(isLite ? 4 : DROPS.length);
  const bands = drops.map((i) => inCup(milkBand(i, t), CUP_TOP)).join("");
  const turned = (whiskAt(t) * 180) / Math.PI;
  const out = EASE.inOut(ramp(t, WHISK_ON - 16, WHISK_ON - 2)) * (1 - EASE.inOut(ramp(t, WHISK_ON + 84, WHISK_ON + 108)));
  const { x, y, r } = CUP_TOP;
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}steel`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#97A5C1" /><stop offset="0.3" stopColor="#F1F5FB" /><stop offset="0.65" stopColor="#AFBBD3" /><stop offset="1" stopColor="#72819F" /></linearGradient>
        <radialGradient id={`${id}deep`}><stop offset="0.5" stopColor="#2A1207" stopOpacity="0" /><stop offset="1" stopColor="#2A1207" stopOpacity="0.55" /></radialGradient>
        <clipPath id={`${id}cup`}><ellipse cx={SURFACE.x} cy={SURFACE.y + 1} rx="60.500" ry={60.5 * TILT} /></clipPath>
        <clipPath id={`${id}big`}><circle cx={x} cy={y} r={r} /></clipPath>
      </defs>
      <g transform={kitchen.place}>
        <g transform={`translate(100 200) scale(${(fit * EASE.outBack(ramp(t, 0, 18))).toFixed(4)}) translate(-100 -200)`}>
          {/* cup from above: handle, china, wall, coffee */}
          <path d="M190 60Q236 38 240 66T202 104" fill="none" stroke={INK} strokeWidth="19" /><path d="M190 60Q236 38 240 66T202 104" fill="none" stroke="#F7FAFF" strokeWidth="13.500" /><path d="M200 63Q232 50 234 68" fill="none" stroke="#B9C6DC" strokeWidth="3" />
          <circle cx={x + 2} cy={y + 3} r={r + 9} fill="#9FB0CF" stroke={INK} strokeWidth="2.800" /><circle cx={x} cy={y} r={r + 8} fill="#F7FAFF" stroke={INK} strokeWidth="2.600" />
          <path d={`M${x - 101} ${y - 14}A102 102 0 0 1 ${x - 40} ${y - 94}`} fill="none" stroke="#D5DFEF" strokeWidth="4" />
          <circle cx={x} cy={y} r={r} fill={interpolateColors(mixed, [0, 1], ["#4E2510", "#8A4E25"])} stroke={INK} strokeWidth="2" />
          <g clipPath={`url(#${id}big)`}>
            <path d={bands} fill="none" stroke={interpolateColors(mixed, [0, 1], ["#A2622F", "#BE8450"])} strokeWidth={n1(mix(5, 2.400, ramp(turned, 0, 500)))} />
            <path d={bands} fill={interpolateColors(mixed, [0, 1], ["#FFF6E3", "#FCE6C2"])} />
            {drops.map((i) => { const a = t - DROPS[i].at; if (a < 0 || a > 34) return null; const [dx, dy] = [x + Math.cos(DROPS[i].angle) * DROPS[i].r * r, y + Math.sin(DROPS[i].angle) * DROPS[i].r * r]; return <path key={i} d={[0, 9].filter((o) => a > o).map((o) => ellipse(dx, dy, 5 + (a - o) * 1.900)).join("")} fill="none" stroke="#E9B27A" strokeWidth={n1(2.600 * (1 - a / 36))} opacity={(1 - a / 34).toFixed(2)} />; })}
            <circle cx={x} cy={y} r={r} fill={`url(#${id}deep)`} />
            <path d={`M${x - 88} ${y - 26}A92 92 0 0 1 ${x - 46} ${y - 78}`} fill="none" stroke="#fff" strokeWidth="5" opacity="0.5" /><path d={`M${x + 90} ${y + 22}A92 92 0 0 1 ${x + 72} ${y + 56}`} fill="none" stroke="#fff" strokeWidth="3.500" opacity="0.35" />
            <path d={BUBBLES.map((b) => { const a = b.a + whiskAt(t) * 0.12; return ellipse(x + Math.cos(a) * b.r * r, y + Math.sin(a) * b.r * r, b.size * r + 0.5); }).join("")} fill="#F6DDB8" stroke="#7A431D" strokeWidth="0.900" opacity={ramp(t, 60, 110)} />
            {/* two whisks on one hub under the object */}
            {out > 0.01 && [0, 180].map((side) => <g key={side} transform={`translate(${x} ${y}) rotate(${n1(turned + side + 30)}) scale(${out.toFixed(3)})`} fill="none"><path d={WHISK} stroke={INK} strokeWidth="5.500" /><path d={WHISK} stroke="#DCE4F1" strokeWidth="2.300" /></g>)}
          </g>
        </g>
        {/* falling drops, seen from above: they come from near the eye and get smaller */}
        {drops.map((i) => { const a = t - DROPS[i].at + 9; if (a < 0 || a > 9) return null; const k = 1 - (a / 9) ** 2; const [dx, dy] = [x + Math.cos(DROPS[i].angle) * DROPS[i].r * r, y + Math.sin(DROPS[i].angle) * DROPS[i].r * r]; return <circle key={i} cx={n1(dx)} cy={n1(dy - k * 24)} r={n1(6 + k * 8)} fill="#FFFDF4" stroke={INK} strokeWidth="2.200" opacity={ramp(a, 0, 3)} />; })}
        <Worktop kitchen={kitchen} t={t}>
          <Place kitchen={kitchen} at="a" pop={EASE.outBack(ramp(t, 8, 24))}><ArtCup id={id} t={t} art="leaf" /></Place>
          <Place kitchen={kitchen} at="b" pop={EASE.outBack(ramp(t, 14, 30))}><ArtCup id={id} t={t} art="heart" /></Place>
        </Worktop>
      </g>
    </Full>
  );
};
/** The object bobs a little on the coffee while the whisks run, and rocks out when they stop. */
const MilkFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = cleanId(useId());
  const { t, isOn } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const run = ramp(t, WHISK_ON, WHISK_ON + 24) * Math.exp(-Math.max(0, t - WHISK_ON - 68) / 40);
  return <MoveObject id={id} size={size} y={-1.800 * run * (1 + Math.sin(t * 0.24))} turn={2.200 * run * Math.sin(t * 0.17)} />;
};

/** Effects of pack 14: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack14 = {
  scene: { toastPop: ToastBack, flourCloud: FlourBack, milkInCoffee: MilkBack },
  object: { toastPop: [ToastFront, 6], flourCloud: [FlourFront, 6], milkInCoffee: [MilkFront, 6] },
} satisfies Pack;
