import React, { useId, useMemo } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, ramp, range, type SceneFx, useFx } from "../vfxTools";
import type { SceneZone } from "../textZone";
import { COLORS } from "../theme";
import { LayerFloor } from "./layerTools";
import type { Pack } from "./pack";
import { type Flight, flightAt, gustAt, leavesOffAt, lifeAt, pointsAt, SEEDS } from "./pack08Clock";
import { BIG, dewAt, type Dot, DROP, flowerAt, type Pad, padOf, type Petal, ringsOf, SMALL, springTo } from "./pack08Lily";
import { soft } from "./softMotion";
import { beetleAt, canAt, CANE, climbsOf, cordAt, FLOWERS, type Leaf, leavesAt, passedAt, POUR, screwsOf, type Shoot, stemAt } from "./pack08Vine";
import { swell } from "../motion";
import { type Falling, fallingAt, halfAt, HEAP, hedgehogAt, type Tree, treeOf, turnedAt } from "./pack08Tree";
import { bendAt, type Blade, FRONT, GUST, rodOf, rowOf, tornAt, windAt } from "./pack08Wind";

/**
 * Plants. The laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const fine = (v: number) => v.toFixed(2);
const open = (o: readonly Dot[]) => `M${o.map(([x, y]) => `${fine(x)} ${fine(y)}`).join("L")}`;
const closed = (o: readonly Dot[]) => `${open(o)}Z`;

/* ------------------------------------------------------------------ FlowerBloom */
type Skin = { inner: [string, string, string]; outer: [string, string]; dark: string; vein: string };
const PINK: Skin = { inner: ["#FFF3DF", "#FFC9D8", "#F2709C"], outer: ["#F6B3C7", "#DE4F80"], dark: "#A3164A", vein: "#D13C70" };
const GREEN: Skin = { inner: ["#E7F5CF", "#9FD48A", "#5FB56A"], outer: ["#4FA763", "#2C8A52"], dark: "#0E4F33", vein: "#2C8A52" };
const GOLD: Skin = { inner: ["#F79A1E", "#FFC53D", "#FFE07A"], outer: ["#F79A1E", "#FFC53D"], dark: "#9A4A00", vein: "#D9780F" };

/** Drawn anew only while the petals move (memo): once a flower is open it just rocks as a whole. */
const Petals = React.memo<{ id: string; petals: Petal[]; long: number; skin: Skin; line: number; hasVeins?: boolean }>(function Petals({ id, petals, long, skin, line, hasVeins = false }) {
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
        const faceOf = (isInner: boolean) => parts.filter((part) => part.isInner === isInner).map(({ d }) => closed(d)).join("");
        const [inner, outer] = [faceOf(true), faceOf(false)];
        // the ink lies under the colour, so it shows only round the whole petal
        return (
          <g key={key}>
            <path d={inner + outer} fill={`url(#${id}${kind}${inner ? "i" : "o"})`} stroke={INK} strokeWidth={line * 2} paintOrder="stroke" />
            {inner && outer && <path d={outer} fill={`url(#${id}${kind}o)`} />}
            <path d={parts.filter(({ isDark }) => isDark).map(({ d }) => closed(d)).join("")} fill={skins[kind].dark} fillOpacity="0.16" />
            {hasVeins && kind !== "stamen" && <path d={veins.map(open).join("")} fill="none" stroke={skins[kind].vein} strokeWidth={line * 0.42} strokeOpacity="0.5" />}
            {kind !== "stamen" && (hasVeins || kind === "petal") && <path d={open(lit)} fill="none" stroke="#fff" strokeWidth={line * 0.6} strokeOpacity="0.75" />}
          </g>
        );
      })}
    </g>
  );
});

const WHITE: Skin = { inner: ["#FFF6D8", "#FFFFFF", "#F3F0FF"], outer: ["#F1F6E4", "#D9DDF2"], dark: "#5A5F9A", vein: "#A9AED0" };
const APRICOT: Skin = { inner: ["#FFF6CF", "#FFE08A", "#FFB648"], outer: ["#FFD98A", "#F39A3A"], dark: "#A85400", vein: "#DE8A22" };
const WATER = { deep: "#1B7C86", dark: "#2F9BA0", mid: "#63BDBB", light: "#A9DFDA" };
const LEAF = { deep: "#1C6B45", dark: "#2C9158", mid: "#46B36E", light: "#A6E3AE" };
const ring = (x: number, y: number, r: number, flat: number) => `M${fine(x - r)} ${fine(y)}a${fine(r)} ${fine(r * flat)} 0 1 0 ${fine(r * 2)} 0a${fine(r)} ${fine(r * flat)} 0 1 0 ${fine(-r * 2)} 0Z`;
const dropPath = (x: number, y: number, r: number, long: number) => `M${fine(x)} ${fine(y - r * long)}C${fine(x + r * 0.35)} ${fine(y - r * 0.9)} ${fine(x + r)} ${fine(y - r * 0.4)} ${fine(x + r)} ${fine(y + r * 0.1)}A${fine(r)} ${fine(r)} 0 0 1 ${fine(x - r)} ${fine(y + r * 0.1)}C${fine(x - r)} ${fine(y - r * 0.4)} ${fine(x - r * 0.35)} ${fine(y - r * 0.9)} ${fine(x)} ${fine(y - r * long)}Z`;

const PadBody = React.memo<{ pad: Pad; flat: number; line: number }>(function PadBody({ pad, flat, line }) {
  const { rim, veins, light } = padOf(pad, flat);
  const beads = range(3).map((i) => { const a = pad.turn + 1 + i * 1.7; const k = 0.35 + 0.18 * i; return [Math.cos(a) * pad.r * k, Math.sin(a) * pad.r * k * flat, 1.5 + (i % 2) * 0.9]; });
  return (
    <>
      <path d={ring(1, 5.5, pad.r * 1.08, flat)} fill={WATER.deep} fillOpacity="0.35" />
      <path d={closed(rim)} transform="translate(0 2.8)" fill="#B9535A" stroke={INK} strokeWidth={line * 1.4} />
      <path d={closed(rim)} fill={LEAF.mid} stroke={INK} strokeWidth={line * 0.6} />
      <path d={closed(rim.map(([x, y]): Dot => [x * 0.8 + pad.r * 0.09, y * 0.76 + pad.r * 0.06 * flat]))} fill={LEAF.dark} fillOpacity="0.32" />
      <path d={veins.map(open).join("")} fill="none" stroke={LEAF.light} strokeWidth={line * 0.5} strokeOpacity="0.85" />
      <path d={light.map((run) => open(run.map(([x, y]): Dot => [x * 0.93, y * 0.9 + 0.4]))).join("")} fill="none" stroke="#D8F5D2" strokeWidth={line * 0.8} />
      <path d={beads.map(([x, y, r]) => ring(x, y, r, 0.82)).join("")} fill="#D9F3FF" stroke={INK} strokeWidth={line * 0.42} />
      <path d={beads.map(([x, y, r]) => ring(x - r * 0.3, y - r * 0.3, r * 0.34, 0.8)).join("")} fill="#fff" />
    </>
  );
}, (a, b) => a.pad.r === b.pad.r && a.pad.turn === b.pad.turn && a.flat === b.flat);
const LilyPad: React.FC<{ pad: Pad; t: number; flat: number; line: number }> = ({ pad, t, flat, line }) => {
  const grown = springTo(t - pad.at, 0.13);
  return grown <= 0.02 ? null : (
    <g transform={`translate(${fine(pad.x)} ${fine(pad.y + Math.sin(t / 21 + pad.x) * 1.1)}) rotate(${fine(Math.sin(t / 27 + pad.x) * 0.9)}) scale(${grown.toFixed(3)})`}><PadBody pad={pad} flat={flat} line={line} /></g>
  );
};
/** Frames after which the last petal has come to rest. */
const OPENED = { big: 150, small: 120 };
/** A small flower on the pond: the bud breaks the surface on its stalk, waits, and opens. */
const SmallLily: React.FC<{ id: string; x: number; y: number; k: number; at: number; skin: Skin; t: number; line: number }> = ({ id, x, y, k, at, skin, t, line }) => {
  const up = springTo(t - at, 0.12);
  const age = Math.min(OPENED.small, t - at - 24);
  const petals = useMemo(() => flowerAt(SMALL, Math.max(0, age)), [age]);
  if (up <= 0.02) return null;
  return (
    <g transform={`translate(${fine(x)} ${fine(y + Math.sin(t / 21 + x) * 1.2)}) scale(${(k * (0.45 + 0.55 * up)).toFixed(3)})`}>
      <path d={ring(0, 5, 62, 0.3)} fill={WATER.deep} fillOpacity="0.4" />
      {/* the flower in the water: broken into bands by the small waves */}
      <path d={range(6).map((i) => { const w = (40 - i * 5.5) * (0.5 + 0.5 * up); const off = Math.sin(t / 16 + i * 1.9 + x) * 3; return `M${fine(off - w)} ${fine(22 + i * 6)}Q${fine(off)} ${fine(24.4 + i * 6)} ${fine(off + w)} ${fine(22 + i * 6)}`; }).join("")} fill="none" stroke={skin.outer[0]} strokeWidth="3.6" strokeOpacity="0.6" />
      <path d={ringsOf(t - at).map(({ r }) => ring(0, 5, r * 1.6, 0.3)).join("")} fill="none" stroke="#fff" strokeWidth="2" strokeOpacity={fine(0.9 * soft(t - at, 0, 14) * (1 - soft(t - at, 20, 70)))} />
      <g transform={`rotate(${fine(Math.sin(t / 22 + x) * 1.2)})`}><Petals id={id} petals={petals} long={84} skin={skin} line={line / k} /></g>
    </g>
  );
};
/** Bulrushes at the rim of the pond. They grow in and sway, the thin ones more. */
const Rushes: React.FC<{ x: number; y: number; way: number; high: number; words: { half: number; bottom: number }; t: number; line: number }> = ({ x, y, way, high, words, t, line }) => {
  const stems = range(9).map((i) => {
    const foot = x + way * i * 4.6;
    // below the words they stay lower than the words
    const most = Math.abs(foot) > words.half + 5 ? high : Math.min(high, y - words.bottom - 14);
    const h = most * mix(0.5, 1, pick(i, "rush-high")) * springTo(t - 6 - i * 4, 0.1);
    const lean = way * mix(-0.02, 0.14, pick(i, "rush-lean")) * h + Math.sin(t / 23 + i * 0.5) * h * 0.022;
    return { i, h, most, foot, lean, isHead: i % 3 === 1 && most === high };
  });
  return (
    <g>
      {stems.map(({ i, h, most, foot, lean, isHead }) => h < 1 ? null : isHead ? (
        <g key={i}>
          <path d={`M${fine(foot)} ${fine(y)}Q${fine(foot)} ${fine(y - h * 0.5)} ${fine(foot + lean)} ${fine(y - h)}`} fill="none" stroke={INK} strokeWidth={2.2 + line * 2} />
          <path d={`M${fine(foot)} ${fine(y)}Q${fine(foot)} ${fine(y - h * 0.5)} ${fine(foot + lean)} ${fine(y - h)}`} fill="none" stroke={LEAF.mid} strokeWidth="2.2" />
          <g transform={`translate(${fine(foot + lean)} ${fine(y - h)}) rotate(${fine((Math.atan2(lean, h * 0.5) * 180) / Math.PI)}) scale(${fine(soft(h, 4, most * 0.45))})`}>
            <path d="M0 -10V2" stroke={INK} strokeWidth="2.4" /><rect x="-4.2" y="-2" width="8.4" height="27" rx="4.2" fill="#8A4B22" stroke={INK} strokeWidth={line} />
            <path d="M-1.6 2V20" stroke="#C98650" strokeWidth="1.8" /><path d="M2.2 4V19" stroke="#5C2E12" strokeWidth="1.4" strokeDasharray="1.2 2.4" />
          </g>
        </g>
      ) : (
        <g key={i}>
          <path d={`M${fine(foot - 3.4)} ${fine(y)}C${fine(foot - 3)} ${fine(y - h * 0.5)} ${fine(foot + lean * 0.4 - 2)} ${fine(y - h * 0.8)} ${fine(foot + lean * 1.5)} ${fine(y - h)}C${fine(foot + lean * 0.7 + 2)} ${fine(y - h * 0.7)} ${fine(foot + 3)} ${fine(y - h * 0.4)} ${fine(foot + 3.4)} ${fine(y)}Z`} fill={i % 2 ? LEAF.dark : LEAF.mid} stroke={INK} strokeWidth={line} />
          <path d={`M${fine(foot - 0.6)} ${fine(y)}C${fine(foot - 0.4)} ${fine(y - h * 0.5)} ${fine(foot + lean * 0.5)} ${fine(y - h * 0.74)} ${fine(foot + lean)} ${fine(y - h * 0.88)}`} fill="none" stroke={LEAF.light} strokeWidth={line * 0.6} strokeOpacity="0.8" />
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
  const rise = springTo(t, 0.09);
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
  const wave = (y: number, i: number) => `M${range(25).map((q) => `${fine((q / 12 - 1) * half)} ${fine(y + Math.sin(q * 0.9 + i * 2 + t / 17) * 1.5 + Math.sin(q * 0.37 - t / 29 + i) * 1.8)}`).join("L")}`;
  const glints = range(26).map((i) => { const y = 0.05 + 0.92 * pick(i, "pond-y"); const wide = mix(5, 17, y) * (0.55 + 0.45 * Math.sin(t / 15 + i * 2.1)); const x = (pick(i, "pond-x") * 2 - 1) * half + Math.sin(t / 40 + i) * 4; return `M${fine(x - wide)} ${fine(top + y * deep)}h${fine(wide * 2)}`; }).join("");
  return (
    <Full opacity={seen}>
      <defs><linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WATER.light} /><stop offset="0.45" stopColor={WATER.mid} /><stop offset="1" stopColor={WATER.dark} /></linearGradient></defs>
      <g transform={`translate(${W / 2} ${fine((1 - rise) * deep * k)}) scale(${k.toFixed(3)})`}>
        {[-1, 1].map((way) => <Rushes key={way} x={way * (half - 36)} y={top + 9} way={way} words={{ half: words.half / k, bottom: words.bottom / k }} high={isShort ? (way < 0 ? 78 : 92) : 150} t={t} line={line} />)}
        <path d={`${wave(top, 0)}L${fine(half)} ${fine(foot + 40)}L${fine(-half)} ${fine(foot + 40)}Z`} fill={`url(#${id}w)`} />
        <path d={wave(top, 0)} fill="none" stroke={INK} strokeWidth="2.4" /><path d={wave(top + 3.4, 0)} fill="none" stroke="#fff" strokeWidth="2.2" strokeOpacity="0.85" />
        <path d={range(isShort ? 6 : 3).map((i) => wave(top + deep * ((i + 1) / (isShort ? 7 : 4)) ** 1.25, i + 1)).join("")} fill="none" stroke={WATER.deep} strokeWidth="1.8" strokeOpacity="0.28" />
        <path d={glints} fill="none" stroke="#fff" strokeWidth="1.9" strokeOpacity="0.7" />
        {dew.filter(({ landed }) => landed > 0).map(({ i, side: way, landed }) => ringsOf(landed).map(({ r, strength }, q) => <path key={`${i}-${q}`} d={ring(way * side, pool, r * 1.3, flat)} fill="none" stroke="#fff" strokeWidth="2.4" strokeOpacity={strength.toFixed(2)} />))}
        {items.map(({ node }) => node)}
        {/* a drop swells at the tip of a petal, falls, and the water closes over it */}
        {dew.filter(({ landed }) => landed <= 7).map(({ i, side: way, age, landed, down }) => (
          <g key={i} opacity={fine(1 - soft(landed, 0, 7))}><path d={dropPath(way * side, from + down, 4.4 * soft(age, 0, 16), 1.3 + Math.min(1, age * 0.025))} fill="#BDE9F7" stroke={INK} strokeWidth={line} /><path d={ring(way * side - 1.4, from + down - 0.8, 1.2 * soft(age, 4, 18), 1.3)} fill="#fff" /></g>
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
  const age = Math.min(OPENED.big, t - 22);
  const [petals, back, front] = useMemo(() => { const all = flowerAt(BIG, Math.max(0, age)); return [all, all.filter(({ near }) => near <= 0.05), all.filter(({ near }) => near > 0.05)]; }, [age]);
  if (!isOn) return null;
  const grown = springTo(t + 3, 0.18);
  const wet = springTo(t, 0.1);
  // beads of dew: they lie on the petals and roll down the middle when the petal tips
  const beads = petals.filter(({ kind, near }, i) => kind === "petal" && near > -0.7 && i % 3 === 0).map(({ veins }, i) => { const way = veins[2]; const at = Math.min(way.length - 1.01, Math.max(1, 8 - 5 * ramp(t, 40 + i * 9, 110 + i * 12))); const q = Math.floor(at); return [mix(way[q][0], way[q + 1][0], at - q), mix(way[q][1], way[q + 1][1], at - q), 2.6 + (i % 3) * 0.7]; });
  // pollen: warm air carries it up from the heart, slower and slower, swinging
  const motes = range(MOTES).map((i) => { const life = 120; const age = t - 74 - i * 7.5; if (age < 0) return null; const a = (age % life) / life; const seed = i + Math.floor(age / life) * MOTES; return { x: (pick(seed, "mote-x") * 2 - 1) * (60 + 70 * a) + Math.sin(age / 18 + i) * 5, y: -10 - 175 * (1 - (1 - a) ** 1.7), r: (1.7 + 1.8 * pick(seed, "mote-r")) * soft(a, 0, 0.22) * (1 - soft(a, 0.55, 1)) }; }).filter((m) => m !== null);
  const flower = `translate(100 178) rotate(${(Math.sin(t / 24) * 0.7).toFixed(2)}) scale(${grown.toFixed(3)})`;
  const upperPads: Pad[] = [{ x: -118, y: 6, r: 44, turn: 2.6, at: 4 }, { x: 122, y: 8, r: 46, turn: 0.5, at: 8 }, { x: -46, y: 17, r: 34, turn: 1.4, at: 12 }, { x: 52, y: 18, r: 32, turn: 3.4, at: 15 }];
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFE9A3" stopOpacity="0.95" /><stop offset="0.6" stopColor="#FFD36B" stopOpacity="0.5" /><stop offset="1" stopColor="#FFC53D" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}p`}><stop offset="0" stopColor={WATER.dark} /><stop offset="0.7" stopColor={WATER.mid} /><stop offset="1" stopColor={WATER.light} /></radialGradient>
        </defs>
        <LayerFloor box={[-80, -20, 360, 240]} />
        <g transform="translate(100 178)">
          <path d={ring(0, 12, 172 * wet, 0.13)} fill={`url(#${id}p)`} stroke={INK} strokeWidth="2.4" />
          {range(3).map((i) => { const a = ((t + i * 40) % 120) / 120; return <path key={i} d={ring(0, 12, 90 + 76 * a, 0.13)} fill="none" stroke="#fff" strokeWidth="1.8" strokeOpacity={fine(0.7 * swell(a) * wet)} />; })}
          {upperPads.map((pad) => <LilyPad key={pad.x} pad={pad} t={t} flat={0.24} line={1.9} />)}
        </g>
        <g transform={flower}>
          <Petals id={`${id}b`} petals={back} long={240} skin={PINK} line={2.6} hasVeins />
          <ellipse cy="-52" rx="128" ry="92" fill={`url(#${id}g)`} fillOpacity={ramp(t, 40, 90).toFixed(2)} />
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
/** The page in units of the object's board: half its width, its lower edge, where the words are. */
type Page = { isShort: boolean; k: number; half: number; foot: number; wordsHalf: number; wordsTop: number; wordsEnd: number };
/** Measured by the scene. `k` = how many units make the length that is one unit at a 600 px object on a Short. */
const pageOf = (zone: SceneFx["zone"], W: number, H: number, u: number): Page & { board: { x: number; y: number; unit: number } } => {
  const isShort = H > W;
  const { x, y, size } = zone?.object ?? (isShort ? { x: 240 * u, y: 357 * u, size: 600 * u } : { x: 742 * u, y: 195 * u, size: 436 * u });
  const words = zone?.text ?? { half: W * 0.42, top: y + size * 1.06, bottom: H * 0.7 };
  const unit = size / 200;
  return { isShort, k: ((isShort ? 3 : 2.18) * u) / unit, half: W / 2 / unit, foot: (H - y) / unit, wordsHalf: words.half / unit, wordsTop: (words.top - y) / unit, wordsEnd: (words.bottom - y) / unit, board: { x, y, unit } };
};
/** The same page as the object alone can know it: a scene centres object and words, and a smaller object means a longer text. */
const guessPage = (size: number, W: number, H: number, zone?: SceneZone) => {
  const isShort = H > W;
  if (zone) { // the scene has measured it
    const [exact, y] = [zone.object.size / 200, zone.object.y];
    return { isShort, unit: exact, k: (isShort ? 3 : 2.18) / exact, half: (isShort ? 540 : 960) / exact, wordsTop: 214, wordsEnd: (zone.text.bottom - y) / exact };
  }
  const unit = (size * (isShort ? 1 : 1.48)) / 200;
  const tall = size * 1.04 + 36 + mix(572, 286, ramp(size, 360, 600));
  const top = isShort ? 830 - tall / 2 : 195;
  return { isShort, unit, k: (isShort ? 3 : 2.18) / unit, half: (isShort ? 540 : 960) / unit, wordsTop: 214, wordsEnd: ((isShort ? Math.min(1368, 890 + tall / 2) : 915) - top) / unit };
};
/** Draws on the page behind the scene, but in the units and at the place of the object's board. */
const OnPage: React.FC<{ board: { x: number; y: number; unit: number }; opacity: number; children: React.ReactNode }> = ({ board, opacity, children }) => (
  <Full opacity={opacity}><g transform={`translate(${fine(board.x)} ${fine(board.y)}) scale(${board.unit.toFixed(4)})`}>{children}</g></Full>
);
const VINE = { deep: "#155F3C", dark: "#238452", mid: "#3FAE68", light: "#9FE0A4" };
const FLOWER = [{ rim: "#2D5FE3", mid: "#6C9BFF", dark: "#1B3A9E" }, { rim: "#C22F9B", mid: "#F07BCB", dark: "#7C1465" }];
const CLAY = { dark: "#A8452A", mid: "#D2693F", light: "#F0A077" };
const WOOD = { top: "#E9BE86", front: "#C98E54", dark: "#8A5527", light: "#F7DDB4" };

/** Turns, scales and moves the points of a drawing, so that many leaves can share one path. Local x runs along the leaf. */
const placed = (x: number, y: number, angle: number, long: number, wide: number) => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return (points: readonly Dot[]) => points.map(([a, b]) => `${fine(x + a * long * c - b * wide * s)} ${fine(y + a * long * s + b * wide * c)}`);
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
    paths.stalk += `M${fine(x)} ${fine(y)}Q${fine((x + stalkX) / 2 - Math.sin(angle) * side * 1.5)} ${fine((y + stalkY) / 2 + Math.cos(angle) * side * 1.5)} ${fine(stalkX)} ${fine(stalkY)}`;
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
  const grown = springTo(age, 0.12);
  if (grown <= 0.03) return null;
  const opened = springTo(age - 26, 0.1);
  const nod = Math.sin(t / 19 + x) * 2.4;
  const wide = 17 * opened;
  const twist = (1 - opened) * 1.9;
  const disc = (k: number, u = 0) => closed(range(40).map((i): Dot => { const a = (i / 40) * Math.PI * 2; const r = wide * k * (1 + 0.045 * Math.cos(5 * a) + 0.012 * Math.cos(10 * a)); return [26 + Math.sin(a + twist) * r * 0.8 + u, Math.cos(a + twist) * r]; }));
  const rays = range(5).map((i) => { const a = (i / 5) * Math.PI * 2; const at = (turn: number, k: number): Dot => [26 + Math.sin(a + turn + twist * k) * wide * k * 0.8, Math.cos(a + turn + twist * k) * wide * k]; return closed([at(0, 0.2), at(-0.16, 0.55), at(-0.07, 0.97), at(0.07, 0.97), at(0.16, 0.55)]); }).join("");
  const folds = range(5).map((i) => { const a = ((i + 0.5) / 5) * Math.PI * 2; return `M${fine(26 + Math.sin(a + twist) * wide * 0.34)} ${fine(Math.cos(a + twist) * wide * 0.42)}L${fine(26 + Math.sin(a + twist) * wide * 0.7)} ${fine(Math.cos(a + twist) * wide * 0.86)}`; }).join("");
  const throat = Math.max(2.2, wide * 0.42);
  const shown = soft(opened, 0.02, 0.24); // the flower comes out of its bud, one melts into the other
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine((angle * 180) / Math.PI + nod)}) scale(${(size * (0.3 + 0.7 * grown)).toFixed(3)})`}>
      <path d="M0 0Q4 -2 8 0" fill="none" stroke={INK} strokeWidth="5" /><path d="M0 0Q4 -2 8 0" fill="none" stroke={VINE.mid} strokeWidth="2.4" />
      {opened < 0.45 && (
        <g opacity={fine(1 - soft(opened, 0.16, 0.45))} transform={`scale(${(1 - 0.5 * opened).toFixed(2)} ${(1 + 0.4 * opened).toFixed(2)})`}>
          <path d="M9 0C12 -6 22 -6 36 0C22 6 12 6 9 0Z" fill={color.mid} stroke={INK} strokeWidth={line} />
          <path d="M13 4Q16 0 19 -4.4M19 4.6Q22 0 25 -3.4M25 3.4Q27.5 0 30 -1.8" fill="none" stroke={color.rim} strokeWidth="2.2" /><path d="M14 -3Q20 -4.6 27 -2.6" fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.8" />
        </g>
      )}
      {opened > 0.02 && (
        <g opacity={fine(shown)}>
          <path d={`M9 -2.6Q18 -3 26 ${fine(-wide * 0.8)}L26 ${fine(wide * 0.8)}Q18 3 9 2.6Z`} fill={color.mid} stroke={INK} strokeWidth={line} />
          <path d={`M9 0.4Q18 1 26 ${fine(wide * 0.8)}Q18 3 9 2.6Z`} fill={color.dark} opacity="0.35" />
        </g>
      )}
      <path d="M6 -4.4L16 -4.6L11.4 -1.2L17.4 0L11.4 1.4L15.6 5L6 4.4Q4 0 6 -4.4Z" fill={VINE.dark} stroke={INK} strokeWidth={line * 0.8} />
      {opened > 0.02 && (
        <g opacity={fine(shown)}>
          <path d={disc(1, -2)} fill={color.dark} stroke={INK} strokeWidth={line} />
          <path d={disc(1)} fill={color.rim} stroke={INK} strokeWidth={line} />
          <path d={disc(0.74)} fill={color.mid} opacity="0.55" />
          <path d={rays} fill="#fff" opacity="0.62" /><path d={folds} fill="none" stroke={color.dark} strokeWidth="1" opacity="0.55" />
          <ellipse cx="26" rx={fine(throat * 0.8)} ry={fine(throat)} fill="#FFF7DC" /><ellipse cx="25" rx={fine(throat * 0.42)} ry={fine(throat * 0.55)} fill="#FFD05A" />
          <circle cx="24.6" r={fine(throat * 0.22)} fill="#fff" stroke="#B87A12" strokeWidth="0.7" />
        </g>
      )}
    </g>
  );
};

/** A clay pot full of soil. It lands with a hop and some crumbs jump out. */
const Pot: React.FC<{ x: number; y: number; k: number; t: number; id: string }> = ({ x, y, k, t, id }) => {
  const crumbs = range(7).map((i) => { const age = (t - POUR.from - 3 - i * 3.4) * 0.6; const up = mix(1, 1.8, pick(i, "crumb-up")); const fall = up * age - 0.1 * age * age; return age < 0 || fall < -14 ? "" : ring((pick(i, "crumb-x") * 2 - 1) * 24 + (pick(i, "crumb-v") - 0.5) * age * 1.3, -72 - fall, 1.5 * soft(age, 0, 4) * soft(fall, -14, -2), 0.8); }).join("");
  const wet = soft(t, POUR.from + 4, POUR.to + 10);
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(3)})`}>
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
/** A zinc watering can right of a pot: it is tipped over the soil, pours through its rose (the water falls `drop`) and is put down again. */
const Can: React.FC<{ x: number; y: number; k: number; t: number; drop: number }> = ({ x, y, k, t, drop }) => {
  const { up, tilt } = canAt(t);
  // five jets from the rose; every piece of water falls on its own, at half its true speed
  const water = range(65).map((i) => { const jet = i % 5; const age = Math.floor(i / 5) + ((t * 0.5 + jet * 0.19) % 1); const born = t - age / 0.5; if (born < POUR.from || born > POUR.to) return ""; const fall = 0.21 * age * age + age * 0.5; const long = (1.4 + age * 0.3) * soft(age, 0, 1.5) * soft(born, POUR.from, POUR.from + 4) * (1 - soft(born, POUR.to - 8, POUR.to)); return fall > drop - jet * 2 || long < 0.1 ? "" : `M${fine(-86 - jet * 2.6 - age * 1.25)} ${fine(-113 + jet * 3.4 + fall)}l-0.6 ${fine(Math.min(long, Math.max(0.1, drop - jet * 2 - fall)))}`; }).join("");
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(3)})`}>
      <ellipse cx="2" cy="1" rx={fine(34 - 8 * up)} ry="6" fill={WOOD.dark} opacity={(0.45 - 0.28 * up).toFixed(2)} />
      <path d={water} stroke={INK} strokeWidth="3.3" /><path d={water} stroke="#8CC8FF" strokeWidth="1.8" />
      <g transform={`translate(${fine(-30 * up)} ${fine(-92 * up)}) rotate(${fine(-32 * tilt)} 0 -24)`} stroke={INK} strokeWidth="2.4">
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
  const grain = range(9).map((i) => { const y = mix(face + 8, foot, (i + 0.5) / 9); const x = left + pick(i, "wood-x") * half * 1.5; const long = mix(40, 150, pick(i, "wood-long")); return `M${fine(x)} ${fine(y)}q${fine(long * 0.3)} ${fine((pick(i, "wood-bend") - 0.5) * 6)} ${fine(long)} 0`; }).join("");
  return (
    <g transform={`translate(0 ${fine((1 - rise) * (foot - top + 20))})`}>
      <path d={`M${left} ${fine(top - 9)}H${right}V${fine(face)}H${left}Z`} fill={WOOD.top} /><path d={`M${left} ${fine(top - 9)}H${right}`} stroke={INK} strokeWidth="2.6" />
      <path d={range(7).map((i) => `M${fine(left + (i + pick(i, "top-x")) * half * 0.29)} ${fine(top - 5 + (i % 3) * 7)}h${fine(30 + 50 * pick(i, "top-long"))}`).join("")} stroke={WOOD.front} strokeWidth="1.8" /><path d={`M${left} ${fine(top - 6.4)}H${right}`} stroke={WOOD.light} strokeWidth="2.4" />
      <path d={`M${left} ${fine(face)}H${right}V${fine(foot + 24)}H${left}Z`} fill={WOOD.front} stroke={INK} strokeWidth="2.6" />
      <path d={grain} fill="none" stroke={WOOD.dark} strokeWidth="1.7" opacity="0.6" /><path d={`M${left} ${fine(face + 4)}H${right}`} stroke={WOOD.dark} strokeWidth="4" opacity="0.4" />
      <path d={range(4).map((i) => `M${fine(left + half * (0.36 + i * 0.44))} ${fine(face)}V${fine(foot + 24)}`).join("")} stroke={INK} strokeWidth="1.8" />
      <path d={range(4).map((i) => ring(left + half * (0.36 + i * 0.44) - 8, face + 11, 1.9, 1) + ring(left + half * (0.36 + i * 0.44) + 8, face + 11, 1.9, 1)).join("")} fill="#5B6475" stroke={INK} strokeWidth="1" />
    </g>
  );
};
const Ladybird: React.FC<{ q: StemDot; k: number; t: number; walks: number }> = ({ q, k, t, walks }) => {
  const step = Math.sin(t * 0.6) * 1.6 * walks;
  return (
    <g transform={`translate(${fine(q.x + Math.sin(q.angle) * 3 * k)} ${fine(q.y - Math.cos(q.angle) * 3 * k)}) rotate(${fine((q.angle * 180) / Math.PI)}) scale(${(1.05 * k).toFixed(2)})`} stroke={INK} strokeWidth="1.5">
      <path d={`M-4 -5L${fine(-6 + step)} -9M0 -6L${fine(-step)} -10M4 -5L${fine(6 + step)} -9M-4 5L${fine(-6 - step)} 9M0 6L${fine(step)} 10M4 5L${fine(6 - step)} 9M9 -2L13 -5M9 2L13 5`} fill="none" />
      <circle cx="7.4" r="4" fill={INK} /><ellipse rx="8" ry="6.8" fill="#E2312B" /><path d="M-8 0H7.6" />
      <path d={[[-3.6, -3.4], [1.6, -4.2], [-1, 3.6], [3.4, 3], [-5, 2.4], [4.6, -2.4]].map(([x, y]) => ring(x, y, 1.25, 1)).join("")} fill={INK} stroke="none" /><path d="M-4 -5Q0 -6.4 3 -5.2" fill="none" stroke="#fff" strokeWidth="1.1" opacity="0.8" /><path d="M8.4 -2.4h0.1M8.4 2.4h0.1" stroke="#fff" strokeWidth="1.8" />
    </g>
  );
};

/** Stems, leaves and flowers of some shoots, in front of the object or behind it. */
const Shoots: React.FC<{ shoots: Shoot[]; isShort: boolean; isFront: boolean; k: number; t: number }> = ({ shoots, isShort, isFront, k, t }) => {
  const line = 1.5;
  const thick = mix(1, k, 0.5);
  return (
    <>
      {shoots.map((shoot, s) => {
        const { way, from, to, path } = shoot;
        const stem = stemAt(shoot, t);
        const flowers = FLOWERS[isShort ? "short" : "long"].flatMap(([on, at, big, color, side]) => {
          const q = on === s && at >= from && at < to ? stem[Math.round(((at - from) / (to - from)) * (path.length - 1))] : undefined;
          return q && q.isFront === isFront ? [{ at, x: q.x, y: q.y, angle: q.angle + side * 1.05, size: big * (from ? 1.12 : k), color: FLOWER[color], age: t - passedAt(at) - 12 }] : [];
        });
        return (
          <g key={way}>
            <Stem stem={stem} isFront={isFront} k={thick} line={line} />
            <Leaves leaves={leavesAt(shoot, t).filter((leaf) => leaf.isFront === isFront)} k={thick} line={line} />
            {flowers.map(({ at, ...flower }) => <Trumpet key={at} {...flower} t={t} line={line * 1.1} />)}
          </g>
        );
      })}
    </>
  );
};
/** A pot is watered; two shoots of a morning glory climb past the words to the object. On 16:9 there are two pots with canes. */
const VineClimb: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, k, half, foot, wordsTop, wordsEnd, board } = pageOf(zone, W, H, u);
  const table = foot - (isShort ? 44 : 20) * k;
  const potSize = k * (isShort ? 1.12 : 0.76);
  const pots = isShort ? [100] : [100 - half + 47 * k, 100 + half - 47 * k];
  const climbs = climbsOf({ isShort, k, pots, soil: table - 71 * potSize, wordsTop, wordsEnd, edge: half - 15 * k });
  const beetle = beetleAt(t);
  const stem = beetle && stemAt(climbs[1], t);
  const [near, next] = stem && beetle ? [stem[Math.floor(beetle.at)], stem[Math.floor(beetle.at) + 1]] : [];
  const walker = near && next && beetle && { ...near, x: mix(near.x, next.x, beetle.at % 1), y: mix(near.y, next.y, beetle.at % 1), angle: mix(near.angle, next.angle, beetle.at % 1) };
  const rise = springTo(t + 2, 0.15);
  return (
    <OnPage board={board} opacity={seen}>
      <Table half={half} top={table} foot={foot} rise={rise} />
      {!isShort && pots.map((pot, i) => {
        const way = i ? 1 : -1;
        const cord = open(range(16).map((q) => cordAt(pot, way, q / 15)));
        const cane = `M${fine(pot)} ${fine(table - 40)}L${fine(pot + way * CANE.lean)} ${CANE.top - 10}`;
        return <g key={pot} fill="none" opacity={soft(t, 0, 20)}><path d={cord} stroke={INK} strokeWidth="3.4" /><path d={cord} stroke={WOOD.top} strokeWidth="1.6" strokeDasharray="3 1.4" /><path d={cane} stroke={INK} strokeWidth="6.4" /><path d={cane} stroke={WOOD.top} strokeWidth="3.4" /><path d={cane} stroke={WOOD.dark} strokeWidth="3.4" strokeDasharray="1.4 30" /></g>;
      })}
      <g transform={`translate(0 ${fine((1 - rise) * 150 * k)})`}>
        {pots.map((pot, i) => <Pot key={pot} id={`${id}${i}`} x={pot} y={table} k={potSize} t={t} />)}
        {/* beside the words of a wide picture there is less room: a smaller can, closer to the pot */}
        <Can x={pots[0] + (isShort ? 108 : 91) * potSize} y={table + 5} k={potSize * (isShort ? 1 : 0.82)} t={t} drop={isShort ? 33 : 22} />
      </g>
      <Shoots shoots={climbs} isShort={isShort} isFront={false} k={k} t={t} />
      {walker && beetle && <Ladybird q={walker} k={k * beetle.seen} t={t} walks={beetle.walks} />}
    </OnPage>
  );
};
/** The shoots of `VineClimb` arrive at the object, wind round it in front and behind and open their flowers. */
export const VineGrow: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { isShort, k } = guessPage(size, W, H, fx.zone);
  const side = (isFront: boolean) => <Shoots shoots={screwsOf(isShort)} isShort={isShort} isFront={isFront} k={k} t={t} />;
  return <><OnObject size={size} opacity={seen} isBehind>{side(false)}</OnObject><OnObject size={size} opacity={seen}>{side(true)}</OnObject></>;
};

/* ------------------------------------------------------------------ GrassWind */
/** Three greens for one row: body of the blade, its shaded neighbours, the pale side it turns up when it bends. */
const TURF = [["#8CCB74", "#6DB765", "#DDF0A2"], ["#5DB968", "#419F59", "#C6EA94"], ["#43AE62", "#2E9152", "#BCE795"], ["#36A057", "#247D45", "#ACDF8C"]];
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
    paths.bodies[i % 3] += `M${fine(x - w)} ${fine(y)}Q${fine(x + cx - w * 0.9)} ${fine(y + cy - w * 0.3)} ${fine(x + tx)} ${fine(y + ty)}Q${fine(x + cx + w * 0.9)} ${fine(y + cy + w * 0.3)} ${fine(x + w)} ${fine(y)}Z`;
    // the tip is bent flat first, so the light starts there and runs down the blade
    const lit = Math.min(0.85, Math.max(0, (angle - 0.16) * 1.15));
    if (lit > 0.05) {
      const q = (s: number): Dot => [x + 2 * s * (1 - s) * cx + s * s * tx, y + 2 * s * (1 - s) * cy + s * s * ty];
      const from = 0.96 - lit;
      const [a, b, c] = [q(from), q((from + 0.96) / 2), q(0.96)];
      paths.pale += `M${fine(a[0])} ${fine(a[1])}Q${fine(2 * b[0] - (a[0] + c[0]) / 2)} ${fine(2 * b[1] - (a[1] + c[1]) / 2)} ${fine(c[0])} ${fine(c[1])}`;
    }
  });
  return paths;
};
const Blades: React.FC<{ blades: Blade[]; k: number; shade: number; line: number; broad: number; at: Parameters<typeof bladePaths>[2] }> = ({ blades, k, shade, line, broad, at }) => {
  const { bodies, pale } = bladePaths(blades, k, at);
  const [body, dark, light] = TURF[shade];
  return (
    <>
      {bodies.map((d, i) => d && <path key={i} d={d} fill={i === 1 ? dark : body} stroke={INK} strokeWidth={fine(line)} />)}
      {pale && <path d={pale} fill="none" stroke={light} strokeWidth={fine(k * broad * 0.4)} />}
    </>
  );
};
/** Heads of flowers; the end of the stem is at 0, 0, up is -y, about 50 wide. `push` = how hard the wind is on them. */
const Poppy: React.FC<{ push: number; t: number }> = ({ push, t }) => {
  const flap = 1 - 0.32 * push + 0.05 * Math.sin(t * 0.26) * push;
  return (
    <g stroke={INK} strokeWidth="2">
      <path d="M0 2C-22 -2 -29 -28 -12 -36C-4 -40 1 -34 5 -37C14 -41 28 -30 24 -15C21 -5 10 2 0 2Z" fill="#C9271F" />
      <path d="M-11 -32Q-9 -20 -4 -12M12 -33Q10 -22 5 -12M1 -33V-14" fill="none" stroke="#8E130F" strokeWidth="1.4" />
      <path d="M0 3C-13 8 -36 0 -34 -17C-32 -29 -17 -29 -9 -19C-4 -13 -2 -6 0 3Z" fill="#E43A2C" /><path d="M0 3C13 8 36 0 34 -16C32 -28 18 -30 9 -19C4 -13 2 -6 0 3Z" fill="#D42F24" />
      <path d="M-8 -12C-13 -15 -14 -8 -7 -4M8 -12C13 -15 14 -8 7 -4" fill="#23121C" stroke="none" />
      <ellipse cy="-13" rx="12" ry="8" fill="#23121C" stroke="none" /><path d={range(13).map((i) => { const a = (i / 13) * Math.PI * 2; return `M0 -13l${fine(Math.cos(a) * 13)} ${fine(Math.sin(a) * 9)}`; }).join("")} stroke="#7D5BA6" strokeWidth="1.5" strokeDasharray="0 9.5 2.4 9" />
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
const floretsOf = (count: number, long: number, squash: number, offset: number) => range(count).map((i) => { const a = ((i + offset) / count) * Math.PI * 2; return `M${FLORET.map(([x, y]) => { const [px, py] = [x * Math.min(1, long * 1.1), y * long]; return `${fine(px * Math.cos(a) - py * Math.sin(a))} ${fine((px * Math.sin(a) + py * Math.cos(a)) * squash)}`; }).join("L")}Z`; }).join("");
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
const TornPetals: React.FC<{ petals: { x: number; y: number; turn: number; face: number; size: number; color: string; seen: number }[]; line: number }> = ({ petals, line }) => (
  <>
    {petals.map(({ x, y, turn, face, size: full, color, seen }) => ({ x, y, turn, face, size: full * (0.15 + 0.85 * seen), color })).map(({ x, y, turn, face, size, color }, i) => (
      <g key={i} transform={`translate(${fine(x)} ${fine(y)}) rotate(${fine(turn)}) scale(${size.toFixed(3)} ${(size * (face < 0 ? Math.min(-0.1, face) : Math.max(0.1, face))).toFixed(3)})`}>
        <path d="M-9 5C-13 -5 -5 -12 2 -9C11 -10 14 0 8 6C3 10 -5 9 -9 5Z" fill={color} stroke={INK} strokeWidth={fine(line / size)} /><path d="M-6 4Q0 0 3 -7M-2 6Q4 2 8 -3" fill="none" stroke="#7E1712" strokeWidth="0.9" opacity="0.6" />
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
  const rise = springTo(t, 0.12);
  const ground = (row: number, x: number) => tall + (1 - rise) * (first + 60) - first * Math.max(0, 1 - row / (ROWS - 0.6)) ** 1.15 + 34 * (row / ROWS) + Math.sin(x / 210 + row * 1.7) * 9 - beside(x) * (isShort ? 26 : 60) * (1 - row / ROWS);
  // the wind blows to the right: what stands left of the words must not reach them when it is bent down
  const roomAt = (row: number, x: number, head: number) => {
    const below = ground(row, x) - low - (isShort ? 46 : 14);
    return Math.max(below, Math.min(mix(below, isShort ? 420 : 400, isShort ? beside(x) * 0.35 : beside(x)), x < wide / 2 ? (wide / 2 - half - x - head) * 1.3 : Infinity));
  };
  const highOf = (row: number, x: number, high: number, head = 0) => Math.min(high, Math.max(40, roomAt(row, x, head)));
  const sizeOf = (row: number) => mix(isShort ? 0.8 : 0.72, isShort ? 1.45 : 1.15, row / (ROWS - 1));
  const grow = (born: number) => springTo(t - born, 0.1);
  const push = (x: number) => Math.min(1, windAt(x, t));
  const plan = MEADOW[isShort ? "short" : "long"];
  const row = (r: number) => {
    const k = sizeOf(r);
    const count = Math.round((wide / 1080) * mix(35, 17, r / (ROWS - 1)) * (isLite ? 0.6 : 1));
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
    const stalks = [...ears, ...heads].map(({ x, y, rod: { middle: [mx, my], tip: [tx, ty] } }) => `M${fine(x)} ${fine(y)}Q${fine(x + 2 * mx - tx / 2)} ${fine(y + 2 * my - ty / 2)} ${fine(x + tx)} ${fine(y + ty)}`).join("");
    const rye = earPaths(ears.map(({ x, y, grown, rod: { tip, angle } }) => ({ x: x + tip[0], y: y + tip[1], angle, size: grown * (r ? 1.4 : 1.1) })));
    const hill = `M-60 ${fine(ground(r, -60) - 10)}${range(19).map((i) => { const x = -60 + ((wide + 120) * i) / 18; return `L${fine(x)} ${fine(ground(r, x) - 10)}`; }).join("")}L${wide + 60} ${tall + 60}L-60 ${tall + 60}Z`;
    const shade = Math.min(3, Math.floor(r * 0.8));
    return (
      <g key={r}>
        <path d={stalks} fill="none" stroke={INK} strokeWidth={fine(5.4 * k + 1)} /><path d={stalks} fill="none" stroke={r ? "#55AE5C" : "#C9CF6B"} strokeWidth={fine(2.6 * k)} />
        {rye.grains && <><path d={rye.awns} fill="none" stroke={EAR.dark} strokeWidth="1.5" /><path d={rye.grains} fill={EAR.body} stroke={INK} strokeWidth="1.7" /><path d={rye.light} stroke={EAR.light} strokeWidth="1.7" /></>}
        <path d={hill} fill={TURF[shade][1]} />
        <Blades blades={blades} k={k} shade={shade} line={1.2 + 0.7 * k} broad={BROAD.field} at={({ x, born }) => ({ y: ground(r, x) + deep(x), angle: bendAt("grass", x, t, wide), grown: grow(born + r * 2) })} />
        {heads.map(({ kind, x, y, size, grown, rod: { tip, angle } }, i) => { const HeadOf = HEADS[kind]; return grown > 0.3 && <g key={i} transform={`translate(${fine(x + tip[0])} ${fine(y + tip[1])}) rotate(${fine((angle * 180) / Math.PI + Math.sin(t / 20 + x) * 2)}) scale(${(size * springTo(t - 34 - i * 4 - r * 3, 0.16)).toFixed(3)})`}><HeadOf push={push(x + tip[0])} t={t} /></g>; })}
      </g>
    );
  };
  // each gust tears two petals off every poppy it passes
  const torn = plan.filter(([kind]) => kind === "poppy").flatMap(([, at, r, high], p) => range(3).flatMap((n) => range(2).flatMap((i) => {
    const x = at * wide;
    const age = t - GUST.first - n * GUST.every - x / FRONT - 14 - i * 9;
    const seed = p * 20 + n * 6 + i;
    if (age < 0) return [];
    const flown = tornAt(seed, age, mix(20, 90, pick(seed, "torn-lift")));
    const y = Math.max(low + 34 + 70 * pick(seed, "torn-low") + 9 * Math.sin(age / 16 + seed), ground(r, x) - highOf(r, x, high, 45) * 0.8 + flown.y);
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
            {r === 3 && <ellipse cx={fine(cloud)} cy={fine(tall - first * 0.3)} rx={fine(wide * 0.36)} ry={fine(first * 0.42)} fill={`url(#${id}c)`} />}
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
  const { unit } = guessPage(size, W, H, fx.zone);
  const wide = W / u;
  const pageX = (x: number) => wide / 2 + (x - 100) * unit;
  const rise = springTo(t, 0.16);
  const grow = (born: number) => springTo(t - 6 - born, 0.12);
  const top = (x: number) => SOD.top - 3 * Math.sqrt(Math.max(0, 1 - ((x - 100) / 124) ** 2));
  const at = ({ x, born }: Blade) => ({ y: top(x) + 3, angle: bendAt("grass", pageX(x), t, wide), grown: grow(born) });
  const tuft = (blade: Blade, high: number): Blade => ({ ...blade, wide: blade.wide * BROAD.sod, high: blade.high * high * (1 + 0.7 * ramp(Math.abs(blade.x - 100), 70, 118)) });
  const earth = soilOf(20);
  const roots = range(9).map((i) => { const x = mix(4, 196, (i + pick(i, "root")) / 9); const y = SOD.top + 14; const sway = Math.sin(t / 22 + i) * 0.9 + bendAt("grass", pageX(x), t, wide) * 2.4; return `M${fine(x)} ${fine(y)}q${fine(sway * 0.3 + 1)} 4 ${fine(sway)} ${fine(7 + 4 * pick(i, "root-long"))}`; }).join("");
  // a gust loosens some crumbs of earth; they fall and are gone before the words
  const crumbs = range(12).flatMap((i) => { const x = mix(0, 200, pick(i, "sod-crumb")); const age = t - GUST.first - pageX(x) / FRONT - 14 - (i % 4) * 7; const since = age % GUST.every; const y = SOD.top + 17 + 0.03 * since * since; return age < 0 || y > SOD.top + 34 ? [] : [ring(x + since * 0.4, y, (1.1 + pick(i, "crumb-r")) * soft(since, 0, 9) * (1 - soft(y, SOD.top + 24, SOD.top + 34)), 0.85)]; }).join("");
  const torn = range(3).flatMap((n) => SOD_FLOWERS.filter(([kind]) => kind === "poppy").flatMap(([, x, high], p) => range(2).flatMap((i) => {
    const age = t - GUST.first - n * GUST.every - pageX(x) / FRONT - 15 - i * 10;
    if (age < 0) return [];
    const seed = 70 + n * 4 + p * 2 + i;
    const flown = tornAt(seed, age, 90 + 130 * pick(seed, "torn-lift"));
    const px = x + 10 + flown.x / unit;
    return pageX(px) > wide + 40 ? [] : [{ ...flown, x: px, y: SOD.top - high + flown.y / unit, size: 0.44, color: i ? "#F4533F" : "#D42F24" }];
  })));
  const stalks = SOD_FLOWERS.map(([, x, high], i) => { const { middle: [mx, my], tip: [tx, ty] } = rodOf(high * Math.max(0, grow(i * 3)), bendAt("flower", pageX(x), t, wide) + (i % 2 ? 0.06 : -0.08)); return { x: x + tx, y: top(x) + ty, d: `M${x} ${fine(top(x) + 2)}Q${fine(x + 2 * mx - tx / 2)} ${fine(top(x) + 2 * my - ty / 2)} ${fine(x + tx)} ${fine(top(x) + ty)}` }; });
  const drop = `translate(0 ${fine((1 - rise) * 8)})`;
  return (
    <>
      <OnObject size={size} opacity={Math.min(seen, soft(t, 0, 18))} isBehind>
        <g transform={drop}>
          <path d={roots} fill="none" stroke={INK} strokeWidth="2.6" /><path d={roots} fill="none" stroke="#C79A6B" strokeWidth="1.1" />
          <path d={`${open(earth)}L${SOD.right} ${SOD.top}L${SOD.left} ${SOD.top}Z`} fill="#8A5A34" stroke={INK} strokeWidth="2.6" />
          <path d={`${open(soilOf(11))}L${SOD.right - 6} ${SOD.top}L${SOD.left + 6} ${SOD.top}Z`} fill="#5E3A20" />
          <path d={range(15).map((i) => ring(mix(6, 194, pick(i, "stone-x")), SOD.top + 6 + 9 * pick(i, "stone-y"), 1.2 + 1.9 * pick(i, "stone-r"), 0.7)).join("")} fill="#C9A47C" stroke={INK} strokeWidth="0.9" />
          <path d={crumbs} fill="#8A5A34" stroke={INK} strokeWidth="0.9" />
          <path d={`M${SOD.left} ${SOD.top + 3}Q100 ${SOD.top - 9} ${SOD.right} ${SOD.top + 3}Q100 ${SOD.top + 13} ${SOD.left} ${SOD.top + 3}Z`} fill={TURF[1][1]} stroke={INK} strokeWidth="2.2" />
          <Blades blades={rowOf(20, 46, -18, 218, 1).map((blade) => tuft(blade, 24))} k={1} shade={1} line={1.2} broad={BROAD.sod} at={at} />
          <path d={stalks.map(({ d }) => d).join("")} fill="none" stroke={INK} strokeWidth="3" /><path d={stalks.map(({ d }) => d).join("")} fill="none" stroke={VINE.mid} strokeWidth="1.4" />
          {SOD_FLOWERS.map(([kind, x, , big, born], i) => { const HeadOf = HEADS[kind]; const bend = bendAt("flower", pageX(x), t, wide); const s = big * springTo(t - born, 0.16); return s > 0.02 && <g key={x} transform={`translate(${fine(stalks[i].x)} ${fine(stalks[i].y)}) rotate(${fine((bend * 180) / Math.PI)}) scale(${s.toFixed(3)})`}><HeadOf push={Math.min(1, windAt(pageX(x), t))} t={t} /></g>; })}
        </g>
      </OnObject>
      <OnObject size={size} opacity={Math.min(seen, soft(t, 0, 18))}>
        <g transform={drop}><Blades blades={rowOf(21, 40, -20, 220, 1).map((blade) => tuft(blade, 10))} k={1} shade={2} line={1.2} broad={BROAD.sod} at={(blade) => ({ ...at(blade), y: SOD.top + 6 - 3 * Math.abs((blade.x - 100) / 124) })} /></g>
        <TornPetals petals={torn} line={1.3} />
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ Dandelion */
const DOWN = { hair: "#5A6D9B", near: "#7284B4", far: "#C3CFE6", fan: "#DCE7F8", husk: "#7A4A28" };
const SUN = ["#F0A000", "#FFB80F", "#FFC93A", "#FFE066"];

type Umbrella = { x: number; y: number; tilt: number; size: number; opened: number };
/** Seeds with their umbrellas in shared paths. The place is the lower end of the grain; up is -y before it tilts. */
const seedPaths = (seeds: Umbrella[], hairs: number) => {
  const paths = { fan: "", hair: "", beak: "", husk: "", light: "" };
  for (const { x, y, tilt, size, opened } of seeds) {
    const at = placed(x, y, tilt - Math.PI / 2, size, size);
    const [neck, wide, high] = [24, 15.5 * opened + 1.5, mix(13, 7, opened)];
    const rim = range(hairs).map((i): Dot => { const a = (i / hairs) * Math.PI * 2 + 0.2; return [neck + high + Math.sin(a) * 3.4 * opened, Math.cos(a) * wide]; });
    const [n0] = at([[neck, 0]]);
    const ends = at(rim);
    const bows = at(rim.map(([a, b]): Dot => [neck + (a - neck) * 0.35, b * 0.62]));
    paths.fan += `M${n0}Q${at([[neck + 1, -wide * 0.7]])[0]} ${at([[neck + high, -wide]])[0]}Q${at([[neck + high + 5.4 * opened, 0]])[0]} ${at([[neck + high, wide]])[0]}Q${at([[neck + 1, wide * 0.7]])[0]} ${n0}Z`;
    paths.hair += ends.map((end, i) => `M${n0}Q${bows[i]} ${end}`).join("");
    const body = at([[7, 0], [neck, 0], [0, 0], [2, -2.6], [7, -2.2], [9, 0], [7, 2.2], [2, 2.6], [2, -0.6], [6.4, -0.6]]);
    paths.beak += `M${body[0]}L${body[1]}`;
    paths.husk += `M${body[2]}C${body[3]} ${body[4]} ${body[5]}C${body[6]} ${body[7]} ${body[2]}Z`;
    paths.light += `M${body[8]}L${body[9]}`;
  }
  return paths;
};
const FlyingSeeds: React.FC<{ seeds: Flight[]; line: number }> = ({ seeds, line }) => {
  const { fan, hair, beak, husk, light } = seedPaths(seeds.map((seed) => ({ ...seed, opened: 1 })), 13);
  return fan ? (
    <g fill="none">
      <path d={fan} fill={DOWN.fan} fillOpacity="0.82" /><path d={hair} stroke={DOWN.hair} strokeWidth={fine(line * 0.75)} />
      <path d={beak} stroke={INK} strokeWidth={fine(line * 1.2)} /><path d={husk} fill={DOWN.husk} stroke={INK} strokeWidth={fine(line)} /><path d={light} stroke="#D9A36B" strokeWidth={fine(line * 0.7)} />
    </g>
  ) : null;
};
/** One toothed leaf of the rosette, along x, 60 long: its teeth point back to the root. */
const TOOTHED: Dot[] = [[0, -1.6], [8, -2], [7, -6], [15, -2.6], [13, -9], [23, -3.4], [21, -12], [33, -4], [31, -13], [43, -5], [43, -11.5], [52, -8], [61, 0]];
const toothedAt = (x: number, y: number, angle: number, long: number, wide: number) => {
  const at = placed(x, y, angle, long, wide);
  return { d: `M${at([...TOOTHED, ...[...TOOTHED].reverse().slice(1).map(([a, b]): Dot => [a + 1.5, -b])]).join("L")}Z`, rib: `M${at([[2, 0], [56, 0]]).join("L")}` };
};
/** The yellow flower from the side: four rings of narrow petals, each with a notched end; closed it is a green cone. */
const YellowHead: React.FC<{ opened: number; line: number }> = ({ opened, line }) => {
  const rings = range(4).map((r) => {
    const count = 17 - r * 2;
    const far = (30 - r * 6.2) * opened + 2.5;
    return range(count).map((i) => {
      const a = ((i + r * 0.4) / count) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const lift = 6 + r * 3.4 + (1 - opened) * 21;
      const tip = (k: number, turn: number): Dot => [Math.cos(a + turn) * far * k, Math.sin(a + turn) * far * k * 0.44 - lift];
      const foot: Dot[] = [[c * 3 - s * 1.6, s * 1.3 - 6], [c * 3 + s * 1.6, s * 1.3 - 6]];
      return closed([foot[0], tip(0.97, 0.13), tip(1.03, 0.05), tip(0.95, 0), tip(1.03, -0.05), tip(0.97, -0.13), foot[1]]);
    }).join("");
  });
  return (
    <g stroke={INK} strokeLinejoin="round">
      <path d="M-7 -8Q-11 -3 -15 3Q-7 3 -4 -1Q-3 4 0 6Q3 4 4 -1Q7 3 15 3Q11 -3 7 -8Z" fill={VINE.dark} strokeWidth={line} />
      <path d={rings.join("")} fill={INK} strokeWidth={line * 2} />
      {rings.map((d, r) => <path key={r} d={d} fill={SUN[r]} stroke="#A35A00" strokeWidth={line * 0.4} />)}
      <ellipse cy={fine(-17 - 14 * (1 - opened))} rx={fine(9 * opened)} ry={fine(5 * opened)} fill={SUN[3]} stroke="#A35A00" strokeWidth={line * 0.4} />
      {opened > 0.4 && <path d={range(9).map((i) => { const a = i * 2.4; const r = 1.9 * Math.sqrt(i) * opened; return `M${fine(Math.cos(a) * r)} ${fine(Math.sin(a) * r * 0.6 - 17)}q1.6 -3 3.4 -1.4`; }).join("")} fill="none" stroke="#C77A00" strokeWidth={line * 0.6} />}
      {opened < 0.75 && <path d={`M-7 2C${fine(-13 - 3 * opened)} -6 -8 ${fine(-23 * (1 - opened * 0.7))} -4 ${fine(-28 * (1 - opened * 0.7))}L0 ${fine(-24 * (1 - opened * 0.7))}L4 ${fine(-28 * (1 - opened * 0.7))}C8 ${fine(-23 * (1 - opened * 0.7))} ${fine(13 + 3 * opened)} -6 7 2Q0 6 -7 2Z`} fill={VINE.mid} strokeWidth={line} opacity={ramp(0.75 - opened, 0, 0.15).toFixed(2)} />}
      {opened < 0.6 && <path d="M-3.4 1Q-6 -10 -3 -21M3.4 1Q6 -10 3 -21M0 2V-19" fill="none" stroke={VINE.deep} strokeWidth={line * 0.8} opacity={ramp(0.6 - opened, 0, 0.2).toFixed(2)} />}
    </g>
  );
};
/** The ball of seeds; `isHeld` tells which are still there. Behind and in front of the round base in two layers. */
const SeedBall: React.FC<{ id: string; opened: number; radius: number; turn: number; isHeld: (i: number) => boolean; line: number }> = ({ id, opened, radius, turn, isHeld, line }) => {
  const held = pointsAt(opened, turn).map((q, i) => ({ q, i })).filter(({ i }) => isHeld(i));
  const layer = (isNear: boolean) => {
    const paths = { hair: "", beak: "", husk: "" };
    for (const { q: [x, up, z] } of held) {
      if (z > 0 !== isNear) continue;
      const [cx, cy] = [x, -up];
      const [neck, end] = [radius * 0.7, radius * 0.93];
      paths.husk += `M${fine(cx * 7)} ${fine(cy * 7)}L${fine(cx * 13)} ${fine(cy * 13)}`;
      paths.beak += `M${fine(cx * 13)} ${fine(cy * 13)}L${fine(cx * neck)} ${fine(cy * neck)}`;
      // the umbrella: a small circle across the direction of the seed, seen at a slant
      const flat = Math.hypot(cx, cy) || 1;
      const [ax, ay] = [-cy / flat, cx / flat]; // across on the picture
      const [bx, by] = [(cx / flat) * z, (cy / flat) * z]; // the other way across, foreshortened
      const wide = radius * 0.26 * mix(0.15, 1, opened);
      paths.hair += range(8).map((h) => { const a = (h / 8) * Math.PI * 2 + 0.3; const [u, v] = [Math.cos(a) * wide, Math.sin(a) * wide]; return `M${fine(cx * neck)} ${fine(cy * neck)}Q${fine(cx * neck * 1.06 + (ax * u + bx * v) * 0.7)} ${fine(cy * neck * 1.06 + (ay * u + by * v) * 0.7)} ${fine(cx * end + ax * u + bx * v)} ${fine(cy * end + ay * u + by * v)}`; }).join("");
    }
    return paths;
  };
  const [far, near] = [layer(false), layer(true)];
  const full = held.length / SEEDS;
  return (
    <g fill="none">
      <defs><radialGradient id={id} cx="0.4" cy="0.34"><stop offset="0" stopColor="#fff" /><stop offset="0.62" stopColor="#E3EBFA" /><stop offset="0.86" stopColor="#C4D3EE" stopOpacity="0.8" /><stop offset="1" stopColor="#C4D3EE" stopOpacity="0" /></radialGradient></defs>
      <circle r={fine(radius * mix(0.35, 1.02, opened))} cy={fine(-radius * 0.5 * (1 - opened))} fill={`url(#${id})`} opacity={(0.85 * full * opened).toFixed(2)} />
      <path d={far.beak} stroke={DOWN.far} strokeWidth={line * 0.6} /><path d={far.hair} stroke={DOWN.far} strokeWidth={line * 0.6} />
      <path d="M-5 6Q-13 9 -17 17Q-7 16 -3 9ZM5 6Q13 9 17 17Q7 16 3 9ZM-3 8Q-4 15 0 21Q4 15 3 8Z" fill={VINE.dark} stroke={INK} strokeWidth={line} />
      <circle r="8.4" fill="#EAF2D0" stroke={INK} strokeWidth={line} /><path d={range(14).map((i) => ring(Math.cos(i * 2.4) * 1.9 * Math.sqrt(i), Math.sin(i * 2.4) * 1.9 * Math.sqrt(i), 0.75, 1)).join("")} fill="#8FA35A" />
      <path d={far.husk + near.husk} stroke={DOWN.husk} strokeWidth={line * 1.7} />
      <path d={near.beak} stroke={DOWN.near} strokeWidth={line * 0.5} /><path d={near.hair} stroke={DOWN.near} strokeWidth={line * 0.52} />
    </g>
  );
};
const ROSETTE = [[-0.12, 1], [-3.02, 0.96], [-0.55, 0.9], [-2.62, 0.88], [0.16, 0.8], [2.98, 0.82], [-1.0, 0.66], [-2.1, 0.68]];
const Rosette: React.FC<{ x: number; y: number; k: number; grown: number; line: number; t: number }> = ({ x, y, k, grown, line, t }) => {
  const leaves = ROSETTE.map(([angle, long], i) => toothedAt(x, y, angle + Math.sin(t / 21 + i) * 0.03, k * long * Math.max(0.02, grown), k * long * 0.95 * Math.max(0.02, grown)));
  return (
    <>
      {[0, 1].map((g) => <path key={g} d={leaves.filter((_, i) => i % 2 === g).map(({ d }) => d).join("")} fill={g ? VINE.mid : VINE.dark} stroke={INK} strokeWidth={line} />)}
      <path d={leaves.map(({ rib }) => rib).join("")} fill="none" stroke="#D8B7A6" strokeWidth={line} />
    </>
  );
};
/** Clover between the grass. */
const clovers = (places: readonly Dot[], k: number) => places.map(([x, y]) => range(3).map((i) => { const at = placed(x, y - 5 * k, -Math.PI / 2 + (i - 1) * 2.05, k, k); const q = at([[0, 0], [2, -4.4], [7.6, -4.6], [6.4, 0], [7.6, 4.6], [2, 4.4]]); return `M${q[0]}C${q[1]} ${q[2]} ${q[3]}C${q[4]} ${q[5]} ${q[0]}Z`; }).join("")).join("");

/** A snail on the lawn: waves run through its foot, each pushes it on a little. */
const Snail: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => {
  const stretch = Math.sin(t / 15) * 1.4;
  const feel = Math.sin(t / 22) * 1.6;
  const coil = range(34).map((i): Dot => { const a = i * 0.42 + 2.4; const r = 10.4 * (1 - i / 36); return [-2 + Math.cos(a) * r, -13 + Math.sin(a) * r]; });
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="1.9">
      <path d={`M${fine(18 + stretch)} -11L${fine(21 + stretch + feel)} -20M${fine(21 + stretch)} -10L${fine(26 + stretch + feel * 0.6)} -17`} fill="none" />
      <path d={`${ring(21 + stretch + feel, -20.6, 1.3, 1)}${ring(26 + stretch + feel * 0.6, -17.6, 1.3, 1)}`} fill={INK} stroke="none" />
      <path d={`M${fine(-19 - stretch)} 0Q-13 -5 -4 -5H8Q12 -14 ${fine(18 + stretch)} -12Q${fine(25 + stretch)} -10 ${fine(22 + stretch)} -4Q${fine(20 + stretch)} 0 14 0Z`} fill="#E8C39A" />
      <circle cx="-2" cy="-13" r="11.6" fill="#D98A4A" /><path d="M-13.4 -11A11.6 11.6 0 0 0 9.2 -10Q3 -4 -4 -4.6T-13.4 -11Z" fill="#A85A2A" stroke="none" opacity="0.55" />
      <path d={open(coil)} fill="none" strokeWidth="1.7" /><path d="M-9.6 -18A9.4 9.4 0 0 1 -3 -22.4" fill="none" stroke="#FFE3C4" strokeWidth="1.9" />
      <path d="M-12 -1.6H12" stroke="#B98B5E" strokeWidth="1.3" strokeDasharray="2.6 2.4" strokeDashoffset={fine(-t * 0.3)} />
    </g>
  );
};

/** Two dandelions on the lawn below; `head` = where each ball is now, `held` = until when each of its seeds stays. */
const dandelionsAt = (t: number, { isShort, k, half, foot, wordsEnd }: Omit<Page, "wordsHalf" | "wordsTop">) => {
  const lawn = foot - (isShort ? 40 : 26) * k;
  const top = (x: number) => lawn + Math.sin(x / (46 * k)) * 3 * k;
  const free = lawn - wordsEnd;
  const radius = isShort ? Math.min(62 * k, free * 0.34) : 47 * k;
  const plants = [1, -1].map((side) => {
    const isYoung = side < 0;
    const life = lifeAt(t, isYoung);
    const high = (isShort ? free - radius - (isYoung ? 2 : 16) * k : (isYoung ? 235 : 215) * k) * life.stem * life.high;
    const wind = isShort ? side : -side; // outwards on a Short, towards the object on a wide picture
    const root = 100 + side * (isShort ? half * 0.48 : half - 41 * k);
    const rod = rodOf(Math.max(1, high), gustAt(t, side) * 0.24 * wind + Math.sin(t / 23 + side) * 0.025 - (isShort ? side * 0.1 : -side * 0.06));
    return { side, life, root, wind, rod, isYoung, head: [root + rod.tip[0], top(root) + rod.tip[1]] as Dot };
  });
  return { lawn, top, radius, plants };
};
/** All seeds in the air. `isNear` = they have reached the object and belong to its own drawing. */
const seedsInAir = (t: number, page: Omit<Page, "wordsHalf">, isLite: boolean) => dandelionsAt(t, page).plants.flatMap(({ side, wind, head }) => {
  const off = range(SEEDS).map((i) => ({ i, at: leavesOffAt(i, side, wind) })).filter(({ at }) => at < Infinity).sort((a, b) => a.at - b.at);
  return off.flatMap(({ i, at }, order) => {
    if (t < at || order % 3 === 2 || (isLite && order % 2)) return [];
    const [px, up] = pointsAt(1, side)[i];
    const flight = flightAt(i, order, side, [px, up], head, 13 * page.k, page, t - at, page.k * (page.isShort ? 0.98 : 0.92) * mix(0.85, 1.15, pick(i, "seed-size")));
    return flight ? [flight] : [];
  });
});
const leaning = (t: number, isShort: boolean, y: (x: number) => number, born = 0) => ({ x, born: own }: Blade) => ({ y: y(x), angle: 0.1 + Math.sin(t / 21 + x / 30) * 0.08 + (x > 100 ? 1 : -1) * (isShort ? 1 : -1) * gustAt(t - 4, x > 100 ? 1 : -1) * 0.5, grown: springTo(t - born - own, 0.14) });

/** A lawn with two dandelions: one blooms, closes and opens as a ball of seeds, the other is one already; gusts empty them. */
const DandelionLawn: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, u, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { board, ...page } = pageOf(zone, W, H, u);
  const { isShort, k, half, foot } = page;
  const { lawn, top, radius, plants } = dandelionsAt(t, page);
  const line = 1.5;
  const mound = springTo(t, 0.12);
  return (
    <OnPage board={board} opacity={seen}>
      <g transform={`translate(0 ${fine((1 - mound) * 60 * k)})`}>
        {plants.map(({ side, root, rod, life, wind, head: [hx, hy], isYoung }) => {
          const [mx, my] = rod.middle;
          const [tx, ty] = rod.tip;
          const y = top(root) + 6 * k;
          const stem = `M${fine(root)} ${fine(y)}Q${fine(root + 2 * mx - tx / 2)} ${fine(y + 2 * my - ty / 2)} ${fine(hx)} ${fine(hy)}`;
          return (
            <g key={side}>
              <path d={stem} fill="none" stroke={INK} strokeWidth={fine(6.4 * k + line * 2)} /><path d={stem} fill="none" stroke="#B7CF7A" strokeWidth={fine(6.4 * k)} /><path d={stem} fill="none" stroke="#C98F7C" strokeWidth={fine(2 * k)} transform={`translate(${fine(2 * k)} 0)`} opacity="0.8" /><path d={stem} fill="none" stroke="#EEF7C8" strokeWidth={fine(1.5 * k)} transform={`translate(${fine(-1.6 * k)} 0)`} />
              <g transform={`translate(${fine(hx)} ${fine(hy)}) rotate(${fine((rod.angle * 180) / Math.PI)}) scale(${(k * 1.05).toFixed(3)})`}>
                {isYoung && life.clock < 0.3 && <g transform={`scale(${fine(1.5)})`} opacity={fine(1 - soft(life.clock, 0.06, 0.3))}><YellowHead opened={life.flower} line={line * 0.9} /></g>}
                {life.clock > 0.01 && <g opacity={fine(isYoung ? soft(life.clock, 0.01, 0.2) : 1)}><SeedBall id={`${id}b${side}`} opened={life.clock} radius={radius / k / 1.05} turn={side} isHeld={(i) => t < leavesOffAt(i, side, wind)} line={line} /></g>}
              </g>
              <Rosette x={root} y={y} k={k * (isShort ? 1.05 : 0.95)} grown={life.stem} line={line} t={t} />
            </g>
          );
        })}
        <path d={`M${fine(100 - half - 4)} ${fine(top(100 - half))}${range(25).map((i) => { const x = 100 - half - 4 + ((half * 2 + 8) * i) / 24; return `L${fine(x)} ${fine(top(x))}`; }).join("")}V${fine(foot + 10)}H${fine(100 - half - 4)}Z`} fill={TURF[1][1]} stroke={INK} strokeWidth="2.6" />
        <Blades blades={rowOf(31, isShort ? 46 : 90, 100 - half - 6, 100 + half + 6, 1).map((blade) => ({ ...blade, wide: blade.wide * 1.9 * k, high: blade.high * 19 * k }))} k={1} shade={1} line={1.3} broad={1.9 * k} at={leaning(t, isShort, (x) => top(x) + 5 * k)} />
        <path d={`M${fine(100 - half - 4)} ${fine(top(0) + 15 * k)}Q${fine(100 - half * 0.4)} ${fine(lawn + 8 * k)} 100 ${fine(lawn + 15 * k)}T${fine(100 + half + 4)} ${fine(lawn + 12 * k)}V${fine(foot + 10)}H${fine(100 - half - 4)}Z`} fill={TURF[2][1]} />
        <Blades blades={rowOf(32, isShort ? 34 : 70, 100 - half - 6, 100 + half + 6, 1).map((blade) => ({ ...blade, wide: blade.wide * 2.4 * k, high: blade.high * 24 * k }))} k={1} shade={2} line={1.4} broad={2.4 * k} at={leaning(t, isShort, () => lawn + (isShort ? 34 : 27) * k, 4)} />
        <Snail x={100 - half * 0.24 + t * 0.11 * k} y={lawn + (isShort ? 21 : 17) * k} k={0.95 * k} t={t} />
        <path d={clovers(range(isShort ? 7 : 13).map((i): Dot => [100 - half + ((i + 0.3 + 0.5 * pick(i, "clover-x")) / (isShort ? 7 : 13)) * half * 2, lawn + (20 + 16 * pick(i, "clover-y")) * k]), 1.15 * k)} fill={TURF[1][0]} stroke={INK} strokeWidth="1.2" />
      </g>
      <FlyingSeeds seeds={seedsInAir(t, page, isLite).filter(({ isNear }) => !isNear)} line={line} />
    </OnPage>
  );
};
/** The seeds of `DandelionLawn` come to the object: some pass it, some land beside it on its bank of grass, take root and bloom. */
export const Dandelion: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const guess = guessPage(size, W, H, fx.zone);
  const { isShort } = guess;
  const line = 1.5;
  const flights = seedsInAir(t, { ...guess, foot: guess.wordsEnd + 160 * guess.k }, isLite).filter(({ isNear }) => isNear);
  // where a seed has come down: it sprouts, and its umbrella blows away
  const sprouts = flights.filter(({ landed }) => landed > 0);
  const seeds = flights.filter(({ landed }) => landed < 40).map((seed) => ({ ...seed, size: seed.size * (1 - soft(seed.landed, 12, 40)) }));
  const mound = springTo(t, 0.12);
  const hill = (x: number) => 187 + 5 * ((x - 100) / 158) ** 2;
  const hillPath = `M${fine(100 - 158 * mound)} 195Q${fine(100 - 90 * mound)} ${fine(195 - 8 * mound)} 100 ${fine(195 - 9 * mound)}T${fine(100 + 158 * mound)} 195Q${fine(100 + 100 * mound)} ${fine(195 + 11 * mound)} 100 ${fine(195 + 7 * mound)}T${fine(100 - 158 * mound)} 195Z`;
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
          <path d={hillPath} transform={`translate(0 ${fine(4.5 * mound)})`} fill="#8A5A34" stroke={INK} strokeWidth="2.6" /><path d={hillPath} fill={TURF[1][1]} stroke={INK} strokeWidth="2.2" /><path d="M-30 198Q100 192 232 198" fill="none" stroke={TURF[3][1]} strokeWidth="2.4" opacity={(0.6 * mound).toFixed(2)} />
          <Blades blades={rowOf(30, 54, -50, 250, 1).map((blade) => { const there = soft(158 * mound - Math.abs(blade.x - 100), 0, 30); return { ...blade, wide: blade.wide * 1.5 * there, high: blade.high * 13 * there }; })} k={1} shade={1} line={1.2} broad={1.5} at={leaning(t, isShort, (x) => hill(x) + 2)} />
        <FlyingSeeds seeds={seeds.filter(({ isFront }) => !isFront)} line={line} />
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {sprouts.map(({ x, landed }, i) => {
          const leaves = springTo(landed - 6, 0.12);
          const up = springTo(landed - 18, 0.11) * (30 + 9 * (i % 3));
          const y = hill(x) + 3;
          const sway = Math.sin(t / 19 + i) * 1.6;
          const stem = `M${fine(x)} ${fine(y)}Q${fine(x)} ${fine(y - up * 0.6)} ${fine(x + sway)} ${fine(y - up)}`;
          return leaves > 0.02 && (
            <g key={x}>
              <Rosette x={x} y={y} k={0.4} grown={leaves} line={1.1} t={t} />
              {up > 0.3 && <><path d={stem} fill="none" stroke={INK} strokeWidth="4.4" /><path d={stem} fill="none" stroke="#B7CF7A" strokeWidth="2" /><g transform={`translate(${fine(x + sway)} ${fine(y - up)}) scale(${(0.62 * Math.min(1, up / 16)).toFixed(3)})`}><YellowHead opened={springTo(landed - 34, 0.13)} line={1.9} /></g></>}
            </g>
          );
        })}
        <Blades blades={rowOf(33, 50, -48, 248, 1).map((blade) => ({ ...blade, wide: blade.wide * 1.5, high: blade.high * 7 }))} k={1} shade={2} line={1.1} broad={1.5} at={leaning(t, isShort, (x) => hill(x) + 6, 3)} />
        <FlyingSeeds seeds={seeds.filter(({ isFront }) => isFront)} line={line} />
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ AutumnTree */
const BARK = { dark: "#5A3420", mid: "#8A5633", light: "#C08A58" };
const SPRING = "#5DB45A";
const GROWN = 170; // the wood has its full thickness and every leaf is out
/** The last colours of the leaves; their yellow comes first. */
const AUTUMN = ["#FFC53D", "#F5922A", "#DD4430", "#C96A2B"];
const PUFF = ["#E9A32B", "#DB7426", "#B93A2C"];
const blend = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, "0")).join("")}`;
/** From green over yellow to the last colour. */
const turnColor = (turned: number, last: string, [green, yellow] = [SPRING, "#E8C93F"]) => turned < 0.9 ? blend(green, yellow, turned / 0.9) : blend(yellow, last, (turned - 0.9) / 1.1);
/** A maple leaf along x, 1 long, stalk at 0: half its outline and its veins. */
const HALF_MAPLE: Dot[] = [[0.12, 0], [0.16, 0.2], [0.02, 0.34], [0.3, 0.36], [0.34, 0.6], [0.5, 0.4], [0.68, 0.46], [0.68, 0.2], [1, 0]];
const MAPLE: Dot[] = [...HALF_MAPLE, ...[...HALF_MAPLE].reverse().slice(1, -1).map(([x, y]): Dot => [x, -y])];
const MAPLE_VEINS: Dot[][] = [[[-0.2, 0], [0.86, 0]], [[0.16, 0], [0.33, 0.48]], [[0.16, 0], [0.33, -0.48]], [[0.3, 0], [0.58, 0.34]], [[0.3, 0], [0.58, -0.34]]];
const mapleAt = (x: number, y: number, angle: number, size: number, face = 1) => { const at = placed(x, y, angle, size, size * face); return { d: `M${at(MAPLE).join("L")}Z`, veins: MAPLE_VEINS.map((v) => `M${at(v).join("L")}`).join("") }; };

/** A disc that runs the same way round as the pieces it joins, so that they add up. */
const knob = (x: number, y: number, r: number) => `M${fine(x - r)} ${fine(y)}a${fine(r)} ${fine(r)} 0 1 1 ${fine(r * 2)} 0a${fine(r)} ${fine(r)} 0 1 1 ${fine(-r * 2)} 0Z`;
/** Trunk, limbs and twigs as one silhouette with a lit and a shaded side; every piece gets thicker with its age. */
const Wood = React.memo<{ tree: Tree; t: number; k: number; line: number }>(function Wood({ tree: { nodes, root }, t, k, line }) {
  const bands = { all: "", rim: "", light: "", dark: "", cracks: "", twigs: "" };
  nodes.forEach((node, n) => {
    const from = nodes[node.up];
    if (!from || t <= from.born) return;
    const long = Math.min(1, (t - from.born) / Math.max(0.5, node.born - from.born));
    const [x, y] = [mix(from.x, node.x, long), mix(from.y, node.y, long)];
    if (halfAt(node, t) < 1.5) { bands.twigs += `M${fine(from.x)} ${fine(from.y)}L${fine(x)} ${fine(y)}`; return; }
    const flare = (at: number) => 1 + 1.5 * Math.exp((at - root[1]) / (15 * k)); // the foot of the trunk spreads into the roots
    const [a, b] = [halfAt(from, t) * flare(from.y), halfAt(node, t) * flare(y)];
    const way = Math.atan2(y - from.y, x - from.x);
    const [c, s] = [Math.cos(way), Math.sin(way)];
    const piece = (from0: number, to0: number, more: number) => `M${fine(from.x - s * (a * from0 - more))} ${fine(from.y + c * (a * from0 - more))}L${fine(x - s * (b * from0 - more))} ${fine(y + c * (b * from0 - more))}L${fine(x - s * (b * to0 + more))} ${fine(y + c * (b * to0 + more))}L${fine(from.x - s * (a * to0 + more))} ${fine(from.y + c * (a * to0 + more))}Z`;
    bands.rim += piece(-1, 1, line) + (b > 2 ? knob(x, y, b + line) : "");
    bands.all += piece(-1, 1, 0) + (b > 2 ? knob(x, y, b) : "");
    if (b < 2) return;
    // light from the upper left
    const isLit = -s * -0.6 + c * -0.8 < 0 ? 1 : -1;
    bands.light += isLit > 0 ? piece(0.25, 0.75, 0) : piece(-0.75, -0.25, 0);
    bands.dark += isLit > 0 ? piece(-1, -0.35, 0) : piece(0.35, 1, 0);
    if (b > 3.4 && n % 2) bands.cracks += `M${fine(from.x - s * b * 0.1 * ((n % 5) - 2))} ${fine(from.y + c * b * 0.1 * ((n % 5) - 2))}l${fine(c * 4.6)} ${fine(s * 4.6)}`;
  });
  return (
    <>
      <path d={bands.twigs} stroke={INK} strokeWidth={fine(2.1 + line * 2)} /><path d={bands.twigs} stroke={BARK.mid} strokeWidth="2.1" />
      <path d={bands.rim} fill={INK} /><path d={bands.all} fill={BARK.mid} stroke={BARK.mid} strokeWidth="0.5" />
      <path d={bands.dark} fill={BARK.dark} opacity="0.75" /><path d={bands.light} fill={BARK.light} opacity="0.85" />
      <path d={bands.cracks} stroke={BARK.dark} strokeWidth="1.3" />
    </>
  );
});
/** The crown: soft masses at the back, single leaves in front of the twigs. */
const Puffs: React.FC<{ tree: Tree; t: number; line: number }> = ({ tree, t, line }) => {
  const now = tree.puffs.map((puff) => ({ ...puff, r: puff.r * springTo(t - puff.born, 0.14) * (1 - 0.18 * soft(t, 140, 300)) })).filter(({ r }) => r > 1);
  const turned = turnedAt(t, 0.35);
  return (
    <g transform={`translate(${fine(Math.sin(t / 25) * 0.8)} 0)`}>
      <path d={now.map(({ x, y, r }) => ring(x, y, r + line, 1)).join("")} fill={INK} />
      {PUFF.map((last, hue) => <path key={hue} d={now.filter((puff) => puff.hue === hue).map(({ x, y, r }) => ring(x, y, r, 1)).join("")} fill={turnColor(turned, last, ["#3E9550", "#C9A83A"])} />)}
      {AUTUMN.slice(0, 3).map((last, hue) => <path key={hue} d={now.filter((puff) => puff.hue === hue).map(({ x, y, r }) => ring(x - r * 0.2, y - r * 0.24, r * 0.68, 1)).join("")} fill={turnColor(turned, last)} opacity="0.62" />)}
    </g>
  );
};
const Crown: React.FC<{ tree: Tree; gone: Set<number>; t: number; line: number }> = ({ tree, gone, t, line }) => {
  const age = Math.min(t, GROWN);
  const fallen = [...gone].join();
  const batches = useMemo(() => {
    const away = new Set(fallen.split(",").filter(Boolean).map(Number));
    const paths = range(8).map(() => ({ d: "", veins: "" }));
    tree.leaves.forEach(({ x, y, angle, size, born, hue, sun }, n) => {
      const open = springTo(age - born, 0.16);
      if (open <= 0.05 || away.has(n)) return;
      const { d, veins } = mapleAt(x, y, angle, size * open);
      const batch = paths[hue * 2 + (sun > 0.55 ? 1 : 0)];
      batch.d += d;
      batch.veins += veins;
    });
    return paths;
  }, [tree, age, fallen]);
  // leaves of one batch hang all over the crown, so each batch moving a little on its own looks like a rustle
  return <>{batches.map(({ d, veins }, i) => d && <g key={i} transform={`translate(${fine(Math.sin(t / 19 + i * 1.9) * 0.9)} ${fine(Math.sin(t / 15 + i * 2.7) * 0.6)})`}><path d={d} fill={turnColor(turnedAt(t, i % 2 ? 0.85 : 0.2), AUTUMN[Math.floor(i / 2)])} stroke={INK} strokeWidth={line} /><path d={veins} fill="none" stroke={INK} strokeWidth={line * 0.4} opacity="0.4" /></g>)}</>;
};
const FallenLeaves: React.FC<{ leaves: Falling[]; line: number }> = ({ leaves, line }) => (
  <>
    {leaves.map(({ seed, x, y, turn, face, size, hue, loose, turned, seen }) => {
      const at = placed(0, 0, (turn * Math.PI) / 180, size, size);
      const pin = 0.45 * loose; // from its stalk to its middle: a leaf hangs by the one and turns round the other
      return (
        <g key={seed} opacity={fine(seen)} transform={`translate(${fine(x)} ${fine(y)}) scale(1 ${face.toFixed(3)})`}>
          <path d={`M${at(MAPLE.map(([a, b]): Dot => [a - pin, b])).join("L")}Z`} fill={turnColor(turned, AUTUMN[hue])} stroke={INK} strokeWidth={line} />
          <path d={`M${at(HALF_MAPLE.map(([a, b]): Dot => [a - pin, b])).join("L")}Z`} fill="#7A2410" opacity={fine(0.2 * loose)} />
          <path d={MAPLE_VEINS.map((v) => `M${at(v.map(([a, b]): Dot => [a - pin, b])).join("L")}`).join("")} fill="none" stroke={INK} strokeWidth={line * 0.6} opacity="0.65" />
        </g>
      );
    })}
  </>
);
const Toadstool: React.FC<{ x: number; y: number; k: number; age: number }> = ({ x, y, k, age }) => {
  const up = springTo(age, 0.13);
  if (up <= 0.03) return null;
  return (
    <g transform={`translate(${fine(x)} ${fine(y)}) scale(${(k * mix(0.6, 1, up)).toFixed(3)} ${(k * up).toFixed(3)})`} stroke={INK} strokeWidth="2">
      <path d="M-4.5 0C-3 -8 -4 -16 -3.4 -24H3.4C4 -16 3 -8 5 0Q0 3 -4.5 0Z" fill="#FBF3E2" /><path d="M1.6 -2C1.2 -8 2 -16 1.4 -22" fill="none" stroke="#D3BF9C" strokeWidth="2" />
      <path d="M-7 -17Q0 -12.6 7 -17L4 -22H-4Z" fill="#fff" strokeWidth="1.5" /><path d="M-17 -23Q0 -16.6 17 -23Q0 -27 -17 -23Z" fill="#F3E3C6" />
      <path d="M-17.6 -23C-17 -42 17 -42 17.6 -23Q0 -29.4 -17.6 -23Z" fill="#E2312B" /><path d="M6 -26.2Q12 -26 17.6 -23C17 -32 12 -36 5 -37Q12 -31 6 -26.2Z" fill="#A81D1D" stroke="none" opacity="0.6" />
      <path d={`${ring(-9, -29.4, 2.5, 0.8)}${ring(-2, -34, 2.8, 0.75)}${ring(6, -29.6, 2.4, 0.8)}${ring(12, -28, 1.7, 0.9)}${ring(-13.6, -25.8, 1.4, 0.9)}`} fill="#fff" stroke="none" />
    </g>
  );
};
/** Its back: a dome of spines, each a slim point that leans back. Drawn looking to the right, shown looking to the left. */
const SPINES = range(3).map((row) => range(17 - row * 3).map((i) => { const a = Math.PI * (1.02 - ((i + row * 0.4) / (16 - row * 3)) * 0.86); const [rx, ry] = [31 - row * 8, 27 - row * 7.4]; const [x, y] = [-4 + Math.cos(a) * rx, -4 - Math.sin(a) * ry]; return `M${fine(x + 2.6 * Math.sin(a))} ${fine(y + 2.6 * Math.cos(a))}L${fine(x + Math.cos(a) * 7 - 5)} ${fine(y - Math.sin(a) * 7 - 1)}L${fine(x - 2.6 * Math.sin(a))} ${fine(y - 2.6 * Math.cos(a))}`; }).join(""));
const Hedgehog: React.FC<{ x: number; y: number; k: number; t: number; sniff: number; walks: number }> = ({ x, y, k, t, sniff, walks }) => {
  const step = Math.sin(t * 0.36) * 2.4 * walks;
  const shut = swell((t % 90) / 12); // a slow blink
  return (
    <g transform={`translate(${fine(x)} ${fine(y - (step * step * 0.12) * k)}) scale(${(-k).toFixed(3)} ${k.toFixed(3)})`} stroke={INK} strokeWidth="2">
      <path d={`M${fine(-16 + step)} -3v4h6M${fine(6 - step)} -3v4h6M${fine(16 + step)} -4v5h6`} fill="none" strokeWidth="4" />
      <path d="M-35 -5C-36 -34 18 -46 24 -12L22 -3Q-6 2 -35 -5Z" fill="#6B4A34" /><path d={SPINES[0]} fill="#6B4A34" strokeWidth="1.6" />
      <path d={SPINES[1]} fill="#8E6848" strokeWidth="1.4" /><path d={SPINES[2]} fill="#B08A63" strokeWidth="1.3" />
      <path d={`M16 -24C24 -26 31 -19 ${fine(41 + sniff * 0.5)} ${fine(-12 + sniff * 0.4)}Q43 -8 38 -6C32 -3 22 -1 14 -3C9 -8 10 -20 16 -24Z`} fill="#F0CFA2" />
      <path d="M14 -4C22 -2 32 -3 38 -6Q28 -6.6 14 -4Z" fill="#CFA271" stroke="none" />
      <circle cx={fine(41.6 + sniff * 0.6)} cy={fine(-11.4 + sniff * 0.5)} r="3" fill={INK} /><path d="M12 -22C10 -29 19 -31 19 -23" fill="#D9A878" />
      <ellipse cx="27.6" cy="-15.6" rx="2.5" ry={fine(2.5 * (1 - 0.68 * shut))} fill={INK} stroke="none" /><circle cx="28.5" cy="-16.5" r="0.9" fill="#fff" stroke="none" opacity={fine(1 - shut)} />
      <path d="M33 -6.6Q36 -5 38.6 -7.4" fill="none" strokeWidth="1.4" /><ellipse cx="23" cy="-9.4" rx="2.8" ry="1.6" fill="#EE9C86" stroke="none" opacity="0.8" />
    </g>
  );
};
/** Horse chestnuts: one still in its spiny husk, one shining on the ground. */
const Chestnuts: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (
  <g transform={`translate(${fine(x)} ${fine(y)}) scale(${k.toFixed(3)})`} stroke={INK} strokeWidth="1.9">
    <path d={range(9).map((i) => { const a = Math.PI * (0.98 + i * 0.13); return `M${fine(Math.cos(a) * 9)} ${fine(-9 + Math.sin(a) * 9)}l${fine(Math.cos(a) * 4)} ${fine(Math.sin(a) * 4)}`; }).join("")} strokeWidth="2.2" /><circle cy="-9" r="9.6" fill="#A9C65C" /><path d="M-7 -9Q0 -17 7 -9Q0 -2 -7 -9Z" fill="#8A3F1C" /><path d="M-3.6 -10.6Q0 -13 3 -11.6" fill="none" stroke="#F0B27A" strokeWidth="1.6" />
    <path d="M14 -5C14 -13 28 -13 28 -5C28 1 14 1 14 -5Z" fill="#8A3F1C" /><path d="M16.6 -2.4Q21 0.6 25.6 -2.4Q21 -4.6 16.6 -2.4Z" fill="#E9CDA0" strokeWidth="1.2" /><path d="M17.4 -7.8Q19.6 -10.4 23 -10" fill="none" stroke="#F0B27A" strokeWidth="1.8" />
  </g>
);

/** The tree, its lawn and its heap of leaves at one moment. */
const autumnAt = (t: number, { isShort, k, half, foot, wordsHalf, wordsEnd }: Page) => {
  const lawn = foot - (isShort ? 50 : 33) * k;
  // on a wide picture the trunk stands between the edge of the page and the words
  const tree = treeOf({ isShort, half, lawn: lawn + 4 * k, wordsEnd, trunk: 100 - half + Math.max(30 * k, Math.min(72 * k, half - wordsHalf - 22 * k)) });
  const ground = (x: number) => lawn + Math.sin(x / (52 * k) + 1) * 3.4 * k;
  const heap = isShort ? { x: 100 + half * 0.3, wide: half * 0.62, high: 62 * k } : { x: 100 + half * 0.7, wide: 92 * k, high: 46 * k };
  const piled = 0.12 * soft(t, 90, 126) + 0.88 * (1 - Math.exp(-(Math.max(0, t - 112) ** 2) / (Math.max(0, t - 112) + 30) / 62));
  const heapTop = (x: number) => ground(x) + 6 * k - heap.high * piled * Math.exp(-(((x - heap.x) / (heap.wide * 0.5)) ** 2));
  return { lawn, tree, ground, heap, piled, heapTop, ...fallingAt(t, tree, heapTop, heap, { isShort, wordsEnd, clear: isShort ? half - 26 : Math.max(half * 0.7, wordsHalf) }) };
};
/** A tree grows round the object, holds it on a limb, turns yellow and red and lets its leaves fall; a hedgehog lives in the heap. */
const TreeOnPage: React.FC<SceneFx> = ({ duration, zone, ...fx }) => {
  const { t, W, H, u, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const { board, ...page } = pageOf(zone, W, H, u);
  const { isShort, k, half, foot } = page;
  const { lawn, tree, heap, piled, ground, heapTop, gone, falling } = autumnAt(t, page);
  const line = 1.4;
  const rise = springTo(t + 3, 0.13);
  const spread = Math.min(1, 0.35 + piled);
  const many = HEAP.length * Math.min(1, piled * 1.15) * 1.06;
  const heapLeaves = HEAP.slice(0, Math.ceil(many)).map(({ s, high, turn, hue, size: big }, i) => ({ hue, high, s, ...mapleAt(heap.x + s * heap.wide * spread, ground(heap.x) + 7 * k - high * heap.high * piled, turn, big * 1.25 * k * soft(many - i, 0, 6), 0.62) }));
  const { out, sniff, walks } = hedgehogAt(t);
  const heapPath = `M${fine(heap.x - heap.wide * spread * 0.8)} ${fine(ground(heap.x) + 10 * k)}${range(21).map((i) => { const x = heap.x + (i / 10 - 1) * heap.wide * spread * 0.8; return `L${fine(x)} ${fine(Math.min(ground(heap.x) + 9 * k, heapTop(x) + 6 * k + Math.sin(i * 2.6) * 1.6 * k * piled))}`; }).join("")}L${fine(heap.x + heap.wide * spread * 0.8)} ${fine(ground(heap.x) + 10 * k)}Z`;
  const heapPart = (isNear: boolean) => AUTUMN.map((color, hue) => {
    const mine = heapLeaves.filter((leaf) => leaf.hue === hue && (leaf.high < 0.4 && Math.abs(leaf.s) < 0.5) === isNear);
    return mine.length > 0 && <g key={hue}><path d={mine.map(({ d }) => d).join("")} fill={color} stroke={INK} strokeWidth={line * 0.8} /><path d={mine.map(({ veins }) => veins).join("")} stroke={INK} strokeWidth={line * 0.4} opacity="0.35" /></g>;
  });
  const hogWay = heap.wide * 0.68; // it comes out on the left, towards the chestnuts
  const [left, right] = [100 - half - 6, 100 + half + 6];
  return (
    <OnPage board={board} opacity={seen}>
      <Puffs tree={tree} t={t} line={line * 1.5} />
      <g transform={`translate(0 ${fine((1 - rise) * 70 * k)})`}><Wood tree={tree} t={Math.min(t, GROWN)} k={k} line={line * 1.1} /></g>
      <Crown tree={tree} gone={gone} t={t} line={line * 0.75} />
      <g transform={`translate(0 ${fine((1 - rise) * 70 * k)})`}>
        <Blades blades={rowOf(41, isShort ? 44 : 84, left, right, 1).map((blade) => ({ ...blade, wide: blade.wide * 1.9 * k, high: blade.high * 15 * k }))} k={1} shade={0} line={1.2} broad={1.9 * k} at={({ x, born }) => ({ y: ground(x) + 4 * k, angle: 0.12 + Math.sin(t / 15 + x / 30) * 0.08, grown: springTo(t - born * 0.6, 0.14) })} />
        <path d={`M${fine(left)} ${fine(ground(left))}${range(25).map((i) => { const x = mix(left, right, i / 24); return `L${fine(x)} ${fine(ground(x))}`; }).join("")}V${fine(foot + 10)}H${fine(left)}Z`} fill="#8FB455" stroke={INK} strokeWidth="2.4" />
        <path d={`M${fine(left)} ${fine(lawn + 20 * k)}Q${fine(mix(left, right, 0.3))} ${fine(lawn + 9 * k)} 100 ${fine(lawn + 18 * k)}T${fine(right)} ${fine(lawn + 14 * k)}V${fine(foot + 10)}H${fine(left)}Z`} fill="#6E9A45" />
        {/* roots run into the ground, a shadow lies beside the trunk */}
        <ellipse cx={fine(tree.root[0] + 14 * k)} cy={fine(lawn + 7 * k)} rx={fine(44 * k * ramp(t, 4, 60))} ry={fine(5 * k)} fill="#2F5B2C" opacity="0.4" />
        <path d={[[-1, 34, 7], [1, 40, 9], [1, 22, 13], [-1, 18, 12]].map(([way, long, down]) => { const g = ramp(t, 4, 50) * k; const [x, y] = [tree.root[0], lawn - 2 * k]; return `M${fine(x + way * 5 * g)} ${fine(y - 9 * g)}Q${fine(x + way * 14 * g)} ${fine(y + 2 * g)} ${fine(x + way * long * g)} ${fine(y + down * g)}Q${fine(x + way * 12 * g)} ${fine(y + 8 * g)} ${fine(x - way * 4 * g)} ${fine(y + 6 * g)}Z`; }).join("")} fill={BARK.mid} stroke={INK} strokeWidth="2" />
        <Toadstool x={tree.root[0] + 34 * k} y={lawn + 13 * k} k={1.05 * k} age={t - 62} /><Toadstool x={tree.root[0] + 53 * k} y={lawn + 17 * k} k={0.68 * k} age={t - 74} />
        {piled > 0.001 && <path d={heapPath} opacity={fine(soft(piled, 0, 0.08))} fill="#C9602C" stroke={INK} strokeWidth="2.2" />}
        {heapPart(false)}
        {out > 0.01 && <Hedgehog x={heap.x - hogWay * out} y={ground(heap.x) + 14 * k} k={1.02 * k} t={t} sniff={sniff} walks={walks} />}
        {heapPart(true)}
        <Chestnuts x={heap.x - hogWay - 66 * k} y={lawn + 25 * k} k={0.9 * k} />
        <Blades blades={rowOf(42, isShort ? 26 : 56, left, right, 1).map((blade) => ({ ...blade, wide: blade.wide * 2.3 * k, high: blade.high * 17 * k }))} k={1} shade={1} line={1.3} broad={2.3 * k} at={({ x, born }) => ({ y: lawn + (isShort ? 47 : 36) * k, angle: 0.1 + Math.sin(t / 15 + x / 30 + 1) * 0.08, grown: springTo(t - 4 - born * 0.6, 0.14) })} />
      </g>
      <FallenLeaves leaves={falling.filter(({ isAtObject }) => !isAtObject)} line={line} />
    </OnPage>
  );
};
/** The leaves of `TreeOnPage` that come down at the object: they pass in front of it and lie on its limb. */
export const AutumnTree: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const { t, W, H, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const guess = guessPage(size, W, H, fx.zone);
  const { falling } = autumnAt(t, { ...guess, wordsHalf: 0, foot: guess.wordsEnd + 160 * guess.k });
  return <OnObject size={size} opacity={seen}><FallenLeaves leaves={falling.filter(({ isAtObject }) => isAtObject)} line={1.4} /></OnObject>;
};

/** Effects of pack 08: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack08 = {
  scene: { flowerBloom: LilyPond, vineGrow: VineClimb, grassWind: Meadow, dandelion: DandelionLawn, autumnTree: TreeOnPage },
  object: { flowerBloom: [FlowerBloom, 0], vineGrow: [VineGrow, 4], grassWind: [GrassWind, 2], dandelion: [Dandelion, 2], autumnTree: [AutumnTree, 2] },
} satisfies Pack;
