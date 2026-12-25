/**
 * A planted aquarium, calculated: 60 x 35 x 30 cm at 3 units for a centimetre, 30 frames a second, real time (only the
 * ripples of the surface run slower, so that nothing flickers). x to the right, y down from the rim, z away from us.
 * All paths are closed after LOOP frames.
 */
export const LOOP = 420;
export const [WIDE, HIGH, WATER, DEEP] = [180, 105, 4, 90];
const TAU = Math.PI * 2;
export type P3 = [number, number, number];
export const wrap = (t: number, n = LOOP) => ((t % n) + n) % n;
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const minJerk = (p: number) => { const k = clamp01(p); return k * k * k * (10 - 15 * k + 6 * k * k); };
export const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Our eye is 1 m before the glass, a third below the rim: we see the sand from above and the surface from below. Water makes the depth look 1.33 times shorter. */
export const EYE = 40;
export const project = (x: number, y: number, z: number): P3 => { const k = 300 / (300 + z / 1.33); return [90 + (x - 90) * k, EYE + (y - EYE) * k, k]; };
/** The sand rises from 12 units at the front glass to 22 at the back. */
export const floorAt = (z: number) => HIGH - 12 - (10 * z) / DEEP;

// ------------------------------------------------------------------ light net: every crest of a ripple is a lens
/** Standing ripples: length in units, direction, frames for one swing, strength (1 = sharp exactly on the sand), phase. */
const RIPPLES = [[24, 0.3, 84, 0.62, 0], [24, 1.75, 84, 0.62, 21], [30, 2.7, 105, 0.42, 30], [19, 1.0, 140, 0.26, 50]].map(([len, a, period, c, from]) => ({ k: TAU / len, x: Math.cos(a), z: Math.sin(a), period, c, from }));
/** Where the light that enters the surface at (x, z) meets the sand, and how much it is gathered there (1 = as without ripples). */
export const lightAt = (x: number, z: number, t: number) => {
  let [dx, dz, xx, xz, zz] = [0, 0, 1, 0, 1];
  for (const r of RIPPLES) {
    const swing = r.c * Math.cos((TAU * (t + r.from)) / r.period);
    const a = r.k * (r.x * x + r.z * z);
    const [s, c] = [(Math.sin(a) * swing) / r.k, Math.cos(a) * swing];
    dx -= s * r.x; dz -= s * r.z; xx -= c * r.x * r.x; xz -= c * r.x * r.z; zz -= c * r.z * r.z;
  }
  return { x: x + dx, z: z + dz, gain: 1 / Math.max(0.12, Math.abs(xx * zz - xz * xz)) };
};

// ------------------------------------------------------------------ paths of the fish
type Track = P3[]; // one point for each frame
export const readTrack = (track: Track, t: number): P3 => { const u = wrap(t); const n = Math.floor(u); const k = u - n; if (k < 1e-9) return track[n % LOOP]; const [a, b, c, d] = [-1, 0, 1, 2].map((i) => track[(n + i + LOOP) % LOOP]); return [0, 1, 2].map((i) => b[i] + 0.5 * k * (c[i] - a[i] + k * (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i] + k * (3 * (b[i] - c[i]) + d[i] - a[i])))) as P3; };
/** A closed smooth curve through points at given frames. */
const curve = (keys: [number, P3][]): Track => {
  const n = keys.length;
  const key = (i: number): [number, P3] => { const j = ((i % n) + n) % n; return [keys[j][0] + Math.floor(i / n) * LOOP, keys[j][1]]; };
  const slope = (i: number) => { const [a, b, c] = [key(i - 1), key(i), key(i + 1)]; return [0, 1, 2].map((d) => { const [u, v] = [(b[1][d] - a[1][d]) / (b[0] - a[0]), (c[1][d] - b[1][d]) / (c[0] - b[0])]; return (u * (c[0] - b[0]) + v * (b[0] - a[0])) / (c[0] - a[0]); }); };
  return Array.from({ length: LOOP }, (_, t) => {
    let i = -1;
    while (key(i + 1)[0] <= t) i++;
    const [a, b] = [key(i), key(i + 1)];
    const [sa, sb, h] = [slope(i), slope(i + 1), b[0] - a[0]];
    const p = (t - a[0]) / h;
    return [0, 1, 2].map((d) => (2 * p ** 3 - 3 * p * p + 1) * a[1][d] + (p ** 3 - 2 * p * p + p) * h * sa[d] + (3 * p * p - 2 * p ** 3) * b[1][d] + (p ** 3 - p * p) * h * sb[d]) as P3;
  });
};
const soften = (track: Track, width: number): Track => {
  const w = Array.from({ length: width * 6 + 1 }, (_, i) => Math.exp(-(((i - width * 3) / width) ** 2) / 2));
  const sum = w.reduce((a, b) => a + b);
  return track.map((_, t) => {
    let [x, y, z] = [0, 0, 0];
    for (let i = 0; i < w.length; i++) { const p = track[(t + i - width * 3 + LOOP) % LOOP]; const v = w[i] / sum; x += p[0] * v; y += p[1] * v; z += p[2] * v; }
    return [x, y, z];
  });
};

export type Swimmer = { len: number; at: Track; yaw: number[]; pitch: number[]; speed: number[]; push: number[]; beat: number[] };
/**
 * Heading, thrust and tail beat that belong to a path. Water brakes a gliding fish by 3 % in a frame, so the thrust is the
 * change of speed plus that loss; the tail beats 0.3 x speed / swing width (a fifth of the length), the rule all fish keep.
 */
const swim = (at: Track, len: number, home = 0): Swimmer => {
  const v = at.map((_, t) => { const [a, b] = [at[wrap(t - 1)], at[wrap(t + 1)]]; return [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2]; });
  const speed = v.map((q) => Math.hypot(...q));
  const yaw = Array<number>(LOOP).fill(0);
  let [now, rate, pitchNow] = [home, 0, 0];
  const pitch = Array<number>(LOOP).fill(0);
  for (let i = 0; i < LOOP * 3; i++) { // three rounds: the first two only find the closed state
    const t = i % LOOP;
    const ahead = v[(t + 2) % LOOP];
    const flat = Math.hypot(ahead[0], ahead[2]);
    const want = flat > 0.05 ? Math.atan2(ahead[2], ahead[0]) : now;
    let off = Math.atan2(Math.sin(want - now), Math.cos(want - now));
    if (Math.abs(off) > 2.6) off = -Math.abs(off) * (Math.cos(now) >= 0 ? 1 : -1); // a full turn goes over the side that faces us
    rate += (off * 0.1 - rate * 0.64) * clamp01(flat / 0.16);
    rate = Math.max(-0.2, Math.min(0.2, rate));
    now += rate;
    const steep = Math.max(-0.6, Math.min(0.6, Math.atan2(v[t][1], Math.max(0.35, flat))));
    pitchNow += (steep - pitchNow) * 0.14;
    yaw[t] = now;
    pitch[t] = pitchNow;
  }
  const push = speed.map((s, t) => Math.max(0, (speed[wrap(t + 1)] - speed[wrap(t - 1)]) / 2 + s * 0.03));
  const soft = push.map((_, t) => [-2, -1, 0, 1, 2].reduce((sum, i) => sum + push[wrap(t + i)] / 5, 0));
  const beats = speed.map((s) => (0.3 * Math.min(s, len * 0.12)) / (0.2 * len) + 0.012);
  const sums = beats.reduce<number[]>((list, b) => [...list, list[list.length - 1] + b], [0]);
  const whole = Math.max(1, Math.round(sums[LOOP])) / sums[LOOP];
  return { len, at, yaw, pitch, speed, push: soft.map((p) => clamp01(p / (0.0034 * len))), beat: sums.map((s) => s * whole) };
};

export const TETRA = 10.5;
export const ANGEL = 33;
export const CLICK = 80; // the food drum turns
/** The middle of the school: behind the root to the right, then, after the meal, before the root back to the left. */
const SCHOOL = curve([[0, [64, 47, 70]], [40, [84, 45, 74]], [80, [104, 47, 66]], [100, [114, 48, 56]], [150, [122, 34, 46]], [200, [126, 38, 42]], [240, [126, 49, 38]], [268, [115, 55, 30]], [302, [99, 55, 24]], [335, [84, 50, 24]], [363, [70, 47, 34]], [384, [62, 46, 48]], [402, [59, 46, 61]]]);
const PLACES: P3[] = [[14, -7, 4], [5, 3, -10], [2, -12, 8], [-5, 9, 6], [-7, -4, -5], [-14, 3, 9], [-15, -10, 2], [-20, 8, -6], [12, 9, 0], [22, 1, 7], [-6, 13, -7], [1, -3, 19]];
/** Meals of each tetra: frame, and where over the sand its food is taken. */
const MEALS: [number, number, number][][] = [
  [[120, 122, 48], [176, 134, 34]], [[124, 112, 30], [188, 104, 26]], [[128, 131, 62], [181, 119, 66]], [[134, 104, 56], [193, 113, 48]], [[139, 124, 22], [199, 139, 24]], [[144, 141, 44], [204, 127, 40]],
  [[149, 97, 38], [208, 126, 76]], [[154, 116, 68], [214, 141, 58]], [[131, 138, 26], [171, 146, 52]], [[159, 128, 36], [218, 118, 28]], [[164, 107, 24]], [[168, 134, 72]],
];
export type Flake = { land: number; eaten: number; from: P3; to: P3; sink: number; turn: number };
const FLOATS = 40;
const landing = (k: number) => 87 + Math.floor(rnd(k, 1) * 15);
const sinking = (k: number) => 0.15 + 0.15 * rnd(k, 2);
/** Depth of a flake: it floats, soaks, then sinks slowly. */
export const flakeDepth = (land: number, sink: number, t: number) => { const q = t - land - FLOATS; return WATER + 0.5 + (q <= 0 ? 0 : q < 12 ? (sink * q * q) / 24 : sink * (q - 6)); };

/** Everything that swims, solved once: paths, distance to the neighbours, bursts and glides, bites. */
let solved: { tetras: Swimmer[]; angels: Swimmer[]; flakes: Flake[] } | undefined;
export const fishAt = () => {
  if (solved) return solved;
  const angelPath = (late: number, d: P3): Track => soften(curve(([[0, [34, 47, 72]], [45, [30, 48, 74]], [95, [33, 45, 70]], [135, [44, 39, 62]], [170, [61, 31, 56]], [205, [83, 25, 50]], [232, [92, 26, 48]], [262, [88, 34, 54]], [300, [73, 42, 62]], [340, [56, 47, 68]], [380, [42, 48, 72]]] as [number, P3][]).map(([t, p]) => [t, [p[0] + d[0], p[1] + d[1], p[2] + d[2]]])), 7).map((_, t, all) => all[wrap(t - late)]);
  const angelPaths = [angelPath(0, [5, 0, 0]), angelPath(6, [-20, 13, 9])];

  let paths = MEALS.map((meals, i) => {
    const late = i * 1.2;
    const [ox, oy, oz] = PLACES[i];
    const rest = (t: number): P3 => { const c = readTrack(SCHOOL, t - late); const a = (TAU * t) / LOOP; return [c[0] + ox + 2.5 * Math.sin(a + i), c[1] + oy + 1.8 * Math.sin(2 * a + i * 2), c[2] + oz + 2 * Math.cos(a + i * 3)]; };
    const keys: [number, P3][] = [];
    for (let t = 0; t <= (i ? 90 + late : 84); t += 10) keys.push([t, rest(t)]); // the first one notices the food a little earlier
    const last = meals[meals.length - 1][0];
    meals.forEach(([e, x, z], m) => {
      if (m) { const [e0, x0, z0] = meals[m - 1]; keys.push([(e0 + e) / 2 - 3, [(x0 + x) / 2 + (x > x0 ? -9 : 9), 23 + rnd(i, 4) * 9, (z0 + z) / 2 + (rnd(i, 5) - 0.5) * 16]]); }
      keys.push([e, [x, 6, z]]);
    });
    for (let t = Math.ceil((last + 26) / 10) * 10; t < LOOP; t += 10) keys.push([t, rest(t)]);
    return soften(curve(keys), 3);
  });
  // burst and glide: three beats, then 15 frames without, in which the water takes 3 % of the speed in every frame
  paths = paths.map((path, i) => {
    const cycle = i % 3 ? 60 : 52.5;
    const shape = Array.from({ length: LOOP }, (_, t) => { const q = wrap(t + i * 23, cycle); return q < 15 ? 0.97 ** q : 0.97 ** 15 + (1 - 0.97 ** 15) * ((q - 15) / (cycle - 15)) ** 0.8; });
    const mean = shape.reduce((a, b) => a + b) / LOOP;
    let sum = 0;
    return shape.map((s) => { const u = sum; sum += s / mean; return readTrack(path, u); });
  });
  const angelWays = angelPaths.map((path) => swim(path, ANGEL).yaw);
  // nobody touches a neighbour: too close pairs are pushed apart, softly in time
  const room = (p: P3): P3 => [Math.min(163, Math.max(17, p[0])), Math.min(66, Math.max(WATER + 2.5, p[1])), Math.min(82, Math.max(9, p[2]))];
  for (let round = 0; round < 32; round++) {
    const moves = paths.map(() => Array.from({ length: LOOP }, (): P3 => [0, 0, 0]));
    for (let t = 0; t < LOOP; t++) for (let i = 0; i < paths.length; i++) {
      for (let j = i + 1; j < paths.length; j++) {
        const [a, b] = [paths[i][t], paths[j][t]];
        const q = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
        const gap = Math.hypot(...q);
        if (gap < 13.5) [0, 1, 2].forEach((d) => { const m = ((q[d] / (gap || 1)) * (13.5 - gap) * (d === 1 ? 0.6 : 1)) / 2; moves[i][t][d] += m; moves[j][t][d] -= m; });
      }
      angelPaths.forEach((angel, n) => { // small fish keep out of the way before its mouth
        const [a, b] = [paths[i][t], angel[t]];
        const q = [(a[0] - b[0] - 9 * Math.cos(angelWays[n][t])) * 0.8, (a[1] - b[1]) * 0.75, a[2] - b[2] - 9 * Math.sin(angelWays[n][t])];
        const gap = Math.hypot(...q);
        if (gap < 23) [0, 1, 2].forEach((d) => { moves[i][t][d] += (q[d] / (gap || 1)) * (23 - gap) * 0.6; });
      });
    }
    paths = paths.map((path, i) => { const m = soften(moves[i], 5); return path.map((p, t) => room([p[0] + m[t][0], p[1] + m[t][1], p[2] + m[t][2]])); });
  }
  // the bites: a jump of 4 units, and the fish is exactly where its flake is
  const flakes: Flake[] = [];
  const bite = (path: Track, meals: number[], len: number, first: number, jumpFor: number) => {
    let out = path;
    meals.forEach((e) => {
      const [ahead, behind] = [out[wrap(e + 1)], out[wrap(e - 4)]];
      const d = [ahead[0] - behind[0], ahead[2] - behind[2]];
      const n = Math.hypot(...d) || 1;
      out = out.map((p, t) => { const q = wrap(t - e + 210) - 210; const jump = q < -9 || q > 26 ? 0 : jumpFor * (q <= 0 ? minJerk((q + 9) / 9) : 1 - minJerk(q / 26)); return [p[0] + (d[0] / n) * jump, p[1], p[2] + (d[1] / n) * jump]; });
    });
    for (let round = 0; round < 3; round++) { // the body tilts with its way, so the height of the mouth is found in rounds
      const fish = swim(out, len);
      const lifts = meals.map((e, m) => flakeDepth(landing(first + m), sinking(first + m), e) - spineAt(fish, e)[0].at[1]);
      out = out.map((p, t) => [p[0], p[1] + lifts.reduce((sum, lift, m) => sum + lift * Math.exp(-(((wrap(t - meals[m] + 210) - 210) / 9) ** 2) / 2), 0), p[2]]);
    }
    const fish = swim(out, len);
    meals.forEach((e, m) => { const k = first + m; flakes.push({ land: landing(k), eaten: e, from: [120 + (rnd(k, 5) - 0.5) * 17, WATER + 0.5, 45 + (rnd(k, 6) - 0.5) * 26], to: spineAt(fish, e)[0].at, sink: sinking(k), turn: rnd(k, 7) * 360 }); });
    return fish;
  };
  const tetras = paths.map((path, i) => bite(path, MEALS[i].map((m) => m[0]), TETRA, MEALS.slice(0, i).flat().length, 4));
  const angels = angelPaths.map((path, i) => bite(path, [i ? 226 : 203], ANGEL, 22 + i, 3));
  solved = { tetras, angels, flakes };
  return solved;
};

/** Sideways swing of the body, share of the length, at `s` from the nose (0) to the end of the tail fin (1). */
export const swayOf = (s: number) => 0.02 - 0.0825 * s + 0.1625 * s * s;
/** The spine at frame t: nine points from nose to tail and the direction of the body at each. The head turns first, the tail 3 frames later. */
export const spineAt = (fish: Swimmer, t: number, lag = 3) => {
  const u = wrap(t);
  const n = Math.floor(u);
  const read = (list: number[], q: number) => { const w = wrap(q); const i = Math.floor(w); const [a, b] = [list[i], list[(i + 1) % LOOP]]; return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (w - i); };
  const phase = fish.beat[n] + (fish.beat[n + 1] - fish.beat[n]) * (u - n);
  const swing = 0.16 + 0.84 * (fish.push[n] + (fish.push[(n + 1) % LOOP] - fish.push[n]) * (u - n));
  const tilt = read(fish.pitch, u);
  const [N, step] = [8, fish.len / 8];
  const slopeAt = (s: number) => ((swayOf(s + 0.01) * Math.sin(TAU * ((s + 0.01) / 1.05 - phase)) - swayOf(s - 0.01) * Math.sin(TAU * ((s - 0.01) / 1.05 - phase))) / 0.02) * swing;
  /** From the side a swinging part is only seen narrower; the soft tail fin bends 1.6 times as far as the body before it. */
  const seen = (s: number) => Math.cos(Math.atan(slopeAt(s)) * (s > 0.8 ? 1.6 : 1));
  const go = (p: P3, s: number, turn: number): P3 => { const yaw = read(fish.yaw, u - lag * s); const way = turn * seen(s); return [p[0] + Math.cos(yaw) * Math.cos(tilt) * step * way, p[1] + Math.sin(tilt) * step * turn, p[2] + Math.sin(yaw) * Math.cos(tilt) * step * way]; };
  let p = readTrack(fish.at, u); // the path is that of the heavy middle, three steps behind the nose
  for (let i = 3; i > 0; i--) p = go(p, i / N, 1);
  return Array.from({ length: N + 1 }, (_, i) => {
    const s = i / N;
    const yaw = read(fish.yaw, u - lag * s);
    if (i) p = go(p, s, -1);
    const side = swayOf(s) * fish.len * swing * Math.sin(TAU * (s / 1.05 - phase));
    return { at: [p[0] - Math.sin(yaw) * side, p[1], p[2] + Math.cos(yaw) * side] as P3, yaw: yaw - Math.atan(slopeAt(s)), tilt, seen: seen(s) };
  });
};

// ------------------------------------------------------------------ the catfish and its tablet
export const TABLET = { from: 88, land: 228, x: 114, z: 20 };
export const tabletAt = (t: number) => { const p = clamp01((t - TABLET.from - 4) / (TABLET.land - TABLET.from - 4)); return { x: 121 + (TABLET.x - 121) * p + (p > 0 && p < 1 ? 2 * Math.sin(t / 5.5) : 0), y: WATER + (floorAt(TABLET.z) - 1 - WATER) * p, z: 40 + (TABLET.z - 40) * p, tilt: p < 1 ? 24 * Math.cos(t / 5.5) : 0, left: 1 - clamp01((t - 244) / 120) }; };
export const DASH = 230;
export const catfishAt = (t: number) => {
  const go = minJerk((t - DASH) / 20);
  const back = 0.5 * minJerk((t - 376) / 18) + 0.5 * minJerk((t - 392) / 18);
  return { x: 82 + 30 * (go - back), z: TABLET.z + 3, yaw: Math.PI * (minJerk((t - 360) / 20) - minJerk((t - 400) / 20)), swing: Math.max(...[DASH + 1, 380, 394].map((a) => (t > a - 3 && t < a + 14 ? Math.sin(((t - a + 3) / 17) * Math.PI) : 0)), t > 364 && t < 418 ? 0.35 : 0), eats: minJerk((t - 246) / 14) * minJerk((366 - t) / 14) };
};

// ------------------------------------------------------------------ bubbles and plants
export const STONE: P3 = [101, 82, 66];
/** One bubble every 5 frames: 2 to 4 mm wide, they rise 20 to 25 cm a second, zigzag, lie flat and tilt along their way. */
export const bubblesAt = (t: number) => Array.from({ length: 11 }, (_, i) => {
  const born = Math.floor(t / 5) * 5 - i * 5;
  const n = wrap(born) / 5;
  const [q, size] = [t - born, rnd(n, 1)];
  const speed = 2.5 - 0.5 * size; // the wave law: the 2 mm ones are the fastest
  const top = (STONE[1] - 1 - WATER) / speed;
  const [period, wide] = [22 + 8 * rnd(n, 2), 1.5 * minJerk(q / 12)];
  const a = (TAU * q) / period + n * 2.4;
  const y = STONE[1] - 1 - speed * q;
  return { key: n, x: STONE[0] + (rnd(n, 3) - 0.5) * 4 + (rnd(n, 4) - 0.5) * 5 * clamp01(q / 30) + wide * Math.sin(a), y, z: STONE[2] + (rnd(n, 5) - 0.5) * 4, r: (0.3 + 0.3 * size) * minJerk(q / 7) * (1 + (0.01 * (STONE[1] - y)) / 90), tilt: (Math.atan2((wide * Math.cos(a) * TAU) / period, speed) * 180) / Math.PI, burst: q - top };
});
/** A ribbon leaf in the stream of the filter: it leans, waves slowly from the root to the tip and lies down along the surface. */
export const leafAt = (x: number, z: number, long: number, lean: number, t: number, i: number): P3[] => {
  const [N, base] = [12, floorAt(z) + 1];
  let [px, py] = [x, base];
  return Array.from({ length: N + 1 }, (_, j) => {
    if (j) {
      const up = base - py;
      const angle = ((lean + 6 + 2 * (1 + up / 40) * Math.sin((TAU * t) / 140 - up / 40 + i * 0.9)) * Math.PI) / 180;
      const near = clamp01(1 - (py - WATER - 1.5) / 14); // the surface turns the leaf over
      const a = angle * (1 - near) + (Math.PI / 2) * near;
      px -= Math.sin(a) * (long / N);
      py = Math.max(WATER + 1.4 + 0.5 * Math.sin((TAU * t) / 105 + px / 9), py - Math.cos(a) * (long / N));
    }
    return [px, py, z];
  });
};
