import { minJerk } from "./objectStyle";
import { simulate, spring, stateAt } from "./physics";

/**
 * A wash in nine seconds. The order is the real one, the times are squeezed: door shut, water, tumbling at 50 rpm, stop,
 * the other way round, spin, coasting down, door open.
 * The laundry is not placed, it falls: every piece is a wet lump in a turning drum. Wall and lifters carry it up; it lets
 * go when gravity beats the spin (at 50 rpm about 58° before the top), flies as a thrown body and lands without a bounce.
 * Near 60 rpm it stops letting go and becomes a ring on the wall; when the drum slows down again the ring collapses.
 * The tub hangs on springs in the case. Turning lopsided it shakes hardest near 180 rpm and calms down above that.
 * Lengths in drum radii (24.5 cm), time in frames; gravity is then 0.0445 per frame².
 */
export const LOOP = 284;
export const PIECES = 7;
const G = 0.0445;
const SIZE = 0.27; // radius of a lump
const TOUCH = 1 - SIZE;

const along = (keys: [number, number][], t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * minJerk((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
  return keys[keys.length - 1][1];
};
/** Drum speed in degrees per frame (10 = 50 rpm). Above 200 rpm single turns cannot be seen at 30 pictures a second. */
const SPEED: [number, number][] = [[24, 0], [34, 10], [112, 10], [120, 0], [126, 0], [135, -10], [154, -10], [161, 0], [166, 0], [176, 11], [208, 44], [218, 44], [242, 0]];
export const drumSpeed = (t: number) => along(SPEED, t % LOOP);
/** What the display says while spinning, in turns per minute. */
export const spinRpm = (t: number) => { const c = t % LOOP; return c < 176 || c > 240 ? 0 : c < 218 ? 50 + 1350 * ((c - 176) / 36 > 1 ? 1 : (c - 176) / 36) ** 2.2 : 1400 * Math.max(0, 1 - (c - 218) / 20); };
export const DOOR_SHUT = 14;
export const DOOR_OPEN = 260;

/* drum angle, summed once; the end is brought to a third of a turn so the three-armed drum closes the loop */
const turns = simulate(LOOP, [0], (s, time, dt) => { s[0] += along(SPEED, time) * dt; });
const rest = turns[LOOP][0] % 120;
export const drumAngle = (t: number) => { const c = t % LOOP; return stateAt(turns, 0, c) - rest * minJerk(Math.min(1, Math.max(0, (c - 180) / 34))); };

/* state per piece: x, y (down), vx, vy, angle, its speed, flatness, speed of flatness */
const N = 8;
const step = (s: number[], time: number, dt: number) => {
  const w = (along(SPEED, time) * Math.PI) / 180;
  for (let i = 0; i < PIECES; i++) {
    const k = i * N;
    s[k + 3] += G * dt;
    // lumps push each other apart, softly and without bouncing
    for (let j = 0; j < PIECES; j++) {
      if (j === i) continue;
      const m = j * N;
      const [dx, dy] = [s[k] - s[m], s[k + 1] - s[m + 1]];
      const gap = Math.hypot(dx, dy) || 0.001;
      if (gap < 0.44) {
        const push = 0.62 * (0.44 - gap);
        s[k + 2] += ((dx / gap) * push - (s[k + 2] - s[m + 2]) * 0.14) * dt;
        s[k + 3] += ((dy / gap) * push - (s[k + 3] - s[m + 3]) * 0.14) * dt;
      }
    }
    s[k] += s[k + 2] * dt;
    s[k + 1] += s[k + 3] * dt;
    const r = Math.hypot(s[k], s[k + 1]) || 0.001;
    let hit = 0;
    if (r > TOUCH) {
      const [nx, ny] = [s[k] / r, s[k + 1] / r];
      s[k] = nx * TOUCH;
      s[k + 1] = ny * TOUCH;
      const out = s[k + 2] * nx + s[k + 3] * ny;
      if (out > 0) { hit = out; s[k + 2] -= out * nx; s[k + 3] -= out * ny; }
      // wall and lifters take it along; every piece slips a little differently
      const grip = Math.min(1, (0.2 + 0.05 * ((i * 3) % 5) + Math.abs(w) * 1.6) * dt);
      const [tx, ty] = [-ny, nx];
      const slide = s[k + 2] * tx + s[k + 3] * ty - w * TOUCH;
      s[k + 2] -= slide * tx * grip;
      s[k + 3] -= slide * ty * grip;
      s[k + 5] += (w - s[k + 5]) * grip;
    }
    s[k + 5] *= 1 - 0.01 * dt;
    s[k + 4] += s[k + 5] * dt;
    s[k + 7] += spring(s[k + 6], s[k + 7], 0.55, 0.8) * dt + hit * 1.5;
    s[k + 6] = Math.min(0.4, s[k + 6] + s[k + 7] * dt);
  }
};
const heap = Array.from({ length: PIECES }, (_, i) => [((i % 4) - 1.5) * 0.3, 0.6 - Math.floor(i / 4) * 0.35, 0, 0, i * 1.1, 0, 0, 0]).flat();
// run it once to get a heap as a real wash leaves it, then again from there: the end meets the beginning
const settled = simulate(LOOP, heap, step)[LOOP];
const calm = settled.map((v, i) => ([2, 3, 5, 6, 7].includes(i % N) ? 0 : v));
const wash = simulate(LOOP, calm, step);
export const piece = (i: number, t: number) => {
  const c = t % LOOP;
  const at = (n: number) => stateAt(wash, i * N + n, c);
  // while the ring collapses into a heap, every piece is steered to the place it starts from, so the loop closes
  const home = minJerk(Math.min(1, Math.max(0, (c - 236) / 16)));
  const to = (n: number) => at(n) + (calm[i * N + n] - at(n)) * home;
  const angle = at(4);
  const start = calm[i * N + 4];
  const near = start + Math.round((angle - start) / (Math.PI * 2)) * Math.PI * 2;
  return { x: to(0), y: to(1), angle: angle + (near - angle) * home, flat: at(6), speed: Math.hypot(at(2), at(3)) };
};

/** Shake of the tub in millimetres: 3 mm eccentric load on springs, resonance at 180 rpm, damping 0.1. */
export const tubShake = (t: number) => {
  const rpm = Math.max(Math.abs(drumSpeed(t)) * 5, spinRpm(t));
  const q = (rpm / 180) ** 2;
  return (3 * q) / Math.sqrt((1 - q) ** 2 + (0.2 * (rpm / 180)) ** 2);
};
/** Door angle: a push, friction in the hinge, the latch at the end; later the lock springs it open. */
const door = simulate(LOOP, [108, 0], (s, time, dt) => {
  const push = time > 1 && time < 7 ? -1.9 : time >= 7 && time < 20 && s[0] < 14 ? -0.5 : 0;
  const lock = time > DOOR_OPEN && time < DOOR_OPEN + 5 ? 2.5 : 0;
  s[1] += (push + lock - 0.07 * s[1] - 0.05 * Math.tanh(s[1] * 4)) * dt;
  s[0] += s[1] * dt;
  if (s[0] < 0) { s[0] = 0; s[1] = s[1] < -1 ? -s[1] * 0.12 : 0; }
  if (time > 20 && time < DOOR_OPEN) { s[0] = 0; s[1] = 0; }
  if (s[0] > 108) { s[0] = 108; s[1] *= -0.2; }
});
export const doorAngle = (t: number) => (t < 0 ? 108 : stateAt(door, 0, t % LOOP));
