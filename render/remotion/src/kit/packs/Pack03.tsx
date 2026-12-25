import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE, swell } from "../motion";
import { softAbs } from "../particleTools";
import { grow, soft, useSlowFx } from "../slowMotion";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx } from "../vfxTools";
import type { SceneZone } from "../textZone";
import type { Pack } from "./pack";
import { BALL_LAMPS, ballAt, type Facet, TURN_AT, turnAt } from "./pack03Ball";
import { type Area, DROP_IN, netOf, poolEdge, ringAt, seenAt, type Splash, waterAt } from "./pack03Caustics";
import { BULBS, bulbAt, glowAt, GROWN, grownAt, hangAt, headOf, SPINE, starAt, type Point, SWITCH_AT, switchAt, toPath, TUBES } from "./pack03Neon";
import { floorPoint, GLASS, landsAt, panesOf, type Room, ROSE, setIn, sunAt } from "./pack03Rose";
import { type Car, CARS, classOf, comesTo, lineOf, loopRoad, type Road, windingRoad } from "./pack03Trails";

/**
 * Light on a nearly white page: light needs something to live on, so every effect brings its own dark or coloured body
 * (a sign board, a wet street, a road, water, coloured glass). The laws and numbers are in the pack03 motion files.
 */

/**
 * Where the free lower part of the page begins, for an effect that only knows its object: the content of a scene is centred,
 * so the object's top lies at about the same height whatever the text is. Gives the board's y for a y on the page (px).
 */
const boardOf = (size: number, isShort: boolean, zone?: SceneZone) => {
  const unit = zone ? zone.object.size / 200 : (size / 200) * (isShort ? 1 : 1.5);
  const top = zone?.object.y ?? (isShort ? 372 : 198);
  const yOf = (pageY: number) => (pageY - top) / unit;
  // `lowOf`: the same for what lies on the floor, moved down until it is below the words
  return { unit, yOf, xOf: (pageX: number) => 100 + (pageX - (isShort ? 540 : 960)) / unit, lowOf: (pageY: number) => yOf(isShort && zone ? Math.max(pageY, zone.text.bottom + 14) : pageY) };
};

/* ------------------------------------------------------------------ NeonSign */
const BOARD = { edge: "#050A16", face: "#101C38", light: "#223560" };
const PUDDLE = range(48).map((i): Point => { const a = (i / 48) * Math.PI * 2; const r = 1 + 0.07 * Math.sin(2 * a + 0.8) + 0.05 * Math.sin(3 * a + 2) + 0.03 * Math.sin(5 * a); return [Math.cos(a) * r, Math.sin(a) * r]; });
const STONE_ROWS = [1, 0.8, 0.5, 0.25];
/** One ring of paving stones round a puddle, seen from the side; `isLit` = only the edges that catch the sign's light. */
const stones = (row: number, rx: number, ry: number, isLit: boolean) => {
  const far = 1.13 + row * 0.215;
  const n = 26 + row * 5;
  return range(n).map((i) => {
    if (pick(i + row * 90, "stone") < row * 0.09) return "";
    const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
    const slim = 0.55 + 0.45 * Math.abs(Math.sin(a)); // at the sides the ring runs away from the eye: the stones look shorter
    const [w, h] = [((Math.PI * rx * far) / n) * 0.93 * slim, ry * (0.088 + 0.02 * pick(i + row * 90, "high"))];
    const [x, y] = [Math.cos(a) * rx * far, Math.sin(a) * ry * far * 1.08];
    return isLit ? `M${(x - w * 0.62).toFixed(2)} ${(y - h * 0.62).toFixed(2)}h${(w * 1.24).toFixed(2)}` : `M${(x - w).toFixed(2)} ${y.toFixed(2)}q0 ${-h.toFixed(2)} ${(w * 0.4).toFixed(2)} ${-h.toFixed(2)}h${(w * 1.2).toFixed(2)}q${(w * 0.4).toFixed(2)} 0 ${(w * 0.4).toFixed(2)} ${h.toFixed(2)}q0 ${h.toFixed(2)} ${(-w * 0.4).toFixed(2)} ${h.toFixed(2)}h${(-w * 1.2).toFixed(2)}q${(-w * 0.4).toFixed(2)} 0 ${(-w * 0.4).toFixed(2)} ${-h.toFixed(2)}Z`;
  }).join("");
};

/** A lit or dark glass tube: wide pale strokes are its glow, the thin nearly white one the gas in the middle. */
const Glass: React.FC<{ d: string; color: string; hot: string; filled: number; bright: number; isLite: boolean }> = ({ d, color, hot, filled, bright, isLite }) => {
  const dash = filled >= 1 ? undefined : `${filled / 2} ${1 - filled} ${filled / 2} 0`;
  return (
    <g fill="none">
      <path d={d} stroke="#03060E" strokeWidth="5.4" transform="translate(1.3 1.8)" opacity="0.7" />
      <path d={d} stroke="#8C9BB8" strokeWidth="4.8" />
      <path d={d} stroke="#D9E3F3" strokeWidth="2.8" />
      <path d={d} stroke="#fff" strokeWidth="1" transform="translate(-0.7 -0.8)" />
      {bright > 0 && (
        <g opacity={bright}>
          {(isLite ? [15] : [30, 21, 13]).map((w, i) => <path key={w} d={d} pathLength={1} strokeDasharray={dash} stroke={color} strokeWidth={w} opacity={isLite ? 0.3 : [0.1, 0.17, 0.32][i]} />)}
          <path d={d} pathLength={1} strokeDasharray={dash} stroke={color} strokeWidth="5" />
          <path d={d} pathLength={1} strokeDasharray={dash} stroke={hot} strokeWidth="2.1" />
        </g>
      )}
    </g>
  );
};
/** Round dots at the places of the bulbs, as one path. */
const dots = (bulbs: { at: Point }[], r: number, off = 0) => bulbs.map(({ at: [x, y] }) => `M${(x + off - r).toFixed(2)} ${(y + off).toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join("");
/** A moth on its restless way round a lamp. */
const Moth: React.FC<{ t: number; x: number; y: number; seed: number }> = ({ t, x, y, seed }) => {
  const at = (s: number): Point => [x + Math.sin(s / 17 + seed) * 22 + Math.sin(s / 13 + seed * 2) * 7, y + Math.cos(s / 13 + seed) * 13 + Math.sin(s / 9.5 + seed) * 5];
  const [[mx, my], [nx, ny]] = [at(t), at(t + 1)];
  const beat = 0.35 + 0.65 * softAbs(Math.sin(t * 0.32 + seed));
  return (
    <g transform={`translate(${mx.toFixed(2)} ${my.toFixed(2)}) rotate(${((Math.atan2(ny - my, nx - mx) * 180) / Math.PI + 90).toFixed(2)})`} stroke={INK} strokeWidth="0.8">
      {[-1, 1].map((s) => <path key={s} d={`M0 -1 C${s * 3 * beat} -6 ${s * 8 * beat} -5 ${s * 7 * beat} 0 C${s * 6 * beat} 3 ${s * 2 * beat} 3 0 1 Z`} fill="#E9D8B4" />)}
      <path d="M0 -3 V3.5 M0 -3 l-1.6 -2.4 M0 -3 l1.6 -2.4" strokeWidth="1.3" />
    </g>
  );
};
const TUBE_PATHS = TUBES.map((tube) => toPath(tube.line, tube.isClosed));
const SIGN_SHAPES = TUBES.map((tube) => toPath(tube.line, true));
const SIGN_MIDDLES: Point[] = [[0, 0], [-45, -4], [229, -3], [259, 27]];
/**
 * A neon sign is bent round the object: an arrow and stars of hot glass on a board cut to their shape, held by chains. Somebody throws the
 * switch, the gas lights up from both ends, bulbs start to run. A wet street below mirrors it all.
 */
const NeonSign: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.9);
  if (!isOn) return null;
  const isShort = H > W;
  const { unit, yOf, xOf } = boardOf(size, isShort, fx.zone);
  const hang = hangAt(t);
  const glows = TUBES.map((tube) => glowAt(tube, t));
  const lever = switchAt(t);
  const grown = grownAt(t);
  const [hotX, hotY] = headOf(grown);
  // the puddle, on the board: middle, half width and half height
  const pool = isShort ? { x: xOf(590), y: yOf(1665), rx: 400 / unit, ry: 165 / unit } : { x: 100, y: yOf(985), rx: 560 / unit, ry: 62 / unit };
  const ground = soft(t, 4, 33);
  // a point of the sign, mirrored in the water; waves pull it sideways, more so near the eye
  const mirror = ([x, y]: Point): Point => {
    const deep = (196 - y) / 206;
    const wave = Math.sin(deep * 21 - t * 0.14) * (0.6 + deep * 2.6) + Math.sin(deep * 47 + t * 0.2) * (0.3 + deep);
    return [pool.x + ((x - 100) / 165) * pool.rx * 0.84 + (wave * 3.4) / unit, pool.y - pool.ry * 0.95 + deep * pool.ry * 1.58];
  };
  const box = isShort ? { x: xOf(118), y: yOf(1452), k: 3 / unit } : { x: -150, y: 200, k: 1 };
  const bulbs = BULBS.map((at, i) => ({ at, on: bulbAt(i, t) }));
  const rings = isLite ? [] : range(3).map((i) => ({ i, age: (t + i * 31) % 93, round: Math.floor((t + i * 31) / 93) }));
  const tail: Point = [-44, 203 + hang.y];
  const cable = isShort
    ? `M${tail[0]} ${tail[1]} C${tail[0]} ${tail[1] + 14} ${xOf(38)} ${tail[1] + 4} ${xOf(38)} ${tail[1] + 34} V${(box.y - 62 * box.k).toFixed(2)} Q${xOf(38)} ${(box.y - 46 * box.k).toFixed(2)} ${box.x - 16 * box.k} ${(box.y - 45 * box.k).toFixed(2)}`
    : `M${tail[0]} ${tail[1]} C${tail[0]} ${tail[1] + 22} ${box.x + 60} ${tail[1] + 14} ${box.x + 44} 160 S${box.x + 26} 132 ${box.x + 12} 143`;
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs>
        {TUBES.slice(0, 3).map((tube, i) => <radialGradient key={i} id={`${id}g${i}`}><stop offset="0" stopColor={tube.color} stopOpacity="0.5" /><stop offset="1" stopColor={tube.color} stopOpacity="0" /></radialGradient>)}
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2B3D69" /><stop offset="0.5" stopColor="#152245" /><stop offset="1" stopColor="#0B142B" /></linearGradient>
        <clipPath id={`${id}c`}><path d={toPath(PUDDLE.map(([x, y]): Point => [pool.x + x * pool.rx, pool.y + y * pool.ry]), true)} /></clipPath>
      </defs>
      {/* the light on the ground round the object, and on the page behind the sign */}
      <ellipse cx="26" cy="203" rx="92" ry="17" fill={`url(#${id}g0)`} opacity={glows[0].bright} />
      <ellipse cx="176" cy="203" rx="92" ry="17" fill={`url(#${id}g0)`} opacity={glows[0].bright} />
      <ellipse cx="-45" cy={-4 + hang.y} rx="58" ry="58" fill={`url(#${id}g1)`} opacity={glows[1].bright} />
      <ellipse cx="231" cy={-1 + hang.y} rx="54" ry="54" fill={`url(#${id}g2)`} opacity={glows[2].bright} />

      {/* the wet street */}
      <g opacity={ground}>
        <g transform={`translate(${pool.x} ${pool.y})`}>
          {STONE_ROWS.slice(0, isLite ? 2 : 4).map((strong, row) => (
            <g key={row} opacity={strong} fill="none" strokeWidth={3 / unit}>
              <path d={stones(row, pool.rx, pool.ry, false)} fill="#B9C3D6" stroke="#6F7D9B" />
              <path d={stones(row, pool.rx, pool.ry, true)} stroke="#EEF2F9" />
              <path d={stones(row, pool.rx, pool.ry, true)} stroke={TUBES[0].color} opacity={glows[0].bright * 0.75} />
            </g>
          ))}
        </g>
        <g clipPath={`url(#${id}c)`}>
          <rect x={pool.x - pool.rx * 1.2} y={pool.y - pool.ry * 1.2} width={pool.rx * 2.4} height={pool.ry * 2.4} fill={`url(#${id}w)`} />
          {TUBES.map((tube, i) => {
            if (glows[i].bright <= 0) return null;
            const d = toPath(tube.line.filter((_, j) => j % 2 === 0).map(mirror), tube.isClosed);
            return (
              <g key={i} fill="none" stroke={tube.color} opacity={glows[i].bright * ramp(glows[i].filled, 0, 1)}>
                <path d={`${d}Z`} fill={tube.color} stroke="none" opacity="0.26" />
                <path d={d} strokeWidth={34 / unit} opacity="0.2" /><path d={d} strokeWidth={17 / unit} opacity="0.35" /><path d={d} strokeWidth={8 / unit} /><path d={d} strokeWidth={2.6 / unit} stroke={tube.hot} opacity="0.85" />
              </g>
            );
          })}
          <path d={bulbs.filter((b) => b.on > 0).map((b) => { const [x, y] = mirror(b.at); const w = (13 * b.on) / unit; return `M${(x - w).toFixed(2)} ${y.toFixed(2)}h${(2 * w).toFixed(2)}`; }).join("")} fill="none" stroke="#FFD36B" strokeWidth={6 / unit} />
          {rings.map(({ i, age, round }) => {
            const [x, y] = [pool.x + (pick(i + round * 5, "rx") - 0.5) * pool.rx * 1.3, pool.y + (pick(i + round * 5, "ry") - 0.4) * pool.ry];
            return [0, 9, 18].map((late) => { const r = Math.max(0, age - late) * 0.011 * pool.rx; return r > 0 && <ellipse key={`${i}${late}`} cx={x} cy={y} rx={r} ry={(r * pool.ry) / pool.rx} fill="none" stroke="#B9CCF5" strokeWidth={(3.4 * (1 - age / 93)) / unit} opacity={0.8 * (1 - age / 93)} />; });
          })}
          <path d={range(5).map((i) => `M${(pool.x + (pick(i, "sx") - 0.5) * 1.5 * pool.rx).toFixed(2)} ${(pool.y - pool.ry * (0.62 - i * 0.05)).toFixed(2)}h${(pool.rx * mix(0.1, 0.3, pick(i, "sl"))).toFixed(2)}`).join("")} fill="none" stroke="#7F9BDB" strokeWidth={3 / unit} opacity="0.5" />
        </g>
        <path d={toPath(PUDDLE.map(([x, y]): Point => [pool.x + x * pool.rx, pool.y + y * pool.ry]), true)} fill="none" stroke={INK} strokeWidth={6 / unit} />
      </g>

      {/* transformer with its switch */}
      <path d={cable} fill="none" stroke={INK} strokeWidth="4.4" /><path d={cable} fill="none" stroke="#3B4B70" strokeWidth="1.8" />
      <g opacity={ground} transform={`translate(${box.x} ${box.y}) scale(${box.k})`} stroke={INK} strokeWidth="2.4">
        <ellipse cy="0.5" rx="32" ry="4" fill={INK} opacity="0.2" stroke="none" />
        <path d="M-20 -3 v4 M20 -3 v4" strokeWidth="6" />
        {[-12, 0, 12].map((x) => <path key={x} d={`M${x - 3.6} -39 v-4 h1.4 v-3.4 h4.4 v3.4 h1.4 v4 Z`} fill="#F4EFE2" strokeWidth="1.7" />)}
        <rect x="-26" y="-39" width="52" height="37" rx="3.5" fill="#8391AE" />
        <path d="M-24.6 -36 q0 -1.8 2 -1.8 H22 V-33 H-24.6 Z" fill="#B9C4D9" stroke="none" /><path d="M18 -33 H24.8 V-5 q0 1.6 -2 1.6 H18 Z" fill="#62708E" stroke="none" />
        <path d="M-20 -8 V-14 M-15 -8 V-14 M-10 -8 V-14 M-5 -8 V-14 M0 -8 V-14" stroke="#4A5876" strokeWidth="2.2" />
        <path d="M-13 -31 L-4 -17.5 H-22 Z" fill="#FFC53D" strokeWidth="1.8" /><path d="M-12.4 -27.6 l-2.6 4.6 h3.6 l-2 3.6" fill="none" strokeWidth="1.5" />
        <circle cx="-22" cy="-35.4" r="1.7" fill={interpolateColors(lever, [0.7, 1], ["#D93025", "#3FD477"])} strokeWidth="1" />
        <rect x="4" y="-31" width="12" height="25" rx="2" fill="#1B2745" strokeWidth="1.8" />
        <path d="M10 -28.5 v3 M10 -11.5 v3" stroke="#D9A441" strokeWidth="3.4" />
        <g transform={`rotate(${(-58 + 116 * lever).toFixed(2)} 10 -18.5)`}><path d="M10 -18.5 H27" strokeWidth="4.6" /><path d="M10 -18.5 H22" stroke="#C9D3E4" strokeWidth="2" /><path d="M23 -18.5 H31" stroke={INK} strokeWidth="7.6" /><path d="M24 -18.5 H30" stroke="#DD1F26" strokeWidth="4.6" /></g>
        <circle cx="10" cy="-18.5" r="2.6" fill="#C9D3E4" strokeWidth="1.4" />
        {t >= SWITCH_AT && t < SWITCH_AT + 24 && <path d={range(9).map((i) => { const a = (i / 9) * 6.28 + 0.3; const far = 3 + 9 * (1 - Math.exp(-(t - SWITCH_AT) / 9)) * mix(1, 2.4, pick(i, "sp")); return `M${(16 + Math.cos(a) * far).toFixed(2)} ${(-10 + Math.sin(a) * far + (t - SWITCH_AT) ** 2 * 0.02).toFixed(2)}l${(Math.cos(a) * 3).toFixed(2)} ${(Math.sin(a) * 3).toFixed(2)}`; }).join("")} fill="none" stroke="#F08A1C" strokeWidth="1.9" opacity={soft(t, SWITCH_AT, 5) * (1 - soft(t, SWITCH_AT + 5, 19))} />}
      </g>

      {/* the sign on its chains: board and glass grow along the arrow, the hot end is bent on the way */}
      {grown < 1 && <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-120" y="-80" width="440" height="320"><path d={toPath(SPINE)} fill="none" stroke="#fff" strokeWidth="78" strokeLinecap="butt" pathLength={1} strokeDasharray={`${grown} 2`} /></mask>}
      <g transform={`rotate(${hang.turn.toFixed(3)} 96 -330) translate(0 ${hang.y.toFixed(2)})`}>
        {[-8, 200].map((x, i) => {
          const down = 1 - grow(t, i * 5, 26 + i * 14); // the hooks come down as soon as the board is there to be held
          const d = range(isShort ? 24 : 18).map((k) => (k % 2 ? `M${x} ${-k * 7 - 8.6}v-5.8` : `M${x - 2.2} ${-k * 7 - 8}q0 -4 2.2 -4 t2.2 4 v2.6 q0 4 -2.2 4 t-2.2 -4 Z`)).join("");
          return <g key={x} fill="none" transform={`translate(0 ${(-190 * down).toFixed(2)})`}><path d={d} stroke={INK} strokeWidth="2.6" /><path d={d} stroke="#AEB9CE" strokeWidth="1" /></g>;
        })}
        {SIGN_SHAPES.map((shape, i) => {
          if (i && starAt(i - 1, t) <= 0) return null;
          const [cx, cy] = SIGN_MIDDLES[i];
          return (
            <g key={i} mask={!i && grown < 1 ? `url(#${id}m)` : undefined} transform={i ? `translate(${cx} ${cy}) scale(${starAt(i - 1, t).toFixed(3)}) translate(${-cx} ${-cy})` : undefined}>
              <path d={shape} stroke={BOARD.edge} fill={BOARD.edge} strokeWidth="19" transform="translate(4 5.4)" />
              <path d={shape} stroke={INK} fill={INK} strokeWidth="19" />
              <path d={shape} stroke={BOARD.light} fill={BOARD.light} strokeWidth="15.4" />
              <path d={shape} stroke={BOARD.face} fill={BOARD.face} strokeWidth="13" transform="translate(0.5 0.7)" />
              <Glass d={TUBE_PATHS[i]} color={TUBES[i].color} hot={TUBES[i].hot} {...glows[i]} isLite={isLite} />
              {!i && (
                <>
                  <path d={TUBES[0].line.filter((_, k) => k % 22 === 11).map(([x, y]) => `M${(x - 2).toFixed(2)} ${(y - 2).toFixed(2)}l4 4`).join("")} stroke="#E8EEF8" strokeWidth="0.9" opacity="0.75" />
                  {[-40, -48].map((x) => <path key={x} d={`M${x} 187 v7`} stroke="#0A0F1C" strokeWidth="6.4" />)}
                  <path d={dots(bulbs, 3.7)} fill="#3C4C72" />
                  {!isLite && [0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92].map((k) => <path key={k} d={dots(bulbs.filter((b) => b.on > k), 4 + 5 * k)} fill="#FFB82E" opacity="0.075" />)}
                  {bulbs.map(({ at: [x, y], on }, k) => <g key={k}><circle cx={x} cy={y} r="2.7" fill={interpolateColors(on, [0, 0.5], ["#A9B4C8", "#FFC23D"])} />{on > 0.5 && <circle cx={x} cy={y} r="2.1" fill="#FFF0BE" opacity={ramp(on, 0.55, 0.95).toFixed(3)} />}</g>)}
                  <path d={dots(bulbs, 0.9, -0.6)} fill="#fff" />
                </>
              )}
            </g>
          );
        })}
        {[[-8, 2], [200, 4]].map(([x, y], i) => t > 14 + i * 17 && <g key={x} opacity={soft(t, 14 + i * 17, 14)}><circle cx={x} cy={y - 7} r="4.4" fill="#AEB9CE" stroke={INK} strokeWidth="1.8" /><path d={`M${x - 1.8} ${y - 8.6}l3.6 3.2`} stroke={INK} strokeWidth="1.3" /></g>)}
        {t < GROWN + 14 && (
          <g opacity={1 - ramp(t, GROWN, GROWN + 14)}>
            {TUBES[0].line.filter((_, k) => k % 3 === 0).map(([x, y], k) => { const near = Math.sqrt(Math.max(0, 1 - Math.hypot(x - hotX, y - hotY) / 34)); return near > 0 && <circle key={k} cx={x} cy={y} r={3.4} fill="#FF8A1F" opacity={0.85 * near} />; })}
            <circle cx={hotX} cy={hotY} r="30" fill={`url(#${id}g1)`} />
          </g>
        )}
      </g>
      {!isLite && t > 98 && <g opacity={soft(t, 98, 18)}><Moth t={t} x={-38} y={-12} seed={1} /><Moth t={t} x={246} y={30} seed={4} /></g>}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ RoseWindow */
const STONE = { face: "#E9D9B6", light: "#FBF3DE", shade: "#C2A878", dark: "#7C6542" };
const SLABS = ["#4C5B84", "#43527B", "#56668F"];
/** Rings of the round floor: from, to (parts of its radius), number of slabs. */
const FLOOR_RINGS = [[0, 0.2, 1], [0.2, 0.42, 8], [0.42, 0.63, 12], [0.63, 0.84, 18], [0.84, 1, 30]] as const;
const shade = (hex: string, k: number) => { // k < 0 = darker, k > 0 = towards white light
  const to = k < 0 ? [10, 18, 46] : [255, 250, 232];
  return `rgb(${[1, 3, 5].map((i, j) => Math.round(mix(parseInt(hex.slice(i, i + 2), 16), to[j], Math.abs(k)))).join(",")})`;
};
const LEVELS = [-0.46, -0.22, 0, 0.2, 0.42];
/**
 * A rose window is set together pane by pane behind the object. Then the sun wanders past behind it, and in the empty part of the page
 * its coloured picture slides over a round stone floor.
 */
const RoseWindow: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.9);
  if (!isOn) return null;
  const isShort = H > W;
  const { unit, xOf, yOf, lowOf } = boardOf(size, isShort, fx.zone);
  const px = (n: number) => n / unit;
  const sun = sunAt(t);
  const built = grow(t, 0, 45);
  const room: Room = isShort ? { x: 100, horizon: Math.min(yOf(960), lowOf(1405) - px(445)), far: lowOf(1405), near: yOf(1862), half: px(488) } : { x: 100, horizon: yOf(800), far: yOf(908), near: yOf(1050), half: px(760) };
  const onFloor = (across: number, away: number) => floorPoint(room, across, away);
  const ring = (r: number) => range(73).map((i): Point => onFloor(Math.sin((i / 72) * Math.PI * 2) * r, Math.cos((i / 72) * Math.PI * 2) * r));

  // panes of the same colour and brightness share one path, in the window and on the floor
  const inWindow = new Map<string, string>();
  const onStone = GLASS.map(() => "");
  for (const pane of panesOf()) {
    const k = setIn(pane, t);
    if (k <= 0) continue;
    const near = Math.exp(-(((pane.mid[0] - sun.x) ** 2 + (pane.mid[1] - sun.y) ** 2) / 5600));
    const level = Math.min(4, Math.max(0, Math.round(4 * (sun.light * (0.42 + 0.72 * near)) + (pick(pane.bornAt, "tone") - 0.5) * 0.9)));
    const place = ([x, y]: Point): Point => { const out = 1 + (1 - k) * 0.12; return [(pane.mid[0] * out + (x - pane.mid[0]) * k), -(pane.mid[1] * out + (y - pane.mid[1]) * k)]; };
    const key = `${pane.color}/${level}`;
    inWindow.set(key, (inWindow.get(key) ?? "") + toPath(pane.shape.map(place), true) + (pane.hole ? toPath(pane.hole.map(place), true) : ""));
    if (sun.light > 0) {
      const falls = (line: Point[]) => toPath(line.map((p) => onFloor(...landsAt(p, sun))), true);
      onStone[pane.color] += falls(pane.shape) + (pane.hole ? falls(pane.hole) : "");
    }
  }
  const slabs = SLABS.map(() => "");
  let joints = "";
  FLOOR_RINGS.forEach(([from, to, n], r) => range(n).forEach((i) => {
    const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const steps = Math.max(2, Math.round(40 / n));
    const bow = (rad: number) => range(steps + 1).map((k): Point => { const a = mix(a0, a1, k / steps); return onFloor(Math.sin(a) * rad, Math.cos(a) * rad); });
    const d = toPath([...bow(to), ...(from ? bow(from).reverse() : [])], true);
    slabs[Math.floor(pick(i + r * 40, "slab") * 3)] += d;
    joints += d;
  }));
  const edge = ring(1);
  const come = grow(t, 6, 42);
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <defs>
        <radialGradient id={`${id}s`}><stop offset="0" stopColor="#FFD873" stopOpacity="0.95" /><stop offset="0.45" stopColor="#FFC445" stopOpacity="0.4" /><stop offset="1" stopColor="#FFC445" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}v`}><stop offset="0" stopColor="#FFFBEF" stopOpacity="0.8" /><stop offset="0.62" stopColor="#FFF8E4" stopOpacity="0.6" /><stop offset="0.8" stopColor="#FFF8E4" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}f`}><path d={toPath(edge, true)} /></clipPath>
        <clipPath id={`${id}r`}><circle r={ROSE.r - 5} /></clipPath>
      </defs>

      {/* the round floor with the coloured light on it */}
      <g opacity={come}>
        <path d={toPath(edge, true)} transform={`translate(0 ${px(30)})`} fill={INK} opacity="0.13" stroke={INK} strokeWidth={px(20)} />
        <path d={toPath(edge, true)} transform={`translate(0 ${px(17)})`} fill="#3E4C6E" stroke={INK} strokeWidth={px(7)} />
        <path d={toPath(edge, true)} fill={SLABS[0]} stroke={INK} strokeWidth={px(7)} />
        <g clipPath={`url(#${id}f)`}>
          {slabs.map((d, i) => <path key={i} d={d} fill={SLABS[i]} />)}
          <path d={joints} fill="none" stroke="#7485AE" strokeWidth={px(3.4)} transform={`translate(0 ${px(2.4)})`} />
          <path d={joints} fill="none" stroke="#2C3A60" strokeWidth={px(3.4)} />
          {sun.light > 0 && (
            <g opacity={sun.light}>
              {onStone.map((d, i) => (
                <g key={i} fill={GLASS[i]} stroke={GLASS[i]} fillRule="evenodd">
                  {!isLite && <path d={d} fill="none" strokeWidth={px(isShort ? 17 : 11)} opacity="0.16" />}
                  <path d={d} strokeWidth={px(isShort ? 6 : 4)} opacity="0.42" /><path d={d} stroke="none" opacity="0.88" />
                </g>
              ))}
              <path d={joints} fill="none" stroke="#1B2745" strokeWidth={px(2.6)} opacity="0.3" />
            </g>
          )}
        </g>
        <path d={toPath(ring(0.985).slice(20, 53))} fill="none" stroke="#B4C0DA" strokeWidth={px(4)} opacity="0.9" />
      </g>

      {/* the window */}
      <circle cx={ROSE.x + sun.x * 1.05} cy={ROSE.y - sun.y * 1.05} r="78" fill={`url(#${id}s)`} opacity={sun.light} />
      <g transform={`translate(${ROSE.x} ${ROSE.y}) rotate(${(-14 * (1 - built)).toFixed(2)}) scale(${((0.72 + 0.28 * built) * ROSE.scale).toFixed(3)})`} opacity={soft(t, 0, 16)}>
        <circle r={ROSE.r} fill="none" stroke={INK} strokeWidth="7" transform="translate(3 4.4)" />
        <g clipPath={`url(#${id}r)`}>
          <circle r={ROSE.r} fill="#1A2440" opacity={soft(t, 0, 16)} />
          {[...inWindow].map(([key, d]) => { const [color, level] = key.split("/").map(Number); return <path key={key} d={d} fill={shade(GLASS[color], LEVELS[level])} fillRule="evenodd" />; })}
          <circle cx={sun.x} cy={-sun.y} r="62" fill={`url(#${id}s)`} opacity={0.6 * sun.light} />
          <circle r={ROSE.r} fill={`url(#${id}v)`} opacity={soft(t, 4, 18)} />
        </g>
        {/* stone: the outer ring with its joints, light from the upper left */}
        <circle r={ROSE.r - 3.4} fill="none" stroke={INK} strokeWidth="10.6" /><circle r={ROSE.r - 3.4} fill="none" stroke={STONE.face} strokeWidth="6.6" />
        <path d={`M${-ROSE.r + 1.6} 0 A${ROSE.r - 1.6} ${ROSE.r - 1.6} 0 0 1 ${(ROSE.r - 1.6) * 0.7} ${-(ROSE.r - 1.6) * 0.7}`} fill="none" stroke={STONE.light} strokeWidth="2" />
        <path d={`M${ROSE.r - 5.4} 0 A${ROSE.r - 5.4} ${ROSE.r - 5.4} 0 0 1 ${-(ROSE.r - 5.4) * 0.7} ${(ROSE.r - 5.4) * 0.7}`} fill="none" stroke={STONE.shade} strokeWidth="2.6" />
        <path d={range(24).map((i) => { const a = ((i + 0.5) / 24) * Math.PI * 2; return `M${(Math.sin(a) * (ROSE.r - 6.6)).toFixed(2)} ${(Math.cos(a) * (ROSE.r - 6.6)).toFixed(2)}L${(Math.sin(a) * (ROSE.r - 0.2)).toFixed(2)} ${(Math.cos(a) * (ROSE.r - 0.2)).toFixed(2)}`; }).join("")} stroke={STONE.dark} strokeWidth="1.3" />
        <circle r="91.2" fill="none" stroke={INK} strokeWidth="3.4" /><circle r="91.2" fill="none" stroke={STONE.face} strokeWidth="1.5" />
      </g>

      {/* dust that drifts through the light */}
      {!isLite && sun.light > 0 && ["#E0A32A", "#B98BE0", "#4C8FE8"].map((color, c) => (
        <path key={color} fill={color} opacity={0.75 * sun.light} d={range(16).map((i) => {
          const k = i + c * 16;
          const r = px(mix(3.5, 9, pick(k, "ds") ** 2)) * (0.6 + 0.4 * Math.sin(t / 9 + k));
          const [x, y] = [xOf(mix(isShort ? 60 : 300, W - (isShort ? 60 : 300), pick(k, "dx")) + Math.sin(t / 31 + k) * 26), yOf(mix(isShort ? 1345 : 880, isShort ? 1800 : 1030, (pick(k, "dy") + t * 0.0007) % 1) + Math.cos(t / 23 + k * 2) * 14)];
          return `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0Z`;
        }).join("")} />
      ))}
    </OnObject>
  );
};

/* ------------------------------------------------------------------ LightTrails */
/** Lamps by the way they face the eye: white, gold, orange, red (see `classOf`). */
const LAMPS = [{ core: "#FFFDF2", line: "#FFE7A3", glow: "#FFCE5C" }, { core: "#FFF3C9", line: "#FFC43D", glow: "#FFB01F" }, { core: "#FFD0B8", line: "#FF6B35", glow: "#FF5A1F" }, { core: "#FFB9B4", line: "#FF2438", glow: "#FF1F35" }];
const ASPHALT = { top: "#18213C", sheen: "#27345A", side: "#8F9BB6", shade: "#6B7794" };
const ROUND_TRIP = 126; // frames until the same car comes past again
type Drawn = { lines: Point[][]; kinds: number[] };
const drawnCache = new Map<string, Drawn>();
/** The lines the lamps of a car draw along the whole road. */
const drawnOf = (name: string, road: Road, car: Car, i: number): Drawn => {
  const key = `${name}/${i}`;
  let drawn = drawnCache.get(key);
  if (!drawn) {
    const lamps = car.kind === "truck" ? [[-0.85, car.lamps], [0.85, car.lamps], [-0.95, 3.4], [0.95, 3.4]] : car.kind === "blue" ? [[-0.68, car.lamps], [0.68, car.lamps], [0, 2.3]] : [[-0.68, car.lamps], [0.68, car.lamps]];
    drawnCache.set(key, drawn = { lines: lamps.map(([off, up]) => lineOf(road, car.off + off, up)), kinds: road.spots.map((spot) => classOf(spot, car.isBack)) });
  }
  return drawn;
};
/** All light on a piece of road, sorted by colour; `run` = the cars that pass later, over the lines that are already there. */
const lightOn = (name: string, road: Road, t: number, from: number, to: number, isLite: boolean) => {
  const still = LAMPS.map(() => "");
  const run = LAMPS.map(() => "");
  const heads: { at: Point; kind: number }[] = [];
  let blink = "";
  let blue = "";
  const n = road.spots.length;
  /** Where a line has come after `g` spots, also between two of them. */
  const placeOf = (line: Point[], car: Car, g: number): Point => { const f = Math.min(n - 2, Math.max(0, Math.floor(g))); const [p, q] = [line[spotOf(car, f)], line[spotOf(car, f + 1)]]; const k = Math.min(1, g - f); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; };
  const spotOf = (car: Car, gone: number) => (car.isBack ? n - 1 - gone : gone);
  const add = (into: string[], drawn: Drawn, line: Point[], car: Car, a: number, b: number) => {
    let was = -1;
    for (let g = Math.floor(a); g < b + 1; g++) {
      const i = spotOf(car, Math.min(n - 1, g > b ? g - 1 : g));
      if (i < from || i >= to) { was = -1; continue; }
      if (road.spots[i].isPlain && g > a && g < b - 1 && i > from && i < to - 1) continue;
      const [x, y] = g < a ? placeOf(line, car, a) : g > b ? placeOf(line, car, b) : line[i];
      const kind = drawn.kinds[i];
      const p = `${x.toFixed(2)} ${y.toFixed(2)}`;
      if (kind === was) into[kind] += `L${p}`;
      else { if (was >= 0) into[was] += `L${p}`; into[kind] += `M${p}`; }
      was = kind;
    }
  };
  CARS.slice(0, isLite ? 5 : undefined).forEach((car, c) => {
    const drawn = drawnOf(name, road, car, c);
    for (let round = 0; t - car.start - round * ROUND_TRIP > 0; round++) {
      const gone = comesTo(road, name, car, t - car.start - round * ROUND_TRIP);
      const end = Math.min(n - 1, gone);
      const isGone = gone > n + 24;
      if (round && isGone) continue;
      drawn.lines.forEach((line, l) => {
        if (car.kind === "blue" && l === 2) { if (!round) for (let g = 0; g < end; g += 6) { const i = spotOf(car, g); const [x, y] = placeOf(line, car, Math.min(end, g + 2)); if (i >= from && i < to) blue += `M${line[i][0].toFixed(2)} ${line[i][1].toFixed(2)}L${x.toFixed(2)} ${y.toFixed(2)}`; } return; }
        if (!round) add(still, drawn, line, car, 0, end);
        if (!isGone) add(run, drawn, line, car, Math.min(end, Math.max(0, gone - 17)), end);
        if (car.kind === "blink" && l === 1 && !round) for (let g = 0; g < end; g += 9) { const i = spotOf(car, g); const [x, y] = placeOf(line, car, Math.min(end, g + 4)); if (i >= from && i < to) blink += `M${line[i][0].toFixed(2)} ${line[i][1].toFixed(2)}L${x.toFixed(2)} ${y.toFixed(2)}`; }
        const i = spotOf(car, Math.floor(end));
        if (end < n - 1 && l < 2 && i >= from && i < to) heads.push({ at: placeOf(line, car, end), kind: drawn.kinds[i] });
      });
    }
  });
  return { still, run, heads, blink, blue };
};
type Piece = { road: Road; from: number; to: number; wide: number };
const linePart = ({ road, from, to }: Piece, off: number, up = 0) => lineOf(road, off, up, from, to);
/** The slab of a road: underside, front face, asphalt, and ink along its edges (never across it, so pieces join without a seam). */
const RoadBody: React.FC<Piece & { thick: number }> = ({ thick, ...piece }) => {
  if (piece.to - piece.from < 2) return null;
  const { road, wide } = piece;
  const face = (up: number) => toPath([...linePart(piece, -road.half, up), ...linePart(piece, road.half, up).reverse()], true);
  const edges = (up: number) => toPath(linePart(piece, -road.half, up)) + toPath(linePart(piece, road.half, up));
  return (
    <g fill="none">
      <path d={edges(-thick)} stroke={INK} strokeWidth={wide * 2.4} />
      <path d={face(-thick)} fill={ASPHALT.shade} stroke={ASPHALT.shade} strokeWidth={wide * 0.6} />
      {[0.75, 0.5, 0.25].map((k) => <path key={k} d={face(-thick * k)} fill={ASPHALT.side} stroke={ASPHALT.side} strokeWidth={wide * 0.6} />)}
      <path d={edges(0)} stroke={INK} strokeWidth={wide * 2.4} />
      <path d={face(0)} fill={ASPHALT.top} />
    </g>
  );
};
/** Markings, guard rail and everything that shines on a piece of road. `wide` = width of a line. */
const RoadLight: React.FC<Piece & { name: string; t: number; glow: string; isLite: boolean; rail?: number }> = ({ name, t, glow, isLite, rail, ...piece }) => {
  const { road, from, to, wide } = piece;
  if (to - from < 2) return null;
  const middle = linePart(piece, 0);
  const light = lightOn(name, road, t, from, to, isLite);
  const posts = rail === undefined ? "" : toPosts(road, rail, from, to);
  return (
    <g fill="none" strokeLinecap="butt">
      <path d={toPath(middle)} stroke={ASPHALT.sheen} strokeWidth={wide * 6} opacity="0.5" />
      <path d={toPath(linePart(piece, -road.half + 0.55)) + toPath(linePart(piece, road.half - 0.55))} stroke="#DCE4F5" strokeWidth={wide * 0.75} />
      <path d={range(Math.ceil(middle.length / 6)).map((i) => toPath(middle.slice(i * 6, i * 6 + 3))).join("")} stroke="#DCE4F5" strokeWidth={wide * 0.75} />
      {light.still.map((d, k) => d && <g key={k}><path d={d} stroke={LAMPS[k].glow} strokeWidth={wide * 4.6} opacity="0.13" /><path d={d} stroke={LAMPS[k].line} strokeWidth={wide * 0.8} /></g>)}
      {light.blink && <path d={light.blink} stroke="#FF9A1F" strokeWidth={wide * 1.6} />}
      {light.blue && <><path d={light.blue} stroke="#2F8BFF" strokeWidth={wide * 4.6} opacity="0.4" /><path d={light.blue} stroke="#7FC0FF" strokeWidth={wide * 1.5} /></>}
      {light.run.map((d, k) => d && <g key={k}><path d={d} stroke={LAMPS[k].line} strokeWidth={wide * 3} opacity="0.45" /><path d={d} stroke={LAMPS[k].core} strokeWidth={wide * 1.15} /></g>)}
      {rail !== undefined && <><path d={posts} stroke={INK} strokeWidth={wide * 1.3} /><path d={toPath(linePart(piece, rail, 1))} stroke={INK} strokeWidth={wide * 2.7} /><path d={toPath(linePart(piece, rail, 1.05))} stroke="#C5CFE2" strokeWidth={wide * 1.2} /></>}
      {light.heads.map(({ at: [x, y], kind }, i) => i % 2 === 0 && <circle key={i} cx={x} cy={y} r={wide * 6.5} fill={`url(#${glow}${kind})`} />)}
      <path d={light.heads.map(({ at: [x, y] }) => `M${x.toFixed(2)} ${y.toFixed(2)}h0.01`).join("")} stroke="#FFF7E2" strokeWidth={wide * 2.8} strokeLinecap="round" />
    </g>
  );
};
const toPosts = (road: Road, off: number, from: number, to: number) => {
  const [foot, top] = [lineOf(road, off, 0, from, to), lineOf(road, off, 1, from, to)];
  return foot.map((p, i) => (i % 4 ? "" : toPath([p, top[i]]))).join("");
};
/** A street lamp on the edge of a road: it goes on when the road has reached it, its light lies on the asphalt. */
const StreetLamp: React.FC<{ road: Road; spot: number; side: number; high: number; wide: number; age: number; glow: string }> = ({ road, spot, side, high, wide, age, glow }) => {
  if (age <= 0) return null;
  const s = road.spots[spot];
  const at = (off: number, up: number) => road.place(s.x - s.dz * off * side, s.z + s.dx * off * side, s.h + up);
  const tall = grow(age, 0, 26);
  const on = soft(age, 18, 18);
  const [foot, top, arm, pool, rim] = [at(5.6, 0), at(5.6, high * tall), at(2.6, high * 1.04 * tall), at(1.6, 0), at(-2.6, 0)];
  const bend = `M${toPath([foot, top]).slice(1)}Q${top[0].toFixed(2)} ${(arm[1] - wide).toFixed(2)} ${arm[0].toFixed(2)} ${arm[1].toFixed(2)}`;
  const reach = Math.max(Math.hypot(pool[0] - rim[0], pool[1] - rim[1]), wide * 9);
  return (
    <g fill="none">
      {on > 0 && <g opacity={on}><path d={`M${arm[0].toFixed(2)} ${arm[1].toFixed(2)}L${(pool[0] - reach).toFixed(2)} ${pool[1].toFixed(2)}Q${pool[0].toFixed(2)} ${(pool[1] + reach * 0.42).toFixed(2)} ${(pool[0] + reach).toFixed(2)} ${pool[1].toFixed(2)}Z`} fill="#FFC94F" opacity="0.26" /><ellipse cx={pool[0]} cy={pool[1]} rx={reach} ry={reach * 0.27} fill="#FFD36B" opacity="0.3" /><circle cx={arm[0]} cy={arm[1]} r={wide * 9} fill={`url(#${glow}1)`} /></g>}
      <path d={bend} stroke={INK} strokeWidth={wide * 3} /><path d={bend} stroke="#7F8DAB" strokeWidth={wide * 1.2} />
      <ellipse cx={arm[0]} cy={arm[1]} rx={wide * 3.4} ry={wide * 1.8} fill={interpolateColors(on, [0, 1], ["#C5CFE2", "#FFF1C2"])} stroke={INK} strokeWidth={wide * 1.2} />
    </g>
  );
};
/**
 * Night traffic in one long exposure: a road loops round the object on pillars, a second one winds towards us through the empty part of
 * the page. Every car leaves its lamps in the picture as lines until both roads are rivers of light.
 */
const LightTrails: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.74);
  if (!isOn) return null;
  const isShort = H > W;
  const { unit, yOf, lowOf } = boardOf(size, isShort, fx.zone);
  const loop = loopRoad(isShort ? 78 : 165);
  const low = windingRoad(isShort ? { x: 100, horizon: lowOf(1130), near: yOf(1858), wide: 1.12, unit: 23 / unit, tall: 1 } : { x: 100, horizon: yOf(824), near: yOf(1066), wide: 2.9, unit: 17 / unit, tall: 0.5 });
  const lowName = `low${unit.toFixed(3)}${isShort}`;
  const n = loop.spots.length;
  const onLoop = (k: number) => Math.round(loop.cuts[1] + (k - 0.25) * 2 * (loop.cuts[2] - loop.cuts[1])); // 0 = start of the bend, 1 = once round
  const LAYS = 46;
  const laid = EASE.inOut(ramp(t, 0, LAYS)) * n;
  /** When the road has come so far (0 to 1), in frames. */
  const reachedAt = (far: number) => range(LAYS * 2).find((q) => EASE.inOut(q / 2 / LAYS) >= far) ?? LAYS * 2;
  const m = low.spots.length;
  const lowLaid = EASE.inOut(ramp(t, 4, 4 + LAYS)) * m;
  const glow = `${id}g`;
  const part = (i: number, rail: number) => { const piece = { road: loop, from: loop.cuts[i], to: Math.min(laid, loop.cuts[i + 1] + (i < 2 ? 2 : 0)), wide: 1.15 }; return <><RoadBody {...piece} thick={1.5} /><RoadLight {...piece} name={`loop${isShort}`} t={t} glow={glow} isLite={isLite} rail={rail} /></>; };
  const pillar = (i: number) => {
    const stands = EASE.camera(ramp(laid, i + 3, i + 20));
    if (stands <= 0) return null;
    const s = loop.spots[i];
    const [[x, y], [, foot]] = [loop.place(s.x, s.z, s.h), loop.place(s.x, s.z, 0)];
    const down = foot - y;
    return down > 9 && (
      <g key={i} stroke={INK} strokeWidth="2.4" opacity={stands}>
        <ellipse cx={x} cy={foot + 1} rx="12" ry="3" fill={INK} opacity="0.18" stroke="none" />
        <path d={`M${x - 11} ${y + 3} H${x + 11} L${x + 4.4} ${y + 12} V${foot} H${x - 4.4} V${y + 12} Z`} fill="#C9D2E3" /><path d={`M${x + 0.8} ${y + 11} H${x + 4} V${foot - 1.4} H${x + 0.8} Z`} fill="#94A1BC" stroke="none" />
      </g>
    );
  };
  const lampAge = (spot: number, all: number, now: number) => (now >= spot ? t - 4 - reachedAt(spot / all) / 2 : 0);
  // the winding road: far pieces first, lines get thicker towards the eye
  const cuts = range(8).map((i) => Math.round((m * i) / 7));
  const sizeAt = (i: number) => { const s = low.spots[Math.min(m - 1, i)]; return low.place(s.x + 1, s.z, 0)[0] - low.place(s.x, s.z, 0)[0]; };
  const bend = low.spots.reduce((best, s, i) => (i < m * 0.6 && low.place(s.x, s.z, 0)[0] < low.place(low.spots[best].x, low.spots[best].z, 0)[0] ? i : best), 0);
  // white posts with a black band on both sides; their reflectors light up when a car is near
  const now = CARS.slice(0, 7).filter((car) => t + 6 > car.start).map((car) => { const gone = comesTo(low, lowName, car, (t + 6 - car.start) % ROUND_TRIP); return car.isBack ? m - 1 - gone : gone; });
  const posts = range(Math.floor(m / 13)).flatMap((i) => {
    const at = i * 13 + 5;
    if (lowLaid < at) return [];
    const [s, k] = [low.spots[at], sizeAt(at) * EASE.camera(ramp(lowLaid, at, at + 9))];
    const near = Math.max(0, ...now.map((gone) => swell(0.5 + (gone - at) / 26)));
    return [-6.3, 6.3].map((off) => {
      const [x, y] = low.place(s.x - s.dz * off, s.z + s.dx * off, 0);
      const p = (dx: number, dy: number) => `${(x + dx * k).toFixed(2)} ${(y + dy * k).toFixed(2)}`;
      return { body: `M${p(-0.28, 0)}L${p(-0.24, -1.5)}L${p(0.24, -1.75)}L${p(0.28, 0)}Z`, band: `M${p(-0.24, -1.05)}L${p(0.25, -1.3)}L${p(0.25, -0.75)}L${p(-0.25, -0.5)}Z`, glare: `M${p(0, -0.95)}h0.01`, near };
    });
  });
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>{LAMPS.map(({ glow: c }, i) => <radialGradient key={i} id={`${glow}${i}`}><stop offset="0" stopColor={c} stopOpacity="0.85" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>)}</defs>
        <g opacity={soft(t, 0, 16)}>
          {(isShort ? [1.22, 1.08, 0.96] : [1.68, 1.45, 1.22, 1.08, 0.96]).map((k) => pillar(onLoop(k)))}
          {part(0, -4.6)}
          {(isShort ? [-0.13] : [-0.55, -0.13]).map((k) => <StreetLamp key={k} road={loop} spot={onLoop(k)} side={1} high={9} wide={1.1} age={lampAge(onLoop(k), n, laid)} glow={glow} />)}
          {pillar(onLoop(0.84))}
          {part(2, -4.6)}
          {(isShort ? [0.9, 1.18] : [0.9, 1.18, 1.6]).map((k) => <StreetLamp key={k} road={loop} spot={onLoop(k)} side={1} high={9} wide={1.1} age={lampAge(onLoop(k), n, laid)} glow={glow} />)}
        </g>

        <g opacity={soft(t, 4, 16)}>
          <RoadBody road={low} from={0} to={lowLaid} thick={isShort ? 0.8 : 1.9} wide={1} />
          {cuts.slice(0, -1).map((from, i) => <RoadLight key={i} name={lowName} road={low} from={from} to={Math.min(lowLaid, cuts[i + 1] + 1)} wide={sizeAt(Math.round((from + cuts[i + 1]) / 2)) * (isShort ? 0.17 : 0.2)} t={t + 6} glow={glow} isLite={isLite} />)}
          {/* red and white boards on the outside of the bend, posts with reflectors along the road */}
          {[-10, -3, 4, 11].map((step) => {
            const s = low.spots[bend + step];
            if (lowLaid < bend + step + 3) return null;
            const [k, [x, y]] = [sizeAt(bend + step) * EASE.camera(ramp(lowLaid, bend + step + 3, bend + step + 14)), low.place(s.x - s.dz * 7.6, s.z + s.dx * 7.6, 0)];
            return <g key={step} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="0.42"><path d="M0 0 V-1.4" strokeWidth="0.7" /><rect x="-1.25" y="-3.9" width="2.5" height="2.5" rx="0.2" fill="#fff" /><path d="M-0.95 -3.6 H0.1 L0.95 -2.65 L0.1 -1.7 H-0.95 L-0.1 -2.65 Z" fill="#DD1F26" stroke="none" /></g>;
          })}
          <path d={posts.map((p) => p.body).join("")} fill="#fff" stroke={INK} strokeWidth={1.6 / unit} />
          <path d={posts.map((p) => p.band).join("")} fill={INK} />
          {posts.map((p, i) => p.near > 0.02 && <path key={i} d={p.glare} stroke="#FFB52E" strokeWidth={13 / unit} opacity={(0.9 * p.near).toFixed(3)} />)}
          {(isShort ? [0.22, 0.5, 0.76] : [0.5]).map((k, i) => { const spot = Math.round(m * k); return <StreetLamp key={k} road={low} spot={spot} side={i === 1 ? -1 : 1} high={isShort ? 5.6 : 7} wide={sizeAt(spot) * 0.17} age={lampAge(spot, m, lowLaid) - 4} glow={glow} />; })}
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen * soft(t, 0, 16)}>
        {[0.345, 0.5, 0.655].map((k) => pillar(onLoop(k)))}
        {part(1, 4.6)}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Caustics */
const POOL_LEVELS = [1.18, 1.7, 2.8] as const;
const WALL_LEVELS = [1.25, 2.1] as const;
/**
 * Sunlight in a pool: small waves gather it to a net of light that runs over the tiles, and the water throws a second net up round the
 * object. A swim ring drops in and its waves bend everything.
 */
const Caustics: React.FC<SceneFx> = ({ duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.78);
  if (!isOn) return null;
  const isShort = H > W;
  const room: Room = isShort ? { x: 0.488 * W, horizon: 900 * u, far: 1420 * u, near: 1862 * u, half: 456 * u } : { x: 0.486 * W, horizon: 760 * u, far: 918 * u, near: 1050 * u, half: 800 * u };
  const [long, broad] = isShort ? [2.5, 1.9] : [5, 1.5]; // half the length and half the breadth of the pool in metres
  const strong = 0.12 + 0.88 * EASE.inOut(ramp(t, 8, 62)); // the water wakes up, the light gathers
  const sun = ramp(t, 6, 44);
  const hit: Point = isShort ? [0.35, 0.05] : [1.9, 0];
  const ring = ringAt(t, isShort ? [3.4, 0.35] : [6.6, 0.3], hit, isShort ? 1.15 : 0.35);
  const splash: Splash = { x: hit[0], z: hit[1], age: t - DROP_IN };
  /** From metres on the water (z away from us) to the page; `up` = metres above the water. */
  const at = (x: number, z: number, up = 0): Point => { const [px, py] = floorPoint(room, x / long, z / broad); const one = floorPoint(room, (x + 1) / long, z / broad)[0] - px; return [px, py - up * one]; };
  const sizeAt = (z: number) => at(1, z)[0] - at(0, z)[0];
  const rim = (k: number, up = 0) => toPath(poolEdge(k).map(([x, z]) => at(x * long, z * broad, up)), true);
  const sunk = (isShort ? 40 : 19) * u; // the floor lies deeper than the water: that much of the far wall can be seen
  const area: Area = { x0: -long * 1.12, x1: long * 1.12, z0: -broad * 1.15, z1: broad * 1.15, w: isLite ? 60 : isShort ? 92 : 128, h: isLite ? 40 : isShort ? 64 : 42 };
  const pool = netOf(area, t, strong, POOL_LEVELS, splash);
  const lines = (shapes: Point[][]) => shapes.map((l) => toPath(l.map(([x, z]) => at(x, z)), true)).join("");
  const tile = isShort ? 0.42 : 0.6;
  const seam = (points: Point[]) => toPath(points.map(([x, z]) => at(...seenAt(x, z, t, strong, splash))));
  const across = range(Math.ceil((broad * 2.2) / tile) + 1).map((j) => seam(range(isLite ? 20 : 44).map((i): Point => [mix(-long * 1.1, long * 1.1, i / (isLite ? 19 : 43)), (j - 0.5) * tile - broad * 1.1]))).join("");
  const along = range(Math.ceil((long * 2.2) / tile) + 1).map((i) => seam(range(isLite ? 10 : 20).map((j): Point => [(i - 0.5) * tile - long * 1.1, mix(-broad * 1.1, broad * 1.1, j / (isLite ? 9 : 19))]))).join("");
  const stripe = [-0.21, 0.21].map((z) => range(40).map((i): Point => [mix(-long * 0.74, long * 0.74, i / 39), z]));
  const mosaic = toPath([...stripe[0], ...stripe[1].reverse()].map(([x, z]) => at(...seenAt(x, z, t, strong, splash))), true);
  // the second net, thrown up on the wall round the object
  const wall = isShort ? { x: 0.5 * W, y: 662 * u, rx: 505 * u, ry: 368 * u } : { x: 0.5 * W, y: 400 * u, rx: 700 * u, ry: 330 * u };
  const shown = EASE.inOut(ramp(t, 34, 76));
  const side = isShort ? 1.9 : 2.5;
  const wallNet = shown > 0 && !isLite ? netOf({ x0: -side, x1: side, z0: -side * (wall.ry / wall.rx), z1: side * (wall.ry / wall.rx), w: 96, h: Math.round((96 * wall.ry) / wall.rx) }, t * 0.8 + 400, strong, WALL_LEVELS, undefined, (x, z) => 1.3 - 1.3 * Math.min(1, Math.hypot(x / side, (z * wall.rx) / (side * wall.ry))) ** 4).net : [];
  const stones = poolEdge(1.045, 40);
  const float = ring && { ...ring, water: t < DROP_IN ? 0 : waterAt(ring.x, ring.z, t, strong).h };
  const m = float ? sizeAt(float.z) : 0;
  const [fx0, fy0] = float ? at(float.x, float.z, float.up + float.water * 1.5) : [0, 0];
  const [sx, sy] = float ? at(float.x - 0.3, float.z - 0.12) : [0, 0];
  const wet = t - DROP_IN;
  // a rubber duck that rides every wave
  const duck = { x: -long * 0.56 + 0.07 * Math.sin(t / 26), z: -broad * 0.34 + 0.04 * Math.cos(t / 31) };
  const duckWater = waterAt(duck.x, duck.z, t, strong, splash);
  const duckAt = at(duck.x, duck.z, duckWater.h * 1.6);
  const duckSize = sizeAt(duck.z) * (isShort ? 0.62 : 0.5);
  const ladder = at(long * 0.62, broad * 0.8);
  const step = sizeAt(broad * 0.8) * (isShort ? 1 : 0.62);
  return (
    <Full opacity={seen}>
      <defs>
        <radialGradient id={`${id}a`}><stop offset="0" stopColor="#8FD0F2" stopOpacity="0.95" /><stop offset="0.7" stopColor="#9FD8F6" stopOpacity="0.8" /><stop offset="1" stopColor="#C5E8FA" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1C8FC4" /><stop offset="0.55" stopColor="#1FA9D2" /><stop offset="1" stopColor="#35BFDC" /></linearGradient>
        <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#CFEBFA" stopOpacity="0.75" /><stop offset="0.3" stopColor="#CFEBFA" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}c`}><path d={rim(1)} /></clipPath>
        <clipPath id={`${id}f`}><path d={rim(1)} transform={`translate(0 ${sunk})`} /></clipPath>
      </defs>

      {shown > 0 && (
        <g opacity={shown}>
          <ellipse cx={wall.x} cy={wall.y} rx={wall.rx} ry={wall.ry} fill={`url(#${id}a)`} />
          {wallNet.map((shapes, i) => <path key={i} d={shapes.map((l) => toPath(l.map(([x, z]): Point => [wall.x + (x / side) * wall.rx, wall.y - (z / side) * wall.rx]), true)).join("")} fill={i ? "#FFFFFF" : "#E3F6FF"} opacity={i ? 1 : 0.85} />)}
        </g>
      )}

      <g opacity={soft(t, 0, 16)} transform={`translate(0 ${((1 - grow(t, 0, 30)) * 90 * u).toFixed(2)})`}>
        {/* the edge of the pool: one ring of stones with a front face and a shadow */}
        <path d={rim(1.12)} transform={`translate(0 ${26 * u})`} fill={INK} opacity="0.13" />
        <path d={rim(1.1)} transform={`translate(0 ${(isShort ? 13 : 8) * u})`} fill="#B59E77" stroke={INK} strokeWidth={6 * u} />
        <path d={rim(1.1)} fill="#F1E4C8" stroke={INK} strokeWidth={6 * u} />
        <path d={rim(1.085)} fill="none" stroke="#FFFAEC" strokeWidth={3 * u} />
        <path d={stones.map(([x, z]) => { const [a, b] = [at(x * long * 0.957, z * broad * 0.957), at(x * long * 1.053, z * broad * 1.053)]; return toPath([a, b]); }).join("")} stroke="#A48B62" strokeWidth={3.4 * u} />

        <g clipPath={`url(#${id}c)`}>
          {/* far wall under water, floor with tiles, mosaic stripe, the net */}
          <path d={rim(1)} fill="#12709F" />
          <path d={range(60).map((i) => { const [x, y] = at(mix(-long * 1.05, long * 1.05, i / 59), broad); return `M${x.toFixed(2)} ${(y - 20 * u).toFixed(2)}v${120 * u}`; }).join("")} stroke="#0D5B85" strokeWidth={2.4 * u} />
          <g clipPath={`url(#${id}f)`}>
            <path d={rim(1.1)} transform={`translate(0 ${sunk})`} fill={`url(#${id}w)`} />
            <g transform={`translate(0 ${sunk * 0.6})`}>
              <path d={mosaic} fill="#12559C" />
              <path d={across + along} fill="none" stroke="#0F7FB0" strokeWidth={2.8 * u} opacity="0.75" />
              {float && t >= DROP_IN && <g fill="none" opacity={ramp(wet, 0, 10)}><ellipse cx={sx} cy={sy} rx={m * 0.6} ry={m * 0.27} stroke="#fff" strokeWidth={m * 0.07} opacity="0.65" /><ellipse cx={sx} cy={sy} rx={m * 0.43} ry={m * 0.18} stroke="#0B4E7C" strokeWidth={m * 0.24} opacity="0.62" /></g>}
              {pool.net.map((shapes, i) => <path key={i} d={lines(shapes)} fill={["#8FE6EE", "#DDFBF3", "#FFFFFF"][i]} opacity={sun * [0.5, 0.72, 0.95][i]} />)}
            </g>
          </g>
          {/* the surface: sky at the far end, glints, the rings of the splash */}
          <path d={rim(1)} fill={`url(#${id}k)`} />
          <path d={lines(pool.glints)} fill="#fff" opacity={0.6 * sun} />
          <path d={rim(1)} fill="none" stroke="#0B4A73" strokeWidth={11 * u} opacity="0.4" transform={`translate(0 ${3 * u})`} />
          {wet > 0 && wet < 70 && [0, 9, 18].map((late) => { const r = Math.max(0, wet - late) * 0.03; return r > 0 && <ellipse key={late} cx={at(...hit)[0]} cy={at(...hit)[1]} rx={r * sizeAt(hit[1])} ry={(r * sizeAt(hit[1])) * 0.42} fill="none" stroke="#fff" strokeWidth={5 * u * (1 - wet / 70)} opacity={0.8 * (1 - wet / 70)} />; })}
        </g>
        <path d={rim(1)} fill="none" stroke={INK} strokeWidth={5 * u} />

        {/* ladder: two chrome bows, their ends wobble under water */}
        {[-0.22, 0.22].map((off, i) => {
          const x = ladder[0] + off * step;
          const y = ladder[1];
          const bow = `M${x} ${y - step * 0.16} C${x - step * 0.02} ${y - step * 0.62} ${x + step * 0.02} ${y - step * 0.62} ${x + step * 0.01} ${y + step * 0.12}`;
          const under = `M${x} ${y + step * 0.12}q${(Math.sin(t / 11 + i) * 5 * u).toFixed(2)} ${step * 0.1} 0 ${step * 0.2}t0 ${step * 0.2}`;
          return <g key={off} fill="none"><path d={under} stroke="#0B4A73" strokeWidth={9 * u} opacity="0.55" /><path d={bow} stroke={INK} strokeWidth={14 * u} /><path d={bow} stroke="#C9D5E6" strokeWidth={8 * u} /><path d={bow} stroke="#fff" strokeWidth={2.6 * u} transform={`translate(${-1.8 * u} 0)`} /></g>;
        })}
      </g>

      {float && (
        <g transform={`translate(${fx0.toFixed(2)} ${fy0.toFixed(2)}) rotate(${(-float.tilt).toFixed(2)}) scale(${(m / 100).toFixed(3)})`} strokeLinejoin="round">
          <path d="M-60 3 A60 27 0 0 0 60 3 V8 A60 28 0 0 1 -60 8 Z" fill="#0B4E7C" opacity={(0.5 * soft(t, DROP_IN - 3, 14)).toFixed(3)} />
          <path d="M-60 0 A60 27 0 1 1 60 0 A60 27 0 1 1 -60 0 Z M-28 -5 A28 10.5 0 1 0 28 -5 A28 10.5 0 1 0 -28 -5 Z" fill="#F6F8FC" fillRule="evenodd" />
          {range(5).map((i) => {
            const [a0, a1] = [(i / 5) * 360 + float.turn, (i / 5) * 360 + 36 + float.turn];
            const on = (deg: number, rx: number, ry: number, dy: number) => `${(Math.cos((deg * Math.PI) / 180) * rx).toFixed(2)} ${(Math.sin((deg * Math.PI) / 180) * ry + dy).toFixed(2)}`;
            return <path key={i} d={`M${on(a0, 60, 27, 0)}${range(6).map((k) => `L${on(mix(a0, a1, (k + 1) / 6), 60, 27, 0)}`).join("")}${range(7).map((k) => `L${on(mix(a1, a0, k / 6), 28, 10.5, -5)}`).join("")}Z`} fill="#DD1F26" />;
          })}
          <path d="M-58 4 A60 27 0 0 0 58 4 A62 19 0 0 1 -58 4 Z" fill="#0A1A44" opacity="0.24" />
          <path d="M-46 -10 A48 18.5 0 0 1 14 -20.5" fill="none" stroke="#fff" strokeWidth="5" opacity="0.9" /><path d="M-28 -5 A28 10.5 0 0 1 28 -5" fill="none" stroke="#0A1A44" strokeWidth="4" opacity="0.25" />
          <path d="M-60 0 A60 27 0 1 1 60 0 A60 27 0 1 1 -60 0 Z M-28 -5 A28 10.5 0 1 0 28 -5 A28 10.5 0 1 0 -28 -5 Z" fill="none" stroke={INK} strokeWidth="4.6" />
        </g>
      )}
      {t > 4 && (
        <g transform={`translate(${duckAt[0].toFixed(2)} ${duckAt[1].toFixed(2)}) rotate(${(duckWater.gx * 32).toFixed(2)}) scale(${(duckSize / 100).toFixed(3)})`} opacity={soft(t, 4, 16)} stroke={INK} strokeWidth="4.6">
          <ellipse cx="0" cy="3" rx="37" ry="9" fill="#0B4E7C" opacity="0.5" stroke="none" />
          <path d="M-34 -10 C-46 -16 -44 -26 -36 -24 C-26 -21 -18 -22 -8 -20 C-2 -24 2 -28 2 -34 C-6 -48 8 -62 22 -56 C36 -50 34 -34 25 -27 C36 -18 34 -2 22 2 C6 7 -22 7 -30 1 C-34 -2 -35 -6 -34 -10 Z" fill="#FFC928" />
          <path d="M-32 -3 C-20 5 12 6 24 -4 C20 3 8 5 -4 5 C-20 5 -30 2 -32 -3 Z" fill="#E09A12" stroke="none" />
          <path d="M-22 -14 C-12 -20 2 -18 6 -12 C2 -4 -14 -3 -22 -14 Z" fill="#FFB20F" strokeWidth="3.4" />
          <path d="M32 -45 C40 -46 46 -43 45 -40 C44 -36 36 -35 31 -37 Z" fill="#F0701E" strokeWidth="3.4" />
          <circle cx="21" cy="-45" r="3.6" fill={INK} stroke="none" /><circle cx="22.2" cy="-46.4" r="1.2" fill="#fff" stroke="none" />
          <path d="M6 -46 C8 -52 14 -54 18 -53" fill="none" stroke="#FFF3B8" strokeWidth="3.6" />
        </g>
      )}
      {wet >= 0 && wet < 26 && (
        <path fill="#5CC4E6" stroke={INK} strokeWidth={2.6 * u} d={range(isLite ? 10 : 22).map((i) => {
          const a = (i / 22) * Math.PI * 2;
          const speed = mix(0.7, 1.7, pick(i, "sv")); // metres a second sideways, gravity pulls them back
          const s = wet / 30;
          const up = mix(2.1, 3.7, pick(i, "su")) * s - 4.905 * s * s;
          if (up < -0.02) return "";
          const [x, y] = at(hit[0] + Math.cos(a) * (0.45 + speed * s), hit[1] + Math.sin(a) * (0.45 + speed * s), up);
          const r = mix(4, 10, pick(i, "sr")) * u;
          return `M${x.toFixed(2)} ${(y - r * 1.5).toFixed(2)}q${r.toFixed(2)} ${(r * 1.2).toFixed(2)} ${r.toFixed(2)} ${(r * 1.7).toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(-2 * r).toFixed(2)} 0q0 ${(-r * 0.5).toFixed(2)} ${r.toFixed(2)} ${(-r * 1.7).toFixed(2)}Z`;
        }).join("")} />
      )}
    </Full>
  );
};

/* ------------------------------------------------------------------ MirrorBall */
const SILVER = ["#141D38", "#26345A", "#3F5180", "#6379A8", "#8FA4CB", "#BCCBE6", "#E3EBF8", "#FFFFFF"];
const mixHex = (a: string, b: string, k: number) => `rgb(${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k))).join(",")})`;
const facetColor = (f: Facet) => (f.lamp >= 0 && f.shine > 0.12 ? `L${f.lamp}${Math.min(3, Math.floor(f.shine * 4))}` : `S${Math.round(f.grey * 7)}`);
const fillOf = (key: string) => (key[0] === "S" ? SILVER[Number(key[1])] : mixHex(BALL_LAMPS[Number(key[1])].color, "#FFFFFF", [0, 0.2, 0.5, 0.85][Number(key[2])]));
/** A four-pointed glint. */
const glint = (x: number, y: number, r: number) => `M${x.toFixed(2)} ${(y - r).toFixed(2)}Q${x.toFixed(2)} ${y.toFixed(2)} ${(x + r).toFixed(2)} ${y.toFixed(2)}Q${x.toFixed(2)} ${y.toFixed(2)} ${x.toFixed(2)} ${(y + r).toFixed(2)}Q${x.toFixed(2)} ${y.toFixed(2)} ${(x - r).toFixed(2)} ${y.toFixed(2)}Q${x.toFixed(2)} ${y.toFixed(2)} ${x.toFixed(2)} ${(y - r).toFixed(2)}Z`;
/**
 * A mirror ball rises on a small stage, three coloured lamps go on one by one, it begins to turn: its spots of light wander over the page
 * and over the object. They shrink away before they reach the headline or the logo.
 */
const MirrorBall: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.9);
  if (!isOn) return null;
  const isShort = H > W;
  const { unit, xOf, yOf } = boardOf(size, isShort, fx.zone);
  const px = (n: number) => n / unit;
  const spot = isShort ? { x: 540, y: 1552, r: 180, wall: 3.4 } : { x: 368, y: 400, r: 150, wall: 5.6 };
  const rise = grow(t, 4, 36); // a gas spring lifts it
  const sway = 0.5 * Math.exp(-Math.max(0, t - TURN_AT) / 50) * Math.sin(Math.max(0, t - TURN_AT) / 16);
  const [bx, by, r] = [xOf(spot.x), yOf(spot.y + spot.r * 0.95 * (1 - rise)), px(spot.r)];
  const power = BALL_LAMPS.map(({ litAt }) => soft(t, litAt, 26));
  const { facets, spots } = ballAt(turnAt(t), power, spot.wall);
  // text and logo stay free: how much of a spot is left near them (page px)
  const text = fx.zone?.text;
  const zones = isShort ? [text ? [540, (text.top + text.bottom) / 2, text.half, (text.bottom - text.top) / 2] : [540, 1160, 470, 150], [540, 220, 262, 46]] : [[960, 790, 760, 100], [1640, 78, 200, 42]];
  const free = (x: number, y: number) => zones.reduce((k, [cx, cy, w, h]) => Math.min(k, ramp(Math.max(Math.abs(x - cx) - w, Math.abs(y - cy) - h), 34, 120)), 1);
  const spotPaths = spots.map((list) => {
    let d = "";
    list.forEach((s, i) => {
      if (isLite && i % 2) return;
      const [x, y] = [spot.x + s.mid[0] * spot.r, spot.y + s.mid[1] * spot.r];
      if (x < -90 || x > W + 90 || y < -90 || y > H + 90) return;
      const k = free(x, y) * ramp(Math.hypot(s.mid[0], s.mid[1]), 1.15, 1.7);
      if (k > 0.05) d += toPath(s.shape.map(([a, b]): Point => [xOf(spot.x + (s.mid[0] + (a - s.mid[0]) * k) * spot.r), yOf(spot.y + (s.mid[1] + (b - s.mid[1]) * k) * spot.r)]), true);
    });
    return d;
  });
  const tones = new Map<string, string>();
  for (const f of facets) { const key = facetColor(f); tones.set(key, (tones.get(key) ?? "") + toPath(f.shape.map(([x, y]): Point => [x * r, y * r]), true)); }
  const glints = facets.filter((f) => f.shine > 0.9).slice(0, 5);
  const stage = { y: yOf(spot.y + spot.r * 1.36), rx: px(spot.r * 1.5), ry: px(spot.r * 0.34) };
  const come = grow(t, 0, 24);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          {BALL_LAMPS.map(({ color }, i) => <linearGradient key={i} id={`${id}b${i}`} gradientUnits="userSpaceOnUse" x1={i === 0 ? bx - r * 2.1 : i === 1 ? bx + r * 2.1 : bx} y1={i < 2 ? stage.y : by - r * 2} x2={bx} y2={by}><stop offset="0" stopColor={color} stopOpacity="0.62" /><stop offset="1" stopColor={color} stopOpacity="0.16" /></linearGradient>)}
          <radialGradient id={`${id}s`} cx="0.36" cy="0.3" r="0.75"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.42" stopColor="#fff" stopOpacity="0" /><stop offset="0.72" stopColor="#0A1230" stopOpacity="0.12" /><stop offset="1" stopColor="#0A1230" stopOpacity="0.72" /></radialGradient>
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#33416B" /><stop offset="0.5" stopColor="#1A2443" /><stop offset="1" stopColor="#2A3862" /></linearGradient>
        </defs>
        {spotPaths.map((d, i) => d && <g key={i} fill={BALL_LAMPS[i].color} stroke={BALL_LAMPS[i].color}><path d={d} fill="none" strokeWidth={px(13)} opacity={0.2 * power[i]} /><path d={d} strokeWidth={px(3)} opacity={0.72 * power[i]} /></g>)}

        {/* stage with its rim of small lamps, the ball mirrored in the lacquer */}
        <g opacity={soft(t, 0, 16)} transform={`translate(${bx} ${stage.y}) scale(${(0.5 + 0.5 * come).toFixed(3)})`}>
          <ellipse cy={px(46)} rx={stage.rx * 1.05} ry={stage.ry * 1.04} fill={INK} opacity="0.16" />
          <path d={`M${-stage.rx} 0 V${px(36)} A${stage.rx} ${stage.ry} 0 0 0 ${stage.rx} ${px(36)} V0 Z`} fill={`url(#${id}f)`} stroke={INK} strokeWidth={px(6)} />
          <ellipse rx={stage.rx} ry={stage.ry} fill="#202C52" stroke={INK} strokeWidth={px(6)} />
          <ellipse rx={stage.rx * 0.93} ry={stage.ry * 0.91} fill="none" stroke="#4E639B" strokeWidth={px(4)} />
          {power.map((k, i) => <ellipse key={i} cx={[-0.42, 0.42, 0][i] * stage.rx} cy={[0.1, 0.1, -0.3][i] * stage.ry} rx={stage.rx * 0.42} ry={stage.ry * 0.4} fill={BALL_LAMPS[i].color} opacity={0.4 * k} />)}
          <g transform={`translate(0 ${stage.ry * 0.36}) scale(1 0.2)`} opacity="0.55">{[...tones].map(([key, d]) => key !== "S0" && key !== "S1" && <path key={key} d={d} fill={fillOf(key)} />)}</g>
          {range(17).map((i) => { const a = (Math.PI * (i + 0.5)) / 17; const on = 0.35 + 0.65 * Math.max(0, Math.cos(t / 21 - i * 0.74)) ** 2; const [x, y] = [Math.cos(a) * stage.rx * 0.985, Math.sin(a) * stage.ry * 0.985 + px(20)]; return <g key={i}><circle cx={x} cy={y} r={px(8)} fill={INK} /><circle cx={x} cy={y} r={px(5.4)} fill="#FFC94F" opacity={soft(t, 14 + i, 16) * on} /></g>; })}
        </g>
        {/* the pole and the motor that turns the ball */}
        <g stroke={INK} strokeWidth={px(5)}>
          <path d={`M${bx - px(9)} ${by + r * 0.9} V${stage.y - px(6)} H${bx + px(9)} V${by + r * 0.9} Z`} fill="#9FB0CF" />
          <path d={`M${bx - px(46)} ${stage.y + px(4)} L${bx - px(34)} ${stage.y - px(30)} H${bx + px(34)} L${bx + px(46)} ${stage.y + px(4)} Q${bx} ${stage.y + px(18)} ${bx - px(46)} ${stage.y + px(4)} Z`} fill="#55658F" />
          <path d={`M${bx - px(28)} ${stage.y - px(24)} L${bx - px(36)} ${stage.y}`} stroke="#A9B9D8" strokeWidth={px(5)} />
        </g>
        {power.map((k, i) => {
          if (i === 2) return null;
          const s = i ? 1 : -1;
          const [lx, ly] = [bx + s * r * 1.98, stage.y - px(18)];
          const a = Math.atan2(by - ly, bx - lx);
          const [sx, sy] = [-Math.sin(a), Math.cos(a)];
          return <path key={i} d={toPath([[lx + sx * px(20), ly + sy * px(20)], [bx + sx * r * 0.97, by + sy * r * 0.97], [bx - sx * r * 0.97, by - sy * r * 0.97], [lx - sx * px(20), ly - sy * px(20)]], true)} fill={`url(#${id}b${i})`} opacity={k} />;
        })}

        {/* the ball */}
        <g transform={`translate(${bx} ${by}) rotate(${sway.toFixed(2)} 0 ${r * 1.4})`}>
          <path d={`M${-px(24)} ${-r * 0.985} V${-r - px(15)} H${px(24)} V${-r * 0.985} Z`} fill="#9FB0CF" stroke={INK} strokeWidth={px(5)} />
          <circle r={r} fill="#0C142B" stroke={INK} strokeWidth={px(7)} />
          {[...tones].map(([key, d]) => <path key={key} d={d} fill={fillOf(key)} />)}
          <circle r={r} fill={`url(#${id}s)`} />
          <path d={`M${-r * 0.93} ${r * 0.2} A${r * 0.95} ${r * 0.95} 0 0 0 ${-r * 0.2} ${r * 0.93}`} fill="none" stroke={BALL_LAMPS[0].color} strokeWidth={px(9)} opacity={0.75 * power[0]} /><path d={`M${r * 0.93} ${r * 0.2} A${r * 0.95} ${r * 0.95} 0 0 1 ${r * 0.2} ${r * 0.93}`} fill="none" stroke={BALL_LAMPS[1].color} strokeWidth={px(9)} opacity={0.75 * power[1]} />
          {glints.map((f, i) => { const k = (f.shine - 0.9) * 10; return <path key={i} d={glint(f.mid[0] * r, f.mid[1] * r, px((26 + 34 * k) * Math.min(1, k * 5)))} fill="#fff" stroke={BALL_LAMPS[f.lamp].dark} strokeWidth={px(2.4)} />; })}
        </g>

        {/* two lamps on the floor, aimed at the ball */}
        {power.slice(0, 2).map((k, i) => {
          const s = i ? 1 : -1;
          const [lx, ly] = [bx + s * r * 1.98, stage.y - px(18)];
          return (
            <g key={i} transform={`translate(${lx} ${ly}) scale(${(s * come) / unit} ${come / unit})`} stroke={INK} strokeWidth="6">
              <ellipse cx="6" cy="72" rx="52" ry="9" fill={INK} opacity="0.18" stroke="none" />
              <path d="M-14 66 L8 20 L30 66" fill="none" strokeWidth="13" /><path d="M-14 66 L8 20 L30 66" fill="none" stroke="#8595B8" strokeWidth="4" />
              <g transform="rotate(27)"><path d="M-22 -30 H26 Q46 -28 46 0 Q46 28 26 30 H-22 Z" fill="#33416B" /><path d="M-16 -23 H26 Q36 -22 38 -10 H-16 Z" fill="#5B6D9C" stroke="none" /><path d="M8 -29 V29 M22 -29 V29" strokeWidth="3.6" /><path d="M-22 -36 V36" strokeWidth="11" /><ellipse cx="-27" rx="9" ry="28" fill={mixHex("#C5CFE2", BALL_LAMPS[i].color, k)} /><ellipse cx="-28" cy="-6" rx="3.6" ry="11" fill="#fff" stroke="none" opacity="0.85" /></g>
            </g>
          );
        })}
      </OnObject>
      {/* the same spots once more, thin, over the object: the light crosses it too */}
      <OnObject size={size} opacity={seen}>
        <clipPath id={`${id}o`}><rect x="0" y="-8" width="200" height="206" /></clipPath>
        <g clipPath={`url(#${id}o)`}>{spotPaths.map((d, i) => d && <path key={i} d={d} fill={mixHex(BALL_LAMPS[i].color, "#FFFFFF", 0.35)} opacity={0.36 * power[i]} />)}</g>
      </OnObject>
    </>
  );
};

/** Effects of pack 03: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack03 = { scene: { caustics: Caustics }, object: { neonSign: [NeonSign, 0], roseWindow: [RoseWindow, 0], lightTrails: [LightTrails, 0], mirrorBall: [MirrorBall, 0] } } satisfies Pack;
