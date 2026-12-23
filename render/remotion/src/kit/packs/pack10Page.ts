import { deriveZone, type SceneZone } from "../textZone";

/**
 * One drawing for every length of headline. A scene centres object and words in a box and scales both to fit, so the
 * object can be big or small and stand higher or lower. The effects of this pack are drawn in units of the page (3 px on
 * a Short, 2.18 px on a wide page, 100 = middle of the page), and what lies on the page keeps its place: only the things
 * at the object follow it, through `x`, `y` and `k`. With the biggest object these units are those of its own board.
 *   Short: page x -80..280, y -119..521, words between 212 and 330, 161 units wide at most to both sides
 *   Long:  page x -340..540, y -89..406, words between 206 and 306, 378 units wide at most to both sides
 */
export type Page = {
  isShort: boolean;
  k: number; // size of the object, 1 = the biggest
  top: number; // upper edge of its board
  x: (board: number) => number;
  y: (board: number) => number;
  to: string; // transform of a group that is drawn in units of the page
  object: string; // inside such a group: a group drawn on the object's board
};
const PX = { short: 3, long: 2.18 };
const n = (v: number) => v.toFixed(3);
const pageWith = (isShort: boolean, k: number, top: number, to: string): Page => ({
  isShort, k, top, to,
  x: (board) => 100 + (board - 100) * k,
  y: (board) => top + board * k,
  object: `translate(100 ${n(top)}) scale(${n(k)}) translate(-100 0)`,
});
/** For effects behind a whole scene, drawn in pixels: the scene tells where the object is. */
export const pageOf = (zone: SceneZone | undefined, W: number, H: number): Page => {
  const isShort = H > W;
  const px = isShort ? PX.short : PX.long;
  const { object } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const zero = isShort ? H - 521 * px : 195;
  return pageWith(isShort, object.size / 200 / px, (object.y - zero) / px, `translate(${n(W / 2 - 100 * px)} ${n(zero)}) scale(${px})`);
};
/** For effects round the object, drawn on its board. `room` tells how high it stands on a Short; a wide page does not tell it. */
export const pageOfObject = (size: number, room: number | undefined, W: number, H: number): Page => {
  const isShort = H > W;
  if (!isShort) return pageWith(false, 1, 0, "");
  const k = size / 200 / PX.short;
  const top = (268 + (room ?? 30) * k * PX.short - (H - 521 * PX.short)) / PX.short;
  return pageWith(true, k, top, `translate(100 0) scale(${n(1 / k)}) translate(-100 ${n(-top)})`);
};
