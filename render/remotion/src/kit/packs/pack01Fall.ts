import { mix, pick, range } from "../vfxTools";
import { GRAVITY } from "./pack01Crown";

/**
 * A waterfall. Lengths in units of the object's board, time in frames.
 *  - Water that leaves an edge falls freely: after `a` frames it is v0 a + g a^2 / 2 lower. Everything you see in it (threads,
 *    gaps, the crooked rim) was made at the edge and travels down with it, so it gets longer and faster on its way.
 *  - The same amount of water passes every height in a second. Where it is faster, a free stream must be thinner: its width
 *    goes with 1 / sqrt(speed).
 *  - Where it hits, foam boils up: lumps of air and water that rise, swell and sink back, and drops that fly in arcs.
 */
export const LIP = -12;
export const SHELF = 189;
/** Speed at the edge: the river above, and the shallow water that has run along the shelf. */
export const LEAVES = { curtain: 0.9, side: 1.4 };
export const RUNS = 4.6; // speed of the water along the shelf
export const fallen = (a: number, v0: number) => v0 * a + (GRAVITY / 2) * a * a;
/** Frames the water needs to come `down` units below the edge. */
export const ageAt = (down: number, v0: number) => (Math.sqrt(v0 * v0 + 2 * GRAVITY * Math.max(0, down)) - v0) / GRAVITY;

const wobble = (time: number, seed: number) => Math.sin(time * 0.34 + seed) + 0.7 * Math.sin(time * 0.73 + seed * 2.3) + 0.4 * Math.sin(time * 1.31 + seed * 4.1);
/** One free fall of water: where it leaves, how wide, how high it falls, since when, and which way it was pushed. */
export type Fall = { x: number; y: number; wide: number; high: number; v0: number; from: number; push: number; isNarrowing: boolean; seed: number };
/** Middle and width of a fall at the height that water reaches after `a` frames. */
const shapeAt = (fall: Fall, a: number) => ({ x: fall.x + fall.push * a, wide: fall.wide * (fall.isNarrowing ? (fall.v0 / (fall.v0 + GRAVITY * a)) ** 0.32 : 1) });
/** The outline of a fall: crooked rims that travel down, and ragged fingers in front while the first water still falls. */
export const outlineOfFall = (fall: Fall, t: number) => {
  const lasts = ageAt(fall.high, fall.v0);
  const age = t - fall.from;
  if (age <= 0) return null;
  const rows = 15;
  const rim = (way: number) => range(rows + 1).map((i) => {
    const a = Math.min(lasts, age) * (i / rows);
    const { x, wide } = shapeAt(fall, a);
    return [x + way * (wide / 2 + wobble(t - a, fall.seed + way) * Math.min(1.5, fall.wide / 24) * (0.3 + a / 26)), fall.y + fallen(a, fall.v0)] as const;
  });
  const left = rim(-1);
  const right = rim(1);
  const count = Math.max(4, Math.round(fall.wide / 7));
  const front = range(count + 1).map((i) => {
    const late = i % count === 0 ? 1 : 1 + Math.min(8, fall.wide / 8) * pick(i + fall.seed * 50, "fall-late");
    const a = Math.max(0, Math.min(lasts, age - late));
    const { x, wide } = shapeAt(fall, a);
    return [x - wide / 2 + (wide * i) / count, fall.y + fallen(a, fall.v0)] as const;
  });
  return { left, right, front, isDown: age - 10 >= lasts };
};
/** Threads of water on their way down, as long as the way they go while the shutter is open: [x, y, length, width] per tone. */
export const threadsOf = (fall: Fall, t: number, tones: number, share = 1) => {
  const lasts = ageAt(fall.high, fall.v0);
  const lanes = Math.max(3, Math.round((fall.wide / 5.2) * share));
  const out: (readonly [number, number, number, number])[][] = range(tones).map(() => []);
  for (let lane = 0; lane < lanes; lane++) {
    const every = mix(7, 13, pick(lane + fall.seed * 90, "thread-every"));
    const start = pick(lane + fall.seed * 90, "thread-start") * every;
    for (let n = Math.max(0, Math.floor((t - lasts - fall.from - start) / every)); fall.from + start + n * every < t; n++) {
      const seed = lane * 977 + n + fall.seed * 7;
      const a = t - fall.from - start - n * every;
      if (a > lasts + 4) continue;
      const { x, wide } = shapeAt(fall, a);
      const speed = fall.v0 + GRAVITY * a;
      const long = 5 + speed * mix(2.2, 4.6, pick(seed, "thread-long"));
      const y = fallen(a, fall.v0);
      const across = (lane + 0.15 + 0.7 * pick(seed, "thread-x")) / lanes;
      out[Math.floor(pick(seed, "thread-tone") * tones)].push([x + (across - 0.5) * wide * 0.96, fall.y + Math.min(fall.high, y), Math.min(long, y + 3), mix(1.1, 2.9, pick(seed, "thread-wide")) * (1 + a / 60)]);
    }
  }
  return out;
};

export type Lump = { x: number; y: number; r: number };
/** Lumps of foam along a line where water hits: each rises, swells and sinks back in its own time. */
export const foamOf = (from: number, to: number, y: number, size: number, count: number, t: number, seed: number): Lump[] => range(count).map((i) => {
  const lasts = mix(17, 30, pick(i + seed * 30, "foam-lasts"));
  const u = (t / lasts + pick(i + seed * 30, "foam-start")) % 1;
  const swell = Math.sin(Math.PI * u);
  const place = (i + 0.5 + (pick(i * 31 + seed, "foam-x") - 0.5) * 0.8 + 0.3 * Math.sin(t / 23 + i * 2.1)) / count; // it always comes up at its own place
  return { x: mix(from, to, place), y: y - size * (0.15 + 0.75 * swell * mix(0.5, 1.1, pick(i * 31 + seed, "foam-high"))), r: size * (0.5 + 0.45 * swell) * mix(0.75, 1.15, pick(i * 31 + seed, "foam-r")) };
});
/** Drops thrown up along the same line; they fly in arcs for ever. */
export const sprayOf = (from: number, to: number, y: number, power: number, count: number, since: number, seed: number) => range(count).flatMap((i) => {
  const vUp = power * mix(0.5, 1, pick(i + seed * 30, "spray-up"));
  const lasts = (2 * vUp) / GRAVITY;
  const rest = 4 + 10 * pick(i + seed * 30, "spray-rest");
  const time = since - pick(i + seed * 30, "spray-start") * (lasts + rest);
  if (time < 0) return [];
  const n = Math.floor(time / (lasts + rest));
  const a = time % (lasts + rest);
  if (a > lasts) return [];
  const at = pick(i * 37 + n, "spray-x");
  return [{ x: mix(from, to, at) + ((at - 0.5) * 2.4 + (pick(i * 37 + n, "spray-side") - 0.5) * 1.6) * a, y: y - vUp * a + (GRAVITY / 2) * a * a, r: mix(1.3, 3, pick(i * 37 + n, "spray-r")), age: a, speed: vUp - GRAVITY * a }];
});

/** A salmon leaps: `up` frames of flight from one side to the other; it always points the way it flies. */
export const LEAP = { first: 122, every: 92, high: 74, far: 118 };
export const leapAt = (t: number) => {
  const n = Math.floor((t - LEAP.first) / LEAP.every);
  if (n < 0) return null;
  const vUp = Math.sqrt(2 * GRAVITY * LEAP.high);
  const lasts = (2 * vUp) / GRAVITY;
  const a = t - LEAP.first - n * LEAP.every;
  const way = n % 2 ? -1 : 1;
  const vSide = (way * LEAP.far) / lasts;
  return { n, a, lasts, way, start: LEAP.first + n * LEAP.every, x: 100 - (way * LEAP.far) / 2 + vSide * a, up: vUp * a - (GRAVITY / 2) * a * a, turn: (Math.atan2(-(vUp - GRAVITY * a), Math.abs(vSide)) * 180) / Math.PI };
};
