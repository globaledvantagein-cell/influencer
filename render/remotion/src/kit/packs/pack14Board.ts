import { deriveZone, type SceneZone } from "../textZone";
import { line } from "../vfxTools";
import { soft } from "./packTiming";

/**
 * Where the kitchen of pack 14 stands. All lengths are units of the object's 200 x 200 board.
 * A worktop with two places on it, A and B, each about 180 wide and 194 high: on a Short side by side under the words, on 16:9
 * left and right of the object, which then stands on the same worktop.
 */
export const n1 = (v: number) => v.toFixed(2);
export const ellipse = (x: number, y: number, rx: number, ry = rx) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;
export const open = (points: readonly (readonly [number, number])[]) => `M${line(points)}`;
/** A hanging thing after a push: it starts softly and dies away. `w` = radians per tick, `z` = damping ratio. */
export const swing = (age: number, size: number, w: number, z: number) => (age < 0 ? 0 : size * Math.sin(w * age) * Math.exp(-z * w * age) * soft(age, 0, 12));

export const SPARE = 30; // the worktop goes on past the edges, for the slow push of the camera
export const ROOM_ON_LONG = 60;
const HALF = 187; // half the width of the page for one place, with some air for the slow push of the camera
export const kitchenOf = (zone: SceneZone | undefined, W: number, H: number) => {
  const isShort = H > W;
  const { object, text } = zone ?? deriveZone(isShort ? "short" : "long", null);
  const k = object.size / 200;
  const [x, y] = [(px: number) => (px - object.x) / k, (px: number) => (px - object.y) / k];
  const [left, right, foot] = [x(0), x(W), y(H)];
  const words = { left: x(W / 2 - text.half), right: x(W / 2 + text.half), top: y(text.top), bottom: y(text.bottom) };
  const ground = isShort ? foot - 21 : words.top - 18; // the line things stand on
  const size = isShort ? Math.min(1.1, (ground - words.bottom - 4) / 194, (right - left) / 2 / HALF) : Math.min(1.3, -left / 212, (ground + 40) / 190);
  const away = isShort ? (right - left) / 4 - 2 : 100 - left / 2;
  return { isShort, left, right, foot, words, ground, size, a: 100 - away, b: 100 + away, room: isShort ? Math.max(6, (object.y - 268) / k) : ROOM_ON_LONG, place: `translate(${n1(object.x)} ${n1(object.y)}) scale(${k.toFixed(4)})` };
};
export type Kitchen = ReturnType<typeof kitchenOf>;
