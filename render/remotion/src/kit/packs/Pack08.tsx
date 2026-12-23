import React, { useId } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import { COLORS } from "../theme";
import type { Pack } from "./pack";
import { BIG, dewAt, type Dot, DROP, flowerAt, type Pad, padOf, type Petal, ringsOf, SMALL, springTo } from "./pack08Lily";
import { beetleAt, canAt, CANE, cordAt, FLOWERS, type Layout, type Leaf, leavesAt, passedAt, POUR, shootsOf, stemAt } from "./pack08Vine";
import { bendAt, type Blade, GUST, rodOf, rowOf, tornAt, windAt } from "./pack08Wind";

/**
 * Plants. The laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const n1 = (v: number) => v.toFixed(1);
const open = (o: readonly Dot[]) => `M${o.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`;
const closed = (o: readonly Dot[]) => `${open(o)}Z`;

/* ------------------------------------------------------------------ FlowerBloom */
type Skin = { inner: [string, string, string]; outer: [string, string]; dark: string; vein: string };
const PINK: Skin = { inner: ["#FFF3DF", "#FFC9D8", "#F2709C"], outer: ["#F6B3C7", "#DE4F80"], dark: "#A3164A", vein: "#D13C70" };
const GREEN: Skin = { inner: ["#E7F5CF", "#9FD48A", "#5FB56A"], outer: ["#4FA763", "#2C8A52"], dark: "#0E4F33", vein: "#2C8A52" };
const GOLD: Skin = { inner: ["#F79A1E", "#FFC53D", "#FFE07A"], outer: ["#F79A1E", "#FFC53D"], dark: "#9A4A00", vein: "#D9780F" };

const Petals: React.FC<{ id: string; petals: Petal[]; long: number; skin: Skin; line: number; hasVeins?: boolean }> = ({ id, petals, long, skin, line, hasVeins = false }) => {
  const skins = { petal: skin, sepal: GREEN, stamen: GOLD };
  return (
    <g>
      <defs>
        {petals.length > 0 && Object.entries(skins).map(([kind, { inner, outer }]) => (
          <React.Fragment key={kind}>
            <radialGradient id={`${id}${kind}i`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={long * (kind === "stamen" ? 0.4 : 1)}><stop offset="0.12" stopColor={inner[0]} /><stop offset="0.5" stopColor={inner[1]} /><stop offset="0.95" stopColor={inner[2]} /></radialGradient>
            <radialGradient id={`${id}${kind}o`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={long * 0.8}><stop offset="0.1" stopColor={outer[0]} /><stop offset="1" stopColor={outer[1]} /></radialGradient>
          </React.Fragment>
        ))}
      </defs>
      {petals.map(({ key, kind, parts, veins, lit }) => {
        const inner = parts.filter(({ isInner }) => isInner).map(({ d }) => closed(d)).join("");
        const outer = parts.filter(({ isInner }) => !isInner).map(({ d }) => closed(d)).join("");
        return (
          <g key={key}>
            <path d={inner + outer} fill={INK} stroke={INK} strokeWidth={line * 2} />
            {[inner, outer].map((d, i) => d && <path key={i} d={d} fill={`url(#${id}${kind}${i ? "o" : "i"})`} stroke={`url(#${id}${kind}${i ? "o" : "i"})`} strokeWidth="0.4" />)}
            <path d={parts.filter(({ isDark }) => isDark).map(({ d }) => closed(d)).join("")} fill={skins[kind].dark} opacity="0.16" />
            {hasVeins && kind !== "stamen" && <path d={veins.map(open).join("")} fill="none" stroke={skins[kind].vein} strokeWidth={line * 0.42} opacity="0.5" />}
            {kind !== "stamen" && <path d={open(lit)} fill="none" stroke="#fff" strokeWidth={line * 0.6} opacity="0.75" />}
          </g>
        );
      })}
    </g>
  );
};

const WHITE: Skin = { inner: ["#FFF6D8", "#FFFFFF", "#F3F0FF"], outer: ["#F1F6E4", "#D9DDF2"], dark: "#5A5F9A", vein: "#A9AED0" };
const APRICOT: Skin = { inner: ["#FFF6CF", "#FFE08A", "#FFB648"], outer: ["#FFD98A", "#F39A3A"], dark: "#A85400", vein: "#DE8A22" };
const WATER = { deep: "#1B7C86", dark: "#2F9BA0", mid: "#63BDBB", light: "#A9DFDA" };
const LEAF = { deep: "#1C6B45", dark: "#2C9158", mid: "#46B36E", light: "#A6E3AE" };
const ring = (x: number, y: number, r: number, flat: number) => `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r * flat)} 0 1 0 ${n1(r * 2)} 0a${n1(r)} ${n1(r * flat)} 0 1 0 ${n1(-r * 2)} 0Z`;
const dropPath = (x: number, y: number, r: number, long: number) => `M${n1(x)} ${n1(y - r * long)}C${n1(x + r * 0.35)} ${n1(y - r * 0.9)} ${n1(x + r)} ${n1(y - r * 0.4)} ${n1(x + r)} ${n1(y + r * 0.1)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(x - r)} ${n1(y + r * 0.1)}C${n1(x - r)} ${n1(y - r * 0.4)} ${n1(x - r * 0.35)} ${n1(y - r * 0.9)} ${n1(x)} ${n1(y - r * long)}Z`;

const LilyPad: React.FC<{ pad: Pad; t: number; flat: number; line: number }> = ({ pad, t, flat, line }) => {
  const grown = springTo(t - pad.at, 0.13);
  if (grown <= 0.02) return null;
  const { rim, veins, light } = padOf(pad, flat);
  const bob = Math.sin(t / 21 + pad.x) * 1.1;
  const beads = range(3).map((i) => { const a = pad.turn + 1 + i * 1.7; const k = 0.35 + 0.18 * i; return [Math.cos(a) * pad.r * k, Math.sin(a) * pad.r * k * flat, 1.5 + (i % 2) * 0.9]; });
  return (
    <g transform={`translate(${n1(pad.x)} ${n1(pad.y + bob)}) rotate(${n1(Math.sin(t / 27 + pad.x) * 0.9)}) scale(${grown.toFixed(3)})`}>
      <path d={ring(1, 5.5, pad.r * 1.08, flat)} fill={WATER.deep} opacity="0.35" />
      <path d={closed(rim)} transform="translate(0 2.8)" fill="#B9535A" stroke={INK} strokeWidth={line * 1.4} />
      <path d={closed(rim)} fill={LEAF.mid} stroke={INK} strokeWidth={line * 0.6} />
      <path d={closed(rim.map(([x, y]): Dot => [x * 0.8 + pad.r * 0.09, y * 0.76 + pad.r * 0.06 * flat]))} fill={LEAF.dark} opacity="0.32" />
      <path d={veins.map(open).join("")} fill="none" stroke={LEAF.light} strokeWidth={line * 0.5} opacity="0.85" />
      <path d={light.map((run) => open(run.map(([x, y]): Dot => [x * 0.93, y * 0.9 + 0.4]))).join("")} fill="none" stroke="#D8F5D2" strokeWidth={line * 0.8} />
      <path d={beads.map(([x, y, r]) => ring(x, y, r, 0.82)).join("")} fill="#D9F3FF" stroke={INK} strokeWidth={line * 0.42} />
      <path d={beads.map(([x, y, r]) => ring(x - r * 0.3, y - r * 0.3, r * 0.34, 0.8)).join("")} fill="#fff" />
    </g>
  );
};
/** A small flower on the pond: the bud breaks the surface on its stalk, waits, and opens. */
const SmallLily: React.FC<{ id: string; x: number; y: number; k: number; at: number; skin: Skin; t: number; line: number }> = ({ id, x, y, k, at, skin, t, line }) => {
  const up = springTo(t - at, 0.12, 0.55);
  if (up <= 0.02) return null;
  const petals = flowerAt(SMALL, t - at - 24, Math.sin(t / 22 + x));
  return (
    <g transform={`translate(${n1(x)} ${n1(y + Math.sin(t / 21 + x) * 1.2)}) scale(${(k * (0.45 + 0.55 * up)).toFixed(3)})`}>
      <path d={ring(0, 5, 62, 0.3)} fill={WATER.deep} opacity="0.4" />
      {/* the flower in the water: broken into bands by the small waves */}
      <path d={range(6).map((i) => { const w = (40 - i * 5.5) * (0.5 + 0.5 * up); const off = Math.sin(t / 9 + i * 1.9 + x) * 3; return `M${n1(off - w)} ${n1(22 + i * 6)}Q${n1(off)} ${n1(24.4 + i * 6)} ${n1(off + w)} ${n1(22 + i * 6)}`; }).join("")} fill="none" stroke={skin.outer[0]} strokeWidth="3.6" opacity="0.6" />
      <path d={ringsOf(t - at).map(({ r }) => ring(0, 5, r * 1.6, 0.3)).join("")} fill="none" stroke="#fff" strokeWidth="2" opacity={(0.9 * (1 - ramp(t - at, 20, 60))).toFixed(2)} />
      <Petals id={id} petals={petals} long={84} skin={skin} line={line / k} />
    </g>
  );
};
/** Bulrushes at the rim of the pond. They grow in and sway, the thin ones more. */
const Rushes: React.FC<{ x: number; y: number; way: number; high: number; words: { half: number; bottom: number }; t: number; line: number }> = ({ x, y, way, high, words, t, line }) => {
  const stems = range(9).map((i) => {
    const foot = x + way * i * 4.6;
    // below the words they stay lower than the words
    const most = Math.abs(foot) > words.half + 5 ? high : Math.min(high, y - words.bottom - 14);
    const h = most * mix(0.5, 1, pick(i, "rush-high")) * springTo(t - 6 - i * 4, 0.1, 0.8);
    const lean = way * mix(-0.02, 0.14, pick(i, "rush-lean")) * h + Math.sin(t / 23 + i * 0.5) * h * 0.022;
    return { i, h, foot, lean, isHead: i % 3 === 1 && most === high };
  });
  return (
    <g>
      {stems.map(({ i, h, foot, lean, isHead }) => h < 4 ? null : isHead ? (
        <g key={i}>
          <path d={`M${n1(foot)} ${n1(y)}Q${n1(foot)} ${n1(y - h * 0.5)} ${n1(foot + lean)} ${n1(y - h)}`} fill="none" stroke={INK} strokeWidth={2.2 + line * 2} />
          <path d={`M${n1(foot)} ${n1(y)}Q${n1(foot)} ${n1(y - h * 0.5)} ${n1(foot + lean)} ${n1(y - h)}`} fill="none" stroke={LEAF.mid} strokeWidth="2.2" />
          <g transform={`translate(${n1(foot + lean)} ${n1(y - h)}) rotate(${n1((Math.atan2(lean * 1.0, h * 0.5) * 180) / Math.PI)})`}>
            <path d="M0 -10V2" stroke={INK} strokeWidth="2.4" /><rect x="-4.2" y="-2" width="8.4" height="27" rx="4.2" fill="#8A4B22" stroke={INK} strokeWidth={line} />
            <path d="M-1.6 2V20" stroke="#C98650" strokeWidth="1.8" /><path d="M2.2 4V19" stroke="#5C2E12" strokeWidth="1.4" strokeDasharray="1.2 2.4" />
          </g>
        </g>
      ) : (
        <g key={i}>
          <path d={`M${n1(foot - 3.4)} ${n1(y)}C${n1(foot - 3)} ${n1(y - h * 0.5)} ${n1(foot + lean * 0.4 - 2)} ${n1(y - h * 0.8)} ${n1(foot + lean * 1.5)} ${n1(y - h)}C${n1(foot + lean * 0.7 + 2)} ${n1(y - h * 0.7)} ${n1(foot + 3)} ${n1(y - h * 0.4)} ${n1(foot + 3.4)} ${n1(y)}Z`} fill={i % 2 ? LEAF.dark : LEAF.mid} stroke={INK} strokeWidth={line} />
          <path d={`M${n1(foot - 0.6)} ${n1(y)}C${n1(foot - 0.4)} ${n1(y - h * 0.5)} ${n1(foot + lean * 0.5)} ${n1(y - h * 0.74)} ${n1(foot + lean)} ${n1(y - h * 0.88)}`} fill="none" stroke={LEAF.light} strokeWidth={line * 0.6} opacity="0.8" />
        </g>
      ))}
    </g>
  );
};

/** What grows on the pond; `x` in half pages, `y` in depths of the pond, sizes in units of the board. */
const POND = {
  short: {
    pads: [[-0.62, 0.2, 25, 2.2, 8], [0.16, 0.12, 20, 0.4, 14], [0.78, 0.26, 28, 3.6, 11], [-0.08, 0.4, 33, 5.2, 18], [-0.86, 0.55, 36, 0.9, 16], [0.42, 0.56, 36, 2.6, 24], [-0.3, 0.8, 44, 4.1, 22], [0.84, 0.86, 46, 5.6, 28]],
    flowers: [[0.46, 0.22, 0.62, 96, WHITE], [-0.5, 0.5, 0.88, 62, PINK], [0.44, 0.8, 1.02, 124, APRICOT]],
  },
  long: {
    pads: [[-0.95, 0.3, 26, 2.2, 8], [-0.66, 0.24, 22, 0.4, 14], [-0.42, 0.62, 30, 3.6, 11], [-0.14, 0.4, 24, 5.2, 18], [0.12, 0.7, 32, 0.9, 16], [0.4, 0.42, 26, 2.6, 24], [0.64, 0.7, 32, 4.1, 22], [0.95, 0.4, 28, 5.6, 28]],
    flowers: [[-0.8, 0.52, 0.98, 62, PINK], [0.8, 0.5, 0.9, 92, WHITE], [0.24, 0.66, 0.36, 124, APRICOT]],
  },
} as const;
/** The page under the words turns into a pond: leaves unfold on it, buds come up and open, dew from the big flower rings it. */
const LilyPond: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const isShort = H > W;
  const k = (isShort ? 3 : 2.3) * u;
  const plan = POND[isShort ? "short" : "long"];
  const words = zone?.text ?? { half: 480 * u, top: H * 0.52, bottom: H * 0.7 };
  const [half, foot] = [W / 2 / k, H / k];
  const top = (words.bottom + (isShort ? 84 : 26) * u) / k;
  const deep = foot - top;
  const flat = isShort ? 0.36 : 0.3;
  const line = 1.9;
  const rise = springTo(t, 0.09, 0.9);
  // the drops leave the petals of the flower at the object and fall past the words
  const board = zone?.object ?? { x: W / 2 - 300, y: H * 0.19, size: 600 };
  const from = (board.y + board.size * 0.8) / k;
  const side = isShort ? half - 9 : words.half / k + 14;
  const pool = top + deep * 0.34;
  const falls = Math.sqrt((2 * (pool - from)) / DROP.gravity);
  const dew = dewAt(t, falls);
  const items = [
    ...plan.pads.map(([x, y, r, turn, at]) => ({ y, node: <LilyPad key={`p${x}`} pad={{ x: x * half, y: top + y * deep, r, turn, at }} t={t} flat={flat} line={line} /> })),
    ...plan.flowers.map(([x, y, size, at, skin], i) => ({ y, node: <SmallLily key={`f${x}`} id={`${id}s${i}`} x={x * half} y={top + y * deep} k={size} at={at} skin={skin} t={t} line={line} /> })),
  ].sort((a, b) => a.y - b.y);
  const wave = (y: number, i: number) => `M${range(25).map((q) => `${n1((q / 12 - 1) * half)} ${n1(y + Math.sin(q * 0.9 + i * 2 + t / 17) * 1.5 + Math.sin(q * 0.37 - t / 29 + i) * 1.8)}`).join("L")}`;
  const glints = range(26).map((i) => { const y = 0.05 + 0.92 * pick(i, "pond-y"); const wide = mix(5, 17, y) * (0.55 + 0.45 * Math.sin(t / 15 + i * 2.1)); const x = (pick(i, "pond-x") * 2 - 1) * half + Math.sin(t / 40 + i) * 4; return `M${n1(x - wide)} ${n1(top + y * deep)}h${n1(wide * 2)}`; }).join("");
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WATER.light} /><stop offset="0.45" stopColor={WATER.mid} /><stop offset="1" stopColor={WATER.dark} /></linearGradient></defs>
      <g transform={`translate(${W / 2} ${n1((1 - rise) * deep * k)}) scale(${k.toFixed(3)})`}>
        {[-1, 1].map((way) => <Rushes key={way} x={way * (half - 36)} y={top + 9} way={way} words={{ half: words.half / k, bottom: words.bottom / k }} high={isShort ? (way < 0 ? 78 : 92) : 150} t={t} line={line} />)}
        <path d={`${wave(top, 0)}L${n1(half)} ${n1(foot + 40)}L${n1(-half)} ${n1(foot + 40)}Z`} fill={`url(#${id}w)`} />
        <path d={wave(top, 0)} fill="none" stroke={INK} strokeWidth="2.4" /><path d={wave(top + 3.4, 0)} fill="none" stroke="#fff" strokeWidth="2.2" opacity="0.85" />
        <path d={range(isShort ? 6 : 3).map((i) => wave(top + deep * ((i + 1) / (isShort ? 7 : 4)) ** 1.25, i + 1)).join("")} fill="none" stroke={WATER.deep} strokeWidth="1.8" opacity="0.28" />
        <path d={glints} fill="none" stroke="#fff" strokeWidth="1.9" opacity="0.7" />
        {dew.filter(({ landed }) => landed > 0).map(({ i, side: way, landed }) => ringsOf(landed).map(({ r, strength }, q) => <path key={`${i}-${q}`} d={ring(way * side, pool, r * 1.3, flat)} fill="none" stroke="#fff" strokeWidth="2.4" opacity={strength.toFixed(2)} />))}
        {items.map(({ node }) => node)}
        {dew.filter(({ landed }) => landed <= 0).map(({ i, side: way, age, down }) => (
          <g key={i}><path d={dropPath(way * side, from + down, 4.4, 1.3 + Math.min(1, age * 0.05))} fill="#BDE9F7" stroke={INK} strokeWidth={line} /><path d={ring(way * side - 1.4, from + down - 0.8, 1.2, 1.3)} fill="#fff" /></g>
        ))}
      </g>
    </Full>
  );
};

const MOTES = 16;
/** The hero object stands in the heart of a water lily: the bud opens round it, petal after petal; below, a pond wakes up. */
export const FlowerBloom: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const grown = springTo(t + 9, 0.24, 0.75);
  const petals = flowerAt(BIG, t - 22, Math.sin(t / 24));
  const back = petals.filter(({ near }) => near <= 0.05);
  const front = petals.filter(({ near }) => near > 0.05);
  const wet = springTo(t, 0.1, 0.9);
  // beads of dew: they lie on the petals and roll down the middle when the petal tips
  const beads = petals.filter(({ kind, near }, i) => kind === "petal" && near > -0.7 && i % 3 === 0).map(({ veins }, i) => { const way = veins[2]; const at = Math.min(way.length - 1.01, Math.max(1, 8 - 5 * ramp(t, 40 + i * 9, 110 + i * 12))); const q = Math.floor(at); return [mix(way[q][0], way[q + 1][0], at - q), mix(way[q][1], way[q + 1][1], at - q), 2.6 + (i % 3) * 0.7]; });
  // pollen: warm air carries it up from the heart, slower and slower, swinging
  const motes = range(MOTES).map((i) => { const life = 96; const age = t - 74 - i * 6; if (age < 0) return null; const a = (age % life) / life; const seed = i + Math.floor(age / life) * MOTES; return { x: (pick(seed, "mote-x") * 2 - 1) * (60 + 70 * a) + Math.sin(age / 11 + i) * 5, y: -10 - 175 * (1 - (1 - a) ** 1.7), r: (1.6 + 1.7 * pick(seed, "mote-r")) * Math.sin(Math.PI * a) ** 0.5 }; }).filter((m) => m !== null);
  const flower = `translate(100 178) scale(${grown.toFixed(3)})`;
  const upperPads: Pad[] = [{ x: -118, y: 6, r: 44, turn: 2.6, at: 4 }, { x: 122, y: 8, r: 46, turn: 0.5, at: 8 }, { x: -46, y: 17, r: 34, turn: 1.4, at: 12 }, { x: 52, y: 18, r: 32, turn: 3.4, at: 15 }];
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFE9A3" stopOpacity="0.95" /><stop offset="0.6" stopColor="#FFD36B" stopOpacity="0.5" /><stop offset="1" stopColor="#FFC53D" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}p`}><stop offset="0" stopColor={WATER.dark} /><stop offset="0.7" stopColor={WATER.mid} /><stop offset="1" stopColor={WATER.light} /></radialGradient>
        </defs>
        <g transform="translate(100 178)">
          <path d={ring(0, 12, 172 * wet, 0.13)} fill={`url(#${id}p)`} stroke={INK} strokeWidth="2.4" />
          <path d={range(3).map((i) => { const a = ((t + i * 32) % 96) / 96; return ring(0, 12, 90 + 76 * a, 0.13); }).join("")} fill="none" stroke="#fff" strokeWidth="1.8" opacity="0.55" />
          {upperPads.map((pad) => <LilyPad key={pad.x} pad={pad} t={t} flat={0.24} line={1.9} />)}
        </g>
        <g transform={flower}>
          <Petals id={`${id}b`} petals={back} long={240} skin={PINK} line={2.6} hasVeins />
          <ellipse cy="-52" rx="128" ry="92" fill={`url(#${id}g)`} opacity={ramp(t, 40, 90).toFixed(2)} />
        </g>
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <g transform={flower}>
          <Petals id={`${id}f`} petals={front} long={240} skin={PINK} line={2.6} hasVeins />
          <path d={beads.map(([x, y, r]) => ring(x, y, r, 0.9)).join("")} fill="#DDF4FF" stroke={INK} strokeWidth="1.2" />
          <path d={beads.map(([x, y, r]) => ring(x - r * 0.3, y - r * 0.32, r * 0.34, 0.9)).join("")} fill="#fff" />
          <path d={motes.map(({ x, y, r }) => ring(x, y, r, 1)).join("")} fill="#FFC53D" stroke="#A85400" strokeWidth="0.9" />
        </g>
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ VineGrow */
/**
 * Where the page and the words end, in units of the object's board. A scene centres object and words in a box of the page; on a
 * Short a smaller object means a longer text (two lines at 600 px, four at 360 px).
 */
const roomOf = (size: number, W: number, H: number) => {
  const isShort = H > W;
  const unit = (size * (isShort ? 1 : 1.48)) / 200;
  const tall = size * 1.04 + 36 + mix(572, 286, ramp(size, 360, 600));
  const top = isShort ? 830 - tall / 2 : 195;
  const wordsEnd = isShort ? Math.min(1368, 890 + tall / 2) : 915;
  return { isShort, unit, half: W / 2 / unit, foot: (H - top) / unit, wordsEnd: (wordsEnd - top) / unit };
};
const VINE = { deep: "#155F3C", dark: "#238452", mid: "#3FAE68", light: "#9FE0A4" };
const FLOWER = [{ rim: "#2D5FE3", mid: "#6C9BFF", dark: "#1B3A9E" }, { rim: "#C22F9B", mid: "#F07BCB", dark: "#7C1465" }];
const CLAY = { dark: "#A8452A", mid: "#D2693F", light: "#F0A077" };
const WOOD = { top: "#E9BE86", front: "#C98E54", dark: "#8A5527", light: "#F7DDB4" };

/** Turns, scales and moves the points of a drawing, so that many leaves can share one path. Local x runs along the leaf. */
const placed = (x: number, y: number, angle: number, long: number, wide: number) => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return (points: readonly Dot[]) => points.map(([a, b]) => `${n1(x + a * long * c - b * wide * s)} ${n1(y + a * long * s + b * wide * c)}`);
};
/** Half a heart-shaped leaf from the notch at its stalk round the lobe to the point: three curves. */
const HALF_LEAF: Dot[] = [[0, 0], [-3, 2], [-6, 5], [-5, 9], [-4, 13.5], [2, 15.5], [8, 13], [16, 10], [20, 4], [28, 0]];
const LEAF_VEINS: Dot[][] = [[[1, 0], [24, 0]], [[4, 0], [-1, 9]], [[4, 0], [8, 9.4]], [[11, 0], [16.4, 6]], [[4, 0], [-1, -9]], [[4, 0], [8, -9.4]], [[11, 0], [16.4, -6]]];
const leafPaths = (leaves: Leaf[], k: number) => {
  const paths = { stalk: "", sunny: "", shady: "", veins: "" };
  for (const { x, y, angle, size, open: unfolded, side } of leaves) {
    if (size < 0.03) continue;
    const s = size * k;
    const [stalkX, stalkY] = [x + Math.cos(angle - side * 0.5) * 8 * s, y + Math.sin(angle - side * 0.5) * 8 * s];
    paths.stalk += `M${n1(x)} ${n1(y)}Q${n1((x + stalkX) / 2 - Math.sin(angle) * side * 1.5)} ${n1((y + stalkY) / 2 + Math.cos(angle) * side * 1.5)} ${n1(stalkX)} ${n1(stalkY)}`;
    const at = placed(stalkX, stalkY, angle, s, s * mix(0.3, 1, unfolded));
    const half = (flip: 1 | -1) => { const q = at(HALF_LEAF.map(([a, b]): Dot => [a, b * flip])); return `M${q[0]}C${q[1]} ${q[2]} ${q[3]}C${q[4]} ${q[5]} ${q[6]}C${q[7]} ${q[8]} ${q[9]}Z`; };
    const isLit = Math.cos(angle) > 0 ? -1 : 1; // the half that looks up
    paths.sunny += half(isLit);
    paths.shady += half(isLit === 1 ? -1 : 1);
    paths.veins += LEAF_VEINS.map((v) => `M${at(v).join("L")}`).join("");
  }
  return paths;
};
/** Leaves in a few shared paths; neighbours never share one, so that each keeps its outline. */
const Leaves: React.FC<{ leaves: Leaf[]; k: number; line: number }> = ({ leaves, k, line }) => (
  <>
    {range(4).map((g) => {
      const { stalk, sunny, shady, veins } = leafPaths(leaves.filter(({ i }) => i % 4 === g), k);
      return sunny && (
        <g key={g}>
          <path d={stalk} fill="none" stroke={INK} strokeWidth={2 + line} /><path d={stalk} fill="none" stroke={VINE.mid} strokeWidth="1.7" />
          <path d={sunny + shady} fill={VINE.dark} stroke={INK} strokeWidth={line * 2} />
          <path d={shady} fill={VINE.dark} /><path d={sunny} fill={VINE.mid} />
          <path d={veins} fill="none" stroke={VINE.light} strokeWidth={line * 0.5} opacity="0.9" />
        </g>
      );
    })}
  </>
);
type StemDot = ReturnType<typeof stemAt>[number];
/** The parts of a shoot in front of or behind the object as one band that gets thinner towards the tip. */
const Stem: React.FC<{ stem: StemDot[]; isFront: boolean; k: number; line: number }> = ({ stem, isFront, k, line }) => {
  const runs: StemDot[][] = [];
  stem.forEach((q, i) => {
    if (q.isFront !== isFront) return;
    if (i === 0 || stem[i - 1].isFront !== isFront) runs.push(i ? [stem[i - 1]] : []);
    runs[runs.length - 1].push(q);
  });
  const band = (more: number, from: number, to: number) => runs.filter((run) => run.length > 1).map((run) => {
    const side = (u: number) => run.map(({ x, y, angle, half }): Dot => [x - Math.sin(angle) * (half * k + more) * u, y + Math.cos(angle) * (half * k + more) * u]);
    return closed([...side(from), ...side(to).reverse()]);
  }).join("");
  return (
    <>
      <path d={band(line, -1, 1)} fill={INK} stroke={INK} strokeWidth="0.3" strokeLinejoin="round" />
      <path d={band(0, -1, 1)} fill={VINE.mid} stroke={VINE.mid} strokeWidth="0.3" />
      <path d={band(0, 0.25, 1)} fill={VINE.deep} opacity="0.45" />
      <path d={band(0, -0.65, -0.25)} fill={VINE.light} />
    </>
  );
};
/** A trumpet flower on its stalk, `opened` 0 to 1: first rolled up like an umbrella, then it untwists and spreads. */
const Trumpet: React.FC<{ x: number; y: number; angle: number; size: number; age: number; t: number; color: (typeof FLOWER)[number]; line: number }> = ({ x, y, angle, size, age, t, color, line }) => {
  const grown = springTo(age, 0.12, 0.8);
  if (grown <= 0.03) return null;
  const opened = springTo(age - 26, 0.1, 0.66);
  const nod = Math.sin(t / 19 + x) * 2.4;
  const wide = 17 * opened;
  const twist = (1 - opened) * 1.9;
  const disc = (k: number, u = 0) => closed(range(40).map((i): Dot => { const a = (i / 40) * Math.PI * 2; const r = wide * k * (1 + 0.045 * Math.cos(5 * a) + 0.012 * Math.cos(10 * a)); return [26 + Math.sin(a + twist) * r * 0.8 + u, Math.cos(a + twist) * r]; }));
  const rays = range(5).map((i) => { const a = (i / 5) * Math.PI * 2; const at = (turn: number, k: number): Dot => [26 + Math.sin(a + turn + twist * k) * wide * k * 0.8, Math.cos(a + turn + twist * k) * wide * k]; return closed([at(0, 0.2), at(-0.16, 0.55), at(-0.07, 0.97), at(0.07, 0.97), at(0.16, 0.55)]); }).join("");
  const folds = range(5).map((i) => { const a = ((i + 0.5) / 5) * Math.PI * 2; return `M${n1(26 + Math.sin(a + twist) * wide * 0.34)} ${n1(Math.cos(a + twist) * wide * 0.42)}L${n1(26 + Math.sin(a + twist) * wide * 0.7)} ${n1(Math.cos(a + twist) * wide * 0.86)}`; }).join("");
  const throat = Math.max(2.2, wide * 0.42);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1((angle * 180) / Math.PI + nod)}) scale(${(size * (0.3 + 0.7 * grown)).toFixed(3)})`}>
      <path d="M0 0Q4 -2 8 0" fill="none" stroke={INK} strokeWidth="5" /><path d="M0 0Q4 -2 8 0" fill="none" stroke={VINE.mid} strokeWidth="2.4" />
      {opened < 0.45 && (
        <g transform={`scale(${(1 - 0.5 * opened).toFixed(2)} ${(1 + 0.4 * opened).toFixed(2)})`}>
          <path d="M9 0C12 -6 22 -6 36 0C22 6 12 6 9 0Z" fill={color.mid} stroke={INK} strokeWidth={line} />
          <path d="M13 4Q16 0 19 -4.4M19 4.6Q22 0 25 -3.4M25 3.4Q27.5 0 30 -1.8" fill="none" stroke={color.rim} strokeWidth="2.2" /><path d="M14 -3Q20 -4.6 27 -2.6" fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.8" />
        </g>
      )}
      {opened > 0.08 && (
        <>
          <path d={`M9 -2.6Q18 -3 26 ${n1(-wide * 0.8)}L26 ${n1(wide * 0.8)}Q18 3 9 2.6Z`} fill={color.mid} stroke={INK} strokeWidth={line} />
          <path d={`M9 0.4Q18 1 26 ${n1(wide * 0.8)}Q18 3 9 2.6Z`} fill={color.dark} opacity="0.35" />
        </>
      )}
      <path d="M6 -4.4L16 -4.6L11.4 -1.2L17.4 0L11.4 1.4L15.6 5L6 4.4Q4 0 6 -4.4Z" fill={VINE.dark} stroke={INK} strokeWidth={line * 0.8} />
      {opened > 0.08 && (
        <>
          <path d={disc(1, -2)} fill={color.dark} stroke={INK} strokeWidth={line} />
          <path d={disc(1)} fill={color.rim} stroke={INK} strokeWidth={line} />
          <path d={disc(0.74)} fill={color.mid} opacity="0.55" />
          <path d={rays} fill="#fff" opacity="0.62" /><path d={folds} fill="none" stroke={color.dark} strokeWidth="1" opacity="0.55" />
          <ellipse cx="26" rx={n1(throat * 0.8)} ry={n1(throat)} fill="#FFF7DC" /><ellipse cx="25" rx={n1(throat * 0.42)} ry={n1(throat * 0.55)} fill="#FFD05A" />
          <circle cx="24.6" r={n1(throat * 0.22)} fill="#fff" stroke="#B87A12" strokeWidth="0.7" />
        </>
      )}
    </g>
  );
};

/** A clay pot full of soil. It lands with a hop and some crumbs jump out. */
const Pot: React.FC<{ x: number; y: number; k: number; t: number; id: string }> = ({ x, y, k, t, id }) => {
  const crumbs = range(7).map((i) => { const age = t - POUR.from - i * 2.3; const up = mix(1.2, 2.3, pick(i, "crumb-up")); const fall = up * age - 0.1 * age * age; return age < 0 || fall < -14 ? "" : ring((pick(i, "crumb-x") * 2 - 1) * 24 + (pick(i, "crumb-v") - 0.5) * age * 1.3, -72 - fall, 1.5, 0.8); }).join("");
  const wet = ramp(t, POUR.from + 4, POUR.to + 6);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`}>
      <defs><linearGradient id={`${id}c`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={CLAY.mid} /><stop offset="0.24" stopColor={CLAY.light} /><stop offset="0.55" stopColor={CLAY.mid} /><stop offset="1" stopColor={CLAY.dark} /></linearGradient></defs>
      <ellipse cx="8" cy="3" rx="54" ry="8" fill={WOOD.dark} opacity="0.45" />
      <path d="M-40 -5H40L36 4Q0 9 -36 4Z" fill={`url(#${id}c)`} stroke={INK} strokeWidth="2.4" />
      <path d="M-39 -58H39L29 -3Q0 3 -29 -3Z" fill={`url(#${id}c)`} stroke={INK} strokeWidth="2.6" />
      <path d="M-38 -54H38L37 -47Q0 -42 -37 -47Z" fill={CLAY.dark} opacity="0.6" />
      <path d="M-44 -72V-57Q0 -48 44 -57V-72Z" fill={`url(#${id}c)`} stroke={INK} strokeWidth="2.6" />
      <ellipse cy="-72" rx="44" ry="8.6" fill={CLAY.light} stroke={INK} strokeWidth="2.6" />
      <ellipse cy="-71.2" rx="37" ry="6.2" fill="#6B4227" stroke={INK} strokeWidth="1.6" />
      <ellipse cy="-70.6" rx="34" ry="5" fill="#3F2413" opacity={(0.75 * wet).toFixed(2)} />
      <path d={range(14).map((i) => ring((pick(i, "soil-x") * 2 - 1) * 28, -71 + (pick(i, "soil-y") - 0.5) * 6, 1 + pick(i, "soil-r") * 1.2, 0.7)).join("")} fill="#9A6A42" />
      <path d={crumbs} fill="#6B4227" stroke={INK} strokeWidth="0.9" />
      <path d="M-34 -65Q-30 -62.6 -20 -61.6M-30 -40L-25 -14" fill="none" stroke="#FFE0CB" strokeWidth="2.6" opacity="0.85" />
      <path d="M12 -32l6 5l-2 6l5 6" fill="none" stroke={CLAY.dark} strokeWidth="1.5" /><path d="M-13 -22a13 9 0 0 0 20 8" fill="none" stroke="#fff" strokeWidth="2.4" opacity="0.28" />
    </g>
  );
};
/** A zinc watering can right of a pot: it is tipped over the soil, pours through its rose and is put down again. */
const Can: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const { up, tilt } = canAt(t);
  // five jets from the rose; every piece of water falls on its own
  const water = range(65).map((i) => { const age = Math.floor(i / 5) + (i % 5) * 0.19; const born = t - age; if (born < POUR.from || born > POUR.to) return ""; const jet = i % 5; const fall = 0.21 * age * age + age * 0.5; return fall > 33 - jet * 2 ? "" : `M${n1(-86 - jet * 2.6 - age * 1.25)} ${n1(-113 + jet * 3.4 + fall)}l-0.6 ${n1(1.4 + age * 0.3)}`; }).join("");
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`}>
      <ellipse cx="2" cy="1" rx={n1(34 - 8 * up)} ry="6" fill={WOOD.dark} opacity={(0.45 - 0.28 * up).toFixed(2)} />
      <path d={water} stroke={INK} strokeWidth="3.3" /><path d={water} stroke="#8CC8FF" strokeWidth="1.8" />
      <g transform={`translate(${n1(-30 * up)} ${n1(-92 * up)}) rotate(${n1(-32 * tilt)} 0 -24)`} stroke={INK} strokeWidth="2.4">
        <path d="M20 -36C48 -44 48 -6 22 -8" fill="none" strokeWidth="7" /><path d="M20 -36C48 -44 48 -6 22 -8" fill="none" stroke="#9FB0C6" strokeWidth="3" />
        <path d="M-20 -10L-56 -45L-52 -50L-20 -24Z" fill="#93A5BD" /><path d="M-62 -42L-49 -56L-46 -50L-56 -40Z" fill="#B9C7D8" />
        <path d="M-24 -40H24V-4Q0 3 -24 -4Z" fill="#A9B9CE" /><path d="M8 -39H24V-4Q16 -1 8 0Z" fill="#6E819C" stroke="none" opacity="0.6" />
        <path d="M-24 -40C-22 -52 6 -54 10 -41" fill="#8496B0" /><ellipse cy="-40" rx="24" ry="5" fill="#C9D5E3" />
        <path d="M-14 -43C-10 -66 18 -66 18 -42" fill="none" strokeWidth="6.4" /><path d="M-14 -43C-10 -66 18 -66 18 -42" fill="none" stroke="#C9D5E3" strokeWidth="2.6" />
        <path d="M-24 -28Q0 -23 24 -28M-24 -13Q0 -8 24 -13" fill="none" strokeWidth="1.5" /><path d="M-17 -34V-8" stroke="#fff" strokeWidth="3" opacity="0.8" />
      </g>
    </g>
  );
};
/** The table along the lower edge: a lit top and a front of planks with grain and nails. */
const Table: React.FC<{ half: number; top: number; foot: number; rise: number }> = ({ half, top, foot, rise }) => {
  const [left, right] = [100 - half - 4, 100 + half + 4];
  const face = top + 17;
  const grain = range(9).map((i) => { const y = mix(face + 8, foot, (i + 0.5) / 9); const x = left + pick(i, "wood-x") * half * 1.5; const long = mix(40, 150, pick(i, "wood-long")); return `M${n1(x)} ${n1(y)}q${n1(long * 0.3)} ${n1((pick(i, "wood-bend") - 0.5) * 6)} ${n1(long)} 0`; }).join("");
  return (
    <g transform={`translate(0 ${n1((1 - rise) * (foot - top + 20))})`}>
      <path d={`M${left} ${n1(top - 9)}H${right}V${n1(face)}H${left}Z`} fill={WOOD.top} /><path d={`M${left} ${n1(top - 9)}H${right}`} stroke={INK} strokeWidth="2.6" />
      <path d={range(7).map((i) => `M${n1(left + (i + pick(i, "top-x")) * half * 0.29)} ${n1(top - 5 + (i % 3) * 7)}h${n1(30 + 50 * pick(i, "top-long"))}`).join("")} stroke={WOOD.front} strokeWidth="1.8" /><path d={`M${left} ${n1(top - 6.4)}H${right}`} stroke={WOOD.light} strokeWidth="2.4" />
      <path d={`M${left} ${n1(face)}H${right}V${n1(foot + 24)}H${left}Z`} fill={WOOD.front} stroke={INK} strokeWidth="2.6" />
      <path d={grain} fill="none" stroke={WOOD.dark} strokeWidth="1.7" opacity="0.6" /><path d={`M${left} ${n1(face + 4)}H${right}`} stroke={WOOD.dark} strokeWidth="4" opacity="0.4" />
      <path d={range(4).map((i) => `M${n1(left + half * (0.36 + i * 0.44))} ${n1(face)}V${n1(foot + 24)}`).join("")} stroke={INK} strokeWidth="1.8" />
      <path d={range(4).map((i) => ring(left + half * (0.36 + i * 0.44) - 8, face + 11, 1.9, 1) + ring(left + half * (0.36 + i * 0.44) + 8, face + 11, 1.9, 1)).join("")} fill="#5B6475" stroke={INK} strokeWidth="1" />
    </g>
  );
};
const Ladybird: React.FC<{ q: StemDot; k: number; t: number; isWalking: boolean }> = ({ q, k, t, isWalking }) => {
  const step = isWalking ? Math.sin(t * 1.5) * 1.6 : 0;
  return (
    <g transform={`translate(${n1(q.x + Math.sin(q.angle) * 3 * k)} ${n1(q.y - Math.cos(q.angle) * 3 * k)}) rotate(${n1((q.angle * 180) / Math.PI)}) scale(${(1.05 * k).toFixed(2)})`} stroke={INK} strokeWidth="1.5">
      <path d={`M-4 -5L${n1(-6 + step)} -9M0 -6L${n1(-step)} -10M4 -5L${n1(6 + step)} -9M-4 5L${n1(-6 - step)} 9M0 6L${n1(step)} 10M4 5L${n1(6 - step)} 9M9 -2L13 -5M9 2L13 5`} fill="none" />
      <circle cx="7.4" r="4" fill={INK} /><ellipse rx="8" ry="6.8" fill="#E2312B" /><path d="M-8 0H7.6" />
      <path d={[[-3.6, -3.4], [1.6, -4.2], [-1, 3.6], [3.4, 3], [-5, 2.4], [4.6, -2.4]].map(([x, y]) => ring(x, y, 1.25, 1)).join("")} fill={INK} stroke="none" /><path d="M-4 -5Q0 -6.4 3 -5.2" fill="none" stroke="#fff" strokeWidth="1.1" opacity="0.8" /><path d="M8.4 -2.4h0.1M8.4 2.4h0.1" stroke="#fff" strokeWidth="1.8" />
    </g>
  );
};

/** A pot is watered; two shoots of a morning glory climb past the words, wind round the object and open their flowers. */
export const VineGrow: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, unit, half, foot, wordsEnd } = roomOf(size, W, H);
  const k = ((isShort ? 3 : 2.18) * u) / unit;
  const table = foot - (isShort ? 44 : 20) * k;
  const potSize = k * (isShort ? 1.12 : 0.76);
  const pots = isShort ? [100] : [100 - half + 47, 100 + half - 47];
  const layout: Layout = { isShort, half, k, pots, soil: table - 71 * potSize, wordsTop: isShort ? 216 : 0, wordsEnd, edge: half - 15 * k };
  const shoots = shootsOf(layout).map((shoot) => ({ shoot, stem: stemAt(shoot, t), leaves: leavesAt(shoot, t) }));
  const line = 1.5;
  const flowers = FLOWERS[isShort ? "short" : "long"].flatMap(([s, at, big, color, side], i) => {
    const { shoot, stem } = shoots[s];
    const q = stem[Math.round(at * (shoot.path.length - 1))];
    return q ? [{ i, q, angle: q.angle + side * 1.05, size: big * (q.y > wordsEnd ? k : 1.12), color: FLOWER[color], age: t - passedAt(at) - 12 }] : [];
  });
  const beetle = beetleAt(t);
  const walker = beetle && shoots[1].stem[Math.round(beetle.at)];
  const rise = springTo(t + 6, 0.2, 0.85);
  const layer = (isFront: boolean) => (
    <>
      {shoots.map(({ shoot, stem, leaves }) => (
        <g key={shoot.way}>
          <Stem stem={stem} isFront={isFront} k={mix(1, k, 0.5)} line={line} />
          <Leaves leaves={leaves.filter((leaf) => leaf.isFront === isFront)} k={mix(1, k, 0.5)} line={line} />
        </g>
      ))}
      {flowers.filter(({ q }) => q.isFront === isFront).map(({ i, q, ...flower }) => <Trumpet key={i} x={q.x} y={q.y} {...flower} t={t} line={line * 1.1} />)}
    </>
  );
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <Table half={half} top={table} foot={foot} rise={rise} />
        {!isShort && pots.map((pot, i) => {
          const way = i ? 1 : -1;
          const cord = open(range(16).map((q) => cordAt(pot, way, q / 15)));
          const cane = `M${n1(pot)} ${n1(table - 40)}L${n1(pot + way * CANE.lean)} ${CANE.top - 10}`;
          return <g key={pot} fill="none" opacity={ramp(t, 0, 10)}><path d={cord} stroke={INK} strokeWidth="3.4" /><path d={cord} stroke={WOOD.top} strokeWidth="1.6" strokeDasharray="3 1.4" /><path d={cane} stroke={INK} strokeWidth="6.4" /><path d={cane} stroke={WOOD.top} strokeWidth="3.4" /><path d={cane} stroke={WOOD.dark} strokeWidth="3.4" strokeDasharray="1.4 30" /></g>;
        })}
        <g transform={`translate(0 ${n1((1 - rise) * 150 * k)})`}>
          {pots.map((pot, i) => <Pot key={pot} id={`${id}${i}`} x={pot} y={table} k={potSize} t={t} />)}
          <Can x={pots[0] + 108 * potSize} y={table + 5} k={potSize} t={t} />
        </g>
        {layer(false)}
        {walker && beetle && <Ladybird q={walker} k={k} t={t} isWalking={beetle.isWalking} />}
      </OnObject>
      <OnObject size={size} opacity={seen}>{layer(true)}</OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ GrassWind */
/** Three greens for one row: body of the blade, its shaded neighbours, the pale side it turns up when it bends. */
const TURF = [["#8CCB74", "#6DB765", "#DDF0A2"], ["#5DB968", "#419F59", "#C6EA94"], ["#3AA35A", "#28834A", "#B0E08B"], ["#2A8A4C", "#1C6B3D", "#9BD580"]];
const EAR = { body: "#F2C24E", dark: "#C78A1E", light: "#FFE9A6" };

/** Blades as shared paths: `body` in two shades and `pale`, the lit side, as long as the blade is bent. */
const bladePaths = (blades: Blade[], k: number, at: (blade: Blade) => { y: number; angle: number; grown: number }) => {
  const paths = { bodies: ["", "", ""], pale: "" };
  blades.forEach((blade, i) => {
    const { y, angle, grown } = at(blade);
    if (grown <= 0.02) return;
    const { middle: [mx, my], tip: [tx, ty] } = rodOf(blade.high * grown * k, angle + blade.own * (1 - Math.min(0.8, angle)));
    const w = blade.wide * k * Math.min(1, grown * 2);
    const [cx, cy] = [2 * mx - tx / 2, 2 * my - ty / 2];
    const { x } = blade;
    paths.bodies[i % 3] += `M${n1(x - w)} ${n1(y)}Q${n1(x + cx - w * 0.9)} ${n1(y + cy - w * 0.3)} ${n1(x + tx)} ${n1(y + ty)}Q${n1(x + cx + w * 0.9)} ${n1(y + cy + w * 0.3)} ${n1(x + w)} ${n1(y)}Z`;
    // the tip is bent flat first, so the light starts there and runs down the blade
    const lit = Math.min(0.85, Math.max(0, (angle - 0.16) * 1.15));
    if (lit > 0.05) {
      const q = (s: number): Dot => [x + 2 * s * (1 - s) * cx + s * s * tx, y + 2 * s * (1 - s) * cy + s * s * ty];
      const from = 0.96 - lit;
      const [a, b, c] = [q(from), q((from + 0.96) / 2), q(0.96)];
      paths.pale += `M${n1(a[0])} ${n1(a[1])}Q${n1(2 * b[0] - (a[0] + c[0]) / 2)} ${n1(2 * b[1] - (a[1] + c[1]) / 2)} ${n1(c[0])} ${n1(c[1])}`;
    }
  });
  return paths;
};
const Blades: React.FC<{ blades: Blade[]; k: number; shade: number; line: number; broad: number; at: Parameters<typeof bladePaths>[2] }> = ({ blades, k, shade, line, broad, at }) => {
  const { bodies, pale } = bladePaths(blades, k, at);
  const [body, dark, light] = TURF[shade];
  return (
    <>
      {bodies.map((d, i) => d && <path key={i} d={d} fill={i === 1 ? dark : body} stroke={INK} strokeWidth={n1(line)} />)}
      {pale && <path d={pale} fill="none" stroke={light} strokeWidth={n1(k * broad * 0.4)} />}
    </>
  );
};
/** Heads of flowers; the end of the stem is at 0, 0, up is -y, about 50 wide. `push` = how hard the wind is on them. */
const Poppy: React.FC<{ push: number; t: number }> = ({ push, t }) => {
  const flap = 1 - 0.32 * push + 0.05 * Math.sin(t * 0.7) * push;
  return (
    <g stroke={INK} strokeWidth="2">
      <path d="M0 2C-22 -2 -29 -28 -12 -36C-4 -40 1 -34 5 -37C14 -41 28 -30 24 -15C21 -5 10 2 0 2Z" fill="#C9271F" />
      <path d="M-11 -32Q-9 -20 -4 -12M12 -33Q10 -22 5 -12M1 -33V-14" fill="none" stroke="#8E130F" strokeWidth="1.4" />
      <path d="M0 3C-13 8 -36 0 -34 -17C-32 -29 -17 -29 -9 -19C-4 -13 -2 -6 0 3Z" fill="#E43A2C" /><path d="M0 3C13 8 36 0 34 -16C32 -28 18 -30 9 -19C4 -13 2 -6 0 3Z" fill="#D42F24" />
      <path d="M-8 -12C-13 -15 -14 -8 -7 -4M8 -12C13 -15 14 -8 7 -4" fill="#23121C" stroke="none" />
      <ellipse cy="-13" rx="12" ry="8" fill="#23121C" stroke="none" /><path d={range(13).map((i) => { const a = (i / 13) * Math.PI * 2; return `M0 -13l${n1(Math.cos(a) * 13)} ${n1(Math.sin(a) * 9)}`; }).join("")} stroke="#7D5BA6" strokeWidth="1.5" strokeDasharray="0 9.5 2.4 9" />
      <ellipse cy="-13" rx="5.4" ry="4.6" fill="#9CCB6B" strokeWidth="1.5" /><path d="M-4 -13H4M0 -16.4V-9.6M-2.8 -15.4L2.8 -10.6M2.8 -15.4L-2.8 -10.6" strokeWidth="1" />
      <g transform={`scale(1 ${flap.toFixed(3)})`}>
        <path d="M0 5C-17 9 -29 1 -27 -8C-21 -15 -12 -8 -5 -10C1 -12 5 -7 12 -10C20 -14 28 -10 27 -6C27 3 14 10 0 5Z" fill="#F4533F" />
        <path d="M-17 -7Q-14 0 -6 3M15 -8Q13 0 5 3M-2 -7Q-2 -1 -1 3" fill="none" stroke="#B3241B" strokeWidth="1.4" /><path d="M-24 -7Q-18 -11 -11 -7.6" fill="none" stroke="#FFC2B0" strokeWidth="2" />
      </g>
    </g>
  );
};
/** One floret of a cornflower: a slim trumpet with three teeth, pointing up. */
const FLORET = [[-1.6, 0], [-3, -8], [-7.5, -17], [-4, -16.4], [-2.6, -21], [0, -17.4], [2.6, -21], [4, -16.4], [7.5, -17], [3, -8], [1.6, 0]];
const floretsOf = (count: number, long: number, squash: number, offset: number) => range(count).map((i) => { const a = ((i + offset) / count) * Math.PI * 2; return `M${FLORET.map(([x, y]) => { const [px, py] = [x * Math.min(1, long * 1.1), y * long]; return `${n1(px * Math.cos(a) - py * Math.sin(a))} ${n1((px * Math.sin(a) + py * Math.cos(a)) * squash)}`; }).join("L")}Z`; }).join("");
const CORNFLOWER = [floretsOf(8, 1.22, 0.76, 0), floretsOf(7, 0.78, 0.76, 0.5), floretsOf(6, 0.44, 0.76, 0.2)];
const Cornflower: React.FC = () => (
  <g stroke={INK} strokeWidth="1.9">
    <path d="M-5.5 -12C-9 -3 -4 3 0 3S9 -3 5.5 -12Z" fill={VINE.dark} /><path d="M-6 -6L0 -2L6 -6M-5 -1.5L0 1.6L5 -1.5" fill="none" stroke="#123A26" strokeWidth="1.3" />
    <g transform="translate(0 -15)"><path d={CORNFLOWER[0]} fill="#2F63EA" /><path d={CORNFLOWER[1]} fill="#5C8BFF" strokeWidth="1.5" /><path d={CORNFLOWER[2]} fill="#7D49C9" strokeWidth="1.3" /><path d={range(9).map((i) => ring(Math.cos(i * 2.4) * 1.5 * Math.sqrt(i), Math.sin(i * 2.4) * Math.sqrt(i), 0.8, 1)).join("")} fill="#F4D9FF" stroke="none" /></g>
  </g>
);
const RAYS = [0, 0.5].map((offset, layer) => range(11).map((i) => { const a = ((i + offset) / 11) * Math.PI * 2; const long = 25 - layer * 2; const at = placed(0, 0, a, 1, 1); const q = at([[5, 0], [9, -4.6], [long - 3, -4.8], [long, -1.4], [long - 1.2, 0], [long, 1.6], [long - 3, 4.8], [9, 4.6]]); return `M${q[0]}C${q[1]} ${q[2]} ${q[3]}L${q[4]}L${q[5]}C${q[6]} ${q[7]} ${q[0]}Z`; }).join(""));
const Daisy: React.FC = () => (
  <g stroke={INK} strokeWidth="1.7">
    <path d="M-6 -8Q-5 2 0 2T6 -8Z" fill={VINE.dark} />
    <g transform="translate(0 -11) scale(1 0.7)"><path d={RAYS[1]} fill="#D7DDF0" /><path d={RAYS[0]} fill="#fff" /><ellipse cy="1.4" rx="8.6" ry="8.8" fill="#C97A12" /><ellipse rx="8.2" ry="8" fill={COLORS.yellow} strokeWidth="1.4" /><path d={range(12).map((i) => ring(Math.cos(i * 2.4) * 1.9 * Math.sqrt(i), Math.sin(i * 2.4) * 1.9 * Math.sqrt(i), 0.8, 1)).join("")} fill="#D98A12" stroke="none" /></g>
  </g>
);
/** A poppy bud: hairy, hanging from a hooked stem. */
const PoppyBud: React.FC = () => (
  <g stroke={INK}><path d="M0 0C1 -12 13 -13 14 -3" fill="none" strokeWidth="5" /><path d="M0 0C1 -12 13 -13 14 -3" fill="none" stroke={VINE.mid} strokeWidth="2.2" /><path d="M14 -4C6 -2 6 14 14 18C22 14 22 -2 14 -4Z" fill={VINE.mid} strokeWidth="2" /><path d="M14 2V17" stroke="#E43A2C" strokeWidth="2.6" /><path d="M8 3l-3 -1M7.6 8l-3.4 0M9 13l-3 1.4M20 3l3 -1M20.4 8l3.4 0M19 13l3 1.4" strokeWidth="1.1" /></g>
);
const HEADS = { poppy: Poppy, cornflower: Cornflower, daisy: Daisy, bud: PoppyBud };
type Head = keyof typeof HEADS;
/** Ears of rye in shared paths: grains in two rows along the bent end, with long awns. */
const earPaths = (ears: { x: number; y: number; angle: number; size: number }[]) => {
  const paths = { awns: "", grains: "", light: "" };
  for (const { x, y, angle, size } of ears) {
    let [px, py, a] = [x, y, angle];
    for (let i = 0; i < 8; i++) {
      for (const side of [-1, 1]) {
        const at = placed(px, py, a - Math.PI / 2 + side * 0.42, size, size);
        const q = at([[0, 0], [2, -4.4], [9, -4], [12.5, 0], [9, 4], [2, 4.4], [4, -1.2], [8.6, -1], [12.5, 0], [30 - i * 1.4, -side * 5]]);
        paths.awns += `M${q[8]}L${q[9]}`;
        paths.grains += `M${q[0]}C${q[1]} ${q[2]} ${q[3]}C${q[4]} ${q[5]} ${q[0]}Z`;
        paths.light += `M${q[6]}L${q[7]}`;
      }
      a += 0.035 + 0.05 * Math.max(0, angle); // the heavy ear nods further than its stalk
      px += Math.sin(a) * 6.6 * size;
      py -= Math.cos(a) * 6.6 * size;
    }
  }
  return paths;
};
/** Petals on the wind: they turn over, so one sees them wide, narrow and from the back. */
const TornPetals: React.FC<{ petals: { x: number; y: number; turn: number; face: number; size: number; color: string }[]; line: number }> = ({ petals, line }) => (
  <>
    {petals.map(({ x, y, turn, face, size, color }, i) => (
      <g key={i} transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)}) scale(${n1(size)} ${(size * (Math.abs(face) < 0.16 ? 0.16 : face)).toFixed(2)})`}>
        <path d="M-9 5C-13 -5 -5 -12 2 -9C11 -10 14 0 8 6C3 10 -5 9 -9 5Z" fill={color} stroke={INK} strokeWidth={n1(line / size)} /><path d="M-6 4Q0 0 3 -7M-2 6Q4 2 8 -3" fill="none" stroke="#7E1712" strokeWidth="0.9" opacity="0.6" />
      </g>
    ))}
  </>
);

/** Flowers and ears of the meadow: kind, place (0 to 1 of the width), row, height, size of the head. */
const MEADOW: { short: [Head, number, number, number, number][]; long: [Head, number, number, number, number][] } = {
  short: [["cornflower", 0.13, 1, 300, 0.95], ["poppy", 0.3, 2, 330, 1.15], ["daisy", 0.44, 2, 270, 1], ["poppy", 0.72, 1, 310, 1], ["cornflower", 0.88, 2, 330, 1.15], ["daisy", 0.06, 3, 310, 1.25], ["bud", 0.21, 3, 300, 1.2], ["cornflower", 0.52, 3, 330, 1.3], ["daisy", 0.66, 3, 300, 1.3], ["poppy", 0.92, 4, 330, 1.6], ["poppy", 0.15, 4, 310, 1.75], ["daisy", 0.36, 4, 260, 1.5], ["bud", 0.8, 4, 290, 1.4], ["cornflower", 0.63, 5, 270, 1.6]],
  long: [["cornflower", 0.05, 1, 330, 0.95], ["poppy", 0.115, 1, 350, 1.1], ["daisy", 0.16, 2, 230, 1], ["poppy", 0.27, 2, 130, 0.9], ["cornflower", 0.4, 2, 125, 0.9], ["daisy", 0.5, 2, 125, 0.95], ["poppy", 0.62, 2, 130, 0.9], ["cornflower", 0.74, 2, 130, 0.95], ["poppy", 0.86, 2, 300, 1.15], ["daisy", 0.91, 1, 340, 1], ["cornflower", 0.965, 2, 340, 1.15], ["poppy", 0.03, 3, 280, 1.4], ["bud", 0.085, 3, 260, 1.2], ["daisy", 0.94, 3, 240, 1.35], ["daisy", 0.34, 3, 120, 1.05]],
};
const ROWS = 6;
const BROAD = { field: 6.4, sod: 1.7 }; // half the width of a blade at its foot
/** A flowering meadow grows in the empty part of the page; gusts run over it in bright waves and carry petals away. */
const Meadow: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const isShort = H > W;
  const [wide, tall] = [W / u, H / u];
  const words = zone?.text ?? { half: 480 * u, top: H * 0.52, bottom: H * 0.7 };
  const [half, low] = [words.half / u, words.bottom / u];
  // beside the words the plants may stand high, below them only as high as the free room
  const free = tall - low;
  const beside = (x: number) => ramp(Math.abs(x - wide / 2), half + 10, Math.min(wide / 2, half + 150));
  const first = isShort ? free * 0.5 : 112; // height of the ground of the farthest row above the lower edge
  const rise = springTo(t, 0.12, 0.85);
  const ground = (row: number, x: number) => tall + (1 - rise) * (first + 60) - first * Math.max(0, 1 - row / (ROWS - 0.6)) ** 1.15 + 34 * (row / ROWS) + Math.sin(x / 210 + row * 1.7) * 9 - beside(x) * (isShort ? 26 : 60) * (1 - row / ROWS);
  // the wind blows to the right: what stands left of the words must not reach them when it is bent down
  const roomAt = (row: number, x: number, head: number) => {
    const below = ground(row, x) - low - (isShort ? 46 : 14);
    return Math.max(below, Math.min(mix(below, isShort ? 420 : 400, isShort ? beside(x) * 0.35 : beside(x)), x < wide / 2 ? (wide / 2 - half - x - head) * 1.3 : Infinity));
  };
  const highOf = (row: number, x: number, high: number, head = 0) => Math.min(high, Math.max(40, roomAt(row, x, head)));
  const sizeOf = (row: number) => mix(isShort ? 0.8 : 0.72, isShort ? 1.45 : 1.15, row / (ROWS - 1));
  const grow = (born: number) => springTo(t - born, 0.1, 0.72);
  const push = (x: number) => Math.min(1, windAt(x, t));
  const plan = MEADOW[isShort ? "short" : "long"];
  const row = (r: number) => {
    const k = sizeOf(r);
    const count = Math.round((wide / 1080) * mix(40, 19, r / (ROWS - 1)) * (isLite ? 0.6 : 1));
    // the feet stand behind the ground of the next row, so no cut ends show
    const deep = (x: number) => ground(r + 1, x) - ground(r, x) + 12;
    const blades = rowOf(r, count, -40, wide + 40, 1).map((blade) => ({ ...blade, wide: blade.wide * BROAD.field, high: (highOf(r, blade.x, mix(150, 215, r / ROWS) * k + beside(blade.x) * (isShort ? 40 : 170)) * blade.high + deep(blade.x)) / k }));
    const heads = plan.filter(([, , at]) => at === r).map(([kind, at, , high, size], i) => {
      const x = at * wide;
      const [h, grown] = [highOf(r, x, high, 45) * (kind === "daisy" ? 0.94 : 1), grow(14 + r * 3 + i * 5)];
      return { kind, x, y: ground(r, x), size: size * (kind === "cornflower" ? 1.25 : 1.05) * (isShort ? 1.2 : 1), grown, rod: rodOf(h * Math.max(0, grown), bendAt("flower", x, t, wide) + (pick(i + r * 9, "stem") - 0.5) * 0.16) };
    });
    const ears = r === 0 || r === 2 ? range(isShort ? 9 : 20).flatMap((i) => {
      const x = ((i + 0.2 + 0.6 * pick(i + r, "ear-x")) / (isShort ? 9 : 20)) * wide;
      if (!isShort && beside(x) < 0.2) return [];
      const h = highOf(r, x, mix(250, 330, pick(i + r, "ear-high")) + beside(x) * (isShort ? 30 : 60), 90) * 0.86;
      return [{ x, y: ground(r, x), grown: grow(10 + i * 2), rod: rodOf(h * Math.max(0, grow(10 + i * 2)), bendAt("ear", x, t, wide) + 0.06) }];
    }) : [];
    const stalks = [...ears, ...heads].map(({ x, y, rod: { middle: [mx, my], tip: [tx, ty] } }) => `M${n1(x)} ${n1(y)}Q${n1(x + 2 * mx - tx / 2)} ${n1(y + 2 * my - ty / 2)} ${n1(x + tx)} ${n1(y + ty)}`).join("");
    const rye = earPaths(ears.map(({ x, y, grown, rod: { tip, angle } }) => ({ x: x + tip[0], y: y + tip[1], angle, size: grown * (r ? 1.4 : 1.1) })));
    const hill = `M-60 ${n1(ground(r, -60) - 10)}${range(19).map((i) => { const x = -60 + ((wide + 120) * i) / 18; return `L${n1(x)} ${n1(ground(r, x) - 10)}`; }).join("")}L${wide + 60} ${tall + 60}L-60 ${tall + 60}Z`;
    const shade = Math.min(3, Math.floor(r * 0.8));
    return (
      <g key={r}>
        <path d={stalks} fill="none" stroke={INK} strokeWidth={n1(5.4 * k + 1)} /><path d={stalks} fill="none" stroke={r ? "#55AE5C" : "#C9CF6B"} strokeWidth={n1(2.6 * k)} />
        {rye.grains && <><path d={rye.awns} fill="none" stroke={EAR.dark} strokeWidth="1.5" /><path d={rye.grains} fill={EAR.body} stroke={INK} strokeWidth="1.7" /><path d={rye.light} stroke={EAR.light} strokeWidth="1.7" /></>}
        <path d={hill} fill={TURF[shade][1]} />
        <Blades blades={blades} k={k} shade={shade} line={1.2 + 0.9 * k} broad={BROAD.field} at={({ x, born }) => ({ y: ground(r, x) + deep(x), angle: bendAt("grass", x, t, wide), grown: grow(born + r * 2) })} />
        {heads.map(({ kind, x, y, size, grown, rod: { tip, angle } }, i) => { const HeadOf = HEADS[kind]; return grown > 0.3 && <g key={i} transform={`translate(${n1(x + tip[0])} ${n1(y + tip[1])}) rotate(${n1((angle * 180) / Math.PI + Math.sin(t / 13 + x) * 2)}) scale(${(size * springTo(t - 34 - i * 4 - r * 3, 0.16, 0.6)).toFixed(3)})`}><HeadOf push={push(x + tip[0])} t={t} /></g>; })}
      </g>
    );
  };
  // each gust tears two petals off every poppy it passes
  const torn = plan.filter(([kind]) => kind === "poppy").flatMap(([, at, r, high], p) => range(3).flatMap((n) => range(2).flatMap((i) => {
    const x = at * wide;
    const age = t - GUST.first - n * GUST.every - x / 17 - 5 - i * 7;
    const seed = p * 20 + n * 6 + i;
    if (age < 0) return [];
    const flown = tornAt(seed, age, mix(20, 90, pick(seed, "torn-lift")));
    const y = Math.max(low + 34 + 70 * pick(seed, "torn-low") + 9 * Math.sin(age / 9 + seed), ground(r, x) - highOf(r, x, high, 45) * 0.8 + flown.y);
    return x + flown.x > wide + 60 ? [] : [{ ...flown, x: x + 40 + flown.x, y, size: mix(1, 1.5, pick(seed, "torn-size")), color: i ? "#F4533F" : "#D42F24" }];
  })));
  // the shadow of a cloud drifts over the field with the wind
  const cloud = ((t * 6.4 + wide * 0.2) % (wide * 2.2)) - wide * 0.6;
  return (
    <Full opacity={seen}>
      <g transform={`scale(${u})`}>
        <defs><radialGradient id={`${id}c`}><stop offset="0.3" stopColor="#0B3B3A" stopOpacity="0.34" /><stop offset="1" stopColor="#0B3B3A" stopOpacity="0" /></radialGradient></defs>
        {range(ROWS).map((r) => (
          <React.Fragment key={r}>
            {row(r)}
            {r === 3 && <ellipse cx={n1(cloud)} cy={n1(tall - first * 0.3)} rx={n1(wide * 0.36)} ry={n1(first * 0.42)} fill={`url(#${id}c)`} />}
          </React.Fragment>
        ))}
        <TornPetals petals={torn} line={2} />
      </g>
    </Full>
  );
};
const SOD = { left: -22, right: 222, top: 186 };
const soilOf = (d: number) => range(25).map((i): Dot => { const s = i / 24; return [mix(SOD.left + 3, SOD.right - 3, s), SOD.top + 2 + d * Math.sin(Math.PI * s) ** 0.55 * (0.82 + 0.3 * pick(i, "sod"))]; });
/** Flowers on the sod: kind, place, height, size, frame in which they open. */
const SOD_FLOWERS: [Head, number, number, number, number][] = [["poppy", -8, 52, 0.52, 34], ["daisy", 9, 34, 0.46, 40], ["cornflower", 207, 50, 0.5, 38], ["poppy", 191, 33, 0.46, 46], ["daisy", 219, 27, 0.4, 50]];
/** The object stands on a piece of the same meadow, cut out with its earth; the gusts of the field below reach it too. */
export const GrassWind: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, W, H, u, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { unit } = roomOf(size, W, H);
  const wide = W / u;
  const pageX = (x: number) => wide / 2 + (x - 100) * unit;
  const rise = springTo(t, 0.16, 0.7);
  const grow = (born: number) => springTo(t - 6 - born, 0.12, 0.7);
  const top = (x: number) => SOD.top - 3 * Math.sqrt(Math.max(0, 1 - ((x - 100) / 124) ** 2));
  const at = ({ x, born }: Blade) => ({ y: top(x) + 3, angle: bendAt("grass", pageX(x), t, wide), grown: grow(born) });
  const tuft = (blade: Blade, high: number): Blade => ({ ...blade, wide: blade.wide * BROAD.sod, high: blade.high * high * (1 + 0.7 * ramp(Math.abs(blade.x - 100), 70, 118)) });
  const earth = soilOf(20);
  const roots = range(9).map((i) => { const x = mix(4, 196, (i + pick(i, "root")) / 9); const y = SOD.top + 14; const sway = Math.sin(t / 15 + i) * 0.9 + bendAt("grass", pageX(x), t, wide) * 2.4; return `M${n1(x)} ${n1(y)}q${n1(sway * 0.3 + 1)} 4 ${n1(sway)} ${n1(7 + 4 * pick(i, "root-long"))}`; }).join("");
  // a gust loosens some crumbs of earth; they fall and are gone before the words
  const crumbs = range(12).flatMap((i) => { const x = mix(0, 200, pick(i, "sod-crumb")); const age = t - GUST.first - pageX(x) / 17 - 4 - (i % 4) * 5; const since = age % GUST.every; const y = SOD.top + 17 + 0.12 * since * since; return age < 0 || y > SOD.top + 29 ? [] : [ring(x + since * 0.8, y, 1.1 + pick(i, "crumb-r"), 0.85)]; }).join("");
  const torn = range(3).flatMap((n) => SOD_FLOWERS.filter(([kind]) => kind === "poppy").flatMap(([, x, high], p) => range(2).flatMap((i) => {
    const age = t - GUST.first - n * GUST.every - pageX(x) / 17 - 6 - i * 8;
    if (age < 0) return [];
    const seed = 70 + n * 4 + p * 2 + i;
    const flown = tornAt(seed, age, 90 + 130 * pick(seed, "torn-lift"));
    const px = x + 10 + flown.x / unit;
    return pageX(px) > wide + 40 ? [] : [{ ...flown, x: px, y: SOD.top - high + flown.y / unit, size: 0.44, color: i ? "#F4533F" : "#D42F24" }];
  })));
  const stalks = SOD_FLOWERS.map(([, x, high], i) => { const { middle: [mx, my], tip: [tx, ty] } = rodOf(high * Math.max(0, grow(i * 3)), bendAt("flower", pageX(x), t, wide) + (i % 2 ? 0.06 : -0.08)); return { x: x + tx, y: top(x) + ty, d: `M${x} ${n1(top(x) + 2)}Q${n1(x + 2 * mx - tx / 2)} ${n1(top(x) + 2 * my - ty / 2)} ${n1(x + tx)} ${n1(top(x) + ty)}` }; });
  const drop = `translate(0 ${n1((1 - rise) * 8)})`;
  return (
    <>
      <OnObject size={size} opacity={Math.min(seen, ramp(t, 0, 5))} isBehind>
        <g transform={drop}>
          <path d={roots} fill="none" stroke={INK} strokeWidth="2.6" /><path d={roots} fill="none" stroke="#C79A6B" strokeWidth="1.1" />
          <path d={`${open(earth)}L${SOD.right} ${SOD.top}L${SOD.left} ${SOD.top}Z`} fill="#8A5A34" stroke={INK} strokeWidth="2.6" />
          <path d={`${open(soilOf(11))}L${SOD.right - 6} ${SOD.top}L${SOD.left + 6} ${SOD.top}Z`} fill="#5E3A20" />
          <path d={range(15).map((i) => ring(mix(6, 194, pick(i, "stone-x")), SOD.top + 6 + 9 * pick(i, "stone-y"), 1.2 + 1.9 * pick(i, "stone-r"), 0.7)).join("")} fill="#C9A47C" stroke={INK} strokeWidth="0.9" />
          <path d={crumbs} fill="#8A5A34" stroke={INK} strokeWidth="0.9" />
          <path d={`M${SOD.left} ${SOD.top + 3}Q100 ${SOD.top - 9} ${SOD.right} ${SOD.top + 3}Q100 ${SOD.top + 13} ${SOD.left} ${SOD.top + 3}Z`} fill={TURF[1][1]} stroke={INK} strokeWidth="2.2" />
          <Blades blades={rowOf(20, 46, -18, 218, 1).map((blade) => tuft(blade, 24))} k={1} shade={1} line={1.2} broad={BROAD.sod} at={at} />
          <path d={stalks.map(({ d }) => d).join("")} fill="none" stroke={INK} strokeWidth="3" /><path d={stalks.map(({ d }) => d).join("")} fill="none" stroke={VINE.mid} strokeWidth="1.4" />
          {SOD_FLOWERS.map(([kind, x, , big, born], i) => { const HeadOf = HEADS[kind]; const bend = bendAt("flower", pageX(x), t, wide); const s = big * springTo(t - born, 0.16, 0.6); return s > 0.02 && <g key={x} transform={`translate(${n1(stalks[i].x)} ${n1(stalks[i].y)}) rotate(${n1((bend * 180) / Math.PI)}) scale(${s.toFixed(3)})`}><HeadOf push={Math.min(1, windAt(pageX(x), t))} t={t} /></g>; })}
        </g>
      </OnObject>
      <OnObject size={size} opacity={Math.min(seen, ramp(t, 0, 5))}>
        <g transform={drop}><Blades blades={rowOf(21, 40, -20, 220, 1).map((blade) => tuft(blade, 10))} k={1} shade={2} line={1.2} broad={BROAD.sod} at={(blade) => ({ ...at(blade), y: SOD.top + 6 - 3 * Math.abs((blade.x - 100) / 124) })} /></g>
        <TornPetals petals={torn} line={1.3} />
      </OnObject>
    </>
  );
};

/** Effects of pack 08: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack08 = { scene: { flowerBloom: LilyPond, grassWind: Meadow }, object: { flowerBloom: [FlowerBloom, 0], vineGrow: [VineGrow, 4], grassWind: [GrassWind, 2] } } satisfies Pack;
