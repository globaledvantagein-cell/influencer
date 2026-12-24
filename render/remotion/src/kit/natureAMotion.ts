/**
 * Ink drops falling into water. Two laws do the work.
 * 1. The curl: the skin between ink and water is a vortex sheet. Heavy ink inside makes every slanted piece of it spin
 *    up (baroclinic torque, dΓ/dt = g' · Δy), and the skin is carried along by the flow of all its own pieces. Solved
 *    here once with a few hundred points: a round drop turns into a mushroom whose rim rolls up like a jelly roll.
 * 2. The ring: its circulation stays the same while the weight of the ink keeps pushing, so it widens as √t and slows
 *    down as 1/√t (Turner 1957). A wide thin heavy ring cannot stay level: it sags in 4 to 6 places (Rayleigh-Taylor),
 *    every sag drips off as a new drop on a thread, and each of those does the same again.
 */
export type Point = readonly [number, number];

/* ------------------------------------------------------------------ the curl */
const HALF = 120; // points of the drawn half outline
const STEPS = 200;
const DT = 0.034; // in units of √(radius / g')
const SOFT = 0.1; // width of a vortex, in drop radii: diffusion keeps the inner turns smooth
const TAIL = 3;
export const CURL_END = STEPS * DT;

/** Same outline with points at even distances, `n` of them; `v` rides along. */
const spread = (x: number[], y: number[], v: number[], n: number) => {
  const s = [0];
  for (let i = 1; i < x.length; i++) s.push(s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]));
  const total = s[s.length - 1];
  const out = { x: [] as number[], y: [] as number[], v: [] as number[] };
  let j = 0;
  for (let i = 0; i < n; i++) {
    const at = (i / (n - 1)) * total;
    while (j < s.length - 2 && s[j + 1] < at) j++;
    const k = Math.min(1, Math.max(0, (at - s[j]) / (s[j + 1] - s[j] || 1)));
    out.x.push(x[j] + (x[j + 1] - x[j]) * k); out.y.push(y[j] + (y[j + 1] - y[j]) * k); out.v.push(v[j] + (v[j + 1] - v[j]) * k);
  }
  return { ...out, total };
};

/** Right half of the outline from the bottom to the top (y down), one picture per step. The left half mirrors it. */
const solveCurl = () => {
  let n = 120;
  // a drop that still hangs on its thread: the thread is what the drop leaves behind on its way down from the surface
  const raw = Array.from({ length: 400 }, (_, i) => {
    const k = i / 399;
    if (k > 0.45) return [0.1 * (1 - ((k - 0.45) / 0.55) ** 3) , -0.99 - ((k - 0.45) / 0.55) * TAIL];
    const a = (k / 0.45) * (Math.PI - 0.1);
    return [Math.sin(a), Math.cos(a)];
  });
  const start = spread(raw.map((q) => q[0]), raw.map((q) => q[1]), raw.map(() => 0), n);
  let [x, y] = [start.x, start.y];
  // sheet strength per length; the drop hits the water with some speed, which already sets the skin spinning
  let g = x.map((q, i) => (y[i] > -1 ? 0.55 * q : 0));
  const shots: { x: number[]; y: number[] }[] = [];
  const flow = (px: number[], py: number[], gam: number[]) => {
    const u = new Array<number>(px.length).fill(0); const w = new Array<number>(px.length).fill(0);
    for (let i = 0; i < px.length; i++) for (let j = 0; j < px.length; j++) {
      const dy = py[i] - py[j]; const a = px[i] - px[j]; const b = px[i] + px[j];
      const near = gam[j] / (a * a + dy * dy + SOFT * SOFT); const twin = gam[j] / (b * b + dy * dy + SOFT * SOFT);
      u[i] += dy * (near - twin); w[i] += -a * near + b * twin;
    }
    return { u: u.map((q) => q / (2 * Math.PI)), w: w.map((q) => q / (2 * Math.PI)) };
  };
  for (let k = 0; k <= STEPS; k++) {
    const even = spread(x, y, g, HALF);
    shots.push({ x: even.x, y: even.y });
    const piece = x.map((_, i) => { const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)]; return Math.hypot(x[b] - x[a], y[b] - y[a]) / 2; });
    const gam = g.map((q, i) => q * piece[i]);
    const rise = y.map((_, i) => (y[Math.min(n - 1, i + 1)] - y[Math.max(0, i - 1)]) / 2);
    const one = flow(x, y, gam);
    const mx = x.map((q, i) => q + (one.u[i] * DT) / 2); const my = y.map((q, i) => q + (one.w[i] * DT) / 2);
    const mg = gam.map((q, i) => q - rise[i] * (DT / 2));
    const two = flow(mx, my, mg);
    x = x.map((q, i) => Math.max(0, q + two.u[i] * DT)); y = y.map((q, i) => q + two.w[i] * DT);
    x[0] = 0; x[n - 1] = 0;
    const spun = gam.map((q, i) => q - rise[i] * DT);
    const longer = x.map((_, i) => { const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)]; return Math.hypot(x[b] - x[a], y[b] - y[a]) / 2; });
    g = spun.map((q, i) => q / (longer[i] || 1));
    const len = longer.reduce((a, b) => a + b, 0);
    n = Math.min(230, Math.max(110, Math.round(len / 0.075)));
    const fresh = spread(x, y, g, n);
    x = fresh.x; y = fresh.y; g = fresh.v;
  }
  return shots;
};
let curl: ReturnType<typeof solveCurl> | undefined;
/** Outline of a sinking blob of ink `age` after it started, in units of its first radius, round its start point. */
export const curlAt = (age: number): Point[] => {
  curl ??= solveCurl();
  const at = Math.min(STEPS - 0.001, Math.max(0, age / DT));
  const [i, k] = [Math.floor(at), at % 1];
  const [a, b] = [curl[i], curl[i + 1]];
  const right = a.x.map((q, j) => [q + (b.x[j] - q) * k, a.y[j] + (b.y[j] - a.y[j]) * k] as const);
  return [...right, ...right.slice(1, -1).reverse().map(([px, py]) => [-px, py] as const)];
};

/* ------------------------------------------------------------------ one drop, from the surface to the last wisps */
const RIM = 2.5; // where the rolled rim is when the curl is ready, in radii below the start
const RIM_WIDE = 1.62; // half the distance between the two rolls then
const BREAKS_AT = 5.2; // in curl time: here the ring starts to sag
export const LIFE = 27; // in curl time; after this the ink is too thin to see
const settle = (age: number) => Math.sqrt(1 + (2 * Math.max(0, age - CURL_END)) / 5.2);
/** The ring: how deep (radii) and how wide; √t in both, so it starts fast and gets ever slower. */
export const ringAt = (age: number) => {
  const g = settle(age);
  return { deep: age < CURL_END ? RIM * (age / CURL_END) ** 1.25 : RIM + 5.2 * 0.62 * (g - 1), wide: age < CURL_END ? 0.75 + (RIM_WIDE - 0.75) * (age / CURL_END) : RIM_WIDE * g ** 1.1 };
};
export type Child = { x: number; y: number; isFront: boolean; near: number; r: number; age: number; ringX: number; ringY: number };
/** New drops that a ring of radius 1 lets fall: `m` places round it, never exactly at the same time or of the same size. */
export const childrenAt = (age: number, m: number, turn: number, uneven: (i: number, what: string) => number): Child[] => {
  const ring = ringAt(age);
  return Array.from({ length: m }, (_, i) => {
    const a = turn + ((i + (uneven(i, "a") - 0.5) * 0.42) / m) * Math.PI * 2;
    const own = age - BREAKS_AT - uneven(i, "late") * 2.4;
    const r = (0.86 + uneven(i, "r") * 0.3) * 0.98 * m ** (-1 / 3); // the ink of the ring is shared out
    const ringX = Math.cos(a) * ring.wide; const near = Math.sin(a);
    const ringY = ring.deep + near * ring.wide * 0.26;
    // a smaller drop runs through the same story faster: time goes with the root of its size
    const time = Math.max(0, own) / Math.sqrt(r) / 1.5;
    const extra = time <= CURL_END ? 0 : (settle(time) - 1) * 3.4;
    return { x: ringX * 1.04, y: ringY + r * 1.2 + extra * r, isFront: near > 0, near, r: r * Math.min(1, Math.max(0, own / 2.2)) ** 0.6, age: time, ringX, ringY };
  }).filter((q) => q.age > 0);
};
