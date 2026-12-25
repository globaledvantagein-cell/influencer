import { during } from "./softSteps";

/**
 * One letter from the post box to the letter slot. Box and house door run in real time (0.15 units = 1 mm, 30 frames =
 * 1 s); the machine runs 12 times slower than life (0.8 units = 1 mm), and once more slower while the bar marks are
 * sprayed. One clock drives belt, stamp roller, reader and sprayer, so everything that touches the letter has its speed.
 * The fall in the box and behind the door is integrated: a flat rod tips over a sill, slides off and falls with drag.
 */
export const END = 460;
/** Slow motion: ticks of the film for one tick of the picture; slower still wherever one stage makes way for the next. */
const FILM = 0.72;
const CHANGE = 0.42;
const CHANGES = [[74, 118], [230, 260], [296, 324], [338, 400], [430, 452]];
const filmTable = () => {
  const out = [0];
  for (let f = 0; f < END; ) {
    for (let i = 0; i < 8; i++) f += (FILM - (FILM - CHANGE) * CHANGES.reduce((m, [a, b]) => Math.max(m, during(f, a, b, 10)), 0)) / 8;
    out.push(f);
  }
  return out;
};
let film: number[] | null = null;
/** The moment of the film that is seen at a tick of the picture. */
export const filmAt = (time: number) => { film ??= filmTable(); const c = Math.max(0, time); const i = Math.floor(c); const last = film.length - 1; return i >= last ? film[last] + FILM * (c - last) : film[i] + (film[i + 1] - film[i]) * (c - i); };
export type V3 = [number, number, number];
export const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
const smooth = (k: number) => { const c = clamp01(k); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const mod = (v: number, n: number) => ((v % n) + n) % n;
const DEG = Math.PI / 180;

/** Seen from far away: turned by `yaw`, from above by `pitch` (degrees). x to the right, y down, z away from us. */
export const camera = (yaw: number, pitch: number) => {
  const [c, s, ce, se] = [Math.cos(yaw * DEG), Math.sin(yaw * DEG), Math.cos(pitch * DEG), Math.sin(pitch * DEG)];
  return ([x, y, z]: V3): [number, number] => [x * c + z * s, y * ce - (z * c - x * s) * se];
};
export type Camera = ReturnType<typeof camera>;
/** Matrix that lays a flat drawing on a plane in space: its x runs along u, its y along v, one drawing unit = k. */
export const plane = (cam: Camera, at: V3, u: V3, v: V3, k = 1) => { const [o, a, b] = [cam(at), cam(u), cam(v)]; return `matrix(${[a[0] * k, a[1] * k, b[0] * k, b[1] * k, o[0], o[1]].map((n) => n.toFixed(4)).join(" ")})`; };

/* ---------------------------------------------------------------- falling */
export const FALL = 9810 * 0.15 / 900; // units per frame², 1.635
const LIMIT = 9; // units per frame: a letter falls no faster on its edge (1.8 m/s)
export const LONG = 33; // 220 mm
export const HIGH = 16.5; // 110 mm
/** Way fallen after q frames from rest, step by step as in the research table. */
export const fallAt = (q: number) => { let [y, v] = [0, 0]; for (let f = 0; f < Math.floor(q); f++) { v += FALL * (1 - (v / LIMIT) ** 2); y += v; } const next = v + FALL * (1 - (v / LIMIT) ** 2); return y + next * (q - Math.floor(q)); };

type Pose = { x: number; y: number; a: number };
/** A rod of length LONG lies on a sill at (0, 0) with its middle at -`back`; it is pushed, tips, slides off and falls until its lower end is `drop` below the sill. */
const tipOver = (back: number, push: number, pushed: number, drop: number) => {
  let [s, v, a, w] = [-back, 0, 0, 0];
  let [x, y, vx, vy] = [0, 0, 0, 0];
  let free = 0;
  const out: Pose[] = [];
  const n = 100;
  const dt = 1 / n;
  for (let f = 0; f < 60; f++) {
    out.push(free ? { x, y, a } : { x: s * Math.cos(a), y: s * Math.sin(a), a });
    if (free && y + (LONG / 2) * Math.sin(a) >= drop) return { out, free, hit: f };
    for (let i = 0; i < n; i++) {
      if (!free) {
        const grip = Math.sign(v) * FALL * 0.25 * Math.cos(a); // paper on steel
        v += (FALL * Math.sin(a) + s * w * w - grip + (f + i / n < pushed ? push : 0)) * dt;
        w = s <= 0 ? 0 : w + ((FALL * s * Math.cos(a) - 2 * s * v * w) / (LONG ** 2 / 12 + s * s)) * dt;
        s += v * dt; a += w * dt;
        if (s >= LONG / 2) { free = f + i / n; [x, y] = [s * Math.cos(a), s * Math.sin(a)]; [vx, vy] = [v * Math.cos(a) - s * w * Math.sin(a), v * Math.sin(a) + s * w * Math.cos(a)]; }
      } else {
        vy += FALL * (1 - Math.sign(vy) * (vy / LIMIT) ** 2) * dt; vx -= vx * 0.06 * dt; w -= w * 0.22 * dt;
        x += vx * dt; y += vy * dt; a += w * dt;
      }
    }
  }
  return { out, free, hit: 59 };
};
const lazy = <T,>(make: () => T) => { let value: T | undefined; return () => (value ??= make()); };
const read = (list: Pose[], f: number): Pose => { const c = Math.min(list.length - 1, Math.max(0, f)); const i = Math.min(list.length - 2, Math.floor(c)); const [p, q, k] = [list[i], list[i + 1], c - i]; return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, a: p.a + (q.a - p.a) * k }; };
/** From 0 softly to 1: a paper heap that gives way. */
const land = (q: number) => (q <= 0 ? 0 : 1 - Math.exp(-q * 0.3) * (1 + q * 0.3));

/* ---------------------------------------------------------------- post box */
export const GUST = 12; // the gust that pushes the letter in
export const SILL: V3 = [1, -80, 21];
export const HEAP = -13; // top of the letters in the bag
export const boxFall = lazy(() => tipOver(7, 0.97, 6, HEAP - SILL[1]));
export const boxHit = () => GUST + boxFall().hit;
export type Flight = { at: V3; pitch: number; roll: number; bend: number };
/** The letter in the box: middle, pitch (radians, nose down), roll (0 = lies flat, 90 degrees = shows us its face). */
export const boxLetter = (t: number): Flight => {
  const run = boxFall();
  const q = t - GUST;
  const p = read(run.out, Math.min(q, run.hit));
  const rest = land(q - run.hit);
  const free = part(q, run.free - 5, run.hit);
  const shiver = q < 0 ? Math.sin(t * 0.45) * 0.035 * (0.4 + 0.6 * clamp01(t / GUST)) : 0;
  return { at: [SILL[0] + p.x + 6 * rest, SILL[1] + p.y + 1.6 * rest, SILL[2]], pitch: p.a + shiver - 0.13 * rest, roll: (26 + 52 * free) * DEG, bend: 0 };
};
/** How far the heap has gone down under the letter. */
export const heapAt = (t: number) => land(t - boxHit());
/** Slot flap, degrees open: a damped spring closes it from 60 without a knock (0, 1, 2 … frames). */
const FLAP = lazy(() => { let [a, w] = [60, 0]; const out: number[] = []; for (let i = 0; i < 600; i++) { if (i % 10 === 0) out.push(a); w += (-240 * a - 31 * w) / 300; a += w / 300; } return out; });
export const flapShut = (q: number) => { const list = FLAP(); const c = Math.min(list.length - 1.01, Math.max(0, q)); const i = Math.floor(c); return list[i] + (list[i + 1] - list[i]) * (c - i); };
export const boxFlap = (t: number) => { const q = t - GUST - boxFall().free; return q < 0 ? 46 + 14 * part(t, GUST, GUST + 6) + Math.sin(t * 0.45) * 2.4 : flapShut(q); };

/* ---------------------------------------------------------------- van */
export const VAN = { from: -118, stop: 12, arrive: 60, stand: 77, leave: 100 };
/** Way of the van: brakes evenly to its place, later starts evenly. */
export const vanAt = (t: number) => { if (t < VAN.stand) { const k = clamp01((t - VAN.arrive) / (VAN.stand - VAN.arrive)); return VAN.from + (VAN.stop - VAN.from) * (1 - (1 - k) ** 2); } const q = Math.max(0, t - VAN.leave); return VAN.stop + 0.62 * q * q; };
/** Lean on the springs in degrees, positive = nose down. */
export const leanAt = (t: number) => { const swing = (q: number) => (q < 0 ? 0 : Math.exp(-q * 0.28) * (1 + q * 0.28)); return 2 * part(t, VAN.arrive, VAN.arrive + 8) * (t < VAN.stand ? 1 : swing(t - VAN.stand)) - 2 * part(t, VAN.leave, VAN.leave + 8); };

/* ---------------------------------------------------------------- machine, slow motion */
export const SLOW = 12;
export const BELT = 3500 * 0.8 / 30 / SLOW; // units per frame, 7.78
export const PITCH = 252; // from letter to letter: 40 000 an hour at 3.5 m/s
export const LETTER = 176; // 220 mm
export const DRUM = 28.6; // radius: one turn for one letter
export const READER = 170;
export const JET = 290; // place of the bar mark sprayer; the stamp roller stands at 0
export const AT_STAMP = 150; // frame at which the letter reaches the stamp roller
const JET_SPEED = 60 / 42; // 28 marks of 2.14 units in 42 frames
export const MARKS = 28;
export const MARK_STEP = 60 / MARKS;
export const MARK_FROM = 9; // from the front edge to the first mark
/** Speed of the belt in this picture, units per frame. Quick first, then slow, then very slow at the sprayer. */
export const beltSpeed = (t: number) => { const wild = 1 - part(t, 133, 147); const fine = part(t, 184, 191) - part(t, 233, 241); return (BELT * Math.exp(Math.log(SLOW) * 0.45 * wild)) * (1 - fine) + JET_SPEED * fine; };
const WAY = lazy(() => { const out = [0]; for (let f = 0; f < 340; f++) { let v = 0; for (let i = 0; i < 20; i++) v += beltSpeed(f + (i + 0.5) / 20) / 20; out.push(out[f] + v); } const at = out[AT_STAMP]; return out.map((v) => v - at); });
/** Front edge of our letter on the belt. */
export const wayAt = (t: number) => { const list = WAY(); const c = Math.min(list.length - 1.001, Math.max(0, t)); const i = Math.floor(c); return list[i] + (list[i + 1] - list[i]) * (c - i); };
/** Stamp roller: stands while no letter comes, starts one letter-gap part before it and turns once with the speed of the belt. In degrees. */
const RUN_UP = 16; // units of belt way in which the roller comes up to speed (half of that is its own way)
export const drumAt = (way: number) => { const w = mod(way + 2 * RUN_UP, PITCH); const n = Math.floor((way + 2 * RUN_UP) / PITCH); const turn = 2 * Math.PI * DRUM; const own = w < RUN_UP ? w * w / (2 * RUN_UP) : w < RUN_UP + turn - RUN_UP ? w - RUN_UP / 2 : w < RUN_UP + turn ? turn - (RUN_UP + turn - w) ** 2 / (2 * RUN_UP) : turn; return (n + own / turn) * 360 - (1.5 * RUN_UP / turn) * 360; };
/** Number of bar marks on a letter whose front edge is at `way`. */
export const marksAt = (way: number) => Math.min(MARKS, Math.max(0, Math.floor((way - JET - MARK_FROM) / MARK_STEP + 1)));

/* ---------------------------------------------------------------- pocket 87 */
export const GATE = 560;
export const BAY = 84;
export const TURN = 50 * DEG;
export const BEND = 60; // radius of the way into the pocket
const ARC = BEND * TURN;
export const STOP = ARC + LETTER + 4; // front edge at the end of the pocket
const BRAKING = 52;
const ENTER = lazy(() => { let [a, b] = [240, 330]; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (wayAt(m) < GATE + STOP - BRAKING) a = m; else b = m; } return a; });
/** Front edge of our letter from the switch on; the spring plate and the pocket floor brake it evenly. */
export const inPocket = (t: number) => { const q = t - ENTER(); return q < 0 ? wayAt(t) - GATE : STOP - BRAKING * (1 - Math.min(1, (q * BELT) / (2 * BRAKING))) ** 2; };
export const stoppedAt = () => ENTER() + (2 * BRAKING) / BELT;
/** Place and heading on the way: straight on, round the bend, into the pocket. `q` counts from the switch. */
export const pocketWay = (q: number, gate = GATE): { at: V3; a: number } => {
  if (q <= 0) return { at: [gate + q, 0, 0], a: 0 };
  if (q < ARC) { const a = q / BEND; return { at: [gate + BEND * Math.sin(a), 0, -BEND * (1 - Math.cos(a))], a }; }
  const s = q - ARC;
  return { at: [gate + BEND * Math.sin(TURN) + s * Math.cos(TURN), 0, -BEND * (1 - Math.cos(TURN)) - s * Math.sin(TURN)], a: TURN };
};
const frameAt = (goal: number) => { let [a, b] = [150, 330]; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (wayAt(m) < goal) a = m; else b = m; } return a; };
export const GATE_OPEN = lazy(() => frameAt(GATE - 14) - 3);
export const GATE_SHUT = lazy(() => frameAt(GATE + LETTER + 12));
export const gateAt = (t: number) => part(t, GATE_OPEN() - 5, GATE_OPEN() + 3) - part(t, GATE_SHUT(), GATE_SHUT() + 10);

/* ---------------------------------------------------------------- house door */
export const HOME = 392; // the rubber rail begins to push
export const DOOR_SILL: V3 = [2, -67.5, 45]; // 45 cm over the floor
const SLIP = 409;
export const doorFall = lazy(() => tipOver(0.4, 0.95, 5, -DOOR_SILL[1]));
export const doorHit = () => SLIP + doorFall().hit;
/** The letter behind the door: pushed half through, hangs, bends 12 degrees, slips, falls, tips flat and slides 10 units. */
export const doorLetter = (t: number): Flight & { turn: number } => {
  const run = doorFall();
  const q = t - SLIP;
  const droop = 12 * DEG * part(t, 396, 408);
  if (q < 0) { const s = -LONG / 2 - 4 + (LONG / 2 + 3.6) * part(t, HOME, 401); return { at: [DOOR_SILL[0] + s, DOOR_SILL[1], DOOR_SILL[2]], pitch: 0, roll: 14 * DEG, bend: droop, turn: 0 }; }
  const p = read(run.out, Math.min(q, run.hit));
  const h = q - run.hit;
  const lie = smooth(h / 11); // the upper end comes down
  const a = p.a * (1 - lie);
  const slide = h <= 0 ? 0 : 10 * (1 - (1 - clamp01(h / 13)) ** 2);
  const nose = DOOR_SILL[0] + p.x + (LONG / 2) * Math.cos(p.a);
  return { at: h <= 0 ? [DOOR_SILL[0] + p.x, DOOR_SILL[1] + p.y, DOOR_SILL[2]] : [nose - (LONG / 2) * Math.cos(a) + slide, -(LONG / 2) * Math.sin(a), DOOR_SILL[2]], pitch: a, roll: 14 * DEG * (1 - lie), bend: droop * (1 - smooth(q / 9)), turn: 25 * DEG * (1 - (1 - clamp01(h / 13)) ** 2) };
};
export const doorFlap = (t: number) => { const q = t - SLIP - doorFall().free; return q < 0 ? 58 * part(t, HOME + 1, 398) : flapShut(q); };
/** The cat pulls the letter 6 units towards itself. */
export const PAW = { reach: 434, pull: 443, done: 450 };
export const pullAt = (t: number) => 6 * part(t, PAW.pull, PAW.done);
