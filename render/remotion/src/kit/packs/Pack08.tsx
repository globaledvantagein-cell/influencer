import React, { useId } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { BIG, dewAt, type Dot, DROP, flowerAt, type Pad, padOf, type Petal, ringsOf, SMALL, springTo } from "./pack08Lily";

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

/** Effects of pack 08: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack08 = { scene: { flowerBloom: LilyPond }, object: { flowerBloom: [FlowerBloom, 0] } } satisfies Pack;
