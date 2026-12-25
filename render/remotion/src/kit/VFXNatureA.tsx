import { noise2D } from "@remotion/noise";
import React, { useId } from "react";
import { interpolateColors, random } from "remotion";
import { ashFlakes, BURN, edgeAt, isOnSheet, onEdge, restAt, SHEET } from "./burnMotion";
import { FACETS, paperAt, PRINT, SQUEEZED, TIGHT } from "./crumpleMotion";
import { frostOn, lengthAt } from "./frostMotion";
import { EASE } from "./motion";
import { childrenAt, CURL_END, curlAt, LIFE, type Point, ringAt } from "./natureAMotion";
import { FLOOR, LONGEST, placeOf, raysOf, sparkOf, START } from "./sparkMotion";
import { grow, slowly, soft, useSlowFx } from "./slowMotion";
import { COLORS } from "./theme";
import { Full, INK, mix, type ObjectFx, OnObject, ramp, range, type SceneFx, line } from "./vfxTools";
import { InkFloor, PAPER_TEMPO } from "./VFXNatureFloor";
import { softAbs } from "./particleTools";

/**
 * Effects taken from nature, each one computed from its law (natureAMotion.ts and friends). Same rules as VFX.tsx:
 * `start`, `intensity`, `lite`; never over text; no strobe.
 */

/** 1 = free, 0 = here is the brand mark (measured from the object's artboard; above it on a Short, upper right on 16:9). */
const clearOfMark = (x: number, y: number, isWide: boolean) => (isWide ? Math.max(1 - ramp(x, 216, 240), ramp(y, 14, 34)) : ramp(y, -56, -44));

/** A drawing that reaches `need` above the object, made smaller where there is only `room` up to the brand mark; it keeps standing on the floor. */
const belowMark = (room: number | undefined, need: number) => `translate(100 190) scale(${room === undefined ? 1 : Math.min(1, (190 + room) / (190 + need)).toFixed(4)}) translate(-100 -190)`;

/* ------------------------------------------------------------------ ink in water */
const TICK = 5.6; // frames per unit of curl time
const FALL = 9; // frames in the air
const EVERY = 30; // frames between two drops
/** Drops of ink fall into water, open like umbrellas, break into smaller ones and dissolve. Creative work, "it spreads". */
export const InkWater: React.FC<SceneFx & { color?: string; dark?: string }> = ({ color = COLORS.blue, dark = COLORS.blueDeep, zone, ...fx }) => {
  const { t, real, W, H, u, isLite, isOn, seen, power } = useSlowFx(fx, 0.62);
  const id = `ink-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const isWide = W > H;
  const top = isWide ? H * 0.03 : H * 0.066;
  const r0 = (isWide ? 30 : 38) * u;
  // places in the order in which the drops come: beside the object, never through the brand mark
  const places = isWide ? [0.24, 0.7, 0.09, 0.5, 0.17, 0.68, 0.32] : [0.14, 0.86, 0.17, 0.83, 0.11, 0.89];
  const end = Math.min(H * 0.5, (zone?.text.top ?? H) - 10 * u); // what dissolves is gone above the words
  const long = Math.ceil((LIFE * TICK + FALL) / EVERY);
  const newest = Math.floor(t / EVERY);
  const drops = range(long + 1).map((k) => newest - k).filter((n) => n >= 0 && (!isLite || n % 2 === 0)).map((n) => {
    const place = places[n % places.length];
    return { n, age: t - n * EVERY, x: (place + (random(`ink-x${n}`) - 0.5) * 0.04) * W, r: r0 * (0.86 + random(`ink-r${n}`) * 0.3) * (0.8 + 0.2 * power) * (place === 0.5 ? 0.7 : 1) };
  });
  const come = soft(real, 0, 34);
  // the surface: a calm swell and the rings that every drop sends out
  const surface = range(61).map((i) => {
    const x = (i / 60) * (W + 40) - 20;
    let y = top + Math.sin(x / (170 * u) + t / 17) * 3.4 * u + Math.sin(x / (71 * u) - t / 11) * 1.6 * u;
    for (const d of drops) {
      const a = d.age - FALL;
      if (a <= 0 || a > 60) continue;
      const far = Math.abs(x - d.x) / u;
      const front = far - a * 9; // the wave train runs outwards and leaves the middle calm
      y += Math.sin(front / 13) * Math.exp(-((front / 46) ** 2)) * 11 * u * Math.exp(-a / 20);
    }
    return [x, y] as const;
  });
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A9CBF7" stopOpacity="0.17" /><stop offset={isWide ? 0.12 : 0.16} stopColor="#A9CBF7" stopOpacity="0.17" /><stop offset="0.36" stopColor="#8DBBF5" stopOpacity="0.32" /><stop offset="0.6" stopColor="#A9CBF7" stopOpacity="0.14" /><stop offset="0.72" stopColor="#A9CBF7" stopOpacity="0.16" /><stop offset="1" stopColor="#8DBBF5" stopOpacity="0.36" /></linearGradient>
        <radialGradient id={`${id}-c`}><stop offset="0" stopColor={color} stopOpacity="0.34" /><stop offset="0.5" stopColor={color} stopOpacity="0.17" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}-in`}><path d={`M${line(surface)}L${W + 20} ${end}L-20 ${end}Z`} /></clipPath>
      </defs>
      <path d={`M${line(surface)}L${W + 20} ${H}L-20 ${H}Z`} fill={`url(#${id}-w)`} opacity={come} />
      {drops.map((d) => d.age < FALL && <path key={d.n} d={`M0 ${-d.r * 1.7}C${d.r * 0.3} ${-d.r * 0.9} ${d.r * 0.85} ${-d.r * 0.5} ${d.r * 0.85} 0A${d.r * 0.85} ${d.r * 0.85} 0 0 1 ${-d.r * 0.85} 0C${-d.r * 0.85} ${-d.r * 0.5} ${-d.r * 0.3} ${-d.r * 0.9} 0 ${-d.r * 1.7}Z`} fill={color} stroke={dark} strokeWidth={d.r * 0.12} transform={`translate(${d.x} ${mix(-d.r, top + d.r, (d.age / FALL) ** 2)})`} />)}
      <g clipPath={`url(#${id}-in)`}>{drops.map((d) => d.age >= FALL && <InkDrop key={d.n} {...d} t={t} u={u} top={top} floor={end} color={color} dark={dark} cloud={`${id}-c`} isLite={isLite} />)}</g>
      <InkFloor t={t} W={W} H={H} u={u} top={top} half={zone?.text.half ?? 480 * u} bottom={zone?.text.bottom ?? H * 0.71} color={color} dark={dark} isLite={isLite} />
      <path d={`M${line(surface)}`} fill="none" stroke="#4E86D8" strokeWidth={5 * u} opacity={come} />
    </Full>
  );
};

const InkDrop: React.FC<{ n: number; t: number; u: number; age: number; x: number; r: number; top: number; floor: number; color: string; dark: string; cloud: string; isLite: boolean }> = ({ n, t, u, age, x, r, top, floor, color, dark, cloud, isLite }) => {
  const a = (age - FALL) / TICK;
  if (a > LIFE) return null;
  const uneven = (i: number, what: string) => random(`ink${n}-${what}${i}`);
  const y0 = top + r * 1.2;
  // the water is never quite still: slow currents bend the threads and tilt the rings
  const sway = (q: Point): Point => { const d = (q[1] - top) / u; const k = Math.min(1, Math.max(0, d / 260)); return [q[0] + (Math.sin(d / 118 + t / 41 + n * 2.1) * 17 + Math.sin(d / 47 - t / 33 + n) * 5 * k) * k * u, q[1] + Math.sin(q[0] / (74 * u) + t / 37 + n) * 7 * k * u]; };
  // the thread of a new drop hangs on the ring it came from: stretched or shortened so that it ends exactly there
  const hang = (points: readonly Point[], top: number): Point[] => {
    const high = Math.min(...points.map((q) => q[1])); const neck = Math.max(high + 0.3, points[0][1] - 3);
    return points.map((q) => (q[1] >= neck ? q : [q[0], neck + ((q[1] - neck) * (Math.min(top, neck - 0.1) - neck)) / (high - neck)] as const));
  };
  const put = (points: readonly Point[], cx: number, cy: number, s: number, every: number) => `M${line(points.map((q) => sway([cx + q[0] * s, cy + q[1] * s])), every)}Z`;
  const ring = ringAt(a);
  const gone = 1 - ramp(a, LIFE * 0.62, LIFE);
  // the first umbrella: it goes on widening with its ring while its ink runs into the new drops
  const cap = curlAt(a).map((q) => { const k = a > CURL_END ? ring.wide / 1.62 : 1; return [x + q[0] * r * k, y0 + (q[1] + (a > CURL_END ? ring.deep - 2.5 : 0)) * r] as const; }).map(sway);
  const thin = ramp(a, 5, 15);
  const m = 4 + Math.floor(random(`ink-m${n}`) * 3);
  const kids = childrenAt(a, m, random(`ink-turn${n}`) * 6, uneven);
  const ringLine = range(41).map((i) => { const g = (i / 40) * Math.PI * 2; return [x + Math.cos(g) * ring.wide * r, y0 + (ring.deep + Math.sin(g) * ring.wide * 0.26) * r] as const; }).map(sway);
  const middle = sway([x, y0 + (ring.deep + 0.6 + ramp(a, 6, LIFE) * 3) * r]);
  const kid = (q: (typeof kids)[number], i: number) => {
    const fade = gone * (q.isFront ? 1 : 0.72) * (1 - ramp(y0 + (q.y + (ringAt(q.age).deep + 2.4) * q.r) * r, floor - 240 * u, floor - 10 * u)); // gone before it comes to the text
    const second = isLite ? [] : childrenAt(q.age, 3, uneven(i, "turn2") * 6, (j, what) => uneven(i * 7 + j, what));
    const own = ringAt(q.age);
    const s = q.r * r;
    const shape = hang(curlAt(q.age).map((v) => { const k = q.age > CURL_END ? own.wide / 1.62 : 1; return [v[0] * k, v[1] + (q.age > CURL_END ? own.deep - 2.5 : 0)] as const; }), (q.ringY - q.y) / q.r);
    return (
      <g key={i}>
        <path d={put(shape, x + q.x * r, y0 + q.y * r, s, 2)} fill={color} fillOpacity={fade * mix(0.88, 0.14, ramp(q.age, 5, 17))} stroke={dark} strokeOpacity={fade * mix(0.9, 0.26, ramp(q.age, 4, 14))} strokeWidth={r * 0.075} />
        {second.length > 0 && <path d={second.map((v) => put(hang(curlAt(v.age), (v.ringY - v.y) / v.r), x + (q.x + v.x * q.r) * r, y0 + (q.y + v.y * q.r) * r, v.r * s, 5)).join("")} fill={color} fillOpacity={fade * 0.6} stroke={dark} strokeOpacity={fade * 0.7} strokeWidth={r * 0.05} />}
      </g>
    );
  };
  return (
    <g strokeLinejoin="round">
      {/* what has already dissolved: a pale cloud that keeps growing */}
      {a > 3 && <ellipse cx={middle[0]} cy={middle[1]} rx={(ring.wide + 1.5) * r} ry={(1.6 + ramp(a, 5, LIFE) * 5) * r} fill={`url(#${cloud})`} opacity={ramp(a, 3, 10) * gone * (1 - ramp(middle[1] + (1.6 + ramp(a, 5, LIFE) * 5) * r, floor - 240 * u, floor))} />}
      {kids.map((q, i) => (q.isFront ? null : kid(q, i)))}
      <path d={`M${line(cap)}Z`} fill={color} fillOpacity={gone * mix(0.88, 0.08, thin)} stroke={dark} strokeOpacity={gone * mix(1, 0.28, thin)} strokeWidth={r * mix(0.1, 0.06, thin)} />
      {a > 4 && <path d={`M${line(ringLine)}Z`} fill="none" stroke={dark} strokeOpacity={gone * ramp(a, 4, 6.4) * mix(0.75, 0.35, thin)} strokeWidth={r * mix(0.13, 0.05, thin)} />}
      {kids.map((q, i) => (q.isFront ? kid(q, i) : null))}
    </g>
  );
};

/* ------------------------------------------------------------------ burning paper */
/** How far the heat runs before the edge, in frames, with the colour of the paper there: from singed to coal. */
const SINGED = [[15, "#F3E2B8"], [10, "#DDAE68"], [6, "#A5672F"], [3, "#5B3018"], [1.2, "#24130D"]] as const;
/** A sheet of paper behind the object burns away from a corner: glowing edge, brown rim, ash that curls and flies off. */
export const PaperBurn: React.FC<ObjectFx> = ({ size, room, ...fx }) => {
  const { t, real, W, H, isLite, isOn, seen, power } = useSlowFx(fx, PAPER_TEMPO);
  const id = `burn-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const come = grow(real, 0, 28);
  const b = t - 14; // the sheet stands for a moment, then it catches fire
  const paper = { x: SHEET.x, y: SHEET.y, width: SHEET.w, height: SHEET.h };
  const edge = line(edgeAt(b));
  const isBurning = b > 0 && b < BURN + 14;
  const breath = 0.86 + 0.14 * noise2D("burn-breath", t / 24, 0);
  const flames = !isBurning ? [] : range(isLite ? 8 : 17).map((i) => {
    // every flame lives on its own part of the edge, grows and shrinks, and stands upright whatever the edge does
    const q = (i - (isLite ? 3.5 : 8)) * (isLite ? 44 : 21) + noise2D(`burn-q${i}`, t / 40, 3) * 12;
    const [x, y] = onEdge(q, b);
    const high = Math.max(0, 0.55 + noise2D(`burn-h${i}`, t / 19, i) * 0.6) * 34 * soft(b, 0, 18) * (0.7 + 0.3 * power);
    // it shrinks away where the edge comes to the rim of the sheet, and when nothing is left to burn
    const inside = Math.min(x - SHEET.x, SHEET.x + SHEET.w - x, y - SHEET.y, SHEET.y + SHEET.h - y);
    return { i, x, y, high: Math.min(high, y + 56) * soft(inside, 0, 26) * (1 - soft(b, BURN - 10, 24)), lean: noise2D(`burn-l${i}`, t / 21, i) * 9 };
  }).filter((q) => isOnSheet(q.x, q.y) && q.high > 0.6);
  const tongue = (q: (typeof flames)[number], k: number) => { const [w, h, l] = [q.high * 0.27 * k, q.high * k, q.lean * k]; return `M${(q.x - w).toFixed(2)} ${q.y.toFixed(2)}c${-w * 0.5} ${-h * 0.36} ${w * 0.5 + l * 0.2} ${-h * 0.55} ${w + l} ${-h}c${w * 0.35} ${h * 0.4} ${w * 1.6 - l * 0.6} ${h * 0.6} ${w - l} ${h}a${w} ${w * 0.8} 0 0 1 ${-w * 2} 0Z`; };
  const ash = isLite ? [] : ashFlakes().map((q) => ({ ...q, age: b - q.born })).filter((q) => q.age > 0 && q.age < (q.isLoose ? 40 : 15));
  return (
    <OnObject size={size} isBehind opacity={seen}>
      <defs>
        <clipPath id={`${id}-s`}><rect {...paper} rx="3" /></clipPath>
        <clipPath id={`${id}-r`}><path d={`M${line(restAt(b))}Z`} /></clipPath>
      </defs>
      <g transform={belowMark(room, 56)}>
      <g transform={`translate(100 66) rotate(${-3 + (1 - come) * -9}) scale(${mix(0.6, 1, come)}) translate(-100 -66)`} opacity={soft(real, 0, 14)}>
        <g clipPath={`url(#${id}-r)`}>
          <rect {...paper} rx="3" fill={INK} opacity="0.13" transform="translate(6 8)" />
          <rect {...paper} rx="3" fill="#FFFDF5" />
          <g clipPath={`url(#${id}-s)`}>
            <rect x={SHEET.x + 22} y={SHEET.y + 20} width="92" height="10" rx="5" fill="#AEB9CC" />
            <path d={range(13).map((i) => `M${SHEET.x + 22} ${SHEET.y + 48 + i * 14}h${i % 4 === 3 ? 150 : 252}`).join("")} stroke="#D5DBE6" strokeWidth="4" fill="none" />
            {/* the heat runs ahead of the edge and browns the paper first */}
            {b > -8 && SINGED.map(([ahead, colour]) => <path key={ahead} d={`M${edge}L${line([...edgeAt(b + ahead)].reverse())}Z`} fill={colour} />)}
          </g>
          <rect {...paper} rx="3" fill="none" stroke={INK} strokeWidth="5" />
        </g>
        {/* coal that is still hanging on: a dark film behind the edge, thinner and thinner */}
        {isBurning && (
          <g clipPath={`url(#${id}-s)`} fill="none">
            <path d={`M${edge}`} stroke="#F08A3C" strokeWidth="22" opacity={0.2 * breath} />
            <path d={`M${edge}`} stroke="#E5542A" strokeWidth="6.5" />
            <path d={`M${edge}`} stroke="#FFB52E" strokeWidth="3.4" />
            <path d={`M${edge}`} stroke="#FFF0B8" strokeWidth="1.5" opacity={breath} />
          </g>
        )}
        {ash.map((q) => {
          // it hangs for some frames and rolls up like a dry leaf, then the hot air takes it
          const curl = ramp(q.age, 0, 13);
          const loose = Math.max(0, q.age - 9 - random(`ash-l${q.i}`) * 7);
          const x = q.x + noise2D(`ash-n${q.i}`, q.age / 16, 0) * loose * 1.3;
          const y = q.y - loose * (1.1 + random(`ash-v${q.i}`) * 1.4) - loose * loose * 0.02;
          const r = q.r * soft(q.age, 0, 5) * (1 - (q.isLoose ? ramp(q.age, 16, 40) * 0.8 : ramp(q.age, 5, 15)));
          const flat = mix(1, 0.34, EASE.inOut(curl)) * (loose ? 0.62 + 0.38 * softAbs(Math.cos(q.age / 8 + q.i)) : 1);
          return (
            <g key={q.i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(38 + q.i * 47 * (0.12 + curl * 0.06) + loose * (q.i % 2 ? 4 : -4)).toFixed(2)}) scale(${(r / 10).toFixed(3)} ${((r / 10) * flat).toFixed(3)})`} opacity={(1 - soft(q.age, 24, 16)) * clearOfMark(x, y - r, W > H)}>
              <path d="M-9 -3L-3 -9L5 -8L10 -1L6 8L-2 7L-8 5Z" fill="#37322F" stroke="#1B1614" strokeWidth="1.8" />{q.age < 14 && <path d="M-9 -3L-3 -9L5 -8L10 -1L6 8L-2 7L-8 5Z" fill="none" stroke="#E5542A" strokeWidth="1.8" opacity={1 - soft(q.age, 4, 10)} />}
              <path d="M-7 3C-3 8 4 8 8 2C4 4 -3 4 -7 3Z" fill="#8C8681" opacity={curl} />
            </g>
          );
        })}
        {flames.length > 0 && <path d={flames.map((q) => tongue(q, 1)).join("")} fill="#F0803A" stroke="#B9401A" strokeWidth="2.4" />}
        {flames.length > 0 && <path d={flames.map((q) => tongue(q, 0.58)).join("")} fill="#FFD04A" />}
        {range(isLite ? 12 : 40).map((i) => {
          // embers: born at the edge, carried up by hot air in curls, cooling from yellow to red
          const life = 26 + random(`ember-l${i}`) * 22;
          const round = Math.floor((b - 5) / life + random(`ember-p${i}`));
          const age = ((b - 5) / life + random(`ember-p${i}`) - round) * life;
          const born = b - age;
          if (born < 3 || born > BURN) return null;
          const [x0, y0] = onEdge((random(`ember-q${i}-${round}`) - 0.5) * 330, born);
          if (!isOnSheet(x0, y0)) return null;
          const k = age / life;
          const [x, y] = [x0 + noise2D(`ember${i}`, age / 13, round) * age * 1.5, y0 - age * (1.5 + random(`ember-v${i}`) * 1.6)];
          return <circle key={i} cx={x} cy={y} r={mix(3.4, 1.1, k)} fill={interpolateColors(k, [0.2, 0.7], ["#FFC53D", "#F0803A"])} stroke="#B9401A" strokeWidth="1.1" opacity={soft(k, 0, 0.14) * (1 - soft(k, 0.55, 0.45)) * clearOfMark(x, y - 3, W > H)} />;
        })}
      </g>
      </g>
    </OnObject>
  );
};

/* ------------------------------------------------------------------ frost on the glass */
/** Ice flowers grow in from the edges of the picture, as on a window: winter, cold, "applications are frozen". */
export const Frost: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const { real: t, W, H, u, isLite, isOn, seen, power } = useSlowFx(fx);
  const grown = slowly(t, 0.72 * (0.7 + 0.3 * power), 40); // the needles start slowly, one after the other
  const id = `frost-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn) return null;
  const twigs = frostOn(W, H, zone?.text);
  // neighbours share a path: a few middle-sized paths are painted far faster than one with thousands of lines
  const beds: string[][] = [[], [], []];
  for (const q of twigs) {
    const long = lengthAt(q, grown);
    if (long < 0.3 * u || (isLite && q.level === 2)) continue;
    const bed = Math.floor(q.crystal / 2);
    beds[q.level][bed] = `${beds[q.level][bed] ?? ""}M${q.x.toFixed(2)} ${q.y.toFixed(2)}l${(q.ux * long).toFixed(2)} ${(q.uy * long).toFixed(2)}`;
  }
  const layer = (level: number, stroke: string, width: number, strokeLinecap: "butt" | "round" = "round") => beds[level].map((d, bed) => <path key={`${level}${stroke}${bed}`} d={d} stroke={stroke} strokeWidth={width * u} strokeLinecap={strokeLinecap} />);
  const cold = EASE.inOut(ramp(t, 0, 80));
  const rims = [[0, 0, W, H * 0.085, "y"], [0, H * 0.84, W, H * 0.16, "yr"], [0, 0, W * 0.13, H, "x"], [W * 0.87, 0, W * 0.13, H, "xr"]] as const;
  return (
    <Full opacity={seen}>
      <defs>
        {rims.map(([, , , , way]) => <linearGradient key={way} id={`${id}${way}`} x1={way === "xr" ? 1 : 0} x2={way === "x" ? 1 : 0} y1={way === "yr" ? 1 : 0} y2={way === "y" ? 1 : 0}><stop offset="0" stopColor="#A9CDF6" stopOpacity="0.6" /><stop offset="0.4" stopColor="#BBD7F8" stopOpacity="0.27" /><stop offset="1" stopColor="#CFE2FA" stopOpacity="0" /></linearGradient>)}
      </defs>
      {/* breath on the glass: it goes milky before the first needles appear */}
      {rims.map(([x, y, w, h, way]) => <rect key={way} x={x} y={y} width={w} height={h} fill={`url(#${id}${way})`} opacity={cold} />)}
      <g fill="none">
        {layer(2, "#8FB7EA", 3.2, "butt")}
        {layer(1, "#5E92D8", 7.6)}
        {layer(0, "#3F74C2", 12)}
        {layer(1, "#F3F8FF", 3.4)}
        {layer(0, "#FFFFFF", 6.4)}
      </g>
      {/* flat faces of the ice catch the light one after the other */}
      {!isLite && range(16).map((i) => {
        const clock = t / 118 + random(`glint-p${i}`);
        const round = Math.floor(clock);
        const k = Math.sin(Math.PI * ramp(clock - round, 0, 0.5)) ** 2;
        const q = twigs[Math.floor(random(`glint-${i}-${round}`) * twigs.length)];
        if (k <= 0.02 || q.level === 2 || lengthAt(q, grown - 12) < 20 * u) return null;
        const r = (15 + random(`glint-r${i}`) * 13) * u * k;
        return <path key={i} d={`M0 ${-r}Q${r * 0.1} ${-r * 0.1} ${r} 0Q${r * 0.1} ${r * 0.1} 0 ${r}Q${-r * 0.1} ${r * 0.1} ${-r} 0Q${-r * 0.1} ${-r * 0.1} 0 ${-r}Z`} fill="#FFFFFF" stroke="#3F74C2" strokeWidth={2.2 * u * Math.min(1, k * 3)} transform={`translate(${(q.x + q.ux * q.long * 0.5).toFixed(2)} ${(q.y + q.uy * q.long * 0.5).toFixed(2)}) rotate(${(k * 24).toFixed(2)})`} />;
      })}
    </Full>
  );
};

/* ------------------------------------------------------------------ crumpled paper */
const FINE = 4; // steps between two of the six tones, so a facet that turns gets lighter without a hop
const TONES = Array.from({ length: 5 * FINE + 1 }, (_, i) => interpolateColors(i / FINE, [0, 1, 2, 3, 4, 5], ["#9FA9BF", "#B7C0D1", "#CDD4E1", "#E0E5EE", "#F0F3F8", "#FFFFFF"]));
const LAYERS = 20;
/** The sheet in space, seen from the front: facets sorted into layers from far to near, equal tones drawn as one path. */
const PaperSheet: React.FC<{ state: number; grow?: number; turn?: number; isLite: boolean }> = ({ state, grow = 1, turn = 0, isLite }) => {
  const raw = paperAt(state, grow);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const corner = (i: number) => [raw[i * 3] * c - raw[i * 3 + 1] * s, raw[i * 3] * s + raw[i * 3 + 1] * c, raw[i * 3 + 2]] as const;
  const facets = FACETS.map((f, i) => {
    const [a, b, d] = f.map(corner);
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const isFront = n[2] > 0;
    const long = (Math.hypot(n[0], n[1], n[2]) || 1) * (isFront ? 1 : -1);
    const light = Math.max(0, (n[0] * -0.42 + n[1] * -0.62 + n[2] * 0.66) / long); // from the upper left, in front
    const z = (a[2] + b[2] + d[2]) / 3;
    return { i, isFront, z, tone: Math.max(0, Math.min(5 * FINE, Math.round((light * 6.6 + 0.65 * (1 - ramp(state, 0, 6)) - 0.5) * FINE))), at: [a, b, d], d: `M${[a, b, d].map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}Z` };
  });
  const low = Math.min(...facets.map((q) => q.z)); const high = Math.max(...facets.map((q) => q.z)) + 0.01;
  const layers = range(LAYERS).map((l) => facets.filter((q) => Math.floor(((q.z - low) / (high - low)) * LAYERS) === l));
  const print = (list: typeof facets) => list.filter((q) => q.isFront).flatMap((q) => PRINT[q.i].map((piece) => `M${piece.map((share) => [0, 1].map((x) => (share[0] * q.at[0][x] + share[1] * q.at[1][x] + share[2] * q.at[2][x]).toFixed(2)).join(" ")).join("L")}`)).join("");
  return (
    <>
      <path d={facets.map((q) => q.d).join("")} fill={INK} stroke={INK} strokeWidth="8" />
      {layers.map((list, l) => (
        <g key={l}>
          {TONES.map((colour, tone) => { const d = list.filter((q) => q.tone === tone).map((q) => q.d).join(""); return d && <path key={tone} d={d} fill={colour} stroke={state < 2 ? colour : TONES[Math.max(0, tone - FINE)]} strokeWidth="0.9" />; })}
          {!isLite && state >= 2 && <path d={print(list)} fill="none" stroke="#7F8CA6" strokeWidth="3.6" strokeLinecap="butt" />}
        </g>
      ))}
      {state < 2 && <path d={print(facets)} fill="none" stroke="#7F8CA6" strokeWidth="3.6" strokeLinecap="butt" />}
    </>
  );
};

const BALL = TIGHT + 6;
const REST = { x: 243, y: 191 - BALL };
/** Height above the floor of a ball let go at `high`: free fall, then one low hop and it lies: paper hardly springs. */
const dropped = (age: number, high: number) => {
  const g = 2.7; // a ball of 6 cm, half as fast as life
  let [a, v] = [age - Math.sqrt((2 * high) / g), Math.sqrt(2 * high * g)];
  if (a < 0) return high - (g * age * age) / 2;
  for (let i = 0; i < 2; i++) { v *= 0.24; if (a < (2 * v) / g) return v * a - (g * a * a) / 2; a -= (2 * v) / g; }
  return 0;
};
/**
 * A sheet of paper behind the object is squeezed into a ball, which drops beside it, hops once and springs open a
 * little: "forget the old rules", a rejected application. `isOpening`: a ball falls in and unfolds behind the object.
 */
export const PaperCrumple: React.FC<ObjectFx & { isOpening?: boolean }> = ({ size, room, isOpening, ...fx }) => {
  const { t, real, isLite, isOn, seen } = useSlowFx(fx, 0.72);
  if (!isOn) return null;
  const middle = { x: 100, y: 62 };
  let [x, y, state, grow, turn] = [middle.x, middle.y, 0, 1, -0.05];
  if (isOpening) {
    // in it falls, rests, jumps up to the shoulder of the object, opens and slides behind it; the folds stay in the paper
    const jump = EASE.camera(ramp(t, 30, 54));
    const open = EASE.inOut(ramp(t, 50, 98));
    const slide = EASE.inOut(ramp(t, 58, 98));
    const fall = dropped(t, 330);
    x = mix(mix(REST.x, 192, jump), middle.x, slide); y = mix(mix(REST.y - fall, 2, jump) - 26 * Math.sin(Math.PI * jump), middle.y, slide);
    state = mix(SQUEEZED, 5, open); grow = 1 + 0.12 * (1 - open);
    turn = -0.05 - 1.9 * (1 - jump) + (1 - EASE.out(ramp(t, 0, 30))) * -1.4 + Math.sin(t / 26) * 0.012 * open;
  } else {
    // three squeezes, each one harder: the first fold gives way easily, the ball hardly any more
    const squeeze = 0.5 * EASE.inOut(ramp(t, 13, 36)) + 0.28 * EASE.inOut(ramp(t, 38, 54)) + 0.22 * EASE.inOut(ramp(t, 56, 69));
    state = squeeze * SQUEEZED;
    const away = EASE.inOut(ramp(t, 13, 48));
    const loose = Math.max(0, t - 73);
    const roll = EASE.camera(ramp(t, 80, 118)) * 7;
    // while it is still big it stays far enough inside the picture of a Short
    const wide = TIGHT + 126 * (1 - squeeze) ** 2.1;
    x = -6 * Math.log(Math.exp(-mix(middle.x, REST.x - 7, away) / 6) + Math.exp((wide - 272) / 6)) + roll; // the smaller of the two, without a corner
    y = t < 73 ? mix(middle.y, 6, away) : REST.y - dropped(loose, REST.y - 6);
    grow = 1 + 0.13 * (loose ? 1 - Math.exp(-loose / 16) : 0); // the folds are springs
    turn = -0.05 + away * 0.5 + EASE.camera(ramp(t, 73, 95)) * 0.55 + roll / BALL;
  }
  const high = Math.max(0, REST.y - y);
  const near = isOpening ? 1 - ramp(t, 36, 48) : ramp(t, 58, 73);
  const come = isOpening ? 1 : EASE.inOut(ramp(real, 0, 28));
  return (
    <OnObject size={size} isBehind opacity={seen * soft(real, 0, 14)}>
      <g transform={belowMark(room, 60)}>
      {near > 0 && <ellipse cx={x} cy={REST.y + BALL} rx={BALL * (0.75 + high / 260)} ry={5} fill={INK} opacity={0.2 * near * (1 - Math.min(0.8, high / 220))} />}
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(mix(0.7, 1, come) * mix(0.86, 1, ramp(state, 0, SQUEEZED * 0.8))).toFixed(4)})`}>
        <PaperSheet state={state} grow={grow} turn={turn} isLite={isLite} />
      </g>
      </g>
    </OnObject>
  );
};
export const PaperOpen: React.FC<ObjectFx> = (fx) => <PaperCrumple {...fx} isOpening />;

/* ------------------------------------------------------------------ sparks of a cut-off saw */
/** Colours of cooling steel, by the share of its life that has gone: about 1600 °C to dull red. */
const HEAT = [[0, "#FFF3B8", "#F29A2E"], [0.2, "#FFC53D", "#E0701F"], [0.48, "#F58A32", "#B9401A"], [0.76, "#C8482A", "#7E2413"]] as const;
const WHEEL = 25;
const PER_FRAME = 5.6;
/** Beam, saw and sparks on the artboard, for a floor at height `ground`: `back` lies behind the object, `front` before it. */
const drawGrinder = ({ t, power, isLite, isLow, ground, id }: { t: number; power: number; isLite: boolean; isLow: boolean; ground: number; id: string }) => {
  const down = EASE.camera(ramp(t, 0, 16));
  const cut = t - 15; // from here the wheel touches the steel
  const rate = PER_FRAME * (isLite ? 0.45 : 1) * power;
  // pressed harder and softer, as by a real arm; every spark has its number, so nothing changes between two frames
  const alive = cut <= 0 ? [] : range(Math.ceil(LONGEST * rate)).map((k) => Math.floor(cut * rate) - k).filter((n) => {
    const born = n / rate;
    return n >= 0 && random(`press${n % 977}`) < (0.72 + 0.28 * Math.sin(born / 19) * Math.sin(born / 7.3 + 1)) * ramp(born, -4, 16);
  }).map((n) => ({ n, s: sparkOf(n, ground), age: cut - n / rate })).filter(({ s, age }) => age < Math.min(s.life, s.burst + 11) && (s.isLow || !isLow));
  const streaks = alive.filter(({ s, age }) => age < s.burst);
  const at = (s: ReturnType<typeof sparkOf>, age: number) => placeOf(s, age).map((v) => v.toFixed(2)).join(" ");
  const shower = (isFront: boolean) => HEAT.map(([from, core, rim], h) => {
    const list = streaks.filter(({ s, age }) => { const k = age / s.life; return s.isFront === isFront && k >= from && k < (HEAT[h + 1]?.[0] ?? 2); });
    // a streak is the way flown while the shutter is open: long and bright near the wheel, short at the end, thin at its tail
    const open = [3.4, 2.8, 2.1, 1.5][h];
    const tail = list.map(({ s, age }) => `M${at(s, Math.max(0, age - open))}L${at(s, Math.max(0, age - open * 0.5))}`).join("");
    const head = list.map(({ s, age }) => `M${at(s, Math.max(0, age - open * 0.55))}L${at(s, Math.max(0, age - open * 0.25))}L${at(s, age)}`).join("");
    const w = [1.5, 1.4, 1.2, 0.95][h];
    return head && <g key={h}><path d={tail} stroke={rim} strokeWidth={w * 0.55 + 0.7} /><path d={head} stroke={rim} strokeWidth={w + 1.2} /><path d={`${tail}${head}`} stroke={core} strokeWidth={w * 0.8} /></g>;
  });
  const bursts = (isFront: boolean) => {
    const d = alive.filter(({ s, age }) => s.isFront === isFront && age >= s.burst).flatMap(({ n, s, age }) => raysOf(n, s, age - s.burst)).map((q) => `M${q[0].toFixed(2)} ${q[1].toFixed(2)}L${q[2].toFixed(2)} ${q[3].toFixed(2)}`).join("");
    return d && <><path d={d} stroke="#E0701F" strokeWidth="2" /><path d={d} stroke="#FFE07A" strokeWidth="0.95" /></>;
  };
  const heat = ramp(cut, 0, 10) * (0.9 + 0.1 * noise2D("grind-heat", t / 16, 0));
  const [wx, wy] = [START.x, START.y - WHEEL + 3];
  const pivot = [-118, START.y - 14];
  const back = (
    <>
        <defs><radialGradient id={`${id}-g`}><stop offset="0" stopColor="#FFB52E" stopOpacity="0.62" /><stop offset="0.3" stopColor="#FFC04A" stopOpacity="0.36" /><stop offset="0.65" stopColor="#FFD37A" stopOpacity="0.1" /><stop offset="1" stopColor="#FFD37A" stopOpacity="0" /></radialGradient></defs>
        <circle cx={START.x + 8} cy={START.y} r="74" fill={`url(#${id}-g)`} opacity={heat} />
        <g fill="none">{shower(false)}{bursts(false)}</g>
        {/* the beam comes in from the side of the picture; its end glows where it is cut */}
        <path d={`M-900 ${START.y}H${START.x + 5}V${START.y + 21}H-900Z`} fill="#8E9BB3" stroke={INK} strokeWidth="5" />
        <path d={`M-900 ${START.y + 5.5}H${START.x + 2}`} stroke="#C9D2E1" strokeWidth="4" /><path d={`M-900 ${START.y + 16}H${START.x + 2}`} stroke="#6C7A95" strokeWidth="4" />
        <path d={`M${START.x - 20} ${START.y + 3}H${START.x + 2.5}V${START.y + 15}Z`} fill="#F58A32" opacity={0.85 * heat} />
        <g transform={`rotate(${((1 - down) * -17).toFixed(2)} ${pivot[0]} ${pivot[1]})`}>
          <path d={`M${pivot[0]} ${pivot[1]}L${wx} ${wy}`} stroke={INK} strokeWidth="17" /><path d={`M${pivot[0]} ${pivot[1]}L${wx} ${wy}`} stroke="#3C4A66" strokeWidth="8" />
          <circle cx={wx} cy={wy} r={WHEEL} fill="#4A5163" stroke={INK} strokeWidth="4.4" />
          <circle cx={wx} cy={wy} r={WHEEL - 6} fill="none" stroke="#707A90" strokeWidth="2.4" strokeDasharray="17 9 6 9" transform={`rotate(${-t * 19} ${wx} ${wy})`} />
          <path d={`M${wx - WHEEL - 7} ${wy + 3}A${WHEEL + 7} ${WHEEL + 7} 0 0 1 ${wx + WHEEL + 5} ${wy - 11}L${wx + 9} ${wy - 3}A10 10 0 0 0 ${wx - 9} ${wy + 3}Z`} fill={COLORS.yellow} stroke={INK} strokeWidth="4.6" />
          <circle cx={wx} cy={wy} r="7.5" fill="#D5DBE6" stroke={INK} strokeWidth="4" />
        </g>
        <path d={`M${pivot[0] - 17} ${START.y}L${pivot[0] - 8} ${pivot[1] - 4}H${pivot[0] + 8}L${pivot[0] + 17} ${START.y}Z`} fill="#3C4A66" stroke={INK} strokeWidth="4.6" /><circle cx={pivot[0]} cy={pivot[1]} r="4" fill="#D5DBE6" stroke={INK} strokeWidth="3" />
        {cut > 0 && <path d={range(8).map((i) => { const a = -0.9 + (i / 7) * 1.9; const r = 9 + noise2D(`grind-star${i}`, t / 9, i) * 5 + (i % 2) * 6; return `M${START.x + 3} ${START.y}L${(START.x + 3 + Math.cos(a) * r).toFixed(2)} ${(START.y + Math.sin(a) * r).toFixed(2)}`; }).join("")} stroke="#FFF3B8" strokeWidth="3" opacity={heat} />}
    </>
  );
  return { cut, back, front: <g fill="none">{shower(true)}{bursts(true)}</g> };
};
/** A cut-off saw comes down on a steel beam and throws a shower of sparks: trades, metal, hard work. This one works beside the object of a 16:9 scene. */
export const GrinderSparks: React.FC<ObjectFx> = ({ size, ...fx }) => {
  const { t, real, W, H, isLite, isOn, seen, power } = useSlowFx(fx, 0.6, { wake: 24 });
  const id = `grind-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn || H > W) return null;
  const { back, front } = drawGrinder({ t, power, isLite, isLow: true, ground: FLOOR, id });
  return (
    <>
      <OnObject size={size} isBehind opacity={seen * soft(real, 0, 16)}>{back}</OnObject>
      {/* a few fly past in front of the object; the floor ends above the text */}
      <OnObject size={size} opacity={seen}>{front}</OnObject>
    </>
  );
};
/** The same on a Short, where the room is: under the words, the whole width of the picture. */
export const GrinderFloor: React.FC<SceneFx> = (fx) => {
  const { t, real, W, H, u, isLite, isOn, seen, power } = useSlowFx(fx, 0.6, { wake: 24 });
  const id = `grind-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (!isOn || W > H) return null;
  const DROP = 104; // from the wheel down to the floor
  const k = 2.6 * u;
  const { cut, back, front } = drawGrinder({ t, power, isLite, isLow: false, ground: START.y + DROP, id });
  // what has gone out lies on the floor as black grit, more and more of it
  const grit = range(Math.min(90, Math.max(0, Math.floor((cut - 40) * 0.8)))).map((i) => `M${(START.x + 40 + random(`grit-x${i}`) ** 0.8 * 290).toFixed(2)} ${(START.y + DROP + (random(`grit-y${i}`) - 0.4) * 9).toFixed(2)}h.01`).join("");
  return (
    <Full opacity={seen * soft(real, 0, 16)}>
      <g transform={`translate(${285 * u} ${H * 0.945}) scale(${k}) translate(${-START.x} ${-START.y - DROP})`}>
        <ellipse cx={START.x + 150} cy={START.y + DROP + 1} rx="170" ry="8" fill={INK} opacity="0.1" />
        {back}
        <path d={grit} stroke="#4A3B36" strokeWidth="2" />
        {front}
      </g>
    </Full>
  );
};
