import { mix, ramp, range } from "../vfxTools";
import { soft } from "./packTiming";

/**
 * A baggage belt that comes out of the wall, runs along the front and goes back into the wall. Ground units: X to the right,
 * Z away from the viewer; seen from above at 33 degrees, so depth counts 0.55.
 * - The belt starts and stops with an even pull. A standing case leans after every such pull: one slow swing that dies away.
 * - A rubber strip is a rod on a hinge: one swing lasts 2 pi sqrt(2 l / 3 g) = 2.1 s for 1.6 m. A case lifts it, lets it slide
 *   off its back, and it swings out.
 */
export const DEPTH = 0.55;
export const BELT = { run: 1.6, start: 46, slow: 214, stop: 238, again: 318, half: 19 } as const;
const BEND = 34;
export type Loop = { reach: number; wall: number }; // half of the way along the front; how far the wall is behind it
const legOf = (loop: Loop) => loop.wall - BEND;
const ARC = (Math.PI / 2) * BEND;
/** The whole way from hatch to hatch. */
export const wayOf = (loop: Loop) => 2 * legOf(loop) + 2 * ARC + 2 * (loop.reach - BEND);
/** A place on the belt: `turn` = 0 along the front, +90 coming out of the wall, -90 going in; `side` = across the belt. */
export const beltAt = (loop: Loop, s: number, side = 0) => {
  const [leg, front] = [legOf(loop), 2 * (loop.reach - BEND)];
  const spot = (x: number, z: number, turn: number) => { const a = (turn * Math.PI) / 180; const [px, pz] = [x + Math.sin(a) * -side, z - Math.cos(a) * side]; return { x: px, y: -pz * DEPTH, turn }; };
  if (s < leg) return spot(-loop.reach, loop.wall - s, 90);
  if (s < leg + ARC) { const a = (s - leg) / BEND; return spot(-loop.reach + BEND * (1 - Math.cos(a)), BEND * (1 - Math.sin(a)), 90 - (a * 180) / Math.PI); }
  if (s < leg + ARC + front) return spot(-loop.reach + BEND + (s - leg - ARC), 0, 0);
  if (s < leg + 2 * ARC + front) { const a = (s - leg - ARC - front) / BEND; return spot(loop.reach - BEND * (1 - Math.sin(a)), BEND * (1 - Math.cos(a)), (-a * 180) / Math.PI); }
  return spot(loop.reach, BEND + (s - leg - 2 * ARC - front), -90);
};
/** How far the belt has run. */
let known: number[] | undefined;
const LAST = 900;
export const runAt = (t: number) => {
  if (!known) { known = [0]; for (let i = 1; i <= LAST; i++) known.push(known[i - 1] + BELT.run * (ramp(i, BELT.start, BELT.start + 26) - ramp(i, BELT.slow, BELT.stop) + ramp(i, BELT.again, BELT.again + 26))); }
  const at = Math.min(LAST - 1, Math.max(0, t));
  const i = Math.floor(at);
  return mix(known[i], known[i + 1], at - i);
};
const swing = (age: number) => (age < 0 ? 0 : Math.exp(-age / 15) * Math.sin(age * 0.2) * soft(age, 0, 12));
/** Lean of a standing case in degrees: back when the belt pulls off, forward when it stops. */
export const rockAt = (t: number, seed: number) => 0.4 * Math.sin(t * 0.17 + seed * 2.1) * ramp(t, BELT.start, BELT.start + 20) * (1 - ramp(t, BELT.slow, BELT.stop)) - 3.4 * swing(t - BELT.start) + 3.8 * swing(t - BELT.stop + 10) - 3.4 * swing(t - BELT.again);
/** Lift of a strip in degrees when a case has gone `past` units through the hatch. */
export const stripAt = (past: number, seed: number) => {
  if (past < -16) return 0;
  const age = (past - 22 - seed * 3) / BELT.run;
  return 62 * soft(past, -16, 8 + seed * 4) * fallAt(age);
};
/** A lifted strip that is let go: it starts softly, swings through and comes to rest. */
const fallAt = (age: number) => (age <= 0 ? 1 : mix(1, Math.exp(-age / 20) * Math.cos((age * 2 * Math.PI) / 62), soft(age, 0, 22)));
/** The curtain the object has come through: lifted by it at first, then each strip slides off and swings out. */
export const curtainAt = (t: number, i: number) => 58 * fallAt(t - 6 - Math.abs(i - 4) * 2.4);
/** The rollers under the object turn with the belt. */
export const rollers = (from: number, to: number, step: number) => range(Math.floor((to - from) / step) + 1).map((i) => from + i * step);
