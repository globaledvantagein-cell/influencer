import { minJerk } from "../objectStyle";
import { mix, pick, ramp, range } from "../vfxTools";
import type { Page } from "./pack10Page";
import type { Dot } from "./pack18Shapes";

/**
 * A swarm of honey bees finds a home, in units of pack10Page.ts; a bee is 10 long. After Seeley, "Honeybee Democracy":
 *  - The swarm hangs in a bunch from a branch, heads up, while a few scouts look at hollows. A bad one is forgotten.
 *  - A scout that likes a place comes back and dances on the bunch: a straight run on which it shakes its body (13 times a
 *    second), then back in a half circle to the right, the next time to the left. The angle of the run to "straight up"
 *    is the angle of the way to the sun; here the sun stands above, so the run points at the house.
 *  - More and more bees fly there and dance for it too. When enough of them agree, the whole bunch lets go within a
 *    minute (here: two seconds), flies as a cloud and moves in.
 *  - The branch is a spring: it carried two kilograms, now it swings up.
 */
export type Key = readonly [t: number, x: number, y: number];
/** A soft way through places at given times: cubic pieces whose speed at a place is the mean speed around it. */
export const along = (keys: readonly Key[], t: number): Dot => {
  const i = Math.min(keys.length - 2, Math.max(0, keys.findIndex((k) => k[0] > t) - 1 < 0 && t >= keys[keys.length - 1][0] ? keys.length - 2 : keys.findIndex((k) => k[0] > t) - 1));
  const [a, b] = [keys[i], keys[i + 1]];
  const span = b[0] - a[0];
  const q = Math.min(1, Math.max(0, (t - a[0]) / span));
  const speed = (n: number, axis: 1 | 2) => { const [p, r] = [keys[n - 1], keys[n + 1]]; return p && r ? (r[axis] - p[axis]) / (r[0] - p[0]) : 0; };
  const at = (axis: 1 | 2) => (2 * q ** 3 - 3 * q ** 2 + 1) * a[axis] + (q ** 3 - 2 * q ** 2 + q) * span * speed(i, axis) + (3 * q ** 2 - 2 * q ** 3) * b[axis] + (q ** 3 - q ** 2) * span * speed(i + 1, axis);
  return [at(1), at(2)];
};

/** Where things are: the bunch hangs at `hang`; the scouts look into a boot in the grass and a nest box on a pole. */
export const planOf = (isShort: boolean) => isShort
  ? { hang: [66, 370] as Dot, root: [-86, 366] as Dot, tip: [164, 370] as Dot, boot: [150, 503] as Dot, box: [232, 404] as Dot, lawn: 500 }
  : { hang: [-214, 8] as Dot, root: [-346, 6] as Dot, tip: [-96, 2] as Dot, boot: [36, 386] as Dot, box: [506, 146] as Dot, lawn: 382 };
type Plan = ReturnType<typeof planOf>;
export const LET_GO = { from: 196, to: 246 };

type Bee = { i: number; x: number; y: number; angle: number; group: number; leaves: number };
const LONG = 100;
const wideAt = (q: number) => 35 * Math.min(1, 0.72 + q * 1.6) * Math.sqrt(Math.max(0, 1 - ((q - 0.22) / 0.8) ** 2));
/** The bees on the outside of the bunch: rows like shingles. Neighbours are in different groups, so that each keeps its outline. */
export const BUNCH: Bee[] = range(12).flatMap((row) => {
  const y = 4 + row * 8.3;
  const wide = wideAt(y / LONG);
  const count = Math.max(1, Math.round((wide * 2) / 7.4));
  return range(count).map((col) => {
    const i = row * 12 + col;
    const x = count === 1 ? 0 : mix(-wide, wide, (col + 0.5) / count) + (row % 2 ? 1.6 : -1.6);
    // the outside goes first, the heart of the bunch last
    const deep = 1 - Math.abs(x) / 38;
    return { i, x: x + (pick(i, "bee-x") - 0.5) * 2, y: y + (pick(i, "bee-y") - 0.5) * 2.4, angle: (pick(i, "bee-a") - 0.5) * 1.1 + x * 0.008, group: (row % 2) * 3 + (col % 3), leaves: mix(LET_GO.from, LET_GO.to, 0.62 * (1 - y / LONG) * 0.6 + 0.4 * deep * 0.7 + 0.32 * pick(i, "bee-leaves")) };
  });
});
/** Outline of the dark heart of the bunch when `left` (0..1) of it is still there. */
export const heartOf = (left: number): Dot[] => { const k = Math.sqrt(left); const side = range(13).map((i): Dot => { const q = i / 12; return [wideAt(q) * 0.94 * k, q * LONG * 0.98 * k]; }); return [...side, ...side.map(([x, y]): Dot => [-x, y]).reverse()]; };
export const leftAt = (t: number) => BUNCH.filter((bee) => bee.leaves > t).length / BUNCH.length;
/** Turn of the branch round its root, in degrees: it hangs under the load and swings up when the bees go. */
export const branchAt = (t: number) => {
  const load = 1 - minJerk(ramp(t, LET_GO.from + 4, LET_GO.to));
  const free = t - LET_GO.to + 6;
  return 2.6 * load + 3.4 * Math.exp(-t / 26) * Math.cos(t * 0.17) + (free > 0 ? 1.5 * Math.exp(-free / 20) * Math.sin(free * 0.33) : 0);
};
/** Swing of the bunch itself, a slow pendulum. */
export const swayAt = (t: number) => 7 * Math.exp(-t / 34) * Math.sin(t * 0.115 + 0.6) + 0.9 * Math.sin(t / 19);

/** The dance, `u` frames after it began: place round its middle, heading (0 = up) and how much the bee shakes. */
export const DANCE = { run: 20, back: 26, long: 17 };
export const danceAt = (u: number) => {
  const { run, back, long } = DANCE;
  const round = Math.floor(u / (run + back));
  const v = u - round * (run + back);
  const side = round % 2 ? -1 : 1;
  if (v < run) return { x: 0, y: long * (0.5 - v / run), angle: 0, wag: Math.sin(Math.PI * (v / run)) ** 0.4 };
  const a = (Math.PI * (v - run)) / back;
  return { x: side * long * 0.55 * Math.sin(a), y: -long * 0.5 * Math.cos(a), angle: side * a, wag: 0 };
};
export const EIGHT: Dot[] = range(47).map((i) => { const p = danceAt(DANCE.run + ((DANCE.back - 0.01) * i) / 46); return [p.x, p.y]; });
/** Who dances where on the bunch, from when until the swarm goes. */
export const DANCERS = [{ x: 2, y: 40, k: 1.5, from: 128 }, { x: -17, y: 20, k: 1.2, from: 166 }, { x: 17, y: 66, k: 1.2, from: 178 }].map((d) => ({ ...d, to: LET_GO.from + 14 }));
export const pointedAt = (plan: Plan) => Math.atan2(100 - plan.hang[0], plan.hang[1] + 40 - 90);

/** Where a flying bee is: `layer` = behind the scene, behind the object or in front of it. */
export type Flyer = { key: string; x: number; y: number; k: number; way: 1 | -1; tilt: number; layer: "page" | "back" | "front" };
type Scout = { key: string; keys: Key[]; size: number; color: "grey" | "gold"; inside?: [number, number]; behind?: [number, number]; near: [number, number] };
/** The house on the page: its round window is the way in. */
export const HOLE: Dot = [100, 78];
export const scoutsOf = (page: Page): Scout[] => {
  const { hang, boot, box } = planOf(page.isShort);
  const on = (t: number, x: number, y: number): Key => [t, page.x(x), page.y(y)];
  const home: Key = [0, hang[0] + 6, hang[1] + 46];
  const start = (t: number): Key => [t, home[1], home[2]];
  const up = (t: number, side: 1 | -1): Key[] => page.isShort ? [[t, 100 + side * 171, 336], [t + 15, 100 + side * 172, 206]] : side < 0 ? [[t, -110, 70], [t + 10, -40, 60]] : [[t, 232, 66], [t + 10, 270, 60]];
  const far = (t: number): Key[] => page.isShort ? [...up(t, 1)].reverse().map(([, x, y], i): Key => [t + i * 15, x, y]) : [on(t, 40, -8), [t + 14, -90, 40]];
  const beeline = (t: number, side: 1 | -1): Key[] => [start(t), ...up(t + 14, page.isShort ? side : -1), on(t + 42, 100 + side * 40, 60), on(t + 50, ...HOLE)];
  return [
    // the first one flies round the house, looks at it from all sides, goes in, comes out again and goes home
    { key: "a", size: 1.45, color: "gold", keys: [start(20), ...up(34, -1), on(60, 34, 34), on(68, 104, 6), on(76, 176, 56), on(83, 130, 128), on(90, 60, 104), on(97, ...HOLE), on(107, ...HOLE), on(113, 126, 96), on(119, 186, 128), ...(page.isShort ? far(124) : [on(124, 60, 150), [130, -60, 120] as Key]), [139 + (page.isShort ? 8 : 0), hang[0] + 2, hang[1] + 42]], inside: [97, 107], behind: [62, 74], near: [page.isShort ? 49 : 44, page.isShort ? 124 : 126] },
    { key: "b", size: 1.2, color: "grey", keys: [start(28), [40, hang[0] + 44, hang[1] + 84], ...(page.isShort ? [] : [[52, -302, 190], [66, -290, 330], [74, -120, 372]] as Key[]), [54 + (page.isShort ? 0 : 26), boot[0] - 26, boot[1] - 44], [62 + (page.isShort ? 0 : 26), boot[0] - 2, boot[1] - 50], [70 + (page.isShort ? 0 : 26), boot[0] - 5, boot[1] - 36], [80 + (page.isShort ? 0 : 26), boot[0] - 5, boot[1] - 36], [90 + (page.isShort ? 0 : 26), boot[0] + 14, boot[1] - 58], ...(page.isShort ? [] : [[132, -170, 366], [146, -300, 310], [154, -300, 190]] as Key[]), [112 + (page.isShort ? 0 : 50), hang[0] + 12, hang[1] + 70]], near: [0, 0] },
    { key: "c", size: 1.2, color: "grey", keys: page.isShort ? [start(38), [52, 128, 392], [62, 176, 372], [72, box[0] - 28, box[1] + 26], [80, box[0], box[1] + 2], [90, box[0], box[1] + 2], [98, box[0] + 26, box[1] + 24], [108, box[0] - 10, box[1] + 50], [128, hang[0] + 20, hang[1] + 30]] : [[34, 560, 10], [50, 440, 40], [62, 400, 110], [72, 470, 176], [82, box[0], box[1] + 2], [92, box[0], box[1] + 2], [102, 460, 180], [118, 420, 70], [136, 570, -20]], near: [0, 0] },
    ...[[150, 1], [161, -1], [171, 1], [179, -1]].map(([t, side], i): Scout => ({ key: `d${i}`, size: 1.15, color: "gold", keys: beeline(t, side as 1 | -1), near: [t + (page.isShort ? 29 : 24), t + 60] })),
  ];
};
const placeOf = (scout: Scout, t: number) => { const [x, y] = along(scout.keys, t); return { x, y }; };
const isInside = ({ inside }: Scout, t: number) => inside !== undefined && t > inside[0] && t < inside[1];
export const scoutAt = (scout: Scout, t: number): Flyer | null => {
  const [from, to] = [scout.keys[0][0], scout.keys[scout.keys.length - 1][0]];
  if (t < from || t > to || isInside(scout, t)) return null;
  const [p, q] = [along(scout.keys, t - 1), along(scout.keys, t + 1)];
  const { x, y } = placeOf(scout, t);
  const into = scout.inside ? Math.min(1, Math.min(Math.abs(t - scout.inside[0]), Math.abs(t - scout.inside[1])) / 6) : scout.key[0] === "d" ? Math.min(1, (to - t) / 6) : 1;
  return { key: scout.key, x: x + Math.sin(t * 0.9) * 0.5, y: y + Math.sin(t * 0.63 + from) * 0.9, k: scout.size * (0.5 + 0.5 * into), way: q[0] >= p[0] - 0.01 ? 1 : -1, tilt: Math.max(-0.7, Math.min(0.7, (q[1] - p[1]) / (Math.abs(q[0] - p[0]) + 5))), layer: t < scout.near[0] || t > scout.near[1] ? "page" : scout.behind && t > scout.behind[0] && t < scout.behind[1] ? "back" : "front" };
};
/** The way a scout has flown so far, cut where it passes from the page to the object: dashes stay where they were drawn. */
export const trailOf = (scout: Scout, t: number, layer: Flyer["layer"]): Dot[][] => {
  const [from, to] = [scout.keys[0][0], Math.min(t, scout.keys[scout.keys.length - 1][0])];
  const runs: Dot[][] = [];
  let isOpen = false;
  for (let u = from; u < to; u += 1.5) {
    const flyer = scoutAt(scout, u);
    if (flyer?.layer !== layer) { isOpen = false; continue; }
    if (!isOpen) { runs.push([]); isOpen = true; }
    runs[runs.length - 1].push([placeOf(scout, u).x, placeOf(scout, u).y]);
  }
  return runs.filter((run) => run.length > 1);
};

const CENTRE: Dot = [100, 92];
const ROUND = 80; // frames for one round of the house
/** The swarm: each bee leaves the bunch, joins the cloud, flies round the house once or twice and slips in at the round window. */
export const swarmAt = (page: Page, t: number): Flyer[] => {
  const { hang } = planOf(page.isShort);
  const [cx, cy] = [page.x(CENTRE[0]), page.y(CENTRE[1])];
  const [hx, hy] = [page.x(HOLE[0]), page.y(HOLE[1])];
  return BUNCH.flatMap((bee): Flyer[] => {
    const own = (what: string) => pick(bee.i, `swarm-${what}`);
    const side = page.isShort ? (own("side") < 0.5 ? -1 : 1) : -1;
    const start: Dot = [hang[0] + bee.x, hang[1] + bee.y];
    const arrive = bee.leaves + (page.isShort ? 46 : 34) + own("late") * 12;
    const flight = mix(0.5, 1.1, own("turns")) * ROUND;
    const enter = arrive + flight;
    if (t < bee.leaves || t > enter + 10) return [];
    const [rx, ry] = [mix(98, page.isShort ? 150 : 165, own("rx")) * page.k, mix(16, 62, own("ry")) * page.k];
    const spin = side; // those from the left go round one way, those from the right the other
    const orbit = (u: number): Dot => { const a = (side < 0 ? Math.PI : 0) + spin * ((u - arrive) / ROUND) * Math.PI * 2; return [cx + rx * Math.cos(a), cy + (own("high") - 0.62) * 70 * page.k + ry * Math.sin(a)]; };
    const gateX = 100 + side * mix(164, 178, own("gate"));
    const cloud: Dot = [start[0] + (own("cx") - 0.5) * 90, start[1] + (own("cy") - 0.55) * 70];
    const at = (u: number): Dot => {
      const keys: Key[] = page.isShort
        ? [[bee.leaves, ...start], [bee.leaves + 12, ...cloud], [arrive - 18, gateX, 340], [arrive - 2, gateX, 200], [arrive + 14, ...orbit(arrive + 14)]]
        : [[bee.leaves, ...start], [bee.leaves + 12, ...cloud], [arrive - 6, mix(-110, -60, own("gate")), mix(0, 170, own("gy"))], [arrive + 14, ...orbit(arrive + 14)]];
      const path = u < arrive + 14 ? along(keys, u) : orbit(u);
      const joined = u < arrive ? path : ((q) => [mix(path[0], orbit(u)[0], q), mix(path[1], orbit(u)[1], q)] as const)(minJerk(ramp(u, arrive, arrive + 14)));
      const home = minJerk(ramp(u, enter - 8, enter + 10));
      const shy = 1 - home;
      return [mix(joined[0], hx, home) + Math.sin(u / 5.1 + bee.i) * 2.6 * shy, mix(joined[1], hy, home) + Math.sin(u / 4.3 + bee.i * 2.2) * 2.9 * shy];
    };
    const [[x, y], [px], [, qy]] = [at(t), at(t - 2), at(t + 1)];
    const isPage = page.isShort ? t < arrive - 4 : x < 0;
    const isBack = !isPage && t < enter - 10 && Math.sin((side < 0 ? Math.PI : 0) + spin * ((t - arrive) / ROUND) * Math.PI * 2) < 0;
    return [{ key: `s${bee.i}`, x, y, k: mix(1.22, 0.5, ramp(t, enter, enter + 10)) * (isBack ? 0.85 : 1), way: x >= px ? 1 : -1, tilt: Math.max(-0.6, Math.min(0.6, (qy - y) / 5)), layer: isPage ? "page" : isBack ? "back" : "front" }];
  });
};
/** Afterwards the new home is lived in: some bees fly out and come back with pollen, for ever. */
export const settlersAt = (page: Page, t: number): Flyer[] => range(6).flatMap((i): Flyer[] => {
  const [from, round] = [296 + i * 13, 96];
  if (t < from) return [];
  const u = (t - from) % round;
  const side = i % 2 ? 1 : -1;
  const [far, high] = [mix(104, page.isShort ? 150 : 170, pick(i, "settler-x")), mix(-6, 120, pick(i, "settler-y"))];
  const on = (q: number, x: number, y: number): Key => [q, page.x(x), page.y(y)];
  const keys = [on(0, ...HOLE), on(20, 100 + side * 56, mix(HOLE[1], high, 0.4)), on(42, 100 + side * far, high), on(56, 100 + side * (far - 18), high + 26), on(78, 100 + side * 48, HOLE[1] + 26), on(92, ...HOLE)];
  if (u > 92) return [];
  const [[x, y], [px, py]] = [along(keys, u), along(keys, u - 1)];
  return [{ key: `h${i}`, x: x + Math.sin(t / 4 + i) * 1.2, y: y + Math.sin(t / 5.3 + i * 2) * 1.6, k: mix(0.5, 1.2, Math.min(1, u / 9, (92 - u) / 9)), way: x >= px ? 1 : -1, tilt: Math.max(-0.5, Math.min(0.5, (y - py) / 4)), layer: "front" }];
});
/** Then the apple blossoms are worked: a bee hovers before a flower for a second and goes on to the next, in quick darts. */
export const pickersAt = (plan: Plan, t: number): Flyer[] => range(5).flatMap((i): Flyer[] => {
  const from = 268 + i * 12;
  if (t < from) return [];
  const [stay, dart] = [34 + i * 3, 16];
  const n = Math.floor((t - from) / (stay + dart));
  const spot = (k: number): Dot => k < 0 ? [plan.root[0] - 10, plan.root[1] + 60] : [mix(plan.root[0] + 26, plan.tip[0] + 14, pick(i * 40 + (k % 40), "picker-x")), plan.root[1] + mix(-18, 34, pick(i * 40 + (k % 40), "picker-y"))];
  const [a, b] = [spot(n - 1), spot(n)];
  const q = minJerk(Math.min(1, (t - from - n * (stay + dart)) / dart));
  return [{ key: `p${i}`, x: mix(a[0], b[0], q) + Math.sin(t / 6 + i) * 1.4, y: mix(a[1], b[1], q) - Math.sin(Math.PI * q) * 9 + Math.sin(t / 4.4 + i * 2) * 1.8, k: 1.25, way: b[0] >= a[0] ? 1 : -1, tilt: q < 1 ? 0.15 : -0.12, layer: "page" }];
});
