import { mix, pick, ramp, range } from "../vfxTools";
import { type Dot, n1, open, oval, poly, smooth, turnsOf, wayOf } from "./pack26Page";
import { soft } from "./packTiming";

/**
 * Liquid gold of `bruttoNetto`, in closed form: every moment is worked out from `t` alone, so it is exact between two frames.
 *  - A jet falls freely (v² = v0² + 2 g d) and carries the same amount everywhere, so its width goes with 1 / root of the speed;
 *    small waves on it grow on the way down (Plateau and Rayleigh) until it breaks.
 *  - A surface in a glass is the sum of its first standing waves (deep water: their speed goes with the root of the number),
 *    a dent where the jet comes in and rings that run away from it.
 * Lengths are pixels of the lab, y = 0 on the bench and minus above it.
 */
export const PULL = 0.55; // px per tick²: slow motion
const falls = (v0: number, age: number) => (age <= 0 ? 0 : v0 * age + (PULL * age * age) / 2);
export const fallTime = (v0: number, d: number) => (Math.sqrt(v0 * v0 + 2 * PULL * d) - v0) / PULL;

/** Outline of a falling jet between its tail and its head. */
export type Jet = { x: number; from: number; to: number; v0: number; wide: number; start: number; end: number; seed: number };
export const jetPath = ({ x, from, to, v0, wide, start, end, seed }: Jet, t: number) => {
  const whole = to - from;
  const [head, tail] = [Math.min(whole, falls(v0, t - start)), falls(v0, t - end)];
  if (head - tail < 2 || tail >= whole) return "";
  const n = 22;
  const side = (s: 1 | -1) => range(n + 1).map((i): Dot => {
    const d = mix(tail, head, i / n);
    const v = Math.sqrt(v0 * v0 + 2 * PULL * d);
    const round = Math.sqrt(Math.min(1, (head - d) / (wide * 0.6) + Math.max(0, falls(v0, t - start) - whole) / 20)) * Math.sqrt(Math.min(1, (d - tail) / (wide * 1.2) + (1 - soft(tail, 0, 26))));
    const wave = 1 + Math.min(0.24, d * 0.0016) * Math.sin(d * 0.1 - t * 0.62 + seed) + 0.05 * Math.sin(d * 0.047 - t * 0.31 + seed * 2);
    const sway = Math.sin(d * 0.018 - t * 0.14 + seed) * d * 0.011;
    return [x + sway + s * (wide / 2) * Math.sqrt(v0 / v) * wave * round, from + d];
  });
  return `${smooth([...side(1), ...side(-1).reverse()], true)}`;
};
/** How strongly a jet beats on the surface: 0 before it arrives and after its end. */
export const beats = ({ v0, from, to, start, end }: Jet, t: number) => { const late = fallTime(v0, to - from); return soft(t, start + late - 2, start + late + 12) * (1 - soft(t, end + late - 8, end + late + 14)); };
/** Drops that hang on a closed tap, let go and fall: paths of the drops, and their rings on the surface (age since they fell in). */
export const dripsOf = (x: number, from: number, to: number, t: number, since: number, every: number, r: number) => {
  const [hang, whole] = [every * 0.62, to - from];
  const late = Math.sqrt((2 * whole) / PULL);
  let drops = "";
  const rings: number[] = [];
  turnsOf(t, since, every, hang + late + 40).forEach(({ age }) => {
    const grown = r * Math.cbrt(ramp(age, 0, hang));
    const d = age < hang ? 0 : (PULL * (age - hang) ** 2) / 2;
    if (d < whole && grown > 0.4) { const long = 1 + 0.5 * ramp(age, hang * 0.6, hang + 4) - 0.35 * ramp(age, hang + 4, hang + 14); drops += `M${n1(x)} ${n1(from + d - grown * 0.6 * long)}C${n1(x + grown * 0.4)} ${n1(from + d + grown * 0.3)} ${n1(x + grown)} ${n1(from + d + grown * 0.7 * long)} ${n1(x)} ${n1(from + d + grown * 1.9 * long)}C${n1(x - grown)} ${n1(from + d + grown * 0.7 * long)} ${n1(x - grown * 0.4)} ${n1(from + d + grown * 0.3)} ${n1(x)} ${n1(from + d - grown * 0.6 * long)}Z`; }
    if (age > hang + late) rings.push(age - hang - late);
  });
  return { drops, rings };
};

/** Height of the surface over its rest, `x` from the middle, `w` = half the width there. */
export const waveAt = (x: number, w: number, t: number, power: number, hit: number, seed: number, rings: readonly number[] = []) => {
  const u = (x + w) / (2 * w);
  let y = 0;
  const size = Math.min(1, w / 90);
  for (let n = 1; n <= 4; n++) y += ((3.6 * size) / n) * (0.2 + power) * Math.cos(n * Math.PI * u) * Math.sin(0.155 * Math.sqrt(n / size) * t + seed * n * 1.7);
  const away = Math.sqrt((x - hit) ** 2 + 16) - 4;
  y -= power * size * (9 * Math.exp(-((away / 15) ** 2)) - 5 * Math.exp(-(((away - 25) / 11) ** 2)));
  y += power * size * 2.4 * Math.cos(away * 0.24 - t * 0.5) * Math.exp(-away / 60);
  for (const age of rings) { const r = age * 2.1; y += 3 * size * (1 - soft(age, 6, 38)) * soft(age, 0, 5) * Math.exp(-(((away - r) / 8) ** 2)); }
  return y;
};

/* ------------------------------------------------------------------ glasses */
/** Right half of a glass from its mouth to its foot, x from the middle. */
export type Glass = { side: Dot[]; path: string; mouth: number; top: number; half: (y: number) => number };
export const glassOf = (dots: readonly Dot[]): Glass => {
  const { dots: side } = wayOf(dots, 8);
  const [first, last] = [side[0], side[side.length - 1]];
  return {
    side, mouth: first[0], top: first[1],
    path: `${open(side)}L${open([...side].reverse().map(([x, y]): Dot => [-x, y])).slice(1)}Z`,
    half: (y) => { const i = side.findIndex((q) => q[1] >= y); if (i < 0) return last[0]; if (i === 0) return first[0]; const [a, b] = [side[i - 1], side[i]]; return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1] || 1)); },
  };
};
/** What is in a glass: the body under the near edge of the surface, and the surface seen a little from above. */
export const fillOf = (glass: Glass, level: number, t: number, power: number, hit: number, seed: number, rings?: readonly number[]) => {
  const w = Math.max(4, glass.half(level) + 1);
  const deep = w * 0.15;
  const n = w > 100 ? 34 : 18;
  const edge = (s: 1 | -1) => range(n + 1).map((i): Dot => { const x = -w + (i / n) * 2 * w; const u = x / w; return [x, level + s * deep * Math.sqrt(Math.max(0, 1 - u * u)) - waveAt(x, w, t - (s < 0 ? 5 : 0), power * (s < 0 ? 0.6 : 1), hit, seed, rings)]; });
  const [near, far] = [edge(1), edge(-1)];
  return { body: `${open(near)}L${n1(w + 60)} ${n1(near[n][1])}V20H${n1(-w - 60)}V${n1(near[0][1])}Z`, face: poly([...far, ...near.reverse()]), line: open(edge(1)), w, deep };
};
/** Drops thrown up where a jet goes in, foam that runs away from there, and air that was pulled down and comes up again. */
export const splashOf = (hit: number, level: number, w: number, depth: number, t: number, from: number, until: number, size: number) => {
  const drops = turnsOf(t, from, 2.5, 30, until).map(({ i, age }) => {
    const [vx, vy] = [mix(-2.6, 2.6, pick(i, "nsx")), mix(3.2, 7.2, pick(i, "nsy"))];
    const y = vy * age - (PULL * 0.66 * age * age) / 2;
    return y > 0 ? oval(hit + (vx * 5 + vx * age) * size, level - y * size, mix(2, 5.4, pick(i, "nsr") ** 2) * size * soft(y, 0, 9)) : "";
  }).join("");
  const foam = turnsOf(t, from, 3, 54, until).map(({ i, age }) => { const side = pick(i, "nfs") < 0.5 ? -1 : 1; const far = Math.min(w - 8, (16 + 44 * (1 - Math.exp(-age / 22)) * mix(0.6, 1.5, pick(i, "nfd"))) * size); return oval(hit + side * far, level + mix(-0.5, 0.9, pick(i, "nfy")) * w * 0.1, mix(3, 8, pick(i, "nfr")) * size * soft(age, 0, 8) * (1 - soft(age, 30, 54))); }).join("");
  const air = turnsOf(t, from, 2, 62, until).map(({ i, age }) => { const down = depth * mix(0.35, 0.85, pick(i, "nad")); const k = age / 62; const y = down * Math.sin(Math.PI * Math.pow(k, 0.6)); const out = mix(-1, 1, pick(i, "nax")); return oval(hit + (out * 12 + out * 60 * k + Math.sin(age * 0.24 + i) * 3) * size, level + 6 + y, mix(1.8, 5, pick(i, "nar")) * size * soft(age, 0, 8) * (1 - soft(age, 52, 62))); }).join("");
  return { drops, foam, air };
};
/** A band of liquid that flies free: middle line, half width, lines of light. `half` gives half its width at `s`. */
export const bandOf = (points: readonly { x: number; y: number; dx: number; dy: number; h: number }[]) => {
  const edge = (k: number) => points.map(({ x, y, dx, dy, h }): Dot => [x - dy * h * k, y + dx * h * k]);
  return { body: poly([...edge(1), ...edge(-1).reverse()]), edges: open(edge(1)) + open(edge(-1)), light: open(edge(-0.42)), shade: open(edge(0.5)) };
};
