import { deriveZone, type SceneZone } from "../textZone";

/**
 * Pack 24: where things stand on the page, and the small tools its effects share. All in pixels of the picture; `k` is the
 * size of a unit of the object's 200 x 200 board.
 */
export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];
export type Page = {
  isShort: boolean; W: number; H: number;
  k: number; x: number; y: number; // the object's board: size of a unit, upper left corner
  words: { left: number; right: number; top: number; bottom: number };
  low: number; // from here down the page is free over its full width
};
export const pageOf = (zone: SceneZone | undefined, W: number, H: number): Page => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  return { isShort, W, H, k: object.size / 200, x: object.x, y: object.y, words: { left: W / 2 - text.half, right: W / 2 + text.half, top: text.top, bottom: text.bottom }, low: Math.min(H - 150, text.bottom + (isShort ? 34 : 10)) };
};

export const f1 = (v: number) => (Math.round(v * 10) / 10).toString();
export const f2 = (v: number) => (Math.round(v * 100) / 100).toString();
/** For scales: with two places a thing that grows slowly would move in steps. */
export const f4 = (n: number) => n.toFixed(4);
export const wireOf = (spots: readonly P2[]) => (spots.length < 2 ? "" : `M${spots.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L")}`);
export const shapeOf = (spots: readonly P2[]) => (spots.length < 3 ? "" : `${wireOf(spots)}Z`);
export const boxOf = (x: number, y: number, w: number, h: number) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
export const ovalOf = (x: number, y: number, rx: number, ry = rx) => `M${f1(x - rx)} ${f1(y)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;
/** A soft curve through the middles between the points; `isClosed` = it runs round. */
export const curveOf = (spots: readonly P2[], isClosed = false, round: (v: number) => string = f2) => {
  const n = spots.length;
  if (n < 3) return wireOf(spots);
  const mid = (i: number): P2 => [(spots[i % n][0] + spots[(i + 1) % n][0]) / 2, (spots[i % n][1] + spots[(i + 1) % n][1]) / 2];
  const at = ([x, y]: P2) => `${round(x)} ${round(y)}`;
  if (isClosed) return `M${at(mid(n - 1))}${spots.map((q, i) => `Q${at(q)} ${at(mid(i))}`).join("")}Z`;
  return `M${at(spots[0])}L${at(mid(0))}${spots.slice(1, -1).map((q, i) => `Q${at(q)} ${at(mid(i + 1))}`).join("")}L${at(spots[n - 1])}`;
};
/** The outline round a cloud of points (Andrew's monotone chain): what a convex body covers. */
export const hullOf = (spots: readonly P2[]): P2[] => {
  const s = [...spots].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]) => {
    const out: P2[] = [];
    for (const q of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(s), ...half([...s].reverse())];
};
