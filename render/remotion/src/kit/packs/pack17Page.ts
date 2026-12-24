import { deriveZone, type SceneZone } from "../textZone";

/**
 * The effects of this pack have two layers on one clock: a scene behind everything and a layer in front of the object.
 * Both are drawn in the same units, so that a thing can leave one layer and go on in the other.
 *   Short: units of the page (3 px), 100 = middle of the page: x -80..280, y -119..521, words between 212 and 330
 *   Long:  units of the object's board, 0..200 = the object: the rest of the picture follows from its size
 */
export type Page = {
  isShort: boolean;
  k: number; // size of the object in these units, 1 = 200 wide
  top: number; // upper edge of its board
  room: number; // board units that are free above the object
  x: (board: number) => number;
  y: (board: number) => number;
  to: string; // transform of the group that is drawn in these units
};
export type ScenePage = Page & { left: number; right: number; low: number; words: { left: number; right: number; top: number; bottom: number } };
const PX = 3;
const MARK_ENDS = 268; // pixels: lower edge of the brand mark on a Short, with a margin
const LONG_ROOM = 34;
const n = (v: number) => v.toFixed(3);
const pageWith = (isShort: boolean, k: number, top: number, room: number, to: string): Page => ({ isShort, k, top, room, to, x: (board) => 100 + (board - 100) * k, y: (board) => top + board * k });

export const scenePageOf = (zone: SceneZone | undefined, W: number, H: number): ScenePage => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const px = isShort ? PX : object.size / 200;
  const zero = isShort ? H - 521 * PX : object.y;
  const [x, y] = [(v: number) => (v - W / 2) / px + 100, (v: number) => (v - zero) / px];
  return {
    ...pageWith(isShort, object.size / 200 / px, y(object.y), isShort ? (object.y - MARK_ENDS) / (object.size / 200) : LONG_ROOM, `translate(${n(W / 2 - 100 * px)} ${n(zero)}) scale(${n(px)})`),
    left: x(0), right: x(W), low: y(H),
    words: { left: x(W / 2 - text.half), right: x(W / 2 + text.half), top: y(text.top), bottom: y(text.bottom) },
  };
};
/** The same units inside the drawing board of the object; on a Short `room` tells how high the object stands. */
export const objectPageOf = (size: number, room: number | undefined, W: number, H: number): Page => {
  if (H <= W) return pageWith(false, 1, 0, LONG_ROOM, "translate(0 0)");
  const k = size / 200 / PX;
  const top = (MARK_ENDS + (room ?? 30) * k * PX - (H - 521 * PX)) / PX;
  return pageWith(true, k, top, room ?? 30, `translate(100 0) scale(${n(1 / k)}) translate(-100 ${n(-top)})`);
};
