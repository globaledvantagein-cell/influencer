import { mix, pick, ramp, range } from "../vfxTools";
import { lineThrough, type Spot } from "./pack09Ways";
import { soft, soften } from "./softMotion";

/**
 * A sparkler draws with light, as on a photo with a long exposure. Units of the object's board, time in frames.
 *  - A hand that draws obeys the two-thirds law: speed ~ curvature^(-1/3), quick on long lines, slow in tight bends. The whole
 *    way is timed with it.
 *  - Sparks are grains of iron that burn in the air: thrown out in all directions, stopped by the air after a few
 *    centimetres; the carbon in them bursts the drop at the end into a little star.
 *  - The burning zone creeps down the wire at an even speed. The bare wire above it glows for a second and turns grey.
 *  - A burnt sparkler belongs in a glass of water: it sinks in, hisses and gives off a puff of steam.
 */
export const LIGHTS = 42;
export const DRAWS = 50;
const LASTS = 186;
export const ENDS = DRAWS + LASTS;
export const DIPS = ENDS + 84; // the wire touches the water
const [SINKS_FROM, SINKS_FOR] = [DIPS - 34, 62];

export type Stage = { isShort: boolean; jar: Spot; candle: Spot; glass: Spot };
export const stageOf = (isShort: boolean, half: number, foot: number): Stage => isShort
  ? { isShort, jar: [100 - half + 36, foot - 16], candle: [100 - half + 72, foot - 13], glass: [100 + half - 38, foot - 16] }
  : { isShort, jar: [100 - half + 34, foot - 14], candle: [100 - half + 70, foot - 12], glass: [100 + half - 36, foot - 14] };

/** One and a half turns of loops round the object, from its left side over the top to its right side. */
const WREATH = { y: 88, wide: 128, high: 93, loop: 13.5, count: 13 };
const wreath = (top: number): Spot[] => range(561).map((i) => {
  const a = Math.PI + (i / 560) * Math.PI * 3;
  const swing = a * WREATH.count + 0.6;
  const loop = WREATH.loop * Math.min(1, i / 30, (560 - i) / 30);
  return [100 + WREATH.wide * Math.cos(a) + loop * Math.cos(swing), Math.max(top, WREATH.y + WREATH.high * Math.sin(a) + loop * Math.sin(swing))];
});
/** A four-leaved clover in one line: four hearts that meet in the middle; it starts and ends there. */
const clover = (x: number, y: number, size: number): Spot[] => range(241).map((i) => {
  const a = (i / 240) * Math.PI * 2;
  const inLeaf = ((a / (Math.PI / 2)) % 1) - 0.5;
  const r = size * Math.max(0, Math.sin(2 * a) ** 2) ** 0.3 * (1 - 0.24 * Math.exp(-((inLeaf / 0.1) ** 2)));
  return [x + r * Math.cos(a), y - r * Math.sin(a)];
});
/** A five-pointed star in one line, its tips a little round. */
const star = (x: number, y: number, size: number): Spot[] => {
  const tips = range(6).map((i): Spot => { const a = Math.PI * (0.7 + 0.8 * i); return [x + size * Math.cos(a), y + size * Math.sin(a)]; });
  return tips.slice(1).flatMap((b, i) => range(24).map((n): Spot => { const k = n / 24; return [mix(tips[i][0], b[0], k), mix(tips[i][1], b[1], k)]; }));
};
export type Trail = { x: number; y: number; at: number; hairs: Spot[] }[];
const STEP = 3;
const known: Record<string, Trail> = {};
export const trailOf = ({ isShort, candle }: Stage, half: number, foot: number, top: number): Trail => (known[`${isShort}-${half.toFixed(0)}-${foot.toFixed(0)}`] ??= (() => {
  const lane = isShort ? half - 15 : half - 26;
  const start: Spot = [candle[0], candle[1] - 27];
  const raw: Spot[] = isShort
    ? [...lineThrough([start, [100 - lane + 8, foot - 118], [100 - lane, 318], [100 - lane, 226], [100 - lane + 7, 150], [-28, 94]]), ...wreath(top), ...lineThrough([[228, 90], [100 + lane - 8, 128], [100 + lane, 214], [100 + lane, 306], [100 + lane - 20, 372], [160, 407], [100, foot - 112]]), ...clover(100, foot - 112, 72), ...lineThrough([[100, foot - 112], [109, foot - 82], [107, foot - 46], [84, foot - 24], [66, foot - 36], [77, foot - 50]])]
    : [...lineThrough([start, [100 - lane - 4, 330], [100 - lane, 250], [100 - lane + 4, 190], [100 - 330, 170], [-140 + 62 * Math.cos(Math.PI * 0.7), 88 + 62 * Math.sin(Math.PI * 0.7)]]), ...star(-140, 88, 62), ...lineThrough([[-140 + 62 * Math.cos(Math.PI * 0.7), 88 + 62 * Math.sin(Math.PI * 0.7)], [-120, 160], [-52, 142], [-28, 94]]), ...wreath(top), ...lineThrough([[228, 90], [268, 104], [340, 88]]), ...clover(340, 88, 64), ...lineThrough([[340, 88], [352, 130], [392, 176], [100 + lane - 26, 186], [100 + lane, 250], [100 + lane - 2, 306], [100 + lane - 34, 342], [100 + lane - 58, 322], [100 + lane - 40, 306]])];
  // points at even distances, then the time each one takes: two-thirds law, with a limit for straight lines and corners
  const even: Spot[] = [raw[0]];
  for (const p of raw) for (;;) {
    const last = even[even.length - 1];
    const long = Math.hypot(p[0] - last[0], p[1] - last[1]);
    if (long < STEP) break;
    even.push([last[0] + ((p[0] - last[0]) / long) * STEP, last[1] + ((p[1] - last[1]) / long) * STEP]);
  }
  const bend = even.map((_, i) => { const [a, b, c] = [even[Math.max(0, i - 2)], even[i], even[Math.min(even.length - 1, i + 2)]]; const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) / (STEP * 2); });
  const cost = bend.map((_, i) => { const near = bend.slice(Math.max(0, i - 3), i + 4); return (0.03 + near.reduce((sum, v) => sum + v, 0) / near.length) ** (1 / 3) * (1 + 1.6 * Math.exp(-i / 9) + 1.4 * Math.exp(-(even.length - i) / 9)); });
  const total = cost.reduce((sum, v) => sum + v, 0);
  let spent = 0;
  return even.map(([x, y], i) => {
    spent += cost[i];
    return { x, y, at: DRAWS + (spent / total) * LASTS, hairs: range(2).map((n): Spot => { const a = pick(i * 2 + n, "hair") * 6.28; const long = mix(3.5, 9, pick(i * 2 + n, "hair-long") ** 1.7); return [long * Math.cos(a), long * Math.sin(a)]; }) };
  });
})());
/** Number of points drawn so far. */
export const drawnAt = (trail: Trail, t: number) => { let [low, high] = [0, trail.length]; while (low < high) { const mid = (low + high) >> 1; if (trail[mid].at <= t) low = mid + 1; else high = mid; } return low; };

/* ---------------------------------------------------------------- the wire */
export const COAT = 60;
export const GRIP = 34;
/** The burning point, the direction of the grip (radians) and how much of the coat is burnt. */
export type Wire = { x: number; y: number; turn: number; burnt: number; isWet: boolean };
export const headOf = (trail: Trail, t: number): Spot => { const n = drawnAt(trail, t); const [a, b] = [trail[Math.max(0, n - 1)], trail[Math.min(trail.length - 1, n)]]; const k = b.at > a.at ? Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at))) : 0; return [mix(a.x, b.x, k), mix(a.y, b.y, k)]; };
export const burntAt = (t: number) => 0.94 * ramp(t, LIGHTS, ENDS + 4);
export const wireAt = (stage: Stage, trail: Trail, t: number): Wire => {
  const { jar, glass } = stage;
  const burnt = burntAt(t);
  const start = trail[0];
  if (t < DRAWS) {
    // out of the jar, over the rim, down into the flame of the candle
    const k = soften((t - 14) / 28);
    return { x: mix(jar[0] + 7, start.x, k), y: mix(jar[1] - 78, start.y, k) - 16 * Math.sin(Math.PI * k), turn: mix(1.72, 2.55, k), burnt, isWet: false };
  }
  const gripOf = (time: number) => { const [x, y] = headOf(trail, time); const long = (1 - burntAt(time)) * COAT + GRIP; const free = Math.abs(x - 100) < 150 && y < 212 ? Math.min(0.75, (202 - y) / long) : 0.93; return Math.asin(Math.max(-0.3, free)); };
  // it points down to the right, but never into the words below the object; it follows the hand a little late
  const turn = mix(2.55, range(5).reduce((sum, i) => sum + gripOf(t - i * 2.4), 0) / 5, soften((t - DRAWS) / 26));
  if (t <= ENDS + 6) { const [x, y] = headOf(trail, t); return { x, y, turn, burnt, isWet: false }; }
  const end = trail[trail.length - 1];
  const long = COAT + GRIP;
  const over: Spot = [glass[0] - 2, glass[1] - 58 - 0.94 * COAT]; // the burnt end hangs just over the rim
  const go = soften((t - ENDS - 6) / (SINKS_FROM + 6 - ENDS - 6));
  // the hot end goes first: the grip points up, it sinks in slowly and leans against the rim
  const fallen = 55 * soften((t - SINKS_FROM) / SINKS_FOR);
  const lean = 0.2 * soft(t, DIPS, DIPS + 40);
  return { x: mix(end.x, over[0], go), y: mix(end.y, over[1], go) - 0.3 * long * Math.sin(Math.PI * go) + fallen, turn: mix(turn, -Math.PI / 2, go) + lean, burnt, isWet: t > DIPS };
};

export type Ray = { from: Spot; to: Spot; stars: Spot[]; heat: number };
/** Sparks round the burning point. Those that would fly into the words (`isFree`) are left out. */
export const raysAt = (trail: Trail, t: number, share: number, isFree: (p: Spot) => boolean): Ray[] => {
  const PER_TICK = 2;
  const LONGEST = 25;
  return range(LONGEST + 1).flatMap((back) => {
    const born = Math.floor(t) - back;
    if (born < LIGHTS || born > ENDS + 3) return [];
    return range(PER_TICK).flatMap((i) => {
      const seed = born * PER_TICK + i;
      if (pick(seed, "ray-kept") > share) return [];
      const life = mix(11, LONGEST - 1, pick(seed, "ray-life"));
      const age = t - born - pick(seed, "ray-late");
      if (age < 0 || age > life) return [];
      const [x, y] = headOf(trail, Math.max(DRAWS, born));
      // they keep most of the speed of the hand until the air has stopped them
      const [ahead, behind] = [headOf(trail, Math.max(DRAWS, born)), headOf(trail, Math.max(DRAWS, born - 1))];
      const [hx, hy] = [(ahead[0] - behind[0]) * 0.75, (ahead[1] - behind[1]) * 0.75];
      const turn = pick(seed, "ray-turn") * 6.283;
      const speed = mix(2.2, 5.8, pick(seed, "ray-speed"));
      const place = (a: number): Spot => { const way = (1 - Math.exp(-0.115 * a)) / 0.115; return [x + way * (speed * Math.cos(turn) + hx * 0.5), y + way * (speed * Math.sin(turn) + hy * 0.5) + 0.012 * a * a]; };
      // at the end the line runs into its own tip, so nothing vanishes at once
      const [from, to] = [place(Math.max(0, age - 6 * (1 - soft(age, life * 0.55, life)))), place(age)];
      if (!isFree(to) || !isFree(from)) return [];
      const burst = soft(age, life * 0.5, life * 0.8) * (1 - soft(age, life * 0.78, life));
      return [{ from, to, heat: 1 - age / life, stars: burst > 0 && pick(seed, "ray-star") < 0.62 ? range(5).map((n): Spot => { const a = turn + (n - 2) * 0.95 + pick(seed + n, "ray-fork") * 0.5; const r = 7.5 * burst * mix(0.6, 1.1, pick(seed * 3 + n, "ray-arm")); return [to[0] + r * Math.cos(a), to[1] + r * Math.sin(a)]; }) : [] }];
    });
  });
};
/** Glowing beads that drop from the line, slowed by the air: they sink with 0.8 units per tick at the end. */
export const beadsAt = (trail: Trail, t: number, share: number, isFree: (p: Spot) => boolean) => range(Math.round(66 * share)).flatMap((i) => {
  const born = Math.floor(t) - i;
  if (born < DRAWS || born > ENDS || pick(born, "bead") < 0.45) return [];
  const [x, y] = headOf(trail, born);
  const age = t - born;
  const p: Spot = [x + 7 * (pick(born, "bead-x") - 0.5) * (1 - Math.exp(-age / 11)) * 4, y + 0.8 * (age - 11 * (1 - Math.exp(-age / 11)))];
  const life = 66 * share;
  return isFree(p) ? [{ x: p[0], y: p[1], r: mix(0.8, 1.9, pick(born, "bead-r")) * soft(age, 0, 9) * (1 - soft(age, life * 0.4, life - 1)) }] : [];
});
