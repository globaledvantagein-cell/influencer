import { EASE } from "../motion";
import { mix, ramp, range } from "../vfxTools";
import { softStart } from "./packTiming";

/**
 * Glass marbles jump over a row of tuned drums. Everything is thrown, falls and bounces by the book:
 * - between two drums a marble flies on a parabola (gravity `g`, no air: a heavy marble does not feel it);
 * - on a drum the speed across the skin turns round and keeps `BOUNCE` of itself, the speed along the skin stays;
 * - so the tilt of a drum decides where the next jump ends. The right tilt is searched until it hits the next drum. Two
 *   drums start with a wrong one: the first marble falls short after the second drum, the second one after the fourth.
 *   Each miss is followed by a turn of the screw, the third marble makes it to the end, and then they all do;
 * - a miss is not lost: it jumps on the wooden tray (keeps 0.45), rolls down with 5/7 of the slope's pull (a solid ball)
 *   and goes up again with the lift.
 */
type P = readonly [number, number];
export type Court = {
  queue: number; // marbles that wait at the gate
  g: number; r: number; // gravity in px / frame², radius of a marble
  out: P; pads: P[]; goal: P; padHalf: number; // end of the slide, middle of each skin, the funnel
  tray: { x0: number; y0: number; x1: number; y1: number };
  rail: { x0: number; y0: number; x1: number; y1: number }; // gate at the left, lift at the right
  pole: { x: number; r: number; turns: number }; lift: { x: number; low: number; cup: number };
};
export const BOUNCE = 0.89;
export const HOOP = 3; // the ring stands after the fourth drum
export const FIRST = [0, 52, 106]; // three tries
export const EVERY = 15; // then one marble after the other
const ROLL = 13; // speed at which the cup of the lift tips a marble on the rail
export const SLIDE = 38; // frames on the pole
export const releaseOf = (n: number) => (n < 3 ? FIRST[n] : FIRST[2] + (n - 2) * EVERY);
/** Marbles let go so far; each step takes 11 frames, so the queue rolls up softly. */
export const goneAt = (t: number) => range(3).reduce((sum, i) => sum + EASE.inOut(ramp(t, releaseOf(i), releaseOf(i) + 11)), 0) + Math.max(0, t - releaseOf(3)) / EVERY;

type Arc = { t: number; x: number; y: number; vx: number; vy: number };
export type Run = { arcs: Arc[]; hits: { pad: number; t: number }[]; knocks: { t: number; x: number; y: number }[]; roll?: { t: number; x: number; v: number }; end: number; isIn: boolean };
const timeTo = (a: Arc, y: number, g: number) => (-a.vy + Math.sqrt(Math.max(0, a.vy * a.vy + 2 * g * (y - a.y)))) / g; // falling through the height y
const reflect = (vx: number, vy: number, tilt: number, keep: number) => { const [nx, ny] = [Math.sin(tilt), -Math.cos(tilt)]; const q = (1 + keep) * (vx * nx + vy * ny); return [vx - q * nx, vy - q * ny] as const; };

export const buildCourt = (c: Court) => {
  const centre = ([x, y]: P): P => [x, y - c.r];
  const start: Arc = { t: 0, x: c.out[0], y: c.out[1], vx: 0, vy: 0 };
  start.vx = (c.pads[0][0] - c.out[0]) / timeTo(start, centre(c.pads[0])[1], c.g); // the end of the slide points level
  // the right tilts, one after the other
  let arc = start;
  const tuned = c.pads.map((pad, i) => {
    const [x, y] = centre(pad);
    const s = timeTo(arc, y, c.g);
    const [vx, vy] = [arc.vx, arc.vy + c.g * s];
    const next = i + 1 < c.pads.length ? centre(c.pads[i + 1]) : c.goal;
    const leave = (tilt: number): Arc => { const [ox, oy] = reflect(vx, vy, tilt, BOUNCE); return { t: 0, x, y, vx: ox, vy: oy }; };
    const level = leave(0);
    let [lo, hi] = [-0.4, Math.max(0, (Math.atan2(-level.vy, level.vx) - Math.PI / 4) / 2)]; // steeper than 45 degrees: more tilt = farther
    for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; const a = leave(mid); if (x + a.vx * timeTo(a, next[1], c.g) < next[0]) lo = mid; else hi = mid; }
    arc = leave((lo + hi) / 2);
    return (lo + hi) / 2;
  });
  const wrong = [0, -0.075, 0, -0.085, 0];
  const set = { 1: 0, 3: 0 } as Record<number, number>; // when the screw is turned
  const tiltAt = (pad: number, t: number) => { const e = wrong[pad]; const at = set[pad]; if (!e) return tuned[pad]; return tuned[pad] + e * (1 - (at ? EASE.inOut(ramp(t, at, at + 14)) : 0)); };
  const trayY = (x: number) => mix(c.tray.y0, c.tray.y1, (x - c.tray.x0) / (c.tray.x1 - c.tray.x0)) - c.r;
  const lean = (c.tray.y1 - c.tray.y0) / (c.tray.x1 - c.tray.x0);
  const runOf = (n: number): Run => {
    const t0 = releaseOf(n) + SLIDE;
    const run: Run = { arcs: [{ ...start, t: t0 }], hits: [], knocks: [], end: 0, isIn: false };
    for (let i = 0; i <= c.pads.length; i++) {
      const a = run.arcs[run.arcs.length - 1];
      const [x, y] = i < c.pads.length ? centre(c.pads[i]) : c.goal;
      const s = timeTo(a, y, c.g);
      if (Math.abs(a.x + a.vx * s - x) < c.padHalf) {
        if (i === c.pads.length) { run.end = a.t + s; run.isIn = true; return run; }
        const [vx, vy] = reflect(a.vx, a.vy + c.g * s, tiltAt(i, a.t + s), BOUNCE);
        run.hits.push({ pad: i, t: a.t + s });
        run.arcs.push({ t: a.t + s, x: a.x + a.vx * s, y, vx, vy });
        continue;
      }
      // a miss: three jumps on the tray, then it rolls
      let b = a;
      for (let k = 0; k < 4; k++) {
        let u = timeTo(b, trayY(b.x), c.g);
        for (let q = 0; q < 6; q++) u = timeTo(b, trayY(b.x + b.vx * u), c.g);
        const hit = { t: b.t + u, x: b.x + b.vx * u, y: trayY(b.x + b.vx * u) };
        run.knocks.push(hit);
        const speed = b.vx * 0.86;
        if (k === 3) { run.roll = { t: hit.t, x: hit.x, v: speed }; break; }
        b = { ...hit, vx: speed, vy: -(b.vy + c.g * u) * 0.45 };
        run.arcs.push(b);
      }
      const pull = (c.g * lean * 5) / 7;
      const { t, x: rx, v } = run.roll!;
      run.end = t + (-v + Math.sqrt(v * v + 2 * pull * (c.tray.x1 - rx))) / pull;
      return run;
    }
    return run;
  };
  const tries = [runOf(0)];
  set[1] = tries[0].knocks[0].t + 3;
  tries.push(runOf(1));
  set[3] = tries[1].knocks[0].t + 3;
  tries.push(runOf(2));
  const good = tries[2];
  /** All later marbles do exactly what the third one did, only later. */
const later: Run[] = [];
  const run = (n: number): Run => {
    if (n < 3) return tries[n];
    const d = releaseOf(n) - releaseOf(2);
    return (later[n] ??= { ...good, arcs: good.arcs.map((q) => ({ ...q, t: q.t + d })), hits: good.hits.map((h) => ({ ...h, t: h.t + d })), end: good.end + d });
  };
  const queue = c.queue;
  const railY = (x: number) => mix(c.rail.y0, c.rail.y1, (x - c.rail.x0) / (c.rail.x1 - c.rail.x0)) - c.r;
  const pull = ((5 / 14) * c.g * (c.rail.y0 - c.rail.y1)) / (c.rail.x1 - c.rail.x0); // half of what the slope of the rail adds to the speed
  /** Down the pole: starts from rest, soon as fast as friction allows. `behind` = the pole hides it. */
  const slideAt = (s: number) => {
    const u = softStart(s, 14) / (SLIDE - 7);
    const a = u * c.pole.turns * 2 * Math.PI;
    const top = railY(c.rail.x0);
    return { x: c.pole.x + Math.sin(a) * c.pole.r, y: mix(top, c.out[1], u), isBehind: Math.cos(a) < -0.05 };
  };
  /** Marble number n: where it is, how far it has rolled, and whether something stands in front of it. */
  const marbleAt = (n: number, t: number): { x: number; y: number; roll: number; layer: "front" | "behind" | "cup" } | null => {
    const from = releaseOf(n);
    if (t < from) {
      const wait = n - goneAt(t);
      const slot = c.rail.x0 + wait * 2 * c.r;
      if (n < queue) return { x: slot, y: railY(slot), roll: slot / c.r, layer: "front" };
      // the cup tips it on the rail when it gets to the top; it rolls until it meets the queue
      const since = t - releaseOf(n - queue);
      const top = railY(c.rail.x1);
      if (since < 0) { const y = top + (wait - queue) * c.lift.cup; return y < c.lift.low ? { x: c.lift.x, y, roll: 0, layer: "cup" } : null; }
      const x = Math.max(slot, c.lift.x - ROLL * since - pull * since * since);
      return { x, y: railY(Math.min(x, c.rail.x1)), roll: x / c.r, layer: "front" };
    }
    if (t < from + SLIDE) { const p = slideAt(t - from); return { x: p.x, y: p.y, roll: c.rail.x0 / c.r + (t - from) * 0.3, layer: p.isBehind ? "behind" : "front" }; }
    const r = run(n);
    const rollIn = (at: number) => c.rail.x0 / c.r + SLIDE * 0.3 + (at - from - SLIDE) * 0.12;
    if (t >= r.end) return null;
    if (r.roll && t >= r.roll.t) { const s = t - r.roll.t; const x = r.roll.x + r.roll.v * s + (c.g * lean * 5 * s * s) / 14; return { x, y: trayY(x), roll: rollIn(r.roll.t) + (x - r.roll.x) / c.r, layer: "front" }; }
    const a = [...r.arcs].reverse().find((q) => q.t <= t)!;
    const s = t - a.t;
    return { x: a.x + a.vx * s, y: a.y + a.vy * s + (c.g * s * s) / 2, roll: rollIn(t), layer: "front" };
  };
  /** All hits of a drum before `t`: how long ago the last one was. */
  const sinceHit = (pad: number, t: number) => { let since = 999; for (let n = 0; releaseOf(n) + SLIDE < t; n++) for (const h of run(n).hits) if (h.pad === pad && h.t <= t) since = Math.min(since, t - h.t); return since; };
  /** The way of a marble through the air as dots, up to the time `t`. */
  const dots = (n: number, until: number, every = 3) => { const r = run(n); const out: P[] = []; for (let t = releaseOf(n) + SLIDE; t < Math.min(until, r.end, r.roll?.t ?? 1e9); t += every) { const p = marbleAt(n, t); if (p) out.push([p.x, p.y]); } return out; };
  return { tuned, tiltAt, run, marbleAt, sinceHit, dots, set, queue, railY, slideAt, good };
};
