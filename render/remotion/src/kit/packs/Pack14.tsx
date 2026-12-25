import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { COLORS, FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { ellipse, type Kitchen, kitchenOf, n1, open, ROOM_ON_LONG, SPARE, swing } from "./pack14Board";
import { brake, hump, inOut, settle, soft, softStart } from "./packTiming";
import { burstAt, dustedAt, flourHopAt, HOP_HIGH, mixerAt, plateLiftAt, POUR, printAt, type Puff, sieveAt, siftAt, streamAt } from "./pack14Flour";
import { type Art, artAt, BUBBLES, DROPS, jugAt, milkBand, mixedAt, POUR_LONG, PULL_LONG, WHISK_ON, whiskAt } from "./pack14Milk";
import { boilAt, bubblesAt, FIRST, type Grain, grainsAt, needleAt, panAt, PER_SHAKER, PINCH, pinchAt, READY, shakeAt, sneezeAt, type Spice, SPLASH, THROW } from "./pack14Salt";
import { drumAt, forkAt, LETTERS, lettersAt, MEET, NEST, nestAt, nestTopAt, plateAngleAt, PRESS, STRANDS } from "./pack14Noodles";
import { brownAt, butterAt, butterDropAt, crumbsAt, glowAt, GRAVITY, LEVER_DOWN, leverAt, objectHopAt, POP, slotOf, toastAt, toasterHopAt, TOASTS } from "./pack14Toast";

/**
 * Kitchen. A worktop stands in the free part of the page, machines, springs and gravity do the work.
 * Every effect has two parts with one name and one clock: `scene` lies behind everything and knows where the words are,
 * `object` moves the hero object and draws in front of it. Laws and numbers are in the motion file of each effect.
 */
/** Steam in the flat style: threads that wind more and more on their way up and get thinner; `x`, `y` = where they rise. */
const Steam: React.FC<{ t: number; x: number; y: number; high: number; threads?: number; wide?: number; seed: string; opacity?: number }> = ({ t, x, y, high, threads = 3, wide = 14, seed, opacity = 1 }) => {
  const paths = range(threads).map((i) => {
    const every = 62;
    const age = (t + (i * every) / threads + pick(i, seed) * 9) % every;
    const head = 1 - Math.exp(-age / 24);
    const tail = ramp(age, 26, every) ** 1.4;
    const at = (q: number) => [x + (i - (threads - 1) / 2) * wide + Math.sin(q * 7 - age * 0.09 + i * 2.1) * (1.5 + q * 7), y - q * high] as const;
    return { i, d: open(range(9).map((n) => at(mix(tail, head, n / 8)))), seen: soft(age, 0, 14) * (1 - soft(age, every - 26, every)) };
  });
  return <g fill="none" opacity={opacity}>{paths.map(({ i, d, seen }) => <g key={i} opacity={seen.toFixed(2)}><path d={d} stroke="#8E97AE" strokeWidth="5.200" /><path d={d} stroke="#fff" strokeWidth="2.600" /></g>)}</g>;
};

/** The worktop: beech boards with a front edge; on a Short cupboard doors under it down to the foot of the page. It is pushed in at the start. */
const Worktop: React.FC<{ kitchen: Kitchen; t: number; children: React.ReactNode }> = ({ kitchen: { isShort, left, right, foot, ground }, t, children }) => {
  const [x0, x1] = [left - SPARE, right + SPARE];
  const [back, front] = isShort ? [ground - 9, ground + 6] : [ground - 11, ground + 6];
  const deep = isShort ? 6 : 5;
  const rise = isShort ? (1 - EASE.out(ramp(t, 0, 28))) * (foot - ground + 40) : 0;
  const open16 = isShort ? 1 : EASE.out(ramp(t, 0, 28));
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
  <g transform={`translate(${n1(rest[at])} ${n1(ground)}) scale(${(size * pop).toFixed(4)})`}>{children}</g>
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
  const dial = -130 + 260 * (1 - ramp(t, LEVER_DOWN, POP)) * soft(t, 4, LEVER_DOWN);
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
      {/* panel: dial that runs back, lamp, two keys */}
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
      <text x="0" y="-25" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="18" letterSpacing="0.800" fill={INK} stroke="none">JOBS TODAY</text>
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
/** Rail on the wall with a pan, a ladle, a whisk and a cloth: the bang of the toaster sets them swinging, long ones slower than short ones. */
const HANGING = [
  { x: -30, long: 44, much: 9, thing: <><path d="M0 6V30" strokeWidth="5.500" /><path d="M0 6V30" stroke="#5A6B91" strokeWidth="2.200" /><circle cx="0" cy="43" r="15" fill="#33415F" /><circle cx="0" cy="43" r="11" fill="#4E5F87" strokeWidth="1.400" /><path d="M-8 39A9 9 0 0 1 0 34.500" fill="none" stroke="#B9C9EA" strokeWidth="2.400" /></> },
  { x: 2, long: 52, much: 12, thing: <><path d="M0 6V46" strokeWidth="5" /><path d="M0 6V46" stroke="#C9D3E6" strokeWidth="2.200" /><path d="M-11 46H11Q10 58 0 58T-11 46Z" fill="#C9D3E6" /><path d="M4 56.500Q9 54 10 47H4Z" fill="#8896B4" stroke="none" /><path d="M-7 49Q-6 53 -3 55" fill="none" stroke="#fff" strokeWidth="2" /></> },
  { x: 28, long: 46, much: 14, thing: <><path d="M-2.500 6H2.500V24H-2.500Z" fill={COLORS.red} strokeWidth="2" /><path d="M0 24C-13 34 -11 56 0 56S13 34 0 24C-6 36 -5 56 0 56S6 36 0 24V56" fill="none" strokeWidth="1.900" /></> },
  { x: 62, long: 40, much: 5, thing: <><path d="M-16 4H16L18 52H-18Z" fill="#FFFDF6" /><path d="M-9 4L-10 52M1 4V52M11 4L12 52" stroke="#E5534B" strokeWidth="3" opacity="0.75" /><path d="M-16.500 16H16.500M-17 28H17M-17.500 40H17.500" stroke="#E5534B" strokeWidth="3" opacity="0.75" /><path d="M8 4H16L18 52H10Z" fill={INK} stroke="none" opacity="0.1" /><path d="M-16 4H16L18 52H-18Z" fill="none" /></> },
];
const HangingRail: React.FC<{ t: number }> = ({ t }) => (
  <g stroke={INK} strokeWidth="2.200">
    <path d="M-46 -184H84" strokeWidth="6" /><path d="M-46 -184H84" stroke="#E9B23C" strokeWidth="2.600" /><path d="M-41 -191v9M79 -191v9" strokeWidth="5" />
    {HANGING.map(({ x, long, much, thing }, i) => <g key={x} transform={`translate(${x} -184) rotate(${n1(swing(t - POP - 2 - i, much, Math.sqrt(GRAVITY / long), 0.06) + Math.sin(t * 0.05 + i * 2) * 0.7)})`}><path d="M0 -3a4 4 0 0 1 4 4q0 4 -4 5" fill="none" strokeWidth="2.400" />{thing}</g>)}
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
  const body = `translate(0 ${n1(-Math.max(0, lift))}) scale(1 ${(1 + Math.min(0, lift) * 0.02).toFixed(4)})`;
  const pieceOf = (toast: (typeof toasts)[number]) => <g key={toast.i} transform={`translate(${n1(toast.x)} ${n1(toast.y)}) rotate(${n1(toast.turn)} 0 -23) scale(${(1 + toast.near * 0.22).toFixed(3)})`}><Toast i={toast.i} brown={brown} /></g>;
  const stays = (isFront: boolean) => toasts.filter((q) => !q.isFlying && !q.isHome && slotOf(q.i).isFront === isFront).map(pieceOf);
  const crumbs = t > POP ? crumbsAt(t - POP, isLite ? 14 : 34) : [];
  const arrive = (from: number) => EASE.outBack(ramp(t, from - 4, from + 22));
  // the big slice behind the object: 4.2 times a slice, lower where the brand mark is close
  const high = Math.min(4.250, (192 + room - 14) / 48);
  const tone = breadTones(brown);
  const jump = objectHopAt(t, Math.min(18, room * 0.45));
  const { melt, runs } = butterAt(t);
  const drip = (x: number, top: number, wide: number, delay: number, far: number) => { const long = runs(delay, far); return long < 0.05 ? "" : `M${n1(x - wide)} ${n1(top)}Q${n1(x - wide * 0.7)} ${n1(top + long * 0.5)} ${n1(x - wide * 0.8)} ${n1(top + long)}A${n1(wide * 0.8)} ${n1(wide * 0.95)} 0 0 0 ${n1(x + wide * 0.8)} ${n1(top + long)}Q${n1(x + wide * 0.7)} ${n1(top + long * 0.5)} ${n1(x + wide)} ${n1(top)}Z`; };
  const pat = Math.sqrt(1 - melt * 0.75) * 15;
  const drop = butterDropAt(t);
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
          <Steam t={t} x={34} y={22} high={room + 8} threads={3} wide={13} seed="tst" opacity={soft(t, POP + 6, POP + 50)} />
          <g transform={`translate(100 198) scale(${(high * 0.985 * EASE.outBack(ramp(t, 0, 26))).toFixed(4)} ${(high * EASE.outBack(ramp(t, 0, 26))).toFixed(4)})`}>
            <path d={SLICE} transform="translate(1.800 .7)" fill={tone.side} stroke={INK} strokeWidth=".9" /><path d={SLICE} fill={tone.crust} stroke={INK} strokeWidth=".8" />
            <path d={CRUMB_SLICE} transform="translate(0 -.2) scale(1.050 1.030)" fill={tone.rim} /><path d={CRUMB_SLICE} transform="translate(0 -1.600) scale(.95 .95)" fill={tone.crumb} />
            <path d={BIG_PORES} fill={tone.pore} />
            {/* the heating wires leave darker stripes */}
            <path d={range(6).map((i) => `M${i ? -17.500 : -14} ${n1(-8 - i * 6.200)}q8 ${i % 2 ? 0.6 : -0.6} 17.500 0t${i ? 17.500 : 14} 0`).join("")} fill="none" stroke="#A85F1E" strokeWidth="1.500" opacity={(0.42 * brown).toFixed(3)} />
            <path d="M-26.200 -33Q-25.500 -43 -13 -44.200" fill="none" stroke="#fff" strokeWidth=".8" opacity="0.6" />
          </g>
          {drop > 0 && <g transform={`translate(0 ${n1((1 - drop) * -(room + 20))})`} opacity={soft(drop, 0, 0.5)}>
            {/* butter: a film that spreads, two threads that run down, and the pat that sinks into it */}
            <path d={drip(bx - 7, by + 6, 4.200, 14, 74) + drip(bx + 5, by + 6, 5, 4, 118) + ellipse(bx, by + 5, 12 + melt * 7, 6 + melt * 5)} fill="#C98A12" transform="translate(1.200 1.600)" opacity="0.7" />
            <path d={drip(bx - 7, by + 6, 4.200, 14, 74) + drip(bx + 5, by + 6, 5, 4, 118) + ellipse(bx, by + 5, 12 + melt * 7, 6 + melt * 5)} fill="#FFD75A" />
            <path d={runs(4, 118) > 14 ? `M${n1(bx + 3)} ${n1(by + 14)}V${n1(by + runs(4, 118))}` : ""} stroke="#FFF6C4" strokeWidth="1.700" />
            <g transform={`translate(${bx} ${n1(by)}) rotate(-8)`} stroke={INK} strokeWidth="2"><path d={`M${n1(-pat)} ${n1(-pat * 0.35)}L0 ${n1(-pat * 0.75)}L${n1(pat)} ${n1(-pat * 0.35)}V${n1(pat * 0.25)}L0 ${n1(pat * 0.7)}L${n1(-pat)} ${n1(pat * 0.25)}Z`} fill="#FFDF6B" /><path d={`M${n1(-pat)} ${n1(-pat * 0.35)}L0 ${n1(pat * 0.05)}L${n1(pat)} ${n1(-pat * 0.35)}L0 ${n1(-pat * 0.75)}Z`} fill="#FFF3AE" strokeWidth="1.400" /><path d={`M0 ${n1(pat * 0.05)}V${n1(pat * 0.7)}`} strokeWidth="1.400" /></g>
          </g>}
        </g>
        <Worktop kitchen={kitchen} t={t}>
          <Place kitchen={kitchen} at="b" pop={arrive(12)}>
            <HangingRail t={t} />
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
            <g transform={body}><ToasterBack id={id} glow={glow} /></g>
            {stays(false)}{stays(true)}
            <g transform={body}><ToasterFront id={id} t={t} lever={lever} glow={glow} /></g>
            {glow > 0.02 && <Steam t={t} x={0} y={-110} high={46} threads={3} wide={24} seed="tsm" opacity={soft(t, LEVER_DOWN + 30, POP) * (1 - soft(t, POP, POP + 30))} />}
          </Place>
          {range(TOASTS).map((i) => (
            <React.Fragment key={i}>
              <Place kitchen={kitchen} at="a">{toasts[i].isHome && pieceOf(toasts[i])}</Place>
              <Place kitchen={kitchen} at="b" pop={arrive(12)}><RackWire i={i + 1} /></Place>
            </React.Fragment>
          ))}
          <Place kitchen={kitchen} at="b" pop={arrive(20)}><g transform="translate(62 5) scale(.8)"><CoffeeCup t={t} /></g></Place>
          <Place kitchen={kitchen} at="a">
            {toasts.filter(({ isFlying }) => isFlying).reverse().map(pieceOf)}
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
  const crumbs = age > 0 && age < 74 ? range(18).map((i) => { const [x, y0] = [mix(4, 196, pick(i, "ofx")), mix(20, 120, pick(i, "ofy"))]; const y = y0 - 0.9 * age + 0.075 * age * age; const r = mix(1, 2.600, pick(i, "ofr")) * soft(age, 0, 10) * (1 - soft(y, 176, 202)); return r > 0.15 ? ellipse(x + (x - 100) * 0.005 * age, y, r) : ""; }).join("") : "";
  return (
    <>
      <MoveObject id={id} size={size} y={-jump} turn={settle(age - 16, 2.400, 60)} />
      <OnObject size={size} opacity={seen}>{crumbs && <path d={crumbs} fill="#B8702C" stroke={INK} strokeWidth="0.800" />}</OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ FlourCloud */
/** A cloud in the flat style: all puffs together in four layers, outline, shade, body and light, so they become one shape. */
const Cloud: React.FC<{ puffs: Puff[]; opacity?: number }> = ({ puffs, opacity }) => {
  const all = (grow: number, k: number, dx: number, dy: number) => puffs.filter(({ r }) => r > 0.4).map(({ x, y, r }) => ellipse(x + r * dx, y + r * dy, r * k + grow * Math.min(1, r / 5))).join("");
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
      <g transform="translate(0 -49) scale(1 .5)" opacity={dust.toFixed(3)}><path d={MARK} fill="#FFFDF6" stroke="#E7D9C4" strokeWidth="1.500" /><path d={HEART} transform="translate(0 -3) scale(.55)" fill="#7A4120" opacity={soft(lift, 0.04, 0.2)} /></g>
      {dust > 0.05 && <path d={range(isLite ? 20 : 60).map((i) => { const side = i % 2 ? 1 : -1; return `M${n1(side * mix(48, 63, pick(i, "ldx")))} ${n1(mix(-60, -20, pick(i, "ldy")))}h.01`; }).join("")} stroke="#FFFDF6" strokeWidth="1.700" opacity={dust.toFixed(2)} />}
      <Stencil lift={lift} dust={dust} />
      {/* falling flour, then the sieve that lets it go */}
      <path d={siftAt(t, isLite ? 50 : 130, 41, 80, 1.700).map(({ x, y }) => `M${n1(x)} ${n1(-131 + y)}v2.600`).join("")} stroke="#B7AD9B" strokeWidth="2.200" /><path d={siftAt(t, isLite ? 50 : 130, 41, 80, 1.700).map(({ x, y }) => `M${n1(x)} ${n1(-131 + y)}v2.200`).join("")} stroke="#fff" strokeWidth="1.300" />
      <path d={range(5).map((i) => `L${n1(-60 + shake * 0.5 + (i % 2 ? 4 : -4))} ${-174 + i * 5}`).join("").replace("L", "M") + range(5).map((i) => `L${n1(60 + shake * 0.5 + (i % 2 ? 4 : -4))} ${-174 + i * 5}`).join("").replace("L", "M")} fill="none" stroke={INK} strokeWidth="1.800" />
      <g transform={`translate(${n1(shake)} 0)`} stroke={INK} strokeWidth="2.600">
        <path d="M-52 -152V-136Q-52 -127 0 -127T52 -136V-152Z" fill="#E2B26B" /><path d="M30 -128.500Q52 -130 52 -136V-152H38Z" fill="#B47C39" stroke="none" />
        <ellipse cx="0" cy="-152" rx="52" ry="11" fill="#F3D299" /><ellipse cx="0" cy="-151" rx="45" ry="8" fill="#FFFDF6" strokeWidth="1.800" /><path d="M-30 -152Q-8 -160 14 -154T38 -150" fill="none" stroke="#D8CDB9" strokeWidth="2" />
        <path d="M-66 -152h14v7h-14ZM52 -152h14v7h-14Z" fill="#8C5A24" strokeWidth="2" />
      </g>
      {/* cam motor on the right post pushes the sieve */}
      <path d={`M${n1(66 + shake)} -148L${n1(80 + Math.sin(cam) * 5)} ${n1(-148 - Math.cos(cam) * 5)}`} stroke={INK} strokeWidth="4.500" /><circle cx="80" cy="-148" r="10" fill={COLORS.red} stroke={INK} strokeWidth="2.400" /><circle cx={n1(80 + Math.sin(cam) * 5)} cy={n1(-148 - Math.cos(cam) * 5)} r="3" fill="#FFD23F" stroke={INK} strokeWidth="1.600" />
      <circle cx="-79.500" cy="-112" r="3.200" fill={interpolateColors(run, [0, 1], ["#33415F", "#4BD07E"])} stroke={INK} strokeWidth="1.600" />
    </>
  );
};
/** Glass hopper and a red stand mixer: flour runs down into the bowl, the hook makes dough of it. */
const MixerStation: React.FC<{ id: string; t: number }> = ({ id, t }) => {
  const { poured, turn, dough, run } = mixerAt(t);

  const level = mix(-180, -142, poured);
  const half = 24 - Math.max(0, level + 158) * 1.050; // the funnel gets narrower
  const { top, end } = streamAt(t, 59);
  const [streamTop, streamEnd] = [-125 + top, -125 + end];
  const puffs = range(9).flatMap((i) => { const from = POUR.from + 14 + i * 7; const a = t - from; if (a < 0 || a > 70) return []; const way = Math.sin((a / 70) * Math.PI * 0.5); const side = i % 2 ? 1 : -1; return [{ x: -34 + side * (12 + way * mix(14, 40, pick(i, "mpx"))), y: -66 - way * mix(12, 38, pick(i, "mpy")), r: (3 + way * 10) * inOut(a, 70, 16, 40) }]; });
  return (
    <>
      <Shadow x={0} y={2} rx={82} ry={7} />
      {/* hopper on its post */}
      <g stroke={INK} strokeWidth="2.400">
        <path d="M-88 0V-178h8V0Z" fill="#8FA0C2" /><path d="M-94 0v-6h20v6Z" fill="#5A6B91" /><path d="M-84 -168H-70M-84 -146H-66" stroke={INK} strokeWidth="6" />
        <path d="M-70 -186H-18V-158L-38 -132V-126H-50V-132L-70 -158Z" fill="#E6F0FB" />
        {poured < 0.97 && <path d={`M${n1(-44 - half)} ${n1(level)}Q-52 ${n1(level - 5 + poured * 9)} -44 ${n1(level + poured * 3)}T${n1(-44 + half)} ${n1(level)}${level < -158 ? "L-20 -158" : ""}L-40 -133H-48${level < -158 ? "L-68 -158" : ""}Z`} fill="#FFFDF6" strokeWidth="1.500" />}
        <path d="M-64 -182V-160L-52 -144" fill="none" stroke="#fff" strokeWidth="3.500" /><path d="M-74 -190H-14V-184H-74Z" fill="#FFC53D" />
        <path d={`M${n1(-54 + soft(t, POUR.from - 14, POUR.from + 2) * 12 - soft(t, POUR.to - 8, POUR.to + 8) * 12)} -129h16v5h-16Z`} fill={COLORS.red} strokeWidth="1.800" />
      </g>
      {/* mixer: column and foot */}
      <g stroke={INK} strokeWidth="2.700">
        <path d="M-62 0Q-66 -13 -50 -14H30L36 -78H78L82 -12Q83 0 74 0Z" fill={`url(#${id}red)`} /><path d="M58 -76H76L80 -12Q81 -2 74 -2H62Z" fill="#8E1420" stroke="none" />
        {/* hook and planet head */}
        <path d={`M-30 -86V${-58}`} stroke={INK} strokeWidth="9" /><path d="M-30 -86V-58" stroke="#C9D3E6" strokeWidth="4.500" />
        <ellipse cx="-30" cy="-62" rx="41" ry="9" fill="#73809F" />
        <path d={`M-66 ${n1(-62 - poured * 2)}Q-50 ${n1(-66 - poured * 7 * (1 - dough))} -30 ${n1(-63 - poured * 3)}T6 -62Q-2 -54 -30 -54T-66 -62Z`} fill="#FFFDF6" strokeWidth="1.500" opacity={soft(poured, 0.06, 0.24).toFixed(3)} />
        {dough > 0.005 && <g transform={`translate(-30 -60) scale(${mix(0.4, 1, dough).toFixed(3)})`} opacity={soft(dough, 0, 0.12).toFixed(3)}><path d={open(range(25).map((i) => { const a = (i / 24) * Math.PI * 2; const r = 1 + 0.1 * Math.sin(a * 3 + turn) + 0.05 * Math.sin(a * 5 - turn * 1.700); return [Math.cos(a) * 30 * r, Math.sin(a) * (Math.sin(a) > 0 ? 6 : 17) * r] as const; }))} fill="#F3DDAE" /><path d={`M${n1(-16 + Math.sin(turn) * 8)} -6q8 -7 18 -2M${n1(4 + Math.sin(turn) * 8)} 1q6 -3 12 0`} fill="none" stroke="#CFA96A" strokeWidth="2.200" /></g>}
        <g transform={`translate(${n1(-30 + Math.sin(turn) * 9)} -72)`}><path d="M0 -14V0Q0 7 7 7T13 1" fill="none" stroke={INK} strokeWidth="8" /><path d="M0 -14V0Q0 7 7 7T13 1" fill="none" stroke="#DCE4F1" strokeWidth="3.800" /></g>
        {/* steel bowl */}
        <path d="M-71 -62Q-70 -16 -46 -14H-14Q10 -16 11 -62Q8 -52 -30 -52T-71 -62Z" fill={`url(#${id}bowl)`} /><path d="M-62 -48Q-59 -28 -48 -20" fill="none" stroke="#fff" strokeWidth="4" /><path d="M-30 -39q14 0 34 -4" fill="none" stroke="#E0323F" strokeWidth="3" opacity="0.5" />
        <path d="M11 -52q14 -2 12 10t-17 10" fill="none" strokeWidth="6.500" /><path d="M11 -52q14 -2 12 10t-17 10" fill="none" stroke="#B9C4DA" strokeWidth="2.600" />
        {/* head */}
        <path d="M-48 -92Q-50 -114 -28 -116H56Q82 -114 82 -92T60 -74H-28Q-47 -74 -48 -92Z" fill={`url(#${id}red)`} /><path d="M-26 -76H60Q80 -77 80 -92Q66 -82 -44 -84Q-40 -76 -26 -76Z" fill="#8E1420" stroke="none" /><path d="M-38 -104Q-34 -111 -22 -111H30" fill="none" stroke="#FF9C94" strokeWidth="4" />
        <path d="M-49 -99h-7v14h7" fill="#C9D3E6" /><path d="M10 -101H48" stroke="#fff" strokeWidth="3" /><circle cx="64" cy="-94" r="6" fill="#F3F6FB" strokeWidth="2" /><path d={`M64 -94L${n1(64 + Math.sin(run * 2.200) * 4.500)} ${n1(-94 - Math.cos(run * 2.200) * 4.500)}`} strokeWidth="2" />
        <circle cx="66" cy="-42" r="5" fill={interpolateColors(run, [0, 1], ["#F2B632", "#4BD07E"])} strokeWidth="2" />
      </g>
      {streamEnd - streamTop > 0.5 && <g><path d={`M-49 ${n1(streamTop)}H-39L${n1(mix(-39, -37 + Math.sin(t * 0.3) * 0.8, end / 59))} ${n1(streamEnd)}H${n1(mix(-49, -52, end / 59))}Z`} fill="#FFFDF6" stroke={INK} strokeWidth="1.700" /><path d={range(3).map((i) => { const y = -125 + ((t * 2.4 + i * 17) % 51); const [a, b] = [Math.max(y, streamTop + 2), Math.min(y + 8, streamEnd - 2)]; return b > a ? `M${-46 + i * 2.600} ${n1(a)}V${n1(b)}` : ""; }).join("")} stroke="#D8CDB9" strokeWidth="1.400" /></g>}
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
  const wave = 40 + 64 * EASE.out(ramp(age, 0, 60)); // the flour gets to the rim a little later than to the middle
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}red`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#F0474A" /><stop offset="1" stopColor="#C31D2B" /></linearGradient>
        <linearGradient id={`${id}bowl`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#8896B4" /><stop offset="0.25" stopColor="#F1F5FB" /><stop offset="0.6" stopColor="#A9B6CF" /><stop offset="1" stopColor="#66759A" /></linearGradient>
        <radialGradient id={`${id}slate`} cx="0.38" cy="0.3" r="0.8"><stop offset="0" stopColor="#4A5878" /><stop offset="1" stopColor="#222B42" /></radialGradient>
        <clipPath id={`${id}wave`}><circle cx={SLATE.x} cy={SLATE.y} r={n1(wave)} /></clipPath>
      </defs>
      <g transform={kitchen.place}>
        <g transform={`translate(100 200) scale(${(fit * EASE.outBack(ramp(t, 0, 26))).toFixed(4)}) translate(-100 -200)`}>
          <circle cx={SLATE.x + 3} cy={SLATE.y + 3} r={SLATE.r} fill="#141A2B" stroke={INK} strokeWidth="2.600" /><circle cx={SLATE.x} cy={SLATE.y} r={SLATE.r} fill={`url(#${id}slate)`} stroke={INK} strokeWidth="2.600" />
          <path d={range(9).map((i) => { const a = pick(i, "sla") * 6.300; const r = mix(20, 82, pick(i, "slr")); return `M${n1(SLATE.x + Math.cos(a) * r)} ${n1(SLATE.y + Math.sin(a) * r)}l${n1(mix(8, 24, pick(i, "sll")))} ${n1(mix(-5, 3, pick(i, "slb")))}`; }).join("")} stroke="#5F6F93" strokeWidth="1.200" /><path d="M18 40A100 100 0 0 1 70 4" fill="none" stroke="#8FA0C6" strokeWidth="3" opacity="0.8" />
          {print > 0 && <g clipPath={`url(#${id}wave)`}><path d={FLOUR_RAYS} fill="#fff" opacity={(print * 0.9).toFixed(3)} /><path d={GRAINS[0]} stroke="#fff" strokeWidth="1.500" opacity={print.toFixed(3)} /><path d={GRAINS[1]} stroke="#E6DFD2" strokeWidth="2.600" opacity={print.toFixed(3)} /></g>}
        </g>
        <Worktop kitchen={kitchen} t={t}>
          <Place kitchen={kitchen} at="a" pop={EASE.outBack(ramp(t, 6, 32))}><MixerStation id={id} t={t} /></Place>
          <Place kitchen={kitchen} at="b" pop={EASE.outBack(ramp(t, 12, 38))}><LoafStation t={t} isLite={isLite} /></Place>
        </Worktop>
        {/* heap of flour at the foot, pressed flat by the landing */}
        <g transform={`translate(100 ${200}) scale(${EASE.out(ramp(t, 2, 28)).toFixed(3)} 1)`}><path d={`M-92 0Q-70 ${n1(mix(-15, -7, soft(age, -8, 14)))} -38 ${n1(mix(-13, -4, soft(age, -8, 14)))}T38 ${n1(mix(-13, -4, soft(age, -8, 14)))}T92 0Q50 7 0 7T-92 0Z`} fill="#FFFDF6" stroke={INK} strokeWidth="2" /><path d="M-70 1Q-30 5.500 30 4T76 0" fill="none" stroke="#D8CDB9" strokeWidth="2.600" /></g>
        <Cloud puffs={[...up(rising, 100, 192), ...up(along, 100, 200, kitchen.words.top - 2)]} />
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
  const fine = age > 6 ? range(34).flatMap((i) => { const a = age - 6 - pick(i, "ffd") * 50; if (a < 0) return []; const y = mix(-10, 60, pick(i, "ffy")) + a * mix(0.6, 1, pick(i, "ffv")); const r = 1.15 * soft(a, 0, 24) * (1 - soft(y, 170, 200)); return r > 0.05 ? [{ x: mix(-6, 206, pick(i, "ffx")) + Math.sin(a * 0.05 + i) * 5, y, r }] : []; }) : [];
  return (
    <>
      <MoveObject id={id} size={size} y={-flourHopAt(t, Math.min(HOP_HIGH, room * 0.45))} turn={settle(age, 1.600, 60)} />
      <OnObject size={size} opacity={seen}>
        {/* the front lip of the heap */}
        <g transform={`translate(100 200) scale(${EASE.out(ramp(t, 2, 28)).toFixed(3)} 1)`}><path d={`M-84 2Q-60 ${n1(mix(-7, -12, soft(age, -8, 16)))} -30 -1T30 -1T84 2Q40 8 0 8T-84 2Z`} fill="#FFFDF6" stroke={INK} strokeWidth="2" /><path d="M-56 4Q-20 7 46 3" fill="none" stroke="#D8CDB9" strokeWidth="2.200" /></g>
        <Cloud puffs={up(front, 100, 200, 210)} />
        {fine.length > 0 && <><path d={fine.map(({ x, y, r }) => ellipse(x, y, r * 1.6)).join("")} fill="#7F88A3" /><path d={fine.map(({ x, y, r }) => ellipse(x, y, r)).join("")} fill="#fff" /></>}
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
  const jy = -132 + near * 2;
  const front = Math.max(0, age) ** 2 * 0.3; // the first milk falls down to the coffee
  const ring = (age * 0.016) % 0.5;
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
        {isPouring && age > 12 && [0, 0.5].map((o) => { const k = (ring + o) % 1; return <path key={o} d={ellipse(px, py, 5 + k * 30, (5 + k * 30) * TILT)} fill="none" stroke="#fff" strokeWidth="1.600" opacity={(0.6 * hump(k, 1) * soft(age, 12, 30) * Math.min(1, flow * 2)).toFixed(3)} />; })}
      </g>
      <path d="M-70 -92Q-52 -106 -26 -109.500" fill="none" stroke="#fff" strokeWidth="2.400" />
      {/* the stream: a thread that gets thinner as it falls faster */}
      {isPouring && (() => { const end = Math.min(py, jy + front); const w = 3.600 * flow ** 0.6; return <path d={`M${n1(jx - w)} ${n1(jy + 1)}Q${n1(jx - w * 0.5)} ${n1(mix(jy, end, 0.4))} ${n1(px - w * 0.55)} ${n1(end)}A${n1(w * 0.55)} ${n1(w * 0.5)} 0 0 0 ${n1(px + w * 0.55)} ${n1(end)}Q${n1(jx + w * 0.6)} ${n1(mix(jy, end, 0.4))} ${n1(jx + w)} ${n1(jy + 1)}Z`} fill="#FFFDF4" stroke={INK} strokeWidth="1.500" />; })()}
      {/* slider: rod down to a pin through the jug's rim */}
      <g stroke={INK}><path d={`M${n1(jx + 16)} -184L${n1(jx + 16)} ${n1(jy - 12)}`} strokeWidth="6" /><path d={`M${n1(jx + 16)} -184L${n1(jx + 16)} ${n1(jy - 12)}`} stroke="#C9D3E6" strokeWidth="2.600" /><path d={`M${n1(jx + 2)} -195h28v18h-28Z`} fill="#FFC53D" strokeWidth="2.200" /><path d={ellipse(jx + 8, -177, 2.800) + ellipse(jx + 24, -177, 2.800)} fill="#33415F" strokeWidth="1.400" /></g>
      <g transform={`translate(${n1(jx)} ${n1(jy)})`}><Jug id={id} lean={lean} /></g>
      <circle cx={n1(jx + 16)} cy={n1(jy - 11)} r="4.500" fill="#FFC53D" stroke={INK} strokeWidth="2" />
      <Steam t={t} x={SURFACE.x - 26} y={-96} high={44} threads={2} wide={22} seed={`milk${art}`} opacity={soft(age, POUR_LONG + PULL_LONG + 14, POUR_LONG + PULL_LONG + 50)} />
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
  const out = soft(t, WHISK_ON - 28, WHISK_ON) * (1 - soft(t, WHISK_ON + 88, WHISK_ON + 124));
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
        <g transform={`translate(100 200) scale(${(fit * EASE.outBack(ramp(t, 0, 26))).toFixed(4)}) translate(-100 -200)`}>
          {/* cup from above: handle, china, wall, coffee */}
          <path d="M190 60Q236 38 240 66T202 104" fill="none" stroke={INK} strokeWidth="19" /><path d="M190 60Q236 38 240 66T202 104" fill="none" stroke="#F7FAFF" strokeWidth="13.500" /><path d="M200 63Q232 50 234 68" fill="none" stroke="#B9C6DC" strokeWidth="3" />
          <circle cx={x + 2} cy={y + 3} r={r + 9} fill="#9FB0CF" stroke={INK} strokeWidth="2.800" /><circle cx={x} cy={y} r={r + 8} fill="#F7FAFF" stroke={INK} strokeWidth="2.600" />
          <path d={`M${x - 101} ${y - 14}A102 102 0 0 1 ${x - 40} ${y - 94}`} fill="none" stroke="#D5DFEF" strokeWidth="4" />
          <circle cx={x} cy={y} r={r} fill={interpolateColors(mixed, [0, 1], ["#4E2510", "#8A4E25"])} stroke={INK} strokeWidth="2" />
          <g clipPath={`url(#${id}big)`}>
            <path d={bands} fill="none" stroke={interpolateColors(mixed, [0, 1], ["#A2622F", "#BE8450"])} strokeWidth={n1(mix(5, 2.400, ramp(turned, 0, 500)))} />
            <path d={bands} fill={interpolateColors(mixed, [0, 1], ["#FFF6E3", "#FCE6C2"])} />
            {drops.map((i) => { const a = t - DROPS[i].at; if (a < 0 || a > 56) return null; const [dx, dy] = [x + Math.cos(DROPS[i].angle) * DROPS[i].r * r, y + Math.sin(DROPS[i].angle) * DROPS[i].r * r]; return <path key={i} d={[0, 14].filter((o) => a > o).map((o) => ellipse(dx, dy, 3 + EASE.out((a - o) / 56) * 52)).join("")} fill="none" stroke="#E9B27A" strokeWidth={n1(2.600 * (1 - a / 60))} opacity={inOut(a, 56, 8, 40).toFixed(3)} />; })}
            <circle cx={x} cy={y} r={r} fill={`url(#${id}deep)`} />
            <path d={`M${x - 88} ${y - 26}A92 92 0 0 1 ${x - 46} ${y - 78}`} fill="none" stroke="#fff" strokeWidth="5" opacity="0.5" /><path d={`M${x + 90} ${y + 22}A92 92 0 0 1 ${x + 72} ${y + 56}`} fill="none" stroke="#fff" strokeWidth="3.500" opacity="0.35" />
            <path d={BUBBLES.map((b) => { const a = b.a + whiskAt(t) * 0.12; return ellipse(x + Math.cos(a) * b.r * r, y + Math.sin(a) * b.r * r, b.size * r + 0.5); }).join("")} fill="#F6DDB8" stroke="#7A431D" strokeWidth="0.900" opacity={ramp(t, 60, 110)} />
            {/* two whisks on one hub under the object */}
            {out > 0.01 && [0, 180].map((side) => <g key={side} transform={`translate(${x} ${y}) rotate(${n1(turned + side + 30)}) scale(${out.toFixed(3)})`} fill="none"><path d={WHISK} stroke={INK} strokeWidth="5.500" /><path d={WHISK} stroke="#DCE4F1" strokeWidth="2.300" /></g>)}
          </g>
        </g>
        {/* falling drops, seen from above: they come from near the eye and get smaller */}
        {drops.map((i) => { const a = t - DROPS[i].at + 18; if (a < 0 || a > 24) return null; const k = 1 - Math.min(1, a / 18) ** 2; const [dx, dy] = [x + Math.cos(DROPS[i].angle) * DROPS[i].r * r, y + Math.sin(DROPS[i].angle) * DROPS[i].r * r]; return <circle key={i} cx={n1(dx)} cy={n1(dy - k * 24)} r={n1(6 + k * 8)} fill="#FFFDF4" stroke={INK} strokeWidth="2.200" opacity={(soft(a, 0, 9) * (1 - soft(a, 16, 24))).toFixed(3)} />; })}
        <Worktop kitchen={kitchen} t={t}>
          <Place kitchen={kitchen} at="a" pop={EASE.outBack(ramp(t, 6, 32))}><ArtCup id={id} t={t} art="leaf" /></Place>
          <Place kitchen={kitchen} at="b" pop={EASE.outBack(ramp(t, 12, 38))}><ArtCup id={id} t={t} art="heart" /></Place>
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
  const run = soft(t, WHISK_ON, WHISK_ON + 40) * Math.exp(-Math.max(0, t - WHISK_ON - 68) / 40);
  return <MoveObject id={id} size={size} y={-1.800 * run * (1 + Math.sin(t * 0.13))} turn={2 * run * Math.sin(t * 0.1)} />;
};

/* ------------------------------------------------------------------ SaltShake */
/** Many salt crystals as four paths: cubes seen on a corner, light from above on the left. */
const Crystals: React.FC<{ list: Grain[] }> = ({ list }) => {
  const [outline, top, side, dark] = ["", "", "", ""].map(() => [] as string[]);
  for (const { x, y, size, turn } of list) {
    const at = range(6).map((i) => { const a = ((turn + i * 60 - 90) * Math.PI) / 180; return `${n1(x + Math.cos(a) * size)} ${n1(y + Math.sin(a) * size)}`; });
    const middle = `${n1(x)} ${n1(y)}`;
    outline.push(`M${at.join("L")}Z`); top.push(`M${at[5]}L${at[0]}L${at[1]}L${middle}Z`); side.push(`M${at[5]}L${middle}L${at[3]}L${at[4]}Z`); dark.push(`M${middle}L${at[1]}L${at[2]}L${at[3]}Z`);
  }
  if (!list.length) return null;
  return <><path d={outline.join("")} fill={INK} stroke={INK} strokeWidth="2.200" /><g stroke="none"><path d={top.join("")} fill="#FFFFFF" /><path d={side.join("")} fill="#D3E4FA" /><path d={dark.join("")} fill="#8FB1E0" /></g></>;
};
/** Broken peppercorns: small angular bits in three browns. */
const Pepper: React.FC<{ list: (Grain & { i: number })[] }> = ({ list }) => (
  <>{["#2B2320", "#5A4637", "#8C7358"].map((fill, tone) => <path key={fill} d={list.filter(({ i }) => i % 3 === tone).map(({ i, x, y, size, turn }) => `M${range(5).map((n) => { const a = ((turn + n * 72) * Math.PI) / 180; const r = size * mix(0.55, 1, pick(i * 5 + n, "ppr")); return `${n1(x + Math.cos(a) * r)} ${n1(y + Math.sin(a) * r)}`; }).join("L")}Z`).join("")} fill={fill} stroke={INK} strokeWidth="0.900" />)}</>
);
/** A shaker upside down, middle of its holes at 0 0, 78 high upwards. `level` = how full. */
const Shaker: React.FC<{ id: string; spice: Spice; level: number; tilt: number }> = ({ id, spice, level, tilt }) => {
  const isSalt = spice === "salt";
  const h = mix(-22, -64, level);
  const lean = Math.tan((tilt * Math.PI) / 180) * 14; // what is inside stays level
  return (
    <g stroke={INK} strokeWidth="2.600">
      <path d="M-16 -18L-20 -66Q-20 -74 -12 -74H12Q20 -74 20 -66L16 -18Z" fill="#EAF3FD" />
      <path d={`M-15 -18L${n1(-16 + (h + 22) * 0.08)} ${n1(h - lean * 0.5)}L${n1(16 - (h + 22) * 0.08)} ${n1(h + lean * 0.5)}L15 -18Z`} fill={isSalt ? "#FFFFFF" : "#5A4637"} strokeWidth="1.500" />
      {isSalt ? <path d="M-9 -26l5 2M3 -34l5 -3M-6 -42l4 -3M6 -25l4 1" stroke="#D9C79A" strokeWidth="2.600" /> : <path d={range(16).map((i) => `M${n1(mix(-12, 12, pick(i, "shp")))} ${n1(mix(-22, h + 5, pick(i, "shq")))}h.01`).join("")} stroke="#B69A78" strokeWidth="2.400" />}
      <path d="M-15 -64V-34" stroke="#fff" strokeWidth="4" /><path d="M14 -66L12 -30" stroke="#A9BEDD" strokeWidth="3" />
      <circle cx="0" cy="-49" r="8.500" fill={isSalt ? COLORS.blue : COLORS.red} strokeWidth="2" /><text x="0" y="-44.500" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="13" fill="#fff" stroke="none" transform="rotate(180 0 -49)">{isSalt ? "S" : "P"}</text>
      <path d="M-20 -22H20V-13Q19 2 0 3T-20 -13Z" fill={`url(#${id}cap)`} /><path d="M-20 -17H20" strokeWidth="1.600" /><path d="M-9 -3h.01M-3 -1h.01M3 -1h.01M9 -3h.01M-6 -7h.01M0 -6h.01M6 -7h.01" strokeWidth="3" />
    </g>
  );
};
/** Hot plate with a glass pot: potatoes, carrots and a bay leaf in boiling water. Middle of the foot at 0 0. */
const POT = { x: -4, half: 66, floor: -31, water: -100, rim: -121 };
const Pot: React.FC<{ id: string; t: number; pinch: ReturnType<typeof pinchAt>[]; isLite: boolean }> = ({ id, t, pinch, isLite }) => {
  const boil = boilAt(t);
  const { x, half, floor, water, rim } = POT;
  const deep = floor - water;
  const bubbles = bubblesAt(t, isLite ? 30 : 70);
  const wave = (q: number) => water + Math.sin(q * 9 + t * 0.19) * 2.600 * boil + Math.sin(q * 17 - t * 0.27) * 1.900 * boil - boil * 2;
  const surface = range(25).map((i) => [x - half + 3 + ((half * 2 - 6) * i) / 24, wave(i / 24)] as const);
  // the water rises in the middle and sinks at the wall; what floats in it goes round with it
  const float = (i: number) => { const a = i * 1.9 + t * 0.018 + softStart(t - SPLASH, 40) * 0.016; const side = i % 2 ? 1 : -1; return { x: x + side * (33 + Math.cos(a) * 17), y: water + deep * 0.55 + Math.sin(a) * deep * 0.24, turn: side * a * 24 + Math.sin(t * 0.13 + i) * 7 * boil }; };
  const things = [
    <><ellipse rx="19" ry="15" fill="#F2CF72" /><path d="M-8 13Q14 14 18 -2Q14 9 -8 13Z" fill="#C9963A" stroke="none" /><path d="M-9 -7q5 -4 11 -4" stroke="#FFF0B8" strokeWidth="3" fill="none" /><path d="M-4 2h.01M7 -3h.01M2 8h.01" strokeWidth="2.600" stroke="#A87A2C" /></>,
    <><path d="M-20 -5Q-22 -9 -17 -9L19 -3Q22 0 19 3L-17 9Q-22 9 -20 5Z" fill="#F4822B" /><path d="M-16 7L18 2Q8 1 -18 3Z" fill="#C4560F" stroke="none" /><path d="M-11 -8v5M-2 -6v4M7 -4v3" strokeWidth="1.500" stroke="#B84E0C" /></>,
    <><ellipse rx="16" ry="13" fill="#EDC463" /><path d="M-6 11Q12 12 15 -1Q11 8 -6 11Z" fill="#C08D34" stroke="none" /><path d="M-7 -6q4 -3 9 -3" stroke="#FFF0B8" strokeWidth="2.600" fill="none" /></>,
    <><ellipse rx="11" ry="10.500" fill="#F4822B" /><ellipse rx="6" ry="5.500" fill="#FFB067" strokeWidth="1.300" /><path d="M-3 0h6M0 -3v6" strokeWidth="1.200" stroke="#C4560F" /></>,
    <><path d="M-17 0Q-4 -10 17 0Q-4 10 -17 0Z" fill="#4E9A4B" strokeWidth="2" /><path d="M-15 0H15M-6 0l5 -4M2 0l4 -3M-6 0l5 4M2 0l4 3" strokeWidth="1.200" /></>,
  ];
  const drops = t > SPLASH - 4 && t < SPLASH + 90 ? range(16).flatMap((i) => { const a = t - SPLASH + 4 - pick(i, "spd") * 12; if (a < 0) return []; const y = water - mix(1.300, 3.200, pick(i, "spu")) * a + 0.05 * a * a; const r = mix(1.300, 2.600, pick(i, "spr")) * soft(a, 0, 8); return y < water + 3 ? [ellipse(x + mix(-40, 40, pick(i, "spx")) + mix(-0.700, 0.700, pick(i, "spv")) * a, y, r * (1 - soft(y, water - 4, water + 3)))] : []; }).join("") : "";
  const wet = pinch.filter((q): q is NonNullable<typeof q> => q?.where === "water");
  return (
    <>
      <Shadow x={0} y={3} rx={86} ry={7} />
      {/* hot plate */}
      <g stroke={INK} strokeWidth="2.600">
        <path d="M-78 -18H70L78 -2Q78 2 74 2H-82Q-86 2 -86 -2Z" fill="#3C4A6C" /><path d="M-78 -18H70L73 -12H-81Z" fill="#6C7DA6" strokeWidth="1.600" />
        <path d="M-60 -25H52V-18H-60Z" fill={interpolateColors(ramp(t, 4, 50), [0, 1], ["#59627A", "#FF6A3D"])} /><path d="M-54 -22.500H46" stroke="#FFC27A" strokeWidth="1.800" opacity={ramp(t, 20, 60)} />
        <circle cx="54" cy="-5" r="6" fill="#DCE4F1" strokeWidth="2" /><path d="M54 -5L58 -8.500" strokeWidth="2.200" /><path d="M-74 -5h26" stroke="#8FA0C2" strokeWidth="2.200" /><circle cx="36" cy="-5" r="2.600" fill="#FF5136" strokeWidth="1.300" />
      </g>
      {/* pot, back of the rim */}
      <path d={`M${x - half - 6} ${rim}H${x + half + 6}V${rim + 5}H${x + half}V${floor - 8}Q${x + half} ${floor + 5} ${x + half - 14} ${floor + 5}H${x - half + 14}Q${x - half} ${floor + 5} ${x - half} ${floor - 8}V${rim + 5}H${x - half - 6}Z`} fill="#EDF5FE" stroke={INK} strokeWidth="2.800" />
      <path d={`M${x - half} ${rim + 24}h-13v16h13M${x + half} ${rim + 24}h13v16h-13`} fill="none" stroke={INK} strokeWidth="7.500" /><path d={`M${x - half - 1} ${rim + 24}h-12v16h12M${x + half + 1} ${rim + 24}h12v16h-12`} fill="none" stroke={COLORS.red} strokeWidth="3" />
      <g clipPath={`url(#${id}pot)`}>
        <path d={`${open(surface)}V${floor + 4}H${x - half}Z`} fill={`url(#${id}water)`} />
        {/* threads of thick salt water sink from every crystal */}
        <path d={wet.map(({ x: wx, y, age }) => `M${n1(wx)} ${n1(water + 2)}q${n1(Math.sin(age * 0.13) * 5)} ${n1((y - water) / 2)} 0 ${n1(y - water)}`).join("")} fill="none" stroke="#fff" strokeWidth="3" opacity="0.6" />
        {things.map((thing, i) => { const at = float(i); return <g key={i} transform={`translate(${n1(at.x)} ${n1(at.y)}) rotate(${n1(at.turn)}) scale(${i === 4 ? 1 : 0.94})`} stroke={INK} strokeWidth="2.300">{thing}</g>; })}
        <Crystals list={wet} />
        <path d={bubbles.map((b) => ellipse(x + b.x * (half - 7), floor + 1 - b.way * (deep - 2), b.r)).join("")} fill="#F5FBFF" fillOpacity="0.85" stroke="#2C6BB8" strokeWidth="1.300" />
        <path d={`${open(surface)}`} fill="none" stroke="#2C6BB8" strokeWidth="2.400" /><path d={open(surface.map(([px, py]) => [px, py + 3.500] as const))} fill="none" stroke="#fff" strokeWidth="2" opacity="0.8" />
      </g>
      {/* domes of bubbles that burst on top */}
      <path d={range(16).map((i) => { const a = (t * 0.038 + i * 0.37) % 1; const r = mix(1.500, 5.500, a) * (0.6 + 0.4 * pick(i, "dmr")) * inOut(a, 1, 0.25, 0.22) * soft(3 + boil * 13 - i, 0, 1); const px = x + mix(-half + 10, half - 10, pick(i + Math.floor(t * 0.038 + i * 0.37) * 31, "dmx")); return r > 0.1 ? `M${n1(px - r)} ${n1(water)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(r * 2)} 0Z` : ""; }).join("")} fill="#F5FBFF" stroke="#2C6BB8" strokeWidth="1.400" />
      {drops && <path d={drops} fill="#7DB8F2" stroke={INK} strokeWidth="1.300" />}
      <path d={`M${x - half + 9} ${rim + 14}V${floor - 16}`} stroke="#fff" strokeWidth="5" opacity="0.9" /><path d={`M${x + half - 8} ${rim + 30}V${floor - 24}`} stroke="#fff" strokeWidth="3" opacity="0.7" />
      <path d={`M${x - half - 6} ${rim}H${x + half + 6}V${rim + 5}H${x - half - 6}Z`} fill="#C9D3E6" stroke={INK} strokeWidth="2.200" />
      <Steam t={t} x={x} y={rim - 4} high={mix(34, 62, Math.min(1, boil * 1.400))} threads={3} wide={30} seed="pot" opacity={0.55 + boil * 0.45} />
    </>
  );
};
/** Spring scale with a hopper above; its pan is also a catapult. The dial knows only one weight. */
const PinchScale: React.FC<{ id: string; t: number; children: React.ReactNode }> = ({ id, t, children }) => {
  const [value, pan] = [needleAt(t), panAt(t)];
  const ready = soft(t, READY - 8, READY + 4) * (1 - soft(t, THROW, THROW + 18));
  const left = 1 - soft(t, FIRST, FIRST + 66) * 0.55;
  const gate = 10 * soft(t, FIRST - 14, FIRST) * (1 - soft(t, FIRST + 58, FIRST + 74));
  const mark = (q: number, from: number, to: number) => { const a = ((-150 + q * 90) * Math.PI) / 180; return `M${n1(Math.cos(a) * from)} ${n1(-24 + Math.sin(a) * from)}L${n1(Math.cos(a) * to)} ${n1(-24 + Math.sin(a) * to)}`; };
  return (
    <>
      <Shadow x={2} y={3} rx={80} ry={7} />
      <g stroke={INK} strokeWidth="2.500">
        {/* hopper on its post */}
        <path d="M74 0V-182h8V0Z" fill="#8FA0C2" /><path d="M66 3v-7h24v7Z" fill="#5A6B91" /><path d="M78 -174H44M78 -160H34" strokeWidth="6" />
        <path d="M-12 -190H40V-172L20 -152H8L-12 -172Z" fill="#EAF3FD" /><path d={`M-9 ${n1(mix(-160, -184, left))}Q12 ${n1(mix(-164, -190, left))} 37 ${n1(mix(-160, -184, left))}${left > 0.45 ? "L37 -173" : ""}L19 -154H9${left > 0.45 ? "L-9 -173" : ""}Z`} fill="#fff" strokeWidth="1.500" />
        <path d="M-6 -186V-174L4 -163" fill="none" stroke="#B9D2F0" strokeWidth="2.600" /><path d="M-16 -194H44V-188H-16Z" fill="#FFC53D" />
        <path d={`M${n1(4 - gate)} -154h20v5h-20Z`} fill={COLORS.red} strokeWidth="2" />
        {/* body */}
        <path d="M-10 -72H14V-60H-10Z" fill="#8FA0C2" /><path d="M-52 -64H56Q64 -64 65 -56L71 -6Q71 0 64 0H-60Q-67 0 -67 -6L-61 -56Q-60 -64 -52 -64Z" fill={`url(#${id}scale)`} /><path d="M48 -62Q58 -62 59 -54L65 -8Q65 -2 58 -2H50Q56 -30 48 -62Z" fill="#134A9E" stroke="none" /><path d="M-54 -52L-59 -16" stroke="#A9CCFF" strokeWidth="4" />
        <path d="M-50 0h16v5h-16ZM38 0h16v5h-16Z" fill="#2A3350" strokeWidth="2" />
        {/* dial: a sector with the one mark that counts */}
        <path d="M-46 -9Q-52 -9 -51 -15Q-46 -57 0 -58T51 -15Q52 -9 46 -9Z" fill="#FFFDF4" />
        <path d={mark(1, 30, 41)} stroke={COLORS.green} strokeWidth="6" /><path d={[0, 0.2, 0.4, 0.6, 0.8, 1.2, 1.333].map((q) => mark(q, q === 0 ? 31 : 35, 41)).join("")} strokeWidth="1.800" />
        <text x="27" y="-14" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="12" fill={interpolateColors(ready, [0, 1], [INK, COLORS.green])} stroke="none">1 PINCH</text>
        <g transform={`rotate(${n1(-60 + value * 90)} 0 -24)`}><path d="M0 -20V-60" strokeWidth="4.500" stroke={INK} transform="translate(0 2) scale(1 1)" /><path d="M0 -24V-57" stroke={COLORS.red} strokeWidth="2.200" /></g><circle cx="0" cy="-24" r="5" fill="#33415F" strokeWidth="2" />
        <circle cx="-34" cy="-16" r="4" fill={interpolateColors(ready, [0, 1], ["#7C8AA8", "#4BD07E"])} strokeWidth="1.800" />{ready > 0 && <circle cx="-34" cy="-16" r="8.500" fill="#4BD07E" stroke="none" opacity={(0.35 * ready).toFixed(3)} />}
        {/* pan, a lever with its hinge on the right */}
        <path d="M44 -64V-80" strokeWidth="6" /><path d={`M30 -66${range(5).map((i) => `L${i % 2 ? 24 : 34} ${n1(-68 - (i * (12 + pan * 0.4)) / 5)}`).join("")}`} fill="none" strokeWidth="2.200" stroke="#5A6B91" />
        <g transform={`rotate(${n1(pan)} 46 -80)`}>
          <path d="M46 -80H-10" strokeWidth="7" /><path d="M46 -80H-10" stroke="#C9D3E6" strokeWidth="3" />
          <path d="M-42 -96Q-38 -80 2 -80T46 -96Z" fill={`url(#${id}cap)`} /><path d="M-36 -91Q-28 -84 -4 -83" fill="none" stroke="#fff" strokeWidth="2.200" />
          {children}
          <path d="M-46 -96H50" strokeWidth="4.500" /><path d="M-44 -96H48" stroke="#E9EFF8" strokeWidth="1.600" />
        </g>
        <circle cx="46" cy="-80" r="4.500" fill="#FFC53D" strokeWidth="2" />
      </g>
    </>
  );
};
const HOLES = { salt: { x: -14, y: 46, tilt: -38 }, pepper: { x: 214, y: 46, tilt: 38 } } as const;
/** Grains of both shakers that lie or fly behind (or in front of) the object. */
const Grains: React.FC<{ t: number; isFront: boolean; isLite: boolean }> = ({ t, isFront, isLite }) => {
  const floorOf = (i: number) => (i % 3 !== 0 ? mix(199, 209, pick(i, "flo")) : mix(190, 196, pick(i, "flo")));
  const [salt, pepper] = (["salt", "pepper"] as const).map((spice) => grainsAt(spice, t, HOLES[spice], spice === "salt" ? 1 : -1, floorOf, isLite ? 20 : PER_SHAKER).filter((q) => q.isFront === isFront));
  return <><Pepper list={pepper} /><Crystals list={salt} /></>;
};
const SaltBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const kitchen = kitchenOf(zone, W, H);
  const { a, b, size, left, right } = kitchen;
  const away = (a - b) / size; // from the scale (B) to the pot (A)
  const pinch = range(PINCH).map((i) => pinchAt(t, i, { x: away + POT.x, y: POT.water, half: 44 }));
  const at = (where: string) => pinch.filter((q): q is NonNullable<typeof q> => q?.where === where);
  const { x, half, floor, rim } = POT;
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}cap`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#8E9CBA" /><stop offset="0.3" stopColor="#F1F5FB" /><stop offset="1" stopColor="#8896B4" /></linearGradient>
        <linearGradient id={`${id}scale`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4C8DF2" /><stop offset="1" stopColor="#1F63CE" /></linearGradient>
        <linearGradient id={`${id}water`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#CFE7FB" /><stop offset="1" stopColor="#8FC2EF" /></linearGradient>
        <clipPath id={`${id}pot`}><path d={`M${x - half + 1.5} ${rim}H${x + half - 1.5}V${floor - 8}Q${x + half - 1.5} ${floor + 3.5} ${x + half - 14} ${floor + 3.5}H${x - half + 14}Q${x - half + 1.5} ${floor + 3.5} ${x - half + 1.5} ${floor - 8}Z`} /></clipPath>
      </defs>
      <g transform={kitchen.place}>
        <Worktop kitchen={kitchen} t={t}>
          <Place kitchen={kitchen} at="a" pop={EASE.outBack(ramp(t, 6, 32))}><Pot id={id} t={t} isLite={isLite} pinch={pinch.map((q) => q && { ...q, x: q.x - away })} /></Place>
          <Place kitchen={kitchen} at="b" pop={EASE.outBack(ramp(t, 12, 38))}><PinchScale id={id} t={t}><Crystals list={pinch.filter((q): q is NonNullable<typeof q> => q?.where === "pan" || q?.where === "falls")} /></PinchScale></Place>
          <Place kitchen={kitchen} at="b"><Crystals list={at("flies")} /></Place>
        </Worktop>
        {/* the shakers come in on arms from the sides */}
        {(["salt", "pepper"] as const).map((spice) => {
          const { out, stroke } = shakeAt(spice, t);
          const { x: hx, y: hy, tilt } = HOLES[spice];
          const side = spice === "salt" ? -1 : 1;
          const slide = side * (1 - out) * (kitchen.isShort ? 96 : 40);
          const seenArm = kitchen.isShort ? 1 : out;
          const along = [Math.sin((tilt * Math.PI) / 180) * stroke * -1, Math.cos((tilt * Math.PI) / 180) * stroke];
          const [cx, cy] = [hx + slide + along[0], hy + along[1]];
          const wall = side < 0 ? left - SPARE : right + SPARE;
          return seenArm > 0.02 && (
            <g key={spice} opacity={seenArm.toFixed(2)}>
              {kitchen.isShort && <><path d={`M${n1(wall)} ${n1(cy - 58)}H${n1(cx + side * 34)}L${n1(cx + side * 21)} ${n1(cy - 34)}`} fill="none" stroke={INK} strokeWidth="8" /><path d={`M${n1(wall)} ${n1(cy - 58)}H${n1(cx + side * 34)}L${n1(cx + side * 21)} ${n1(cy - 34)}`} fill="none" stroke="#C9D3E6" strokeWidth="3.600" /></>}
              <g transform={`translate(${n1(cx)} ${n1(cy)}) rotate(${n1(tilt)})`}><Shaker id={id} spice={spice} tilt={tilt} level={spice === "salt" ? mix(0.9, 0.55, ramp(t, 26, 214)) : 0.8} /></g>
            </g>
          );
        })}
        <Grains t={t} isFront={false} isLite={isLite} />
      </g>
    </Full>
  );
};
/** Salt and pepper in front of the object; it leans back and sneezes. */
const SaltFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = cleanId(useId());
  const { t, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { turn, y, age } = sneezeAt(t);
  const puffs = range(14).flatMap((i) => { const a = age - 2 - (i % 4) * 2; const life = mix(50, 84, pick(i, "snl")); if (a <= 0 || a > life) return []; const side = i % 2 ? 1 : -1; const way = 1 - Math.exp(-softStart(a, 10) / 17); return [{ x: 100 + side * (58 + way * mix(14, 66, pick(i, "snf"))), y: 188 - way * mix(2, 30, pick(i, "snu")), r: (4 + way * mix(5, 11, pick(i, "snr"))) * inOut(a, life, 12, life * 0.5) }]; });
  return (
    <>
      <MoveObject id={id} size={size} y={-y} turn={turn} />
      <OnObject size={size} opacity={seen}><Grains t={t} isFront isLite={isLite} /><Cloud puffs={puffs} /></OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ NoodleSwirl */
const PASTA = { edge: "#7A4A12", body: "#FFD873", light: "#FFF3C2", dark: "#E0A437" };
/** Noodles as round strings: dark edge, body, a line of light. */
const Strings: React.FC<{ d: string; wide?: number }> = ({ d, wide = 4 }) => (d ? <g fill="none"><path d={d} stroke={INK} strokeWidth={n1(wide + 2.200)} /><path d={d} stroke={PASTA.dark} strokeWidth={wide} /><path d={d} stroke={PASTA.body} strokeWidth={n1(wide * 0.72)} transform={`translate(0 ${n1(-wide * 0.1)})`} /><path d={d} stroke={PASTA.light} strokeWidth={n1(wide * 0.25)} transform={`translate(0 ${n1(-wide * 0.24)})`} /></g> : null);
const NEST_FOOT = 197;
const nestPath = (parts: [number, number][][]) => parts.filter((p) => p.length > 1).map((p) => open(p.map(([x, y]) => [100 + x, NEST_FOOT + y] as const))).join("");
/** A heap of spaghetti: many loops, the lower ones darker. Middle of its foot at 0 0. */
const LOOPS = range(3).map((layer) => range(9).map((i) => {
  const p = (what: string) => pick(i + layer * 20, `lp${what}`);
  const x = mix(-46, 46, (i + p("x")) / 9) * (1 - layer * 0.24);
  const y = -5 - layer * 8 - p("y") * 5;
  return `M${n1(x - 17)} ${n1(y + 3)}c${n1(mix(2, 8, p("a")))} ${n1(-mix(9, 17, p("b")))} ${n1(mix(20, 28, p("c")))} ${n1(-mix(8, 16, p("d")))} ${n1(mix(28, 34, p("e")))} ${n1(mix(-3, 4, p("f")))}`;
}).join(""));
/** The motor with its fork: teeth seen from the side get closer and wider apart as it turns. Tip of the teeth at 0 0. */
const ForkOnMotor: React.FC<{ angle: number; wound: number; t: number }> = ({ angle, wound, t }) => {
  const teeth = [-1, -0.33, 0.33, 1].map((q) => ({ x: Math.cos(angle) * q * 10, z: Math.sin(angle) * q })).sort((p, q) => p.z - q.z);
  const w = Math.max(3.500, Math.abs(Math.cos(angle)) * 11);
  const [rx, h] = [7 + wound * 23, 16 + wound * 27];
  const body = `M0 ${n1(-h - 4)}C${n1(rx * 0.9)} ${n1(-h - 2)} ${n1(rx * 1.150)} ${n1(-h * 0.55)} ${n1(rx)} ${n1(-h * 0.36)}Q${n1(rx * 0.7)} 2 0 4Q${n1(-rx * 0.7)} 2 ${n1(-rx)} ${n1(-h * 0.36)}C${n1(-rx * 1.150)} ${n1(-h * 0.55)} ${n1(-rx * 0.9)} ${n1(-h - 2)} 0 ${n1(-h - 4)}Z`;
  const edgeAt = (y: number) => { const v = (y + h + 4) / (h + 8); return rx * 0.93 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, v ** 0.8)))); };
  const count = 8;
  const wraps = range(count).map((i) => { const v = ((i + (angle / (Math.PI * 2)) * 1) % count) / count; const y = -h - 2 + v * (h + 4); const e = edgeAt(y) * soft(v, 0, 0.12) * (1 - soft(v, 0.88, 1)); return e < 0.4 ? "" : `M${n1(-e)} ${n1(y - 2)}Q0 ${n1(y + 6)} ${n1(e)} ${n1(y + 3 - 2)}`; }).join("");
  const loose = [0, 2.600].map((o) => { const c = Math.cos(angle * 0.98 + o); const s = Math.sin(angle * 0.98 + o); return { front: soft(s, 0, 0.35), d: `M${n1(c * rx)} ${n1(-h * 0.4)}q${n1(c * 9)} ${n1(5 + s * 3)} ${n1(c * 10 - 2)} ${n1(17 + Math.sin(t * 0.12 + o) * 3)}` }; });
  return (
    <g>
      <g stroke={INK}>
        <path d={teeth.map(({ x }) => `M${n1(x)} -2V-34`).join("")} strokeWidth="5" /><path d={teeth.map(({ x }) => `M${n1(x)} -2V-34`).join("")} stroke="#DCE4F1" strokeWidth="2.200" />
        <path d={`M${n1(-w - 1)} -34Q${n1(-w)} -50 -3 -56V-96H3V-56Q${n1(w)} -50 ${n1(w + 1)} -34Z`} fill="#C9D3E6" strokeWidth="2.200" /><path d={`M${n1(-w * 0.5)} -38Q${n1(-w * 0.4)} -48 -1 -54V-92`} fill="none" stroke="#fff" strokeWidth="1.800" />
      </g>
      {wound > 0.002 && <g transform={`scale(${n1(soft(wound, 0, 0.3))})`}>
        <Strings wide={3.400} d={loose.map((q) => q.d).join("")} />
        <path d={body} fill={PASTA.dark} stroke={INK} strokeWidth="2.400" /><path d={body} fill={PASTA.body} transform="translate(-1.500 -1) scale(.9 .93)" />
        <path d={wraps} fill="none" stroke={PASTA.edge} strokeWidth="1.700" /><path d={wraps} fill="none" stroke={PASTA.light} strokeWidth="1.600" transform="translate(0 -2.300)" />
        {/* two loose ends swing round with it */}
        {loose.map((q, i) => q.front > 0 && <g key={i} opacity={q.front.toFixed(3)}><Strings wide={3.400} d={q.d} /></g>)}
      </g>}
    </g>
  );
};
const SpaghettiPlate: React.FC<{ t: number }> = ({ t }) => {
  const { angle, wound, y, lift, stirs, sway } = forkAt(t);
  const heap = 1 - wound * 0.42;
  const stir = Math.sin(angle) * 1.800 * stirs;
  const forkY = -96 + y; // tip of the teeth
  const pulled = stirs > 0 ? range(6).map((i) => { const a = angle * 0.9 + (i * Math.PI) / 3; const far = 34 + 9 * Math.sin(i * 2.1); return { front: soft(Math.sin(a), 0, 0.4), d: `M${n1(Math.cos(a) * far)} ${n1(-15 + Math.sin(a) * 7)}Q${n1(Math.cos(a + 0.7) * far * 0.6)} ${n1(-27 + Math.sin(a) * 4)} ${n1(Math.cos(a + 1.2) * (8 + wound * 14))} ${n1(-31 - (i % 3) * 5)}` }; }) : [];
  const hanging = lift > 0 ? range(4).map((i) => { const x = -13 + i * 8.500; const long = (12 + ((i * 7) % 11)) * soft(lift, 0, 0.5); return `M${x} ${n1(forkY + 1)}q${n1(sway * 1.500 + 2)} ${n1(long * 0.6)} ${n1(sway * 2.500)} ${n1(long)}`; }).join("") : "";
  return (
    <>
      <Shadow x={0} y={3} rx={86} ry={7} />
      <g stroke={INK} strokeWidth="2.200"><path d="M76 2V-186h8V2Z" fill="#8FA0C2" /><path d="M68 4v-7h24v7Z" fill="#5A6B91" /><path d="M-30 -190H90v9H-30Z" fill="#C9D3E6" /><path d="M-26 -187.500H86" stroke="#fff" strokeWidth="1.500" /></g>
      {/* deep plate */}
      <g stroke={INK} strokeWidth="2.600">
        <path d="M-36 -4H36L32 3H-32Z" fill="#B9C6DC" /><path d="M-80 -21Q-62 -2 -30 0H30Q62 -2 80 -21Z" fill="#DFE8F6" /><path d="M78 -20Q58 -4 24 -1.500H40Q66 -4 78 -20Z" fill="#A9B8D4" stroke="none" />
        <ellipse cx="0" cy="-21" rx="80" ry="12" fill="#F7FAFF" /><ellipse cx="0" cy="-20" rx="73" ry="9.500" fill="none" stroke={COLORS.blue} strokeWidth="2" /><ellipse cx="0" cy="-19" rx="60" ry="7" fill="#C9D5EA" strokeWidth="1.500" />
      </g>
      {/* heap, tomato sauce under the last loops, basil */}
      <g transform={`translate(${n1(stir)} -17) scale(${mix(1, 0.93, wound).toFixed(3)} ${heap.toFixed(3)})`}>
        <path d="M-60 2C-54 -20 -30 -34 0 -35S54 -20 60 2Q30 10 0 10T-60 2Z" fill={PASTA.dark} stroke={INK} strokeWidth="2.400" />
        <Strings d={LOOPS[0]} wide={3.800} /><Strings d={LOOPS[1]} wide={3.800} />
        <path d="M-34 -18Q-26 -33 0 -34T35 -17Q38 -8 28 -9T14 -7T-2 -8T-18 -6T-30 -9Q-38 -10 -34 -18Z" fill="#D8351F" stroke={INK} strokeWidth="2" /><path d="M-26 -20Q-18 -29 -2 -30" fill="none" stroke="#FF9478" strokeWidth="3" /><path d="M-14 -16h7v6h-7ZM10 -20h8v6h-8ZM22 -13h6v5h-6Z" fill="#F4623C" stroke="#8C1B10" strokeWidth="1.300" />
        <g transform={`translate(0 ${n1(wound * 6)})`}><Strings d={LOOPS[2]} wide={3.800} /></g>
      </g>
      <g transform="translate(47 -24) rotate(14)" stroke={INK} strokeWidth="1.800"><path d="M0 0Q4 -14 19 -12Q18 2 0 0Z" fill="#3F9A48" /><path d="M0 0Q-13 -8 -8 -18Q4 -13 0 0Z" fill="#58B45D" /><path d="M2 -1.500L14 -9M-1 -3L-6 -13" strokeWidth="1" /></g>
      <g opacity={stirs.toFixed(3)}><Strings d={pulled.map((q) => q.d).join("")} wide={3.200} /></g>
      {forkY > -88 && <g transform={`translate(${n1(sway)} 0)`}><path d={`M0 -183V${n1(forkY - 92)}`} stroke={INK} strokeWidth="6" /><path d={`M0 -183V${n1(forkY - 92)}`} stroke="#8FA0C2" strokeWidth="2.600" /></g>}
      {hanging && <Strings d={hanging} wide={3.400} />}
      <g transform={`translate(${n1(sway)} ${n1(forkY)})`}><ForkOnMotor angle={angle} wound={wound} t={t} /></g>
      <g opacity={stirs.toFixed(3)}>{pulled.map((q, i) => q.front > 0 && <g key={i} opacity={q.front.toFixed(3)}><Strings d={q.d} wide={3.200} /></g>)}</g>
      {/* motor on its slider, drawn last: the rod goes into it */}
      <g stroke={INK} strokeWidth="2.200" transform="translate(0 -186)"><path d="M-17 -6H17V11H-17Z" fill="#FFC53D" /><path d="M-9 11H9L6 17H-6Z" fill="#5A6B91" /><circle cx="-8" cy="2" r="2.800" fill={interpolateColors(stirs, [0, 1], ["#33415F", "#4BD07E"])} strokeWidth="1.400" /><path d={`M8 2L${n1(8 + Math.cos(angle) * 5)} ${n1(2 + Math.sin(angle) * 5)}`} strokeWidth="2.400" /></g>
      <Steam t={t} x={-46} y={-44} high={44} threads={2} wide={16} seed="spg" opacity={0.9} />
    </>
  );
};
const SOUP_AT = { x: 0, y: -52, r: 74, flat: 0.5 };
/** Letter noodles fall out of a drum into the soup, go round, and five of them say hello. */
const LetterSoup: React.FC<{ id: string; t: number }> = ({ id, t }) => {
  const { x, y, r, flat } = SOUP_AT;
  const letters = lettersAt(t);
  const drum = drumAt(t);
  const eyes = range(13).map((i) => { const far = mix(0.3, 0.9, pick(i, "eyr")); const a = pick(i, "eya") * 6.300 + t * 0.012 / far; return ellipse(x + Math.cos(a) * far * r, y + Math.sin(a) * far * r * flat, mix(2, 6.500, pick(i, "eys")), mix(2, 6.500, pick(i, "eys")) * flat); }).join("");
  const greens = range(16).map((i) => { const far = mix(0.35, 0.92, pick(i, "grr")); const a = pick(i, "gra") * 6.300 + t * 0.012 / far; return `M${n1(x + Math.cos(a) * far * r)} ${n1(y + Math.sin(a) * far * r * flat)}l${n1(mix(-4, 4, pick(i, "grx")))} ${n1(mix(-2, 2, pick(i, "gry")))}`; }).join("");
  const isRight = t > MEET.to + 22;
  const glyph = ({ letter, i, x: lx, y: ly, turn, drop, k, grown }: (typeof letters)[number]) => {
    const [px, py] = [x + lx * r * 0.93, y + ly * r * 0.93 * flat];
    const s = (1.120 + k * 0.38) * grown;
    return (
      <g key={i} transform={`translate(${n1(mix(px, 0, drop * 0.9))} ${n1(mix(py, -147, drop))}) scale(${s.toFixed(3)} ${n1(s * mix(0.74, 1, drop))}) rotate(${n1(turn + drop * 200)})`} fill="none">
        {drop < 0.2 && <path d={LETTERS[letter]} stroke="#A7601A" strokeWidth="6" transform="translate(0 2)" opacity={(0.6 * (1 - drop * 5)).toFixed(2)} />}
        <path d={LETTERS[letter]} stroke={INK} strokeWidth="6.200" /><path d={LETTERS[letter]} stroke={PASTA.body} strokeWidth="3.600" /><path d={LETTERS[letter]} stroke={PASTA.light} strokeWidth="1.200" transform="translate(-.5 -.7)" />
      </g>
    );
  };
  return (
    <>
      <Shadow x={0} y={3} rx={86} ry={7} />
      {/* drum with letter slots on a post */}
      <g stroke={INK} strokeWidth="2.400">
        <path d="M-88 2V-176h8V2Z" fill="#8FA0C2" /><path d="M-96 4v-7h24v7Z" fill="#5A6B91" /><path d="M-84 -168H-20" strokeWidth="6.500" /><path d="M-84 -168H-20" stroke="#C9D3E6" strokeWidth="2.400" />
        <path d="M-15 -152H15L10 -141H-10Z" fill="#5A6B91" /><circle cx="0" cy="-168" r="22" fill="#E9B23C" /><circle cx="0" cy="-168" r="16.500" fill="#FBE3A1" strokeWidth="1.600" />
        <g transform={`rotate(${n1(drum)} 0 -168)`}><path d={range(12).map((i) => { const a = (i * Math.PI) / 6; return `M${n1(Math.cos(a) * 17)} ${n1(-168 + Math.sin(a) * 17)}L${n1(Math.cos(a) * 21.500)} ${n1(-168 + Math.sin(a) * 21.500)}`; }).join("")} strokeWidth="2.200" /><path d="M-5 -160L0 -176L5 -160M-3 -166H3" fill="none" strokeWidth="3" /></g>
        <path d="M-22 -168A22 22 0 0 1 -6 -189" fill="none" stroke="#FFF6D8" strokeWidth="2.600" />
      </g>
      {/* soup plate */}
      <g stroke={INK} strokeWidth="2.600">
        <path d="M-34 -5H34L30 3H-30Z" fill="#B9C6DC" /><path d="M-88 -52Q-80 -4 -30 -2H30Q80 -4 88 -52Z" fill="#F7FAFF" /><path d="M86 -44Q74 -6 28 -3.500H-6Q56 -8 70 -40Z" fill="#B9C8E2" stroke="none" /><path d="M-80 -34Q-72 -14 -48 -8" fill="none" stroke="#fff" strokeWidth="4" />
        <path d="M-84.500 -36Q-60 -9 0 -9T84.500 -36" fill="none" stroke={COLORS.blue} strokeWidth="3" />
        <ellipse cx="0" cy="-52" rx="88" ry="43" fill="#F7FAFF" /><ellipse cx="0" cy="-51" rx="78" ry="38.500" fill="#C3CEE2" strokeWidth="1.500" />
      </g>
      <g clipPath={`url(#${id}soup)`}>
        <path d={ellipse(x, y, r + 2, (r + 2) * flat)} fill="#D98A1E" /><path d={ellipse(x, y - 1, r * 0.93, r * 0.92 * flat)} fill="#F0A92F" /><path d={ellipse(x - 6, y - 4, r * 0.7, r * 0.66 * flat)} fill="#F6BC4B" />
        {/* the turning: arcs that go round slower outside */}
        <path d={range(9).map((i) => { const far = 0.24 + i * 0.082; const a = i * 2.200 + t * 0.02 / far; return open(range(7).map((n) => { const q = a + n * 0.16; return [x + Math.cos(q) * far * r, y + Math.sin(q) * far * r * flat] as const; })); }).join("")} fill="none" stroke="#FFD98A" strokeWidth="2.200" opacity="0.85" />
        <path d={eyes} fill="#FFE08A" stroke="#C9801A" strokeWidth="1.200" /><path d={greens} stroke="#2F8F46" strokeWidth="2.800" />
        {letters.map(({ i, ring, x: lx, y: ly }) => ring > 0 && ring < 48 && <path key={i} d={ellipse(x + lx * r * 0.93, y + ly * r * 0.93 * flat, 6 + EASE.out(ring / 48) * 30, (6 + EASE.out(ring / 48) * 30) * flat)} fill="none" stroke="#FFF0C4" strokeWidth="2.200" opacity={inOut(ring, 48, 8, 36).toFixed(3)} />)}
        {letters.filter(({ drop, isWord }) => drop <= 0 && !isWord).map(glyph)}{letters.filter(({ drop, isWord }) => drop <= 0 && isWord).map(glyph)}
      </g>
      {letters.filter(({ drop }) => drop > 0).map(glyph)}
      <path d="M-70 -72Q-46 -88 -14 -91" fill="none" stroke="#fff" strokeWidth="2.600" />
      {isRight && <path d={range(7).map((i) => { const a = mix(-2.700, -0.440, i / 6); const [from, to] = [1.120, 1.120 + 0.13 * EASE.out(ramp(t, MEET.to + 22, MEET.to + 48))]; return `M${n1(x + Math.cos(a) * r * from * 1.080)} ${n1(y + Math.sin(a) * r * from * 0.7)}L${n1(x + Math.cos(a) * r * to * 1.080)} ${n1(y + Math.sin(a) * r * to * 0.7)}`; }).join("")} stroke="#F2992A" strokeWidth="4" opacity={inOut(t - MEET.to - 22, 66, 14, 30).toFixed(3)} />}
      <Steam t={t} x={34} y={-94} high={48} threads={2} wide={20} seed="lts" opacity={0.9} />
    </>
  );
};
const PLATE_AT = { x: 100, y: 199, rx: 108 };
/** The press beside the object: three noodles come out of its brass plate and run to the turning plate. */
const PRESS_AT = { x: -42, y: 92 };
const NoodleBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const kitchen = kitchenOf(zone, W, H);
  const turn = plateAngleAt(t);

  const top = nestTopAt(t);
  const come = EASE.outBack(ramp(t, 2, 26)) * (1 - soft(t, PRESS.to + 14, PRESS.to + 54));
  const px = PRESS_AT.x - (1 - come) * 90;
  const out = ramp(t, PRESS.from - 16, PRESS.from + 4) ** 2; // the first ends fall down to the plate
  const cut = ramp(t, PRESS.to, PRESS.to + 22) ** 2;
  const feed = out > 0 && cut < 1 ? range(STRANDS).map((i) => {
    const [x0, y0] = [px + 9 + i * 7, PRESS_AT.y + 3];
    const [x1, y1] = [100 - NEST.rx + 1 + i * 4, NEST_FOOT - top - i * 1.500];
    const from = mix(0, 1, cut);
    const at = (q: number) => { const s = q * q * (3 - 2 * q); return [mix(x0, x1, s) + Math.sin(q * 5 + t * 0.18 + i) * 1.600 * (1 - q), mix(y0, y1, q ** 0.86)] as const; };
    return open(range(10).map((n) => at(mix(from, Math.min(1, out), n / 9))));
  }).join("") : "";
  const marks = range(16).map((i) => { const a = Math.PI + turn + (i * Math.PI) / 8; const [c, s] = [Math.cos(a), -Math.sin(a)]; return ellipse(PLATE_AT.x + c * (PLATE_AT.rx - 5), PLATE_AT.y + s * (PLATE_AT.rx - 5) * NEST.flat, 3, 1.300); }).join("");
  const seenPress = kitchen.isShort ? 1 : ramp(come, 0.1, 0.6);
  const gear = plateAngleAt(t) * 16;
  const cog = `${range(20).map((i) => { const a = (i * Math.PI) / 10 + (i % 2 ? 0.05 : -0.05); const rr = i % 2 ? 9.500 : 13; return `${i ? "L" : "M"}${n1(Math.cos(a - 0.09) * rr)} ${n1(Math.sin(a - 0.09) * rr)}L${n1(Math.cos(a + 0.09) * rr)} ${n1(Math.sin(a + 0.09) * rr)}`; }).join("")}Z`;
  const plate = (
    <g transform={`translate(100 ${PLATE_AT.y}) scale(${EASE.outBack(ramp(t, 0, 26)).toFixed(3)}) translate(-100 ${-PLATE_AT.y})`}>
      <path d={ellipse(PLATE_AT.x, PLATE_AT.y + 3, PLATE_AT.rx, PLATE_AT.rx * NEST.flat)} fill="#8FA3C8" stroke={INK} strokeWidth="2.600" transform={`translate(0 -${kitchen.isShort ? 5 : 3})`} />
      <g transform={`translate(0 -${kitchen.isShort ? 7 : 5})`}><path d={ellipse(PLATE_AT.x, PLATE_AT.y, PLATE_AT.rx, PLATE_AT.rx * NEST.flat)} fill="#F7FAFF" stroke={INK} strokeWidth="2.400" /><path d={marks} fill={COLORS.blue} /><path d={ellipse(PLATE_AT.x, PLATE_AT.y, PLATE_AT.rx - 14, (PLATE_AT.rx - 14) * NEST.flat)} fill="#DCE6F5" stroke="#A9B8D4" strokeWidth="1.500" /></g>
    </g>
  );
  return (
    <Full opacity={seen}>
      <defs>
        <clipPath id={`${id}soup`}><ellipse cx="0" cy="-51" rx="77" ry="37.500" /></clipPath>
        <linearGradient id={`${id}brass`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#C98A26" /><stop offset="0.3" stopColor="#FFE9A8" /><stop offset="1" stopColor="#B87818" /></linearGradient>
      </defs>
      <g transform={kitchen.place}>
        {kitchen.isShort && plate}
        <Worktop kitchen={kitchen} t={t}>
          <Place kitchen={kitchen} at="a" pop={EASE.outBack(ramp(t, 6, 32))}><LetterSoup id={id} t={t} /></Place>
          <Place kitchen={kitchen} at="b" pop={EASE.outBack(ramp(t, 12, 38))}><SpaghettiPlate t={t} /></Place>
        </Worktop>
        {!kitchen.isShort && plate}
        {nestAt(t).map(({ ring, back }) => <Strings key={ring} d={nestPath(back)} />)}
        <g opacity={cut > 0.7 ? n1(1 - soft(cut, 0.7, 0.98)) : undefined}><Strings d={feed} /></g>
        {come > 0.02 && <g transform={`translate(${n1(px)} ${PRESS_AT.y})`} stroke={INK} strokeWidth="2.500" opacity={seenPress.toFixed(2)}>
          {kitchen.isShort && <><path d="M-60 -44H-10" strokeWidth="9" /><path d="M-60 -44H-10" stroke="#C9D3E6" strokeWidth="4" /></>}
          <path d="M-4 -92H36L30 -72H2Z" fill="#E6F0FB" /><path d={`M1 ${n1(mix(-87, -77, ramp(t, PRESS.from, PRESS.to)))}Q16 ${n1(mix(-94, -76, ramp(t, PRESS.from, PRESS.to)))} 32 ${n1(mix(-87, -77, ramp(t, PRESS.from, PRESS.to)))}L29 -73H3Z`} fill="#F7E2B0" strokeWidth="1.400" />
          <path d="M-7 -72H39V-18H-7Z" fill={COLORS.red} /><path d="M28 -70.500H37.500V-19.500H28Z" fill="#8E1420" stroke="none" /><path d="M-1 -64V-28" stroke="#FF9C94" strokeWidth="3.500" />
          <g transform={`translate(15 -46) rotate(${n1(gear)})`}><path d={cog} fill="#DCE4F1" strokeWidth="2" /><circle r="3.500" fill="#33415F" strokeWidth="1.500" /></g>
          <path d="M-3 -18H35V-6H-3Z" fill="#5A6B91" /><path d="M0 -6H32L30 3H2Z" fill={`url(#${id}brass)`} /><path d="M9 1h.01M16 1h.01M23 1h.01" strokeWidth="4.500" />
        </g>}
      </g>
    </Full>
  );
};
/** The rings of the nest that lie in front of the object, then grated cheese and a leaf of basil. */
const CHEESE_ON = PRESS.to + 14;
const NoodleFront: React.FC<ObjectFx> = ({ size, duration, room = ROOM_ON_LONG, ...fx }) => {
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const cheese = t > CHEESE_ON ? range(34).flatMap((i) => {
    const a = t - CHEESE_ON - pick(i, "chd") * 34;
    if (a < 0) return [];
    const front = Math.abs(pick(i, "chx") * 2 - 1);
    const floor = mix(186, 176, pick(i, "chf")) + (1 - front) * 10;
    const v = 2.200; // a flake falls at one speed after a moment, it is all air resistance
    const whole = (floor + room * 0.3) / v + 9;
    const b = brake(a, whole, 5);
    const y = -room * 0.3 + v * (b - 9 * (1 - Math.exp(-b / 9)));
    const lies = soft(b, whole - 9, whole);
    const turn = (b * 0.13 + i) * 1.300;
    const [half, flat] = [3 * soft(a, 0, 10), mix(2.5, 1, lies)];
    const x = mix(14, 186, pick(i, "chx")) + 3 + Math.sin(b * 0.13 + i) * 4;
    return [{ i, grown: soft(a, 0, 12), d: `M${n1(x - Math.cos(turn) * half)} ${n1(y - Math.sin(turn) * flat)}L${n1(x + Math.cos(turn) * half)} ${n1(y + Math.sin(turn) * flat)}` }];
  }) : [];
  const flakes = cheese.filter((q) => q.grown >= 1).map((q) => q.d).join("");
  const leaf = ramp(t, CHEESE_ON + 12, CHEESE_ON + 92);
  const q = 1 - (1 - leaf) ** 1.600;
  return (
    <OnObject size={size} opacity={seen}>
      {nestAt(t).map(({ ring, front }) => <Strings key={ring} d={nestPath(front)} />)}
      {flakes && <><path d={flakes} stroke={INK} strokeWidth="4.600" /><path d={flakes} stroke="#FFF2B8" strokeWidth="2.600" /></>}
      {cheese.map((q) => q.grown < 1 && <g key={q.i}><path d={q.d} stroke={INK} strokeWidth={n1(4.6 * q.grown)} /><path d={q.d} stroke="#FFF2B8" strokeWidth={n1(2.6 * q.grown)} /></g>)}
      {leaf > 0 && <g transform={`translate(${n1(150 + Math.sin(q * 10) * 26 * (1 - q))} ${n1(mix(-room * 0.1, 180, q))}) rotate(${n1(-18 + Math.sin(q * 10 + 1.200) * 42 * (1 - q))})`} stroke={INK} strokeWidth="2" opacity={ramp(leaf, 0, 0.1)}><path d="M0 0Q4 -17 23 -15Q22 3 0 0Z" fill="#3F9A48" /><path d="M0 0Q-17 -9 -11 -22Q5 -17 0 0Z" fill="#58B45D" /><path d="M0 0Q-20 6 -22 -4Q-10 -10 0 0Z" fill="#2F8240" /><path d="M2 -2L17 -11M-1 -4L-8 -16M-3 -.5L-17 -2.500" strokeWidth="1.200" /></g>}
    </OnObject>
  );
};

/** Effects of pack 14: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack14 = {
  scene: { toastPop: ToastBack, flourCloud: FlourBack, milkInCoffee: MilkBack, saltShake: SaltBack, noodleSwirl: NoodleBack },
  object: { toastPop: [ToastFront, 6], flourCloud: [FlourFront, 6], milkInCoffee: [MilkFront, 6], saltShake: [SaltFront, 6], noodleSwirl: [NoodleFront, 6] },
} satisfies Pack;
