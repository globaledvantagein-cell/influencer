import React, { useId, useMemo } from "react";
import { FONT } from "../theme";
import { Full, INK, range, type SceneFx, useFx } from "../vfxTools";
import { BuildingView } from "./pack32Building";
import { type Building, BUILDINGS } from "./pack32Landmarks";
import type { Spot } from "./pack32Map";
import { ageAt, changeAt, EVERY, farAt, HOUSE_COLORS, housesAt, outlineAt, type Pair, pairsOf, shareOf, shareOfCity, type Shore, shoreOf, SIGN, type Stand } from "./pack32Skyline";
import { inside, n1, n2, n3, oval, pageOf, poly, rnd, soft, tint } from "./pack32Tools";

/** What is drawn into a building, without its outline. */
const Inside: React.FC<{ stand: Stand; water: number; line: number; opacity: number }> = ({ stand: { name, x, s }, water, line, opacity }) => {
  const { parts }: Building = BUILDINGS[name];
  if (opacity <= 0.01) return null;
  return <g transform={`translate(${n2(x)} ${n2(water)}) scale(${n3(s)})`} opacity={opacity < 0.99 ? n2(opacity) : undefined}>{parts.map((part, i) => <path key={i} d={part.d} fill={part.fill ?? "none"} stroke={part.line} strokeWidth={part.line ? n2(((part.width ?? 1.6) * line) / 5 / s) : undefined} />)}</g>;
};
/** One place on the bank: a building at rest, or on its way into the next one. */
const PlaceView: React.FC<{ a: Stand | null; b: Stand; pair: Pair; age: number; water: number; line: number }> = ({ a, b, pair, age, water, line }) => {
  if (age <= 0) return a ? <BuildingView name={a.name} s={a.s} x={a.x} y={water} line={line} /> : null;
  if (age >= 52) return <BuildingView name={b.name} s={b.s} x={b.x} y={water} line={line} />;
  const d = poly(outlineAt(pair, age));
  const p = soft(age, 6, 36);
  const colour = a ? tint(BUILDINGS[a.name].fill, BUILDINGS[b.name].fill, p) : BUILDINGS[b.name].fill;
  const on = a ? 1 : soft(age, 0, 14);
  return (
    <g opacity={on < 1 ? n2(on) : undefined}>
      <path d={d} transform={`translate(0 ${n2(water)})`} fill={colour} />
      {a && <Inside stand={a} water={water} line={line} opacity={1 - soft(age, 0, 13)} />}
      <Inside stand={b} water={water} line={line} opacity={soft(age, 32, 51)} />
      <path d={d} transform={`translate(0 ${n2(water)})`} fill="none" stroke={INK} strokeWidth={line} />
    </g>
  );
};

/** In the water: the outlines upside down, flatter, shaken sideways by the waves the more the nearer they are. */
const SQUASH = 0.4;
const mirrored = (points: readonly Spot[], water: number, low: number, t: number) => poly(points.map(([x, y]) => { const deep = inside(-y * SQUASH, 0, low); return [x + (1 + deep * 0.055) * (Math.sin(deep * 0.2 - t * 0.11 + x * 0.004) + 0.6 * Math.sin(deep * 0.37 + t * 0.075)), water + 4 + deep] as const; }));
const Glints: React.FC<{ t: number; W: number; water: number; H: number }> = ({ t, W, water, H }) => {
  const lines = ["", "", ""];
  for (let i = 0; i < 64; i++) {
    const u = rnd(i, "gy") ** 1.3;
    const y = water + 10 + u * (H - water - 14);
    const long = (16 + 70 * u) * (0.6 + 0.8 * rnd(i, "gl"));
    const speed = (0.1 + 0.35 * u) * (rnd(i, "gs") < 0.8 ? 1 : -0.7);
    const x = ((((rnd(i, "gx") * (W + 260) + t * speed) % (W + 260)) + W + 260) % (W + 260)) - 130;
    const breath = 0.55 + 0.45 * Math.sin(t * 0.05 + i * 2.4);
    lines[i % 3] += `M${n1(x - (long * breath) / 2)} ${n1(y)}q${n1((long * breath) / 4)} ${n1(-2.4 - 2 * u)} ${n1((long * breath) / 2)} 0t${n1((long * breath) / 2)} 0`;
  }
  return <g fill="none">{lines.map((d, i) => <path key={i} d={d} stroke={["#FFFFFF", "#DCEBFF", "#2F62B8"][i]} strokeWidth={i === 2 ? 2.4 : 3} opacity={i === 2 ? 0.4 : 0.75} />)}</g>;
};

/** An excursion boat, as on every one of these rivers. */
const Boat: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => (
  <g transform={`translate(${n1(x)} ${n1(y + 1.5 * Math.sin(t * 0.05))}) rotate(${n2(0.7 * Math.sin(t * 0.037))}) scale(${n2(k)})`} stroke={INK} strokeWidth="4">
    <path d="M-150 14q-40 6 -90 4M-150 22q-30 8 -120 10" fill="none" stroke="#FFFFFF" strokeWidth="4" opacity="0.8" />
    <path d="M-92 -34H64L78 -8H-98Z" fill="#FFFFFF" /><path d="M-86 -29H60L68 -13H-90Z" fill="#BFDAF5" strokeWidth="2.4" />
    <path d={range(8).map((i) => `M${-68 + i * 18} -29V-13`).join("")} strokeWidth="2.6" /><path d="M-70 -34V-50H34L42 -34" fill="#F2F5FA" /><path d="M-84 -56H46" strokeWidth="5" stroke="#DD1F26" /><path d="M-78 -56V-34M-20 -56V-50M40 -56V-36" fill="none" strokeWidth="2.6" />
    <path d="M-104 -8H112Q104 14 84 20H-88Q-104 12 -104 -8Z" fill="#1F6FEB" /><path d="M-103 0H110" stroke="#FFFFFF" strokeWidth="4" /><path d="M-96 -8V-44" strokeWidth="3" /><path d="M-96 -44h-24v5h24Z" fill="#1A1A1A" stroke="none" /><path d="M-96 -39h-24v5h24Z" fill="#DD1F26" stroke="none" /><path d="M-96 -34h-24v5h24Z" fill="#FFCE00" stroke="none" />
    <circle cx="84" cy="2" r="4" fill="#FFFFFF" strokeWidth="2.4" />
  </g>
);
const Gull: React.FC<{ x: number; y: number; k: number; flap: number }> = ({ x, y, k, flap }) => <path d={`M${n1(x - 22 * k)} ${n1(y - 7 * flap * k)}Q${n1(x - 10 * k)} ${n1(y - 11 * k - 4 * flap * k)} ${n1(x)} ${n1(y)}Q${n1(x + 10 * k)} ${n1(y - 11 * k - 4 * flap * k)} ${n1(x + 22 * k)} ${n1(y - 7 * flap * k)}`} fill="none" stroke={INK} strokeWidth={n1(4 * k)} />;
const Cloud: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => <path transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`} d="M-60 16C-82 16 -82 -8 -58 -10C-54 -36 -20 -42 -10 -22C4 -46 44 -36 44 -8C68 -10 72 16 50 16Z" fill="#FFFFFF" opacity="0.85" />;

/** The yellow sign at the entrance of every German town; it turns round and shows the next name. */
const TownSign: React.FC<{ spot: Shore["sign"]; t: number }> = ({ spot: { x, y, k }, t }) => {
  const { from, to, age } = changeAt(t);
  const turn = from ? soft(age, 8, 50) : 1;
  const now = turn < 0.5 && from ? from : to;
  const flat = Math.cos(Math.PI * turn);
  const wide = Math.max(0.03, Math.abs(flat));
  const up = soft(t, 12, 40);
  return (
    <g transform={`translate(${n1(x)} ${n1(y + (1 - up) * 190 * k)}) scale(${k})`}>
      <path d="M0 6V-150" stroke={INK} strokeWidth="13" /><path d="M0 4V-148" stroke="#AEB9CB" strokeWidth="6" />
      <g transform={`translate(0 -104) scale(${n3(wide)} 1)`}>
        <rect x="-116" y="-46" width="232" height="92" rx="12" fill="#FFCC1F" stroke={INK} strokeWidth="5" /><rect x="-107" y="-37" width="214" height="74" rx="7" fill="none" stroke={INK} strokeWidth="3.4" />
        <text y="19" fontSize="56" textAnchor="middle" fill={INK} fontFamily={FONT.display} fontWeight={700} letterSpacing="0.5">{SIGN[now]}</text>
        {wide < 0.98 && <rect x="-116" y="-46" width="232" height="92" rx="12" fill={INK} opacity={n2(0.3 * (1 - wide))} />}
      </g>
    </g>
  );
};

export const CityMorph: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 24);
  const id = `m${useId().replace(/\W/g, "")}`;
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const shore = useMemo(() => shoreOf(page), [page]);
  const pairs = useMemo(() => pairsOf(shore), [shore]);
  if (!isOn) return null;
  const isShort = page.isShort;
  const { water, deep, isFading, high, stands } = shore;
  const { from, to, age } = changeAt(t);
  const pair = pairs[from ?? "start"];
  const come = soft(t, 4, 34);
  const houses = housesAt(from, to, age, W, shore);
  const share = shareOf(age);
  const [wall, roof] = [0, 1].map((i) => (from ? tint(HOUSE_COLORS[from][i], HOUSE_COLORS[to][i], share) : HOUSE_COLORS[to][i]));
  const far = farAt(from, to, age, W, shore);
  const snow = shareOfCity("muenchen", from, to, age);
  const line = isShort ? 4 : 3.4;
  const low = isFading ? deep - water - 8 : H - water + 30;
  const shapes = shore.order.map((n) => {
    const own = ageAt(age, n);
    const points = outlineAt(pair[n], own);
    const [a, b] = [from ? stands[from][n] : null, stands[to][n]];
    return { n, own, a, b, points, colour: a ? tint(BUILDINGS[a.name].fill, BUILDINGS[b.name].fill, soft(own, 6, 36)) : BUILDINGS[b.name].fill };
  });
  // the sun wanders behind the roofs, once over the whole bank in four cities
  const day = (t + 40) / (EVERY * 4);
  const sun: Spot = isShort ? [W * (0.5 + 0.34 * Math.sin(day * 6.283 - 0.9)), water - high * 0.52 - 26 * Math.cos(day * 6.283)] : [W * 0.13 + 30 * Math.sin(day * 6.283), water - high * 0.5];
  const span = W + 620;
  const boatX = ((t * 1.15 + W * 0.3) % span) - 260;
  const boatY = water + (deep - water) * (isShort ? 0.42 : 0.4);
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}water`} x2="0" y2="1"><stop offset="0" stopColor="#A9CDFB" /><stop offset="0.35" stopColor="#6FA6F2" stopOpacity={isFading ? 0.75 : 1} /><stop offset="1" stopColor={isFading ? "#6FA6F2" : "#2F6BD0"} stopOpacity={isFading ? 0 : 1} /></linearGradient>
        {isFading && shapes.map(({ n, colour }) => <linearGradient key={n} id={`${id}low${n}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={water} y2={deep - 14}><stop offset="0" stopColor={tint(colour, "#5B8FDF", 0.42)} /><stop offset="1" stopColor={tint(colour, "#5B8FDF", 0.42)} stopOpacity="0" /></linearGradient>)}
        <radialGradient id={`${id}sun`}><stop offset="0" stopColor="#FFE08A" stopOpacity="0.95" /><stop offset="0.36" stopColor="#FFD98A" stopOpacity="0.55" /><stop offset="1" stopColor="#FFE9C0" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}far`} x2="0" y2="1"><stop offset="0" stopColor="#B9CCEC" /><stop offset="1" stopColor="#DCE7F8" /></linearGradient>
      </defs>
      <g opacity={come < 1 ? n2(come) : undefined}>
        <circle cx={n1(sun[0])} cy={n1(sun[1])} r={n1(high * 0.46)} fill={`url(#${id}sun)`} /><circle cx={n1(sun[0])} cy={n1(sun[1])} r={n1(high * 0.13)} fill="#FFD45E" />
        {(isShort ? [[0.12, 0.8, 0.9], [0.62, 0.92, 0.7], [0.9, 0.7, 1]] : [[0.05, 1, 0.8], [0.86, 0.94, 0.9]]).map(([x, y, k], i) => <Cloud key={i} x={x * W + 26 * Math.sin(t * 0.006 + i * 2)} y={water - high * y} k={k} />)}
        <path d={far} fill={`url(#${id}far)`} />
        {snow > 0.01 && <path d={far} transform={`translate(0 ${n1(water * 0.16)}) scale(1 0.84)`} fill="#A3BADF" opacity={n2(snow * 0.6)} />}
        <path d={houses.walls} fill={wall} stroke={INK} strokeWidth="2.4" /><path d={houses.roofs} fill={roof} stroke={INK} strokeWidth="2.4" />
      </g>
      {shapes.map(({ n, own, a, b }) => <PlaceView key={n} a={a} b={b} pair={pair[n]} age={own} water={water} line={line} />)}
      <g opacity={come < 1 ? n2(come) : undefined}>
        {/* the bank: a quay wall with trees, over the whole width */}
        <path d={`M-40 ${n1(water - 7)}H${W + 40}V${n1(water + 14)}H-40Z`} fill="#E6DCC9" stroke={INK} strokeWidth="3.4" />
        <path d={range(Math.ceil(W / 46) + 2).map((i) => `M${i * 46 - 20} ${n1(water - 5)}v17`).join("")} stroke="#B9AB90" strokeWidth="2" />
        <path d={`M-40 ${n1(water + 13)}H${W + 40}V${isFading ? deep : H + 60}H-40Z`} fill={`url(#${id}water)`} />
        <path d={`M-40 ${n1(water + 14)}H${W + 40}`} stroke={INK} strokeWidth="3.4" />
        <g transform="translate(0 12)">{shapes.map(({ n, points, colour }) => <path key={n} d={mirrored(points, water, low, t)} fill={isFading ? `url(#${id}low${n})` : tint(colour, "#5B8FDF", 0.42)} stroke={isFading ? "none" : "#2F5FAE"} strokeWidth="2" />)}</g>
        <path d={range(9).map((i) => { const u = i / 8; const w = high * 0.1 * (1 - 0.5 * u) * (0.7 + 0.3 * Math.sin(t * 0.07 + i * 1.7)); return oval(sun[0] + 6 * Math.sin(t * 0.05 + i), water + 26 + u * (deep - water - 34), w, 3.4); }).join("")} fill="#FFE59A" opacity="0.75" />
        <Glints t={t} W={W} water={water + 12} H={deep} />
        <Boat x={boatX} y={boatY} k={isShort ? 0.86 : isFading ? 0.5 : 0.62} t={t} />
      </g>
      {range(isShort ? 5 : 6).map((i) => { const side = isShort ? 0.5 : i % 2 ? 0.86 : 0.13; const x = W * side + W * (isShort ? 0.36 : 0.09) * Math.sin(t * 0.0085 + i * 1.35); const y = water - high * (0.86 + 0.07 * (i % 3)) + 16 * Math.sin(t * 0.021 + i * 2); return <g key={i} opacity={n2(soft(t, 20 + i * 5, 50 + i * 5))}><Gull x={x} y={y} k={0.62 + 0.14 * (i % 3)} flap={Math.sin(t * 0.13 + i * 2.2)} /></g>; })}
      <TownSign spot={shore.sign} t={t} />
    </Full>
  );
};
