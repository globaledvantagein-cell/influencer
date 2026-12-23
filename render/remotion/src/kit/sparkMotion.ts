import { random } from "remotion";

/**
 * Sparks from a cut-off wheel. Each is a drop of molten steel, 0.05 to 0.2 mm thick: so light that air brakes it at
 * once (drag with the square of the speed) and it ends at its own falling speed. So the way is not a parabola: nearly
 * straight at first, then it bends down steeply. On the floor it jumps, losing half its speed, two or three times.
 * Steel with carbon: the carbon burns inside the drop, gas blows it apart and it bursts into a small star of rays,
 * and some rays burst again: always at the end of the way. Shown 3.3 times slower than life, 1 unit = 5 mm.
 */
const FPS = 100; // real pictures per second
const UNIT = 0.005;
export const G = 9.81 / UNIT / FPS ** 2; // units per frame²
export const FLOOR = 193;
export const POOL = 420;
export const LONGEST = 96;
const PARTS = 5;
export type Spark = {
  x: Float32Array; y: Float32Array; // place at every frame, from the wheel
  life: number; // frames until it is cold
  burst: number; // frame of the burst, or 999
  size: number; isFront: boolean; bounces: number;
  isLow: boolean; // stays out of the upper right corner, where the brand mark of a 16:9 video is
};
/** Way (units) in which air takes most of the speed: 8 r ρ(steel) / (3 c ρ(air)). */
export const brakeWay = (radiusMm: number) => (8 * radiusMm * 1e-3 * 7000) / (3 * 0.75 * 1.2) / UNIT;

/** Where the steel touches the wheel, on the object's artboard. */
export const START = { x: -36, y: -8 };
const PEAK = 42; // no spark rises higher above the wheel: the brand mark lies up there

const pools = new Map<number, Spark[]>();
const solve = (ground: number): Spark[] => Array.from({ length: POOL }, (_, i) => {
  const luck = (what: string) => random(`spark-${what}${i}`);
  const radius = 0.03 + luck("r") ** 1.6 * 0.07;
  const way = brakeWay(radius);
  // one narrow stream along the rim, slightly upwards; the fast ones are the big ones
  const stray = (luck("a") + luck("b") + luck("c") - 1.5) / 1.5;
  const speed = 6 + luck("v") ** 1.5 * 15 + (radius / 0.1) * 3;
  const angle = ((-13 + stray * 22) * Math.PI) / 180;
  const up = Math.max(Math.sin(angle) * speed, -Math.sqrt(2 * G * PEAK) * (0.72 + luck("u") * 0.28));
  let [px, py, vx, vy] = [0, 0, Math.cos(angle) * speed, up];
  const isFront = luck("f") < 0.3;
  const floor = ground + (isFront ? 3 + luck("z") * 4 : -4 + luck("z") * 5) - START.y;
  const life = Math.round(40 + (radius / 0.1) * 34 + luck("l") * 14);
  const burst = luck("k") < 0.24 ? Math.round(life * (0.3 + luck("t") * 0.42)) : 999;
  const x = new Float32Array(LONGEST); const y = new Float32Array(LONGEST);
  let bounces = 0;
  for (let k = 0; k < LONGEST; k++) {
    x[k] = px; y[k] = py;
    for (let p = 0; p < PARTS; p++) {
      const v = Math.hypot(vx, vy);
      vx -= ((vx * v) / way) / PARTS; vy += (G - (vy * v) / way) / PARTS;
      px += vx / PARTS; py += vy / PARTS;
      if (py > floor && vy > 0) {
        py = floor;
        // it hits a rough floor: the jump goes a bit anywhere
        const e = 0.42 + random(`spark-e${i}-${bounces}`) * 0.2;
        vy *= -e; vx = vx * 0.72 + (random(`spark-s${i}-${bounces}`) - 0.5) * 2.4;
        bounces++;
        if (-vy < 0.5) vy = 0;
      }
    }
  }
  const isLow = x.every((v, k) => k > Math.min(life, burst) || START.x + v < 232 || START.y + y[k] > 14);
  return { x, y, life, burst: y[Math.min(burst, LONGEST - 1)] > floor - 30 ? 999 : burst, isLow, size: 0.75 + (radius / 0.1) * 0.75, isFront, bounces };
});
/** Spark number `n`; `ground` = height of the floor on the artboard. */
export const sparkOf = (n: number, ground = FLOOR) => {
  let pool = pools.get(ground);
  if (!pool) { pool = solve(ground); pools.set(ground, pool); }
  return pool[((n % POOL) + POOL) % POOL];
};
export const placeOf = (s: Spark, age: number) => {
  const at = Math.min(LONGEST - 1.001, Math.max(0, age));
  const [i, k] = [Math.floor(at), at % 1];
  return [START.x + s.x[i] + (s.x[i + 1] - s.x[i]) * k, START.y + s.y[i] + (s.y[i + 1] - s.y[i]) * k] as const;
};
/** Rays of a burst, `age` frames after it: they shoot out, stop in the air within a few frames and go out from the root. */
export const raysOf = (n: number, s: Spark, age: number): (readonly [number, number, number, number])[] => {
  const [cx, cy] = placeOf(s, s.burst);
  const luck = (what: string) => random(`ray-${n % POOL}-${what}`);
  // the pieces keep flying the way the spark flew: a broom, not a star
  const [bx, by] = placeOf(s, s.burst - 1);
  const ahead = Math.atan2(cy - by, cx - bx);
  const count = 4 + Math.floor(luck("n") * 3);
  const out: (readonly [number, number, number, number])[] = [];
  const run = (a: number) => 1 - Math.exp(-Math.max(0, a) / 1.9);
  for (let i = 0; i < count; i++) {
    const turn = ahead + ((i + luck(`t${i}`) * 0.7) / count - 0.5) * 2.5;
    const long = (13 + luck(`l${i}`) * 17) * (0.6 + s.size * 0.4);
    const [ux, uy] = [Math.cos(turn), Math.sin(turn)];
    const [tip, root] = [run(age) * long, run(age - 3.6) * long * 0.94];
    if (tip - root < 0.8) continue;
    out.push([cx + ux * root, cy + uy * root, cx + ux * tip, cy + uy * tip]);
    // forks: a ray bursts again on its way
    if (luck(`f${i}`) > 0.5 && age > 1.6) for (const side of [-1, 1]) {
      const b = turn + side * (0.45 + luck(`g${i}`) * 0.4);
      const [fx, fy] = [cx + ux * long * 0.6, cy + uy * long * 0.6];
      const [ft, fr] = [run(age - 1.6) * long * 0.5, run(age - 4.8) * long * 0.46];
      if (ft - fr > 0.6) out.push([fx + Math.cos(b) * fr, fy + Math.sin(b) * fr, fx + Math.cos(b) * ft, fy + Math.sin(b) * ft]);
    }
  }
  return out;
};
