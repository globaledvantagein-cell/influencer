import type { Vec3 } from "./physics";
import { soften } from "./softSteps";

export type Way = [from: number, till: number, place: Vec3][];
/** From place to place, each way with a soft start and a soft stop; two ways that overlap run into each other in a bend. */
export const along = (start: Vec3, ways: Way) => (t: number): Vec3 => {
  const out: Vec3 = [...start];
  ways.forEach(([from, till, place], i) => { const p = soften(t, from, till); const before = i ? ways[i - 1][2] : start; for (let k = 0; k < 3; k++) out[k] += (place[k] - before[k]) * p; });
  return out;
};
