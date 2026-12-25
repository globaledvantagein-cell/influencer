import { mix, pick, ramp, range } from "../vfxTools";
import { n1, poly, type Spot, springAt } from "./pack15Page";
import { soft } from "./packTiming";

/**
 * One summer day on a sundial, with a garden round it that keeps time as well.
 *  - The sun runs on its real path for 51° north on the longest day; we look south, so it comes up on the left. The edge of
 *    the gnomon points to the pole, therefore its shadow lies on the hour lines tan(line) = sin(latitude) · tan(hour angle).
 *  - Linnaeus listed flowers that open at fixed hours. Here every bed opens when the shadow points at it, and the ones that
 *    close after noon in his list (cat's-ear, wild pink, ice plant) do so.
 *  - Young sunflowers turn after the sun; they follow a little late.
 * Ground coordinates: east, north, up in units of the garden, the middle of the dial is 0/0.
 */
const RAD = Math.PI / 180;
const [LATITUDE, DECLINATION] = [51 * RAD, 23.4 * RAD];
export const FIRST = 5.6;
const LAST = 18.7;
export const HOURS = range(13).map((i) => i + 6);

/** Time of day: starts and stops gently, in between every hour lasts the same. */
const [DAWN, DUSK, SOFT] = [24, 262, 26];
export const hourAt = (t: number) => {
  const age = Math.min(DUSK, Math.max(DAWN, t)) - DAWN;
  const long = DUSK - DAWN;
  const run = age < SOFT ? age ** 2 / (2 * SOFT) : age > long - SOFT ? long - SOFT - (long - age) ** 2 / (2 * SOFT) : age - SOFT / 2;
  return mix(FIRST, LAST, run / (long - SOFT));
};
/** Frame at which it is `hour` o'clock. */
export const frameOf = (hour: number) => { let [a, b] = [DAWN, DUSK]; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (hourAt(m) < hour) a = m; else b = m; } return a; };

/** Direction to the sun: east, north, up. */
export const sunAt = (hour: number) => {
  const h = (hour - 12) * 15 * RAD;
  return { east: -Math.cos(DECLINATION) * Math.sin(h), north: Math.cos(LATITUDE) * Math.sin(DECLINATION) - Math.sin(LATITUDE) * Math.cos(DECLINATION) * Math.cos(h), up: Math.sin(LATITUDE) * Math.sin(DECLINATION) + Math.cos(LATITUDE) * Math.cos(DECLINATION) * Math.cos(h) };
};
/** Where the sun stands in the picture: `far` = half the width of its way, y between the horizon and the top of the way. */
export const sunSpot = (hour: number, far: number, low: number, high: number): Spot => {
  const [up, least, most] = [sunAt(hour).up, sunAt(FIRST).up, sunAt(12).up];
  return [100 + (far * (hour - 12)) / (LAST - 12), mix(low, high, (up - least) / (most - least))];
};

/* ---------------------------------------------------------------- the ground plan */
const YAW = 15 * RAD;
export const TILT = 0.38;
/** A point of the garden in the picture; south is away from us. */
export const seen = (east: number, north: number, up = 0): Spot => [-east * Math.cos(YAW) + north * Math.sin(YAW), (north * Math.cos(YAW) + east * Math.sin(YAW)) * TILT - up * 0.93];
export const DIAL = 66;
export const PLINTH = 22;
export const FOOT = -24; // north of the middle, where the sloping edge of the gnomon meets the plate
export const BASE = 42;
export const HIGH = BASE * Math.tan(LATITUDE);
/** The hour line in the direction of `hour`, from the foot of the gnomon to a circle of radius `r` round the middle. */
export const onLine = (hour: number, r: number): Spot => {
  const h = (hour - 12) * 15 * RAD;
  const a = Math.atan2(Math.sin(LATITUDE) * Math.sin(h), Math.cos(h));
  const [e, n] = [Math.sin(a), Math.cos(a)];
  const far = -FOOT * n + Math.sqrt(r * r - (FOOT * e) ** 2);
  return [e * far, FOOT + n * far];
};
const clipTo = ([ax, ay]: Spot, [bx, by]: Spot, r: number): Spot => {
  if (Math.hypot(bx, by) <= r) return [bx, by];
  const [dx, dy] = [bx - ax, by - ay];
  const [a, b, c] = [dx * dx + dy * dy, ax * dx + ay * dy, ax * ax + ay * ay - r * r];
  const k = (-b + Math.sqrt(b * b - a * c)) / a;
  return [ax + dx * k, ay + dy * k];
};
/** Outline of the gnomon's shadow on the plate. */
export const shadowAt = (hour: number): Spot[] => {
  const { east, north, up } = sunAt(hour);
  const tip: Spot = [(-east / up) * HIGH, FOOT + BASE - (north / up) * HIGH];
  const [foot, front]: Spot[] = [[0, FOOT], [0, FOOT + BASE]];
  return [foot, clipTo(foot, tip, DIAL - 4), clipTo(front, tip, DIAL - 4), front].map(([e, n]) => seen(e, n, PLINTH));
};

/* ---------------------------------------------------------------- the beds */
/** `petals`, width of a petal, colours; `closes`: hour at which the flower shuts again. */
export type Kind = { petals: number; wide: number; r: number; tone: string; dark: string; heart: string; high: number; closes?: number };
const KINDS: Kind[] = [
  { petals: 11, wide: 0.34, r: 7.4, tone: "#FFC62E", dark: "#D98A12", heart: "#E88A1A", high: 20, closes: 16.5 }, // cat's-ear, 6
  { petals: 6, wide: 0.42, r: 8.2, tone: "#FFFFFF", dark: "#AEBBD3", heart: "#F5B82E", high: 24 }, // St Bernard's lily, 7
  { petals: 5, wide: 0.86, r: 6.8, tone: "#F0512F", dark: "#B12E18", heart: "#7A2350", high: 16 }, // scarlet pimpernel, 8
  { petals: 5, wide: 0.8, r: 7.6, tone: "#F58FB4", dark: "#C5527F", heart: "#FFF3C9", high: 20, closes: 14.5 }, // pink, 9
  { petals: 13, wide: 0.24, r: 8.4, tone: "#C43FA6", dark: "#8A2478", heart: "#FFE16B", high: 16, closes: 15.6 }, // ice plant, 10
  { petals: 6, wide: 0.5, r: 8, tone: "#FFFDF2", dark: "#8DBB7C", heart: "#9CCB62", high: 18 }, // star of Bethlehem, 11
  { petals: 11, wide: 0.42, r: 9.2, tone: "#3E7BEB", dark: "#1C4DA8", heart: "#FFFFFF", high: 24 },
  { petals: 8, wide: 0.55, r: 8.4, tone: "#FF8A2B", dark: "#C9560B", heart: "#6B2A12", high: 20 },
  { petals: 5, wide: 0.9, r: 7.8, tone: "#8D6BE8", dark: "#5638AE", heart: "#FFD84D", high: 20 },
  { petals: 11, wide: 0.34, r: 8.4, tone: "#FFFFFF", dark: "#B7C1D6", heart: "#FFC62E", high: 22 },
  { petals: 5, wide: 0.84, r: 7.8, tone: "#E8447E", dark: "#A81F53", heart: "#FFF0B0", high: 22 },
  { petals: 6, wide: 0.6, r: 8.8, tone: "#6FC3F2", dark: "#2F83BC", heart: "#FFF7D1", high: 24 },
  { petals: 4, wide: 1, r: 9, tone: "#FFE45C", dark: "#D3A514", heart: "#E7B81F", high: 26 }, // evening primrose, 18
];
export type Bloom = { x: number; y: number; up: number; r: number; at: number; tilt: number };
export type Bed = { hour: number; kind: Kind; plot: Spot[]; stone: Spot; blooms: Bloom[] };
export const [INNER, OUTER] = [84, 146];
let beds: Bed[] | undefined;
export const bedsOf = () => (beds ??= HOURS.map((hour, i) => {
  const side = (a: number, r: number) => { const [e, n] = onLine(a, r); return seen(e, n); };
  const edge = (from: number, to: number, r: number) => range(6).map((q) => side(mix(from, to, q / 5), r));
  const kind = KINDS[i];
  const blooms = range(5).map((n): Bloom => {
    const r = [100, 100, 119, 136, 136][n];
    const [x, y] = side(hour + [-0.22, 0.22, 0, -0.24, 0.24][n] + 0.07 * (pick(i * 9 + n, "bed-a") - 0.5), r + 8 * (pick(i * 9 + n, "bed-r") - 0.5));
    return { x, y, up: kind.high * mix(0.72, 1.12, pick(i * 9 + n, "bed-h")), r: kind.r * mix(1.2, 1.5, pick(i * 9 + n, "bed-s")), at: 9 * pick(i * 9 + n, "bed-t"), tilt: mix(-0.35, 0.35, pick(i * 9 + n, "bed-w")) };
  }).sort((a, b) => a.y - b.y);
  return { hour, kind, plot: [...edge(hour - 0.44, hour + 0.44, INNER), ...edge(hour + 0.44, hour - 0.44, OUTER)], stone: side(hour, INNER - 7), blooms };
}));
/** 0 = bud, 1 = open. */
export const openAt = ({ hour, kind }: Bed, { at }: Bloom, t: number) => springAt(t - frameOf(hour) + 9 - at, 0.12) - (kind.closes ? 0.9 * soft(hourAt(t), kind.closes, kind.closes + 2.2) : 0);
/** One flower head: closed, all petals stand together; open, they lie in a flat ring. `share` = how much of a petal is drawn. */
export const petalsOf = (x: number, y: number, r: number, { petals, wide }: Kind, open: number, tilt: number, share = 1) => range(petals).map((i) => {
  const round = ((i + 0.5) / petals) * 2 - 1; // -1 ... 1 round the flower from the back
  const a = tilt + round * Math.PI * mix(0.09, 1, open);
  const long = r * mix(1.05, 1, open) * share;
  const w = r * wide * mix(0.36, 0.62, open);
  const [dx, dy] = [Math.sin(a), -Math.cos(a) * mix(1, 0.74, open)];
  const [tx, ty] = [x + dx * long, y + dy * long];
  const [nx, ny] = [-dy * w, dx * w * 0.8];
  const [mx, my] = [x + dx * long * 0.66, y + dy * long * 0.66];
  return `M${n1(x)} ${n1(y)}Q${n1(mx + nx * 1.35)} ${n1(my + ny * 1.35)} ${n1(tx + nx * 0.3)} ${n1(ty + ny * 0.3)}L${n1(tx - nx * 0.3)} ${n1(ty - ny * 0.3)}Q${n1(mx - nx * 1.35)} ${n1(my - ny * 1.35)} ${n1(x)} ${n1(y)}Z`;
}).join("");
export const plotOf = (bed: Bed) => poly(bed.plot);

/* ---------------------------------------------------------------- clouds and bees */
export type Cloud = { x: number; y: number; k: number };
export const cloudsAt = (t: number, far: number, top: number): Cloud[] => [{ x: 100 - far * 0.74 + t * 0.09, y: top + 48, k: 0.92 }, { x: 100 + far * 0.6 + t * 0.07, y: top + 32, k: 0.74 }];
/** Share of the sun that shines past the clouds. */
export const brightAt = ([x, y]: Spot, clouds: Cloud[]) => clouds.reduce((k, cloud) => k * (1 - 0.72 * Math.exp(-(((x - cloud.x) / 17) ** 2) - ((y - cloud.y + 4) / 24) ** 2)), 1);
/** A closed flight from flower to flower: quick start, soft landing, a while on every flower. */
const LEG = 86;
/** Which way a bee looks, -1 ... 1: it turns round softly when it leaves a flower. */
export const beeLook = (stops: readonly Spot[], t: number, i: number) => {
  const time = Math.max(0, t) / LEG + i * 0.37;
  const n = Math.floor(time);
  const side = (q: number) => (stops[(q + 1) % stops.length][0] < stops[q % stops.length][0] ? -1 : 1);
  return mix(n > 0 ? side(n - 1) : side(n), side(n), soft(time - n, 0, 0.24));
};
export const beeAt = (stops: readonly Spot[], t: number, i: number): Spot => {
  const time = Math.max(0, t) / LEG + i * 0.37;
  const n = Math.floor(time);
  const raw = Math.min(1, (time - n) / 0.7);
  const s = raw * raw * raw * (10 - 15 * raw + 6 * raw * raw);
  const [a, b] = [stops[n % stops.length], stops[(n + 1) % stops.length]];
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const bend = Math.sin(Math.PI * s) * (n % 2 ? 1 : -1) * Math.min(14, 0.25 * far);
  const loop = 5 * Math.sin(Math.PI * s) * Math.sin(Math.PI * 4 * s);
  return [mix(a[0], b[0], s) - ((b[1] - a[1]) / far) * bend + 1.2 * Math.sin(t * 0.12 + i * 2), mix(a[1], b[1], s) + ((b[0] - a[0]) / far) * bend + loop + Math.sin(t * 0.16 + i)];
};
/** A butterfly comes in fluttering, sits on the gnomon at noon, opens and shuts its wings slowly, and leaves again. */
export const butterflyAt = (t: number, seat: Spot, from: Spot, to: Spot): { at: Spot; wing: number; seen: number } | undefined => {
  const [land, leave] = [frameOf(11), frameOf(14.6)];
  const [coming, going] = [ramp(t, land - 84, land), ramp(t, leave, leave + 96)];
  if (coming <= 0 || going >= 1) return undefined;
  const s = going > 0 ? soft(going, 0, 1) : soft(coming ** 0.85, 0, 1);
  const [a, b] = going > 0 ? [seat, to] : [from, seat];
  const air = Math.sin(Math.PI * s) ** 2;
  const rest = soft(t, land - 16, land + 8) * (1 - soft(t, leave - 8, leave + 14));
  return {
    at: [mix(a[0], b[0], s) + air * 7 * Math.sin(t / 12), mix(a[1], b[1], s) - air * (14 + 8 * Math.sin(t / 9))],
    wing: mix(0.55 + 0.45 * Math.sin(t * 0.42), 0.62 + 0.38 * Math.sin((t - land) / 12), rest),
    seen: soft(coming, 0, 0.28) * (1 - soft(going, 0.7, 1)),
  };
};
