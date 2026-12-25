import React, { useId } from "react";
import { interpolateColors } from "remotion";
import { EASE } from "../motion";
import { deriveZone, type SceneZone } from "../textZone";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { ballAt, type Field, FIRE, fuseAt, modeAt, recoilAt, type Scrap, scrapsAt, SHADES, smokeAt, STOP, swellAt, TONES, viewAt, worldAt } from "./pack11Cannon";
import { BEAT, CAP, capAt, type Course, DING, dropsAt, flightOf, foamAt, fogAt, type Lump, trainsAt, twistAt } from "./pack11Cork";
import { discOf, discPath } from "./pack11Disc";
import { blend, blendAlong, bump, nudge, soft, wave } from "./softMotion";
import { bigAt, farAt, glitterAt, GREAT, greatAt, type Lake, type Lantern } from "./pack11Lanterns";
import { BOING, CYCLE, FEED, flyAt, HANG, hangAt, LEAVE, OPEN, OVER, pressAt, pressedAt, rollAt, scaleAt, STRIKE, tailAt, TOUCH, type Way } from "./pack11Medal";
import { type Fan, FANS, FLIGHT, flightAt, flownAt, foldsOf, kickAt, LID, lidAt, openAt, POPS, puffsAt, rimOf, startOf, type Track, weightAt } from "./pack11Poppers";

/**
 * Celebration. Laws and numbers are in the motion file of each effect; here they are only drawn. The scene part knows
 * where the words are and plays in the lower page, the object part belongs to the hero object. Both share one clock.
 */
const fine = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${fine(x - rx)} ${fine(y)}a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(rx * 2)} 0a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(-rx * 2)} 0Z`;
const balls = (list: readonly Lump[], grow = 0, dx = 0, dy = 0) => list.map((b) => (b.r + grow > 0.2 ? ellipse(b.x + dx * b.r, b.y + dy * b.r, b.r + grow) : "")).join("");
const poly = (points: readonly (readonly [number, number])[]) => `M${points.map(([x, y]) => `${fine(x)} ${fine(y)}`).join("L")}Z`;
const LETTERS = { fontFamily: FONT.display, fontWeight: 700, textAnchor: "middle", stroke: "none" } as const;
/** Colours from side to side of something round. */
const Across: React.FC<{ id: string; stops: readonly (readonly [number, string])[]; isDown?: boolean }> = ({ id, stops, isDown }) => (
  <linearGradient id={id} x2={isDown ? 0 : 1} y2={isDown ? 1 : 0}>{stops.map(([at, color]) => <stop key={at} offset={at} stopColor={color} />)}</linearGradient>
);
const BRASS = [[0, "#B9770E"], [0.18, "#F2B632"], [0.36, "#FFF0B0"], [0.55, "#F5BC38"], [0.82, "#C98715"], [1, "#8D5A0C"]] as const;
const STEEL = [[0, "#66748F"], [0.2, "#B7C3D8"], [0.36, "#F6F9FE"], [0.6, "#A9B6CE"], [0.86, "#6D7B97"], [1, "#4B5872"]] as const;

/** The page in pixels: what is free under the words and beside them. */
const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  return { W, H, isShort, object, wordsLeft: W / 2 - text.half, wordsRight: W / 2 + text.half, wordsTop: text.top, near: text.bottom + 12, ceiling: isShort ? 268 : 24 };
};
type Page = ReturnType<typeof pageOf>;


/* ------------------------------------------------------------------ CorkPop */
/** Half the width of the bottle in mm, `y` mm below the mouth. */
const BOTTLE: [number, number][] = [[0, 14.5], [11, 15.5], [12.5, 13.6], [32, 14.4], [92, 18.6], [128, 29], [160, 40.5], [186, 44], [300, 44]];
const bottleHalf = (y: number) => {
  const i = Math.max(1, BOTTLE.findIndex(([at]) => y <= at));
  const [[y0, w0], [y1, w1]] = [BOTTLE[i - 1], BOTTLE[i]];
  const s = Math.max(0, (y - y0) / (y1 - y0));
  return y0 < 90 ? mix(w0, w1, s) : mix(w0, w1, s * s * (3 - 2 * s) * 0.4 + s * 0.6);
};
const glassPath = (from: number, to: number, part = 1, side = 0) => {
  const steps = Math.ceil((to - from) / 5);
  const at = range(steps + 1).map((i) => mix(from, to, i / steps));
  return poly([...at.map((y) => [-bottleHalf(y) * part + side, y] as const), ...at.reverse().map((y) => [bottleHalf(y) * part + side, y] as const)]);
};
const GLASS_BODY = glassPath(0, 292);
const GLASS_DARK = poly([...range(50).map((i) => [bottleHalf(60 + i * 4.7), 60 + i * 4.7] as const), ...range(50).reverse().map((i) => [bottleHalf(60 + i * 4.7) * (0.52 + 0.06 * Math.sin(i * 0.2)), 60 + i * 4.7] as const)]);
const FOIL_EDGE = range(15).map((i) => mix(1, -1, i / 14)).map((s, i) => `${fine(s * bottleHalf(84))} ${fine(82 + (i % 2 ? 4 : 0) + 7 * Math.sqrt(1 - s * s))}`).join("L");
const FOIL = `M${fine(-bottleHalf(14))} 14${range(12).map((i) => { const y = 14 + (i / 11) * 68; return `L${fine(-bottleHalf(y))} ${fine(y)}`; }).join("")}${`L${FOIL_EDGE.split("L").reverse().join("L")}`}${range(12).map((i) => { const y = 82 - (i / 11) * 68; return `L${fine(bottleHalf(y))} ${fine(y)}`; }).join("")}Z`;
const DEW = range(30).map((i) => { const y = mix(108, 205, pick(i, "kwy")); return { x: (pick(i, "kwx") * 2 - 1) * bottleHalf(y) * 0.9, y, r: mix(0.9, 2.3, pick(i, "kwr") ** 2) }; });

/** The cork, its middle where it sat in the mouth. In mm; `open` 0 to 1: once it is out it widens to a mushroom. */
const Cork: React.FC<{ open: number; id: string }> = ({ open, id }) => {
  const foot = mix(11, 15.5, open);
  const body = `M-12.5 -2L-12 6C-12 14 ${fine(-foot)} 18 ${fine(-foot)} 25Q0 29.500 ${fine(foot)} 25C${fine(foot)} 18 12 14 12 6L12.500 -2Z`;
  return (
    <g strokeWidth="2.6" stroke={INK}>
      <path d={body} fill={`url(#${id}cork)`} />
      <path d={`M${fine(-foot + 1.4)} 21Q0 25.500 ${fine(foot - 1.4)} 21`} fill="none" stroke="#9A6A36" strokeWidth="1.3" />
      <path d="M-15.500 -4C-16.500 -18 -11 -23 0 -23S16.500 -18 15.500 -4Q8 .5 0 .5T-15.500 -4Z" fill={`url(#${id}cork)`} />
      <path d="M-9 -15h2.500M-3 -9h3M4 -16h3M7 -8h2.600M-10 -7h2M0 -19h2M-7 6h3M3 9h3M-2 15h2.600M6 18h2.500M-8 19h2" stroke="#8A5B2B" strokeWidth="1.7" fill="none" />
      <path d="M-11.500 -14Q-9.500 -19 -4 -20" stroke="#FCE3B4" strokeWidth="2" fill="none" />
      <path d="M-15 -6.500Q0 -1.500 15 -6.500" stroke="#A87438" strokeWidth="1.100" fill="none" />
    </g>
  );
};
/** The wire cage in mm: standing on the cork, or as it lies after it was thrown. */
const Cage: React.FC<{ turns: number; isOff?: boolean }> = ({ turns, isOff }) => {
  const loop = Math.cos(turns * Math.PI) * 7;
  const wires = `M-13 -24C-17 -14 -16.500 4 -15.500 12M13 -24C17 -14 16.500 4 15.500 12M-4 -22.500C-5.500 -8 -5 4 -4.500 14.500M5 -22.500C6.500 -8 6 4 5.500 14.500M-15.800 11.500Q0 17.500 15.800 11.500${isOff ? "M-15.800 11.500Q0 6 15.800 11.500" : ""}`;
  return (
    <g fill="none">
      <path d={wires} stroke={INK} strokeWidth="3.6" /><path d={wires} stroke="#D7DEEA" strokeWidth="1.7" />
      <path d={`M0 15c${fine(loop * 0.4)} 3 ${fine(loop * 1.4)} 4 ${fine(loop)} 13c${fine(-loop * 0.5)} 5 ${fine(-loop * 1.5)} 5 ${fine(-loop * 2)} 0c${fine(-loop * 0.4)} -9 ${fine(loop * 0.6)} -10 ${fine(loop)} -13`} stroke={INK} strokeWidth="4" /><path d={`M0 15c${fine(loop * 0.4)} 3 ${fine(loop * 1.4)} 4 ${fine(loop)} 13c${fine(-loop * 0.5)} 5 ${fine(-loop * 1.5)} 5 ${fine(-loop * 2)} 0c${fine(-loop * 0.4)} -9 ${fine(loop * 0.6)} -10 ${fine(loop)} -13`} stroke="#EEF2F8" strokeWidth="1.8" />
    </g>
  );
};
/** The metal cap with a star, a disc in space. `r` in pixels. */
const CrownCap: React.FC<{ x: number; y: number; r: number; normal: readonly [number, number, number] }> = ({ x, y, r, normal }) => {
  const disc = discOf(normal, 0.62);
  const star = range(10).map((i) => { const a = (i / 10) * Math.PI * 2; const q = r * (i % 2 ? 0.24 : 0.56); return `${fine(Math.cos(a) * q)} ${fine(Math.sin(a) * q)}`; }).join("L");
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`}>
      <path d={discPath(disc, r, disc.side[0] * r * 0.16, disc.side[1] * r * 0.16)} fill="#8D5A0C" stroke={INK} strokeWidth="5" />
      <path d={discPath(disc, r)} fill={disc.facing > 0 ? "#DD2B2F" : "#CBD3E0"} stroke={INK} strokeWidth="4.5" />
      <path d={discPath(disc, r * 0.8)} fill="none" stroke={disc.facing > 0 ? "#FFC53D" : "#8693AB"} strokeWidth="2.6" />
      {disc.facing > 0 && <g transform={`rotate(${fine(disc.angle)}) scale(1 ${disc.ry.toFixed(3)})`}><path d={`M${star}Z`} fill="#FFD766" /></g>}
    </g>
  );
};

/** One cube of ice: a six-cornered outline and its three faces. */
const cubeAt = (x: number, y: number, s: number, a: number) => {
  const spin = (px: number, py: number) => [x + (px * Math.cos(a) - py * Math.sin(a)) * s, y + (px * Math.sin(a) + py * Math.cos(a)) * s] as const;
  const [top, left, right, low, mid, lowLeft, lowRight] = [spin(0, -1), spin(-0.92, -0.5), spin(0.92, -0.5), spin(0, 1.04), spin(0, 0), spin(-0.86, 0.55), spin(0.86, 0.55)];
  return { whole: poly([top, right, lowRight, low, lowLeft, left]), up: poly([top, right, mid, left]), shade: poly([mid, right, lowRight, low]), edge: `M${fine(mix(left[0], mid[0], 0.25))} ${fine(mix(left[1], mid[1], 0.25) + s * 0.25)}L${fine(mix(lowLeft[0], low[0], 0.2))} ${fine(mix(lowLeft[1], low[1], 0.2) - s * 0.2)}` };
};
const ICE = [[-128, -6, 31, 0.3], [-92, -24, 32, -0.5], [-44, -20, 28, 0.9], [98, -30, 35, 0.2], [134, -6, 30, -0.7], [64, -14, 30, 0.6], [-112, 16, 30, 1.1], [-64, 22, 31, 0.1], [2, 30, 28, -0.4], [54, 27, 29, 0.8], [106, 14, 31, -0.2], [-28, 32, 24, 0.4]].map(([x, y, s, a]) => cubeAt(x, y, s, a));
/** The tin tub, 0, 0 = middle of its foot. `Back` stands behind the bottle, `Front` before it. */
const TUB = { high: 128, top: 170, foot: 138, lip: 32 };
const TubBack: React.FC<{ id: string }> = ({ id }) => (
  <g stroke={INK} strokeWidth="6" transform={`translate(0 ${-TUB.high})`}>
    <path d={ellipse(0, 0, TUB.top + 6, TUB.lip + 4)} fill={`url(#${id}steel)`} />
    <path d={ellipse(0, 3, TUB.top - 6, TUB.lip - 5)} fill="#51607E" strokeWidth="3" />
    <g strokeWidth="4"><path d={ICE.slice(0, 6).map((c) => c.whole).join("")} fill="#BFDDF6" /><path d={ICE.slice(0, 6).map((c) => c.up).join("")} fill="#F4FBFF" stroke="none" /><path d={ICE.slice(0, 6).map((c) => c.shade).join("")} fill="#8FBDE4" stroke="none" /><path d={ICE.slice(0, 6).map((c) => c.edge).join("")} stroke="#FFFFFF" fill="none" /></g>
  </g>
);
const TubFront: React.FC<{ id: string; glow: number }> = ({ id, glow }) => {
  const side = (y: number) => mix(TUB.top, TUB.foot, y / TUB.high);
  const band = (y: number) => `M${fine(-side(y))} ${y}Q0 ${y + TUB.lip * 1.75} ${fine(side(y))} ${y}`;
  const body = `M${-TUB.top} 0Q0 ${TUB.lip * 1.9} ${TUB.top} 0L${TUB.foot} ${TUB.high}Q0 ${TUB.high + TUB.lip * 1.5} ${-TUB.foot} ${TUB.high}Z`;
  return (
    <g stroke={INK} strokeWidth="6" transform={`translate(0 ${-TUB.high})`}>
      <clipPath id={`${id}ice`}><path d={`M${-TUB.top + 5} -90H${TUB.top - 5}V0Q0 ${TUB.lip * 1.9} ${-TUB.top + 5} 0Z`} /></clipPath>
      <g strokeWidth="4" clipPath={`url(#${id}ice)`}><path d={ICE.slice(6).map((c) => c.whole).join("")} fill="#C9E4FA" /><path d={ICE.slice(6).map((c) => c.up).join("")} fill="#FFFFFF" stroke="none" /><path d={ICE.slice(6).map((c) => c.shade).join("")} fill="#96C3E8" stroke="none" /><path d={ICE.slice(6).map((c) => c.edge).join("")} stroke="#FFFFFF" strokeWidth="5" fill="none" /></g>
      <path d={body} fill={`url(#${id}steel)`} />
      {/* crystals of the zinc, two pressed rings, the mirrored cloth */}
      <path d={range(26).map((i) => { const y = mix(22, 112, pick(i, "kzy")); const x = (pick(i, "kzx") * 2 - 1) * side(y) * 0.86; const r = mix(6, 14, pick(i, "kzr")); return poly(range(5).map((q) => { const a = (q / 5) * 6.283 + i; const w = r * mix(0.6, 1.1, pick(i * 5 + q, "kzq")); return [x + Math.cos(a) * w, y + 18 * (1 - (x / side(y)) ** 2) + Math.sin(a) * w * 0.8] as const; })); }).join("")} fill="#FFFFFF" opacity="0.2" stroke="none" />
      <path d={`${band(36)}${band(92)}`} fill="none" stroke="#56647F" strokeWidth="9" /><path d={`${band(33)}${band(89)}`} fill="none" stroke="#F4F8FF" strokeWidth="3.500" opacity="0.8" />
      <path d={`M${-TUB.foot - 1} ${TUB.high - 14}Q0 ${TUB.high + TUB.lip * 1.3} ${TUB.foot + 1} ${TUB.high - 14}L${TUB.foot} ${TUB.high}Q0 ${TUB.high + TUB.lip * 1.5} ${-TUB.foot} ${TUB.high}Z`} fill="#3E6FCB" opacity="0.4" stroke="none" />
      <path d={`M${-TUB.top + 32} 34L${-TUB.top + 48} 104`} stroke="#FFFFFF" strokeWidth="11" opacity="0.75" fill="none" />
      <path d={`M${TUB.top * 0.42} 36L${TUB.top * 0.38} 116`} stroke="#8FD0A8" strokeWidth="20" opacity={0.16 + glow * 0.1} fill="none" />
      {/* the rolled lip and the handles */}
      <path d={`M${-TUB.top - 6} 0Q0 ${TUB.lip * 2.05} ${TUB.top + 6} 0`} fill="none" strokeWidth="17" /><path d={`M${-TUB.top - 6} 0Q0 ${TUB.lip * 2.05} ${TUB.top + 6} 0`} fill="none" stroke="#C6D1E3" strokeWidth="8" /><path d={`M${-TUB.top + 20} 11Q-40 33 30 34`} fill="none" stroke="#FFFFFF" strokeWidth="3.500" />
      {[-1, 1].map((s) => <g key={s} transform={`translate(${s * (TUB.top - 5)} 26) scale(${s} 1)`}><path d="M0 -8C34 -16 40 32 2 38" fill="none" strokeWidth="15" /><path d="M0 -8C34 -16 40 32 2 38" fill="none" stroke="#C0902F" strokeWidth="7" /><path d={ellipse(-3, -8, 7) + ellipse(-3, 38, 7)} fill="#DCE4F0" strokeWidth="4" /></g>)}
    </g>
  );
};

/** A cloth in blue checks on a table seen from above: `back` and `front` edge, then it hangs down in folds. The checks (0 to 1) come when it is nearly still: moving fast they would flicker. */
const CheckedTable: React.FC<{ page: Page; back: number; front: number; id: string; checks: number }> = ({ page, back, front, id, checks }) => {
  const { W, H } = page;
  const vanish = back - (front - back) * 1.7;
  const xAt = (x: number, y: number) => W / 2 + (x - W / 2) * ((y - vanish) / (front - vanish));
  const wide = 74;
  const columns = range(Math.ceil((W * 1.7) / wide / 2)).map((i) => W / 2 + (i - Math.ceil((W * 1.7) / wide / 4)) * wide * 2 + 20);
  const rows = range(7).map((i) => { const near = 1 / mix(1 / (back - vanish), 1 / (front - vanish), i / 7); const next = 1 / mix(1 / (back - vanish), 1 / (front - vanish), (i + 0.5) / 7); return [vanish + near, vanish + next] as const; });
  const hem = `M-12 ${front}H${W + 12}V${H + 20}H-12Z`;
  return (
    <g>
      <path d={`M-12 ${back}H${W + 12}V${H + 20}H-12Z`} fill="#F7F9FF" stroke={INK} strokeWidth="6" />
      <g fill="#2F6BDB" opacity={checks.toFixed(3)}>
        <path d={columns.map((x) => poly([[xAt(x, back), back], [xAt(x + wide, back), back], [x + wide, front], [x, front]])).join("")} opacity="0.34" />
        <path d={rows.map(([a, b]) => `M-12 ${fine(a)}H${W + 12}V${fine(b)}H-12Z`).join("")} opacity="0.34" />
        <path d={columns.map((x) => `M${x} ${front}h${wide}V${H + 20}h${-wide}Z`).join("")} opacity="0.42" />
        <path d={range(2).map((i) => `M-12 ${front + 22 + i * 74}H${W + 12}v37H-12Z`).join("")} opacity="0.34" />
      </g>
      <path d={hem} fill={`url(#${id}hang)`} />
      <path d={range(14).map((i) => { const x = (i / 13) * W + (pick(i, "kfd") - 0.5) * 40; return `M${fine(x)} ${front + 6}Q${fine(x + 12)} ${front + 40} ${fine(x + 5)} ${H + 10}h20Q${fine(x + 24)} ${front + 40} ${fine(x)} ${front + 6}Z`; }).join("")} fill="#17357F" opacity="0.2" />
      <path d={`M-12 ${front}H${W + 12}`} stroke="#FFFFFF" strokeWidth="7" /><path d={`M-12 ${front + 5}H${W + 12}`} stroke="#17357F" strokeWidth="2.500" opacity="0.5" />
    </g>
  );
};

/** A gerbera round 0, 0: two rows of petals and a dark heart. */
const petalsOf = (n: number, r: number, wide: number, seed: number) => range(n).map((i) => { const a = (i / n) * Math.PI * 2 + seed; const long = r * mix(0.9, 1.06, pick(i + seed * 100, "kpt")); const [c, s] = [Math.cos(a), Math.sin(a)]; const at = (q: number, w: number) => `${fine(c * q - s * w)} ${fine(s * q + c * w)}`; return `M${at(r * 0.16, 0)}C${at(long * 0.5, -wide)} ${at(long, -wide)} ${at(long, 0)}C${at(long, wide)} ${at(long * 0.5, wide)} ${at(r * 0.16, 0)}Z`; }).join("");
const Gerbera: React.FC<{ x: number; y: number; r: number; seed: number; tones: readonly [string, string, string]; flat: number; turn: number }> = ({ x, y, r, seed, tones, flat, turn }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(turn)}) scale(1 ${flat})`} stroke={INK}>
    <path d={petalsOf(12, r, r * 0.25, seed)} fill={tones[1]} strokeWidth="3.500" />
    <path d={petalsOf(11, r * 0.74, r * 0.19, seed + 0.2)} fill={tones[0]} strokeWidth="2.500" />
    <path d={petalsOf(18, r * 0.42, r * 0.06, seed)} fill={tones[2]} stroke="none" />
    <path d={ellipse(0, 0, r * 0.22)} fill="#4A2A1E" strokeWidth="2.500" /><path d={range(9).map((i) => ellipse(Math.cos(i * 2.4) * r * 0.05 * Math.sqrt(i), Math.sin(i * 2.4) * r * 0.05 * Math.sqrt(i), r * 0.024)).join("")} fill="#F2B632" stroke="none" />
  </g>
);
const BUNCH = [
  { x: -112, y: -226, r: 62, flat: 0.88, turn: -24, tones: ["#FF8A7E", "#E2433F", "#FFD0C4"] },
  { x: 110, y: -238, r: 62, flat: 0.86, turn: 22, tones: ["#FFD35C", "#F0A21C", "#FFF1BE"] },
  { x: -52, y: -312, r: 48, flat: 0.9, turn: -10, tones: ["#8FB4FF", "#3E6FDB", "#DCE8FF"] },
  { x: 40, y: -318, r: 60, flat: 0.94, turn: 6, tones: ["#FFFFFF", "#D5DEF0", "#FFE9A8"] },
  { x: 52, y: -178, r: 52, flat: 0.78, turn: 12, tones: ["#FF9EC0", "#DC4E86", "#FFD9E6"] },
  { x: -24, y: -204, r: 58, flat: 0.8, turn: -6, tones: ["#FFB45C", "#E77A1E", "#FFE2B4"] },
] as const;
/** Flowers in a jar, 0, 0 = middle of its foot; `push` = how far the air pushes them to the right. */
const Bunch: React.FC<{ id: string; t: number; push: number }> = ({ id, t, push }) => {
  const heads = BUNCH.map((f, i) => { const s = Math.sin(t * 0.045 + i * 1.8) * 4 + push * (0.7 + 0.2 * i); return { ...f, x: f.x + s, y: f.y + s * s * 0.006, seed: i, turn: f.turn + s * 0.5 }; });
  const stems = heads.map((f, i) => `M${fine((i - 2.5) * -9)} -14Q${fine((i - 2.5) * 7)} -110 ${fine(f.x)} ${fine(f.y + f.r * 0.2)}`).join("");
  const leaf = (x: number, y: number, a: number, k: number) => { const s = push * 0.4 + Math.sin(t * 0.05 + x) * 2; return <g key={`${x}`} transform={`translate(${x} ${y}) rotate(${fine(a + s)}) scale(${k})`}><path d="M0 0C-26 -26 -24 -74 0 -104C24 -74 26 -26 0 0Z" fill="#3F9A54" stroke={INK} strokeWidth="4" /><path d="M0 -4C20 -28 20 -72 0 -98Z" fill="#2B7741" /><path d="M0 -4V-88" stroke="#9BD8A0" strokeWidth="2.500" fill="none" /></g>; };
  const jar = "M-52 -118Q-60 -108 -60 -92L-56 -14Q-55 0 -40 0H40Q55 0 56 -14L60 -92Q60 -108 52 -118Z";
  return (
    <g>
      <path d={stems} fill="none" stroke={INK} strokeWidth="13" /><path d={stems} fill="none" stroke="#5DB163" strokeWidth="6.500" />
      {/* small white filler between the big flowers */}
      <path d={range(7).map((i) => { const a = -2.75 + i * 0.4; const s = push * 0.6 + Math.sin(t * 0.05 + i) * 3; return `M0 -110Q${fine(Math.cos(a) * 90)} ${fine(-190 + Math.sin(a) * 60)} ${fine(Math.cos(a) * 158 + s)} ${fine(-196 + Math.sin(a) * 158)}`; }).join("")} fill="none" stroke="#3F8A4C" strokeWidth="4" />
      <path d={range(28).map((i) => { const a = -2.75 + Math.floor(i / 4) * 0.4; const s = push * 0.6 + Math.sin(t * 0.05 + Math.floor(i / 4)) * 3; const r = 158 - (i % 4) * 13; return ellipse(Math.cos(a) * r + s + (i % 2 ? 9 : -8), -196 + Math.sin(a) * r - 4 + (i % 4) * 3, 7.5); }).join("")} fill="#FFFFFF" stroke={INK} strokeWidth="3" />
      {leaf(-30, -110, -58, 0.95)}{leaf(34, -112, 62, 0.9)}{leaf(-62, -150, -30, 0.8)}{leaf(66, -164, 34, 0.75)}
      <path d={jar} fill="#CFE8F8" fillOpacity="0.72" stroke={INK} strokeWidth="6" />
      <path d="M-58 -78Q0 -66 58 -78L55 -14Q54 -3 40 -3H-40Q-54 -3 -55 -14Z" fill="#8CC4EA" opacity="0.62" /><path d={ellipse(0, -77, 58, 9)} fill="#DDF1FC" opacity="0.9" />
      <path d={range(9).map((i) => ellipse(-44 + i * 11, -18 - pick(i, "kjb") * 50, 2.6)).join("")} fill="#FFFFFF" opacity="0.9" />
      <path d="M-46 -100L-43 -22" stroke="#FFFFFF" strokeWidth="8" opacity="0.85" /><path d="M46 -98L44 -40" stroke="#5F98C4" strokeWidth="5" opacity="0.6" />
      <path d="M-58 -112Q0 -98 58 -112L56 -96Q0 -83 -56 -96Z" fill={`url(#${id}red)`} stroke={INK} strokeWidth="4" /><path d="M14 -96C44 -84 46 -56 30 -44M14 -96C0 -78 4 -52 -8 -42" stroke={INK} strokeWidth="11" fill="none" /><path d="M14 -96C44 -84 46 -56 30 -44M14 -96C0 -78 4 -52 -8 -42" stroke="#E2433F" strokeWidth="5" fill="none" /><path d={`${ellipse(14, -97, 10, 8)}M12 -98C-10 -122 -28 -102 12 -96M16 -98C38 -122 54 -100 16 -96`} fill="#EE5A55" stroke={INK} strokeWidth="4" />
      {heads.map((f) => <Gerbera key={f.seed} {...f} />)}
    </g>
  );
};
/** A bell as it stands on a hotel desk, 0, 0 = middle of its foot. */
const DeskBell: React.FC<{ id: string; t: number; ding: number }> = ({ id, t, ding }) => {
  const press = nudge(t - ding + 3, 9) * 8;
  const sways = wave(t - ding, 46, 24) * 1.3;
  return (
    <g stroke={INK} strokeWidth="5">
      <path d="M-66 -14Q-66 2 0 4T66 -14L58 -26H-58Z" fill="#2A3552" /><path d="M-54 -18Q0 -6 54 -18" stroke="#6C7CA4" strokeWidth="4" fill="none" />
      <g transform={`rotate(${fine(sways)} 0 -24)`}>
        <path d="M-60 -24C-62 -70 -30 -88 0 -88S62 -70 60 -24Q0 -8 -60 -24Z" fill={`url(#${id}brass)`} />
        <path d="M-57 -32Q0 -16 57 -32" stroke="#8D5A0C" strokeWidth="3.500" fill="none" />
        <path d="M-42 -44C-40 -64 -28 -74 -14 -78L-10 -70C-22 -64 -31 -54 -32 -40Z" fill="#FFFFFF" stroke="none" opacity="0.92" /><path d="M34 -60Q46 -48 47 -34" stroke="#FFF0B0" strokeWidth="5" fill="none" />
      </g>
      <g transform={`translate(0 ${fine(press)})`}><path d="M-6 -100h12v14h-12Z" fill="#7E8CA8" /><path d={ellipse(0, -103, 17, 8)} fill="#EEF2F8" /></g>
      {/* the sound: three arcs that widen on both sides */}
      {t >= ding && range(3).map((i) => { const age = (t - ding - i * 10) / 46; if (age <= 0 || age >= 1) return null; const r = 74 + 46 * EASE.out(age); return <path key={i} d={[-1, 1].map((s) => `M${fine(s * r * 0.8)} ${fine(-56 - r * 0.6)}Q${fine(s * r * 1.16)} ${fine(-56 - r * 0.12)} ${fine(s * r * 1.04)} ${fine(-56 + r * 0.24)}`).join("")} fill="none" stroke="#E08A12" strokeWidth={fine(7 * Math.sin(Math.PI * age))} opacity={soft(Math.sin(Math.PI * age), 0, 0.3).toFixed(3)} />; })}
    </g>
  );
};
/** A folded card that stands on the table and a pen before it. */
const SignedCard: React.FC = () => (
  <g stroke={INK} strokeWidth="5">
    <path d="M78 0L98 -20L70 -112L52 -108Z" fill="#B9C5DC" />
    <path d="M-86 0L-66 -112Q0 -118 66 -112L86 0Q0 6 -86 0Z" fill="#FFFFFF" /><path d="M-73 -12L-57 -100Q0 -105 57 -100L73 -12Q0 -7 -73 -12Z" fill="none" stroke="#FFC53D" strokeWidth="4" />
    <text x="0" y="-52" fontSize="40" fill={INK} {...LETTERS}>Geschafft!</text>
    <path d="M-30 -30l11 11l22 -23" fill="none" stroke="#22A05A" strokeWidth="8" /><path d="M14 -24q8 -10 14 0t14 -2" fill="none" stroke="#1F6FEB" strokeWidth="4" />
  </g>
);

const courseOf = (page: Page) => {
  const { isShort, W, H, near } = page;
  const desk = isShort ? { back: H - 330, front: H - 62 } : { back: Math.max(near + 34, H - 186), front: H - 34 };
  const foot = isShort ? H - 112 : H - 48; // where the tub stands
  const lean = isShort ? 0.21 : 0.27;
  const m = Math.min(1.9, isShort ? (foot - 24 - near - 34) / (300 * Math.cos(lean)) : 1.32); // pixels per mm
  const mouth = { x: Math.max(66, page.wordsLeft * (isShort ? 0.86 : 0.42)), y: foot - 24 - 292 * m * Math.cos(lean) };
  const wallX = 15 * m;
  const wall = { x: wallX, y: Math.max(page.ceiling + 190, Math.min(page.wordsTop - 24, mouth.y - (mouth.x - wallX) / Math.tan(lean))) }; // above the words, or it would fly through them
  const tubX = mouth.x + Math.sin(lean) * 292 * m;
  const bellX = Math.min(W - 74, Math.max(page.wordsRight + 34, W - 170));
  const bellY = desk.back + (desk.front - desk.back) * 0.42;
  const course: Course = { mouth, lean, wall, top: page.ceiling + 44, bell: { x: bellX, y: bellY - 108 - 24 * m }, floor: desk.front - 24 - 13 * m, rest: tubX + (isShort ? 300 : 540), hop: isShort ? 1 : 0.3 };
  return { desk, foot, m, lean, tubX, bellY, course, k: isShort ? 1 : 0.92 };
};
/** A bottle in a tub of ice is opened: the wire, the cork that creeps, the pop; the cork goes round the page and rings a bell. */
export const CorkTable: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { desk, foot, m, lean, tubX, bellY, course, k } = courseOf(page);
  const flight = flightOf(course);
  const cork = flight.at(t);
  const isOut = t > BEAT.pop;
  const up = (1 - soft(t, 0, 44)) * (H - page.near);
  const kick = nudge(t - BEAT.pop, 13);
  const rests = (-lean * 180) / Math.PI;
  const inBottle = `translate(${fine(course.mouth.x)} ${fine(course.mouth.y + kick * 4)}) rotate(${fine(rests + kick * 1.1)}) scale(${m.toFixed(3)})`;
  const air = nudge(t - BEAT.pop - 5, 26) * 19 + wave(t - BEAT.pop - 40, 96, 60) * 5 + nudge(t - flight.ding - 3, 18) * 5; // the bang moves the flowers
  // the cork is drawn behind the glass until it has left the neck
  const away = Math.hypot(cork.x - course.mouth.x, cork.y - course.mouth.y) / m; // mm
  const isFree = isOut && away > 34;
  const corkDrawing = <g transform={`translate(${fine(cork.x)} ${fine(cork.y)}) rotate(${fine(cork.angle)}) scale(${m.toFixed(3)})`}><Cork open={soft(away, 20, 90)} id={id} /></g>;
  const foam = foamAt(t, bottleHalf);
  const fog = isLite ? [] : fogAt(t).map((p) => ({ x: p.x * 24, y: -p.y * 27, r: p.r * 27 * p.thick }));
  const level = 60 + 22 * soft(t, BEAT.pop, BEAT.drain); // some of it is lost as foam
  const bubbles = trainsAt(t, bottleHalf, level);
  const drops = dropsAt(t, Math.min(520, course.mouth.y - page.object.y));
  const capTo = page.isShort ? { x: W * 0.5, y: desk.front - 46 } : { x: tubX + 96, y: desk.front - 16 }; // on 16:9 straight down, or it would cross the words
  const wireTo = capTo.x + (page.isShort ? 118 : 84);
  const capFrom = { x: course.mouth.x - Math.sin(lean) * 26 * m, y: course.mouth.y - 26 * m };
  const cap = capAt(t, capFrom, capTo);
  const cageGo = soft(t, BEAT.off - 2, BEAT.off + 54);
  const puddle = soft(t, BEAT.foam + 50, BEAT.drain + 70);
  const trail = isOut ? range(Math.ceil((Math.min(t, flight.ding) - BEAT.pop) / 1.5)).map((i) => flight.at(BEAT.pop + 1 + i * 1.5)) : [];
  const trailSeen = 1 - soft(t, flight.ding + 6, flight.ding + 60);
  const jet = soft(t, BEAT.pop - 1, BEAT.pop + 11) * (1 - soft(t, BEAT.pop + 13, BEAT.pop + 38));
  const wallHit = ramp(t, BEAT.wall - 2, BEAT.wall + 38);
  const shadow = (x: number, y: number, rx: number, ry: number) => <path d={ellipse(x, y, rx, ry)} fill="#17357F" opacity="0.24" />;
  const corkHigh = Math.max(0, course.floor - cork.y);
  return (
    <Full opacity={seen}>
      <defs>
        <Across id={`${id}brass`} stops={BRASS} /><Across id={`${id}steel`} stops={STEEL} />
        <Across id={`${id}cork`} stops={[[0, "#F0C78A"], [0.4, "#E2AE68"], [1, "#B47B3C"]]} />
        <Across id={`${id}red`} stops={[[0, "#F0625C"], [1, "#B9252B"]]} />
        <Across id={`${id}glass`} stops={[[0, "#1C5A38"], [0.14, "#4DA96C"], [0.3, "#2F8450"], [0.62, "#1F6540"], [1, "#0F3B26"]]} />
        <Across id={`${id}juice`} stops={[[0, "#6FA83E"], [0.25, "#BFCF52"], [0.55, "#8DB043"], [1, "#3E6E2C"]]} />
        <Across id={`${id}hang`} isDown stops={[[0, "#C3D3F6"], [0.4, "#7F9CE0"], [1, "#5B7CCB"]]} />
      </defs>
      {/* the way of the cork, as it is drawn in comics */}
      {trail.length > 1 && <path d={trail.map((p, i) => `${i ? "L" : "M"}${fine(p.x)} ${fine(p.y)}`).join("")} fill="none" stroke="#7C93C2" strokeWidth="6" strokeDasharray="1 19" opacity={trailSeen.toFixed(2)} />}
      {/* it bounces off the edge of the page */}
      {wallHit > 0 && wallHit < 1 && <path d={range(7).map((i) => { const a = (-75 + i * 25) * (Math.PI / 180); const [r0, r1] = [26 + 50 * EASE.out(wallHit), 26 + 84 * EASE.out(Math.min(1, wallHit * 1.4))]; return `M${fine(Math.cos(a) * r0)} ${fine(course.wall.y + Math.sin(a) * r0)}L${fine(Math.cos(a) * r1)} ${fine(course.wall.y + Math.sin(a) * r1)}`; }).join("")} stroke="#E08A12" strokeWidth={fine(8 * Math.sin(Math.PI * wallHit))} opacity={soft(Math.sin(Math.PI * wallHit), 0, 0.3).toFixed(3)} fill="none" />}
      <g transform={`translate(0 ${fine(up)})`}>
        <g opacity="1">
          <CheckedTable page={page} back={desk.back} front={desk.front} id={id} checks={soft(t, 22, 48)} />
          {shadow(tubX + 34, foot + 8, 190 * k, 34 * k)}
          {/* what runs over makes the cloth wet */}
          {puddle > 0 && <g transform={`translate(${fine(tubX + 40 * k)} ${fine(foot + 14)}) scale(${fine(puddle * 100)} ${fine(puddle * 100)}) scale(.01)`}><path d="M-190 4C-196 -16 -120 -26 -40 -24C60 -32 180 -26 196 -4C214 10 180 24 130 22C100 34 50 26 0 30C-60 38 -90 24 -130 26C-170 24 -186 16 -190 4Z" fill="#5E8FE0" opacity="0.5" /><path d="M-150 14Q-60 28 40 20" stroke="#FFFFFF" strokeWidth="5" fill="none" opacity="0.8" /></g>}
          {/* flowers, card and bell */}
          <g transform={`translate(${fine(page.isShort ? W * 0.7 : W - 78)} ${fine(desk.back + (page.isShort ? 60 : 44))}) scale(${page.isShort ? Math.min(1, (desk.back + 60 - page.near - 6) / 388).toFixed(3) : 0.8})`}>{shadow(34, 2, 84, 15)}<Bunch id={id} t={t} push={air} /></g>
          <g transform={`translate(${fine(page.isShort ? W * 0.475 : W * 0.29)} ${fine(desk.back + (page.isShort ? 104 : 96))}) rotate(-3) scale(${page.isShort ? 1.12 : 0.84})`}>{shadow(16, 4, 104, 14)}<SignedCard /></g>
          <g transform={`translate(${fine(course.bell.x)} ${fine(bellY)})`}>{shadow(18, -2, 82, 17)}<DeskBell id={id} t={t} ding={flight.ding} /></g>
        </g>
        {/* the tub, the bottle in it and its ice */}
        <g transform={`translate(${fine(tubX)} ${fine(foot)}) scale(${k})`}><TubBack id={id} /></g>
        {!isFree && corkDrawing}
        <g transform={inBottle}>
          <path d={GLASS_BODY} fill={`url(#${id}glass)`} stroke={INK} strokeWidth="4" />
          <path d={glassPath(level, 288, 0.84)} fill={`url(#${id}juice)`} opacity="0.62" />
          <path d={ellipse(0, level, bottleHalf(level) * 0.84, 2.6)} fill="#E4EFA0" opacity="0.8" />
          {bubbles.length > 0 && <><path d={balls(bubbles)} fill="#F6FFD8" /><path d={balls(bubbles, -0.5, 0.2, 0.2)} fill="#A9CB5A" /></>}
          <path d={GLASS_DARK} fill="#0C2E1D" opacity="0.34" />
          <path d={`M${fine(-bottleHalf(100) * 0.62)} 102C${fine(-bottleHalf(130) * 0.7)} 128 -34 150 -33.500 182V214`} fill="none" stroke="#D7F5DC" strokeWidth="5.500" opacity="0.8" /><path d="M35.500 178V212" stroke="#7FD29A" strokeWidth="2.600" opacity="0.8" fill="none" />
          {/* label: grapes without alcohol */}
          <path d="M-41 162Q0 174 41 162L44 190V238Q0 250 -44 238V190Z" fill="#FFF8E6" stroke={INK} strokeWidth="2.600" /><path d="M24 168Q34 166 41 162L44 190V238Q34 242.500 24 244.500Z" fill="#D9C79E" opacity="0.6" /><path d="M-37.500 167.500Q0 178.500 37.500 167.500" stroke="#C98715" strokeWidth="2" fill="none" />
          <text x="-1" y="199" fontSize="28" fill="#1C5A38" {...LETTERS}>0,0 %</text>
          {/* foil of the neck with its torn edge */}
          <path d={FOIL} fill={`url(#${id}brass)`} stroke={INK} strokeWidth="2.800" /><path d="M-9 22L-12 78M-3 20L-4 86M7 22L9.500 84" stroke="#FFF6CF" strokeWidth="1.300" opacity="0.75" fill="none" /><path d="M-14 38Q0 43 14.500 38M-15 44Q0 49 15 44" stroke="#8D5A0C" strokeWidth="1.500" fill="none" />
          <path d="M-14.500 0Q0 5 14.500 0L15.500 11Q0 16.500 -15.500 11Z" fill="#3B9259" stroke={INK} strokeWidth="2.800" /><path d="M-11 4.500Q-6 6.500 -1 6.700" stroke="#D7F5DC" strokeWidth="2.200" fill="none" />
          {isOut && <path d={ellipse(0, 0, 14.5, 4.2)} fill="#0F3B26" stroke={INK} strokeWidth="2.400" opacity={soft(away, 22, 34).toFixed(3)} />}
          <path d={balls(DEW)} fill="#E9FBFF" opacity="0.92" /><path d={balls(DEW, -0.4, 0.3, 0.35)} fill="#4C9A72" opacity="0.6" />
          {t < BEAT.off && <><Cage turns={twistAt(t)} /><path d="M-13.500 -23Q0 -29.500 13.500 -23Q0 -17 -13.500 -23Z" fill="#DD2B2F" stroke={INK} strokeWidth="2.600" /></>}
          {/* hiss: the first gas gets out beside the cork */}
          {t > BEAT.creep + 2 && t < BEAT.pop + 12 && [-1, 1].map((s) => range(3).map((i) => { const a = ((t + i * 8 + (s > 0 ? 4 : 0)) % 24) / 24; return <path key={`${s}${i}`} d={ellipse(s * (17 + a * 26), -2 - a * 12, 2 + 4.500 * a * (1.4 - a))} fill="#E3EEFC" stroke="#8FA8D4" strokeWidth="1.400" opacity={(Math.sin(Math.PI * a) ** 2 * soft(t, BEAT.creep + 2, BEAT.creep + 20) * (1 - soft(t, BEAT.pop - 4, BEAT.pop + 12))).toFixed(3)} />; }))}
          {/* the jet: faster than sound, with its row of bright diamonds */}
          {jet > 0 && <g opacity={(jet * 0.9).toFixed(3)}><path d={`M-11 0C-26 -40 -30 -110 -10 ${fine(-190 * jet)}Q0 ${fine(-214 * jet)} 10 ${fine(-190 * jet)}C30 -110 26 -40 11 0Z`} fill="#BFD9FA" stroke="#5F86C8" strokeWidth="2.500" />{range(5).map((i) => { const [y, s] = [-16 - i * 33, 1 - i * 0.14]; return <path key={i} d={`M0 ${y - 17 * s}L${fine(12 * s)} ${y}L0 ${y + 17 * s}L${fine(-12 * s)} ${y}Z`} fill="#FFFFFF" stroke="#7FA7E6" strokeWidth="1.800" />; })}</g>}
          {fog.length > 0 && <><path d={balls(fog)} fill="#DCE8FA" stroke="#6E8CC0" strokeWidth="5" /><path d={balls(fog)} fill="#D3E1F7" /><path d={balls(fog, -2, -0.16, -0.2)} fill="#F2F7FF" /></>}
          {foam.length > 0 && <><path d={balls(foam)} fill="#FFF9E8" stroke={INK} strokeWidth="5" /><path d={balls(foam)} fill="#EBD9AE" /><path d={balls(foam, -1, -0.12, -0.14)} fill="#FFFBEF" /><path d={foam.map((b, i) => (i % 3 === 0 && b.r > 1.5 ? ellipse(b.x + b.r * 0.2, b.y + b.r * 0.1, b.r * 0.2) : "")).join("")} fill="none" stroke="#D9C08A" strokeWidth="1.200" /></>}
        </g>
        <g transform={`translate(${fine(tubX)} ${fine(foot)}) scale(${k})`}><TubFront id={id} glow={kick} /></g>
        {/* cap and wire */}
        {t >= BEAT.off && <>
          <g opacity={soft(t, CAP.land - 16, CAP.land + 4).toFixed(3)}>{shadow(cap.x + 6, capTo.y + 16 * k, 30 * k, 9 * k)}</g>
          <g transform={`translate(${fine(mix(course.mouth.x, wireTo, cageGo))} ${fine(mix(course.mouth.y, capTo.y - 4, cageGo) - 330 * cageGo * (1 - cageGo))}) rotate(${fine(mix(rests, 462, cageGo))}) scale(${(m * mix(1, 1.02, cageGo)).toFixed(4)})`}><Cage turns={6} isOff /></g>
          <CrownCap x={cap.x} y={cap.y} r={mix(13.5 * m, 26 * k * (m / 1.55), soft(t, BEAT.off, BEAT.off + 24))} normal={cap.normal} />
          {cap.ring > 0 && <path d={[-1, 1].map((s) => `M${fine(cap.x + s * 40)} ${fine(cap.y - 14)}q${s * 9} 12 0 24`).join("")} stroke="#E08A12" strokeWidth="4" fill="none" opacity={((0.6 + 0.4 * Math.sin(t * 0.22)) * cap.ring).toFixed(3)} />}
        </>}
      </g>
      {/* drops and the cork itself */}
      {drops.length > 0 && <g transform={`translate(${fine(course.mouth.x)} ${fine(course.mouth.y)}) rotate(${fine((-lean * 90) / Math.PI)})`}><path d={drops.map((d) => { const v = Math.hypot(d.vx, d.vy) || 1; const [ux, uy] = [d.vx / v, d.vy / v]; const tail = d.r * (1.2 + v * 0.15); return `M${fine(d.x - uy * d.r)} ${fine(-d.y + ux * d.r)}A${fine(d.r)} ${fine(d.r)} 0 1 0 ${fine(d.x + uy * d.r)} ${fine(-d.y - ux * d.r)}L${fine(d.x - ux * tail)} ${fine(-d.y - uy * tail)}Z`; }).join("")} fill="#F3CF62" stroke="#B9770E" strokeWidth="2.500" /></g>}
      {isFree && <>
        {t > flight.ding && <path d={ellipse(cork.x + 8, course.floor + 14 * m, 30 * m * (1 - Math.min(0.5, corkHigh / 400)), 6 * m)} fill="#17357F" opacity={(0.26 * (1 - Math.min(0.8, corkHigh / 300)) * soft(t, flight.ding, flight.ding + 20)).toFixed(3)} />}
        {corkDrawing}
      </>}
    </Full>
  );
};
const CHEER_STARS = [[-8, 34, 9], [212, 52, 11], [6, 150, 12], [203, 148, 8], [34, -8, 7], [172, -6, 9], [-22, 92, 6], [224, 104, 6]] as const;
const starPath = (x: number, y: number, r: number, turn: number, inner = 0.46) => `M${range(10).map((i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + turn; const q = i % 2 ? r * inner : r; return `${fine(x + Math.cos(a) * q)} ${fine(y + Math.sin(a) * q)}`; }).join("L")}Z`;
/** When the bell rings the object gets its applause: rays grow out from behind it, brass stars float to their places and twinkle on. */
export const CorkCheers: React.FC<ObjectFx> = ({ size, duration, room = 30, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  const age = t - (H > W ? DING.short : DING.long);
  if (!isOn || age < 0) return null;
  const rays = range(18).map((i) => { const a = (i / 18) * Math.PI * 2 + 0.17; const far = i % 2 ? 118 : 106; const s = soft(age, (i % 3) * 3, 36 + (i % 3) * 3); const gone = soft(age, 26, 66); const at = (r: number) => `${fine(100 + Math.cos(a) * r)} ${fine(94 + Math.sin(a) * r * 0.92)}`; return s > gone ? `M${at(mix(84, far, gone))}L${at(mix(84, far, s))}` : ""; }).join("");
  const stars = CHEER_STARS.map(([x, y, r], i) => { const s = soft(age, i * 2, 42 + i * 3); const float = Math.sin(age * 0.05 + i * 1.7); return { x: mix(100, x, s), y: mix(94, Math.max(y, 12 - room), s) + float * 1.6 * s, r: r * s * (1 + 0.07 * Math.sin(age * 0.07 + i * 2.1)), turn: (1 - s) * 3 + float * 0.16 }; });
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <path d={rays} stroke="#F2A81D" strokeWidth="4.500" fill="none" />
      <path d={stars.map((s) => starPath(s.x, s.y, s.r, s.turn)).join("")} fill="#FFC53D" stroke={INK} strokeWidth="2.400" />
      <path d={stars.map((s) => `M${fine(s.x)} ${fine(s.y)}m${fine(-s.r * 0.26)} ${fine(s.r * 0.04)}l${fine(s.r * 0.2)} ${fine(-s.r * 0.42)}`).join("")} stroke="#FFF6D2" strokeWidth="1.700" fill="none" />
    </OnObject>
  );
};

/* ------------------------------------------------------------------ MedalDrop */
type MedalTone = "gold" | "silver" | "bronze";
const MEDAL_TONES: Record<MedalTone, { face: string; light: string; dark: string; edge: string; mark: string }> = {
  gold: { face: "#F6BC34", light: "#FFF1B4", dark: "#C27C10", edge: "#8D5A0C", mark: "1" },
  silver: { face: "#C3CDDF", light: "#FFFFFF", dark: "#7F8DA9", edge: "#55627D", mark: "2" },
  bronze: { face: "#DB9258", light: "#FFDDBB", dark: "#9C5A2A", edge: "#6E3B18", mark: "3" },
};
/** Laurel: two branches of leaves from the foot to the top, radius 1. */
const LAUREL = [-1, 1].flatMap((side) => range(8).map((i) => {
  const a = Math.PI / 2 + side * (0.24 + i * 0.29);
  const [x, y] = [Math.cos(a) * 0.63, Math.sin(a) * 0.63];
  const lean = a + side * (Math.PI / 2 + (i % 2 ? 0.5 : -0.35));
  const [ux, uy] = [Math.cos(lean) * 0.24, Math.sin(lean) * 0.24];
  return `M${x.toFixed(3)} ${y.toFixed(3)}q${(ux * 0.4 - uy * 0.36).toFixed(3)} ${(uy * 0.4 + ux * 0.36).toFixed(3)} ${ux.toFixed(3)} ${uy.toFixed(3)}q${(-ux * 0.6 + uy * 0.36).toFixed(3)} ${(-uy * 0.6 - ux * 0.36).toFixed(3)} ${(-ux).toFixed(3)} ${(-uy).toFixed(3)}Z`;
})).join("");
const BEADS = range(28).map((i) => ellipse(Math.cos((i / 28) * 6.2832) * 86, Math.sin((i / 28) * 6.2832) * 86, 2.6)).join("");
/** A medal, front to us. `flip` turns it over (radians), `yaw` swings it like a door, `shine` = 0 to 1 a gleam crosses it. */
const Medal: React.FC<{ x: number; y: number; r: number; tone: MedalTone; id: string; flip?: number; yaw?: number; shine?: number; /** its ring for the ribbon: 0 = not there yet, 1 = there */ ringed?: number; heat?: number }> = ({ x, y, r, tone, id, flip = 0, yaw = 0, shine = -1, ringed = 0, heat = 0 }) => {
  const c = MEDAL_TONES[tone];
  const [sx, sy] = [Math.max(0.1, Math.abs(Math.cos(yaw))), Math.max(0.08, Math.abs(Math.cos(flip)))];
  const [ex, ey] = [Math.sin(yaw) * 0.13, Math.sin(flip) * Math.sign(Math.cos(flip) || 1) * 0.13 + 0.03];
  const isFront = Math.cos(flip) > 0;
  const k = r / 100;
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(4)})`} stroke={INK}>
      {ringed > 0 && <g opacity={ringed.toFixed(3)}><path d={ellipse(0, -112 * sy, 17 * sx, 17)} fill="none" strokeWidth="21" /><path d={ellipse(0, -112 * sy, 17 * sx, 17)} fill="none" stroke={c.face} strokeWidth="9" /></g>}
      <path d={ellipse(ex * 100, ey * 100, 100 * sx, 100 * sy)} fill={c.edge} strokeWidth="13" />
      <g transform={`scale(${sx.toFixed(3)} ${sy.toFixed(3)})`}>
        <path d={ellipse(0, 0, 100)} fill={c.face} strokeWidth="8" />
        <path d={ellipse(0, 0, 95)} fill={`url(#${id}${tone})`} stroke="none" />
        <path d={BEADS} fill={c.light} stroke={c.dark} strokeWidth="1.5" />
        <path d={ellipse(0, 0, 76)} fill={c.face} stroke={c.dark} strokeWidth="5" />
        <path d="M-64 40A76 76 0 0 1 40 -64" fill="none" stroke={c.dark} strokeWidth="6" opacity="0.5" /><path d="M66 36A76 76 0 0 1 -36 66" fill="none" stroke={c.light} strokeWidth="6" />
        {isFront ? <>
          <path d={LAUREL} transform="translate(2.500 3.500) scale(92)" fill={c.dark} stroke="none" /><path d={LAUREL} transform="scale(92)" fill={c.light} stroke={c.dark} strokeWidth="0.022" />
          <text x="3" y="33" fontSize="88" fill={c.dark} {...LETTERS}>{c.mark}</text><text x="0" y="29" fontSize="88" fill="#FFFFFF" {...LETTERS} stroke={INK} strokeWidth="7" paintOrder="stroke">{c.mark}</text>
        </> : <path d={starPath(0, 0, 56, 0)} fill={c.light} stroke={c.dark} strokeWidth="6" />}
        {heat > 0 && <path d={ellipse(0, 0, 96)} fill="#FF6A1F" opacity={(heat * 0.62).toFixed(3)} stroke="none" />}
        {shine > 0 && shine < 1 && <><clipPath id={`${id}m${tone}`}><path d={ellipse(0, 0, 95)} /></clipPath><g clipPath={`url(#${id}m${tone})`}><path d={`M${fine(mix(-170, 130, shine))} 110l70 -220h34l-70 220ZM${fine(mix(-120, 180, shine))} 110l70 -220h11l-70 220Z`} fill="#FFFFFF" stroke="none" opacity="0.72" /></g></>}
      </g>
    </g>
  );
};
const MedalColors: React.FC<{ id: string }> = ({ id }) => <>{(Object.keys(MEDAL_TONES) as MedalTone[]).map((tone) => { const c = MEDAL_TONES[tone]; return <linearGradient key={tone} id={`${id}${tone}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c.light} /><stop offset="0.35" stopColor={c.face} /><stop offset="0.6" stopColor={c.light} /><stop offset="1" stopColor={c.dark} /></linearGradient>; })}</>;
/** A ribbon in black, red and gold along a path; `wide` in the units of the path. */
const FlagRibbon: React.FC<{ d: string; wide: number; tones?: readonly [string, string, string] }> = ({ d, wide, tones = ["#1A1A1A", "#DD1F26", "#FFCE00"] }) => (
  <g fill="none" strokeLinecap="butt">
    <path d={d} stroke={INK} strokeWidth={fine(wide * 1.32)} />
    <path d={d} stroke={tones[1]} strokeWidth={fine(wide)} />
    <path d={d} stroke={tones[0]} strokeWidth={fine(wide / 3)} transform={`translate(${fine(-wide / 3)} 0)`} /><path d={d} stroke={tones[2]} strokeWidth={fine(wide / 3)} transform={`translate(${fine(wide / 3)} 0)`} />
  </g>
);

/** The screw press, 0, 0 = middle of its foot, 440 high. */
const PRESS = { die: -112, reach: 212, head: -412 };
const Press: React.FC<{ id: string; turn: number; down: number; since: number }> = ({ id, turn, down, since }) => {
  const gives = nudge(since + 6, 14) * 2.5; // the frame gives a little when the ram meets the metal
  const way = down * OPEN;
  const a = turn * Math.PI * 2 + 0.5;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const headY = PRESS.head + way;

  const ball = (side: number) => {
    const [x, y, k] = [side * c * PRESS.reach, headY + side * s * 40, 1 + side * s * 0.17];
    return <g key={side} transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(3)})`}><path d={ellipse(0, 0, 36)} fill="#C9282D" stroke={INK} strokeWidth="6" /><path d="M30 -18A36 36 0 0 1 -14 33A44 44 0 0 0 30 -18Z" fill="#7E1319" /><path d="M-24 -8A26 26 0 0 1 -4 -25" fill="none" stroke="#FFB3A8" strokeWidth="7" /><path d={ellipse(side * c * -30, side * s * -6, 8, 13)} fill="#D7DEEA" stroke={INK} strokeWidth="4" /></g>;
  };
  const farSide = s > 0 ? -1 : 1;
  const bar = (side: number) => { const [x, y] = [side * c * PRESS.reach, headY + side * s * 40]; const d = `M0 ${fine(headY)}L${fine(x)} ${fine(y)}`; return <g key={`b${side}`} fill="none"><path d={d} stroke={INK} strokeWidth="24" /><path d={d} stroke="#8E9BB5" strokeWidth="13" /><path d={d} stroke="#EEF3FB" strokeWidth="4" transform="translate(0 -3.500)" /></g>; };
  const ram = PRESS.die - OPEN - 66 + way;
  return (
    <g stroke={INK} strokeWidth="6" transform={`translate(0 ${fine(gives)})`}>
      {/* columns behind the ram, with a light edge and a shaded one */}
      {[-1, 1].map((side) => <g key={side}><path d={`M${side * 92 - 19} -70V-300H${side * 92 + 19}V-70Z`} fill="#2C7A63" /><path d={`M${side * 92 + 7} -72V-298H${side * 92 + 17}V-72Z`} fill="#1B5445" stroke="none" /><path d={`M${side * 92 - 12} -78V-280`} stroke="#8FD6BD" strokeWidth="5" fill="none" /></g>)}
      {/* the screw: its thread moves with the turn */}
      <path d={`M-19 ${fine(ram)}V${fine(headY)}H19V${fine(ram)}Z`} fill={`url(#${id}steel)`} />
      <path d={range(18).map((i) => { const y = headY + 14 + i * 14 + ((turn * 28) % 14); return y < ram - 4 ? `M-19 ${fine(y)}L19 ${fine(y + 9)}` : ""; }).join("")} stroke="#3B4761" strokeWidth="4.500" fill="none" />
      {/* the ram with the upper die */}
      <path d={`M-84 ${fine(ram + 18)}H84V${fine(ram + 38)}H-84Z`} fill="#51607E" />
      <path d={`M-46 ${fine(ram)}H46V${fine(ram + 48)}H-46Z`} fill={`url(#${id}steel)`} /><path d={`M-38 ${fine(ram + 48)}H38L33 ${fine(ram + 66)}H-33Z`} fill="#F2B632" /><path d={`M-36 ${fine(ram + 11)}H36`} stroke="#FFFFFF" strokeWidth="4" opacity="0.8" fill="none" />
      {[-1, 1].map((side) => <path key={side} d={ellipse(side * 74, ram + 28, 6)} fill="#F2B632" strokeWidth="3.500" />)}
      {/* the arch with its brass nut and plate */}
      <path d="M-128 -288V-318Q-128 -352 -92 -354H-54Q-40 -354 -34 -366H34Q40 -354 54 -354H92Q128 -352 128 -318V-288Q128 -278 116 -278H76Q62 -278 56 -292Q40 -318 0 -318T-56 -292Q-62 -278 -76 -278H-116Q-128 -278 -128 -288Z" fill="#2C7A63" />
      <path d="M-114 -314Q-114 -340 -88 -341H-50" fill="none" stroke="#8FD6BD" strokeWidth="6" /><path d="M125 -316V-288Q125 -281 116 -281H76Q65 -281 59 -293L70 -300Q78 -294 88 -294H104Q112 -296 112 -316Z" fill="#1B5445" stroke="none" />
      <path d="M-30 -376H30V-352H-30Z" fill={`url(#${id}brass)`} /><path d="M-12 -374V-354M8 -374V-354" stroke="#8D5A0C" strokeWidth="3.500" fill="none" />
      <path d="M-104 -326h46v18h-46Z" fill="#F2B632" strokeWidth="3" /><text x="-81" y="-311.500" fontSize="16" fill={INK} {...LETTERS}>BRAVO</text><path d={ellipse(84, -316, 9)} fill="#F2B632" strokeWidth="3.500" />
      {/* foot, die and its collar */}
      <path d="M-156 0V-30Q-156 -40 -144 -42L-122 -46V-66Q-122 -76 -110 -76H110Q122 -76 122 -66V-46L144 -42Q156 -40 156 -30V0Z" fill="#2C7A63" />
      <path d="M118 -66V-44L146 -38Q152 -36 152 -28V-3H112V-34L96 -40V-73H110Q118 -73 118 -66Z" fill="#1B5445" stroke="none" /><path d="M-144 -30Q-143 -34 -120 -37M-110 -66H40" stroke="#8FD6BD" strokeWidth="5.500" fill="none" />
      {[-1, 1].map((side) => <g key={side}><path d={ellipse(side * 134, -20, 9, 7)} fill="#F2B632" strokeWidth="3.500" /></g>)}
      <path d={`M-52 -76V${PRESS.die + 6}Q0 ${PRESS.die + 24} 52 ${PRESS.die + 6}V-76Q0 -60 -52 -76Z`} fill={`url(#${id}steel)`} /><path d={ellipse(0, PRESS.die + 6, 52, 13)} fill="#DCE4F0" strokeWidth="5" />
      {/* the arm goes round in front of and behind the head of the screw */}
      {bar(farSide)}{ball(farSide)}
      <path d={`M-28 ${fine(headY + 16)}V${fine(headY - 14)}Q0 ${fine(headY - 32)} 28 ${fine(headY - 14)}V${fine(headY + 16)}Q0 ${fine(headY + 28)} -28 ${fine(headY + 16)}Z`} fill={`url(#${id}brass)`} />
      {bar(-farSide)}{ball(-farSide)}
      <path d={ellipse(0, headY - 21, 13, 6)} fill="#FFF0B0" strokeWidth="4" />
    </g>
  );
};
/** Blanks stand on edge in a rail and roll down to the die, one each time. 0, 0 = foot of the press. */
const BLANKS = ["#C3CDDF", "#DB9258", "#F6BC34"];
const BlankRail: React.FC<{ roll: number; feed: number; left: number; gone: number }> = ({ roll, feed, left, gone }) => {
  const at = (s: number) => [mix(-238, -66, s), mix(-196, -134, s)] as const; // the lower edge of the rail
  return (
    <g stroke={INK} strokeWidth="5">
      <path d="M-196 -170L-206 -4M-150 -154L-146 -40" stroke={INK} strokeWidth="13" fill="none" /><path d="M-196 -170L-206 -4M-150 -154L-146 -40" stroke="#8E9BB5" strokeWidth="5" fill="none" />
      {range(left).map((i) => { const s = 0.72 - i * 0.2 + (i === 0 ? roll * 0.28 : roll * 0.2); const [x, y] = at(s); if (i === 0 && roll >= 1) return null; const a = s * 9; return <g key={i} transform={`translate(${fine(x + 7)} ${fine(y - 22)})`}><path d={ellipse(4, 0, 21)} fill="#8D5A0C" /><path d={ellipse(0, 0, 21)} fill={BLANKS[(i + gone) % 3]} /><path d={ellipse(0, 0, 14)} fill="none" stroke="#FFFFFF" strokeWidth="2.500" opacity="0.8" /><path d={`M${fine(Math.cos(a) * 9)} ${fine(Math.sin(a) * 9)}h.1`} stroke={INK} strokeWidth="5" /></g>; })}
      <path d="M-256 -210L-60 -139L-62 -124L-258 -194Z" fill="#B97A3E" /><path d="M-250 -203L-66 -136" stroke="#F0C78A" strokeWidth="3.500" fill="none" />
      <path d="M-262 -236h16l4 34h-20Z" fill="#8A5528" />
      {feed > 0 && feed < 1 && <path d={ellipse(mix(-59, 0, feed), mix(-156, PRESS.die - 2, feed) - 40 * feed * (1 - feed), mix(21, 34, feed), mix(21, 9, feed))} fill={BLANKS[gone % 3]} />}
    </g>
  );
};
/** A bench of planks with three drawers, one for each metal. */
const Workbench: React.FC<{ page: Page; back: number; front: number; id: string }> = ({ page, back, front, id }) => {
  const { W, H } = page;
  const vanish = back - (front - back) * 1.5;
  const at = (x: number) => W / 2 + (x - W / 2) * ((back - vanish) / (front - vanish));
  const n = Math.round(W / 118);
  const high = H - front - 22;
  return (
    <g stroke={INK}>
      <path d={`M-12 ${back}H${W + 12}V${front}H-12Z`} fill={`url(#${id}wood)`} strokeWidth="6" />
      <path d={range(n * 2 + 1).map((i) => { const x = (i - n / 2) * 118; return `M${fine(at(x))} ${back}L${fine(x)} ${front}`; }).join("")} stroke="#8A5528" strokeWidth="3.500" fill="none" />
      <path d={range(n * 3).map((i) => { const y = mix(back + 10, front - 8, pick(i, "mwy") ** 0.8); const x = pick(i, "mwx") * W; const long = mix(20, 74, pick(i, "mwl")) * (0.5 + (y - back) / (front - back)); return `M${fine(x)} ${fine(y)}q${fine(long / 2)} ${fine(4 * (pick(i, "mwb") - 0.5))} ${fine(long)} 1`; }).join("")} stroke="#B97A3E" strokeWidth="3" fill="none" />
      <path d={range(5).map((i) => ellipse(W * (0.09 + i * 0.21), mix(back + 30, front - 20, pick(i, "mkn")), 12, 5)).join("")} fill="#B97A3E" stroke="#8A5528" strokeWidth="2.500" />
      <path d={`M-12 ${front}H${W + 12}V${front + 24}H-12Z`} fill="#F2C78F" strokeWidth="6" /><path d={`M-12 ${front + 7}H${W + 12}`} stroke="#FFE7C4" strokeWidth="4" />
      <path d={`M-12 ${front + 24}H${W + 12}V${H + 14}H-12Z`} fill="#8A5528" strokeWidth="6" /><path d={`M-12 ${front + 28}H${W + 12}v12H-12Z`} fill="#5B3416" stroke="none" opacity="0.7" />
      {high > 50 && (["GOLD", "SILBER", "BRONZE"] as const).map((name, i) => { const [w, x] = [W * 0.29, W * (0.035 + i * 0.32)]; const y = front + 46; return <g key={name}><path d={`M${fine(x)} ${y}h${fine(w)}v${high}h${fine(-w)}Z`} fill="#C98A4B" strokeWidth="5" /><path d={`M${fine(x + 12)} ${y + 12}h${fine(w - 24)}v${high}h${fine(-w + 24)}Z`} fill="#DDA263" stroke="#8A5528" strokeWidth="3" /><path d={`M${fine(x + w / 2 - 52)} ${y + 20}h104v34h-104Z`} fill="#FFF8E6" strokeWidth="4" /><text x={x + w / 2} y={y + 46} fontSize="29" fill={INK} {...LETTERS}>{name}</text><path d={ellipse(x + w * 0.16, y + 40, 12) + ellipse(x + w * 0.84, y + 40, 12)} fill="#F2B632" strokeWidth="4" /></g>; })}
    </g>
  );
};
/** A stand where the finished medals hang. 0, 0 = middle of its foot; a blow of the press makes them swing. */
const RACK = { high: 262, half: 146, hooks: [-116, -40, 40, 116] };
const RackMedal: React.FC<{ id: string; hook: number; tone: MedalTone; swing: number; tones?: readonly [string, string, string]; /** share of the ribbon that is seen */ hung?: number }> = ({ id, hook, tone, swing, tones, hung = 1 }) => (
  <g transform={`translate(${RACK.hooks[hook]} ${-RACK.high + 20}) rotate(${fine(swing)})`}><g opacity={hung.toFixed(3)}><FlagRibbon d="M-13 0L-3 88" wide={12} tones={tones} /><FlagRibbon d="M13 0L3 88" wide={12} tones={tones} /></g><Medal x={0} y={124} r={29} tone={tone} id={id} ringed={hung} yaw={swing * 0.05} /></g>
);
const Spring: React.FC<{ t: number }> = ({ t }) => { // a spring with a leather pad that takes the medal up and throws it
  const push = pressedAt(t);
  const top = -58 + push;
  const coil = `M-26 -8${range(9).map((i) => `L${i % 2 ? -26 : 26} ${fine(mix(-8, top + 6, (i + 1) / 10))}`).join("")}`;
  return <g stroke={INK}><path d="M-46 2Q0 14 46 2V-8Q0 4 -46 -8Z" fill="#2A3552" strokeWidth="5" /><path d={coil} stroke={INK} strokeWidth="12" fill="none" /><path d={coil} stroke="#C3CDDF" strokeWidth="5.500" fill="none" /><path d={`M-48 ${fine(top)}Q0 ${fine(top + 16)} 48 ${fine(top)}V${fine(top - 10)}Q0 ${fine(top - 24)} -48 ${fine(top - 10)}Z`} fill="#C9282D" strokeWidth="5" /><path d={`M-36 ${fine(top - 10)}Q0 ${fine(top - 19)} 30 ${fine(top - 13)}`} stroke="#FFB3A8" strokeWidth="4" fill="none" /></g>;
};

const mintOf = (page: Page) => {
  const { isShort, W, H, near, object } = page;
  const unit = object.size / 200;
  const bench = isShort ? { back: H - 318, front: H - 128 } : { back: Math.max(near + 20, H - 176), front: H - 26 };
  const foot = isShort ? H - 176 : H - 62;
  const k = isShort ? Math.min(1.12, (foot - near - 8) / 442) : 0.7;
  const x = isShort ? W * 0.36 : W - 176;
  const die = { x, y: foot + (PRESS.die - 30) * k };
  const top = { x: W / 2, y: isShort ? page.ceiling + 27 * unit : object.y - 26 * unit };
  const way: Way = { die, pad: isShort ? { x: Math.min(W - 58, Math.max(W - 150, page.wordsRight + 22)), y: H - 252 } : null, wall: isShort ? W - 36 : null, top };
  return { unit, bench, foot, k, x, way };
};
/** An old press strikes a medal: the arm goes round, the ram comes down, a spring throws the medal past the words up to the object. */
export const MedalMint: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { unit, bench, foot, k, x, way } = mintOf(page);
  const blows = page.isShort ? 3 : 1; // on 16:9 the way to the rack would lead through the words
  const press = pressAt(t, blows);
  const up = (1 - soft(t, 0, 42)) * (H - page.near);
  const blow = press.since;
  const shock = wave(blow, 72, 40);
  const cycle = Math.floor(t / CYCLE);
  const s = t % CYCLE;
  const roll = cycle < blows - 1 ? rollAt(t) : 0;
  const feed = cycle < blows - 1 ? soft(s, CYCLE - FEED, CYCLE) : 0;
  const flying = flyAt(t, way);
  const grow = mix(34 * k, 25 * unit, EASE.inOut(1 - ramp(flying.y, way.top.y, page.wordsTop)));
  const isAway = t > LEAVE;
  const onDie: MedalTone | null = cycle >= blows || s > LEAVE ? null : cycle === 0 ? "gold" : cycle === 1 ? "silver" : "bronze";
  const isStruck = s >= STRIKE;
  const start = way.pad ? BOING : LEAVE + 4; // of its way up
  const tail = t > start && t < OVER + 16 ? tailAt(t, way, 17) : [];
  const turned = soft(s, STRIKE + 6, LEAVE); // the medal is lifted off the die and shows its face
  const rack = page.isShort ? { x: W * 0.765, y: bench.back + 62, k: Math.min(1.05, (bench.back + 62 - page.near - 4) / 266) } : { x: 162, y: bench.back + 74, k: 1.04 };
  const swingOf = (i: number) => Math.sin(t * 0.05 + i * 1.3) * 1.2 + shock * (4 + i);
  const scale = isLite ? [] : scaleAt(blow);
  const ringOf = ramp(blow, -2, 38);
  const shadow = (sx: number, sy: number, rx: number, ry: number) => <path d={ellipse(sx, sy, rx, ry)} fill="#5B3416" opacity="0.38" />;
  /** The second and third medal jump over to the rack. */
  const toRack = (n: number) => { const arrives = n * CYCLE + LEAVE + 48; const go = soft(t, n * CYCLE + LEAVE, arrives); if (go <= 0) return null; const hook = n + 1; const swing = (swingOf(hook) + wave(t - arrives, 90, 44) * 5) * soft(t, arrives, arrives + 24); if (go >= 1) return <g key={n} transform={`translate(${fine(rack.x)} ${fine(rack.y)}) scale(${rack.k.toFixed(3)})`}><RackMedal id={id} hook={hook} tone={n === 1 ? "silver" : "bronze"} swing={swing} hung={soft(t, arrives, arrives + 20)} /></g>; const end = { x: rack.x + RACK.hooks[hook] * rack.k, y: rack.y + (-RACK.high + 144) * rack.k }; const q = { x: mix(way.die.x, end.x, go), y: mix(way.die.y, end.y, go) - 4 * 130 * k * go * (1 - go) }; return <Medal key={n} x={q.x} y={q.y} r={mix(34 * k, 29 * rack.k, go)} tone={n === 1 ? "silver" : "bronze"} id={id} flip={go * 12.566} />; };
  return (
    <Full opacity={seen}>
      <defs>
        <Across id={`${id}brass`} stops={BRASS} /><Across id={`${id}steel`} stops={STEEL} /><MedalColors id={id} />
        <Across id={`${id}wood`} isDown stops={[[0, "#D9A067"], [1, "#EFC48F"]]} />
      </defs>
      <g transform={`translate(0 ${fine(up)})`}>
        <Workbench page={page} {...bench} id={id} />
        {/* the rack at the back */}
        {shadow(rack.x + 20, rack.y + 2, 130 * rack.k, 17 * rack.k)}
        <g transform={`translate(${fine(rack.x)} ${fine(rack.y)}) scale(${rack.k.toFixed(3)})`} stroke={INK} strokeWidth="6">
          <path d={`M-9 -8V${-RACK.high}H9V-8Z`} fill="#A9683A" /><path d={`M-90 4Q0 16 90 4V-14Q0 -4 -90 -14Z`} fill="#8A5528" /><path d="M-78 -9Q0 1 78 -9" stroke="#D9A067" strokeWidth="4" fill="none" />
          <path d={`M${-RACK.half} ${-RACK.high - 8}Q${-RACK.half - 14} ${-RACK.high + 4} ${-RACK.half} ${-RACK.high + 14}H${RACK.half}Q${RACK.half + 14} ${-RACK.high + 4} ${RACK.half} ${-RACK.high - 8}Z`} fill="#A9683A" /><path d={`M${-RACK.half + 4} ${-RACK.high - 2}H${RACK.half - 6}`} stroke="#E2AE78" strokeWidth="4" fill="none" />
          <path d={RACK.hooks.map((h) => ellipse(h, -RACK.high + 18, 7)).join("")} fill="#F2B632" strokeWidth="4" />
          <RackMedal id={id} hook={0} tone="bronze" swing={swingOf(0)} tones={["#1F6FEB", "#FFFFFF", "#1F6FEB"]} /><RackMedal id={id} hook={1} tone="gold" swing={swingOf(1)} tones={["#22A05A", "#FFFFFF", "#22A05A"]} />
          {!page.isShort && <><RackMedal id={id} hook={2} tone="silver" swing={swingOf(2)} /><RackMedal id={id} hook={3} tone="bronze" swing={swingOf(3)} /></>}
        </g>
        {/* the press */}
        {shadow(x + 26 * k, foot - 2, 196 * k, 26 * k)}
        <g transform={`translate(${fine(x)} ${fine(foot)}) scale(${k.toFixed(3)})`}>
          {page.isShort && <BlankRail roll={roll} feed={feed} left={cycle >= 2 ? 1 : 3 - cycle} gone={Math.min(cycle, 2)} />}
          <Press id={id} turn={press.turn} down={press.down} since={blow} />
          {onDie && !isStruck && <><path d={ellipse(0, PRESS.die + 3, 34, 9)} fill={MEDAL_TONES[onDie].edge} stroke={INK} strokeWidth="4" /><path d={ellipse(0, PRESS.die - 1, 34, 9)} fill={MEDAL_TONES[onDie].face} stroke={INK} strokeWidth="3.500" /></>}
          {onDie && isStruck && <Medal x={0} y={PRESS.die - 5 - 25 * turned} r={34} tone={onDie} id={id} flip={mix(1.32, 0, turned)} heat={soft(s, STRIKE, STRIKE + 7) * (1 - soft(s, STRIKE + 5, LEAVE + 4))} />}
          {/* the blow: scale flies and cools, dust rises off the frame, lines of sound */}
          {scale.length > 0 && <g transform={`translate(0 ${PRESS.die})`} fill="none">{[["#C2410C", 7], ["#FFD766", 3.5]].map(([color, w]) => <g key={color} stroke={`${color}`}>{scale.map((q, i) => q.glows > 0.02 && <path key={i} d={`M${fine(q.from[0])} ${fine(q.from[1])}L${fine(q.to[0] + 0.1)} ${fine(q.to[1])}`} strokeWidth={fine(Number(w) * q.glows)} />)}</g>)}</g>}
          {ringOf > 0 && <path d={range(12).map((i) => { const side = i % 2 ? 1 : -1; const a = (Math.floor(i / 2) - 2.5) * 0.3; const [r0, r1] = [130 + 60 * EASE.out(ringOf), 130 + 104 * EASE.out(Math.min(1, ringOf * 1.4))]; return `M${fine(side * Math.cos(a) * r0)} ${fine(PRESS.die + Math.sin(a) * r0 * 0.8)}L${fine(side * Math.cos(a) * r1)} ${fine(PRESS.die + Math.sin(a) * r1 * 0.8)}`; }).join("")} stroke="#E08A12" strokeWidth={fine(8 * Math.sin(Math.PI * ringOf))} opacity={soft(Math.sin(Math.PI * ringOf), 0, 0.3).toFixed(3)} fill="none" />}
          {blow > 0 && blow < 70 && range(8).map((i) => { const side = i % 2 ? 1 : -1; const q = blow / 70; const seenDust = soft(q, 0, 0.24) * (1 - soft(q, 0.35, 1)); return <path key={i} d={ellipse(side * (150 + 74 * EASE.out(q) * (0.5 + pick(i, "mdx") * 0.7)), -10 - pick(i, "mdy") * 26 * EASE.out(q), 17 * (0.5 + pick(i, "mdr")) * (0.6 + 0.4 * q))} fill="#F6E3CB" stroke="#B97A3E" strokeWidth="3" opacity={seenDust.toFixed(3)} />; })}
        </g>
        {range(blows - 1).map((n) => cycle > n && toRack(n + 1))}
        {/* blanks in piles: the blow lifts them a little */}
        {(["bronze", "silver", "gold"] as const).map((tone, i) => { const [px, py] = page.isShort ? [W * (0.57 + i * 0.062), bench.front - 22 - (i % 2) * 20] : [W * (0.44 + i * 0.045), bench.front - 26 - (i % 2) * 22]; const hop = 9 * bump(blow, 0, 34); const c = MEDAL_TONES[tone]; return <g key={tone} stroke={INK} strokeWidth="3.500">{shadow(px + 10, py + 5, 40, 11)}{range(4 + ((i * 2) % 3)).map((q) => <path key={q} d={`M${fine(px - 29 + (q % 2) * 3)} ${fine(py - q * 11 - hop * (q / 4))}v-9a29 9 0 0 1 58 0v9a29 9 0 0 1 -58 0Z`} fill={c.edge} />)}{(() => { const q = 3 + ((i * 2) % 3); return <><path d={ellipse(px + (q % 2) * 3, py - q * 11 - 9 - hop * (q / 4), 29, 9)} fill={c.face} /><path d={ellipse(px + (q % 2) * 3, py - q * 11 - 9 - hop * (q / 4), 20, 5.5)} fill="none" stroke={c.light} /></>; })()}</g>; })}
        {way.pad && <>{shadow(way.pad.x + 8, way.pad.y + 66, 58, 10)}<g transform={`translate(${fine(way.pad.x)} ${fine(way.pad.y + 62)})`}><Spring t={t} /></g></>}
      </g>
      {/* the winner on its way */}
      {tail.length > 0 && <g opacity={(1 - soft(t, OVER, OVER + 16)).toFixed(3)}><FlagRibbon d={`M${tail.map((p) => `${fine(p.x)} ${fine(p.y)}`).join("L")}`} wide={8 * unit * (0.5 + 0.5 * (grow / (25 * unit))) * soft(t, start, start + 10)} /></g>}
      {isAway && t < OVER && <Medal x={flying.x} y={flying.y} r={grow} tone="gold" id={id} flip={flying.flip} ringed={soft(t, LEAVE, LEAVE + 20)} />}
      {way.wall !== null && (() => { const q = ramp(t, TOUCH - 4, TOUCH + 32); const p = flyAt(TOUCH, way); return q > 0 && q < 1 && <path d={range(5).map((i) => { const a = Math.PI + (i - 2) * 0.42; return `M${fine(W + Math.cos(a) * (50 + 30 * q))} ${fine(p.y + Math.sin(a) * (60 + 30 * q))}L${fine(W + Math.cos(a) * (50 + 74 * EASE.out(q)))} ${fine(p.y + Math.sin(a) * (60 + 74 * EASE.out(q)))}`; }).join("")} stroke="#E08A12" strokeWidth={fine(7 * Math.sin(Math.PI * q))} opacity={soft(Math.sin(Math.PI * q), 0, 0.3).toFixed(3)} fill="none" />; })()}
    </Full>
  );
};
/** The medal falls past the object's face until its ribbon holds it; it swings, turns and gleams from then on. */
export const MedalOnObject: React.FC<ObjectFx> = ({ size, duration, room, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn || t < OVER) return null;
  const top = room === undefined ? -26 : 27 - room;
  const m = hangAt(t, top);
  const open = soft(t, OVER, HANG.tight); // the loop opens and slips over the shoulders
  const half = mix(9, 50, open);
  const shoulder = mix(top - 6, 44, open ** 1.3);
  const crest = mix(top - 12, 6, open);
  const sway = (m.x - 100) * 0.12;
  const strand = (side: number) => `M${fine(100 + side * half + sway)} ${fine(shoulder)}Q${fine(mix(100 + side * half, m.x, 0.5) + side * m.slack * 26)} ${fine(mix(shoulder, m.y - 30, 0.55) + m.slack * 8)} ${fine(m.x + side * 2.4)} ${fine(m.y - 29)}`;
  const gleam = ((t - HANG.tight - 14) % 150) / 46;
  const burst = ramp(t, HANG.tight - 12, HANG.tight + 44);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <FlagRibbon d={`M${fine(100 - half + sway)} ${fine(shoulder + 2)}C${fine(100 - half * 1.02)} ${fine(crest - 4)} ${fine(100 + half * 1.02)} ${fine(crest - 4)} ${fine(100 + half + sway)} ${fine(shoulder + 2)}`} wide={8} tones={["#0F0F0F", "#A8161C", "#D9A600"]} />
        {burst > 0 && <path d={range(20).map((i) => { const a = (i / 20) * Math.PI * 2; const grow = soft(burst, 0, 0.7); const gone = soft(burst, 0.4, 1); const at = (r: number) => `${fine(100 + Math.cos(a) * r)} ${fine(96 + Math.sin(a) * r * 0.9)}`; const far = i % 2 ? 122 : 108; return grow > gone ? `M${at(mix(86, far, gone))}L${at(mix(86, far, grow))}` : ""; }).join("")} stroke="#F2A81D" strokeWidth="4.500" fill="none" />}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <defs><MedalColors id={id} /></defs>
        <g transform="translate(4 5)" opacity={(0.2 * open).toFixed(3)}><path d={`${strand(-1)}${strand(1)}`} stroke={INK} strokeWidth="9" fill="none" /><path d={ellipse(m.x, m.y, 26)} fill={INK} /></g>
        <FlagRibbon d={strand(-1)} wide={8} /><FlagRibbon d={strand(1)} wide={8} />
        <Medal x={m.x} y={m.y} r={25} tone="gold" id={id} flip={m.flip} yaw={m.yaw} ringed={1} shine={soft(gleam, -0.1, 1.1)} />
        {gleam > 0.6 && gleam < 1.8 && <path d={`M${fine(m.x + 17)} ${fine(m.y - 17)}${sparkle(11 * Math.sin((Math.PI * (gleam - 0.6)) / 1.2) ** 2)}`} fill="#FFFFFF" stroke="#E08A12" strokeWidth="1.200" />}
      </OnObject>
    </>
  );
};
/** A thin star of light round the current point. */
const sparkle = (r: number) => `m0 ${fine(-r)}q${fine(r * 0.12)} ${fine(r * 0.88)} ${fine(r)} ${fine(r)}q${fine(-r * 0.88)} ${fine(r * 0.12)} ${fine(-r)} ${fine(r)}q${fine(-r * 0.12)} ${fine(-r * 0.88)} ${fine(-r)} ${fine(-r)}q${fine(r * 0.88)} ${fine(-r * 0.12)} ${fine(r)} ${fine(-r)}Z`;

/* ------------------------------------------------------------------ ConfettiCannon */
/** Both parts must place the cloud alike: the object part works out the page from its size and its free room. */
const fieldOf = (W: number, H: number, object: { y: number; size: number }): Field => {
  const isShort = H > W;
  const middle = object.y + object.size * 0.47;
  const words = object.y + object.size * 1.04 + 14;
  return { col: isShort ? 30 : 130, from: isShort ? 150 : 190, mouth: isShort ? H - 500 : H - 420, opens: words, x: W / 2, y: middle, wide: isShort ? W * 0.45 : W * 0.3, up: middle - (isShort ? 300 : 60), down: words - middle - 34 };
};
const Scraps: React.FC<{ list: Scrap[] }> = ({ list }) => (
  <g stroke={INK} strokeWidth="2.600">
    {TONES.map((tone, i) => <React.Fragment key={i}>{range(SHADES).map((shade) => { const d = list.filter((s) => !s.isCurl && s.tone === i && s.shade === shade).map((s) => s.d).join(""); return d && <path key={shade} d={d} fill={blendAlong(tone, shade / (SHADES - 1))} />; })}</React.Fragment>)}
    {TONES.map((tone, i) => { const d = list.filter((s) => s.isCurl && s.tone === i).map((s) => s.d).join(""); return d && <g key={i} fill="none"><path d={d} strokeWidth="7.500" /><path d={d} stroke={tone[1]} strokeWidth="3.800" /></g>; })}
  </g>
);
/** One wheel, radius 100, that has rolled by `turn` degrees. */
const CannonWheel: React.FC<{ turn: number }> = ({ turn }) => (
  <g stroke={INK} strokeWidth="6">
    <path d={`${ellipse(0, 0, 100)}${ellipse(0, 0, 76)}`} fill="#DD1F26" fillRule="evenodd" /><path d="M-80 -44A92 92 0 0 1 30 -86" fill="none" stroke="#FF9A8E" strokeWidth="7" /><path d="M84 34A91 91 0 0 1 -20 89" fill="none" stroke="#9E1218" strokeWidth="9" />
    <g transform={`rotate(${fine(turn)})`}>
      <path d={range(10).map((i) => { const a = (i / 10) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const at = (r: number, w: number) => `${fine(c * r - s * w)} ${fine(s * r + c * w)}`; return `M${at(20, -5)}L${at(48, -9)}L${at(78, -5)}V${fine(s * 78 + c * 5)}L${at(78, 5)}L${at(48, 9)}L${at(20, 5)}Z`; }).join("")} fill="#FFC53D" strokeWidth="4" />
      <path d={range(10).map((i) => ellipse(Math.cos((i / 10 + 0.05) * 6.2832) * 88, Math.sin((i / 10 + 0.05) * 6.2832) * 88, 4.5)).join("")} fill="#FFE27A" strokeWidth="2.500" />
    </g>
    <path d={ellipse(0, 0, 27)} fill="#1F6FEB" /><path d={ellipse(0, 0, 13)} fill="#FFC53D" strokeWidth="4" /><path d="M-17 -10A20 20 0 0 1 -3 -20" fill="none" stroke="#A9CBFF" strokeWidth="5" />
  </g>
);
/** The barrel, mouth upwards; 0, 0 = its trunnion. It swells when the shot runs through it. */
const CannonBarrel: React.FC<{ id: string; swell: number; fuse: number; world: number; isFar: boolean }> = ({ id, swell, fuse, world, isFar }) => {
  const w = 1 + swell * 0.12;
  const half = (y: number) => (62 + 22 * ramp(y, -40, 96) + 26 * ramp(-y, 226, 262) ** 2 - 4 * ramp(-y, 40, 226)) * (y < -120 ? 1 : w);
  const side = range(24).map((i) => 96 - i * 15.6);
  const hull = `M${side.map((y) => `${fine(-half(y))} ${fine(y)}`).join("L")}L${[...side].reverse().map((y) => `${fine(half(y))} ${fine(y)}`).join("L")}Q${fine(half(96) * 0.7)} 150 0 150T${fine(-half(96))} 96Z`;
  const band = (y: number, tall: number, color: string, key: string) => <g key={key}><path d={`M${fine(-half(y) - 5)} ${y}Q0 ${y + 24} ${fine(half(y) + 5)} ${y}V${y + tall}Q0 ${y + tall + 24} ${fine(-half(y) - 5)} ${y + tall}Z`} fill={color} /><path d={`M${fine(-half(y) + 8)} ${y + 8}Q-14 ${y + 21} 8 ${y + 21}`} fill="none" stroke="#FFF6CF" strokeWidth="4" /></g>;
  const cord = [[8, 146], [30, 176], [66, 172], [84, 138], [112, 120]] as const;
  const left = Math.max(0, 1 - fuse) * (cord.length - 1);
  const end = Math.min(cord.length - 1, Math.floor(left));
  const tip = left >= cord.length - 1 ? cord[cord.length - 1] : ([mix(cord[end][0], cord[end + 1][0], left - end), mix(cord[end][1], cord[end + 1][1], left - end)] as const);
  const rope = `M0 132L${cord.slice(0, end + 1).map(([x, y]) => `${x} ${y}`).join("L")}L${fine(tip[0])} ${fine(tip[1])}`;
  return (
    <g stroke={INK} strokeWidth="6">
      {fuse < 1 && <><path d={rope} fill="none" strokeWidth={fine(13 * (1 - soft(fuse, 0.8, 1)))} /><path d={rope} fill="none" stroke="#E8D3A6" strokeWidth={fine(6 * (1 - soft(fuse, 0.8, 1)))} strokeDasharray="6 5" /></>}
      <path d={hull} fill={`url(#${id}red)`} />
      {/* white stars on a blue middle */}
      <path d={`M${fine(-half(-30))} -30Q0 -6 ${fine(half(-30))} -30L${fine(half(-150))} -150Q0 -126 ${fine(-half(-150))} -150Z`} fill={`url(#${id}blue)`} />
      <path d={[[-40, -106, 11], [0, -64, 15], [40, -106, 11], [-42, -48, 8], [43, -50, 8], [0, -112, 8]].map(([x, y, r]) => starPath(x, y, r, x * 0.01)).join("")} fill="#FFFFFF" stroke="none" />
      {band(-36, 13, "#FFC53D", "a")}{band(-160, 13, "#FFC53D", "b")}{band(60, 15, "#FFC53D", "c")}{band(-226, 10, "#FFE27A", "d")}
      <path d={`M${fine(-half(20) + 13)} 36L${fine(-half(-20) + 12)} -18M${fine(-half(-172) + 12)} -178V-214`} stroke="#FFB3A8" strokeWidth="9" fill="none" />
      <path d={`M${fine(half(80) - 6)} 100Q${fine(half(0) - 8)} -60 ${fine(half(-220) - 6)} -222L${fine(half(-220) - 20)} -218Q${fine(half(0) - 30)} -60 ${fine(half(80) - 26)} 110Z`} fill="#0C1628" opacity="0.2" stroke="none" />
      {/* the mouth */}
      <path d={ellipse(0, -264, half(-262) + 5, 25)} fill="#FFC53D" /><path d={ellipse(0, -266, half(-262) - 9, 17)} fill="#2A1216" strokeWidth="4.500" /><path d={`M${fine(-half(-262) + 2)} -260Q-60 -245 -20 -242`} stroke="#FFF6CF" strokeWidth="4.500" fill="none" />
      <path d={`M-20 148Q-22 172 0 173T20 148Q0 158 -20 148Z`} fill="#FFC53D" />
      {/* sparks of the fuse */}
      {!isFar && fuse > 0 && fuse < 1 && <g transform={`translate(${fine(tip[0])} ${fine(tip[1])}) scale(${(soft(fuse, 0, 0.16) * (1 - soft(fuse, 0.86, 1))).toFixed(3)})`}>
        {/* every spark flies out and dies on its own */}
        {range(12).map((i) => { const life = world * 0.075 + i * 0.618; const [n, k] = [Math.floor(life), life % 1]; const a = i * 2.4 + n * 1.3; const [far, long] = [8 + (20 + 16 * pick(i + n * 12, "cfs")) * k, 11 * Math.sin(Math.PI * k)]; return <path key={i} d={`M${fine(Math.cos(a) * far)} ${fine(Math.sin(a) * far)}L${fine(Math.cos(a) * (far + long))} ${fine(Math.sin(a) * (far + long))}`} stroke="#E0701A" strokeWidth={fine(4.8 * Math.sin(Math.PI * k))} />; })}
        <path d={starPath(0, 0, 14 + 1.5 * Math.sin(world * 0.4), world * 0.09, 0.5)} fill="#FFE27A" stroke="#E0701A" strokeWidth="3.500" /></g>}
    </g>
  );
};
/** A stopwatch, radius 100; a small window shows what time does. */
const StopWatch: React.FC<{ id: string; world: number; t: number; mode: ReturnType<typeof modeAt> }> = ({ id, world, t, mode }) => {
  const push = [STOP.first - 18, STOP.back, STOP.again, STOP.last - 18].reduce((sum, at) => sum + bump(t, at - 14, at + 14), 0);
  const a = world * 6;
  return (
    <g stroke={INK} strokeWidth="6">
      <g transform={`translate(0 ${fine(push * 9)})`}><path d="M-10 -132h20v30h-20Z" fill="#6D7B97" /><path d="M-23 -150Q0 -160 23 -150V-130Q0 -122 -23 -130Z" fill={`url(#${id}brass)`} /><path d="M-12 -150V-129M0 -152V-127M12 -150V-129" stroke="#8D5A0C" strokeWidth="3" /></g>
      {[-1, 1].map((s) => <path key={s} d="M-8 -126h16v26h-16Z" transform={`rotate(${s * 42})`} fill="#A9B6CE" />)}
      <path d={ellipse(0, 0, 108)} fill={`url(#${id}steel)`} /><path d={ellipse(0, 0, 90)} fill="#FFFFFF" /><path d="M-79 34A86 86 0 0 1 34 -79A96 96 0 0 0 -79 34Z" fill="#C9D4E8" stroke="none" />
      <path d={range(60).map((i) => { const q = (i / 60) * Math.PI * 2; const r = i % 5 ? 78 : 70; return `M${fine(Math.sin(q) * 84)} ${fine(-Math.cos(q) * 84)}L${fine(Math.sin(q) * r)} ${fine(-Math.cos(q) * r)}`; }).join("")} strokeWidth="2.400" />
      <g fill={INK} fontSize="24" {...LETTERS}>{[60, 15, 30, 45].map((v, i) => <text key={v} x={fine(Math.sin((i * Math.PI) / 2) * 50)} y={fine(-Math.cos((i * Math.PI) / 2) * 53 + 8)}>{v}</text>)}</g>
      {/* window: running, stopped, backwards */}
      <path d="M-25 14h50q6 0 6 6v18q0 6 -6 6h-50q-6 0 -6 -6v-18q0 -6 6 -6Z" fill={blend(blend("#22A05A", "#1F6FEB", mode.pause), "#DD1F26", mode.back)} strokeWidth="3.500" />
      <g fill="#FFFFFF" stroke="none"><path d="M-7 19v20l16 -10Z" opacity={Math.max(0, 1 - 2 * Math.max(mode.pause, mode.back)).toFixed(3)} /><path d="M-9 20h6v18h-6ZM3 20h6v18h-6Z" opacity={soft(mode.pause, 0.5, 1).toFixed(3)} /><path d="M-1 20v18l-13 -9ZM13 20v18l-13 -9Z" opacity={soft(mode.back, 0.5, 1).toFixed(3)} /></g>
      <g transform={`rotate(${fine(a)})`}><path d="M-3.500 20L-1.500 -74H1.500L3.500 20Z" fill="#DD1F26" strokeWidth="3" /><path d={ellipse(0, 24, 7)} fill="#DD1F26" strokeWidth="3" /></g>
      <path d={ellipse(0, 0, 8)} fill="#FFC53D" strokeWidth="3.500" />
      <path d="M-62 -34Q-42 -66 -10 -72Q-46 -48 -54 -22Z" fill="#FFFFFF" opacity="0.9" stroke="none" /><path d="M95 -30A100 100 0 0 1 60 79" stroke="#FFFFFF" strokeWidth="5" fill="none" opacity="0.6" />
    </g>
  );
};
/** A drum of the circus, 0, 0 = middle of its foot. */
const CircusDrum: React.FC<{ id: string; half: number; high: number }> = ({ id, half, high }) => {
  const at = (s: number, y: number) => { const w = mix(half * 0.84, half, y / high); return `${fine(Math.sin(s) * w)} ${fine(-high + y + Math.cos(s) * w * 0.24)}`; };
  return (
    <g stroke={INK} strokeWidth="6">
      <path d={`M${range(13).map((i) => at(-1.5708 + (i / 12) * 3.1416, 0)).join("L")}L${range(13).map((i) => at(1.5708 - (i / 12) * 3.1416, high)).join("L")}Z`} fill="#FFF6E4" />
      <path d={range(4).map((i) => { const [a, b] = [-1.5708 + i * 0.8976, -1.5708 + i * 0.8976 + 0.4488]; const m = (a + b) / 2; return `M${at(a, 0)}L${at(m, high)}L${at(b, 0)}Z`; }).join("")} fill="#1F6FEB" strokeWidth="4" />
      <path d={`M${range(9).map((i) => at(0.55 + (i / 8) * 1.02, 0)).join("L")}L${range(9).map((i) => at(1.5708 - (i / 8) * 1.02, high)).join("L")}Z`} fill={INK} opacity="0.16" stroke="none" />
      <path d={ellipse(0, -high, half * 0.84 + 7, half * 0.21 + 5)} fill="#FFC53D" /><path d={ellipse(0, -high - 3, half * 0.84 - 7, half * 0.21 - 5)} fill={`url(#${id}red)`} strokeWidth="4" />
      <path d={`M${range(13).map((i) => at(-1.5708 + (i / 12) * 3.1416, high - 9)).join("L")}`} fill="none" strokeWidth="15" /><path d={`M${range(13).map((i) => at(-1.5708 + (i / 12) * 3.1416, high - 9)).join("L")}`} fill="none" stroke="#FFC53D" strokeWidth="6.500" />
    </g>
  );
};
/** The ring of the circus: sawdust, and the red and white kerb that runs round it. */
const Manege: React.FC<{ page: Page; back: number; id: string }> = ({ page, back, id }) => {
  const { W, H } = page;
  const [rx, ry, cy] = page.isShort ? [W * 0.74, 170, back + 170] : [W * 0.6, 96, back + 96];
  const rim = (a: number, grow = 0) => [W / 2 + Math.cos(a) * (rx + grow), cy + Math.sin(a) * (ry + grow * 0.3)] as const;
  const [n, high] = [page.isShort ? 26 : 44, page.isShort ? 40 : 28];
  const blocks = range(n).map((i) => { const [a, b] = [Math.PI + (i / n) * Math.PI, Math.PI + ((i + 1) / n) * Math.PI]; const m = (a + b) / 2; return { i, d: poly([rim(a), rim(m), rim(b), ...[b, m, a].map((q) => { const [x, y] = rim(q); return [x, y - high] as const; })]), top: poly([...[a, m, b].map((q) => { const [x, y] = rim(q); return [x, y - high] as const; }), ...[b, m, a].map((q) => { const [x, y] = rim(q, 34); return [x, y - high] as const; })]) }; });
  return (
    <g stroke={INK}>
      <path d={`M-14 ${H + 20}V${fine(cy)}${range(41).map((i) => { const [x, y] = rim(Math.PI + (i / 40) * Math.PI, 36); return `L${fine(x)} ${fine(y - high)}`; }).join("")}L${W + 14} ${H + 20}Z`} fill={`url(#${id}sand)`} strokeWidth="6" />
      {[0, 1].map((odd) => <React.Fragment key={odd}><path d={blocks.filter((b) => b.i % 2 === odd).map((b) => b.d).join("")} fill={odd ? "#F4E8D2" : "#DD1F26"} strokeWidth="4" /><path d={blocks.filter((b) => b.i % 2 === odd).map((b) => b.top).join("")} fill={odd ? "#FFFFFF" : "#FF6B5E"} strokeWidth="4" /></React.Fragment>)}
      <path d={blocks.filter((b) => b.i % 2 === 0).map((b) => { const [x, y] = rim(Math.PI + ((b.i + 0.5) / n) * Math.PI); return starPath(x, y - high * 0.48, high * 0.24, 0); }).join("")} fill="#FFC53D" stroke="none" />
      {/* sawdust: raked arcs, crumbs and trodden spots */}
      <path d={[0.86, 0.68, 0.5].map((k) => `M${range(25).map((i) => { const a = Math.PI + (i / 24) * Math.PI; return `${fine(W / 2 + Math.cos(a) * rx * k)} ${fine(cy + 26 + Math.sin(a) * ry * k + 3 * Math.sin(i * 1.7))}`; }).join("L")}`).join("")} fill="none" stroke="#D9A867" strokeWidth="5" />
      <path d={range(90).map((i) => { const x = pick(i, "csx") * W; const y = mix(back + 60, H - 6, pick(i, "csy") ** 0.8); return `M${fine(x)} ${fine(y)}l${fine(5 + pick(i, "csw") * 9)} ${fine((pick(i, "csa") - 0.5) * 7)}`; }).join("")} stroke="#C48A45" strokeWidth="3.500" />
      <path d={range(50).map((i) => `M${fine(pick(i, "ctx") * W)} ${fine(mix(back + 70, H - 6, pick(i, "cty")))}h.1`).join("")} stroke="#FFF1D2" strokeWidth="7" />
    </g>
  );
};
/** A cannon fires confetti past the words, a stopwatch stops the world: we walk round the cloud, it runs back into the barrel, and again. */
export const CannonRing: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort } = page;
  const world = worldAt(t);
  const view = viewAt(t);
  const mode = modeAt(t);
  const field = fieldOf(W, H, page.object);
  const up = (1 - soft(t, 0, 40)) * (H - page.near);
  const k = isShort ? 1.1 : 0.86;
  const back = isShort ? H - 270 : Math.max(page.near + 40, H - 170);
  const aim = isShort ? -26 : -12; // degrees
  const kick = recoilAt(world);
  const tilt = (aim * Math.PI) / 180;
  const pivot = { x: field.from + Math.sin(-tilt) * 264 * k, y: field.mouth + Math.cos(tilt) * 264 * k };
  const ground = pivot.y + 128 * k;
  const roll = kick * 26 * k;
  const swell = swellAt(world);
  const scraps = scrapsAt(world, view, field, isLite ? 0.45 : 1).filter((s) => !s.isNear || s.isInJet);
  const smoke = smokeAt(world).map((s) => ({ x: s.x * 74 * k, y: -264 * k + s.y * 74 * k, r: s.r * 74 * k }));
  const flash = soft(world, FIRE - 1, FIRE + 6) * (1 - soft(world, FIRE + 5, FIRE + 17)); // it swells and sinks
  const glare = (0.92 * soft(flash, 0, 0.45)).toFixed(3);
  const watch = isShort ? { x: W * 0.8, y: H - 356, k: Math.min(1.2, (H - 356 - page.near - 14) / 160) } : { x: W - 176, y: H - 312, k: 1.12 };
  const drum = isShort ? { x: W * 0.8, y: H - 74, half: 152, high: H - 74 - (watch.y + 106 * watch.k) } : { x: W - 176, y: H - 48, half: 126, high: H - 48 - (watch.y + 106 * watch.k) };
  const ball = ballAt(world);
  const pad = isShort ? { x: W * 0.53, y: H - 128, high: Math.max(90, H - 128 - 62 - 66 - page.near - 60) } : { x: W * 0.34, y: H - 52, high: 54 };
  const br = isShort ? 58 : 34;
  const ballY = pad.y - (isShort ? 62 : 38) - br - ball.high * pad.high;
  const dust = kick * (1 - ramp(world, FIRE + 6, FIRE + 40));
  const shadow = (x: number, y: number, rx: number, ry: number, o = 0.3) => <path d={ellipse(x, y, rx, ry)} fill="#6E3B18" opacity={o.toFixed(2)} />;
  return (
    <Full opacity={seen}>
      <defs>
        <Across id={`${id}brass`} stops={BRASS} /><Across id={`${id}steel`} stops={STEEL} />
        <Across id={`${id}red`} stops={[[0, "#C51A21"], [0.22, "#F2484A"], [0.5, "#DD1F26"], [1, "#8E1016"]]} /><Across id={`${id}blue`} stops={[[0, "#1554C0"], [0.24, "#4E92F8"], [0.55, "#1F6FEB"], [1, "#0F3D8E"]]} />
        <Across id={`${id}sand`} isDown stops={[[0, "#F0CB92"], [1, "#E5B471"]]} />
      </defs>
      <g transform={`translate(0 ${fine(up)})`}>
        <Manege page={page} back={back} id={id} />
        {/* the ball that jumps with the world's time */}
        {shadow(pad.x + 14, pad.y + 2, 92 * (isShort ? 1 : 0.62), 17 * (isShort ? 1 : 0.62))}
        <g transform={`translate(${fine(pad.x)} ${fine(pad.y)}) scale(${isShort ? 1 : 0.62})`}><CircusDrum id={id} half={82} high={62} /></g>
        {shadow(pad.x, pad.y - (isShort ? 63 : 38), br * mix(0.85, 0.4, ball.high), br * 0.2, 0.42 * (1 - ball.high * 0.6))}
        <g transform={`translate(${fine(pad.x)} ${fine(ballY + ball.squash * br * 0.18)}) scale(${fine((br * (1 + ball.squash * 0.16)) * 10) + "e-3"} ${fine((br * (1 - ball.squash * 0.2)) * 10) + "e-3"})`} stroke={INK}>
          <path d={ellipse(0, 0, 100)} fill="#FFFFFF" strokeWidth="11" />
          <g transform={`rotate(${fine(ball.turn)})`}><path d="M0 0L-26 -96A100 100 0 0 1 60 -80ZM0 0L96 26A100 100 0 0 1 44 90ZM0 0L-44 90A100 100 0 0 1 -98 18Z" fill="#DD1F26" strokeWidth="6" /><path d={ellipse(0, 0, 20)} fill="#FFC53D" strokeWidth="6" /></g>
          <path d="M66 -72A98 98 0 0 1 -60 78A112 112 0 0 0 66 -72Z" fill={INK} opacity="0.2" stroke="none" /><path d="M-64 -34A72 72 0 0 1 -30 -66" fill="none" stroke="#FFFFFF" strokeWidth="13" />
        </g>
        {/* the stopwatch on its drum */}
        {shadow(drum.x + 22, drum.y + 4, drum.half * 1.1, drum.half * 0.2)}
        <g transform={`translate(${fine(drum.x)} ${fine(drum.y)})`}><CircusDrum id={id} half={drum.half} high={drum.high} /></g>
        <g transform={`translate(${fine(watch.x)} ${fine(watch.y)}) scale(${watch.k.toFixed(3)})`}>
          <StopWatch id={id} world={world} t={t} mode={mode} />
          {/* rings of standing time go out from it at each press */}
          {[STOP.first - 18, STOP.back, STOP.last - 18].map((at) => { const q = ramp(t, at, at + 50); return q > 0 && q < 1 && <path key={at} d={ellipse(0, 0, 108 + 50 * soft(q, 0, 1))} fill="none" stroke={at === STOP.back ? "#DD1F26" : "#1F6FEB"} strokeWidth={fine(8 * Math.sin(Math.PI * q))} opacity={soft(Math.sin(Math.PI * q), 0, 0.3).toFixed(3)} />; })}
        </g>
        {/* the cannon: far wheel, smoke, barrel, cheek, near wheel */}
        {shadow(pivot.x + 40 + roll, ground + 4, 200 * k, 26 * k)}
        <g transform={`translate(${fine(pivot.x + roll)} ${fine(pivot.y)}) scale(${k})`}>
          <g transform="translate(62 14) scale(.93)"><CannonWheel turn={(roll / k) * 0.55} /></g>
          <path d="M-70 62L-46 2Q0 -34 46 2L190 96V126H-20Q-74 124 -70 62Z" fill={`url(#${id}blue)`} stroke={INK} strokeWidth="6" /><path d="M-56 62L-36 10Q0 -18 38 12L150 86" fill="none" stroke="#FFC53D" strokeWidth="5" />
        </g>
        <g transform={`translate(${fine(pivot.x + roll * 0.6)} ${fine(pivot.y + kick * 17 * k)}) rotate(${fine(aim - kick * 2.5)})`}>
          {flash > 0 && <path d={`${starPath(0, -300 * k, 150 * k * flash, 0.3, 0.42)}`} fill="#FFC53D" stroke="#E0701A" strokeWidth="6" opacity={glare} />}
          {flash > 0 && <path d={starPath(0, -292 * k, 92 * k * flash, 0.8, 0.45)} fill="#FFF3C4" opacity={glare} />}
          {smoke.length > 0 && <><path d={balls(smoke)} fill="#DCE3F0" stroke="#6E7F9F" strokeWidth="7" /><path d={balls(smoke)} fill="#C5D0E3" /><path d={balls(smoke, -5, -0.14, -0.16)} fill="#EEF2F9" /></>}
          <g transform={`scale(${k})`}><CannonBarrel id={id} swell={swell} fuse={fuseAt(world)} world={world} isFar={false} /></g>
        </g>
        <g transform={`translate(${fine(pivot.x + roll)} ${fine(pivot.y)}) scale(${k})`}>
          <path d="M-52 84Q-10 20 60 58L196 108Q208 128 190 130H-30Q-60 122 -52 84Z" fill="#1F6FEB" stroke={INK} strokeWidth="6" /><path d="M-36 86Q-6 42 56 72L172 112" fill="none" stroke="#FFC53D" strokeWidth="5" /><path d="M176 104l30 -8q14 4 10 16l-26 14Z" fill="#FFC53D" stroke={INK} strokeWidth="5" />
          <g transform="translate(0 22)"><CannonWheel turn={(roll / k) * 0.55} /></g>
        </g>
        {/* the blow whirls up sawdust behind the wheels */}
        {dust > 0 && (() => { const whirl = range(11).map((i) => ({ x: pivot.x + (i % 2 ? 1 : -0.6) * (70 + 90 * dust * (0.4 + pick(i, "cdx"))) * k, y: ground - 8 - 46 * dust * pick(i, "cdy"), r: 30 * k * dust * (0.5 + pick(i, "cdr")) })); return <><path d={balls(whirl)} fill="#F7E2BC" stroke="#B97A3E" strokeWidth="6" /><path d={balls(whirl)} fill="#EFD3A2" /><path d={balls(whirl, -2, -0.14, -0.18)} fill="#FBEBCB" /></>; })()}
      </g>
      <Scraps list={scraps} />
    </Full>
  );
};
/** The near half of the cloud, in front of the object. */
export const CannonCloud: React.FC<ObjectFx> = ({ size, duration, room, ...fx }) => {
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const isShort = H > W;
  // a scene on 16:9 is enlarged by 1.5 at most: the object keeps the size a one-line headline gives it
  const whole = isShort ? size : size * 1.5;
  const object = isShort ? { y: 268 + (room ?? 30) * (size / 200), size: whole } : { y: deriveZone("long", { object: size, gap: 29.5, text: "One line", size: 105, maxWidth: 1500, below: 0 }).object.y, size: whole };
  const near = scrapsAt(worldAt(t), viewAt(t), fieldOf(W, H, object), isLite ? 0.45 : 1).filter((s) => s.isNear && !s.isInJet);
  if (!near.length) return null;
  const unit = object.size / 200;
  return <OnObject size={size} opacity={seen}><g transform={`scale(${(1 / unit).toFixed(5)}) translate(${fine(object.size / 2 - W / 2)} ${fine(-object.y)})`}><Scraps list={near} /></g></OnObject>;
};

/* ------------------------------------------------------------------ SkyLanterns */
const WISHES = ["JOB", "VISUM", "TEAM", "GLÜCK", "B2", "GEHALT", "MUT", "FREUNDE"];
/** The paper, mouth at 0, 0, 122 high when it is full; slack paper is lower and crumpled. */
const paperPath = (fill: number, seed = 0) => {
  const slack = 1 - fill;
  const high = mix(0.4, 1, fill);
  const wide = mix(0.78, 1, fill);
  const half = (s: number) => (s < 0.7 ? mix(30, 47, Math.sin((s / 0.7) * 1.5708)) : 47 * Math.sqrt(Math.max(0, 1 - ((s - 0.7) / 0.3) ** 2.3))) * wide;
  const side = (sign: number) => range(23).map((i) => { const s = 1 - (1 - i / 22) ** 1.8; return [sign * half(s) + Math.sin(s * 17 + seed + sign) * 7 * slack, -122 * high * s + Math.sin(s * 11 + seed * 2) * 3 * slack] as const; });
  const [left, right] = [side(-1), side(1).reverse()];
  return `M${[...left, ...right].map(([x, y]) => `${fine(x)} ${fine(y)}`).join("L")}Q0 7 ${fine(left[0][0])} 0Z`;
};
const seamPath = (fill: number, at: number, seed = 0) => `M${fine(at * 30)} ${fine(4 - Math.abs(at) * 3)}${range(11).map((i) => { const s = 1 - (1 - (i + 1) / 11) ** 1.6; const half = s < 0.7 ? mix(30, 47, Math.sin((s / 0.7) * 1.5708)) : 47 * Math.sqrt(Math.max(0, 1 - ((s - 0.7) / 0.3) ** 2.3)); return `L${fine(at * half * mix(0.78, 1, fill) + Math.sin(s * 15 + seed + at * 4) * 6 * (1 - fill))} ${fine(-122 * mix(0.4, 1, fill) * s)}`; }).join("")}`;
const FLAME = "M0 0C-9 -5 -8 -15 0 -26C8 -15 9 -5 0 0Z";
/** One lantern with its fire and a wish on a tag. */
const LanternDrawing: React.FC<{ id: string; lantern: Lantern; t: number; wide: number }> = ({ id, lantern, t, wide }) => {
  const { x, y, k, lean, fill, seed, glow, seen } = lantern;
  const word = WISHES[seed % WISHES.length];
  const tag = 22 + word.length * 8.4;
  const swing = Math.sin(t * 0.055 + seed * 1.9) * 8 * soft(fill, 0.7, 1);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${((wide / 94) * k).toFixed(4)}) rotate(${fine(lean)})`} stroke="#5C1F0E" opacity={seen.toFixed(3)}>
      <path d={paperPath(fill, seed)} fill={`url(#${id}paper)`} strokeWidth="5" />
      <path d={paperPath(fill, seed)} fill={`url(#${id}fire)`} stroke="none" opacity={Math.min(1, glow * 0.95).toFixed(2)} />
      <path d={`${seamPath(fill, -0.62, seed)}${seamPath(fill, -0.16, seed)}${seamPath(fill, 0.36, seed)}${seamPath(fill, 0.76, seed)}`} fill="none" stroke="#B4461A" strokeWidth="2.200" opacity="0.7" />
      <path d={`M${fine(-38 * mix(0.78, 1, fill))} ${fine(-92 * mix(0.4, 1, fill))}Q-36 ${fine(-112 * mix(0.4, 1, fill))} -14 ${fine(-117 * mix(0.4, 1, fill))}`} stroke="#FFF3C4" strokeWidth="5" fill="none" opacity={(fill ** 3).toFixed(2)} />
      {/* mouth: hoop, wires, fire */}
      <path d={ellipse(0, 1, 30 * mix(0.78, 1, fill), 6.500)} fill="#7A2A10" strokeWidth="4" />
      {glow > 0 && <g transform={`translate(0 5) scale(${glow.toFixed(3)} ${(glow * (1 + 0.1 * Math.sin(t * 0.19 + seed))).toFixed(3)})`}><path d={FLAME} fill="#FFF6C8" stroke="#F58A1F" strokeWidth="4" /></g>}
      <path d="M-29 2Q0 14 29 2" fill="none" stroke="#5C1F0E" strokeWidth="3" />
      {k > 0.34 && <g transform={`translate(0 8) rotate(${fine(swing - lean)})`} opacity={ramp(k, 0.34, 0.42)}><path d="M0 0V26" strokeWidth="2.400" fill="none" /><path d={`M${fine(-tag / 2)} 33L${fine(-tag / 2 + 8)} 26H${fine(tag / 2 - 8)}L${fine(tag / 2)} 33V48H${fine(-tag / 2)}Z`} fill="#FFFDF4" strokeWidth="3.500" /><text x="0" y="44.500" fontSize="17.500" fill={INK} {...LETTERS}>{word}</text></g>}
    </g>
  );
};
/** Two colours of the evening, mixed; `dusk` 0 to 1. */
const evening = (from: string, to: string, dusk: number) => interpolateColors(dusk, [0, 1], [from, to]);
const RIDGES = [{ y: 0.42, high: 122, n: 9, tones: ["#C8B9E4", "#7D7FC4"], seed: 1 }, { y: 0.5, high: 84, n: 13, tones: ["#9FA3D8", "#525CA8"], seed: 2 }] as const;
const Swan: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => (
  <g transform={`translate(${fine(x)} ${fine(y + Math.sin(t * 0.08) * 1.2)}) scale(${k} ${Math.abs(k)})`} stroke="#1B2352" strokeWidth="4">
    <path d="M-62 14Q-30 20 0 15T64 16" stroke="#CFD8FF" strokeWidth="3" fill="none" opacity="0.8" />
    <path d="M-40 -2C-34 14 24 16 32 0C36 -10 28 -16 22 -14C18 -30 34 -36 32 -50C30 -64 14 -64 12 -52L4 -47L13 -46C22 -46 14 -34 10 -26C6 -14 -10 -22 -24 -18C-34 -16 -48 -14 -52 -10Q-46 -6 -40 -2Z" fill="#FFFFFF" transform="scale(-1 1) translate(-6 0)" />
    <path d="M28 -4C14 -18 -8 -18 -18 -8C-8 2 12 6 28 -4Z" fill="#D5DBF5" strokeWidth="3" /><path d="M-7 -47L3 -48L-5 -53Z" fill="#F58A1F" strokeWidth="2.500" />
  </g>
);
const RowingBoat: React.FC<{ id: string }> = ({ id }) => ( // 0, 0 = middle of its gunwale
  <g stroke={INK} strokeWidth="6">
    <path d="M-150 -20Q0 26 150 -20Q126 6 84 14Q0 30 -84 14Q-126 6 -150 -20Z" fill="#7A3F1D" />
    <path d="M-70 4L-58 -8H-22L-26 14ZM36 14L32 -8H66L82 4Z" fill="#C98A4B" strokeWidth="4" />
    <path d="M-156 -22Q0 34 156 -22C146 40 104 66 60 68H-60C-104 66 -146 40 -156 -22Z" fill={`url(#${id}hull)`} />
    <path d="M-149 2Q0 54 149 2L142 18Q0 70 -142 18Z" fill="#FFF6E4" strokeWidth="4" /><path d="M-156 -22Q0 34 156 -22" fill="none" strokeWidth="13" /><path d="M-156 -22Q0 34 156 -22" fill="none" stroke="#E2AE78" strokeWidth="6" />
    <path d="M44 6L150 -58" strokeWidth="12" /><path d="M44 6L150 -58" stroke="#E2AE78" strokeWidth="5" /><path d="M140 -62L176 -88Q190 -90 184 -76L152 -46Z" fill="#E2AE78" strokeWidth="5" />
  </g>
);
/** A lake at nightfall: lanterns with wishes are filled on the jetty, rise past the words and get small among the first stars. */
export const LanternLake: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, near } = page;
  const come = soft(t, 0, 38);
  const dusk = soft(t, 10, 120);
  const high = H - near;
  const shore = near + high * (isShort ? 0.43 : 0.5);
  const spots = isShort ? [{ x: W * 0.235, y: H - 152 }, { x: W * 0.8, y: H - 176 }, { x: W * 0.575, y: H - 132 }] : [{ x: W * 0.13, y: H - 74 }, { x: W * 0.945, y: H - 92 }, { x: W * 0.875, y: H - 70 }];
  const lake: Lake = { W, spots, shore: shore - 6, near, wordsTop: page.wordsTop, wordsLeft: page.wordsLeft, wordsRight: page.wordsRight, sky: isShort ? page.ceiling + 14 : 34 };
  const big = bigAt(t, lake);
  const far = farAt(t, lake, isLite ? 9 : undefined);
  const wide = isShort ? 132 : 112;
  const small = (k: number) => 40 * k;
  const c = (from: string, to: string) => evening(from, to, dusk);
  const glitter = [...big.map((l) => glitterAt(l.x, 1.25 * Math.min(1, l.glow) * (0.35 + l.k), t, l.seed, shore, H - 20)), ...far.map((l) => glitterAt(l.x, 0.34 * l.k, t, l.seed, shore, mix(shore, H, 0.4)))].flat();
  const waves = range(26).map((i) => { const s = ((i * 0.618) % 1) ** 1.5; const y = mix(shore + 10, H - 12, s); const x = ((pick(i, "lwx") * (W + 200) + t * mix(0.15, 0.7, s)) % (W + 200)) - 100; const long = mix(18, 92, s) * (0.75 + 0.25 * Math.sin(t * 0.07 + i)); return `M${fine(x)} ${fine(y)}q${fine(long / 4)} ${fine(-mix(1.5, 6, s))} ${fine(long / 2)} 0t${fine(long / 2)} 0`; }).join("");
  const ridge = (r: (typeof RIDGES)[number]) => { const base = shore + 2; const top = shore - r.high * (isShort ? 1 : 0.62) * (high / (isShort ? 630 : 330) + (isShort ? 0 : 0.3)); return `M-10 ${fine(base)}${range(r.n * 2 + 1).map((i) => `L${fine((i / (r.n * 2)) * (W + 20) - 10)} ${fine(mix(base - 12, top, i % 2 ? 0.55 + 0.45 * pick(i, `lr${r.seed}`) : 0.15 + 0.3 * pick(i, `lr${r.seed}`)))}`).join("")}L${W + 10} ${fine(base)}Z`; };
  const windows = ramp(dusk, 0.35, 0.8);
  const village = isShort ? W * 0.5 : W * 0.5;
  const bob = Math.sin(t * 0.06) * 3;
  const swanX = isShort ? W * 0.2 + t * 0.5 : W * 0.34 + t * 0.6;
  const jetty = isShort ? { left: W * 0.42, y: H - 122 } : { left: W * 0.7, y: H - 62 };
  const boat = { x: spots[0].x, y: spots[0].y + (isShort ? 26 : 22) + bob, k: isShort ? 1.06 : 0.92 };
  const stars = range(isShort ? 26 : 40).map((i) => ({ x: pick(i, "lsx") * W, y: mix(near + 44, shore - 60, pick(i, "lsy")), r: mix(1.6, 3.6, pick(i, "lsr") ** 2) * (1 + 0.25 * Math.sin(t * 0.09 + i * 2)) }));
  return (
    <Full opacity={seen}>
      <defs>
        <linearGradient id={`${id}sky`} x2="0" y2="1"><stop offset="0" stopColor={c("#FBE3D6", "#A9A6E0")} stopOpacity="0" /><stop offset="0.24" stopColor={c("#FBD9C6", "#8F8FD8")} stopOpacity="0.78" /><stop offset="0.6" stopColor={c("#FFC9A0", "#C98BC0")} /><stop offset="1" stopColor={c("#FFB67A", "#FF9E6B")} /></linearGradient>
        <Across id={`${id}lake`} isDown stops={[[0, c("#FFCBA2", "#D98BA8")], [0.16, c("#C8B8E6", "#6F6BBE")], [0.55, c("#8FA6E6", "#323E92")], [1, c("#5E7FD0", "#17205A")]]} />
        <Across id={`${id}paper`} isDown stops={[[0, "#C94A1C"], [0.45, "#F08A2A"], [1, "#FFD98A"]]} />
        <radialGradient id={`${id}fire`} cx="0.5" cy="0.9" r="0.85"><stop offset="0" stopColor="#FFF9D6" /><stop offset="0.35" stopColor="#FFD75E" stopOpacity="0.9" /><stop offset="0.8" stopColor="#F7922D" stopOpacity="0.25" /><stop offset="1" stopColor="#F7922D" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}halo`}><stop offset="0" stopColor="#FFC766" stopOpacity="0.62" /><stop offset="0.45" stopColor="#FF9E4A" stopOpacity="0.24" /><stop offset="1" stopColor="#FF9E4A" stopOpacity="0" /></radialGradient>
        <Across id={`${id}hull`} isDown stops={[[0, "#2F6BDB"], [1, "#143A86"]]} /><Across id={`${id}planks`} isDown stops={[[0, c("#D9A067", "#A8694A")], [1, c("#F0C78A", "#D08A5C")]]} />
      </defs>
      <g opacity={come.toFixed(3)} transform={`translate(0 ${fine((1 - come) * 60)})`}>
        <path d={`M0 ${fine(near)}H${W}V${fine(shore + 4)}H0Z`} fill={`url(#${id}sky)`} />
        {windows > 0 && <path d={stars.map((s) => ellipse(s.x, s.y, s.r)).join("")} fill="#FFFFFF" opacity={(windows * 0.95).toFixed(2)} />}
        {RIDGES.map((r) => <path key={r.seed} d={ridge(r)} fill={c(r.tones[0], r.tones[1])} stroke={c("#7C7FBE", "#2A3277")} strokeWidth="4" />)}
        {/* the far shore: firs, a village with a church, its lights go on */}
        <path d={`M-10 ${fine(shore + 4)}${range(55).map((i) => { const x = (i / 54) * (W + 20) - 10; const gap = Math.abs(x - village) < 150; return `L${fine(x)} ${fine(shore - (gap ? 10 : i % 2 ? 20 + 22 * pick(i, "lfr") : 12))}`; }).join("")}L${W + 10} ${fine(shore + 4)}Z`} fill={c("#5F7F9E", "#1F2A66")} stroke={c("#3C5678", "#121A48")} strokeWidth="4" />
        <g transform={`translate(${fine(village)} ${fine(shore - 6)}) scale(${isShort ? 1 : 0.72})`} stroke="#141C4C" strokeWidth="4">
          <path d="M-128 0V-26H-84V0ZM-78 0V-34H-42V0ZM-38 0V-24H-8V0ZM22 0V-30H62V0ZM68 0V-24H112V0Z" fill={c("#FFF1DC", "#8C86C4")} /><path d="M-134 -24L-106 -46L-78 -24ZM-84 -32L-60 -54L-36 -32ZM-42 -22L-23 -40L-4 -22ZM16 -28L42 -52L68 -28ZM62 -22L90 -42L118 -22Z" fill={c("#D8574A", "#6B2F63")} />
          <path d="M-4 0V-62H20V0Z" fill={c("#FFF1DC", "#8C86C4")} /><path d="M-8 -60L8 -104L24 -60Z" fill={c("#5C8F7C", "#2E4A72")} /><path d="M8 -104V-116M3 -111H13" fill="none" strokeWidth="3" />
          {windows > 0 && <path d="M-118 -16h10v9h-10ZM-102 -16h10v9h-10ZM-68 -22h9v10h-9ZM-30 -15h9v8h-9ZM4 -48h8v12h-8ZM30 -20h9v10h-9ZM46 -20h9v10h-9ZM78 -15h10v8h-10ZM94 -15h10v8h-10Z" fill="#FFD766" stroke="none" opacity={windows.toFixed(2)} />}
        </g>
        {/* the lake: sky on it, mirrored shore, waves, light of the lanterns */}
        <path d={`M-10 ${fine(shore)}H${W + 10}V${H + 10}H-10Z`} fill={`url(#${id}lake)`} stroke={c("#7C7FBE", "#2A3277")} strokeWidth="3" />
        <path d={range(8).map((i) => { const y = shore + 5 + i * 9; const half = (150 - i * 8) * (0.9 + 0.1 * Math.sin(t * 0.07 + i * 1.9)); return `M${fine(village - half + Math.sin(t * 0.06 + i) * 6)} ${fine(y)}H${fine(village + half * 0.94 + Math.sin(t * 0.055 + i * 2) * 6)}`; }).join("")} stroke={c("#8C8CC8", "#232C70")} strokeWidth="5.500" fill="none" opacity="0.6" />
        <path d={waves} fill="none" stroke={c("#FFFFFF", "#A9B4F4")} strokeWidth="3.500" opacity="0.6" />
        <path d={glitter.map((g) => (g.wide > 0.3 ? ellipse(g.x, g.y, g.wide * 1.2, Math.min(3.8, g.wide * 0.55)) : "")).join("")} fill="#FF9E3D" opacity={(0.35 + 0.55 * dusk).toFixed(3)} /><path d={glitter.map((g) => (g.wide > 1.2 ? ellipse(g.x, g.y - 0.6, g.wide * 0.75 - 0.8, Math.min(1.7, (g.wide - 1) * 0.3)) : "")).join("")} fill="#FFE9A0" opacity={(0.4 + 0.6 * dusk).toFixed(3)} />
        <Swan x={swanX} y={mix(shore, H, isShort ? 0.3 : 0.36)} k={isShort ? -0.74 : -0.62} t={t} /><Swan x={swanX - (isShort ? 104 : 90)} y={mix(shore, H, isShort ? 0.35 : 0.42)} k={isShort ? -0.62 : -0.54} t={t + 20} />
        {/* the jetty */}
        <g stroke={INK} strokeWidth="6">
          <path d={range(4).map((i) => `M${fine(jetty.left + 26 + i * (W - jetty.left) * 0.3)} ${fine(jetty.y + 20)}v150h26v-150Z`).join("")} fill={c("#8A5528", "#4A2A3E")} />
          <path d={`M${fine(jetty.left)} ${fine(jetty.y + 22)}L${fine(jetty.left + 62)} ${fine(jetty.y - 62)}H${W + 14}V${fine(jetty.y + 22)}Z`} fill={`url(#${id}planks)`} />
          <path d={range(Math.ceil((W - jetty.left) / 58)).map((i) => { const x = jetty.left + 62 + i * 52; return `M${fine(x + 30)} ${fine(jetty.y - 62)}L${fine(x - 24 + i * 7)} ${fine(jetty.y + 22)}`; }).join("")} strokeWidth="3.500" stroke="#5B3416" fill="none" />
          <path d={`M${fine(jetty.left - 3)} ${fine(jetty.y + 22)}H${W + 14}v24H${fine(jetty.left - 3)}Z`} fill={c("#B97A3E", "#6E3B3A")} /><path d={`M${fine(jetty.left + 6)} ${fine(jetty.y + 29)}H${W}`} stroke={c("#F0C78A", "#C98A6B")} strokeWidth="4" />
        </g>
        {/* light on the planks and in the boat, under the lanterns that wait */}
        {big.filter((l) => l.k > 0.9).map((l) => <path key={l.key} d={ellipse(l.x, l.y + 8, 104 * l.glow, 25 * l.glow)} fill="#FFD766" opacity={((l.k - 0.9) * 6 * l.seen).toFixed(3)} />)}
        <g transform={`translate(${fine(boat.x)} ${fine(boat.y)}) rotate(${fine(Math.sin(t * 0.05) * 1.3)}) scale(${boat.k})`}><path d="M-150 62Q0 92 150 62Q100 84 0 86T-150 62Z" fill="#0F1746" opacity="0.5" /><RowingBoat id={id} /></g>
        {/* reeds in front */}
        <g transform={`translate(${isShort ? -8 : -10} ${H + 8}) scale(${isShort ? 1 : 0.7})`} stroke="#0F1746" strokeWidth="3.500">
          {[0, 1].map((side) => <g key={side} transform={side ? `translate(${isShort ? W + 14 : (W + 16) / 0.7} 0) scale(-1 1)` : undefined}><path d={range(9).map((i) => { const x = 4 + i * 13; const tall = mix(90, 190, pick(i + side * 20, "lrd")); const s = Math.sin(t * 0.04 + i * 0.7 + side) * 9 + 12; return `M${x - 5} 0Q${fine(x + s * 0.2)} ${fine(-tall * 0.6)} ${fine(x + s)} ${fine(-tall)}Q${fine(x + s * 0.2 + 9)} ${fine(-tall * 0.55)} ${x + 7} 0Z`; }).join("")} fill={c("#4F8F62", "#1E4A52")} />{range(3).map((i) => { const x = 22 + i * 31; const tall = 168 + i * 17; const s = Math.sin(t * 0.04 + i + side) * 7 + 6; return <g key={i}><path d={`M${x} 0Q${fine(x + s * 0.2)} ${-tall * 0.6} ${fine(x + s)} ${-tall}`} fill="none" strokeWidth="6" /><path d={`M${fine(x + s)} ${-tall - 34}v44`} strokeWidth="19" /><path d={`M${fine(x + s)} ${-tall - 34}v44`} stroke={c("#8A5528", "#6E3B3A")} strokeWidth="11" /></g>; })}</g>)}
        </g>
      </g>
      {/* far lanterns as one drawing, then the near ones */}
      <path d={far.map((l) => ellipse(l.x, l.y - small(l.k) * 0.62, small(l.k) * 1.5)).join("")} fill="#FFB65C" opacity="0.2" />
      <path d={far.map((l) => { const w = small(l.k) / 94; return w > 0.02 ? `M${fine(l.x - 30 * w)} ${fine(l.y)}C${fine(l.x - 40 * w)} ${fine(l.y - 40 * w)} ${fine(l.x - 62 * w)} ${fine(l.y - 122 * w)} ${fine(l.x)} ${fine(l.y - 122 * w)}S${fine(l.x + 40 * w)} ${fine(l.y - 40 * w)} ${fine(l.x + 30 * w)} ${fine(l.y)}Z` : ""; }).join("")} fill="#F58A1F" stroke="#7A2A10" strokeWidth="2.600" />
      <path d={far.map((l) => { const w = small(l.k); return w > 3 ? ellipse(l.x, l.y - w * 0.26, w * 0.24, w * 0.3) : ""; }).join("")} fill="#FFF1A8" />
      {big.map((l) => l.k < 0.98 && <path key={`h${l.key}`} d={ellipse(l.x, l.y - wide * 0.6 * l.k, wide * 1.15 * l.k)} fill={`url(#${id}halo)`} opacity={(l.glow * 0.8 * l.seen * soft(1 - l.k, 0.02, 0.2)).toFixed(3)} />)}
      <g opacity={come.toFixed(3)}>{big.map((l) => <LanternDrawing key={l.key} id={id} lantern={l} t={t} wide={wide} />)}</g>
    </Full>
  );
};
/** A great lantern fills behind the object: the object is the wish it carries. Its fire warms the lower edge of the object. */
export const GreatLantern: React.FC<ObjectFx> = ({ size, duration, room = 34, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const g = greatAt(t);
  if (g.fill <= 0) return null;
  const foot = 197;
  const k = Math.min(1.95, (foot + Math.min(room, 34) - 5) / 124); // it ends below the brand mark
  const hang = `translate(100 ${fine(foot + g.lift)}) rotate(${fine(g.lean)}) scale(${(k * 1.17 * (1 + g.puff)).toFixed(3)} ${(k * (1 - g.puff)).toFixed(3)})`;
  return (
    <>
      <OnObject size={size} opacity={seen * soft(t, GREAT.from, GREAT.from + 26)} isBehind>
        <defs>
          <linearGradient id={`${id}p`} x2="0" y2="1"><stop offset="0" stopColor="#C8481E" /><stop offset="0.38" stopColor="#EE7F2A" /><stop offset="0.75" stopColor="#FBB648" /><stop offset="1" stopColor="#FFE9A0" /></linearGradient>
          <radialGradient id={`${id}f`} cx="0.5" cy="0.92" r="0.8"><stop offset="0" stopColor="#FFFBE0" /><stop offset="0.4" stopColor="#FFDD70" stopOpacity="0.85" /><stop offset="1" stopColor="#FFB23E" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}h`}><stop offset="0.5" stopColor="#FFB65C" stopOpacity="0.55" /><stop offset="1" stopColor="#FFB65C" stopOpacity="0" /></radialGradient>
        </defs>
        <path d={ellipse(100, foot - 60 * k * g.fill, 100 * k * 0.8, Math.min(74 * k, foot - 60 * k * g.fill + room + 6) * (0.5 + 0.5 * g.fill))} fill={`url(#${id}h)`} opacity={(g.fill * g.glow).toFixed(2)} />
        <g transform={hang} stroke="#5C1F0E">
          <path d={paperPath(g.fill, 3)} fill={`url(#${id}p)`} strokeWidth="2.200" /><path d={paperPath(g.fill, 3)} fill={`url(#${id}f)`} stroke="none" opacity={Math.min(1, g.glow * 0.9).toFixed(2)} />
          <path d={[-0.84, -0.58, -0.22, 0.2, 0.56, 0.83].map((s) => seamPath(g.fill, s, 3)).join("")} fill="none" stroke="#B4461A" strokeWidth="1" opacity="0.8" />
          <path d={[-0.7, -0.4, 0, 0.38, 0.7].map((s) => { const x = s * 45 * mix(0.78, 1, g.fill); const y = -122 * mix(0.4, 1, g.fill); return `M${fine(x - 3)} ${fine(y * 0.8)}Q${fine(x)} ${fine(y * 0.86)} ${fine(x + 1)} ${fine(y * (0.96 - Math.abs(s) * 0.12))}`; }).join("")} fill="none" stroke="#8F3212" strokeWidth="0.9" opacity="0.7" />
          <path d={`M${fine(-39 * mix(0.78, 1, g.fill))} ${fine(-88 * mix(0.4, 1, g.fill))}Q-38 ${fine(-110 * mix(0.4, 1, g.fill))} -15 ${fine(-118 * mix(0.4, 1, g.fill))}`} stroke="#FFF3C4" strokeWidth="2.400" fill="none" opacity="0.9" />
          {/* small stars cut into the paper */}
          <path d={[[-31, -96, 3.4], [30, -99, 3], [-39, -66, 2.6], [40, -70, 3.2], [0, -112, 3], [-35, -38, 2.4], [35, -40, 2.4]].map(([x, y, r]) => starPath(x * mix(0.78, 1, g.fill), y * mix(0.4, 1, g.fill), r, x)).join("")} fill="#FFF6C8" stroke="#D9601E" strokeWidth="0.700" />
          <path d={ellipse(0, 1, 30 * mix(0.78, 1, g.fill), 4.600)} fill="#7A2A10" strokeWidth="1.800" />
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen * soft(t, GREAT.from + 24, GREAT.from + 64)}>
        <defs><radialGradient id={`${id}w`} cx="0.5" cy="1" r="1"><stop offset="0" stopColor="#FFC04A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFC04A" stopOpacity="0" /></radialGradient></defs>
        <path d={ellipse(100, 176, 62, 26)} fill={`url(#${id}w)`} opacity={(0.8 * g.glow).toFixed(2)} />
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ PartyPoppers */
/** Coloured paper, four steps from the lit side of a fold to the dark one, and the band near its edge. */
const PAPERS = [
  { steps: ["#FF9A8C", "#F4685C", "#DD4A41", "#B2322F"], band: ["#FFFFFF", "#FBE3DC", "#EBC3BB", "#CE9A92"] },
  { steps: ["#FFE796", "#FFD04A", "#EDB021", "#C28710"], band: ["#FFFFFF", "#FFF3D2", "#EBD9A8", "#CBB27A"] },
  { steps: ["#8FE3B4", "#4CC284", "#2BA066", "#1B7549"], band: ["#FFF6C8", "#FFE27A", "#E9BF45", "#BE9222"] },
  { steps: ["#93BDFF", "#4B8DF5", "#2467D8", "#164698"], band: ["#FFFFFF", "#E3ECFF", "#BCCDF0", "#8FA6D4"] },
  { steps: ["#FFB9D7", "#F583B2", "#DC5A90", "#A93A69"], band: ["#FFFFFF", "#FFE7F1", "#EFC3D6", "#CC93AD"] },
  { steps: ["#FFFFFF", "#F3F1F8", "#D9D9E8", "#B1B4CC"], band: ["#FFE27A", "#FFC53D", "#DE9E1E", "#AF7710"] },
] as const;
/** A paper rosette, radius `r`; `open` 0 = a folded stick, 1 = the whole ring. */
const FOLD_STEPS = 7; // many small steps of light: the folds do not flicker while the ring turns
const Rosette: React.FC<{ x: number; y: number; r: number; fan: Fan; open: number; turn: number }> = ({ x, y, r, fan, open, turn }) => {
  const [paper, heart] = [PAPERS[fan.tone], PAPERS[fan.heart]];
  const edge = 2.6 / Math.max(r, 1);
  const inner = soft(open, 0.6, 1);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)})`}>
      {open > 0.9 && <path d={ellipse(r * 0.05, r * 0.08, r * 1.02)} fill={INK} opacity={fine(0.16 * soft(open, 0.9, 1))} />}
      <g transform={`scale(${r.toFixed(3)})`} stroke={INK}>
        <path d={rimOf(fan.folds, open, turn, 1)} fill={paper.steps[1]} strokeWidth={(edge * 1.9).toFixed(4)} />
        <g stroke="none">
          {foldsOf(fan.folds, open, turn, 0, 1, 0.05, FOLD_STEPS).map((d, i) => d && <path key={i} d={d} fill={blendAlong(paper.steps, i / (FOLD_STEPS - 1))} />)}
          {foldsOf(fan.folds, open, turn, 0.74, 0.9, 0.05, 4).map((d, i) => d && <path key={i} d={d} fill={blendAlong(paper.band, (i / 3) * 0.8)} />)}
        </g>
        {inner > 0 && <g transform={`scale(${(0.56 * inner).toFixed(3)})`}>
          <path d={ellipse(0.06, 0.1, 1.04)} fill={INK} opacity="0.22" stroke="none" />
          <path d={rimOf(16, 1, -turn, 1, 0.09)} fill={heart.steps[1]} strokeWidth={(edge * 2.4).toFixed(4)} />
          <g stroke="none">{foldsOf(16, 1, -turn, 0, 1, 0.09, 4).map((d, i) => d && <path key={i} d={d} fill={heart.steps[i]} />)}</g>
        </g>}
        {inner > 0 && <g transform={`scale(${(0.01 * inner).toFixed(4)})`}><path d={ellipse(1.5, 2.5, 21)} fill={INK} opacity="0.3" stroke="none" /><path d={ellipse(0, 0, 20)} fill="#FFFFFF" strokeWidth={fine(edge * 160)} /><path d={starPath(0, 0.5, 13, 0)} fill={paper.steps[1]} stroke={paper.steps[3]} strokeWidth="1.6" /></g>}
      </g>
    </g>
  );
};
/** A paper cone with a cord, its mouth 230 above 0, 0. */
const POPPER_TONES = [["#F4685C", "#FFF6E4"], ["#2467D8", "#FFD04A"], ["#2BA066", "#FFF6E4"]] as const;
const Popper: React.FC<{ n: number; t: number }> = ({ n, t }) => {
  const isOpen = t >= POPS[n];
  const torn = soft(t, POPS[n], POPS[n] + 22); // the tissue under the lid tears and stands up
  const kick = kickAt(t, POPS[n]);
  const [main, second] = POPPER_TONES[n];
  const half = (y: number) => mix(17, 64, y / 230); // y = height above the foot
  const at = (s: number, y: number) => `${fine(Math.sin(s) * half(y))} ${fine(-y + Math.cos(s) * half(y) * 0.22)}`;
  const stripe = (i: number) => { const s0 = -2.4 + i * 0.9; const up = range(9).map((q) => [s0 + q * 0.16, 14 + q * 26] as const); const inside = (s: number) => Math.max(-1.5708, Math.min(1.5708, s)); return `M${up.map(([s, y]) => at(inside(s), y)).join("L")}L${[...up].reverse().map(([s, y]) => at(inside(s + 0.45), y)).join("L")}Z`; };
  return (
    <g transform={`translate(0 ${fine(kick * 15)}) scale(${(1 + kick * 0.05).toFixed(3)} ${(1 - kick * 0.09).toFixed(3)})`} stroke={INK} strokeWidth="6">
      <path d={`M${range(9).map((i) => at(-1.5708 + (i / 8) * 3.1416, 8)).join("L")}L${range(9).map((i) => at(1.5708 - (i / 8) * 3.1416, 230)).join("L")}Z`} fill={main} />
      <path d={range(6).map(stripe).join("")} fill={second} strokeWidth="3" />
      <path d={`M${[0.62, 0.9, 1.2, 1.5708].map((s) => at(s, 10)).join("L")}L${[1.5708, 1.2, 0.9, 0.62].map((s) => at(s, 228)).join("L")}Z`} fill={INK} opacity="0.2" stroke="none" /><path d={`M${at(-1.05, 30)}L${at(-1.05, 205)}`} stroke="#FFFFFF" strokeWidth="7" opacity="0.75" fill="none" />
      {/* gold ring, mouth: a lid with a star, or torn tissue */}
      <path d={`M${range(9).map((i) => at(-1.5708 + (i / 8) * 3.1416, 206)).join("L")}L${range(9).map((i) => at(1.5708 - (i / 8) * 3.1416, 224)).join("L")}Z`} fill="#FFC53D" strokeWidth="4.500" />
      {isOpen ? <>
        <path d={ellipse(0, -230, 64, 14)} fill="#3A1D26" strokeWidth="5" />
        <path d={`M-64 -230${range(17).map((i) => { const a = Math.PI + (i / 16) * Math.PI; const out = i % 2 ? 1 + (0.34 + 0.07 * Math.sin(t * 0.07 + i)) * torn : 1 + 0.04 * torn; return `L${fine(Math.cos(a) * 64 * out)} ${fine(-230 - Math.sin(-a) * (i % 2 ? mix(14, 34, torn) : 10) - (i % 2 ? 12 : 2) * torn)}`; }).join("")}L64 -230Q0 -244 -64 -230Z`} fill={PAPERS[[4, 1, 5][n]].steps[1]} strokeWidth="4" />
        <path d="M-64 -230Q0 -201 64 -230" fill="none" stroke="#FFE7B0" strokeWidth="5" />
      </> : <><path d={ellipse(0, -230, 64, 14)} fill="#FFFDF4" strokeWidth="5" /><path d={starPath(0, 0, 30, 0)} transform="translate(0 -230) scale(1 .24)" fill="#FFC53D" strokeWidth="3" /></>}
    </g>
  );
};
/** Weight with its number, 0, 0 = where the cord is tied. */
const CountWeight: React.FC<{ digit: string; id: string }> = ({ digit, id }) => (
  <g stroke={INK} strokeWidth="5">
    <path d={ellipse(0, 11, 10)} fill="none" strokeWidth="13" /><path d={ellipse(0, 11, 10)} fill="none" stroke="#C3CDDF" strokeWidth="5.500" />
    <path d="M-15 22H15L20 34Q40 40 40 62Q40 88 26 92H-26Q-40 88 -40 62Q-40 40 -20 34Z" fill={`url(#${id}iron)`} /><path d="M-29 54Q-27 44 -16 42" fill="none" stroke="#FFFFFF" strokeWidth="5" opacity="0.8" />
    <text x="0" y="83" fontSize="47" fill="#FFFFFF" {...LETTERS} stroke={INK} strokeWidth="7" paintOrder="stroke">{digit}</text>
  </g>
);
/** A ring cake with icing, berries and a candle in the shape of a 1, on a glass stand. 0, 0 = foot. */
const PartyCake: React.FC<{ id: string; t: number; gust: number }> = ({ id, t, gust }) => (
  <g stroke={INK} strokeWidth="5.500">
    <path d="M-46 0Q0 12 46 0Q40 -14 16 -20L13 -62H-13L-16 -20Q-40 -14 -46 0Z" fill="#CFE6F8" /><path d="M-6 -56L-8 -22" stroke="#FFFFFF" strokeWidth="6" />
    <path d={ellipse(0, -68, 132, 24)} fill="#E3F1FC" /><path d="M-132 -68Q-128 -40 0 -38T132 -68" fill="#B5D5EE" /><path d={range(15).map((i) => { const a = 0.15 + (i / 14) * 2.84; return ellipse(Math.cos(a) * 131, -64 + Math.sin(a) * 25, 5); }).join("")} fill="#FFFFFF" strokeWidth="3" />
    {/* ribbed sponge, the icing that ran down, sugar pearls */}
    <path d={`M-98 -74C-104 -112 -88 -152 -52 -160H52C88 -152 104 -112 98 -74Q0 -48 -98 -74Z`} fill={`url(#${id}sponge)`} />
    <path d="M-66 -66Q-76 -112 -46 -150M-34 -60Q-38 -112 -22 -152M0 -58V-152M34 -60Q38 -112 22 -152M66 -66Q76 -112 46 -150" fill="none" stroke="#9A5A28" strokeWidth="4" />
    <path d="M-84 -128C-82 -152 -60 -166 0 -166S82 -152 84 -128C84 -112 68 -112 66 -124C62 -104 46 -98 44 -120C38 -96 22 -84 16 -114C8 -96 -8 -92 -12 -116C-20 -92 -36 -92 -40 -118C-46 -100 -62 -104 -64 -122C-68 -110 -84 -112 -84 -128Z" fill="#FFFFFF" /><path d="M-78 -138Q-62 -156 -20 -159" stroke="#FFE3EC" strokeWidth="6" fill="none" /><path d={ellipse(0, -156, 27, 8)} fill="#9A5A28" strokeWidth="4" />
    <path d={[[-58, -147, 11], [-36, -156, 9], [40, -155, 11], [62, -143, 9], [-10, -143, 9], [20, -145, 10]].map(([x, y, r]) => ellipse(x, y, r)).join("")} fill="#D92B3A" strokeWidth="4" /><path d={[[-61, -150], [-38, -159], [37, -158], [60, -146], [-12, -146], [17, -148]].map(([x, y]) => `M${x} ${y}h.1`).join("")} stroke="#FFC0C4" strokeWidth="6" />
    <path d={range(16).map((i) => `M${fine(-74 + i * 10)} ${fine(-126 - pick(i, "psc") * 22)}l${fine(5 * Math.cos(i * 2))} ${fine(5 * Math.sin(i * 2))}`).join("")} stroke="#1F6FEB" strokeWidth="4" />
    <path d="M-11 -160V-206L-20 -200V-214L-4 -226H9V-160Z" fill="#FFC53D" /><path d="M-5 -168V-212" stroke="#FFF1B4" strokeWidth="4" /><path d="M2 -226V-236" strokeWidth="4" />
    <g transform={`translate(2 -234) rotate(${fine(gust * 38 + Math.sin(t * 0.075) * 4)}) scale(${(1 - Math.abs(gust) * 0.35).toFixed(3)} ${(1 + 0.08 * Math.sin(t * 0.18)).toFixed(3)})`}><path d="M0 0C-15 -8 -12 -24 0 -42C12 -24 15 -8 0 0Z" fill="#F58A1F" strokeWidth="4.500" /><path d="M0 -3C-7 -8 -6 -16 0 -25C6 -16 7 -8 0 -3Z" fill="#FFF1A8" stroke="none" /></g>
  </g>
);
/** A present with ribbon and bow. 0, 0 = middle of its foot. */
const Present: React.FC<{ half: number; high: number; tones: readonly [string, string, string]; bow: string }> = ({ half, high, tones, bow }) => (
  <g stroke={INK} strokeWidth="5.500">
    <path d={`M${-half} ${-high}H${half * 0.62}V0H${-half}Z`} fill={tones[0]} /><path d={`M${half * 0.62} ${-high}L${half} ${-high - half * 0.22}V${-half * 0.24}L${half * 0.62} 0Z`} fill={tones[1]} />
    <path d={range(9).map((i) => ellipse(-half + 16 + (i % 3) * half * 0.52, -high + 34 + Math.floor(i / 3) * (high / 3.3), 5.5)).join("")} fill={tones[2]} stroke="none" />
    <path d={`M${-half * 0.34} ${-high}h${half * 0.28}V0h${-half * 0.28}Z`} fill={bow} strokeWidth="4" />
    <path d={`M${-half - 7} ${-high - 24}H${half * 0.62 + 5}V${-high + 5}H${-half - 7}Z`} fill={tones[0]} /><path d={`M${half * 0.62 + 5} ${-high - 24}L${half + 6} ${-high - 24 - half * 0.23}V${-high + 5 - half * 0.23}L${half * 0.62 + 5} ${-high + 5}Z`} fill={tones[1]} /><path d={`M${-half - 7} ${-high - 24}L${-half * 0.55} ${-high - 24 - half * 0.23}H${half + 6}L${half * 0.62 + 5} ${-high - 24}Z`} fill={tones[2]} /><path d={`M${-half * 0.34 - 1} ${-high - 24}h${half * 0.28 + 2}v29h${-half * 0.28 - 2}Z`} fill={bow} strokeWidth="4" />
    <g transform={`translate(${fine(-half * 0.06)} ${fine(-high - 24 - half * 0.12)}) scale(${(half / 80).toFixed(2)})`}><path d="M0 0C-20 -46 -70 -44 -62 -16C-58 0 -24 4 0 0ZM0 0C20 -46 70 -44 62 -16C58 0 24 4 0 0Z" fill={bow} /><path d="M-14 -8C-26 -24 -44 -28 -50 -18M14 -8C26 -24 44 -28 50 -18" fill="none" strokeWidth="4" /><path d={ellipse(0, -5, 13, 11)} fill={bow} /></g>
  </g>
);
/** A sideboard with a white runner whose edge is cut to scallops, and swags of small paper flags below. */
const PartyTable: React.FC<{ page: Page; back: number; front: number; id: string }> = ({ page, back, front, id }) => {
  const { W, H } = page;
  const n = Math.round(W / 90);
  const wide = W / n;
  return (
    <g stroke={INK}>
      <path d={`M-12 ${back}H${W + 12}V${H + 14}H-12Z`} fill={`url(#${id}cloth)`} strokeWidth="6" />
      <path d={range(34).map((i) => ellipse(pick(i, "pdx") * W, mix(back + 14, front - 12, ((i * 0.618) % 1)), 9, 4.5)).join("")} fill="#FFFFFF" stroke="none" opacity="0.8" />
      <path d={`M-12 ${front}H${W + 12}V${H + 14}H-12Z`} fill="#F07F9C" strokeWidth="5" /><path d={`M-12 ${front + 2}H${W + 12}v26H-12Z`} fill="#A93A69" opacity="0.35" stroke="none" />
      <path d={`M-12 ${front - 3}H${W + 12}${range(n + 1).map((i) => `V${front + 9}A${fine(wide / 2)} ${fine(wide * 0.42)} 0 0 1 ${fine(W - i * wide)} ${front + 9}`).join("").replace(/V[\d.]+A/g, "A")}V${front - 3}Z`} fill="#FFFFFF" strokeWidth="4.500" /><path d={range(n).map((i) => ellipse((i + 0.5) * wide, front + 20, 6)).join("")} fill="#F583B2" strokeWidth="2.500" />
    </g>
  );
};
const partyOf = (page: Page) => {
  const { isShort, H, near, object } = page;
  const table = isShort ? { back: H - 262, front: H - 74 } : { back: Math.max(near + 30, H - 166), front: H - 50 };
  const foot = isShort ? H - 118 : H - 72;
  const k = isShort ? Math.min(1.08, (foot - near - 150) / 446) : 0.7; // 150 = room for the bang between the mouths and the words
  const beam = foot - 208 * k;
  const unit = object.size / 200;
  const goal = (fan: Fan) => ({ x: object.x + fan.x * unit, y: object.y + fan.y * unit });
  return { table, foot, k, beam, unit, goal };
};
/** Three weights count down 3, 2, 1 and pull three party poppers: folded fans fly past the words and open to rosettes round the object. */
export const PopperTable: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { isShort, near } = page;
  const { table, foot, k, beam, unit, goal } = partyOf(page);
  const centre = isShort ? W / 2 : W - 208;
  const gap = isShort ? 160 : 156;
  const xOf = (n: number) => centre + (n - 1) * gap * k;
  const up = (1 - soft(t, 0, 40)) * (H - near);
  const jolt = POPS.reduce((sum, pop) => sum + 0.7 * nudge(t - pop, 15), 0); // everything on the table feels each bang
  const mouth = beam - 238 * k;
  const shadow = (x: number, y: number, rx: number, ry: number) => <path d={ellipse(x, y, rx, ry)} fill="#A93A69" opacity="0.26" />;
  const seenFans = (isLite ? FANS.filter((f) => f.r > 30) : FANS).filter((f) => t >= startOf(f));
  const knocks = (fan: Fan) => FANS.reduce((sum, other) => { const at = startOf(other) + FLIGHT + 24; const near2 = Math.hypot(other.x - fan.x, other.y - fan.y); return other === fan || t < at ? sum : sum + (0.12 * wave(t - at, 80, 30) * 40) / (near2 + 20); }, 0);
  const cake = isShort ? { x: W * 0.135, y: H - 132, k: Math.min(0.98, (H - 132 - near) / 300) } : { x: 170, y: H - 76, k: 1 };
  const gifts = isShort ? { x: W * 0.885, y: H - 128, k: 1 } : { x: W * 0.24, y: H - 72, k: 0.46 };
  return (
    <Full opacity={seen}>
      <defs>
        <Across id={`${id}cloth`} isDown stops={[[0, "#FBB5C6"], [1, "#F797AE"]]} /><Across id={`${id}iron`} stops={[[0, "#8A98B4"], [0.35, "#5D6B88"], [1, "#2F3A56"]]} />
        <Across id={`${id}sponge`} stops={[[0, "#E0A25A"], [0.35, "#C97F3A"], [1, "#8E4F20"]]} /><Across id={`${id}wood`} isDown stops={[[0, "#F0C78A"], [1, "#C98A4B"]]} />
      </defs>
      {/* rosettes behind the object, the oldest lowest */}
      {seenFans.map((fan) => {
        const age = t - startOf(fan);
        const end = goal(fan);
        const lane = !isShort ? xOf(fan.from) : fan.isLeft ? page.wordsLeft * 0.45 : mix(page.wordsRight, W, 0.55);
        const track: Track = { x0: xOf(fan.from), y0: mouth, lane, near, wordsTop: Math.min(page.wordsTop, mouth), x1: end.x, y1: end.y };
        const r = fan.r * unit;
        const flown = flownAt(age);
        const ahead = Math.min(0.9, flown);
        const [p, q, to] = [flightAt(flown, track), flightAt(ahead, track), flightAt(ahead + 0.03, track)];
        const way = Math.atan2(to.y - q.y, to.x - q.x + 0.001);
        // the small ones in front of the feet are taken over by the object part
        if (fan.isFront && age >= FLIGHT + 14) return null;
        if (age < FLIGHT || fan.isFront) return <Rosette key={fan.x} x={p.x} y={p.y} r={r * mix(0.55, 1, soft(age, 0, 20))} fan={fan} open={openAt(age - FLIGHT)} turn={way} />;
        return <Rosette key={fan.x} x={end.x} y={end.y} r={r} fan={fan} open={openAt(age - FLIGHT)} turn={way + Math.sin((age - FLIGHT) * 0.024 + fan.x) * 0.16 * ramp(age, FLIGHT, FLIGHT + 40) + knocks(fan)} />;
      })}
      <g transform={`translate(0 ${fine(up)})`}>
        <PartyTable page={page} back={table.back} front={table.front} id={id} />
        {shadow(cake.x + 16, cake.y + 2, 78 * cake.k, 14 * cake.k)}
        <g transform={`translate(${fine(cake.x)} ${fine(cake.y - Math.max(0, jolt) * 5)}) scale(${cake.k.toFixed(3)}) rotate(${fine(jolt * 0.8)})`}><PartyCake id={id} t={t} gust={-jolt * 0.9} /></g>
        {shadow(gifts.x + 14, gifts.y, 104 * gifts.k, 17 * gifts.k)}
        <g transform={`translate(${fine(gifts.x)} ${fine(gifts.y)}) scale(${gifts.k})`}>
          <g transform={`translate(6 ${fine(-Math.max(0, jolt) * 8)})`}><Present half={90} high={112} tones={["#4B8DF5", "#2467D8", "#93BDFF"]} bow="#FFC53D" /></g>
          <g transform={`translate(-10 ${fine(-136 - Math.max(0, jolt) * 22)}) rotate(${fine(jolt * 2.5)})`}><Present half={58} high={70} tones={["#FFD04A", "#EDB021", "#FFE796"]} bow="#DD4A41" /></g>
        </g>
        {/* the frame: two trestles, a beam with three holes, its pins */}
        {shadow(centre + 14, foot + 2, 292 * k, 20 * k)}
        <g transform={`translate(${fine(centre)} ${fine(foot)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="6">
          {[-1, 1].map((s) => <g key={s}><path d={`M${s * 252} -186L${s * 284} 0h${s * -26}L${s * 240} -112L${s * 224} 0h${s * -24}L${s * 228} -186Z`} fill="#A9683A" /><path d={`M${s * 250} -178L${s * 277} -10`} stroke="#E2AE78" strokeWidth="4.500" fill="none" /></g>)}
        </g>
        {POPS.map((pop, n) => { const w = weightAt(t, pop); const y = mix(14, 74, w.fall); return <g key={pop} transform={`translate(${fine(xOf(n))} ${fine(beam)}) scale(${k.toFixed(3)}) rotate(${fine(w.swing)})`}><path d={`M0 -6C${fine(16 * w.slack)} 10 ${fine(-18 * w.slack)} 4 0 ${fine(y + 4)}`} stroke={INK} strokeWidth="9" fill="none" /><path d={`M0 -6C${fine(16 * w.slack)} 10 ${fine(-18 * w.slack)} 4 0 ${fine(y + 4)}`} stroke="#FFF6E4" strokeWidth="4" fill="none" /><g transform={`translate(0 ${fine(y)})`}><CountWeight digit={`${3 - n}`} id={id} /></g>{w.pulled < 1 && <path d={`M${fine(-46 - 34 * w.pulled)} 52h26`} stroke={INK} strokeWidth="11" opacity={(1 - w.pulled).toFixed(3)} />}</g>; })}
        <g transform={`translate(${fine(centre)} ${fine(foot)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="6">
          <path d="M-262 -222H262Q274 -208 262 -186H-262Q-274 -208 -262 -222Z" fill={`url(#${id}wood)`} /><path d="M-250 -213H246" stroke="#FFE7C4" strokeWidth="4" /><path d="M-232 -198h60M-96 -200h44M36 -198h70M176 -201h54" stroke="#A9683A" strokeWidth="3.500" />
          <path d={[-gap, 0, gap].map((x) => ellipse(x, -222, 27, 7)).join("")} fill="#5B3416" strokeWidth="4.500" />
        </g>
        {POPS.map((pop, n) => {
          const age = t - pop;
          const puffs = puffsAt(age, n).map((p) => ({ x: p.x * 72, y: -236 + p.y * 58, r: p.r * 66 }));
          const burst = ramp(age, 0, 40);
          return (
            <g key={pop} transform={`translate(${fine(xOf(n))} ${fine(beam - 6 * k)}) scale(${k.toFixed(3)})`}>
              {puffs.length > 0 && <><path d={balls(puffs)} fill="#FFFFFF" stroke="#C47E98" strokeWidth="6" /><path d={balls(puffs)} fill="#F6D9E3" /><path d={balls(puffs, -3, -0.14, -0.16)} fill="#FFFFFF" /></>}
              <Popper n={n} t={t} />
              {burst > 0 && burst < 1 && <path d={range(9).map((i) => { const a = -Math.PI / 2 + (i - 4) * 0.3; const [r0, r1] = [64 + 84 * soft(burst, 0.15, 1), 64 + 100 * soft(burst, 0, 0.8)]; return `M${fine(Math.cos(a) * r0)} ${fine(-232 + Math.sin(a) * r0)}L${fine(Math.cos(a) * r1)} ${fine(-232 + Math.sin(a) * r1)}`; }).join("")} stroke="#E08A12" strokeWidth={fine(9 * Math.sin(Math.PI * burst))} opacity={soft(Math.sin(Math.PI * burst), 0, 0.3).toFixed(3)} fill="none" />}
            </g>
          );
        })}
        {/* lids */}
        {POPS.map((pop, n) => { if (t < pop) return null; const to = isShort ? { x: W * (0.34 + n * 0.16), y: H - 100 + (n % 2) * 6 } : { x: W - 262 + n * 92, y: H - 60 }; const lid = lidAt(t, n, { x: xOf(n), y: mouth }, to, isShort ? Math.max(30, mouth - near - 62 * k) : 150); const disc = discOf(lid.normal, 0.5); const r = 58 * k; return <g key={pop}><g opacity={soft(t, pop + LID - 22, pop + LID + 6).toFixed(3)}>{shadow(to.x + 8, to.y + 8, r, r * 0.36)}</g><g transform={`translate(${fine(lid.x)} ${fine(lid.y)})`} stroke={INK}><path d={discPath(disc, r, 0, 4)} fill="#C9A24A" strokeWidth="5" /><path d={discPath(disc, r)} fill={disc.facing > 0 ? "#FFFDF4" : POPPER_TONES[n][0]} strokeWidth="4.500" />{disc.facing > 0 && <g transform={`rotate(${fine(disc.angle)}) scale(1 ${disc.ry.toFixed(3)})`}><path d={starPath(0, 0, r * 0.5, 0)} fill="#FFC53D" strokeWidth="3" /></g>}</g></g>; })}
      </g>
    </Full>
  );
};
/** Two small rosettes open in front of the object's feet and hold the wreath together. */
export const PopperFront: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn || isLite) return null;
  return (
    <OnObject size={size} opacity={seen}>
      {FANS.filter((f) => f.isFront && t >= startOf(f) + FLIGHT).map((fan) => { const age = t - startOf(fan) - FLIGHT; return <g key={fan.x} transform={`translate(${fan.x} ${fan.y}) scale(.25)`} opacity={soft(age, 0, 12).toFixed(3)}><Rosette x={0} y={0} r={fan.r * 4} fan={fan} open={openAt(age)} turn={-1.2 + Math.sin(age * 0.028 + fan.x) * 0.2} /></g>; })}
    </OnObject>
  );
};

/** Effects of pack 11: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack11 = {
  scene: { partyPoppers: PopperTable, corkPop: CorkTable, medalDrop: MedalMint, confettiCannon: CannonRing, skyLanterns: LanternLake },
  object: { partyPoppers: [PopperFront, 6], corkPop: [CorkCheers, 6], medalDrop: [MedalOnObject, 6], confettiCannon: [CannonCloud, 6], skyLanterns: [GreatLantern, 6] },
} satisfies Pack;
