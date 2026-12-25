/**
 * A flock of starlings. Nobody leads it: every bird looks at its seven nearest neighbours only (measured in Rome by
 * Ballerini et al. 2008), flies the way they fly, keeps a small distance, stays near them, and does not like to leave the
 * place where the flock sleeps. Turns, folds and dark waves come out of that by themselves. 1 metre = 4.8 units, cruising
 * speed 10 m/s = 1.6 units per frame.
 * For a while every bird also has a place in the shape of a map pin; it keeps flying small loops round it.
 * x to the right, y towards us, z up; 0 = middle of the sky.
 */
export const LOOP = 372;
export const BEGIN = 142; // the story is shown from here on, so that its main moment comes within a scene of 5 s
export const BIRDS = 520;
export const REEDS = -78; // height at which they vanish between the reeds
export const PIN = { x: 0, z: 13, r: 32 };
const SPEED = 1.6;
const HOMES = [-70, -46, -20, 14, 40, 66];
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** How strongly the pin calls: comes at 170, stands until 262, falls apart. */
export const pinAt = (t: number) => Math.min(ramp(t, 170, 206), 1 - ramp(t, 262, 288));
/** The falcon dives through the flock. */
export const falconAt = (t: number) => { if (t < 88 || t > 140) return null; const k = (t - 88) / 52; return { x: 92 - 190 * k, y: 4, z: 74 - 150 * k + 130 * k * k, k }; };

export type Flock = { at: Float32Array[]; left: Int16Array; landed: Int16Array };
let flock: Flock | null = null;
export const flockOf = (): Flock => {
  if (flock) return flock;
  let seed = 4;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const n = BIRDS;
  const p = new Float64Array(n * 3);
  const v = new Float64Array(n * 3);
  const force = new Float64Array(n * 3);
  const left = new Int16Array(n);
  const landed = new Int16Array(n).fill(9999);
  const goal = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    left[i] = Math.round(6 + 30 * (i / n) ** 0.8);
    p[i * 3] = HOMES[i % HOMES.length] + (rnd() - 0.5) * 16; p[i * 3 + 1] = (rnd() - 0.5) * 16; p[i * 3 + 2] = REEDS;
    v[i * 3] = 0.5 + rnd() * 0.4; v[i * 3 + 1] = (rnd() - 0.5) * 0.3; v[i * 3 + 2] = 1.1 + rnd() * 0.5;
  }
  const at: Float32Array[] = [];
  const CELL = 9;
  const [W, H] = [34, 26];
  const cell = (x: number, z: number) => Math.min(W - 1, Math.max(0, Math.floor(x / CELL) + 17)) + W * Math.min(H - 1, Math.max(0, Math.floor(z / CELL) + 13));
  const head = new Int32Array(W * H);
  const chain = new Int32Array(n);
  const near = new Int32Array(7);
  const far = new Float64Array(7);
  for (let f = 0; f <= LOOP; f++) {
    at.push(Float32Array.from(p));
    if (f === 170) { // give out the places so that nobody has to cross another one's way
      const target = Array.from({ length: n }, () => { for (;;) { const [x, z] = [rnd() * 2 - 1, rnd() * 2.95 - 1.95]; const r = Math.hypot(x, z); if (r > 0.4 && (r < 1 || (z < -0.42 && Math.abs(x) < ((z + 1.95) / 1.53) * 0.9))) return [PIN.x + x * PIN.r, (rnd() - 0.5) * 9, PIN.z + z * PIN.r]; } });
      const birds = Array.from({ length: n }, (_, i) => i).sort((a, b) => p[a * 3] - p[b * 3]);
      target.sort((a, b) => a[0] - b[0]);
      const wide = Math.ceil(n / 24);
      for (let c = 0; c < n; c += wide) { const mine = birds.slice(c, c + wide).sort((a, b) => p[a * 3 + 2] - p[b * 3 + 2]); const places = target.slice(c, c + wide).sort((a, b) => a[2] - b[2]); mine.forEach((b, i) => goal.set(places[i], b * 3)); }
    }
    for (let s = 0; s < 2; s++) {
      const t = f + s / 2;
      const w = pinAt(t);
      const a = (t / 360) * Math.PI * 2;
      const sleep = ramp(t, 312, 330);
      const home = [mixTo(50 * Math.sin(a - 1.2), 6, sleep), 14 * Math.sin(2 * a), mixTo(16 * Math.sin(2 * a - 0.6) + 6, REEDS - 8, sleep)];
      const hunter = falconAt(t);
      head.fill(-1);
      for (let i = 0; i < n; i++) if (t >= left[i] && landed[i] > f) { const c = cell(p[i * 3], p[i * 3 + 2]); chain[i] = head[c]; head[c] = i; }
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        force[j] = force[j + 1] = force[j + 2] = 0;
        if (t < left[i] || landed[i] <= f) continue;
        const [x, y, z] = [p[j], p[j + 1], p[j + 2]];
        // the seven nearest, in rings of cells until enough are found
        let found = 0;
        const [cx, cz] = [Math.floor(x / CELL) + 17, Math.floor(z / CELL) + 13];
        for (let ring = 0; ring < 5; ring++) {
          for (let gx = cx - ring; gx <= cx + ring; gx++) for (let gz = cz - ring; gz <= cz + ring; gz++) {
            if (Math.max(Math.abs(gx - cx), Math.abs(gz - cz)) !== ring || gx < 0 || gz < 0 || gx >= W || gz >= H) continue;
            for (let q = head[gx + W * gz]; q >= 0; q = chain[q]) {
              if (q === i) continue;
              const l = (p[q * 3] - x) ** 2 + (p[q * 3 + 1] - y) ** 2 + (p[q * 3 + 2] - z) ** 2;
              if (found === 7 && l >= far[6]) continue;
              let k = found < 7 ? found++ : 6;
              while (k > 0 && far[k - 1] > l) { far[k] = far[k - 1]; near[k] = near[k - 1]; k--; }
              far[k] = l; near[k] = q;
            }
          }
          if (found === 7 && far[6] < (ring * CELL) ** 2) break;
        }
        let [ax, ay, az, mx, my, mz, sx, sy, sz] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (let k = 0; k < found; k++) {
          const q = near[k] * 3;
          const l = Math.sqrt(far[k]) + 1e-6;
          const [dx, dy, dz] = [p[q] - x, p[q + 1] - y, p[q + 2] - z];
          ax += v[q]; ay += v[q + 1]; az += v[q + 2]; mx += dx / found; my += dy / found; mz += dz / found;
          const push = Math.max(0, 1 - l / (6.6 - 1.8 * w)) / l;
          sx -= dx * push; sy -= dy * push; sz -= dz * push;
        }
        const al = Math.hypot(ax, ay, az) || 1;
        const align = found ? 0.22 * (1 - 0.5 * w) * (1 - 0.6 * sleep) : 0;
        const [hx, hy, hz] = [home[0] - x, home[1] - y, home[2] - z];
        const hl = Math.hypot(hx, hy, hz) + 1e-6;
        const call = (Math.min(1, Math.max(0, (hl - 22) / 60)) * 0.16 * (1 - w) + 0.2 * sleep) / hl;
        const noise = 0.17 * (1 - 0.6 * w);
        let fx = align * ((ax / al) * SPEED - v[j]) + 0.55 * sx + 0.012 * mx + hx * call + (rnd() - 0.5) * noise;
        let fy = align * ((ay / al) * SPEED - v[j + 1]) + 0.55 * sy + 0.012 * my + hy * call + (rnd() - 0.5) * noise;
        let fz = align * ((az / al) * SPEED - v[j + 2]) + 0.55 * sz + 0.012 * mz + hz * call + (rnd() - 0.5) * noise;
        if (w > 0) { fx += w * (0.03 * (goal[j] + 2 * Math.sin(t * 0.12 + z * 0.06) - x) - 0.2 * v[j]); fy += w * (0.03 * (goal[j + 1] - y) - 0.2 * v[j + 1]); fz += w * (0.03 * (goal[j + 2] + 2 * Math.cos(t * 0.12 + x * 0.06) - z) - 0.2 * v[j + 2]); }
        if (hunter) { const [dx, dy, dz] = [x - hunter.x, y - hunter.y, z - hunter.z]; const l = Math.hypot(dx, dy, dz) + 1e-6; const fear = 0.55 * Math.max(0, 1 - l / 28); fx += (dx / l) * fear; fy += (dy / l) * fear; fz += (dz / l) * fear; }
        // the top of the picture, the sides and the water
        if (z > 34) fz -= (z - 34) * 0.012;
        if (Math.abs(x) > 74) fx -= Math.sign(x) * (Math.abs(x) - 74) * 0.02;
        if (z < -44 && !sleep) fz += 0.05;
        const fl = Math.hypot(fx, fy, fz);
        const cut = fl > 0.35 ? 0.35 / fl : 1;
        force[j] = fx * cut; force[j + 1] = fy * cut; force[j + 2] = fz * cut;
      }
      const slow = SPEED * 0.75 * (1 - w) + 0.12 * w;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        if (t < left[i] || landed[i] <= f) continue;
        v[j] += force[j] / 2; v[j + 1] += force[j + 1] / 2; v[j + 2] += force[j + 2] / 2;
        const l = Math.hypot(v[j], v[j + 1], v[j + 2]);
        const k = Math.min(SPEED * (1.35 + 0.5 * sleep), Math.max(slow, l)) / (l + 1e-9);
        for (let c = 0; c < 3; c++) { v[j + c] *= k; p[j + c] += v[j + c] / 2; }
        if (sleep > 0 && p[j + 2] < REEDS + 3) { landed[i] = f + 1; p[j + 2] = REEDS; }
      }
    }
  }
  return (flock = { at, left, landed });
};
const mixTo = (a: number, b: number, k: number) => a + (b - a) * jerk(k);

/** Reeds bend when birds leave or land; each stalk is a spring that is pushed by those close to it. */
export const STALKS = 46;
let stalks: Float32Array[] | null = null;
export const reedsAt = (t: number): Float32Array => {
  if (!stalks) {
    const { left, landed } = flockOf();
    const out: Float32Array[] = [];
    const a = new Float32Array(STALKS);
    const w = new Float32Array(STALKS);
    for (let f = 0; f <= LOOP; f++) {
      out.push(a.map((v) => 2.1 * Math.tanh(v / 2.1)));
      for (let i = 0; i < BIRDS; i++) { const kick = left[i] === f ? 0.34 : landed[i] === f ? 0.5 : 0; if (kick) { const q = Math.min(STALKS - 1, Math.max(0, Math.round(((flockOf().at[Math.min(LOOP, f)][i * 3] + 94) / 188) * (STALKS - 1)))); w[q] += (i % 2 ? 1 : -1) * kick; } }
      for (let s = 0; s < 4; s++) for (let i = 0; i < STALKS; i++) { w[i] += (-0.06 * a[i] - 0.09 * w[i]) / 4; a[i] += w[i] / 4; }
    }
    stalks = out;
  }
  const f = Math.min(LOOP - 0.001, Math.max(0, t));
  const i = Math.floor(f);
  return stalks[i].map((v, k) => v + (stalks![i + 1][k] - v) * (f - i));
};
