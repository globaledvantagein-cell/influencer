/**
 * A Swiss lever escapement, slowed down five times: 30 frames per beat instead of 6. The balance is a pendulum with a
 * spring; each time it swings through the middle its ruby pin throws the fork over, the fork lets one tooth of the escape
 * wheel go, and the tooth gives both a push. The order inside one beat is the real one (Playtner, "An Analysis of the
 * Lever Escapement", 1910): unlocking, where the wheel is even pressed back 0.15°; impulse; drop; lock; draw.
 * In the middle of the story time nearly stands still, so that one beat can be watched. Angles in degrees.
 */
export const START = 56;
const W = (2 * Math.PI) / 60;
const Q = 9; // a real watch has more than 100 and would need minutes to get going
const KICK = 0.0849;
const RAD = Math.PI / 180;
const LONG = 1600;
const PARTS = 24;
export const LIFT = 14; // the pin is in the slot only this near to the middle
export const BANK = 5.125;

type Run = { theta: Float32Array; zero: number[] };
let run: Run | null = null;
const compute = (): Run => {
  const theta = new Float32Array(LONG + 1);
  const zero: number[] = [];
  let [a, v] = [-35 * RAD, 0];
  for (let f = START; f <= LONG; f++) {
    theta[f] = a / RAD;
    for (let k = 0; k < PARTS; k++) {
      const dt = 1 / PARTS;
      v += (-W * W * a - (W / Q) * v) * dt;
      const before = a;
      a += v * dt;
      if (before * a < 0 || (before !== 0 && a === 0)) { v += Math.sign(v) * KICK; zero.push(f + (k + before / (before - a)) * dt); }
    }
  }
  return { theta, zero };
};
const get = () => (run ??= compute());

/* ------------------------------------------------------------------ the clock of the film */
const SLOW = 0.0175;
const HALT: [number, number] = [182, 282]; // frames of the film in which one beat is stretched
const RAMP = 32;
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
const jerkSum = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c ** 4 * (2.5 - 3 * c + c * c); }; // its integral
let shift: number | null = null;
/** Time inside the watch at frame t of the film. */
const clock = (t: number) => {
  const [a, b] = HALT;
  const down = (x: number) => x - (1 - SLOW) * RAMP * jerkSum(x / RAMP); // x frames after the braking starts
  if (t <= a - RAMP) return t;
  if (t <= a) return a - RAMP + down(t - a + RAMP);
  const atA = a - RAMP + down(RAMP);
  if (t <= b) return atA + (t - a) * SLOW;
  const x = t - b;
  return atA + (b - a) * SLOW + SLOW * x + (1 - SLOW) * RAMP * (x >= RAMP ? jerkSum(1) + x / RAMP - 1 : jerkSum(x / RAMP));
};
export const watchTime = (t: number) => {
  // the whole film is moved by a few frames, so that a beat falls exactly into the slow part
  if (shift === null) { const middle = clock((HALT[0] + HALT[1]) / 2); const beat = get().zero.reduce((p, q) => (Math.abs(q - middle) < Math.abs(p - middle) ? q : p)); shift = beat - middle; }
  return clock(t) + shift * jerk((t - START - 6) / 80);
};
/** 0 = whole movement, 1 = close to the fork. */
export const closeUp = (t: number) => jerk((t - 150) / 40) * (1 - jerk((t - 282) / 40));
const NUDGE = 18; // frames of the nudge that starts the balance

/* ------------------------------------------------------------------ the parts, all from the balance */
export const balanceAt = (time: number) => {
  if (time < START - NUDGE) return 0;
  if (time < START) return -35 * jerk((time - START + NUDGE) / NUDGE);
  const c = Math.min(LONG - 1.001, time);
  const f = Math.floor(c);
  const p = get().theta;
  return p[f] + (p[f + 1] - p[f]) * (c - f);
};
export const balanceSpeed = (time: number) => (balanceAt(time + 0.25) - balanceAt(time - 0.25)) * 2;
/** Fork: geared to the pin near the middle, otherwise lying still on its banking. */
export const forkAt = (time: number) => {
  const a = balanceAt(time);
  if (time < START) return Math.max(-BANK, (BANK * a) / LIFT);
  if (Math.abs(a) >= LIFT) return BANK * Math.sign(a);
  // the stone is drawn onto the wheel at the very end: it slows down into the banking
  return BANK * Math.sin(((a / LIFT) * Math.PI) / 2);
};
const ENTRY: [number, number][] = [[-5.125, 0], [-4.3, -0.1], [-3.9, -0.15], [-3.5, -0.05], [-3.1, 0.35], [-2.3, 1.45], [-1.4, 2.55], [-0.2, 4.15], [1, 5.75], [2.3, 7.2], [3.5, 8.8], [4.3, 9.7], [4.7, 11.9], [5.125, 12]];
const EXIT: [number, number][] = [0, -0.1, -0.15, -0.1, 0.05, 0.85, 1.55, 2.8, 4.25, 5.95, 8.05, 9.3, 11.95, 12].map((v, i) => [ENTRY[i][0], v]);
const read = (list: [number, number][], x: number) => { if (x <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (x <= list[i][0]) return list[i - 1][1] + ((list[i][1] - list[i - 1][1]) * (x - list[i - 1][0])) / (list[i][0] - list[i - 1][0]); return list[list.length - 1][1]; };
/** Escape wheel in degrees: twelve per beat, let go tooth by tooth. */
export const wheelAt = (time: number) => {
  if (time <= START) return 0;
  const { zero } = get();
  let n = 0;
  while (n < zero.length && zero[n] <= time) n++; // beats whose middle has passed
  const a = balanceAt(time);
  const fork = forkAt(time);
  const isIn = Math.abs(a) < LIFT;
  if (!isIn) return n * 12;
  // inside a beat: which one, and in which direction the fork goes
  const next = zero[n] ?? Infinity;
  const last = zero[n - 1] ?? -Infinity;
  const beat = next - time < time - last ? n : n - 1;
  const isRising = beat % 2 === 0;
  return beat * 12 + read(isRising ? ENTRY : EXIT, isRising ? fork : -fork);
};
/** How long ago the last tooth fell onto its stone, in frames of the film. */
export const tickAge = (t: number) => {
  const teeth = (back: number) => Math.floor((wheelAt(watchTime(t - back)) + 0.4) / 12);
  const now = teeth(0);
  for (let k = 1; k <= 18; k++) {
    if (teeth(k) >= now) continue;
    let [near, far] = [k - 1, k];
    for (let i = 0; i < 8; i++) { const middle = (near + far) / 2; if (teeth(middle) < now) far = middle; else near = middle; }
    return far;
  }
  return 99;
};

/* ------------------------------------------------------------------ winding, and the play running through the train */
/** Winding, 0 to 1: one long calm turn of the crown. */
export const windAt = (t: number) => jerk((t - 4) / 52);
export const WOUND = 90; // degrees the ratchet wheel turns, six of its teeth
/** Barrel, centre, third, fourth and escape wheel take up their play one after the other. */
export const playAt = (t: number, i: number) => jerk((t - 44 - i * 2) / 14);
