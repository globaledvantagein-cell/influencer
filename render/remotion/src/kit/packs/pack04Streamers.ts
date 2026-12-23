import { mix, ramp } from "../vfxTools";
import { type Slice, springTo } from "./pack04Ribbon";

/**
 * Rolls of paper streamer fall from the top of the page and unroll, others are thrown across it. Units: the object's board, 30 fps.
 *
 *  - A roll that hangs on its own paper falls like a yo-yo: the paper holds it back by a third of its weight, a = g / (1 + ½) = ⅔·g for a
 *    solid roll. With g = 0.62 units/frame² the 520 units down a Short take √(2·520/0.413) = 50 frames.
 *  - What has left the roll makes it thinner: π(R² − r²) = length × thickness; it turns by length / radius.
 *  - On the floor it jumps with 0.24 of its speed, then rolls on without slipping until the friction (even braking) has used it up.
 *  - Paper that was wound wants to be round again: once the pull is gone the straight strip curls up from the lower end. The wave runs up
 *    with 9 units per frame; each turn springs to its radius (damping ratio 0.3).
 *  - The free ends hang like pendulums, T = 2π√(L/g): 190 units long gives 110 frames.
 */
export const GRAVITY = 0.62;
const YOYO = (GRAVITY * 2) / 3;
const FULL = 15;
const CORE = 5;
const REACH = 9; // speed of the curling wave
export type Drop = { x: number; top: number; bottom: number; from: number; roll: number; long: boolean; half: number };

/** Radius left on a roll that gave `length` of the `total` it holds. */
const radiusLeft = (length: number, total: number) => Math.sqrt(mix(FULL * FULL, CORE * CORE, Math.min(1, length / total)));

export const landAt = (drop: Drop) => drop.from + Math.sqrt((2 * (drop.bottom - drop.top)) / YOYO);
/** The roll of a falling streamer: place, radius, turn in degrees and how hard it just hit the floor. */
export const rollAt = (t: number, drop: Drop) => {
  const land = landAt(drop);
  const fall = drop.bottom - drop.top;
  const total = drop.long ? fall * 1.35 + drop.roll : fall * 1.1;
  const speed = Math.sqrt(2 * YOYO * fall);
  if (t < land) {
    const y = 0.5 * YOYO * Math.max(0, t - drop.from) ** 2;
    const radius = radiusLeft(y, total);
    return { x: drop.x, y: drop.top + y, radius, turn: (y / radius) * 57.3, along: 0 };
  }
  const age = t - land;
  if (!drop.long) {
    // it reached the end of its paper: climbs back up a little and falls again, less each time (yo-yo with much loss)
    const back = 26 * Math.exp(-age / 24) * Math.abs(Math.sin(age * 0.115));
    return { x: drop.x, y: drop.bottom - back, radius: CORE + 1.5, turn: ((fall - back) / (CORE + 1.5)) * 57.3, along: 0 };
  }
  const flight = (2 * 0.24 * speed) / GRAVITY;
  let high = 0;
  let [start, long] = [0, flight];
  for (let i = 0; i < 4; i++, start += long, long *= 0.24) if (age >= start && age < start + long) high = 0.5 * GRAVITY * (age - start) * (start + long - age);
  const k = ramp(age, 0, 58);
  const along = drop.roll * (1 - (1 - k) ** 2);
  const radius = radiusLeft(fall + Math.abs(along), total);
  return { x: drop.x + along, y: drop.bottom - high, radius, turn: ((fall + along) / radius) * 57.3, along };
};

type Curl = { half: number; lead: (s: number) => readonly [number, number]; length: number; radius: (s: number) => number; pitch: number; phase: number };
/** A strip that winds round the line `lead`: pieces in front of the line and behind it. */
export const curlOf = ({ half, lead, length, radius, pitch, phase }: Curl): { front: Slice[][]; back: Slice[][] } => {
  const steps = Math.max(8, Math.ceil((length / pitch) * 12));
  const front: Slice[][] = [];
  const back: Slice[][] = [];
  let run: Slice[] = [];
  let wasFront: boolean | undefined;
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * length;
    const [x, y] = lead(s);
    const [nx, ny] = lead(Math.min(length, s + 1));
    const [px, py] = lead(Math.max(0, s - 1));
    const far = Math.hypot(nx - px, ny - py) || 1;
    const [ux, uy] = [(nx - px) / far, (ny - py) / far];
    const angle = phase + (s / pitch) * Math.PI * 2;
    const r = radius(s);
    const isFront = r < 0.9 || Math.cos(angle) > 0;
    // seen from the side: across the line it swings with the sine, its width lies along the line and a little slanted
    const slant = r * 0.1 * Math.cos(angle);
    const flatness = Math.min(1, r / 3);
    const slice: Slice = {
      x: x - uy * r * Math.sin(angle), y: y + ux * r * Math.sin(angle),
      wx: mix(-uy, ux, flatness) * half + -uy * slant * 0.2, wy: mix(ux, uy, flatness) * half + ux * slant * 0.2,
      lit: isFront ? 0.25 + 0.6 * Math.cos(angle - 0.7) * Math.min(1, r / 2) - 0.2 * Math.sin(s * 0.05) * (1 - flatness) : -0.25 - 0.4 * Math.sin(angle),
      isBack: !isFront, isFront, s,
    };
    if (isFront !== wasFront && run.length) { run.push(slice); run = []; }
    if (!run.length) (isFront ? front : back).push(run);
    run.push(slice);
    wasFront = isFront;
  }
  return { front, back };
};
/** Radius of the curl at `s` from the top: the wave starts at the lower end when the pull is gone. */
export const curlRadius = (t: number, free: number, length: number, full: number) => (s: number) => {
  const age = t - free - (length - s) / REACH;
  return age <= 0 ? 0.25 : full * Math.max(0.05, springTo(age, 26, 0.3)) * ramp(s, 0, 24);
};
/** The strip from the top of the page down to its roll. */
export const hangingAt = (t: number, drop: Drop) => {
  const roll = rollAt(t, drop);
  const land = landAt(drop);
  const down = Math.max(2, (!drop.long ? roll.y : t < land ? roll.y : drop.bottom + 8) - drop.top); // once it lies there the paper reaches the floor under the roll
  const loose = ramp(t, land, land + 40);
  const beat = (Math.PI * 2) / (2 * Math.PI * Math.sqrt((drop.long ? 260 : 190) / GRAVITY));
  const swing = (drop.long ? 2.4 : 6) * (Math.exp(-Math.max(0, t - land) / 90) + 0.35) * loose;
  const lead = (s: number) => {
    const k = s / down;
    const pin = drop.long ? Math.sin(Math.PI * k) : k; // a long one is held by the floor
    return [drop.x + swing * pin * Math.sin((t - land) * beat + drop.x), drop.top + s] as const;
  };
  return { ...curlOf({ half: drop.half, lead, length: down, radius: curlRadius(t, land, down, drop.long ? 6 : 6.6), pitch: 19, phase: drop.x }), roll, foot: lead(down) };
};

export type Throw = { from: readonly [number, number]; to: readonly [number, number]; apex: number; sag: number; start: number; long: number; half: number };
/** A roll is thrown across (parabola through `apex`); its paper hangs in the air for a moment, sinks and comes to rest as a garland. */
export const thrownAt = (t: number, { from, to, apex, sag, start, long, half }: Throw) => {
  const k = ramp(t, start, start + long);
  const wide = to[0] - from[0];
  // parabola from → to that is `apex` high in the middle
  const flight = (q: number) => mix(from[1], to[1], q) - 4 * (mix(from[1], to[1], 0.5) - apex) * q * (1 - q);
  const rest = (q: number) => { const c = 2.2; const deep = (Math.cosh(c * (2 * q - 1)) - 1) / (Math.cosh(c) - 1); return mix(from[1], to[1], q) + sag * (1 - deep); };
  const sunk = (q: number) => springTo(t - start - long * q - 3, 62, 0.42); // light paper: slow and well damped
  const sway = (q: number) => 1.8 * Math.sin(t * 0.045 + q * 5) * Math.sin(Math.PI * q);
  const lead = (s: number) => { const q = Math.min(1, s / wide); return [from[0] + s, mix(flight(q), rest(q), sunk(q)) + sway(q)] as const; };
  const length = Math.max(1, wide * k);
  const radius = (s: number) => 0.3 + 6.6 * Math.max(0, springTo(t - start - long * (s / wide) - 8, 30, 0.35));
  const turned = (length * 57.3) / 10;
  return { ...curlOf({ half, lead, length, radius, pitch: 21, phase: start }), roll: k < 1 ? { x: from[0] + length, y: flight(k), radius: mix(13, 6, k), turn: turned } : undefined };
};

/** Paper dots on the floor: rest places, and the jump they make when a roll lands near them. */
export const dotAt = (t: number, x: number, hits: { x: number; at: number }[], seed: number) => {
  let high = 0;
  for (const hit of hits) {
    const near = Math.max(0, 1 - Math.abs(x - hit.x) / 120);
    const speed = near * mix(2.6, 6.2, seed);
    const age = t - hit.at;
    if (age > 0 && speed > 0) high = Math.max(high, speed * age - 0.5 * 0.3 * age * age); // air holds the light dots: g is halved
  }
  return high;
};
