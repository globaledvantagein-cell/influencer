import { mix, ramp } from "../vfxTools";
import { soft } from "./packTiming";

/**
 * A compass and the land round it.
 * - The card floats in liquid: the field of the earth turns it back with w0^2 sin(angle), the liquid brakes it (damping ratio
 *   0.42, one swing in 68 frames), so it swings past north twice, each time a quarter of the time before.
 * - Turning on the spot shows the land in the same order as the numbers on the card: 5 units of the page for each degree. A turn
 *   starts and stops with the least jerk (Flash and Hogan, 1985). The liquid is dragged along and pulls the card with it.
 */
export const GOAL = 135; // south-east, in degrees
export const PER_DEGREE = 5;
export const TURN = { release: 14, first: [76, 146], second: [152, 236], arrived: 231 } as const;
const [LAST, W0, DAMPING, DRAG] = [420, (2 * Math.PI) / 68, 0.42, 0.35];
const jerkless = (s: number) => s ** 3 * (10 - 15 * s + 6 * s * s);
/** Where the viewer looks at frame t, in degrees from north. */
export const headingAt = (t: number) => 62 * jerkless(ramp(t, TURN.first[0], TURN.first[1])) + (GOAL - 62) * jerkless(ramp(t, TURN.second[0], TURN.second[1]));
let known: number[] | undefined;
const swings = () => {
  if (known) return known;
  const list: number[] = [];
  let [angle, speed] = [(152 * Math.PI) / 180, 0];
  const steps = 8;
  for (let t = 0; t <= LAST; t++) {
    list.push((angle * 180) / Math.PI);
    if (t < TURN.release) continue;
    for (let i = 0; i < steps; i++) {
      const pulled = ((headingAt(t + (i + 1) / steps) - headingAt(t + i / steps)) * steps * Math.PI) / 180;
      speed += (-(W0 ** 2) * Math.sin(angle) - 2 * DAMPING * W0 * (speed - DRAG * pulled)) / steps;
      angle += speed / steps;
    }
  }
  return (known = list);
};
/** How far the card stands from true north, in degrees. */
export const errorAt = (t: number) => { const at = Math.min(LAST - 1, Math.max(0, t)); const i = Math.floor(at); const list = swings(); return mix(list[i], list[i + 1], at - i); };
/** How well the goal stands under the mark: 1 = exactly. */
export const metAt = (t: number) => soft(t, TURN.arrived - 10, TURN.arrived + 22);
