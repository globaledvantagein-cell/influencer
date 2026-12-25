import React from "react";
import { deriveZone, type SceneZone } from "../textZone";
import { mix } from "../vfxTools";

/** What the four effects of pack 27 share: numbers for paths, the free room of the page, points in space, lines drawn bit by bit. */
export type P = readonly [number, number];
export type V = readonly [number, number, number];
/** A number for a path, two places after the point (much faster than toFixed, and it is called some thousand times a frame). */
export const n1 = (v: number) => String(Math.round(v * 100) / 100);
export const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
export const open = (points: readonly P[]) => (points.length ? `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}` : "");
export const poly = (points: readonly P[]) => (points.length ? `${open(points)}Z` : "");
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The page in pixels: what is free under the words, beside them and round the object. */
export const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  return { W, H, isShort, object, text, wordsLeft: W / 2 - text.half, wordsRight: W / 2 + text.half, near: text.bottom + 10, ceiling: isShort ? 268 : 124 };
};
export type Page = ReturnType<typeof pageOf>;

/** Turns a point round the x, then the y, then the z axis. y runs down, z runs towards us. */
export const turn = ([x, y, z]: V, ax: number, ay: number, az = 0): V => {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)];
  const [y1, z1] = [y * ca - z * sa, y * sa + z * ca];
  const [x2, z2] = [x * cb + z1 * sb, -x * sb + z1 * cb];
  return [x2 * cc - y1 * sc, x2 * sc + y1 * cc, z2];
};

/** A path of M, L, C and Q with absolute numbers as polylines, evenly enough for drawing them bit by bit. */
export const sample = (d: string, steps = 12): P[][] => {
  const lines: P[][] = [];
  for (const [, letter, body] of d.matchAll(/([MLCQ])([^MLCQ]*)/g)) {
    const v = (body.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (letter === "M") { lines.push([[v[0], v[1]]]); continue; }
    const now = lines[lines.length - 1] as [number, number][];
    const size = letter === "C" ? 6 : letter === "Q" ? 4 : 2;
    for (let i = 0; i + size <= v.length; i += size) {
      const [x0, y0] = now[now.length - 1];
      if (size === 2) { now.push([v[i], v[i + 1]]); continue; }
      const [ax, ay, bx, by, x3, y3] = size === 6 ? v.slice(i, i + 6) : [mix(x0, v[i], 2 / 3), mix(y0, v[i + 1], 2 / 3), mix(v[i + 2], v[i], 2 / 3), mix(v[i + 3], v[i + 1], 2 / 3), v[i + 2], v[i + 3]];
      for (let k = 1; k <= steps; k++) {
        const u = k / steps; const w = 1 - u;
        now.push([w * w * w * x0 + 3 * w * w * u * ax + 3 * w * u * u * bx + u * u * u * x3, w * w * w * y0 + 3 * w * w * u * ay + 3 * w * u * u * by + u * u * u * y3]);
      }
    }
  }
  return lines;
};
export const circle = (cx: number, cy: number, r: number, ry = r, n = 28, from = -Math.PI / 2): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry] as const; });

/** Polylines one after the other as the way of a pen; between two lines it is lifted and moves faster. */
export type Way = { lines: readonly (readonly P[])[]; at: number[][]; whole: number };
const LIFTED = 0.35;
export const wayOf = (lines: readonly (readonly P[])[]): Way => {
  let s = 0;
  const at = lines.map((points, j) => {
    if (j) { const [a, b] = [lines[j - 1][lines[j - 1].length - 1], points[0]]; s += Math.hypot(b[0] - a[0], b[1] - a[1]) * LIFTED; }
    return points.map((p, i) => { if (i) s += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]); return s; });
  });
  return { lines, at, whole: s };
};
/** The part that is drawn when the pen has come as far as `k` (0 to 1), and where the pen is; `isDown` = it touches. */
export const drawnTo = (way: Way, k: number): { lines: P[][]; tip: P; isDown: boolean } => {
  const s = clamp01(k) * way.whole;
  const lines: P[][] = [];
  let tip: P = way.lines[0][0];
  let isDown = false;
  for (let j = 0; j < way.lines.length; j++) {
    const [points, at] = [way.lines[j], way.at[j]];
    if (at[0] >= s) {
      if (j) { const from = way.at[j - 1][way.at[j - 1].length - 1]; const u = clamp01((s - from) / Math.max(1e-6, at[0] - from)); const last = way.lines[j - 1]; const a = last[last.length - 1]; tip = [mix(a[0], points[0][0], u), mix(a[1], points[0][1], u)]; isDown = false; }
      break;
    }
    const part: P[] = [];
    isDown = true;
    for (let i = 0; i < points.length; i++) {
      if (at[i] <= s) { part.push(points[i]); tip = points[i]; continue; }
      const u = (s - at[i - 1]) / (at[i] - at[i - 1]);
      tip = [mix(points[i - 1][0], points[i][0], u), mix(points[i - 1][1], points[i][1], u)];
      part.push(tip);
      break;
    }
    lines.push(part);
    if (at[at.length - 1] > s) break; // the pen is in the middle of this line
  }
  return { lines, tip, isDown };
};

/** A path with an ink line round it: a pipe, a rod, a cord. */
export const Rod: React.FC<{ d: string; w: number; fill: string; ink: string; edge?: number; shine?: string }> = ({ d, w, fill, ink, edge = 8, shine }) => (
  <g fill="none"><path d={d} stroke={ink} strokeWidth={w + edge} /><path d={d} stroke={fill} strokeWidth={w} />{shine && <path d={d} stroke={shine} strokeWidth={w * 0.3} transform={`translate(${n1(-w * 0.16)} ${n1(-w * 0.16)})`} />}</g>
);
