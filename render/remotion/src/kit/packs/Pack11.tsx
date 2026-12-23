import React, { useId } from "react";
import { EASE } from "../motion";
import { deriveZone, type SceneZone } from "../textZone";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { ballAt, type Field, FIRE, fuseAt, modeAt, type Mode, recoilAt, type Scrap, scrapsAt, smokeAt, STOP, TONES, viewAt, worldAt } from "./pack11Cannon";
import { BEAT, CAP, capAt, type Course, creepAt, DING, dropsAt, flightOf, foamAt, fogAt, type Lump, trainsAt, twistAt } from "./pack11Cork";
import { discOf, discPath } from "./pack11Disc";
import { BOING, CYCLE, flyAt, HANG, hangAt, LEAVE, OPEN, OVER, pressAt, rollAt, scaleAt, STRIKE, tailAt, type Way } from "./pack11Medal";

/**
 * Celebration. Laws and numbers are in the motion file of each effect; here they are only drawn. The scene part knows
 * where the words are and plays in the lower page, the object part belongs to the hero object. Both share one clock.
 */
const n1 = (v: number) => v.toFixed(1);
const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
const balls = (list: readonly Lump[], grow = 0, dx = 0, dy = 0) => list.map((b) => (b.r + grow > 0.2 ? ellipse(b.x + dx * b.r, b.y + dy * b.r, b.r + grow) : "")).join("");
const poly = (points: readonly (readonly [number, number])[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Z`;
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

/** A damped swing after a push at `from`. */
const ring = (t: number, from: number, speed: number, lasts: number) => (t < from ? 0 : Math.exp(-(t - from) / lasts) * Math.sin((t - from) * speed));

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
const FOIL_EDGE = range(15).map((i) => mix(1, -1, i / 14)).map((s, i) => `${n1(s * bottleHalf(84))} ${n1(82 + (i % 2 ? 4 : 0) + 7 * Math.sqrt(1 - s * s))}`).join("L");
const FOIL = `M${n1(-bottleHalf(14))} 14${range(12).map((i) => { const y = 14 + (i / 11) * 68; return `L${n1(-bottleHalf(y))} ${n1(y)}`; }).join("")}${`L${FOIL_EDGE.split("L").reverse().join("L")}`}${range(12).map((i) => { const y = 82 - (i / 11) * 68; return `L${n1(bottleHalf(y))} ${n1(y)}`; }).join("")}Z`;
const DEW = range(30).map((i) => { const y = mix(108, 205, pick(i, "kwy")); return { x: (pick(i, "kwx") * 2 - 1) * bottleHalf(y) * 0.9, y, r: mix(0.9, 2.3, pick(i, "kwr") ** 2) }; });

/** The cork, its middle where it sat in the mouth. In mm; it springs open to a mushroom once it is out. */
const Cork: React.FC<{ isOut: boolean; id: string }> = ({ isOut, id }) => {
  const foot = isOut ? 15.5 : 11;
  const body = `M-12.5 -2L-12 6C-12 14 ${-foot} 18 ${-foot} 25Q0 29.500 ${foot} 25C${foot} 18 12 14 12 6L12.500 -2Z`;
  return (
    <g strokeWidth="2.6" stroke={INK}>
      <path d={body} fill={`url(#${id}cork)`} />
      <path d={`M${-foot + 1.4} 21Q0 25.500 ${foot - 1.4} 21`} fill="none" stroke="#9A6A36" strokeWidth="1.3" />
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
      <path d={`M0 15c${n1(loop * 0.4)} 3 ${n1(loop * 1.4)} 4 ${n1(loop)} 13c${n1(-loop * 0.5)} 5 ${n1(-loop * 1.5)} 5 ${n1(-loop * 2)} 0c${n1(-loop * 0.4)} -9 ${n1(loop * 0.6)} -10 ${n1(loop)} -13`} stroke={INK} strokeWidth="4" /><path d={`M0 15c${n1(loop * 0.4)} 3 ${n1(loop * 1.4)} 4 ${n1(loop)} 13c${n1(-loop * 0.5)} 5 ${n1(-loop * 1.5)} 5 ${n1(-loop * 2)} 0c${n1(-loop * 0.4)} -9 ${n1(loop * 0.6)} -10 ${n1(loop)} -13`} stroke="#EEF2F8" strokeWidth="1.8" />
    </g>
  );
};
/** The metal cap with a star, a disc in space. `r` in pixels. */
const CrownCap: React.FC<{ x: number; y: number; r: number; normal: readonly [number, number, number] }> = ({ x, y, r, normal }) => {
  const disc = discOf(normal, 0.62);
  const star = range(10).map((i) => { const a = (i / 10) * Math.PI * 2; const q = r * (i % 2 ? 0.24 : 0.56); return `${n1(Math.cos(a) * q)} ${n1(Math.sin(a) * q)}`; }).join("L");
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`}>
      <path d={discPath(disc, r, disc.side[0] * r * 0.16, disc.side[1] * r * 0.16)} fill="#8D5A0C" stroke={INK} strokeWidth="5" />
      <path d={discPath(disc, r)} fill={disc.facing > 0 ? "#DD2B2F" : "#CBD3E0"} stroke={INK} strokeWidth="4.5" />
      <path d={discPath(disc, r * 0.8)} fill="none" stroke={disc.facing > 0 ? "#FFC53D" : "#8693AB"} strokeWidth="2.6" />
      {disc.facing > 0 && <g transform={`rotate(${n1(disc.angle)}) scale(1 ${disc.ry.toFixed(3)})`}><path d={`M${star}Z`} fill="#FFD766" /></g>}
    </g>
  );
};

/** One cube of ice: a six-cornered outline and its three faces. */
const cubeAt = (x: number, y: number, s: number, a: number) => {
  const spin = (px: number, py: number) => [x + (px * Math.cos(a) - py * Math.sin(a)) * s, y + (px * Math.sin(a) + py * Math.cos(a)) * s] as const;
  const [top, left, right, low, mid, lowLeft, lowRight] = [spin(0, -1), spin(-0.92, -0.5), spin(0.92, -0.5), spin(0, 1.04), spin(0, 0), spin(-0.86, 0.55), spin(0.86, 0.55)];
  return { whole: poly([top, right, lowRight, low, lowLeft, left]), up: poly([top, right, mid, left]), shade: poly([mid, right, lowRight, low]), edge: `M${n1(mix(left[0], mid[0], 0.25))} ${n1(mix(left[1], mid[1], 0.25) + s * 0.25)}L${n1(mix(lowLeft[0], low[0], 0.2))} ${n1(mix(lowLeft[1], low[1], 0.2) - s * 0.2)}` };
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
  const band = (y: number) => `M${n1(-side(y))} ${y}Q0 ${y + TUB.lip * 1.75} ${n1(side(y))} ${y}`;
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

/** A cloth in blue checks on a table seen from above: `back` and `front` edge, then it hangs down in folds. */
const CheckedTable: React.FC<{ page: Page; back: number; front: number; id: string }> = ({ page, back, front, id }) => {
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
      <g fill="#2F6BDB">
        <path d={columns.map((x) => poly([[xAt(x, back), back], [xAt(x + wide, back), back], [x + wide, front], [x, front]])).join("")} opacity="0.34" />
        <path d={rows.map(([a, b]) => `M-12 ${n1(a)}H${W + 12}V${n1(b)}H-12Z`).join("")} opacity="0.34" />
        <path d={columns.map((x) => `M${x} ${front}h${wide}V${H + 20}h${-wide}Z`).join("")} opacity="0.42" />
        <path d={range(2).map((i) => `M-12 ${front + 22 + i * 74}H${W + 12}v37H-12Z`).join("")} opacity="0.34" />
      </g>
      <path d={hem} fill={`url(#${id}hang)`} />
      <path d={range(14).map((i) => { const x = (i / 13) * W + (pick(i, "kfd") - 0.5) * 40; return `M${n1(x)} ${front + 6}Q${n1(x + 12)} ${front + 40} ${n1(x + 5)} ${H + 10}h20Q${n1(x + 24)} ${front + 40} ${n1(x)} ${front + 6}Z`; }).join("")} fill="#17357F" opacity="0.2" />
      <path d={`M-12 ${front}H${W + 12}`} stroke="#FFFFFF" strokeWidth="7" /><path d={`M-12 ${front + 5}H${W + 12}`} stroke="#17357F" strokeWidth="2.500" opacity="0.5" />
    </g>
  );
};

/** A gerbera round 0, 0: two rows of petals and a dark heart. */
const petalsOf = (n: number, r: number, wide: number, seed: number) => range(n).map((i) => { const a = (i / n) * Math.PI * 2 + seed; const long = r * mix(0.9, 1.06, pick(i + seed * 100, "kpt")); const [c, s] = [Math.cos(a), Math.sin(a)]; const at = (q: number, w: number) => `${n1(c * q - s * w)} ${n1(s * q + c * w)}`; return `M${at(r * 0.16, 0)}C${at(long * 0.5, -wide)} ${at(long, -wide)} ${at(long, 0)}C${at(long, wide)} ${at(long * 0.5, wide)} ${at(r * 0.16, 0)}Z`; }).join("");
const Gerbera: React.FC<{ x: number; y: number; r: number; seed: number; tones: readonly [string, string, string]; flat: number; turn: number }> = ({ x, y, r, seed, tones, flat, turn }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(1 ${flat})`} stroke={INK}>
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
  const heads = BUNCH.map((f, i) => { const s = Math.sin(t * 0.045 + i * 1.8) * 4 + push * (0.7 + 0.2 * i); return { ...f, x: f.x + s, y: f.y + Math.abs(s) * 0.12, seed: i, turn: f.turn + s * 0.5 }; });
  const stems = heads.map((f, i) => `M${n1((i - 2.5) * -9)} -14Q${n1((i - 2.5) * 7)} -110 ${n1(f.x)} ${n1(f.y + f.r * 0.2)}`).join("");
  const leaf = (x: number, y: number, a: number, k: number) => { const s = push * 0.4 + Math.sin(t * 0.05 + x) * 2; return <g key={`${x}`} transform={`translate(${x} ${y}) rotate(${n1(a + s)}) scale(${k})`}><path d="M0 0C-26 -26 -24 -74 0 -104C24 -74 26 -26 0 0Z" fill="#3F9A54" stroke={INK} strokeWidth="4" /><path d="M0 -4C20 -28 20 -72 0 -98Z" fill="#2B7741" /><path d="M0 -4V-88" stroke="#9BD8A0" strokeWidth="2.500" fill="none" /></g>; };
  const jar = "M-52 -118Q-60 -108 -60 -92L-56 -14Q-55 0 -40 0H40Q55 0 56 -14L60 -92Q60 -108 52 -118Z";
  return (
    <g>
      <path d={stems} fill="none" stroke={INK} strokeWidth="13" /><path d={stems} fill="none" stroke="#5DB163" strokeWidth="6.500" />
      {/* small white filler between the big flowers */}
      <path d={range(7).map((i) => { const a = -2.75 + i * 0.4; const s = push * 0.6 + Math.sin(t * 0.05 + i) * 3; return `M0 -110Q${n1(Math.cos(a) * 90)} ${n1(-190 + Math.sin(a) * 60)} ${n1(Math.cos(a) * 158 + s)} ${n1(-196 + Math.sin(a) * 158)}`; }).join("")} fill="none" stroke="#3F8A4C" strokeWidth="4" />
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
  const press = t < ding ? 0 : Math.exp(-(t - ding) / 3) * 9;
  const shiver = ring(t, ding, 2.1, 16) * 1.6;
  return (
    <g stroke={INK} strokeWidth="5">
      <path d="M-66 -14Q-66 2 0 4T66 -14L58 -26H-58Z" fill="#2A3552" /><path d="M-54 -18Q0 -6 54 -18" stroke="#6C7CA4" strokeWidth="4" fill="none" />
      <g transform={`rotate(${n1(shiver)} 0 -24)`}>
        <path d="M-60 -24C-62 -70 -30 -88 0 -88S62 -70 60 -24Q0 -8 -60 -24Z" fill={`url(#${id}brass)`} />
        <path d="M-57 -32Q0 -16 57 -32" stroke="#8D5A0C" strokeWidth="3.500" fill="none" />
        <path d="M-42 -44C-40 -64 -28 -74 -14 -78L-10 -70C-22 -64 -31 -54 -32 -40Z" fill="#FFFFFF" stroke="none" opacity="0.92" /><path d="M34 -60Q46 -48 47 -34" stroke="#FFF0B0" strokeWidth="5" fill="none" />
      </g>
      <g transform={`translate(0 ${n1(press)})`}><path d="M-6 -100h12v14h-12Z" fill="#7E8CA8" /><path d={ellipse(0, -103, 17, 8)} fill="#EEF2F8" /></g>
      {/* the sound: three arcs that widen on both sides */}
      {t >= ding && range(3).map((i) => { const age = (t - ding - i * 5) / 22; if (age <= 0 || age >= 1) return null; const r = 74 + 46 * EASE.out(age); return <path key={i} d={[-1, 1].map((s) => `M${n1(s * r * 0.8)} ${n1(-56 - r * 0.6)}Q${n1(s * r * 1.16)} ${n1(-56 - r * 0.12)} ${n1(s * r * 1.04)} ${n1(-56 + r * 0.24)}`).join("")} fill="none" stroke="#E08A12" strokeWidth={n1(8 * (1 - age))} />; })}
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
  const lean = isShort ? 0.21 : 0.36;
  const m = Math.min(1.9, isShort ? (foot - 24 - near - 34) / (300 * Math.cos(lean)) : 1.46); // pixels per mm
  const mouth = { x: Math.max(66, page.wordsLeft * (isShort ? 0.86 : 0.55)), y: foot - 24 - 292 * m * Math.cos(lean) };
  const wallX = 15 * m;
  const wall = { x: wallX, y: Math.max(page.ceiling + 190, mouth.y - (mouth.x - wallX) / Math.tan(lean)) };
  const tubX = mouth.x + Math.sin(lean) * 292 * m;
  const bellX = Math.min(W - 74, Math.max(page.wordsRight + 34, W - 170));
  const bellY = desk.back + (desk.front - desk.back) * 0.42;
  const course: Course = { mouth, lean, wall, top: page.ceiling + 44, bell: { x: bellX, y: bellY - 108 - 24 * m }, floor: desk.front - 24 - 13 * m, rest: tubX + (isShort ? 300 : 420), hop: isShort ? 1 : 0.3 };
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
  const up = (1 - EASE.out(ramp(t, -4, 18))) * (H - page.near);
  const kick = ring(t, BEAT.pop, 0.55, 12);
  const tremble = t > BEAT.creep && !isOut ? Math.sin(t * 2.3) * 0.22 * ramp(t, BEAT.creep, BEAT.pop) : 0;
  const degrees = (-lean * 180) / Math.PI + tremble + kick * 1.1;
  const inBottle = `translate(${n1(course.mouth.x)} ${n1(course.mouth.y + kick * 4)}) rotate(${n1(degrees)}) scale(${m.toFixed(3)})`;
  const air = ring(t, BEAT.pop + 5, 0.42, 15) * 26 + ring(t, flight.ding + 3, 0.5, 9) * 8; // the bang moves the flowers
  const foam = foamAt(t, bottleHalf);
  const fog = isLite ? [] : fogAt(t).map((p) => ({ x: p.x * 24, y: -p.y * 27, r: p.r * 27 * p.thick }));
  const level = 60 + 22 * ramp(t, BEAT.pop, BEAT.drain); // some of it is lost as foam
  const bubbles = trainsAt(t, bottleHalf, level);
  const drops = dropsAt(t, Math.min(520, course.mouth.y - page.object.y));
  const capTo = { x: page.isShort ? W * 0.5 : W * 0.46, y: desk.front - 46 * k };
  const capFrom = { x: course.mouth.x - Math.sin(lean) * 26 * m, y: course.mouth.y - 26 * m };
  const cap = capAt(t, capFrom, capTo);
  const cageGo = ramp(t, BEAT.off, BEAT.off + 24);
  const puddle = EASE.out(ramp(t, BEAT.foam + 36, BEAT.drain + 30));
  const trail = isOut ? range(Math.ceil((Math.min(t, flight.ding) - BEAT.pop) / 1.5)).map((i) => flight.at(BEAT.pop + 1 + i * 1.5)) : [];
  const trailSeen = 1 - ramp(t, flight.ding + 6, flight.ding + 40);
  const jet = ramp(t, BEAT.pop, BEAT.pop + 1.5) * (1 - ramp(t, BEAT.pop + 6, BEAT.pop + 12));
  const wallHit = ramp(t, BEAT.wall, BEAT.wall + 13);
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
      {trail.length > 1 && <path d={trail.map((p, i) => `${i ? "L" : "M"}${n1(p.x)} ${n1(p.y)}`).join("")} fill="none" stroke="#7C93C2" strokeWidth="6" strokeDasharray="1 19" opacity={trailSeen.toFixed(2)} />}
      {/* it bounces off the edge of the page */}
      {wallHit > 0 && wallHit < 1 && <path d={range(7).map((i) => { const a = (-75 + i * 25) * (Math.PI / 180); const [r0, r1] = [26 + 50 * EASE.out(wallHit), 26 + 84 * EASE.out(Math.min(1, wallHit * 1.6))]; return `M${n1(Math.cos(a) * r0)} ${n1(course.wall.y + Math.sin(a) * r0)}L${n1(Math.cos(a) * r1)} ${n1(course.wall.y + Math.sin(a) * r1)}`; }).join("")} stroke="#E08A12" strokeWidth={n1(9 * (1 - wallHit))} fill="none" />}
      <g transform={`translate(0 ${n1(up)})`}>
        <g opacity="1">
          <CheckedTable page={page} back={desk.back} front={desk.front} id={id} />
          {shadow(tubX + 34, foot + 8, 190 * k, 34 * k)}
          {/* what runs over makes the cloth wet */}
          {puddle > 0 && <g transform={`translate(${n1(tubX + 40 * k)} ${n1(foot + 14)}) scale(${n1(puddle * 100)} ${n1(puddle * 100)}) scale(.01)`}><path d="M-190 4C-196 -16 -120 -26 -40 -24C60 -32 180 -26 196 -4C214 10 180 24 130 22C100 34 50 26 0 30C-60 38 -90 24 -130 26C-170 24 -186 16 -190 4Z" fill="#5E8FE0" opacity="0.5" /><path d="M-150 14Q-60 28 40 20" stroke="#FFFFFF" strokeWidth="5" fill="none" opacity="0.8" /></g>}
          {/* flowers, card and bell */}
          <g transform={`translate(${n1(page.isShort ? W * 0.7 : W - 78)} ${n1(desk.back + (page.isShort ? 60 : 44))}) scale(${page.isShort ? Math.min(1, (desk.back + 60 - page.near - 6) / 388).toFixed(3) : 0.8})`}>{shadow(34, 2, 84, 15)}<Bunch id={id} t={t} push={air} /></g>
          <g transform={`translate(${n1(page.isShort ? W * 0.475 : W * 0.36)} ${n1(desk.back + (page.isShort ? 104 : 96))}) rotate(-3) scale(${page.isShort ? 1.12 : 0.84})`}>{shadow(16, 4, 104, 14)}<SignedCard /></g>
          <g transform={`translate(${n1(course.bell.x)} ${n1(bellY)})`}>{shadow(18, -2, 82, 17)}<DeskBell id={id} t={t} ding={flight.ding} /></g>
        </g>
        {/* the tub, the bottle in it and its ice */}
        <g transform={`translate(${n1(tubX)} ${n1(foot)}) scale(${k})`}><TubBack id={id} /></g>
        <g transform={inBottle}>
          {!isOut && <g transform={`translate(0 ${n1(-creepAt(t) / m)})`}><Cork isOut={false} id={id} /></g>}
          <path d={GLASS_BODY} fill={`url(#${id}glass)`} stroke={INK} strokeWidth="4" />
          <path d={glassPath(level, 288, 0.84)} fill={`url(#${id}juice)`} opacity="0.62" />
          <path d={ellipse(0, level, bottleHalf(level) * 0.84, 2.6)} fill="#E4EFA0" opacity="0.8" />
          {bubbles.length > 0 && <><path d={balls(bubbles)} fill="#F6FFD8" /><path d={balls(bubbles, -0.5, 0.2, 0.2)} fill="#A9CB5A" /></>}
          <path d={GLASS_DARK} fill="#0C2E1D" opacity="0.34" />
          <path d={`M${n1(-bottleHalf(100) * 0.62)} 102C${n1(-bottleHalf(130) * 0.7)} 128 -34 150 -33.500 182V214`} fill="none" stroke="#D7F5DC" strokeWidth="5.500" opacity="0.8" /><path d="M35.500 178V212" stroke="#7FD29A" strokeWidth="2.600" opacity="0.8" fill="none" />
          {/* label: grapes without alcohol */}
          <path d="M-41 162Q0 174 41 162L44 190V238Q0 250 -44 238V190Z" fill="#FFF8E6" stroke={INK} strokeWidth="2.600" /><path d="M24 168Q34 166 41 162L44 190V238Q34 242.500 24 244.500Z" fill="#D9C79E" opacity="0.6" /><path d="M-37.500 167.500Q0 178.500 37.500 167.500" stroke="#C98715" strokeWidth="2" fill="none" />
          <text x="-1" y="199" fontSize="28" fill="#1C5A38" {...LETTERS}>0,0 %</text>
          {/* foil of the neck with its torn edge */}
          <path d={FOIL} fill={`url(#${id}brass)`} stroke={INK} strokeWidth="2.800" /><path d="M-9 22L-12 78M-3 20L-4 86M7 22L9.500 84" stroke="#FFF6CF" strokeWidth="1.300" opacity="0.75" fill="none" /><path d="M-14 38Q0 43 14.500 38M-15 44Q0 49 15 44" stroke="#8D5A0C" strokeWidth="1.500" fill="none" />
          <path d="M-14.500 0Q0 5 14.500 0L15.500 11Q0 16.500 -15.500 11Z" fill="#3B9259" stroke={INK} strokeWidth="2.800" /><path d="M-11 4.500Q-6 6.500 -1 6.700" stroke="#D7F5DC" strokeWidth="2.200" fill="none" />
          {isOut && <path d={ellipse(0, 0, 14.5, 4.2)} fill="#0F3B26" stroke={INK} strokeWidth="2.400" />}
          <path d={balls(DEW)} fill="#E9FBFF" opacity="0.92" /><path d={balls(DEW, -0.4, 0.3, 0.35)} fill="#4C9A72" opacity="0.6" />
          {t < BEAT.off && <><Cage turns={twistAt(t)} /><path d="M-13.500 -23Q0 -29.500 13.500 -23Q0 -17 -13.500 -23Z" fill="#DD2B2F" stroke={INK} strokeWidth="2.600" /></>}
          {/* hiss: the first gas gets out beside the cork */}
          {t > BEAT.creep + 8 && !isOut && [-1, 1].map((s) => range(3).map((i) => { const a = ((t + i * 3 + (s > 0 ? 1.5 : 0)) % 9) / 9; return <path key={`${s}${i}`} d={ellipse(s * (17 + a * 26), -2 - a * 12, 2 + 4.500 * a * (1.4 - a))} fill="#E3EEFC" stroke="#8FA8D4" strokeWidth="1.400" opacity={(1 - a).toFixed(2)} />; }))}
          {/* the jet: faster than sound, with its row of bright diamonds */}
          {jet > 0 && <g opacity={jet.toFixed(2)}><path d={`M-11 0C-26 -40 -30 -110 -10 ${n1(-190 * jet)}Q0 ${n1(-214 * jet)} 10 ${n1(-190 * jet)}C30 -110 26 -40 11 0Z`} fill="#BFD9FA" stroke="#5F86C8" strokeWidth="2.500" />{range(5).map((i) => { const [y, s] = [-16 - i * 33, 1 - i * 0.14]; return <path key={i} d={`M0 ${y - 17 * s}L${n1(12 * s)} ${y}L0 ${y + 17 * s}L${n1(-12 * s)} ${y}Z`} fill="#FFFFFF" stroke="#7FA7E6" strokeWidth="1.800" />; })}</g>}
          {fog.length > 0 && <><path d={balls(fog)} fill="#DCE8FA" stroke="#6E8CC0" strokeWidth="5" /><path d={balls(fog)} fill="#D3E1F7" /><path d={balls(fog, -2, -0.16, -0.2)} fill="#F2F7FF" /></>}
          {foam.length > 0 && <><path d={balls(foam)} fill="#FFF9E8" stroke={INK} strokeWidth="5" /><path d={balls(foam)} fill="#EBD9AE" /><path d={balls(foam, -1, -0.12, -0.14)} fill="#FFFBEF" /><path d={foam.map((b, i) => (i % 3 === 0 ? ellipse(b.x + b.r * 0.2, b.y + b.r * 0.1, b.r * 0.2) : "")).join("")} fill="none" stroke="#D9C08A" strokeWidth="1.200" /></>}
        </g>
        <g transform={`translate(${n1(tubX)} ${n1(foot)}) scale(${k})`}><TubFront id={id} glow={kick} /></g>
        {/* cap and wire */}
        {t >= BEAT.off && <>
          {t > CAP.land - 4 && shadow(cap.x + 6, capTo.y + 16 * k, 30 * k, 9 * k)}
          <g transform={`translate(${n1(mix(capFrom.x, capTo.x + 118 * k, cageGo))} ${n1(mix(capFrom.y + 20, capTo.y - 4, cageGo) - 330 * cageGo * (1 - cageGo))}) rotate(${n1(EASE.out(cageGo) * 462)}) scale(${(m * 1.02).toFixed(2)})`}><Cage turns={6} isOff /></g>
          <CrownCap x={cap.x} y={cap.y} r={26 * k * (m / 1.55)} normal={cap.normal} />
          {cap.ring > 0 && cap.ring < 0.99 && <path d={[-1, 1].map((s) => `M${n1(cap.x + s * 40)} ${n1(cap.y - 14)}q${s * 9} 12 0 24`).join("")} stroke="#E08A12" strokeWidth="4" fill="none" opacity={((0.5 + 0.5 * Math.sin(t * 0.9)) * cap.ring).toFixed(2)} />}
        </>}
      </g>
      {/* drops and the cork itself */}
      {drops.length > 0 && <g transform={`translate(${n1(course.mouth.x)} ${n1(course.mouth.y)}) rotate(${n1((-lean * 90) / Math.PI)})`}><path d={drops.map((d) => { const v = Math.hypot(d.vx, d.vy) || 1; const [ux, uy] = [d.vx / v, d.vy / v]; const tail = d.r * (1.2 + v * 0.09); return `M${n1(d.x - uy * d.r)} ${n1(-d.y + ux * d.r)}A${n1(d.r)} ${n1(d.r)} 0 1 0 ${n1(d.x + uy * d.r)} ${n1(-d.y - ux * d.r)}L${n1(d.x - ux * tail)} ${n1(-d.y - uy * tail)}Z`; }).join("")} fill="#F3CF62" stroke="#B9770E" strokeWidth="2.500" /></g>}
      {isOut && <>
        {t > flight.ding && <path d={ellipse(cork.x + 8, course.floor + 14 * m, 30 * m * (1 - Math.min(0.5, corkHigh / 400)), 6 * m)} fill="#17357F" opacity={(0.26 * (1 - Math.min(0.8, corkHigh / 300))).toFixed(2)} />}
        <g transform={`translate(${n1(cork.x)} ${n1(cork.y)}) rotate(${n1(cork.angle)}) scale(${m.toFixed(3)})`}><Cork isOut id={id} /></g>
      </>}
    </Full>
  );
};
const CHEER_STARS = [[-8, 34, 9], [212, 52, 11], [6, 150, 12], [203, 148, 8], [34, -8, 7], [172, -6, 9], [-22, 92, 6], [224, 104, 6]] as const;
const starPath = (x: number, y: number, r: number, turn: number, inner = 0.46) => `M${range(10).map((i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + turn; const q = i % 2 ? r * inner : r; return `${n1(x + Math.cos(a) * q)} ${n1(y + Math.sin(a) * q)}`; }).join("L")}Z`;
/** When the bell rings the object gets its applause: rays spring out from behind it, brass stars fly to their places and twinkle on. */
export const CorkCheers: React.FC<ObjectFx> = ({ size, duration, room = 30, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  const age = t - (H > W ? DING.short : DING.long);
  if (!isOn || age < 0) return null;
  const rays = range(18).map((i) => { const a = (i / 18) * Math.PI * 2 + 0.17; const far = i % 2 ? 118 : 106; const s = EASE.out(ramp(age, i % 3, 14 + (i % 3))); const gone = EASE.in(ramp(age, 12, 26)); const at = (r: number) => `${n1(100 + Math.cos(a) * r)} ${n1(94 + Math.sin(a) * r * 0.92)}`; return s > gone ? `M${at(mix(84, far, gone))}L${at(mix(84, far, s))}` : ""; }).join("");
  const stars = CHEER_STARS.map(([x, y, r], i) => { const s = EASE.outBack(ramp(age, 2 + i, 20 + i)); const float = Math.sin(age * 0.05 + i * 1.7); return { x: mix(100, x, s), y: mix(94, Math.max(y, 12 - room), s) + float * 1.6 * s, r: r * s * (1 + 0.07 * Math.sin(age * 0.12 + i * 2.1)), turn: (1 - s) * 3 + float * 0.16 }; });
  return (
    <OnObject size={size} opacity={seen} isBehind>
      <path d={rays} stroke="#F2A81D" strokeWidth="4.500" fill="none" />
      <path d={stars.map((s) => starPath(s.x, s.y, s.r, s.turn)).join("")} fill="#FFC53D" stroke={INK} strokeWidth="2.400" />
      <path d={stars.map((s) => `M${n1(s.x)} ${n1(s.y)}m${n1(-s.r * 0.26)} ${n1(s.r * 0.04)}l${n1(s.r * 0.2)} ${n1(-s.r * 0.42)}`).join("")} stroke="#FFF6D2" strokeWidth="1.700" fill="none" />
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
const Medal: React.FC<{ x: number; y: number; r: number; tone: MedalTone; id: string; flip?: number; yaw?: number; shine?: number; isRinged?: boolean; heat?: number }> = ({ x, y, r, tone, id, flip = 0, yaw = 0, shine = -1, isRinged, heat = 0 }) => {
  const c = MEDAL_TONES[tone];
  const [sx, sy] = [Math.max(0.1, Math.abs(Math.cos(yaw))), Math.max(0.08, Math.abs(Math.cos(flip)))];
  const [ex, ey] = [Math.sin(yaw) * 0.13, Math.sin(flip) * Math.sign(Math.cos(flip) || 1) * 0.13 + 0.03];
  const isFront = Math.cos(flip) > 0;
  const k = r / 100;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(4)})`} stroke={INK}>
      {isRinged && <><path d={ellipse(0, -112 * sy, 17 * sx, 17)} fill="none" strokeWidth="21" /><path d={ellipse(0, -112 * sy, 17 * sx, 17)} fill="none" stroke={c.face} strokeWidth="9" /></>}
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
        {heat > 0 && <path d={ellipse(0, 0, 96)} fill="#FF6A1F" opacity={(heat * 0.62).toFixed(2)} stroke="none" />}
        {shine > 0 && shine < 1 && <><clipPath id={`${id}m${tone}`}><path d={ellipse(0, 0, 95)} /></clipPath><g clipPath={`url(#${id}m${tone})`}><path d={`M${n1(mix(-170, 130, shine))} 110l70 -220h34l-70 220ZM${n1(mix(-120, 180, shine))} 110l70 -220h11l-70 220Z`} fill="#FFFFFF" stroke="none" opacity="0.72" /></g></>}
      </g>
    </g>
  );
};
const MedalColors: React.FC<{ id: string }> = ({ id }) => <>{(Object.keys(MEDAL_TONES) as MedalTone[]).map((tone) => { const c = MEDAL_TONES[tone]; return <linearGradient key={tone} id={`${id}${tone}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c.light} /><stop offset="0.35" stopColor={c.face} /><stop offset="0.6" stopColor={c.light} /><stop offset="1" stopColor={c.dark} /></linearGradient>; })}</>;
/** A ribbon in black, red and gold along a path; `wide` in the units of the path. */
const FlagRibbon: React.FC<{ d: string; wide: number; tones?: readonly [string, string, string] }> = ({ d, wide, tones = ["#1A1A1A", "#DD1F26", "#FFCE00"] }) => (
  <g fill="none" strokeLinecap="butt">
    <path d={d} stroke={INK} strokeWidth={n1(wide * 1.32)} />
    <path d={d} stroke={tones[1]} strokeWidth={n1(wide)} />
    <path d={d} stroke={tones[0]} strokeWidth={n1(wide / 3)} transform={`translate(${n1(-wide / 3)} 0)`} /><path d={d} stroke={tones[2]} strokeWidth={n1(wide / 3)} transform={`translate(${n1(wide / 3)} 0)`} />
  </g>
);

/** The screw press, 0, 0 = middle of its foot, 440 high. */
const PRESS = { die: -112, reach: 212, head: -412 };
const Press: React.FC<{ id: string; turn: number; down: number; since: number }> = ({ id, turn, down, since }) => {
  const way = down * OPEN;
  const a = turn * Math.PI * 2 + 0.5;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const headY = PRESS.head + way;
  const jolt = since >= 0 ? Math.exp(-since / 5) * Math.sin(since * 1.7) * 3 : 0;
  const ball = (side: number) => {
    const [x, y, k] = [side * c * PRESS.reach, headY + side * s * 40, 1 + side * s * 0.17];
    return <g key={side} transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`}><path d={ellipse(0, 0, 36)} fill="#C9282D" stroke={INK} strokeWidth="6" /><path d="M30 -18A36 36 0 0 1 -14 33A44 44 0 0 0 30 -18Z" fill="#7E1319" /><path d="M-24 -8A26 26 0 0 1 -4 -25" fill="none" stroke="#FFB3A8" strokeWidth="7" /><path d={ellipse(side * c * -30, side * s * -6, 8, 13)} fill="#D7DEEA" stroke={INK} strokeWidth="4" /></g>;
  };
  const farSide = s > 0 ? -1 : 1;
  const bar = (side: number) => { const [x, y] = [side * c * PRESS.reach, headY + side * s * 40]; const d = `M0 ${n1(headY)}L${n1(x)} ${n1(y)}`; return <g key={`b${side}`} fill="none"><path d={d} stroke={INK} strokeWidth="24" /><path d={d} stroke="#8E9BB5" strokeWidth="13" /><path d={d} stroke="#EEF3FB" strokeWidth="4" transform="translate(0 -3.500)" /></g>; };
  const ram = PRESS.die - OPEN - 66 + way;
  return (
    <g stroke={INK} strokeWidth="6" transform={`translate(0 ${n1(jolt)})`}>
      {/* columns behind the ram, with a light edge and a shaded one */}
      {[-1, 1].map((side) => <g key={side}><path d={`M${side * 92 - 19} -70V-300H${side * 92 + 19}V-70Z`} fill="#2C7A63" /><path d={`M${side * 92 + 7} -72V-298H${side * 92 + 17}V-72Z`} fill="#1B5445" stroke="none" /><path d={`M${side * 92 - 12} -78V-280`} stroke="#8FD6BD" strokeWidth="5" fill="none" /></g>)}
      {/* the screw: its thread moves with the turn */}
      <path d={`M-19 ${n1(ram)}V${n1(headY)}H19V${n1(ram)}Z`} fill={`url(#${id}steel)`} />
      <path d={range(18).map((i) => { const y = headY + 14 + i * 14 + ((turn * 28) % 14); return y < ram - 4 ? `M-19 ${n1(y)}L19 ${n1(y + 9)}` : ""; }).join("")} stroke="#3B4761" strokeWidth="4.500" fill="none" />
      {/* the ram with the upper die */}
      <path d={`M-84 ${n1(ram + 18)}H84V${n1(ram + 38)}H-84Z`} fill="#51607E" />
      <path d={`M-46 ${n1(ram)}H46V${n1(ram + 48)}H-46Z`} fill={`url(#${id}steel)`} /><path d={`M-38 ${n1(ram + 48)}H38L33 ${n1(ram + 66)}H-33Z`} fill="#F2B632" /><path d={`M-36 ${n1(ram + 11)}H36`} stroke="#FFFFFF" strokeWidth="4" opacity="0.8" fill="none" />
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
      <path d={`M-28 ${n1(headY + 16)}V${n1(headY - 14)}Q0 ${n1(headY - 32)} 28 ${n1(headY - 14)}V${n1(headY + 16)}Q0 ${n1(headY + 28)} -28 ${n1(headY + 16)}Z`} fill={`url(#${id}brass)`} />
      {bar(-farSide)}{ball(-farSide)}
      <path d={ellipse(0, headY - 21, 13, 6)} fill="#FFF0B0" strokeWidth="4" />
    </g>
  );
};
/** Blanks stand on edge in a rail and roll down to the die, one each time. 0, 0 = foot of the press. */
const BlankRail: React.FC<{ roll: number; feed: number; left: number }> = ({ roll, feed, left }) => {
  const at = (s: number) => [mix(-238, -66, s), mix(-196, -134, s)] as const; // the lower edge of the rail
  return (
    <g stroke={INK} strokeWidth="5">
      <path d="M-196 -170L-206 -4M-150 -154L-146 -40" stroke={INK} strokeWidth="13" fill="none" /><path d="M-196 -170L-206 -4M-150 -154L-146 -40" stroke="#8E9BB5" strokeWidth="5" fill="none" />
      {range(left).map((i) => { const s = Math.min(1, 0.72 - i * 0.2 + (i === 0 ? roll * 0.34 : roll * 0.2)); const [x, y] = at(s); if (i === 0 && roll >= 1) return null; const a = s * 9; return <g key={i} transform={`translate(${n1(x + 7)} ${n1(y - 22)})`}><path d={ellipse(4, 0, 21)} fill="#8D5A0C" /><path d={ellipse(0, 0, 21)} fill={["#C3CDDF", "#DB9258", "#F6BC34"][i % 3]} /><path d={ellipse(0, 0, 14)} fill="none" stroke="#FFFFFF" strokeWidth="2.500" opacity="0.8" /><path d={`M${n1(Math.cos(a) * 9)} ${n1(Math.sin(a) * 9)}h.1`} stroke={INK} strokeWidth="5" /></g>; })}
      <path d="M-256 -210L-60 -139L-62 -124L-258 -194Z" fill="#B97A3E" /><path d="M-250 -203L-66 -136" stroke="#F0C78A" strokeWidth="3.500" fill="none" />
      <path d="M-262 -236h16l4 34h-20Z" fill="#8A5528" />
      {feed > 0 && feed < 1 && <path d={ellipse(mix(-50, 0, feed), mix(-150, PRESS.die - 2, feed * feed), 34, mix(20, 9, feed))} fill="#C3CDDF" />}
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
      <path d={range(n * 2 + 1).map((i) => { const x = (i - n / 2) * 118; return `M${n1(at(x))} ${back}L${n1(x)} ${front}`; }).join("")} stroke="#8A5528" strokeWidth="3.500" fill="none" />
      <path d={range(n * 3).map((i) => { const y = mix(back + 10, front - 8, pick(i, "mwy") ** 0.8); const x = pick(i, "mwx") * W; const long = mix(20, 74, pick(i, "mwl")) * (0.5 + (y - back) / (front - back)); return `M${n1(x)} ${n1(y)}q${n1(long / 2)} ${n1(4 * (pick(i, "mwb") - 0.5))} ${n1(long)} 1`; }).join("")} stroke="#B97A3E" strokeWidth="3" fill="none" />
      <path d={range(5).map((i) => ellipse(W * (0.09 + i * 0.21), mix(back + 30, front - 20, pick(i, "mkn")), 12, 5)).join("")} fill="#B97A3E" stroke="#8A5528" strokeWidth="2.500" />
      <path d={`M-12 ${front}H${W + 12}V${front + 24}H-12Z`} fill="#F2C78F" strokeWidth="6" /><path d={`M-12 ${front + 7}H${W + 12}`} stroke="#FFE7C4" strokeWidth="4" />
      <path d={`M-12 ${front + 24}H${W + 12}V${H + 14}H-12Z`} fill="#8A5528" strokeWidth="6" /><path d={`M-12 ${front + 28}H${W + 12}v12H-12Z`} fill="#5B3416" stroke="none" opacity="0.7" />
      {high > 50 && (["GOLD", "SILBER", "BRONZE"] as const).map((name, i) => { const [w, x] = [W * 0.29, W * (0.035 + i * 0.32)]; const y = front + 46; return <g key={name}><path d={`M${n1(x)} ${y}h${n1(w)}v${high}h${n1(-w)}Z`} fill="#C98A4B" strokeWidth="5" /><path d={`M${n1(x + 12)} ${y + 12}h${n1(w - 24)}v${high}h${n1(-w + 24)}Z`} fill="#DDA263" stroke="#8A5528" strokeWidth="3" /><path d={`M${n1(x + w / 2 - 52)} ${y + 20}h104v34h-104Z`} fill="#FFF8E6" strokeWidth="4" /><text x={x + w / 2} y={y + 46} fontSize="29" fill={INK} {...LETTERS}>{name}</text><path d={ellipse(x + w * 0.16, y + 40, 12) + ellipse(x + w * 0.84, y + 40, 12)} fill="#F2B632" strokeWidth="4" /></g>; })}
    </g>
  );
};
/** A stand where the finished medals hang. 0, 0 = middle of its foot; a blow of the press makes them swing. */
const RACK = { high: 262, half: 146, hooks: [-116, -40, 40, 116] };
const RackMedal: React.FC<{ id: string; hook: number; tone: MedalTone; swing: number; tones?: readonly [string, string, string]; drop?: number }> = ({ id, hook, tone, swing, tones, drop = 0 }) => (
  <g transform={`translate(${RACK.hooks[hook]} ${-RACK.high + 20 - drop}) rotate(${n1(swing)})`}><FlagRibbon d="M-13 0L-3 88" wide={12} tones={tones} /><FlagRibbon d="M13 0L3 88" wide={12} tones={tones} /><Medal x={0} y={124} r={29} tone={tone} id={id} isRinged yaw={swing * 0.05} /></g>
);
const Spring: React.FC<{ t: number }> = ({ t }) => { // a spring with a leather pad that throws the medal up
  const push = t < BOING ? 0 : 34 * Math.exp(-(t - BOING) / 9) * Math.cos((t - BOING) * 0.75);
  const top = -58 + push;
  const coil = `M-26 -8${range(9).map((i) => `L${i % 2 ? -26 : 26} ${n1(mix(-8, top + 6, (i + 1) / 10))}`).join("")}`;
  return <g stroke={INK}><path d="M-46 2Q0 14 46 2V-8Q0 4 -46 -8Z" fill="#2A3552" strokeWidth="5" /><path d={coil} stroke={INK} strokeWidth="12" fill="none" /><path d={coil} stroke="#C3CDDF" strokeWidth="5.500" fill="none" /><path d={`M-48 ${n1(top)}Q0 ${n1(top + 16)} 48 ${n1(top)}V${n1(top - 10)}Q0 ${n1(top - 24)} -48 ${n1(top - 10)}Z`} fill="#C9282D" strokeWidth="5" /><path d={`M-36 ${n1(top - 10)}Q0 ${n1(top - 19)} 30 ${n1(top - 13)}`} stroke="#FFB3A8" strokeWidth="4" fill="none" /></g>;
};

const mintOf = (page: Page) => {
  const { isShort, W, H, near, object } = page;
  const unit = object.size / 200;
  const bench = isShort ? { back: H - 318, front: H - 128 } : { back: Math.max(near + 20, H - 176), front: H - 26 };
  const foot = isShort ? H - 176 : H - 62;
  const k = isShort ? Math.min(1.12, (foot - near - 8) / 442) : 0.7;
  const x = isShort ? W * 0.36 : W - 176;
  const die = { x, y: foot + (PRESS.die - 6) * k };
  const top = { x: W / 2, y: isShort ? page.ceiling + 27 * unit : object.y - 26 * unit };
  const way: Way = { die, pad: isShort ? { x: W - 150, y: H - 252 } : null, wall: isShort ? W - 42 : null, top };
  return { unit, bench, foot, k, x, way };
};
/** An old press strikes a medal: the arm whirls down, the blow, a spring throws it past the words up to the object. */
export const MedalMint: React.FC<SceneFx> = ({ zone, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const page = pageOf(zone, W, H);
  const { unit, bench, foot, k, x, way } = mintOf(page);
  const blows = page.isShort ? 3 : 1; // on 16:9 the way to the rack would lead through the words
  const press = pressAt(t, blows);
  const up = (1 - EASE.out(ramp(t, -4, 18))) * (H - page.near);
  const blow = press.since;
  const shock = blow >= 0 ? Math.exp(-blow / 26) * Math.sin(blow * 0.33) : 0;
  const cycle = Math.floor(t / CYCLE);
  const s = t % CYCLE;
  const roll = cycle < blows - 1 ? rollAt(t) : 0;
  const feed = cycle < blows - 1 && s > CYCLE - 5 ? ramp(s, CYCLE - 5, CYCLE) : 0;
  const flying = flyAt(t, way);
  const grow = mix(34 * k, 25 * unit, EASE.inOut(1 - ramp(flying.y, way.top.y, page.wordsTop)));
  const isAway = t > LEAVE;
  const onDie: MedalTone | null = cycle === 0 ? (isAway ? null : "gold") : cycle < blows ? (s > STRIKE + 18 ? null : cycle === 1 ? "silver" : "bronze") : null;
  const isStruck = s >= STRIKE;
  const tail = isAway && t < OVER + 10 ? tailAt(t, way, 11) : [];
  const rack = page.isShort ? { x: W * 0.765, y: bench.back + 62, k: Math.min(1.05, (bench.back + 62 - page.near - 4) / 266) } : { x: 162, y: bench.back + 74, k: 1.04 };
  const swingOf = (i: number) => Math.sin(t * 0.05 + i * 1.3) * 1.2 + shock * (7 + i * 1.6);
  const scale = isLite ? [] : scaleAt(blow);
  const ringOf = blow >= 0 && blow < 16 ? blow / 16 : 0;
  const shadow = (sx: number, sy: number, rx: number, ry: number) => <path d={ellipse(sx, sy, rx, ry)} fill="#5B3416" opacity="0.38" />;
  /** The second and third medal jump over to the rack. */
  const toRack = (n: number) => { const go = ramp(t, n * CYCLE + STRIKE + 18, n * CYCLE + STRIKE + 44); if (go <= 0) return null; const hook = n + 1; const swing = swingOf(hook) + ringSwing(t, n * CYCLE + STRIKE + 44); if (go >= 1) return <g key={n} transform={`translate(${n1(rack.x)} ${n1(rack.y)}) scale(${rack.k.toFixed(3)})`}><RackMedal id={id} hook={hook} tone={n === 1 ? "silver" : "bronze"} swing={swing} /></g>; const end = { x: rack.x + RACK.hooks[hook] * rack.k, y: rack.y + (-RACK.high + 144) * rack.k }; const q = { x: mix(way.die.x, end.x, go), y: mix(way.die.y, end.y, go) - 4 * 130 * k * go * (1 - go) }; return <Medal key={n} x={q.x} y={q.y} r={mix(34 * k, 29 * rack.k, go)} tone={n === 1 ? "silver" : "bronze"} id={id} flip={go * 12.566} />; };
  return (
    <Full opacity={seen}>
      <defs>
        <Across id={`${id}brass`} stops={BRASS} /><Across id={`${id}steel`} stops={STEEL} /><MedalColors id={id} />
        <Across id={`${id}wood`} isDown stops={[[0, "#D9A067"], [1, "#EFC48F"]]} />
      </defs>
      <g transform={`translate(0 ${n1(up)})`}>
        <Workbench page={page} {...bench} id={id} />
        {/* the rack at the back */}
        {shadow(rack.x + 20, rack.y + 2, 130 * rack.k, 17 * rack.k)}
        <g transform={`translate(${n1(rack.x)} ${n1(rack.y)}) scale(${rack.k.toFixed(3)})`} stroke={INK} strokeWidth="6">
          <path d={`M-9 -8V${-RACK.high}H9V-8Z`} fill="#A9683A" /><path d={`M-90 4Q0 16 90 4V-14Q0 -4 -90 -14Z`} fill="#8A5528" /><path d="M-78 -9Q0 1 78 -9" stroke="#D9A067" strokeWidth="4" fill="none" />
          <path d={`M${-RACK.half} ${-RACK.high - 8}Q${-RACK.half - 14} ${-RACK.high + 4} ${-RACK.half} ${-RACK.high + 14}H${RACK.half}Q${RACK.half + 14} ${-RACK.high + 4} ${RACK.half} ${-RACK.high - 8}Z`} fill="#A9683A" /><path d={`M${-RACK.half + 4} ${-RACK.high - 2}H${RACK.half - 6}`} stroke="#E2AE78" strokeWidth="4" fill="none" />
          <path d={RACK.hooks.map((h) => ellipse(h, -RACK.high + 18, 7)).join("")} fill="#F2B632" strokeWidth="4" />
          <RackMedal id={id} hook={0} tone="bronze" swing={swingOf(0)} tones={["#1F6FEB", "#FFFFFF", "#1F6FEB"]} /><RackMedal id={id} hook={1} tone="gold" swing={swingOf(1)} tones={["#22A05A", "#FFFFFF", "#22A05A"]} />
          {!page.isShort && <><RackMedal id={id} hook={2} tone="silver" swing={swingOf(2)} /><RackMedal id={id} hook={3} tone="bronze" swing={swingOf(3)} /></>}
        </g>
        {/* the press */}
        {shadow(x + 26 * k, foot - 2, 196 * k, 26 * k)}
        <g transform={`translate(${n1(x)} ${n1(foot)}) scale(${k.toFixed(3)})`}>
          {page.isShort && <BlankRail roll={roll} feed={feed} left={cycle >= 2 ? 1 : 3 - cycle} />}
          <Press id={id} turn={press.turn} down={press.down} since={blow} />
          {onDie && !isStruck && <><path d={ellipse(0, PRESS.die + 3, 34, 9)} fill={MEDAL_TONES[onDie].edge} stroke={INK} strokeWidth="4" /><path d={ellipse(0, PRESS.die - 1, 34, 9)} fill={MEDAL_TONES[onDie].face} stroke={INK} strokeWidth="3.500" /></>}
          {onDie && isStruck && <Medal x={0} y={PRESS.die - 5 - 25 * EASE.out(ramp(s, STRIKE + 8, STRIKE + 15))} r={34} tone={onDie} id={id} flip={mix(1.32, 0, EASE.out(ramp(s, STRIKE + 8, STRIKE + 16)))} heat={1 - ramp(s, STRIKE, STRIKE + 22)} />}
          {/* the blow: scale flies, dust jumps off the frame, lines of sound */}
          {scale.length > 0 && <g transform={`translate(0 ${PRESS.die})`} fill="none"><path d={scale.map((q) => `M${n1(q.from[0])} ${n1(q.from[1])}L${n1(q.to[0] + 0.1)} ${n1(q.to[1])}`).join("")} stroke="#C2410C" strokeWidth="7" /><path d={scale.map((q) => `M${n1(q.from[0])} ${n1(q.from[1])}L${n1(q.to[0] + 0.1)} ${n1(q.to[1])}`).join("")} stroke="#FFD766" strokeWidth="3.500" /></g>}
          {ringOf > 0 && <path d={range(12).map((i) => { const side = i % 2 ? 1 : -1; const a = (Math.floor(i / 2) - 2.5) * 0.3; const [r0, r1] = [130 + 60 * EASE.out(ringOf), 130 + 104 * EASE.out(Math.min(1, ringOf * 1.6))]; return `M${n1(side * Math.cos(a) * r0)} ${n1(PRESS.die + Math.sin(a) * r0 * 0.8)}L${n1(side * Math.cos(a) * r1)} ${n1(PRESS.die + Math.sin(a) * r1 * 0.8)}`; }).join("")} stroke="#E08A12" strokeWidth={n1(9 * (1 - ringOf))} fill="none" />}
          {blow >= 0 && blow < 30 && range(8).map((i) => { const side = i % 2 ? 1 : -1; const q = blow / 30; return <path key={i} d={ellipse(side * (150 + 74 * EASE.out(q) * (0.5 + pick(i, "mdx") * 0.7)), -10 - pick(i, "mdy") * 26 * EASE.out(q), 15 * (0.5 + pick(i, "mdr")) * (1 - q ** 2))} fill="#F6E3CB" stroke="#B97A3E" strokeWidth="3" />; })}
        </g>
        {range(blows - 1).map((n) => cycle > n && toRack(n + 1))}
        {/* blanks in piles: the blow makes them hop */}
        {(["bronze", "silver", "gold"] as const).map((tone, i) => { const [px, py] = page.isShort ? [W * (0.57 + i * 0.062), bench.front - 22 - (i % 2) * 20] : [W * (0.44 + i * 0.045), bench.front - 26 - (i % 2) * 22]; const hop = blow >= 0 && blow < 12 ? 16 * Math.sin((Math.PI * blow) / 12) : 0; const c = MEDAL_TONES[tone]; return <g key={tone} stroke={INK} strokeWidth="3.500">{shadow(px + 10, py + 5, 40, 11)}{range(4 + ((i * 2) % 3)).map((q) => <path key={q} d={`M${n1(px - 29 + (q % 2) * 3)} ${n1(py - q * 11 - hop * (q / 4))}v-9a29 9 0 0 1 58 0v9a29 9 0 0 1 -58 0Z`} fill={c.edge} />)}{(() => { const q = 3 + ((i * 2) % 3); return <><path d={ellipse(px + (q % 2) * 3, py - q * 11 - 9 - hop * (q / 4), 29, 9)} fill={c.face} /><path d={ellipse(px + (q % 2) * 3, py - q * 11 - 9 - hop * (q / 4), 20, 5.5)} fill="none" stroke={c.light} /></>; })()}</g>; })}
        {way.pad && <>{shadow(way.pad.x + 8, way.pad.y + 66, 58, 10)}<g transform={`translate(${n1(way.pad.x)} ${n1(way.pad.y + 62)})`}><Spring t={t} /></g></>}
      </g>
      {/* the winner on its way */}
      {tail.length > 0 && t > BOING - 2 && <FlagRibbon d={`M${tail.map((p) => `${n1(p.x)} ${n1(p.y)}`).join("L")}`} wide={8 * unit * (0.5 + 0.5 * (grow / (25 * unit)))} />}
      {isAway && t < OVER && <Medal x={flying.x} y={flying.y} r={grow} tone="gold" id={id} flip={flying.flip} isRinged={t > BOING} />}
      {way.wall !== null && (() => { const q = ramp(t, BOING + (OVER - BOING) * 0.33, BOING + (OVER - BOING) * 0.33 + 12); const p = flyAt(BOING + (OVER - BOING) * 0.33, way); return q > 0 && q < 1 && <path d={range(5).map((i) => { const a = Math.PI + (i - 2) * 0.42; return `M${n1(W + Math.cos(a) * (50 + 30 * q))} ${n1(p.y + Math.sin(a) * (60 + 30 * q))}L${n1(W + Math.cos(a) * (50 + 74 * EASE.out(q)))} ${n1(p.y + Math.sin(a) * (60 + 74 * EASE.out(q)))}`; }).join("")} stroke="#E08A12" strokeWidth={n1(8 * (1 - q))} fill="none" />; })()}
    </Full>
  );
};
const ringSwing = (t: number, from: number) => (t < from ? 0 : 16 * Math.exp(-(t - from) / 22) * Math.sin((t - from) * 0.24));
/** The medal falls past the object's face until its ribbon holds it; it swings, turns and gleams from then on. */
export const MedalOnObject: React.FC<ObjectFx> = ({ size, duration, room, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn || t < OVER) return null;
  const top = room === undefined ? -26 : 27 - room;
  const m = hangAt(t, top);
  const open = EASE.inOut(ramp(t, OVER, HANG.tight)); // the loop opens and slips over the shoulders
  const half = mix(9, 50, open);
  const shoulder = mix(top - 6, 44, open ** 1.3);
  const crest = mix(top - 12, 6, open);
  const sway = (m.x - 100) * 0.12;
  const strand = (side: number) => `M${n1(100 + side * half + sway)} ${n1(shoulder)}Q${n1(mix(100 + side * half, m.x, 0.5) + side * m.slack * 26)} ${n1(mix(shoulder, m.y - 30, 0.55) + m.slack * 8)} ${n1(m.x + side * 2.4)} ${n1(m.y - 29)}`;
  const gleam = ((t - HANG.tight - 14) % 96) / 22;
  const burst = ramp(t, HANG.tight, HANG.tight + 24);
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <FlagRibbon d={`M${n1(100 - half + sway)} ${n1(shoulder + 2)}C${n1(100 - half * 1.02)} ${n1(crest - 4)} ${n1(100 + half * 1.02)} ${n1(crest - 4)} ${n1(100 + half + sway)} ${n1(shoulder + 2)}`} wide={8} tones={["#0F0F0F", "#A8161C", "#D9A600"]} />
        {burst > 0 && <path d={range(20).map((i) => { const a = (i / 20) * Math.PI * 2; const grow = EASE.out(ramp(burst, 0, 0.7)); const gone = EASE.in(ramp(burst, 0.45, 1)); const at = (r: number) => `${n1(100 + Math.cos(a) * r)} ${n1(96 + Math.sin(a) * r * 0.9)}`; const far = i % 2 ? 122 : 108; return grow > gone ? `M${at(mix(86, far, gone))}L${at(mix(86, far, grow))}` : ""; }).join("")} stroke="#F2A81D" strokeWidth="4.500" fill="none" />}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <defs><MedalColors id={id} /></defs>
        <g transform="translate(4 5)" opacity={(0.2 * open).toFixed(3)}><path d={`${strand(-1)}${strand(1)}`} stroke={INK} strokeWidth="9" fill="none" /><path d={ellipse(m.x, m.y, 26)} fill={INK} /></g>
        <FlagRibbon d={strand(-1)} wide={8} /><FlagRibbon d={strand(1)} wide={8} />
        <Medal x={m.x} y={m.y} r={25} tone="gold" id={id} flip={m.flip} yaw={m.yaw} isRinged shine={gleam} />
        {gleam > 0.6 && gleam < 1.8 && <path d={`M${n1(m.x + 17)} ${n1(m.y - 17)}${sparkle(11 * Math.sin((Math.PI * (gleam - 0.6)) / 1.2))}`} fill="#FFFFFF" stroke="#E08A12" strokeWidth="1.200" />}
      </OnObject>
    </>
  );
};
/** A thin star of light round the current point. */
const sparkle = (r: number) => `m0 ${n1(-r)}q${n1(r * 0.12)} ${n1(r * 0.88)} ${n1(r)} ${n1(r)}q${n1(-r * 0.88)} ${n1(r * 0.12)} ${n1(-r)} ${n1(r)}q${n1(-r * 0.12)} ${n1(-r * 0.88)} ${n1(-r)} ${n1(-r)}q${n1(r * 0.88)} ${n1(-r * 0.12)} ${n1(r)} ${n1(-r)}Z`;

/* ------------------------------------------------------------------ ConfettiCannon */
/** Both parts must place the cloud alike: the object part works out the page from its size and its free room. */
const fieldOf = (W: number, H: number, object: { y: number; size: number }): Field => {
  const isShort = H > W;
  const middle = object.y + object.size * 0.47;
  const words = object.y + object.size * 1.04 + 14;
  return { col: isShort ? 40 : 130, from: isShort ? 150 : 190, mouth: isShort ? H - 500 : H - 420, opens: words, x: W / 2, y: middle, wide: isShort ? W * 0.45 : W * 0.3, up: middle - (isShort ? 300 : 60), down: words - middle - 34 };
};
const Scraps: React.FC<{ list: Scrap[] }> = ({ list }) => (
  <g stroke={INK} strokeWidth="2.600">
    {TONES.map((tone, i) => <React.Fragment key={i}>{tone.map((color, shade) => { const d = list.filter((s) => !s.isCurl && s.tone === i && s.shade === shade).map((s) => s.d).join(""); return d && <path key={shade} d={d} fill={color} />; })}</React.Fragment>)}
    {TONES.map((tone, i) => { const d = list.filter((s) => s.isCurl && s.tone === i).map((s) => s.d).join(""); return d && <g key={i} fill="none"><path d={d} strokeWidth="7.500" /><path d={d} stroke={tone[1]} strokeWidth="3.800" /></g>; })}
  </g>
);
/** One wheel, radius 100, that has rolled by `turn` degrees. */
const CannonWheel: React.FC<{ turn: number }> = ({ turn }) => (
  <g stroke={INK} strokeWidth="6">
    <path d={`${ellipse(0, 0, 100)}${ellipse(0, 0, 76)}`} fill="#DD1F26" fillRule="evenodd" /><path d="M-80 -44A92 92 0 0 1 30 -86" fill="none" stroke="#FF9A8E" strokeWidth="7" /><path d="M84 34A91 91 0 0 1 -20 89" fill="none" stroke="#9E1218" strokeWidth="9" />
    <g transform={`rotate(${n1(turn)})`}>
      <path d={range(10).map((i) => { const a = (i / 10) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const at = (r: number, w: number) => `${n1(c * r - s * w)} ${n1(s * r + c * w)}`; return `M${at(20, -5)}L${at(48, -9)}L${at(78, -5)}V${n1(s * 78 + c * 5)}L${at(78, 5)}L${at(48, 9)}L${at(20, 5)}Z`; }).join("")} fill="#FFC53D" strokeWidth="4" />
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
  const hull = `M${side.map((y) => `${n1(-half(y))} ${n1(y)}`).join("L")}L${[...side].reverse().map((y) => `${n1(half(y))} ${n1(y)}`).join("L")}Q${n1(half(96) * 0.7)} 150 0 150T${n1(-half(96))} 96Z`;
  const band = (y: number, tall: number, color: string, key: string) => <g key={key}><path d={`M${n1(-half(y) - 5)} ${y}Q0 ${y + 24} ${n1(half(y) + 5)} ${y}V${y + tall}Q0 ${y + tall + 24} ${n1(-half(y) - 5)} ${y + tall}Z`} fill={color} /><path d={`M${n1(-half(y) + 8)} ${y + 8}Q-14 ${y + 21} 8 ${y + 21}`} fill="none" stroke="#FFF6CF" strokeWidth="4" /></g>;
  const cord = [[8, 146], [30, 176], [66, 172], [84, 138], [112, 120]] as const;
  const left = Math.max(0, 1 - fuse) * (cord.length - 1);
  const end = Math.min(cord.length - 1, Math.floor(left));
  const tip = left >= cord.length - 1 ? cord[cord.length - 1] : ([mix(cord[end][0], cord[end + 1][0], left - end), mix(cord[end][1], cord[end + 1][1], left - end)] as const);
  const rope = `M0 132L${cord.slice(0, end + 1).map(([x, y]) => `${x} ${y}`).join("L")}L${n1(tip[0])} ${n1(tip[1])}`;
  return (
    <g stroke={INK} strokeWidth="6">
      {fuse < 1 && <><path d={rope} fill="none" strokeWidth="13" /><path d={rope} fill="none" stroke="#E8D3A6" strokeWidth="6" strokeDasharray="6 5" /></>}
      <path d={hull} fill={`url(#${id}red)`} />
      {/* white stars on a blue middle */}
      <path d={`M${n1(-half(-30))} -30Q0 -6 ${n1(half(-30))} -30L${n1(half(-150))} -150Q0 -126 ${n1(-half(-150))} -150Z`} fill={`url(#${id}blue)`} />
      <path d={[[-40, -106, 11], [0, -64, 15], [40, -106, 11], [-42, -48, 8], [43, -50, 8], [0, -112, 8]].map(([x, y, r]) => starPath(x, y, r, x * 0.01)).join("")} fill="#FFFFFF" stroke="none" />
      {band(-36, 13, "#FFC53D", "a")}{band(-160, 13, "#FFC53D", "b")}{band(60, 15, "#FFC53D", "c")}{band(-226, 10, "#FFE27A", "d")}
      <path d={`M${n1(-half(20) + 13)} 36L${n1(-half(-20) + 12)} -18M${n1(-half(-172) + 12)} -178V-214`} stroke="#FFB3A8" strokeWidth="9" fill="none" />
      <path d={`M${n1(half(80) - 6)} 100Q${n1(half(0) - 8)} -60 ${n1(half(-220) - 6)} -222L${n1(half(-220) - 20)} -218Q${n1(half(0) - 30)} -60 ${n1(half(80) - 26)} 110Z`} fill="#0C1628" opacity="0.2" stroke="none" />
      {/* the mouth */}
      <path d={ellipse(0, -264, half(-262) + 5, 25)} fill="#FFC53D" /><path d={ellipse(0, -266, half(-262) - 9, 17)} fill="#2A1216" strokeWidth="4.500" /><path d={`M${n1(-half(-262) + 2)} -260Q-60 -245 -20 -242`} stroke="#FFF6CF" strokeWidth="4.500" fill="none" />
      <path d={`M-20 148Q-22 172 0 173T20 148Q0 158 -20 148Z`} fill="#FFC53D" />
      {/* sparks of the fuse */}
      {!isFar && fuse > 0 && fuse < 1 && <g transform={`translate(${n1(tip[0])} ${n1(tip[1])})`}><path d={range(9).map((i) => { const a = i * 2.4 + Math.floor(world * 0.7) * 1.3; const r = 16 + 22 * pick(i + Math.floor(world) * 9, "cfs"); return `M${n1(Math.cos(a) * 7)} ${n1(Math.sin(a) * 7)}L${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}`; }).join("")} stroke="#E0701A" strokeWidth="4.500" /><path d={starPath(0, 0, 15, world * 0.5, 0.5)} fill="#FFE27A" stroke="#E0701A" strokeWidth="3.500" /></g>}
    </g>
  );
};
/** A stopwatch, radius 100; a small window shows what time does. */
const StopWatch: React.FC<{ id: string; world: number; t: number; mode: Mode }> = ({ id, world, t, mode }) => {
  const push = [STOP.first - 9, STOP.back - 1, STOP.again + 4, STOP.last - 9].reduce((sum, at) => sum + (t > at ? Math.exp(-(t - at) / 4) : 0), 0);
  const a = world * 6 + (mode === "pause" ? ring(t, t < STOP.back ? STOP.first : STOP.last, 1.3, 7) * 3 : 0);
  return (
    <g stroke={INK} strokeWidth="6">
      <g transform={`translate(0 ${n1(push * 9)})`}><path d="M-10 -132h20v30h-20Z" fill="#6D7B97" /><path d="M-23 -150Q0 -160 23 -150V-130Q0 -122 -23 -130Z" fill={`url(#${id}brass)`} /><path d="M-12 -150V-129M0 -152V-127M12 -150V-129" stroke="#8D5A0C" strokeWidth="3" /></g>
      {[-1, 1].map((s) => <path key={s} d="M-8 -126h16v26h-16Z" transform={`rotate(${s * 42})`} fill="#A9B6CE" />)}
      <path d={ellipse(0, 0, 108)} fill={`url(#${id}steel)`} /><path d={ellipse(0, 0, 90)} fill="#FFFFFF" /><path d="M-79 34A86 86 0 0 1 34 -79A96 96 0 0 0 -79 34Z" fill="#C9D4E8" stroke="none" />
      <path d={range(60).map((i) => { const q = (i / 60) * Math.PI * 2; const r = i % 5 ? 78 : 70; return `M${n1(Math.sin(q) * 84)} ${n1(-Math.cos(q) * 84)}L${n1(Math.sin(q) * r)} ${n1(-Math.cos(q) * r)}`; }).join("")} strokeWidth="2.400" />
      <g fill={INK} fontSize="24" {...LETTERS}>{[60, 15, 30, 45].map((v, i) => <text key={v} x={n1(Math.sin((i * Math.PI) / 2) * 55)} y={n1(-Math.cos((i * Math.PI) / 2) * 55 + 8)}>{v}</text>)}</g>
      {/* window: running, stopped, backwards */}
      <path d="M-25 14h50q6 0 6 6v18q0 6 -6 6h-50q-6 0 -6 -6v-18q0 -6 6 -6Z" fill={mode === "pause" ? "#1F6FEB" : mode === "back" ? "#DD1F26" : "#22A05A"} strokeWidth="3.500" />
      <path d={mode === "pause" ? "M-9 20h6v18h-6ZM3 20h6v18h-6Z" : mode === "back" ? "M-1 20v18l-13 -9ZM13 20v18l-13 -9Z" : "M-7 19v20l16 -10Z"} fill="#FFFFFF" stroke="none" />
      <g transform={`rotate(${n1(a)})`}><path d="M-3.500 20L-1.500 -74H1.500L3.500 20Z" fill="#DD1F26" strokeWidth="3" /><path d={ellipse(0, 24, 7)} fill="#DD1F26" strokeWidth="3" /></g>
      <path d={ellipse(0, 0, 8)} fill="#FFC53D" strokeWidth="3.500" />
      <path d="M-62 -34Q-42 -66 -10 -72Q-46 -48 -54 -22Z" fill="#FFFFFF" opacity="0.9" stroke="none" /><path d="M95 -30A100 100 0 0 1 60 79" stroke="#FFFFFF" strokeWidth="5" fill="none" opacity="0.6" />
    </g>
  );
};
/** A drum of the circus, 0, 0 = middle of its foot. */
const CircusDrum: React.FC<{ id: string; half: number; high: number }> = ({ id, half, high }) => {
  const at = (s: number, y: number) => { const w = mix(half * 0.84, half, y / high); return `${n1(Math.sin(s) * w)} ${n1(-high + y + Math.cos(s) * w * 0.24)}`; };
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
      <path d={`M-14 ${H + 20}V${n1(cy)}${range(41).map((i) => { const [x, y] = rim(Math.PI + (i / 40) * Math.PI, 36); return `L${n1(x)} ${n1(y - high)}`; }).join("")}L${W + 14} ${H + 20}Z`} fill={`url(#${id}sand)`} strokeWidth="6" />
      {[0, 1].map((odd) => <React.Fragment key={odd}><path d={blocks.filter((b) => b.i % 2 === odd).map((b) => b.d).join("")} fill={odd ? "#F4E8D2" : "#DD1F26"} strokeWidth="4" /><path d={blocks.filter((b) => b.i % 2 === odd).map((b) => b.top).join("")} fill={odd ? "#FFFFFF" : "#FF6B5E"} strokeWidth="4" /></React.Fragment>)}
      <path d={blocks.filter((b) => b.i % 2 === 0).map((b) => { const [x, y] = rim(Math.PI + ((b.i + 0.5) / n) * Math.PI); return starPath(x, y - high * 0.48, high * 0.24, 0); }).join("")} fill="#FFC53D" stroke="none" />
      {/* sawdust: raked arcs, crumbs and trodden spots */}
      <path d={[0.86, 0.68, 0.5].map((k) => `M${range(25).map((i) => { const a = Math.PI + (i / 24) * Math.PI; return `${n1(W / 2 + Math.cos(a) * rx * k)} ${n1(cy + 26 + Math.sin(a) * ry * k + 3 * Math.sin(i * 1.7))}`; }).join("L")}`).join("")} fill="none" stroke="#D9A867" strokeWidth="5" />
      <path d={range(90).map((i) => { const x = pick(i, "csx") * W; const y = mix(back + 60, H - 6, pick(i, "csy") ** 0.8); return `M${n1(x)} ${n1(y)}l${n1(5 + pick(i, "csw") * 9)} ${n1((pick(i, "csa") - 0.5) * 7)}`; }).join("")} stroke="#C48A45" strokeWidth="3.500" />
      <path d={range(50).map((i) => `M${n1(pick(i, "ctx") * W)} ${n1(mix(back + 70, H - 6, pick(i, "cty")))}h.1`).join("")} stroke="#FFF1D2" strokeWidth="7" />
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
  const up = (1 - EASE.out(ramp(t, -4, 18))) * (H - page.near);
  const k = isShort ? 1.1 : 0.86;
  const back = isShort ? H - 270 : Math.max(page.near + 40, H - 170);
  const aim = isShort ? -26 : -12; // degrees
  const kick = recoilAt(world);
  const tilt = (aim * Math.PI) / 180;
  const pivot = { x: field.from + Math.sin(-tilt) * 264 * k, y: field.mouth + Math.cos(tilt) * 264 * k };
  const ground = pivot.y + 128 * k;
  const roll = kick * 26 * k;
  const swell = world > FIRE - 7 && world < FIRE + 5 ? Math.sin((Math.PI * (world - FIRE + 7)) / 12) : 0;
  const scraps = scrapsAt(world, view, field, isLite ? 0.45 : 1).filter((s) => !s.isNear || s.isInJet);
  const smoke = smokeAt(world).map((s) => ({ x: s.x * 74 * k, y: -264 * k + s.y * 74 * k, r: s.r * 74 * k }));
  const flash = ramp(world, FIRE, FIRE + 1.5) * (1 - ramp(world, FIRE + 3, FIRE + 8));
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
      <g transform={`translate(0 ${n1(up)})`}>
        <Manege page={page} back={back} id={id} />
        {/* the ball that jumps with the world's time */}
        {shadow(pad.x + 14, pad.y + 2, 92 * (isShort ? 1 : 0.62), 17 * (isShort ? 1 : 0.62))}
        <g transform={`translate(${n1(pad.x)} ${n1(pad.y)}) scale(${isShort ? 1 : 0.62})`}><CircusDrum id={id} half={82} high={62} /></g>
        {shadow(pad.x, pad.y - (isShort ? 63 : 38), br * mix(0.85, 0.4, ball.high), br * 0.2, 0.42 * (1 - ball.high * 0.6))}
        <g transform={`translate(${n1(pad.x)} ${n1(ballY + ball.squash * br * 0.18)}) scale(${n1((br * (1 + ball.squash * 0.16)) * 10) + "e-3"} ${n1((br * (1 - ball.squash * 0.2)) * 10) + "e-3"})`} stroke={INK}>
          <path d={ellipse(0, 0, 100)} fill="#FFFFFF" strokeWidth="11" />
          <g transform={`rotate(${n1(ball.turn)})`}><path d="M0 0L-26 -96A100 100 0 0 1 60 -80ZM0 0L96 26A100 100 0 0 1 44 90ZM0 0L-44 90A100 100 0 0 1 -98 18Z" fill="#DD1F26" strokeWidth="6" /><path d={ellipse(0, 0, 20)} fill="#FFC53D" strokeWidth="6" /></g>
          <path d="M66 -72A98 98 0 0 1 -60 78A112 112 0 0 0 66 -72Z" fill={INK} opacity="0.2" stroke="none" /><path d="M-64 -34A72 72 0 0 1 -30 -66" fill="none" stroke="#FFFFFF" strokeWidth="13" />
        </g>
        {/* the stopwatch on its drum */}
        {shadow(drum.x + 22, drum.y + 4, drum.half * 1.1, drum.half * 0.2)}
        <g transform={`translate(${n1(drum.x)} ${n1(drum.y)})`}><CircusDrum id={id} half={drum.half} high={drum.high} /></g>
        <g transform={`translate(${n1(watch.x)} ${n1(watch.y)}) scale(${watch.k.toFixed(3)})`}>
          <StopWatch id={id} world={world} t={t} mode={mode} />
          {/* rings of standing time go out from it at each press */}
          {[STOP.first - 9, STOP.back - 1, STOP.last - 9].map((at) => { const q = ramp(t, at, at + 22); return q > 0 && q < 1 && <path key={at} d={ellipse(0, 0, 112 + 46 * EASE.out(q))} fill="none" stroke={at === STOP.back - 1 ? "#DD1F26" : "#1F6FEB"} strokeWidth={n1(9 * (1 - q))} />; })}
        </g>
        {/* the cannon: far wheel, smoke, barrel, cheek, near wheel */}
        {shadow(pivot.x + 40 + roll, ground + 4, 200 * k, 26 * k)}
        <g transform={`translate(${n1(pivot.x + roll)} ${n1(pivot.y)}) scale(${k})`}>
          <g transform="translate(62 14) scale(.93)"><CannonWheel turn={(roll / k) * 0.55} /></g>
          <path d="M-70 62L-46 2Q0 -34 46 2L190 96V126H-20Q-74 124 -70 62Z" fill={`url(#${id}blue)`} stroke={INK} strokeWidth="6" /><path d="M-56 62L-36 10Q0 -18 38 12L150 86" fill="none" stroke="#FFC53D" strokeWidth="5" />
        </g>
        <g transform={`translate(${n1(pivot.x + roll * 0.6)} ${n1(pivot.y + kick * 17 * k)}) rotate(${n1(aim - kick * 2.5)})`}>
          {flash > 0 && <path d={`${starPath(0, -300 * k, 150 * k * flash, 0.3, 0.42)}`} fill="#FFC53D" stroke="#E0701A" strokeWidth="6" />}
          {flash > 0 && <path d={starPath(0, -292 * k, 92 * k * flash, 0.8, 0.45)} fill="#FFF3C4" />}
          {smoke.length > 0 && <><path d={balls(smoke)} fill="#DCE3F0" stroke="#6E7F9F" strokeWidth="7" /><path d={balls(smoke)} fill="#C5D0E3" /><path d={balls(smoke, -5, -0.14, -0.16)} fill="#EEF2F9" /></>}
          <g transform={`scale(${k})`}><CannonBarrel id={id} swell={swell} fuse={fuseAt(world)} world={world} isFar={false} /></g>
        </g>
        <g transform={`translate(${n1(pivot.x + roll)} ${n1(pivot.y)}) scale(${k})`}>
          <path d="M-52 84Q-10 20 60 58L196 108Q208 128 190 130H-30Q-60 122 -52 84Z" fill="#1F6FEB" stroke={INK} strokeWidth="6" /><path d="M-36 86Q-6 42 56 72L172 112" fill="none" stroke="#FFC53D" strokeWidth="5" /><path d="M176 104l30 -8q14 4 10 16l-26 14Z" fill="#FFC53D" stroke={INK} strokeWidth="5" />
          <g transform="translate(0 22)"><CannonWheel turn={(roll / k) * 0.55} /></g>
        </g>
        {/* the blow whirls up sawdust behind the wheels */}
        {dust > 0.02 && <><path d={range(9).map((i) => ellipse(pivot.x + (i % 2 ? 1 : -0.6) * (70 + 90 * dust * (0.4 + pick(i, "cdx"))) * k, ground - 8 - 46 * dust * pick(i, "cdy"), 26 * k * dust * (0.5 + pick(i, "cdr")))).join("")} fill="#F7E2BC" stroke="#B97A3E" strokeWidth="3.500" /></>}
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
  return <OnObject size={size} opacity={seen}><g transform={`scale(${(1 / unit).toFixed(5)}) translate(${n1(object.size / 2 - W / 2)} ${n1(-object.y)})`}><Scraps list={near} /></g></OnObject>;
};

/** Effects of pack 11: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack11 = {
  scene: { corkPop: CorkTable, medalDrop: MedalMint, confettiCannon: CannonRing },
  object: { corkPop: [CorkCheers, 6], medalDrop: [MedalOnObject, 6], confettiCannon: [CannonCloud, 6] },
} satisfies Pack;
