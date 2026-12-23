/**
 * A small whirlwind with autumn leaves. 300 px = 1 metre on a 1080 px wide picture, 30 frames = 1 second, so gravity is
 * 3.27 px per frame squared. x right from the middle, d = depth towards us, z = up from the ground.
 *  - Wind: a swirl that is fastest at the edge of its core (PEAK, 4 m/s) and falls with 1/r outside, like measured dust
 *    devils (Sinclair 1964: Rankine vortex); air streams in along the ground, up inside the core with half the speed of
 *    the swirl, and out again at the top.
 *  - A leaf weighs about 50 g per square metre, so it sinks with 0.9 m/s and takes up the wind within 2.75 frames
 *    (speed of sinking / gravity). Being thrown outwards, lifted, dropped and drawn in again all follows from that.
 *  - It lies on the ground until the wind there is strong enough to lift it.
 *  - The words of the scene stand in its way like a board: leaves cannot fly there. The wind pushes them along under it
 *    and they climb on its left and right.
 * The whirl comes in from the left, wanders past under the words, stands still on the right and dies; then the leaves
 * flutter down and lie.
 */
export const FRAMES = 300;
export const LEAF_COUNT = 72;
const G = 3.27;
const SINK = 9;
const LAG = SINK / G;
const PEAK = 34;
const LIFT = 11; // wind on the ground that lifts a leaf, px per frame
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** Half the width of the picture, how high the whirl reaches, and the words: half their width, lower and upper edge above the ground. */
export type Room = { half: number; tall: number; words: { half: number; low: number; high: number } };
const LEAF = 40; // half a leaf and a little air: so far it stays away from the words
/** Where it stands on the ground, and how strong it is. */
export const whirlAt = (t: number, { half, words }: Room) => {
  const k = Math.min(1, Math.max(0, t / 138));
  const way = 1 - (1 - k) ** 1.7;
  // it slows down where it can rise beside the words
  const end = Math.min(half - 60, Math.max(half * 0.5, words.half + 40));
  return { x: -half - 210 + way * (half + end + 210) + 46 * Math.sin(t / 15) * (1 - 0.6 * way), d: 30 * Math.sin(t / 23 + 1), power: smooth((t + 6) / 22) * (1 - smooth((t - 132) / 40)) };
};
export const coreAt = (z: number, tall: number) => 78 + 92 * (z / tall) ** 1.2;
/** The upper part lags behind the foot and sways: the axis is bent. */
export const axisAt = (t: number, z: number, room: Room) => {
  const high = z / room.tall;
  const foot = whirlAt(t - high * 11, room);
  return { x: foot.x + 34 * high * Math.sin(t / 11 - high * 3), d: foot.d };
};
/** Wind at a place, in px per frame: right, towards us, up. */
const windAt = (x: number, d: number, z: number, t: number, room: Room, power: number, out: number[]) => {
  const axis = axisAt(t, z, room);
  const [rx, rd] = [x - axis.x, d - axis.d];
  const r = Math.sqrt(rx * rx + rd * rd) + 1e-6;
  const core = coreAt(z, room.tall);
  const q = r / core;
  const swirl = (power * PEAK * 2 * q) / (1 + q * q);
  const low = Math.exp(-z / 80);
  const top = smooth((z / room.tall - 0.62) / 0.38);
  const inwards = power * PEAK * ((-0.3 * low - 0.42) * (1 - top) + 0.35 * top) * ((2 * q) / (1 + q * q));
  out[0] = (-rd * swirl + rx * inwards) / r;
  out[1] = (rx * swirl + rd * inwards) / r;
  out[2] = power * PEAK * 0.8 * Math.exp(-q * q * 0.22) * (1 - top * 0.95) * Math.min(1, 0.62 + z / 90);
};

/** Per frame and leaf: x, depth, height, angle in the picture, how much of its face one sees in the air (-1 to 1). */
const runs: Record<string, Float32Array[]> = {};
export const LEAF_FIELDS = 5;
export const leavesOf = (room: Room): Float32Array[] => {
  const { words } = room;
  const key = [room.half, room.tall, words.half, words.low, words.high].map(Math.round).join(" ");
  if (runs[key]) return runs[key];
  let seed = 23;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const leaves = Array.from({ length: LEAF_COUNT }, (_, i) => ({
    // most lie about on the ground, a dozen come with the wind
    x: i < 12 ? -room.half - 210 + (rnd() - 0.5) * 220 : (rnd() * 2 - 1) * room.half * 0.96,
    d: (rnd() * 2 - 1) * 105, z: i < 12 ? rnd() * Math.min(room.tall * 0.6, words.low) : 0,
    vx: 0, vd: 0, vz: 0,
    turn: rnd() * 6.28, flip: rnd() * 6.28, spin: (rnd() - 0.5) * 0.24, roll: 0.75 + rnd() * 0.5, sway: rnd() * 6.28, heavy: 0.8 + rnd() * 0.45,
  }));
  const w = [0, 0, 0];
  const at: Float32Array[] = [];
  const PARTS = 4;
  for (let t = 0; t < FRAMES; t++) {
    const f = new Float32Array(LEAF_COUNT * LEAF_FIELDS);
    leaves.forEach((l, i) => { f.set([l.x, l.d, l.z, l.turn, Math.cos(l.flip)], i * LEAF_FIELDS); });
    at.push(f);
    const { power } = whirlAt(t, room);
    for (const l of leaves) {
      const gust = [(rnd() - 0.5) * 9 * power, (rnd() - 0.5) * 9 * power, (rnd() - 0.5) * 5 * power];
      for (let s = 0; s < PARTS; s++) {
        windAt(l.x, l.d, l.z, t + s / PARTS, room, power, w);
        const blows = Math.hypot(w[0], w[1]);
        if (l.z <= 0) {
          if (blows < LIFT * l.heavy) { l.z = 0; l.vx *= 0.55; l.vd *= 0.55; l.vz = 0; l.x += l.vx / PARTS; continue; }
          l.vz = Math.max(l.vz, 3); // the wind gets under it
        }
        const lag = LAG * l.heavy;
        // in calm air it swings from side to side while it sinks
        const swing = (1 - Math.min(1, blows / 12)) * 7.5 * Math.cos((t + s / PARTS) * 0.19 + l.sway);
        l.vx += ((w[0] + gust[0] + swing - l.vx) / lag) / PARTS;
        l.vd += ((w[1] + gust[1] - l.vd) / lag) / PARTS;
        l.vz += ((w[2] + gust[2] - l.vz) / lag - G) / PARTS;
        l.x += l.vx / PARTS; l.d += l.vd / PARTS; l.z += l.vz / PARTS;
        if (l.z <= 0) l.z = 0;
        // the board: out again through its nearest side, and on along it
        const [side, low, high] = [words.half + LEAF - Math.abs(l.x), l.z - words.low + LEAF + 24, words.high + LEAF - l.z];
        if (side > 0 && low > 0 && high > 0) {
          const out = l.x < 0 ? -1 : 1;
          if (side <= low && side <= high) { l.x += out * side; l.vx = Math.max(0, l.vx * out) * out; }
          else if (low <= high) { l.z -= low; l.vz = Math.min(0, l.vz); l.vx += (out * 5) / PARTS; }
          else { l.z += high; l.vz = Math.max(0, l.vz); l.vx += (out * 5) / PARTS; }
        }
      }
      if (l.z > 0) {
        const speed = Math.hypot(l.vx, l.vd, l.vz);
        l.flip += (0.05 + speed * 0.009) * l.roll; l.turn += l.spin * (0.3 + speed / 22);
      }
    }
  }
  runs[key] = at;
  return at;
};
