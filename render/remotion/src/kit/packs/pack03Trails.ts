import { range } from "../vfxTools";
import type { Point } from "./pack03Neon";

/**
 * A road at night, photographed with an open shutter. Lengths in metres, a time-lapse: 1 frame = about 0.2 s.
 *  - The shutter stays open, so what a lamp has once drawn stays in the picture and the lines grow with the cars.
 *  - Coming towards the eye a car shows its white headlights, going away its red tail lights: on a loop the same line changes colour.
 *  - In a bend a car may only be as fast as sqrt(3 m/s2 x radius): it slows down on the loop and pulls away on the straight.
 *  - An indicator blinks 1.5 times a second, a blue light 2 times: they draw dashes, not lines.
 */
export type Spot = { x: number; z: number; h: number; dx: number; dz: number; isPlain: boolean };
export type Road = { spots: Spot[]; place: (x: number, z: number, h: number) => Point; half: number };
const STEP = 2;

const withHeading = (line: [number, number, number][]): Spot[] => line.map(([x, z, h], i) => {
  const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const c = line[Math.min(line.length - 1, i + 2)];
  // plain = in the middle of a straight and level piece: lines do not need a point here
  const isPlain = i % 5 !== 0 && Math.abs((b[0] - a[0]) * (c[1] - z) - (b[1] - a[1]) * (c[0] - x)) < 1e-6 && Math.abs(c[2] - a[2]) < 1e-6;
  return { x, z, h, dx: (b[0] - a[0]) / long, dz: (b[1] - a[1]) / long, isPlain };
});
export const LOOP = { radius: 46, wider: 7, height: 21, unit: 3.1 };
const ROUND_SPOTS = Math.round((2 * Math.PI * LOOP.radius) / STEP);
/** The loop round the object: in from the right behind it, round the left side, in front of it, up on pillars, away to the left behind it. */
const loopLine = (straight: number): [number, number, number][] => {
  const n = ROUND_SPOTS;
  return [
    ...range(straight).map((i): [number, number, number] => [(straight - i) * STEP, -LOOP.radius, 0]),
    ...range(n + 1).map((i): [number, number, number] => {
      const a = (i / n) * 2 * Math.PI;
      const k = Math.max(0, i / n - 0.5) * 2;
      const r = LOOP.radius + LOOP.wider * k * k * (3 - 2 * k);
      return [-r * Math.sin(a), -r * Math.cos(a), LOOP.height * (i / n) ** 2 * (1.5 - 0.5 * (i / n) ** 2)];
    }),
    ...range(straight).map((i): [number, number, number] => [-(i + 1) * STEP, -LOOP.radius - LOOP.wider, LOOP.height]),
  ];
};
/** `reach` = metres from the object to the edge of the page. */
export const loopRoad = (reach: number): Road & { cuts: number[] } => {
  const straight = Math.round(reach / STEP);
  return {
    spots: withHeading(loopLine(straight)),
    // the loop's far left and far right: between them it runs in front of the object
    cuts: [0, straight + Math.round(ROUND_SPOTS * 0.25), straight + Math.round(ROUND_SPOTS * 0.75), straight * 2 + ROUND_SPOTS],
    half: 4.8,
    place: (x, z, h) => { const k = LOOP.unit / (1 - z / 460); return [100 + x * k, 160 + (z * 0.27 - h) * k]; },
  };
};

const BENDS: Point[] = [[92, 185], [46, 183], [0, 170], [-27, 148], [-30, 126], [-6, 106], [17, 92], [21, 78], [6, 66], [-22, 58], [-60, 52]];
/** The road in the free part of the page, seen by an eye above it: it winds from far on the right to right in front of us. */
export const windingRoad = (view: { x: number; horizon: number; near: number; wide: number; unit: number; tall: number }): Road => {
  const line: [number, number, number][] = [];
  for (let i = 0; i < BENDS.length - 1; i++) {
    const [p0, p1, p2, p3] = [BENDS[Math.max(0, i - 1)], BENDS[i], BENDS[i + 1], BENDS[Math.min(BENDS.length - 1, i + 2)]];
    const n = Math.max(3, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / STEP));
    for (let k = 0; k < n; k++) {
      const f = k / n;
      const at = (j: 0 | 1) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * f + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * f * f + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * f ** 3);
      line.push([at(0) * view.wide, -at(1), 0]);
    }
  }
  return { spots: withHeading(line), half: 4.8, place: (x, z, h) => { const k = 62 / -z; return [view.x + x * k * view.unit, view.horizon + (view.near - view.horizon) * k - h * k * view.unit * view.tall]; } };
};
/** A line that runs beside the middle of the road: `off` metres to the right of the way, `up` metres above it. */
export const lineOf = (road: Road, off: number, up: number, from = 0, to = road.spots.length): Point[] => spotsOf(road, from, to).map((s) => road.place(s.x - s.dz * off, s.z + s.dx * off, s.h + up));
/** The spots of a road up to `to`; between two spots the last point is on its way, so a road and a line grow evenly. */
const spotsOf = (road: Road, from: number, to: number) => {
  const [whole, k] = [Math.floor(to), to % 1];
  const spots = road.spots.slice(from, whole);
  const [a, b] = [road.spots[whole - 1], road.spots[whole]];
  return k > 0 && b && whole > from ? [...spots, { ...a, x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, h: a.h + (b.h - a.h) * k, dx: a.dx + (b.dx - a.dx) * k, dz: a.dz + (b.dz - a.dz) * k }] : spots;
};

export type Car = { isBack: boolean; off: number; start: number; speed: number; lamps: number; kind: "car" | "truck" | "blink" | "blue" };
export const CARS: Car[] = [
  { isBack: false, off: 1.7, start: 22, speed: 1, lamps: 0.75, kind: "car" },
  { isBack: true, off: -1.5, start: 30, speed: 1.05, lamps: 0.7, kind: "car" },
  { isBack: false, off: 3, start: 38, speed: 0.86, lamps: 1.05, kind: "truck" },
  { isBack: true, off: -3.1, start: 46, speed: 0.94, lamps: 0.75, kind: "blink" },
  { isBack: false, off: 1.3, start: 56, speed: 1.25, lamps: 0.75, kind: "blue" },
  { isBack: true, off: -2.1, start: 64, speed: 1.1, lamps: 0.72, kind: "car" },
  { isBack: false, off: 2.2, start: 76, speed: 1.08, lamps: 0.7, kind: "car" },
  { isBack: true, off: -1.1, start: 84, speed: 0.9, lamps: 1, kind: "truck" },
  { isBack: false, off: 2.7, start: 98, speed: 0.98, lamps: 0.75, kind: "blink" },
  { isBack: true, off: -2.7, start: 106, speed: 1.12, lamps: 0.75, kind: "car" },
];
const ways = new Map<string, Float32Array>();
/** How far (in spots) a car has come `age` frames after it entered the road. */
export const comesTo = (road: Road, name: string, car: Car, age: number) => {
  const key = `${name}${car.isBack}`;
  let way = ways.get(key);
  if (!way) {
    const n = road.spots.length;
    way = new Float32Array(400);
    let at = 0;
    for (let t = 1; t < way.length; t++) {
      const i = Math.min(n - 4, Math.max(3, Math.round(car.isBack ? n - 1 - at : at)));
      const [a, b] = [road.spots[i - 3], road.spots[i + 3]];
      const turn = Math.abs(Math.asin(Math.min(1, Math.max(-1, a.dx * b.dz - a.dz * b.dx)))) / (6 * STEP); // 1 / radius
      const want = Math.min(19, Math.sqrt(3 / Math.max(0.004, turn))) * 0.2; // metres in a frame
      const now: number = t > 1 ? (way[t - 1] - way[Math.max(0, t - 2)]) * STEP : want;
      at += (now + Math.min(0.12, Math.max(-0.12, want - now))) / STEP;
      way[t] = at;
    }
    ways.set(key, way);
  }
  const t = Math.min(way.length - 2, Math.max(0, age * car.speed));
  const i = Math.floor(t);
  return way[i] + (way[i + 1] - way[i]) * (t - i);
};
/** Colour class of a lamp that moves this way: 0 white, 1 gold (white from the side), 2 orange (red from the side), 3 red. */
export const classOf = (spot: Spot, isBack: boolean) => { const facing = spot.dz * (isBack ? -1 : 1); return facing > 0.3 ? 0 : facing > 0 ? 1 : facing > -0.3 ? 2 : 3; };
