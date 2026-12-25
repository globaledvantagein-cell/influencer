import { useKitConfig } from "../clock";
import { deriveZone } from "../textZone";
import { mix, type SceneFx } from "../vfxTools";
import { soft } from "./packTiming";

/** What the effects of pack 26 share: the page in pixels, strings for paths, small physics. Times are ticks of 1/30 s, fractional. */
export type Dot = readonly [number, number];
export const n1 = (v: number) => (Math.round(v * 100) / 100).toString();
export const open = (dots: readonly Dot[]) => (dots.length < 2 ? "" : `M${dots.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`);
export const poly = (dots: readonly Dot[]) => (dots.length < 3 ? "" : `${open(dots)}Z`);
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
export const box = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
export const plain = (id: string) => id.replace(/[^\w-]/g, "");

/** A smooth line through all dots (Catmull-Rom as cubic curves). */
export const smooth = (dots: readonly Dot[], isClosed = false) => {
  const n = dots.length;
  if (n < 3) return open(dots);
  const at = (i: number) => (isClosed ? dots[(i + n) % n] : dots[Math.min(n - 1, Math.max(0, i))]);
  let d = `M${n1(dots[0][0])} ${n1(dots[0][1])}`;
  for (let i = 0; i < (isClosed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
  }
  return isClosed ? `${d}Z` : d;
};

/** The page in pixels: where object and words stand, and `near` = the first free line under the words. */
export type Sheet = ReturnType<typeof sheetOf>;
export const sheetOf = (zone: SceneFx["zone"], W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const k = object.size / 200;
  return {
    W, H, isShort, object, k, middle: object.x + object.size / 2, foot: object.y + object.size * 0.965,
    words: { left: W / 2 - text.half, right: W / 2 + text.half, top: text.top, bottom: text.bottom }, near: text.bottom + 14,
    x: (board: number) => object.x + board * k, y: (board: number) => object.y + board * k,
  };
};
export const useSheet = (zone: SceneFx["zone"]) => { const { width, height } = useKitConfig(); return sheetOf(zone, width, height); };

/** A curve through dots with its length worked out, so that a thing can go along it at an even speed. */
export type Way = { dots: Dot[]; at: number[]; long: number };
export const wayOf = (dots: readonly Dot[], per = 14): Way => {
  const fine: Dot[] = [];
  const get = (i: number) => dots[Math.min(dots.length - 1, Math.max(0, i))];
  for (let i = 0; i < dots.length - 1; i++) for (let j = 0; j < per; j++) {
    const [a, b, c, d, u] = [get(i - 1), get(i), get(i + 1), get(i + 2), j / per];
    const q = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u);
    fine.push([q(0), q(1)]);
  }
  fine.push(dots[dots.length - 1]);
  const at = [0];
  for (let i = 1; i < fine.length; i++) at.push(at[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  return { dots: fine, at, long: at[at.length - 1] };
};
/** Place and direction after `s` pixels of the way (goes on straight before the start and behind the end). */
export const onWay = ({ dots, at, long }: Way, s: number): { x: number; y: number; dx: number; dy: number } => {
  let [low, high] = [0, at.length - 1];
  while (high - low > 1) { const mid = (low + high) >> 1; if (at[mid] <= s) low = mid; else high = mid; }
  const d = at[high] - at[low] || 1;
  const k = (Math.min(Math.max(s, -200), long + 200) - at[low]) / d;
  // directions of the two corners, mixed: nothing turns with a corner
  const dir = (i: number): Dot => { const [a, b] = [dots[Math.max(0, i - 1)], dots[Math.min(dots.length - 1, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const [u, v] = [dir(low), dir(high)];
  const kk = Math.min(1, Math.max(0, k));
  return { x: mix(dots[low][0], dots[high][0], k), y: mix(dots[low][1], dots[high][1], k), dx: mix(u[0], v[0], kk), dy: mix(u[1], v[1], kk) };
};

/** A piece of something that repeats every `every` ticks from `from` on: number and age of the turns that are alive, `life` ticks long. */
export const turnsOf = (t: number, from: number, every: number, life: number, until = Infinity) => {
  const out: { i: number; age: number }[] = [];
  const last = Math.floor((Math.min(t, until) - from) / every);
  for (let i = Math.max(0, Math.ceil((t - life - from) / every)); i <= last; i++) out.push({ i, age: t - from - i * every });
  return out;
};
/** 0 to 1 to 0 within a life, soft at both ends. */
export const seenIn = (age: number, life: number, come: number, go: number) => soft(age, 0, come) * (1 - soft(age, life - go, life));
