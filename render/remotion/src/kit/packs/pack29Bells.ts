import { mix, range } from "../vfxTools";
import { between, type P, type Page, rnd, soft, TAU } from "./pack29Page";

/**
 * Bells, ribbons and pennants on a rope, all worked out together.
 *  - The rope is a chain of short links (Verlet); the bells pull it down and to the side where they hang.
 *  - A bell is a pendulum, its clapper a second one that hangs in it. When the clapper reaches the wall it strikes; from that moment a
 *    ring of light leaves the bell, runs at an even speed to the next one and pushes it. So the news goes down the row by itself.
 *  - Ribbons and pennants are cloth: rows of points held at the top, with weight, air and a breeze; the ring blows them aside.
 */
export type Bell = { x: number; r: number; cord: number; side: number; slot: number; tone: number };
export type Rope = { from: P; to: P; sag: number; up?: number };
export type Garland = { key: string; ropes: Rope[]; bells: (Bell & { rope: number; node: number })[]; pennants: { rope: number; node: number; k: number; tone: number }[]; k: number; speed: number };

const NODES = 44; // links of a rope
const TAIL = 7; // points of a ribbon
const LEAF = 4; // points of a pennant from its base to its tip
const BEFORE = 240; // ticks until everything hangs at rest
const EVERY = 172; // ticks between two rounds
const PARTS = 6;
const WALL = 0.3; // angle at which the clapper meets the wall
export const FIRST = 6;

export const garlandOf = (page: Page): Garland => {
  const { W, H, isShort, isWide, near, sides, wordsTop } = page;
  if (isShort) {
    const k = Math.min(1.05, (H - near) / 640);
    const rows = [[0.185, 104, 34], [0.385, 47, 74], [0.505, 53, 28], [0.625, 45, 92], [0.735, 55, 36], [0.845, 44, 82], [0.94, 50, 30]];
    const bells = rows.map(([x, r, cord], i) => ({ x: x * W, r: r * k, cord: cord * k, side: i % 2 ? 1 : -1, slot: [1, 5, 2, 4, 0, 6, 3][i], tone: i % 5, rope: 0, node: Math.round(((x * W + 70) / (W + 140)) * NODES) }));
    return { key: `s${Math.round(near)}`, ropes: [{ from: [-70, near + 26], to: [W + 70, near + 18], sag: 104 * k }], bells, pennants: pennantsOf(1, bells, k), k, speed: 15 };
  }
  const [box] = sides;
  const k = isWide ? Math.min(1, box.right / 430) : Math.min(1, (wordsTop - 130) / 420);
  const top = 150;
  const end = box.right - 14;
  const right = wordsTop > 380 ? Math.min(W - end, 1364) : W - end; // its upright end hangs left of the site name, never through it
  const ropes: Rope[] = [{ from: [-60, top + 20], to: [end, top], sag: 66 * k, up: -40 }, { from: [right, top], to: [W + 60, top + 14], sag: 66 * k, up: -40 }];
  const at = (rope: number, share: number) => { const { from, to } = ropes[rope]; return { rope, node: Math.round(share * NODES), x: mix(from[0], to[0], share) }; };
  const list = [[0, 0.36, 84, 30], [0, 0.67, 45, 58], [0, 0.87, 41, 26], [1, 0.14, 44, 34], [1, 0.35, 50, 78], [1, 0.57, 46, 30], [1, 0.78, 52, 66]];
  const bells = list.map(([rope, share, r, cord], i) => ({ ...at(rope, share), r: r * k, cord: cord * k, side: rope ? 1 : -1, slot: [0, 1, 2, 3, 4, 5, 6][i], tone: i % 5 }));
  return { key: `l${Math.round(box.right)}-${Math.round(k * 100)}`, ropes, bells, pennants: pennantsOf(2, bells, k), k, speed: 17 };
};
const pennantsOf = (ropes: number, bells: { rope: number; node: number; r: number }[], k: number) => range(ropes).flatMap((rope) => {
  const taken = bells.filter((b) => b.rope === rope).map((b) => [b.node, b.r > 70 * k ? 3 : 1] as const);
  return range(NODES).filter((n) => n % 2 === 1 && n > 1 && n < NODES - 1 && taken.every(([at, wide]) => Math.abs(at - n) > wide - 1)).map((node, i) => ({ rope, node, k, tone: i % 4 }));
});

export type Strike = { at: number; bell: number; hard: number; round: number };
type Run = { frames: Float32Array[]; strikes: Strike[]; step: () => void };
const cache = new Map<string, Run>();

const build = (g: Garland): Run => {
  const N = NODES + 1;
  const count = g.bells.length;
  const total = g.ropes.length * N;
  const cloths = [...g.bells.flatMap((_, b) => [0, 1].map((s) => ({ kind: "tail", owner: b, s, points: TAIL }))), ...g.pennants.map((_, i) => ({ kind: "leaf", owner: i, s: 0, points: LEAF }))];
  const sizes = cloths.map((c) => c.points);
  const firsts = sizes.map((_, i) => total + sizes.slice(0, i).reduce((a, b) => a + b, 0));
  const many = total + sizes.reduce((a, b) => a + b, 0);
  const [x, y, ox, oy] = range(4).map(() => new Float64Array(many));
  const [turn, spin, clap, whirl] = range(4).map(() => new Float64Array(count));
  const weights = new Float64Array(total).fill(0.2);
  const pushed = new Float64Array(count).fill(-999);
  const rested = new Float64Array(count).fill(999);
  g.bells.forEach((b) => { weights[b.rope * N + b.node] = 0.2 + (b.r / 50) ** 2; });
  const links = g.ropes.map(({ from, to, sag }) => { const wide = Math.hypot(to[0] - from[0], to[1] - from[1]); return (wide * (1 + (8 / 3) * (sag / wide) ** 2)) / NODES; });
  g.ropes.forEach(({ from, to, sag }, r) => range(N).forEach((i) => { const s = i / NODES; const n = r * N + i; x[n] = ox[n] = mix(from[0], to[0], s); y[n] = oy[n] = mix(from[1], to[1], s) + 4 * sag * s * (1 - s); }));
  cloths.forEach((c, i) => range(c.points).forEach((j) => { const n = firsts[i] + j; const from = c.kind === "tail" ? g.bells[c.owner] : g.pennants[c.owner]; const root = from.rope * N + from.node; x[n] = ox[n] = x[root]; y[n] = oy[n] = y[root] + j * 10 + 20; }));
  const run: Run = { frames: [], strikes: [], step: () => undefined };
  const rings: { at: number; bell: number; round: number }[] = [];
  let tick = 0;
  const save = () => { const f = new Float32Array(many * 2 + count * 2); f.set(x, 0); f.set(y, many); f.set(turn, many * 2); f.set(clap, many * 2 + count); run.frames.push(f); };
  const slots = g.bells.map((b) => b.rope * N + b.node);
  const rootOf = (i: number): P => {
    const c = cloths[i];
    if (c.kind === "leaf") { const p = g.pennants[c.owner]; const n = p.rope * N + p.node; return [x[n], y[n] + 2]; }
    const b = g.bells[c.owner];
    const n = slots[c.owner];
    const a = turn[c.owner];
    return [x[n] + Math.sin(a) * (b.cord * 0.92) + (c.s ? 0.2 : -0.2) * b.r * Math.cos(a), y[n] + Math.cos(a) * (b.cord * 0.92)];
  };
  run.step = () => {
    if (!run.frames.length) { save(); return; }
    for (let part = 0; part < PARTS; part++) {
      const dt = 1 / PARTS;
      const now = tick + part * dt - BEFORE;
      const round = Math.floor((now - FIRST) / EVERY);
      if (now >= FIRST && pushed[0] < FIRST + round * EVERY) pushed[0] = FIRST + round * EVERY;
      for (const ring of rings) {
        const next = ring.bell + 1;
        if (next >= count) continue;
        const [a, b] = [g.bells[ring.bell], g.bells[next]];
        const far = Math.abs(b.x - a.x);
        const jump = a.rope === b.rope ? 1 : 2.4;
        const due = ring.at + far / (g.speed * jump);
        if (now >= due && pushed[next] < ring.at) pushed[next] = due;
      }
      for (let b = 0; b < count; b++) {
        const bell = g.bells[b];
        const long = bell.cord + bell.r * 1.1;
        const w2 = (TAU / (30 + long * 0.27)) ** 2;
        const age = now - pushed[b];
        const kick = age >= 0 && age < 16 ? Math.sin((Math.PI * age) / 16) ** 2 * (b ? 0.0115 : 0.0088) * (bell.side < 0 ? 1 : -1) * Math.max(0, 1 - Math.abs(turn[b]) * 2.6) : 0;
        const n = slots[b];
        const pull = (x[n] - ox[n]) / dt;
        const aa = -w2 * Math.sin(turn[b]) - 0.021 * spin[b] + kick - pull * 0.0002;
        const gap = turn[b] - clap[b];
        const ac = -w2 * 1.35 * Math.sin(clap[b]) - 0.42 * aa * Math.cos(gap) - 0.012 * whirl[b];
        spin[b] += aa * dt; turn[b] += spin[b] * dt; whirl[b] += ac * dt; clap[b] += whirl[b] * dt; rested[b] += dt;
        if (Math.abs(clap[b] - turn[b]) > WALL) {
          const way = Math.sign(clap[b] - turn[b]);
          const hard = Math.abs(whirl[b] - spin[b]);
          clap[b] = turn[b] + way * WALL;
          if ((whirl[b] - spin[b]) * way > 0) whirl[b] = spin[b] - 0.2 * (whirl[b] - spin[b]);
          if (hard > 0.008 && rested[b] > 16 && now > 0) {
            run.strikes.push({ at: now, bell: b, hard: Math.min(1, hard / 0.035), round });
            if (!rings.some((r) => r.bell === b && r.round === round)) rings.push({ at: now, bell: b, round });
            rested[b] = 0;
          }
        }
      }
      // rope and cloth: go on with the last speed, then pull all links back to their length
      const calm = now < -40 ? 0.94 : 0.992;
      for (let n = 0; n < many; n++) {
        const isRope = n < total;
        const [vx, vy] = [(x[n] - ox[n]) * (isRope ? calm : 0.976), (y[n] - oy[n]) * (isRope ? calm : 0.976)];
        ox[n] = x[n]; oy[n] = y[n];
        let wind = isRope ? 0 : 0.012 * Math.sin(now * 0.05 + x[n] * 0.008) + 0.008 * Math.sin(now * 0.083 + x[n] * 0.02 + y[n] * 0.03);
        if (!isRope) for (const s of run.strikes) { const age = now - s.at; if (age < 0 || age > 60) continue; const dx = x[n] - g.bells[s.bell].x; const far = Math.abs(dx) - age * g.speed; if (Math.abs(far) < 60 && Math.abs(dx) < 420) wind += Math.sign(dx || 1) * 0.055 * s.hard * Math.cos((far / 60) * (Math.PI / 2)) ** 2 * (1 - age / 60); }
        x[n] += vx + wind * dt * dt * 6; y[n] += vy + (isRope ? 0.12 : 0.1) * dt * dt;
      }
      g.bells.forEach((b, i) => { const n = slots[i]; x[n] += Math.sin(turn[i]) * 0.02 * (b.r / 50) * dt; });
      for (let pass = 0; pass < 14; pass++) {
        g.ropes.forEach(({ from, to }, r) => {
          const first = r * N;
          x[first] = from[0]; y[first] = from[1]; x[first + NODES] = to[0]; y[first + NODES] = to[1];
          for (let i = 0; i < NODES; i++) { const [a, b] = [first + i, first + i + 1]; const [dx, dy] = [x[b] - x[a], y[b] - y[a]]; const far = Math.hypot(dx, dy) || 1; const off = (far - links[r]) / far; const [wa, wb] = [i ? 1 / weights[a] : 0, i < NODES - 1 ? 1 / weights[b] : 0]; const sum = wa + wb || 1; x[a] += (dx * off * wa) / sum; y[a] += (dy * off * wa) / sum; x[b] -= (dx * off * wb) / sum; y[b] -= (dy * off * wb) / sum; }
        });
        if (pass % 3) continue;
        cloths.forEach((c, i) => {
          const at = firsts[i];
          const [rx, ry] = rootOf(i);
          x[at] = rx; y[at] = ry;
          const b = c.kind === "tail" ? g.bells[c.owner].r : 0;
          const long = c.kind === "tail" ? b * (c.s ? 0.115 : 0.1) : 14 * g.k;
          for (let j = 0; j < c.points - 1; j++) { const [p, q] = [at + j, at + j + 1]; const [dx, dy] = [x[q] - x[p], y[q] - y[p]]; const far = Math.hypot(dx, dy) || 1; const off = (far - long) / far; const share = j ? 0.5 : 0; x[p] += dx * off * share; y[p] += dy * off * share; x[q] -= dx * off * (1 - share); y[q] -= dy * off * (1 - share); }
        });
      }
    }
    tick++;
    save();
  };
  return run;
};

export type State = { rope: P[][]; turn: number[]; clap: number[]; hang: P[]; tails: P[][][]; leaves: P[][]; strikes: Strike[] };
export const stateOf = (g: Garland, t: number): State => {
  let run = cache.get(g.key);
  if (!run) { run = build(g); cache.set(g.key, run); }
  const at = Math.max(0, t + BEFORE);
  const i = Math.floor(at);
  while (run.frames.length < i + 2) run.step();
  const [a, b, f] = [run.frames[i], run.frames[i + 1], at - i];
  const count = g.bells.length;
  const many = (a.length - count * 2) / 2;
  const point = (n: number): P => [mix(a[n], b[n], f), mix(a[many + n], b[many + n], f)];
  const N = NODES + 1;
  const value = (n: number) => mix(a[many * 2 + n], b[many * 2 + n], f);
  let next = g.ropes.length * N;
  const list = (points: number) => { const out = range(points).map((j) => point(next + j)); next += points; return out; };
  return {
    rope: g.ropes.map((_, r) => range(N).map((n) => point(r * N + n))), turn: range(count).map(value), clap: range(count).map((n) => value(count + n)),
    hang: g.bells.map((bell) => point(bell.rope * N + bell.node)), tails: g.bells.map(() => [list(TAIL), list(TAIL)]), leaves: g.pennants.map(() => list(LEAF)),
    strikes: run.strikes.filter((s) => s.at <= t),
  };
};

/**
 * The ring of the first strike of bell `b` turns into a card (`born` = then), flies out over the edge of the page and comes in again beside
 * the object: `enterOf` is the same moment for both parts of the effect, so the object part needs to know nothing about the bells.
 */
export const enterOf = (b: number) => 68 + b * 17;
export const FLIGHT = 52; // ticks from the edge of the page to the place round the object
export const COUNT = 7;

/** Far lights out of focus. */
export type Light = { x: number; y: number; r: number; tone: number; o: number };
export const lightsOf = (page: Page, t: number, count: number): Light[] => range(count).map((i) => {
  const { W, H, isShort, near } = page;
  const [top, low] = isShort ? [near + 90, H - 60] : [H - 190, H - 10];
  const x = ((rnd(i, "lx") * (W + 160) + t * between(i, "lv", -0.22, 0.22) + 4 * (W + 160)) % (W + 160)) - 80;
  const y = mix(top, low, rnd(i, "ly") ** 0.8) + Math.sin(t * 0.013 + i) * 9;
  const r = between(i, "lr", isShort ? 15 : 9, isShort ? 62 : 30);
  return { x, y, r, tone: i % 5, o: (0.16 + 0.3 * rnd(i, "lo")) * (0.72 + 0.28 * Math.sin(t * between(i, "lb", 0.02, 0.05) + i * 2)) * soft(x, -80, 40) * (1 - soft(x, W - 40, W + 80)) };
});
