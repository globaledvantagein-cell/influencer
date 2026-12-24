import { mix, pick, ramp, range } from "../vfxTools";

/**
 * A stepped gable as in Lübeck or Wismar, built round the object. Units: the object's board, y down, ground at `GROUND`.
 * - Running bond: every course is moved by half a brick; every fourth course is of dark glazed bricks.
 * - A round arch cannot stand before its last stone: a wooden centring carries the ring until the keystone sits.
 * - The ring is laid from both sides at the same time, or the centring would tip over. The gable follows on top of it.
 * - Bricks leap from their pallet and are weightless from then on: free fall with `GRAVITY` up to just above their place.
 *   In real life 9.81 m/s² would be 1.2 units per frame² for a brick 0.24 m long; a little slower reads better.
 */
export const GROUND = 190;
export const COURSE = 11;
export const LONG = 32;
const GRAVITY = 0.74;
export const ARCH = { x: 100, y: 102, inner: 94, outer: 112, depth: 8 };
/** Steps of the gable: up to which distance from the middle, and how many courses high. */
export const STEPS = [{ to: 50, courses: 19 }, { to: 82, courses: 17 }, { to: 110, courses: 15 }, { to: 140, courses: 12 }, { to: 172, courses: 9 }] as const;
export const COPING = 5.5;
const CLOSE = 1.9; // frames between two pairs of one pack
const PIERS = 8; // courses under the spring of the arch
const TIMES = { piers: [30, 86], centring: [64, 88], ring: [93, 126], keystone: 136, gable: [124, 164], coping: [162, 176] } as const;
export const KEYSTONE_AT = TIMES.keystone;
export const OPENS_AT = 180;
export const LAMPS_AT = 202;

export type Kind = "brick" | "ring" | "keystone" | "coping";
export type Brick = { x: number; y: number; w: number; h: number; turn: number; kind: Kind; tone: number; side: -1 | 1; land: number; seed: number; pair: number; half: -1 | 0 | 1 };
type Loose = Omit<Brick, "land" | "pair" | "half">;
/** Where things stand on this page: `from` = the two pallets, `lane` = free strip beside the words (null = the way up is free). */
export type Yard = { from: readonly [number, number]; fromY: number; scale: number; lane: readonly [number, number] | null; words: { top: number; bottom: number }; ceiling: number };

let bricks: Brick[] | undefined;
/** All bricks in their final place with the frame in which each one lands. */
export const bricksOf = (): Brick[] => {
  if (bricks) return bricks;
  const wall: Loose[] = [];
  const add = (side: -1 | 1, from: number, to: number, course: number, kind: Kind = "brick") => {
    const seed = wall.length;
    const tone = course % 4 === 3 ? 5 : Math.floor(pick(seed, "bkt") ** 1.3 * 5);
    wall.push({ x: 100 + (side * (from + to)) / 2, y: GROUND - (course + 0.5) * COURSE, w: to - from, h: COURSE, turn: 0, kind, tone, side, seed });
  };
  for (let course = 0; course < STEPS[0].courses; course++) {
    const outer = [...STEPS].reverse().find(({ courses }) => courses > course)?.to ?? 0;
    const low = GROUND - course * COURSE; // lower edge of the course: there the arch is widest
    const inner = low > ARCH.y ? ARCH.inner : low < ARCH.y - ARCH.outer ? 0 : Math.sqrt(Math.max(0, (ARCH.outer - 5) ** 2 - (ARCH.y - low) ** 2));
    for (const side of [-1, 1] as const) {
      // joints of the bond, seen from the outer edge; short rests join their neighbour
      let from = outer;
      const first = (course + (side > 0 ? 1 : 0)) % 2 ? LONG / 2 : LONG;
      const cuts = [outer];
      for (let next = outer - first; next > inner + 6; next -= LONG) cuts.push(next);
      cuts.push(inner);
      for (const cut of cuts.slice(1)) { add(side, cut, from, course); from = cut; }
    }
  }
  const pieces = 21;
  range(pieces).forEach((i) => {
    const half = Math.PI / pieces / 2;
    const angle = (i + 0.5) * half * 2 - Math.PI / 2;
    const r = (ARCH.inner + ARCH.outer) / 2;
    const isKey = i === (pieces - 1) / 2;
    wall.push({ x: ARCH.x + Math.sin(angle) * r, y: ARCH.y - Math.cos(angle) * r, w: Math.tan(half) * r * 2, h: ARCH.outer - ARCH.inner, turn: angle, kind: isKey ? "keystone" : "ring", tone: i % 2 ? 5 : 1 + (i % 3), side: angle < 0 ? -1 : 1, seed: 400 + i });
  });
  STEPS.forEach(({ to, courses }, i) => {
    const from = i ? STEPS[i - 1].to : 0;
    for (const side of i ? ([-1, 1] as const) : ([1] as const)) {
      const x = i ? 100 + side * ((from + to) / 2 + 1.5) : 100;
      wall.push({ x, y: GROUND - courses * COURSE - COPING / 2, w: i ? to - from + 1 : to * 2 + 5, h: COPING, turn: 0, kind: "coping", tone: 6, side, seed: 500 + i * 2 + (side > 0 ? 1 : 0) });
    }
  });
  const time = (group: Loose[], [a, b]: readonly [number, number], order: (brick: Loose) => number) => [-1, 1].flatMap((side) => {
    const own = group.filter((brick) => brick.side === side).sort((p, q) => order(p) - order(q));
    // bricks leave the pallet in twos, as they lie there, and two pairs close behind each other: a calm stream with gaps
    const isPacked = own[0]?.kind !== "coping";
    const [pack, inPair] = isPacked ? [4, 2] : [1, 1];
    const last = Math.max(1, Math.ceil(own.length / pack) - 1);
    return own.map((brick, i): Brick => ({ ...brick, land: mix(a, b, Math.floor(i / pack) / last) + Math.floor((i % pack) / inPair) * CLOSE + (side > 0 ? 0.6 : 0), pair: own[i - (i % inPair)].seed, half: isPacked ? (i % 2 ? 1 : -1) : 0 }));
  });
  const upward = ({ x, y }: Loose) => Math.round((GROUND - y) / COURSE) * 1000 - Math.abs(x - 100);
  const plain = wall.filter(({ kind }) => kind === "brick");
  bricks = [
    ...time(plain.filter(({ y }) => y > GROUND - PIERS * COURSE), TIMES.piers, upward),
    ...time(plain.filter(({ y }) => y <= GROUND - PIERS * COURSE), TIMES.gable, upward),
    ...time(wall.filter(({ kind }) => kind === "ring"), TIMES.ring, ({ turn }) => -Math.abs(turn)),
    ...wall.filter(({ kind }) => kind === "keystone").map((brick) => ({ ...brick, land: TIMES.keystone, pair: brick.seed, half: 0 as const })),
    ...time(wall.filter(({ kind }) => kind === "coping"), TIMES.coping, ({ y }) => -y),
  ];
  return bricks;
};

const smooth = (k: number) => k * k * (3 - 2 * k);
export const PILE = { rows: 7, columns: 2, deep: 4 };
/** The place in the pile from which a brick leaves: row after row, each row `PILE.deep` bricks deep. */
const slotOf = (order: number) => ({ column: order % PILE.columns, row: PILE.rows - 1 - (Math.floor(order / (PILE.columns * PILE.deep)) % PILE.rows) });

export type Flight = Brick & { start: number; up: number; peak: number; fromX: number; fromY: number; order: number; lane: number };
const flights = new Map<string, Flight[]>();
export const flightsOf = (yard: Yard): Flight[] => {
  const key = JSON.stringify(yard);
  const known = flights.get(key);
  if (known) return known;
  const all = [-1, 1].flatMap((side) => {
    const s = side > 0 ? 1 : 0;
    const own = bricksOf().filter((brick) => brick.side === side).map((brick) => {
      // some rise higher than others, so they do not meet where all of them are slow
      const peak = Math.max(brick.y - mix(5, 34, pick(Math.round(brick.land / 3), "bkp")), Math.min(brick.y - 4, yard.ceiling));
      return { brick, peak, start: brick.land - Math.sqrt((2 * (brick.y - peak)) / GRAVITY) - Math.sqrt((2 * Math.max(0, yard.fromY - peak)) / GRAVITY) };
    });
    // whoever leaves first takes the top of the pile
    own.sort((p, q) => p.start - q.start || p.brick.half - q.brick.half);
    return own.map(({ brick, peak: wanted }, order): Flight => {
      const { column, row } = slotOf(order);
      const isStone = brick.kind === "keystone" || brick.kind === "coping";
      const fromX = yard.from[s] + (isStone ? 0 : (column - 0.5) * LONG * yard.scale);
      const fromY = yard.fromY - (row + 0.5) * COURSE * yard.scale;
      const peak = Math.min(wanted, fromY - 6); // it has to leap at least a little
      const up = Math.sqrt((2 * (fromY - peak)) / GRAVITY);
      const lane = yard.lane ? yard.lane[s] + brick.half * 5.8 : 0;
      return { ...brick, peak, order, fromX, fromY, up, lane, start: brick.land - up - Math.sqrt((2 * (brick.y - peak)) / GRAVITY) };
    });
  });
  flights.set(key, all);
  return all;
};
export type Flying = { x: number; y: number; turn: number; scale: number; state: "waiting" | "air" | "laid"; age: number };
/** One brick at `t`. In the air: free fall in y; past the words it keeps to the strip beside them. */
export const brickAt = (b: Flight, yard: Yard, t: number): Flying => {
  if (t >= b.land) {
    // it presses the mortar together and swings up again: a spring of 0.2 seconds
    const age = t - b.land;
    const press = b.kind === "keystone" ? 4 : 1.5;
    return { x: b.x, y: b.y + press * Math.exp(-age / 3.2) * Math.cos(age * 1.05) - press * Math.exp(-age / 1.4), turn: b.turn, scale: 1, state: "laid", age };
  }
  const age = t - b.start;
  if (age < 0) return { x: b.fromX, y: b.fromY, turn: 0, scale: yard.scale, state: "waiting", age };
  const all = b.land - b.start;
  const y = b.peak + (GRAVITY / 2) * (age - b.up) ** 2;
  const when = (height: number) => b.up - Math.sqrt((2 * Math.max(0, height - b.peak)) / GRAVITY);
  const k = age / all;
  if (!yard.lane || b.fromY < yard.words.top) return { x: mix(b.fromX, b.x, k), y, turn: b.turn + b.side * Math.PI * 2 * (1 - k) * (b.kind === "coping" ? 0 : 1), scale: mix(yard.scale, 1, Math.min(1, k * 2)), state: "air", age };
  const [low, high] = [when(yard.words.bottom + 14), when(yard.words.top - 6)];
  const [rise, turnIn] = [smooth(ramp(age, 0, Math.max(1, low))), smooth(ramp(age, high, all))];
  // it flies past the words standing on end, then tips over to its place
  const upright = b.kind === "keystone" ? 0 : b.side * (Math.PI / 2);
  return { x: age < high ? mix(b.fromX, b.lane, rise) : mix(b.lane, b.x, turnIn), y, turn: age < high ? upright * rise + 0.08 * Math.sin(age * 0.6 + b.pair) * rise : mix(upright, b.turn + (b.kind === "keystone" ? 0 : b.side * Math.PI), turnIn), scale: mix(yard.scale, 1, rise), state: "air", age };
};
/** The bricks still visible on one pallet; behind each of them `PILE.deep` - 1 others wait. */
export const pileAt = (yard: Yard, t: number, side: -1 | 1) => {
  const gone = Math.floor(flightsOf(yard).filter((b) => b.side === side && t >= b.start).length / (PILE.columns * PILE.deep));
  return range(PILE.rows * PILE.columns).slice(gone * PILE.columns).map((n) => ({ column: n % PILE.columns, row: PILE.rows - 1 - Math.floor(n / PILE.columns), n }));
};

/** The trowel of one side works where the next bricks will land; `lift` = it comes and goes. */
export const trowelAt = (t: number, side: -1 | 1) => {
  let [sum, x, y] = [0, 0, 0];
  for (const b of bricksOf()) {
    if (b.side !== side || b.kind === "coping") continue;
    const weight = Math.exp(-(((b.land - t - 5) / 4.5) ** 2));
    sum += weight; x += weight * (b.x + side * 5); y += weight * (b.y + (b.kind === "brick" ? COURSE / 2 : 0));
  }
  if (sum < 0.02) return null;
  return { x: x / sum + Math.sin(t * 0.9 + side) * 4.5, y: y / sum - 3, tilt: Math.sin(t * 0.9 + side + 1) * 9 };
};
/** The mason's line: the string along the upper edge of the course at work. */
export const lineAt = (t: number) => {
  let [sum, y] = [0, 0];
  for (const b of bricksOf()) if (b.kind === "brick") { const w = Math.exp(-(((b.land - t) / 5) ** 2)); sum += w; y += w * (b.y - COURSE / 2); }
  return sum < 0.4 ? null : y / sum;
};

/** The centring: its two halves swing in from the jambs, are wedged up, carry the ring, sink a little when the wedges are out, and swing back. */
export const centringAt = (t: number) => {
  const settle = t > TIMES.keystone ? 1.2 * Math.exp(-(t - TIMES.keystone) / 4) * Math.cos((t - TIMES.keystone) * 0.9) : 0;
  const swing = ramp(t, OPENS_AT, OPENS_AT + 20) ** 2; // pushed off, it gets faster like any door that falls open
  const shut = 1 - (1 - ramp(t, TIMES.centring[0], TIMES.centring[1])) ** 3;
  return { sink: 5 * smooth(ramp(t, OPENS_AT - 10, OPENS_AT - 3)) + settle, width: Math.min(shut, Math.cos((swing * Math.PI) / 2)), isThere: t > TIMES.centring[0] && t < OPENS_AT + 20 };
};

/** Crumbs and dust from every landing: thrown to the sides, then they fall. */
export const crumbsAt = (t: number) => bricksOf().flatMap((b) => {
  const age = t - b.land;
  if (age < 0 || age > 20) return [];
  const strength = b.kind === "keystone" ? 12 : b.kind === "coping" ? 4 : 2;
  return range(strength).map((i) => {
    const way = pick(b.seed * 13 + i, "bkw") * 2 - 1;
    return { x: b.x + way * b.w * 0.5 + way * age * 1.1, y: b.y + b.h * 0.45 - age * mix(0.3, 1.5, pick(b.seed * 13 + i, "bkv")) + (GRAVITY / 2) * 0.55 * age * age * 0.5, r: mix(0.7, 1.9, pick(b.seed * 13 + i, "bkr")) * (1 - age / 22) };
  });
});
export const puffsAt = (t: number) => bricksOf().flatMap((b) => {
  const age = t - b.land;
  const big = b.kind === "keystone" ? 2.6 : b.kind === "coping" ? 1.5 : 1;
  return age < 0 || age > 16 ? [] : [-1, 1].map((way) => ({ x: b.x + way * (b.w * 0.45 + 7 * big * (1 - Math.exp(-age / 5))), y: b.y + b.h * 0.4 - age * 0.12, r: big * (1.4 + 3.2 * (1 - Math.exp(-age / 6))) * (1 - age / 17), age }));
});

/** A sparrow: it sits, is startled when the bricks start to leap, and comes back when the work is done. */
export const sparrowAt = (t: number, seed: number) => {
  const [leaves, comes] = [4 + seed * 5, 180 + seed * 9];
  const away = t < comes ? ramp(t, leaves, leaves + 34) : 1 - ramp(t, comes, comes + 34);
  const isFlying = away > 0 && away < 1;
  const way = seed % 2 ? 1 : -1;
  // it pushes off, climbs in waves: a few beats, then a moment with closed wings
  return { x: way * 170 * away ** 1.5, y: -96 * away ** 0.8 + (isFlying ? Math.sin(t * 0.55 + seed) * 4 : 0), isFlying, isAway: away >= 1, beat: Math.sin(t * 2.2 + seed), hop: isFlying ? 0 : Math.max(0, Math.sin(t * 0.42 + seed * 2)) ** 6 * 2.4, way: t < comes ? way : -way };
};
