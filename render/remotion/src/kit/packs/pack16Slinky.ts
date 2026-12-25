import { mix, ramp, range } from "../vfxTools";
import { hump, settle, soft } from "./packTiming";

/**
 * A walking spring ("Slinky"). It has two ends and N turns; one end stands on a spot while the other flies over it to the
 * next one, so the ends take turns, as in the real toy. Flight number j goes from spot j - 2 over spot j - 1 to spot j
 * (the first one is thrown from the top of the stack). In between, the turns run over the arch from the old stack to the new.
 * - The free end flies as a thrown thing does: even speed sideways, a parabola up and down.
 * - An arch with circular shape that turns by the angle a has its chord at a / 2: so the end tips over while it flies.
 * - Every turn hangs on those above it: the gap between two turns grows with the weight below, nothing at the foot,
 *   most at the top of the arch.
 * - Turns pour over the arch like a chain over a pulley: slow start, then faster and faster until the stack is empty.
 */
export const TURNS = 30;
type P = readonly [number, number];
/** Times (frames) and places of a walk. `reach(j)` = height of the arch between spot j - 1 and j, `gap` = distance of two closed turns, `mid` = share of a flight until the end is above the other stack. */
export type Walk = { spot: (j: number, t: number) => P; take: (j: number) => number; land: (j: number) => number; reach: (j: number) => number; mid: (j: number) => number; pop: (j: number) => number; r: number; gap: number; open: number };
/** One place of the spring: middle, direction along it (radians, 0 = right, y down) and which turn it is. */
export type Bit = { x: number; y: number; a: number; turn: number };

const bezier = (p: P[], s: number): P => { const q = 1 - s; const w = [q * q * q, 3 * q * q * s, 3 * q * s * s, s * s * s]; return [0, 1].map((k) => w.reduce((sum, v, i) => sum + v * p[i][k], 0)) as unknown as P; };
const slope = (p: P[], s: number) => { const q = 1 - s; const w = [3 * q * q, 6 * q * s, 3 * s * s]; const [x, y] = [0, 1].map((k) => w.reduce((sum, v, i) => sum + v * (p[i + 1][k] - p[i][k]), 0)); return Math.atan2(y, x); };
const lengthOf = (p: P[]) => { let [sum, last] = [0, p[0]]; for (let i = 1; i <= 12; i++) { const at = bezier(p, i / 12); sum += Math.hypot(at[0] - last[0], at[1] - last[1]); last = at; } return sum; };
const legOf = (p: P[]) => Math.hypot(p[4][0] - p[3][0], p[4][1] - p[3][1]);
const footOf = (p: P[]) => Math.hypot(p[0][0] - p[5][0], p[0][1] - p[5][1]);
/** Place and direction on an arch with a straight leg at its end and one at its start (from p[5]), `s` = share of the whole length. */
const onArch = (p: P[], s: number) => {
  const [bend, leg, foot] = [lengthOf(p), legOf(p), footOf(p)];
  const at = (s * (bend + leg + foot) - foot) / bend;
  if (at < 0) { const q = 1 + (at * bend) / foot; return { x: mix(p[5][0], p[0][0], q), y: mix(p[5][1], p[0][1], q), a: slope(p, 0.005) }; }
  if (at < 1) { const [x, y] = bezier(p, at); return { x, y, a: slope(p, Math.min(0.995, Math.max(0.005, at))) }; }
  const q = leg > 0 ? ((at - 1) * bend) / leg : 0;
  return { x: p[3][0] + (p[4][0] - p[3][0]) * q, y: p[3][1] + (p[4][1] - p[3][1]) * q, a: slope(p, 0.995) };
};
const hermite = (a: number, va: number, b: number, vb: number, s: number) => { const [s2, s3] = [s * s, s * s * s]; return (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * va + (3 * s2 - 2 * s3) * b + (s3 - s2) * vb; };

/** Part of a flight, 0 to 1: it starts and lands softly, in between it goes on evenly. */
const glide = (t: number, from: number, to: number) => mix(ramp(t, from, to), soft(t, from, to), 0.85);
/** Number of the flight that is under way or was the last one. */
export const flightNo = (w: Walk, t: number) => { let j = 0; while (t >= w.take(j + 1)) j++; return j; };

/** The free end during flight `j`; `top` = upper end of the stack it flies over. */
const endAt = (w: Walk, j: number, t: number, foot: P): P => {
  const u = glide(t, w.take(j), w.land(j));
  const to = w.spot(j, t);
  const m = j === 1 ? 0 : w.mid(j);
  const over: P = [foot[0], foot[1] - w.gap * TURNS - (j === 1 ? 0 : w.r * 0.85)];
  // the second half: thrown from above the stack, `pop` = how much higher it gets
  const long = 1 - m;
  const drop = to[1] - over[1];
  const up = w.pop(j);
  const vy = -2 * up - 2 * Math.sqrt(up * (up + Math.max(0, drop)));
  const vx = to[0] - over[0];
  if (u >= m) { const s = (u - m) / long; return [over[0] + vx * s, over[1] + vy * s + (drop - vy) * s * s]; }
  const from = w.spot(j - 2, t);
  const s = u / m;
  const same = m / long; // the same speed where the two halves meet
  return [hermite(from[0], (over[0] - from[0]) * 0.5, over[0], vx * same, s), hermite(from[1], -w.reach(j - 1) * 2.6, over[1], vy * same, s)];
};

/** All places along the spring, `per` for each turn, from its first end to its last. */
export const springAt = (w: Walk, t: number, per = 14): Bit[] => {
  const j = flightNo(w, t);
  const isFlying = j > 0 && t < w.land(j);
  const old = w.spot(Math.max(0, j - 1), t);
  const since = t - w.land(j);
  // a landing presses the turns together for a moment and the arch rocks
  const rest = w.take(j + 1) - w.land(j);
  const press = j > 0 && !isFlying ? hump(since, rest) : 0;
  const rock = j > 0 && !isFlying ? w.r * 0.12 * hump(since, rest) : 0;
  const last = j > 1 ? t - w.take(j) : 99;
  const sway = settle(last, w.r * 0.1, 44);
  let [stay, arch, come] = [TURNS, 0, 0];
  let curve: P[] = [];
  if (j > 0) {
    const next = w.spot(j, t);
    const u = glide(t, w.take(j), w.land(j));
    const m = j === 1 ? 0 : w.mid(j);
    const flow = isFlying ? 0 : soft(ramp(t, w.land(j), w.take(j + 1)) ** 1.2, 0, 1);
    arch = 10;
    for (let k = 0; k < 6; k++) {
      come = flow * Math.max(0, TURNS - arch);
      stay = TURNS - arch - come;
      const from: P = [old[0], old[1] - stay * w.gap];
      const to: P = isFlying ? endAt(w, j, t, old) : [next[0], next[1] - come * w.gap];
      const [cx, cy] = [to[0] - from[0], to[1] - from[1]];
      const chord = Math.max(4, Math.hypot(cx, cy));
      const lean = Math.atan2(cx, -cy); // of the chord, 0 = upright
      const way = Math.sign(next[0] - old[0]) || 1;
      let turn = isFlying ? Math.max(-Math.PI, Math.min(Math.PI, 2 * lean)) : way * Math.PI;
      let share = 1; // how far the end is tied to the shape of the arch it leaves or makes
      if (isFlying) {
        const isLate = u >= m;
        const s = isLate ? (u - m) / (1 - m) : 1 - u / m;
        const side = isLate ? way : -(Math.sign(old[0] - w.spot(j - 2, t)[0]) || 1);
        share = s ** 3;
        const tight = 2 * Math.asin(Math.min(1, chord / (2.15 * w.r))); // turns that touch at the inside of the bend cannot be bent further
        turn = Math.max(-tight, Math.min(tight, mix(turn, side * Math.PI, share)));
      }
      const span = isFlying && u < m ? j - 1 : j;
      const round = Math.abs(turn) < 0.05 ? chord / 3 : ((4 / 3) * Math.tan(turn / 4) * chord) / (2 * Math.sin(turn / 2));
      const arm = mix(Math.min(round, w.r * 2.4), (4 / 3) * w.reach(span), share);
      // a foot that stands much lower: the arch ends level with its start and goes on as a straight leg
      const leg = share * Math.max(0, to[1] - from[1]);
      // and the other way round, when the end leaves a place above its foot
      const climb = isFlying && u < m ? share * Math.max(0, from[1] - to[1]) : 0;
      const start: P = [from[0], from[1] - climb];
      const [dx, dy] = [Math.sin(turn), -Math.cos(turn)];
      const hip: P = [to[0] - dx * leg, to[1] - dy * leg];
      curve = [start, [from[0] + rock * 2 + sway, start[1] - arm], [hip[0] - dx * arm + rock * 2, hip[1] - dy * arm], hip, to, from];
      arch = Math.min(TURNS - 1.5, Math.max(1.5, (lengthOf(curve) + legOf(curve) + footOf(curve)) / w.open));
    }
    come = flow * (TURNS - arch);
    stay = TURNS - arch - come;
  }
  const isTurned = j % 2 === 0 && j > 0; // the ends take turns: the first turn is now the free one
  const bits = range(TURNS * per + 1).map((i): Bit => {
    const turn = i / per;
    const q = isTurned ? TURNS - turn : turn;
    const flip = isTurned ? Math.PI : 0;
    if (q <= stay || j === 0) return { x: old[0] + (sway * q) / TURNS, y: old[1] - q * w.gap, a: -Math.PI / 2 + flip, turn };
    if (q < stay + arch || come === 0) { const n = Math.min(1, (q - stay) / arch); const s = n - (0.72 / (2 * Math.PI)) * Math.sin(2 * Math.PI * n); const q0 = onArch(curve, s); return { ...q0, a: q0.a + flip, turn }; }
    const at = w.spot(j, t);
    const down = TURNS - q;
    return { x: at[0], y: at[1] - down * w.gap * (1 - 0.22 * press), a: Math.PI / 2 + flip, turn };
  });
  return bits;
};

/** The wire seen from the side, slightly from above and from the right: front and back half of every turn as lists of points. */
export const wireOf = (bits: Bit[], r: number, per: number) => range(TURNS).map((n) => {
  const place = (i: number): P => { const b = bits[i]; const u = b.turn * 2 * Math.PI; const [c, s] = [Math.cos(u) * r, Math.sin(u) * r]; return [b.x - Math.sin(b.a) * c + s * 0.2, b.y + Math.cos(b.a) * c + s * 0.24]; };
  const [a, b] = [n * per, (n + 0.5) * per];
  return { front: range(per / 2 + 1).map((k) => place(a + k)), back: range(per / 2 + 1).map((k) => place(b + k)) };
});

/** The escalator: a path of its steps, flat at both ends, 30 degrees in between. `s` in steps from the top; gives the tread's middle. */
export type Stairs = { x: number; y: number; going: number; rise: number; steps: number };
export const treadAt = (e: Stairs, s: number): P => {
  // slope fades in and out over one step at both landings
  const soft = (v: number) => (v <= -0.5 ? 0 : v >= 0.5 ? v : (v + 0.5) ** 2 / 2);
  return [e.x - s * e.going, e.y + (soft(s - 0.5) - soft(s - 0.5 - e.steps)) * e.rise];
};
