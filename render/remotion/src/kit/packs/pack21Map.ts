import { mix, ramp, range } from "../vfxTools";

/**
 * A folded road map of the middle of Europe: six columns in a zigzag, two rows.
 * - Map: 13.65 units for a degree of longitude, 21.6 for one of latitude (true to scale at 51 degrees north). Coasts, borders and
 *   rivers are drawn through real places, coarse.
 * - Paper is stiff: every panel stays flat and only turns at its creases. A point X, Z (depth), Y (height) comes to
 *   x = X, y = -Z depth - Y rise, which for a flat panel is one matrix.
 * - The back half is lifted slowly; past upright it falls by its own weight and bounces twice on the air under it.
 * - The creases never go quite flat: 8 degrees stay.
 */
export const MAP = { columns: 6, wide: 52, high: 88 } as const;
export type LonLat = readonly [number, number];
export const placeOf = ([lon, lat]: LonLat): readonly [number, number] => [(lon - 10.4) * 13.65 + 156, (55.35 - lat) * 21.6];
const pathOf = (spots: readonly LonLat[]) => `M${spots.map((q) => placeOf(q).map((v) => v.toFixed(1)).join(" ")).join("L")}`;

const GERMAN_NORTH: LonLat[] = [[7.05, 53.35], [7.2, 53.65], [8, 53.7], [8.3, 53.5], [8.55, 53.86], [9, 53.9], [8.85, 54.15], [8.65, 54.35], [8.9, 54.5], [8.65, 54.9]];
const GERMAN_BALTIC: LonLat[] = [[9.45, 54.82], [10, 54.65], [10.1, 54.4], [10.95, 54.4], [10.85, 54], [11.4, 53.95], [12.1, 54.2], [12.5, 54.45], [13.1, 54.35], [13.4, 54.65], [13.7, 54.3], [14.2, 53.95]];
const GERMAN_LAND: LonLat[] = [[14.4, 53.3], [14.15, 52.85], [14.65, 52.55], [14.55, 52.35], [14.75, 52.05], [14.6, 51.75], [15, 51.3], [14.85, 50.9], [14.3, 51], [13.5, 50.7], [12.95, 50.4], [12.3, 50.2], [12.1, 50.3], [12.4, 49.75], [12.7, 49.4], [13.4, 49], [13.8, 48.77], [13.45, 48.55], [12.85, 48.15], [13, 47.8], [13, 47.5], [12.2, 47.65], [11.3, 47.45], [10.5, 47.5], [10.2, 47.3], [9.7, 47.55], [8.9, 47.7], [8.5, 47.75], [7.6, 47.6], [7.6, 48.1], [7.8, 48.55], [8.2, 48.97], [7.4, 49.15], [6.8, 49.17], [6.4, 49.47], [6.15, 49.9], [6.4, 50.3], [6.05, 50.75], [6.2, 51.4], [5.97, 51.83], [6.8, 51.95], [7.05, 52.25], [6.75, 52.55], [7.05, 52.65], [7.2, 53.2]];
export const GERMANY = `${pathOf([...GERMAN_NORTH, ...GERMAN_BALTIC, ...GERMAN_LAND])}Z`;
export const SEA = `${pathOf([[-2, 55.6], [8.3, 55.6], ...[...GERMAN_NORTH].reverse(), [6.8, 53.45], [5.4, 53.2], [4.7, 52.95], [4.1, 52], [3.4, 51.4], [2.6, 51.15], [1.6, 50.9], [1.5, 50.1], [0.2, 49.7], [-1.2, 49.35], [-2, 49.7]])}Z${pathOf([[9.7, 55.6], ...GERMAN_BALTIC, [15.3, 54.15], [16.5, 54.5], [18.3, 54.83], [18.7, 54.35], [19.6, 54.45], [20.5, 55], [21.1, 55.6]])}Z`;
export const ISLANDS = `${pathOf([[1.4, 51.15], [1.3, 51.4], [0.7, 51.5], [1.3, 51.9], [1.75, 52.6], [1.3, 52.95], [0.4, 52.95], [0.1, 53.4], [-0.2, 54.1], [-1.3, 54.8], [-2, 55.6], [-2, 50.6], [0.2, 50.75], [1, 50.95]])}Z${pathOf([[9.9, 55.5], [10.6, 55.5], [10.8, 55.1], [10.2, 55.05]])}Z${pathOf([[11.2, 55.6], [12.5, 55.6], [12.2, 55.25], [12, 54.98], [11.7, 55.2], [11.2, 55.2]])}Z${pathOf([[11, 54.85], [11.9, 54.8], [11.8, 54.62], [11.2, 54.68]])}Z${pathOf([[12.9, 55.6], [12.95, 55.38], [14.2, 55.4], [14.3, 55.6]])}Z${pathOf([[14.7, 55.25], [15.1, 55.15], [15, 55], [14.7, 55.1]])}Z`;
export const BORDERS = [
  [[2.6, 51.1], [3.2, 50.7], [4.2, 50], [4.9, 49.8], [5.8, 49.5], [6.4, 49.47]], [[3.4, 51.35], [4.4, 51.45], [5.2, 51.3], [5.85, 51.15], [6.05, 50.75]], [[5.8, 49.5], [5.75, 50], [6.15, 50.15]], [[7.6, 47.6], [6.9, 47.4], [6.4, 47]], [[9.7, 47.55], [9.5, 47]],
  [[13.8, 48.77], [14.7, 48.6], [15, 49], [16.1, 48.75], [16.9, 48.6], [18, 49], [18.85, 49.5]], [[14.85, 50.9], [15.8, 50.7], [16.3, 50.2], [17.7, 50.3], [18.85, 49.5], [20, 49.2], [22, 49.3]], [[16.9, 48.6], [17.1, 48], [18.8, 47.8], [20.5, 48.3], [22, 48.4]], [[17.1, 48], [16.4, 47.2]], [[19.6, 54.45], [22, 54.35]], [[8.65, 54.9], [9.45, 54.82]], [[14.2, 53.95], [14.4, 53.3]],
].map((b) => pathOf(b as unknown as LonLat[])).join("");
export const RIVERS = [
  [[9.6, 47.5], [8.6, 47.7], [7.6, 47.6], [7.6, 48.1], [8.2, 48.97], [8.45, 49.5], [8.3, 50], [7.6, 50.35], [6.95, 50.95], [6.75, 51.25], [6.3, 51.75], [5, 51.9], [4.1, 51.95]], [[8.9, 53.9], [10, 53.5], [11.3, 53], [11.65, 52.1], [12.6, 51.85], [13.75, 51.05], [14.4, 50.2]],
  [[8.5, 48], [10, 48.4], [11.4, 48.77], [12.1, 49.02], [13.45, 48.57], [14.3, 48.3], [16.4, 48.2], [17.1, 48.1], [18.8, 47.8]], [[8.3, 50], [8.7, 50.1], [9.3, 49.75], [9.9, 49.8], [10.2, 50.05], [10.9, 49.95]], [[8.5, 53.6], [8.8, 53.1], [9.2, 52.6], [9.5, 51.95], [9.65, 51.4]], [[14.4, 53.6], [14.4, 53.1], [14.6, 52.4], [15, 52], [17, 51.1], [18.2, 50.2]],
].map((b) => pathOf(b as unknown as LonLat[])).join("");
export const CITIES = { hamburg: [10, 53.55], berlin: [13.4, 52.52], koeln: [6.96, 50.94], frankfurt: [8.68, 50.11], muenchen: [11.58, 48.14], leipzig: [12.37, 51.34], stuttgart: [9.18, 48.78], hannover: [9.73, 52.37], dresden: [13.74, 51.05] } satisfies Record<string, LonLat>;
export const ROADS = [["hamburg", "hannover", "frankfurt", "stuttgart", "muenchen"], ["berlin", "leipzig", "muenchen"], ["koeln", "frankfurt"], ["koeln", "hannover", "berlin", "dresden", "leipzig"], ["hamburg", "berlin"]].map((way) => pathOf(way.map((city) => CITIES[city as keyof typeof CITIES]))).join("");

export const SHOW = { slide: 24, open: [30, 82], lift: [84, 106], pops: 126, fly: [164, 250] } as const;
const jerkless = (s: number) => s ** 3 * (10 - 15 * s + 6 * s * s);
/** Angle of the zigzag, in radians: 76 degrees when it comes, 8 stay. */
export const zigzagAt = (t: number) => { const age = t - SHOW.open[1]; return ((8 + 68 * (1 - jerkless(ramp(t, SHOW.open[0], SHOW.open[1]))) + (age > 0 ? 2.4 * Math.exp(-age / 9) * Math.sin(age * 0.5) : 0)) * Math.PI) / 180; };
const FALL = 13; // frames from upright to the table
export const LANDED = SHOW.lift[1] + FALL;
/** Angle of the back half: pi = folded over the front, 0 = flat on the table. */
export const flapAt = (t: number) => {
  const age = t - SHOW.lift[1];
  if (age <= 0) return Math.PI * (1 - 0.5 * ramp(t, SHOW.lift[0], SHOW.lift[1]) ** 1.7);
  if (age < FALL) return (Math.PI / 2) * (1 - (0.35 * (age / FALL) + 0.65 * (age / FALL) ** 2));
  const back = age - FALL;
  const hop = (from: number, long: number, high: number) => (back > from && back < from + long ? high * 4 * ((back - from) / long) * (1 - (back - from) / long) : 0);
  return hop(0, 11, 0.13) + hop(11, 7, 0.045);
};
export type View = { depth: number; rise: number };
/** Matrix, corners and light of every panel; 0, 0 = middle of the crease between the rows. */
export const panelsAt = (t: number, view: View) => {
  const [zig, flap] = [zigzagAt(t), flapAt(t)];
  const { columns, wide, high } = MAP;
  const [step, lift] = [Math.cos(zig), Math.sin(zig) * view.rise];
  const back = Math.cos(flap) * view.depth + Math.sin(flap) * view.rise;
  return [1, 0].flatMap((row) => range(columns).map((c) => {
    const isUp = c % 2 === 0;
    const x = (c - columns / 2) * wide * step;
    const [y0, slope] = [isUp ? 0 : -wide * lift, isUp ? -lift : lift];
    const isBack = row === 0 && back < 0;
    const deep = row === 1 ? view.depth : Math.abs(back);
    const top = row === 1 || isBack ? 0 : -high * deep;
    const at = (u: number, v: number) => `${(x + u * step).toFixed(1)} ${(y0 + top + u * slope + v * deep).toFixed(1)}`;
    return { key: `${row}-${c}`, row, c, isBack, matrix: `matrix(${step.toFixed(4)} ${slope.toFixed(4)} 0 ${deep.toFixed(4)} ${x.toFixed(2)} ${(y0 + top).toFixed(2)})`, edge: `M${at(0, 0)}L${at(wide, 0)}L${at(wide, high)}L${at(0, high)}Z`, shade: (isUp ? 0 : 0.03) + (isUp ? 0.05 : 0.45) * Math.sin(zig) + (row === 0 ? 0.22 * Math.sin(flap) : 0) };
  }));
};
/** A pop-up part stands up on its paper hinge: a stiff spring, 14 frames a swing, a third of it lost each time. */
export const standAt = (t: number, from: number) => { const age = t - from; return age <= 0 ? 0 : 1 - Math.exp(-age / 6.5) * Math.cos((age * 2 * Math.PI) / 17); };
/** A soft line through four places (Catmull-Rom): `k` runs evenly along the places by their distance. */
export const throughAt = (way: readonly (readonly [number, number])[], k: number): readonly [number, number] => {
  const long = way.slice(1).map((b, i) => Math.hypot(b[0] - way[i][0], b[1] - way[i][1]));
  let left = Math.min(0.9999, Math.max(0, k)) * long.reduce((a, b) => a + b, 0);
  let i = 0;
  while (left > long[i]) left -= long[i++];
  const q = left / long[i];
  const spot = (n: number) => way[Math.min(way.length - 1, Math.max(0, n))];
  const [a, b, c, d] = [spot(i - 1), spot(i), spot(i + 1), spot(i + 2)];
  const at = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * q + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * q * q + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * q ** 3);
  return [at(0), at(1)];
};
/** The balloon: from the map up beside the words to the object; it starts and stops softly and sways in the breeze. */
export const balloonAt = (t: number, way: readonly (readonly [number, number])[]) => {
  const k = jerkless(ramp(t, SHOW.fly[0], SHOW.fly[1]));
  const [x, y] = throughAt(way, k);
  return { k, x: x + 2 * Math.sin(t * 0.045) * ramp(k, 0, 0.2), y: y + 3 * Math.sin(t * 0.06) * ramp(k, 0, 0.2), grow: mix(0.42, 1, k) };
};
