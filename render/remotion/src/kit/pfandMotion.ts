import { minJerk } from "./objectStyle";
import { type State, simulate, stateAt } from "./physics";

/**
 * A customer empties a crate into a bottle return machine. First one bottle, with its own slip, so that the whole
 * story is told within two seconds; then three more bottles and the crate itself, and a second slip.
 * Bottles follow each other every 42 frames: 43 a minute, inside the 40-45 a minute of real single-feed machines.
 * Deposits: single-use 0.25; refillable beer bottle 0.08; refillable water bottle 0.15; empty crate 1.50.
 * All money is counted in cents. Lengths are artboard units: a 260 mm bottle is 34 units long.
 */
export const LOOP = 356;
const PACE = 42;
export type BottleKind = "single" | "beer" | "water";
export type Bottle = { kind: BottleKind; cents: number; start: number };
export const BOTTLES: Bottle[] = [
  { kind: "single", cents: 25, start: 5 },
  { kind: "beer", cents: 8, start: 98 },
  { kind: "water", cents: 15, start: 98 + PACE },
  { kind: "single", cents: 25, start: 98 + PACE * 2 },
];
export const LENGTH: Record<BottleKind, number> = { single: 28.4, beer: 34, water: 33 };
export const CRATE = { cents: 150, start: 228 };

const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const move = (t: number, from: number, to: number) => minJerk(part(t, from, to));

/* ------------------------------------------------ one bottle, `b` = frames since it left the crate */
export const FLY = 15; // it hangs in line with the opening
export const STOP = 25; // it lies on the belt under the cameras
export const READ = 38; // the code faces a camera
const LEAVE = 42;
/** 0→1 from the crate to the opening; 0→1 from there to the cameras. */
export const flight = (b: number) => move(b, 0, FLY);
export const insert = (b: number) => move(b, FLY - 1, STOP);
/** Degrees the bottle still has to turn until its code faces the camera; the rollers turn it, softly on and off. */
export const turn = (b: number) => -255 * (1 - move(b, STOP - 1, READ));
/** 0→1 while the rollers hold it up off the belt. */
export const lifted = (b: number) => move(b, STOP - 2, STOP + 2) - move(b, READ, LEAVE);

/**
 * From the belt into the bin, simulated: the belt carries the bottle over its end, it tips as soon as its middle has no
 * support, falls turning, hits the bin with its foot and topples over, because a tilted bottle cannot stand.
 * u to the right, v down, tilt in radians (foot down), measured on the cut side of the machine.
 */
export const LIE = { u: 28, v: 53 };
const EDGE = 42; // end of the belt
const FLOOR = 97; // where the middle of a lying bottle comes to rest
const WALL = 70.5; // the far side of the bin stops the foot
const HALF = 16;
const G = (9.81 * 34) / 0.26 / 900; // units per frame²
const BELT = 3.4; // units per frame
const drop = simulate(70, [LIE.u, LIE.v, 0, 0, 0, 0, 0], (s: State, _time, dt) => {
  // s: u, v, tilt, speeds of the three, 0 = on the belt / 1 = in the air / 2 = foot on the floor / 3 = at rest
  if (s[6] === 0) {
    s[3] += (BELT - s[3]) * 0.3 * dt;
    const over = s[0] - EDGE;
    if (over > 0) { s[5] += ((G * over * Math.cos(s[2])) / ((HALF * HALF) / 3 + over * over)) * dt; s[2] += s[5] * dt; s[1] = LIE.v + over * Math.sin(s[2]); }
    s[0] += s[3] * dt;
    if (s[2] > 0.2) { s[6] = 1; s[4] = 0.4; }
  } else if (s[6] === 1) {
    s[4] += G * dt;
    s[0] = Math.min(WALL - HALF * Math.cos(s[2]), s[0] + s[3] * dt); s[1] += s[4] * dt; s[2] += s[5] * dt;
    if (s[1] + HALF * Math.sin(s[2]) >= FLOOR) { s[6] = 2; s[5] = Math.min(0, s[5] - 0.12); }
  } else if (s[6] === 2) {
    const foot = Math.min(WALL, s[0] + HALF * Math.cos(s[2]));
    s[5] -= ((1.5 * G) / (2 * HALF)) * Math.cos(s[2]) * dt;
    s[2] += s[5] * dt;
    if (s[2] <= 0) { s[2] = 0; if (Math.abs(s[5]) < 0.06) { s[6] = 3; s[5] = 0; } else s[5] *= -0.06; }
    s[0] = foot - HALF * Math.cos(s[2]); s[1] = FLOOR - HALF * Math.sin(s[2]);
  }
});
export const fall = (b: number) => ({ u: stateAt(drop, 0, b - LEAVE), v: stateAt(drop, 1, b - LEAVE), tilt: (stateAt(drop, 2, b - LEAVE) * 180) / Math.PI, isDown: stateAt(drop, 6, b - LEAVE) >= 3 });
/** How far the belt has run: it runs only while a bottle has to move along. */
export const beltRun = (c: number) => BOTTLES.reduce((sum, { start }) => sum + insert(c - start) * 20 + move(c - start, LEAVE - 1, LEAVE + 27) * 18 * BELT, 0);

/* ------------------------------------------------ the crate and the money */
export const crateLift = (c: number) => move(c, CRATE.start - 3, CRATE.start + 12);
export const crateIn = (c: number) => move(c, CRATE.start + 6, CRATE.start + 34);
const CRATE_READ = CRATE.start + 32;
export const PRINTS = [{ at: 47, to: 59, off: 82, cents: 25 }, { at: 272, to: 288, off: 314, cents: 198 }];
/** The next full crate is set down gently, `c` = frame of the loop: height above the floor. */
export const NEXT_CRATE = 330;
export const crateHeight = (c: number) => 16 * (1 - move(c, NEXT_CRATE, NEXT_CRATE + 24));

/** When the amount is on the screen; before and between it the picture that invites to put a bottle in. */
const SHOWN = [[BOTTLES[0].start + READ - 8, PRINTS[0].off + 10], [BOTTLES[1].start + READ - 8, PRINTS[1].off + 12]];
export const working = (c: number) => SHOWN.reduce((v, [on, off]) => v + move(c, on, on + 12) * (1 - move(c, off - 12, off)), 0);
/** Everything the screen shows at frame `c`: amount in cents (it runs up quickly after each read) and pieces. */
export const total = (c: number) => {
  const isSecond = c >= SHOWN[1][0] - 1;
  const reads = [...BOTTLES.map((b) => ({ cents: b.cents, at: b.start + READ })), { cents: CRATE.cents, at: CRATE_READ }].filter((_, i) => (i > 0) === isSecond);
  return { cents: Math.round(reads.reduce((sum, r) => sum + r.cents * move(c, r.at, r.at + 12), 0)), pieces: reads.filter((r) => c >= r.at).length };
};
/** The latest thing that was accepted, for the tag above the machine. */
export const accepted = (c: number) => {
  const all = [...BOTTLES.map((b) => ({ cents: b.cents, at: b.start + READ })), { cents: CRATE.cents, at: CRATE_READ }].filter((r) => c >= r.at);
  const last = all[all.length - 1];
  return last && c < last.at + 40 ? { cents: last.cents, age: c - last.at } : null;
};
export const euro = (cents: number) => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")} €`;

/** The slip: length that is out (0→1), then torn off it sinks like a leaf: side to side while it falls. */
export const slip = (c: number) => {
  const p = PRINTS.find((x) => c >= x.at && c < x.off + 40);
  if (!p) return null;
  const f = Math.max(0, c - p.off);
  return { cents: p.cents, out: move(c, p.at, p.to + 12), x: Math.sin(f / 9) * 8 * move(f, 0, 16), y: f < 18 ? 0.045 * f * f : 14.58 + 1.62 * (f - 18), tilt: Math.sin(f / 9 + 0.9) * 11 * move(f, 0, 16), fade: 1 - move(f, 18, 40) };
};
