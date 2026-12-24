/**
 * Newton's cradle: five steel balls of 22 mm on 98 mm of string, so one swing takes 0.63 seconds. Balls that touch press
 * against each other as steel does (Hertz: force ~ depth^1.5) with a small loss, which needs 1400 steps per frame.
 * That is why it behaves like the real thing and not like the textbook: the row comes a little apart at the first hit,
 * and with every hit more of the swing goes into all five, until they rock together.
 * A magnet on an arm pulls the first ball up and lets it go. 1 mm = 1 unit, time in frames.
 */
export const BALLS = 5;
export const D = 22;
export const STRING = 98;
export const LOOP = 340;
export const LET_GO = 16;
export const CATCH = 262;
const G = 9810 / 900;
const STEPS = 1400;
const K = 12000; // stiffness: a contact lasts about a thousandth of a second
const LOSS = 0.0016;
export const UP = -0.66; // 38 degrees
const GAP = 0.02;

type Frame = { angle: number[]; hits: [number, number][] };
let run: Frame[] | null = null;
const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
const compute = (): Frame[] => {
  const a = [UP, 0, 0, 0, 0];
  const v = [0, 0, 0, 0, 0];
  const out: Frame[] = [{ angle: [...a], hits: [] }];
  const dt = 1 / STEPS;
  const near = [false, false, false, false];
  let held = 0;
  for (let f = 0; f < LOOP; f++) {
    const hits: [number, number][] = [];
    if (f === CATCH) held = a[0];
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
        const goal = held + (UP - held) * soft((t - CATCH) / (LOOP - 14 - CATCH));
        v[0] = 0; a[0] = goal;
        for (let i = 1; i < BALLS; i++) v[i] *= 1 - 0.075 * dt;
      }
    }
    out.push({ angle: [...a], hits });
  }
  // what is left of the rocking is led to zero in the last frames, so the loop closes
  for (let i = 0; i < 24; i++) { const k = soft((i + 1) / 24); const q = out[LOOP - 23 + i]; q.angle = q.angle.map((x, b) => x + ((b ? 0 : UP) - x) * k); }
  return out;
};
const frames = () => (run ??= compute());
export const angleAt = (i: number, t: number) => {
  const c = ((t % LOOP) + LOOP) % LOOP;
  const f = Math.floor(c);
  const [p, q] = [frames()[f], frames()[Math.min(LOOP, f + 1)]];
  return p.angle[i] + (q.angle[i] - p.angle[i]) * (c - f);
};
/** The latest click before time t: which gap, how hard, how many frames ago. */
export const lastHit = (t: number): { gap: number; speed: number; age: number } | null => {
  const c = ((t % LOOP) + LOOP) % LOOP;
  for (let f = Math.floor(c); f > Math.floor(c) - 7 && f >= 0; f--) { const h = frames()[f + 1]?.hits; if (h?.length) return { gap: h[0][0], speed: h[0][1], age: c - f }; }
  return null;
};
/** Height of the magnet arm: it lets go, moves out of the way, and comes back for the ball. */
export const armAt = (t: number) => { const c = ((t % LOOP) + LOOP) % LOOP; return c < LET_GO ? 0 : c < CATCH - 34 ? soft((c - LET_GO) / 26) : 1 - soft((c - CATCH + 34) / 32); };
export const isMagnetOn = (t: number) => { const c = ((t % LOOP) + LOOP) % LOOP; return c < LET_GO || c >= CATCH; };
