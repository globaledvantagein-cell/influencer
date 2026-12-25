import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE, swell } from "../motion";
import { softAbs } from "../particleTools";
import { grow, soft, useSlowFx } from "../slowMotion";
import { deriveZone, type SceneZone } from "../textZone";
import { COLORS, FONT } from "../theme";
import { Full, INK, line, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx } from "../vfxTools";
import type { Pack } from "./pack";
import { CONE, coneAt, CROWN, crownSpikes, edgeSpikes, fieldAt, FIELD_ON, heightsAt, partAt, PARTS, POOL, poolSpikes, type Spike } from "./pack05Ferro";
import { arrivalOf, CABLE_WAY, chargeAt, EYE, hopAt, MARBLES, momentOf, type Net, netOf, plateAt, sinceRing } from "./pack05Grid";
import { BUILD, headLightAt, LAYERS, realLightAt, SOLID, slipsAt, solidAt, TILT, townAt, TOWN_TOP, writtenAt } from "./pack05Hologram";
import { arcStrands, BALL, ballAt, DOME, type Filament, filamentsAt, leverAt, needleAt, onGlass, POWER_ON, pullAt, TOUCH, tubeAt, TUBES, type Tube, voltsAt } from "./pack05Plasma";
import { clickAt, energyAt, frogAt, gearPath, HOPS, isRunning, keyAt, kickAt, landings, mainspringOf, RELEASE, ROUND, roundOf, stepsAt, TEETH, wayAt, woundAt } from "./pack05WindUp";

/**
 * Energy. Laws and numbers are in the motion file of each effect; here they are only drawn.
 * Every effect has two parts with one name: `scene` lies behind everything and knows where the words are, `object` lies
 * in front of the hero object. Both draw in the units of the object's board and share one clock.
 */
const n1 = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
const open = (points: readonly (readonly [number, number])[]) => `M${line(points)}`;

/** The page in units of the object's board: its edges, the words, and the free height above the object. */
const boardOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const k = object.size / 200;
  const [x, y] = [(px: number) => (px - object.x) / k, (px: number) => (px - object.y) / k];
  return {
    isShort, left: x(0), right: x(W), foot: y(H),
    words: { left: x(W / 2 - text.half), right: x(W / 2 + text.half), top: y(text.top), bottom: y(text.bottom) },
    room: isShort ? Math.max(6, (object.y - 268) / k) : ROOM_ON_LONG,
    place: `translate(${n1(object.x)} ${n1(object.y)}) scale(${k.toFixed(4)})`,
  };
};
type Board = ReturnType<typeof boardOf>;
const ROOM_ON_LONG = 60;
const SPARE = 30; // ground goes on past the edges, for the slow push of the camera
/**
 * Where things of `wide` x `tall` units stand: under the words on a Short, left and right of the object on 16:9, on one line
 * with its foot. `x` = middles, `ground` = line they stand on, `k` = their size.
 */
const standsOf = ({ isShort, words, foot, left, right }: Board, wide: number, tall: number, below: number) => {
  if (isShort) return { x: [100], ground: foot - below, k: Math.min(1.150, (foot - below - words.bottom - 4) / tall, (right - left - 8) / wide) };
  const beside = -24 - left; // free width up to the foot of the object
  return { x: [left + beside / 2, right - beside / 2], ground: words.top - 7, k: Math.min(1.100, (beside - 48) / wide, (words.top + 30) / tall) };
};

/* ------------------------------------------------------------------ PlasmaDome */
/** The dome gets lower where the brand mark is close, about its own foot. */
const domeFit = (room: number) => `translate(${DOME.x} ${DOME.foot}) scale(1 ${Math.min(1, (DOME.foot + room - 8) / (DOME.foot - DOME.top)).toFixed(4)}) translate(${-DOME.x} ${-DOME.foot})`;
const bell = (inset: number) => {
  const [half, round, top] = [DOME.half - inset, DOME.round - inset, DOME.top + inset];
  return `M${DOME.x - half} ${DOME.foot}V${top + round}A${half} ${round} 0 0 1 ${DOME.x + half} ${top + round}V${DOME.foot}A${half} 8 0 0 1 ${DOME.x - half} ${DOME.foot}Z`;
};
const PLASMA = { glow: "#7A3BFF", mid: "#C65BFF", core: "#FFE3FB", foot: "#FF7AC2" };
/** Glow, channel and white hot core of a filament, twigs thinner than the trunk. */
const FilamentLines: React.FC<{ filament: Filament; opacity?: number }> = ({ filament: { trunk, twigs, foot, seen, split, grip }, opacity = 1 }) => {
  if (seen < 0.02) return null;
  const [d, thin] = [open(trunk), twigs.map(open).join("")];
  const feet = twigs.length ? [foot, ...twigs.map((q) => q[q.length - 1])] : []; // a channel that still grows has none
  const wide = 1 + 0.35 * grip;
  return (
    <g opacity={(seen * opacity).toFixed(3)} fill="none">
      <path d={d + thin} stroke={PLASMA.glow} strokeWidth={8.5 * wide} opacity="0.3" />
      <path d={d} stroke={PLASMA.mid} strokeWidth={3.6 * wide} opacity="0.85" />
      <path d={thin} stroke={PLASMA.mid} strokeWidth="1.7" opacity="0.9" />
      <path d={d} stroke={PLASMA.core} strokeWidth={1.5 * wide} />
      {/* where a channel meets the glass it spreads into a small brush */}
      <path d={feet.map(([x, y], i) => ellipse(x, y, (i ? 1.500 : 2.200) * split + 0.01, (i ? 2 : 2.900) * split + 0.01)).join("")} fill={PLASMA.foot} />
      <path d={feet.map(([x, y], i) => range(5).map((q) => { const a = q * 1.257 + i + foot[1] * 0.05; const long = (i ? 3.600 : 5.800) * split; return `M${n1(x)} ${n1(y)}L${n1(x + Math.cos(a) * long * 0.75)} ${n1(y + Math.sin(a) * long)}`; }).join("")).join("")} stroke={PLASMA.foot} strokeWidth="0.900" opacity="0.8" />
    </g>
  );
};

/** The thick arc to the earthed ball. */
const Arc: React.FC<{ t: number }> = ({ t }) => {
  const pull = pullAt(t);
  if (pull <= 0) return null;
  return <g fill="none" opacity={pull.toFixed(3)}>{arcStrands(t).map((strand, i) => { const d = open(strand); return <g key={i}><path d={d} stroke={PLASMA.glow} strokeWidth="13" opacity="0.3" /><path d={d} stroke={i % 2 ? PLASMA.mid : "#FF7AD2"} strokeWidth="4.600" /><path d={d} stroke="#fff" strokeWidth="2" /></g>; })}</g>;
};

/** A Geissler tube, foot at 0 0 and 104 high: centre line, bore, and bulbs. */
const tubeShape = (shape: Tube["shape"]) => {
  const y = (k: number) => mix(-14, -92, k);
  const along = (side: (k: number) => number) => open(range(61).map((i) => [side(i / 60), y(i / 60)] as const));
  const calm = (k: number) => Math.min(1, k * 6, (1 - k) * 6);
  if (shape === "coil") return { d: along((k) => Math.sin(k * Math.PI * 12) * 7.5 * calm(k)), bore: 3.4, bulbs: [[-13, 7], [-93, 7]] };
  if (shape === "zigzag") return { d: along((k) => Math.tanh(Math.sin(k * Math.PI * 7) * 3) * 7.5 * calm(k)), bore: 3.6, bulbs: [[-13, 7], [-93, 7]] };
  if (shape === "pearls") return { d: along(() => 0), bore: 3, bulbs: range(7).map((i) => [mix(-12, -94, i / 6), i % 2 ? 5 : 7.2]) };
  if (shape === "flasks") return { d: along(() => 0), bore: 3.6, bulbs: [[-16, 10], [-40, 8.500], [-61, 7.2], [-79, 6], [-94, 5]] };
  return { d: along(() => 0), bore: 2.8, bulbs: [[-17, 9.500], [-54, 5.500], [-92, 9.500]] };
};
const SHAPES = TUBES.map(({ shape }) => tubeShape(shape));
const GasTube: React.FC<{ i: number; t: number; glow: string }> = ({ i, t, glow }) => {
  const { gas, color, core } = TUBES[i];
  const { d, bore, bulbs } = SHAPES[i];
  const lit = tubeAt(i, t);
  const round = (grow: number, dx = 0, dy = 0) => bulbs.map(([y, r]) => ellipse(dx * r, y + dy * r, Math.max(0.6, r + grow))).join("");
  const both = (extra: number, paint: string, opacity = 1) => <g stroke={paint} fill="none" opacity={opacity}><path d={d} strokeWidth={bore + extra * 2} /><path d={round(0)} strokeWidth={Math.max(0, extra * 2)} fill={paint} /></g>;
  return (
    <g transform={`translate(${(i - 2) * 33} 0)`}>
      {lit > 0 && <ellipse cy="-54" rx="27" ry="68" fill={`url(#${glow}${i})`} opacity={lit.toFixed(3)} />}
      {both(3.1, INK)}
      {both(1.300, "#E9F1FC")}
      {lit > 0 && <>
        {both(0.2, color, lit)}
        <g stroke={core} fill={core} opacity={(0.95 * lit).toFixed(3)}><path d={d} fill="none" strokeWidth={bore * 0.4} /><path d={round(-3.4)} stroke="none" /></g>
        {/* standing layers of dark and light in the glow, creeping towards the anode */}
        <path d={d} fill="none" stroke={color} strokeWidth={bore + 0.4} strokeLinecap="butt" strokeDasharray="1.300 2.700" strokeDashoffset={n1(-t * 0.09)} opacity={(0.75 * lit).toFixed(3)} />
      </>}
      <path d={bulbs.map(([y, r]) => `M${n1(-r * 0.62)} ${n1(y - r * 0.1)}A${n1(r * 0.65)} ${n1(r * 0.65)} 0 0 1 ${n1(-r * 0.05)} ${n1(y - r * 0.68)}`).join("")} fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.9" />
      <g stroke={INK} strokeWidth="1.900">
        <path d="M0 -101V-108" /><path d="M-5 -98h10v-5.500h-10Z" fill="#E9B23C" /><circle cy="-109.500" r="2.700" fill="#F6D27A" />
        <path d="M-7 0V-8h14V0Z" fill="#C98B1E" /><path d="M-5 -6.200h7" stroke="#F6D27A" strokeWidth="1.600" />
      </g>
      <rect x="-10" y="4" width="20" height="11" rx="1.500" fill="#FFF6DC" stroke={INK} strokeWidth="1.500" />
      <text y="13" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="10.500" fill={INK}>{gas}</text>
    </g>
  );
};
/** High voltage supply, foot at 0 0, 118 wide and 104 high: knife switch, meter, terminals, warning sign. */
const PowerSupply: React.FC<{ t: number }> = ({ t }) => {
  const lever = leverAt(t);
  const volts = voltsAt(t);
  const spark = swell((t - POWER_ON + 5) / 30);
  const tick = (k: number, r: number) => { const a = mix(-0.95, 0.95, k); return `${n1(-24 + Math.sin(a) * r)} ${n1(-49 - Math.cos(a) * r)}`; };
  return (
    <g stroke={INK} strokeWidth="2.600">
      <path d="M-44 0v5h14v-5M22 0v5h14v-5" fill="#2A3550" />
      <path d="M50 -84l12 -7V-9L50 0Z" fill="#123F8C" /><path d="M-58 -84l12 -7H62l-12 7Z" fill="#7DB0FA" />
      <rect x="-58" y="-84" width="108" height="84" rx="3" fill={COLORS.blue} />
      <path d="M-55 -81h102v7h-102Z" fill="#5C98F5" stroke="none" /><path d="M-56.500 -9h105v7.500h-105Z" fill="#1554C0" stroke="none" />
      <path d="M54 -74l4 -2.300M54 -66l4 -2.300M54 -58l4 -2.300M54 -50l4 -2.300M54 -42l4 -2.300M54 -34l4 -2.300M54 -26l4 -2.300" stroke="#0A2558" strokeWidth="2.200" />
      {/* meter */}
      <rect x="-52" y="-77" width="56" height="42" rx="4" fill="#0F1E3D" /><path d="M-48 -39v-30q0 -4 4 -4h40q4 0 4 4v30Z" fill="#FFFBEF" strokeWidth="1.600" />
      <path d={`M${tick(0, 19)}A19 19 0 0 1 ${tick(0.72, 19)}`} fill="none" strokeWidth="1.500" /><path d={`M${tick(0.74, 19)}A19 19 0 0 1 ${tick(1, 19)}`} fill="none" stroke={COLORS.red} strokeWidth="3.400" strokeLinecap="butt" />
      <path d={range(9).map((i) => `M${tick(i / 8, 19)}L${tick(i / 8, i % 4 ? 16.500 : 14.500)}`).join("")} strokeWidth="1.300" />
      <text x="-24" y="-52" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="8" fill={INK} stroke="none">kV</text>
      <path d={`M-24 -45L${tick(needleAt(t), 20)}`} stroke={COLORS.red} strokeWidth="1.900" /><circle cx="-24" cy="-44" r="3.400" fill={INK} stroke="none" />
      <path d="M-45 -57l11 -13M-41 -51l8 -9.500" stroke="#fff" strokeWidth="2.200" opacity="0.8" />
      {/* warning sign, pilot lamp, screws */}
      <path d="M-40 -11l10.500 -17.500l10.500 17.500Z" fill={COLORS.yellow} strokeWidth="2" /><path d="M-28.500 -24.500l-3.500 6h3.500l-2 5.500l5.500 -7.500h-3.500l1.800 -4Z" fill={INK} stroke="none" />
      <circle cx="-7" cy="-20" r="5.500" fill={interpolateColors(volts, [0, 1], ["#54301F", "#FFB52E"])} strokeWidth="2" /><path d="M-9.500 -21.500q.8 -2 2.800 -2.200" stroke="#fff" strokeWidth="1.400" fill="none" />
      {volts > 0 && <circle cx="-7" cy="-20" r="10" fill="#FFB52E" stroke="none" opacity={0.35 * volts} />}
      <path d={[[-54, -80], [46, -80], [-54, -4], [46, -4]].map(([x, y]) => ellipse(x, y, 1.300)).join("")} fill={INK} stroke="none" />
      {/* knife switch: the blade falls into the fork */}
      <rect x="10" y="-72" width="32" height="62" rx="3" fill="#F2EBDD" strokeWidth="2" />
      <path d="M20 -58h12v-6h-12ZM20 -20h12v-6h-12Z" fill="#C98B1E" strokeWidth="1.700" /><path d="M14.500 -68h.01M37.500 -68h.01M14.500 -14h.01M37.500 -14h.01" strokeWidth="3" />
      {spark > 0 && <path d="M26 -75l2.500 7l7 -3.500l-3.500 7l7 2.500l-7 2.500l3.500 7l-7 -3.500l-2.500 7l-2.500 -7l-7 3.500l3.500 -7l-7 -2.500l7 -2.500l-3.500 -7l7 3.500Z" fill="#FFE56B" stroke="#E0702A" strokeWidth="1.500" opacity={spark} />}
      <g transform={`rotate(${n1((1 - lever) * 76)} 26 -23)`}><path d="M23.500 -22h5v-41h-5Z" fill="#E9B23C" strokeWidth="1.700" /><path d="M21.500 -63h9v-15q0 -4 -4.500 -4t-4.500 4Z" fill={COLORS.red} strokeWidth="2" /><path d="M24 -67v-9" stroke="#fff" strokeWidth="1.500" opacity="0.7" /></g>
      <circle cx="26" cy="-23" r="3" fill="#F6D27A" strokeWidth="1.600" />
      {/* porcelain terminal the cable starts from */}
      <path d="M-46 -87h15M-44 -92h11M-42.500 -97h8" strokeWidth="6.500" /><path d="M-46 -87h15M-44 -92h11M-42.500 -97h8" stroke="#F7F1E3" strokeWidth="3" /><circle cx="-38.500" cy="-102" r="4" fill="#E9B23C" strokeWidth="2" />
    </g>
  );
};

/** Lab bench with the supply and five gas tubes, the cable to the dome, and the dome with its filaments behind the object. */
const PlasmaBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.88);
  if (!isOn) return null;
  const board = boardOf(zone, W, H);
  const { isShort, left, right, foot, words, room } = board;
  const volts = voltsAt(t);
  const share = Math.min(1, power) * (isLite ? 0.55 : 1);
  const filaments = filamentsAt(t, share).sort((a, b) => a.depth - b.depth);
  const desk = 46;
  const stands = standsOf(board, isShort ? 322 : 200, 122, desk);
  const k = stands.k;
  const table = stands.ground - (isShort ? 0 : 8);
  const come = grow(t, 0, 27);
  const down = isShort ? (1 - come) * 200 : 0;
  const slide = isShort ? 0 : (1 - come) * 330; // on 16:9 two shelves come in from the sides
  const supply = isShort ? left + 6 + 60 * k : stands.x[0] - slide;
  const rack = isShort ? right - 6 - 90 * k : stands.x[1] + slide;
  const post = { x: supply - 38.5 * k, y: table - 106 * k };
  const lane = Math.max(left + 7, Math.min(words.left - 6, DOME.x - DOME.half - 22));
  const cable = isShort ? `M${n1(post.x)} ${n1(post.y + down)}C${n1(post.x)} ${n1(post.y - 26)} ${n1(lane)} ${n1(words.bottom + 24)} ${n1(lane)} ${n1(mix(words.top, words.bottom, 0.6))}S${n1(lane - 4)} 201 ${DOME.x - DOME.half - 6} 201` : `M${n1(post.x)} ${n1(post.y)}C${n1(post.x)} ${n1(post.y - 34)} ${n1(post.x + 50)} ${n1(post.y - 30)} ${n1(post.x + 88)} ${n1(post.y + 20)}S${DOME.x - DOME.half - 50} 201 ${DOME.x - DOME.half - 6} 201`;
  const fade = soft(t, 0, 18);
  return (
    <Full opacity={seen}>
      <defs>
        <radialGradient id={`${id}in`} gradientUnits="userSpaceOnUse" cx={DOME.x} cy="96" r="150"><stop offset="0" stopColor={interpolateColors(volts, [0, 1], ["#4A4780", "#8E5BE8"])} /><stop offset="0.42" stopColor={interpolateColors(volts, [0, 1], ["#2F2D62", "#4A2AA6"])} /><stop offset="0.8" stopColor="#24175E" /><stop offset="1" stopColor="#150D3E" /></radialGradient>
        <radialGradient id={`${id}halo`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${DOME.x} 100) scale(168 146)`}><stop offset="0.6" stopColor={PLASMA.glow} stopOpacity="0.42" /><stop offset="0.8" stopColor={PLASMA.mid} stopOpacity="0.16" /><stop offset="1" stopColor={PLASMA.mid} stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}heart`}><stop offset="0" stopColor="#FFF0FD" /><stop offset="0.4" stopColor="#F2A6FF" stopOpacity="0.8" /><stop offset="1" stopColor="#A060FF" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}wood`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#B9763A" /><stop offset="1" stopColor="#8A5226" /></linearGradient>
        <linearGradient id={`${id}ring`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#2A3550" /><stop offset="0.25" stopColor="#6B7A9C" /><stop offset="0.5" stopColor="#37456A" /><stop offset="1" stopColor="#1A2338" /></linearGradient>
        {TUBES.map(({ color, gas }, i) => <radialGradient key={gas} id={`${id}gas${i}`}><stop offset="0.2" stopColor={color} stopOpacity="0.6" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>)}
        <clipPath id={`${id}bell`}><path d={bell(1)} /></clipPath>
      </defs>
      <g transform={board.place}>
        {/* bench */}
        <g transform={`translate(0 ${n1(down)})`}>
          {isShort ? <>
          <path d={`M${n1(left - SPARE)} ${n1(table + 7)}H${n1(right + SPARE)}V${n1(foot + SPARE)}H${n1(left - SPARE)}Z`} fill={`url(#${id}wood)`} />
          <path d={range(isShort ? 13 : 24).map((i) => { const x = mix(left - 20, right, pick(i, "pgx")); const y = table + 12 + pick(i, "pgy") * (desk + 14); const w = mix(26, 90, pick(i, "pgw")); return `M${n1(x)} ${n1(y)}q${n1(w / 2)} ${n1(mix(-2.500, 2.500, pick(i, "pgc")))} ${n1(w)} 0`; }).join("")} fill="none" stroke="#6E3E1A" strokeWidth="1.300" opacity="0.55" />
          <path d={`M${n1(left - SPARE)} ${n1(table - 6)}H${n1(right + SPARE)}V${n1(table + 7)}H${n1(left - SPARE)}Z`} fill="#D9984F" stroke={INK} strokeWidth="2.600" />
          <path d={`M${n1(left - SPARE)} ${n1(table - 3.500)}H${n1(right + SPARE)}`} stroke="#F2C58A" strokeWidth="2.200" />
          <path d={`M${n1(left - SPARE)} ${n1(table + 10)}H${n1(right + SPARE)}`} stroke={INK} strokeWidth="4" opacity="0.22" />
          </> : [[left - SPARE - slide, -32 - slide], [232 + slide, right + SPARE + slide]].map(([from, to]) => (
            <g key={from} stroke={INK} strokeWidth="2.600">
              <path d={`M${n1(from)} ${n1(table - 6)}H${n1(to)}V${n1(table + 7)}H${n1(from)}Z`} fill="#D9984F" /><path d={`M${n1(from + 3)} ${n1(table - 3.500)}H${n1(to - 3)}`} stroke="#F2C58A" strokeWidth="2.200" />
              <path d={range(6).map((i) => `M${n1(mix(from + 8, to - 60, i / 5))} ${n1(table + 2 + (i % 2) * 2.500)}h${n1(mix(18, 44, pick(i, "pgw")))}`).join("")} stroke="#8A5226" strokeWidth="1.300" />
            </g>
          ))}
          {/* light of the tubes on the bench */}
          {TUBES.map(({ gas }, i) => <ellipse key={gas} cx={rack + (i - 2) * 33 * k} cy={table + (isShort ? 8 : 0)} rx={26 * k} ry={isShort ? 34 : 6} fill={`url(#${id}gas${i})`} opacity={tubeAt(i, t).toFixed(3)} />)}
          <path d={ellipse(supply + 6 * k, table, 74 * k, 5) + ellipse(rack, table, 96 * k, 4)} fill={INK} opacity="0.28" />
          <g transform={`translate(${n1(supply)} ${n1(table - 5 * k)}) scale(${k.toFixed(3)})`}><PowerSupply t={t} /></g>
          <g transform={`translate(${n1(rack)} ${n1(table - 20 * k)}) scale(${k.toFixed(3)})`}>
            <path d="M-88 -1l8 -5h160l8 5Z" fill="#C6824A" stroke={INK} strokeWidth="2.200" /><path d="M-88 -1h176v20h-176Z" fill="#8E3B22" stroke={INK} strokeWidth="2.600" /><path d="M-85 2h170" stroke="#C96A4A" strokeWidth="2" />
            {range(TUBES.length).map((i) => <GasTube key={i} i={i} t={t} glow={`${id}gas`} />)}
          </g>
        </g>
        {/* cable up to the dome, pulses run along it */}
        <g fill="none" opacity={fade}>
          <path d={cable} stroke={INK} strokeWidth="6.400" /><path d={cable} stroke={COLORS.red} strokeWidth="3" />
          <path d={cable} stroke="#FFE56B" strokeWidth="3" strokeDasharray="9 34" strokeDashoffset={n1(-t * 2.1)} opacity={volts.toFixed(3)} />
        </g>
        <g transform={domeFit(room)} opacity={fade}>
          <ellipse cx={DOME.x} cy="100" rx="168" ry="146" fill={`url(#${id}halo)`} opacity={volts.toFixed(3)} />
          <path d={bell(-3)} fill={INK} /><path d={bell(-1)} fill="#B9C8F2" /><path d={bell(1.500)} fill={`url(#${id}in)`} />
          <g clipPath={`url(#${id}bell)`}>
            <ellipse cx={DOME.x} cy="100" rx={mix(40, 92, volts)} ry={mix(40, 88, volts)} fill={`url(#${id}heart)`} opacity={(volts * (0.72 - 0.16 * pullAt(t))).toFixed(3)} />
            {filaments.map((f, i) => <FilamentLines key={i} filament={f} />)}
            <Arc t={t} />
            <path d={ellipse(DOME.x, 189, 96, 7)} fill="#1A1144" /><path d={ellipse(DOME.x, 187, 92, 5.500)} fill="#8D9CC8" stroke={INK} strokeWidth="1.800" /><path d={`M${DOME.x - 84} 186.500q30 -4 84 -4`} fill="none" stroke="#E6ECFF" strokeWidth="1.600" />
          </g>
        </g>
        {/* foot of the dome: a turned ring with a brass band and small lamps */}
        <g opacity={fade} stroke={INK} strokeWidth="2.600">
          <path d={`M${DOME.x - 122} 193v10a122 8.500 0 0 0 244 0v-10a122 8.500 0 0 1 -244 0Z`} fill={`url(#${id}ring)`} />
          <path d={`M${DOME.x - 121} 194.500a122 8.500 0 0 0 242 0`} fill="none" stroke="#E9B23C" strokeWidth="2.400" />
          <path d={range(9).map((i) => { const a = mix(-1.150, 1.150, i / 8); return ellipse(DOME.x + Math.sin(a) * 121, 198.500 + Math.cos(a) * 8.500, 2.500 * Math.cos(a) + 0.4, 2.300); }).join("")} fill={interpolateColors(volts, [0, 1], ["#3A2B5C", "#F0A6FF"])} strokeWidth="1.300" />
        </g>
      </g>
    </Full>
  );
};
/** In front of the object: the near filaments, the shine of the glass, and the earthed ball that calls the lightning. */
const PlasmaFront: React.FC<ObjectFx> = ({ size, duration, room = ROOM_ON_LONG, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.88);
  if (!isOn) return null;
  const near = filamentsAt(t, Math.min(1, power) * (isLite ? 0.55 : 1)).filter(({ depth }) => depth > 0.25);
  const pull = pullAt(t);
  const ball = ballAt(t);
  const top = ball.y - BALL.long;
  const glass = onGlass(TOUCH.up, 1);
  return (
    <OnObject size={size} opacity={seen}>
      <g transform={domeFit(room)} opacity={soft(t, 0, 18)}>
        {/* near filaments show towards the glass only, so that the object stays clear */}
        <defs>
          <radialGradient id={`${id}near`} gradientUnits="userSpaceOnUse" cx={DOME.x} cy="110" r="150"><stop offset="0.46" stopColor="#000" /><stop offset="0.72" stopColor="#fff" /></radialGradient>
          <mask id={`${id}rim`} maskUnits="userSpaceOnUse" x="-40" y="-60" width="280" height="270"><rect x="-40" y="-60" width="280" height="270" fill={`url(#${id}near)`} /></mask>
        </defs>
        <g mask={`url(#${id}rim)`}>{near.map((f, i) => <FilamentLines key={i} filament={f} />)}</g>
        <g mask={`url(#${id}rim)`}><Arc t={t} /></g>
        {pull > 0 && <g fill="none" opacity={pull.toFixed(3)}>
          {[0, 1, 2].map((i) => { const k = (t * 0.03 + i / 3) % 1; return <ellipse key={i} cx={glass.x - 2} cy={glass.y} rx={2 + k * 5} ry={4 + k * 21} stroke={PLASMA.foot} strokeWidth={2.6 * (1 - k)} opacity={1 - k} />; })}
          <ellipse cx={glass.x - 2.500} cy={glass.y} rx="4" ry="10" fill="#fff" />
        </g>}
        <g fill="none" stroke="#fff">
          <path d={`M${DOME.x - 101} 168V80A101 92 0 0 1 ${DOME.x - 62} ${DOME.top + 26}`} strokeWidth="5.500" opacity="0.5" />
          <path d={`M${DOME.x - 91} 128V84A92 84 0 0 1 ${DOME.x - 74} 34`} strokeWidth="2.200" opacity="0.45" />
          <path d={`M${DOME.x + 104} 176V150M${DOME.x + 104} 140v-7`} strokeWidth="3" opacity="0.4" />
          <path d={`M${DOME.x + 30} ${DOME.top + 11}Q${DOME.x + 62} ${DOME.top + 20} ${DOME.x + 80} ${DOME.top + 40}`} strokeWidth="3" opacity="0.35" />
        </g>
        {/* glass knob on top */}
        <path d={`M${DOME.x - 6} ${DOME.top - 1}q6 -4 12 0Z`} fill="#B9C8F2" stroke={INK} strokeWidth="2" />
      </g>
      {ball.y > -190 && <g stroke={INK}>
        <path d={`M${n1(ball.pivotX)} ${top}L${n1(ball.x)} ${n1(ball.y - 26)}`} strokeWidth="5" /><path d={`M${n1(ball.pivotX)} ${top}L${n1(ball.x)} ${n1(ball.y - 26)}`} stroke="#3BAA5C" strokeWidth="2" /><path d={`M${n1(ball.pivotX)} ${top}L${n1(ball.x)} ${n1(ball.y - 26)}`} stroke={COLORS.yellow} strokeWidth="2" strokeDasharray="7 7" strokeLinecap="butt" />
        <g transform={`translate(${n1(ball.x)} ${n1(ball.y)}) rotate(${n1((Math.atan2(ball.x - ball.pivotX, BALL.long) * -180) / Math.PI)})`} strokeWidth="2.400">
          <path d="M-3.500 -8h7v-19h-7Z" fill="#C98B1E" /><path d="M-5 -25h10M-5 -20h10" strokeWidth="2" />
          <circle r={BALL.r} fill="#E9B23C" /><path d={`M${n1(-BALL.r * 0.86)} 3.500A${BALL.r - 1.300} ${BALL.r - 1.300} 0 0 0 ${n1(BALL.r * 0.8)} 3.500Q0 7 ${n1(-BALL.r * 0.86)} 3.500Z`} fill="#A86F14" stroke="none" />
          <path d="M-5.500 -2.500Q-4.500 -6.500 0 -6.800" fill="none" stroke="#FFF3CF" strokeWidth="2.400" />
          {pull > 0 && <path d={`M${n1(-BALL.r + 1.500)} -4.500A${BALL.r} ${BALL.r} 0 0 0 ${n1(-BALL.r + 1.500)} 4.500`} fill="none" stroke="#FFB9F2" strokeWidth="3" opacity={pull.toFixed(3)} />}
        </g>
      </g>}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ GridShock */
/** Height of a knot as colour: valleys deep blue, rest pale, crests yellow to red. */
const WIRE = "#0E3180";
const HEAT = ["#3A74DE", "#6F9FF1", "#D6E5FC", "#FCE7AE", "#FFD25A", "#FFAC30", "#F4702F"];
const HEAT_STEPS = [-6, -2.400, 3, 5.500, 9, 14];
const tenth = (v: number) => Math.round(v * 10) / 10; // thousands of points: faster than toFixed
/** How the net is seen: `sky` = line where it would end in the far, `sight` = height of the eye above it. */
type View = { sky: number; sight: number };
/** Page point of a place on the net: `x` to the side, `d` from the eye, `z` up. */
const onPage = ({ sky, sight }: View, x: number, d: number, z: number) => { const k = EYE / d; return [100 + x * k, sky + (sight - z) * k, k] as const; };
/** On a Short the net starts under the words and runs out of the picture; on 16:9 it lies round the object and ends above the words. */
const viewOf = ({ isShort, words, foot }: Board, net: Net): View => {
  if (!isShort) return { sky: 52, sight: 130 };
  const [far, near] = [EYE / net.to, EYE / (net.from + net.cell)];
  const sight = (foot + 6 - (words.bottom + 42)) / (near - far);
  return { sky: words.bottom + 42 - sight * far, sight };
};
/** An oval line round a coil, `r` from its middle and `z` up. */
type Oval = (r: number, z?: number) => string;
const PAD: Oval = (r, z = 0) => ellipse(100, 194 - z, r, r * 0.17); // the flat coil under the object on a Short
const PAD_HUB = 72;
const netOval = (view: View): Oval => (r, z = 0) => { const [, up] = onPage(view, 0, EYE + r, z); const [, down] = onPage(view, 0, EYE - r, z); return ellipse(100, (up + down) / 2, r * 1.01, (down - up) / 2); };
/** Iron base, copper winding, steel core, and the ring that is thrown up. */
const Coil: React.FC<{ oval: Oval; hub: number; lift: number; full: number; steel: string }> = ({ oval, hub, lift, full, steel }) => {
  const k = hub / 72;
  return (
    <g stroke={INK} strokeWidth="2.200">
      {lift > 2 && <path d={oval(hub + 6, lift)} fill="#8C2A12" />}
      <path d={oval(hub, -5)} fill="#1C2A4A" /><path d={oval(hub)} fill={interpolateColors(full, [0, 1], ["#A8581F", "#FF9A3D"])} />
      <path d={[66, 61, 56, 51].map((r) => oval(r * k)).join("")} fill="none" stroke="#5E2A0B" strokeWidth={n1(0.7 + 0.8 * k)} />
      <path d={oval(47 * k, 1)} fill={steel} /><path d={oval(38 * k, 2)} fill="#C9D5EA" strokeWidth="1.300" />
      <path d={oval(hub + 6, lift)} fill="none" strokeWidth={n1(5 + 5 * k)} /><path d={oval(hub + 6, lift)} fill="none" stroke={steel} strokeWidth={n1(2.500 + 3.500 * k)} />
    </g>
  );
};
/** Eight lamps in the front rim of a coil count its charge. */
const CoilLamps: React.FC<{ at: (side: number, front: number) => readonly [number, number]; r: number; full: number; age: number }> = ({ at, r, full, age }) => (
  <g stroke={INK} strokeWidth="1.300">
    {range(8).map((i) => { const a = mix(0.16, Math.PI - 0.16, i / 7); const [x, y] = at(Math.cos(a), Math.sin(a)); return <path key={i} d={ellipse(x, y, r)} fill={interpolateColors(Math.max(1 - soft(age, 2, 14), ramp(full * 8, 6.500 - i, 7.500 - i)), [0, 1], ["#40506F", "#FFD23F"])} />; })}
  </g>
);
/** Sparks that jump off a coil at every stroke: thrown up and out, they fall back in an arc. */
const CoilSparks: React.FC<{ x: number; y: number; hub: number; flat: number; age: number }> = ({ x, y, hub, flat, age: since }) => {
  const age = since * 0.6; // slow motion
  if (age >= 40) return null;
  const k = hub / 72;
  const sparks = range(16).map((i) => {
    const a = mix(-0.25, Math.PI + 0.25, (i + 0.5) / 16);
    const out = 74 + age * mix(1.800, 4.200, pick(i, "gso"));
    const at = (n: number) => { const r = (out - n * 3) * k; const g = age - n * 0.9; return `${n1(x + Math.cos(a) * r)} ${n1(y + Math.sin(a) * r * flat - Math.max(0, g * mix(2.200, 5, pick(i, "gsu")) - g * g * 0.2) * k)}`; };
    return `M${at(0)}L${at(2.200)}`;
  }).join("");
  return <g fill="none" opacity={(soft(age, 0, 4) * (1 - soft(age, 9, 14))).toFixed(3)}><path d={sparks} stroke={INK} strokeWidth={n1(2 + 3 * k)} /><path d={sparks} stroke="#FFD23F" strokeWidth={n1(1 + 1.600 * k)} /></g>;
};
const MARBLE_COLORS = [[COLORS.red, "#8E1712", "#FFC2B8"], [COLORS.yellow, "#B97A0B", "#FFF3CC"], [COLORS.green, "#116238", "#C9F3DA"], ["#8B5BE0", "#4B2A94", "#E5D8FF"]];
const Marble: React.FC<{ i: number; x: number; y: number; r: number; roll: number; lift: number; ground: number }> = ({ i, x, y, r, roll, lift, ground }) => {
  const [body, dark, light] = MARBLE_COLORS[i % MARBLE_COLORS.length];
  return (
    <>
      <ellipse cx={n1(x + r * 0.25)} cy={n1(ground)} rx={n1(r * (1 + lift * 0.012))} ry={n1(r * 0.42)} fill={INK} opacity={(0.42 / (1 + lift * 0.05)).toFixed(2)} />
      <g transform={`translate(${n1(x)} ${n1(y - r)}) scale(${(r / 10).toFixed(3)})`}>
        <circle r="10" fill={body} stroke={INK} strokeWidth="2.300" />
        <path d="M-7.500 4.500A8.700 8.700 0 0 0 8.500 1.500Q3 7 -7.500 4.500Z" fill={dark} />
        <path d="M-7 1Q-2 -7 3 -1T7.500 -3" transform={`rotate(${n1(roll)})`} fill="none" stroke={light} strokeWidth="2.800" />
        <ellipse cx="-3.500" cy="-5" rx="2.600" ry="1.700" fill="#fff" />
      </g>
    </>
  );
};
/** A lattice mast of a power line, foot at 0 0, 60 high. */
const MAST = "M-9 0L-3 -34V-58L0 -63L3 -58V-34L9 0M-7.500 -8L6 -17L-5 -24L4 -31L-3 -36L3 -44L-3 -51L3 -57M7.500 -8L-6 -17L5 -24L-4 -31M-19 -44H19L3 -49H-3ZM-14 -55H14L2 -59H-2Z";

/** Two cables from the coil under the object, down the margins beside the words, to the net; every shock runs through them as a bulge. */
const ShockCables: React.FC<{ board: Board; t: number }> = ({ board: { left, right, words }, t }) => {
  const [top, end] = [words.top + 6, words.bottom + 44];
  const ways = [[-1, left + 7], [1, right - 7]].map(([side, x]) => `M${100 + side * 76} 197C${n1(100 + side * 104)} 200 ${n1(x)} 190 ${n1(x)} ${n1(top + 8)}V${n1(end)}`);
  const laid = EASE.inOut(ramp(t, 2, 24));
  const k = ramp(chargeAt(t + CABLE_WAY).age, 0, CABLE_WAY);
  const clips = [0.12, 0.5, 0.88].map((q) => mix(top, words.bottom, q));
  return (
    <g fill="none">
      {ways.map((d) => <g key={d}><path d={d} pathLength={100} strokeDasharray={`${n1(laid * 100)} 200`} stroke={INK} strokeWidth="6" /><path d={d} pathLength={100} strokeDasharray={`${n1(laid * 100)} 200`} stroke="#E2622B" strokeWidth="3" /></g>)}
      {k > 0 && k < 1 && ways.map((d) => <g key={d} strokeDasharray="9 200" strokeDashoffset={n1(-mix(-9, 100, k))}><path d={d} pathLength={100} stroke={INK} strokeWidth="10" /><path d={d} pathLength={100} stroke="#FFD23F" strokeWidth="6.500" /></g>)}
      {laid > 0.8 && <path opacity={ramp(laid, 0.8, 1)} d={[left + 7, right - 7].map((x) => clips.map((y) => `M${n1(x - 5)} ${n1(y)}h10`).join("")).join("")} stroke={INK} strokeWidth="3" />}
    </g>
  );
};
const HOUSE_PAINTS = ["#F4EBD8", "#F7D9C4", "#DDE9F7"];
const ROOFS = ["#C8432B", "#8E3A2A", "#4A5C86"];
/** Power line and small houses behind the far edge. A ring makes the lamps flare; each house keeps its light once a ring has reached it. */
const FarTown: React.FC<{ t: number; net: Net; view: View; wide: number; masts: number; perGap: number }> = ({ t, net, view, wide, masts: count, perGap }) => {
  const depth = net.from + Math.round((net.to - net.from) / net.cell) * net.cell;
  const spotOf = (q: number) => { const x = q * wide * (depth / EYE); const [px, py, k] = onPage(view, x, depth, 0); return { px, py, k, far: Math.hypot(x, depth - EYE) }; };
  const masts = range(count).map((i) => {
    const spot = spotOf((i + 0.5) / count - 0.5);
    const age = sinceRing(net, t, spot.far);
    const late = 14 + Math.abs(i - (count - 1) / 2) * 3;
    return { ...spot, k: Math.min(0.6, spot.k) * 0.95, lit: age > 900 ? 0 : soft(age, 0, 12) * Math.exp(-Math.max(0, age - 8) / 24), up: grow(t, late, 34) };
  });
  const houses = range((count - 1) * perGap).map((i) => {
    const gap = Math.floor(i / perGap);
    const spot = spotOf((gap + 0.5 + (((i % perGap) + 1) / (perGap + 1)) ** 1.05) / count - 0.5);
    const late = 20 + pick(i, "ghl") * 14;
    return { ...spot, i, k: Math.min(0.62, spot.k * 1.4) * mix(0.85, 1.25, pick(i, "ghs")), up: grow(t, late, 32), light: soft(t - arrivalOf(net, (i * 2 + 1) % 3, spot.far), 0, 22) };
  });
  return (
    <>
      <g fill="none" stroke={INK} opacity={soft(t, 14, 20)}>
        <path d={masts.slice(1).map((next, i) => { const m = masts[i]; return [-44, -55].map((h) => `M${n1(m.px)} ${n1(m.py + h * m.k * m.up)}Q${n1((m.px + next.px) / 2)} ${n1((m.py + next.py) / 2 + (h + 13) * m.k * Math.min(m.up, next.up))} ${n1(next.px)} ${n1(next.py + h * next.k * next.up)}`).join(""); }).join("")} strokeWidth="1" />
        {masts.map(({ px, py, k, up }) => <path key={px} d={MAST} transform={`translate(${n1(px)} ${n1(py + 1)}) scale(${k.toFixed(3)} ${(k * Math.max(0.01, up)).toFixed(3)})`} strokeWidth="2" />)}
      </g>
      {masts.map(({ px, py, k, up, lit }) => up > 0.6 && <g key={px} opacity={ramp(up, 0.6, 0.95).toFixed(3)}>{lit > 0.03 && <circle cx={n1(px)} cy={n1(py - 63 * k)} r={n1(5 + 5 * lit)} fill="#FFB52E" opacity={(0.55 * lit).toFixed(2)} />}<circle cx={n1(px)} cy={n1(py - 63 * k)} r="2.600" fill={interpolateColors(lit, [0, 1], ["#F4F7FF", "#FFD23F"])} stroke={INK} strokeWidth="1.300" /></g>)}
      {houses.map(({ i, px, py, k, up, light }) => up > 0.02 && (
        <g key={i} transform={`translate(${n1(px)} ${n1(py + 1.500)}) scale(${(k * (i % 2 ? 1 : -1)).toFixed(3)} ${(k * up).toFixed(3)})`} stroke={INK} strokeWidth="2.200">
          <path d="M11 -30v-14h6v18" fill="#B65A3C" />
          <path d="M-20 0V-22L0 -40L20 -22V0Z" fill={HOUSE_PAINTS[i % 3]} /><path d="M9 0V-31L20 -22V0Z" fill={INK} stroke="none" opacity="0.13" />
          <path d="M-25 -19L0 -42L25 -19" fill="none" strokeWidth="7" /><path d="M-25 -19L0 -42L25 -19" fill="none" stroke={ROOFS[i % 3]} strokeWidth="3.400" />
          <path d="M-14 -18h9v9h-9ZM5 -18h9v9h-9ZM-3.500 -31h7v7h-7Z" fill={interpolateColors(light, [0, 1], ["#5F6F92", "#FFD23F"])} strokeWidth="1.600" /><path d="M-3 0v-9h6v9" fill="#7A4A2B" strokeWidth="1.600" />
        </g>
      ))}
    </>
  );
};
type Band = { d: number; cells: string[]; cool: string; warm: string; wires: string };
/** The net from the far edge to the near one, in bands of rows that hide each other: one shape for each colour, one for all cords. */
const bandsOf = (run: ReturnType<typeof netOf>, knots: Float32Array, { left, right, foot }: Board, view: View, woven: number, power: number, rowsPerBand: number) => {
  const { net: { cell, half, from, hub }, cols, rows } = run;
  const bands: Band[] = [];
  for (let j = rows - 2; j >= 0; j--) {
    const [far, near] = [from + (j + 1) * cell, from + j * cell];
    const [kf, kn] = [EYE / far, EYE / near];
    if (Math.abs((far + near) / 2 - EYE) > woven || view.sky + (view.sight - 40) * kf > foot + SPARE) continue;
    const last = bands[bands.length - 1];
    const isPastCoil = near < EYE - hub && last?.d >= EYE - hub;
    if (!last || isPastCoil || (rows - 2 - j) % rowsPerBand === 0) bands.push({ d: near, cells: HEAT.map(() => ""), cool: "", warm: "", wires: "" });
    const band = bands[bands.length - 1];
    band.d = near;
    const reach = Math.min(woven, half);
    const a = Math.max(0, Math.floor((Math.max((left - SPARE - 100) / kf, -reach) + half) / cell));
    const b = Math.min(cols - 1, Math.ceil((Math.min((right + SPARE - 100) / kf, reach) + half) / cell));
    const spot = (o: number, i: number, k: number) => `${tenth(100 + (i * cell - half) * k)} ${tenth(view.sky + (view.sight - knots[o]) * k)}`;
    const [back, front]: [string[], string[]] = [[], []];
    for (let i = a; i <= b; i++) { back.push(spot((j + 1) * cols + i, i, kf)); front.push(spot(j * cols + i, i, kn)); }
    let [first, level] = [0, -1];
    for (let q = 0; q <= b - a; q++) {
      const o = j * cols + a + q;
      let next = -1;
      const way = Math.hypot((a + q + 0.5) * cell - half, (far + near) / 2 - EYE);
      if (q < b - a && way >= hub - 2) {
        const [z0, z1, z2, z3] = [knots[o + cols], knots[o + cols + 1], knots[o + 1], knots[o]];
        // a ring gets lower with the root of its way: the colour makes up for that
        const heat = ((z0 + z1 + z2 + z3) / 4) * Math.sqrt(Math.max(1, way / hub)) * power;
        next = 0;
        while (next < HEAT_STEPS.length && heat > HEAT_STEPS[next]) next++;
        // the light comes from behind on the left
        if (z0 + z1 - z2 - z3 + (z0 + z3 - z1 - z2) * 0.6 > 6) band[z0 + z1 + z2 + z3 > 4 ? "warm" : "cool"] += `M${back[q]}L${back[q + 1]}L${front[q + 1]}L${front[q]}Z`;
        band.wires += `M${back[q + 1]}L${back[q]}L${front[q]}`;
      }
      if (next === level) continue;
      if (level >= 0) band.cells[level] += `M${back.slice(first, q + 1).join("L")}L${front.slice(first, q + 1).reverse().join("L")}Z`;
      [first, level] = [q, next];
    }
  }
  return bands;
};
/** A net of cords in space: a coil throws ring after ring into it, marbles jump, a sleeping town behind it gets its light. */
const GridBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen, power } = useSlowFx({ ...fx, duration }, 0.8);
  if (!isOn) return null;
  const board = boardOf(zone, W, H);
  const { isShort, left, right, words } = board;
  const run = netOf(isShort ? "short" : "long");
  const { net } = run;
  const view = viewOf(board, net);
  const { knots, marbles, heightAt } = momentOf(run, t);
  const { full, age } = chargeAt(t);
  const pad = chargeAt(t + CABLE_WAY);
  // the net is woven from the coil outwards
  const bands = bandsOf(run, knots, board, view, EASE.inOut(ramp(t, 0, 34)) * 1300, power, isShort ? 5 : 7);
  const balls = range(isLite ? 6 : MARBLES).map((i) => {
    const [x, d, z] = [marbles[i * 3], marbles[i * 3 + 1], marbles[i * 3 + 2]];
    const drop = 1 - ramp(t, 18 + i * 1.500, 50 + i * 1.500); // they sink onto the finished net
    const floor = heightAt(x, d);
    const [px, py, k] = onPage(view, x, d, z);
    const r = (isShort ? 6.500 : 7) * k * soft(t, 18 + i * 1.500, 16);
    const free = isShort ? py - words.bottom - r * 2 - 6 : 80; // they stay under the words
    const fall = EASE.inOut(drop) * Math.min(80, free);
    return { i, d, x: px, y: py - fall + Math.max(0, -free), r, lift: (z - floor) * k + fall, ground: onPage(view, x, d, floor)[1], roll: x * 10 + d * 4, isIn: t > 18 + i * 1.500 };
  });
  const isFar = ({ d }: Band) => d >= EYE - net.hub;
  const draw = (list: Band[], start: number) => list.map((band, n) => {
    const k = EYE / band.d;
    const until = start + n === 0 ? 1e4 : bands[start + n - 1].d;
    return (
      <React.Fragment key={band.d}>
        {band.cells.map((d, i) => d && <path key={i} d={d} fill={HEAT[i]} />)}
        {band.cool && <path d={band.cool} fill="#0A2566" opacity="0.2" />}
        {band.warm && <path d={band.warm} fill="#D92B12" opacity="0.2" />}
        <path d={band.wires} fill="none" stroke={WIRE} strokeWidth={(0.6 * k).toFixed(2)} />
        {balls.filter(({ d, isIn }) => isIn && d >= band.d && d < until).map(({ i, x, y, r, roll, lift, ground }) => <Marble key={i} {...{ i, x, y, r, roll, lift, ground }} />)}
      </React.Fragment>
    );
  });
  const farBands = bands.filter(isFar);
  const oval = netOval(view);
  const [, hubY] = onPage(view, 0, EYE, 0);
  const edge = !isShort && t > 26 ? range(run.cols).map((i) => onPage(view, i * net.cell - net.half, net.from, knots[i])).filter(([x]) => x > left - SPARE && x < right + SPARE).map(([x, y]) => [x, y] as const) : [];
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}steel`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#56658A" /><stop offset="0.3" stopColor="#DCE5F5" /><stop offset="0.55" stopColor="#8B9ABB" /><stop offset="1" stopColor="#3B486A" /></linearGradient></defs>
      <g transform={board.place}>
        {isShort && <ShockCables board={board} t={t} />}
        <FarTown {...{ t, net, view }} wide={right - left + (isShort ? 20 : 60)} masts={isShort ? 4 : 8} perGap={2} />
        {draw(farBands, 0)}
        <g opacity={soft(t, 0, 16)}><Coil oval={oval} hub={net.hub} lift={plateAt(t)} full={full} steel={`url(#${id}steel)`} /></g>
        {isShort && <g opacity={soft(t, 0, 16)}><Coil oval={PAD} hub={PAD_HUB} lift={plateAt(t + CABLE_WAY) * 0.4} full={pad.full} steel={`url(#${id}steel)`} /></g>}
        {draw(bands.slice(farBands.length), farBands.length)}
        {isShort && <>
          <CoilLamps at={(side, front) => { const [x, y] = onPage(view, side * (net.hub - 3), EYE - front * (net.hub - 3), 0); return [x, y + 1.500]; }} r={1.900} full={full} age={age} />
          <CoilSparks x={100} y={hubY} hub={net.hub} flat={view.sight / EYE} age={age} />
        </>}
        {/* 16:9: the near edge is a rope on pegs */}
        {edge.length > 0 && <g fill="none" opacity={soft(t, 26, 20)}><path d={edge.filter((_, i) => i % 3 === 0).map(([x, y]) => `M${n1(x)} ${n1(y)}l2 6`).join("")} stroke={INK} strokeWidth="3.400" /><path d={open(edge)} stroke={INK} strokeWidth="4.600" /><path d={open(edge)} stroke="#F2B632" strokeWidth="2.200" /></g>}
        <g opacity={soft(t, 6, 16)}>{range(3).map((i) => <ChargeRing key={i} i={i} full={pad.full} age={pad.age} isNear={false} />)}</g>
      </g>
    </Full>
  );
};
/** While the coil fills, rings of field sink down round the object into it; half behind, half in front. */
const ChargeRing: React.FC<{ i: number; full: number; age: number; isNear: boolean }> = ({ i, full, age, isNear }) => {
  if (age < 10 || full <= 0 || full >= 1) return null;
  const k = (full * 1.8 + i / 3) % 1;
  const y = mix(18, 186, k * k);
  const rx = mix(118, 78, k);
  return <path d={`M${n1(100 - rx)} ${n1(y)}A${n1(rx)} ${n1(rx * 0.2)} 0 0 ${isNear ? 0 : 1} ${n1(100 + rx)} ${n1(y)}`} fill="none" stroke={interpolateColors(k, [0, 1], ["#6FA3F7", "#FF8A1F"])} strokeWidth={n1(mix(1.500, 4.500, k))} opacity={(Math.min(1, k * 5, (1 - k) * 8) * ramp(full, 0, 0.2) * (1 - ramp(full, 0.8, 1)) * (isNear ? 0.95 : 0.6)).toFixed(3)} />;
};
/** In front of the object: rings of field, lamps and sparks of the coil it stands on; every stroke throws it up. */
const GridFront: React.FC<ObjectFx> = ({ size, duration, room = ROOM_ON_LONG, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isOn, seen } = useSlowFx({ ...fx, duration }, 0.8);
  if (!isOn) return null;
  const isShort = H > W;
  const now = isShort ? t + CABLE_WAY : t;
  const { full, age } = chargeAt(now);
  const [y, flat] = isShort ? [194, 0.17] : [182, 130 / EYE];
  return (
    <>
      <i id={id} style={{ display: "none" }} />
      <style>{`[data-scene-object]:has(~ #${id}) { translate: 0 ${((-hopAt(now, Math.min(20, room * 0.5)) * size) / 200).toFixed(2)}px; }`}</style>
      <OnObject size={size} opacity={seen}>
        {range(3).map((i) => <ChargeRing key={i} i={i} full={full} age={age} isNear />)}
        <CoilSparks x={100} y={y} hub={PAD_HUB} flat={flat} age={age} />
        <g opacity={soft(t, 2, 16)}><CoilLamps at={(side, front) => [100 + side * (PAD_HUB - 3), y + 2 + front * (PAD_HUB - 3) * flat * (isShort ? 1 : 1.120)]} r={2.800} full={full} age={age} /></g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Ferrofluid */
const OIL = "#0B0D18";
/** One spike as a horn with hollow sides from the foot `x`, `y` (half `b` wide) to its tip `tx`, `ty` further on: body, cool side, warm side, glint. */
const hornOf = (x: number, y: number, tx: number, ty: number, b: number) => {
  const long = Math.hypot(tx, ty);
  const [nx, ny] = long > 0.5 ? [ty / long, -tx / long] : [-1, 0]; // to the left of the axis
  const at = (along: number, side: number) => `${n1(x + tx * along + nx * b * side)} ${n1(y + ty * along + ny * b * side)}`;
  if (long < 2) return { body: "", cool: "", warm: "", glint: "" };
  return {
    body: `M${at(0, 1)}C${at(0.05, 0.52)} ${at(0.46, 0.2)} ${at(0.97, 0.07)}Q${at(1.03, 0)} ${at(0.97, -0.07)}C${at(0.46, -0.2)} ${at(0.05, -0.52)} ${at(0, -1)}A${n1(b)} ${n1(b * 0.42)} ${n1((Math.atan2(ny, nx) * 180) / Math.PI)} 0 1 ${at(0, 1)}Z`,
    cool: `M${at(0.07, 0.62)}C${at(0.14, 0.34)} ${at(0.5, 0.15)} ${at(0.93, 0.05)}C${at(0.5, 0.05)} ${at(0.2, 0.12)} ${at(0.04, 0.24)}Z`,
    warm: `M${at(0.05, -0.68)}C${at(0.12, -0.42)} ${at(0.45, -0.19)} ${at(0.84, -0.08)}C${at(0.45, -0.1)} ${at(0.18, -0.26)} ${at(0.03, -0.42)}Z`,
    glint: long > 9 ? `M${at(0.2, 0.21)}L${at(0.44, 0.11)}` : "",
  };
};
type Horn = ReturnType<typeof hornOf>;
/** Many horns as four paths; what is drawn later lies in front. */
const Horns: React.FC<{ horns: Horn[]; id: string }> = ({ horns, id }) => {
  const all = (part: keyof Horn) => horns.map((h) => h[part]).join("");
  if (!all("body")) return null;
  return <><path d={all("body")} fill={OIL} stroke={OIL} strokeWidth="0.800" /><path d={all("cool")} fill={`url(#${id}cool)`} /><path d={all("warm")} fill={`url(#${id}warm)`} /><path d={all("glint")} fill="none" stroke="#fff" strokeWidth="1.200" /></>;
};
/** Rows of a dish from back to front: every spike leans away from the core, along the field. */
const rowsOf = (spikes: Spike[], heights: Float32Array, { half, tilt }: { half: number; tilt: number }, rows: number, isIn: (s: Spike) => boolean) => {
  const out: Horn[][] = range(rows).map(() => []);
  spikes.forEach((s, i) => {
    if (!isIn(s)) return;
    const h = heights[i];
    const row = Math.min(rows - 1, Math.max(0, Math.floor(((half - s.d) / (half * 2)) * rows)));
    const lean = 0.3 * h * (Math.hypot(s.x, s.d) / half);
    out[row].push(hornOf(s.x, -s.d * tilt, Math.cos(s.angle) * lean, -h - Math.sin(s.angle) * lean * tilt, s.wide * mix(0.4, 0.53, Math.min(1, h / 14))));
  });
  return out;
};
const OilColors: React.FC<{ id: string; half: number }> = ({ id, half }) => (
  <>
    <linearGradient id={`${id}cool`} gradientUnits="userSpaceOnUse" x1={-half} x2={half}><stop offset="0" stopColor="#46D7F0" /><stop offset="0.3" stopColor="#4F86FF" /><stop offset="0.6" stopColor="#8E6BFF" /><stop offset="1" stopColor="#D56BF0" /></linearGradient>
    <linearGradient id={`${id}warm`} gradientUnits="userSpaceOnUse" x1={-half} x2={half}><stop offset="0" stopColor="#7A5BE8" /><stop offset="0.45" stopColor="#E0569E" /><stop offset="1" stopColor="#FFA23E" /></linearGradient>
    <linearGradient id={`${id}pool`} gradientUnits="userSpaceOnUse" x1={-half} x2={half}><stop offset="0" stopColor="#26345E" /><stop offset="0.35" stopColor={OIL} /><stop offset="0.7" stopColor="#151430" /><stop offset="1" stopColor="#4A2A5E" /></linearGradient>
  </>
);
/** Black mirror of oil in a glass dish, middle at 0 0. While it is still flat, long reflections drift over it. */
const OilPool: React.FC<{ id: string; half: number; tilt: number; t: number; calm: number }> = ({ id, half, tilt, t, calm }) => {
  const shimmer = range(7).map((i) => { const k = pick(i, "fpy") * 1.5 - 0.75; const w = half * Math.sqrt(1 - k * k) * mix(0.2, 0.55, pick(i, "fpw")); const x = (pick(i, "fpx") - 0.5) * half * 0.9 + Math.sin(t * 0.04 + i * 2) * 7; return `M${n1(x - w)} ${n1(k * half * tilt)}Q${n1(x)} ${n1(k * half * tilt + 2.5 * Math.sin(t * 0.06 + i))} ${n1(x + w)} ${n1(k * half * tilt)}`; }).join("");
  return (
    <>
      <path d={ellipse(0, 3, half + 7, half * tilt + 5)} fill="#BFD0EE" stroke={INK} strokeWidth="2.400" />
      <path d={ellipse(0, 0, half + 7, half * tilt + 4)} fill="#EAF2FF" stroke={INK} strokeWidth="2" />
      <path d={ellipse(0, 1.500, half, half * tilt)} fill={`url(#${id}pool)`} stroke={INK} strokeWidth="1.600" />
      <path d={shimmer} fill="none" stroke="#8FB4FF" strokeWidth="1.800" opacity={(0.25 + 0.55 * calm).toFixed(3)} />
      <path d={`M${n1(-half * 0.96)} ${n1(half * tilt * 0.34)}A${n1(half)} ${n1(half * tilt)} 0 0 0 ${n1(-half * 0.42)} ${n1(half * tilt * 0.93)}`} fill="none" stroke="#fff" strokeWidth="2" opacity="0.75" />
    </>
  );
};
const PART_SHAPES: Record<(typeof PARTS)[number]["kind"], React.ReactNode> = {
  nut: <><path d="M-8 0L-4 -7H4L8 0L4 7H-4ZM-3.400 0a3.400 3.400 0 1 0 6.800 0a3.400 3.400 0 1 0 -6.800 0Z" fill="#C5D0E6" fillRule="evenodd" /><path d="M-5 -4.500H3" stroke="#fff" strokeWidth="1.300" /></>,
  washer: <path d={ellipse(0, 0, 7.500) + ellipse(0, 0, 3.500)} fill="#DCE5F5" fillRule="evenodd" />,
  screw: <><path d="M-4 -2.200H12L15 0L12 2.200H-4Z" fill="#AEBBD6" /><path d="M0 -2.200l2 4.400M4 -2.200l2 4.400M8 -2.200l2 4.400" strokeWidth="1.100" /><path d="M-9 -5.500q5 0 5 3.300v4.400q0 3.300 -5 3.300Z" fill="#E6EDF9" /></>,
  clip: <g fill="none"><path d="M9 -3H-6a3.500 3.500 0 0 0 0 7H8a5 5 0 0 0 0 -10H-8" strokeWidth="4" /><path d="M9 -3H-6a3.500 3.500 0 0 0 0 7H8a5 5 0 0 0 0 -10H-8" stroke="#F0644E" strokeWidth="1.700" /></g>,
  key: <><path d="M-1 -1.800H14V5H11V1.800H8.500V4H6V1.800H-1Z" fill="#E9B23C" /><path d={ellipse(-6, 0, 6) + ellipse(-7, 0, 2.300)} fill="#F6D27A" fillRule="evenodd" /></>,
};
/** A dish on its magnet with the iron cone in the middle: spikes in the pool, and fluid that climbs the spiral edge. */
const FerroTower: React.FC<{ id: string; t: number; lamps: number; isLite: boolean; rows: number }> = ({ id, t, lamps, isLite, rows: count }) => {
  const heights = heightsAt(t);
  const field = fieldAt(t);
  const rows = rowsOf(poolSpikes, heights.pool, POOL, count, (s) => !isLite || Math.hypot(s.x, s.d) < POOL.half * 0.7);
  const middle = count >> 1;
  const edge = edgeSpikes.map((s, i) => {
    const h = heights.edge[i];
    const [c, back] = [Math.cos(s.angle), Math.sin(s.angle)];
    return { up: s.up, back, horn: hornOf(c * s.r, s.y - back * s.r * POOL.tilt, c * h, -0.38 * h - back * h * POOL.tilt, mix(6, 3.200, s.up)) };
  });
  const turns = (isBack: boolean) => range(CONE.turns).map((n) => edge.filter((s) => s.back > 0 === isBack && Math.min(CONE.turns - 1, Math.floor(s.up * CONE.turns)) === n).map(({ horn }) => horn));
  const ridge = (isBack: boolean) => { let d = ""; let isDown = false; for (let i = 0; i <= 300; i++) { const { r, angle, y } = coneAt(i / 300); const s = Math.sin(angle); if (s > 0 !== isBack) { isDown = false; continue; } d += `${isDown ? "L" : "M"}${n1(Math.cos(angle) * (r + 1.500))} ${n1(y - s * r * POOL.tilt)}`; isDown = true; } return d; };
  const coil = { rx: 124, top: 12, high: 42 };
  return (
    <>
      <path d={ellipse(4, coil.top + coil.high + 22, 158, 13)} fill={INK} opacity="0.2" />
      {/* the electromagnet: copper between two iron plates */}
      <g stroke={INK} strokeWidth="2.400">
        <path d={`M-140 ${coil.top + coil.high}v9a140 25 0 0 0 280 0v-9a140 25 0 0 1 -280 0Z`} fill="#56658A" /><path d={ellipse(0, coil.top + coil.high, 140, 25)} fill="#8D9BBB" />
        <path d={`M${-coil.rx} ${coil.top}v${coil.high}a${coil.rx} 23 0 0 0 ${coil.rx * 2} 0v${-coil.high}Z`} fill={`url(#${id}copper)`} />
        <path d={range(9).map((i) => `M${-coil.rx} ${coil.top + 4 + i * 4.700}a${coil.rx} 23 0 0 0 ${coil.rx * 2} 0`).join("")} fill="none" stroke="#7A3510" strokeWidth="1.500" />
        <path d={`M${-coil.rx + 16} ${coil.top + 30}q20 9 40 12`} fill="none" stroke="#FFD9B0" strokeWidth="3" opacity="0.8" />
      </g>
      {range(9).map((i) => { const a = mix(-1.050, 1.050, i / 8); const lit = ramp(field * 9 - i, 0, 0.9); return <circle key={i} cx={n1(Math.sin(a) * 140)} cy={n1(coil.top + coil.high + 5 + Math.cos(a) * 25)} r="3.200" fill={interpolateColors(lit, [0, 1], ["#2C3752", i > 6 ? COLORS.red : i > 4 ? "#FFB52E" : "#3FD07A"])} stroke={INK} strokeWidth="1.400" opacity={lamps} />; })}
      <OilPool id={id} half={POOL.half} tilt={POOL.tilt} t={t} calm={1 - field} />
      {rows.slice(0, middle).map((horns, i) => <Horns key={i} horns={horns} id={id} />)}
      {/* cone: mirror image in the oil, far side of the edge, body, near side of the edge */}
      <path d={`M${-CONE.foot} 4Q0 14 ${CONE.foot} 4L8 26H-8Z`} fill="#5C6E9C" opacity={(0.5 * (1 - field)).toFixed(3)} />
      {turns(true).map((horns, i) => <Horns key={i} horns={horns} id={id} />)}
      <path d={ridge(true)} fill="none" stroke={INK} strokeWidth="3.600" />
      <path d={`M${-CONE.foot} 0Q${-CONE.foot * 0.42} ${-CONE.high * 0.55} ${-CONE.tip} ${-CONE.high}Q0 ${-CONE.high - 5} ${CONE.tip} ${-CONE.high}Q${CONE.foot * 0.42} ${-CONE.high * 0.55} ${CONE.foot} 0A${CONE.foot} ${n1(CONE.foot * POOL.tilt)} 0 0 1 ${-CONE.foot} 0Z`} fill={`url(#${id}iron)`} stroke={INK} strokeWidth="2.200" />
      <path d={ridge(false)} fill="none" stroke={INK} strokeWidth="5" /><path d={ridge(false)} fill="none" stroke="#A9B8D8" strokeWidth="1.500" />
      {turns(false).reverse().map((horns, i) => <Horns key={i} horns={horns} id={id} />)}
      {PARTS.map((part) => {
        const at = partAt(part, t);
        return at && (
          <g key={part.i} transform={`translate(${n1(at.x)} ${n1(at.y)})`} stroke={INK} strokeWidth="1.900" opacity={at.seen}>
            {at.hit > 0.01 && <path opacity={at.hit.toFixed(3)} d={range(5).map((q) => { const a = q * 0.6 - 1.200 + (part.side < 0 ? Math.PI : 0); return `M${n1(Math.cos(a) * 12)} ${n1(Math.sin(a) * 12)}L${n1(Math.cos(a) * (13 + 8 * at.hit))} ${n1(Math.sin(a) * (13 + 8 * at.hit))}`; }).join("")} stroke={COLORS.red} strokeWidth="2.400" />}
            <g transform={`rotate(${n1(at.turn)}) scale(1.100)`}>{PART_SHAPES[part.kind]}</g>
          </g>
        );
      })}
      {rows.slice(middle).map((horns, i) => <Horns key={i} horns={horns} id={id} />)}
    </>
  );
};
/** Oil full of iron stands in a dish round the object and, below, round an iron cone. The magnets go on: it grows spikes and climbs. */
const FerroBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.85);
  if (!isOn) return null;
  const board = boardOf(zone, W, H);
  const { isShort } = board;
  const stands = standsOf(board, 326, 228, 4);
  const k = stands.k;
  const ground = stands.ground - 94 * k;
  const come = grow(t, 0, 30);
  const crown = rowsOf(crownSpikes, heightsAt(t).crown, CROWN, 12, (s) => s.d >= 0).slice(0, 7);
  return (
    <Full opacity={seen}>
      <defs>
        <OilColors id={id} half={POOL.half} />
        <linearGradient id={`${id}copper`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#8A3F14" /><stop offset="0.24" stopColor="#F2A263" /><stop offset="0.5" stopColor="#C8662A" /><stop offset="1" stopColor="#7A3510" /></linearGradient>
        <linearGradient id={`${id}iron`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#47546F" /><stop offset="0.34" stopColor="#DDE5F4" /><stop offset="0.6" stopColor="#8794B2" /><stop offset="1" stopColor="#36415C" /></linearGradient>
      </defs>
      <g transform={board.place}>
        {stands.x.map((x, i) => <g key={x} transform={`translate(${n1(x + (isShort ? 0 : (i ? 1 : -1) * (1 - come) * 320))} ${n1(ground + (isShort ? (1 - come) * 210 : 0))}) scale(${k.toFixed(3)})`}><FerroTower id={id} t={t} lamps={come} isLite={isLite} rows={isShort ? 15 : 8} /></g>)}
        <g transform="translate(100 193)" opacity={soft(t, 0, 16)}>
          <OilPool id={id} half={CROWN.half} tilt={CROWN.tilt} t={t + 40} calm={1 - fieldAt(t)} />
          {crown.map((horns, i) => <Horns key={i} horns={horns} id={id} />)}
          {/* iron island the object stands on */}
          <path d={ellipse(0, 1, CROWN.core, CROWN.core * CROWN.tilt + 1)} fill="#4B5877" stroke={INK} strokeWidth="2" /><path d={ellipse(0, -2, CROWN.core, CROWN.core * CROWN.tilt)} fill="#C5D0E6" stroke={INK} strokeWidth="1.800" />
          <path d={`M${-CROWN.core + 9} -3Q-40 -11 0 -11.500`} fill="none" stroke="#fff" strokeWidth="1.800" />
        </g>
      </g>
    </Full>
  );
};
const FerroFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useSlowFx({ ...fx, duration }, 0.85);
  if (!isOn || t < FIELD_ON) return null;
  const crown = rowsOf(crownSpikes, heightsAt(t).crown.map((h) => h * 0.62), CROWN, 12, (s) => s.d < 0).slice(6);
  return (
    <OnObject size={size} opacity={seen}>
      <defs><OilColors id={id} half={CROWN.half} /></defs>
      <g transform="translate(100 193)">{crown.map((horns, i) => <Horns key={i} horns={horns} id={id} />)}</g>
    </OnObject>
  );
};

/* ------------------------------------------------------------------ Hologram */
const HOLO = { ink: "#0B57C9", line: "#0FA6E8", pale: "#BDF3FF", deep: "#0A2A66", hot: "#FF8A1F" };
const SCAN = { foot: 201, top: -12, half: 96 }; // the space round the object that is written
const scanY = (k: number) => mix(SCAN.foot, SCAN.top, k);
/** Six tones of a face in light: hologram colours that turn into real paint. */
const litPaint = (paint: string, light: number, real: number) => interpolateColors(real, [0, 1], [interpolateColors(light, [0, 1], ["#2E8FDD", "#C9F6FF"]), interpolateColors(light, [0, 0.55, 1], [interpolateColors(0.42, [0, 1], [paint, "#3A2A5C"]), paint, interpolateColors(0.16, [0, 1], [paint, "#FFFFFF"])])]);
/** Table with a town on it, top middle at 0 0: the light writes the town, the second pass makes it real. */
const HoloTable: React.FC<{ id: string; t: number; turn: number; isLite: boolean }> = ({ id, t, turn, isLite }) => {
  const written = writtenAt(t);
  const solid = solidAt(t);
  const plane = written * TOWN_TOP;
  const realFrom = mix(TOWN_TOP - 2, -6, solid);
  const town = townAt(turn, plane).filter(({ key }) => !isLite || key < 17);
  const on = soft(t, 8, 18);
  const [writing, turning] = [headLightAt(t), realLightAt(t)];
  const isWriting = t < (BUILD.to + SOLID.from) / 2;
  const ring = (y: number, rx: number, isNear: boolean) => `M${-rx} ${n1(-y)}A${rx} ${n1(rx * TILT)} 0 0 ${isNear ? 0 : 1} ${rx} ${n1(-y)}`;
  const spot = (r: number, a: number) => `${n1(Math.cos(a + turn) * r)} ${n1(-Math.sin(a + turn) * -r * TILT)}`;
  const pin = 58 + 3 * Math.sin(t * 0.06);
  return (
    <>
      <path d={ellipse(0, 86, 128, 15)} fill={INK} opacity="0.22" />
      <g stroke={INK} strokeWidth="2.600">
        <path d="M-96 26L-112 78a112 17 0 0 0 224 0L96 26Z" fill={`url(#${id}case)`} />
        <path d="M-109 70a112 17 0 0 0 218 0" fill="none" stroke="#6FA3F7" strokeWidth="2" />
        <path d="M-150 0v13a150 33 0 0 0 300 0v-13Z" fill={`url(#${id}case)`} />
        <path d={ellipse(0, 0, 150, 33)} fill="#16305F" /><path d={ellipse(0, 0, 139, 30)} fill="#0B1C42" strokeWidth="1.500" />
      </g>
      {/* panel in the foot: buttons, vents and a small curve of the light */}
      <rect x="-46" y="51" width="92" height="28" rx="4" fill="#0A1733" stroke={INK} strokeWidth="2" />
      <path d={open(range(29).map((i) => [-40 + i * 1.700, 65 - Math.sin(i * 0.62 - t * 0.13) * 7 * on * Math.sin((i / 28) * Math.PI)] as const))} fill="none" stroke="#5CE1FF" strokeWidth="1.900" />
      {[[COLORS.red, 1 - on], [COLORS.yellow, 0.25 + 0.75 * writing], ["#3FD07A", written]].map(([c, k], i) => <circle key={i} cx={17 + i * 10.500} cy="65" r="3.600" fill={String(c)} fillOpacity={0.3 + 0.7 * Number(k)} stroke="#CFE0FF" strokeWidth="0.900" />)}
      <path d="M-88 50l-4 16M-80 52l-4 16M-72 53l-3 16M88 50l4 16M80 52l4 16M72 53l3 16" stroke="#081226" strokeWidth="3" />
      {/* lights in the rim run round while the town is written */}
      {range(15).map((i) => { const a = mix(-1.250, 1.250, i / 14); const lit = mix(0.7, ramp(Math.sin(i * 0.9 - t * 0.13), -0.2, 0.9), Math.max(writing, turning)); return <ellipse key={i} cx={n1(Math.sin(a) * 149)} cy={n1(7 + Math.cos(a) * 32.500)} rx={n1(1 + 3 * Math.cos(a))} ry="2.700" fill={interpolateColors(lit * on, [0, 1], ["#1F3C78", interpolateColors(solid, [0, 1], ["#5CE1FF", "#FFC04D"])])} />; })}
      {/* map: rings, roads and a river */}
      <g fill="none" opacity={on}>
        <path d={[34, 70, 104, 128].map((r) => ellipse(0, 0, r, r * TILT)).join("") + range(12).map((i) => `M${spot(34, (i / 12) * 6.283)}L${spot(128, (i / 12) * 6.283)}`).join("")} stroke="#2B7BD8" strokeWidth="1.200" opacity="0.75" />
        <path d={`M${spot(126, 2.500)}Q${spot(70, 2.100)} ${spot(18, 1.100)}T${spot(126, 0.150)}`} stroke="#1D8CE8" strokeWidth="7" /><path d={`M${spot(126, 2.500)}Q${spot(70, 2.100)} ${spot(18, 1.100)}T${spot(126, 0.150)}`} stroke="#7FE4FF" strokeWidth="1.200" strokeDasharray="9 7" strokeDashoffset={n1(-t * 0.4)} />
        <path d={ellipse(0, 0, 87, 87 * TILT)} stroke="#4C6AA8" strokeWidth="4.500" /><path d={ellipse(0, 0, 87, 87 * TILT)} stroke="#FFE27A" strokeWidth="2.200" strokeDasharray="4 17" strokeDashoffset={n1(-t * 0.9)} opacity={written.toFixed(2)} />
      </g>
      <path d={`M-128 0L-146 ${-TOWN_TOP - 22}H146L128 0A128 ${128 * TILT} 0 0 1 -128 0Z`} fill={`url(#${id}beam)`} opacity={(on * (1 - 0.75 * solid)).toFixed(3)} />
      {writing + turning > 0 && <path d={ring(isWriting ? plane : realFrom, 128, false)} fill="none" stroke={isWriting ? HOLO.line : HOLO.hot} strokeWidth="2.200" opacity={(0.85 * Math.max(writing, turning)).toFixed(3)} />}
      {town.map(({ key, faces, far }) => {
        if (!faces.length) return null;
        const real = ramp(solid, 0.15 + far / 260, 0.4 + far / 260);
        const tones = new Map<string, string>();
        faces.filter((f) => !f.isWindow).forEach((f) => { const c = litPaint(f.paint, Math.round(f.light * 40) / 40, real); tones.set(c, (tones.get(c) ?? "") + f.d); });
        const glass = faces.filter((f) => f.isWindow).map((f) => f.d).join("");
        return (
          <g key={key} stroke={interpolateColors(real, [0, 1], [HOLO.ink, INK])} strokeWidth={mix(1.100, 0.850, real)} fillOpacity={mix(0.78, 1, real)}>
            {[...tones].map(([c, d]) => <path key={c} d={d} fill={c} />)}
            {glass && <path d={glass} fill={interpolateColors(real, [0, 1], ["#EFFFFF", "#FFC93D"])} strokeWidth="0.700" />}
          </g>
        );
      })}
      {writing + turning > 0 && <g fill="none" opacity={Math.max(writing, turning).toFixed(3)}><path d={ring(isWriting ? plane : realFrom, 128, true)} stroke={isWriting ? HOLO.line : HOLO.hot} strokeWidth="6" opacity="0.35" /><path d={ring(isWriting ? plane : realFrom, 128, true)} stroke={isWriting ? "#E9FEFF" : "#FFE7B0"} strokeWidth="2.200" /></g>}
      {/* the place you are looking for */}
      {written >= 1 && <g transform={`translate(${n1(Math.cos(turn) * 40 + Math.sin(turn) * 10)} ${n1((-Math.sin(turn) * 40 + Math.cos(turn) * 10) * TILT - 14 - pin)}) scale(${grow(t, 78, 34).toFixed(3)})`}><path d="M0 0C-3 -8 -10 -12 -10 -20A10 10 0 0 1 10 -20C10 -12 3 -8 0 0Z" fill={interpolateColors(solid, [0, 1], ["#25B7F0", COLORS.red])} stroke={INK} strokeWidth="2.200" /><circle cy="-20" r="3.800" fill="#fff" stroke={INK} strokeWidth="1.600" /></g>}
    </>
  );
};
const HoloBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 1);
  if (!isOn) return null;
  const board = boardOf(zone, W, H);
  const { isShort, room } = board;
  const stands = standsOf(board, isShort ? 306 : 340, 228, 6);
  const k = stands.k;
  const come = grow(t, 0, 30);
  const ground = stands.ground - 92 * k + (isShort ? (1 - come) * 230 : 0);
  const top = Math.max(-room + 8, SCAN.top - 14);
  const fan = soft(t, 4, 24) * (1 - 0.7 * soft(t, SOLID.to - 16, 26));
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}case`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#122348" /><stop offset="0.22" stopColor="#3C5C9E" /><stop offset="0.5" stopColor="#1D3568" /><stop offset="1" stopColor="#0C1734" /></linearGradient>
        <linearGradient id={`${id}beam`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5CD6FF" stopOpacity="0" /><stop offset="1" stopColor="#2FB4F5" stopOpacity="0.5" /></linearGradient>
      </defs>
      <g transform={board.place}>
        {stands.x.map((x, i) => <g key={x} transform={`translate(${n1(x + (isShort ? 0 : (i ? 1 : -1) * (1 - come) * 320))} ${n1(ground)}) scale(${k.toFixed(3)})`}><HoloTable id={id} t={t} turn={0.35 + t * 0.0085 + i * 2.4} isLite={isLite} /></g>)}
        {/* plate under the object with its lens */}
        <g stroke={INK} opacity={soft(t, 0, 16)}><path d={ellipse(100, 195, 86, 10.500)} fill="#2C4A8C" strokeWidth="2.300" /><path d={ellipse(100, 194.500, 76, 8.500)} fill="#13265A" strokeWidth="1.400" /><path d={[58, 40, 24].map((r) => ellipse(100, 194.500, r, r * 0.112)).join("")} fill="none" stroke={interpolateColors(solidAt(t), [0, 1], ["#5CE1FF", "#FFC04D"])} strokeWidth="1.300" /><path d={ellipse(100, 194.500, 14, 2.200)} fill="#EFFFFF" stroke="none" opacity={fan.toFixed(3)} /></g>
        {/* fan of light out of the plate, dust rises in it */}
        <g opacity={fan.toFixed(3)}>
          <path d={`M22 192L-6 ${n1(top)}H206L178 192Z`} fill={`url(#${id}beam)`} />
          <path d={range(9).map((i) => { const k9 = i / 8; return `M${n1(mix(30, 170, k9))} 190L${n1(mix(2, 198, k9))} ${n1(top + 24)}`; }).join("")} stroke={HOLO.line} strokeWidth="0.900" opacity="0.4" />
          <path d={range(26).map((i) => { const up = (pick(i, "hdy") + t * mix(0.004, 0.009, pick(i, "hdv"))) % 1; const x = mix(26, 174, pick(i, "hdx")); return ellipse(100 + (x - 100) * mix(1, 1.300, up) + Math.sin(t * 0.05 + i) * 2, mix(188, top + 16, up), mix(0.8, 1.900, pick(i, "hdr")) * Math.sin(up * Math.PI)); }).join("")} fill={HOLO.ink} opacity="0.7" />
        </g>
      </g>
    </Full>
  );
};
/** The projector plate, the light that writes the object, the ruler, and the filter that turns the object itself into light. */
const HoloFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useSlowFx({ ...fx, duration }, 1);
  if (!isOn) return null;
  const written = writtenAt(t);
  const solid = solidAt(t);
  const px = (v: number) => ((v * size) / 200).toFixed(2);
  // a filter works on whole pixels only: the stripes are drawn on two neighbouring rows and blended, so that they glide;
  // one bar is doubled six times, because a tile changes its height by a pixel while the object moves
  const pitch = Math.max(3, Math.round((5 * size) / 200));
  const glide = ((t * 0.35 * size) / 200) % pitch;
  const row = Math.round((-60 * size) / 200);
  const next = glide % 1;
  const [head, real] = [scanY(written), mix(SCAN.top, SCAN.foot + 8, solid)];
  const slips = slipsAt(t);
  const area = { x: px(-60), width: px(320) };
  const bars = (count: number) => ({ ...area, y: row, height: pitch * (count + 1) + 1 }); // room for so many bars
  const from = Math.max(SCAN.top - 40, written >= 1 ? SCAN.top - 40 : head);
  const holoTop = t < SOLID.from ? from : Math.max(from, real);
  const bands = slips ? slips.map((dx, i) => ({ dx, y: mix(holoTop, 216, i / 5), high: (216 - holoTop) / 5 })) : [{ dx: 0, y: holoTop, high: Math.max(0.5, 216 - holoTop) }];
  const light = Math.max(headLightAt(t), realLightAt(t));
  const isWriting = t < (BUILD.to + SOLID.from) / 2;
  const isTurningReal = !isWriting;
  const beat = 0.5 + 0.5 * Math.sin(t * 0.11);
  const dash = range(LAYERS / 4 + 1).map((i) => { const y = scanY((i * 4) / LAYERS); return `M210 ${n1(y)}h${i % 5 ? 6 : 11}`; }).join("");
  const y = isTurningReal ? real : head;
  const color = isTurningReal ? HOLO.hot : HOLO.line;
  const sparks = light > 0 ? range(18).map((i) => { const age = (t * 0.032 + pick(i, "hsa")) % 1; const x = 100 + (pick(i + Math.floor(t * 0.032 + pick(i, "hsa")) * 18, "hsx") - 0.5) * 170; const way = isTurningReal ? -1 : 1; return `M${n1(x)} ${n1(y - way * (4 + age * 26))}v${n1(-way * 6 * swell(age) - 0.01)}`; }).join("") : "";
  return (
    <>
      <i id={id} style={{ display: "none" }} />
      {/* the hero object itself is shown as light: blue, striped, with a bright rim, and only as far as it is written */}
      {solid < 1 && <style>{`[data-scene-object]:has(~ #${id}) { filter: url(#${id}holo); }`}</style>}
      <OnObject size={size} opacity={seen}>
        <defs>
          <filter id={`${id}holo`} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" {...area} y={px(-60)} height={px(290)} colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" values="0.25 0.5 0.1 0 -0.02  0.17 0.38 0.08 0 0.34  0.05 0.12 0.03 0 0.8  0 0 0 0.92 0" result="blue" />
            <feFlood {...area} y={row} height={Math.max(1, Math.round(pitch * 0.34))} floodColor="#EFFFFF" floodOpacity="0.62" result="bar" />
            <feOffset in="bar" dy={Math.floor(glide)} {...bars(1)} result="upper" /><feOffset in="bar" dy={Math.floor(glide) + 1} {...bars(1)} result="lower" />
            <feComposite in="upper" in2="lower" operator="arithmetic" k1="0" k2={(1 - next).toFixed(3)} k3={next.toFixed(3)} k4="0" {...bars(1)} result="rows0" />
            {range(6).flatMap((i) => [
              <feOffset key={`copy${i}`} in={`rows${i}`} dy={pitch * 2 ** i} {...bars(2 ** (i + 1))} result={`copy${i}`} />,
              <feMerge key={`rows${i}`} {...bars(2 ** (i + 1))} result={`rows${i + 1}`}><feMergeNode in={`rows${i}`} /><feMergeNode in={`copy${i}`} /></feMerge>,
            ])}
            <feComposite in="rows6" in2="SourceAlpha" operator="in" result="stripes" />
            <feMorphology in="SourceAlpha" operator="dilate" radius={px(1.300)} result="wide" />
            <feFlood floodOpacity="0" result="none" /><feFlood floodColor="#18B4F2" result="cyan" /><feComposite in="cyan" in2="wide" operator="in" result="rim" />
            <feMerge result="light"><feMergeNode in="rim" /><feMergeNode in="blue" /><feMergeNode in="stripes" /></feMerge>
            {bands.map(({ dx, y: by, high }, i) => <feOffset key={i} in="light" dx={px(dx)} {...area} y={px(by)} height={px(high + 0.1)} result={`band${i}`} />)}
            {t >= SOLID.from && <feOffset in="SourceGraphic" {...area} y={px(-60)} height={px(real + 60)} result="real" />}
            <feMerge>{bands.map((_, i) => <feMergeNode key={i} in={t < BUILD.from ? "none" : `band${i}`} />)}{t >= SOLID.from && <feMergeNode in="real" />}</feMerge>
          </filter>
          <linearGradient id={`${id}sheet`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.5" /><stop offset="1" stopColor={color} stopOpacity="0.08" /></linearGradient>
        </defs>
        {/* plate with its lens */}
        <g stroke={INK} strokeWidth="2.300" opacity={soft(t, 0, 16)}>
          <path d="M14 197v5a86 9 0 0 0 172 0v-5a86 9 0 0 1 -172 0Z" fill="#21386C" />
          <path d="M14 197a86 9 0 0 0 172 0" fill="none" stroke={interpolateColors(solid, [0, 1], ["#5CE1FF", "#FFC04D"])} strokeWidth="2.400" />
          {range(11).map((i) => { const a = mix(-1.200, 1.200, i / 10); return <circle key={i} cx={n1(100 + Math.sin(a) * 86)} cy={n1(201 + Math.cos(a) * 9)} r="1.900" fill={interpolateColors(ramp(written * 11, i, i + 1), [0, 1], ["#0A1733", interpolateColors(solid, [0, 1], ["#5CE1FF", "#FFC04D"])])} strokeWidth="1" />; })}
        </g>
        {light > 0 && <g opacity={light.toFixed(3)}>
          {isWriting && <path d={`M97 203L${100 - SCAN.half} ${n1(y)}H${100 + SCAN.half}L103 203Z`} fill={`url(#${id}sheet)`} opacity="0.5" />}
          <path d={`M${100 - SCAN.half} ${n1(y)}H${100 + SCAN.half}`} stroke={color} strokeWidth="7" opacity="0.32" /><path d={`M${100 - SCAN.half} ${n1(y)}H${100 + SCAN.half}`} stroke={color} strokeWidth="3.200" /><path d={`M${106 - SCAN.half} ${n1(y)}H${94 + SCAN.half}`} stroke="#fff" strokeWidth="1.300" />
          <path d={sparks} stroke={color} strokeWidth="2" fill="none" />
          <path d={[-1, 1].map((side) => ellipse(100 + side * SCAN.half, y, 3.600)).join("")} fill="#fff" stroke={color} strokeWidth="2.200" />
        </g>}
        {/* corners of the space that is written, and a ruler with the height reached */}
        <g fill="none" stroke={HOLO.ink} strokeWidth="2.400" opacity={(soft(t, 6, 18) * (1 - soft(t, SOLID.to, 24))).toFixed(3)}>
          <path d={`M-4 ${SCAN.top + 16}v-14h14M204 ${SCAN.top + 16}v-14h-14M-4 172v14h10M204 172v14h-10`} opacity={(0.65 + 0.35 * beat).toFixed(3)} />
          <path d={`M210 ${SCAN.foot}V${SCAN.top}${dash}`} strokeWidth="1.500" />
          <path d={`M210 ${SCAN.foot}V${n1(isTurningReal ? real : head)}`} stroke={color} strokeWidth="3.400" />
          <g transform={`translate(214 ${n1(y)})`}><path d="M0 0L9 -8.500H41V8.500H9Z" fill={isTurningReal || solid >= 1 ? HOLO.hot : HOLO.ink} stroke={INK} strokeWidth="1.900" /><text x="25" y="5" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="14" fill="#fff" stroke="none">{`${Math.round((t > SOLID.from ? solid : written) * 100)}%`}</text></g>
        </g>
        {/* it stands: one ring runs out over the plate */}
        {t > SOLID.to - 8 && t < SOLID.to + 60 && range(2).map((i) => { const k = EASE.camera(ramp(t, SOLID.to - 8 + i * 10, SOLID.to + 40 + i * 10)); return <path key={i} d={`M${n1(100 - mix(60, 132, k))} ${n1(199)}A${n1(mix(60, 132, k))} ${n1(mix(6, 14, k))} 0 0 0 ${n1(100 + mix(60, 132, k))} 199`} fill="none" stroke={HOLO.hot} strokeWidth={n1(4 * (1 - k) + 0.3)} opacity={((1 - k) * Math.min(1, k * 6)).toFixed(3)} />; })}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ WindUp */
const BRASS = { light: "#FBE3A1", body: "#E9B23C", dark: "#B27A17", deep: "#7D520C" };
const GEAR = { barrel: gearPath(TEETH.barrel), pinion: gearPath(TEETH.pinion) };
const BARREL = { x: 100, y: 88, r: (TEETH.barrel * 3) / 2 };
const besideBarrel = (degrees: number) => { const a = (degrees * Math.PI) / 180; const far = BARREL.r + 30; return { x: BARREL.x + Math.cos(a) * far, y: BARREL.y + Math.sin(a) * far }; };
const KEY_AT = besideBarrel(-24);
const WHEEL_AT = besideBarrel(155);
const BALANCE_AT = { x: -31, y: 46 };
/** The works get smaller where the brand mark is close, about the foot of the object. */
const worksFit = (room: number) => { const k = Math.min(1, (192 + room - 12) / 222); return `translate(100 192) scale(${k.toFixed(4)}) translate(-100 -192)`; };
/** A butterfly key seen from the side, foot of its shaft at 0 0: `face` 1 = seen flat, 0 = seen on edge. */
const ToyKey: React.FC<{ x: number; y: number; tilt: number; angle: number }> = ({ x, y, tilt, angle }) => {
  const face = Math.cos((angle * Math.PI) / 180);
  const wide = Math.max(0.14, Math.abs(face));
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`} stroke={INK} strokeWidth="1.900">
      <path d="M-1.800 0V-9h3.600V0Z" fill="#C9D3E6" />
      <g transform={`translate(0 -15) scale(${wide.toFixed(3)} 1)`}><path d="M0 5C-4 9 -13 9 -13 0S-4 -9 0 -4C4 -9 13 -9 13 0S4 9 0 5ZM-7.500 -3a3 3 0 1 0 .01 0ZM7.500 -3a3 3 0 1 0 .01 0Z" fill={face > 0 ? BRASS.body : BRASS.dark} fillRule="evenodd" /></g>
    </g>
  );
};
/** Limb of a tin toy: an outlined line through its joints. */
const Limb: React.FC<{ joints: readonly (readonly [number, number])[]; wide: number; color: string }> = ({ joints, wide, color }) => <g fill="none"><path d={open(joints)} stroke={INK} strokeWidth={wide + 3.600} /><path d={open(joints)} stroke={color} strokeWidth={wide} /></g>;
const between = (a: readonly (readonly [number, number])[], b: readonly (readonly [number, number])[], k: number) => a.map(([x, y], i) => [mix(x, b[i][0], k), mix(y, b[i][1], k)] as const);
const LEG = { rest: [[-12, -12], [3, -18], [-13, -3], [3, 0]], folded: [[-13, -8], [5, -15], [-14, -3], [3, 0]], long: [[-14, -12], [-24, -7], [-33, 3], [-43, 8]] } as const;
const ARM = { rest: [[13, -12], [17, -5], [15, 0], [22, 0]], long: [[13, -13], [22, -11], [28, -6], [33, -2]] } as const;
const TinFrog: React.FC<{ a: number; angle: number }> = ({ a, angle }) => {
  const { crouch, stretch, up } = frogAt(a);
  const [leg, arm] = [between(crouch > 0 ? between(LEG.rest, LEG.folded, crouch) : LEG.rest, LEG.long, stretch), between(ARM.rest, ARM.long, stretch)];
  const sink = crouch * 3.500;
  return (
    <g transform={`rotate(${n1(-up * 3.400)} 0 -14)`}>
      <g transform="translate(5 -2)"><Limb joints={leg} wide={4.500} color="#1B6B3A" /><Limb joints={arm} wide={3.500} color="#1B6B3A" /></g>
      <g transform={`translate(0 ${n1(sink)})`}>
        <ToyKey x={-9} y={-31} tilt={-24} angle={angle} />
        <g stroke={INK} strokeWidth="2.300">
          <circle cx="9" cy="-38" r="5.500" fill="#2B9A54" />
          <path d="M-22 -11Q-25 -25 -8 -33Q8 -41 22 -36Q33 -31 31 -21Q28 -7 8 -6H-13Q-20 -6 -22 -11Z" fill="#35B466" />
          <path d="M-21 -11Q-6 -15 8 -13Q22 -13 30 -19Q27 -7 8 -6H-13Q-19 -6 -21 -11Z" fill="#F6F0B8" strokeWidth="1.500" />
          <path d="M-15 -23a3.500 2.500 -30 1 0 .01 0ZM-4 -27a3 2.200 -20 1 0 .01 0ZM3 -20a2.600 1.800 0 1 0 .01 0Z" fill="#1F7F45" stroke="none" />
          <path d="M-17 -17Q-14 -25 -4 -29" fill="none" stroke="#B9F2CB" strokeWidth="2.600" />
          <circle cx="18" cy="-37" r="6.600" fill="#fff" /><circle cx="20" cy="-37.500" r="3.200" fill={INK} stroke="none" /><circle cx="19" cy="-39" r="1.100" fill="#fff" stroke="none" />
          <path d="M14 -23Q24 -19 31 -25" fill="none" strokeWidth="1.900" /><path d="M29 -28.500h.01" strokeWidth="2.400" />
          {/* tabs that hold the two halves of tin together */}
          <path d="M-14 -13.500v3M-4 -14.500v3M6 -14v3" strokeWidth="1.700" />
        </g>
      </g>
      <Limb joints={leg} wide={6.400} color="#35B466" /><Limb joints={arm} wide={4.500} color="#35B466" />
      <path d="M-12 -13.500h.01" stroke="#FFE27A" strokeWidth="3.600" />
    </g>
  );
};
const TinChick: React.FC<{ steps: number; angle: number; isOn: boolean }> = ({ steps, angle, isOn }) => {
  const swing = Math.sin(steps * Math.PI);
  const lift = (side: number) => Math.max(0, side * Math.cos(steps * Math.PI)) * (isOn ? 5 : 0);
  const peck = isOn ? Math.max(0, Math.sin(steps * Math.PI * 0.5)) ** 6 * 15 : 0;
  const foot = (x: number, up: number, color: string) => <g transform={`translate(${x + up * 0.7} ${n1(-up)}) rotate(${n1(-up * 2.500)})`}><path d="M0 -9V-2" stroke={INK} strokeWidth="5" /><path d="M0 -9V-2" stroke={color} strokeWidth="2" /><path d="M-6 0Q-5 -4 0 -4Q8 -4 11 0Z" fill={color} stroke={INK} strokeWidth="2" /></g>;
  return (
    <g transform={`rotate(${n1(swing * 5)})`}>
      {foot(5, lift(-1), "#D9731A")}
      <g transform={`rotate(${n1(peck)} 0 -8)`}>
        <ToyKey x={-13} y={-30} tilt={-38} angle={angle} />
        <g stroke={INK} strokeWidth="2.300">
          <path d="M-22 -26L-31 -33Q-30 -22 -21 -17Z" fill="#F2B31F" />
          <path d="M4 -53q-2 -8 3 -8q1 -4 5 -1q5 1 2 8Z" fill={COLORS.red} />
          <path d="M-23 -22Q-23 -7 -2 -7Q20 -7 20 -25Q20 -31 18 -34Q23 -46 14 -52Q3 -57 -4 -48Q-8 -42 -7 -36Q-23 -34 -23 -22Z" fill="#FFD23F" />
          <path d="M-22 -19Q-20 -8 -2 -8Q18 -8 19.500 -23Q12 -13 -2 -13Q-14 -13 -22 -19Z" fill="#F2A71F" stroke="none" />
          <path d="M19 -46L30 -42L18 -39Z" fill="#F2762A" /><path d="M18.500 -42.500H26" strokeWidth="1.300" />
          <path d="M-13 -28Q0 -33 9 -26Q5 -15 -5 -16Q-12 -18 -13 -28Z" fill="#fff" /><path d="M-8 -25Q0 -27 5 -24M-6 -21Q-1 -22 3 -20" fill="none" stroke={COLORS.blue} strokeWidth="1.900" />
          <circle cx="11" cy="-45" r="3.300" fill="#fff" strokeWidth="1.700" /><circle cx="12" cy="-45" r="1.700" fill={INK} stroke="none" />
          <path d="M-3 -44Q-1 -50 5 -51" fill="none" stroke="#FFF6CC" strokeWidth="2.600" /><circle cx="6" cy="-39" r="2.400" fill="#FF9B7A" stroke="none" />
        </g>
      </g>
      {foot(-5, lift(1), "#F2902A")}
    </g>
  );
};
const TinMouse: React.FC<{ way: number; angle: number; shake: number; t: number }> = ({ way, angle, shake, t }) => {
  const tail = range(22).map((i) => [-23 - i * 1.500, -8 - Math.sin(i * 0.55 - t * 0.2) * (i / 22) * 6 * shake - (i / 22) ** 2 * 13] as const);
  const wheel = (x: number) => <g transform={`translate(${x} -5) rotate(${n1(way / 5 / (Math.PI / 180))})`}><circle r="5" fill={COLORS.red} /><path d="M-5 0H5M0 -5V5" strokeWidth="1.400" /><circle r="1.500" fill="#FFE27A" strokeWidth="1" /></g>;
  return (
    <g transform={`translate(0 ${n1(-softAbs(Math.sin(t * 0.22)) * shake * 1.100)})`}>
      <path d={open(tail)} fill="none" stroke={INK} strokeWidth="4" /><path d={open(tail)} fill="none" stroke="#F29BB2" strokeWidth="1.700" />
      <ToyKey x={-8} y={-27} tilt={-14} angle={angle} />
      <g stroke={INK} strokeWidth="2.300">
        <circle cx="13" cy="-29" r="7" fill="#5D7FC0" /><circle cx="13" cy="-29" r="3.600" fill="#F7B6C6" strokeWidth="1.400" />
        <path d="M-25 -6Q-28 -28 -2 -29Q20 -29 36 -9Q38 -4 31 -4H-22Q-25 -4 -25 -6Z" fill="#7FA0DE" />
        <path d="M-25 -9Q0 -14 35 -10Q37 -4 31 -4H-22Q-25 -4 -25 -9Z" fill="#4F70B4" strokeWidth="1.500" />
        <path d="M-19 -17Q-15 -25 -3 -25.500" fill="none" stroke="#DCE8FF" strokeWidth="2.800" />
        <circle cx="7" cy="-28" r="8" fill="#7FA0DE" /><circle cx="7" cy="-28" r="4.500" fill="#F7B6C6" strokeWidth="1.500" />
        <circle cx="23" cy="-17" r="2.500" fill={INK} stroke="none" /><circle cx="22.200" cy="-18" r="0.900" fill="#fff" stroke="none" />
        <circle cx="36" cy="-9" r="3" fill={COLORS.red} strokeWidth="1.900" /><path d="M29 -11l9 -6M29 -9.500l11 -2" strokeWidth="1.200" />
        <path d="M-14 -11v3.500M-2 -12v3.500M10 -12v3.500" strokeWidth="1.600" />
        {wheel(-13)}{wheel(17)}
      </g>
    </g>
  );
};
/** Clockwork behind the object: a key winds the big mainspring, then it drives the works above and three tin toys below. */
const WindUpBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.95);
  if (!isOn) return null;
  const board = boardOf(zone, W, H);
  const { isShort, left, right, foot, words, room } = board;
  const { n, a } = roundOf(t);
  const wound = woundAt(a);
  const angle = keyAt(a);
  const barrel = (-angle * TEETH.pinion) / TEETH.barrel;
  const energy = isRunning(a) ? energyAt(a) : 0;
  const beat = Math.sin((a - RELEASE) * 0.15) * Math.sqrt(energy) * soft(a, RELEASE, 24);
  const come = grow(t, 0, 30);
  const hits = clickAt(a);
  const mainspring = open(mainspringOf(wound, BARREL.r - 14, (barrel * Math.PI) / 180));
  // the floor the toys run on
  const floor = foot - (isShort ? 76 : 33);
  const k = Math.min(1.250, (floor - words.bottom + 3) / 74);
  const drop = (1 - come) * (isShort ? 190 : 110);
  const side = n % 2 ? -1 : 1; // every second round they run back
  const swing = -Math.cos(Math.min(1, a / 36) * Math.PI);
  const face = n ? Math.sign(swing || 1) * Math.max(0.16, Math.abs(swing)) : 1; // they turn round on the spot
  const span = right - left;
  const placeOf = ({ from, to }: { from: number; to: number }, way: number) => left + span * (side > 0 ? mix(from, to, way) : mix(to, from, way));
  const toys = [{ late: 0, from: 0.13, to: 0.56, down: 8, kind: "chick" }, { late: 3, from: 0.42, to: 0.82, down: 12, kind: "frog" }, { late: 6, from: 0.17, to: 0.74, down: 50, kind: "mouse" }].map((toy) => {
    const way = toy.kind === "frog" ? frogAt(a).way : wayAt(a, toy.late);
    return { ...toy, x: placeOf(toy, way), y: floor + toy.down * (isShort ? 1 : 0.32), run: (toy.to - toy.from) * span * way, way };
  });
  const shiver = hits * 0.8;
  const puffs = HOPS.filter(({ up, air }) => a > up + air && a < up + air + 26);
  const plate = [[BARREL.x, BARREL.y, 117], [KEY_AT.x, KEY_AT.y, 41], [WHEEL_AT.x, WHEEL_AT.y, 40], [BALANCE_AT.x, BALANCE_AT.y, 36]];
  const screw = (x: number, y: number, turn: number) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}><circle r="5" fill="#4C78D8" stroke={INK} strokeWidth="1.700" /><path d="M-3.500 0H3.500" stroke={INK} strokeWidth="1.700" /></g>;
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}plate`} gradientUnits="userSpaceOnUse" x1="-60" x2="230" y1="-20" y2="200"><stop offset="0" stopColor="#FFF1C9" /><stop offset="0.45" stopColor="#F0CB78" /><stop offset="0.6" stopColor="#FBE3A1" /><stop offset="1" stopColor="#D9A441" /></linearGradient>
        <linearGradient id={`${id}rim`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#FFDF8E" /><stop offset="0.5" stopColor={BRASS.body} /><stop offset="1" stopColor={BRASS.dark} /></linearGradient>
        <clipPath id={`${id}clip`}><path d={plate.map(([x, y, r]) => ellipse(x, y, r - 2)).join("")} /></clipPath>
        <linearGradient id={`${id}floor`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#3DB3A4" /><stop offset="1" stopColor="#217F78" /></linearGradient>
      </defs>
      <g transform={board.place}>
        <g transform={worksFit(room)} opacity={soft(t, 0, 16)}>
          {/* movement plate with its pattern of stripes, blued screws and ruby bearings */}
          <path d={plate.map(([x, y, r]) => ellipse(x, y, r)).join("")} fill={INK} stroke={INK} strokeWidth="5" /><path d={plate.map(([x, y, r]) => ellipse(x, y, r)).join("")} fill={`url(#${id}plate)`} />
          <g clipPath={`url(#${id}clip)`}><path d={range(26).map((i) => `M${-90 + i * 16} -40L${-190 + i * 16} 240`).join("")} stroke="#C9973A" strokeWidth="5" opacity="0.22" /></g>
          {screw(243, 58, 25)}{screw(-56, 166, 70)}{screw(-51, 24, 110)}{screw(209, -2, 10)}
          {/* wheel that hands the turning on, and the balance that keeps the time */}
          <g transform={`translate(${n1(WHEEL_AT.x)} ${n1(WHEEL_AT.y)})`}>
            <ellipse cx="3" cy="4" rx="33" ry="33" fill={INK} opacity="0.2" />
            <g transform={`rotate(${n1((-barrel * TEETH.barrel) / TEETH.pinion + 9)})`}><path d={GEAR.pinion} fill={BRASS.body} stroke={INK} strokeWidth="2" /><path d={ellipse(0, 0, 21)} fill="none" stroke={BRASS.dark} strokeWidth="2" />{[0, 72, 144, 216, 288].map((q) => <circle key={q} cx="14" r="4.300" transform={`rotate(${q})`} fill="#8A5E14" stroke={INK} strokeWidth="1.500" />)}</g>
            <circle r="6" fill="#C9D3E6" stroke={INK} strokeWidth="1.800" /><circle r="2.900" fill="#E0234E" stroke={INK} strokeWidth="1.200" />
          </g>
          <g transform={`translate(${BALANCE_AT.x} ${BALANCE_AT.y})`}>
            <g transform={`rotate(${n1(beat * 150)})`} stroke={INK} strokeWidth="1.900"><path d={`${ellipse(0, 0, 25)}${ellipse(0, 0, 19.500)}`} fill={`url(#${id}rim)`} fillRule="evenodd" /><path d="M0 0L0 -20M0 0L17 10M0 0L-17 10" strokeWidth="6.500" /><path d="M0 0L0 -20M0 0L17 10M0 0L-17 10" stroke={BRASS.body} strokeWidth="3" />{range(9).map((i) => <path key={i} d="M0 -25v-3.500" transform={`rotate(${i * 40})`} strokeWidth="3.600" />)}</g>
            <path d={open(range(73).map((i) => { const r = 2.500 + i * 0.185 * (1 + 0.12 * beat); const q = i * 0.26 + beat * 1.600 * (1 - i / 72); return [Math.cos(q) * r, Math.sin(q) * r] as const; }))} fill="none" stroke="#2F62D9" strokeWidth="1.300" />
            <circle r="4" fill="#E0234E" stroke={INK} strokeWidth="1.500" />
          </g>
          {/* pinion of the key */}
          <g transform={`translate(${n1(KEY_AT.x)} ${n1(KEY_AT.y)})`}><ellipse cx="3" cy="4" rx="33" ry="33" fill={INK} opacity="0.2" /><g transform={`rotate(${n1(angle + 3)})`}><path d={GEAR.pinion} fill="#B9C6DE" stroke={INK} strokeWidth="2" /><circle r="20" fill="#93A3C4" stroke={INK} strokeWidth="1.500" /></g></g>
          {/* barrel: toothed brass drum with the blue mainspring inside */}
          <circle cx={BARREL.x + 3} cy={BARREL.y + 5} r={BARREL.r + 2} fill={INK} opacity="0.2" />
          <g transform={`translate(${BARREL.x} ${BARREL.y})`}>
            <path d={GEAR.barrel} fill={`url(#${id}rim)`} stroke={INK} strokeWidth="2.200" transform={`rotate(${n1(barrel)})`} />
            <circle r={BARREL.r - 7} fill="none" stroke={BRASS.light} strokeWidth="1.900" />
            <circle r={BARREL.r - 11} fill="#FFF7E2" stroke={INK} strokeWidth="2.400" /><path d={`M${-BARREL.r + 14} 0A${BARREL.r - 14} ${BARREL.r - 14} 0 0 1 0 ${-BARREL.r + 14}`} fill="none" stroke="#D8C08A" strokeWidth="5" opacity="0.7" />
            <path d={mainspring} fill="none" stroke={INK} strokeWidth="3" transform="translate(1.200 1.800)" opacity="0.25" /><path d={mainspring} fill="none" stroke="#1E3F9C" strokeWidth="2.700" /><path d={mainspring} fill="none" stroke="#7FB0FF" strokeWidth="0.900" />
            {range(isLite ? 6 : 12).map((i) => <circle key={i} r="2" cx={n1(Math.cos(i * 0.5236 + (barrel * Math.PI) / 180) * (BARREL.r - 7))} cy={n1(Math.sin(i * 0.5236 + (barrel * Math.PI) / 180) * (BARREL.r - 7))} fill={BRASS.deep} />)}
          </g>
          {/* pawl: rides over the teeth while the key turns, falls in with a click */}
          <g transform={`translate(188 -8) rotate(${n1(118 + 9 * (1 - hits) * (1 - soft(a, RELEASE - 14, 14) + soft(a, ROUND - 18, 18)) - 24 * soft(a, RELEASE - 4, 16) * (1 - soft(a, ROUND - 18, 18)))})`} stroke={INK} strokeWidth="2"><path d="M-5 -4H22L29 3L20 5H-5Z" fill="#D9E1F0" /><circle r="5" fill="#4C78D8" /></g>
          <path d={ellipse(100, 196, 88, 10)} fill="#6B3A1C" stroke={INK} strokeWidth="2.400" /><path d={ellipse(100, 193, 88, 9)} fill="#C98A4B" stroke={INK} strokeWidth="2" /><path d="M24 191q36 -6 76 -6.500" fill="none" stroke="#F0C08A" strokeWidth="2" />
        </g>
        <g transform={`translate(0 ${n1(drop)})`}>
          <rect x={left - SPARE} y={floor - 6} width={span + SPARE * 2} height={foot - floor + 6 + SPARE} fill={`url(#${id}floor)`} />
          <path d={range(isShort ? 14 : 34).map((i) => { const x = left - 30 + i * 30; return `M${x} ${floor - 6}l-34 ${foot - floor + 30}M${x - 34} ${floor - 6}l34 ${foot - floor + 30}`; }).join("")} stroke="#5CCBBB" strokeWidth="1.500" opacity="0.5" />
          <path d={`M${n1(left - SPARE)} ${n1(floor - 6)}H${n1(right + SPARE)}`} stroke={INK} strokeWidth="2.800" />
          {/* wooden ruler at the front: how far do they get? */}
          <rect x={left - SPARE} y={foot - 15} width={span + SPARE * 2} height="60" fill="#F3C876" stroke={INK} strokeWidth="2.600" /><path d={`M${n1(left - SPARE)} ${n1(foot - 12.500)}H${n1(right + SPARE)}`} stroke="#FFE7B5" strokeWidth="2" />
          <path d={range(Math.ceil(span / 6) + 4).map((i) => `M${n1(left + i * 6)} ${n1(foot - 14)}v${i % 5 ? 4 : 8}`).join("")} stroke={INK} strokeWidth="1.300" />
          {range(Math.ceil(span / 30)).map((i) => <text key={i} x={n1(left + 30 * i + 32.500)} y={n1(foot - 1.500)} fontFamily={FONT.display} fontWeight="600" fontSize="9" fill={INK}>{i + 1}</text>)}
          {puffs.map(({ up, air, end }) => { const age = a - up - air; const toy = toys[1]; const x = placeOf(toy, end); return <path key={up} d={range(6).map((i) => ellipse(x + (i - 2.500) * (5 + age * 0.650) * k * 0.6, toy.y - age * 0.2 - (i % 2) * 2, (2.200 + age * 0.1) * swell((age + 5) / 31) * k + 0.01)).join("")} fill="#DDF7F1" opacity="0.8" />; })}
          {toys.map(({ kind, x, y, run, late, way }) => {
            const high = kind === "frog" ? frogAt(a).high : 0;
            const turned = angle * 1.500 + late * 30;
            const isGoing = isRunning(a - late);
            return (
              <g key={kind} transform={`translate(${n1(x + shiver)} ${n1(y)}) scale(${(k * side * face).toFixed(3)} ${k.toFixed(3)})`}>
                <ellipse cx="2" cy="1" rx={n1(27 - high * 0.35)} ry="4.200" fill={INK} opacity={(0.32 - high * 0.005).toFixed(3)} />
                {kind === "mouse" && isGoing && energy > 0.25 && <path style={{ opacity: soft(a - late, RELEASE, 20) * ramp(energy, 0.25, 0.5) }} d={`M-34 -4h${n1(-10 - 26 * energy)}M-30 -14h${n1(-6 - 20 * energy)}M-36 -22h${n1(-4 - 14 * energy)}`} stroke="#DDF7F1" strokeWidth="2.200" opacity="0.8" />}
                <g transform={`translate(0 ${n1(-high)})`}>{kind === "frog" ? <TinFrog a={a} angle={turned} /> : kind === "chick" ? <TinChick steps={stepsAt(a, late)} angle={turned} isOn={isGoing && way > 0} /> : <TinMouse way={run / k} angle={turned} shake={isGoing ? Math.sqrt(energy) : 0} t={a} />}</g>
              </g>
            );
          })}
        </g>
      </g>
    </Full>
  );
};
/** The big key in front, marks at every click, and the object itself: it jerks, trembles and jumps for joy when the spring is let go. */
const WindUpFront: React.FC<ObjectFx> = ({ size, duration, room = ROOM_ON_LONG, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useSlowFx({ ...fx, duration }, 0.95);
  if (!isOn) return null;
  const { a } = roundOf(t);
  const most = Math.min(17, room * 0.5);
  const { high, turn } = kickAt(a, most);
  const hits = clickAt(a);
  const angle = keyAt(a);
  const dust = landings().map((at, i) => ({ age: a - at, big: 1 - i * 0.45 })).filter(({ age }) => age >= 0 && age < 34);
  return (
    <>
      <i id={id} style={{ display: "none" }} />
      <style>{`[data-scene-object]:has(~ #${id}) { translate: 0 ${((-high * size) / 200).toFixed(2)}px; rotate: ${turn.toFixed(2)}deg; transform-origin: 50% 94%; }`}</style>
      <OnObject size={size} opacity={seen}>
        {dust.map(({ age, big }) => <path key={big} d={range(10).map((i) => { const way = i % 2 ? 1 : -1; return ellipse(100 + way * (62 + (i >> 1) * 7 + age * 0.9), 192 - (i % 3) * 3 - age * 0.25, mix(4, 8, pick(i, "wud")) * big * swell((age + 4) / 38) + 0.01); }).join("")} fill="#FFF7E2" stroke={BRASS.dark} strokeWidth="1.500" opacity="0.9" />)}
        <g transform={worksFit(room)} opacity={soft(t, 0, 16)}>
          <g transform={`translate(${n1(KEY_AT.x)} ${n1(KEY_AT.y)})`}>
            {hits > 0.02 && a < RELEASE && <path d={range(5).map((i) => { const q = -1.250 + i * 0.5; return `M${n1(Math.cos(q) * 41)} ${n1(Math.sin(q) * 41)}L${n1(Math.cos(q) * (41 + 11 * hits))} ${n1(Math.sin(q) * (41 + 11 * hits))}`; }).join("")} stroke={COLORS.red} strokeWidth="3.200" opacity={hits.toFixed(2)} />}
            <g transform={`translate(4 6) rotate(${n1(angle)})`} opacity="0.22"><path d="M0 9C-8 17 -33 18 -33 0S-8 -17 0 -9C8 -17 33 -18 33 0S8 17 0 9Z" fill={INK} /></g>
            <g transform={`rotate(${n1(angle)})`} stroke={INK} strokeWidth="2.600">
              <path d="M0 9C-8 17 -33 18 -33 0S-8 -17 0 -9C8 -17 33 -18 33 0S8 17 0 9ZM-20 -7a7 7 0 1 0 .01 0ZM20 -7a7 7 0 1 0 .01 0Z" fill={BRASS.body} fillRule="evenodd" />
              <path d="M-28 -5Q-24 -12 -14 -10M13 -11Q20 -13 26 -8" fill="none" stroke="#FFF1C4" strokeWidth="2.600" /><path d="M-26 8Q-18 12 -9 9M10 10Q20 12 27 6" fill="none" stroke={BRASS.dark} strokeWidth="2.400" />
            </g>
            <circle r="7.500" fill="#D9E1F0" stroke={INK} strokeWidth="2.200" /><path d="M-3 -3h6v6h-6Z" fill="#5B6B90" stroke={INK} strokeWidth="1.300" transform={`rotate(${n1(angle)})`} />
          </g>
        </g>
      </OnObject>
    </>
  );
};

/** Effects of pack 05: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack05 = {
  scene: { plasmaDome: PlasmaBack, gridShock: GridBack, ferrofluid: FerroBack, hologram: HoloBack, windUp: WindUpBack },
  object: { plasmaDome: [PlasmaFront, 6], gridShock: [GridFront, 6], ferrofluid: [FerroFront, 6], hologram: [HoloFront, 0], windUp: [WindUpFront, 6] },
} satisfies Pack;
