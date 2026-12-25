/**
 * Newton's cradle: five steel balls of 22 mm on 98 mm of string, so one swing takes 0.63 seconds. Balls that touch press
 * against each other as steel does (Hertz: force ~ depth^1.5) with a small loss, which needs 1400 steps per frame.
 * That is why it behaves like the real thing and not like the textbook: the row comes a little apart at the first hit,
 * and with every hit more of the swing goes into all five, until they rock together.
 * A magnet on an arm pulls the first ball up and lets it go; it takes it again where it turns round, so nothing jerks.
 * It is shown in slow motion while it swings. 1 mm = 1 unit, time in frames.
 */
export const BALLS = 5;
export const D = 22;
export const STRING = 98;
const RUN = 340; // calculated ticks
export const LET_GO = 16;
const CATCH = 262;
const SLOW = 0.66; // speed of the film while the balls swing
const SWUNG = LET_GO + (CATCH - LET_GO) / SLOW;
export const LOOP = Math.round(SWUNG + RUN - CATCH);
/** Time of the calculation at the time of the film. */
const filmed = (t: number) => { const c = ((t % LOOP) + LOOP) % LOOP; return c < LET_GO ? c : c < SWUNG ? LET_GO + (c - LET_GO) * SLOW : CATCH + c - SWUNG; };
const G = 9810 / 900;
const STEPS = 1400;
const K = 12000; // stiffness: a contact lasts about a thousandth of a second
const LOSS = 0.0016;
export const UP = -0.66; // 38 degrees
const GAP = 0.02;

const FINE = 4; // moments kept per tick
type Frame = { angle: number[]; hits: [number, number][] };
let caught = { at: CATCH + 12, angle: 0 }; // where the magnet meets the first ball
let run: Frame[] | null = null;
const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
const compute = (): Frame[] => {
  const a = [UP, 0, 0, 0, 0];
  const v = [0, 0, 0, 0, 0];
  const out: Frame[] = [{ angle: [...a], hits: [] }];
  const dt = 1 / STEPS;
  const near = [false, false, false, false];
  let isCaught = false;
  for (let f = 0; f < RUN; f++) {
    let hits: [number, number][] = [];
    for (let s = 0; s < STEPS; s++) {
      const t = f + s * dt;
      const acc = a.map((q, i) => -(G / STRING) * Math.sin(q) - 0.0016 * v[i] - 0.012 * v[i] * Math.abs(v[i]));
      for (let i = 0; i < BALLS - 1; i++) {
        const deep = -(GAP + STRING * (Math.sin(a[i + 1]) - Math.sin(a[i])));
        if (deep > 0) {
          const closing = STRING * (v[i] * Math.cos(a[i]) - v[i + 1] * Math.cos(a[i + 1]));
          const push = Math.max(0, K * deep ** 1.5 * (1 + LOSS * closing));
          acc[i] -= push / STRING; acc[i + 1] += push / STRING;
          if (!near[i]) { near[i] = true; if (closing > 1.2) hits.push([i, closing]); }
        } else near[i] = false;
      }
      for (let i = 0; i < BALLS; i++) { v[i] += acc[i] * dt; a[i] += v[i] * dt; }
      // the magnet holds the first ball, later it takes it up again; the others come to rest meanwhile
      if (t < LET_GO) { a[0] = UP; v[0] = 0; }
      if (t >= CATCH) {
        if (!isCaught && a[0] < 0 && v[0] >= 0) { isCaught = true; caught = { at: t, angle: a[0] }; }
        if (isCaught) { v[0] = 0; a[0] = caught.angle + (UP - caught.angle) * soft((t - caught.at) / (RUN - 6 - caught.at)); }
        for (let i = 1; i < BALLS; i++) v[i] *= 1 - 0.075 * dt;
      }
      if ((s + 1) % (STEPS / FINE) === 0) { out.push({ angle: [...a], hits }); hits = []; }
    }
  }
  // what is left of the rocking is led to zero in the last frames, so the loop closes
  const last = 30 * FINE;
  for (let i = 0; i < last; i++) { const k = soft((i + 1) / last); const q = out[out.length - last + i]; q.angle = q.angle.map((x, b) => x + ((b ? 0 : UP) - x) * k); }
  return out;
};
const frames = () => (run ??= compute());
export const angleAt = (i: number, t: number) => {
  const c = filmed(t) * FINE;
  const f = Math.floor(c);
  const [p, q] = [frames()[f], frames()[Math.min(RUN * FINE, f + 1)]];
  return p.angle[i] + (q.angle[i] - p.angle[i]) * (c - f);
};
/** The latest click before time t: which gap, how hard, how many ticks of the film ago. */
export const lastHit = (t: number): { gap: number; speed: number; age: number } | null => {
  const c = filmed(t) * FINE;
  for (let f = Math.floor(c); f > c - 14 * FINE && f >= 0; f--) { const h = frames()[f + 1]?.hits; if (h?.length) return { gap: h[0][0], speed: h[0][1], age: (c - f) / FINE / SLOW }; }
  return null;
};
/** The magnet: the angle of the string at which it waits, how far its arm is out of the way, how strongly it pulls. */
export const magnetAt = (t: number) => {
  frames();
  const c = filmed(t);
  const back = soft((c - caught.at + 34) / 34);
  const away = c < LET_GO ? 0 : c < caught.at - 34 ? soft((c - LET_GO) / 24) : 1 - back;
  const angle = c < LET_GO || c >= caught.at ? angleAt(0, t) : UP + (caught.angle - UP) * back;
  return { angle, away, pull: 1 - soft((c - LET_GO + 5) / 8) + soft((c - caught.at + 8) / 14) };
};
