import { mix, range } from "../vfxTools";
import { type Page, rnd, soft, TAU } from "./pack29Page";

/**
 * Three round sieves (a steam-bent beech hoop, wire cloth stretched over it, held by a metal band) hang under each other like the
 * pans of a kitchen scale and swing. Beads roll out of a gutter on to the first one. The cloth is stretched over a slight dome, so
 * whatever does not find a hole rolls off to a side. Real balls in three dimensions: weight, bead against bead, bead against a
 * cloth that moves and tilts, rolling friction. Worked out tick by tick as far as a picture needs it, always from the same start.
 */
export type Drum = { y: number; rx: number };
export type Mill = { key: string; seed: number; each: number; x: number; k: number; r: number; bar: number; drums: Drum[]; shelf: number; gutters: { lip: number; y: number; side: number }[]; apron?: { x0: number; y0: number; x1: number; y1: number }; slots: number[]; lane: number; wall?: number };

export const SQUASH = 0.155; // how much of the depth is seen from above
const DOME = 0.1; // height of the dome as a part of the radius
const PULL = 0.21; // weight, in slow motion
const PARTS = 3;
const BEFORE = 200; // it has been running for this long when the picture starts
const MOST = 380;
const FIELDS = 4; // x, y, z, stage

/** Sway of drum `i`: three pans on ropes swing in two ways at once, a slow one all together and a faster one against each other. */
export const swayAt = (mill: Mill, i: number, t: number) => {
  const slow = Math.sin((t * TAU) / 156 + mill.x);
  const fast = Math.sin((t * TAU) / 87 + 1 + mill.x);
  const [a, b] = [[13, 27, 40][i], [9, 5, -10][i]];
  const [a0, b0] = i ? [[13, 27][i - 1], [9, 5][i - 1]] : [0, 0];
  const x = (a * slow + b * fast) * mill.k;
  return { x: mill.x + x, tilt: (((a - a0) * slow + (b - b0) * fast) / 125) * 0.85 };
};

export const millsOf = (page: Page): Mill[] => {
  const { W, H, isShort, near, sides, isWide, wordsTop, wordsLeft } = page;
  if (isShort) {
    const s = Math.min(1.08, (H - near) / 640);
    const x = W / 2;
    return [{ key: `s${Math.round(near)}`, seed: 0, each: 1.05, x, k: s, r: 12.5 * Math.min(1, s), bar: near + 8, drums: [[136, 318], [264, 246], [384, 176]].map(([y, rx]) => ({ y: near + y * s, rx })), shelf: H - 40, gutters: [-1, 1].map((side) => ({ lip: x + side * 205, y: near + 74 * s, side })), slots: [2, 1, 3, 0, 4].map((i) => x + (i - 2) * 204), lane: x }];
  }
  const [box] = sides;
  const end = isWide ? H - 250 : wordsTop - 74;
  const top = 136; // on 16:9 the site name stands in the upper right corner
  const s = Math.min(1.05, (end - top) / 400);
  const x = isWide ? box.right * 0.5 : box.right * 0.53;
  const rx = Math.min(215, box.right / 2 - 12);
  const slots = range(4).map((i) => 118 + i * 225);
  const lane = isWide ? Math.min(x, wordsLeft / 2) : Math.min(x, wordsLeft / 2);
  const first = isWide ? 1 : 0;
  const left: Mill = {
    key: `l${Math.round(box.right)}-${Math.round(end)}`, seed: 7000, each: 2.1, x, k: Math.min(1, s, rx / 120), r: 11 * Math.min(1, rx / 120 + 0.2), bar: top, drums: [[140, 1], [265, 0.77], [380, 0.55]].map(([y, part]) => ({ y: top + y * s, rx: rx * part })), shelf: H - 26,
    gutters: [{ lip: x - rx * 0.62, y: top + 74 * s, side: -1 }], slots: [first, 1 - first, 2, 3].map((i) => slots[i]), lane, wall: isWide ? box.right - 70 : undefined,
    apron: isWide ? undefined : { x0: box.right + 60, y0: wordsTop - 78, x1: -60, y1: wordsTop + 4 },
  };
  return [left, { ...left, key: `${left.key}r`, seed: 9000 }];
};

export type Winner = { id: number; at: number; x: number; y: number; vx: number; vy: number };
type Run = { spots: Float32Array[]; ids: Int32Array[]; winners: Winner[]; step: () => void };
const cache = new Map<string, Run>();

/** When bead `n` leaves the gutter, and how many sieves let it through. */
const WINS = [84, 108, 130, 150, 172];
const birthOf = (mill: Mill, n: number) => n * mill.each;
const levelOf = (mill: Mill, n: number) => {
  const at = birthOf(mill, n);
  if (WINS.some((w) => at >= w && at < w + mill.each)) return 3;
  const late = at - WINS[WINS.length - 1];
  if (late > 0 && late % 62 < mill.each) return 3;
  const p = rnd(n + mill.seed, "level");
  return p < 0.42 ? 0 : p < 0.72 ? 1 : 2;
};
export const toneOf = (mill: Mill, n: number) => (levelOf(mill, n) === 3 ? 0 : 1 + Math.floor(rnd(n + mill.seed, "tone") * 5));

const build = (mill: Mill): Run => {
  const { r, k } = mill;
  // one entry per place in the list; a place is free again when its bead has left the page
  const [x, y, z, vx, vy, vz] = range(6).map(() => new Float64Array(MOST));
  const [stage, level, held] = range(3).map(() => new Float64Array(MOST));
  const id = new Int32Array(MOST).fill(-1);
  const run: Run = { spots: [], ids: [], winners: [], step: () => undefined };
  let born = 0;
  let tick = 0;
  const [spin, seen] = [new Float64Array(3), range(3).map(() => ({ x: 0, y: 0, c: 1, s: 0, vx: 0 }))];
  const save = () => {
    const spots = new Float32Array(MOST * FIELDS);
    for (let i = 0; i < MOST; i++) { spots[i * FIELDS] = x[i]; spots[i * FIELDS + 1] = y[i]; spots[i * FIELDS + 2] = z[i]; spots[i * FIELDS + 3] = stage[i]; }
    run.spots.push(spots);
    run.ids.push(id.slice());
  };
  const order: number[] = [];
  run.step = () => {
    if (!run.spots.length) { save(); return; }
    for (let part = 0; part < PARTS; part++) {
      const dt = 1 / PARTS;
      const now = tick + part * dt;
      mill.drums.forEach((drum, d) => {
        const [a, b] = [swayAt(mill, d, now - BEFORE), swayAt(mill, d, now - BEFORE + 0.5)];
        seen[d] = { x: a.x, y: drum.y, c: Math.cos(a.tilt), s: Math.sin(a.tilt), vx: (b.x - a.x) * 2 };
        spin[d] = (b.tilt - a.tilt) * 2;
      });
      while (birthOf(mill, born) <= now) {
        const free = id.indexOf(-1);
        if (free >= 0) {
          const gutter = mill.gutters[born % mill.gutters.length];
          id[free] = born; level[free] = levelOf(mill, born); stage[free] = 0; held[free] = 0;
          const start = lipOf(mill, born);
          x[free] = gutter.lip; y[free] = start.y; z[free] = start.z; vx[free] = -gutter.side * start.v; vy[free] = start.v * SLOPE; vz[free] = 0;
        }
        born++;
      }
      order.length = 0;
      for (let i = 0; i < MOST; i++) {
        if (id[i] < 0) continue;
        order.push(i);
        vy[i] += PULL * dt;
        const still = 1 - 0.006 * dt;
        vx[i] *= still; vz[i] *= still;
        x[i] += vx[i] * dt; y[i] += vy[i] * dt; z[i] += vz[i] * dt;
      }
      // bead against bead: neighbours in a list sorted from left to right
      order.sort((a, b) => x[a] - x[b]);
      for (let a = 0; a < order.length; a++) for (let b = a + 1; b < order.length; b++) {
        const [i, j] = [order[a], order[b]];
        const dx = x[j] - x[i];
        if (dx > 2 * r) break;
        const [dy, dz] = [y[j] - y[i], z[j] - z[i]];
        const far2 = dx * dx + dy * dy + dz * dz;
        if (far2 >= 4 * r * r || far2 < 1e-6) continue;
        const far = Math.sqrt(far2);
        const [nx, ny, nz] = [dx / far, dy / far, dz / far];
        const push = Math.min(0.42, (2 * r - far) * 0.3); // two that begin in each other part slowly
        x[i] -= nx * push; y[i] -= ny * push; z[i] -= nz * push; x[j] += nx * push; y[j] += ny * push; z[j] += nz * push;
        const meet = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny + (vz[j] - vz[i]) * nz;
        if (meet < 0) { const hit = meet * 0.56; vx[i] += nx * hit; vy[i] += ny * hit; vz[i] += nz * hit; vx[j] -= nx * hit; vy[j] -= ny * hit; vz[j] -= nz * hit; }
      }
      for (const i of order) {
        const d = stage[i];
        if (d < 3 && d % 1 === 0) {
          const drum = seen[d];
          const rx = mill.drums[d].rx;
          const [ex, ey] = [x[i] - drum.x, y[i] - drum.y];
          const u = drum.c * ex + drum.s * ey;
          const v = -drum.s * ex + drum.c * ey;
          if (level[i] === 3) { vx[i] -= (ex * 0.0011 + (vx[i] - drum.vx) * 0.02) * dt; vz[i] -= (z[i] * 0.0011 + vz[i] * 0.02) * dt; } // the green ones are heavier: they stay near the middle
          const round = (u * u + z[i] * z[i]) / (rx * rx);
          const up = round < 1 ? DOME * rx * (1 - round) : 0; // the cloth lies this much above the rim
          const deep = v + up + r;
          if (round < 1.02 && deep > 0 && deep < 2.4 * r) {
            // the cloth pushes along its own slope; it carries the bead with it a little
            const [su, sz] = [(2 * DOME * u) / rx, (2 * DOME * z[i]) / rx];
            const size = Math.hypot(su, 1, sz);
            const nx = (drum.c * su + drum.s * 1) / size;
            const ny = (drum.s * su - drum.c * 1) / size;
            const nz = sz / size;
            const cloth = drum.vx - spin[d] * ey;
            const lift = spin[d] * ex;
            const into = (vx[i] - cloth) * nx + (vy[i] - lift) * ny + vz[i] * nz;
            if (into < 0) { vx[i] -= nx * into * 1.12; vy[i] -= ny * into * 1.12; vz[i] -= nz * into * 1.12; }
            const out = Math.min(deep, 0.8) * 0.6;
            x[i] += nx * out; y[i] += ny * out; z[i] += nz * out;
            const grip = 0.018 * dt;
            vx[i] += (cloth - vx[i]) * grip; vz[i] -= vz[i] * grip * 2;
            held[i] += dt;
            if (level[i] > d && (held[i] > 5 + rnd(id[i] + mill.seed, `hold${d}`) * 9 || round > 0.6) && round < 0.9) { stage[i] = d + 1; held[i] = 0; vy[i] = 0.3; vx[i] = drum.vx + (vx[i] - drum.vx) * 0.4; vz[i] *= 0.4; }
          } else if (v > 2 * r && round >= 1) { if (d < 2) stage[i] = d + 0.5; else stage[i] = 2.5; } // over the edge
          // over the front or the back edge nothing rolls: there the hoop is a little higher
          const wide = Math.sqrt(Math.max(0, rx * rx - u * u)) * 0.72;
          if (Math.abs(z[i]) > wide && round < 1) vz[i] -= Math.sign(z[i]) * Math.min(0.12, (Math.abs(z[i]) - wide) * 0.012) * dt;
        }
        if (d % 1 !== 0) {
          vx[i] *= 1 - 0.02 * dt;
          if (mill.wall !== undefined && x[i] > mill.wall) vx[i] -= (x[i] - mill.wall) * 0.004 * dt; // the words are there
          const slope = mill.apron;
          if (slope) {
            const top = mix(slope.y0, slope.y1, (x[i] - slope.x0) / (slope.x1 - slope.x0)) - r;
            const lean = (slope.y1 - slope.y0) / (slope.x1 - slope.x0);
            if (y[i] > top) { const size = Math.hypot(lean, 1); const into = (vx[i] * lean - vy[i]) / size; if (into < 0) { vx[i] -= (lean / size) * into * 1.1; vy[i] += (into / size) * 1.1; } y[i] = top; }
          }
        }
        if (stage[i] === 3) { run.winners.push({ id: id[i], at: tick + part * dt - BEFORE, x: x[i], y: y[i], vx: vx[i], vy: vy[i] }); id[i] = -1; }
        else if (y[i] > mill.shelf + 90 || x[i] < -50 * k || x[i] > 1990) id[i] = -1;
      }
    }
    tick++;
    save();
  };
  return run;
};

const SLOPE = 0.42; // of the gutter
/** Where a bead lies in the gutter when it comes to the lip, and how fast it is. */
const lipOf = (mill: Mill, n: number) => { const z = mix(-34, 34, rnd(n + mill.seed, "side")) * mill.k; return { z, y: mill.gutters[n % mill.gutters.length].y - mill.r + (z * z) / (110 * mill.k), v: mix(1.7, 2.5, rnd(n + mill.seed, "speed")) }; };

/** `was`: the layer (gutter -1, sieve 0 to 2) it has just left; there it fades (`fades` 1 to 0), so it sinks through the cloth and is never gone at once. */
export type Bead = { id: number; x: number; y: number; z: number; stage: number; was?: number; fades?: number };
export const SINKS = 8; // ticks
const AHEAD = 82; // ticks: the lamp of the first sieve lights up that long before a bead is through the last one
/** All beads of a mill at one moment, the ones that got through until then, and when the next ones will (`passes`). */
export const beadsAt = (mill: Mill, t: number): { beads: Bead[]; winners: Winner[]; passes: number[] } => {
  let run = cache.get(mill.key);
  if (!run) { run = build(mill); cache.set(mill.key, run); }
  const at = Math.max(0, t + BEFORE);
  const i = Math.floor(at);
  while (run.spots.length < i + 2 + AHEAD) run.step();
  const [a, b, ia, ib] = [run.spots[i], run.spots[i + 1], run.ids[i], run.ids[i + 1]];
  const beads: Bead[] = [];
  /** The layer bead `n` was in a moment ago, if it has just changed. */
  const leftOf = (n: number): Pick<Bead, "was" | "fades"> => {
    const layer = Math.floor(a[n * FIELDS + 3]);
    for (let k = 1; k <= SINKS && k <= i; k++) {
      const isOwn = run.ids[i - k][n] === ia[n];
      const was = isOwn ? Math.floor(run.spots[i - k][n * FIELDS + 3]) : -1; // before its first tick here it lay in the gutter
      if (was !== layer) return { was, fades: Math.max(0, 1 - (at - (i - k + 1)) / SINKS) };
    }
    return {};
  };
  const f = at - i;
  for (let n = 0; n < MOST; n++) {
    if (ia[n] < 0) continue;
    const q = n * FIELDS;
    const same = ib[n] === ia[n] ? f : 0;
    if (ib[n] !== ia[n] && a[q + 3] === 2 && toneOf(mill, ia[n]) === 0) {
      const w = run.winners.find((one) => one.id === ia[n]); // it goes through within this tick
      if (!w || w.at <= t) continue;
      const k = f / Math.max(0.01, w.at + BEFORE - i);
      beads.push({ id: ia[n], x: mix(a[q], w.x, k), y: mix(a[q + 1], w.y, k), z: a[q + 2], stage: 2, ...leftOf(n) });
      continue;
    }
    beads.push({ id: ia[n], x: mix(a[q], b[q], same), y: mix(a[q + 1], b[q + 1], same), z: mix(a[q + 2], b[q + 2], same), stage: a[q + 3], ...leftOf(n) });
  }
  // on their way down the gutter: the same roll, backwards from the lip
  const next = Math.floor((i - 1 / 3) / mill.each) + 1; // the first one that is not in the list yet
  for (let n = next; birthOf(mill, n) < at + 270; n++) {
    const age = birthOf(mill, n) - at;
    const gutter = mill.gutters[n % mill.gutters.length];
    const { v, z, y } = lipOf(mill, n);
    const way = v * age;
    const x = gutter.lip + gutter.side * way;
    if (x < -20 || x > 1940 || (gutter.side > 0 && x > gutter.lip + 460)) continue;
    beads.push({ id: n, x, y: y - way * SLOPE * 0.55 - Math.max(0, Math.min(way, 24)) * SLOPE * 0.45, z, stage: -1 });
  }
  return { beads, winners: run.winners.filter((w) => w.at <= t), passes: run.winners.map((w) => w.at).filter((when) => when < t + AHEAD) };
};
export const GUTTER_SLOPE = SLOPE * 0.55;

/** The way of a bead that got through all three: it falls on to the shelf, rolls to its place and becomes a card (`open` 0 to 1). */
export const winAt = (mill: Mill, w: Winner, slot: number, t: number) => {
  const age = t - w.at;
  const floor = mill.shelf - mill.r;
  const falls = (-w.vy + Math.sqrt(w.vy * w.vy + 2 * PULL * Math.max(1, floor - w.y))) / PULL;
  const down = Math.min(age, falls);
  const y = w.y + w.vy * down + (PULL / 2) * down * down;
  const land = mill.lane === mill.x ? w.x + w.vx * 6 : mill.lane;
  const early = mill.lane === mill.x ? 1 : 0.55; // where the words are close it is beside them in good time
  const x0 = mix(w.x, land, soft(age, 0, falls * early));
  const goal = mill.slots[slot];
  const roll = 16 + Math.abs(goal - land) * 0.055;
  const x = mix(x0, goal, soft(age, falls * (mill.lane === mill.x ? 0.72 : 0.9), falls + roll));
  const opens = falls + roll - 8;
  return { x, y, turn: ((x - land) / mill.r) * 57.3, open: soft(age, opens, opens + 30), opened: age - opens };
};
