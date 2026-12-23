/**
 * Small physics for objects that must move like the real thing: forces are integrated over time instead of drawing a
 * curve by eye. A simulation runs once when the file loads and gives one state per frame, so rendering any frame in
 * any order stays exact. Time is in frames (30 per second), lengths in artboard units, angles in degrees.
 */
export type State = number[];

/** Runs `step` 24 times per frame and keeps the state of every frame. `step` changes the state in place. */
export const simulate = (frames: number, start: State, step: (state: State, time: number, dt: number) => void): State[] => {
  const parts = 24;
  const state = [...start];
  const out: State[] = [[...state]];
  for (let f = 0; f < frames; f++) {
    for (let k = 0; k < parts; k++) step(state, f + k / parts, 1 / parts);
    out.push([...state]);
  }
  return out;
};
/** Value `i` of a simulation at time `t`, between frames too; before the start and after the end it holds. */
export const stateAt = (run: State[], i: number, t: number) => {
  const c = Math.min(run.length - 1, Math.max(0, t));
  const a = Math.floor(c);
  const b = Math.min(run.length - 1, a + 1);
  return run[a][i] + (run[b][i] - run[a][i]) * (c - a);
};

/** One damped spring driven from outside: returns the acceleration. `w` = radians per frame, `z` = damping ratio. */
export const spring = (x: number, v: number, w: number, z: number, push = 0) => push - w * w * x - 2 * z * w * v;

export type Vec3 = [number, number, number];
/** A camera looking straight at the artboard: things nearer than the picture plane (z > 0) get bigger. */
export const camera = (cx: number, cy: number, distance: number) => {
  const scaleAt = (z: number) => distance / (distance - z);
  const point = ([x, y, z]: Vec3): [number, number] => [cx + (x - cx) * scaleAt(z), cy + (y - cy) * scaleAt(z)];
  const path = (points: Vec3[], isOpen = false) => `M${points.map((p) => point(p).map((v) => v.toFixed(2)).join(" ")).join(" L")}${isOpen ? "" : " Z"}`;
  return { scaleAt, point, path };
};
