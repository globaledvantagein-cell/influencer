import React, { useId, useLayoutEffect, useMemo, useState } from "react";
import { Img, random, useDelayRender } from "remotion";
import { EASE } from "../motion";
import { mix, ramp, type SceneFx, useFx } from "../vfxTools";

/**
 * What the calm sceneries of pack 30 share: the room below the words, the pale colours, still and moving layers, trees.
 * Units: x = 0 in the middle of the picture, y = 0 on its lower edge and negative upwards; `s` = pixels per unit.
 */
export type View = {
  w: number; // width of the picture in units
  R: number; // free height below the words in units: nothing is drawn higher than -R
  s: number;
  isShort: boolean;
};
type Limits = { most: number; scale: (high: number) => number };
/** How high a scenery may get (px) and how big it is drawn in a room of that height. */
const SHORT: Limits = { most: 830, scale: (high) => Math.min(1.2, Math.max(0.82, high / 650)) };
const LONG: Limits = { most: 420, scale: (high) => Math.min(1.05, 0.56 + high / 800) };
const GAP = { short: 44, long: 20 };

export const useCalm = (props: SceneFx) => {
  const { t, W, H, isOn, seen } = useFx(props, 24);
  const isShort = H > W;
  const bottom = props.zone?.text.bottom ?? H * 0.72;
  const limits = isShort ? SHORT : LONG;
  const high = Math.min(limits.most, Math.max(96, H - bottom - (isShort ? GAP.short : GAP.long)));
  const s = limits.scale(high);
  const view = useMemo<View>(() => ({ w: W / s, R: high / s, s, isShort }), [W, s, high, isShort]);
  const id = `c${useId().replace(/\W/g, "")}`;
  return { t, W, H, isOn, view, id, opacity: seen * EASE.camera(ramp(t, 0, 26)) };
};

/** The whole scenery: comes softly. */
export const Scenery: React.FC<{ opacity: number; children: React.ReactNode }> = ({ opacity, children }) => (
  <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: opacity >= 1 ? undefined : Number(opacity.toFixed(4)) }}>{children}</div>
);
const riseOf = (t: number, from: number) => { const up = (1 - EASE.out(ramp(t, 0, 40))) * from; return up > 0 ? `translateY(${up.toFixed(2)}px)` : undefined; };
/** A plane with moving things. A nearer one comes up from further below (`from`, px). */
export const Plane: React.FC<{ t: number; view: View; from?: number; children: React.ReactNode }> = ({ t, view, from = 0, children }) => (
  <div style={{ position: "absolute", inset: 0, transform: riseOf(t, from) }}><Board view={view}>{children}</Board></div>
);
const Board: React.FC<{ view: View; children: React.ReactNode }> = ({ view, children }) => {
  const [width, height] = [Math.round(view.w * view.s), view.isShort ? 1920 : 1080];
  return (
    <svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} strokeLinejoin="round" strokeLinecap="round">
      <g transform={`translate(${width / 2} ${height}) scale(${view.s.toFixed(4)})`}>{children}</g>
    </svg>
  );
};

/** How far a still plane goes on beyond the picture (px), for a camera that moves. */
const SPARE = 80;
/**
 * A plane that never changes: drawn once into a bitmap when the scene opens (and again if the words move), so its hundreds of
 * stones, tiles and leaves cost nothing from then on.
 */
export const StillPlane: React.FC<{ t: number; view: View; from?: number; sheet: Sheet }> = ({ t, view, from = 0, sheet }) => {
  const { delayRender, continueRender } = useDelayRender();
  const [src, setSrc] = useState<string | null>(null);
  const [wide, picture] = [Math.round(view.w * view.s), view.isShort ? 1920 : 1080];
  const high = Math.ceil((view.R * view.s) / 10) * 10 + SPARE; // whole tens, so that its dots lie on those of the picture at every size
  useLayoutEffect(() => {
    const handle = delayRender("Drawing a still plane of a calm scenery");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (context) {
      const dots = window.devicePixelRatio || 1;
      canvas.width = Math.round((wide + 2 * SPARE) * dots);
      canvas.height = Math.round((high + SPARE) * dots);
      const k = view.s * dots;
      context.setTransform(k, 0, 0, k, (SPARE + wide / 2) * dots, high * dots);
      paint(context, sheet);
      setSrc(canvas.toDataURL("image/png"));
    }
    continueRender(handle);
    return () => continueRender(handle);
  }, [sheet, wide, high, view.s, delayRender, continueRender]);
  // a picture and not the canvas itself: the browser blends every canvas in as a layer of its own, which takes longer than all the paths
  if (!src) return null;
  return <Img src={src} style={{ position: "absolute", left: -SPARE, top: picture - high, width: wide + 2 * SPARE, height: high + SPARE, maxWidth: "none", transform: riseOf(t, from) }} />;
};

/* ------------------------------------------------------------------ colours: tints near the page's white */
export const TONE = {
  line: "#A3B2CB", // outline of near things
  mid: "#B7C3D8",
  far: "#CBD5E5",
  white: "#FDFEFF",
  wall: "#F8F5F1",
  cool: "#EEF2F9",
  shade: "#DDE4F0",
  deep: "#C6D1E3",
  roof: "#EBD0C4",
  roofDark: "#DDBCAE",
  slate: "#D3DBE8",
  slateDark: "#BFCADC",
  wood: "#CDB9AA",
  woodDark: "#B9A394",
  leaf: "#D3E5D9",
  leafLight: "#E3F0E6",
  leafDark: "#BAD3C4",
  grass: "#E2EEE4",
  glass: "#DCE6F4",
  warm: "#FBDF9C",
  water: "#DEE9F7",
  stone: "#EDEBEA",
  stoneDark: "#D7D8DE",
  red: "#E3A9A2",
  redDark: "#D08F88",
  yellow: "#F3DA9B",
  yellowDark: "#DFC079",
  blue: "#B9CDEE",
  blueDark: "#9DB6DF",
} as const;

export const range = (n: number) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => i);
export const n1 = (v: number) => String(Math.round(v * 10) / 10);
export const rnd = (seed: string, a = 0, b = 1) => a + (b - a) * random(`calm-${seed}`);

/* ------------------------------------------------------------------ paths */
export const rect = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(-2 * rx)} 0Z`;
export const poly = (...points: (readonly [number, number])[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Z`;
export const seg = (x1: number, y1: number, x2: number, y2: number) => `M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}`;
/** A soft line through points (Catmull-Rom). */
export const curve = (points: readonly (readonly [number, number])[]) => {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  return points.slice(1).reduce((d, [x, y], i) => {
    const [[ax, ay], [bx, by], [cx, cy]] = [at(i - 1), at(i), at(i + 2)];
    return `${d}C${n1(bx + (x - ax) / 6)} ${n1(by + (y - ay) / 6)} ${n1(x - (cx - bx) / 6)} ${n1(y - (cy - by) / 6)} ${n1(x)} ${n1(y)}`;
  }, `M${n1(points[0][0])} ${n1(points[0][1])}`);
};
/** Outline of a hill range over the whole width: `top(x)` = height above the lower edge. It goes on beyond all edges. */
export const land = (view: View, top: (x: number) => number, step = 60) => {
  const half = view.w / 2 + 140;
  const points = range(Math.ceil((2 * half) / step) + 1).map((i) => { const x = -half + i * step; return [x, -top(x)] as const; });
  return `${curve(points)}V160H${n1(-half)}Z`;
};
/** Long soft waves for hills, never repeating within a picture. */
export const waves = (x: number, seed: number, long: number) => 0.5 * Math.sin(x / long + seed) + 0.3 * Math.sin(x / (long * 0.47) + seed * 2.3) + 0.2 * Math.sin(x / (long * 0.23) + seed * 4.1);

/* ------------------------------------------------------------------ many shapes, few elements */
type Style = { fill?: string; line?: string; width?: number; opacity?: number; hasHoles?: boolean };
type Fade = { from: string; to: string; a: number; end: number; top: number; low: number };
type Part = Style & { d: string; fade?: Fade; mirror?: { sheet: Sheet; y: number } };
/** Highest and lowest y of a path (corner points only), to lay a colour gradient over it. */
const spanOf = (d: string) => {
  let [y, top, low] = [0, Infinity, -Infinity];
  for (const [, c, rest] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const v = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (!v.length || c === "H" || c === "h") continue;
    y = c === c.toLowerCase() ? y + v[v.length - 1] : v[v.length - 1];
    [top, low] = [Math.min(top, y), Math.max(low, y)];
  }
  return { top, low };
};
/** Collects shapes in the order they are drawn; neighbours of one style become one path. */
export class Sheet {
  readonly parts: Part[] = [];
  add(d: string, { fill = "none", line, width = 1.6, opacity, hasHoles }: Style) {
    const last = this.parts[this.parts.length - 1];
    // a filled shape with an outline has to cover the one before, so only the others can be put together
    if (last && !last.fade && !last.mirror && !hasHoles && !last.hasHoles && (fill === "none" || !line) && last.fill === fill && last.line === line && last.width === width && last.opacity === opacity) last.d += d;
    else this.parts.push({ d, fill, line, width, opacity, hasHoles });
    return this;
  }
  /** A shape whose colour passes from `from` at its top into `to` at the part `end` of its height; `a` = how solid the top is. */
  fade(d: string, from: string, to: string, { a = 1, end = 1, ...style }: { a?: number; end?: number } & Style = {}) {
    this.parts.push({ d, ...style, fade: { from, to, a, end, ...spanOf(d) } });
    return this;
  }
  /** Everything on another sheet, moved by x y. */
  put(other: Sheet, x = 0, y = 0) {
    for (const part of other.parts) this.parts.push(x || y ? { ...part, d: scalePath(part.d, 1, x, y) } : { ...part });
    return this;
  }
  /** Another sheet upside down below the height y, as in water (only on a StillPlane). */
  mirror(sheet: Sheet, y: number, opacity: number) {
    this.parts.push({ d: "", opacity, mirror: { sheet, y } });
    return this;
  }
}
const clearOf = (hex: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")},${a})`;
const paint = (context: CanvasRenderingContext2D, sheet: Sheet) => {
  context.lineJoin = "round";
  context.lineCap = "round";
  for (const { d, fill = "none", line, width = 1.6, opacity = 1, hasHoles, fade, mirror } of sheet.parts) {
    context.globalAlpha = opacity;
    if (mirror) {
      const { canvas } = context;
      const copy = document.createElement("canvas");
      [copy.width, copy.height] = [canvas.width, canvas.height];
      const other = copy.getContext("2d");
      if (!other) continue;
      const now = context.getTransform();
      other.setTransform(now);
      paint(other, mirror.sheet);
      const edge = now.d * mirror.y + now.f;
      context.save();
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.beginPath();
      context.rect(0, edge, canvas.width, canvas.height);
      context.clip();
      context.setTransform(1, 0, 0, -1, 0, 2 * edge);
      context.drawImage(copy, 0, 0);
      context.restore();
      continue;
    }
    const path = new Path2D(d);
    if (fade) {
      const colours = context.createLinearGradient(0, fade.top, 0, fade.low);
      colours.addColorStop(0, clearOf(fade.from, fade.a));
      colours.addColorStop(fade.end, clearOf(fade.to, 1));
      context.fillStyle = colours;
      context.fill(path);
    } else if (fill !== "none") {
      context.fillStyle = fill;
      context.fill(path, hasHoles ? "evenodd" : "nonzero");
    }
    if (line) { context.strokeStyle = line; context.lineWidth = width; context.stroke(path); }
  }
};
/** A sheet as part of a moving plane. */
export const Drawn: React.FC<{ sheet: Sheet }> = React.memo(({ sheet }) => (
  <>{sheet.parts.map(({ d, fill, line, width, opacity }, i) => <path key={i} d={d} fill={fill} stroke={line} strokeWidth={line ? width : undefined} opacity={opacity} />)}</>
));
Drawn.displayName = "Drawn";

/** From one colour down to another; `mid` = where the first ends. */
export const Down: React.FC<{ id: string; from: string; to: string; a?: number; b?: number; start?: number; end?: number }> = ({ id, from, to, a = 1, b = 1, start = 0, end = 1 }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset={start} stopColor={from} stopOpacity={a} /><stop offset={end} stopColor={to} stopOpacity={b} /></linearGradient>
);
export const Spot: React.FC<{ id: string; colour: string; a?: number }> = ({ id, colour, a = 1 }) => (
  <radialGradient id={id}><stop offset="0" stopColor={colour} stopOpacity={a} /><stop offset="0.45" stopColor={colour} stopOpacity={a * 0.52} /><stop offset="1" stopColor={colour} stopOpacity="0" /></radialGradient>
);

/* ------------------------------------------------------------------ trees */
/** The edge of a crown: small bulges round an oval. */
const crown = (cx: number, cy: number, rx: number, ry: number, n: number, seed: string) => {
  const points = range(n).map((i) => { const a = ((i + rnd(`${seed}a${i}`, -0.25, 0.25)) / n) * Math.PI * 2; const k = rnd(`${seed}r${i}`, 0.86, 1.06); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as const; });
  return points.reduce((d, [x, y], i) => { const [px, py] = points[(i + n - 1) % n]; const r = Math.hypot(x - px, y - py) * 0.6; return `${d}A${n1(r)} ${n1(r)} 0 0 1 ${n1(x)} ${n1(y)}`; }, `M${n1(points[n - 1][0])} ${n1(points[n - 1][1])}`) + "Z";
};
type Tree = { trunk: string; base: string; dark: string; light: string; leaves: string; bunches: { d: string; isLight: boolean }[]; bark: string };
const trees = new Map<string, Tree>();
/** A broad tree, 100 units high, foot at 0 0. */
const treeOf = (seed: string): Tree => {
  const known = trees.get(seed);
  if (known) return known;
  const wide = rnd(`${seed}w`, 30, 38);
  const made = {
    trunk: `M-3.500 0Q-2.500 -14 -2.800 -30L-10 -46M-2.800 -30Q0 -40 1 -56M2.600 -26L12 -44M-3.500 0Q-6 1 -8 1.500H8Q5 1 3.500 0Q2.200 -14 2.600 -32`,
    base: crown(0, -62, wide, 38, 15, seed),
    dark: crown(wide * 0.24, -50, wide * 0.68, 23, 12, `${seed}d`),
    light: crown(-wide * 0.3, -77, wide * 0.48, 17, 10, `${seed}l`),
    leaves: range(16).map((i) => { const [a, k] = [rnd(`${seed}x${i}`, 0, 6.28), Math.sqrt(rnd(`${seed}y${i}`)) * 0.82]; const [x, y] = [Math.cos(a) * wide * k, -62 + Math.sin(a) * 36 * k]; return `M${n1(x - 3)} ${n1(y)}q1.600 -3 3 0q1.600 -3 3 0`; }).join(""),
    // seen from near a crown is made of many bunches, bright towards the light at the upper left
    bunches: range(17).map((i) => { const a = i * 2.4; const k = Math.sqrt((i + 0.6) / 17) * 0.76; const [x, y] = [Math.cos(a) * wide * k, -62 + Math.sin(a) * 38 * k]; return { d: crown(x, y, rnd(`${seed}m${i}`, 7, 10), rnd(`${seed}n${i}`, 5, 7.5), 9, `${seed}c${i}`), isLight: x * 0.8 + (y + 62) < rnd(`${seed}o${i}`, -9, 7) }; }).sort((p, q) => Number(p.isLight) - Number(q.isLight)),
    bark: "M-1.500 -4Q-0.800 -16 -1 -30M1 -8Q0.600 -20 0.900 -34M-2.600 -34L-8 -43M2.600 -30L9 -40",
  };
  trees.set(seed, made);
  return made;
};
export type TreeTones = { base: string; dark: string; light: string; line: string; trunk: string };
export const TREE: TreeTones = { base: TONE.leaf, dark: TONE.leafDark, light: TONE.leafLight, line: "#A5C0B1", trunk: TONE.woodDark };
export const FAR_TREE: TreeTones = { base: "#E1ECE8", dark: "#D3E2DD", light: "#EDF4F1", line: "#C5D6D2", trunk: "#CFC6C3" };
/** Wind for a tree at `x`: gusts wander slowly through the picture. */
export const windAt = (t: number, x: number, seed = 0) => Math.sin(t / 34 - x / 260 + seed) * 0.6 + Math.sin(t / 57 - x / 410 + seed * 2.7) * 0.4;
/** A tree in light wind: the crown leans, its light and its shade follow a moment later. */
export const TreeInWind: React.FC<{ x: number; y: number; high: number; seed: string; t: number; tones?: TreeTones; wind?: number }> = ({ x, y, high, seed, t, tones = TREE, wind = 1 }) => {
  const { trunk, base, dark, light, leaves, bunches, bark } = treeOf(seed);
  const isNear = high > 180;
  const k = high / 100;
  const lean = (late: number) => windAt(t - late, x) * 1.5 * wind;
  const width = Math.min(2, 1.5 / k);
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(3)})`}>
      <path d={trunk} fill={tones.trunk} stroke={tones.trunk} strokeWidth="2.600" />{isNear && <path d={bark} fill="none" stroke="#D3C2B7" strokeWidth="0.800" />}
      <g transform={`skewX(${(-lean(0)).toFixed(3)})`}><path d={base} fill={tones.base} stroke={tones.line} strokeWidth={width.toFixed(2)} /></g>
      <g transform={`skewX(${(-lean(7) * 1.35).toFixed(3)})`}><path d={dark} fill={tones.dark} /></g>
      <g transform={`skewX(${(-lean(3) * 1.6).toFixed(3)})`}><path d={light} fill={tones.light} />{isNear && [false, true].map((isLight) => <path key={String(isLight)} d={bunches.filter((q) => q.isLight === isLight).map(({ d }) => d).join("")} fill={isLight ? "#DBEBE0" : "#C2D9CB"} stroke={isLight ? "#C0D8C9" : "#A9C6B6"} strokeWidth={(width * 0.62).toFixed(2)} />)}<path d={leaves} fill="none" stroke={tones.line} strokeWidth={(width * 0.8).toFixed(2)} /></g>
    </g>
  );
};
/** The same tree standing still, for woods in the distance. */
export const addTree = (sheet: Sheet, x: number, y: number, high: number, seed: string, tones = FAR_TREE) => {
  const k = high / 100;
  const place = (d: string) => scalePath(d, k, x, y);
  const { trunk, base, dark, light } = treeOf(seed);
  sheet.add(place(trunk), { fill: tones.trunk, line: tones.trunk, width: 2.4 * k }).add(place(base), { fill: tones.base, line: tones.line, width: 1.3 }).add(place(dark), { fill: tones.dark }).add(place(light), { fill: tones.light });
};
/** Moves and scales a path made of M L A C Q Z (absolute) and small letters (relative), without mirroring. */
export const scalePath = (d: string, k: number, x: number, y: number) =>
  d.replace(/([A-Za-z])([^A-Za-z]*)/g, (_, c: string, rest: string) => {
    const v = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const isRelative = c === c.toLowerCase();
    const [dx, dy] = isRelative ? [0, 0] : [x, y];
    const low = c.toLowerCase();
    if (low === "a") return c + v.map((q, i) => (i % 7 < 2 ? n1(q * k) : i % 7 < 5 ? String(q) : n1(q * k + (i % 7 === 5 ? dx : dy)))).join(" ");
    if (low === "h") return c + v.map((q) => n1(q * k + dx)).join(" ");
    if (low === "v") return c + v.map((q) => n1(q * k + dy)).join(" ");
    return c + v.map((q, i) => n1(q * k + (i % 2 ? dy : dx))).join(" ");
  });

/** A fir, foot at x y. */
export const addFir = (sheet: Sheet, x: number, y: number, high: number, fill: string, line: string) => {
  const half = high * 0.24;
  const tiers = range(4).map((i) => { const [top, low, b] = [y - high * (1 - i * 0.2), y - high * (0.62 - i * 0.185), half * (0.42 + i * 0.2)]; return { top, low, b }; });
  sheet.add(rect(x - high * 0.02, y - high * 0.1, high * 0.04, high * 0.1), { fill: TONE.wood });
  for (const { top, low, b } of [...tiers].reverse()) sheet.add(`M${n1(x)} ${n1(top)}Q${n1(x + b * 0.4)} ${n1(mix(top, low, 0.7))} ${n1(x + b)} ${n1(low)}Q${n1(x)} ${n1(low + b * 0.25)} ${n1(x - b)} ${n1(low)}Q${n1(x - b * 0.4)} ${n1(mix(top, low, 0.7))} ${n1(x)} ${n1(top)}Z`, { fill, line, width: 1.1 });
};

/* ------------------------------------------------------------------ smoke and steam */
/** Soft puffs that rise, widen and dissolve, for ever. `spot` = id of a `Spot` gradient. */
export const Puffs: React.FC<{ t: number; x: number; y: number; spot: string; count?: number; high?: number; size?: number; drift?: number; seed?: string; power?: number }> = ({ t, x, y, spot, count = 6, high = 90, size = 14, drift = 26, seed = "p", power = 1 }) => {
  const life = 190;
  return (
    <g>
      {range(count).map((i) => {
        const p = ((t + 400 + (i * life) / count) % life) / life;
        const side = Math.sin(p * 5 + i * 1.9 + rnd(seed + i) * 3) * size * 0.35;
        return <circle key={i} cx={(x + drift * p ** 1.4 + side * p).toFixed(2)} cy={(y - high * p).toFixed(2)} r={(size * (0.4 + 1.1 * p)).toFixed(2)} fill={`url(#${spot})`} opacity={(power * Math.sin(Math.PI * p) ** 1.4).toFixed(3)} />;
      })}
    </g>
  );
};
