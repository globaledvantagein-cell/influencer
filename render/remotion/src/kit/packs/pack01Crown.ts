import { mix, pick, range } from "../vfxTools";

/**
 * A splash crown. Lengths in units of the object's board, time in frames.
 *  - The wall is made of liquid that leaves the pool at the foot of the crown, one ring after the other (Yarin and Weiss,
 *    1995). The foot moves out as the root of the time, r^2 = r0^2 + c t. A ring that left at time s then flies freely:
 *    straight out, and up under gravity. The later it left, the slower: after FEEDS frames nothing is thrown up any more.
 *  - The first ring is the rim. It breaks into fingers at even distances (Rayleigh and Plateau: a round thread of liquid
 *    breaks up into beads), and each finger loses one or two drops, which fly on with the speed they had.
 *  - Gravity is the same for big and small: a crown of size k is k times as high and takes sqrt(k) times as long.
 *  - With 6.1 upwards and gravity 0.25 the rim is highest after 24 frames, 74 units above the pool, and lands after 49.
 */
export const GRAVITY = 0.25;
const [START, SPREAD, FEEDS, UP, OUT] = [60, 205, 34, 6.1, 2];
/** Depth of the pool against its width: the eye looks down on it at about 12 degrees. */
export const FLAT = 0.2;

export type Point = readonly [number, number];
/** One ring of the wall: distance from the middle and height, `age` frames after the hit, if it left at time `s`. */
const ringOf = (s: number, age: number, faster = 1): Point => {
  const force = 1 - s / FEEDS;
  const flown = age - s;
  return [Math.sqrt(START * START + SPREAD * s) + OUT * force * flown * faster, UP * force * flown * faster - (GRAVITY / 2) * flown * flown];
};

export type Finger = { angle: number; faster: number; wide: number; ball: number; leaves: number };
/** The fingers of one crown: where on the rim, how much faster than it, and when the drop at the tip comes off. */
export const fingersOf = (count: number, seed: number): Finger[] => range(count).map((i) => ({
  angle: ((i + 0.5 + (pick(i + seed * 40, "crown-turn") - 0.5) * 0.5) / count) * Math.PI * 2,
  faster: mix(1.09, 1.27, pick(i + seed * 40, "crown-fast")),
  wide: mix(3.2, 4.8, pick(i + seed * 40, "crown-wide")),
  ball: mix(3, 5.2, pick(i + seed * 40, "crown-ball")),
  leaves: mix(17, 35, pick(i + seed * 40, "crown-off")),
}));

/** The wall at one moment, from its foot in the pool up to the rim; null before it stands and after it fell back. */
export const wallAt = (age: number): Point[] | null => {
  if (age <= 0.5) return null;
  const last = Math.min(age, FEEDS);
  const rings = range(13).map((i) => ringOf((1 - i / 12) * last, age)).filter(([, up]) => up >= 0);
  const rim = rings[rings.length - 1];
  return rings.length < 2 || rim[1] < 1.5 ? null : rings;
};
/** The tip of a finger: ahead of the rim; once its drop is gone, surface tension pulls it half way back. */
export const tipAt = (finger: Finger, age: number): Point => {
  const pulled = age < finger.leaves ? 1 : 0.42 + 0.58 * Math.exp((finger.leaves - age) / 4);
  return ringOf(0, age, 1 + (finger.faster - 1) * pulled);
};

/** Something round that flies: `side` to the right of the hit, `near` to the eye, `up` from the pool. */
export type Drop = { born: number; side: number; near: number; up: number; vSide: number; vNear: number; vUp: number; size: number; seed: number; lands: number };
export const flightOf = (drop: Drop, t: number) => {
  const a = t - drop.born;
  return { side: drop.side + drop.vSide * a, near: drop.near + drop.vNear * a, up: drop.up + drop.vUp * a - (GRAVITY / 2) * a * a, speedUp: drop.vUp - GRAVITY * a };
};
/** Frames until something thrown up with `vUp` has come `down` units below its start. */
export const fallTime = (vUp: number, down: number) => (vUp + Math.sqrt(vUp * vUp + 2 * GRAVITY * down)) / GRAVITY;

/** The drops of a crown of size `k` that hits at `at`, `side` from the middle: each goes on with the speed of its finger. */
export const dropsOf = (fingers: Finger[], k: number, at: number, side: number, near: number, seed: number): Drop[] => fingers.map((finger, i) => {
  const [r, up] = ringOf(0, finger.leaves, finger.faster);
  const root = Math.sqrt(k);
  const [c, s] = [Math.cos(finger.angle), Math.sin(finger.angle)];
  const [vOut, vUp] = [OUT * finger.faster * root, (UP * finger.faster - GRAVITY * finger.leaves) * root];
  const born = at + finger.leaves * root;
  return { born, side: side + r * k * c, near: near + r * k * s, up: up * k, vSide: vOut * c, vNear: vOut * s, vUp, size: finger.ball * Math.max(0.55, k ** 0.6), seed: seed * 40 + i, lands: born + fallTime(vUp, up * k) };
});

/** A thin jet that shoots up where a crater closes (Worthington): height of its tip, of the column, and the free drop. */
export const jetAt = (age: number, high: number) => {
  const vUp = Math.sqrt(2 * GRAVITY * high);
  const lasts = (2 * vUp) / GRAVITY;
  if (age <= 0 || age >= lasts) return null;
  const tip = vUp * age - (GRAVITY / 2) * age * age;
  const parts = lasts * 0.46; // here the neck under the ball breaks: the column sinks, the ball flies on
  const column = age < parts ? tip : Math.max(0, tip * (1 - (age - parts) / (lasts * 0.36)));
  return { tip, column, isFree: age >= parts, lasts };
};
/** Rings on the pool: they run at RING_SPEED, get lower as they get longer and as time passes. */
export const RING_SPEED = 3.7;
export const ringsAt = (age: number, size: number) => (age <= 0 || age > 78 ? [] : range(3).map((i) => ({ r: RING_SPEED * (age - i * 3.4) * (1 - i * 0.05), strength: Math.min(1, size) * Math.exp(-age / 30) * (1 - i * 0.22) })).filter(({ r }) => r > 2));
