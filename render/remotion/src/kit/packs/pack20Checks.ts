import { EASE } from "../motion";
import { mix, pick, ramp, range } from "../vfxTools";
import { ellipse, n1, swing } from "./pack14Board";

/**
 * Rain fills a list. Water does all the work, nothing moves by itself:
 * - Drops fall at their final speed, big ones faster than small ones (it goes with the root of their size).
 * - The bucket hangs a little beside its middle. It fills evenly; when the water passes the pivot it tips over, empties and falls
 *   back against its stop, as a tipping rain gauge does. So every bucketful is one more line of the list.
 * - The water runs from cup to cup (a rain chain); a plant grows as an S-curve: slowly, fast, slowly (logistic growth).
 */
export const ROWS = 4;
const TIPS = [70, 106, 142, 178];
export const RAIN = { from: 14, to: 206 };
export const CLEAR = RAIN.to + 6;
const FLOW_FROM = 34; // the first water arrives at the bucket
export const rainAt = (t: number) => ramp(t, RAIN.from, RAIN.from + 26) * (1 - ramp(t, RAIN.to - 24, RAIN.to));
export const flowAt = (t: number) => ramp(t, FLOW_FROM - 6, FLOW_FROM) * (1 - ramp(t, RAIN.to, RAIN.to + 22));

/** Turn of the bucket in degrees, how full it is, and how much runs out of it. */
export const bucketAt = (t: number) => {
  const next = TIPS.findIndex((tip) => t < tip);
  const last = TIPS[(next < 0 ? TIPS.length : next) - 1];
  const age = last === undefined ? 1e3 : t - last;
  const from = last === undefined ? FLOW_FROM : last + 20;
  const until = next < 0 ? TIPS[TIPS.length - 1] + 58 : TIPS[next];
  const level = age < 20 ? 1 - ramp(age, 5, 15) : ramp(t, from, until) * (next < 0 ? 0.62 : 1);
  const tip = age < 9 ? (age / 9) ** 2 : age < 17 ? 1 : age < 24 ? 1 - ((age - 17) / 7) ** 2 : 0;
  return { turn: tip * 68 + swing(age - 24, -9, 0.75, 0.14) + swing(age - 9, 5, 1.2, 0.2) * (age < 17 ? 1 : 0), level, pour: Math.max(0, Math.sin(ramp(age, 5, 18) * Math.PI)) };
};
/** Time since the water has reached line `row` of the list. */
export const wateredFor = (row: number, t: number) => t - TIPS[row] - 13 - row * 5;
/** Water that falls from cup `cup - 1` to cup `cup`: top and bottom end as shares of the way, or null. */
export const streamAt = (cup: number, t: number) => {
  for (let row = cup; row < ROWS; row++) {
    const age = t - TIPS[row] - 8 - cup * 5;
    if (age > 0 && age < 26) return { head: Math.min(1, (age / 5) ** 2), tail: ramp(age, 17, 24) ** 2 };
  }
  return null;
};
const LOGISTIC = (x: number) => 1 / (1 + Math.exp(-x));
const [LOW, HIGH] = [LOGISTIC(-3.4), LOGISTIC(3.4)];
export const growthAt = (age: number, long = 34) => (LOGISTIC(-3.4 + 6.8 * ramp(age, 2, 2 + long)) - LOW) / (HIGH - LOW);
export const tickedAt = (row: number) => TIPS[row] + 13 + row * 5 + 26;
/** The big plant grows a quarter with every line. */
export const bigGrowthAt = (t: number) => range(ROWS).reduce((sum, row) => sum + growthAt(wateredFor(row, t), 38) / ROWS, 0);

/** A leaf as a strip along a bent line. `grown` 0 to 1; a young leaf is short, narrow and rolled in at its tip. Angles in radians, 0 = to the right, up is negative. */
export const leafOf = (x: number, y: number, angle: number, long: number, wide: number, grown: number, bend: number) => {
  const N = 18;
  const reach = long * grown;
  const curl = (1 - grown) * 2.6 * Math.sign(bend || 1);
  const spine: [number, number, number][] = [];
  let [px, py] = [x, y];
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const a = angle + bend * (s - 0.35) + curl * s ** 3;
    spine.push([px, py, a]);
    px += Math.cos(a) * (reach / N);
    py += Math.sin(a) * (reach / N);
  }
  const half = (s: number) => wide * Math.sqrt(grown) * (0.16 * (1 - s) + 0.92 * Math.sin(Math.PI * s ** 0.8) ** 0.85) * (s > 0.999 ? 0 : 1);
  const side = (k: number) => spine.map(([sx, sy, a], i) => { const w = half(i / N) * k; return [sx - Math.sin(a) * w, sy + Math.cos(a) * w] as const; });
  const to = (points: readonly (readonly [number, number])[]) => points.map((p) => `${n1(p[0])} ${n1(p[1])}`).join("L");
  const [a, b] = [side(1), side(-1)];
  const line = spine.map(([sx, sy]) => [sx, sy] as const);
  return {
    outline: `M${to(a)}L${to([...b].reverse())}Z`,
    shade: `M${to(line)}L${to([...a].reverse())}Z`,
    rib: `M${to(line.slice(0, N - 1))}`,
    veins: range(6).map((i) => { const at = 3 + i * 2; const [sx, sy, sa] = spine[at]; const w = half((at + 1.6) / N) * 0.78; const go = reach / N * 1.7; return [1, -1].map((k) => `M${n1(sx)} ${n1(sy)}L${n1(sx + Math.cos(sa) * go - Math.sin(sa) * w * k)} ${n1(sy + Math.sin(sa) * go + Math.cos(sa) * w * k)}`).join(""); }).join(""),
    tip: spine[N], at: (s: number) => spine[Math.round(s * N)],
  };
};

/** Rain between two heights: streaks in two sizes, rings and small splashes where they land. `floorAt` = the ground under drop i. */
export const dropsAt = (seed: string, t: number, count: number, area: { left: number; right: number; top: number; floorAt: (i: number) => number }) => {
  const streaks = ["", ""];
  let [rings, splashes] = ["", ""];
  for (let i = 0; i < count; i++) {
    const big = pick(i, `${seed}r`);
    const v = mix(8, 13, Math.sqrt(big));
    const floor = area.floorAt(i);
    const whole = (floor - area.top) / v; // frames in the air
    const every = Math.ceil(whole) + 11;
    const time = t + pick(i, `${seed}t`) * every;
    const round = Math.floor(time / every);
    const age = time - round * every;
    if (pick(round, `${seed}q${i}`) > rainAt(t - age) * 1.02) continue;
    const x = mix(area.left, area.right, (pick(i, `${seed}x`) + round * 0.618) % 1);
    const slant = 0.09;
    if (age < whole) {
      const y = area.top + age * v;
      const long = Math.min(v * 1.15, y - area.top);
      streaks[big > 0.5 ? 1 : 0] += `M${n1(x + (floor - y + long) * slant)} ${n1(y - long)}L${n1(x + (floor - y) * slant)} ${n1(y)}`;
    } else {
      const q = (age - whole) / 11;
      const r = 2 + 8 * Math.sqrt(q);
      if (q < 1) rings += ellipse(x, floor + 1, r * (0.7 + big * 0.5), r * 0.3);
      // the splash has the shape of a tick
      if (q < 0.6) { const s = (1 + big) * 3.2 * Math.sin((q / 0.6) * Math.PI) ** 0.6; splashes += `M${n1(x - s)} ${n1(floor - s * 1.3)}L${n1(x)} ${n1(floor)}L${n1(x + s * 1.5)} ${n1(floor - s * 2.4)}`; }
    }
  }
  return { streaks, rings, splashes };
};

/** The frog on the barrel enjoys the rain; when the sun comes it jumps in. */
export const FROG_JUMP = CLEAR + 30;
export const frogAt = (t: number) => {
  const age = t - FROG_JUMP;
  const flight = 19;
  const calls = range(ROWS).map((row) => t - tickedAt(row) - 4).filter((a) => a > 0 && a < 26)[0];
  const sac = calls === undefined ? 0 : Math.abs(Math.sin((calls / 26) * Math.PI * 2));
  if (age < 0) return { x: 0, y: 0, turn: 0, squash: 0.16 * ramp(age, -9, -1), sac, isIn: false, splash: -1, calls };
  if (age < flight) { const k = age / flight; return { x: -25 * k, y: -(3.6 * age - (3.6 / flight + 0.055) * age * age) - 0, turn: -100 * EASE.inOut(k), squash: -0.12, sac: 0, isIn: false, splash: -1, calls: undefined }; }
  return { x: -25, y: 0, turn: 0, squash: 0, sac: 0, isIn: true, splash: age - flight, calls: undefined };
};
/** A butterfly comes with the sun: in loops, and settles on the tip of the big tick. Place, and how far its wings are open. */
export const butterflyAt = (t: number, home: { x: number; y: number }) => {
  const age = t - CLEAR - 8;
  if (age < 0) return null;
  const q = EASE.inOut(ramp(age, 0, 56));
  const calm = 1 - ramp(age, 44, 58);
  const x = mix(-96, home.x, q) + Math.sin(age * 0.21) * 13 * calm;
  const y = mix(120, home.y, q) - Math.sin(q * Math.PI) * 46 + Math.sin(age * 0.37) * 9 * calm;
  const beat = age < 58 ? Math.abs(Math.cos(age * 0.62)) : 0.55 + 0.45 * Math.cos((age - 58) * 0.11);
  return { x, y, open: Math.max(0.12, beat), turn: mix(18, -24, q) + Math.sin(age * 0.21) * 12 * calm };
};
