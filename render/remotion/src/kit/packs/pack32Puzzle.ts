import { mix } from "../vfxTools";
import type { BuildingKey } from "./pack32Landmarks";
import { type Spot, STATES, type StateKey } from "./pack32Map";
import { between, hump, n1, rnd, type Seen, soft } from "./pack32Tools";

/** The 16 states as thick pieces: where each lies, how it flies in, how it looks from the camera. Everything in map units, z = height above the table. */
export const THICK = 3.3;
/** Drawn from the back to the front: a piece hides the walls of the one behind it. A state inside another one comes after it. */
const ORDER: StateKey[] = ["sh", "hh", "mv", "ni", "hb", "bb", "be", "st", "nw", "sn", "th", "he", "rp", "sl", "bw", "by"];
/** Four neighbours never have the same colour: [top, top in the light, wall]. */
const TONES = { blue: ["#86B3F9", "#B4D0FD", "#3F73C9"], yellow: ["#FFD26B", "#FFE7A9", "#C9901F"], red: ["#F3907F", "#FBBFB3", "#B84F42"], green: ["#83CFA2", "#B6E6C8", "#3F9166"], cream: ["#F8EBD0", "#FFF9EC", "#C2AA80"] } as const;
export type Tone = readonly [string, string, string];
const COLOR: Record<StateKey, keyof typeof TONES> = { sh: "blue", hh: "red", mv: "green", ni: "yellow", hb: "blue", bb: "blue", be: "red", st: "cream", nw: "blue", sn: "green", th: "red", he: "green", rp: "red", sl: "yellow", bw: "yellow", by: "blue" };
export const NAMES: Partial<Record<StateKey, string>> = { sh: "SCHLESWIG-HOLSTEIN", hh: "HAMBURG", mv: "MECKLENBURG-VORPOMMERN", ni: "NIEDERSACHSEN", be: "BERLIN", nw: "NORDRHEIN-WESTFALEN", sn: "SACHSEN", th: "THÜRINGEN", he: "HESSEN", rp: "RHEINLAND-PFALZ", bw: "BADEN-WÜRTTEMBERG", by: "BAYERN" };

export type Piece = { key: StateKey; order: number; tone: Tone; rings: { isHole: boolean; points: Spot[] }[]; middle: Spot; wide: number; high: number; launch: number; from: readonly [number, number, number]; above: number; n: number; spin: readonly [number, number, number] };
/** One after the other from the outside; Berlin closes the last gap. */
const LAUNCH: StateKey[] = ["by", "ni", "sh", "bw", "nw", "mv", "bb", "rp", "st", "he", "sn", "th", "hh", "sl", "hb", "be"];
export const FLIGHT = 46;
export const PIECES: Piece[] = ORDER.map((key, order) => {
  const rings = STATES.find((s) => s.key === key)!.rings;
  const all = rings[0].points;
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const middle: Spot = [(x0 + x1) / 2, (y0 + y1) / 2];
  const n = LAUNCH.indexOf(key);
  const isLast = key === "be";
  const side = isLast ? 1 : middle[0] < -4 ? -1 : middle[0] > 6 ? 1 : n % 2 ? 1 : -1;
  const spin = [between(n, "rx", 0.35, 0.75) * (rnd(n, "sx") < 0.5 ? -1 : 1), between(n, "ry", 0.3, 0.7) * side, between(n, "rz", 0.7, 1.5) * -side] as const;
  return { key, order, tone: TONES[COLOR[key]], rings, middle, wide: x1 - x0, high: y1 - y0, launch: isLast ? 62 : n * 3.2, from: [side * between(n, "fx", 78, 104), mix(middle[1], 34, 0.72) + between(n, "fy", -8, 12), between(n, "fz", 6, 26)], above: Math.min(isLast ? 15 : 17, (middle[1] + 47) * 0.42 + 4), n, spin };
});
export const landingOf = (piece: Piece) => piece.launch + FLIGHT;
export const BUILT = Math.max(...PIECES.map(landingOf));

/** Lifted for a moment, one after the other, for ever. */
export const SHOWN: StateKey[] = ["by", "nw", "be", "sn", "hh", "he", "bw", "ni", "th", "sh", "rp", "mv"];
export const EVERY = 96;
export const SHOW_FROM = BUILT + 4;
export const showAt = (t: number) => {
  const age = t - SHOW_FROM;
  if (age < 0) return { key: null, before: null, age: 0, lift: 0 };
  const [own, n] = [age % EVERY, Math.floor(age / EVERY)];
  return { key: SHOWN[n % SHOWN.length], before: n ? SHOWN[(n - 1) % SHOWN.length] : null, age: own, lift: soft(own, 0, 26) * (1 - soft(own, 62, 90)) };
};

/** 16:9: how far away the pieces wait (map units), how big that place is, and the height at which they pass behind the object. */
export type Route = { dx: number; wide: number; high: number; lane: number };
export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number };
/** Where a piece is: a wide arc from the side, over its place, then straight down into the gap. */
export const poseAt = ({ launch, from, above, middle, spin, n }: Piece, t: number, lift = 0, route?: Route): Pose | null => {
  if (route) {
    // 16:9: all pieces float on the other side first and go over behind the object, above the words
    if (t <= 0) return null;
    const p = soft(t, launch + 2, launch + FLIGHT + 8);
    const [v, wait] = [1 - p, (1 - soft(t, 0, 34 + (n % 5) * 4)) * 100];
    const at = (a: number, b: number, c: number, d: number) => v * v * v * a + 3 * v * v * p * b + 3 * v * p * p * c + p * p * p * d;
    const [col, row] = [(n % 3) - 1, Math.floor(n / 3) - 2.4];
    const [x, y] = [route.dx + col * route.wide * 0.27 + between(n, "lx", -3, 3) + wait + 1.4 * Math.sin(t * 0.03 + n), row * route.high * 0.17 + between(n, "ly", -4, 4) + 1.8 * Math.sin(t * 0.041 + n * 2)];
    const turn = v ** 1.2;
    return { x: at(x, route.dx * 0.62, route.dx * 0.26, middle[0]), y: at(y, route.lane * 1.35, route.lane * 1.35, middle[1]), z: 16 * v + 10 * hump(p, 1) + lift * 3.4, rx: spin[0] * turn * (0.7 + 0.2 * Math.sin(t * 0.027 + n)), ry: spin[1] * turn * (0.7 + 0.2 * Math.sin(t * 0.021 + n * 3)), rz: spin[2] * turn * (0.75 + 0.15 * Math.sin(t * 0.017 + n)) };
  }
  if (t <= launch) return null;
  const p = soft(t, launch - 7, launch + FLIGHT); // it is already on its way when it comes into the picture
  const v = 1 - p;
  const at = (a: number, b: number, c: number, d: number) => v * v * v * a + 3 * v * v * p * b + 3 * v * p * p * c + p * p * p * d;
  const turn = v ** 1.25;
  return { x: at(from[0], from[0] * 0.55, middle[0], middle[0]), y: at(from[1], mix(from[1], middle[1], 0.4), middle[1], middle[1]), z: at(from[2], above * 1.2, above, 0) + lift * 3.4, rx: spin[0] * turn, ry: spin[1] * turn, rz: spin[2] * turn };
};
/** The corners of a piece in space; `big` makes it larger than its place on the map. */
const placed = (piece: Piece, { x, y, z, rx, ry, rz }: Pose, big: number) => {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  const isFlat = Math.abs(rx) + Math.abs(ry) + Math.abs(rz) < 1e-5;
  return ([px, py]: Spot, h: number): readonly [number, number, number] => {
    const [a, b] = [(px - piece.middle[0]) * big, (py - piece.middle[1]) * big];
    if (isFlat) return [x + a, y + b, z + h];
    const [a1, b1] = [a * cz - b * sz, a * sz + b * cz];
    const [b2, c2] = [b1 * cx - h * sx, b1 * sx + h * cx];
    return [x + a1 * cy + c2 * sy, y + b2, z - a1 * sy + c2 * cy];
  };
};
export type PieceShape = { top: string; walls: [string, string, string]; rim: string; shadow: string };
/** The paths of a piece as the camera sees it: its top, its walls in three brightnesses, the edges that catch the light, its shadow on the table. */
export const shapeOf = (piece: Piece, pose: Pose, look: Seen, { big = 1, thick = THICK, hasShadow = true } = {}): PieceShape => {
  const at = placed(piece, pose, big);
  let [top, rim, shadow] = ["", "", ""];
  const walls: [string, string, string] = ["", "", ""];
  for (const { points, isHole } of piece.rings) {
    const upper = points.map((p) => look(...at(p, thick)));
    const lower = points.map((p) => look(...at(p, 0)));
    top += `M${upper.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Z`;
    if (hasShadow && !isHole) shadow += `M${points.map((p) => { const [x, y, z] = at(p, 0); const [a, b] = look(x + 0.8 + z * 0.3, y + 1.5 + z * 0.42, 0); return `${n1(a)} ${n1(b)}`; }).join("L")}Z`;
    let area = 0;
    for (let i = 0; i < upper.length; i++) { const [a, b] = [upper[i], upper[(i + 1) % upper.length]]; area += a[0] * b[1] - b[0] * a[1]; }
    const way = Math.sign(area) * (isHole ? -1 : 1);
    let isOn = false;
    for (let i = 0; i < upper.length; i++) {
      const j = (i + 1) % upper.length;
      const [a, b, c, d] = [upper[i], upper[j], lower[j], lower[i]];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [(way * (b[1] - a[1])) / length, (way * (a[0] - b[0])) / length]; // out of the piece
      const isSeen = nx * (d[0] - a[0] + c[0] - b[0]) + ny * (d[1] - a[1] + c[1] - b[1]) > 0;
      if (isSeen) walls[nx < -0.42 ? 0 : nx > 0.45 ? 2 : 1] += `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}L${n1(c[0])} ${n1(c[1])}L${n1(d[0])} ${n1(d[1])}Z`;
      const isLit = !isHole && nx * -0.62 + ny * -0.78 > 0.35;
      if (isLit) rim += `${isOn ? "" : `M${n1(a[0] - nx * 3)} ${n1(a[1] - ny * 3)}`}L${n1(b[0] - nx * 3)} ${n1(b[1] - ny * 3)}`;
      isOn = isLit;
    }
  }
  return { top, walls, rim, shadow };
};

/** What grows out of the states: place on the map, height in map units. */
export type Mark = { name: BuildingKey; state: StateKey; at: Spot; high: number; late?: number };
export const MARKS: Mark[] = [
  { name: "lighthouse", state: "sh", at: [-11.4, -35.6], high: 9.6 },
  { name: "elbphilharmonie", state: "hh", at: [-3.2, -26.2], high: 7.2 },
  { name: "windmill", state: "ni", at: [-20.5, -20], high: 7.4 },
  { name: "tvTower", state: "be", at: [23.4, -14.2], high: 17.5 },
  { name: "brandenburgerTor", state: "be", at: [18.4, -12.4], high: 4.7, late: 8 },
  { name: "dom", state: "nw", at: [-24.2, 4.6], high: 12.6 },
  { name: "wartburg", state: "th", at: [1.6, 4.4], high: 5.6 },
  { name: "cityHochhaus", state: "sn", at: [14.2, 0.6], high: 7.8 },
  { name: "dresden", state: "sn", at: [24.2, 3.4], high: 8.6, late: 8 },
  { name: "frankfurt", state: "he", at: [-12.6, 13.6], high: 11 },
  { name: "porta", state: "rp", at: [-26.4, 17.4], high: 4.4 },
  { name: "blackForest", state: "bw", at: [-15.6, 33.2], high: 4.8 },
  { name: "frauenkirche", state: "by", at: [9.4, 34.6], high: 11 },
  { name: "neuschwanstein", state: "by", at: [-1.4, 43], high: 7.2, late: 8 },
  { name: "alps", state: "by", at: [12.6, 44.6], high: 5.8, late: 14 },
];
/** Woods: Harz, Lüneburg Heath, Black Forest, Bavarian Forest, Spessart, Thuringian Forest, Spreewald, Sauerland, Müritz. */
export const FIRS: { state: StateKey; at: Spot }[] = ([["st", 2, -5.5], ["st", 4.4, -6.6], ["st", 6.4, -4.4], ["ni", -1.6, -19], ["ni", 1.2, -17.6], ["ni", -1.8, -12], ["bw", -20.4, 35.6], ["bw", -21, 31], ["bw", -9.8, 34.4], ["by", 21.4, 25.6], ["by", 23.8, 28.4], ["by", 18.6, 23.4], ["by", 2.6, 15.8], ["by", -1.6, 14.6], ["th", 7.4, 8], ["bb", 27.4, -6.2], ["bb", 25, -4.8], ["bb", 14.6, -20.6], ["nw", -17.2, -1.8], ["nw", -15.4, 0.2], ["mv", 15.8, -26.4], ["mv", 18.4, -25.2], ["he", -10.6, 2.4], ["rp", -23.4, 12.8]] as const).map(([state, x, y]) => ({ state, at: [x, y] }));

export const growthOf = (piece: Piece, t: number, late = 0) => soft(t, Math.max(landingOf(piece) + 2, 66) + late, Math.max(landingOf(piece) + 2, 66) + late + 30);
export const flashOf = (piece: Piece, t: number) => hump(t - landingOf(piece) + 12, 40);
export const isFlying = (piece: Piece, t: number) => t < landingOf(piece);
