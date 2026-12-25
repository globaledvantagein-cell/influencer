import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { COLORS, FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { hump, inOut, settle, soft as ease } from "./packTiming";
import { ellipse, type Kitchen, kitchenOf, n1, ROOM_ON_LONG, SPARE } from "./pack14Board";
import { type Coin, type CoinTone, drawCoins, TONES } from "./pack19Coins";
import { type Arc, ARCS_ON, arcTo, bellHalf, BREAKS, COIN_R, coinsOn, dropsOn, floatAt, flowAt, hitsAt, onArc, PACE as FOUNTAIN_PACE, pigeonAt, ribbon, rumbleAt, SINK, sinkAt, WISH, wishAt } from "./pack19Fountain";
import { BIG, type BigCoin, bigCoinAt, DONE, EACH_MONTH, ENTRY, flipOf, GAPS, IN_BASKET, JAR, jarCoinsAt, jarJolt, JARS, LAP, LAST_LAND, LAST_MONTH, MONTHS, PACE as JAR_PACE, pageAt, pushedAt, RAIL, railY, RIM } from "./pack19Jar";
import { farRainAt, FASTEST, hangAt, knockAt, nearHitsAt, nearTagsAt, PACE as RAIN_PACE, SCANS, shopClock, shopPlaces, type Sign, signOf, type Tag } from "./pack19Rain";
import * as towers from "./pack19Towers";
import { bladeAt, envelopeAt, fanAt, FULL, JOBS, type Note, noteAt, NOTES, PACE as WHIRL_PACE, RING, ringNoteAt, sheetOf, startOf, whirlPlaces, windOn } from "./pack19Whirl";

/**
 * Money: what it does, never how much of it there is. No real notes or coins, no amounts.
 * Every effect has two parts with one name and one clock: `scene` lies behind everything, knows where the words are and fills
 * the free part of the page; `object` moves the hero object and draws in front of it. Laws and numbers are in the motion files.
 */
const cleanId = (id: string) => id.replace(/:/g, "");
/** A soft line: it bends from the middle of one side to the middle of the next, the points are its corners. */
const soft = (points: readonly (readonly [number, number])[], isClosed = false) => {
  if (points.length < 3) return "";
  const to = points.slice(1, isClosed ? undefined : -1).map(([x, y], i) => { const next = points[(i + 2) % points.length]; return `Q${n1(x)} ${n1(y)} ${n1((x + next[0]) / 2)} ${n1((y + next[1]) / 2)}`; }).join("");
  const [first, last] = [points[0], points[points.length - 1]];
  return isClosed ? `M${n1((first[0] + points[1][0]) / 2)} ${n1((first[1] + points[1][1]) / 2)}${to}Q${n1(first[0])} ${n1(first[1])} ${n1((first[0] + points[1][0]) / 2)} ${n1((first[1] + points[1][1]) / 2)}Z` : `M${n1(first[0])} ${n1(first[1])}${to}L${n1(last[0])} ${n1(last[1])}`;
};
const closed = (points: readonly (readonly [number, number])[]) => soft(points, true);
/** Moves the hero object itself: `x`, `y` in board units, `turn` in degrees round its foot. */
const MoveObject: React.FC<{ id: string; size: number; x?: number; y: number; turn?: number }> = ({ id, size, x = 0, y, turn = 0 }) => (
  <>
    <i id={id} style={{ display: "none" }} />
    <style>{`[data-scene-object]:has(~ #${id}) { translate: ${((x * size) / 200).toFixed(2)}px ${((y * size) / 200).toFixed(2)}px; rotate: ${turn.toFixed(2)}deg; transform-origin: 50% 94%; }`}</style>
  </>
);
/** Coins of one metal that do not lie on each other. */
const Coins: React.FC<{ coins: readonly Coin[]; tone?: CoinTone; line?: number }> = ({ coins, tone = TONES.gold, line = 1.8 }) => {
  if (!coins.length) return null;
  const { body, ribs, face, ring, mark, light } = drawCoins(coins);
  return (
    <g fill="none">
      <path d={body} fill={tone.side} stroke={INK} strokeWidth={line} />
      {ribs && <path d={ribs} stroke={INK} strokeWidth={line * 0.4} opacity="0.55" />}
      <path d={face} fill={tone.face} stroke={INK} strokeWidth={line * 0.62} /><path d={ring} stroke={tone.ring} strokeWidth={line * 0.8} />
      {mark && <path d={mark} stroke={tone.mark} strokeWidth={line * 0.95} />}{light && <path d={light} stroke={tone.light} strokeWidth={line * 0.85} />}
    </g>
  );
};

const Shadow: React.FC<{ x: number; y?: number; rx: number; ry?: number }> = ({ x, y = 0, rx, ry = 4.5 }) => <path d={ellipse(x, y, rx, ry)} fill={INK} opacity="0.2" />;
/** The tabletop things stand on, from edge to edge, with its front down to the foot of the page on a Short. It is pushed in at the start. */
const Table: React.FC<{ kitchen: Kitchen; t: number; top: string; light: string; grain: string; edge: string; front: string; children?: React.ReactNode }> = ({ kitchen: { isShort, left, right, foot, ground }, t, top, light, grain, edge, front, children }) => {
  const [x0, x1] = [left - SPARE, right + SPARE];
  const [y0, y1, y2] = [ground - 11, ground + 6, ground + 11];
  const come = EASE.inOut(ramp(t, 0, 26));
  return (
    <g transform={isShort ? `translate(0 ${n1((1 - come) * 70)})` : `translate(${n1(100 * (1 - come))} 0) scale(${come.toFixed(4)} 1)`}>
      {isShort && <><path d={`M${x0} ${y2}H${x1}V${foot + SPARE}H${x0}Z`} fill={front} /><path d={`M${x0} ${y2}H${x1}V${y2 + 4}H${x0}Z`} fill={INK} opacity="0.35" />{children}</>}
      <path d={`M${x0} ${y0}H${x1}V${y1}H${x0}Z`} fill={top} />
      <path d={range(18).map((i) => { const x = mix(x0, x1 - 60, pick(i, "tgx")); const w = mix(20, 90, pick(i, "tgw")); return `M${n1(x)} ${n1(mix(y0 + 3, y1 - 2, (i * 0.618) % 1))}q${n1(w / 2)} ${n1(mix(-1.4, 1.4, pick(i, "tgb")))} ${n1(w)} 0`; }).join("")} fill="none" stroke={grain} strokeWidth="1.1" />
      <path d={`M${x0} ${y0 + 1.6}H${x1}`} stroke={light} strokeWidth="1.700" />
      <path d={`M${x0} ${y1}H${x1}V${y2}H${x0}Z`} fill={edge} /><path d={`M${x0} ${y0}H${x1}M${x0} ${y1}H${x1}M${x0} ${y2}H${x1}`} stroke={INK} strokeWidth="2.2" />
    </g>
  );
};

/* ------------------------------------------------------------------ CoinFountain */
const WATER = { ink: "#1D5790", deep: "#3C8BCB", body: "#79C2EC", light: "#D9F2FD" };
const STONE = { top: "#F1E7D6", face: "#D9CAB2", dark: "#AD9A7E", deep: "#7D6C55" };
const BOWL = { x: 100, y: 187, rx: 94, ry: 12 }; // the dish the object floats in
const RISE = 176;
const NOZZLES = [-1, 1].map((side) => ({ side, x: 100 + side * 37, y: 176 }));
/** Where the basins stand: one wide one under the words, on 16:9 one on each side of the object. */
const basinsOf = ({ isShort, left, right, foot, words }: Kitchen) => {
  const y = isShort ? foot - 82 : words.top - 72;
  if (isShort) return [{ x: 100, y, half: (right - left) / 2 - 10, ry: 25, high: 58, plate: 68, bell: 0, lands: [left + 15, right - 15], side: 0 }];
  return [-1, 1].map((side) => ({ x: 100 + side * (100 - left) * 0.62, y, half: 148, ry: 19, high: 45, plate: 66, bell: side * 38, lands: [100 + side * (100 - left) * 0.62 - side * 92], side }));
};
type Basin = ReturnType<typeof basinsOf>[number];
/** Middle of the front rim, `k` = distance from the middle of the basin, 0-1. */
const rimAt = ({ ry }: Basin, k: number) => (ry - 1) * Math.sqrt(1 - k * k) + 1.5;
const arcsOf = (basins: Basin[], top: number) => basins.flatMap(({ lands, y }) => lands.map((x) => { const nozzle = NOZZLES[x < 100 ? 0 : 1]; return arcTo(nozzle.x, nozzle.y, Math.min(RISE, nozzle.y - top), { x, y }); }));
const streakOf = (arc: Arc, t: number, seed: number) => range(9).map((j) => { const a = ((t * 1 + j * 5.3 + seed) % (BREAKS + 3)); if (a > t - ARCS_ON - 2 || a > BREAKS - 3) return ""; const [p, q] = [onArc(arc, a), onArc(arc, a + 2.2)]; const off = (pick(j, "fst") - 0.5) * 4; return `M${n1(p.x + off)} ${n1(p.y)}L${n1(q.x + off)} ${n1(q.y)}`; }).join("");
/** Stones of the square: rows of setts in arches, bigger towards the front. */
const settsOf = (rows: number) => range(rows).flatMap((row) => range(34).map((i) => { const w = 9 + row * 3; const x = (i - 17 + (row % 2) * 0.5) * w; return `M${n1(x)} ${n1(row * row * 1.9 + row * 5 + 5 + Math.abs((i % 6) - 3) * 0.7)}q${n1(w * 0.42)} -2 ${n1(w * 0.8)} 0`; })).join("");
const [SETTS, KERB_SETTS] = [settsOf(4), settsOf(2)];
const Square: React.FC<{ kitchen: Kitchen; top: number; t: number }> = ({ kitchen: { isShort, left, right, foot, words }, top, t }) => {
  const bottom = isShort ? foot + SPARE : words.top - 5;
  const [x0, x1] = [left - SPARE, right + SPARE];
  const come = EASE.inOut(ramp(t, 0, 26));
  return (
    <g transform={isShort ? `translate(0 ${n1((1 - come) * 90)})` : `translate(${n1(100 * (1 - come))} 0) scale(${come.toFixed(4)} 1)`}>
      <path d={`M${x0} ${n1(top)}H${x1}V${n1(bottom)}H${x0}Z`} fill="#C9C3CB" />
      <g transform={`translate(100 ${n1(top)})`} fill="none"><path d={isShort ? SETTS : KERB_SETTS} stroke="#8F889A" strokeWidth="1.7" /><path d={isShort ? SETTS : KERB_SETTS} transform="translate(0 1.5)" stroke="#E9E5EA" strokeWidth="1.2" /></g>
      <path d={`M${x0} ${n1(top)}H${x1}`} stroke={INK} strokeWidth="2.2" />
      {!isShort && <><path d={`M${x0} ${n1(bottom - 3)}H${x1}V${n1(bottom + 2)}H${x0}Z`} fill="#8F889A" stroke={INK} strokeWidth="2" /></>}
    </g>
  );
};
/** Town pigeon, foot at 0 0, looking to the right. */
const Pigeon: React.FC<{ t: number; scare: number; hop: number; down: number }> = ({ t, scare, hop, down }) => {
  const { way, up, wing, open, nod } = pigeonAt(t, scare);
  return (
    <g transform={`translate(${n1(way * hop)} ${n1(way * down - up)})`} stroke={INK} strokeWidth="1.8">
      {([["M0 -4V0h3.500M5 -4V0h3.500", 1 - open], ["M-1 -3l-3 5M4 -3l-2 5", open]] as const).map(([d, shown]) => shown > 0 && <path key={d} d={d} fill="none" stroke="#D2574A" strokeWidth="1.700" opacity={shown.toFixed(3)} />)}
      <path d="M-24 -6L-9 -13Q-3 -20 6 -19Q15 -17 13 -8Q9 -2 0 -2.500Q-9 -3 -14 -6Z" fill="#8E9CBB" /><path d="M-24 -6L-14 -11L-13 -6Z" fill="#4B5877" strokeWidth="1.300" />
      {open < 1 && <g opacity={(1 - open).toFixed(3)}><path d="M-12 -6Q-6 -16 6 -13Q7 -6 -2 -5Z" fill="#C6CFE2" strokeWidth="1.300" /><path d="M-7 -6L-3 -13M-2 -5.500L2 -13" strokeWidth="2.200" stroke="#4B5877" /></g>}
      {open > 0 && <path transform={`translate(0 -13) scale(1 ${open.toFixed(3)}) translate(0 13)`} d={`M-6 -13Q-10 ${n1(-24 - wing * 16)} -22 ${n1(-26 - wing * 22)}Q2 ${n1(-28 - wing * 16)} 8 -14Z`} fill="#C6CFE2" />}
      <g transform={`translate(${n1(nod * 3)} ${n1(nod * 0.8)})`}><path d="M5 -14Q5 -22 7 -26Q10 -31 15 -28Q18 -25 15 -21Q15 -16 13 -12Z" fill="#5F8E8A" /><path d="M7 -16Q10 -13.500 14 -15" fill="none" stroke="#9B6FB5" strokeWidth="2.200" /><path d="M16.500 -26L21 -23.500L16 -23Z" fill="#F0B95A" strokeWidth="1.200" /><circle cx="12.800" cy="-25.500" r="1.500" fill="#FF9D3C" strokeWidth="0.900" /></g>
    </g>
  );
};
/** Splash of a coin: a ring that runs out, a crown of drops, then the thread in the middle that shoots up last. */
const splashOf = (x: number, y: number, age: number, key: string) => {
  if (age > 34) return { rings: "", drops: "", crown: "", fade: 0 };
  const spread = 30 * EASE.out(age / 34);
  const high = hump(age, 14) * 9;
  const [wide, thread] = [ease(high, 0, 4), hump(age - 10, 16)]; // both begin and end as nothing
  return {
    rings: ellipse(x, y, spread, spread * 0.2) + (age > 5 ? ellipse(x, y, spread * 0.55 * ease(age, 5, 16), spread * 0.11 * ease(age, 5, 16)) : ""), fade: 1 - ease(age, 14, 34),
    crown: (wide > 0.02 ? `M${n1(x - (6 + age * 0.4) * wide)} ${n1(y - high)}Q${n1(x - 4 * wide)} ${n1(y - 2 * wide)} ${n1(x - 3 * wide)} ${n1(y)}H${n1(x + 3 * wide)}Q${n1(x + 4 * wide)} ${n1(y - 2 * wide)} ${n1(x + (6 + age * 0.4) * wide)} ${n1(y - high)}Q${n1(x)} ${n1(y - high * 0.2)} ${n1(x - (6 + age * 0.4) * wide)} ${n1(y - high)}Z` : "") + (thread > 0.02 ? `M${n1(x - 2.5 * thread)} ${n1(y)}L${n1(x)} ${n1(y - 13 * thread)}L${n1(x + 2.5 * thread)} ${n1(y)}Z` : ""),
    drops: range(5).map((i) => { const v = mix(2, 3.6, pick(i, `${key}v`)); const h = v * age - 0.18 * age * age; return h > 0 ? ellipse(x + (i - 2) * 0.62 * age * mix(0.7, 1.2, pick(i, `${key}x`)), y - h, 1.5 * ease(h, 0, 4)) : ""; }).join(""),
  };
};
/** Coins that lie on the ground of the basin from earlier wishes. */
const OLD_COINS = range(26).map((i) => { const a = i * 2.4; const k = Math.sqrt((i + 0.5) / 26); return { u: Math.cos(a) * k * 0.86, v: Math.sin(a) * k * 0.6, turn: mix(-20, 20, pick(i, "oct")) }; });
const BasinView: React.FC<{ id: string; basin: Basin; t: number; arcs: Arc[]; isLite?: boolean }> = ({ id, basin: { x, y, half, ry, high, plate, bell, side }, t, arcs, isLite }) => {
  const flow = flowAt(t);
  const lip = 13;
  const [inX, inY] = [half - lip, ry - lip * 0.34];
  const wave = (k: number, amp: number) => Math.sin(t * 0.11 + k) * amp;
  const near = arcs.filter((arc) => { const end = onArc(arc, arc.long).x; return Math.abs(end - x) < half; });
  const hits = near.flatMap((arc, j) => hitsAt(arc, t, SINK + 14).map(({ i, age }) => ({ x: onArc(arc, arc.long).x - x + (pick(i, `hit${j}`) - 0.5) * 7, age, i, inward: onArc(arc, arc.long).x < x ? 1 : -1 })));
  const splashes = hits.map(({ x: hx, age, i }) => splashOf(hx, 0, age, `sp${i % 7}`));
  const wish = t >= WISH ? splashOf(bell, -plate, t - WISH, "wish") : null;
  const sinking = hits.filter(({ age }) => age < SINK + 12).map(({ x: hx, age, i, inward }) => { const { way, side: slide, face } = sinkAt(age); return { x: hx + slide + inward * way * 14, y: 2 + way * 5, r: COIN_R * 0.92 * (1 - ease(age, SINK - 4, SINK + 12)), face, turn: slide * 2, i }; });
  const bells = range(8).map((i) => { const down = (i / 7) * plate; return [bellHalf(down, flow), -plate + down] as const; });
  const film = [...bells.map(([w, h]) => [bell - w, h] as const), ...[...bells].reverse().map(([w, h]) => [bell + w, h] as const)];
  const foot = bellHalf(plate, flow);
  const column = plate + 34 * flow + 2.2 * Math.sin(t * 0.21) * flow;
  const strands = range(isLite ? 5 : 9).map((i) => { const k = -0.86 + (i * 1.72) / (isLite ? 4 : 8); const fall = ((t * 0.035 + pick(i, "stn")) % 1); return range(2).map((n) => { const [a, b] = [((fall + n / 2) % 1) ** 2, Math.min(1, (((fall + n / 2) % 1) + 0.16) ** 2)]; return `M${n1(bell + k * bellHalf(a * plate, flow))} ${n1(-plate + a * plate)}L${n1(bell + k * bellHalf(b * plate, flow))} ${n1(-plate + b * plate)}`; }).join(""); }).join("");
  const wall = `M${n1(-half)} 0A${n1(half)} ${n1(ry)} 0 0 0 ${n1(half)} 0V9A${n1(half)} ${n1(ry)} 0 0 1 ${n1(-half)} 9Z`;
  const inset = half - 9;
  const onRim = (k: number, w: number, r: number) => [Math.sin(k) * w, Math.cos(k) * r] as const;
  const panels = range(6).map((i) => -1.38 + i * 0.46);
  return (
    <g transform={`translate(${n1(x + rumbleAt(t))} ${n1(y)})`}>
      <path d={`M${n1(-half - 6)} ${high}A${n1(half + 6)} ${n1(ry)} 0 0 0 ${n1(half + 6)} ${high}L${n1(half + 14)} ${high + 6}A${n1(half + 14)} ${n1(ry + 3)} 0 0 1 ${n1(-half - 14)} ${high + 6}Z`} fill={INK} opacity="0.2" />
      {/* wall: belly, foot, light side and shaded side, carved arches */}
      <g stroke={INK} strokeWidth="2.4">
        <path d={`M${n1(-inset)} 6V${high - 7}A${n1(inset)} ${n1(ry)} 0 0 0 ${n1(inset)} ${high - 7}V6Z`} fill={STONE.face} />
        <path d={`M${n1(inset * 0.52)} ${n1(ry * 0.8)}V${n1(high - 7 + ry * 0.85)}Q${n1(inset * 0.86)} ${n1(high - 7 + ry * 0.56)} ${n1(inset - 1)} ${high - 7}V8Z`} fill={STONE.dark} stroke="none" opacity="0.65" />
        {panels.map((k) => { const [a, b] = [onRim(k + 0.05, inset, ry), onRim(k + 0.41, inset, ry)]; const [h0, h1] = [16, high - 13]; return <path key={k} d={`M${n1(a[0])} ${n1(a[1] + h1)}V${n1(a[1] + h0 + 7)}Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 + h0 - 5)} ${n1(b[0])} ${n1(b[1] + h0 + 7)}V${n1(b[1] + h1)}Z`} fill={k > 0.4 ? "#A08C6F" : "#C3B196"} strokeWidth="1.7" />; })}
        <path d={panels.map((k) => { const [px, py] = onRim(k + 0.23, inset, ry); const base = py + high - 14; return `M${n1(px)} ${n1(base)}${[-1, -0.5, 0, 0.5, 1].map((q) => `M${n1(px)} ${n1(base)}Q${n1(px + q * 9)} ${n1(base - 5)} ${n1(px + q * 11)} ${n1(base - 13 + Math.abs(q) * 6)}`).join("")}`; }).join("")} fill="none" stroke={STONE.top} strokeWidth="2" />
        <path d={`M${n1(-half - 3)} ${high - 7}A${n1(half + 3)} ${n1(ry)} 0 0 0 ${n1(half + 3)} ${high - 7}V${high}A${n1(half + 3)} ${n1(ry)} 0 0 1 ${n1(-half - 3)} ${high}Z`} fill={STONE.dark} />
        {/* lip */}
        <path d={wall} fill={STONE.dark} /><path d={ellipse(0, 0, half, ry)} fill={STONE.top} />
      </g>
      <path d={range(9).map((i) => { const [px, py] = onRim(-1.4 + i * 0.35, half, ry); const [qx, qy] = onRim(-1.4 + i * 0.35, inX, inY); return `M${n1(px)} ${n1(py)}V${n1(py + 8)}M${n1(px)} ${n1(py)}L${n1(qx)} ${n1(qy)}`; }).join("")} stroke={STONE.deep} strokeWidth="1.3" />
      <path d={`M${n1(-half + 4)} 4A${n1(half)} ${n1(ry)} 0 0 0 ${n1(-half * 0.3)} ${n1(ry * 0.95 + 2.5)}`} fill="none" stroke="#fff" strokeWidth="1.8" opacity="0.8" />
      {/* water with the coins on its ground */}
      <path d={ellipse(0, 1, inX, inY)} fill={`url(#${id}pool)`} stroke={INK} strokeWidth="2" />
      <Coins coins={OLD_COINS.slice(0, isLite || side ? 14 : 26).map(({ u, v, turn }) => ({ x: u * inX, y: 2 + v * inY, r: 6, face: 0.36, turn }))} tone={TONES.drowned} line={1} />
      {range(2).map((n) => <Coins key={n} coins={sinking.filter(({ i }) => i % 2 === n)} tone={TONES.drowned} line={1.1} />)}
      <path d={range(11).map((i) => { const a = i * 2.4 + 0.6; const k = Math.sqrt((i + 0.5) / 11) * 0.86; const px = Math.cos(a) * k * inX + wave(i, 4); const py = Math.sin(a) * k * inY; const w = mix(9, 24, pick(i, "wvw")); return `M${n1(px - w / 2)} ${n1(py)}q${n1(w / 4)} ${n1(wave(i * 2, 1.6) - 1.4)} ${n1(w / 2)} 0t${n1(w / 2)} 0`; }).join("")} fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.75" />
      <path d={`M${n1(-inX * 0.99)} -1A${n1(inX)} ${n1(inY)} 0 0 1 ${n1(inX * 0.99)} -1A${n1(inX)} ${n1(inY - 3)} 0 0 0 ${n1(-inX * 0.99)} -1Z`} fill="#1E4F7E" opacity="0.45" />
      {flow > 0.3 && [0, 0.5].map((o) => { const k = (t * 0.02 + o) % 1; const w = foot * (1 + k * 0.3); return w * 1 < inX - Math.abs(bell) ? <path key={o} d={ellipse(bell, 0, w, w * 0.16)} fill="none" stroke="#fff" strokeWidth="1.5" opacity={(hump(k, 1) * 0.8 * ease(flow, 0.3, 0.8) * ease(inX - Math.abs(bell) - w, 0, 8)).toFixed(3)} /> : null; })}
      {splashes.map((q, i) => q.fade > 0 && <path key={i} d={q.rings} fill="none" stroke="#fff" strokeWidth="1.6" opacity={q.fade.toFixed(3)} />)}
      {/* pillar with the round plate the bell comes from */}
      <g stroke={INK} strokeWidth="2.2">
        <path d={`M${n1(bell - 8)} 4Q${n1(bell - 5)} ${n1(-plate * 0.5)} ${n1(bell - 9)} ${n1(-plate + 6)}H${n1(bell + 9)}Q${n1(bell + 5)} ${n1(-plate * 0.5)} ${n1(bell + 8)} 4Q${bell} 7 ${n1(bell - 8)} 4Z`} fill={STONE.face} /><path d={`M${n1(bell + 2)} 4Q${n1(bell + 1)} ${n1(-plate * 0.5)} ${n1(bell + 3)} ${n1(-plate + 6)}H${n1(bell + 8)}Q${n1(bell + 4)} ${n1(-plate * 0.5)} ${n1(bell + 7)} 4Z`} fill={STONE.dark} stroke="none" />
        <path d={`M${bell - 13} ${-plate}V${-plate + 5}Q${bell} ${-plate + 11} ${bell + 13} ${-plate + 5}V${-plate}Z`} fill="#A9742C" /><path d={ellipse(bell, -plate, 13, 3.4)} fill="#F0BE62" />
      </g>
      {flow > 0.02 && <g opacity={ease(flow, 0.02, 0.35).toFixed(3)}>
        <path d={closed(film)} fill={WATER.body} opacity="0.38" /><path d={closed(film.slice(0, 8).concat(film.slice(0, 8).map(([px, py]) => [bell + (px - bell) * 0.62, py] as const).reverse()))} fill="#fff" opacity="0.4" />
        <path d={`${soft(film.slice(0, 8))}${soft(film.slice(8))}`} fill="none" stroke={WATER.ink} strokeWidth="2" /><path d={strands} stroke="#fff" strokeWidth="1.9" opacity="0.9" />
        <path d={range(26).map((i) => { const a = (i / 26) * 6.283; return ellipse(bell + Math.cos(a) * (foot + wave(i * 2.3, 1.5)), Math.sin(a) * foot * 0.13, mix(1.8, 3.8, pick(i, "bfm")) + wave(i * 1.7, 0.7)); }).join("")} fill="#fff" stroke={WATER.ink} strokeWidth="1.1" />
        {/* the straight jet in the middle carries the coin of the wish */}
        <path d={`M${bell - 4.5} ${-plate}Q${bell - 3.5} ${n1(-column + 10)} ${n1(bell - 5.5)} ${n1(-column + 4)}Q${bell} ${n1(-column - 4)} ${n1(bell + 5.5)} ${n1(-column + 4)}Q${bell + 3.5} ${n1(-column + 10)} ${bell + 4.5} ${-plate}Z`} fill={WATER.light} stroke={WATER.ink} strokeWidth="1.8" />
        <path d={range(6).map((i) => { const a = (t + i * 4) % 24; const s = i % 2 ? 1 : -1; const h = 1.5 * a - 0.12 * a * a; return ellipse(bell + s * (5 + a * 0.75), -column + 2 - h, 1.7 * inOut(a, 24, 6, 6)); }).join("")} fill="#fff" stroke={WATER.ink} strokeWidth="1" opacity={flow.toFixed(2)} />
        <Coins coins={[{ x: bell + Math.sin(t * 0.17) * 1.4, y: -column - 6, r: 9 * Math.min(1, flow * 1.6), face: Math.cos(t * 0.19), turn: Math.sin(t * 0.1) * 14 }]} />
      </g>}
      {wish && <><path d={wish.crown} fill={WATER.light} stroke={WATER.ink} strokeWidth="1.5" /><path d={wish.drops} fill={WATER.light} stroke={WATER.ink} strokeWidth="1" /></>}
      <path d={splashes.map((q) => q.crown).join("")} fill={WATER.light} stroke={WATER.ink} strokeWidth="1.5" /><path d={splashes.map((q) => q.drops).join("")} fill="#fff" stroke={WATER.ink} strokeWidth="1.1" />
    </g>
  );
};
/** A ring of arcs behind the object: water and coins pass the words at the edges of the page and fall into the basin. */
const FountainBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * FOUNTAIN_PACE;
  const kitchen = kitchenOf(zone, W, H);
  const basins = basinsOf(kitchen);
  const arcs = arcsOf(basins, -Math.min(kitchen.room - 6, 34));
  const flow = flowAt(t);
  const age = t - ARCS_ON;
  const small = NOZZLES.flatMap(({ side, x, y }) => [arcTo(x - side * 8, y, 118, { x: x + side * 32, y: BOWL.y }), arcTo(x + side * 8, y + 2, 66, { x: x + side * 48, y: BOWL.y })]);
  const jets = arcs.map((arc) => closed(ribbon(arc, 0, Math.min(age, BREAKS), 9.5))).join("") + small.map((arc) => closed(ribbon(arc, 0, Math.min(age, arc.long), 5))).join("");
  const drops = arcs.flatMap((arc, k) => dropsOn(arc, t, `d${k}`, isLite ? 3 : 1.8));
  const flying = arcs.flatMap((arc, k) => coinsOn(arc, t, `c${k}`).map((coin) => ({ ...coin, i: coin.i + k })));
  const inner = small.flatMap((arc, k) => coinsOn(arc, t - 6 - k * 5, `n${k}`, 21).map((coin) => ({ ...coin, r: coin.r * 0.85, i: coin.i + k })));
  const come = EASE.outBack(ramp(t, 2, 22));
  const wish = wishAt(t, { x: kitchen.left - 14, y: basins[0].y - 40 }, { x: basins[0].x + basins[0].bell, y: basins[0].y - basins[0].plate }, kitchen.isShort ? kitchen.words.bottom + 12 : -30);
  const drop = ({ x, y, r, long, lean }: (typeof drops)[number]) => `M${n1(x + Math.cos((lean * Math.PI) / 180) * r * long)} ${n1(y + Math.sin((lean * Math.PI) / 180) * r * long)}L${n1(x - Math.cos((lean * Math.PI) / 180) * r * long)} ${n1(y - Math.sin((lean * Math.PI) / 180) * r * long)}`;
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}pool`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2F77B4" /><stop offset="1" stopColor="#7CC6EE" /></linearGradient>
        <linearGradient id={`${id}jet`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#C9ECFB" /><stop offset="1" stopColor="#8DCDF1" /></linearGradient>
      </defs>
      <g transform={kitchen.place}>
        <Square kitchen={kitchen} top={kitchen.isShort ? basins[0].y + 12 : kitchen.words.top - 34} t={t} />
        {basins.map((basin) => <g key={basin.x} transform={`translate(${n1(basin.x)} ${n1(basin.y + basin.high)}) scale(${come.toFixed(4)}) translate(${n1(-basin.x)} ${n1(-basin.y - basin.high)})`}><BasinView id={id} basin={basin} t={t} arcs={arcs} isLite={isLite} /><g transform={`translate(${n1(basin.x - basin.half * 0.62)} ${n1(basin.y + rimAt(basin, 0.62))})`}>{basin.side < 1 && <Pigeon t={t} scare={ARCS_ON + 4 + arcs[0].long} hop={basin.half * 0.2} down={rimAt(basin, 0.42) - rimAt(basin, 0.62)} />}</g></g>)}
        {/* back of the dish and the two pipes */}
        <g transform={`translate(${BOWL.x} ${BOWL.y + 20}) scale(${come.toFixed(4)}) translate(${-BOWL.x} ${-BOWL.y - 20})`} stroke={INK} strokeWidth="2.4">
          <path d={ellipse(BOWL.x, BOWL.y, BOWL.rx, BOWL.ry)} fill={STONE.top} /><path d={ellipse(BOWL.x, BOWL.y + 0.8, BOWL.rx - 7, BOWL.ry - 2.8)} fill={`url(#${id}pool)`} strokeWidth="1.8" />
          {NOZZLES.map(({ side, x, y }) => <g key={side}><path d={`M${x - 5} ${y + 12}V${y}h10v12Z`} fill="#C98F3A" strokeWidth="1.8" /><path d={ellipse(x, y, 6.5, 2)} fill="#F0BE62" strokeWidth="1.6" /></g>)}
        </g>
        {flow > 0 && <>
          <path d={jets} fill={`url(#${id}jet)`} stroke={WATER.ink} strokeWidth="1.8" /><path d={[...arcs, ...small].map((arc, k) => (k < arcs.length ? streakOf(arc, t, k * 3) : "")).join("")} stroke="#fff" strokeWidth="1.9" />
          <path d={drops.map(drop).join("")} stroke={WATER.ink} strokeWidth="4.4" /><path d={drops.map(drop).join("")} stroke="#BFE6F9" strokeWidth="2.4" />
          {range(2).map((n) => <Coins key={n} coins={inner.filter(({ i }) => i % 2 === n)} />)}
          {range(3).map((n) => <Coins key={n} coins={flying.filter(({ i }) => i % 3 === n)} />)}
        </>}
        {wish && <Coins coins={[wish]} />}
      </g>
    </Full>
  );
};
const FountainFront: React.FC<ObjectFx> = ({ size, duration, room = ROOM_ON_LONG, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * FOUNTAIN_PACE;
  const { x, y, rx, ry } = BOWL;
  const flow = flowAt(t);
  const { y: lift, turn } = floatAt(t, Math.min(13, room * 0.4));
  const come = EASE.outBack(ramp(t, 2, 22));
  const lip = 7.5;
  const mound = lift * 0.9;
  return (
    <>
      <MoveObject id={id} size={size} y={-lift} turn={turn} />
      <OnObject size={size} opacity={seen}>
        <g transform={`translate(${x} ${y + 20}) scale(${come.toFixed(4)}) translate(${-x} ${-y - 20})`}>
          {/* the water that carries it: a mound of foam in front of its foot */}
          {flow > 0.02 && <g opacity={ease(flow, 0.02, 0.35).toFixed(3)}>
            <path d={`M34 ${y + 7}Q46 ${n1(y + 2 - mound)} 100 ${n1(y + 1 - mound)}T166 ${y + 7}Q100 ${y + 14} 34 ${y + 7}Z`} fill={WATER.body} stroke={WATER.ink} strokeWidth="1.8" />
            <path d={range(9).map((i) => { const k = ((t * 0.03 + i / 9) % 1); const s = i % 2 ? 1 : -1; const long = inOut(k, 1, 0.25, 0.3); return `M${n1(100 + s * (8 + k * 46))} ${n1(y + 3 - mound * (1 - k * k) + (i % 3) * 1.6)}q${n1(s * 5 * long)} ${n1(0.5 * long)} ${n1(s * 9 * long)} ${n1(3 * long)}`; }).join("")} fill="none" stroke="#fff" strokeWidth="2" />
            <path d={range(17).map((i) => { const k = i / 16; const u = k * 2 - 1; return ellipse(100 + u * 66, y + 8 - Math.abs(u) * 2.5 - mound * 0.16 * (1 - u * u) + Math.sin(t * 0.3 + i * 2) * 0.8, 3.4 + pick(i, "ffm") * 2.2); }).join("")} fill="#fff" stroke={WATER.ink} strokeWidth="1.2" />
          </g>}
          {/* front of the dish */}
          <g stroke={INK} strokeWidth="2.400">
            <path d={`M${x - rx + 5} ${y + 4}Q${x - rx + 22} ${y + 21} ${x - 24} ${y + 23}H${x + 24}Q${x + rx - 22} ${y + 21} ${x + rx - 5} ${y + 4}Z`} fill={STONE.face} /><path d={`M${x + 30} ${y + 21}Q${x + rx - 24} ${y + 18} ${x + rx - 7} ${y + 6}L${x + 44} ${y + 12}Z`} fill={STONE.dark} stroke="none" />
            <path d={`M${x - rx} ${y}A${rx} ${ry} 0 0 0 ${x + rx} ${y}V${y + 4}A${rx} ${ry} 0 0 1 ${x - rx} ${y + 4}Z`} fill={STONE.dark} />
            <path d={`M${x - rx} ${y}A${rx} ${ry} 0 0 0 ${x + rx} ${y}L${x + rx - lip} ${y + 0.8}A${rx - lip} ${ry - 2.8} 0 0 1 ${x - rx + lip} ${y + 0.8}Z`} fill={STONE.top} strokeWidth="1.800" />
          </g>
          <path d={range(7).map((i) => { const u = -0.8 + i * 0.27; return `M${n1(x + u * rx * 0.86)} ${n1(y + 17)}q3 3.500 ${n1(8)} 3.200`; }).join("")} fill="none" stroke={STONE.top} strokeWidth="1.700" />
          {flow > 0.5 && <path d={range(8).map((i) => { const u = (i - 3.5) / 4; const a = (t * 1.1 + i * 9) % 26; const k = inOut(a, 20, 6, 6) * ease(flow, 0.5, 1); return k > 0 ? ellipse(x + u * rx * 0.9, y + 4.5 + ry * Math.sqrt(1 - u * u * 0.8) + 0.02 * a * a, 1.2 * k, (1.7 + a * 0.06) * k) : ""; }).join("")} fill={WATER.body} stroke="none" />}
        </g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ BanknoteWhirl */
/** Three sheets of our own: a band, a ring with a star, a frame. No amounts. */
const NOTE_TONES = [{ front: "#BFD9FB", back: "#D6E6FC", dark: "#3F74C9" }, { front: "#FBCF9F", back: "#FCE0C2", dark: "#C9702A" }, { front: "#BCE9C9", back: "#D5F2DD", dark: "#37905C" }];
const EDGE_U = range(9).map((i) => i / 4 - 1);
const Sheet: React.FC<{ note: Note; scale?: number }> = ({ note, scale = 1 }) => {
  const at = sheetOf(note, scale);
  const isFront = Math.cos(note.roll) > 0;
  const tone = NOTE_TONES[note.i % 3];
  const line = (points: readonly (readonly [number, number])[]) => points.map(([u, v], i) => { const [x, y] = at(u, v); return `${i ? "L" : "M"}${n1(x)} ${n1(y)}`; }).join("");
  const sheet = `${line([...EDGE_U.map((u) => [u, -1] as const), ...[...EDGE_U].reverse().map((u) => [u, 1] as const)])}Z`;
  const print = ease(Math.abs(Math.cos(note.roll)), 0.26, 0.5); // what is printed on it comes and goes with the angle
  return (
    <g stroke={INK} strokeWidth="1.9">
      <path d={sheet} fill={isFront ? tone.front : tone.back} />
      {print > 0 && <><path d={`${line([[0.62, -0.97], [0.86, -0.97], [0.86, 0.97], [0.62, 0.97]])}Z`} fill={tone.dark} stroke="none" opacity={(print * (isFront ? 1 : 0.45)).toFixed(3)} />
        <path opacity={print.toFixed(3)} d={`${line([...EDGE_U.slice(0, 7).map((u) => [Math.max(-0.88, u), -0.66] as const)])}${line([...EDGE_U.slice(0, 7).map((u) => [Math.max(-0.88, u), 0.66] as const)])}${line(range(13).map((i) => { const a = (i / 12) * 6.283; return [-0.18 + 0.25 * Math.cos(a), 0.46 * Math.sin(a)] as const; }))}M${at(-0.7, -0.2).map(n1).join(" ")}L${at(-0.7, 0.25).map(n1).join(" ")}M${at(0.28, -0.3).map(n1).join(" ")}L${at(0.28, 0.3).map(n1).join(" ")}`} fill="none" stroke={tone.dark} strokeWidth="1.3" /></>}
      {print > 0 && isFront && <path opacity={print.toFixed(3)} d={line(EDGE_U.slice(1, 5).map((u) => [u, -0.84] as const))} fill="none" stroke="#fff" strokeWidth="1.4" />}
    </g>
  );
};
/** Two household books the pay box stands on. */
const Ledgers: React.FC = () => (
  <g stroke={INK} strokeWidth="2.200">
    <path d="M-38 0V-13H34Q40 -13 40 -6.500T34 0Z" fill="#2F9E68" /><path d="M-38 -2.500H35Q32 -6.500 35 -10.500H-38Z" fill="#FFFDF6" strokeWidth="1.300" /><path d="M-38 -5h72M-38 -8h72" stroke="#B9B3A4" strokeWidth="0.900" /><path d="M20 -2.500v8l-3 -2.500l-3 2.500v-8" fill="#F2B632" strokeWidth="1.300" />
    <path d="M36 -13V-25H-34Q-41 -25 -41 -19T-34 -13Z" fill="#2C5FC4" /><path d="M36 -15.500H-34Q-31 -19 -34 -22.500H36Z" fill="#FFFDF6" strokeWidth="1.300" /><path d="M-33 -18h69M-33 -20.500h69" stroke="#B9B3A4" strokeWidth="0.900" />
  </g>
);
/** A drum fan that lies on its back in a bracket on a tripod, foot at 0 0, and blows up to where the notes go. */
const DrumFan: React.FC<{ id: string; t: number; lean: number }> = ({ id, t, lean }) => {
  const [speed, turned] = [fanAt(t), bladeAt(t)];
  const [rx, ry] = [30, 11];
  const blade = (k: number) => { const a = turned + (k * Math.PI) / 2; const p = (w: number, r: number) => `${n1(Math.cos(w) * rx * r)} ${n1(Math.sin(w) * ry * r)}`; return `M${p(a, 0.18)}L${p(a - 0.32, 0.9)}Q${p(a + 0.1, 1)} ${p(a + 0.5, 0.86)}L${p(a + 0.5, 0.2)}Z`; };
  return (
    <g stroke={INK} strokeWidth="2.300">
      {/* tripod with a knob for its height */}
      <path d="M0 -26L-25 0M0 -26L25 0M0 -30V1" strokeWidth="6.500" /><path d="M0 -26L-25 0M0 -26L25 0M0 -30V1" stroke="#7A8BB0" strokeWidth="2.600" /><path d="M-6 -36h12v14h-12Z" fill="#3B4766" /><circle cx="9.500" cy="-29" r="3.600" fill="#E5383B" strokeWidth="1.600" />
      <g transform="translate(0 -33)">
      <path d="M-24 0H24L20 -6H-20Z" fill="#3B4766" /><path d="M-15 -3H15" stroke="#8897B8" strokeWidth="1.600" />
      <path d="M-31 -34L-22 -5M31 -34L22 -5" strokeWidth="6.500" /><path d="M-31 -34L-22 -5M31 -34L22 -5" stroke="#F2B632" strokeWidth="2.600" />
      <g transform={`translate(0 -36) rotate(${lean})`}>
        <path d={`M${-rx} -14V8Q${-rx + 3} 19 0 20T${rx} 8V-14Z`} fill={`url(#${id}drum)`} /><path d={`M${-rx + 4} -4V9Q${-rx + 7} 14 -14 16`} fill="none" stroke="#9FC3FF" strokeWidth="2.600" /><path d={`M${rx - 11} -6V14Q${rx - 2} 11 ${rx - 1.500} 7V-12Z`} fill="#15388C" stroke="none" opacity="0.6" />
        <path d={range(4).map((i) => `M${-12 + i * 8} 9v6`).join("")} strokeWidth="1.800" />
        <g transform="translate(0 -14)">
          <path d={ellipse(0, 0, rx, ry)} fill="#1B2747" />
          <path d={range(4).map(blade).join("")} fill="#8EA3CC" strokeWidth="1.200" opacity={(1 - speed * 0.35).toFixed(2)} />
          {speed > 0.2 && <path d={ellipse(0, 0, rx * 0.72, ry * 0.72)} fill="none" stroke="#C6D4EE" strokeWidth="7" opacity={(0.3 * ease(speed, 0.2, 1)).toFixed(3)} />}
          <path d={range(8).map((i) => { const a = (i / 8) * 6.283; return `M0 0L${n1(Math.cos(a) * rx)} ${n1(Math.sin(a) * ry)}`; }).join("") + ellipse(0, 0, rx * 0.68, ry * 0.68)} fill="none" stroke="#E4EAF6" strokeWidth="1.200" />
          <path d={ellipse(0, 0, rx, ry)} fill="none" stroke={INK} strokeWidth="4.600" /><path d={ellipse(0, 0, rx, ry)} fill="none" stroke="#5F92F5" strokeWidth="1.900" /><path d={ellipse(0, -1, 7, 2.900)} fill="#F2B632" strokeWidth="1.600" />
          {/* paper ribbons on the grille show the wind */}
          {[-20, -4, 15].map((x, i) => { const long = 6 + 20 * speed; const wag = (k: number) => Math.sin(t * 0.36 + i * 2 - k * 4) * (1 + k * 4) * (0.25 + speed); return <path key={x} d={soft([[x, 1], [x + wag(0.25), 1 - long * 0.25 + (1 - speed) * 5], [x + wag(0.6), 1 - long * 0.6 + (1 - speed) * 9], [x + wag(1), 1 - long + (1 - speed) * 14]])} fill="none" stroke={["#E5383B", "#F2B632", "#2F9E68"][i]} strokeWidth="2.600" />; })}
        </g>
      </g>
      <circle cx="0" cy="-3.500" r="2.600" fill={interpolateColors(speed, [0.02, 0.4], ["#D2574A", "#4BD07E"])} strokeWidth="1.300" />
      </g>
    </g>
  );
};
/** Tin box with the month's pay, foot at 0 0; the pile in it gets lower with every note. */
const PayBox: React.FC<{ t: number }> = ({ t }) => {
  const gone = range(NOTES).filter((i) => t >= startOf(i)).length;
  const left = NOTES - gone;
  const next = ease(t, startOf(gone) - 8, startOf(gone)); // the top note straightens before the wind takes it
  const lid = Math.max(0.02, 1 - EASE.inOut(ramp(t, startOf(NOTES - 1) + 20, startOf(NOTES - 1) + 42)));
  return (
    <g stroke={INK} strokeWidth="2.300">
      <path d={`M-34 -38L${n1(-34 - 5 * lid)} ${n1(-38 - 36 * lid)}Q0 ${n1(-44 - 38 * lid)} ${n1(34 + 5 * lid)} ${n1(-38 - 36 * lid)}L34 -38Z`} fill={interpolateColors(lid, [0.06, 0.4], ["#E5383B", "#A92431"])} />
      {lid > 0.1 && <path opacity={ease(lid, 0.1, 0.45).toFixed(3)} d={`M-29 -42L${n1(-30 - 3 * lid)} ${n1(-40 - 28 * lid)}Q0 ${n1(-45 - 30 * lid)} ${n1(30 + 3 * lid)} ${n1(-40 - 28 * lid)}L29 -42Z`} fill="#7E1420" strokeWidth="1.500" />}
      <path d="M-34 -38H34V-32H-34Z" fill="#5E0F18" />
      {range(left).map((k) => <path key={k} d={`M${n1(-23.500 + (k % 3) * 1.200)} ${n1(-34 - k * 2)}h43l${n1(k === left - 1 ? 1.500 * (1 - next) : 1.500)} ${n1(k === left - 1 ? -4.500 - 1.460 * next : -4.500)}h-43Z`} fill={NOTE_TONES[(NOTES - 1 - k) % 3].front} strokeWidth={k === left - 1 ? mix(1.3, 1.9, next).toFixed(2) : 1.3} />)}
      {left > 0 && next < 1 && <path opacity={(1 - next).toFixed(3)} d={ellipse(1, -36.300 - (left - 1) * 2, 6, 1.500)} fill="none" stroke={NOTE_TONES[(NOTES - left) % 3].dark} strokeWidth="1.300" />}
      <path d="M-36 -34H36L33 0H-33Z" fill="#E5383B" /><path d="M20 -34H36L33 0H20Z" fill="#A92431" stroke="none" /><path d="M-30 -28L-28 -6" stroke="#FF9C94" strokeWidth="3" /><path d="M-36 -34H36L33 0H-33Z" fill="none" />
      <path d="M-15 -25h30v18h-30Z" fill="#FFF6E2" strokeWidth="1.700" /><path d="M-8 -18h16v8h-16ZM-3 -18v-3h6v3M-8 -14.500h16" fill="#8A5A3B" strokeWidth="1.300" />
      <path d="M-4 -36.500h8v5h-8Z" fill="#F2B632" strokeWidth="1.500" />
    </g>
  );
};
/** What the money is for: a home, food, the way to work, a trip. */
const JOB_LOOKS = [
  { paper: "#F7D9A6", dark: "#D9A65A", ink: "#2F62B8", sign: "M-8 1L0 -7L8 1M-5.500 -1V7H5.500V-1M-1.500 7V2h3v5" },
  { paper: "#CFE4F7", dark: "#8FB4DB", ink: "#C2303A", sign: "M-8 -2H8L5.500 7H-5.500ZM-4 -2Q-3 -8 0 -8T4 -2M-3 1v3M0 1v3M3 1v3" },
  { paper: "#D3EDCF", dark: "#93C58C", ink: "#23704A", sign: "M-6 -7H6V4H-6ZM-6 -1H6M-3.500 1.500h.1M3.500 1.500h.1M-4 4L-6 8M4 4L6 8" },
  { paper: "#F6CFD6", dark: "#DB95A2", ink: "#6A3FA0", sign: "M-7 -3H7V7H-7ZM-3 -3V-7H3V-3M-3 -3V7M3 -3V7" },
];
const ENVELOPE = "M-20 -78Q0 -69 20 -78V0H-20Z";
const EnvelopeBack: React.FC<{ job: number }> = ({ job }) => <g stroke={INK} strokeWidth="2.200"><path d="M-20 -78L-15 -97Q0 -106 15 -97L20 -78Z" fill={JOB_LOOKS[job].dark} /><path d="M-12 -92Q0 -99 12 -92" fill="none" stroke="#fff" strokeWidth="2" opacity="0.6" /></g>;
const EnvelopeFront: React.FC<{ job: number; t: number }> = ({ job, t }) => {
  const look = JOB_LOOKS[job];
  const done = EASE.outBack(ramp(t, FULL[job] + 4, FULL[job] + 14));
  return (
    <g stroke={INK} strokeWidth="2.200">
      <path d={ENVELOPE} fill={look.paper} /><path d="M12 -75Q16 -76.500 20 -78V0H12Z" fill={look.dark} stroke="none" opacity="0.65" /><path d="M-20 0L-3 -20Q0 -23 3 -20L20 0" fill="none" stroke={look.dark} strokeWidth="1.700" /><path d="M-16 -70V-24" stroke="#fff" strokeWidth="2.200" opacity="0.85" />
      <path d={ENVELOPE} fill="none" /><circle cy="-47" r="14.500" fill="#FFFDF6" strokeWidth="1.800" /><path d={look.sign} transform="translate(0 -47) scale(1.200)" fill="none" stroke={look.ink} strokeWidth="2" /><path d="M-10 -27.500H10M-6 -23.500H6" stroke={look.ink} strokeWidth="1.700" opacity="0.6" />
      {done > 0 && <g transform={`translate(12 -66) scale(${done.toFixed(3)})`}><circle r="9" fill="#22A05A" strokeWidth="2" /><path d="M-3.800 0.200L-1 3.200L4.200 -3" fill="none" stroke="#fff" strokeWidth="2.600" /></g>}
    </g>
  );
};
/** Streaks of air on the ring, long where the wind is fast. */
const windLines = (t: number, isFront: boolean, on: number) => range(6).flatMap((i) => {
  const w = t * 0.118 + i * 2.35;
  const k = 0.78 + pick(i, "wlr") * 0.4;
  const long = mix(0.2, 0.5, pick(i, "wll")) * on;
  const at = (q: number) => [RING.x + RING.rx * k * Math.cos(q), RING.y + RING.ry * k * Math.sin(q)] as const;
  if (long < 0.01) return [];
  // a streak that goes round the side is cut there: one piece behind the object, the other in front of it
  const half = Math.floor(w / Math.PI);
  return [half, half - 1].flatMap((h) => {
    const [from, to] = [Math.max(w - long, h * Math.PI), Math.min(w, (h + 1) * Math.PI)];
    return (h % 2 === 0) !== isFront || to - from < 0.01 ? [] : [soft(range(6).map((n) => at(mix(to, from, n / 5))))];
  });
}).join("");
const WhirlBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * WHIRL_PACE;
  const kitchen = kitchenOf(zone, W, H);
  const { size, isShort, foot, left, right } = kitchen;
  const places = whirlPlaces(kitchen);
  const { fan, box, envelopes } = places;
  const notes = range(NOTES).flatMap((i) => noteAt(i, t, places) ?? []);
  const ring = range(NOTES).flatMap((i) => ringNoteAt(i, t) ?? []).filter(({ deep }) => deep <= 0);
  const pop = (from: number) => EASE.outBack(ramp(t, from, from + 15));
  const stand = (x: number, y: number, from: number, children: React.ReactNode) => <g transform={`translate(${n1(x)} ${n1(y)}) scale(${(size * pop(from)).toFixed(4)})`}>{children}</g>;
  const isHome = (note: Note, job: number) => note.y > envelopes[job].y - 122 * size && Math.abs(note.x - envelopes[job].x) < 19 * size && t > startOf(note.i) + 100;
  const inside = envelopes.map((_, job) => notes.filter((note) => isHome(note, job)));
  const free = notes.filter((note) => !inside.some((list) => list.includes(note)));
  const rack = { x: (envelopes[0].x + envelopes[JOBS - 1].x) / 2, half: (envelopes[JOBS - 1].x - envelopes[0].x) / 2 / size + 24 };
  const drawers = range(4).map((i) => mix(left - 10, right + 10, i / 4));
  const wide = (right - left + 20) / 4;
  const gust = fanAt(t);
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}drum`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#2C62D6" /><stop offset="0.35" stopColor="#4F8BF5" /><stop offset="1" stopColor="#1B45A6" /></linearGradient></defs>
      <g transform={kitchen.place}>
        <path d={windLines(t, false, windOn(t).on)} fill="none" stroke="#6E93CF" strokeWidth="2.200" />
        {ring.map((note) => <Sheet key={note.i} note={note} />)}
        <Table kitchen={kitchen} t={t} top="#A9683C" light="#D79A67" grain="#7F4A27" edge="#70401F" front="#8A5230">
          <path d={drawers.map((x) => `M${n1(x + 5)} ${n1(kitchen.ground + 17)}H${n1(x + wide - 5)}V${foot + SPARE}H${n1(x + 5)}Z`).join("")} fill="#9C5F37" stroke={INK} strokeWidth="1.800" /><path d={drawers.map((x) => ellipse(x + wide / 2, kitchen.ground + 20, 4, 3)).join("")} fill="#F2B632" stroke={INK} strokeWidth="1.500" />
        </Table>
        {stand(fan.x, fan.y, 4, <><Shadow x={3} y={1} rx={33} /><path d="M4 -24Q14 4 30 2T70 2" fill="none" stroke={INK} strokeWidth="4.200" /><path d="M4 -24Q14 4 30 2T70 2" fill="none" stroke="#5C6A8C" strokeWidth="1.600" /><DrumFan id={id} t={t} lean={isShort ? -7 : 14} /></>)}
        {gust > 0.05 && <path d={range(6).map((i) => { const a = (t * 0.045 + i / 6) % 1; const y = fan.y - (94 + a * 46) * size; const x = fan.x + ((i % 3) - 1) * 13 * size - (isShort ? a * 10 : -a * 26); const long = 16 * size * gust * hump(a, 1); return `M${n1(x)} ${n1(y)}q${n1(3 * Math.sin(t * 0.3 + i))} ${n1(-long / 2)} ${n1(isShort ? -2 : 5)} ${n1(-long)}`; }).join("")} fill="none" stroke="#6E93CF" strokeWidth="2" opacity={(gust * 0.9).toFixed(2)} />}
        {stand(box.x, box.y, 7, <><Shadow x={3} y={1} rx={44} /><Ledgers /><g transform="translate(-1 -25)"><PayBox t={t} /></g></>)}
        {/* envelopes in their rack: back, notes, front */}
        {stand(rack.x, kitchen.ground, 10, <><Shadow x={3} y={2} rx={rack.half + 5} ry={6} /><path d={`M${n1(-rack.half)} -2V-58h6V-2ZM${n1(rack.half - 6)} -2V-58h6V-2Z`} fill="#C98F55" stroke={INK} strokeWidth="2.200" /><path d={`M${n1(-rack.half)} -50H${n1(rack.half)}`} stroke={INK} strokeWidth="6" /><path d={`M${n1(-rack.half)} -50H${n1(rack.half)}`} stroke="#D9A063" strokeWidth="2.400" /></>)}
        {envelopes.map(({ x, y }, job) => <React.Fragment key={job}>{stand(x, y + envelopeAt(job, t) * size, 13 + job * 2, <EnvelopeBack job={job} />)}{inside[job].map((note) => <Sheet key={note.i} note={note} scale={size} />)}{stand(x, y + envelopeAt(job, t) * size, 13 + job * 2, <EnvelopeFront job={job} t={t} />)}</React.Fragment>)}
        {stand(rack.x, kitchen.ground, 10, <g stroke={INK} strokeWidth="2.200"><path d={`M${n1(-rack.half - 3)} -15H${n1(rack.half + 3)}V2H${n1(-rack.half - 3)}Z`} fill="#D9A063" /><path d={`M${n1(-rack.half)} -12.500H${n1(rack.half)}`} stroke="#F6D3A2" strokeWidth="1.700" /><path d={`M${n1(-rack.half + 12)} -5q30 -4 60 0t60 0`} fill="none" stroke="#A9713A" strokeWidth="1.300" /><path d={ellipse(-rack.half + 3, -7, 1.800) + ellipse(rack.half - 3, -7, 1.800)} fill="#F2B632" strokeWidth="1.200" /></g>)}
        {/* the last one lies lowest on the pile, so it leaves behind the others */}
        {[...free].reverse().map((note) => <Sheet key={note.i} note={note} scale={mix(size, 1, isShort ? 0 : 0.5)} />)}
      </g>
    </Full>
  );
};
const WhirlFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * WHIRL_PACE;
  const { on, turn, lift } = windOn(t);
  const ring = range(NOTES).flatMap((i) => ringNoteAt(i, t) ?? []).filter(({ deep }) => deep > 0).sort((p, q) => p.deep - q.deep);
  return (
    <>
      <MoveObject id={id} size={size} y={-lift} turn={turn} />
      <OnObject size={size} opacity={seen}>
        <path d={windLines(t, true, on)} fill="none" stroke="#6E93CF" strokeWidth="2.400" />
        {ring.map((note) => <Sheet key={note.i} note={note} />)}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ SavingsJar */
const METALS = [TONES.copper, TONES.gold, TONES.silver];
/** What the jars are for: the key of a flat, a course, a trip; on 16:9 also three that are full already. */
const GOALS = {
  key: "M-9 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M1 0H11M7 0V4.500M11 0V5.500", book: "M0 -5Q-5 -8 -10 -6V6Q-5 4 0 7Q5 4 10 6V-6Q5 -8 0 -5V7", trip: "M-8 -3H8V8H-8ZM-3 -3V-7H3V-3M-4 -3V8M4 -3V8",
  bike: "M-11 3a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0 -9 0M2 3a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0 -9 0M-6.500 3L-3 -4H4L6.500 3M-3 -4L0 3L4 -4L3 -7H6", home: "M-9 0L0 -8L9 0M-6.500 -1.500V8H6.500V-1.500M-1.500 8V3h3v5", music: "M-5 6V-6L7 -8V4M-5 6a2.500 2 0 1 1 -1 -1.500M7 4a2.500 2 0 1 1 -1 -1.500",
};
type Goal = keyof typeof GOALS;
/** Outline of a preserving jar: foot at 0 0, neck with a bead, soft shoulders. */
const glassOf = (half: number, high: number, mouth: number, round = 9) => `M${-half} ${-round}V${n1(-high + 24)}Q${-half} ${n1(-high + 13)} ${-mouth} ${n1(-high + 9)}V${-high}H${mouth}V${n1(-high + 9)}Q${half} ${n1(-high + 13)} ${half} ${n1(-high + 24)}V${-round}Q${half} 0 ${half - round} 0H${-half + round}Q${-half} 0 ${-half} ${-round}Z`;
const SMALL_GLASS = glassOf(JAR.half, JAR.high, JAR.mouth);
const GoalJar: React.FC<{ goal: Goal; ink: string; done: number; children?: React.ReactNode; isShut?: boolean }> = ({ goal, ink, done, children, isShut }) => {
  const { half, high, mouth } = JAR;
  return (
    <g stroke={INK} strokeWidth="2.200">
      <path d={SMALL_GLASS} fill="#D7ECF6" fillOpacity="0.75" /><path d={ellipse(0, -high, mouth, 3.500)} fill="#EAF6FB" strokeWidth="1.500" />
      <path d={`M${-half + 5} -8Q0 -1.500 ${half - 5} -8`} fill="none" stroke="#8DB6CC" strokeWidth="1.700" />
      {children}
      <path d={`M${half - 9} ${-high + 25}V-10Q${half - 9} -4 ${half - 14} -3H${half - 9}Q${half - 1.500} -2 ${half - 1.500} -9V${-high + 26}Z`} fill="#6FA3BF" stroke="none" opacity="0.45" />
      <path d={SMALL_GLASS} fill="none" strokeWidth="2.500" /><path d={`M${-half + 6} ${-high + 27}V-26M${-half + 6} -20V-15`} stroke="#fff" strokeWidth="3.600" /><path d={`M${-half + 12} ${-high + 24}V-40`} stroke="#fff" strokeWidth="1.500" />
      {/* red rubber ring and the wire of the clip */}
      <path d={`M${-mouth - 2} ${-high + 3}Q0 ${-high + 8} ${mouth + 2} ${-high + 3}V${-high + 8}Q0 ${-high + 13} ${-mouth - 2} ${-high + 8}Z`} fill="#F0623E" strokeWidth="1.700" /><path d={`M${-mouth + 2} ${-high + 6}Q-8 ${-high + 8.800} 4 ${-high + 8.800}`} fill="none" stroke="#FFC0A6" strokeWidth="1.500" />
      <path d={`M${mouth + 2} ${-high + 10}q8 2 6 13q-4 6 -7 0`} fill="none" strokeWidth="3.600" /><path d={`M${mouth + 2} ${-high + 10}q8 2 6 13q-4 6 -7 0`} fill="none" stroke="#C9D3E6" strokeWidth="1.500" />
      {isShut && <><path d={`M${-mouth - 1} ${-high + 3}Q${-mouth} ${-high - 9} 0 ${-high - 10}T${mouth + 1} ${-high + 3}Q0 ${-high + 8} ${-mouth - 1} ${-high + 3}Z`} fill="#D7ECF6" /><path d={`M${-mouth + 6} ${-high - 2}Q-12 ${-high - 6} 0 ${-high - 6}`} fill="none" stroke="#fff" strokeWidth="2.200" /></>}
      {/* paper label with the goal */}
      <g transform="translate(-1 -52) rotate(-2)"><path d="M-21 -13H21V13H-21Z" fill="#FFFDF6" strokeWidth="1.800" /><path d="M-18.500 -10.500H18.500V10.500H-18.500Z" fill="none" stroke={ink} strokeWidth="1.100" /><path d={GOALS[goal]} transform="scale(.95)" fill="none" stroke={ink} strokeWidth="2.200" /></g>
      {done > 0 && <g transform={`translate(20 -66) scale(${done.toFixed(3)})`}><circle r="8.500" fill="#22A05A" strokeWidth="2" /><path d="M-3.800 0.200L-1 3.200L4.200 -3" fill="none" stroke="#fff" strokeWidth="2.600" /></g>}
    </g>
  );
};
const PAGE = { w: 50, h: 44 };
/** One page of the calendar: the month and its days, the pay day has a ring. */
const MonthPage: React.FC<{ n: number; lift?: number }> = ({ n, lift = 0 }) => (
  <g transform={lift ? `scale(1 ${(1 - lift * 0.3).toFixed(3)})` : undefined} stroke={INK} strokeWidth="1.800">
    <path d={`M${-PAGE.w / 2} 0H${PAGE.w / 2}V${PAGE.h}H${-PAGE.w / 2}Z`} fill="#FFFFFF" />
    <path d={`M${-PAGE.w / 2} 0H${PAGE.w / 2}V15H${-PAGE.w / 2}Z`} fill="#E5383B" /><text x="0" y="12.300" textAnchor="middle" fontFamily={FONT.display} fontWeight="700" fontSize="13" letterSpacing="1" fill="#fff" stroke="none">{MONTHS[n]}</text>
      <path d={range(20).map((i) => `M${-18 + (i % 5) * 9} ${21 + Math.floor(i / 5) * 5.600}h.1`).join("")} stroke="#8A93AB" strokeWidth="3" /><circle cx="18" cy="37.800" r="4.600" fill="none" stroke="#1F6FEB" strokeWidth="1.900" />
  </g>
);
/** Calendar, slide, sorting rail and three jars: every month a page goes, and three coins find their jars. */
const SavingMachine: React.FC<{ t: number }> = ({ t }) => {
  const month = Math.max(0, Math.min(LAST_MONTH + 1, Math.floor((t - flipOf(0)) / EACH_MONTH) + 1));
  const coins = jarCoinsAt(t);
  const page = range(LAST_MONTH + 1).flatMap((n) => { const q = pageAt(n, t); return q ? [{ n, ...q }] : []; });
  const [rx0, rx1] = [RAIL.x - 6, RAIL.end];
  const parts = [rx0, ...GAPS.flatMap(({ x, half }) => [x - half, x + half]), rx1];
  const track = range(parts.length / 2).map((i) => [parts[i * 2], parts[i * 2 + 1]] as const);
  const push = Math.max(0, ...range(LAST_MONTH + 1).map((n) => hump(t - flipOf(n) - 6, 26)));
  const outside = coins.filter(({ isIn }) => !isIn);
  return (
    <>
      {/* posts and the back wall of the rail */}
      <path d={[163, 245, 329].map((x) => `M${x} 0V${n1(railY(x))}`).join("")} stroke={INK} strokeWidth="6" /><path d={[163, 245, 329].map((x) => `M${x} 0V${n1(railY(x))}`).join("")} stroke="#B8C4DC" strokeWidth="2.600" />
      <path d={`M${rx0} ${n1(railY(rx0) - 20)}L${rx1} ${n1(railY(rx1) - 20)}V${n1(railY(rx1) + 2)}L${rx0} ${n1(railY(rx0) + 2)}Z`} fill="#DDE6F4" stroke={INK} strokeWidth="2.200" /><path d={`M${rx0 + 6} ${n1(railY(rx0 + 6) - 15)}L${rx1 - 5} ${n1(railY(rx1 - 5) - 15)}`} stroke="#fff" strokeWidth="2.400" />
      {GAPS.map(({ x, half }, i) => <path key={x} d={`M${n1(x - half)} ${n1(railY(x - half) + 2)}Q${n1(x)} ${n1(railY(x) - half * 1.500)} ${n1(x + half)} ${n1(railY(x + half) + 2)}Z`} fill={["#F2A273", "#FFD04A", "#B3BFD6"][i]} stroke={INK} strokeWidth="1.500" opacity="0.55" />)}
      {range(3).map((kind) => <Coins key={kind} coins={outside.filter((coin) => coin.kind === kind)} tone={METALS[kind]} line={1.700} />)}
      {/* track with its three gaps, and the front lip the coins lean on */}
      <path d={track.map(([a, b]) => `M${n1(a)} ${n1(railY(a))}L${n1(b)} ${n1(railY(b))}V${n1(railY(b) + 6)}L${n1(a)} ${n1(railY(a) + 6)}Z`).join("")} fill="#2C5FC4" stroke={INK} strokeWidth="2.200" /><path d={track.map(([a, b]) => `M${n1(a + 2.500)} ${n1(railY(a + 2.500) + 2)}L${n1(b - 2.500)} ${n1(railY(b - 2.500) + 2)}`).join("")} stroke="#8DB4FB" strokeWidth="1.600" />
      {/* box with the calendar: foot, slide, rings */}
      <g stroke={INK} strokeWidth="2.300">
        <path d="M32 -124V-2" strokeWidth="7" /><path d="M32 -124V-2" stroke="#B8C4DC" strokeWidth="3" />
        <path d="M0 -190H64Q68 -190 68 -186V-128Q68 -124 64 -124H0Q-4 -124 -4 -128V-186Q-4 -190 0 -190Z" fill="#2C5FC4" /><path d="M58 -190H64Q68 -190 68 -186V-128Q68 -124 64 -124H58Z" fill="#1B418F" stroke="none" /><path d="M1 -184V-134" stroke="#8DB4FB" strokeWidth="2.600" />
        <path d={`M${n1(56 + push * 5)} -139h15v13h-15Z`} fill="#F2B632" strokeWidth="1.800" />
        <g transform="translate(31 -180)"><path d={`M${-PAGE.w / 2 + 2} 3H${PAGE.w / 2 + 2}V${PAGE.h + 3}H${-PAGE.w / 2 + 2}Z`} fill="#C9D3E6" strokeWidth="1.600" /><MonthPage n={month} />{page.filter(({ loose }) => loose < 1).map(({ n, lift, loose }) => <g key={n} opacity={(1 - ease(loose, 0.4, 1)).toFixed(3)}><MonthPage n={n} lift={lift} /></g>)}<path d={range(5).map((i) => `M${-18 + i * 9} -4v7`).join("")} strokeWidth="4" /><path d={range(5).map((i) => `M${-18 + i * 9} -4v7`).join("")} stroke="#E4EAF6" strokeWidth="1.600" /></g>
      </g>
      {/* wire basket for the old pages */}
      <path d="M12 -38H52L48 0H16Z" fill="#5A6B91" opacity="0.25" />
      {range(Math.min(5, LAST_MONTH + 1)).filter((n) => t > flipOf(n) + IN_BASKET).map((n) => <path key={n} opacity={ease(t, flipOf(n) + IN_BASKET, flipOf(n) + IN_BASKET + 12).toFixed(3)} d={`M${15 + (n % 3) * 5} ${-10 - n * 6}l${22 - (n % 2) * 4} ${n % 2 ? 6 : -5}l3 9l-${22 - (n % 2) * 5} 3Z`} fill={n % 2 ? "#fff" : "#E9EDF5"} stroke={INK} strokeWidth="1.500" />)}
      {page.filter(({ loose }) => loose > 0).map(({ n, fall, side, turn, fade, loose }) => <g key={n} opacity={(fade * ease(loose, 0, 0.6)).toFixed(3)} transform={`translate(${n1(31 + side)} ${n1(mix(-164, -30, fall))}) rotate(${n1(turn)}) scale(${n1(mix(1, 0.7, fall))})`}><path d="M-22 -17Q-6 -22 4 -16T24 -18L21 19Q8 14 -2 20T-25 18Z" fill="#fff" stroke={INK} strokeWidth="2.200" /><path d="M-22.500 -11Q-6 -16 4 -10T23.500 -12" fill="none" stroke="#E5383B" strokeWidth="2.200" /><path d="M-16 -3h.1M-7 -5h.1M3 -3h.1M12 -4h.1M-17 4h.1M-8 2h.1M3 4h.1M12 3h.1M-17 11h.1M-8 10h.1M2 11h.1" stroke="#8A93AB" strokeWidth="3" /><path d="M21 19Q13 16 10 15.500L22 6Z" fill="#CBD3E4" stroke={INK} strokeWidth="1.600" /></g>)}
      <path d="M12 -38H52L48 0H16ZM22 -38L24 0M32 -38V0M42 -38L40 0M13.500 -25H50.500M15 -12H49" fill="none" stroke={INK} strokeWidth="2.200" /><path d="M11 -38H53" stroke={INK} strokeWidth="4.600" /><path d="M11 -38H53" stroke="#9FB0D2" strokeWidth="1.800" />
      {/* jars, their piles in three layers */}
      {JARS.map((x, kind) => (
        <g key={x} transform={`translate(${x} 0) rotate(${n1(jarJolt(kind, t) * 0.5)})`}>
          <Shadow x={3} y={0.5} rx={JAR.half + 3} />
          <GoalJar goal={(["key", "book", "trip"] as const)[kind]} ink={["#B24A1E", "#1F6FEB", "#23704A"][kind]} done={EASE.outBack(ramp(t, DONE[kind], DONE[kind] + 10))}>
            {range(3).map((layer) => <Coins key={layer} coins={coins.filter((coin) => coin.kind === kind && coin.isIn && coin.n % 3 === layer).map((coin) => ({ ...coin, x: coin.x - x }))} tone={METALS[kind]} line={1.500} />)}
          </GoalJar>
        </g>
      ))}
    </>
  );
};
/** On 16:9 there is room for the jars that are full: a shelf on the wall. */
const FullJars: React.FC<{ t: number }> = ({ t }) => (
  <>
    {(["home", "bike", "music"] as const).map((goal, i) => {
      const pile = range(14).map((n) => ({ x: (((n * 0.618 + i * 0.27) % 1) * 2 - 1) * 20, y: -11 - Math.floor(n / 2.5) * 6.200, r: 9.500, face: mix(0.3, 0.5, pick(n, `fjf${i}`)), turn: mix(-18, 18, pick(n, `fjt${i}`)) }));
      return <g key={goal} transform={`translate(${-94 + i * 94} 0) scale(${(1.180 * EASE.outBack(ramp(t, 8 + i * 5, 24 + i * 5))).toFixed(3)})`}><Shadow x={3} y={0.5} rx={JAR.half + 3} /><GoalJar goal={goal} ink={["#C2303A", "#1F6FEB", "#6A3FA0"][i]} done={1} isShut>{range(2).map((layer) => <Coins key={layer} coins={pile.filter((_, n) => n % 2 === layer)} tone={METALS[(i + 1) % 3]} line={1.500} />)}</GoalJar></g>;
    })}
  </>
);
/** The big jar round the object: `mouth` = height of its rim. */
const bigGlass = (mouth: number) => `M2 192V${n1(mouth + 44)}Q2 ${n1(mouth + 26)} 28 ${n1(mouth + 17)}V${n1(mouth)}A${RIM.half} ${RIM.ry} 0 0 0 172 ${n1(mouth)}V${n1(mouth + 17)}Q198 ${n1(mouth + 26)} 198 ${n1(mouth + 44)}V192Q198 206 184 206H16Q2 206 2 192Z`;
const bigCoinsAt = (t: number, mouth: number, left: number) => range(BIG.count).flatMap((i) => bigCoinAt(i, t, mouth, left) ?? []);
const BigCoins: React.FC<{ coins: BigCoin[] }> = ({ coins }) => <>{range(3).map((layer) => <Coins key={layer} coins={coins.filter(({ i }) => i % 3 === layer)} tone={layer === 1 ? TONES.silver : TONES.gold} />)}</>;
const mouthOf = (room: number) => -Math.min(room - 28, 26);
const JarBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * JAR_PACE;
  const kitchen = kitchenOf(zone, W, H);
  const { isShort, left, right, foot, ground, words, room } = kitchen;
  const mouth = mouthOf(room);
  const scale = isShort ? Math.min((right - left - 14) / 340, (ground - words.bottom - 3) / 197) : (-left - 16) / 340;
  const x = isShort ? 100 - 166 * scale : left + 12;
  const coins = bigCoinsAt(t, mouth, isShort ? left : -110);
  const come = EASE.outBack(ramp(t, 0, 26));
  const railFrom = isShort ? left - SPARE : -96;
  const railEnd = mouth - 12;
  const railAt = (px: number) => railEnd - (ENTRY.x - px) * RAIL.slope;
  const slide = (1 - EASE.inOut(ramp(t, 0, 24))) * -120;
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}glass`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#BFDFEF" /><stop offset="0.25" stopColor="#EAF6FC" /><stop offset="0.7" stopColor="#D2E9F5" /><stop offset="1" stopColor="#9CC6DC" /></linearGradient></defs>
      <g transform={kitchen.place}>
        <g transform={`translate(100 206) scale(${come.toFixed(4)}) translate(-100 -206)`}>
          <Shadow x={106} y={205} rx={102} ry={6} />
          <path d={bigGlass(mouth)} fill={`url(#${id}glass)`} fillOpacity="0.8" stroke={INK} strokeWidth="2.600" /><path d={ellipse(100, mouth, RIM.half, RIM.ry)} fill="#F2FAFD" stroke={INK} strokeWidth="2" />
          <path d="M12 194Q100 182 188 194" fill="none" stroke="#7FB0C8" strokeWidth="2" /><path d={`M186 ${n1(mouth + 50)}V188`} stroke="#7FB0C8" strokeWidth="6" opacity="0.55" />
        </g>
        <BigCoins coins={coins.filter(({ isFront, isOut }) => !isFront && !isOut)} />
        {/* rail from the edge of the page to the mouth */}
        <g transform={`translate(${n1(slide)} 0)`}>
          <path d={`M${railFrom} ${n1(railAt(railFrom) - 13)}L${ENTRY.x - 3} ${n1(railEnd - 13)}V${n1(railEnd + 2)}L${railFrom} ${n1(railAt(railFrom) + 2)}Z`} fill="#DDE6F4" stroke={INK} strokeWidth="2" />
          <BigCoins coins={coins.filter(({ isFront, isOut }) => isOut && (!isFront || t < LAST_LAND - LAP - 30))} />
          <path d={`M${railFrom} ${n1(railAt(railFrom))}L${ENTRY.x} ${n1(railEnd)}V${n1(railEnd + 6)}L${railFrom} ${n1(railAt(railFrom) + 6)}Z`} fill="#2C5FC4" stroke={INK} strokeWidth="2.200" /><path d={`M${railFrom} ${n1(railAt(railFrom) + 2.200)}L${ENTRY.x - 2} ${n1(railEnd + 2)}`} stroke="#8DB4FB" strokeWidth="1.600" />
          {!isShort && <g transform={`translate(${railFrom - 8} ${n1(railAt(railFrom))})`} stroke={INK} strokeWidth="2.200"><path d="M-14 -34V-120M14 -34V-120" strokeWidth="1.600" /><path d="M-19 -34H19L14 -10V8H-14V-10Z" fill="#F2B632" /><path d="M10 -34H19L14 -10V8H7V-10Z" fill="#C98A12" stroke="none" /><path d="M-13 -29L-9 -10" stroke="#FFF3B8" strokeWidth="2.400" /><path d="M-22 -39H22V-33H-22Z" fill="#2C5FC4" /></g>}
        </g>
        <Table kitchen={kitchen} t={t} top="#F4E9D6" light="#FFFDF6" grain="#DCC9A6" edge="#2E8B77" front="#49AE97">
          <path d={range(6).map((i) => `M${n1(mix(left, right, i / 5))} ${ground + 11}V${foot + SPARE}`).join("")} stroke={INK} strokeWidth="2" />
        </Table>
        <g transform={`translate(${n1(x)} ${n1(ground)}) scale(${(scale * EASE.outBack(ramp(t, 10, 34))).toFixed(4)})`}><SavingMachine t={t} /></g>
        {!isShort && <g transform={`translate(${n1(100 + (right - 100 + 100) / 2)} ${n1(ground)}) scale(${n1(1)})`}><FullJars t={t} /></g>}
      </g>
    </Full>
  );
};
const JarFront: React.FC<ObjectFx> = ({ size, duration, room = ROOM_ON_LONG, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * JAR_PACE;
  const mouth = mouthOf(room);
  const { y, turn } = pushedAt(t, 11);
  const coins = bigCoinsAt(t, mouth, -110).filter(({ isFront, isOut }) => isFront && (!isOut || t >= LAST_LAND - LAP - 30));
  const come = EASE.outBack(ramp(t, 0, 26));
  const swingTag = 5 * Math.sin(t * 0.13) * Math.exp(-t / 160) + turn * 2;
  return (
    <>
      <MoveObject id={id} size={size} y={-y} turn={turn} />
      <OnObject size={size} opacity={seen}>
        <BigCoins coins={coins} />
        <g transform={`translate(100 206) scale(${come.toFixed(4)}) translate(-100 -206)`} fill="none">
          {/* the near side of the glass: only its edges, lights and the ring, so that the object stays clear */}
          <path d={bigGlass(mouth)} stroke={INK} strokeWidth="3" /><path d={`M11 ${n1(mouth + 50)}V150M11 158V168`} stroke="#fff" strokeWidth="5.500" opacity="0.9" /><path d={`M19 ${n1(mouth + 46)}V118`} stroke="#fff" strokeWidth="2.200" opacity="0.8" />
          <path d="M14 200Q100 206 186 200" stroke="#fff" strokeWidth="2.200" opacity="0.8" />
          <path d={`M25 ${n1(mouth + 4)}A75 9 0 0 0 175 ${n1(mouth + 4)}V${n1(mouth + 11)}A75 9 0 0 1 25 ${n1(mouth + 11)}Z`} fill="#F0623E" stroke={INK} strokeWidth="2.200" /><path d={`M31 ${n1(mouth + 9)}Q50 ${n1(mouth + 14)} 84 ${n1(mouth + 15.500)}`} stroke="#FFC0A6" strokeWidth="2.200" />
          <path d={`M174 ${n1(mouth + 12)}q16 3 13 22q-6 10 -11 0`} stroke={INK} strokeWidth="5" /><path d={`M174 ${n1(mouth + 12)}q16 3 13 22q-6 10 -11 0`} stroke="#C9D3E6" strokeWidth="2.200" />
          {/* paper tag on a string */}
          <g transform={`translate(30 ${n1(mouth + 15)}) rotate(${n1(swingTag)})`} stroke={INK}><path d="M0 0Q-7 10 -12 17" strokeWidth="1.600" /><path d="M-15 15L-7 18L-13 43L-31 38L-25 17Z" fill="#FFE08A" strokeWidth="2" /><circle cx="-15.500" cy="20" r="1.700" fill="#fff" strokeWidth="1.200" /><path d="M-19 24l1.600 3.300l3.600 .5l-2.600 2.500l.6 3.600l-3.200 -1.700l-3.200 1.700l.6 -3.600l-2.600 -2.500l3.600 -.5Z" fill="#E5383B" strokeWidth="1.100" /></g>
        </g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ CoinTowerRise */
/** Coins that lie under others: only their edge can be seen, and a little of their face where the next one does not cover it. */
const Edges: React.FC<{ pieces: readonly { x: number; y: number }[]; tone: CoinTone; r?: number; flat?: number; high?: number }> = ({ pieces, tone, r = towers.R, flat = towers.R * towers.FACE, high = towers.HIGH }) => {
  if (!pieces.length) return null;
  const front = (x: number, y: number) => `A${n1(r)} ${n1(flat)} 0 0 0 ${n1(x + r)} ${n1(y)}`;
  const on = (x: number, y: number, u: number) => [x + u * r, y + flat * Math.sqrt(1 - u * u)] as const;
  const upright = (u: number) => pieces.map(({ x, y }) => { const [px, py] = on(x, y, u); return `M${n1(px)} ${n1(py + 1.6)}V${n1(py + high - 1.4)}`; }).join("");
  return (
    <g fill="none">
      <path d={pieces.map(({ x, y }) => `M${n1(x - r)} ${n1(y)}${front(x, y)}V${n1(y + high)}A${n1(r)} ${n1(flat)} 0 0 1 ${n1(x - r)} ${n1(y + high)}Z`).join("")} fill={tone.ring} stroke={INK} strokeWidth="1.700" />
      <path d={pieces.map(({ x, y }) => { const [ax, ay] = on(x, y, 0.42); return `M${n1(ax)} ${n1(ay)}V${n1(ay + high)}Q${n1(x + r * 0.86)} ${n1(y + flat * 0.62 + high)} ${n1(x + r - 0.8)} ${n1(y + high)}V${n1(y)}Q${n1(x + r * 0.86)} ${n1(y + flat * 0.62)} ${n1(ax)} ${n1(ay)}Z`; }).join("")} fill={tone.side} opacity="0.8" />
      <path d={[-0.92, -0.78, -0.3, -0.12, 0.06, 0.24, 0.42, 0.6, 0.76, 0.9].map(upright).join("")} stroke={INK} strokeWidth="0.900" opacity="0.6" /><path d={upright(-0.6) + upright(-0.5)} stroke={tone.light} strokeWidth="2.400" />
    </g>
  );
};
/** What each step is for on the way to a flat of one's own. */
const STEP_SIGNS = [GOALS.key, "M-7 8H7M0 8V-2M-7 -2L-4 -9H4L7 -2Z", "M-10 7V-1Q-10 -4 -7 -4V-7H7V-4Q10 -4 10 -1V7M-7 -4V2H7V-4M-7 7v2M7 7v2", "M-5 8H5L6 2H-6ZM0 2V-4M0 -4Q-7 -3 -7 -9Q-1 -10 0 -4Q1 -11 7 -10Q7 -4 0 -4", GOALS.home];
const STEP_TONES = ["#E5383B", "#F2B632", "#2F9E68", "#3B7DF0", "#7A4FC0"];
const TowerMachine: React.FC<{ t: number }> = ({ t }) => {
  const id = cleanId(useId());
  const { COUNTS, TOWER_X, BASE, RAIL_Y, OUTLET, HIGH, R, FACE, DONE, FLAG } = towers;
  const pieces = towers.piecesAt(t);
  const { x: cx, lean } = towers.carriageAt(t);
  // a coin on which the next one has just come down turns softly from a whole coin into an edge
  const low = pieces.filter(({ isTop, covered }) => !isTop && covered >= 9);
  const fresh = pieces.filter(({ isTop, covered }) => !isTop && covered < 9);
  const top = pieces.filter(({ isTop }) => isTop);
  const left = Math.min(5, towers.leftAt(t));
  const drop = towers.lastDropAt(t);
  const gate = towers.gateAt(t);
  const plan = EASE.inOut(ramp(t, 8, 36));
  const steps = COUNTS.map((n, i) => [TOWER_X[i], BASE - n * HIGH] as const);
  const planned = `M${steps[0][0] - 32.2} ${n1(steps[0][1])}${steps.map(([x, y]) => `V${n1(y)}H${x + 32.2}`).join("")}`;
  const flagUp = EASE.outBack(ramp(t, FLAG, FLAG + 14));
  const faceUp = ({ x, y, face, turn }: towers.Piece) => ({ x, y, r: R, face: Math.max(0.12, face), turn, spin: 0.2 });
  const last = pieces.filter(({ tower }) => tower === COUNTS.length - 1).pop();
  return (
    <>
      {/* the plan: a pencil line on the wall, one step after the other */}
      <path d={planned} fill="none" stroke="#4C6FBF" strokeWidth="2.200" pathLength="1" strokeDasharray="1" strokeDashoffset={(1 - plan).toFixed(3)} opacity="0.75" />
      {plan > 0.7 && steps.map(([x, y], i) => t < DONE[i] + 6 && <path key={x} d={`M${x - 5} ${n1(y - 7)}l5 5l5 -5M${x} ${n1(y - 15)}v12`} fill="none" stroke="#4C6FBF" strokeWidth="1.900" opacity={(0.75 * ease(plan, 0.7, 1) * (1 - ease(t, DONE[i] - 8, DONE[i] + 6))).toFixed(3)} />)}
      {/* gantry: posts, beam with its teeth, buffers */}
      <g stroke={INK} strokeWidth="2.200">
        <path d={`M1 0V${RAIL_Y + 4}h7V0ZM332 0V${RAIL_Y + 4}h7V0Z`} fill="#8FA0C2" /><path d={`M3 -4V${RAIL_Y + 8}M334 -4V${RAIL_Y + 8}`} stroke="#DCE6F6" strokeWidth="1.800" /><path d="M-6 0V-6H15V0ZM325 0V-6H346V0Z" fill="#4A5B82" />
        <path d={`M-4 ${RAIL_Y - 4}H344V${RAIL_Y + 5}H-4Z`} fill="#F2B632" /><path d={`M-1 ${RAIL_Y - 1.4}H341`} stroke="#FFF3B8" strokeWidth="1.800" /><path d={range(43).map((i) => `M${i * 8} ${RAIL_Y + 5}v2.600`).join("")} strokeWidth="1.500" />
      </g>
      {/* a coin that leaves the tube comes out between its glass and its gate */}
      <g transform={`translate(${n1(cx)} ${RAIL_Y}) rotate(${n1(lean)})`}><path d={`M-31 12H31V${OUTLET - RAIL_Y - 5}H-31Z`} fill="#D7ECF6" fillOpacity="0.9" stroke={INK} strokeWidth="2.200" /></g>
      {top.filter(({ isFlying, y }) => isFlying && y < OUTLET + 8).map((q) => <Coins key={q.key} coins={[faceUp(q)]} tone={q.isCopper ? TONES.copper : TONES.gold} line={1.700} />)}
      {/* carriage, and the tube with the coins that hangs under it */}
      <g transform={`translate(${n1(cx)} ${RAIL_Y})`} stroke={INK} strokeWidth="2.200">
        <g transform={`rotate(${n1(lean)})`}>
          <path d="M-6 6h12v8h-12Z" fill="#8FA0C2" strokeWidth="1.800" />
          <clipPath id={`${id}tube`}><path d={`M-40 13H40V${OUTLET - RAIL_Y + 6}H-40Z`} /></clipPath>
          <g clipPath={`url(#${id}tube)`}><Edges pieces={range(left).map((i) => ({ x: 0, y: OUTLET - RAIL_Y - 13 - i * HIGH - (1 - ease(drop, 0, 4)) * HIGH })).filter(({ y }) => y > 1)} tone={TONES.gold} r={R - 1} flat={4} /></g>
          <path d={`M-26 16V${OUTLET - RAIL_Y - 10}`} stroke="#fff" strokeWidth="3" /><path d={`M-31 12H31V${OUTLET - RAIL_Y - 5}H-31Z`} fill="none" />
          <path d="M-34 9H34V15H-34Z" fill="#E5383B" /><path d={`M-35 ${OUTLET - RAIL_Y - 6}h12v7h-12Z`} fill="#E5383B" transform={`translate(${n1(-gate * 5)} 0)`} /><path d={`M23 ${OUTLET - RAIL_Y - 6}h12v7h-12Z`} fill="#E5383B" transform={`translate(${n1(gate * 5)} 0)`} />
        </g>
        <path d="M-19 -9H19V5H-19Z" fill="#2C5FC4" /><path d="M-15 -6H8" stroke="#8DB4FB" strokeWidth="2" /><circle cx="13" cy="-2" r="2.600" fill={interpolateColors(gate, [0, 1], ["#FFE08A", "#4BD07E"])} strokeWidth="1.300" />
        {[-12, 12].map((x) => <g key={x} transform={`translate(${x} 5) rotate(${n1(cx * 9)})`}><circle r="4.200" fill="#C9D3E6" strokeWidth="1.700" /><path d="M-3 0H3" strokeWidth="1.300" /></g>)}
      </g>
      {/* plinths with what the step is for */}
      <path d={TOWER_X.map((x) => ellipse(x + 4, 0.5, 33, 5)).join("")} fill={INK} opacity="0.18" />
      {TOWER_X.map((x, i) => (
        <g key={x} transform={`translate(${x} 0)`} stroke={INK} strokeWidth="2.200">
          <path d={`M-30.500 ${BASE + 1}V-1Q0 9 30.500 -1V${BASE + 1}Z`} fill="#FFFDF6" /><path d={`M17 ${BASE + 7}V4Q25 2.500 30.500 -1V${BASE + 1}Z`} fill="#CBD3E4" stroke="none" /><path d={`M-30.500 ${BASE + 7}Q0 ${BASE + 17} 30.500 ${BASE + 7}`} fill="none" stroke={STEP_TONES[i]} strokeWidth="3.600" /><path d={`M-30.500 ${BASE + 1}V-1Q0 9 30.500 -1V${BASE + 1}Z`} fill="none" />
          <path d={ellipse(0, BASE + 1, 30.5, 8.6)} fill="#F1F4FA" /><path d={STEP_SIGNS[i]} transform="translate(0 -6) scale(.62)" fill="none" stroke={STEP_TONES[i]} strokeWidth="3.200" />
        </g>
      ))}
      <path d={low.map(({ x, y }) => ellipse(x, y, R, R * FACE)).join("")} fill={TONES.gold.ring} stroke={INK} strokeWidth="1.300" />
      {[false, true].map((isCopper) => <Edges key={String(isCopper)} pieces={low.filter((q) => q.isCopper === isCopper)} tone={isCopper ? TONES.copper : TONES.gold} />)}
      {fresh.map((q) => <g key={q.key}><Coins coins={[faceUp(q)]} tone={q.isCopper ? TONES.copper : TONES.gold} line={1.700} /><g opacity={ease(q.covered, 0, 9).toFixed(3)}><Edges pieces={[q]} tone={q.isCopper ? TONES.copper : TONES.gold} /></g></g>)}
      {/* flag on the highest tower */}
      {last && flagUp > 0 && <g transform={`translate(${n1(last.x)} ${n1(last.y)}) rotate(${n1((last.x - TOWER_X[4]) * 1.2)}) scale(${flagUp.toFixed(3)})`} stroke={INK} strokeWidth="2"><path d="M0 0V-42" strokeWidth="4.200" /><path d="M0 0V-42" stroke="#E9D9A8" strokeWidth="1.600" /><path d={`M1 -41Q-9 ${n1(-44 + Math.sin(t * 0.25) * 2.5)} -17 ${n1(-40 + Math.sin(t * 0.25 - 1) * 2)}T-33 ${n1(-39 + Math.sin(t * 0.25 - 2) * 3)}V${n1(-20 + Math.sin(t * 0.25 - 2) * 3)}Q-25 ${n1(-23 + Math.sin(t * 0.25 - 1) * 2)} -17 ${n1(-20 + Math.sin(t * 0.25 - 1) * 2)}T1 -21Z`} fill="#22A05A" /><path d={GOALS.home} transform={`translate(-16 ${n1(-30 + Math.sin(t * 0.25 - 1) * 2)}) scale(.72)`} fill="none" stroke="#fff" strokeWidth="2.600" /></g>}
      {[false, true].map((isCopper) => <Coins key={String(isCopper)} coins={top.filter((q) => !q.isFlying && q.isCopper === isCopper).map(faceUp)} tone={isCopper ? TONES.copper : TONES.gold} line={1.700} />)}
      {/* in the air each coin covers the one under it */}
      {top.filter(({ isFlying, y }) => isFlying && y >= OUTLET + 8).map((q) => <Coins key={q.key} coins={[faceUp(q)]} tone={q.isCopper ? TONES.copper : TONES.gold} line={1.700} />)}
      {/* dust and small lines where a coin hits, a tick when a step is reached */}
      <path d={towers.hitsAt(t).map(({ x, y, age }) => [-1, 1].map((side) => { const from = R + 3 + age * 1.1; const long = 7 * hump(Math.sqrt(age / 9), 1); return `M${n1(x + side * from)} ${n1(y - 1)}h${n1(side * long)}M${n1(x + side * (from - 1))} ${n1(y - 5 - age * 0.3)}l${n1(side * long * 0.8)} ${n1(-long * 0.5)}`; }).join("")).join("")} stroke={INK} strokeWidth="1.900" />
      {COUNTS.map((_, i) => { const on = EASE.outBack(ramp(t, DONE[i] + 1, DONE[i] + 11)); return on > 0 ? <g key={i} transform={`translate(${TOWER_X[i] + 24} ${BASE + 9}) scale(${on.toFixed(3)})`} stroke={INK} strokeWidth="1.900"><circle r="8" fill="#22A05A" /><path d="M-3.600 0.200L-1 3L4 -2.800" fill="none" stroke="#fff" strokeWidth="2.500" /></g> : null; })}
    </>
  );
};
/** On 16:9 the flat gets furnished beside the object, one thing for every step that is reached. Foot at 0 0, 300 wide. */
const NewRoom: React.FC<{ t: number }> = ({ t }) => {
  const { DONE, FLAG } = towers;
  const land = (i: number, x: number, children: React.ReactNode) => {
    const k = ramp(t, DONE[i] - 6, DONE[i] + 24);
    return k > 0 ? <g key={i} transform={`translate(${x} ${n1(-(1 - EASE.inOut(k)) * 150)})`} opacity={ease(k, 0, 0.5).toFixed(3)}>{children}</g> : null;
  };
  const lamp = ease(t, FLAG, FLAG + 24);
  return (
    <g stroke={INK} strokeWidth="2.400">
      {/* key on its board */}
      {land(0, -112, <g><path d="M-26 -160H26V-128H-26Z" fill="#D9A063" /><path d="M-22 -156H20" stroke="#F6D3A2" strokeWidth="2" /><path d="M-12 -140v5q4 3 5 -1M12 -140v5q4 3 5 -1" fill="none" /><g transform={`translate(-10 -133) rotate(${n1(settle(t - DONE[0] - 14, 9, 44))})`}><circle cy="7" r="7" fill="#F2B632" /><circle cy="7" r="2.600" fill="#D9A063" strokeWidth="1.500" /><path d="M0 14V34M0 27h6M0 33h6" strokeWidth="5" /><path d="M0 14V34M0 27h6M0 33h6" stroke="#F2B632" strokeWidth="2" /></g></g>)}
      {/* lamp: it is switched on when the last step is done */}
      {land(1, 116, <g>{lamp > 0 && <path d="M-26 -118L-62 -2H62L26 -118Z" fill="#FFE08A" stroke="none" opacity={(lamp * 0.55).toFixed(2)} />}<Shadow x={2} rx={24} /><path d="M0 -120V-4" strokeWidth="6" /><path d="M0 -120V-4" stroke="#F2B632" strokeWidth="2.400" /><path d="M-20 0Q-18 -7 0 -7T20 0Z" fill="#33415F" /><path d="M-28 -112L-16 -152H16L28 -112Q0 -106 -28 -112Z" fill={interpolateColors(lamp, [0, 1], ["#E5DCC8", "#FFF0BE"])} /><path d="M12 -152H16L28 -112L18 -110Z" fill="#D9A65A" stroke="none" opacity="0.7" /></g>)}
      {land(2, 22, <g><Shadow x={3} rx={62} ry={6} /><path d="M-40 0v-9M40 0v-9" strokeWidth="6" /><path d="M-40 -34V-66Q-40 -78 -28 -78H28Q40 -78 40 -66V-34Z" fill="#3B9E8F" /><path d="M0 -76V-36" stroke="#2A7468" strokeWidth="2" /><path d="M-42 -40H42V-20H-42Z" fill="#56C2B1" /><path d="M-57 -46Q-57 -55 -48 -55T-39 -46V-22H42V-46Q42 -55 48 -55T57 -46V-8H-57Z" fill="#3B9E8F" /><path d="M42 -20V-9H56V-46Q56 -53 50 -54Z" fill="#2A7468" stroke="none" /><path d="M-52 -46V-14M-30 -73H16" stroke="#A9E6DB" strokeWidth="2.800" /><path d="M-30 -58L-10 -62L-6 -40L-27 -37Z" fill="#F2B632" /><path d="M-25 -54L-14 -56" stroke="#FFF3B8" strokeWidth="2" /></g>)}
      {land(3, -78, <g><Shadow x={2} rx={22} /><path d="M0 -26Q-4 -50 -22 -60Q-32 -40 -4 -30M0 -26Q0 -62 4 -84Q22 -64 4 -36M0 -28Q12 -52 32 -52Q32 -32 4 -26M0 -28Q-14 -40 -30 -34Q-22 -22 -2 -24" fill="#3F9A48" /><path d="M-1 -30Q-8 -46 -18 -54M2 -36Q6 -58 5 -74M4 -30Q16 -44 26 -47" fill="none" stroke="#A9DB8F" strokeWidth="1.800" /><path d="M-17 -28H17L13 0H-13Z" fill="#E07A4B" /><path d="M8 -28H17L13 0H6Z" fill="#B4532A" stroke="none" /><path d="M-20 -33H20V-25H-20Z" fill="#F0946A" /></g>)}
      {land(4, -132, <g><Shadow x={2} rx={28} /><path d="M-25 -38H25V0H-25Z" fill="#D9A063" /><path d="M14 -38H25V0H14Z" fill="#B97F45" stroke="none" /><path d="M-5 -38h10v14h-10Z" fill="#F6E3BE" strokeWidth="1.500" /><path d="M-25 -38L-34 -48M25 -38L34 -48" strokeWidth="5.500" /><path d="M-25 -38L-34 -48M25 -38L34 -48" stroke="#E9BC84" strokeWidth="2.400" /><path d={GOALS.home} transform="translate(-10 -13) scale(.8)" fill="none" stroke="#7F4A27" strokeWidth="2.400" /></g>)}
    </g>
  );
};
const BIG_PIECES = (t: number, left: number, right: number) => towers.COUNTS.flatMap((_, k) => { const q = towers.bigCoinAt(k, t, left, right); return q ? [{ ...q, k }] : []; });
const TowerBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const { t: now, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * towers.PACE;
  const kitchen = kitchenOf(zone, W, H);
  const { isShort, left, right, foot, ground, words } = kitchen;
  const scale = isShort ? Math.min((right - left - 12) / 352, (ground - words.bottom - 3) / 196) : (-left - 16) / 352;
  const x = isShort ? 100 - 170 * scale : left + 14;
  const big = BIG_PIECES(t, left, right);
  const { r, face, high } = towers.BIG;

  return (
    <Full opacity={seen}>
      <g transform={kitchen.place}>
        <Table kitchen={kitchen} t={t} top="#C9D5EC" light="#F3F7FE" grain="#A5B5D6" edge="#7F92BE" front="#445A97">
          <path d={range(4).map((i) => { const w = (right - left + 20) / 4; const px = left - 10 + i * w; return `M${n1(px + 6)} ${ground + 17}H${n1(px + w - 6)}V${foot + SPARE}H${n1(px + 6)}Z`; }).join("")} fill="#5169AB" stroke={INK} strokeWidth="1.800" />
        </Table>
        {/* the big coins under the object */}
        {big.length > 0 && <path d={ellipse(104, 203, 96 * mix(0.6, 1, ease(t, towers.DONE[0] + 3, towers.DONE[0] + 27)), 7)} fill={INK} opacity={(0.2 * ease(t, towers.DONE[0] + 3, towers.DONE[0] + 27)).toFixed(3)} />}
        {/* the pile, and on it the coin that is sliding in: the one under it keeps its face until it is covered */}
        {[big.slice(0, -1), big.slice(-1)].map((pile, layer) => pile.length > 0 && (
          <React.Fragment key={layer}>
            <path d={pile.map(({ x: px, y }) => ellipse(px, y, r, r * face)).join("")} fill={TONES.gold.ring} stroke={INK} strokeWidth="1.500" />
            {[0, 1].map((n) => <Edges key={n} pieces={pile.filter(({ k }) => k % 2 === n)} tone={n ? TONES.silver : TONES.gold} r={r} flat={r * face} high={high} />)}
            {pile.slice(-1).map((top) => <g key={top.k} fill="none" stroke={INK}><path d={ellipse(top.x, top.y, r, r * face)} fill={top.k % 2 ? TONES.silver.face : TONES.gold.face} strokeWidth="1.800" /><path d={ellipse(top.x, top.y, r * 0.84, r * face * 0.8)} stroke={top.k % 2 ? TONES.silver.ring : TONES.gold.ring} strokeWidth="2.200" /><path d={`M${n1(top.x - r * 0.93)} ${n1(top.y + 1)}A${r * 0.95} ${n1(r * face * 0.95)} 0 0 1 ${n1(top.x - r * 0.3)} ${n1(top.y - r * face * 0.88)}`} stroke="#fff" strokeWidth="2" /></g>)}
          </React.Fragment>
        ))}
        <g transform={`translate(${n1(x)} ${n1(ground)}) scale(${(scale * EASE.outBack(ramp(t, 3, 20))).toFixed(4)})`}><TowerMachine t={t} /></g>
        {!isShort && <g transform={`translate(${n1(100 + (right - 100 + 106) / 2)} ${n1(ground)})`}><NewRoom t={t} /></g>}
      </g>
    </Full>
  );
};
const TowerFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * towers.PACE;
  const { y, turn, land, dust } = towers.hopAt(t);
  return (
    <>
      <MoveObject id={id} size={size} y={-y} turn={turn} />
      <OnObject size={size} opacity={seen}>
        {land < 14 && <g opacity={dust.toFixed(3)}>
          <path d={range(6).map((i) => { const side = i % 2 ? 1 : -1; const far = 84 + (i >> 1) * 7 + 20 * (1 - Math.exp(-land / 5)); return ellipse(100 + side * far, 192 - y - (i >> 1) * 3 - land * 0.35, (3 + (i % 3) * 1.6) * hump(Math.sqrt(land / 14), 1)); }).join("")} fill="#fff" stroke={INK} strokeWidth="1.700" />
          <path d={range(4).map((i) => { const side = i % 2 ? 1 : -1; const from = 96 + land * 1.7; const long = 13 * hump(Math.sqrt(land / 14), 1); const up = i > 1 ? 0.55 : 0.08; return `M${n1(100 + side * from)} ${n1(184 - y - (i > 1 ? 10 : 0))}l${n1(side * long)} ${n1(-long * up)}`; }).join("")} stroke={INK} strokeWidth="2.600" />
        </g>}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ PriceTagRain */
/** Signs on the tags and on the receipt, drawn round 0 0, about 16 wide. */
const SHOP_SIGNS: Record<Sign, string> = {
  milk: "M-5 8V-3L-2 -8H2L5 -3V8ZM-5 -3H5M-2 -8V-3", bread: "M-8 5V-1Q-9 -6 -4 -6H4Q9 -6 8 -1V5ZM-3 -5L-4.500 -1M1.500 -5L0 -1M6 -5L4.500 -1",
  light: "M-3 4Q-3 1 -5 -1Q-8 -9 0 -9T5 -1Q3 1 3 4ZM-2.500 7H2.500", ticket: "M-9 -5H9V-2Q6 0 9 2V5H-9V2Q-6 0 -9 -2ZM2 -5V-3M2 -1V1M2 3V5",
  phone: "M-5 -9H5V9H-5ZM-1.500 6H1.500M-5 -6H5", soap: "M-5 8V-2Q-5 -4 -1.500 -4V-7H4M1.500 -4Q5 -4 5 -2V8ZM-5 3H5", book: GOALS.book, coffee: "M-7 -4H4V3Q4 7 0 7H-3Q-7 7 -7 3ZM4 -2H7V3H4M-4 -7v-1.500M0 -7v-1.500",
};
const TAG_TONES = [{ paper: "#FFE08A", ink: "#8A4A06" }, { paper: "#FF9C8A", ink: "#7E1420" }, { paper: "#BFDCFB", ink: "#1B418F" }, { paper: "#BDE8C6", ink: "#17603A" }, { paper: "#FFFDF6", ink: "#C2303A" }];
/** A price tag that hangs on its hole at 0 0; its string trails behind. */
const PriceTag: React.FC<{ tag: Tag; scale?: number; isFar?: boolean }> = ({ tag: { x, y, turn, wide, trail, kind, n, flat = 0 }, scale = 1, isFar }) => {
  const tone = TAG_TONES[(n + (kind === "spike" ? 2 : kind === "lost" ? 3 : 0) + 5 * TAG_TONES.length) % TAG_TONES.length];
  const lag = Math.max(-1, Math.min(1, Math.sin((turn * Math.PI) / 180)));
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(${(scale * wide).toFixed(3)} ${(scale * (1 - 0.6 * flat)).toFixed(3)})`} stroke={INK} strokeWidth={isFar ? 2.4 : 2} opacity={isFar ? 0.6 : flat ? (1 - ease(flat, 0.45, 1)).toFixed(3) : undefined}>
      <path d={`M0 0C${n1(lag * 8 - 3)} ${n1(-9 * trail)} ${n1(lag * 14 + 4)} ${n1(-10 * trail)} ${n1(lag * 18)} ${n1(-21 * trail)}`} fill="none" strokeWidth="1.500" />
      <path d="M-11 5L-5 -4.500H5L11 5V29H-11Z" fill={tone.paper} />
      {!isFar && <><path d="M6 -2.500L11 5V29H6Z" fill={tone.ink} stroke="none" opacity="0.25" /><path d="M-8 6.500V25" stroke="#fff" strokeWidth="1.800" /></>}
      <circle r="2.300" fill="#fff" strokeWidth="1.400" />
      {!isFar && <path d={SHOP_SIGNS[signOf(n)]} transform="translate(0 16) scale(.92)" fill="none" stroke={tone.ink} strokeWidth="1.900" />}
    </g>
  );
};
/** Things of a normal week, foot at 0 0, about 36 wide and 44 high. */
const GOODS: Record<Sign, React.ReactNode> = {
  milk: <><path d="M-13 0V-32L-7 -44H9L15 -32V0Z" fill="#EAF2FD" /><path d="M7 -32H15V0H7Z" fill="#B9CDEB" stroke="none" /><path d="M-13 -32H15M-7 -44L-5 -32" fill="none" /><path d="M-13 -12Q-4 -20 2 -12T15 -13V0H-13Z" fill="#3B7DF0" strokeWidth="1.600" /></>,
  bread: <><path d="M-22 0V-15Q-27 -29 -12 -30H14Q28 -29 23 -15V0Z" fill="#D98F45" /><path d="M-22 -9H23V0H-22Z" fill="#A8602A" stroke="none" /><path d="M-12 -28l-5 10M0 -29l-5 11M12 -29l-5 11" stroke="#FFE0AE" strokeWidth="3.600" /><path d="M-22 0V-15Q-27 -29 -12 -30H14Q28 -29 23 -15V0Z" fill="none" /></>,
  light: <><path d="M-16 0V-36H16V0Z" fill="#FFD04A" /><path d="M8 -36H16V0H8Z" fill="#D99A16" stroke="none" /><path d="M-16 -36L-11 -42H20L16 -36M20 -42V-6L16 0" fill="#FFE99E" strokeWidth="1.700" /><circle cx="-3" cy="-19" r="10" fill="#FFFDF6" strokeWidth="1.500" /><path d={SHOP_SIGNS.light} transform="translate(-3 -18.500) scale(.8)" fill="#FFE08A" strokeWidth="2" /></>,
  ticket: <><path d="M-20 -4L-14 -38L18 -33L12 1Z" fill="#CFE4F7" /><path d="M-18.500 -12L-14 -38L18 -33L13.500 -7Z" fill="#3B7DF0" strokeWidth="1.500" /><path d="M-9 -31h16v13h-16ZM-9 -25h16M-6 -18l-3 4M4 -18l3 4" transform="rotate(9 0 -24)" fill="none" stroke="#fff" strokeWidth="2.200" /><path d="M-15 -7L9 -3" stroke="#5E8FDB" strokeWidth="2" strokeDasharray="3 3" /></>,
  phone: <><path d="M-12 -2Q-12 0 -10 0H10Q12 0 12 -2V-40Q12 -43 9 -43H-9Q-12 -43 -12 -40Z" fill="#33415F" /><path d="M-9 -38H9V-6H-9Z" fill="#8FD0F5" strokeWidth="1.300" /><path d="M-9 -20L9 -34V-38H-9Z" fill="#D9F2FD" stroke="none" /><path d="M-5 -15h4v4h-4ZM1 -15h4v4h-4Z" fill="#fff" strokeWidth="1" /></>,
  soap: <><path d="M-13 0V-24Q-13 -31 -5 -31H5Q13 -31 13 -24V0Z" fill="#8FDCC9" /><path d="M6 -31Q13 -30 13 -24V0H6Z" fill="#4BAE97" stroke="none" /><path d="M-3 -31V-38H-14V-43H7V-38H3V-31Z" fill="#FFFDF6" strokeWidth="1.700" /><path d="M-9 -20H9V-6H-9Z" fill="#FFFDF6" strokeWidth="1.400" /><path d={ellipse(-3, -13, 3) + ellipse(4, -11, 2)} fill="none" stroke="#4BAE97" strokeWidth="1.500" /></>,
  book: <><path d="M-21 0V-10H18Q22 -10 22 -5T18 0Z" fill="#7A4FC0" /><path d="M-21 -2.500H18V-7.500H-21Z" fill="#FFFDF6" strokeWidth="1.200" /><path d="M20 -10V-21H-16Q-21 -21 -21 -15.500T-16 -10Z" fill="#F0623E" /><path d="M20 -12.500H-16V-18.500H20Z" fill="#FFFDF6" strokeWidth="1.200" /><path d="M-15 -21V-31H20V-21Z" fill="#2F9E68" /><path d="M-9 -26H8" stroke="#fff" strokeWidth="2.200" /></>,
  coffee: <><path d="M-15 0L-13 -38H13L15 0Z" fill="#7F4A27" /><path d="M6 -38H13L15 0H6Z" fill="#54301A" stroke="none" /><path d="M-13 -38L-10 -43H10L13 -38Z" fill="#C98F55" strokeWidth="1.600" /><path d="M-9 -28H9V-8H-9Z" fill="#FFE9C9" strokeWidth="1.400" /><path d={SHOP_SIGNS.coffee} transform="translate(1 -17) scale(.75)" fill="none" stroke="#7F4A27" strokeWidth="2.200" /></>,
};
/** Conveyor from edge to edge: belt on rollers, its marks run with the things. */
const Conveyor: React.FC<{ kitchen: Kitchen; t: number; belt: number }> = ({ kitchen: { left, right, ground }, t, belt }) => {
  const [x0, x1] = [left - SPARE, right + SPARE];
  const run = (t * 1.875) % 20;
  return (
    <g stroke={INK} strokeWidth="2.200" transform={`translate(${n1((1 - EASE.out(ramp(t, 0, 20))) * (x0 - x1))} 0)`}>
      <path d={`M${x0} ${n1(belt - 5)}H${x1}V${n1(belt + 3)}H${x0}Z`} fill="#4A5675" /><path d={`M${x0} ${n1(belt - 3)}H${x1}`} stroke="#8593B4" strokeWidth="1.500" />
      <path d={range(Math.ceil((x1 - x0) / 20)).map((i) => `M${n1(x0 + i * 20 + run)} ${n1(belt - 4)}l-3 6`).join("")} stroke="#2A3350" strokeWidth="1.800" />
      <path d={`M${x0} ${n1(belt + 3)}H${x1}V${n1(ground + 7)}H${x0}Z`} fill="#F2B632" /><path d={`M${x0} ${n1(belt + 5.500)}H${x1}`} stroke="#FFE99E" strokeWidth="1.500" /><path d={range(Math.ceil((x1 - x0) / 30)).map((i) => ellipse(x0 + 12 + i * 30, belt + 8.500, 1.500)).join("")} fill="#8F5A06" stroke="none" />
    </g>
  );
};
/** Cash register with a receipt that grows, foot at 0 0, 120 wide. */
const Till: React.FC<{ id: string; t: number; clock: ReturnType<typeof shopClock> }> = ({ id, t, clock }) => {
  const line = 7.6;
  const long = clock.paperAt(t) * line + 5;
  const turnAt = Math.max(-1, Math.min(SCANS - 1, (t - clock.scanAt(0) - 3) / 32));
  const shown = Math.floor(turnAt);
  // from one sign to the next through dark
  const lit = (shown < 0 ? 1 : ease(turnAt - shown, 0, 0.2)) * (shown === SCANS - 1 ? 1 : 1 - ease(turnAt - shown, 0.8, 1));
  const press = clock.keyAt(t);
  const open = clock.drawerAt(t);
  const done = EASE.outBack(ramp(t, clock.last + 28, clock.last + 40));
  const curl = Math.sin(t * 0.09) * 1.2;
  const slot = -92;
  return (
    <g stroke={INK} strokeWidth="2.300">
      {/* receipt: straight out of the slot, its end curls back */}
      <g>
        <path d={`M8 ${slot}V${n1(slot - long)}q${n1(1 + curl)} -7 8 -8h32q-6 3 -6 9V${slot}Z`} fill="#fff" />
        <path d={`M16 ${n1(slot - long - 8)}h32q-6 3 -6 9H9q${n1(1 + curl)} -8 7 -9Z`} fill="#D6DDEB" strokeWidth="1.600" />
        {range(SCANS).map((k) => {
          const y = slot - long + 8 + k * line;
          const out = ease(slot - 3 - y, 0, 5); // it comes out of the slot with the paper
          return out > 0 && t > clock.scanAt(k) + 6 ? (
            <g key={k} opacity={out.toFixed(3)} fill="none">
              <path d={SHOP_SIGNS[clock.signAt(k)]} transform={`translate(14.500 ${n1(y)}) scale(.34)`} stroke="#1B418F" strokeWidth="3.2" />
              <path d={`M21 ${n1(y + 1)}h.1M25 ${n1(y + 1)}h.1M29 ${n1(y + 1)}h.1`} stroke="#8A93AB" strokeWidth="1.700" /><path d={`M33.500 ${n1(y)}l1.800 2l3.200 -4.200`} stroke="#22A05A" strokeWidth="1.900" />
            </g>
          ) : null;
        })}
      </g>
      {/* pole with the display */}
      <path d="M-36 -86V-104" strokeWidth="7" /><path d="M-36 -86V-104" stroke="#C9D3E6" strokeWidth="3" />
      <path d="M-58 -132H-14Q-10 -132 -10 -128V-106Q-10 -102 -14 -102H-58Q-62 -102 -62 -106V-128Q-62 -132 -58 -132Z" fill="#F7E3D2" /><path d="M-57 -127H-15V-107H-57Z" fill="#0A1222" strokeWidth="1.700" />
      {shown >= 0 && <g opacity={lit.toFixed(3)}><path d={SHOP_SIGNS[clock.signAt(shown)]} transform="translate(-46 -117) scale(.85)" fill="none" stroke={COLORS.led} strokeWidth="2" /><path d="M-34 -113h.1M-29 -113h.1M-24 -113h.1" stroke={COLORS.led} strokeWidth="2.600" /></g>}{shown < 0 && <path opacity={lit.toFixed(3)} d="M-48 -117h.1M-36 -117h.1M-24 -117h.1" stroke="#7A5A20" strokeWidth="3" />}
      {/* body with the sloping keys */}
      <path d="M-58 -30L-48 -90H48L58 -30Z" fill={`url(#${id}till)`} /><path d="M36 -90H48L58 -30H42Z" fill="#A93A1C" stroke="none" opacity="0.75" /><path d="M-52 -36L-43 -85" stroke="#FFC0A6" strokeWidth="3" />
      <path d="M2 -92H50V-85H2Z" fill="#33415F" strokeWidth="1.800" /><path d="M7 -91H45" stroke={INK} strokeWidth="3" />
      {range(12).map((i) => { const [c, r] = [i % 4, Math.floor(i / 4)]; const down = press?.key === i ? press.down * 2.4 : 0; return <path key={i} d={`M${n1(-34 + c * 15 - r * 1.5)} ${n1(-78 + r * 14 + down)}h${11 + r * 0.6}v${n1(9.5 - down)}h${-11 - r * 0.6}Z`} fill={i === 11 ? "#22A05A" : i === 3 ? "#F2B632" : "#FFFDF6"} strokeWidth="1.700" />; })}
      {/* drawer: it springs open towards us */}
      <path d="M-62 -30H62V0H-62Z" fill="#D94E2B" /><path d="M46 -30H62V0H46Z" fill="#A93A1C" stroke="none" />
      {open > 0.02 && <><path d={`M-52 -25H52L${n1(52 + open * 5)} ${n1(-25 + open * 12)}H${n1(-52 - open * 5)}Z`} fill="#5E1F10" /><Coins coins={range(6).map((i) => ({ x: -38 + i * 15, y: -23 + open * 5, r: 6, face: 0.4, turn: (i % 3) * 8 - 8 }))} line={1.400} /></>}
      <path d={`M${n1(-54 - open * 5)} ${n1(-25 + open * 12)}H${n1(54 + open * 5)}V${n1(-4 + open * 9)}H${n1(-54 - open * 5)}Z`} fill="#F0623E" /><path d={`M${n1(-49 - open * 5)} ${n1(-21 + open * 12)}H30`} stroke="#FFC0A6" strokeWidth="2" /><path d={`M-12 ${n1(-15 + open * 11)}h24`} strokeWidth="6.500" /><path d={`M-12 ${n1(-15 + open * 11)}h24`} stroke="#F7E3D2" strokeWidth="2.800" />
      {done > 0 && <g transform={`translate(26 ${n1(slot - 14)}) scale(${done.toFixed(3)}) rotate(-8)`}><circle r="13" fill="#22A05A" /><circle r="10" fill="none" stroke="#BDE8C6" strokeWidth="1.300" /><path d="M-5.500 0.300L-1.500 4.500L6 -4.200" fill="none" stroke="#fff" strokeWidth="3.600" /></g>}
    </g>
  );
};
const RainBack: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * RAIN_PACE;
  const kitchen = kitchenOf(zone, W, H);
  const { isShort, left, right, foot, ground, words } = kitchen;
  const shop = shopPlaces(kitchen);
  const clock = shopClock(shop);
  const goods = t > 8 ? clock.goodsAt(t, left - 24, right + 24) : [];
  const flying = clock.farTagsAt(t);
  const spiked = clock.landSpike.map((land, n) => ({ n, age: t - land })).filter(({ age }) => age >= -9);
  const pop = (from: number) => EASE.outBack(ramp(t, from, from + 15));
  const strips = isShort ? [[left + 9, Math.max(left + 12, words.left - 12)], [Math.min(right - 12, words.right + 12), right - 9]] as const : [[left + 20, -30], [230, right - 20]] as const;
  const sky = isShort ? -40 : -100; // where the small tags behind come from
  const under = goods.find(({ x }) => Math.abs(x - shop.scanner) < 9);
  const light = under ? hump(under.x - shop.scanner + 9, 18) : 0;
  const ready = Math.max(light, 0.8 * hump((t - clock.scanAt(0) + 3200) % 32, 32));
  const head = shop.belt - (isShort ? 100 : 104);
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}till`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#FF8763" /><stop offset="1" stopColor="#E2532F" /></linearGradient><clipPath id={`${id}counter`}><path d={`M${left - SPARE} -400H${right + SPARE}V${n1(ground)}H${left - SPARE}Z`} /></clipPath></defs>
      <g transform={kitchen.place}>
        {/* these fall behind the counter and are gone */}
        <g clipPath={`url(#${id}counter)`}>
          {t > 10 && farRainAt(t, sky, ground, strips, isLite ? 4 : 8).map((tag) => <g key={tag.key} opacity={(tag.seen * ease(sky + (t - 10) * 9 - tag.y, 0, 90)).toFixed(3)}><PriceTag tag={tag} scale={0.55} isFar /></g>)}
          {flying.filter(({ kind }) => kind === "lost").map((tag) => <PriceTag key={tag.key} tag={tag} />)}
        </g>
        <Table kitchen={kitchen} t={t} top="#F7E3D2" light="#FFFDF6" grain="#E0BFA3" edge="#C2471F" front="#F0623E">
          <path d={range(15).map((i) => `M${n1(left - 10 + i * 27)} ${ground + 11}h13.500V${foot + SPARE}h-13.500Z`).join("")} fill="#FFFDF6" stroke={INK} strokeWidth="1.500" />
        </Table>
        <Conveyor kitchen={kitchen} t={t} belt={shop.belt} />
        {/* scanner: back post, light over the belt, the things, front post */}
        <g transform={`translate(${n1(shop.scanner)} ${n1(shop.belt)}) scale(${pop(6).toFixed(3)})`} stroke={INK} strokeWidth="2.300"><path d={`M19 0V${n1(head - shop.belt + 12)}`} strokeWidth="8" /><path d={`M19 0V${n1(head - shop.belt + 12)}`} stroke="#8593B4" strokeWidth="3.600" /></g>
        {light > 0 && <path d={`M${n1(shop.scanner - 5)} ${n1(head + 17)}L${n1(shop.scanner - 25)} ${n1(shop.belt - 4)}H${n1(shop.scanner + 25)}L${n1(shop.scanner + 5)} ${n1(head + 17)}Z`} fill="#FF6A5C" opacity={(0.4 * light).toFixed(2)} />}
        {goods.map(({ n, x, age }) => (
          <g key={n} transform={`translate(${n1(x)} ${n1(shop.belt - 4)}) scale(1.18)`} stroke={INK} strokeWidth="2" opacity={ease(t, 10, 26).toFixed(3)}>
            {GOODS[signOf(n)]}
            {age >= 0 && <PriceTag tag={{ key: "on", kind: "thing", n, x: -7, y: -33, turn: hangAt(age) + 5, wide: 1, trail: 0.4 }} scale={0.82} />}
          </g>
        ))}
        <g transform={`translate(${n1(shop.scanner)} ${n1(shop.belt)}) scale(${pop(6).toFixed(3)})`} stroke={INK} strokeWidth="2.300">
          <g transform={`translate(0 ${n1(head - shop.belt)})`}><path d="M-30 -6H26Q32 -6 32 0V10Q32 16 26 16H-30Q-36 16 -36 10V0Q-36 -6 -30 -6Z" fill="#7A4FC0" /><path d="M20 -6H26Q32 -6 32 0V10Q32 16 26 16H20Z" fill="#502C8C" stroke="none" /><path d="M-29 -1H8" stroke="#C6A9F2" strokeWidth="2.600" /><path d="M-12 14h24v5h-24Z" fill={interpolateColors(light, [0, 0.6], ["#5E1F10", "#FF6A5C"])} strokeWidth="1.700" /><circle cx="-24" cy="8" r="3.400" fill={interpolateColors(ready, [0, 0.7], ["#D9CDEB", "#4BD07E"])} strokeWidth="1.400" /></g>
        </g>
        {/* spike with the tags nobody needs today */}
        <g transform={`translate(${n1(shop.spike.x)} ${n1(shop.spike.y)}) scale(${pop(14).toFixed(3)})`} stroke={INK} strokeWidth="2.200">
          <Shadow x={2} rx={20} /><path d="M0 -88V-6" strokeWidth="4.600" /><path d="M0 -86V-6" stroke="#DCE4F1" strokeWidth="1.700" /><path d="M-16 0Q-15 -9 0 -9T16 0Z" fill="#33415F" /><path d="M-9 -5Q-5 -7 2 -7" fill="none" stroke="#8593B4" strokeWidth="1.800" />
          {spiked.map(({ n, age }) => { const tone = TAG_TONES[(n + 2) % TAG_TONES.length]; const lean = pick(n, "spk") * 24 - 12; return <g key={n} opacity={ease(age, -9, -1).toFixed(3)} transform={`translate(0 ${n1(-13 - n * 6 + Math.min(0, age) * FASTEST)}) rotate(${n1(lean + settle(age, 7, 30))})`}><path d="M-13 -2L-6 -5.500H14L16 1L-9 4.500Z" fill={tone.paper} strokeWidth="1.700" /><path d="M-5 0L9 -2" stroke={tone.ink} strokeWidth="1.700" /></g>; })}
          {spiked.length > 0 && <><path d={`M0 -88V${n1(-18 - (spiked.length - 1) * 6 + 6 * (1 - ease(spiked[spiked.length - 1].age, -9, 0)))}`} strokeWidth="4.600" /><path d={`M0 -86V${n1(-18 - (spiked.length - 1) * 6 + 6 * (1 - ease(spiked[spiked.length - 1].age, -9, 0)))}`} stroke="#DCE4F1" strokeWidth="1.700" /></>}
        </g>
        <g transform={`translate(${n1(shop.till.x)} ${n1(shop.till.y + 4)}) scale(${(shop.till.size * pop(10)).toFixed(4)})`}><Shadow x={4} y={1} rx={70} ry={5} /><Till id={id} t={t} clock={clock} /></g>
        {flying.filter(({ kind }) => kind !== "lost").map((tag) => <PriceTag key={tag.key} tag={tag} />)}
      </g>
    </Full>
  );
};
const RainFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = cleanId(useId());
  const { t: now, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const t = now * RAIN_PACE;
  const { y, turn } = knockAt(t);
  return (
    <>
      <MoveObject id={id} size={size} y={y} turn={turn} />
      <OnObject size={size} opacity={seen}>
        {nearTagsAt(t).map((tag) => <PriceTag key={tag.key} tag={tag} />)}
        <path d={nearHitsAt(t).map(({ x, y: hy, age, side }) => range(3).map((i) => { const a = ((side ? -25 : -155) + (i - 1) * 42) * (Math.PI / 180); const from = 9 + age * 1.5; const long = 9 * hump(Math.sqrt(age / 8), 1); return `M${n1(x + Math.cos(a) * from)} ${n1(hy + Math.sin(a) * from)}l${n1(Math.cos(a) * long)} ${n1(Math.sin(a) * long)}`; }).join("")).join("")} stroke={INK} strokeWidth="2.600" />
      </OnObject>
    </>
  );
};

/** Effects of pack 19: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack19 = {
  scene: { coinFountain: FountainBack, banknoteWhirl: WhirlBack, savingsJar: JarBack, coinTowerRise: TowerBack, priceTagRain: RainBack },
  object: { coinFountain: [FountainFront, 6], banknoteWhirl: [WhirlFront, 6], savingsJar: [JarFront, 6], coinTowerRise: [TowerFront, 6], priceTagRain: [RainFront, 6] },
} satisfies Pack;
