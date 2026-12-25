import { mix, pick, ramp, range } from "../vfxTools";
import { EASE } from "../motion";
import type { Bead } from "./pack07Field";
import { soft } from "./softMotion";

/**
 * Honey and comb. Lengths in units of the object's board, time in frames.
 *  - Honey is 10,000 times as thick as water. A puddle of it runs out fast and then slower and slower: the half width goes with
 *    the fifth root of the time (Huppert, 1982).
 *  - A strand first creeps out of a heavy lobe, then runs away under its own weight; it is held back by its own stretching, so
 *    it comes down with a third of the pull of free fall. The faster a part is, the thinner: r goes with 1 / sqrt(speed).
 *  - Where it lands it can not spread fast enough: it buckles and winds itself up to a pile of rings, turn after turn, that
 *    sinks into itself (Ribe, 2004: the rope coil).
 *  - Cells of a comb are hexagons, the shape that needs the least wax. Each full cell runs over into those below it.
 *  - The bee dances the figure of eight: a straight run in which it wags, back in a half circle, run again, back on the other
 *    side. The angle of the run to the upright tells the others where the work is.
 */
const PULL = 0.25 / 3;
export type Strand = { x: number; from: number; to: number; start: number };
export const landsAt = ({ from, to, start }: Strand) => start + 26 + Math.sqrt((2 * (to - from - 14)) / PULL);
const COIL = { turn: 26, wide: 8.5, high: 3.1, loops: 5 };
/** Angle at which the strand lays its ring at frame `t`. */
const windAt = (t: number) => (t / COIL.turn) * Math.PI * 2;
/** One strand as a string of beads: a lobe, a neck that gets thinner, and a round drop in front until it lands. */
export const strandAt = (strand: Strand, t: number): Bead[] => {
  const age = t - strand.start;
  if (age <= 0) return [];
  const creep = 14 * EASE.out(ramp(age, 0, 40));
  const runs = Math.max(0, age - 26);
  const long = Math.min(strand.to - strand.from, creep + (PULL / 2) * runs * runs);
  const isDown = t >= landsAt(strand);
  const lobe = mix(3, 8.6, EASE.out(ramp(age, 0, 34)));
  const wind = windAt(t - landsAt(strand));
  return range(15).map((i): Bead => {
    const k = i / 14;
    const down = long * k;
    const speed = Math.sqrt(2 * PULL * Math.max(0, down - 8));
    const thin = lobe / Math.sqrt(1 + speed * 2) + 0.4;
    // thick beads travel down the strand now and then; the foot follows the ring it lays
    const bead = 0.9 * Math.max(0, Math.sin(down / 26 - t / 15 + strand.x)) ** 6;
    const sway = isDown ? COIL.wide * 0.8 * Math.cos(wind) * k ** 5 * soft(t - landsAt(strand), 0, 24) : 0;
    const drop = 5.4 * ramp(long, 16, 46) * Math.max(0, 1 - (long * (1 - k)) / 9) * (1 - soft(t - landsAt(strand), 0, 16));
    return [strand.x + sway, strand.from + down, thin + bead + drop];
  });
};
/** The rings a strand has laid: x, y, half width and how far each has sunk (0 = fresh on top). */
export const coilAt = (strand: Strand, t: number) => {
  const age = t - landsAt(strand);
  if (age <= 0) return [];
  const turns = age / COIL.turn;
  const fresh = turns % 1;
  return range(Math.min(COIL.loops, Math.floor(turns) + 1)).map((i) => {
    const sunk = (i + fresh) / COIL.loops;
    return { x: strand.x + Math.sin(Math.floor(turns - i) * 2.4) * 1.3, y: strand.to - COIL.high * (Math.min(COIL.loops, turns) - i - fresh) * (1 - 0.35 * sunk), wide: COIL.wide * (1 + 0.95 * sunk ** 1.6), sunk, wound: i === 0 ? fresh : 1, seen: 1 - soft(sunk, 0.72, 1) };
  }).reverse();
};

/** The puddle under the object with its lobes over the edge of the shelf; the outer strands belong to the same body. */
export const puddleAt = (t: number, floor: number, half: number): Bead[][] => {
  // the weight of the object presses it out: a soft start, then slower and slower
  const reach = half * soft(t, -4, 74) ** 0.55;
  if (reach < 4) return [];
  const thick = mix(9, 5.4, soft(t, 0, 70)) * soft(reach, 2, 20);
  const layer = range(21).map((i): Bead => { const k = (i - 10) / 10; return [100 + k * reach, floor + 0.9 * Math.sin(i * 1.9 + t / 34), thick * (1 - 0.25 * k ** 4)]; });
  const lobes = range(9).flatMap((i): Bead[][] => {
    const k = (i - 4) / 4.7 + 0.07 * (pick(i, "lobe-x") - 0.5);
    const age = t - 18 - 26 * pick(i, "lobe-start") - Math.abs(k) * 14;
    const there = soft(age, 0, 22) * soft(reach - Math.abs(k) * half, -4, 18);
    if (there <= 0.02) return [];
    // runs down fast, then nearly stops: the honey that is left on top gets thinner
    const long = (mix(7, 19, pick(i, "lobe-long")) * (1 - Math.exp((-age * age) / (age + 14) / 34)) + 1.2 * Math.sin(t / 33 + i)) * there;
    const wide = mix(4.2, 6.4, pick(i, "lobe-wide")) * mix(0.5, 1, there);
    return [range(4).map((n): Bead => [100 + k * half, floor + 3 + (long * n) / 3, n === 3 ? wide : wide * 0.78])];
  });
  return [layer, ...lobes];
};

export type Cell = { x: number; y: number; r: number; built: number; fills: number; from: readonly [number, number] | null; isCapped: boolean };
/** How long a cell needs to fill, and from when on it runs over. */
export const FILL = { lasts: 34, next: 15 };
/** Order of filling: from the cells under the strands on to the neighbours, downwards first. */
export const combOf = (places: readonly (readonly [number, number])[], r: number, strands: readonly Strand[], built: number): Cell[] => {
  const starts = strands.map((strand) => ({ at: landsAt(strand) + 10, x: strand.x, y: strand.to }));
  const middle = places.reduce((sum, [x]) => sum + x, 0) / places.length;
  const low = Math.max(...places.map(([, y]) => y));
  const cells = places.map(([x, y], i) => ({ x, y, r, built: built + ((low - y) / r) * 5 + (Math.abs(x - middle) / r) * 1.6 + 5 * pick(i, "cell-built"), fills: Infinity, from: null as readonly [number, number] | null, isCapped: pick(i, "cell-cap") < 0.42 }));
  for (const { at, x, y } of starts) { const first = cells.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)); first.fills = at; first.from = [x, y]; }
  const open = cells.filter(({ fills }) => fills < Infinity);
  while (open.length) {
    open.sort((a, b) => a.fills - b.fills);
    const cell = open.shift()!;
    for (const other of cells) {
      const [dx, dy] = [other.x - cell.x, other.y - cell.y];
      if (other === cell || Math.hypot(dx, dy) > r * 1.9 || dy < -1) continue;
      const at = cell.fills + (dy > 1 ? FILL.next : FILL.next * 2.4) + 6 * pick(Math.round(other.x + other.y * 7), "cell-late");
      if (at < other.fills) { if (other.fills === Infinity) open.push(other); other.fills = at; other.from = [cell.x, cell.y]; }
    }
  }
  return cells;
};
/** Places of cells in rows, corner up; `has` says which belong to the comb. */
export const placesOf = (left: number, right: number, top: number, bottom: number, r: number, has: (x: number, y: number, row: number) => boolean) => {
  const [wide, high] = [r * Math.sqrt(3), r * 1.5];
  return range(Math.ceil((bottom - top) / high) + 1).flatMap((row) => range(Math.ceil((right - left) / wide) + 2).map((i) => [left + (i + (row % 2) / 2) * wide, top + row * high] as const)).filter(([x, y], _, all) => x <= right + 1 && has(x, y, Math.round((y - all[0][1]) / high)));
};

const DANCE = { run: 52, back: 58, high: 40, wide: 17 };
/** The dancing bee: where it is, which way it looks (degrees from upright), and how far its legs are. */
export const danceAt = (t: number, lean: number) => {
  const { run, back, high, wide } = DANCE;
  const all = (run + back) * 2;
  const at = ((t % all) + all) % all;
  const side = at < run + back ? 1 : -1;
  const age = at % (run + back);
  const a = (lean * Math.PI) / 180;
  const turned = (x: number, y: number, look: number) => ({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a), look: look + lean, step: t / 4.2 });
  if (age < run) return { ...turned(0, high / 2 - (high * age) / run, 9 * Math.sin((age * Math.PI * 2) / 17) * Math.sin((Math.PI * age) / run) ** 2), wags: Math.sin((Math.PI * age) / run) ** 2 };
  // back in a wide bow that starts and ends in the line of the run; it always looks the way it goes
  const u = EASE.camera((age - run) / back);
  const [out, over] = [side * wide * 1.3, high / 2 + 32];
  const [p, q] = [3 * u * (1 - u) ** 2, 3 * u * u * (1 - u)];
  const [x, y] = [(p + q) * out, (-(high / 2)) * (1 - u) ** 3 - p * over + q * over + (high / 2) * u ** 3];
  const [dx, dy] = [out * (1 - 2 * u), (over - high / 2) * -((1 - u) ** 2 + u * u) + 4 * over * u * (1 - u)];
  const way = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const round = side > 0 ? (way + 360) % 360 : -((360 - way) % 360);
  const ease = (k: number) => soft(k, 0, 14);
  return { ...turned(x, y, mix(side * 360, round * ease(age - run), ease(run + back - age))), wags: 0 };
};
