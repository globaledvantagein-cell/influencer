import { deriveZone, type SceneZone } from "../textZone";
import { mix, pick } from "../vfxTools";

/** What the four effects of pack 29 share: where the page is free, soft times, short ways to write a path. */
export type P = readonly [number, number];
export type Box = { left: number; right: number; top: number; bottom: number };

/** The page in pixels. `sides` (16:9) = the free room left and right: beside the words if it is wide enough there, else beside the object only. */
export const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const [wordsLeft, wordsRight] = [W / 2 - text.half, W / 2 + text.half];
  const hasObject = text.top > object.y + object.size * 0.6; // a list or a chart has none: then only the strips beside the words are free
  const isWide = wordsLeft >= 330 || !hasObject;
  const inner = Math.max(130, isWide ? Math.min(wordsLeft, hasObject ? object.x : W) - 24 : object.x - 40);
  const bottom = isWide ? H : text.top - 16;
  const sides: [Box, Box] = [{ left: 0, right: inner, top: 0, bottom }, { left: W - inner, right: W, top: 0, bottom }];
  return { W, H, isShort, isWide, object, wordsLeft, wordsRight, wordsTop: text.top, near: text.bottom + 10, sides };
};
export type Page = ReturnType<typeof pageOf>;

const inside = (k: number) => Math.min(1, Math.max(0, k));
/** 0 to 1 between two moments, without a corner at either end. */
export const soft = (t: number, from: number, to: number) => { const u = inside((t - from) / (to - from)); return u * u * u * (u * (6 * u - 15) + 10); };
/** Up and down again. */
export const hump = (age: number, long: number) => (age <= 0 || age >= long ? 0 : Math.sin((Math.PI * age) / long) ** 2);
/** A push that comes softly, is strongest (1) at `peak` and dies away slowly. */
export const nudge = (age: number, peak: number) => { if (age <= 0) return 0; const x = (2 * age) / peak; return ((x * x) / 4) * Math.exp(2 - x); };
export const TAU = Math.PI * 2;
export const rnd = (i: number, what: string) => pick(i, `p29-${what}`);
export const between = (i: number, what: string, a: number, b: number) => mix(a, b, rnd(i, what));

export const n1 = (v: number) => v.toFixed(1);
export const n2 = (v: number) => v.toFixed(2);
export const open = (points: readonly P[]) => `M${points.map(([x, y]) => `${n2(x)} ${n2(y)}`).join("L")}`;
export const poly = (points: readonly P[]) => `${open(points)}Z`;
export const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n2(x - rx)} ${n2(y)}a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(rx * 2)} 0a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(-rx * 2)} 0Z`;
/** A rounded plate round its middle. */
export const plate = (x: number, y: number, w: number, h: number, r: number) => {
  const q = Math.min(r, w / 2, h / 2);
  return `M${n2(x - w / 2 + q)} ${n2(y - h / 2)}h${n2(w - 2 * q)}a${n2(q)} ${n2(q)} 0 0 1 ${n2(q)} ${n2(q)}v${n2(h - 2 * q)}a${n2(q)} ${n2(q)} 0 0 1 ${n2(-q)} ${n2(q)}h${n2(-(w - 2 * q))}a${n2(q)} ${n2(q)} 0 0 1 ${n2(-q)} ${n2(-q)}v${n2(-(h - 2 * q))}a${n2(q)} ${n2(q)} 0 0 1 ${n2(q)} ${n2(-q)}Z`;
};
