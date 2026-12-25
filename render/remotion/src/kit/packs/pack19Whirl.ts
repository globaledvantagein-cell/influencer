import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { type Kitchen, swing } from "./pack14Board";
import { soft } from "./packTiming";

/**
 * Notes in the wind of a fan: out of the pay box, up the edge of the page, one and a half turns round the object, down the
 * other edge and into envelopes, one for each job the money has. Lengths in units of the 200 x 200 board, time in frames.
 * - The fan is a small motor: its speed goes to full with a time constant of 9 frames, without current it runs down in 40.
 * - The way of a note is one curve through posts with a place and a speed at each of them (cubic Hermite), so that neither
 *   place nor speed ever jumps. Round the object it is a ring seen from 34 degrees above, at the same turning speed all the way.
 * - A strip of paper in an air stream turns over round its long side about as fast as it moves on: speed / width of the note.
 */
/** Share of the normal speed at which this effect runs. */
export const PACE = 0.72;
const FAN_ON = 8;
export const NOTES = 12;
export const JOBS = 4;
const FIRST = 20;
const GUST = 27; // the wind comes in gusts and takes three notes at a time, close behind each other: calmer to look at than an even stream
/** Frames of each part: out of the box, up to the ring, round the object, down to the mouth, into the envelope. */
const [OUT, UP, ROUND, DOWN, IN] = [14, 34, 78, 34, 9];
const FLIGHT = OUT + UP + ROUND + DOWN + IN;
export const RING = { x: 100, y: 88, rx: 134, ry: 76 };
const TURN = (3 * Math.PI) / ROUND;
export const startOf = (i: number) => FIRST + Math.floor(i / 3) * GUST + (i % 3) * 4;
export const landOf = (i: number) => startOf(i) + FLIGHT;
const jobOf = (i: number) => [0, 2, 1, 3][i % JOBS];
export const FULL = range(JOBS).map((job) => landOf(range(NOTES).filter((i) => jobOf(i) === job).pop()!)); // an envelope has all its notes
const FAN_OFF = landOf(NOTES - 1) - 40;

export const fanAt = (t: number) => {
  const up = 1 - Math.exp(-Math.max(0, Math.min(t, FAN_OFF) - FAN_ON) / 9);
  return t < FAN_OFF ? up : up * Math.exp(-(t - FAN_OFF) / 40);
};
/** How far the blades have turned, in radians: the sum of the speed over time. */
export const bladeAt = (t: number) => { const a = Math.max(0, Math.min(t, FAN_OFF) - FAN_ON); return 0.42 * (a - 9 * (1 - Math.exp(-a / 9)) + (t > FAN_OFF ? 40 * (1 - Math.exp(-(t - FAN_OFF) / 40)) : 0)); };

type Post = { at: number; x: number; y: number; vx: number; vy: number };
/** Where fan, box and envelopes stand, and the two ways that join the ring. */
export const whirlPlaces = ({ isShort, left, right, words, a, b, ground, size }: Kitchen) => {
  const fan = { x: isShort ? a - 52 * size : a - 74 * size, y: ground };
  const box = { x: isShort ? a + 36 * size : a + 22 * size, y: ground };
  const envelopes = range(JOBS).map((i) => ({ x: b + (i - 1.5) * 42 * size + (isShort ? 2 : 0), y: ground - 6 * size }));
  const [inX, outX] = [(left + words.left) / 2, (right + words.right) / 2];
  const top = { x: box.x, y: ground - 84 * size };
  const up: Post[] = [
    { at: 0, x: top.x, y: top.y, vx: 0, vy: 0 },
    { at: OUT, x: mix(top.x, fan.x, 0.5), y: top.y - 14, vx: -4.5, vy: -2.2 },
    ...(isShort ? [{ at: OUT + 9, x: inX, y: words.bottom + 22, vx: -0.6, vy: -9.5 }, { at: OUT + 21, x: inX, y: words.top - 6, vx: 0.8, vy: -10 }] : [{ at: OUT + 12, x: fan.x + 34, y: -8, vx: 3, vy: -5 }, { at: OUT + 24, x: -84, y: 64, vx: 7, vy: 5 }]),
    { at: OUT + UP, x: RING.x - RING.rx, y: RING.y, vx: 0, vy: -RING.ry * TURN },
  ];
  const downTo = (job: number): Post[] => {
    const goal = envelopes[job];
    return [
      { at: 0, x: RING.x + RING.rx, y: RING.y, vx: 0, vy: RING.ry * TURN },
      ...(isShort ? [{ at: 12, x: outX, y: words.top + 4, vx: 0.4, vy: 9.5 }, { at: 22, x: mix(outX, goal.x, 0.08), y: words.bottom - 2, vx: (goal.x - outX) / 16, vy: 7 }] : [{ at: 10, x: 262, y: 104, vx: 5, vy: -5 }, { at: 22, x: mix(262, goal.x, 0.6), y: 30, vx: (goal.x - 262) / 17, vy: 1 }]),
      { at: DOWN, x: goal.x, y: goal.y - 116 * size, vx: 0, vy: 5 },
      { at: DOWN + IN, x: goal.x, y: goal.y - 78 * size, vx: 0, vy: 0 },
    ];
  };
  return { fan, box, envelopes, up, size, down: range(JOBS).map(downTo) };
};
type Whirl = ReturnType<typeof whirlPlaces>;
const along = (posts: Post[], t: number) => {
  const next = posts.findIndex((post) => post.at > t);
  const i = next < 0 ? posts.length - 2 : Math.max(0, next - 1);
  const [p, q] = [posts[i], posts[i + 1]];
  const long = q.at - p.at;
  const k = Math.min(1, Math.max(0, (t - p.at) / long));
  const [h0, h1, h2, h3] = [2 * k ** 3 - 3 * k * k + 1, k ** 3 - 2 * k * k + k, -2 * k ** 3 + 3 * k * k, k ** 3 - k * k];
  return { x: h0 * p.x + h1 * long * p.vx + h2 * q.x + h3 * long * q.vx, y: h0 * p.y + h1 * long * p.vy + h2 * q.y + h3 * long * q.vy };
};
/** On the ring: `deep` > 0 = in front of the object. */
const onRing = (a: number) => { const w = Math.PI + a * TURN; return { x: RING.x + RING.rx * Math.cos(w), y: RING.y + RING.ry * Math.sin(w), deep: Math.sin(w) }; };

export type Note = { i: number; x: number; y: number; lean: number; roll: number; bend: number; near: number; where: "box" | "air" | "home" };
/** The part of the flight that both layers know: it needs no places of the page. */
export const ringNoteAt = (i: number, t: number): (Note & { deep: number }) | null => {
  const a = t - startOf(i) - OUT - UP;
  if (a < 0 || a >= ROUND) return null;
  const wide = soft(a, 0, 20) * (1 - soft(a, ROUND - 20, ROUND)); // each note finds its own ring
  const [p, q] = [onRing(a - 0.5), onRing(a + 0.5)];
  const own = 1 + (pick(i, "wrw") - 0.62) * 0.2 * wide;
  const here = onRing(a);
  return { i, x: RING.x + (here.x - RING.x) * own, y: RING.y + (here.y - RING.y) * own + (pick(i, "wry") - 0.5) * 16 * wide, deep: here.deep, near: here.deep * 0.16, where: "air", ...poseOf(i, t, Math.atan2(q.y - p.y, q.x - p.x), 1) };
};
const poseOf = (i: number, t: number, way: number, free: number) => {
  const a = t - startOf(i);
  return { lean: (way * 180) / Math.PI + Math.sin(a * 0.19 + i) * 15 * free, roll: a * mix(0.13, 0.2, pick(i, "wrl")) + i * 1.9, bend: Math.sin(a * 0.31 + i * 2.2) * 5 + 2 };
};
/** Notes everywhere but on the ring. */
export const noteAt = (i: number, t: number, { up, down, size }: Whirl): Note | null => {
  const a = t - startOf(i);
  if (a < 0) return null;
  const job = jobOf(i);
  const slot = Math.floor(i / JOBS);
  if (a < OUT + UP) {
    const [p, q] = [along(up, a - 0.5), along(up, a + 0.5)];
    const free = ramp(a, 3, OUT + 6);
    const pose = poseOf(i, t, Math.atan2(q.y - p.y, q.x - p.x), free * 0.8);
    // it peels off the pile first: flat, one end up, then the wind has it
    const flat = 1 - EASE.inOut(ramp(a, 2, OUT + 2));
    // seen from the side like the pile, then it opens towards us; the pile gets lower with every note
    const place = along(up, a);
    const lies = i * 1.9 - ((i * 1.9) % (2 * Math.PI)) + mix(1.36, 0.95, soft(a, 0, 12));
    return { i, x: place.x, y: place.y + i * 2 * size * flat, where: a < 1 ? "box" : "air", near: 0, lean: mix(pose.lean, -180, flat), roll: mix(pose.roll, lies, flat), bend: mix(pose.bend, 6 * soft(a, 0, 10), flat) };
  }
  const f = a - OUT - UP - ROUND;
  if (f < 0) return null;
  const [p, q] = [along(down[job], Math.min(f, DOWN + IN - 1) - 0.5), along(down[job], Math.min(f, DOWN + IN - 1) + 0.5)];
  const free = 1 - ramp(f, DOWN - 14, DOWN);
  const pose = poseOf(i, Math.min(t, landOf(i)), Math.atan2(q.y - p.y, q.x - p.x), free);
  // it stands upright in the envelope, its front to us, a little fanned out
  const calm = EASE.inOut(ramp(f, DOWN - 16, DOWN + 2));
  const goal = Math.round(poseOf(i, landOf(i) - IN - 7, 0, 1).roll / (2 * Math.PI)) * 2 * Math.PI + 0.3;
  const place = along(down[job], f);
  const spread = (slot - 1) * 5.5 * calm;
  const jolt = swing(t - landOf(i), 3, 0.7, 0.16);
  return { i, x: place.x + spread, y: place.y - (NOTES / JOBS - 1 - slot) * 6 * calm + jolt, near: 0, where: f >= DOWN + IN ? "home" : "air", lean: mix(pose.lean, 90 + (slot - 1) * 5.5, calm), roll: mix(pose.roll, goal, calm), bend: pose.bend * (1 - calm) };
};
/** Outline and print of a sheet of 42 x 22 that is bent along its length: `u` along, `v` across, both -1 to 1. */
export const sheetOf = ({ x, y, lean, roll, bend, near }: Note, scale: number) => {
  const k = scale * (1 + near);
  const [c, s] = [Math.cos((lean * Math.PI) / 180), Math.sin((lean * Math.PI) / 180)];
  const [across, up] = [Math.cos(roll) * 11.4, Math.sin(roll)];
  return (u: number, v: number) => { const p = u * 21.5; const q = v * across + (u * u - 0.4) * bend * up + v * Math.sign(across || 1) * 0.6; return [x + (p * c - q * s) * k, y + (p * s + q * c) * k] as const; };
};
export const envelopeAt = (job: number, t: number) => range(NOTES).filter((i) => jobOf(i) === job).reduce((sum, i) => sum + swing(t - landOf(i) + 4, 3.4, 0.55, 0.14), 0);
/** The object leans softly with the wind. */
export const windOn = (t: number) => { const on = soft(t, startOf(0) + OUT + UP - 8, startOf(2) + OUT + UP + 8) * (1 - soft(t, startOf(NOTES - 1) + OUT + UP + ROUND - 14, startOf(NOTES - 1) + FLIGHT)); return { on, turn: on * (1.5 * Math.sin(t * 0.13) + 0.25 * Math.sin(t * 0.21 + 1)), lift: on * (4 + 2 * Math.sin(t * 0.12)) }; };
