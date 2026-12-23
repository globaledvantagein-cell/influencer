/**
 * A bascule bridge with one leaf. Units: 4 = one metre, 30 frames a second. The road stands still while the leaf turns
 * about an axle in the left pier; behind the axle sits a counterweight that balances the leaf at every angle.
 * Time is squeezed: the leaf 30 times, barriers and boat 6 times, cars about 3 times. The picture repeats after 460 frames.
 * The river comes towards us: things on it are placed in real depth and seen by a camera 60 m in front of the bridge.
 */
import { viewAlong } from "./cameraPath";

export const LOOP = 460;
export const AXLE = { x: 52, y: 118 };
export const LEAF = 88;
export const FULL = 78; // degrees
export const WEIGHT_ARM = 12.5; // axle to the middle of the counterweight
const RAD = Math.PI / 180;
export const mod = (v: number, n: number) => ((v % n) + n) % n;
export const soft = (p: number) => { const k = Math.min(1, Math.max(0, p)); return k * k * (3 - 2 * k); };

/* ---- balance (sizes estimated): the leaf stays a little heavier so that it keeps itself shut ---- */
const G = 9.81;
export const LEAF_MOMENT = 80e3 * G * 10; // 80 t, middle 10 m out
export const WEIGHT_MOMENT = 250e3 * G * 3.12; // 250 t, 3.1 m behind the axle

/* ---- order of things ---- */
export const YELLOW_AT = 40;
export const RED_AT = 52;
export const GO_AT = 450;
export const BARRIER = [60, 84];
export const RAISE = [96, 196];
export const LOWER = [336, 426];

/** 20 % speeding up, even turning, 20 % slowing down. */
export const openAt = (p: number) => { const k = Math.min(1, Math.max(0, p)); const [r, v] = [0.2, 1.25]; return FULL * (k < r ? (v * k * k) / (2 * r) : k < 1 - r ? v * (k - r / 2) : 1 - (v * (1 - k) ** 2) / (2 * r)); };
export const angleAt = (f: number) => { const q = mod(f, LOOP); return q < LOWER[0] ? openAt((q - RAISE[0]) / (RAISE[1] - RAISE[0])) : openAt((LOWER[1] - q) / (LOWER[1] - LOWER[0])); };
/** A point fixed to the leaf: `d` along it from the axle (negative = behind it), `h` above the line through the axle. */
export const onLeaf = (deg: number, d: number, h: number) => { const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)]; return { x: d * c - h * s, up: d * s + h * c }; };

/** Barrier: 0 = up, 90 = across the road; drops against its stop and shakes twice. */
export const barrierAt = (f: number) => { const q = mod(f, LOOP); const down = 90 * soft((q - BARRIER[0]) / (BARRIER[1] - BARRIER[0])); const after = q - BARRIER[1]; return q > 432 ? 90 * (1 - soft((q - 432) / 18)) : down - (after > 0 ? 2 * Math.abs(Math.sin(after * 0.55)) * Math.exp(-after / 5) : 0); };
/** Lock pins: 0 = in the right pier, 1 = pulled back. */
export const pinAt = (f: number) => { const q = mod(f, LOOP); return soft((q - 84) / 12) - soft((q - 426) / 6); };
export const roadLight = (f: number) => { const q = mod(f, LOOP); return q < YELLOW_AT || q >= GO_AT ? "dark" : q < RED_AT ? "yellow" : "red"; };
/** Lights to the ship, German inland rule 6.26: two red = closed, one red = bridge moves, two green = free. */
export const shipLight = (f: number) => { const q = mod(f, LOOP); return q >= 200 && q < 326 ? "free" : (q >= 96 && q < 200) || (q >= 336 && q < 426) ? "moving" : "closed"; };

/* ---- the river: X = to the side of the eye line at x 70, H = height over the water, D = metres behind the bridge ---- */
export const EYE = { x: 70, y: 106, up: 40, far: 60 };
export const sizeAt = (dist: number) => EYE.far / Math.max(1.5, EYE.far + dist);
export const project = (X: number, H: number, D: number): [number, number] => { const k = sizeAt(D); return [EYE.x + X * k, EYE.y + (EYE.up - H) * k]; };

/** Boat: metres behind the bridge. Comes up the river, waits 54 m off, runs through at 3 m/s when the lights are green. */
export const BOAT_X = 30;
export const PASS_AT = 290;
export const boatAt = (a: number) => {
  if (a < 20) return 54 + 900 * Math.max(0, (20 - a) / 150) ** 2.2;
  if (a < 200) return 54;
  if (a < 240) { const p = (a - 200) / 40; return 54 - 24 * (3 * p * p - 2 * p * p * p) + 24 * (p * p - p * p * p); }
  return (PASS_AT - a) * 0.6;
};
export const boatSpeed = (a: number) => (a < 20 ? 0.5 : a < 200 ? 0 : a < 240 ? soft((a - 200) / 14) : 1);

/* ---- cars: the queue starts at GO_AT, the next one rolls up to the red light ---- */
const CRUISE = 3.2;
const PULL = 0.2;
const BRAKES = 0.13;
export const VEHICLES = [
  { key: "van", stop: 32, dir: 1, start: GO_AT, halt: 58 },
  { key: "tractor", stop: 6, dir: 1, start: GO_AT + 2, halt: 66 },
  { key: "car", stop: 160, dir: -1, start: GO_AT, halt: 62 },
];
export type Vehicle = (typeof VEHICLES)[number];
const leaveWay = (u: number) => { const up = CRUISE / PULL; return u <= 0 ? 0 : u < up ? (PULL * u * u) / 2 : (CRUISE * up) / 2 + CRUISE * (u - up); };
const brakeWay = (u: number) => { const long = CRUISE / BRAKES; return u <= 0 ? 0 : u < long ? (BRAKES * u * u) / 2 : (CRUISE * long) / 2 + CRUISE * (u - long); };
/** Front bumper of the vehicle that drives off and of the one that arrives (undefined = not in the picture). */
export const driveAt = (v: Vehicle, f: number) => {
  const q = mod(f, LOOP);
  const gone = mod(q - v.start, LOOP);
  const list: { front: number; nod: number; brake: boolean; motor: number; key: string }[] = [];
  if (gone < 100) list.push({ front: v.stop + v.dir * leaveWay(gone), nod: -1.2 * Math.sin(Math.min(1, gone / 16) * Math.PI), brake: false, motor: 1, key: "off" });
  if (gone >= 40 && q < v.start) { const u = v.halt - q; const since = q - v.halt; list.push({ front: v.stop - v.dir * brakeWay(u), nod: u > 0 ? 1.1 * (1 - soft((u - 14) / 10)) : 1.5 * Math.cos(since * 0.5) * Math.exp(-since / 6), brake: u < 24, motor: 1 - soft((since - 14) / 6) + soft((q - v.start + 12) / 6), key: "in" }); }
  return list;
};

/** Rain water on the raised road: 12 drops that start above 25 degrees and are pulled down the slope. */
let runs: number[][] | null = null;
const DROP_FROM = 120;
export const dropsAt = (f: number) => {
  if (!runs) runs = Array.from({ length: 12 }, (_, i) => { let d = 26 + ((i * 37) % 56); let v = 0; const way: number[] = []; for (let k = DROP_FROM; k < 300; k++) { const deg = angleAt(k); if (deg > 25 && k > DROP_FROM + 8 + i * 5) { v += 0.05 * Math.sin(deg * RAD); d -= v; } way.push(d); } return way; });
  const i = Math.floor(mod(f, LOOP)) - DROP_FROM;
  return i < 0 || i >= 180 ? [] : runs.map((way) => ({ d: way[i], v: i ? way[i - 1] - way[i] : 0 })).filter((r) => r.d > 0 && r.v > 0);
};

const VIEW = [
  { f: 0, x: 100, y: 98, zoom: 0.86 },
  { f: 44, x: 92, y: 100, zoom: 0.92 },
  { f: 98, x: 60, y: 114, zoom: 1.6 },
  { f: 122, x: 62, y: 112, zoom: 1.5 },
  { f: 186, x: 92, y: 92, zoom: 0.96 },
  { f: 262, x: 100, y: 103, zoom: 1.06 },
  { f: 330, x: 104, y: 100, zoom: 0.95 },
  { f: 376, x: 104, y: 98, zoom: 0.98 },
  { f: 416, x: 124, y: 112, zoom: 1.55 },
  { f: 430, x: 124, y: 112, zoom: 1.5 },
];
export const viewAt = (f: number) => viewAlong(VIEW, LOOP, f);
