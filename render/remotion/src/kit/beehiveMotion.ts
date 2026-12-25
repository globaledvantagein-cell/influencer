/**
 * A bee hive, calculated. Lengths in units of 2.5 mm (0.4 units for a millimetre), 30 frames a second, real time; only the
 * honey cells run in a time lapse. x to the right, y down, the inside of the lower comb is 148 x 88. Closed after LOOP frames.
 */
export const LOOP = 420;
export const MM = 0.4;
export const [COMB_W, COMB_H] = [148, 88];
const TAU = Math.PI * 2;
export type P2 = [number, number];
export const wrap = (t: number, n = LOOP) => ((t % n) + n) % n;
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const minJerk = (p: number) => { const k = clamp01(p); return k * k * k * (10 - 15 * k + 6 * k * k); };
export const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const short = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ------------------------------------------------------------------ the comb
/** Cells 5.4 mm wide with a corner at the top: rows 4.68 mm apart, every second row shifted by half a cell. */
export const CELL = 5.4 * MM;
export const ROW = (CELL * Math.sqrt(3)) / 2;
export type Kind = "eggs" | "larva" | "lid" | "pollen" | "honey" | "wax" | "empty";
export type Cell = { x: number; y: number; row: number; col: number; kind: Kind; tone: number };
export const HEART: P2 = [74, 50]; // middle of the brood
const BROOD: P2 = [45, 30];
/** The dance floor lies low on the comb near the slot, on closed brood. */
export const DANCE: P2 = [50, 60];
/** How far a place is from the middle of the brood; 1 = its edge. */
export const ringAt = (x: number, y: number) => Math.hypot((x - HEART[0]) / BROOD[0], (y - HEART[1]) / BROOD[1]) + 0.05 * Math.sin(x / 7) * Math.cos(y / 6);
const kindAt = (x: number, y: number, i: number): Kind => {
  const r = ringAt(x, y);
  const q = rnd(i, 1);
  if (r < 0.96) { if (Math.hypot(x - DANCE[0], y - DANCE[1]) < 12 + q * 2) return "lid"; const age = (r * 1.9 + 0.12 * Math.sin(x / 13 + 2) + q * 0.05 + 0.4) % 1; return q > 0.975 ? "empty" : age < 0.66 ? "lid" : age < 0.86 ? "larva" : "eggs"; } // the queen lays in rings, so cells of one age lie together
  if (r < 1.13) return q > 0.9 ? "empty" : "pollen";
  return r + (q - 0.5) * 0.24 + (HEART[1] - y) / 160 > 1.52 ? "wax" : q > 0.965 ? "empty" : "honey";
};
/** All cells of a comb of this size; its lower corners are rounded, bees leave a way free there. */
export const combOf = (w: number, h: number, kind: (x: number, y: number, i: number) => Kind) => {
  const cells: Cell[] = [];
  for (let row = 0; ; row++) {
    const y = CELL * 0.62 + row * ROW;
    if (y > h - CELL * 0.6) break;
    for (let col = 0; ; col++) {
      const x = CELL * 0.55 + (row % 2 ? CELL / 2 : 0) + col * CELL;
      if (x > w - CELL * 0.5) break;
      const corner = Math.max(0, 11 - Math.min(x, w - x)) + Math.max(0, y - (h - 11));
      if (Math.min(x, w - x) < 11 && y > h - 11 && corner > 13 + 2 * Math.sin(x)) continue;
      const i = row * 97 + col;
      cells.push({ x, y, row, col, kind: kind(x, y, i), tone: rnd(i, 2) });
    }
  }
  return cells;
};
export const COMB = combOf(COMB_W, COMB_H, kindAt);
export const cellNear = ([x, y]: P2) => COMB.reduce((best, c) => (Math.hypot(c.x - x, c.y - y) < Math.hypot(best.x - x, best.y - y) ? c : best));

// ------------------------------------------------------------------ the dance
export const FLOWERS = 40; // the lime tree is 40 degrees to the right of the sun
const [RUN, BACK] = [30, 40];
export const ROUND = 2 * (RUN + BACK);
const UNIT = 0.2; // the dance is laid out in half millimetres
export const FIRST = 10; // the first straight run begins here
/** Straight run of 30 frames (one second: about one kilometre), half circle back in 40, to the right and to the left in turn. */
const step = (q: number): { at: P2; way: number } => {
  const u = wrap(q, ROUND);
  const side = u < RUN + BACK ? 1 : -1;
  const v = u % (RUN + BACK);
  if (v < RUN) return { at: [0, (22 * v) / RUN], way: 0 };
  const p = (Math.PI * (v - RUN)) / BACK;
  return { at: [side * 11 * Math.sin(p), 11 + 11 * Math.cos(p)], way: side * (Math.PI / 2 + p) };
};
export const danceAt = (t: number) => {
  const q = wrap(t - FIRST, ROUND);
  const a = (FLOWERS * Math.PI) / 180;
  const { at: [x, y0] } = step(q);
  const y = y0 - 11;
  // the body follows the path, but no bee turns on the spot: the mean of the ways a few frames around
  let [sx, sy] = [0, 0];
  for (let i = -6; i <= 6; i++) { const { way } = step(q + i); const w = 7 - Math.abs(i); sx += Math.sin(way) * w; sy += Math.cos(way) * w; }
  const v = q % (RUN + BACK);
  return { x: DANCE[0] + (x * Math.cos(a) + y * Math.sin(a)) * UNIT, y: DANCE[1] + (x * Math.sin(a) - y * Math.cos(a)) * UNIT, way: (Math.atan2(sx, sy) * 180) / Math.PI + FLOWERS, wag: minJerk(v / 8) * minJerk((RUN - v) / 8), run: v < RUN ? v / RUN : 1, round: Math.floor((t - FIRST) / (RUN + BACK)) };
};

// ------------------------------------------------------------------ bees that walk
/** 2 cm in a second. */
export const WALK = (20 * MM) / 30;
export type Pose = { x: number; y: number; way: number; steps: number };
/** Queen: two walks over the brood, with rests in which she lays. She is never alone. */
const QUEEN: [number, P2][] = [[0, [70, 36]], [62, [70, 36]], [112, [82, 40]], [128, [82, 40]], [178, [92, 47]], [230, [92, 47]], [290, [83, 53]], [330, [83, 53]], [400, [70, 36]]];
const along = (keys: [number, P2][], t: number): P2 => { const u = wrap(t); const i = keys.filter(([from]) => from <= u).length - 1; const [a, b] = [keys[i], keys[(i + 1) % keys.length]]; const p = (u - a[0]) / ((b[0] <= a[0] ? b[0] + LOOP : b[0]) - a[0]); return [a[1][0] + (b[1][0] - a[1][0]) * p, a[1][1] + (b[1][1] - a[1][1]) * p]; };
const mean = (keys: [number, P2][], t: number): P2 => { let [x, y] = [0, 0]; for (let i = -4; i <= 4; i++) { const p = along(keys, t + i); x += p[0] / 9; y += p[1] / 9; } return [x, y]; };
const heading = (keys: [number, P2][], t: number, long = 7) => { let [x, y] = [0, 0]; for (let i = 0; i < LOOP; i += 3) { const k = Math.exp(-Math.min(wrap(i), wrap(-i)) / long); const [a, b] = [along(keys, t + i - 2), along(keys, t + i + 2)]; x += (b[0] - a[0]) * k; y += (b[1] - a[1]) * k; } return Math.atan2(x, -y); };
export const queenAt = (t: number): Pose => { const [x, y] = mean(QUEEN, t); return { x, y, way: (heading(QUEEN, t, 9) * 180) / Math.PI, steps: t }; };
/** Eight bees around her, heads to her; the ring moves on by one place in a loop, and it follows a little late. */
export const courtAt = (i: number, t: number): Pose => { const [x, y] = mean(QUEEN, t - 5); const now = queenAt(t); const a = ((i + t / LOOP) * TAU) / 8; const nose = Math.abs(Math.cos(a - (now.way * Math.PI) / 180)); const r = 5.7 + 1.5 * nose + 0.25 * Math.sin((TAU * t) / 60 + a * 2); return { x: x + Math.sin(a) * r, y: y - Math.cos(a) * r, way: (Math.atan2(now.x - x - Math.sin(a) * r, -(now.y - y + Math.cos(a) * r)) * 180) / Math.PI, steps: t * 0.6 }; };
/** Five followers turn after the dancer five frames late and step back when she comes. */
export const followerAt = (i: number, t: number): Pose => {
  const late = danceAt(t - 5);
  const home = ((i * 72 + 98) * Math.PI) / 180 + 0.16 * Math.sin((TAU * t) / 140 + i);
  const place: P2 = [DANCE[0] + Math.sin(home) * 6.6, DANCE[1] - Math.cos(home) * 6.6];
  const near = Math.hypot(place[0] - late.x, place[1] - late.y);
  const off = Math.max(0, 6 - near) * 0.75;
  const [x, y] = [place[0] + ((place[0] - late.x) / near) * off, place[1] + ((place[1] - late.y) / near) * off];
  return { x, y, way: (Math.atan2(late.x - x, -(late.y - y)) * 180) / Math.PI, steps: t * 0.7 };
};

export type Route = { stops: P2[]; pauses: number[]; legs: number[]; ways: number[]; from: number };
let routes: Route[] | undefined;
export const CROWD = 84;
/** A bee walks from stop to stop at 2 cm a second, turns, waits, touches feelers, goes on, and is back after LOOP frames. */
const routeAt = (route: Route, t: number): Pose => {
  let u = wrap(t + route.from);
  for (let i = 0; ; i = (i + 1) % route.stops.length) {
    const n = (i + 1) % route.stops.length;
    if (u < route.pauses[i]) { const p = minJerk((u - route.pauses[i] * 0.3) / Math.min(24, route.pauses[i] * 0.6)); const last = route.ways[(i + route.stops.length - 1) % route.stops.length]; return { x: route.stops[i][0], y: route.stops[i][1], way: ((last + short(route.ways[i] - last) * p) * 180) / Math.PI, steps: p > 0 && p < 1 ? t * 0.7 : 0 }; }
    u -= route.pauses[i];
    if (u < route.legs[i]) { const p = u / route.legs[i]; const e = p + (Math.sin(TAU * p) / TAU) * -0.35; return { x: route.stops[i][0] + (route.stops[n][0] - route.stops[i][0]) * e, y: route.stops[i][1] + (route.stops[n][1] - route.stops[i][1]) * e, way: (route.ways[i] * 180) / Math.PI, steps: t }; }
    u -= route.legs[i];
  }
};
/** Two bees that hand on a drop. */
export const PAIR: P2 = [DANCE[0] + 14.5, DANCE[1] + 9.5];
/** Where the camera goes near and no walking bee may stand in the way. */
export const NURSERY: P2 = [111, 27];
const crowd = () => {
  if (routes) return routes;
  const list: Route[] = [];
  const paths: P2[][] = [];
  const times = Array.from({ length: LOOP / 12 }, (_, i) => i * 12);
  const taken = [times.map((t): P2 => { const q = queenAt(t); return [q.x, q.y]; })];
  for (let n = 0; n < CROWD; n++) {
    let best: { route: Route; path: P2[]; score: number } | undefined;
    for (let k = 0; k < 24; k++) {
      const seed = n * 24 + k;
      const wide = n % 4 ? 0.98 : 1.55; // three of four stay on the brood
      const a = rnd(seed, 3) * TAU;
      const r = Math.sqrt(rnd(seed, 4)) * wide;
      const home: P2 = [HEART[0] + Math.cos(a) * r * BROOD[0], HEART[1] + Math.sin(a) * r * BROOD[1]];
      const stops = Array.from({ length: 3 + (n % 2) }, (_, i): P2 => { const b = rnd(seed, 5) * TAU + (i * TAU) / (3 + (n % 2)) + rnd(seed, 6 + i); const far = 3 + 6 * rnd(seed, 10 + i); return [Math.min(COMB_W - 5, Math.max(5, home[0] + Math.cos(b) * far)), Math.min(COMB_H - 5, Math.max(4, home[1] + Math.sin(b) * far))]; });
      const spans = stops.map((p, i) => { const q = stops[(i + 1) % stops.length]; return [q[0] - p[0], q[1] - p[1]]; });
      const legs = spans.map((d) => Math.hypot(...d) / WALK);
      const rest = LOOP - legs.reduce((x, y) => x + y);
      if (rest < 60) continue;
      const shares = stops.map((_, i) => 0.5 + rnd(seed, 20 + i));
      const sum = shares.reduce((x, y) => x + y);
      const route = { stops, legs, pauses: shares.map((s) => (s / sum) * rest), ways: spans.map(([x, y]) => Math.atan2(x, -y)), from: Math.floor(rnd(seed, 30) * LOOP) };
      const path = times.map((t): P2 => { const p = routeAt(route, t); return [p.x, p.y]; });
      let score = 0;
      path.forEach((p, i) => {
        const [dance, birth, queen, pair] = [Math.hypot(p[0] - DANCE[0], p[1] - DANCE[1]) - 13, Math.hypot(p[0] - NURSERY[0], p[1] - NURSERY[1]) - 13, Math.hypot(p[0] - taken[0][i][0], p[1] - taken[0][i][1]) - 13.5, Math.hypot(p[0] - PAIR[0], p[1] - PAIR[1]) - 6];
        score += [dance, birth, queen, pair].reduce((s, d) => s + Math.min(0, d) * 8, 0);
        let near = 9;
        for (const other of paths) near = Math.min(near, Math.hypot(p[0] - other[i][0], p[1] - other[i][1]));
        score += Math.min(0, near - 5.2) * 2;
      });
      if (!best || score > best.score) best = { route, path, score };
    }
    if (best) { list.push(best.route); paths.push(best.path); }
  }
  routes = list;
  return list;
};
export const beesAt = (t: number) => crowd().map((route) => routeAt(route, t));

// ------------------------------------------------------------------ honey: one day in 20 frames
/** Nectar is 70 % water, honey 18 %: the sugar stays, so 100 parts of nectar leave 0.3 / 0.82 = 37 parts by weight. */
export const honeyAt = (stage: number) => {
  const s = wrap(stage);
  const filled = minJerk(s / 120);
  const dry = minJerk((s - 120) / 120);
  const water = 0.7 - 0.52 * dry;
  const left = (0.3 / (1 - water)) * ((1 + 0.38 * 0.3) / (1 + 0.38 * (1 - water))); // volume that is left; sugar water gets denser, 1.11 to 1.31 (estimate, straight line)
  const added = (0.95 - left) * minJerk((s - 244) / 34); // ripe honey from other cells fills it up before it is closed
  const empty = minJerk((s - 402) / 18);
  return { level: (filled * left + added) * (1 - empty), water, dry, lid: minJerk((s - 280) / 60) * (1 - minJerk((s - 384) / 20)) };
};

// ------------------------------------------------------------------ traffic at the slot
export const EVERY = 20;
export const [SLOT_Y, BOARD_Y] = [94.5, 101];
/** One bee lands every 20 frames: it brakes in the air, puts its feet down first, runs in with folded wings. */
export const landingsAt = (t: number) => Array.from({ length: 4 }, (_, i) => {
  const born = Math.floor(t / EVERY) * EVERY - i * EVERY;
  const n = wrap(born) / EVERY;
  const q = t - born;
  const down: P2 = [78 + 38 * rnd(n, 41), BOARD_Y + 4.5 + 2.5 * rnd(n, 42)];
  const from: P2 = [down[0] + (rnd(n, 43) > 0.4 ? 1 : -1) * (24 + 22 * rnd(n, 44)), down[1] + 6 - 44 * rnd(n, 45)];
  const p = clamp01(q / 46);
  const e = 1 - (1 - p) ** 2.4; // fast from the field, slow above the board
  const bow = 14 * Math.sin(Math.PI * e) * (1 - 0.4 * e);
  const run = minJerk((q - 48) / 26);
  const at: P2 = [from[0] + (down[0] - from[0]) * e, from[1] + (down[1] - from[1]) * e - bow + 0.5 * Math.sin(q / 7) * (1 - p)];
  return { key: n, x: at[0], y: at[1] + (SLOT_Y - down[1]) * run * run, way: clamp01(1 - p * 1.15) * Math.atan2(down[0] - from[0], 26) * 57.3 * 0.9, fly: 1 - minJerk((q - 41) / 11), walks: q > 50, seen: minJerk(q / 14) * (1 - minJerk((q - 62) / 15)), pollen: n % 3 !== 2 ? n % 3 : -1, up: 1 - p };
});
/** And one leaves: it runs out, lifts off backwards, turns to look at the hive, flies away. */
export const startsAt = (t: number) => Array.from({ length: 3 }, (_, i) => {
  const born = Math.floor((t + 10) / 30) * 30 - 10 - i * 30;
  const n = wrap(born) / 30;
  const q = t - born;
  const x0 = 78 + 40 * rnd(n, 51);
  const run = minJerk(q / 18);
  const off = Math.max(0, q - 16);
  const side = rnd(n, 52) > 0.5 ? 1 : -1;
  return { key: n, x: x0 + side * 0.016 * off * off, y: SLOT_Y + (BOARD_Y + 5 - SLOT_Y) * run - 0.42 * (off - 8 * (1 - Math.exp(-off / 8))) - 0.004 * off * off, way: 180 - side * 96 * minJerk(off / 26), fly: minJerk(off / 10), seen: minJerk(q / 10) * (1 - minJerk((off - 46) / 16)), walks: q < 16 && q > 0 };
});
/** Bees that fly around the hanging comb on closed ways (page units): behind it half of the time, in front the other half; they change over outside of its wood. */
export const FLYERS = 9;
export const flyerAt = (i: number, t: number) => {
  const turns = i % 3 === 0 ? 2 : 1;
  const at = (u: number): P2 => { const a = (TAU * turns * u) / LOOP + i * 2.4; const [w, h] = [82 + 5 * rnd(i, 61), 44 + 22 * rnd(i, 62)]; return [100 + (i % 2 ? -1 : 1) * w * Math.cos(a) + 7 * Math.sin(2 * a), 80 + h * Math.sin(a) + 9 * Math.sin((i % 2 ? 4 : 5) * a + i * 2)]; };
  const [[x, y], [px, py], [nx, ny]] = [at(t), at(t - 2), at(t + 2)];
  return { x, y, way: (Math.atan2(nx - px, -(ny - py)) * 180) / Math.PI, near: Math.sin((TAU * turns * t) / LOOP + i * 2.4) > 0, trail: Array.from({ length: 6 }, (_, k) => at(t - 5 - k * 3.5)) };
};
