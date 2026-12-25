import { EASE } from "../motion";
import { pick, ramp } from "../vfxTools";

/**
 * A total eclipse of the sun, in units of the object's board.
 * - The moon looks 4 % larger than the sun. It crosses from the right (west) to the left.
 * - Four contacts: it touches the sun, covers it, uncovers it, leaves it. Real speed is even; here the partial phases run
 *   fast and the total phase slowly, because it is the part to look at.
 * - The eye feels light by its logarithm: with half of the sun covered the day looks normal, the last hundredth switches it off.
 * - Every gap between leaves is a pinhole camera: the light spots under a tree are pictures of the sun, upside down.
 */
export const SUN = { x: 100, y: 92, r: 85 };
export const MOON = SUN.r * 1.042;
/** Direction in which the moon comes from, and the four contacts in frames. */
const PATH = -0.2;
export const CONTACT = { first: 14, second: 96, third: 160, fourth: 238 };
const KNOTS: [number, number][] = [[-30, SUN.r + MOON + 72], [CONTACT.first, SUN.r + MOON], [CONTACT.second, MOON - SUN.r], [128, 0], [CONTACT.third, SUN.r - MOON], [CONTACT.fourth, -SUN.r - MOON], [CONTACT.fourth + 60, -SUN.r - MOON - 96]];

/** A curve through all knots that never turns back (Fritsch and Carlson). */
const alongKnots = (t: number) => {
  const steep = KNOTS.slice(1).map((k, i) => (k[1] - KNOTS[i][1]) / (k[0] - KNOTS[i][0]));
  const tangent = KNOTS.map((_, i) => (i === 0 ? steep[0] : i === steep.length ? steep[i - 1] : 2 / (1 / steep[i - 1] + 1 / steep[i])));
  if (t >= KNOTS[KNOTS.length - 1][0]) return KNOTS[KNOTS.length - 1][1] + (t - KNOTS[KNOTS.length - 1][0]) * steep[steep.length - 1];
  const i = Math.max(0, KNOTS.findIndex((k) => t < k[0]) - 1);
  const h = KNOTS[i + 1][0] - KNOTS[i][0];
  const s = (t - KNOTS[i][0]) / h;
  return KNOTS[i][1] * (1 + 2 * s) * (1 - s) ** 2 + h * tangent[i] * s * (1 - s) ** 2 + KNOTS[i + 1][1] * s * s * (3 - 2 * s) - h * tangent[i + 1] * s * s * (1 - s);
};
export const moonAt = (t: number) => {
  const away = alongKnots(t);
  return { away, x: SUN.x + Math.cos(PATH) * away, y: SUN.y + Math.sin(PATH) * away };
};
/** Share of the sun's face that is still free. */
export const freeAt = (t: number) => {
  const d = Math.abs(moonAt(t).away);
  if (d >= SUN.r + MOON) return 1;
  if (d <= MOON - SUN.r) return 0;
  const a = Math.acos((d * d + SUN.r ** 2 - MOON ** 2) / (2 * d * SUN.r));
  const b = Math.acos((d * d + MOON ** 2 - SUN.r ** 2) / (2 * d * MOON));
  return Math.max(0, 1 - (SUN.r ** 2 * (a - Math.sin(2 * a) / 2) + MOON ** 2 * (b - Math.sin(2 * b) / 2)) / (Math.PI * SUN.r ** 2));
};
/** 0 = day, 1 = the dark of the total phase. `late` = frames by which the shadow reaches a place later. */
export const darkAt = (t: number, late = 0) => {
  const free = [-8, -5, -2, 1, 4].reduce((sum, d) => sum + freeAt(t - late + d), 0) / 5; // the eye needs a moment
  return Math.min(1, 0.12 * (1 - free) + 0.88 * (1 - Math.log10(1 + 9999 * free) / 4) ** 0.8);
};
/** The free part of the sun round 0, 0 with radius `r`; `isImage` = as a pinhole shows it, upside down. */
export const crescentPath = (t: number, r: number, isImage = false) => {
  const away = moonAt(t).away * (isImage ? -1 : 1);
  const d = Math.abs(away) / SUN.r;
  const m = MOON / SUN.r;
  if (d >= 1 + m) return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  if (d <= m - 1) return "";
  const a = Math.acos((d * d + 1 - m * m) / (2 * d));
  const b = Math.acos((d * d + m * m - 1) / (2 * d * m));
  const to = PATH + (away < 0 ? Math.PI : 0);
  const spot = (angle: number) => `${(Math.cos(angle) * r).toFixed(2)} ${(Math.sin(angle) * r).toFixed(2)}`;
  return `M${spot(to + a)}A${r} ${r} 0 ${a < Math.PI / 2 ? 1 : 0} 1 ${spot(to - a)}A${(r * m).toFixed(2)} ${(r * m).toFixed(2)} 0 ${b > Math.PI / 2 ? 1 : 0} 0 ${spot(to + a)}Z`;
};

/** Height of the moon's edge: mountains and valleys, made larger so that beads of light show. */
const RIM = 132;
const rim = Array.from({ length: RIM }, (_, i) => MOON - 0.5 + (pick(i, "ecr") - 0.5) * 1.1 + 0.15 * Math.sin(i * 0.4));
export const MOON_SHAPE = rim.map((r, i) => { const a = (i / RIM) * Math.PI * 2; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; }).join("L");
/** Baily's beads: the valleys at the moon's edge through which the sun still shines, and the brightest of them. */
export const beadsAt = (t: number) => {
  const { x, y, away } = moonAt(t);
  if (Math.abs(away) > 7.5) return [];
  return rim.flatMap((r, i) => {
    const a = (i / RIM) * Math.PI * 2;
    const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
    const light = SUN.r - Math.hypot(px - SUN.x, py - SUN.y);
    return light > 0 ? [{ x: px, y: py, light: Math.min(1, light / 1.8) }] : [];
  });
};
/** The diamond ring: strength of the last (or first) blaze of the sun, and where it stands. */
export const diamondAt = (t: number) => {
  const isBefore = t < 128;
  const contact = isBefore ? CONTACT.second : CONTACT.third;
  const from = isBefore ? t - contact : contact - t; // < 0: still in the partial phase
  const angle = PATH + (isBefore ? Math.PI : 0);
  return { power: EASE.inOut(ramp(from, -26, -2)) * (1 - EASE.inOut(ramp(from, -2, 20))), x: SUN.x + Math.cos(angle) * SUN.r, y: SUN.y + Math.sin(angle) * SUN.r };
};
export const coronaAt = (t: number) => EASE.inOut(ramp(t, CONTACT.second - 8, CONTACT.second + 24)) * (1 - EASE.inOut(ramp(t, CONTACT.third - 20, CONTACT.third + 8)));

/**
 * The corona of a quiet sun: long streamers over the equator, short straight plumes at the poles; every ray follows the
 * field lines, so it bends away from the poles towards the equator.
 */
const TILT = -0.24;
export type Ray = { from: number; to: number; long: number; wide: number };
const ray = (i: number, count: number, what: string, reach: number): Ray => {
  const from = ((i + pick(i, `${what}a`) * 0.8) / count) * Math.PI * 2;
  const pole = Math.abs(Math.sin(from)); // 1 = at a pole
  const bend = Math.sin(2 * from) * -0.2 * (1 - pole * 0.4);
  return { from: from + TILT, to: from + bend + TILT, long: reach * (0.42 + 0.58 * (1 - pole) ** 1.3) * (0.55 + 0.6 * pick(i, `${what}l`)), wide: 0.03 + 0.045 * pick(i, `${what}w`) };
};
export const CORONA: Ray[][] = [
  Array.from({ length: 46 }, (_, i) => ray(i, 46, "eca", 74)),
  Array.from({ length: 64 }, (_, i) => ray(i, 64, "ecb", 52)),
  Array.from({ length: 90 }, (_, i) => ray(i, 90, "ecc", 30)),
];
/** Helmet streamers: broad closed arches at the foot, drawn out by the solar wind into a thin stalk. */
export const STREAMERS = [{ at: 0.1, wide: 0.3, long: 104 }, { at: -0.42, wide: 0.2, long: 72 }, { at: 0.55, wide: 0.17, long: 58 }, { at: Math.PI - 0.12, wide: 0.29, long: 98 }, { at: Math.PI + 0.45, wide: 0.19, long: 74 }, { at: Math.PI - 0.6, wide: 0.17, long: 54 }].map((s) => ({ ...s, at: s.at + TILT }));
/** Prominences: loops of glowing hydrogen that stand above the edge. */
export const LOOPS = [{ at: -0.95, wide: 0.075, high: 11 }, { at: 0.62, wide: 0.05, high: 8 }, { at: 2.45, wide: 0.06, high: 9 }, { at: 3.75, wide: 0.09, high: 12 }, { at: 4.4, wide: 0.035, high: 7 }];

/** The birds go to roost before the dark and come out again with the light; `isAway` = in the tree. */
export const birdAt = (i: number, t: number, tree: { x: number; y: number }, edge: number) => {
  const late = pick(i, "ebl") * 13;
  const home = ramp(t, 52 + late, 94 + late * 0.5);
  const out = ramp(t, CONTACT.third + 6 + late, CONTACT.third + 62 + late);
  const isOut = out > 0;
  const k = isOut ? out ** 1.5 : 1 - (1 - home) ** 1.6;
  const start = isOut ? { x: tree.x, y: tree.y } : { x: edge - 20 - i * 7, y: tree.y - 20 + pick(i, "eby") * 34 };
  const end = isOut ? { x: edge - 30 - i * 6, y: tree.y - 26 + pick(i, "ebz") * 40 } : { x: tree.x + (pick(i, "ebx") - 0.5) * 34, y: tree.y + (pick(i, "ebw") - 0.5) * 20 };
  return { isAway: k <= 0 || (!isOut && k >= 1), x: start.x + (end.x - start.x) * k, y: start.y + (end.y - start.y) * k - Math.sin(Math.PI * k) * 12, wing: Math.sin(t * 0.34 + i * 2.1), side: isOut ? -1 : 1 };
};
