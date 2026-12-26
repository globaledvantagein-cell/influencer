import { type LegKey, LEGS, type Spot, type StationKey, STATIONS } from "./pack32Map";
import { inside, rnd, soft } from "./pack32Tools";

/** The railway: which line reaches which city when, and where every train is at any moment. */
const lengthOf = (points: readonly Spot[]) => points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);
type Leg = { key: LegKey; from: StationKey; to: StationKey; points: Spot[]; long: number };
const LEG_LIST: Leg[] = (Object.keys(LEGS) as LegKey[]).map((key) => { const [from, to] = key.split("-") as [StationKey, StationKey]; return { key, from, to, points: LEGS[key], long: lengthOf(LEGS[key]) }; });
/** The light starts in three cities at once and runs along the tracks. */
const [WAKE, PACE] = [16, 1.25]; // ticks, ticks per map unit
export const REACHED = (() => {
  const at = Object.fromEntries((Object.keys(STATIONS) as StationKey[]).map((k) => [k, Infinity])) as Record<StationKey, number>;
  [at.berlin, at.koeln, at.muenchen] = [WAKE, WAKE + 5, WAKE + 10];
  for (let n = 0; n < 40; n++) for (const { from, to, long } of LEG_LIST) { at[to] = Math.min(at[to], at[from] + long * PACE); at[from] = Math.min(at[from], at[to] + long * PACE); }
  return at;
})();
/** Every line with the end where the light comes in first. */
export const TRACKS = LEG_LIST.map((leg) => {
  const start = Math.min(REACHED[leg.from], REACHED[leg.to]);
  return { key: leg.key, points: REACHED[leg.to] < REACHED[leg.from] ? [...leg.points].reverse() : leg.points, start, end: start + leg.long * PACE };
});
export const LIT = Math.max(...TRACKS.map((q) => q.end));

/** Lines as they really run (long distance and regional). */
const ROUTES: StationKey[][] = [
  ["hamburg", "hannover", "goettingen", "kassel", "fulda", "frankfurt", "mannheim", "stuttgart", "ulm", "augsburg", "muenchen"],
  ["hamburg", "berlin", "halle", "erfurt", "nuernberg", "muenchen"],
  ["berlin", "wolfsburg", "hannover", "bielefeld", "dortmund", "essen", "duesseldorf", "koeln"],
  ["koeln", "frankfurt", "wuerzburg", "nuernberg", "regensburg", "passau"],
  ["kiel", "hamburg", "bremen", "osnabrueck", "muenster", "dortmund", "essen", "duesseldorf", "koeln", "koblenz", "frankfurt"],
  ["frankfurt", "fulda", "erfurt", "leipzig", "dresden", "goerlitz"],
  ["rostock", "berlin", "dresden"],
  ["basel", "freiburg", "karlsruhe", "mannheim", "frankfurt", "koeln", "duesseldorf"],
  ["emden", "bremen", "hannover", "magdeburg", "leipzig", "dresden"],
  ["saarbruecken", "mannheim", "stuttgart", "nuernberg", "hof", "leipzig"],
  ["lindau", "muenchen", "salzburg"],
  ["trier", "koblenz", "koeln", "duesseldorf"],
  ["stralsund", "berlin", "cottbus"],
  ["konstanz", "stuttgart", "mannheim"],
  ["flensburg", "hamburg", "luebeck"],
];
export const FIRST_ROUTE = ROUTES[0];
const [SPEED, STOP] = [0.36, 20]; // map units per tick, ticks in a station
type Hop = { from: number; to: number; start: number; end: number };
export type Train = { n: number; stops: StationKey[]; points: Spot[]; far: number[]; hops: Hop[]; round: number; shift: number; tone: string };
const legBetween = (a: StationKey, b: StationKey) => {
  const leg = LEG_LIST.find((q) => (q.from === a && q.to === b) || (q.from === b && q.to === a));
  if (!leg) throw new Error(`no line from ${a} to ${b}`);
  return leg.from === a ? leg.points : [...leg.points].reverse();
};
const trainOf = (stops: StationKey[], n: number, shift: number): Train => {
  const points: Spot[] = [];
  const at = [0]; // where along the way each station lies
  stops.slice(1).forEach((to, i) => { points.push(...legBetween(stops[i], to).slice(points.length ? 1 : 0)); at.push(lengthOf(points)); });
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const hops: Hop[] = [];
  let clock = STOP;
  const go = (from: number, to: number) => { const long = Math.max(26, Math.abs(to - from) / SPEED + 12); hops.push({ from, to, start: clock, end: clock + long }); clock += long + STOP; };
  for (let i = 1; i < at.length; i++) go(at[i - 1], at[i]);
  for (let i = at.length - 1; i > 0; i--) go(at[i], at[i - 1]);
  return { n, stops, points, far, hops, round: clock - STOP, shift, tone: ["#FFD777", "#FFFFFF", "#FFC45A", "#D9ECFF"][n % 4] };
};
export const TRAINS: Train[] = ROUTES.flatMap((stops, i) => {
  const one = trainOf(stops, i, i === 0 ? 0 : rnd(i, "shift") * 900);
  return stops.length > 3 ? [one, { ...one, n: i + 20, shift: one.shift + one.round * 0.47, tone: "#FFFFFF" }] : [one];
});
export const TRAIN_START = 46;
/** Soft away, steady, soft in. */
const drive = (u: number) => { const e = 0.24; const v = 1 / (1 - e); return u < e ? (v * u * u) / (2 * e) : u > 1 - e ? 1 - (v * (1 - u) ** 2) / (2 * e) : v * (u - e / 2); };
const timeOf = (train: Train, t: number) => (Math.max(0, t - TRAIN_START) + train.shift) % train.round;
/** Where the head of a train is along its way, and which way it goes (it turns softly at the end of its line). */
export const runOf = (train: Train, t: number) => {
  const now = timeOf(train, t);
  const found = train.hops.findIndex((hop) => now < hop.end + STOP);
  const i = found < 0 ? 0 : found;
  const hop = train.hops[i];
  const next = train.hops[(i + 1) % train.hops.length];
  const [way, then] = [Math.sign(hop.to - hop.from), Math.sign(next.to - next.from)];
  // the first stop is also the last one: there it turns too
  const turned = now < hop.start ? way * (2 * soft(now, 0, STOP - 2) - 1) : way + (then - way) * soft(now, hop.end + 2, hop.end + STOP);
  return { at: hop.from + (hop.to - hop.from) * drive(inside((now - hop.start) / (hop.end - hop.start))), way: turned };
};
/** How brightly a station shines because a train stands in it. */
export const glowOf = (train: Train, t: number): { station: StationKey; glow: number; age: number }[] => {
  if (t < TRAIN_START) return [];
  const now = timeOf(train, t);
  const many = train.stops.length;
  return train.hops.flatMap((hop, i) => {
    const age = (now - hop.end + 8 + train.round) % train.round;
    return age > 0 && age < 62 ? [{ station: train.stops[i < many - 1 ? i + 1 : 2 * (many - 1) - i - 1], glow: soft(t, TRAIN_START, TRAIN_START + 16) * soft(age, 0, 14) * (1 - soft(age, 26, 62)), age }] : [];
  });
};
export const spotAt = ({ points, far }: Pick<Train, "points" | "far">, at: number): Spot => {
  const d = inside(at, 0, far[far.length - 1]);
  let [low, high] = [0, far.length - 1];
  while (high - low > 1) { const mid = (low + high) >> 1; if (far[mid] <= d) low = mid; else high = mid; }
  const k = (d - far[low]) / (far[high] - far[low] || 1);
  return [points[low][0] + (points[high][0] - points[low][0]) * k, points[low][1] + (points[high][1] - points[low][1]) * k];
};
