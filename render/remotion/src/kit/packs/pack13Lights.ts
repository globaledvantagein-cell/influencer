import { mix, pick, ramp, range } from "../vfxTools";
import { soft, soften } from "./softMotion";

/**
 * Bicycles at night with the shutter open, in units of the object's board.
 * - Riders and frames are too dark for the film; only what shines draws a line. A lamp on the frame rises and sinks a little
 *   with every push on the pedals, a reflector in the spokes draws a trochoid: forward with the wheel, round with its turn.
 * - The big wheel carries three strips of lamps. Each lamp shines at a place in the same colour every time it comes past, and
 *   the eye keeps it for a moment: slowly it is a sweep of dots, above about one turn in a second a picture that stands still.
 * - Every bicycle that passes gives the wheel a push; between them its bearings slow it down evenly by share.
 */
export const RIM = { x: 100, y: 92, r: 113 };
export const ARMS = 3;
/** Rides: when the front lamp enters the picture, way, height and pace. */
export const RIDES = [
  { at: 34, way: 1, lift: 0, pace: 6.2, spoke: "#FF9A1F", second: "#FFD23F", phase: 0 },
  { at: 88, way: -1, lift: 12, pace: 6.6, spoke: "#37C8F2", second: "#7CF0C8", phase: 2 },
  { at: 146, way: 1, lift: -11, pace: 5.8, spoke: "#FF6FB1", second: "#FFD23F", phase: 4 },
] as const;
const BIKE = { base: 40, wheel: 13.5, reflector: 10.6, crank: 6.8, gear: 2.5 };
export type Trail = { white: string; red: string; front: string; rear: string; pedals: string; lamp: { x: number; y: number; shine: number } | null; tail: { x: number; y: number } | null; way: number; spoke: string; second: string; whole: number };
const line = (points: [number, number][]) => `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}`;
/** Everything one ride has drawn until now. `ground` = where the wheels run, `k` = size. */
export const trailAt = (t: number, ride: (typeof RIDES)[number], left: number, right: number, ground: number, k: number): Trail | null => {
  const age = t - ride.at;
  if (age <= 0) return null;
  const long = right - left + 90 * k;
  // pedalling is not even: twice in every turn of the crank it pushes a little
  const pace = ride.pace * ((right - left) / 360) ** 0.75;
  const gone = Math.min(long + 60 * k, age * pace + 1.4 * k * Math.sin(age * 0.2));
  const from = ride.way > 0 ? left - 24 * k : right + 24 * k;
  const at = (way: number): number => from + ride.way * way;
  const y = ground + ride.lift * k;
  const drawn = (behind: number, step: number, height: (way: number) => number, turn?: (way: number) => number) => {
    const end = Math.min(long, gone - behind * k);
    if (end <= 0) return "";
    // what is drawn stays drawn: the same spots in every frame, only the last one goes along
    const every = step * Math.max(k, 0.85);
    return line(range(Math.ceil(end / every) + 1).map((i) => { const way = Math.min(end, i * every); return [at(way + (turn ? turn(way) : 0)), y - height(way) * k]; }));
  };
  const sway = (way: number, much: number) => much * Math.sin((way / k / (BIKE.wheel * BIKE.gear)) * 2 + ride.phase) + 0.7 * Math.sin(way * 0.017 + ride.phase);
  const roll = (way: number, off: number) => way / k / BIKE.wheel + off + ride.phase;
  const round = (off: number) => [(way: number) => BIKE.wheel + BIKE.reflector * Math.cos(roll(way, off)), (way: number) => BIKE.reflector * k * Math.sin(roll(way, off))] as const;
  const [front, rear] = [round(0), round(2.2)];
  const crank = (off: number) => [(way: number) => 11 + BIKE.crank * Math.cos(way / k / (BIKE.wheel * BIKE.gear) + off), (way: number) => BIKE.crank * k * Math.sin(way / k / (BIKE.wheel * BIKE.gear) + off)] as const;
  const isIn = (behind: number) => gone - behind * k > 0 && gone - behind * k < long;
  return {
    white: drawn(0, 5, (way) => 31 + sway(way, 0.8)), red: drawn(BIKE.base + 12, 5, (way) => 24.5 + sway(way, 1.1)),
    front: drawn(4, 3.2, front[0], front[1]), rear: ride.lift ? "" : drawn(4 + BIKE.base, 3.2, rear[0], rear[1]),
    pedals: ride.lift > 0 ? "" : [0, Math.PI].map((off) => drawn(24, 5, ...crank(off))).join(""),
    lamp: isIn(0) ? { x: at(gone), y: y - (31 + sway(gone, 0.8)) * k, shine: soft(gone, 0, 90 * k) } : null,
    tail: isIn(BIKE.base + 12) ? { x: at(gone - (BIKE.base + 12) * k), y: y - (24.5 + sway(gone, 1.1)) * k } : null,
    way: ride.way, spoke: ride.spoke, second: ride.second, whole: ramp(age * pace, 0, long),
  };
};

const PUSH = [0.056, 0.05, 0.05];
const PUSH_LASTS = 50;
const DRAG = 0.0012;
let turns: { angle: number; speed: number }[] | undefined;
/** Turn and speed of the big wheel (radians, radians per frame). */
export const wheelAt = (t: number) => {
  if (!turns) {
    let [angle, speed] = [-0.6, 0.012];
    turns = range(700).map((f) => {
      RIDES.forEach((ride, i) => { const age = f - ride.at - 6; if (age >= 0 && age < PUSH_LASTS) speed += PUSH[i] * (1 - Math.cos((age / PUSH_LASTS) * 2 * Math.PI)) / PUSH_LASTS; });
      speed *= 1 - DRAG;
      angle += speed;
      return { angle, speed };
    });
  }
  const at = Math.min(699, Math.max(0, t));
  const [a, b, k] = [turns[Math.floor(at)], turns[Math.ceil(at)], at % 1];
  return { angle: mix(a.angle, b.angle, k), speed: mix(a.speed, b.speed, k) };
};

/** The picture in the spokes: a small town all round, its ground at the rim. Rows from the rim to the hub, 72 columns. */
export const ROWS = { count: 10, from: 102.5, step: 4.9 };
export const COLUMNS = 72;
export const GLOWS = ["#39D98A", "#FF5A4A", "#FFD23F", "#4DA3FF", "#F3F7FF", "#FF9A3C", "#2F4FA8"] as const;
const TILE = [
  // one string per column, first letter at the rim: g green, r red, y yellow, b blue, w white, o orange, n night blue, . dark
  "gwwwr...n.", "gwywrr....", "gwwwrrr.w.", "gwywrr...n", "gwwwr.....", "gog..n....", "gogg......", "gogggg..y.", "gogg....yy", "gog.....y.", "gbbbbbo...", "gbybybo.n.", "gbbbbbo..w", "gbybybo...", "gbbbbbo.n.", "g.........", "goooo...w.", "goyoor....", "gooooorr..", "gowooorrrr", "gooooorr..", "goyoor..n.", "goooo.....", "g...w.....",
] as const;
const CODES: Record<string, number> = { g: 0, r: 1, y: 2, b: 3, w: 4, o: 5, n: 6 };
export type Cell = { column: number; row: number; glow: number };
export const PICTURE: Cell[] = range(COLUMNS).flatMap((column) => [...TILE[column % TILE.length]].flatMap((c, row) => (c === "." ? [] : [{ column, row, glow: CODES[c] }])));
/** How bright each column still is (0..1): the strips came past `ago` ticks before; the eye forgets slowly, so the picture breathes and never flickers. */
export const memoryAt = (t: number, from: number) => {
  const { angle, speed } = wheelAt(t);
  const between = (2 * Math.PI) / ARMS;
  const keep = mix(28, 110, soft(t, 176, 240)); // at the end the shutter stays open and keeps all
  const glow = 0.17; // a strip lights the places just in front of it, too
  return range(COLUMNS).map((column) => {
    const back = (((angle - (column / COLUMNS) * 2 * Math.PI) % between) + between) % between;
    const ago = back / Math.max(0.004, speed);
    return Math.max(Math.exp(-ago / keep) * soft(t - ago, from, from + 26), soften(1 - (between - back) / glow) * soft(t, from, from + 26));
  });
};
/** Windows of the town over the river, switched on one after the other. */
export const litAt = (t: number, i: number) => soft(t, 6 + pick(i, "bwl") * 70, 26 + pick(i, "bwl") * 70);
