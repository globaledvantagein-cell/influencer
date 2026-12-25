import React, { useId } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { SceneZone } from "../textZone";
import { EASE, swell } from "../motion";
import type { Pack } from "./pack";
import { type Bead, fillBody, type Grid, gridOver, mirrored, outlineOf, slopesOf } from "./pack07Field";
import { BANDS, fallTime, filmOn, FLAT, type Hit, type Puddle, rainOn, RING_LASTS, RING_SPEED, ringsAt, shoreOf, type Stone, streetOf } from "./pack07Film";
import { type Cell, coilAt, combOf, danceAt, FILL, landsAt, placesOf, puddleAt, type Strand, strandAt } from "./pack07Honey";
import { BULB_ON, endOf, flakesAt, glassAt, type Lamp, topOf, waxAt } from "./pack07Lamp";
import { bathOf, combAt, COMBING, FALLS, landingOf, LANDS, paintAt, PALETTE, type Point, stylusAt } from "./pack07Marble";
import { SLOW_GRAVITY, soft } from "./softMotion";
import { arrivalOf, DROPS, hangingAt, pearlsAt, POOL_FLAT, poolAt, type Stage, stageAt } from "./pack07Metal";

/**
 * Thick liquids. The laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const fine = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry: number) => `M${fine(x - rx)} ${fine(y)}a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(rx * 2)} 0a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(-rx * 2)} 0Z`;

/**
 * Where the page and the words end, in units of the object's board. A scene centres object and words in a box of the page; on a
 * Short a smaller object means a longer text (two lines at 600 px, four at 360 px).
 */
const roomOf = (size: number, W: number, H: number, zone?: SceneZone) => {
  if (zone) { // the scene has measured it
    const [unit, top] = [zone.object.size / 200, zone.object.y];
    return { isShort: H > W, unit, half: W / 2 / unit, foot: (H - top) / unit, wordsEnd: (zone.text.bottom - top) / unit };
  }
  const isShort = H > W;
  const unit = (size * (isShort ? 1 : 1.48)) / 200;
  const tall = size * 1.04 + 36 + mix(572, 286, ramp(size, 360, 600));
  const top = isShort ? 830 - tall / 2 : 195;
  const wordsEnd = isShort ? Math.min(1368, 890 + tall / 2) : 915;
  return { isShort, unit, half: W / 2 / unit, foot: (H - top) / unit, wordsEnd: (wordsEnd - top) / unit };
};

/* ------------------------------------------------------------------ LiquidMetal */
const FLOOR = 185; // where most objects stand on their board
/** What a mirror sees on this page, from the ground (low) over the dark horizon to the bright sky. */
const SEEN: readonly (readonly [level: number, color: string])[] = [[-0.62, "#A9A6C6"], [-0.36, "#DCD6EA"], [-0.2, "#8A9BB8"], [-0.12, "#1B2A45"], [0.06, "#4C6A96"], [0.17, "#9DBADF"], [0.32, "#DCEAFA"], [0.5, "#FFFFFF"], [0.86, "#BFD3EC"]];
const DARKEST = "#6E7C9B";
/** A shining body: its outline and the bands of the world it mirrors. `flat` = how much the board is squashed (a pool seen from the side). */
const Chrome: React.FC<{ grid: Grid; t: number; round: number; line: number; flat?: number; isLite: boolean }> = ({ grid, t, round, line, flat = 1, isLite }) => {
  const { sx, sy } = slopesOf(grid, round);
  const levels = isLite ? SEEN.filter((_, i) => i % 2 === 1) : SEEN;
  // a surface that leans by n throws the look back by 2 n nz; the light stands above left; the flat middle shows a wavy horizon
  const bands = mirrored(grid, levels.map(([level]) => level), (n, x, y) => {
    const nz = Math.sqrt(Math.max(0, 1 - sx[n] * sx[n] - sy[n] * sy[n]));
    const wave = 0.13 * Math.sin(x / 15 + t / 13 + Math.sin(y / 11 - t / 21) * 1.3) + 0.08 * Math.sin(y / 7 - x / 26 + t / 17);
    return -2 * nz * (sy[n] * 0.92 + sx[n] * 0.42) + wave + 0.06;
  });
  const outline = outlineOf(grid);
  return (
    <g transform={flat === 1 ? undefined : `scale(1 ${flat})`}>
      <path d={outline} fill={DARKEST} />
      {bands.map((d, i) => d && <path key={levels[i][0]} d={d} fill={levels[i][1]} fillRule="evenodd" />)}
      <path d={outline} fill="none" stroke={INK} strokeWidth={line} vectorEffect={flat === 1 ? undefined : "non-scaling-stroke"} />
    </g>
  );
};

/** Small shining balls as a few shared paths: sky above, dark horizon, ground below, a glint. */
const Pearls: React.FC<{ pearls: Bead[] }> = ({ pearls }) => {
  const cap = (k: number, isLow = false) => pearls.map(([x, y, r]) => { const w = r * Math.sqrt(1 - k * k); return `M${fine(x - w)} ${fine(y + r * k)}A${fine(r)} ${fine(r)} 0 0 ${isLow ? 0 : 1} ${fine(x + w)} ${fine(y + r * k)}Z`; }).join("");
  return (
    <g>
      <path d={pearls.map(([x, y, r]) => ellipse(x, y, r, r)).join("")} fill="#DCD6EA" stroke={INK} strokeWidth="2.2" />
      <path d={cap(0.12)} fill="#1B2A45" /><path d={cap(-0.12)} fill="#9DBADF" /><path d={cap(0.62, true)} fill="#A9A6C6" />
      <path d={pearls.map(([x, y, r]) => ellipse(x - r * 0.25, y - r * 0.48, r * 0.34, r * 0.24)).join("")} fill="#fff" />
    </g>
  );
};
/** The light of the lamp, caught by an edge: a star with four long points that opens and closes. */
const Glint: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => r < 0.4 ? null : (
  <path d={`M${fine(x)} ${fine(y - r)}Q${fine(x + r * 0.1)} ${fine(y - r * 0.1)} ${fine(x + r)} ${fine(y)}Q${fine(x + r * 0.1)} ${fine(y + r * 0.1)} ${fine(x)} ${fine(y + r)}Q${fine(x - r * 0.1)} ${fine(y + r * 0.1)} ${fine(x - r)} ${fine(y)}Q${fine(x - r * 0.1)} ${fine(y - r * 0.1)} ${fine(x)} ${fine(y - r)}Z`} fill="#fff" stroke={INK} strokeWidth="1.6" />
);

/** The object lands in liquid metal. Drops leave the pool, fall past the words, run together and stand up as €, tick, arrow and heart. */
export const LiquidMetal: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, half, foot, wordsEnd } = roomOf(size, W, H, fx.zone);
  const edge = half - 17;
  const stages: Stage[] = isShort
    ? [{ x: 100, floor: foot - 26, high: Math.min(130, foot - wordsEnd - 66), edge, from: FLOOR + 24, sides: [-1, 1], isFalling: true }]
    : [-1, 1].map((side) => ({ x: 100 + side * 300, floor: FLOOR + 8, high: 112, edge: 170, from: FLOOR, sides: [-side], isFalling: false }));
  const pool = fillBody(gridOver(100 - half - 4, (FLOOR - 30) / POOL_FLAT, 100 + half + 4, (FLOOR + 30) / POOL_FLAT, isLite ? 4.6 : 3.4), poolAt(t, FLOOR, isShort ? edge : 124), 3.4);
  const { grown, back } = hangingAt(t);
  // a drop hangs from the rim on a neck that gets longer and thinner
  const long = grown > 0 ? 4 + 20 * grown ** 3 : 24 * back;
  const hanging = !isShort || long <= 0 ? [] : [-1, 1].map((way) => range(7).map((i) => [100 + way * edge, FLOOR + 2 + (long * i) / 6, i < 6 ? mix(6, 6 - 3.6 * (grown > 0 ? grown : back) ** 2, i / 5) * (grown > 0 ? Math.min(1, grown * 4) : back) : DROPS.size * Math.cbrt(grown)] as const));
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs><radialGradient id={`${id}s`}><stop offset="0" stopColor="#5C6A92" stopOpacity="0.5" /><stop offset="1" stopColor="#5C6A92" stopOpacity="0" /></radialGradient></defs>
        {hanging.length > 0 && <Chrome grid={fillBody(gridOver(100 - half - 4, FLOOR - 10, 100 + half + 4, FLOOR + 40, 2), hanging, 1.6)} t={t} round={9} line={2.4} isLite={isLite} />}
        <g transform="translate(0 5)"><path d={outlineOf(pool)} transform={`scale(1 ${POOL_FLAT})`} fill="#3A4A6B" stroke={INK} strokeWidth="4.6" vectorEffect="non-scaling-stroke" /></g>
        <Chrome grid={pool} t={t} round={34} line={2.6} flat={POOL_FLAT} isLite={isLite} />
        {stages.map((stage) => {
          const wide = isShort ? edge + 16 : 118;
          const beads = stageAt(stage, t);
          const pearls = pearlsAt(stage, t);
          if (!beads.length && !pearls.length) return null;
          const age = (t - DROPS.first - arrivalOf(stage).all) % DROPS.every;
          const grid = fillBody(gridOver(stage.x - wide, isShort ? FLOOR + 14 : stage.floor - stage.high - 84, stage.x + wide, stage.floor + 8, isLite ? 3.4 : 2.4), beads, 2.6);
          return (
            <g key={stage.x}>
              <ellipse cx={stage.x + 8} cy={stage.floor + 2} rx={96 * ramp(t, DROPS.first + arrivalOf(stage).all, DROPS.first + arrivalOf(stage).all + 34)} ry="11" fill={`url(#${id}s)`} />
              <Chrome grid={grid} t={t} round={15} line={2.6} isLite={isLite} />
              {pearls.length > 0 && <Pearls pearls={pearls} />}
              <Glint x={stage.x + stage.high * 0.36} y={stage.floor - stage.high - 14} r={11 * swell(ramp(age, 66, 104))} />
            </g>
          );
        })}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ LavaLamp */
/** The wax: lit from below by the bulb, dark on its back. [least lean towards the bulb, colour, strength] */
const WAX: readonly (readonly [level: number, color: string, alpha: number])[] = [[-0.55, "#FF5A3C", 0.55], [0.18, "#FF8A2B", 0.75], [0.48, "#FFC23D", 0.9], [0.8, "#FFE58A", 0.95]];
const METAL = { dark: "#26324E", mid: "#5A6A8C", light: "#A9B8D3", pale: "#E6EDF8" };
/** Above 0 between two values, below 0 outside: keeps a glint in a strip along the rim. */
const between = (v: number, low: number, high: number) => Math.min(v - low, high - v);
/** A turned part of the lamp (cap, foot): rings of different width one above the other, light left, dark right. */
const Turned: React.FC<{ x: number; rows: readonly (readonly [y: number, half: number])[]; line: number }> = ({ x, rows, line }) => {
  const side = (from: number, to: number) => `M${rows.map(([y, half]) => `${fine(x + half * from)} ${fine(y)}`).join("L")}L${[...rows].reverse().map(([y, half]) => `${fine(x + half * to)} ${fine(y)}`).join("L")}Z`;
  return (
    <g>
      <path d={side(-1, 1)} fill={METAL.mid} stroke={INK} strokeWidth={line} />
      <path d={side(-0.94, -0.5)} fill={METAL.light} /><path d={side(-0.8, -0.62)} fill="#fff" /><path d={side(-0.42, -0.34)} fill={METAL.light} />
      <path d={side(0.42, 0.96)} fill={METAL.dark} /><path d={side(0.76, 0.86)} fill={METAL.light} opacity="0.7" />
      <path d={side(-1, 1)} fill="none" stroke={INK} strokeWidth={line} />
    </g>
  );
};
const OneLamp: React.FC<{ id: string; lamp: Lamp; t: number; foot: number; line: number; isLite: boolean; cushion?: Bead[]; comesFrom?: number }> = ({ id, lamp, t, foot, line, isLite, cushion, comesFrom = 0 }) => {
  const [top, end] = [topOf(lamp), endOf(lamp)];
  const { x } = lamp;
  const wide = Math.max(...lamp.half.map(([, half]) => half));
  const k = glassAt(lamp, end) / 100; // size of cap and foot
  const heights = range(81).map((i) => mix(top, end, i / 80));
  const rim = (way: number, inset: number, from = 0, to = 80) => heights.slice(from, to + 1).map((y) => `${fine(x + way * (glassAt(lamp, y) - inset))} ${fine(y)}`);
  const inside = `M${rim(-1, 0).join("L")}L${rim(1, 0).reverse().join("L")}Z`;
  const strip = (way: number, a: number, b: number, from: number, to: number) => `M${rim(way, a, from, to).join("L")}L${rim(way, b, from, to).reverse().join("L")}Z`;
  const built = EASE.out(ramp(t, 0, 46)); // no overshoot: the brand line stands close above the cap
  const lit = soft(t, BULB_ON, BULB_ON + 40);
  const tipped = soft(t, BULB_ON - 8, BULB_ON + 8);
  const grid = fillBody(gridOver(x - wide - 4, top - 4, x + wide + 4, end + 12, isLite ? 3.8 : wide > 90 ? 3.2 : 1.7), [...waxAt(lamp, t), ...(cushion ? [cushion] : [])], lamp.size * 0.14);
  const { sx, sy } = slopesOf(grid, lamp.size * 0.95);
  const levels = isLite ? WAX.slice(0, 2) : WAX;
  const bands = mirrored(grid, levels.map(([level]) => level), (n) => sy[n] * 0.95 + sx[n] * 0.12);
  const [shine] = isLite ? [""] : mirrored(grid, [0.52], (n, px, py) => Math.min(-(sy[n] * 0.78 + sx[n] * 0.62) + 0.06 * Math.sin(px / 5 + py / 7), 0.52 + between(grid.v[n], lamp.size * 0.16, lamp.size * 0.38) * 0.3));
  const wax = outlineOf(grid);
  const neck = end + (foot - end) * 0.42;
  // the foot is turned in one curve: wide under the glass, a narrow waist with a ring, wide on the ground
  const curve = (from: number, to: number, a: number, b: number) => range(13).map((i) => [mix(from, to, i / 12), mix(a, b, a > b ? Math.sin((i / 24) * Math.PI) : 1 - Math.cos((i / 24) * Math.PI))] as const);
  const footRows = [[end - 2, 104 * k] as const, [end + 3 * k, 110 * k] as const, ...curve(end + 10 * k, neck, 109 * k, 62 * k), [neck + 2 * k, 69 * k] as const, [neck + 8 * k, 69 * k] as const, ...curve(neck + 10 * k, foot - 8 * k, 62 * k, 110 * k), [foot - 6 * k, 117 * k] as const, [foot, 117 * k] as const];
  const slots = range(7).map((i) => { const a = (i - 3) * 0.29; const [px, w] = [x + Math.sin(a) * 88 * k, 9 * k * Math.cos(a)]; const y = end + (neck - end) * 0.42; return `M${fine(px - w / 2)} ${fine(y - 4 * k)}h${fine(w)}v${fine(9 * k)}h${fine(-w)}Z`; }).join("");
  const capHalf = glassAt(lamp, top);
  const capRows = [...range(13).map((i) => { const a = 0.24 + (i / 12) * 1.33; return [top - 4 * k - capHalf * 0.2 * Math.cos(a), capHalf * 0.98 * Math.sin(a)] as const; }), [top - 3 * k, capHalf * 1.05] as const, [top + 3 * k, capHalf * 1.05] as const];
  return (
    <g>
      <defs>
        <clipPath id={`${id}g`}><path d={inside} /></clipPath>
        <linearGradient id={`${id}w`} gradientUnits="userSpaceOnUse" x1="0" y1={fine(top)} x2="0" y2={fine(end)}><stop offset="0" stopColor="#D9CBFF" /><stop offset="0.3" stopColor="#E7E0FF" /><stop offset="0.55" stopColor="#F1ECFF" /><stop offset="0.78" stopColor="#FFE6CF" /><stop offset="1" stopColor="#FFC070" /></linearGradient>
        <linearGradient id={`${id}x`} gradientUnits="userSpaceOnUse" x1="0" y1={fine(top)} x2="0" y2={fine(end)}><stop offset="0" stopColor="#A81F5C" /><stop offset="0.45" stopColor="#CF2A4E" /><stop offset="0.8" stopColor="#E6402F" /><stop offset="1" stopColor="#F26A1B" /></linearGradient>
        <radialGradient id={`${id}l`}><stop offset="0" stopColor="#FFB13D" stopOpacity="0.75" /><stop offset="1" stopColor="#FFB13D" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx={x + 6 * k} cy={foot + 1} rx={150 * k * built} ry={11 * k} fill="#5C5A8A" opacity="0.28" />
      <ellipse cx={x} cy={foot} rx={190 * k} ry={20 * k} fill={`url(#${id}l)`} opacity={lit} />
      <g transform={comesFrom ? `translate(${fine((1 - built) * comesFrom)} 0)` : `translate(0 ${fine((1 - built) * (foot - top) * 1.05)})`}>
        <path d={inside} fill={`url(#${id}w)`} opacity="0.95" />
        <g clipPath={`url(#${id}g)`}>
          <ellipse cx={x} cy={end} rx={wide * 0.9} ry={(end - top) * 0.3} fill={`url(#${id}l)`} opacity={lit * 0.85} />
          {!isLite && <path d={flakesAt(lamp, t, 34).map(({ x: px, y, r }) => ellipse(px, y, r, r * 0.7)).join("")} fill="#fff" stroke="#B79BE8" strokeWidth="0.5" />}
          <path d={wax} fill={`url(#${id}x)`} />
          {bands.map((d, i) => <path key={levels[i][0]} d={d} fill={levels[i][1]} opacity={levels[i][2] * mix(0.35, 1, lit)} fillRule="evenodd" />)}
          <path d={shine} fill="#fff" opacity="0.92" />
          <path d={wax} fill="none" stroke={INK} strokeWidth={line * 0.8} />
          {/* thick glass: a dark and a bright inner edge, the window of the room on the left, a thin light on the right */}
          <path d={strip(1, 0, 5 * Math.sqrt(k), 0, 80)} fill="#8E7CC8" opacity="0.4" /><path d={strip(-1, 0, 2.4 * Math.sqrt(k), 0, 80)} fill="#fff" opacity="0.7" />
          <path d={strip(-1, 9 * k ** 0.6, 15 * k ** 0.6, 6, 28)} fill="#fff" opacity="0.85" /><path d={strip(-1, 9 * k ** 0.6, 15 * k ** 0.6, 30, 34)} fill="#fff" opacity="0.85" />
          <path d={strip(1, 8 * k ** 0.6, 10.5 * k ** 0.6, 52, 74)} fill="#fff" opacity="0.75" />
          {/* the water ends below the cap; a thin lens of air stands over it */}
          <path d={ellipse(x, top + 7 * k + Math.sin(t / 17) * 0.5, capHalf * 0.99, 3.4 * k)} fill="#F8F5FF" stroke="#7A68B8" strokeWidth={line * 0.4} />
        </g>
        <path d={inside} fill="none" stroke={INK} strokeWidth={line} />
        <Turned x={x} rows={footRows} line={line} />
        {/* slots over the bulb: light comes out of them, and falls on the edge above */}
        <path d={slots} fill={METAL.dark} stroke={INK} strokeWidth={line * 0.6} /><path d={slots} fill="#FFD76A" stroke={INK} strokeWidth={line * 0.6} opacity={lit} />
        <path d={`M${fine(x - 100 * k)} ${fine(end + 1.5 * k)}Q${fine(x)} ${fine(end + 5 * k)} ${fine(x + 100 * k)} ${fine(end + 1.5 * k)}`} fill="none" stroke="#FFD76A" strokeWidth={2.6 * k} opacity={lit * 0.9} />
        {/* the switch on the lower ring: it tips over and a small red light comes on */}
        <g transform={`translate(${fine(x)} ${fine(foot - 14 * k)}) scale(${k})`} stroke={INK} strokeWidth={(line * 0.6) / k}>
          <rect x="-11" y="-6" width="22" height="11" rx="4" fill={METAL.pale} />
          <path d="M-8 -4.5H0V3.5H-8Z" transform={`translate(${fine(8 * tipped)} 0)`} fill={METAL.dark} /><path d="M-8 -4.5H0V3.5H-8Z" transform={`translate(${fine(8 * tipped)} 0)`} fill="#F0442E" opacity={tipped} />
        </g>
        <Turned x={x} rows={capRows} line={line} />
      </g>
    </g>
  );
};

/** The object stands in a big lava lamp: the bulb goes on, wax warms up, rises past the words, cools down at the top and sinks again. */
export const LavaLamp: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const unit = 3 * u;
  const [wide, high] = [W / unit, H / unit];
  const isShort = H > W;
  const words = { half: (zone?.text.half ?? 460 * u) / unit + 2, top: (zone?.text.top ?? H * 0.52) / unit, bottom: (zone?.text.bottom ?? H * 0.71) / unit };
  const object = { y: (zone?.object.y ?? H * 0.186) / unit, size: (zone?.object.size ?? 600 * u) / unit };
  const paint = (children: React.ReactNode) => <Full opacity={seen}><g transform={`scale(${unit})`}>{children}</g></Full>;
  if (isShort) {
    const belly = Math.min(wide / 2 - 4, Math.max(150, words.half + 23));
    const top = Math.min(object.y + 1, 122);
    const lamp: Lamp = { x: wide / 2, half: [[top, 72], [mix(top, words.top, 0.32), 112], [words.top - 26, belly - 4], [(words.top + words.bottom) / 2, belly], [words.bottom + 26, belly - 6], [high - 92, 96]], words, size: 21, count: 13, seed: 3 };
    const floor = object.y + object.size * 0.94;
    const cushion = range(9).map((i): Bead => { const k = (i - 4) / 4; const grown = EASE.out(ramp(t, 28, 54)); return [wide / 2 + k * object.size * 0.42 * grown, floor + 5 + Math.sin(t / 18 + i * 1.1) * 1.1, (9 + 1.6 * Math.sin(t / 19 + i * 1.9)) * grown * (1 - 0.3 * k * k)]; });
    return paint(<OneLamp id={id} lamp={lamp} t={t} foot={high - 12} line={2.2} isLite={isLite} cushion={cushion} />);
  }
  // on a wide picture two slim lamps stand beside the words, or above them if the words need the whole width
  const free = wide / 2 - words.half - 20;
  const isBeside = free > 52;
  const half = Math.min(44, isBeside ? free / 2 : 42);
  const foot = isBeside ? high - 14 : words.top - 8;
  return paint([-1, 1].map((way) => {
    const top = 62;
    const end = mix(top, foot, 0.8);
    const lamp: Lamp = { x: wide / 2 + way * (wide / 2 - half - 15), half: [[top, half * 0.52], [mix(top, end, 0.35), half * 0.74], [mix(top, end, 0.78), half], [end, half * 0.9]], words: null, size: half * 0.32, count: 8, seed: way + 9 };
    return <OneLamp key={way} id={`${id}${way + 1}`} lamp={lamp} t={Math.max(0, t - (way > 0 ? 8 : 0))} foot={foot} line={1.5} isLite={isLite} comesFrom={way * (half * 2 + 30)} />;
  }));
};

/* ------------------------------------------------------------------ PaintMarble */
/** Edges of the paint that face the light or turn away from it, a little inside the rim: together they make it look thick and wet. */
const reliefOf = (rims: readonly { points: readonly Point[] }[], inset: number) => {
  const marks = { light: "", shade: "" };
  for (const { points } of rims) {
    const count = points.length;
    let before = 0;
    for (let i = 0; i <= count; i++) {
      const [p, q] = [points[(i + count - 1) % count], points[(i + 1) % count]];
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const long = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [dy / long, -dx / long]; // out of the drop
      const faces = -(nx * 0.6 + ny * 0.8);
      const side = faces > 0.45 ? 1 : faces < -0.62 ? -1 : 0;
      if (side) {
        const [x, y] = points[i % count];
        const at = `${fine(x - nx * inset)} ${fine(y - ny * inset)}`;
        if (side > 0) marks.light += (side === before ? "L" : "M") + at;
        else marks.shade += (side === before ? "L" : "M") + at;
      }
      before = side;
    }
  }
  return marks;
};
const WOOD = { mid: "#C98B4E", light: "#EDBE86", dark: "#8A5527" };

/** Paint drops round the object spread to rings, a stylus draws them to a flower, a comb feathers the lower page; the words stay clear. */
export const PaintMarble: React.FC<SceneFx> = ({ zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useFx(fx);
  if (!isOn) return null;
  const unit = 3 * u;
  const [wide, high] = [W / unit, H / unit];
  const words = { half: (zone?.text.half ?? 460 * u) / unit, top: (zone?.text.top ?? H * 0.52) / unit, bottom: (zone?.text.bottom ?? H * 0.71) / unit };
  const size = (zone?.object.size ?? 600 * u) / unit;
  const bath = bathOf(wide, high, { x: (zone?.object.x ?? W / 2 - 300 * u) / unit, y: (zone?.object.y ?? H * 0.186) / unit, size }, words);
  const rims = paintAt(bath, t);
  const { light, shade } = isLite ? { light: "", shade: "" } : reliefOf(rims, 1.5);
  const falling = bath.drops.filter(({ born }) => t < born + LANDS && t >= born - FALLS);
  const pen = stylusAt(bath, t);
  const stylus = pen && { ...pen, y: Math.min(pen.y, words.top - 5) }; // it turns round before the words
  const { flower } = bath;
  return (
    <Full opacity={seen}>
      <defs><radialGradient id={`${id}s`}><stop offset="0.3" stopColor="#17305E" stopOpacity="0.55" /><stop offset="1" stopColor="#17305E" stopOpacity="0" /></radialGradient></defs>
      <g transform={`scale(${unit})`}>
        {rims.map(({ color, points }, i) => <path key={i} d={`M${points.map(([x, y]) => `${fine(x)} ${fine(y)}`).join("L")}Z`} fill={PALETTE[color]} stroke={INK} strokeWidth="1" />)}
        <path d={shade} fill="none" stroke={INK} strokeWidth="1.8" opacity="0.24" />
        <path d={light} fill="none" stroke="#fff" strokeWidth="1.3" opacity="0.78" />
        {/* the object's shadow on the wet paint */}
        <ellipse cx={flower.x + 5} cy={flower.y + size * 0.44} rx={size * 0.4} ry={size * 0.07} fill={`url(#${id}s)`} opacity={ramp(t, 14, 34)} />
        {/* a drop on its way down, seen from above: it gets smaller, and its shadow comes to meet it */}
        {falling.map((drop) => {
          const k = Math.max(0, drop.born - t) / FALLS;
          const [x, y] = landingOf(bath, drop);
          const r = (3 + drop.r * 0.16) * (1 + k * 0.9);
          return (
            <g key={`${drop.x}${drop.born}`} opacity={soft(t, drop.born - FALLS, drop.born - FALLS + 9) * (1 - ramp(t, drop.born, drop.born + LANDS))}>
              <ellipse cx={x + 16 * k * k} cy={y + 24 * k * k} rx={r} ry={r} fill={INK} opacity={0.32 * (1 - k * 0.7)} />
              <circle cx={x} cy={y} r={r} fill={PALETTE[drop.color]} stroke={INK} strokeWidth="1.3" />
              <path d={ellipse(x - r * 0.32, y - r * 0.36, r * 0.26, r * 0.2)} fill="#fff" />
            </g>
          );
        })}
        {stylus && (
          <g opacity={1 - stylus.lift}>
            <path d={`M${fine(stylus.x + 3 + 9 * stylus.lift)} ${fine(stylus.y + 3 + 12 * stylus.lift)}l${fine(mix(40, 30, stylus.above))} ${fine(mix(-20, 34, stylus.above))}`} stroke={INK} strokeWidth="5" opacity="0.2" />
            <g transform={`translate(${fine(stylus.x + stylus.lift * 8)} ${fine(stylus.y - stylus.lift * 22)}) rotate(${fine(mix(-38, 34, stylus.above))})`} stroke={INK} strokeWidth="1.3">
              <path d="M0 0L13 -1.5V1.5Z" fill="#E6EDF8" /><path d="M13 -2.6H18V2.6H13Z" fill="#A9B8D3" /><path d="M18 -3.2H54Q58 -3.2 58 0T54 3.2H18Z" fill={WOOD.mid} /><path d="M20 -1.5H54" stroke={WOOD.light} strokeWidth="1.5" />
            </g>
          </g>
        )}
        {bath.combs.map((comb, n) => {
          const { x, isThere, lift } = combAt(comb, t);
          if (!isThere) return null;
          const teeth = range(Math.floor((comb.high * 2) / COMBING.tooth) + 1).map((i) => comb.y - comb.high + i * COMBING.tooth).filter((y) => y < high + 4);
          const [top, end] = [teeth[0] - 9, teeth[teeth.length - 1] + 9];
          return (
            <g key={n} opacity={1 - lift} transform={`translate(${fine(lift * 6)} ${fine(-lift * 9)})`}>
              <rect x={x - 3 + lift * 6} y={top + 5 + lift * 8} width="13" height={end - top} rx="5" fill={INK} opacity="0.22" />
              <path d={teeth.map((y) => `M${fine(x - 11)} ${fine(y)}H${fine(x + 11)}`).join("")} stroke={INK} strokeWidth="3.4" /><path d={teeth.map((y) => `M${fine(x - 10.5)} ${fine(y - 0.3)}H${fine(x + 10.5)}`).join("")} stroke="#E6EDF8" strokeWidth="1.3" />
              <rect x={x - 6} y={top} width="12" height={end - top} rx="5" fill={WOOD.mid} stroke={INK} strokeWidth="1.8" />
              <path d={`M${fine(x - 3)} ${fine(top + 5)}V${fine(end - 5)}`} stroke={WOOD.light} strokeWidth="1.8" /><path d={`M${fine(x + 3.2)} ${fine(top + 8)}V${fine(end - 20)}M${fine(x + 0.6)} ${fine(top + 30)}V${fine(top + 62)}M${fine(x + 1)} ${fine(end - 48)}V${fine(end - 22)}`} stroke={WOOD.dark} strokeWidth="0.9" />
              <path d={teeth.map((y) => ellipse(x, y, 1.7, 1.7)).join("")} fill="#E6EDF8" stroke={INK} strokeWidth="0.8" />
            </g>
          );
        })}
      </g>
    </Full>
  );
};

/* ------------------------------------------------------------------ HoneyDrip */
const HONEY = { deep: "#B4560C", mid: "#EE9A1C", light: "#FFC845", glow: "#FFE38C" };
const BEESWAX = { dark: "#B87420", mid: "#EDB04A", light: "#FBD78A", lid: "#F6CF83", hole: "#7E3D0E", wall: "#A95F19" };
/** Corners of a cell; `cut` = only what lies below this height (honey that rises in it). */
const hex = (x: number, y: number, r: number, cut = -Infinity) => {
  const corners = range(6).map((i): [number, number] => [x + r * Math.cos((i / 3 + 1 / 6) * Math.PI), y + r * Math.sin((i / 3 + 1 / 6) * Math.PI)]);
  if (cut <= y - r) return corners;
  return corners.flatMap((p, i) => {
    const q = corners[(i + 1) % 6];
    const crossing: [number, number][] = (p[1] < cut) !== (q[1] < cut) ? [[mix(p[0], q[0], (cut - p[1]) / (q[1] - p[1])), cut]] : [];
    return p[1] >= cut ? [p, ...crossing] : crossing;
  });
};
/** A ring of corners as a path with soft corners. */
const softly = (corners: [number, number][], soft: number) => corners.length < 3 ? "" : `${corners.map((p, i) => {
  const [a, b] = [corners[(i + corners.length - 1) % corners.length], corners[(i + 1) % corners.length]];
  const near = ([x, y]: [number, number]) => { const long = Math.hypot(x - p[0], y - p[1]) || 1; const k = Math.min(0.5, soft / long); return `${fine(mix(p[0], x, k))} ${fine(mix(p[1], y, k))}`; };
  return `${i ? "L" : "M"}${near(a)}Q${fine(p[0])} ${fine(p[1])} ${near(b)}`;
}).join("")}Z`;

/** A piece of comb: wax grown cell by cell, honey that rises in one cell after the other and runs over, lids on the full ones. */
const Comb: React.FC<{ id: string; cells: Cell[]; t: number; line: number; isLite: boolean }> = ({ id, cells, t, line, isLite }) => {
  const now = cells.map((cell) => ({ ...cell, size: cell.r * EASE.outBack(ramp(t, cell.built, cell.built + 28)), full: soft(t, cell.fills - 6, cell.fills + FILL.lasts + 6), lid: cell.isCapped ? soft(t, cell.fills + FILL.lasts + 12, cell.fills + FILL.lasts + 52) : 0 })).filter(({ size }) => size > 1);
  if (!now.length) return null;
  const all = (draw: (cell: (typeof now)[number]) => string) => now.map(draw).join("");
  const outside = all(({ x, y, size }) => softly(hex(x, y, size * 1.04), 3));
  // honey stands level and swings a little while it rises
  const levelOf = ({ y, r, full, x }: (typeof now)[number]) => mix(y + r * 0.86, y - r * 0.86, full) + 0.9 * Math.sin(t / 12 + x) * (1 - full);
  const honey = (inset: number) => all((cell) => (cell.full > 0 && cell.lid < 1 ? softly(hex(cell.x, cell.y, cell.size * inset, levelOf(cell)), 2.4) : ""));
  const arcOn = (x: number, y: number, r: number, from: number, to: number) => { const at = (a: number) => `${fine(x + r * Math.cos((a * Math.PI) / 180))} ${fine(y + r * Math.sin((a * Math.PI) / 180))}`; return `M${at(from)}A${fine(r)} ${fine(r)} 0 0 1 ${at(to)}`; };
  // honey that runs over the edge of a full cell into the one below, as long as that one still fills
  const runs = now.flatMap(({ x, y, r, from, fills }) => {
    if (!Number.isFinite(fills)) return []; // a cell that stays empty
    const [grown, gone] = [EASE.inOut(ramp(t, fills - 13, fills + 6)), ramp(t, fills + FILL.lasts * 0.7, fills + FILL.lasts * 1.15)];
    if (!from || grown <= 0 || gone >= 1 || y - from[1] < 1) return [];
    const [dx, dy] = [x - from[0], y - from[1]];
    const isFirst = Math.hypot(dx, dy) < r * 1.2; // from the coil into the first cell
    const at = (u: number, side: number) => `${fine(from[0] + dx * u + side)} ${fine(from[1] + dy * u)}`;
    const [top, tip, wide] = [mix(isFirst ? 0 : 0.27, 0.8, gone), mix(0.3, 0.86, grown), r * 0.19 * soft(grown, 0, 0.35) * (1 - soft(gone, 0.3, 1))];
    if (tip - top < 0.02) return [];
    // it leaves the edge in a point, swells, and ends in a round drop
    return [{ body: `M${at(top, 0)}Q${at(mix(top, tip, 0.25), -wide * 1.5)} ${at(mix(top, tip, 0.5), -wide * 0.8)}Q${at(mix(top, tip, 0.75), -wide * 0.7)} ${at(tip - 0.05, -wide * 1.1)}Q${at(tip + 0.12, -wide)} ${at(tip + 0.12, 0)}Q${at(tip + 0.12, wide)} ${at(tip - 0.05, wide * 1.1)}Q${at(mix(top, tip, 0.75), wide * 0.7)} ${at(mix(top, tip, 0.5), wide * 0.8)}Q${at(mix(top, tip, 0.25), wide * 1.5)} ${at(top, 0)}Z`, shine: `M${at(mix(top, tip, 0.3), -wide * 0.4)}L${at(tip - 0.02, -wide * 0.5)}` }];
  });
  const lids = now.filter(({ lid }) => lid > 0);
  return (
    <g>
      <path d={outside} transform={`translate(${fine(line)} ${fine(line * 2.4)})`} fill={BEESWAX.dark} stroke={INK} strokeWidth={line * 2.5} />
      <path d={outside} fill="none" stroke={INK} strokeWidth={line * 2.5} />
      <path d={outside} transform={`translate(${fine(line)} ${fine(line * 2.4)})`} fill={BEESWAX.dark} />
      <path d={outside} fill={BEESWAX.mid} stroke={BEESWAX.mid} strokeWidth="1" />
      {/* the edges of the wax: bright where the light comes from, then the deep cell with its lit wall */}
      <path d={all(({ x, y, size }) => { const c = hex(x, y, size * 0.93); return `M${[c[2], c[3], c[4]].map(([a, b]) => `${fine(a)} ${fine(b)}`).join("L")}`; })} fill="none" stroke={BEESWAX.light} strokeWidth={line * 1.1} />
      <path d={all(({ x, y, size }) => softly(hex(x, y, size * 0.82), 4))} fill={BEESWAX.hole} stroke={INK} strokeWidth={line * 0.75} />
      <path d={all(({ x, y, size }) => { const [o, i] = [hex(x, y, size * 0.79), hex(x - size * 0.05, y - size * 0.07, size * 0.5)]; return `M${[o[5], o[0], o[1], o[2], i[2], i[1], i[0], i[5]].map(([a, b]) => `${fine(a)} ${fine(b)}`).join("L")}Z`; })} fill={BEESWAX.wall} />
      <path d={honey(0.8)} fill={`url(#${id}h)`} />
      {!isLite && <path d={honey(0.8)} fill="none" stroke={HONEY.deep} strokeWidth={line * 0.6} />}
      {/* the surface of the honey while it rises, the glint and the light that gathers on the far side when the cell is full */}
      <path d={all((cell) => { const level = levelOf(cell); const c = cell.full > 0.04 && cell.full < 1 ? hex(cell.x, cell.y, cell.size * 0.74, level).filter(([, y]) => Math.abs(y - level) < 0.01) : []; return c.length === 2 ? `M${fine(c[0][0])} ${fine(level + 0.6)}L${fine(c[1][0])} ${fine(level + 0.6)}` : ""; })} stroke={HONEY.glow} strokeWidth={line * 1.2} />
      {now.map(({ x, y, size, full, lid }, i) => {
        const seen = ramp(full, 0.86, 1) * (1 - ramp(lid, 0, 0.5));
        return seen > 0 && <g key={i} fill="none" opacity={seen}><path d={arcOn(x, y, size * 0.56, 10, 80)} stroke={HONEY.glow} strokeWidth={line * 1.9} opacity="0.85" /><path d={arcOn(x, y, size * 0.55, 190, 238) + arcOn(x, y, size * 0.55, 254, 262)} stroke="#fff" strokeWidth={line * 1.6} /></g>;
      })}
      {lids.length > 0 && (
        <g>
          <path d={lids.map(({ x, y, size, lid }) => softly(hex(x, y, size * 0.84 * lid), 5)).join("")} fill={BEESWAX.lid} stroke={INK} strokeWidth={line * 0.75} />
          {lids.filter(({ lid }) => lid > 0.6).map(({ x, y, size, lid }, n) => <g key={n} fill="none" opacity={ramp(lid, 0.6, 1)}><path d={arcOn(x, y, size * 0.6, 185, 262)} stroke="#FFF1CC" strokeWidth={line * 1.4} /><path d={`${arcOn(x, y, size * 0.6, 12, 80)}${range(5).map((i) => { const [a, r] = [i * 1.3 + pick(i + x, "lid-a"), size * mix(0.15, 0.44, pick(i + y, "lid-r"))]; return `M${fine(x + r * Math.cos(a))} ${fine(y + r * Math.sin(a))}l${fine(1.8 * Math.sin(a * 5))} ${fine(1.8 * Math.cos(a * 5))}`; }).join("")}`} stroke={BEESWAX.dark} strokeWidth={line * 0.7} opacity="0.8" /></g>)}
        </g>
      )}
      <path d={runs.map(({ body }) => body).join("")} fill="#F5A821" stroke={INK} strokeWidth={line * 0.65} />
      <path d={runs.map(({ shine }) => shine).join("")} fill="none" stroke={HONEY.glow} strokeWidth={line * 0.9} />
    </g>
  );
};

/** A bee seen from above, looking up; 30 units long. Its legs walk three by three, its wings lie back and buzz while it wags. */
const Bee: React.FC<{ x: number; y: number; look: number; step: number; wags?: number; k?: number }> = ({ x, y, look, step, wags = 0, k = 1 }) => {
  const legs = [-1, 1].flatMap((side) => [-7, -2.5, 2].map((from, i) => { const swing = 2.6 * Math.sin(step + (i + (side > 0 ? 1 : 0)) * Math.PI); return `M${side * 3} ${from}L${side * 8} ${fine(from - 2 + i * 1.6 + swing * 0.6)}L${side * 11} ${fine(from - 4 + i * 4.6 + swing)}`; })).join("");
  const buzz = wags * (3 + 3 * Math.sin(step * 2.6));
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(look)}) scale(${k})`} stroke={INK} strokeWidth="1.7">
      <ellipse cx="2.4" cy="6" rx="8" ry="15" fill={INK} stroke="none" opacity="0.22" />
      <path d={legs} fill="none" strokeWidth="1.8" />
      <path d="M-2 -13.6Q-3 -18 -6 -19.6M2 -13.6Q3 -18 6 -19.6" fill="none" strokeWidth="1.4" />
      <path d="M-6 3C-7 10 -4 17 0 19C4 17 7 10 6 3Q0 -1 -6 3Z" fill="#F5B52E" />
      <path d="M-6.4 6.4Q0 9.4 6.4 6.4L5.9 9.6Q0 12.4 -5.9 9.6ZM-4.9 13Q0 15.4 4.9 13L2.8 16.6Q0 18 -2.8 16.6Z" fill="#2A1C12" stroke="none" />
      <circle cy="-3.6" r="5.8" fill="#C98324" /><path d="M-3.4 -6Q-1 -8.4 2 -7.6M-3.8 -3.4L-2.4 -4.4M0 -2.4L1.4 -3.6M2.6 -5L3.8 -5.8" fill="none" stroke="#F8D48C" strokeWidth="1.2" />
      <ellipse cy="-11.4" rx="4.6" ry="3.6" fill="#2A1C12" /><path d="M-3.4 -12.4Q-3 -13.8 -1.6 -14" fill="none" stroke="#8D7A6B" strokeWidth="1" />
      {[-1, 1].map((side) => <g key={side} transform={`rotate(${fine(side * (-17 - buzz))} ${side * 2.4} -3)`}><path d={`M${side * 2.4} -3C${side * 8} 1 ${side * 9.4} 11 ${side * 5.4} 16.6C${side * 1.4} 12 ${side * 0.8} 4 ${side * 2.4} -3Z`} fill="#EAF4FF" fillOpacity="0.8" strokeWidth="1.2" /><path d={`M${side * 3} 0L${side * 5.4} 13M${side * 4} 5L${side * 7.4} 8`} fill="none" stroke="#7F93B5" strokeWidth="0.7" /></g>)}
    </g>
  );
};

/** The object stands on a shelf of comb and presses honey out; it runs down past the words, winds up in coils and fills a comb where bees dance. */
export const HoneyDrip: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, unit, half, foot, wordsEnd } = roomOf(size, W, H, fx.zone);
  const floor = FLOOR + 3;
  const shelf = isShort ? half - 14 : 150;
  const line = isShort ? 1.6 : 1.8;
  const r = isShort ? 23.5 : 24;
  const pageTop = -((isShort ? 357 : 195) / unit);
  // a Short has its comb below the words, fed from the shelf; a wide picture has one on each side, fed from the top of the page
  const lowTop = Math.max(wordsEnd + 20, foot - 156);
  const strands: Strand[] = isShort ? [-1, 1].map((way) => ({ x: 100 + way * (shelf - 1), from: floor + 1, to: lowTop - r + 4, start: 26 + way * 4 })) : [-1, 1].map((way) => ({ x: 100 + way * 226, from: pageTop - 6, to: 8, start: 2 + way * 4 }));
  const combs = isShort
    ? [combOf(placesOf(100 - half - 12, 100 + half + 12, lowTop, foot + 12, r, (x, _y, row) => (row === 0 ? Math.abs(x - 100) > half * 0.5 : row === 1 ? Math.abs(x - 100) > half * 0.18 : true)), r, strands, 16)]
    : strands.map((strand, n) => { const way = n ? 1 : -1; const [near, far] = [100 + way * 196, 100 + way * (half + 14)]; return combOf(placesOf(Math.min(near, far), Math.max(near, far), 34, floor - 8, r, (x, _y, row) => { const [from, to] = [[204, 330], [186, 372], [200, 999], [186, 999], [226, 999]][row] ?? [999, 0]; return Math.abs(x - 100) > from && Math.abs(x - 100) < to; }), r, [strand], 8); });
  const body = [...puddleAt(t, floor - 1, isShort ? shelf + 4 : shelf), ...(isShort ? strands.map((strand) => strandAt(strand, t)) : [])].filter((beads) => beads.length);
  const flows = isShort || !strands.some((strand) => t > strand.start) ? [] : strands.map((strand) => strandAt(strand, t)).filter((beads) => beads.length);
  const grid = body.length ? fillBody(gridOver(100 - half - 2, floor - 18, 100 + half + 2, isShort ? lowTop + 4 : floor + 34, isLite ? 3 : 2.1), body, 1.6) : null;
  const flowGrid = flows.length ? fillBody(gridOver(100 - 250, pageTop - 8, 350, 14, 2.4), flows, 1.4) : null;
  const shine = (g: Grid) => {
    const { sx, sy } = slopesOf(g, 6.5);
    const lean = (n: number) => -(sy[n] * 0.8 + sx[n] * 0.6);
    // clear and thick: dark where one looks through most of it, a glint towards the lamp, and opposite the light it lets through
    const [dark, light, glow] = mirrored(g, [0.1, 0.36, 0.6], (n) => -lean(n) * 0.9 + 0.05).map((d, i) => [d, ["#DB7F12", "#F9B52F", HONEY.glow][i]] as const);
    const [white] = mirrored(g, [0.56], (n, x) => Math.min(lean(n) + 0.12 * Math.sin(x / 9 + t / 30), 0.56 + between(g.v[n], 1.2, 4.4) * 0.3));
    const outline = outlineOf(g);
    return (
      <g>
        <path d={outline} fill={HONEY.mid} />
        {[dark, light, glow].map(([d, color]) => <path key={color} d={d} fill={color} fillRule="evenodd" />)}
        <path d={white} fill="#fff" />
        <path d={outline} fill="none" stroke={INK} strokeWidth="2.2" />
      </g>
    );
  };
  const grown = EASE.outBack(ramp(t, -4, 34));
  const shelfCells = range(Math.ceil((shelf * 2) / 15.6)).map((i) => { const x = 100 - shelf + 7.8 + i * 15.6; return { x, y: floor + 11, r: 9 * soft((shelf + 46) * grown - Math.abs(x - 100), 0, 46) }; }).filter(({ r: now }) => now > 0.4);
  const shelfPath = shelfCells.map(({ x, y, r: size1 }) => softly(hex(x, y, size1 * 1.04), 1.6)).join("");
  const dance = danceAt(t - 40, 24);
  const arrives = isShort ? 70 : 84;
  const lands = soft(t, arrives, arrives + 46);
  const dancer = isShort ? { x: 100, y: Math.min(foot - 62, lowTop + 96) } : { x: 100 + 300, y: 112 };
  const guests = isShort ? [{ x: 44, y: dancer.y - 14, look: 82, late: 0 }, { x: 158, y: dancer.y + 14, look: -76, late: 9 }] : [{ x: 100 - 292, y: 96, look: 38, late: 0 }, { x: 100 - 236, y: 138, look: -118, late: 12 }, { x: 100 + 236, y: 98, look: 104, late: 6 }];
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <linearGradient id={`${id}h`} gradientUnits="objectBoundingBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFC23A" /><stop offset="0.6" stopColor="#F2A01E" /><stop offset="1" stopColor="#D97C10" /></linearGradient>
        </defs>
        {shelfPath && (
          <g>
            <path d={shelfPath} transform="translate(1 3)" fill={BEESWAX.dark} stroke={INK} strokeWidth="4" /><path d={shelfPath} transform="translate(1 3)" fill={BEESWAX.dark} />
            <path d={shelfPath} fill={BEESWAX.mid} stroke={BEESWAX.mid} strokeWidth="0.8" />
            <path d={shelfCells.map(({ x, y, r: now }) => softly(hex(x, y, now * 0.767), 1.6)).join("")} fill={BEESWAX.hole} stroke={INK} strokeWidth="1.1" />
            <path d={shelfCells.map(({ x, y, r: now }) => softly(hex(x, y, now * 0.733, y - now * 0.11), 1.4)).join("")} fill={HONEY.mid} />
          </g>
        )}
        {combs.map((cells, n) => <Comb key={n} id={id} cells={cells} t={t} line={line} isLite={isLite} />)}
        {strands.map((strand) => {
          // the rope of honey winds itself up where it lands
          const rings = coilAt(strand, t);
          return rings.length > 0 && (
            <g key={strand.x} fill="none">
              <path d={ellipse(strand.x, strand.to + 3, 15 * soft(t, landsAt(strand) - 2, landsAt(strand) + 60), 4.6 * soft(t, landsAt(strand) - 2, landsAt(strand) + 24))} fill={HONEY.mid} stroke={INK} strokeWidth="1.8" />
              {rings.map(({ x, y, wide, sunk, wound, seen: there }, i) => {
                const a = wound * Math.PI * 2;
                const d = wound >= 1 ? ellipse(x, y, wide, wide * 0.36) : `M${fine(x + wide)} ${fine(y)}A${fine(wide)} ${fine(wide * 0.36)} 0 ${a > Math.PI ? 1 : 0} 1 ${fine(x + wide * Math.cos(a))} ${fine(y + wide * 0.36 * Math.sin(a))}`;
                return <g key={i} opacity={there}><path d={d} stroke={INK} strokeWidth={fine(6.4 - sunk)} /><path d={d} stroke={sunk > 0.5 ? "#E48D18" : HONEY.mid} strokeWidth={fine(4 - sunk * 0.6)} /><path d={d} stroke={HONEY.glow} strokeWidth="1.1" transform="translate(-0.4 -0.9)" opacity={fine(1 - sunk * 0.6)} /></g>;
              })}
            </g>
          );
        })}
        {flowGrid && shine(flowGrid)}
        {grid && shine(grid)}
        {lands > 0 && (
          <g opacity={soft(t, arrives, arrives + 16)}>
            {guests.map(({ x, y, look, late }) => <Bee key={x} x={x + 2 * Math.sin(t / 21 + x)} y={y + 3 * Math.sin(t / 27 + x)} look={look + 9 * Math.sin(t / 26 + x)} step={t / 9} k={EASE.outBack(ramp(t, arrives + 8 + late, arrives + 34 + late))} />)}
            <Bee x={dancer.x + dance.x} y={dancer.y + dance.y - 60 * (1 - lands)} look={dance.look} step={dance.step} wags={Math.max(dance.wags, 1 - lands)} k={mix(1.6, 1.12, lands)} />
          </g>
        )}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {/* the foot stands in the honey: a thin wall of it goes up in front, with its own glint */}
        {t > 6 && <path opacity={soft(t, 6, 26)} d={`M${fine(100 - 74 * grown)} ${floor - 3}Q${fine(100 - 40 * grown)} ${floor - 6.5 + Math.sin(t / 24) * 0.4} 100 ${floor - 4.6}T${fine(100 + 74 * grown)} ${floor - 3}Q100 ${floor + 5} ${fine(100 - 74 * grown)} ${floor - 3}Z`} fill={HONEY.light} fillOpacity="0.8" />}
        {t > 6 && <path opacity={soft(t, 12, 34)} d={`M${fine(100 - 66 * grown)} ${floor - 3.4}Q${fine(100 - 40 * grown)} ${floor - 6} ${fine(100 - 8 * grown)} ${floor - 4.8}M${fine(100 + 20 * grown)} ${floor - 3.6}L${fine(100 + 34 * grown)} ${floor - 3.2}`} fill="none" stroke="#FFF3C9" strokeWidth="1.5" />}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ OilFilm */
const STONE = ["#A9B2C6", "#B9BFD2", "#98A3BC", "#C4C3D3"];
/** Wet cobbles: rounded stones with a lit upper edge and a dark lower one, and the dark joints between them. */
const Cobbles: React.FC<{ stones: Stone[]; t: number; from: number }> = ({ stones, t, from }) => {
  const now = stones.map((stone) => { const k = EASE.outBack(ramp(t, from + 16 * pick(stone.seed, "stone-late"), from + 26 + 16 * pick(stone.seed, "stone-late"))); return { ...stone, wide: stone.wide * k, high: stone.high * k }; }).filter(({ wide }) => wide > 1);
  const block = ({ x, y, wide, high, seed, slope }: Stone, out = 0) => {
    const [a, b] = [wide / 2 + out, high / 2 + out];
    const c = (n: number) => 0.8 + 0.2 * pick(seed * 4 + n, "stone-corner");
    const at = (u: number, v: number) => `${fine(x + a * u)} ${fine(y + b * v + a * u * slope)}`;
    return `M${at(-0.6, -c(0))}Q${at(0, -1.06)} ${at(0.6, -c(1))}Q${at(1, -0.9)} ${at(c(2), 0)}Q${at(1, 0.95)} ${at(0.55, c(3))}Q${at(0, 1.05)} ${at(-0.6, c(1))}Q${at(-1, 0.9)} ${at(-c(0), 0)}Q${at(-1, -0.9)} ${at(-0.6, -c(0))}Z`;
  };
  return (
    <g>
      <path d={now.map((stone) => block(stone, 1)).join("")} fill={INK} stroke={INK} strokeWidth="1.5" />
      {STONE.map((color, tone) => <path key={color} d={now.filter((stone) => stone.tone === tone).map((stone) => block(stone)).join("")} fill={color} />)}
      <path d={now.map(({ x, y, wide, high }) => `M${fine(x - wide * 0.3)} ${fine(y + high * 0.33)}Q${fine(x + wide * 0.1)} ${fine(y + high * 0.46)} ${fine(x + wide * 0.36)} ${fine(y + high * 0.2)}`).join("")} fill="none" stroke="#66718F" strokeWidth="2" />
      <path d={now.map(({ x, y, wide, high, seed }) => `M${fine(x - wide * 0.34)} ${fine(y - high * 0.12)}Q${fine(x - wide * 0.3)} ${fine(y - high * 0.34)} ${fine(x - wide * mix(0.05, -0.15, pick(seed, "stone-glint")))} ${fine(y - high * 0.34)}`).join("")} fill="none" stroke="#fff" strokeWidth="1.5" />
    </g>
  );
};
/** Dark water with the film on it. The colours are worked out from its thickness; the rest mirrors the pale sky in streaks. */
const Water: React.FC<{ id: string; puddle: Puddle; hits: Hit[]; t: number; isLite: boolean; step: number }> = ({ id, puddle, hits, t, isLite, step }) => {
  const shore = shoreOf(puddle, t);
  if (!shore.length) return null;
  const { wide, deep } = puddle;
  const grid = fillBody(gridOver(-wide - 14, -deep - 22, wide + 14, deep + 22, isLite ? step * 1.5 : step), shore, 5);
  const film = filmOn(puddle, hits, t);
  const bands = isLite ? BANDS.filter((_, i) => i % 2 === 0) : BANDS;
  const colors = mirrored(grid, bands.map(([nm]) => nm / 100), (_, x, y) => film(x, y) / 100);
  const [sky] = mirrored(grid, [0.72], (_, x, y) => Math.sin(y / 7 + 1.4 * Math.sin(x / 46 + t / 60)) * (0.72 + 0.28 * Math.sin(x / 31 - t / 45)) - film(x, y) / 60);
  const outline = outlineOf(grid);
  const inner = outlineOf(grid, 3.4);
  const rings = hits.flatMap((hit) => ringsAt(hit, t).map((ring) => ({ ...ring, x: hit.x, y: hit.y })));
  return (
    <g transform={`translate(${fine(puddle.x)} ${fine(puddle.y)}) scale(1 ${FLAT})`}>
      <clipPath id={id}><path d={outline} /></clipPath>
      {/* wet stone round the water, and its edge, which stands up a little */}
      <path d={outlineOf(grid, -4)} fill="#46527A" opacity="0.45" />
      <path d={outline} fill="#18243E" stroke={INK} strokeWidth="3" vectorEffect="non-scaling-stroke" />
      <path d={sky} fill="#7E8DB8" opacity="0.85" />
      {colors.map((d, i) => d && <path key={bands[i][0]} d={d} fill={bands[i][1]} fillRule="evenodd" />)}
      <g clipPath={`url(#${id})`} fill="none">
        {rings.map(({ x, y, r, strength }, i) => <circle key={i} cx={fine(x)} cy={fine(y)} r={fine(r)} stroke="#fff" strokeWidth="1.7" vectorEffect="non-scaling-stroke" opacity={fine(strength)} />)}
        <path d={inner} stroke="#fff" strokeWidth="1.3" vectorEffect="non-scaling-stroke" opacity="0.5" />
      </g>
    </g>
  );
};
/** A birch leaf that floats: it turns slowly and rocks when a ring passes under it. */
const Leaf: React.FC<{ x: number; y: number; k: number; t: number; hits: readonly Hit[]; on: Puddle }> = ({ x, y, k, t, hits, on }) => {
  const rocks = hits.reduce((sum, hit) => { const age = t - hit.at; const off = Math.hypot(on.x + hit.x - x, (on.y + hit.y * FLAT - y) / FLAT) - age * RING_SPEED; return age > 0 && age < RING_LASTS && Math.abs(off) < 14 ? sum + Math.sin(off / 4.5) * (1 - Math.abs(off) / 14) * Math.exp(-age / 28) : sum; }, 0);
  return (
    <g transform={`translate(${fine(x + 9 * Math.sin(t / 70))} ${fine(y + 2 * Math.sin(t / 47) - rocks * 1.6)}) scale(${fine(k * 10) } ${fine(k * 5.4)}) scale(0.1) rotate(${fine(24 + t * 0.22 + rocks * 5)})`} stroke={INK} strokeWidth="2">
      <path d="M-17 1C-12 -11 2 -14 18 0C4 13 -10 12 -17 1Z" transform="translate(3 6)" fill="#0A1222" stroke="none" opacity="0.6" />
      <path d="M-17 1L-13 -5L-10 -5L-7 -10L-3 -8.6L2 -11.4L5 -8L10 -7.4L11 -4L18 0L11 3.6L9 7L4 7.4L1 11L-4 8.6L-8 9.4L-10 6L-14 5Z" fill="#FFC53D" /><path d="M-17 1L-14 5L-10 6L-8 9.4L-4 8.6L1 11L4 7.4L9 7L11 3.6L18 0Z" fill="#E0962A" stroke="none" />
      <path d="M-25 2L16 0M-8 1L-3 -6M0 0.6L4 -5.4M-7 1.2L-3 6.6M1 0.8L5 5" fill="none" stroke="#8A4F12" strokeWidth="1.4" />
    </g>
  );
};
/** What falls: rain as short streaks as long as their way in one frame, oil as a round drop with its own colours. */
const Falling: React.FC<{ puddle: Puddle; hits: Hit[]; t: number; from: number }> = ({ puddle, hits, t, from }) => {
  // a streak goes into the water from its tip on; the water closes over a drop of oil
  const drops = hits.filter(({ at }) => t < at + 5).map((hit) => {
    const surface = puddle.y + hit.y * FLAT;
    const age = t - hit.at + fallTime(surface - from);
    const speed = SLOW_GRAVITY * age;
    const tip = from + (SLOW_GRAVITY / 2) * age * age;
    return { ...hit, px: puddle.x + hit.x, py: Math.min(surface, tip), tail: tip - Math.min(17, 3 + speed * 2.4) * soft(age, 0, 16), speed, seen: soft(age, 0, 14), sunk: soft(t, hit.at - 1, hit.at + 5) };
  }).filter(({ seen, tail, py }) => seen > 0 && tail < py);
  const rain = drops.filter(({ oil }) => !oil);
  const splash = hits.filter(({ at }) => t >= at && t - at < 44).flatMap(({ x, y, at, oil }) => range(oil ? 5 : 3).map((i) => { const a = t - at; const up = (oil ? 1.25 : 0.9) * mix(0.7, 1.1, pick(Math.round(at * 7) + i, "splash-up")); const lasts = (2 * up) / SLOW_GRAVITY; return { x: puddle.x + x + (i - (oil ? 2 : 1)) * 0.48 * a, y: puddle.y + y * FLAT - up * a + (SLOW_GRAVITY / 2) * a * a, r: (oil ? 1.7 : 1.2) * soft(a, 0, 4) * (1 - soft(a, lasts - 7, lasts)) }; })).filter(({ r }) => r > 0.1);
  return (
    <g>
      {rain.map(({ px, py, tail, seen, at }) => <g key={at} opacity={seen}><path d={`M${fine(px)} ${fine(py)}V${fine(tail)}`} stroke={INK} strokeWidth="3.4" /><path d={`M${fine(px)} ${fine(py)}V${fine(tail)}`} stroke="#8CB8F5" strokeWidth="1.7" /></g>)}
      {drops.filter(({ oil }) => oil).map(({ px, py, speed, at, seen, sunk }) => { const long = 1 + Math.min(0.3, speed * 0.04); return (
        <g key={at} opacity={seen * (1 - sunk)} transform={`translate(${fine(px)} ${fine(py)}) scale(${fine((1 / long) * (1 + sunk * 0.5))} ${fine(long * (1 - sunk * 0.8))})`}><circle r="7" fill="#2B2350" stroke={INK} strokeWidth="2" /><path d="M-4.6 2A5 5 0 0 0 4.6 2" fill="none" stroke="#E45BB0" strokeWidth="1.7" /><path d="M-3 3.6A4.6 4.6 0 0 0 3 3.6" fill="none" stroke="#F7C948" strokeWidth="1.2" /><path d="M-4.6 -1A4.8 4.8 0 0 1 -1 -4.6" fill="none" stroke="#fff" strokeWidth="1.8" /><path d="M4.7 -1.4A4.8 4.8 0 0 0 2 -4.2" fill="none" stroke="#45C4B0" strokeWidth="1.4" /></g>
      ); })}
      <path d={splash.map(({ x, y, r }) => ellipse(x, y, r, r)).join("")} fill="#B9D6FF" stroke={INK} strokeWidth="1" />
    </g>
  );
};
const OIL = { first: 40, every: 58 };
/** Drops of oil on the same puddle, left and right in turn. */
const oilOn = (puddle: Puddle, places: readonly number[], first: number, t: number, big: number): Hit[] => range(Math.max(0, Math.ceil((t + 100 - first) / OIL.every))).map((n) => ({ x: places[n % places.length] * puddle.wide, y: (pick(n + puddle.seed, "oil-y") - 0.5) * puddle.deep * 0.7, at: first + n * OIL.every, oil: big * mix(0.85, 1.1, pick(n, "oil-big")) })).filter(({ at }) => t - at < 430);

/** Rain fills the hollows of a cobbled street; drops of oil spread on the dark water, and a grey day shows all its colours. */
export const OilFilm: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, unit, half, foot, wordsEnd } = roomOf(size, W, H, fx.zone);
  const streets = isShort ? [{ left: 100 - half + 16, right: 100 + half - 16, top: FLOOR - 20, bottom: FLOOR + 16, size: 20 }, { left: 100 - half, right: 100 + half, top: Math.max(wordsEnd + 16, foot - 158), bottom: foot + 8, size: 32 }] : [{ left: 100 - half, right: 100 + half, top: FLOOR - 62, bottom: FLOOR + 17, size: 25 }];
  const puddles: Puddle[] = isShort
    ? [{ x: 100, y: FLOOR - 1, wide: 134, deep: 54, seed: 2, grows: 0 }, { x: 100, y: (streets[1].top + foot) / 2 + 5, wide: half - 14, deep: 172, seed: 5, grows: 14 }]
    : [{ x: 100, y: FLOOR - 16, wide: 340, deep: 96, seed: 4, grows: 0 }];
  // on a Short the oil runs off the upper street, past the words; on a wide picture it falls from the top of the page
  const oils = isShort ? [oilOn(puddles[0], [0.62, -0.66], OIL.first, t, 74), oilOn(puddles[1], [-0.93, 0.93], OIL.first + 38, t, 128)] : [oilOn(puddles[0], [-0.66, 0.6, -0.42, 0.78], OIL.first, t, 118)];
  const rain = puddles.map((puddle) => rainOn(puddle, t));
  const pageTop = -((isShort ? 357 : 195) / unit);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      {puddles.map((puddle, i) => {
        const street = streets[i];
        const isLow = isShort && i === 1;
        const drops = isLow || !isShort ? rain[i] : rain[i].filter(({ x }) => Math.abs(x) > 40);
        return (
          <g key={puddle.seed}>
            <Cobbles stones={streetOf(street.left, street.right, street.top, street.bottom, street.size, true)} t={t} from={isLow ? 8 : -6} />
            <Water id={`${id}${i}`} puddle={puddle} hits={[...drops, ...oils[i]]} t={t} isLite={isLite} step={isLow ? 4.4 : isShort ? 3.4 : 5.4} />
            {(isLow || !isShort) && t > 60 && <Leaf x={puddle.x + puddle.wide * 0.3} y={puddle.y + puddle.deep * 0.4 * FLAT} k={(isShort ? 1 : 0.66) * EASE.outBack(ramp(t, 60, 90))} t={t} hits={[...drops, ...oils[i]]} on={puddle} />}
            <Falling puddle={puddle} hits={drops} t={t} from={isLow ? wordsEnd + 4 : isShort ? -16 : pageTop + 60} />
            <Falling puddle={puddle} hits={oils[i]} t={t} from={isLow ? FLOOR + 18 : isShort ? -10 : pageTop - 10} />
          </g>
        );
      })}
    </OnObject>
  );
};

/** Effects of pack 07: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack07 = { scene: { lavaLamp: LavaLamp, paintMarble: PaintMarble }, object: { liquidMetal: [LiquidMetal, 6], honeyDrip: [HoneyDrip, 6], oilFilm: [OilFilm, 6] } } satisfies Pack;
