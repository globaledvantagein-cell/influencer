import type { SceneZone } from "../textZone";
import { pick } from "../vfxTools";

/** What the four effects of pack 23 share: the page in units of 1/1080 of its short side, small path helpers, soft distance to the words. */
export type Spot = readonly [number, number];
/** Two decimals: with one, slow things on the board of the object (3 px a unit) visibly go in steps. */
export const fine = (v: number) => v.toFixed(2);
export const box = (x: number, y: number, w: number, h: number) => `M${fine(x)} ${fine(y)}h${fine(w)}v${fine(h)}h${fine(-w)}Z`;
export const poly = (points: readonly Spot[], isOpen = false) => `M${points.map(([x, y]) => `${fine(x)} ${fine(y)}`).join("L")}${isOpen ? "" : "Z"}`;
/** The width is twice the rounded radius: a chord longer than that would make the browser enlarge the whole ellipse for one frame. */
export const ellipse = (x: number, y: number, rx: number, ry = rx) => { const [a, b] = [fine(rx), fine(ry)]; const wide = fine(Number(a) * 2); return `M${fine(x - rx)} ${fine(y)}a${a} ${b} 0 1 0 ${wide} 0a${a} ${b} 0 1 0 -${wide} 0Z`; };
export const between01 = (i: number, what: string, from = 0, to = 1) => from + (to - from) * pick(i, `p23-${what}`);

export type Page = ReturnType<typeof pageOf>;
export const pageOf = (zone: SceneZone | undefined, W: number, H: number, u: number) => {
  const [w, h] = [W / u, H / u];
  const isShort = h > w;
  const object = zone ? { x: zone.object.x / u, y: zone.object.y / u, size: zone.object.size / u } : isShort ? { x: 240, y: 357, size: 600 } : { x: 725, y: 170, size: 470 };
  const text = zone ? { half: zone.text.half / u, top: zone.text.top / u, bottom: zone.text.bottom / u } : isShort ? { half: 440, top: 1000, bottom: 1270 } : { half: 700, top: 700, bottom: 880 };
  return { w, h, isShort, object, text, unit: object.size / 200, left: w / 2 - text.half, right: w / 2 + text.half };
};
/** How far a place is from the box of the words; 0 inside. */
export const awayFromWords = ({ left, right, text }: Page, x: number, y: number) => Math.hypot(Math.max(0, left - x, x - right), Math.max(0, text.top - y, y - text.bottom));
