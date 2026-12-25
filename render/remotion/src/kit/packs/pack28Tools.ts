import type { SceneZone } from "../textZone";

/** What the four effects of pack 28 share: short path writers, the places that must stay free, a small camera. */
export type Spot = readonly [number, number];
export type Rect = readonly [number, number, number, number]; // left, top, right, bottom
export const fine = (v: number) => v.toFixed(1);
export const poly = (p: readonly Spot[], isOpen = false) => `M${p.map(([x, y]) => `${fine(x)} ${fine(y)}`).join("L")}${isOpen ? "" : "Z"}`;
export const box = (x: number, y: number, w: number, h: number) => `M${fine(x)} ${fine(y)}h${fine(w)}v${fine(h)}h${fine(-w)}Z`;
export const oval = (x: number, y: number, rx: number, ry = rx) => `M${fine(x - rx)} ${fine(y)}a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(rx * 2)} 0a${fine(rx)} ${fine(ry)} 0 1 0 ${fine(-rx * 2)} 0Z`;
export const hold = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The words, the site name and the object as boxes of the picture. */
export const keptFree = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const z = zone ?? { text: { half: W * 0.42, top: H * 0.52, bottom: H * 0.68 }, object: { x: W / 2 - 300, y: H * 0.19, size: 600 } };
  const text: Rect = [W / 2 - z.text.half, z.text.top, W / 2 + z.text.half, z.text.bottom];
  const site: Rect = isShort ? [W / 2 - 250, 186, W / 2 + 250, 268] : [W - 460, 44, W - 60, 120];
  const { x, y, size } = z.object;
  const object: Rect = [x, y, x + size, y + size];
  return { isShort, text, site, object };
};
export const isInside = ([l, t, r, b]: Rect, x: number, y: number) => x > l && x < r && y > t && y < b;
