import { EASE } from "../motion";
import { simulate, stateAt } from "../physics";
import { ramp, range } from "../vfxTools";

/**
 * A toy gyroscope on the tip of a tower, and three rings that tumble round the object.
 * - The gyroscope is a heavy spinning top (Lagrange): `lean` from upright, `round` = where its axis points.
 *     lean'' = round'^2 sin cos - SPIN round' sin + PULL sin,   round'' sin = SPIN lean' - 2 round' lean' cos
 *   SPIN = spin of the wheel times its share of the inertia, PULL = weight times arm over inertia. Let go, it first drops,
 *   the axis draws loops (nutation, 2 pi / SPIN = 16 frames), friction in the bearing calms them within two seconds, what
 *   stays is the slow walk round the tower at PULL / SPIN (one round in 110 frames). A knock starts the loops again.
 * - Without its spin it would simply fall over: a quarter of a second. That is why the weight has to pull the cord first.
 * - A motor turns the outer ring. The two others are out of balance (a brass weight on each), so they swing like pendulums
 *   that are shaken by the ring outside them. The object in the middle feels nothing of it.
 */
export const CORD = { from: 34, to: 72 }; // the weight falls and pulls the cord off the axle
export const FREE = 84; // the fork lets go
export const KNOCK = 212; // the hammer hits
export const STORM = 58; // the motor of the rings starts
const SPIN = 0.392;
const PULL = 0.0224;
const REST = 1.28; // lean at which the fork holds it

/** Spin of the wheel, 0 to 1: the cord speeds it up evenly, then the bearing eats a little of it. */
export const spinAt = (t: number) => ramp(t, CORD.from, CORD.to) * Math.exp(-Math.max(0, t - CORD.to) / 5200);
/** Angle of the wheel: radians, as fast as film can show without going backwards. */
export const wheelAt = (t: number) => { const long = CORD.to - CORD.from; const s = Math.max(0, t - CORD.from); return 0.42 * (s < long ? (s * s) / (2 * long) : s - long / 2); };
let topRun: number[][] | undefined;
const LENGTH = 1200;
const top = () => (topRun ??= simulate(LENGTH, [REST, 0, 0, 0], (state, time, dt) => {
  const [lean, dLean, , dRound] = state;
  if (time < FREE) return;
  const spin = SPIN * Math.exp(-(time - CORD.to) / 5200);
  const [s, c] = [Math.sin(lean), Math.cos(lean)];
  const calm = 0.034;
  const steady = PULL / spin;
  if (time >= KNOCK && time < KNOCK + 2) state[3] += 0.036 * dt;
  state[1] += (dRound * dRound * s * c - spin * dRound * s + PULL * s - calm * dLean) * dt;
  state[3] += ((spin * dLean - 2 * dRound * dLean * c) / s - calm * (dRound - steady)) * dt;
  state[0] += state[1] * dt;
  state[2] += state[3] * dt;
}));
/** Direction of the axis from the tip of the tower: x right, y up, z towards us; `START` = where the fork holds it. */
const START = 0.5;
export const axisAt = (t: number) => { const lean = stateAt(top(), 0, t); const round = START + stateAt(top(), 2, t); return { lean, round, axis: [Math.sin(lean) * Math.cos(round), Math.cos(lean), Math.sin(lean) * Math.sin(round)] as const }; };
/** Height the weight has fallen, 0 to 1: even pull, even acceleration; it hits the bench and settles. */
export const weightAt = (t: number) => { const s = ramp(t, CORD.from, CORD.to); const since = t - CORD.to; return since < 0 ? s * s : 1 - 0.05 * Math.exp(-since / 5) * Math.abs(Math.sin(since * 0.6)); };
/** The hammer: held up at the right, falls as a pendulum, is thrown back by the knock and caught by its latch. Radians from hanging. */
const HELD = -1.18;
export const hammerAt = (t: number) => {
  const fall = 14;
  const s = t - (KNOCK - fall);
  if (s < 0) return HELD;
  if (s < fall) return HELD * Math.cos(((s / fall) ** 1.2 * Math.PI) / 2);
  const q = s - fall;
  return q < 24 ? HELD * Math.sin(((q / 24) * Math.PI) / 2) : HELD + 0.05 * Math.exp(-(q - 24) / 6) * Math.sin((q - 24) * 0.7);
};

const SPEED = 0.036;
/** Turn of the outer ring: the motor needs a second to get up to speed, later it changes its mind now and then. */
export const outerAt = (t: number) => { const s = Math.max(0, t - STORM); const soft = 30; const run = s < soft ? (s * s) / (2 * soft) : s - soft / 2; return 0.5 + SPEED * (run + 14 * EASE.inOut(ramp(s, 0, 60)) * Math.sin(run * 0.021)); };
let ringRun: number[][] | undefined;
const rings = () => (ringRun ??= simulate(LENGTH, [0.35, 0, -0.45, 0], (state, time, dt) => {
  const [b, db, c, dc] = state;
  const a = outerAt(time);
  const shake = time < STORM ? 0 : Math.min(1, (time - STORM) / 40);
  state[1] += (-0.0016 * Math.sin(b) * Math.cos(a) - 0.012 * db + shake * 0.00125 * Math.cos(a * 0.83 + b)) * dt;
  state[3] += (-0.0021 * Math.sin(c) * Math.cos(b) - 0.014 * dc + shake * 0.0015 * Math.sin(b * 1.3 + a * 0.6)) * dt;
  state[0] += state[1] * dt;
  state[2] += state[3] * dt;
}));
export type V = readonly [number, number, number];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const turn = (a: V, b: V, by: number): V => [0, 1, 2].map((i) => a[i] * Math.cos(by) + b[i] * Math.sin(by)) as unknown as V;
/** Every ring as two directions in its plane (the first one = its own axle) and the one that stands on it. */
export const ringsAt = (t: number): { u: V; v: V; n: V }[] => {
  const e: V = [1, 0, 0];
  const v1 = turn([0, 1, 0], [0, 0, 1], outerAt(t));
  const n1 = cross(e, v1);
  const v2 = turn(e, n1, stateAt(rings(), 0, t) + Math.PI / 2);
  const n2 = cross(v1, v2);
  const v3 = turn(v1, n2, stateAt(rings(), 2, t) + Math.PI / 2);
  return [{ u: e, v: v1, n: n1 }, { u: v1, v: v2, n: n2 }, { u: v2, v: v3, n: cross(v2, v3) }];
};
/** A flat ring in space cut where it turns away from us: `band` = the broad side, `face` = the narrow side turned to us. */
export const bandOf = ({ u, v, n }: { u: V; v: V; n: V }, r: number, thick: number, wide: number, isFront: boolean, steps = 40) => {
  // z of the rim is r (u.z cos + v.z sin): largest at `peak`
  const peak = Math.atan2(v[2], u[2]);
  const from = peak + (isFront ? -Math.PI / 2 : Math.PI / 2);
  const side = n[2] >= 0 ? 1 : -1;
  const at = (a: number, q: number, w: number): [number, number] => [q * (u[0] * Math.cos(a) + v[0] * Math.sin(a)) + n[0] * w, -(q * (u[1] * Math.cos(a) + v[1] * Math.sin(a)) + n[1] * w)];
  const angles = range(steps + 1).map((i) => from + (i / steps) * Math.PI);
  const q = isFront ? r : r - thick;
  const w = wide / 2;
  return {
    band: [...angles.map((a) => at(a, q, w)), ...[...angles].reverse().map((a) => at(a, q, -w))],
    face: [...angles.map((a) => at(a, r, w * side)), ...[...angles].reverse().map((a) => at(a, r - thick, w * side))],
    middle: angles.map((a) => at(a, q, 0)),
    ticks: range(72).map((i) => (i / 72) * Math.PI * 2).filter((a) => (Math.cos(a - peak) > 0.05) === isFront && Math.abs(Math.cos(a - peak)) > 0.05).map((a) => [at(a, q, w * 0.86), at(a, q, w * (Math.round((a * 36) / Math.PI) % 6 ? 0.42 : -0.1))] as const),
    at,
  };
};
