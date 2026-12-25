import { mix, pick, ramp, range } from "../vfxTools";
import type { Dot } from "./pack08Lily";
import { rollOn, soft } from "./softMotion";

/**
 * A tree that grows round the object, turns and lets its leaves go. Lengths in units of the object's board, time in frames.
 *  - The big limbs are laid out by hand (one under the object, one over it). The twigs grow by space colonisation: free
 *    places in the crown pull the nearest twig towards them and vanish when it arrives, so twigs fill the crown evenly and
 *    keep away from each other, as buds do that search for light (Runions 2007).
 *  - Thickness follows Leonardo's rule: the cross-sections of the branches after a fork add up to the one before it.
 *  - In autumn the green goes first, then the yellow that was always there shows; red is made fresh, most of it in full sun,
 *    so the outer leaves redden and fall first.
 *  - A falling leaf flutters: it swings like a pendulum and sinks fastest in the middle of each swing.
 */
export type Site = { isShort: boolean; half: number; lawn: number; wordsEnd: number; trunk: number }; // trunk = where it stands on a wide picture
export type Node = { x: number; y: number; up: number; born: number; half: number; isLimb: boolean };
export type Spray = { x: number; y: number; angle: number; size: number; born: number; hue: number; sun: number };
export type Tree = { nodes: Node[]; leaves: Spray[]; puffs: { x: number; y: number; r: number; born: number; hue: number }[]; root: Dot };

const STEP = 7;
const SPEED = 0.088; // ticks for one unit of growth: about 11 units a tick
const smooth = (points: Dot[]): Dot[] => {
  const fine = points.slice(0, -1).flatMap((b, i) => {
    const [a, c, d] = [points[Math.max(0, i - 1)], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    return range(16).map((q): Dot => { const s = q / 16; const at = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * s + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * s * s + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * s ** 3); return [at(0), at(1)]; });
  });
  const out = [fine[0]];
  for (const q of fine) { const last = out[out.length - 1]; if (Math.hypot(q[0] - last[0], q[1] - last[1]) >= STEP) out.push(q); }
  return out;
};
const limbsOf = ({ isShort, half, lawn, wordsEnd, trunk }: Site): { trunk: Dot[]; low: Dot[]; high: Dot[] } => {
  const from = (k: number) => mix(trunk, 100, k);
  if (!isShort) return {
    trunk: [[trunk + 12, lawn], [trunk - 6, lawn - 60], [trunk, 206]],
    low: [[trunk, 206], [from(0.21), 198], [from(0.5), 197], [100, 197], [230, 195], [312, 178], [362, 142]],
    high: [[trunk, 206], [trunk - 8, 126], [from(0.05), 40], [from(0.23), -22], [from(0.54), -52], [from(0.86), -56], [160, -34], [230, 14]],
  };
  const edge = 100 - half;
  return {
    trunk: [[edge + 38, lawn], [edge + 21, lawn - 60], [edge + 11, wordsEnd], [edge + 11, 256], [edge + 15, 213]],
    low: [[edge + 15, 213], [edge + 38, 199], [20, 197], [100, 197.5], [180, 196], [100 + half * 0.76, 186], [100 + half - 14, 160], [100 + half - 10, 120]],
    high: [[edge + 15, 213], [edge + 12, 150], [edge + 20, 88], [edge + 52, 34], [20, 2], [92, -10], [160, -6], [100 + half * 0.7, 22], [100 + half - 24, 60]],
  };
};
/** Is there room for leaves? The crown is an arch; behind the object nothing would be seen. */
const isCrown = (x: number, y: number, { isShort, half, trunk }: Site) => {
  if (((x - 100) / 84) ** 2 + ((y - 112) / 92) ** 2 < 1) return false;
  if (isShort) return Math.abs(x - 100) < half - 2 && y > -15 + 24 * Math.abs((x - 100) / half) ** 3 && y < 62 + 104 * ramp(Math.abs(x - 100), 84, 132);
  if (x > 250) return ((x - 338) / 66) ** 2 + ((y - 118) / 58) ** 2 < 1; // the end of the low limb
  const s = (x - mix(trunk, 100, 0.65)) / (mix(0, 100 - trunk, 0.65) + 92);
  return Math.abs(s) < 1 && y > -72 + 92 * s * s * Math.abs(s) && y < 24 + 116 * ramp(Math.abs(x - 40), 150, 290) && !(x > 210 && y < -18);
};
const grown = new Map<string, Tree>();
export const treeOf = (site: Site): Tree => {
  const key = JSON.stringify(site);
  const known = grown.get(key);
  if (known) return known;
  const nodes: (Node & { far: number; way: Dot })[] = [];
  const add = (x: number, y: number, up: number, isLimb: boolean) => {
    const parent = nodes[up];
    const long = parent ? Math.hypot(x - parent.x, y - parent.y) : 0;
    nodes.push({ x, y, up, born: 0, half: 0, isLimb, far: (parent?.far ?? 0) + long, way: parent ? [(x - parent.x) / (long || 1), (y - parent.y) / (long || 1)] : [0, -1] });
    return nodes.length - 1;
  };
  const { trunk, low, high } = limbsOf(site);
  let at = -1;
  for (const [x, y] of smooth(trunk)) at = add(x, y, at, true);
  const fork = at;
  for (const limb of [low, high]) { at = fork; for (const [x, y] of smooth(limb).slice(1)) at = add(x, y, at, true); }
  // free places in the crown
  const wide = site.isShort ? [100 - site.half, 100 + site.half] : [site.trunk - 92, 404];
  let free = range(1900).map((i): Dot => [mix(wide[0], wide[1], pick(i, "crown-x")), mix(-74, 170, pick(i, "crown-y"))]).filter(([x, y]) => isCrown(x, y, site)).slice(0, site.isShort ? 420 : 560);
  for (let round = 0; round < 46 && free.length; round++) {
    const pull = new Map<number, Dot>();
    free = free.filter(([x, y]) => {
      let [best, near] = [-1, 58];
      for (let n = trunk.length; n < nodes.length; n++) { const d = Math.hypot(nodes[n].x - x, nodes[n].y - y); if (d < near) [best, near] = [n, d]; }
      if (best < 0) return true;
      if (near < 9) return false;
      const sum = pull.get(best) ?? [0, 0];
      pull.set(best, [sum[0] + (x - nodes[best].x) / near, sum[1] + (y - nodes[best].y) / near]);
      return true;
    });
    if (!pull.size) break;
    for (const [n, [px, py]] of pull) {
      const { x, y, way } = nodes[n];
      // a twig keeps some of its direction, turns up a little, and no bud points quite straight
      const bent = (pick(n + round * 1000, "twig") - 0.5) * 1.7;
      const pulled = Math.hypot(px, py) || 1;
      const [dx, dy] = [px / pulled + way[0] * 0.5 - (py / pulled) * bent, py / pulled + way[1] * 0.5 - 0.12 + (px / pulled) * bent];
      const long = Math.hypot(dx, dy) || 1;
      add(x + (dx / long) * STEP, y + (dy / long) * STEP, n, false);
    }
  }
  // thickness from the tips down, birth from the root up
  const area = nodes.map(() => 0);
  const kids = nodes.map(() => 0);
  for (let n = nodes.length - 1; n >= 0; n--) {
    if (!kids[n]) area[n] = 0.62;
    if (nodes[n].up >= 0) { area[nodes[n].up] += area[n]; kids[nodes[n].up]++; }
  }
  nodes.forEach((node, n) => {
    node.born = 6 + node.far * SPEED * (site.isShort ? 1 : 0.86);
    node.half = Math.sqrt(area[n]) + (node.isLimb ? 3.6 * (1 - 0.75 * Math.min(1, node.far / 900)) : 0);
  });
  const tips = nodes.map((node, n) => ({ node, n })).filter(({ n, node }) => !node.isLimb && (kids[n] === 0 || n % 3 === 0));
  const leaves = tips.flatMap(({ node, n }) => range(kids[n] === 0 ? 2 : 1).map((i): Spray => ({
    x: node.x + (pick(n + i * 999, "spray-x") - 0.5) * 9, y: node.y + (pick(n + i * 999, "spray-y") - 0.5) * 9,
    angle: Math.atan2(node.way[1], node.way[0]) + (pick(n + i * 999, "spray-a") - 0.5) * 2.6, size: mix(10, 16.5, pick(n + i * 999, "spray-s")), born: node.born + 6 + i * 4,
    hue: Math.floor(pick(n + i * 999, "spray-h") * 4), sun: pick(n + i * 999, "spray-sun") * 0.6 + 0.4 * (kids[n] === 0 ? 0 : 1),
  })));
  const puffs = tips.filter((_, i) => i % 5 < 2).map(({ node, n }) => ({ x: node.x, y: node.y, r: mix(11, 18, pick(n, "puff-r")), born: node.born + 2, hue: Math.floor(pick(Math.round(node.x / 46) + Math.round(node.y / 46) * 20, "puff-h") * 3) }));
  const tree = { nodes, leaves, puffs, root: trunk[0] };
  grown.set(key, tree);
  return tree;
};
/** How thick a branch is now: like the root of its age, full after 70 frames. */
export const halfAt = ({ born, half }: Node, t: number) => half * soft(t, born - 6, born + 84) ** 0.6 * (t > born ? 1 : 0);

/** How far a leaf has turned, 0 = green, 1 = yellow, 2 = its last colour. */
export const turnedAt = (t: number, sun: number) => 2 * ramp(t, 84 + sun * 34, 134 + sun * 40);
export const FALL = { from: 112, every: 5 };
export type Falling = { x: number; y: number; turn: number; face: number; size: number; hue: number; isAtObject: boolean; seed: number; loose: number; turned: number; seen: number };
/** Leaves on their way: over the middle they come down on the limb at the object, beside the words
 * (farther than `clear` from the middle) on the ground. */
export const fallingAt = (t: number, { leaves }: Tree, floorAt: (x: number) => number, heap: { x: number; wide: number }, { isShort, wordsEnd, clear }: { isShort: boolean; wordsEnd: number; clear: number }): { gone: Set<number>; falling: Falling[] } => {
  const gone = new Set<number>();
  const falling: Falling[] = [];
  const outer = range(leaves.length).filter((n) => Math.abs(leaves[n].x - 100) > clear);
  const last = Math.floor((t - FALL.from) / FALL.every);
  let onLimb = 0;
  for (let j = 0; j <= last; j++) {
    const from = j % 3 ? outer : range(leaves.length); // most fall where the way down is free
    const n = from[Math.floor(pick(j, "fall-which") * from.length)];
    const age = t - FALL.from - j * FALL.every;
    if (j < 70) gone.add(n);
    const leaf = leaves[n];
    const isOut = Math.abs(leaf.x - 100) > clear;
    const lands = !isOut && Math.abs(leaf.x - 100) < 112;
    if (!isOut && !lands) continue;
    if (lands && ++onLimb > 11) continue;
    const swing = mix(8, 15, pick(j, "fall-swing"));
    const beat = mix(0.068, 0.096, pick(j, "fall-beat"));
    const sinks = mix(1.5, 2.1, pick(j, "fall-v"));
    const side = Math.sign(leaf.x - 100);
    // on a Short the air under the words draws them in to the heap
    const aim = !lands && isShort ? heap.x + (pick(j, "fall-aim") * 2 - 1) * heap.wide * 0.8 : leaf.x;
    const floor = lands ? 188.5 : floorAt(aim);
    // the ground is reached when the sinking has eaten up the height; the swings add nothing in the mean
    const lasts = (floor - leaf.y) / sinks;
    // it lets go softly and comes down softly: the time of its fall starts and stops without a jolt
    const [frees, rests] = [10, 9];
    const run = rollOn(age, frees);
    const over = run - (lasts - rests);
    const a = over <= 0 ? run : over >= rests * 2 ? lasts : run - (over * over) / (rests * 4);
    if (!lands && age > lasts + 170) continue;
    const loose = soft(age, 0, 30);
    const phase = a * beat + j;
    const calm = lands ? 0.55 : 1;
    const drawn = aim === leaf.x ? 0 : ramp(leaf.y + sinks * a, wordsEnd + 4, Math.max(floor, wordsEnd + 24));
    falling.push({
      seed: j, hue: leaf.hue, size: leaf.size * mix(1, mix(1.25, 1.6, pick(j, "fall-size")), soft(age, 0, 50)), isAtObject: lands, loose,
      turned: mix(turnedAt(FALL.from + j * FALL.every, leaf.sun > 0.55 ? 0.85 : 0.2), 2, soft(age, 0, 60)), seen: lands ? 1 : 1 - soft(age, lasts + 120, lasts + 168),
      x: leaf.x + swing * calm * (Math.sin(phase) - Math.sin(j)) + (lands ? 0 : side * 5 * ramp(a, 0, 40) + (aim - leaf.x) * drawn * drawn * (3 - 2 * drawn)),
      y: Math.min(floor, leaf.y + sinks * a + (swing * 0.28) * (Math.cos(2 * phase) - Math.cos(2 * j)) * (1 - ramp(a, lasts - 14, lasts)) * ramp(a, 0, 8)),
      turn: (leaf.angle * 180) / Math.PI + ((Math.cos(phase) - Math.cos(j)) * 46 + (pick(j, "fall-turn") - 0.5) * 150 * soft(a, 0, lasts)) * loose,
      face: mix(1, mix(mix(0.42, 1, Math.cos(phase * 0.8) ** 2), 0.42, soft(a, lasts - 26, lasts)), loose),
    });
  }
  return { gone, falling };
};
/** The heap of leaves on the ground: where each lies (0 to 1 of the heap's width and height) and its colour. */
export const HEAP = range(108).map((i) => { const s = pick(i, "heap-x") * 2 - 1; const high = pick(i, "heap-y") ** 0.6; return { s, high: high * Math.exp(-((s / 0.5) ** 2)), turn: pick(i, "heap-turn") * 6.3, hue: Math.floor(pick(i, "heap-hue") * 4), size: mix(15, 21, pick(i, "heap-size")) }; }).sort((a, b) => b.high - a.high);
/** The hedgehog: comes out of the heap, sniffs, looks round, waits and draws back; then again. 0 = hidden, 1 = out. */
export const hedgehogAt = (t: number) => {
  const age = t - 206;
  const round = ((age % 210) + 210) % 210;
  const out = age < 0 ? 0 : soft(round, 0, 48) - soft(round, 158, 204);
  return { out, walks: Math.min(1, 4 * out * (1 - out)), sniff: Math.sin(t * 0.3) * (0.2 + 0.8 * (soft(round, 44, 64) - soft(round, 140, 160))) };
};
