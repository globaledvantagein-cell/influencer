import { deriveZone, type SceneZone } from "../textZone";
import { mix } from "../vfxTools";
import { n1 } from "./pack14Board";

/**
 * Where the scenes of pack 20 stand, in units of the object's 200 x 200 board. A strip of land, about 190 high, with two places
 * A and B on it, each about 180 wide: on a Short it fills the page below the words, on 16:9 it runs behind the object, with
 * A on its left and B on its right side. So every scene has the same size in both formats.
 */
export const SPARE = 34; // the land goes on past the edges, for the slow push of the camera
export const landOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const k = object.size / 200;
  const [x, y] = [(px: number) => (px - object.x) / k, (px: number) => (px - object.y) / k];
  const [left, right, foot] = [x(0), x(W), y(H)];
  const words = { left: x(W / 2 - text.half), right: x(W / 2 + text.half), top: y(text.top), bottom: y(text.bottom) };
  const top = isShort ? words.bottom : -8; // upper edge of the sky
  const ground = isShort ? foot - 24 : words.top - 17;
  const size = isShort ? Math.min(1.06, (ground - top - 6) / 194) : 1;
  const away = isShort ? (right - left) / 4 : 264;
  // the free lanes left and right of the words, by which things come up to the object and go down again
  const lane = isShort ? [Math.min((left + words.left) / 2, words.left - 14), Math.max((right + words.right) / 2, words.right + 14)] : [-40, 240];
  return { isShort, left, right, foot, words, top, ground, end: isShort ? foot + SPARE : words.top - 1, size, a: 100 - away, b: 100 + away, lane, room: isShort ? Math.max(6, (object.y - 268) / k) : 52, place: `translate(${n1(object.x)} ${n1(object.y)}) scale(${k.toFixed(4)})` };
};
export type Land = ReturnType<typeof landOf>;

/** A smooth way through points (Catmull-Rom), measured: `at(s)` = the point after the length s. */
export const wayOf = (points: readonly (readonly number[])[], parts = 20) => {
  const all: number[][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p, a, b, q] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let j = i ? 1 : 0; j <= parts; j++) {
      const k = j / parts;
      all.push(a.map((v, d) => 0.5 * (2 * v + (b[d] - p[d]) * k + (2 * p[d] - 5 * v + 4 * b[d] - q[d]) * k * k + (3 * v - p[d] - 3 * b[d] + q[d]) * k ** 3)));
    }
  }
  const far = [0];
  for (let i = 1; i < all.length; i++) far.push(far[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const long = far[far.length - 1];
  const at = (s: number) => {
    let [lo, hi] = [0, far.length - 1];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (far[mid] <= s) lo = mid; else hi = mid; }
    const k = Math.min(1, Math.max(0, (s - far[lo]) / (far[hi] - far[lo] || 1)));
    return all[lo].map((v, d) => mix(v, all[hi][d], k));
  };
  return { long, at };
};
