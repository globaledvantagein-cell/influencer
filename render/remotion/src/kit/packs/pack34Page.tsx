import React, { useLayoutEffect, useState } from "react";
import { Img, useDelayRender } from "remotion";
import { deriveZone, type SceneZone } from "../textZone";
import { mix, pick } from "../vfxTools";

/** What the openers and endings of pack 34 share: where the page is free, still planes drawn once, papers that tumble, soft times. */
export type P = readonly [number, number];
export type Box = { x: number; y: number; w: number; h: number };
export const TAU = Math.PI * 2;
export const range = (n: number) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => i);
export const rnd = (seed: string | number, a = 0, b = 1) => a + (b - a) * pick(0, `p34-${seed}`);
const inside = (k: number) => Math.min(1, Math.max(0, k));
/** 0 to 1 between two moments, without a corner at either end. */
export const soft = (t: number, from: number, to: number) => { const u = inside((t - from) / (to - from)); return u * u * u * (u * (6 * u - 15) + 10); };
/** Up and down again. */
export const hump = (age: number, long: number) => (age <= 0 || age >= long ? 0 : Math.sin((Math.PI * age) / long) ** 2);
export const n1 = (v: number) => v.toFixed(1);
export const n2 = (v: number) => v.toFixed(2);
export { mix };

/* ------------------------------------------------------------------ the page */
/** Where the words, the object and the site name are, in pixels. A scene without an object (a list, the ending) has only words. */
export const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const hasObject = text.top > object.y + object.size * 0.6;
  const name: Box = isShort ? { x: 300, y: 192, w: 480, h: 72 } : { x: 1370, y: 45, w: 480, h: 74 };
  return { W, H, isShort, object, text, hasObject, name, top: hasObject ? Math.min(object.y, text.top) : text.top, left: W / 2 - text.half, right: W / 2 + text.half };
};
export type Page = ReturnType<typeof pageOf>;
/** How free a point is: 0 on the words or the site name, 1 from `margin` pixels away from them. */
export const freeAt = ({ text, name, W }: Page, x: number, y: number, margin = 70, gap = 8) => {
  const away = (l: number, r: number, t: number, b: number) => Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b));
  const d = Math.min(away(W / 2 - text.half, W / 2 + text.half, text.top, text.bottom), away(name.x, name.x + name.w, name.y, name.y + name.h));
  return soft(d, gap, gap + margin);
};

/* ------------------------------------------------------------------ still planes */
export type C = CanvasRenderingContext2D;
export type Paint = (c: C) => void;
/**
 * A plane that never changes, drawn once into a bitmap when the scene opens, so shadows, light and hundreds of details cost nothing
 * from then on. `paint` works in pixels of the page and has to stay the same function (useMemo).
 */
export const Baked: React.FC<{ box: Box; paint: Paint; style?: React.CSSProperties }> = ({ box: { x, y, w, h }, paint, style }) => {
  const { delayRender, continueRender } = useDelayRender();
  const [src, setSrc] = useState<string | null>(null);
  useLayoutEffect(() => {
    const handle = delayRender("Drawing a still plane of pack 34");
    const canvas = document.createElement("canvas");
    const c = canvas.getContext("2d");
    if (c) {
      const dots = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dots);
      canvas.height = Math.round(h * dots);
      c.setTransform(dots, 0, 0, dots, -x * dots, -y * dots);
      c.lineJoin = "round";
      c.lineCap = "round";
      paint(c);
      setSrc(canvas.toDataURL("image/png"));
    }
    continueRender(handle);
    return () => continueRender(handle);
  }, [x, y, w, h, paint, delayRender, continueRender]);
  return src ? <Img src={src} style={{ position: "absolute", left: x, top: y, width: w, height: h, maxWidth: "none", ...style }} /> : null;
};
/** A box on whole tens, so that its dots lie on those of the picture at every size. */
export const boxOf = (left: number, top: number, right: number, bottom: number): Box => {
  const [x, y] = [Math.floor(left / 10) * 10, Math.floor(top / 10) * 10];
  return { x, y, w: Math.max(10, Math.ceil((right - x) / 10) * 10), h: Math.max(10, Math.ceil((bottom - y) / 10) * 10) };
};
type Style = { fill?: string | CanvasGradient; line?: string | CanvasGradient; width?: number; a?: number; hasHoles?: boolean };
/** A pen that draws nothing: for asking a painter where its windows are. */
export const SILENT = new Proxy({}, { get: () => () => ({ addColorStop: () => undefined }), set: () => true }) as C;
export const put = (c: C, d: string | Path2D, { fill, line: stroke, width = 2, a = 1, hasHoles }: Style) => {
  if (c === SILENT) return;
  const path = typeof d === "string" ? new Path2D(d) : d;
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  if (fill) { c.fillStyle = fill; c.fill(path, hasHoles ? "evenodd" : "nonzero"); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(path); }
  c.globalAlpha = was;
};
/** Draws with a soft shadow round what it draws. */
export const shaded = (c: C, { color, blur, dx = 0, dy = 0 }: { color: string; blur: number; dx?: number; dy?: number }, draw: () => void) => {
  const dots = window.devicePixelRatio || 1; // shadows ignore the scale of the drawing
  c.save();
  c.shadowColor = color;
  c.shadowBlur = blur * dots;
  c.shadowOffsetX = dx * dots;
  c.shadowOffsetY = dy * dots;
  draw();
  c.restore();
};
type Stop = readonly [number, string];
const withStops = (g: CanvasGradient, stops: Stop[]) => { for (const [at, color] of stops) g.addColorStop(at, color); return g; };
export const down = (c: C, y0: number, y1: number, ...stops: Stop[]) => withStops(c.createLinearGradient(0, y0, 0, y1), stops);
export const round = (c: C, x: number, y: number, r0: number, r1: number, ...stops: Stop[]) => withStops(c.createRadialGradient(x, y, r0, x, y, r1), stops);
/** Wipes out softly between two heights: at `y0` all is left, at `y1` and beyond nothing. */
export const wipe = (c: C, box: Box, y0: number, y1: number) => {
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = down(c, y0, y1, [0, "rgba(0,0,0,0)"], [0.25, "rgba(0,0,0,.14)"], [0.5, "rgba(0,0,0,.5)"], [0.75, "rgba(0,0,0,.86)"], [1, "rgba(0,0,0,1)"]);
  if (y0 < y1) c.fillRect(box.x, y0, box.w, box.y + box.h - y0);
  else c.fillRect(box.x, box.y, box.w, y0 - box.y);
  c.restore();
};
const parts = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const rgba = (hex: string, a: number) => `rgba(${parts(hex).join(",")},${a.toFixed(3)})`;
export const blend = (from: string, to: string, k: number) => { const other = parts(to); return `#${parts(from).map((a, i) => Math.round(a + (other[i] - a) * inside(k)).toString(16).padStart(2, "0")).join("")}`; };

/* ------------------------------------------------------------------ paths */
export const rect = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 1 ${n1(-2 * rx)} 0Z`;
export const line = (...points: readonly P[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`;
export const poly = (...points: readonly P[]) => `${line(...points)}Z`;
/** A soft line through points (Catmull-Rom). */
export const curve = (points: readonly P[]) => {
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  return points.slice(1).reduce((d, [x, y], i) => {
    const [[ax, ay], [bx, by], [cx, cy]] = [at(i - 1), at(i), at(i + 2)];
    return `${d}C${n1(bx + (x - ax) / 6)} ${n1(by + (y - ay) / 6)} ${n1(x - (cx - bx) / 6)} ${n1(y - (cy - by) / 6)} ${n1(x)} ${n1(y)}`;
  }, `M${n1(points[0][0])} ${n1(points[0][1])}`);
};
/** A plate with round corners, round its middle. */
export const plate = (x: number, y: number, w: number, h: number, r: number) => {
  const q = Math.min(r, w / 2, h / 2);
  const turn = (dx: number, dy: number) => `a${n1(q)} ${n1(q)} 0 0 1 ${n1(dx * q)} ${n1(dy * q)}`;
  return `M${n1(x - w / 2 + q)} ${n1(y - h / 2)}h${n1(w - 2 * q)}${turn(1, 1)}v${n1(h - 2 * q)}${turn(-1, 1)}h${n1(2 * q - w)}${turn(-1, -1)}v${n1(2 * q - h)}${turn(1, -1)}Z`;
};
/** A crown of leaves: bulges round an oval. */
export const bulges = (x: number, y: number, rx: number, ry: number, n: number, seed: string) => {
  const points = range(n).map((i) => { const a = ((i + rnd(`${seed}a${i}`, -0.25, 0.25)) / n) * TAU; const k = rnd(`${seed}r${i}`, 0.86, 1.06); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] as const; });
  return `${points.reduce((d, [px, py], i) => { const [qx, qy] = points[(i + n - 1) % n]; const r = Math.hypot(px - qx, py - qy) * 0.6; return `${d}A${n1(r)} ${n1(r)} 0 0 1 ${n1(px)} ${n1(py)}`; }, `M${n1(points[n - 1][0])} ${n1(points[n - 1][1])}`)}Z`;
};
/** A cloud with a flat foot at `y`, `w` wide: five bulges, the middle one the highest. */
export const cloud = (x: number, y: number, w: number, seed: string) => {
  const heights = [0, 0.11, 0.24, 0.3, 0.17, 0.02].map((h, i) => (i === 0 ? 0.09 : h * rnd(`${seed}h${i}`, 0.85, 1.1)));
  const xs = [-0.5, -0.36, -0.14, 0.1, 0.32, 0.5].map((k) => x + k * w);
  const steps = xs.slice(1).map((px, i) => { const [qx, qy, py] = [xs[i], y - heights[i] * w, y - heights[i + 1] * w]; const r = Math.hypot(px - qx, py - qy) * 0.58; return `A${n1(r)} ${n1(r)} 0 0 1 ${n1(px)} ${n1(py)}`; }).join("");
  return `M${n1(xs[0])} ${n1(y)}Q${n1(xs[0] - w * 0.06)} ${n1(y - w * 0.05)} ${n1(xs[0])} ${n1(y - 0.09 * w)}${steps}Q${n1(xs[5] + w * 0.03)} ${n1(y)} ${n1(xs[5] - w * 0.03)} ${n1(y)}Z`;
};

/* ------------------------------------------------------------------ papers in the air */
export type Leaf = { kind: "sheet" | "letter" | "card" | "plane"; color: string; dark: string };
const WHITE = { color: "#FFFFFF", dark: "#CBD6EA" };
export const LEAVES: readonly Leaf[] = [
  { kind: "sheet", ...WHITE }, { kind: "letter", color: "#FFF4D6", dark: "#E6CD8E" }, { kind: "sheet", ...WHITE }, { kind: "card", color: "#FFC53D", dark: "#E0A211" }, { kind: "plane", color: "#FFFFFF", dark: "#BFD0EE" },
  { kind: "sheet", color: "#6FA3F7", dark: "#1F6FEB" }, { kind: "letter", ...WHITE }, { kind: "card", color: "#DD1F26", dark: "#A8141A" }, { kind: "sheet", color: "#22A05A", dark: "#17804A" },
];
export type Turn = readonly [number, number, number];
/** Where a point of a thing lands that is turned round x, y and z and seen from the front with a little perspective. */
const spaceOf = (x: number, y: number, k: number, [ax, ay, az]: Turn) => {
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(ax), Math.cos(ax), Math.sin(ay), Math.cos(ay), Math.sin(az), Math.cos(az)];
  const at = (u: number, v: number, w = 0): P => {
    const [x1, z1] = [u * cy + w * sy, w * cy - u * sy];
    const [y2, z2] = [v * cx - z1 * sx, v * sx + z1 * cx];
    const far = 1 / (1 + z2 * 0.35);
    return [x + (x1 * cz - y2 * sz) * k * far, y + (x1 * sz + y2 * cz) * k * far];
  };
  return { at, isFront: cx * cy >= 0 };
};
/** A small paper that tumbles in space: `k` = size in pixels, `turn` in radians. It fades without an opacity group. */
export const Paper: React.FC<{ leaf: Leaf; x: number; y: number; k: number; turn: Turn; seen: number; ink?: string }> = ({ leaf: { kind, color, dark }, x, y, k, turn, seen, ink = "#0C1628" }) => {
  const { at, isFront } = spaceOf(x, y, k, turn);
  const pen = Math.min(4.2, Math.max(0.8, k * 0.055));
  const look = { stroke: ink, strokeWidth: n2(pen), strokeLinejoin: "round" as const, strokeOpacity: n2(seen), fillOpacity: n2(seen) };
  if (kind === "plane") {
    const [nose, tail, left, right, keel] = [at(0.75, 0), at(-0.5, 0), at(-0.62, -0.5), at(-0.62, 0.5), at(-0.45, 0, 0.32)];
    return <><path d={poly(nose, keel, tail)} fill={dark} {...look} /><path d={poly(nose, left, tail)} fill={color} {...look} /><path d={poly(nose, right, tail)} fill={blend(color, dark, 0.35)} {...look} /></>;
  }
  const [w, h] = kind === "sheet" ? [0.36, 0.5] : [0.5, 0.34];
  const [a, b, e, f] = [at(-w, -h), at(w, -h), at(w, h), at(-w, h)];
  const marks = kind === "letter" ? line(a, at(0, h * 0.15), b) : range(3).map((i) => line(at(-w * 0.62, h * (-0.45 + i * 0.42)), at(w * (i === 2 ? 0.1 : 0.62), h * (-0.45 + i * 0.42)))).join("");
  const print = color === "#FFFFFF" ? "#8FA3C6" : dark;
  return <><path d={poly(a, b, e, f)} fill={isFront ? color : dark} {...look} />{isFront && k > 14 && <path d={marks} fill="none" stroke={print} strokeWidth={n2(pen * 0.85)} strokeOpacity={n2(seen)} strokeLinecap="round" />}</>;
};
