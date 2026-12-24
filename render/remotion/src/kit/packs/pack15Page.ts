import { useVideoConfig } from "remotion";
import { deriveZone } from "../textZone";
import type { SceneFx } from "../vfxTools";

/**
 * The two places where the instruments of pack 15 stand, each with its own units, and what lies between them:
 *  - the board of the hero object (0 ... 200 each way, as the object itself), `left` to `right` = the edges of the page there;
 *  - the floor: the free lower part of the page. Its middle of the lower edge is 0/0, up is minus. A Short is 360 units wide
 *    with about 175 free under the words, a wide picture 880 with free corners beside the words and a strip of about 65 under them.
 */
export type Spot = readonly [number, number];
export type Page = {
  isShort: boolean;
  board: { x: number; y: number; k: number; left: number; right: number; top: number; textTop: number }; // x, y, k: where it lies in the picture
  floor: { x: number; y: number; k: number; half: number; edge: number; high: number; words: number }; // edge = how far out things may stand: a scene comes 4 % closer; words = half their width
  /** A place of the board in units of the floor. */
  toFloor: (at: Spot) => Spot;
};
const BRAND_FOOT = { short: 268, long: 118 }; // px, lower edge of the brand line with some air
const FLOOR_WIDE = { short: 360, long: 880 };

export const usePage = (zone: SceneFx["zone"]): Page => {
  const { width: W, height: H } = useVideoConfig();
  const isShort = H > W;
  const { text, object } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const k = object.size / 200;
  const f = W / (isShort ? FLOOR_WIDE.short : FLOOR_WIDE.long);
  return {
    isShort,
    board: { x: object.x, y: object.y, k, left: -object.x / k, right: (W - object.x) / k, top: (BRAND_FOOT[isShort ? "short" : "long"] - object.y) / k, textTop: (text.top - object.y) / k },
    floor: { x: W / 2, y: H, k: f, half: W / 2 / f, edge: W / 2 / f - (isShort ? 0 : 13), high: (H - text.bottom) / f, words: text.half / f },
    toFloor: ([x, y]) => [(object.x + x * k - W / 2) / f, (object.y + y * k - H) / f],
  };
};
export const placeOf = ({ x, y, k }: { x: number; y: number; k: number }) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)})`;

/* ---------------------------------------------------------------- strings for paths */
export const n1 = (v: number) => v.toFixed(1);
export const n2 = (v: number) => v.toFixed(2);
export const poly = (spots: readonly Spot[]) => `M${spots.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Z`;
export const wire = (spots: readonly Spot[]) => (spots.length < 2 ? "" : `M${spots.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`);
export const box = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
/** A spring that is let go at 0 and rests at 1: `rate` = angular speed per frame, `damp` = decay per frame. */
export const springAt = (age: number, rate: number, damp: number) => (age <= 0 ? 0 : 1 - Math.exp(-damp * age) * (Math.cos(rate * age) + (damp / rate) * Math.sin(rate * age)));
const SIZES: Record<string, number> = { M: 2, L: 2, T: 2, Q: 4, S: 4, C: 6, H: 1, V: 1, A: 7, Z: 0 };
/** The same path, larger or smaller and in another place: so many things can share one path element. */
export const moved = (d: string, x: number, y: number, kx: number, ky = kx) => d.replace(/([a-zA-Z])([^a-zA-Z]*)/g, (_, command: string, rest: string) => {
  const kind = command.toUpperCase();
  const [dx, dy] = command === kind ? [x, y] : [0, 0];
  const size = SIZES[kind];
  const values = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number).map((v, i) => {
    const at = i % size;
    if (kind === "H") return v * kx + dx;
    if (kind === "V") return v * ky + dy;
    if (kind === "A") return at === 0 ? v * kx : at === 1 ? v * ky : at === 5 ? v * kx + dx : at === 6 ? v * ky + dy : v;
    return at % 2 ? v * ky + dy : v * kx + dx;
  });
  return command + values.map((v) => Math.round(v * 100) / 100).join(" ");
});
