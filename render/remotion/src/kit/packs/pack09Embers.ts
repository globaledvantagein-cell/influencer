import { mix, pick, range } from "../vfxTools";
import { pointAfter, pointAt, type Spot } from "./pack09Ways";
import { soft } from "./softMotion";

/**
 * One spark lights a fire, and the fire sends its embers back up. Units of the object's board, time in frames.
 *  - A fire breathes: it puffs with 1.5 / sqrt(width in metres) per second. This one is 0.6 m wide and filmed at half speed:
 *    once in 32 ticks. With every puff a tongue tears off at the top and goes out on its way up.
 *  - The waves in a flame run upwards and get longer, because the hot gas gets faster. The fire draws air in from all sides,
 *    so its tongues lean to the middle, and two fires next to each other lean to one another.
 *  - Embers are light: they go with the warm air, which slows down on the way up as it mixes with cold air. They cool from
 *    yellow over orange and red to grey ash, small ones first, and ash sinks slowly in wide swings.
 *  - A log that burns through sinks over as a stick that stands on one end does: slowly at first, then softly to the ground.
 */
export const LANDS = 50; // the first spark reaches the wood
export const PUFF = 32;
export const FALLS = 166; // a log breaks and throws up a cloud of embers
const AGAIN = 170; // later the wood only cracks, for ever
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

export type Fire = { x: number; y: number; k: number; lean: number };
export const firesOf = (isShort: boolean, foot: number): Fire[] => isShort ? [{ x: 100, y: foot - 38, k: 1, lean: 0 }] : [{ x: -178, y: 183, k: 0.82, lean: 0.13 }, { x: 378, y: 183, k: 0.82, lean: -0.13 }];

/** The spark: let go by the object, slowed by the air, swinging like a leaf round the words down to the wood. */
export const sparkAt = (t: number, side: number, fire: Fire, lane: number, isShort: boolean): Spot | null => {
  const k = (t - 6) / (LANDS - 6);
  if (k <= 0 || k >= 1) return null;
  const far = 0.18 * k + 0.82 * k * k; // it is still getting faster when it lands
  const stops: Spot[] = isShort ? [[100 + side * 60, 96], [100 + side * lane, 176], [100 + side * lane, 318], [fire.x, fire.y - 12]] : [[100 + side * 66, 60], [100 + side * 120, 40], [100 + side * 210, 80], [fire.x, fire.y - 24]];
  const [x, y] = pointAt(stops, far);
  return [x + 4 * Math.sin(t / 9), y];
};
/** Strength of the fire: tinder first, then the logs catch, a push of air when one falls. */
export const heatAt = (t: number) => { const age = t - LANDS; return age <= 0 ? 0 : 0.2 * smooth(age / 24) + 0.8 * smooth((age - 12) / 60) + 0.1 * Math.exp(-(((t - FALLS - 30) / 20) ** 2)); };
/** Turn of the log that falls (degrees from its place, 0 ... 52). */
export const logAt = (t: number) => 52 * soft(t, FALLS, FALLS + 48);

/** Flame tongues of one layer (0 = outer ... 2 = core): middle line with half widths, from the wood to the tip. */
const LAYERS = [{ count: 7, spread: 40, high: 132, wide: 13 }, { count: 6, spread: 29, high: 112, wide: 10.5 }, { count: 4, spread: 18, high: 86, wide: 8.5 }];
export const tonguesAt = (t: number, layer: number, heat: number, lean: number) => {
  const { count, spread, high, wide } = LAYERS[layer];
  return range(count).map((i) => {
    const seed = layer * 10 + i;
    const across = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const puff = 0.5 + 0.5 * Math.sin(((t + pick(seed, "tongue") * 60) / (PUFF * mix(0.9, 1.25, pick(seed, "tongue-beat")))) * Math.PI * 2);
    const h = heat * high * (1 - 0.5 * Math.abs(across) ** 1.3) * mix(0.62, 1.06, puff);
    const w = wide * Math.sqrt(heat) * mix(0.85, 1.12, pick(seed, "tongue-w"));
    return range(13).map((n) => {
      const s = n / 12;
      const wave = Math.sin(Math.PI * 2 * (1.25 * s ** 0.75 - t / PUFF / 1.1) + seed * 2.1) * 0.085 * h * s ** 1.2;
      return [across * spread * (1 - 0.42 * s) + wave + lean * h * s * s, -h * s, w * (0.6 + 1.25 * s) * (1 - s) ** 0.85] as const;
    });
  });
};
/** Tongues that tore off: they rise above the fire, get smaller and are gone after one breath. */
export const tornAt = (t: number, heat: number, lean: number) => range(2).flatMap((i) => {
  const n = Math.floor(t / PUFF) - i;
  const age = t - n * PUFF;
  const k = age / (PUFF * 1.7);
  if (k >= 1 || heat < 0.6) return [];
  const seen = soft(k, 0, 0.3) * soft(heat, 0.6, 0.95);
  const [x, y] = [(pick(n, "torn") - 0.5) * 24 + lean * 100, -heat * mix(104, 132, 1 - (1 - k) ** 2)];
  const size = 9.5 * (1 - k) * heat * seen;
  return [range(7).map((q) => { const s = q / 6; return [x + 2.5 * Math.sin(s * 4 - t / 8), y - s * size * 2.4, size * 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.88)) ** 0.8] as const; })];
});

/* ---------------------------------------------------------------- embers */
export type Ember = { x: number; y: number; r: number; heat: number; turn: number; dx: number; dy: number; isFront: boolean };
type Way = Spot[];
/** From the fire past the words and round the object up to the brand mark; `side` = -1 left, 1 right. */
export const waysOf = (fires: Fire[], isShort: boolean, lane: number, top: number): Way[] => isShort
  ? [-1, 1].map((side): Way => [[100 + side * 8, fires[0].y - 40], [100 + side * 62, fires[0].y - 112], [100 + side * lane, 322], [100 + side * lane, 262], [100 + side * (lane - 3), 200], [100 + side * 118, 118], [100 + side * 112, 40], [100 + side * 70, top], [100 + side * 20, top - 6]])
  : fires.map(({ x, y }, i): Way => { const side = i ? 1 : -1; return [[x, y - 36], [x - side * 10, y - 104], [x - side * 58, 60], [100 + side * 138, 20], [100 + side * 86, top + 8], [100 - side * 10, top], [100 - side * 80, top + 16]]; });
const [FAST, SLOW, CALMS] = [2.7, 1.05, 70];
const EVERY = 2.4;
const [SHORT_LIFE, LONG_LIFE] = [170, 310];
/** Embers in the air: a steady stream, and a cloud of 46 when the log falls or the wood cracks (18). */
export const embersAt = (t: number, ways: Way[], share: number, narrow: number): Ember[] => {
  const steady = range(Math.ceil((LONG_LIFE / EVERY) * share)).map((i) => { const n = Math.floor(t / EVERY) - i; return { id: n, at: n * EVERY }; }).filter(({ at }) => at > LANDS + 26);
  const cracks = t < FALLS + 6 ? [] : [{ at: FALLS + 22, count: 46 }, ...range(3).map((i) => ({ at: FALLS + (Math.floor((t - FALLS) / AGAIN) - i) * AGAIN, count: 18 })).filter(({ at }) => at > FALLS)];
  const clouds = cracks.flatMap(({ at, count }) => range(Math.round(count * share)).map((i) => ({ id: 5000 + at * 50 + i, at: at + 40 * pick(at + i, "ember-late") })));
  return [...steady, ...clouds].flatMap(({ id, at }) => {
    const age = t - at;
    if (age < 0) return [];
    const way = ways[(id >= 5000 ? id : Math.floor(pick(id, "ember-side") * 97)) % ways.length];
    const pace = mix(0.8, 1.18, pick(id, "ember-pace"));
    const placed = (a: number) => {
      const far = pace * (SLOW * a + (FAST - SLOW) * CALMS * (1 - Math.exp(-a / CALMS)));
      const p = pointAfter(way, far);
      if (!p) return null;
      // eddies: they swing wider the higher they are, but stay narrow beside the words
      const isBeside = Math.exp(-(((p[1] - 262) / 62) ** 2));
      const swing = mix(4 + far * 0.055, 4, isBeside) * narrow;
      const [q, w] = [pick(id, "ember-turn") * 6.28, mix(0.035, 0.085, pick(id, "ember-beat"))];
      return [p[0] + swing * Math.sin(a * w + q) + (pick(id, "ember-x") - 0.5) * mix(42, 11, isBeside) * narrow, p[1] + swing * 0.5 * Math.cos(a * w * 1.3 + q)] as const;
    };
    const [now, before] = [placed(age), placed(Math.max(0, age - 1))];
    if (!now || !before) return [];
    const big = mix(1, 3.7, pick(id, "ember-r") ** 1.8);
    const heat = Math.exp(-age / mix(125, 280, big / 3.7));
    const life = mix(SHORT_LIFE, LONG_LIFE, pick(id, "ember-life"));
    const r = big * soft(age, 0, 18) * (1 - soft(age, life - 60, life));
    return r < 0.05 ? [] : [{ x: now[0], y: now[1], r, heat: heat * (0.9 + 0.1 * Math.sin(age * 0.16 + id)), turn: age * 2.6 + id * 40, dx: now[0] - before[0], dy: now[1] - before[1], isFront: pick(id, "ember-front") < 0.4 }];
  });
};
/** Embers that jump out of the fire, land on the ground beside it and glow away. */
export const jumpersAt = (t: number) => range(9).flatMap((i) => {
  const every = mix(125, 200, pick(i, "jump-every"));
  const n = Math.floor((t - LANDS - 40 + i * 13) / every);
  const age = (t - LANDS - 40 + i * 13) - n * every;
  if (n < 0) return [];
  const seed = n * 9 + i;
  const [vx, vy, pull] = [(pick(seed, "jump-x") < 0.5 ? -1 : 1) * mix(0.8, 1.45, pick(seed, "jump-v")), -mix(1.1, 1.9, pick(seed, "jump-up")), 0.06];
  const lands = (-vy + Math.sqrt(vy * vy + 2 * pull * 22)) / pull;
  const a = Math.min(age, lands);
  // on the ground it rolls on a little
  return [{ x: vx * (a + 5 * (1 - Math.exp(-(age - a) / 7))), y: -20 + vy * a + (pull / 2) * a * a, r: 2 * soft(age, 0, 10) * (1 - soft(age, 84, 122)) * soft(heatAt(t), 0.5, 0.85), heat: Math.exp(-age / 40) }];
});
/** How brown the dough on the sticks is. */
export const bakedAt = (t: number) => smooth((t - 80) / 170);
