/**
 * Valley station of a gondola lift. The rope never stops; every cabin lets go of it, is braked by rubber tyres, crawls
 * round the rope wheel and is sped up again until the jaw closes on the running rope. One cabin comes every 420 frames
 * and all cabins follow ONE path function, so the picture repeats exactly after 420 frames.
 * Units: 10 = one metre, real time at 30 frames a second. x to the mountain, y down, z = depth (0 near track, GAUGE far).
 */
import { viewAlong } from "./cameraPath";

export const LOOP = 420;
export const LINE_SPEED = 5 / 3; // 5 m/s
export const CRAWL = 0.1; // 0.3 m/s
export const OPEN_AT = 90; // frame at which the first cabin lets go of the rope
export const BRAKE = 114; // one swing of the cabin: then hardly any swing is left
export const GRIP_X = 150;
export const WHEEL_X = 46;
export const WHEEL_TURN = 4; // degrees a frame: 28 spokes pass in one loop
export const R = LINE_SPEED / ((WHEEL_TURN * Math.PI) / 180); // 23.9: the rim runs as fast as the rope
export const GAUGE = 2 * R;
export const TILT = 0.28; // we look down a little: depth moves things up by this share
export const ROPE_Y = 100;
const CREEP = 33; // frames from the end of braking to the half turn
export const HALF_TURN = 690; // 75 u at 0.33 m/s: a cabin leaves 144 frames after the next one has arrived
export const STAY = 2 * (BRAKE + CREEP) + HALF_TURN; // 984
const DECEL = (LINE_SPEED - CRAWL) / BRAKE;
const TURN_IN = BRAKE + CREEP;
const TURN_OUT = TURN_IN + HALF_TURN;
export const SPEED_UP = STAY - BRAKE;

export const mod = (v: number, n: number) => ((v % n) + n) % n;
export const soft = (p: number) => { const k = Math.min(1, Math.max(0, p)); return k * k * (3 - 2 * k); };
const cubic = (p: number, len: number, y0: number, s0: number, y1: number, s1: number) => { const a = p * p; const b = a * p; return (2 * b - 3 * a + 1) * y0 + (b - 2 * a + p) * len * s0 + (3 * a - 2 * b) * y1 + (b - a) * len * s1; };

/* ---- the rope outside: mouth of the station, short span, eight rollers of the tower, long span ---- */
const PULL = 300_000; // newton
const ROPE_WEIGHT = 98.1; // newton per metre
export const CABIN_WEIGHT = 1300 * 9.81;
/** How far the rope hangs under the straight line, in metres. x and loads in metres from the lower end. */
export const sagAt = (x: number, span: number, loads: number[], weight = CABIN_WEIGHT) => (ROPE_WEIGHT * x * (span - x) / 2 + loads.reduce((sum, a) => sum + weight * (x < a ? (x * (span - a)) / span : (a * (span - x)) / span), 0)) / PULL;
export const MOUTH = [160, 196];
export const TOWER_X = 300;
export const ROLLER_GAP = 12;
export const ROLLER_XS = Array.from({ length: 8 }, (_, i) => TOWER_X + (i - 3.5) * ROLLER_GAP);
const HEAD = [TOWER_X - 3.5 * ROLLER_GAP, TOWER_X + 3.5 * ROLLER_GAP];
const HEAD_Y = [64.6, 36];
const MOUTH_Y = 92.2;
const SPAN = 1800;
const RISE = 600;
const SHORT = HEAD[0] - MOUTH[1];

/** Height of the near rope at x with cabins hanging at `loads` (the far rope is the same, moved up by the tilt). */
export const ropeAt = (x: number, loads: number[]) => {
  if (x <= MOUTH[0]) return ROPE_Y;
  const low = loads.filter((a) => a > MOUTH[1] && a < HEAD[0]).map((a) => (a - MOUTH[1]) / 10);
  const high = loads.filter((a) => a > HEAD[1] && a < HEAD[1] + SPAN).map((a) => (a - HEAD[1]) / 10);
  const lowAt = (v: number) => MOUTH_Y + ((HEAD_Y[0] - MOUTH_Y) * (v - MOUTH[1])) / SHORT + 10 * sagAt((v - MOUTH[1]) / 10, SHORT / 10, low);
  const highAt = (v: number) => HEAD_Y[1] - (RISE * (v - HEAD[1])) / SPAN + 10 * sagAt((v - HEAD[1]) / 10, SPAN / 10, high);
  if (x < MOUTH[1]) return cubic((x - MOUTH[0]) / 36, 36, ROPE_Y, 0, MOUTH_Y, (lowAt(MOUTH[1] + 0.5) - MOUTH_Y) * 2);
  if (x <= HEAD[0]) return lowAt(x);
  if (x < HEAD[1]) return cubic((x - HEAD[0]) / 84, 84, HEAD_Y[0], (HEAD_Y[0] - lowAt(HEAD[0] - 0.5)) * 2, HEAD_Y[1], (highAt(HEAD[1] + 0.5) - HEAD_Y[1]) * 2);
  return highAt(x);
};

/** x of a point that is `way` along the rope from the place where the jaw works. */
let xs: number[] | null = null;
export const lineX = (way: number) => {
  if (!xs) { xs = [GRIP_X]; let x = GRIP_X; for (let i = 0; i < 2400; i++) { const slope = (ropeAt(x + 0.5, []) - ropeAt(x - 0.5, [])); x += 1 / Math.hypot(1, slope); xs.push(x); } }
  const i = Math.min(2399, Math.max(0, Math.floor(way)));
  return xs[i] + (xs[i + 1] - xs[i]) * (way - i);
};

/* ---- one cabin. `a` = its age: frames since its jaw opened ---- */
export const speedAt = (a: number) => (a < 0 || a > STAY ? LINE_SPEED : a < BRAKE ? LINE_SPEED - DECEL * a : a < SPEED_UP ? CRAWL : CRAWL + DECEL * (a - SPEED_UP));
export const brakeWay = (a: number) => LINE_SPEED * a - (DECEL * a * a) / 2;
/** Place of the grip in the station and heading: 0 = to the wheel, 180 = back to the mountain. */
export const placeAt = (a: number): { x: number; z: number; heading: number } => {
  if (a < 0) return { x: lineX(-a * LINE_SPEED), z: 0, heading: 0 };
  if (a < BRAKE) return { x: GRIP_X - brakeWay(a), z: 0, heading: 0 };
  const rest = GRIP_X - brakeWay(BRAKE);
  if (a < TURN_IN) return { x: rest + ((WHEEL_X - rest) * (a - BRAKE)) / CREEP, z: 0, heading: 0 };
  if (a < TURN_OUT) { const g = ((a - TURN_IN) / HALF_TURN) * Math.PI; return { x: WHEEL_X - R * Math.sin(g), z: R - R * Math.cos(g), heading: (g * 180) / Math.PI }; }
  if (a < STAY) { const back = placeAt(STAY - a); return { x: back.x, z: GAUGE, heading: 180 }; }
  return { x: lineX((a - STAY) * LINE_SPEED), z: GAUGE, heading: 180 };
};

/** Swing in the driving direction, degrees: a pendulum of 3.6 m whose hook is braked and sped up again. */
let swings: number[] | null = null;
const stationSwing = (a: number) => {
  if (!swings) {
    swings = [];
    const [g, len, damping, steps] = [9.81, 3.6, 0.02, 10];
    const dt = 1 / 30 / steps;
    let [th, w] = [0, 0];
    for (let i = 0; i <= 1400 * steps; i++) {
      if (i % steps === 0) swings.push((th * 180) / Math.PI);
      const age = i / steps;
      const push = age < BRAKE ? -DECEL * 90 : age >= SPEED_UP && age < STAY ? DECEL * 90 : 0; // m/s2
      w += (-(g / len) * Math.sin(th) - (push / len) * Math.cos(th) - 2 * damping * Math.sqrt(g / len) * w) * dt;
      th += w * dt;
    }
  }
  if (a <= 0 || a >= 1399) return 0;
  const i = Math.floor(a);
  return swings[i] + (swings[i + 1] - swings[i]) * (a - i);
};
/** Frames since the grip met the first roller of the tower (negative before). */
let towerWays: [number, number] | null = null;
export const towerAge = (a: number) => {
  if (!towerWays) { const find = (x: number) => { let i = 0; while (lineX(i) < x) i++; return i / LINE_SPEED; }; towerWays = [find(ROLLER_XS[0]), find(ROLLER_XS[7])]; }
  return a < 0 ? a + towerWays[1] : a - STAY - towerWays[0];
};
/** Eight small ticks, seven frames apart, while the grip runs over the rollers. */
export const tickAt = (a: number) => { if (a > -14 && a < STAY + 8) return 0; const f = towerAge(a); const q = mod(f, 7.2); return f < 0 || f > 58 ? 0 : -0.15 * Math.sin(Math.min(1, q / 4) * Math.PI) * 1.6; };
export const swingAt = (a: number) => {
  const f = towerAge(a);
  const nod = f > 0 ? 1.5 * Math.sin((f / BRAKE) * 2 * Math.PI) * Math.exp(-f / 150) * (a < 0 ? soft(-a / 60) : 1) : 0;
  return stationSwing(a) + nod;
};
/** 0 = jaw shut, 1 = lever pressed 30 degrees down. The jaw is free before the brake begins and shuts at rope speed. */
export const leverAt = (a: number) => soft((a + 8) / 8) - soft((a - STAY) / 8);
/** The cabin sits on its rail 6 frames before the jaw opens: 0 to 1. */
export const railAt = (a: number) => soft((a + 14) / 6) - soft((a - STAY - 8) / 6);
export const doorAt = (a: number) => soft((a - 127) / 24) - soft((a - TURN_OUT - 8) / 24);
/** How far the rope has run ahead of a cabin since its jaw opened. */
export const slipAt = (a: number) => (a <= 0 ? 0 : a < BRAKE ? LINE_SPEED * a - brakeWay(a) : LINE_SPEED * a - brakeWay(BRAKE) - CRAWL * (a - BRAKE));
/** The same before the jaw shuts: rope still to run past. */
export const slipLeft = (a: number) => (a >= STAY ? 0 : slipAt(STAY - a));

export const agesAt = (f: number) => Array.from({ length: 11 }, (_, k) => f - OPEN_AT + LOOP * (k - 3));
export const loadsAt = (f: number) => { const ages = agesAt(f); return { near: ages.filter((a) => a < -14).map((a) => placeAt(a).x), far: ages.filter((a) => a > STAY + 14).map((a) => placeAt(a).x) }; };

/* ---- tyres: each one a little slower than the one before ---- */
export const TYRE_R = 2.5;
export const TYRES = Array.from({ length: 20 }, (_, i) => {
  const x = 148.2 - i * 5.2;
  const v = Math.sqrt(Math.max(CRAWL * CRAWL, LINE_SPEED ** 2 - 2 * DECEL * (GRIP_X - x)));
  const turn = (v / TYRE_R) * (180 / Math.PI);
  return { x, v, turn: (Math.round((turn * LOOP) / 72) * 72) / LOOP }; // five holes: whole fifths of a turn in one loop
});

/* ---- view: whole station, jaw, braking, up the line with the cabin that leaves, back down with the one that comes ---- */
const VIEW = [
  { f: 0, x: 108, y: 84, zoom: 0.84 },
  { f: 74, x: 92, y: 83, zoom: 1.15 },
  { f: 134, x: 92, y: 83, zoom: 1.15 },
  { f: 182, x: 87, y: 96, zoom: 1.3 },
  { f: 192, x: 89, y: 95.5, zoom: 1.29 },
  { f: 252, x: 142, y: 82, zoom: 1.03 },
  { f: 300, x: 240, y: 82, zoom: 0.84 },
  { f: 345, x: 318, y: 66, zoom: 0.76 },
  { f: 376, x: 345, y: 52, zoom: 0.46 },
  { f: 392, x: 290, y: 56, zoom: 0.46 },
];
export const viewAt = (f: number) => viewAlong(VIEW, LOOP, f);

/** Ground under the line. */
const GROUND = [[-700, 214], [-300, 186], [-40, 156], [168, 156], [225, 172], [300, 166], [420, 136], [700, 48], [1300, -150], [2400, -520]];
export const groundAt = (x: number) => { let i = 0; while (i < GROUND.length - 2 && x > GROUND[i + 1][0]) i++; const [a, b] = [GROUND[i], GROUND[i + 1]]; const s = (j: number) => (j <= 0 || j >= GROUND.length - 1 ? 0 : (GROUND[j + 1][1] - GROUND[j - 1][1]) / (GROUND[j + 1][0] - GROUND[j - 1][0])); return cubic(Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))), b[0] - a[0], a[1], s(i), b[1], s(i + 1)); };
