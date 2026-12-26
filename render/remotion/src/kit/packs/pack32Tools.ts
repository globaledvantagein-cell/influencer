import { interpolate } from "remotion";
import { clamp } from "../motion";
import { deriveZone, type SceneZone } from "../textZone";
import { mix, pick } from "../vfxTools";
import type { Spot } from "./pack32Map";

/** What the four effects of pack 32 share: where the page is free, soft times, short ways to write a path, a camera over a map. */
export type Box = { left: number; right: number; top: number; bottom: number };

/** The page in pixels. `near` = first free line below the words. `sides` (16:9) = the free room left and right of the words, or of the object only if the words are too wide. */
export const pageOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const [wordsLeft, wordsRight] = [W / 2 - text.half, W / 2 + text.half];
  const hasObject = text.top > object.y + object.size * 0.6 || (!isShort && text.top > H * 0.42); // a list or a chart has none: then only the strips beside the words are free
  const isWide = wordsLeft >= 330 || !hasObject;
  const inner = Math.max(130, isWide ? Math.min(wordsLeft, hasObject ? object.x : W) - 24 : object.x - 40);
  const bottom = isWide ? H : text.top - 16;
  const sides: [Box, Box] = [{ left: 0, right: inner, top: 0, bottom }, { left: W - inner, right: W, top: 130, bottom }];
  return { W, H, isShort, isWide, hasObject, object, wordsLeft, wordsRight, wordsTop: text.top, near: text.bottom + 10, sides };
};
export type Page = ReturnType<typeof pageOf>;

export const TAU = Math.PI * 2;
export const inside = (k: number, low = 0, high = 1) => Math.min(high, Math.max(low, k));
/** 0 to 1 between two moments, without a corner at either end. */
export const soft = (t: number, from: number, to: number) => { const u = inside((t - from) / (to - from)); return u * u * u * (u * (6 * u - 15) + 10); };
/** Up and down again. */
export const hump = (age: number, long: number) => (age <= 0 || age >= long ? 0 : Math.sin((Math.PI * age) / long) ** 2);
export const along = (t: number, at: number[], to: number[]) => interpolate(t, at, to, clamp);
export const rnd = (i: number, what: string) => pick(i, `p32-${what}`);
export const between = (i: number, what: string, a: number, b: number) => mix(a, b, rnd(i, what));

export const n1 = (v: number) => String(Math.round(v * 10) / 10);
export const n2 = (v: number) => String(Math.round(v * 100) / 100);
export const n3 = (v: number) => String(Math.round(v * 1000) / 1000);
export const open = (points: readonly Spot[]) => `M${points.map(([x, y]) => `${n2(x)} ${n2(y)}`).join("L")}`;
export const poly = (points: readonly Spot[]) => `${open(points)}Z`;
export const box = (x: number, y: number, w: number, h: number) => `M${n2(x)} ${n2(y)}h${n2(w)}v${n2(h)}h${n2(-w)}Z`;
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n2(x - rx)} ${n2(y)}a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(rx * 2)} 0a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(-rx * 2)} 0Z`;
/** Between two colours (#rrggbb). */
export const tint = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), inside(k))).toString(16).padStart(2, "0")).join("")}`;

/** A camera that looks down on a map lying on a table: turned by `turn`, tilted by `tilt` (0 = from straight above), `far` = distance in map units. */
export type Camera = { x: number; y: number; s: number; turn: number; tilt: number; far: number };
export type Seen = (x: number, y: number, z?: number) => readonly [number, number, number]; // on the page: x, y, how much bigger than at the middle
export const lookOf = ({ x: cx, y: cy, s, turn, tilt, far }: Camera): Seen => {
  const [ct, st, ca, sa] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
  return (x, y, z = 0) => {
    const [a, b] = [x * ct - y * st, x * st + y * ct];
    const k = far / (far - (b * sa + z * ca));
    return [cx + a * s * k, cy + (b * ca - z * sa) * s * k, k];
  };
};
/** The same camera moved and scaled so that the country fills the page from `top` to `bottom`, but is never wider than `wide`. */
export const fitCamera = (camera: Camera, top: number, bottom: number, wide: number, { high = 2, thick = 0 } = {}): Camera => {
  let now = { ...camera };
  for (let i = 0; i < 6; i++) {
    const look = lookOf(now);
    const [a, b] = [look(0, -43.5, high)[1], look(0, 46.5, 0)[1] + thick];
    const s = now.s * Math.min((bottom - top - thick) / (b - a - thick), wide / (look(33, 5)[0] - look(-33, 5)[0]));
    now = { ...now, s };
    const again = lookOf(now);
    now.y += (top + bottom) / 2 - (again(0, -43.5, high)[1] + again(0, 46.5, 0)[1] + thick) / 2;
  }
  return now;
};
