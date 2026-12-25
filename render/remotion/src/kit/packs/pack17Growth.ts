import { mix, pick, range } from "../vfxTools";
import { byTone, pathOf, prismFaces, type Spot } from "./pack17Facets";
import type { Page, ScenePage } from "./pack17Page";
import { inOut, soft } from "./packTiming";

/**
 * Crystals from a kit for children (ammonium phosphate with food colour: four-sided needles with a pointed end).
 *
 * A cotton thread hangs from the object into a glass and sucks the solution up. The way it climbs goes with the square
 * root of time (Lucas and Washburn): fast at first, then slower and slower. Where the thread is wet, water dries off and
 * crystals start. A crystal grows as fast as new salt drifts to it through the liquid, and that also follows the square
 * root of time: half its size after a quarter of the time. Blue from the left and yellow from the right meet as green.
 * The big crystal in the middle glass hangs on a thread that turns to and fro: a torsion pendulum, 150 frames a turn.
 */
export const DIPPED = 22; // the threads touch the liquid
export const CLIMB = 54; // frames until the liquid is at the object
const climbed = (t: number) => 1 - (1 - Math.max(0, Math.min(1, (t - DIPPED) / CLIMB))) ** 2;
/** When the liquid gets to this part of the thread. */
const reachedAt = (part: number) => DIPPED + CLIMB * (1 - Math.sqrt(1 - Math.min(1, part)));
/** Part of its full size that a crystal has reached. */
const grownAt = (age: number, lasts: number) => (age <= 0 ? 0 : (1 - (1 - Math.min(1, age / lasts)) ** 2.4) * soft(age, 0, 26) * (1 + 0.04 * Math.min(1, age / lasts / 3)));
/** The salt that is in the crystals is missing in the glass, and water dries off: the level sinks. */
export const levelAt = (t: number) => 1 - 0.2 * Math.max(0, Math.min(1, (t - DIPPED) / 190)) ** 0.8;
export const dayAt = (t: number) => 1 + Math.round(29 * Math.max(0, Math.min(1, (t - DIPPED) / 150)));

export type Strand = { points: Spot[]; lengths: number[]; long: number; spots: { s: number; at: Spot; angle: number; size: number; wide: number; turn: number }[] };
const strandOf = (points: Spot[], dry: number, seed: string, size: number): Strand => {
  const lengths = [0];
  points.slice(1).forEach(([x, y], i) => lengths.push(lengths[i] + Math.hypot(x - points[i][0], y - points[i][1])));
  const long = lengths[lengths.length - 1];
  const count = Math.round((long * (1 - dry)) / 5.2);
  const spots = range(count).map((i) => {
    const s = mix(dry, 1, (i + pick(i, `${seed}s`) * 0.8) / count) * long;
    const j = Math.max(1, lengths.findIndex((at) => at >= s));
    const [p, q] = [points[j - 1], points[j]];
    const part = (s - lengths[j - 1]) / (lengths[j] - lengths[j - 1] || 1);
    const along = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const long1 = size * mix(0.55, 1.2, pick(i, `${seed}l`) ** 1.4);
    return { s, at: [mix(p[0], q[0], part), mix(p[1], q[1], part)] as Spot, angle: along + (i % 2 ? 1 : -1) * mix(0.5, 1.5, pick(i, `${seed}a`)), size: long1, wide: long1 * mix(0.24, 0.36, pick(i, `${seed}w`)), turn: pick(i, `${seed}t`) * 1.5 };
  });
  return { points, lengths, long, spots };
};
/** Path of the first `part` of a thread. */
export const threadPath = ({ points, lengths, long }: Strand, part: number) => {
  const end = part * long;
  const last = Math.max(1, lengths.findIndex((at) => at >= end));
  const [p, q] = [points[last - 1], points[last]];
  const s = (end - lengths[last - 1]) / (lengths[last] - lengths[last - 1] || 1);
  return `M${[...points.slice(0, last), [mix(p[0], q[0], s), mix(p[1], q[1], s)] as Spot].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
};
export const wetAt = climbed;
/** The small crystals on a thread: one path per tone and their outline. */
export const beadsAt = (strand: Strand, t: number) => {
  const grown = strand.spots.flatMap(({ s, at, angle, size, wide, turn }) => {
    // wet since: the climb turned round
    const age = t - reachedAt(s / strand.long) - 3;
    const k = grownAt(age, 90);
    return k < 0.01 ? [] : [prismFaces({ x: at[0], y: at[1], angle, long: size * k, wide: wide * k, tip: size * k * 0.45, turn, sides: 4 })];
  });
  return { fill: byTone(grown.flatMap(({ faces }) => faces)), outline: grown.map(({ outline }) => pathOf(outline)).join("") };
};

export type Glass = { x: number; ground: number; half: number; tall: number; hue: number };
export type Table = { glasses: Glass[]; strands: { strand: Strand; hue: number }[]; pencil: { from: number; to: number; y: number } };
/** Where glasses, pencil and threads are. The pencil lies under the object, the threads are tied to its ends. */
export const tableOf = (page: ScenePage): Table => {
  if (page.isShort) {
    const away = Math.max(148, Math.min(165, 112 - page.words.left)); // the threads hang beside the words
    const y = page.y(197);
    const strands = [-1, 1].map((side) => {
      const x = 100 + side * away;
      const hang = range(26).map((i): Spot => { const s = i / 25; return [x + side * 1.6 * Math.sin(s * 9) * (1 - s) * s, mix(462, y + 4, s)]; });
      const over = range(8).map((i): Spot => [mix(x, page.x(100 + side * 62), (i + 1) / 8), y - 1.5]);
      return { strand: strandOf([...hang, ...over], 0.2, `gs${side}`, 9.5), hue: side < 0 ? 0 : 2 };
    });
    return {
      strands, pencil: { from: 100 - away - 9, to: 100 + away + 9, y },
      glasses: [{ x: 100 - away + 25, ground: 487, half: 34, tall: 104, hue: 0 }, { x: 100 + away - 25, ground: 487, half: 34, tall: 104, hue: 2 }, { x: 100, ground: 501, half: 43, tall: 128, hue: 1 }],
    };
  }
  const y = 197;
  const strands = [-1, 1].map((side) => {
    // it sags between the rim of the glass and the end of the pencil
    const [from, to]: Spot[] = [[100 + side * 214, 92], [100 + side * 122, y - 2]];
    const inside = range(6).map((i): Spot => [from[0] + side * 12 * (1 - i / 5), mix(168, from[1], i / 5)]);
    const free = range(20).map((i): Spot => { const s = (i + 1) / 20; return [mix(from[0], to[0], s), mix(from[1], to[1], s) + 34 * 4 * s * (1 - s) * 0.8]; });
    const over = range(5).map((i): Spot => [mix(to[0], 100 + side * 62, (i + 1) / 5), y - 1.5]);
    return { strand: strandOf([...inside, ...free, ...over], 0.3, `gl${side}`, 12), hue: side < 0 ? 0 : 2 };
  });
  return {
    strands, pencil: { from: -34, to: 234, y },
    glasses: [{ x: -146, ground: 186, half: 38, tall: 100, hue: 0 }, { x: 346, ground: 186, half: 38, tall: 100, hue: 2 }, { x: -262, ground: 188, half: 44, tall: 124, hue: 1 }],
  };
};

/* the crown behind the object and the feet in front of it, on the object's board */
type Seed = { x: number; y: number; angle: number; long: number; wide: number; turn: number; at: number; lasts: number; hue: number };
const seedsOf = (count: number, sizeOf: (away: number, i: number) => number, slim: number, first: number, seed: string): Seed[] =>
  range(count).map((i) => {
    const s = (i + 0.5) / count; // 0 = far left, 1 = far right
    const angle = mix(-176, -4, s) + (pick(i, `${seed}a`) - 0.5) * 9;
    const away = Math.abs(s - 0.5) * 2; // 1 = at the sides, where the threads arrive first
    const long = sizeOf(away, i);
    return { x: 100 + Math.cos((angle * Math.PI) / 180) * 52, y: 191 + Math.sin((angle * Math.PI) / 180) * 6, angle: (angle * Math.PI) / 180, long, wide: long * slim * mix(0.8, 1.2, pick(i, `${seed}w`)), turn: pick(i, `${seed}t`) * 1.5, at: DIPPED + CLIMB + first + (1 - away) * 26 + pick(i, `${seed}d`) * 8, lasts: 78, hue: s < 0.34 ? 0 : s > 0.66 ? 2 : 1 };
  });
const LONGEST = 212;
const CROWN = [
  // long and short ones in turns; at the sides they must not reach the edge of the page
  ...seedsOf(21, (away, i) => (i % 2 ? 0.8 : 1) * mix(LONGEST, 115, away ** 1.6) * mix(0.92, 1.06, pick(i, "gcl")), 0.08, 0, "gca"),
  ...seedsOf(17, (away, i) => mix(132, 84, away) * mix(0.8, 1.15, pick(i, "gcm")), 0.11, 10, "gcb"),
];
const FEET: Seed[] = range(18).map((i) => {
  const side = i % 2 ? 1 : -1;
  const n = Math.floor(i / 2) / 8;
  const long = mix(33, 13, n) * mix(0.8, 1.2, pick(i, "gfl"));
  return { x: 100 + side * mix(96, 46, n), y: 194, angle: -Math.PI / 2 + side * mix(0.75, -0.1, n) + (pick(i, "gfa") - 0.5) * 0.5, long, wide: long * 0.2, turn: pick(i, "gft") * 1.5, at: DIPPED + CLIMB - 6 + n * 26, lasts: 66, hue: side < 0 ? 0 : 2 };
});
export type Cluster = { key: string; hue: number; fill: string[]; outline: string; layers: string }[];
/** Crystals of one group by colour: faces, outline and the edges of the thin layers that spread over them while they grow. */
const clusterAt = (seeds: readonly Seed[], t: number, scale: number, name: string): Cluster => range(3).map((hue) => {
  const grown = seeds.filter((seed) => seed.hue === hue && t > seed.at).map((seed) => {
    const k = grownAt(t - seed.at, seed.lasts);
    const long = seed.long * k * scale;
    const wide = seed.wide * (0.35 + 0.65 * k) * soft(k, 0, 0.3);
    const prism = prismFaces({ x: seed.x, y: seed.y, angle: seed.angle, long, wide, tip: wide * 1.7, turn: seed.turn, sides: 4 });
    const [ax, ay] = [Math.cos(seed.angle), Math.sin(seed.angle)];
    const slow = Math.min(1, (t - seed.at) / seed.lasts);
    const layers = long < 70 ? "" : range(2).map((i) => {
      const way = (i / 2 + slow * 0.9 + seed.turn) % 1;
      const there = inOut(way, 1, 0.14, 0.14) * soft(long, 70, 95); // an edge fades in and out at both ends of its way
      const along = mix(0.42, 0.86, way) * (long - wide * 1.7);
      const across = mix(-0.7, 0.1, pick(i, `gy${seed.turn}`)) * wide;
      const to = across + wide * 0.75 * there;
      const at = (l: number, c: number) => `${(seed.x + ax * l - ay * c).toFixed(1)} ${(seed.y + ay * l + ax * c).toFixed(1)}`;
      return `M${at(along - 7 * there, across)}L${at(along, across)}L${at(along + 1.5 * there, to)}`;
    }).join("");
    return { ...prism, layers };
  });
  return { key: `${name}${hue}`, hue, fill: byTone(grown.flatMap(({ faces }) => faces)), outline: grown.map(({ outline }) => pathOf(outline)).join(""), layers: grown.map(({ layers }) => layers).join("") };
});
const FOOT = 191;
/** The crown is lower where the brand mark is close. */
const crownScale = (page: Page) => Math.min(1, (FOOT + page.room - 8) / (LONGEST * 1.06));
/** Neighbours overlap: every second crystal of a row is drawn after the others, so that each keeps its own outline. */
const inTurns = (seeds: readonly Seed[], t: number, scale: number, name: string) => [0, 1].flatMap((turn) => clusterAt(seeds.filter((_, i) => i % 2 === turn), t, scale, `${name}${turn}`));
export const crownAt = (t: number, page: Page) => [...inTurns(CROWN.slice(0, 21), t, crownScale(page), "a"), ...inTurns(CROWN.slice(21), t, crownScale(page), "b")];
export const feetAt = (t: number) => clusterAt(FEET, t, 1, "f");
/** Tips that catch the light. */
export const crownTips = (page: Page): Spot[] => CROWN.slice(0, 21).filter((_, i) => i % 2 === 0).map((seed): Spot => [seed.x + Math.cos(seed.angle) * seed.long * crownScale(page) * 0.93, seed.y + Math.sin(seed.angle) * seed.long * crownScale(page) * 0.93]);

/** The crystal in the middle glass: half its length, and how the thread has turned it. */
export const hangingAt = (t: number) => ({ size: grownAt(t - DIPPED, 170), turn: 0.6 + 0.95 * Math.cos((t * Math.PI * 2) / 150) });
/** A drop runs down the thread and falls back into the glass, again and again. */
export const DROP_EVERY = 110;
const DROP_PULL = 0.17; // the drop falls in slow motion
export const dropAt = (t: number, fall: number) => {
  const age = (((t - DIPPED - CLIMB) % DROP_EVERY) + DROP_EVERY) % DROP_EVERY;
  if (t < DIPPED + CLIMB) return { size: 0, y: 0, ring: -1 };
  const swell = 36, falls = Math.sqrt((2 * fall) / DROP_PULL);
  return { size: soft(age, 0, swell), y: age < swell ? 0 : (DROP_PULL / 2) * (age - swell) ** 2, ring: age > swell + falls ? age - swell - falls : -1 };
};
