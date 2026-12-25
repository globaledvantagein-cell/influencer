import { mix, pick, ramp, range } from "../vfxTools";
import type { Vec } from "./pack11Disc";
import { nudge, rollOn, soft } from "./softMotion";

/**
 * A cork pops. Pixels and frames (30 a second); the moment of the pop is shown about 40 times slower than it is.
 * - The wire has a loop that is always undone with six half turns.
 * - 5 to 6 bar press on the cork: it creeps out, faster and faster, then it is free.
 * - The gas behind it is faster than sound: for an instant it stands in the plume as a row of bright diamonds. It cools to
 *   about -80 °C and turns to fog (Liger-Belair, Cordier, Georges: Science Advances 2019).
 * - A cork is light (about 9 g) for its size: the air brakes it, so it falls almost straight down in the end.
 * - The metal cap lands on its rim, rolls round on it once more and lies down.
 */
export const BEAT = { twist: 18, off: 48, creep: 50, pop: 82, wall: 100, foam: 86, drain: 170 };
const G = 0.85; // px per tick², gravity on this page, in slow motion
const DRAG = 0.012; // per tick
const SIDE_DRAG = 0.018; // it tumbles broadside to its way, so it loses its speed to the side sooner
const HOP_G = 0.72; // down on the table
export type Spot = { x: number; y: number };
export type Course = { mouth: Spot; lean: number; wall: Spot; top: number; bell: Spot; floor: number; rest: number; hop: number }; // hop = how high it jumps on the table, 1 = as written below

/** Height after `t` frames, thrown up with `v` against the air (positive = up). */
const heightAt = (v: number, t: number) => ((v + G / DRAG) / DRAG) * (1 - Math.exp(-DRAG * t)) - (G / DRAG) * t;
const HOPS = [{ share: 0.62, high: 84 }, { share: 0.8, high: 20 }];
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
    const up = Math.sqrt(2 * HOP_G * hop.high * c.hop);
    const g = HOP_G;
    const long = (up + Math.sqrt(Math.max(0, up * up + 2 * g * (c.floor - y)))) / g;
    const next = mix(c.bell.x, c.rest, hop.share);
    legs.push({ from: time, to: time + long, x0: x, x1: next, y0: y, y1: c.floor, up });
    [time, x, y] = [time + long, next, c.floor];
  }
  const land = legs[0].to;
  const still = time + 34;
  const whole = 360 * 3 + 90;
  const placeAt = (t: number): Spot => {
    if (t <= BEAT.pop) { const out = creepAt(t); return { x: c.mouth.x - Math.sin(c.lean) * out, y: c.mouth.y - Math.cos(c.lean) * out }; }
    if (t < BEAT.wall) { const flown = (at: number) => 1 - Math.exp(-0.022 * rollOn(at, 4)); const s = flown(t - BEAT.pop) / flown(BEAT.wall - BEAT.pop); const from = creepAt(BEAT.pop); return { x: mix(c.mouth.x - Math.sin(c.lean) * from, c.wall.x, s), y: mix(c.mouth.y - Math.cos(c.lean) * from, c.wall.y, s) }; }
    if (t < ding) return { x: c.wall.x + wide * (1 - Math.exp(-SIDE_DRAG * (t - BEAT.wall))), y: c.wall.y - heightAt(low, t - BEAT.wall) };
    const leg = legs.find((l) => t < l.to);
    if (leg) { const s = t - leg.from; return { x: mix(leg.x0, leg.x1, s / (leg.to - leg.from)), y: leg.y0 - leg.up * s + (HOP_G * s * s) / 2 }; }
    const s = 1 - ramp(t, time, still); // rolling friction: the speed falls evenly
    return { x: mix(c.rest, x, s * s), y: c.floor };
  };
  const at = (t: number) => {
    const spot = placeAt(t);
    const before = placeAt(t - 0.5);
    const s = ramp(t, BEAT.pop, still);
    return { ...spot, angle: (c.lean * -180) / Math.PI + (whole + (c.lean * 180) / Math.PI) * (1 - (1 - s) ** 2.2) * soft(t, BEAT.pop, BEAT.pop + 16), speed: Math.hypot(spot.x - before.x, spot.y - before.y) * 2 };
  };
  const flight = { ding, land, still, at };
  flights.set(key, flight);
  return flight;
};

/** How far the cork has come out, in pixels: slowly at first, then faster and faster. */
export const creepAt = (t: number) => 25 * ramp(t, BEAT.creep, BEAT.pop) ** 2.6;
/** Half turns of the wire loop. */
export const twistAt = (t: number) => 6 * soft(t, BEAT.twist, BEAT.off);

/** The cap: off with the wire, one jump, then it rolls round on its rim and lies down. */
export const CAP = { land: BEAT.off + 36, still: BEAT.off + 116 };
const LANDS = { tilt: 0.949, towards: 0.446 }; // how it stands when it touches the cloth, radians
export const capAt = (t: number, from: Spot, to: Spot): Spot & { normal: Vec; ring: number } => {
  if (t < CAP.land) {
    const s = ramp(t, BEAT.off, CAP.land);
    const high = 24; // low, so that it passes under the words
    // a parabola through both places, `high` above the first
    const rise = Math.sqrt(high) / (Math.sqrt(high) + Math.sqrt(high + to.y - from.y));
    const y = from.y - high + high * ((s - rise) / rise) ** 2;
    const a = s * (Math.PI * 2 + LANDS.tilt);
    return { x: mix(from.x, to.x, s), y, normal: [Math.sin(a) * 0.9, Math.cos(a), Math.sin(a) * 0.43].map((v, _i, all) => v / Math.hypot(...all)) as unknown as Vec, ring: 0 };
  }
  const left = 1 - ramp(t, CAP.land, CAP.still);
  const tilt = LANDS.tilt * (1 - soft(t, CAP.land - 14, CAP.still)) / (1 - soft(CAP.land, CAP.land - 14, CAP.still));
  const turned = LANDS.towards + 9 * (1 - left ** 1.6);
  const aside = 4 * left * (1 - left); // it wanders a little while it rolls round
  return { x: to.x + Math.cos(turned) * 7 * aside, y: to.y + Math.sin(turned) * 3 * aside, normal: [Math.sin(tilt) * Math.cos(turned), Math.cos(tilt), Math.sin(tilt) * Math.sin(turned)], ring: Math.sin(Math.PI * left) };
};

/** Fog of the plume: balls that are thrown up out of the mouth, slow down in the air and grow. Units: diameters of the mouth. */
export type Puff = { x: number; y: number; r: number; thick: number };
const FOG = range(26).map((i) => ({ late: (i % 9) * 2.2, long: mix(3.2, 15, pick(i, "kfl")), side: (pick(i, "kfs") - 0.5) * 2, r: mix(0.35, 0.75, pick(i, "kfr")), life: mix(62, 112, pick(i, "kfe")) }));
export const fogAt = (t: number): Puff[] => FOG.map((f) => {
  const age = t - BEAT.pop - f.late;
  if (age <= 0 || age >= f.life) return null;
  const far = 1 - Math.exp(-rollOn(age, 5) / 15);
  return { x: f.side * (0.2 + 0.45 * far), y: f.long * far + age * 0.012, r: f.r * (0.5 + 1.1 * Math.sqrt(age / f.life)), thick: soft(age, 0, 14) * (1 - soft(age / f.life, 0.25, 1)) };
}).filter((p) => p !== null);

/** Foam: lumps that well up out of the mouth, run down the glass on three tracks and drain away. Units: mm along the bottle, 0 = mouth. */
export type Lump = { x: number; y: number; r: number };
const TRACKS = [{ side: -1, speed: 2, long: 215 }, { side: 0.12, speed: 1.55, long: 160 }, { side: 1, speed: 2.3, long: 230 }];
const FLOW_LUMPS = 30;
/** Frame in which the cork meets the bell, as the object part must know it without the words. */
export const DING = { short: 197, long: 172 };
export const foamAt = (t: number, halfOf: (y: number) => number): Lump[] => {
  const age = t - BEAT.foam;
  if (age <= 0) return [];
  const press = nudge(age, 34) + 0.42 * soft(age, 34, 84) * (1 - soft(t, BEAT.drain, BEAT.drain + 70)); // it wells up, then a steady flow
  const crown = soft(age, 0, 20);
  const lumps: Lump[] = range(11).map((i) => {
    const a = (i / 11) * Math.PI * 2 + age * 0.045;
    return { x: Math.cos(a) * (6 + 9 * press) * crown, y: -4 - 26 * press * (0.5 + 0.5 * Math.sin(i * 1.9 + age * 0.075) ** 2), r: crown * (5 + 9 * press * (0.7 + 0.3 * Math.sin(i * 2.4 + age * 0.1))) };
  });
  TRACKS.forEach((track, k) => {
    const front = track.long * (1 - Math.exp((-rollOn(age, 12) * track.speed) / track.long));
    const drained = track.long * soft(t, BEAT.drain, BEAT.drain + 110);
    range(FLOW_LUMPS).forEach((i) => {
      const y = ((i / FLOW_LUMPS) * track.long + age * track.speed * 0.5) % track.long;
      // it grows out of the crown, swells at the head of the flow, and thins out where the glass is dry again
      const thick = soft(front - y, 0, 18) * soft(y - drained, -6, 20) * soft(track.long - y, 0, 18);
      lumps.push({ x: track.side * halfOf(y) + Math.sin(i * 2.1 + k) * 3.6 + (track.side || 1) * 1.5, y, r: thick * (4.6 + 4.6 * pick(i + k * 40, "kfo") ** 1.5 + 3.4 * Math.exp(-(((front - y - 15) / 11) ** 2))) });
    });
  });
  return lumps;
};

/** Bubbles rise in trains from fixed spots on the glass: each grows on its way, so it gets faster and the gaps wider. */
const TRAINS = range(9).map((i) => ({ x: mix(-0.72, 0.72, (i + 0.5) / 9 + (pick(i, "ktx") - 0.5) * 0.06), deep: mix(150, 250, pick(i, "kty")), every: mix(15, 27, pick(i, "kte")), shift: pick(i, "kts") }));
export const trainsAt = (t: number, halfOf: (y: number) => number, level: number): Lump[] => t < BEAT.pop ? [] : TRAINS.flatMap((train) => range(7).map((i) => {
  const age = (i + ((t / train.every + train.shift) % 1)) * train.every;
  const y = train.deep - 0.55 * age - 0.0042 * age * age;
  const seen = soft(t, BEAT.pop, BEAT.pop + 24) * soft(age, 0, 8) * soft(y - level, 1, 9) * (1 - soft(age / train.every, 6, 7));
  return { x: train.x * Math.min(halfOf(y), 40) + Math.sin(age * 0.12 + train.shift * 9) * 0.8, y, r: (0.9 + age * 0.011) * seen };
}));

/** Drops thrown up with the gas; they fall back. `reach` = highest one in pixels. */
const DROPS = range(34).map((i) => ({ late: pick(i, "kdl") * 24, up: mix(0.2, 1, pick(i, "kdu") ** 1.3), side: (pick(i, "kds") - 0.5) * 2, r: mix(3, 8, pick(i, "kdr") ** 2) }));
export const dropsAt = (t: number, reach: number) => DROPS.map((d) => {
  const age = t - BEAT.pop - d.late;
  const g = 0.5;
  const v = Math.sqrt(2 * g * reach * d.up);
  const y = v * age - (g / 2) * age * age;
  return age > 0 && y > -60 ? { x: d.side * (8 + age * 0.63), y, r: d.r * soft(age, 0, 7) * soft(y, -60, -6), vx: d.side * 0.63, vy: -(v - g * age) } : null;
}).filter((d) => d !== null);
