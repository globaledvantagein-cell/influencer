import { mix, pick, ramp, range } from "../vfxTools";
import { rollOn, settleIn, soft } from "./softMotion";

/**
 * A wall is masked, rolled and unmasked. Units: the object's board, the skirting board lies at `SKIRT`.
 * - The field is a house seen from the front, or an arrow up. The roller works in lanes, one up, one down, each a little
 *   over the last one; it is slow where it turns and fast in the middle.
 * - Wet paint is darker and shines; it levels out and dries in `DRIES` frames.
 * - A drip gets slower because it leaves a film behind: way = L (1 - e^(-t/T)).
 * - Tape that is pulled off is wound to a ball: its area is length times thickness, so its radius grows with the root.
 */
export const SKIRT = 190;
export const FIELD = { left: -42, right: 242, eaves: 62, x: 100, peak: -20 } as const;
export const TAPE = 9; // width
export const LANES = 7;
const LANE = (FIELD.right - FIELD.left) / LANES;
export const ROLLER = { wide: 46, r: 7.5 } as const;
export const STRIPE = { top: 154, tall: 36 } as const;
const GRAVITY = 0.38;
const DRIES = 70;
export const TIMES = { tape: [8, 48], dip: [6, 40], go: [40, 70], paint: [70, 168], back: [168, 200], small: [138, 168], stripe: [170, 204], smallBack: [204, 236], peel: [210, 256] } as const;
const smooth = (k: number) => k * k * (3 - 2 * k);

/** Upper edge of the field at `x`. */
export const roofAt = (x: number) => FIELD.eaves - (FIELD.eaves - FIELD.peak) * (1 - Math.min(1, Math.abs(x - FIELD.x) / (FIELD.right - FIELD.x)));

const laneOf = (i: number) => {
  const middle = FIELD.left + (i + 0.5) * LANE;
  const top = Math.min(roofAt(middle - LANE * 0.3), roofAt(middle + LANE * 0.3)) + 9;
  const isUp = i % 2 === 0;
  return { x: middle, from: isUp ? SKIRT - 9 : top, to: isUp ? top : SKIRT - 9, isUp };
};
let starts: number[] | undefined;
/** Long lanes take longer: the time of a stroke grows with the root of its length. */
const startsOf = () => {
  if (!starts) {
    const weights = range(LANES).map((i) => Math.sqrt(Math.abs(laneOf(i).to - laneOf(i).from)));
    const all = weights.reduce((a, b) => a + b, 0);
    let sum = 0;
    starts = [...weights.map((w) => { const at = TIMES.paint[0] + (sum / all) * (TIMES.paint[1] - TIMES.paint[0]); sum += w; return at; }), TIMES.paint[1]];
  }
  return starts;
};
export type Stroke = { from: number; to: number; now: number; left: number; right: number; isUp: boolean; wet: number; i: number };
/** The painted part of every lane, and how wet it still is. */
export const strokesAt = (t: number): Stroke[] => range(LANES).flatMap((i) => {
  const [a, b] = [startsOf()[i], startsOf()[i + 1]];
  if (t <= a) return [];
  const lane = laneOf(i);
  return [{ ...lane, now: mix(lane.from, lane.to, smooth(ramp(t, a, b))), left: lane.x - LANE / 2 - (i ? 2.5 : 0), right: lane.x + LANE / 2 + (i < LANES - 1 ? 2.5 : 0), wet: 1 - ramp(t, b + 6, b + 6 + DRIES), i }];
});

export type Tool = { x: number; y: number; yaw: number; spin: number; tilt: number; isOnWall: boolean };
/** Where a roller starts and which free strip beside the words it uses (null: it flies straight). */
export type Way = { homeX: number; homeY: number; lane: number | null; low: number; high: number };
/** From its place on the floor up to (`x`, `y`): sideways into the strip, up on edge, then to the wall. */
const travel = (way: Way, x: number, y: number, k: number): Pick<Tool, "x" | "y" | "yaw"> => {
  const e = smooth(k);
  if (way.lane === null) return { x: mix(way.homeX, x, e), y: mix(way.homeY, y, e) - 34 * Math.sin(Math.PI * e), yaw: 0.9 * Math.sin(Math.PI * e) };
  const at = mix(way.homeY, y, e);
  const inLane = 1 - smooth(ramp(at, way.low, Math.max(way.low + 1, way.homeY)));
  const out = smooth(1 - ramp(at, y, Math.max(y + 1, way.high))); // with a small headline the wall ends close to the strip
  return { x: mix(mix(way.homeX, way.lane, inLane), x, out), y: at, yaw: (Math.PI / 2) * 0.93 * inLane * (1 - out) };
};
const TURNS = 0.24; // share of a stroke
export const rollerAt = (way: Way, t: number): Tool => {
  const first = laneOf(0);
  const last = laneOf(LANES - 1);
  if (t < TIMES.go[0]) {
    // it rolls to and fro in the tray and takes up paint
    const k = ramp(t, ...TIMES.dip);
    const roll = Math.sin(k * Math.PI * 4) * 9 * Math.sin(Math.PI * k);
    return { x: way.homeX + roll, y: way.homeY + roll * 0.16, yaw: 0, spin: roll / ROLLER.r, tilt: 0, isOnWall: false };
  }
  if (t < TIMES.go[1]) return { ...travel(way, first.x, first.from, ramp(t, ...TIMES.go)), spin: t * 0.03, tilt: 0, isOnWall: false };
  if (t < TIMES.paint[1]) {
    const i = Math.max(0, startsOf().findIndex((s) => s > t) - 1);
    const k = ramp(t, startsOf()[i], startsOf()[i + 1]);
    const lane = laneOf(i);
    // it goes over to the next lane in one soft movement, half of it at the end of this stroke, half at the start of the next
    const over = i < LANES - 1 && k > 1 - TURNS ? smooth((k - 1 + TURNS) / (2 * TURNS)) : i > 0 && k < TURNS ? smooth(0.5 + k / (2 * TURNS)) - 1 : 0;
    const y = mix(lane.from, lane.to, smooth(k));
    return { x: lane.x + over * LANE, y, yaw: 0, spin: y / ROLLER.r, tilt: 5 * Math.sin(k * Math.PI) * (lane.isUp ? 1 : -1), isOnWall: true };
  }
  const k = ramp(t, ...TIMES.back);
  return { ...travel(way, last.x, last.to, 1 - k), spin: k, tilt: 0, isOnWall: false };
};
/** The small roller: up on the other side, one stripe from right to left, back to its tin. */
export const smallRollerAt = (way: Way, t: number): Tool => {
  const y = STRIPE.top + STRIPE.tall / 2 - 1;
  const [from, to] = [FIELD.right - 2, FIELD.left + 2];
  if (t < TIMES.stripe[0]) return { ...travel(way, from, y, ramp(t, ...TIMES.small)), spin: 0, tilt: 0, isOnWall: false };
  if (t < TIMES.stripe[1]) { const x = mix(from, to, smooth(ramp(t, ...TIMES.stripe))); return { x, y, yaw: 0, spin: x / 5, tilt: 0, isOnWall: true }; }
  // back to the right behind the object, then down
  const k = ramp(t, ...TIMES.smallBack);
  if (k < 0.45) return { x: mix(to, from + 6, smooth(k / 0.45)), y: y - 12 * Math.sin((Math.PI * k) / 0.45), yaw: 0, spin: 0, tilt: 0, isOnWall: false };
  return { ...travel(way, from + 6, y, 1 - (k - 0.45) / 0.55), spin: 0, tilt: 0, isOnWall: false };
};
export const stripeAt = (t: number) => ({ from: mix(FIELD.right, FIELD.left, smooth(ramp(t, ...TIMES.stripe))), isThere: t > TIMES.stripe[0], wet: 1 - ramp(t, TIMES.stripe[1], TIMES.stripe[1] + DRIES) });

/** The outline that is masked: from the skirting up, over the peak, down again. */
const CORNERS = [[FIELD.left, SKIRT], [FIELD.left, FIELD.eaves], [FIELD.x, FIELD.peak], [FIELD.right, FIELD.eaves], [FIELD.right, SKIRT]] as const;
const SIDES = CORNERS.slice(1).map(([x, y], i) => ({ from: CORNERS[i], to: [x, y] as const, long: Math.hypot(x - CORNERS[i][0], y - CORNERS[i][1]) }));
export const AROUND = SIDES.reduce((sum, { long }) => sum + long, 0);
export const onOutline = (way: number) => {
  let rest = way;
  for (const [i, { from, to, long }] of SIDES.entries()) {
    if (rest <= long || i === SIDES.length - 1) { const k = Math.min(1, rest / long); return { x: mix(from[0], to[0], k), y: mix(from[1], to[1], k), angle: Math.atan2(to[1] - from[1], to[0] - from[0]) }; }
    rest -= long;
  }
  return { x: 0, y: 0, angle: 0 };
};
/** Corners of the outline between two points of the way, with both points themselves. */
export const outlineBetween = (from: number, to: number) => {
  const points: [number, number][] = [];
  if (to <= from) return points;
  const a = onOutline(from); const b = onOutline(to);
  points.push([a.x, a.y]);
  let sum = 0;
  for (const { to: corner, long } of SIDES) { sum += long; if (sum > from && sum < to) points.push([corner[0], corner[1]]); }
  points.push([b.x, b.y]);
  return points;
};
export const tapeAt = (t: number) => {
  const laid = AROUND * smooth(ramp(t, ...TIMES.tape));
  const pulled = AROUND * soft(t, ...TIMES.peel);
  return { laid, pulled, roll: 11 - 3.4 * (laid / AROUND), ball: 2.6 * soft(pulled, 0, 40) + Math.sqrt((pulled * 0.62) / Math.PI) };
};
/** The ball of tape falls (beside the words, on a Short) into the bucket. */
export const ballAt = (t: number, at: { x: number; y: number }, r: number) => {
  const age = t - TIMES.peel[1];
  if (age < 0) return null;
  // a bucket that stands on the same floor needs a hop
  const hop = at.y < SKIRT + 30 ? -5.6 : 0;
  // it starts where the last bit of tape was wound up
  const [fromX, fromY, wound] = [FIELD.right + Math.cos(Math.PI / 2 - 1.2) * r * 1.8, SKIRT + Math.sin(Math.PI / 2 - 1.2) * r * 1.8, AROUND / Math.max(4, r)];
  const fall = (-hop + Math.sqrt(Math.max(0, hop * hop + 2 * GRAVITY * (at.y - fromY)))) / GRAVITY;
  const flown = Math.min(fall, rollOn(age, hop ? 5 : 1));
  const rest = Math.max(0, rollOn(age, hop ? 5 : 1) - fall);
  return { x: mix(fromX, at.x, hop ? flown / Math.max(1, fall) : smooth(ramp(flown, 0, Math.min(fall, 24)))), y: fromY + hop * flown + (GRAVITY / 2) * flown * flown + 6 * settleIn(rest, 22), turn: wound + flown * 0.12, r };
};

export type Drip = { x: number; from: number; y: number; r: number };
export const dripsAt = (t: number): Drip[] => range(9).flatMap((i) => {
  const lane = Math.floor(pick(i, "drl") * LANES);
  const age = t - startsOf()[lane + 1] - 2 - pick(i, "drs") * 12;
  if (age < 0) return [];
  const x = laneOf(lane).x + (pick(i, "drx") - 0.5) * LANE;
  const from = mix(roofAt(x) + 14, STRIPE.top - 30, pick(i, "dry"));
  return [{ x, from, y: from + mix(12, 36, pick(i, "drq")) * (1 - Math.exp(-rollOn(age, 10) / 32)), r: mix(1.5, 2.6, pick(i, "drr")) * soft(age, 0, 16) }];
});
/** Fine drops that the quick sleeve throws off, and thick ones that fall while it is carried up. */
export const spatterAt = (way: Way, t: number) => range(54).flatMap((i) => {
  const born = mix(TIMES.paint[0], TIMES.paint[1] - 6, i / 54);
  const age = t - born;
  if (age < 0 || age > 38) return [];
  const flown = age * 0.45;
  const at = rollerAt(way, born);
  const side = pick(i, "spw") * 2 - 1;
  return [{ x: at.x + side * 20 + side * flown * 1.2, y: at.y - flown * mix(0.4, 2.4, pick(i, "spv")) + 0.33 * flown * flown, r: mix(0.8, 2, pick(i, "spr")) * soft(age, 0, 6) * (1 - soft(age, 12, 38)) }];
});
export const fallingAt = (way: Way, floor: number, t: number) => range(6).map((i) => {
  const born = TIMES.go[0] + 4 + i * 3.6;
  const at = rollerAt(way, born);
  const age = t - born;
  const fall = Math.sqrt((2 * Math.max(1, floor - at.y)) / GRAVITY);
  const x = at.x + (pick(i, "fpx") - 0.5) * 20;
  return { x, y: at.y + (GRAVITY / 2) * Math.max(0, age) ** 2, state: age < 0 ? ("none" as const) : age < fall ? ("falls" as const) : ("lies" as const), age: age - fall, r: mix(2, 3.4, pick(i, "fpr")) * soft(age, 0, Math.min(10, fall)), i };
});
