import { mix, pick, ramp, range } from "../vfxTools";
import type { P } from "./pack25Tide";

/**
 * A whirlpool that takes in forms and has to give one boat back. Time in frames, lengths in pixels of a Short.
 *  - Round the middle the water turns with G / (r² + c²): like a solid disc inside c = 96 px, slower and slower outside.
 *  - It also sinks: the same amount of water passes every circle, so r² falls evenly and everything that floats follows the
 *    curve angle = K ln((r0² + c²) / (r² + c²)), a spiral that gets steeper to the middle.
 *  - The surface hangs down with the square of the speed: DEEP / (1 + r² / c²). Seen from the side, the near wall is hidden behind the lip.
 *  - When the turning stops, the hole fills, the water swings over its level and back (damped) and rings run out.
 */
const CORE = 96;
const G = 4700;
const SINK = 1450; // 2 x how fast r² falls
const K = G / SINK;
export const LIP = 172; // from here on inwards the near wall is hidden
export const [CATCH, SAVED, FILLS, RISES] = [156, 222, 216, 246];
const smooth = (x: number) => x * x * (3 - 2 * x);
const strongAt = (t: number) => smooth(ramp(t, 6, 66)) * (1 - smooth(ramp(t, 200, FILLS + 26)));
let sums: number[] | undefined;
/** Time as the water feels it: it stands still when the whirl does. */
export const turned = (t: number) => {
  sums ??= range(300).reduce<number[]>((all, i) => [...all, (all[i - 1] ?? 0) + strongAt(i)], []);
  const s = Math.min(298.999, Math.max(0, t));
  return mix(sums[Math.floor(s)], sums[Math.floor(s) + 1], s % 1);
};
export const deepAt = (t: number) => { const after = t - FILLS - 18; return strongAt(t) ** 2 - (after > 0 ? 0.26 * Math.exp(-after / 20) * Math.sin(after * 0.21) : 0); };
export type View = { x: number; y: number; k: number; flat: number };
const DEEP = 270;
export const sag = (r: number) => DEEP / (1 + (r / CORE) ** 2);
/** The surface on the page. `q` = depth now (1 = full). */
export const seen = (v: View, q: number, r: number, a: number): P => [v.x + v.k * r * Math.cos(a), v.y + v.k * (r * Math.sin(a) * v.flat + q * (sag(r) - sag(520)))];
/** Lowest visible point of the hole at the page place x. */
const lipAt = (v: View, q: number, x: number) => { const d = Math.min(1, Math.abs(x - v.x) / (LIP * v.k)); return v.y + v.k * (LIP * Math.sqrt(1 - d * d) * v.flat + q * (sag(LIP) - sag(520))); };
export const isHidden = (v: View, q: number, r: number, [x, y]: P) => q > 0.12 && r < LIP && y > lipAt(v, q, x) - 1;
/** A circle of the hole, with the two waves that turn in it; what lies behind the lip is cut off. */
export const circleAt = (v: View, q: number, r: number, feel: number, n = 60): P[] => range(n).map((i): P => {
  const a = (i / n) * Math.PI * 2;
  const p = seen(v, q, r * (1 + 0.045 * q * Math.sin(2 * a - 5.2 * Math.log(r) - feel * 0.09) + 0.02 * q * Math.sin(5 * a + 3 * Math.log(r) - feel * 0.13)), a);
  return r < LIP && q > 0.05 ? [p[0], Math.min(p[1], lipAt(v, q, p[0]))] : p;
});
/** Something that floats: starts at r0 and `a0`, `age` in felt time. */
export const driftAt = (r0: number, a0: number, age: number) => {
  const rr = r0 * r0 - SINK * age;
  if (rr <= 0) return null;
  return { r: Math.sqrt(rr), a: a0 + K * Math.log((r0 * r0 + CORE * CORE) / (rr + CORE * CORE)) };
};
/** Foam: stripes that follow the water, thin at the ends. They come one after the other for ever. */
export const foamAt = (v: View, q: number, t: number, count: number) => {
  const feel = turned(t);
  return range(count).map((i) => {
    const r0 = mix(300, 620, pick(i, "foamr"));
    const life = (r0 * r0 - 900) / SINK;
    const [n, age] = [Math.floor((feel + pick(i, "foamt") * life) / life), (feel + pick(i, "foamt") * life) % life];
    const a0 = pick(i * 7 + n, "foama") * Math.PI * 2;
    const long = mix(5, 15, pick(i, "foaml"));
    const side = range(9).map((j) => { const d = driftAt(r0, a0, Math.max(0, age - (j / 8) * long)); if (!d) return null; const p = seen(v, q, d.r, d.a); return { p, isHid: isHidden(v, q, d.r, p), fat: Math.sin(Math.PI * Math.min(1, (j + 0.4) / 8.4)) * mix(2.2, 6.4, pick(i, "foamw")) * v.k * Math.min(1, d.r / 130 + 0.25) }; });
    const good = side.filter((s): s is NonNullable<typeof s> => !!s && !s.isHid);
    if (good.length < 4) return null;
    return { isDark: i % 5 === 0, line: [...good.map(({ p, fat }): P => [p[0], p[1] - fat * 0.7]), ...[...good].reverse().map(({ p, fat }): P => [p[0], p[1] + fat * 0.7])] };
  }).filter((s): s is NonNullable<typeof s> => !!s);
};
/** The forms: each comes from outside, is drawn in and goes down. After CATCH no new ones come. */
export const formsAt = (t: number, count: number) => {
  const feel = turned(t);
  const last = turned(CATCH + 10);
  return range(count).flatMap((i) => {
    const r0 = mix(380, 650, pick(i, "formr"));
    const life = (r0 * r0) / SINK;
    const first = -pick(i, "formt") * life * 0.9;
    const n = Math.floor((feel - first) / life);
    const born = first + n * life;
    const d = born > last ? null : driftAt(r0, mix(-0.2, 1.7, pick(i * 5 + n, "forma")), feel - born);
    return d && d.r > 26 ? [{ i: i + n * count, ...d, fresh: Math.min(1, (feel - born) / 9), spin: pick(i + n * 9, "spin") * 6.3 + (feel - born) * 0.012 * (i % 2 ? 1 : -1) }] : [];
  });
};
/** How the page directions "along" and "inwards" look on the surface: the matrix for something flat that floats there. */
export const lyingAt = (v: View, q: number, r: number, a: number, turn: number, size: number) => {
  const p = seen(v, q, r, a);
  const [x1, x2] = [seen(v, q, r, a + 6 / r), seen(v, q, r - 6, a)];
  const [ax, ay, rx, ry] = [(x1[0] - p[0]) / 6, (x1[1] - p[1]) / 6, (x2[0] - p[0]) / 6, (x2[1] - p[1]) / 6];
  const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size];
  return { p, matrix: `matrix(${[c * ax + s * rx, c * ay + s * ry, -s * ax + c * rx, -s * ay + c * ry, p[0], p[1]].map((n) => n.toFixed(3)).join(" ")})` };
};
/** The boat goes round, a little closer every time; at CATCH it is at the right side, still outside the lip. */
const boatR = (t: number) => mix(410, 236, smooth(ramp(t, 20, CATCH)));
export const boatAt = (t: number) => { let a = 0.42; for (let s = Math.min(t, CATCH); s < CATCH; s += 2) a -= (2 * G * strongAt(s)) / (boatR(s) ** 2 + CORE * CORE); return { r: boatR(t), a }; };
/** 0 .. 1 of the way out: first the rope must become tight, then the boat gives way slowly, then it comes. */
export const pulledAt = (t: number) => { const s = ramp(t, CATCH + 8, SAVED); return s * s * (3 - 2 * s) * mix(0.8, 1, s) ; };
/** Scars the turning water leaves in the wall of the hole: thin spirals, all turning together. */
export const scarsAt = (v: View, q: number, feel: number, count: number) => range(count).map((i) => {
  const line = range(18).map((j) => { const r = mix(mix(230, 330, pick(i, "scar")), 40, j / 17); const p = seen(v, q, r, (i / count) * 6.283 + feel * 0.07 + 0.9 * K * Math.log(250 / r)); return isHidden(v, q, r, p) ? null : p; });
  const cut = line.findIndex((p) => !p);
  return line.slice(0, cut < 0 ? undefined : cut).filter((p): p is P => !!p);
}).filter((l) => l.length > 3);
