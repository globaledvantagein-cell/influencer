import { mix, pick, ramp, range } from "../vfxTools";
import type { Vec } from "./pack11Disc";

/**
 * A cork pops. Pixels and frames (30 a second); the moment of the pop is shown about 40 times slower than it is.
 * - The wire has a loop that is always undone with six half turns.
 * - 5 to 6 bar press on the cork: it creeps while friction holds it, faster and faster, then it is thrown out.
 * - The gas behind it is faster than sound: for an instant it stands in the plume as a row of bright diamonds. It cools to
 *   about -80 °C and turns to fog (Liger-Belair, Cordier, Georges: Science Advances 2019).
 * - A cork is light (about 9 g) for its size: the air brakes it, so it falls almost straight down in the end.
 * - The metal cap runs down on its rim like Euler's disc: it lies flatter and flatter and turns faster and faster, until it stops at once.
 */
export const BEAT = { twist: 12, off: 38, creep: 42, pop: 64, wall: 76, foam: 66, drain: 128 };
const G = 2.9; // px per frame², gravity on this page
const DRAG = 0.072; // per frame: falls at 40 px per frame at most
const SIDE_DRAG = 0.11; // it tumbles broadside to its way, so it loses its speed to the side sooner
export type Spot = { x: number; y: number };
export type Course = { mouth: Spot; lean: number; wall: Spot; top: number; bell: Spot; floor: number; rest: number; hop: number }; // hop = how high it jumps on the table, 1 = as written below

/** Height after `t` frames, thrown up with `v` against the air (positive = up). */
const heightAt = (v: number, t: number) => ((v + G / DRAG) / DRAG) * (1 - Math.exp(-DRAG * t)) - (G / DRAG) * t;
const HOPS = [{ share: 0.42, high: 118 }, { share: 0.7, high: 46 }, { share: 0.86, high: 14 }];
export type Flight = { ding: number; land: number; still: number; at: (t: number) => Spot & { angle: number; speed: number } };
const flights = new Map<string, Flight>();
/** The way of the cork: up the side, off the edge of the page, over the object, onto the bell, along the table. */
export const flightOf = (c: Course): Flight => {
  const key = [c.mouth.x, c.mouth.y, c.wall.x, c.wall.y, c.top, c.bell.x, c.bell.y, c.floor, c.rest].map(Math.round).join();
  const known = flights.get(key);
  if (known) return known;
  // the speed that just reaches the top, and the time until the bell
  let [low, high] = [0, 200];
  for (let i = 0; i < 40; i++) { const v = (low + high) / 2; const t = Math.log(1 + (v * DRAG) / G) / DRAG; if (heightAt(v, t) < c.wall.y - c.top) low = v; else high = v; }
  let fall = Math.log(1 + (low * DRAG) / G) / DRAG;
  while (heightAt(low, fall) > c.wall.y - c.bell.y) fall += 0.05;
  const ding = BEAT.wall + fall;
  const wide = (c.bell.x - c.wall.x) / (1 - Math.exp(-SIDE_DRAG * fall));
  // off the bell: hops that get lower, then it rolls
  const legs: { from: number; to: number; x0: number; x1: number; y0: number; y1: number; up: number }[] = [];
  let [time, x, y] = [ding, c.bell.x, c.bell.y];
  for (const hop of HOPS) {
    const up = Math.sqrt(2 * G * 0.5 * hop.high * c.hop);
    const g = G * 0.5; // it is slower down here, so that the eye can follow
    const long = (up + Math.sqrt(up * up + 2 * g * (c.floor - y))) / g;
    const next = mix(c.bell.x, c.rest, hop.share);
    legs.push({ from: time, to: time + long, x0: x, x1: next, y0: y, y1: c.floor, up });
    [time, x, y] = [time + long, next, c.floor];
  }
  const land = legs[0].to;
  const still = time + 26;
  const whole = 360 * 5 + 90;
  const placeAt = (t: number): Spot => {
    if (t <= BEAT.pop) { const out = creepAt(t); return { x: c.mouth.x - Math.sin(c.lean) * out, y: c.mouth.y - Math.cos(c.lean) * out }; }
    if (t < BEAT.wall) { const s = (1 - Math.exp(-0.05 * (t - BEAT.pop))) / (1 - Math.exp(-0.05 * (BEAT.wall - BEAT.pop))); const from = creepAt(BEAT.pop); return { x: mix(c.mouth.x - Math.sin(c.lean) * from, c.wall.x, s), y: mix(c.mouth.y - Math.cos(c.lean) * from, c.wall.y, s) }; }
    if (t < ding) return { x: c.wall.x + wide * (1 - Math.exp(-SIDE_DRAG * (t - BEAT.wall))), y: c.wall.y - heightAt(low, t - BEAT.wall) };
    const leg = legs.find((l) => t < l.to);
    if (leg) { const s = t - leg.from; return { x: mix(leg.x0, leg.x1, s / (leg.to - leg.from)), y: leg.y0 - leg.up * s + (G * 0.5 * s * s) / 2 }; }
    const s = 1 - ramp(t, time, still); // rolling friction: the speed falls evenly
    return { x: mix(c.rest, x, s * s), y: c.floor };
  };
  const at = (t: number) => {
    const spot = placeAt(t);
    const before = placeAt(t - 0.5);
    const s = ramp(t, BEAT.pop, still);
    return { ...spot, angle: (c.lean * -180) / Math.PI + (whole + (c.lean * 180) / Math.PI) * (1 - (1 - s) ** 2.2), speed: Math.hypot(spot.x - before.x, spot.y - before.y) * 2 };
  };
  const flight = { ding, land, still, at };
  flights.set(key, flight);
  return flight;
};

/** How far the cork has come out, in pixels: it sticks and slips, each slip longer than the last. */
export const creepAt = (t: number) => {
  const s = ramp(t, BEAT.creep, BEAT.pop);
  const step = Math.floor(s * 5);
  const slip = Math.min(1, (s * 5 - step) * 2.4);
  return 36 * ((step + slip) / 6) ** 2.1;
};
/** Half turns of the wire loop. */
export const twistAt = (t: number) => 6 * ramp(t, BEAT.twist, BEAT.off - 2) ** 1.15;

/** The cap: off with the wire, one jump, then it runs down on its rim. */
export const CAP = { land: BEAT.off + 17, still: BEAT.off + 92 };
export const capAt = (t: number, from: Spot, to: Spot): Spot & { normal: Vec; ring: number } => {
  if (t < CAP.land) {
    const s = ramp(t, BEAT.off, CAP.land);
    const high = 90;
    // a parabola through both places, `high` above the first
    const rise = Math.sqrt(high) / (Math.sqrt(high) + Math.sqrt(high + to.y - from.y));
    const y = from.y - high + high * ((s - rise) / rise) ** 2;
    const a = s * 7.5;
    return { x: mix(from.x, to.x, s), y, normal: [Math.sin(a) * 0.9, Math.cos(a), Math.sin(a) * 0.43].map((v, _i, all) => v / Math.hypot(...all)) as unknown as Vec, ring: 0 };
  }
  const left = 1 - ramp(t, CAP.land, CAP.still);
  const tilt = 0.95 * Math.cbrt(left); // the law of the disc: tilt goes with the third root of the time left ...
  const turned = 34 * (1 - Math.cbrt(left * left * left * left * left) ** 0.5); // ... and it turns with 1 / sqrt(tilt)
  return { x: to.x + Math.cos(turned) * 7 * left, y: to.y + Math.sin(turned) * 3 * left, normal: [Math.sin(tilt) * Math.cos(turned), Math.cos(tilt), Math.sin(tilt) * Math.sin(turned)], ring: left };
};

/** Fog of the plume: balls that are thrown up out of the mouth, slow down in the air and grow. Units: diameters of the mouth. */
export type Puff = { x: number; y: number; r: number; thick: number };
const FOG = range(26).map((i) => ({ late: (i % 9) * 0.9, long: mix(3.2, 15, pick(i, "kfl")), side: (pick(i, "kfs") - 0.5) * 2, r: mix(0.35, 0.75, pick(i, "kfr")), life: mix(26, 50, pick(i, "kfe")) }));
export const fogAt = (t: number): Puff[] => FOG.map((f) => {
  const age = t - BEAT.pop - f.late;
  if (age <= 0 || age >= f.life) return null;
  const far = 1 - Math.exp(-age / 6);
  return { x: f.side * (0.2 + 0.45 * far), y: f.long * far + age * 0.02, r: f.r * (0.5 + 1.1 * Math.sqrt(age / f.life)), thick: 1 - (age / f.life) ** 1.6 };
}).filter((p) => p !== null);

/** Foam: lumps that well up out of the mouth, run down the glass on three tracks and drain away. Units: mm along the bottle, 0 = mouth. */
export type Lump = { x: number; y: number; r: number };
const TRACKS = [{ side: -1, speed: 3.1, long: 215 }, { side: 0.12, speed: 2.4, long: 160 }, { side: 1, speed: 3.6, long: 230 }];
const FLOW_LUMPS = 30;
/** Frame in which the cork meets the bell, as the object part must know it without the words. */
export const DING = { short: 137, long: 117 };
export const foamAt = (t: number, halfOf: (y: number) => number): Lump[] => {
  const age = t - BEAT.foam;
  if (age <= 0) return [];
  const press = Math.exp(-((age - 16) ** 2) / 420) + 0.42 * ramp(age, 20, 44) * (1 - ramp(t, BEAT.drain, BEAT.drain + 40)); // gush, then a steady flow
  const crown = ramp(age, 0, 5);
  const lumps: Lump[] = range(11).map((i) => {
    const a = (i / 11) * Math.PI * 2 + age * 0.09;
    return { x: Math.cos(a) * (6 + 9 * press) * crown, y: -4 - 26 * press * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.9 + age * 0.13))), r: crown * (5 + 9 * press * (0.7 + 0.3 * Math.sin(i * 2.4 + age * 0.21))) };
  });
  TRACKS.forEach((track, k) => {
    const front = track.long * (1 - Math.exp((-age * track.speed) / track.long));
    const drained = track.long * ramp(t, BEAT.drain + 8, BEAT.drain + 62) ** 1.4;
    range(FLOW_LUMPS).forEach((i) => {
      const y = ((i / FLOW_LUMPS) * track.long + age * track.speed * 0.5) % track.long;
      if (y > front || y < drained) return;
      const thin = Math.min(1, (front - y) / 14 + 0.45) * Math.min(1, (y - drained) / 20 + 0.3);
      lumps.push({ x: track.side * halfOf(y) + Math.sin(i * 2.1 + k) * 3.6 + (track.side || 1) * 1.5, y, r: thin * (4.6 + 4.6 * pick(i + k * 40, "kfo") ** 1.5 + (y > front - 12 ? 3 : 0)) });
    });
  });
  return lumps;
};

/** Bubbles rise in trains from fixed spots on the glass: each grows on its way, so it gets faster and the gaps wider. */
const TRAINS = range(9).map((i) => ({ x: mix(-0.72, 0.72, (i + 0.5) / 9 + (pick(i, "ktx") - 0.5) * 0.06), deep: mix(150, 250, pick(i, "kty")), every: mix(9, 17, pick(i, "kte")), shift: pick(i, "kts") }));
export const trainsAt = (t: number, halfOf: (y: number) => number, level: number): Lump[] => t < BEAT.pop ? [] : TRAINS.flatMap((train) => range(7).map((i) => {
  const age = (i + ((t / train.every + train.shift) % 1)) * train.every;
  const y = train.deep - 0.9 * age - 0.011 * age * age;
  return { x: train.x * Math.min(halfOf(y), 40) + Math.sin(age * 0.2 + train.shift * 9) * 0.8, y, r: 0.9 + age * 0.018 };
}).filter((b) => b.y > level + 2));

/** Drops thrown up with the gas; they fall back. `reach` = highest one in pixels. */
const DROPS = range(34).map((i) => ({ late: pick(i, "kdl") * 9, up: mix(0.2, 1, pick(i, "kdu") ** 1.3), side: (pick(i, "kds") - 0.5) * 2, r: mix(3, 8, pick(i, "kdr") ** 2) }));
export const dropsAt = (t: number, reach: number) => DROPS.map((d) => {
  const age = t - BEAT.pop - d.late;
  const v = Math.sqrt(2 * 1.5 * reach * d.up);
  const y = v * age - 0.75 * age * age;
  return age > 0 && y > -60 ? { x: d.side * (8 + age * 1.1), y, r: d.r, vx: d.side * 1.1, vy: -(v - 1.5 * age) } : null;
}).filter((d) => d !== null);
