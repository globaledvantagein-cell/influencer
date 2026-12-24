import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { type Kitchen, swing } from "./pack14Board";

/**
 * Price tags rain on the object, jump off it, fall past the words and find the things they belong to on a shop conveyor.
 * Lengths in units of the 200 x 200 board, time in frames.
 * - A piece of card of this size falls at one speed after a moment: linear drag, FASTEST = gravity / drag. It rocks from side to
 *   side while it falls (about once a second), and its string always trails behind.
 * - It leaves the object with 40 % of its speed, sideways, and the same drag stops it above the edge of the page.
 * - The conveyor runs at one speed, so tag, thing and scanner meet to the frame: everything is counted back from the scan.
 */
const DRAG = 0.07;
const FASTEST = 5.4;
export const EVERY = 32; // frames from scan to scan: less than one light a second
const FIRST_SCAN = 38;
export const SCANS = 8;
export const scanAt = (k: number) => FIRST_SCAN + k * EVERY;
export const LAST_SCAN = scanAt(SCANS - 1);
export const SPACING = 60;
const SPEED = SPACING / EVERY;
export const SIGNS = ["milk", "bread", "light", "ticket", "phone", "soap", "book", "coffee"] as const;
export type Sign = (typeof SIGNS)[number];
export const signOf = (k: number): Sign => SIGNS[((k % SIGNS.length) + SIGNS.length) % SIGNS.length];

/** Where belt, scanner, till and spike stand; `inX`, `outX` = where the tags come down. */
export const shopPlaces = ({ isShort, left, right, a, b, ground, size, words }: Kitchen) => ({
  belt: ground - 6,
  scanner: isShort ? 58 : a + 92,
  till: { x: isShort ? 176 : b - 34, y: ground - 1, size: isShort ? Math.min(1.12, (ground - words.bottom) / 178) : size * 1.02 },
  spike: { x: isShort ? right - 18 : b + 96, y: ground - 1 },
  inX: isShort ? left + 16 : a - 62,
  outX: isShort ? right - 18 : b + 96,
});
export type Shop = ReturnType<typeof shopPlaces>;
export const goodX = (k: number, t: number, scanner: number) => scanner + (t - scanAt(k)) * SPEED;

/** The hill the tags jump off: an ellipse like the upper side of an umbrella. */
const hillAt = (x: number) => 96 - 82 * Math.sqrt(Math.max(0, 1 - ((x - 100) / 94) ** 2));
export type TagPose = { key: string; x: number; y: number; turn: number; wide: number; trail: number; sign: Sign; tone: number; scale: number };
/** After the hit: up a little, then down with drag. */
const downAfter = (a: number) => FASTEST * a - ((FASTEST + 2.3) / DRAG) * (1 - Math.exp(-DRAG * a));
const timeDown = (way: number) => { let [low, high] = [10, 300]; for (let i = 0; i < 30; i++) { const m = (low + high) / 2; if (downAfter(m) < way) low = m; else high = m; } return (low + high) / 2; };
const HANDOVER = 9; // until then the tag is in front of the object
const AIM = [-66, 266];
/** One tag from the sky to where it belongs. `side` 0 = left, 1 = right; `hit` = when it hits the object. */
const flyAt = (id: string, side: number, hit: number, t: number, target?: number) => {
  const a = t - hit;
  const p = (what: string) => pick(0, `rain${id}${what}`);
  const from = side ? mix(140, 176, p("x")) : mix(60, 24, p("x"));
  const top = hillAt(from) - 12;
  if (a < -46) return null;
  const rock = Math.sin((t + p("r") * 40) * 0.2);
  if (a < 0) return { isFront: true, x: from + (side ? -1 : 1) * a * 0.9 + rock * 5 * ramp(-a, 0, 12), y: top + a * FASTEST, turn: rock * 24, wide: 0.75 + 0.25 * Math.cos(t * 0.17 + p("w") * 6), trail: 1 };
  const go = 1 - Math.exp(-DRAG * a);
  const x = from + (AIM[side] - from) * go + ((target ?? AIM[side]) - AIM[side]) * EASE.inOut(ramp(a, HANDOVER, 52)) + rock * 3 * ramp(a, 10, 26);
  return { isFront: a < HANDOVER, x, y: top + downAfter(a), turn: rock * 20 + (side ? 1 : -1) * 260 * (1 - Math.exp(-a / 16)) * (side ? 1 : 1) + (side ? 100 : -100) * ramp(a, 14, 50), wide: 0.75 + 0.25 * Math.cos(t * 0.17 + p("w") * 6), trail: Math.min(1, a / 10) };
};
/** Tags on the left belong to things on the conveyor, the ones on the right go on the spike. */
export type RainPlan = { hits: number[][]; lands: number[][]; floor: number[] };
export const LEFT_TAGS = range(9).map((i) => i + 2); // the things before that have their tag already
export const RIGHT_TAGS = 8;
export const planOf = (shop: Shop): RainPlan => {
  const hang = shop.belt - 47;
  const long = (side: number, i: number, floor: number) => { const from = side ? mix(140, 176, pick(0, `rainR${i}x`)) : mix(60, 24, pick(0, `rainL${i}x`)); return timeDown(floor - hillAt(from) + 12); };
  const landsLeft = LEFT_TAGS.map((k) => scanAt(k) - (shop.scanner - shop.inX) / SPEED);
  const landsRight = range(RIGHT_TAGS).map((i) => 78 + i * 26);
  const spikeTop = (i: number) => shop.spike.y - 12 - i * 6.5;
  return { hits: [landsLeft.map((at, i) => at - long(0, i, hang)), landsRight.map((at, i) => at - long(1, i, spikeTop(i)))], lands: [landsLeft, landsRight], floor: [hang] };
};
/** Phase in front of the object. It needs no places: the hits are the same in both layers because the plan is handed over by them. */
export const tagsAt = (t: number, plan: RainPlan, shop: Shop): (TagPose & { isFront: boolean })[] => [
  ...LEFT_TAGS.flatMap((k, i) => { const q = t < plan.lands[0][i] ? flyAt(`L${i}`, 0, plan.hits[0][i], t, shop.inX) : null; return q ? [{ ...q, key: `L${i}`, sign: signOf(k), tone: k, scale: 1 }] : []; }),
  ...range(RIGHT_TAGS).flatMap((i) => { const q = t < plan.lands[1][i] ? flyAt(`R${i}`, 1, plan.hits[1][i], t, shop.outX) : null; return q ? [{ ...q, key: `R${i}`, sign: signOf(i * 3 + 1), tone: i * 3 + 1, scale: 1 }] : []; }),
];
/** How the tag swings on its thing after it has caught it. */
export const hangAt = (age: number) => swing(age, 34, 0.32, 0.12);
/** Every hit pushes the object down and tips it to that side. */
export const knockAt = (t: number, { hits }: RainPlan) => hits.reduce((sum, list, side) => list.reduce((s, hit) => ({ y: s.y + swing(t - hit, 2.6, 0.5, 0.2), turn: s.turn + swing(t - hit, side ? 1.5 : -1.5, 0.42, 0.16) }), sum), { y: 0, turn: 0 });
/** The till: paper comes out with every scan, a key goes down, at the end the drawer springs open and rings. */
export const paperAt = (t: number) => range(SCANS).reduce((sum, k) => sum + EASE.out(ramp(t, scanAt(k) + 8, scanAt(k) + 17)), 0) + 1.6 * EASE.out(ramp(t, LAST_SCAN + 14, LAST_SCAN + 24));
export const keyAt = (t: number) => { const k = Math.floor((t - FIRST_SCAN) / EVERY); const a = t - scanAt(k); return k < 0 || k >= SCANS || a > 7 ? null : { key: (k * 5 + 2) % 12, down: Math.sin((a / 7) * Math.PI) }; };
export const DRAWER = LAST_SCAN + 24;
export const drawerAt = (t: number) => { const a = t - DRAWER; return a < 0 ? 0 : 1 - Math.exp(-0.16 * a) * (Math.cos(0.45 * a) + 0.35 * Math.sin(0.45 * a)); };
