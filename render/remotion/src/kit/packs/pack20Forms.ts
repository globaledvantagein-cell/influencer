import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { type Land, wayOf } from "./pack20Board";
import { swing } from "./pack14Board";
import { hump, soft } from "./packTiming";

/**
 * Forms that fly like a swarm of birds, home to a loft with a hole for each.
 * - In a real swarm a turn runs from bird to bird as a wave of constant speed (Attanasi 2014): here every form flies the same way
 *   with its own delay, so a bend travels through the swarm.
 * - Height is paid with speed: v² = v0² + 2 g h, a part of it. They hurry low down and hang above the object.
 * - In a bend a wing leans until lift, weight and the pull of the bend add up: tan(lean) = v² / (r g).
 * - Uphill they beat hard, downhill they glide with raised wings.
 */
export const FORMS = 20;
/** The whole story in slow motion. */
export const PACE = 0.85;
const COLS = 5;
const DOWN_THE_LINE = [7, 7, 6]; // so many sit on each wire
export const STARTLE = 46;
const UP = 32; // frames from the wire up to the ring round the object, then round it, then down to the loft
const ROUND = 78;
const FLIGHT = UP + ROUND + 32;
const GAP = 2.8; // delay from one form to the next, tried out so that the page does not flicker
const JOIN = 24; // frames from the wire into the swarm
const DIVE = 20; // from the swarm into the hole
export const HOLE = { dx: 23, dy: 23.5, top: -130 };
/** Middle of the hole of form `i`, in units of the loft, whose foot is 0 0. */
export const holeOf = (i: number) => ({ x: ((i % COLS) - (COLS - 1) / 2) * HOLE.dx, y: HOLE.top + Math.floor(i / COLS) * HOLE.dy });
export const HEART = { x: 0, y: -160 };
export const LOFT_SCALE = 0.89; // with its weathercock it is 212 high, the land has room for about 188

/** Wire `row`: it hangs in a catenary (a parabola is close enough) and springs up when the weight of the forms goes. */
export const wireOf = ({ left, ground, b, size, isShort }: Land) => {
  const from = isShort ? left + 30 : left + 60;
  const to = b; // the next pole stands hidden behind the loft
  const at = (x: number, row: number, t: number) => {
    const q = (x - from) / (to - from);
    const load = 1 - soft(t, STARTLE, STARTLE + 40);
    const bounce = swing(t - STARTLE - 6 - row * 3, 3, 0.24, 0.2);
    return ground - (158 - row * 19) * size + (q < 0 ? q * 14 : q > 1 ? 26 * (q - 1) * (2 - q) : 4 * q * (1 - q) * (6 + 5 * load + bounce));
  };
  return { from, to, at };
};
/** The ring round the object is the same on every page: x, y, depth (-1 behind the object, 1 in front), how wide the swarm may spread. */
const RING = [3.0, 3.6, 4.2, 4.71, 5.3, 5.9, 6.5, 7.1, 7.85, 8.6, 9.2, 9.8, 10.4, 11, 11.6, 12.2, 12.8].map((a) => [100 + Math.cos(a) * 140, 88 + Math.sin(a) * 48, Math.sin(a), 1]);
const FINE = 90; // so many pieces between two points, or the noses of the forms turn in small steps
const ringWay = wayOf(RING, FINE);
/** Length of a way up to its point number `n`. */
const lengthTo = (points: readonly (readonly number[])[], n: number) => { const [way, target] = [wayOf(points, FINE), points[n]]; let best = 0; for (let s = 0, d = Infinity; s <= way.long; s += 0.5) { const p = way.at(s); const e = Math.hypot(p[0] - target[0], p[1] - target[1], (p[2] - target[2]) * 99) + Math.abs(s / way.long - n / (points.length - 1)) * 40; if (e < d) { d = e; best = s; } } return best; };
const RING_FROM = lengthTo(RING, 1);
const RING_LONG = lengthTo(RING, RING.length - 2) - RING_FROM;
/** The clock of the ring, from the speed at every height. */
const RING_CLOCK = (() => {
  const need = [0];
  const N = 300;
  for (let i = 1; i <= N; i++) need.push(need[i - 1] + 1 / Math.sqrt(mix(0.55, 1.2, ramp(ringWay.at(RING_FROM + ((i - 0.5) / N) * RING_LONG)[1], 36, 140))));
  let j = 0;
  return range(ROUND + 1).map((t) => { const want = (t / ROUND) * need[N]; while (j < N - 1 && need[j + 1] < want) j++; return ((j + (want - need[j]) / (need[j + 1] - need[j])) / N) * RING_LONG; });
})();
const onRing = (t: number) => { const c = Math.min(ROUND, Math.max(0, t)); return mix(RING_CLOCK[Math.floor(c)], RING_CLOCK[Math.ceil(c)], c % 1); };

type Seat = { row: number; x: number; looks: number };
export type Form = { x: number; y: number; z: number; head: readonly [number, number, number]; lean: number; flap: number; tip: number; big: number; isHome: boolean; seen: number };
type Swarm = { key: string; seats: Seat[]; way: ReturnType<typeof wayOf>; ringAt: number };
/** Who starts when: one gets a fright, the fright runs along the wires. */
const ORDER = (() => {
  const far = range(FORMS).map((i) => (i < 7 ? Math.abs(i - 3) * 2 : i < 14 ? Math.abs(i - 10) * 2 + 1.1 : Math.abs(i - 16.5) * 2 + 2.3));
  const order = range(FORMS).sort((p, q) => far[p] - far[q]);
  return range(FORMS).map((i) => order.indexOf(i));
})();
let known: Swarm | undefined;
const swarmOf = (land: Land): Swarm => {
  const key = [land.left, land.ground, land.b, land.lane[0], land.lane[1], land.words.top, land.size].map((v) => v.toFixed(1)).join();
  if (known?.key === key) return known;
  const { isShort, a, b, ground, lane, words, size, top } = land;
  const wire = wireOf(land);
  const reach = Math.min(wire.to - 74 * size, wire.from + 190) - wire.from;
  const seats = range(FORMS).map((i) => {
    const row = i < DOWN_THE_LINE[0] ? 0 : i < DOWN_THE_LINE[0] + DOWN_THE_LINE[1] ? 1 : 2;
    const place = i - row * 7;
    return { row, x: wire.from + 12 + ((place + 0.5 + (row % 2) * 0.35 + (pick(i, "fmx") - 0.5) * 0.3) / 7.4) * (reach - 12), looks: pick(i, "fml") > 0.35 ? 1 : -1 };
  });
  const up = isShort ? [[a - 20, ground - 172 * size, 0.2, 0.7], [lane[0], top + 6, 0.2, 0.06], [lane[0], words.top + 6, 0.1, 0.05]] : [[a - 50, 60, 0.2, 0.9], [-90, 110, 0.2, 1]];
  const down = isShort ? [[lane[1], words.top - 14, 0.2, 0.3], [lane[1], words.top + 40, 0.25, 0.05], [lane[1], top + 4, 0.3, 0.1], [b + 6, ground - 140 * size, 0.6, 0.5]] : [[b - 100, 60, 0.4, 0.9], [b, 40, 0.5, 0.7]];
  const points = [...up, ...RING, ...down];
  known = { key, seats, way: wayOf(points, FINE), ringAt: lengthTo(points, up.length + 1) };
  return known;
};
const DEEP = 120; // how far the ring reaches back and forth
const PULL = 0.62; // gravity for the lean of the wings
/** Length flown after `age` frames. Up and down it goes from its own speed over to the speed of the ring (a cubic). */
const slide = ({ way, ringAt }: Swarm, age: number) => {
  if (age >= UP && age <= UP + ROUND) return ringAt + onRing(age - UP);
  const isUp = age < UP;
  const [long, fast] = isUp ? [ringAt, onRing(1)] : [way.long - ringAt - RING_LONG, onRing(ROUND) - onRing(ROUND - 1)];
  const whole = isUp ? UP : FLIGHT - UP - ROUND;
  const k = Math.min(1, Math.max(0, isUp ? 1 - age / UP : (age - UP - ROUND) / whole)); // counted from the ring
  const [m0, m1] = [Math.min(fast * whole, long * 2.4), long * 0.55];
  const far = (k ** 3 - 2 * k * k + k) * m0 + (3 * k * k - 2 * k ** 3) * long + (k ** 3 - k * k) * m1;
  return isUp ? ringAt - far : ringAt + RING_LONG + far;
};
const RING_ONLY: Swarm = { key: "", seats: [], way: ringWay, ringAt: RING_FROM };
/** Place in the swarm `age` frames after the start: the shared way and an own place beside it that wanders slowly. */
const flown = (swarm: Swarm, i: number, age: number, much: number): Place => {
  const s = slide(swarm, age);
  const [p, q] = [swarm.way.at(s), swarm.way.at(Math.min(swarm.way.long, s + 3))];
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const long = Math.hypot(dx, dy) || 1;
  const off = (pick(i, "fmo") * 2 - 1) * 14 * p[3] * much + Math.sin(age * 0.07 + i * 1.7) * 7 * p[3];
  return { x: p[0] - (dy / long) * off, y: p[1] + (dx / long) * off, z: p[2] };
};
const startOf = (i: number) => STARTLE + ORDER[i] * GAP;
/** On a Short the way to the wires and the loft must not cut across the words: it is pressed into the free lane beside them. */
const besideWords = ({ isShort, lane, words, top }: Land, isLeft: boolean, p: Place): Place => {
  if (!isShort || p.y < words.top) return p;
  const press = 1 - ramp(p.y, top + 4, top + 34);
  return { ...p, x: mix(p.x, isLeft ? Math.min(p.x, lane[0] + 3) : Math.max(p.x, lane[1] - 3), press * ramp(p.y, words.top, words.top + 20)) };
};
export const homeAt = (i: number) => startOf(i) + FLIGHT + 6;
export const LAST_HOME = STARTLE + FORMS * GAP + FLIGHT + 6;
/** Everything about form `i` at time t. */
export const formAt = (land: Land, i: number, t: number): Form => {
  const swarm = swarmOf(land);
  const seat = swarm.seats[i];
  const wire = wireOf(land);
  const start = startOf(i);
  const end = homeAt(i);
  const sit = { x: seat.x, y: wire.at(seat.x, seat.row, t), z: 0.3 };
  const breeze = Math.sin(t * 0.11 + seat.x * 0.05) * 0.1;
  if (t < start) {
    // before the start it ducks
    const duck = soft(t, start - 14, start);
    return { ...sit, y: sit.y + duck * 2, head: [seat.looks, 0, 0.12], lean: 0, flap: mix(-1.36 + breeze, -1.1, duck), tip: mix(-1.44 + breeze * 1.6, -1.5, duck), big: 1, isHome: false, seen: 1 };
  }
  const hole = holeOf(i);
  const door = { x: land.b + hole.x * land.size * LOFT_SCALE, y: land.ground + (hole.y + 1) * land.size * LOFT_SCALE, z: 0.6 };
  const at = (time: number) => {
    const age = time - start;
    const join = EASE.inOut(ramp(age, 0, JOIN));
    const dive = EASE.inOut(ramp(time, end - DIVE, end));
    const p = flown(swarm, i, age, 1);
    const hop = hump(age, JOIN) * 9 - 2 * (1 - soft(age, 0, 14));
    const [x, y, z] = [mix(sit.x, p.x, join), mix(sit.y, p.y, join) - hop, mix(sit.z, p.z, join)];
    return besideWords(land, age < FLIGHT / 2, { x: mix(x, door.x, dive), y: mix(y, door.y, dive), z: mix(z, door.z, dive) });
  };
  const settle = soft(t, end - 18, end);
  return { ...wingsOf(at, i, t, start, seat.looks, settle), isHome: t >= end, seen: 1 - soft(t, end - 2, end + 12) };
};
type Place = { x: number; y: number; z: number };
/** How a form holds itself on its way: nose, lean and beat of the wings all follow from its movement. `settle` = it folds its wings. */
const wingsOf = (at: (t: number) => Place, i: number, t: number, start: number, looks = 1, settle = 0) => {
  const [p, now, q] = [at(t - 1.5), at(t), at(t + 1.5)];
  const v = [(q.x - p.x) / 3, (q.y - p.y) / 3, ((q.z - p.z) * DEEP) / 3] as const;
  const fast = Math.hypot(...v, 0.4); // hanging still it has no direction of its own
  const wake = soft(t, start, start + 16);
  const head = [mix(looks, v[0] / fast, wake), (v[1] / fast) * wake - settle * 0.2, mix(0.12, v[2] / fast, wake) + settle * 0.4] as const;
  // pull of the bend across the direction of flight, seen from above
  const bend = [q.x - 2 * now.x + p.x, (q.z - 2 * now.z + p.z) * DEEP].map((d) => d / 2.25);
  const flat = Math.hypot(v[0], v[2], 0.4);
  const across = (bend[0] * v[2] - bend[1] * v[0]) / flat;
  const climb = Math.max(0, -v[1] / fast);
  const beat = mix(0.24, 0.62, climb) + 0.35 * (1 - soft(t, start, start + 40)) + settle * 0.3;
  const phase = t * 0.4 + pick(i, "fmp") * 6.28;
  return {
    ...now, head, lean: Math.max(-0.9, Math.min(0.9, Math.atan(across / PULL))),
    flap: mix(mix(-1.1, 0.2 + beat * Math.sin(phase), wake), 1.25, settle), tip: mix(mix(-1.5, 0.26 + beat * 1.35 * Math.sin(phase - 0.9), wake), 1.35, settle),
    big: mix(1 + now.z * 0.13 * wake, 0.6, settle),
  };
};
const NEAR = 0.12; // so far in front that a form passes before the object
const isOnRing = (age: number) => age > UP + 1.5 && age < UP + ROUND - 1.5;
/** True while form `i` is drawn by the part of the effect that lies in front of the object. */
export const isInFront = (i: number, t: number, z: number) => isOnRing(t - startOf(i)) && z > NEAR;
/** The forms that pass in front of the object, worked out without knowing the page. */
export const formsInFront = (t: number): (Form & { i: number })[] => range(FORMS).filter((i) => isOnRing(t - startOf(i))).map((i) => ({ i, ...wingsOf((time) => flown(RING_ONLY, i, time - startOf(i), 1), i, t, startOf(i)), isHome: false, seen: 1 })).filter((f) => f.z > NEAR);
/** A corner of the sheet: `u` = -1 at the back to 1 at the front, `v` = 0 at the fold to 1 at the tip, `side` = -1 left, 1 right. */
const SHEET = { chord: 11.6, half: 16.6 };
const TILT = [0.89, 0.46] as const; // the camera looks down on it a little
export const sheetOf = ({ x, y, head, lean, flap, tip, big }: Form, k: number) => {
  const long = Math.hypot(...head) || 1;
  const h = head.map((c) => c / long);
  // right wing = level and across the flight, then turned by the lean
  const flat = Math.hypot(h[0], h[2]) || 1e-3;
  const r0 = [-h[2] / flat, 0, h[0] / flat];
  const n0 = [h[1] * r0[2], h[2] * r0[0] - h[0] * r0[2], -h[1] * r0[0]];
  const s0 = n0[1] > 0 ? -1 : 1; // up is up
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  const r = r0.map((q, d) => q * c + n0[d] * s0 * s);
  const n = r0.map((q, d) => n0[d] * s0 * c - q * s);
  const across = (v: number, side: number) => { const [near, far] = [Math.min(v, 0.5), Math.max(0, v - 0.5)]; return r.map((q, d) => SHEET.half * (side * q * (near * Math.cos(flap) + far * Math.cos(tip)) + n[d] * (near * Math.sin(flap) + far * Math.sin(tip)))); };
  const size = k * big;
  const at = (u: number, v: number, side: number): [number, number] => {
    const nose = v === 0 ? (u > 0.9 ? 1.42 : u < -0.9 ? 0.8 : 1) : 1; // the fold is pulled forward at both ends: a beak and a tail
    const o = across(v, side).map((q, d) => q + h[d] * u * nose * SHEET.chord);
    return [x + o[0] * size, y + (o[1] * TILT[0] + o[2] * TILT[1]) * size];
  };
  /** How bright a wing is, whether we see its printed side, and how far in front it is. */
  const faceOf = (side: number) => {
    const w = across(1, side);
    const up = [h[1] * w[2] - h[2] * w[1], h[2] * w[0] - h[0] * w[2], h[0] * w[1] - h[1] * w[0]].map((q) => (q * side) / SHEET.half);
    const sign = up[0] * n[0] + up[1] * n[1] + up[2] * n[2] < 0 ? -1 : 1;
    const f = up.map((q) => q * sign);
    const isTop = -f[1] * TILT[1] + f[2] * TILT[0] > 0;
    const light = (-f[0] * 0.45 - f[1] * 0.8 + f[2] * 0.4) * (isTop ? 1 : -1);
    return { isTop, light: ramp(light, -0.5, 0.9), near: w[2] };
  };
  return { at, faceOf };
};
const NOTE_FLIGHT = 106; // it hurries
/** The note on the shared way, tossed about by its small wings. */
const noteFlown = (swarm: Swarm, age: number, calm = 0): Place => {
  const p = flown(swarm, 3, (age / NOTE_FLIGHT) * FLIGHT, 0);
  return { x: p.x + Math.sin(age * 0.2) * 4 * (1 - calm), y: p.y + Math.sin(age * 0.28 + 1) * 5 * (1 - calm), z: p.z };
};
const noteWings = (at: (t: number) => Place, t: number, settle = 0, wake = 1) => {
  const [p, now, q] = [at(t - 2), at(t), at(t + 2)];
  const v = [q.x - p.x, q.y - p.y, (q.z - p.z) * DEEP + 2] as const;
  const fast = Math.hypot(...v);
  const phase = t * 0.58;
  return { ...now, head: [mix(1, v[0] / fast + 0.02, wake), (v[1] / fast) * 0.7 * wake, mix(0.12, v[2] / fast + 0.25, wake)] as const, lean: Math.sin(t * 0.17) * 0.22 * wake, flap: mix(mix(-0.8, 0.2 + 0.85 * Math.sin(phase), wake), 1.2, settle), tip: mix(mix(-1.1, 0.2 + Math.sin(phase - 0.8), wake), 1.3, settle), big: mix(0.78 * (1 + now.z * 0.13 * wake), 0.5, settle) };
};
const noteIsOnRing = (t: number) => isOnRing(((t - NOTE.wake) / NOTE_FLIGHT) * FLIGHT);
export const isNoteInFront = (t: number, z: number) => noteIsOnRing(t) && z > NEAR;
export const noteInFront = (t: number): Form | null => {
  if (!noteIsOnRing(t)) return null;
  const note = noteWings((time) => noteFlown(RING_ONLY, time - NOTE.wake), t);
  return note.z > NEAR ? { ...note, isHome: false, seen: 1 } : null;
};
/** The small yellow note overslept: it follows late, wobbles, looks for a hole that is free, and finds the one under the roof. */
export const NOTE = { wake: STARTLE + 80, home: LAST_HOME + 58 };
export const noteAt = (land: Land, t: number): Form & { asleep: number } => {
  const swarm = swarmOf(land);
  const wire = wireOf(land);
  const x0 = Math.min(wire.to - 78 * land.size, wire.from + 128);
  const sit = { x: x0, y: wire.at(x0, 2, t), z: 0.3 };
  const base = { lean: 0, big: 0.78, isHome: t >= NOTE.home, seen: 1 - soft(t, NOTE.home - 2, NOTE.home + 14) };
  const asleep = soft(t, 24, 42) * (1 - soft(t, NOTE.wake - 44, NOTE.wake - 26));
  if (t < NOTE.wake) { const start = soft(t, NOTE.wake - 16, NOTE.wake); return { ...base, ...sit, y: sit.y + swing(t - NOTE.wake + 26, 1.4, 0.3, 0.25) - start, head: [1, 0, 0.12], flap: -1.3 + start * 0.5, tip: -1.4 + start * 0.3, asleep }; }
  const local = (px: number, py: number) => ({ x: land.b + px * land.size * LOFT_SCALE, y: land.ground + py * land.size * LOFT_SCALE, z: 0.8 });
  const arrive = NOTE.wake + NOTE_FLIGHT;
  // it asks at three places: left, right, then it looks up
  const stops = [[arrive, local(-46, -118)], [arrive + 6, local(-46, -118)], [arrive + 30, local(46, -100)], [arrive + 36, local(46, -100)], [NOTE.home - 16, local(5, -146)], [NOTE.home, local(HEART.x, HEART.y)]] as const;
  const at = (time: number): Place => {
    const age = time - NOTE.wake;
    if (time < arrive) {
      const [join, stop] = [EASE.inOut(ramp(age, 0, 22)), EASE.inOut(ramp(time, arrive - 22, arrive))];
      const p = noteFlown(swarm, age, stop);
      const [x, y, z] = [mix(sit.x, p.x, join), mix(sit.y - 1, p.y, join), mix(sit.z, p.z, join)];
      return besideWords(land, age < NOTE_FLIGHT / 2, { x: mix(x, stops[0][1].x, stop), y: mix(y, stops[0][1].y, stop), z: mix(z, 0.8, stop) });
    }
    const i = Math.max(0, stops.findIndex(([from], q) => time >= from && time < (stops[q + 1]?.[0] ?? Infinity)));
    const [from, p] = stops[i];
    const [to, q] = stops[Math.min(stops.length - 1, i + 1)];
    const k = EASE.inOut(ramp(time, from, Math.max(from + 1, to)));
    return { x: mix(p.x, q.x, k), y: mix(p.y, q.y, k) + Math.sin(time * 0.24) * 1.4 * soft(time, arrive, arrive + 14) * (1 - soft(time, NOTE.home - 14, NOTE.home)), z: 0.8 };
  };
  return { ...base, ...noteWings(at, t, soft(t, NOTE.home - 16, NOTE.home), soft(t, NOTE.wake, NOTE.wake + 18)), asleep };
};
