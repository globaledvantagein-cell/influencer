/**
 * A window pane is broken by a steel ball, shown through a time lens. Glass cracks at 1500 m/s, a hundred times faster
 * than a video picture, so clocks melt into each other: the ball flies in and slows down in the lens; 1/3000 while the cracks
 * run (3.6 units per frame); 1/5 while the pieces fall. 100 units = 1 metre.
 * The order is that of high-speed films: thirteen rays first, then the short straight cross cracks between them, from
 * the inside out; a later crack stops at an older one. The pieces are the cells between them, so they fill the pane
 * without a gap. Then the film runs backwards and the pane heals.
 */
export const PANE = { x: 25, y: 16, w: 150, h: 110 };
export const HIT: P2 = [PANE.x + 86, PANE.y + 44];
export const FLOOR = 184;
export const T_HIT = 32;
const PLAYED = 330; // frame in which everything lies still and the film turns round
export const LOOP = 470;
export const BEGIN = 14; // the story is shown from here on, so that its main moment comes within a scene of 5 s
const RAYS = 13;
const RINGS = [5, 13, 26, 46, 74, 112, 170, 330];
const CRACK = 3.6;
export const RELEASE = 76; // frame in which the first bits come loose
const G = 0.0436; // per frame² on the 1/5 clock
type P2 = [number, number];
const rnd = (i: number, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };

/** Frame of the story for frame t of the film: forwards, a pause, then back to the whole pane. */
export const story = (t: number) => { const c = ((Math.max(0, t) % LOOP) + LOOP) % LOOP; return c < PLAYED ? c : PLAYED * (1 - jerk((c - PLAYED - 8) / (LOOP - PLAYED - 10))); };
/** Fall clock: 1/5 of real time; it starts softly out of the standstill of the cracks. */
const falling = (s: number) => { const x = Math.max(0, s - RELEASE); return x - 16 * (1 - Math.exp(-x / 16)); };

/* ------------------------------------------------------------------ cracks */
const rays: P2[][] = Array.from({ length: RAYS }, (_, i) => {
  let a = ((i + (rnd(i, 1) - 0.5) * 0.56) / RAYS) * Math.PI * 2;
  const p: P2[] = [[...HIT]];
  for (let s = 0; s < 58; s++) { a += (rnd(i * 71 + s, 2) - 0.5) * 0.09; const [x, y] = p[s]; p.push([x + Math.cos(a) * 6, y + Math.sin(a) * 6]); }
  return p;
});
const onRay = (i: number, r: number): P2 => { const x = Math.min(57.99, r / 6); const k = Math.floor(x); const [a, b] = [rays[i % RAYS][k], rays[i % RAYS][k + 1]]; return [mix(a[0], b[0], x - k), mix(a[1], b[1], x - k)]; };
const ringAt = (sector: number, k: number, end: number) => (k < 0 ? 0 : RINGS[k] * (k === RINGS.length - 1 ? 1 : 1 + (rnd(sector * 13 + k * 5 + end * 101, 3) - 0.5) * 0.36));
/** What of a shape lies inside the pane. */
const clip = (shape: P2[]): P2[] => {
  let p = shape;
  const sides: [number, number, number][] = [[1, 0, PANE.x], [-1, 0, -(PANE.x + PANE.w)], [0, 1, PANE.y], [0, -1, -(PANE.y + PANE.h)]];
  for (const [nx, ny, d] of sides) {
    const out: P2[] = [];
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; const [ha, hb] = [a[0] * nx + a[1] * ny - d, b[0] * nx + b[1] * ny - d]; if (ha >= 0) out.push(a); if (ha >= 0 !== hb >= 0) { const k = ha / (ha - hb); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]); } });
    p = out;
  }
  return p;
};
export const areaOf = (s: P2[]) => Math.abs(s.reduce((v, a, i) => { const b = s[(i + 1) % s.length]; return v + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
const middleOf = (s: P2[]): P2 => { let [a, x, y] = [0, 0, 0]; s.forEach((p, i) => { const q = s[(i + 1) % s.length]; const c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }); return [x / (3 * a), y / (3 * a)]; };
/** Length of ray i that lies inside the pane. */
const reach = rays.map((p) => { let i = 0; while (i < p.length - 1 && p[i][0] > PANE.x && p[i][0] < PANE.x + PANE.w && p[i][1] > PANE.y && p[i][1] < PANE.y + PANE.h) i++; return i * 6; });
/** Rays as far as they have run in frame s of the story. */
export const rayLines = (s: number) => rays.map((_, i) => { const tip = Math.min(reach[i], Math.max(0, (s - T_HIT - 2 - rnd(i, 4) * 3) * CRACK)); const n = Math.floor(tip / 6); return { line: [...rays[i].slice(0, n + 1), onRay(i, tip)] as P2[], isRunning: tip > 0 && tip < reach[i] }; });
const startOf = (sector: number, k: number) => T_HIT + 2 + (1.6 * RINGS[k]) / CRACK + rnd(sector * 7 + k, 5) * 4;

/* ------------------------------------------------------------------ pieces */
export type Shard = { id: number; ring: number; shape: P2[]; middle: P2; size: number; area: number; touches: boolean; stays: boolean; loose: number; cracked: number };
export const shards: Shard[] = (() => {
  const out: Shard[] = [];
  for (let i = 0; i < RAYS; i++) for (let k = 0; k < RINGS.length; k++) {
    const edge = (ray: number, end: number): P2[] => { const [r0, r1] = [ringAt(i, k - 1, end), ringAt(i, k, end)]; const p: P2[] = [onRay(ray, r0)]; for (let r = Math.floor(r0 / 6) * 6 + 6; r < r1; r += 6) p.push(onRay(ray, r)); p.push(onRay(ray, r1)); return p; };
    const shape = clip([...edge(i, 0), ...edge(i + 1, 1).reverse()].filter((p, n, all) => { const q = all[(n + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01; }));
    if (shape.length < 3 || areaOf(shape) < 0.4) continue;
    const middle = middleOf(shape);
    const touches = shape.some(([x, y]) => x < PANE.x + 0.1 || y < PANE.y + 0.1 || x > PANE.x + PANE.w - 0.1 || y > PANE.y + PANE.h - 0.1);
    out.push({ id: out.length, ring: k, shape, middle, area: areaOf(shape), size: Math.max(...shape.map((p) => Math.hypot(p[0] - middle[0], p[1] - middle[1]))), touches, stays: false, loose: 0, cracked: k ? startOf(i, Math.min(6, k - 1)) + 3 : T_HIT + 3 });
  }
  // teeth stay in the putty: smaller ones that touch the frame, most of them below
  out.filter((s) => s.touches).sort((a, b) => a.size - (a.middle[1] - PANE.y) * 0.35 + rnd(a.id, 6) * 26 - (b.size - (b.middle[1] - PANE.y) * 0.35 + rnd(b.id, 6) * 26)).slice(0, 10).forEach((s) => { s.stays = true; s.loose = Infinity; });
  // the hole grows from the hit outwards, upwards a little faster
  const waiting = out.filter((s) => !s.stays && s.ring > 1);
  waiting.forEach((s) => { const [dx, dy] = [s.middle[0] - HIT[0], s.middle[1] - HIT[1]]; s.loose = 4 + Math.hypot(dx, dy) * (dy < 0 ? 0.55 : 0.75) + rnd(s.id, 7) * 22; });
  waiting.sort((a, b) => b.loose - a.loose).slice(0, 1).forEach((s) => { s.loose = 112; }); // a late last piece
  out.filter((s) => s.ring <= 1 && !s.stays).forEach((s) => { s.loose = rnd(s.id, 8) * 7; });
  return out;
})();

export type Pose = { x: number; y: number; spin: number; tilt: number; near: number; piece: number };
type Track = { pose: Pose[]; land: number; cuts: { shape: P2[]; dx: number; hop: number; turn: number }[] };
const LONG = 440;
/** Flies off sideways, but less and less, so that nothing leaves the picture: 8 to 192. */
export const stayInside = (from: number, x: number) => { const room = Math.max(6, x > 0 ? 192 - from : from - 8); return room * Math.tanh(x / room); };
/** One rigid body: it hangs, tips over its lower edge, lets go, falls, hits the floor with a corner. */
const track = (s: Shard): Track => {
  const pose: Pose[] = [];
  const bottom = Math.max(...s.shape.map((p) => p[1])) - s.middle[1];
  const isBit = s.ring <= 1;
  const swing = rnd(s.id, 9) > 0.5 ? 1 : -1;
  const letGo = mix(35, 50, rnd(s.id, 10)) * (Math.PI / 180);
  const isBlade = !isBit && s.size > 30 && rnd(s.id, 11) > 0.62; // long daggers slide straight down
  let [x, y, vx, vy, a, va, spin, vs, near] = [0, 0, 0, 0, isBit ? 0 : 0.13, 0, 0, 0, 0];
  let free = isBit || isBlade;
  if (isBit) { const g = Math.atan2(s.middle[1] - HIT[1], s.middle[0] - HIT[0]) + (rnd(s.id, 12) - 0.5); const v = mix(0.7, 2, rnd(s.id, 13)); vx = Math.cos(g) * v; vy = Math.sin(g) * v - 0.4; va = (rnd(s.id, 14) - 0.5) * 0.5; vs = (rnd(s.id, 15) - 0.5) * 9; }
  let land = Infinity;
  const steps = 8;
  for (let f = 0; f <= LONG; f++) {
    pose.push({ x: stayInside(s.middle[0], x), y, spin, tilt: f < s.loose ? 0 : a - (isBit ? 0 : 0.13), near, piece: f >= land ? f - land : -1 });
    for (let q = 0; q < steps; q++) {
      const t = f + q / steps;
      const dt = 1 / steps;
      if (t < s.loose || t >= land) continue;
      if (!free) {
        va += ((1.5 * G) / Math.max(9, s.size * 1.6)) * Math.sin(a) * dt * 1.6;
        a += va * dt;
        y = bottom * (1 - Math.cos(a - 0.13)); // it turns about its lower edge
        if (a > letGo) { free = true; vy = bottom * Math.sin(a) * va; vs = swing * mix(0.2, 1.3, rnd(s.id, 16)); vx = (rnd(s.id, 17) - 0.5) * 0.3; }
      } else {
        vy += G * dt; x += vx * dt; y += vy * dt; a += (isBlade ? 0.004 : va) * dt; spin += (isBlade ? swing * 0.12 : vs) * dt;
        near += (isBit ? -0.006 : 0.0012) * dt;
        const [turned, flat] = [(spin * Math.PI) / 180, Math.cos(isBit ? a : a - 0.13)];
        const low = s.middle[1] + y + Math.max(2, ...s.shape.map((p) => (p[0] - s.middle[0]) * Math.sin(turned) + (p[1] - s.middle[1]) * flat * Math.cos(turned)));
        if (low >= FLOOR) land = f + 1;
      }
    }
  }
  // the second break: from the corner that hits, through the piece
  const n = s.area > 260 ? 4 : s.area > 70 ? 3 : s.area > 16 ? 2 : 1;
  const base = rnd(s.id, 18) * Math.PI;
  const cuts = Array.from({ length: n }, (_, i) => {
    let p = s.shape.map((q): P2 => [q[0] - s.middle[0], q[1] - s.middle[1]]);
    if (n > 1) for (const side of [0, 1]) {
      const g = base + ((i + side) / n) * Math.PI * 2;
      const [nx, ny] = side ? [Math.sin(g), -Math.cos(g)] : [-Math.sin(g), Math.cos(g)];
      if (n === 2 && side) continue;
      const out: P2[] = [];
      p.forEach((u, k) => { const w = p[(k + 1) % p.length]; const [hu, hw] = [u[0] * nx + u[1] * ny, w[0] * nx + w[1] * ny]; if (hu >= 0) out.push(u); if (hu >= 0 !== hw >= 0) { const m = hu / (hu - hw); out.push([mix(u[0], w[0], m), mix(u[1], w[1], m)]); } });
      p = out;
    }
    return { shape: p, dx: (rnd(s.id * 9 + i, 19) - 0.5) * 2, hop: mix(0.5, 1.25, rnd(s.id * 9 + i, 20)), turn: (rnd(s.id * 9 + i, 21) - 0.5) * 9 };
  }).filter((c) => c.shape.length > 2);
  return { pose, land, cuts };
};
let tracks: Track[] | null = null;
const trackOf = (s: Shard) => (tracks ??= shards.map(track))[s.id];
export const poseAt = (s: Shard, t: number): Pose => {
  const f = Math.min(LONG - 0.001, falling(story(t)));
  const i = Math.floor(f);
  const { pose } = trackOf(s);
  const [p, q] = [pose[i], pose[i + 1]];
  const k = f - i;
  return { x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), spin: mix(p.spin, q.spin, k), tilt: mix(p.tilt, q.tilt, k), near: mix(p.near, q.near, k), piece: p.piece >= 0 ? p.piece + k : -1 };
};
/** The pieces of a shard on the floor, `age` fall frames after it hit: they hop, slide apart and lie down flat. */
export const debris = (s: Shard, age: number) => {
  const { pose, land, cuts } = trackOf(s);
  const p = pose[Math.min(LONG, land)];
  const speed = Math.sqrt(2 * G * Math.max(10, FLOOR - s.middle[1]));
  return cuts.map((c) => {
    const up = 0.13 * speed * c.hop;
    const air = (2 * up) / G;
    const y = age < air ? up * age - (G * age * age) / 2 : 0;
    // how far a piece slides, held back so that all of them come to rest on the drawn floor
    const start = s.middle[0] + p.x;
    const size = Math.max(...c.shape.map((q) => Math.hypot(q[0], q[1])));
    const wish = 0.4 * speed * c.dx;
    const travel = (w: number) => Math.sign(w) * (Math.abs(w) * air * 0.6 + (w * w) / (0.4 * G) * 0.25);
    const room = travel(wish) > 0 ? Math.max(0, 190 - size - start) : Math.max(0, start - size - 10);
    const v = wish * Math.min(1, room / Math.max(0.01, Math.abs(travel(wish))));
    const stop = Math.abs(v) / (0.4 * G);
    const slide = Math.max(0, Math.min(stop, age - air));
    const x = v * Math.min(age, air) * 0.6 + Math.sign(v) * (Math.abs(v) * slide - 0.2 * G * slide * slide) * 0.5;
    // from the pose in which it hit to lying flat on the boards, without a step
    const lie = jerk(age / Math.max(16, air));
    const face = Math.cos(p.tilt);
    const side = Math.sign(face) || 1;
    const drop = s.middle[1] + p.y - FLOOR;
    const turned = c.turn * 0.5 * Math.min(age, air + stop * 0.4);
    const spin = p.spin + turned;
    const [flat, seen, grown] = [mix(1, 0.22, lie), mix(side * Math.max(0.09, Math.abs(face)), side, lie), mix(1 + p.near, 1, lie)];
    // how far its lowest corner hangs below its middle: a piece may stand on the floor, never in it
    const r = (spin * Math.PI) / 180;
    const deep = flat * grown * Math.max(...c.shape.map((q) => q[0] * Math.sin(r) + q[1] * seen * Math.cos(r)));
    return { shape: c.shape, x: s.middle[0] + p.x + x, y: Math.min(FLOOR - y + drop * Math.exp(-age / 5), FLOOR + 4 - deep), spin, flat, face: seen, grown, lie };
  });
};
export const landedAt = (s: Shard) => trackOf(s).land;
/** The ball: in from the front, through the pane at 60 % of its speed, down behind the sill. */
export const ballAt = (t: number) => {
  const s = story(t);
  if (s < T_HIT) { const k = jerk((s - 4) / (T_HIT - 4)) ** 0.8; return { x: mix(-34, HIT[0], k), y: mix(206, HIT[1], k) - Math.sin(k * Math.PI) * 9, r: mix(17, 5, k), isBehind: false, isSeen: s > 4 }; }
  const f = falling(s);
  if (f <= 0) return { x: HIT[0], y: HIT[1], r: mix(5, 4.6, (s - T_HIT) / (RELEASE - T_HIT)), isBehind: true, isSeen: true };
  return { x: HIT[0] + f * 0.7, y: HIT[1] - f * 0.32 + (G * f * f) / 2, r: 4.6 / (1 + f * 0.03), isBehind: true, isSeen: true };
};
