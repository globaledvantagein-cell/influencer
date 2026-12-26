import { mix } from "../vfxTools";
import { type BuildingKey, BUILDINGS } from "./pack32Landmarks";
import type { Spot } from "./pack32Map";
import { inside, type Page, rnd, soft } from "./pack32Tools";

/** Four cities on one river bank. Six places for landmarks: each building turns into the one that stands there in the next city. */
export const CITY_KEYS = ["hamburg", "berlin", "koeln", "muenchen"] as const;
export type CityKey = (typeof CITY_KEYS)[number];
export const SIGN: Record<CityKey, string> = { hamburg: "Hamburg", berlin: "Berlin", koeln: "Köln", muenchen: "München" };
/** Building, place on the bank (px on a page 1080 wide, 0 = middle), pixels per metre: what stands nearer is drawn larger. */
type Place = readonly [BuildingKey, number, number];
/** Places 0, 3 and 5 are further back, 1 and 4 are in front. */
const CITIES: Record<CityKey, Place[]> = {
  hamburg: [["nikolai", -262, 1.72], ["speicher", -405, 2.6], ["michel", -160, 2.12], ["hamburgRathaus", 60, 1.85], ["elbphilharmonie", 296, 2.7], ["speicher", 512, 2.1]],
  berlin: [["tvTower", -212, 1.03], ["brandenburgerTor", -378, 3.5], ["berlinerDom", -62, 2.4], ["rotesRathaus", 146, 2.1], ["reichstag", 366, 2.6], ["altstadt", 535, 3.1]],
  koeln: [["colonius", -458, 1.18], ["altstadt", -372, 3.3], ["grossMartin", -178, 2.75], ["dom", 62, 2.35], ["kranhaus", 398, 2.7], ["hohenzollern", 408, 2]],
  muenchen: [["olympiaturm", -446, 1.2], ["olympiadach", -372, 2.5], ["theatiner", -150, 3.15], ["frauenkirche", 34, 3.05], ["munichRathaus", 340, 2.75], ["alterPeter", 498, 2.6]],
};
/** From the back to the front; on 16:9 there is room for four, so they can be larger. */
const [ALL_PLACES, FOUR_PLACES] = [[0, 5, 3, 2, 1, 4], [0, 3, 2, 4]];

/* ------------------------------------------------------------------ on the page */
export type Stand = { name: BuildingKey; x: number; s: number };
export type Shore = { order: number[]; water: number; deep: number; isFading: boolean; high: number; stands: Record<CityKey, Stand[]>; free: (x: number) => number; sign: { x: number; y: number; k: number } };
const reachOf = (name: BuildingKey) => { const xs = BUILDINGS[name].outline.map((p) => p[0]); return [Math.min(...xs), Math.max(...xs), -Math.min(...BUILDINGS[name].outline.map((p) => p[1]))] as const; };
export const shoreOf = ({ W, H, isShort, near, sides, wordsLeft, wordsTop, isWide }: Page): Shore => {
  if (isShort) {
    const water = H - 176;
    const high = water - near - 14;
    const k = Math.min(1.12, high / 392);
    const spread = Math.max(1, Math.min(k, 1.06));
    return { order: ALL_PLACES, water, deep: H, isFading: false, high, free: () => 1, sign: { x: 214, y: H - 14, k: 1 }, stands: Object.fromEntries(CITY_KEYS.map((key) => [key, CITIES[key].map(([name, x, s]) => ({ name, x: W / 2 + x * spread, s: s * k }))])) as Record<CityKey, Stand[]> };
  }
  // 16:9: two stand left of the words, two on the right; between them the bank is flat.
  // With a long line of words the bank lies above it instead, the object in the middle, and the water fades away towards the words
  const water = isWide ? H - 84 : wordsTop - 54;
  const inner = isWide ? Math.max(150, Math.min(sides[0].right, wordsLeft - 24)) : sides[0].right;
  const high = Math.min(620, water - 160);
  const place = (list: Place[], isRight: boolean): Stand[] => {
    const all = list.map(([name, x, s]) => { const [a, b, tall] = reachOf(name); return { name, x, s, a: x + a * s, b: x + b * s, tall: tall * s }; });
    const [a, b, tall] = [Math.min(...all.map((q) => q.a)), Math.max(...all.map((q) => q.b)), Math.max(...all.map((q) => q.tall))];
    // what sticks out over the edge of the page may do so by a fifth
    const k = Math.min(1.5, (inner * 0.95) / (b - a), high / tall);
    const from = isRight ? W - inner + (inner * 0.95 - (b - a) * k) * 0.5 : inner - (b - a) * k - (inner * 0.95 - (b - a) * k) * 0.5;
    return all.map(({ name, x, s }) => ({ name, x: from + (x - a) * k, s: s * k }));
  };
  /** Three places of one side; the one that is left out keeps its number but is not drawn. */
  const sideOf = (list: Place[], [a, b]: [number, number], isRight: boolean): Stand[] => { const [one, two] = place([list[a], list[b]], isRight); return isRight ? [one, two, two] : [one, one, two]; };
  if (!isWide) {
    const free = (x: number) => soft(Math.abs(x - W / 2), W / 2 - inner - 60, W / 2 - inner + 120);
    return { order: ALL_PLACES, water, deep: wordsTop + 6, isFading: true, high, free, sign: { x: 96, y: water + 46, k: 0.62 }, stands: Object.fromEntries(CITY_KEYS.map((key) => [key, [...place(CITIES[key].slice(0, 3), false), ...place(CITIES[key].slice(3), true)]])) as Record<CityKey, Stand[]> };
  }
  const free = (x: number) => soft(Math.abs(x - W / 2), W / 2 - inner - 10, W / 2 - inner + 130);
  return { order: FOUR_PLACES, water, deep: H, isFading: false, high, free, sign: { x: Math.min(inner - 60, 250), y: H + 30, k: 0.8 }, stands: Object.fromEntries(CITY_KEYS.map((key) => [key, [...sideOf(CITIES[key], [0, 2], false), ...sideOf(CITIES[key], [3, 4], true)]])) as Record<CityKey, Stand[]> };
};

/* ------------------------------------------------------------------ the time */
export const [FIRST, EVERY] = [72, 84]; // ticks: the first change, from one change to the next
const [STEP, TURN] = [5.5, 34]; // one place after the other; how long one building takes
/** Which city turns into which, and how long ago that began. */
export const changeAt = (t: number) => {
  if (t < FIRST) return { from: null, to: CITY_KEYS[0], age: t + 12 };
  const n = Math.floor((t - FIRST) / EVERY);
  return { from: CITY_KEYS[n % 4], to: CITY_KEYS[(n + 1) % 4], age: t - FIRST - n * EVERY };
};
/** Age of the change at a place: it runs from the left to the right. */
export const ageAt = (age: number, place: number) => age - [1, 0, 2, 3, 4, 5][place] * STEP;
export const shareOf = (age: number) => soft(age, 0, TURN + 10);

/* ------------------------------------------------------------------ from one outline into the other */
const partsOf = (points: readonly Spot[]) => { let sum = 0; const at = points.map(([x, y], i) => (sum += i ? Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0)); return at.map((q) => q / sum); };
const pointAt = (points: readonly Spot[], at: number[], u: number): Spot => { let i = 1; while (i < at.length - 1 && at[i] < u) i++; const k = inside((u - at[i - 1]) / (at[i] - at[i - 1] || 1)); return [mix(points[i - 1][0], points[i][0], k), mix(points[i - 1][1], points[i][1], k)]; };
export type Pair = { from: Spot[]; to: Spot[]; u: number[] };
/** Both outlines with equally many points; every corner of either is one of them, so that at rest nothing is rounded off. Metres → pixels, the foot at 0. */
const pairOf = (a: Stand, b: Stand, isFlat: boolean): Pair => {
  const [one, two] = [BUILDINGS[a.name].outline, BUILDINGS[b.name].outline];
  const [ua, ub] = [partsOf(one), partsOf(two)];
  const u = [...new Set([...ua, ...ub, ...Array.from({ length: 49 }, (_, i) => i / 48)])].sort((p, q) => p - q);
  return { u, from: u.map((v) => { const [x, y] = pointAt(one, ua, v); return [a.x + x * a.s, isFlat ? 0 : y * a.s]; }), to: u.map((v) => { const [x, y] = pointAt(two, ub, v); return [b.x + x * b.s, y * b.s]; }) };
};
export const pairsOf = (shore: Shore) => {
  const list: Record<string, Pair[]> = { start: shore.stands[CITY_KEYS[0]].map((q) => pairOf(q, q, true)) };
  CITY_KEYS.forEach((key, i) => { const next = CITY_KEYS[(i + 1) % 4]; list[key] = shore.stands[key].map((q, n) => pairOf(q, shore.stands[next][n], false)); });
  return list;
};
/** The outline while it flows: the light runs along it, so the left foot is there first. A soft swell in the middle of the way joins the shapes. */
export const outlineAt = ({ from, to, u }: Pair, age: number): Spot[] => from.map(([x, y], i) => { const [a, b] = to[i]; const p = soft(age, 3 + u[i] * 10, TURN - 10 + u[i] * 10); return [mix(x, a, p), mix(y, b, p) * (1 - 0.1 * Math.sin(Math.PI * p))]; });

/* ------------------------------------------------------------------ the row of plain houses and the far hills */
const ROOFS = 30;
/** Roof shapes: height of the eaves and of the ridge, how steep; every city has its own. */
const HOUSE: Record<CityKey, readonly [number, number, number]> = { hamburg: [44, 26, 0.5], berlin: [62, 8, 0.12], koeln: [46, 30, 0.5], muenchen: [50, 20, 0.28] };
const HOUSE_POINTS = Object.fromEntries(CITY_KEYS.map((key) => {
  const [eave, ridge, inset] = HOUSE[key];
  return [key, Array.from({ length: ROOFS }, (_, i) => { const n = i * 7 + CITY_KEYS.indexOf(key) * 1000; const h = eave * (0.72 + 0.6 * rnd(n, "eave")); const r = ridge * (0.7 + 0.6 * rnd(n, "ridge")); return [h, h + r, inset] as const; })];
})) as Record<CityKey, (readonly [number, number, number])[]>;
export const HOUSE_COLORS: Record<CityKey, readonly [string, string]> = { hamburg: ["#D79A8C", "#B77768"], berlin: ["#E3D3BC", "#B9A78F"], koeln: ["#EBC9A6", "#BB8F78"], muenchen: ["#F1DDAE", "#D08A72"] };
/** The houses as one outline (px over the water) and their roofs. */
export const housesAt = (from: CityKey | null, to: CityKey, age: number, W: number, shore: Shore) => {
  const wide = (W + 120) / ROOFS;
  let [walls, roofs] = ["", ""];
  for (let i = 0; i < ROOFS; i++) {
    const x = -60 + i * wide;
    const k = shore.free(x + wide / 2) * Math.min(1.1, shore.high / 380);
    const p = soft(age, (x / W) * 26, (x / W) * 26 + TURN);
    const [a, b] = [from ? HOUSE_POINTS[from][i] : [0, 0, 0.3], HOUSE_POINTS[to][i]];
    const [eave, ridge, inset] = [mix(a[0], b[0], p) * k, mix(a[1], b[1], p) * k, mix(a[2], b[2], p) * wide];
    if (ridge < 0.5) continue;
    const y = (v: number) => (shore.water - v).toFixed(1);
    walls += `M${x.toFixed(1)} ${y(0)}V${y(eave)}H${(x + wide).toFixed(1)}V${y(0)}Z`;
    roofs += `M${(x - 1.5).toFixed(1)} ${y(eave)}L${(x + inset).toFixed(1)} ${y(ridge)}L${(x + wide - inset).toFixed(1)} ${y(ridge)}L${(x + wide + 1.5).toFixed(1)} ${y(eave)}Z`;
  }
  return { walls, roofs };
};
/** The land behind: cranes and flat land, flat land, soft hills, the Alps. Height in px at a place 0 to 1. */
const wavy = (u: number, n: number) => 0.5 + 0.28 * Math.sin(u * 9 + n) + 0.22 * Math.sin(u * 23 + n * 2.1);
const FAR: Record<CityKey, (u: number) => number> = {
  hamburg: (u) => 58 + 14 * wavy(u, 1),
  berlin: (u) => 66 + 12 * wavy(u, 4),
  koeln: (u) => 70 + 62 * wavy(u * 0.7, 2.4),
  muenchen: (u) => 96 + 120 * Math.abs(((u * 6.3 + 0.3) % 1) - 0.5) * (0.6 + 0.5 * wavy(u * 0.6, 3)) * 2 + 34 * Math.abs(((u * 17.3) % 1) - 0.5) * 2,
};
export const farAt = (from: CityKey | null, to: CityKey, age: number, W: number, shore: Shore) => {
  const many = 120;
  let d = `M-40 ${shore.water}`;
  for (let i = 0; i <= many; i++) {
    const u = i / many;
    const x = -40 + u * (W + 80);
    const p = soft(age, u * 24, u * 24 + TURN + 6);
    d += `L${x.toFixed(1)} ${(shore.water - mix(from ? FAR[from](u) : 0, FAR[to](u), p) * shore.free(x) * Math.min(1.15, shore.high / 380)).toFixed(1)}`;
  }
  return `${d}L${W + 40} ${shore.water}Z`;
};
/** How much of the picture is Munich: the snow on the far mountains. */
export const shareOfCity = (key: CityKey, from: CityKey | null, to: CityKey, age: number) => (from === key ? 1 - shareOf(age) : 0) + (to === key ? shareOf(age) : 0);
