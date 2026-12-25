import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { type Kitchen, swing } from "./pack14Board";
import { hump, soft, softStart } from "./packTiming";

/**
 * Price tags rain on the object, jump off it, fall past the words and find the things they belong to on a shop conveyor.
 * Lengths in units of the 200 x 200 board, time in frames.
 * - A piece of card of this size falls at one speed after a moment: linear drag, FASTEST = gravity / drag. It rocks from side to
 *   side while it falls (about once a second), and its string always trails behind. The wind drives it in from both sides, so that
 *   it never crosses the brand mark above the object.
 * - It leaves the object with 40 % of its speed, sideways, and the same drag stops it above the edge of the page.
 * - The conveyor runs at one speed, so tag, thing and scanner meet to the frame: hits on the object are fixed, the time of
 *   the fall depends on the page, and the clock of the conveyor is set by the first tag that comes down.
 */
/** Share of the normal speed at which this effect runs. */
export const PACE = 0.72;
const DRAG = 0.07;
export const FASTEST = 5.4;
export const EVERY = 32; // frames from scan to scan: less than one light a second
export const SCANS = 7;
const SPACING = 60;
const SPEED = SPACING / EVERY;
const SIGNS = ["milk", "bread", "light", "ticket", "phone", "soap", "book", "coffee"] as const;
export type Sign = (typeof SIGNS)[number];
export const signOf = (k: number): Sign => SIGNS[((k % SIGNS.length) + SIGNS.length) % SIGNS.length];

/** Where belt, scanner, till and spike stand; `inX`, `outX` = where the tags come down. */
export const shopPlaces = ({ isShort, left, right, a, b, ground, size, words }: Kitchen) => ({
  belt: ground - 6,
  scanner: isShort ? 58 : a + 92,
  till: { x: isShort ? 176 : b - 34, y: ground - 1, size: isShort ? Math.min(1.12, (ground - words.bottom - 2) / 174) : size * 1.02 },
  spike: { x: isShort ? right - 18 : b + 96, y: ground - 1 },
  inX: isShort ? left + 18 : a - 62,
  outX: isShort ? right - 18 : b + 96,
});
type Shop = ReturnType<typeof shopPlaces>;

/** The hill the tags jump off: an ellipse like the upper side of an umbrella. */
const hillAt = (x: number) => 96 - 82 * Math.sqrt(Math.max(0, 1 - ((x - 100) / 94) ** 2));
/** After the hit: up a little, then down with drag. */
const downAfter = (a: number) => FASTEST * a - ((FASTEST + 2.3) / DRAG) * (1 - Math.exp(-DRAG * a));
const timeDown = (way: number) => { let [low, high] = [10, 300]; for (let i = 0; i < 30; i++) { const m = (low + high) / 2; if (downAfter(m) < way) low = m; else high = m; } return (low + high) / 2; };
const HANDOVER = 9; // until then the tag is in front of the object
const AIM = [-66, 266];
/** Three kinds: for a thing on the conveyor (left), for the spike (right), and the ones that miss both and are gone behind the counter. */
type Kind = "thing" | "spike" | "lost";
type Drop = { key: string; kind: Kind; n: number; side: number; from: number; top: number; hit: number };
const dropOf = (kind: Kind, n: number, side: number, beat: number): Drop => {
  const p = pick(n, `rain${kind}${side}`);
  const from = side ? mix(166, 186, p) : mix(34, 14, p);
  const top = hillAt(from) - 12;
  return { key: `${kind}${side}-${n}`, kind, n, side, from, top, hit: beat + top / FASTEST }; // who hits lower hits later, so that they come down in one beat
};
const DROPS: Drop[] = [
  ...range(9).map((n) => dropOf("thing", n, 0, 16 + n * EVERY)),
  ...range(9).map((n) => dropOf("spike", n, 1, 24 + n * 27)),
  ...range(9).map((n) => dropOf("lost", n, 0, 33 + n * EVERY)), ...range(9).map((n) => dropOf("lost", n, 1, 37 + n * 27)),
];
export type Tag = { key: string; kind: Kind; n: number; x: number; y: number; turn: number; wide: number; trail: number; flat?: number };
const flyAt = ({ key, kind, n, side, from, top, hit }: Drop, t: number, target: number): Tag | null => {
  const a = t - hit;
  if (a < -46) return null;
  const rock = Math.sin(t * 0.2 + pick(n, key) * 6.3);
  const pose = { key, kind, n, wide: 0.75 + 0.25 * Math.cos(t * 0.17 + pick(n, `${key}w`) * 6.3) };
  if (a < 0) return { ...pose, x: from + (side ? -2.4 : 2.4) * a + rock * 5 * ramp(-a, 0, 12), y: top + a * FASTEST, turn: rock * 24, trail: 1 };
  const go = 1 - Math.exp(-DRAG * a);
  const turned = side ? 360 : -360; // one turn from the hit, then it hangs again
  return { ...pose, x: from + (AIM[side] - from) * go + (target - AIM[side]) * EASE.inOut(ramp(a, HANDOVER, 52)) + rock * 3 * ramp(a, 10, 26), y: top + downAfter(a), turn: rock * 24 * (1 - soft(a, 0, 10) * (1 - soft(a, 16, 44))) + turned * (1 - Math.exp(-softStart(a, 8) / 11)), trail: mix(1, 0.4, hump(a, 24)) };
};
/** Before the hit and just after it: in front of the object. */
export const nearTagsAt = (t: number) => DROPS.filter(({ hit }) => t < hit + HANDOVER).flatMap((drop) => flyAt(drop, t, AIM[drop.side]) ?? []);
export const nearHitsAt = (t: number) => DROPS.filter(({ hit }) => t >= hit && t < hit + 8).map(({ from, top, hit, side }) => ({ x: from, y: top + 10, age: t - hit, side }));

/** The clock of the shop for one page. */
export const shopClock = (shop: Shop) => {
  const things = DROPS.filter(({ kind }) => kind === "thing");
  const spikes = DROPS.filter(({ kind }) => kind === "spike");
  const hang = shop.belt - 48; // height at which a tag meets its thing
  const landThing = things.map(({ hit, top }) => hit + timeDown(hang - top));
  const landSpike = spikes.map(({ hit, top, n }) => hit + timeDown(shop.spike.y - 13 - n * 6 - top));
  const firstTagged = landThing[0] + (shop.scanner - shop.inX) / SPEED;
  const before = Math.round((firstTagged - 40) / EVERY); // things that have been scanned by then
  const scanAt = (k: number) => firstTagged + (k - before) * EVERY;
  const last = scanAt(SCANS - 1);
  return {
    scanAt, last,
    /** The thing at scan k; counted so that a tag and its thing have the same number. */
    signAt: (k: number) => signOf(k - before), landSpike,
    /** Things on the conveyor between two places: number, place, age of their tag. */
    goodsAt: (t: number, from: number, to: number) => {
      const first = Math.ceil((t - scanAt(0) - (to - shop.scanner) / SPEED) / EVERY);
      const count = Math.floor((to - from) / SPACING) + 1;
      return range(count).map((i) => first + i).map((k) => ({ n: k - before, x: shop.scanner + (t - scanAt(k)) * SPEED, age: k < before ? 99 : t - landThing[Math.min(k - before, landThing.length - 1)] })).filter(({ x }) => x > from && x < to);
    },
    /** Tags that have left the object and are still on their way. */
    farTagsAt: (t: number) => DROPS.filter(({ kind, n, hit }) => t >= hit + HANDOVER && t < (kind === "thing" ? landThing[n] : kind === "spike" ? landSpike[n] : hit + 130)).flatMap((drop) => {
      const tag = flyAt(drop, t, drop.side ? shop.outX : shop.inX);
      if (!tag) return [];
      if (drop.kind === "spike") return [{ ...tag, flat: soft(t, landSpike[drop.n] - 12, landSpike[drop.n]) }]; // it lies down on the others
      if (drop.kind === "lost") return [tag];
      // on the last bit it takes the pose in which it will hang on its thing
      const land = landThing[drop.n];
      const q = soft(t, land - 18, land);
      return [{ ...tag, x: tag.x + q * (shop.scanner + (land - scanAt(before + drop.n)) * SPEED - shop.inX - 8.3), y: tag.y + q * 5, turn: mix(tag.turn, -355, q), wide: mix(tag.wide, 1, q), trail: mix(tag.trail, 0.4, q) }];
    }),
    /** Paper comes out of the till with every scan, and a last piece with the big tick. */
    paperAt: (t: number) => range(SCANS).reduce((sum, k) => sum + soft(t, scanAt(k) + 6, scanAt(k) + 24), 0) + 1.7 * soft(t, last + 16, last + 34),
    keyAt: (t: number) => { const k = Math.floor((t - scanAt(0)) / EVERY); const a = t - scanAt(k); return k < 0 || k >= SCANS || a > 16 ? null : { key: (k * 5 + 2) % 12, down: hump(a, 16) }; },
    drawerAt: (t: number) => { const a = t - last - 26; return a < 0 ? 0 : 1 - Math.exp(-0.16 * a) * (1 + 0.16 * a); },
  };
};
/** How a tag swings on its thing after it has caught it. */
export const hangAt = (age: number) => swing(age, 20, 0.2, 0.2);
/** Every hit pushes the object down and tips it to that side. */
export const knockAt = (t: number) => DROPS.reduce((s, { hit, side }) => ({ y: s.y + swing(t - hit, 1.8, 0.3, 0.25), turn: s.turn + swing(t - hit, side ? 1.3 : -1.3, 0.26, 0.2) }), { y: 0, turn: 0 });
/** Small tags far behind, in the free strips beside the words; each strip has its own rain that never ends. */
export const farRainAt = (t: number, top: number, bottom: number, strips: readonly (readonly [number, number])[], count: number) => range(count).map((i) => {
  const [from, to] = strips[i % strips.length];
  const long = (bottom - top + 40) / 3.1;
  const a = (t + pick(i, "frs") * long + i * 17) % long;
  return { key: `far${i}`, kind: "lost" as Kind, n: i * 3, x: mix(from, to, pick(i, "frx")) + Math.sin(t * 0.14 + i * 2) * 3, y: top - 20 + a * 3.1, turn: Math.sin(t * 0.14 + i * 2 + 1.2) * 22, wide: 0.75 + 0.25 * Math.cos(t * 0.1 + i), trail: 1, seen: soft(a, 0, 14) };
});
