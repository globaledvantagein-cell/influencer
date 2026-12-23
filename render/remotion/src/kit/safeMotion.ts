/**
 * A dialling machine opens a safe. Only the cam sits fast on the spindle of the dial; it pushes wheel 3 with a pin, wheel 3
 * pushes wheel 2, wheel 2 pushes wheel 1, and after every change of direction a pin runs almost a whole turn before it
 * touches the next one. So the first number sets the wheel at the back, the last one the wheel in front. When the three
 * gates lie in one line and the slot of the cam comes under the nose, the fence falls, the cam hooks the lever and pulls
 * the lock bolt back; then the weight of the handle can turn it, eight bolts slide, and the heavy door, hung 1.2 degrees
 * out of true, opens by its own weight. Everything is seen from the front, as if the door were glass; clockwise = +.
 * Angles in degrees, y points down. Lock parts in lock units (radius of a wheel = 34), the safe in units of about 6 mm.
 */
const RAD = Math.PI / 180;
const unit = (k: number) => Math.min(1, Math.max(0, k));
const jerk = (k: number) => { const c = unit(k); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => jerk((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/* ---------------------------------------------------------------- dial and wheels */
export const PLAY = 346; // free way of a pin
/** First frame, last frame, degrees. The last move is made against the lever. */
export const MOVES = [[20, 64, -420], [72, 146, 980], [154, 204, -560], [212, 238, 216], [244, 266, 80]];
const START = 30; // the number under the mark at the beginning
export const STOPS = [47, 74, 30];
const soft = (k: number) => { const c = unit(k); return c * c * (3 - 2 * c); };
/** Turn of the dial since the start. */
export const dialAt = (t: number) => MOVES.reduce((v, [a, b, way]) => v + way * soft((t - a) / (b - a)), 0);
export const readingAt = (t: number) => (((START - dialAt(t) / 3.6) % 100) + 100) % 100;
export const dialSpeed = (t: number) => Math.abs(dialAt(t + 0.5) - dialAt(t - 0.5));

const FINE = 20;
/** Wheels 3, 2, 1 pushed by their pins, solved in small steps once. */
const wheels = (() => {
  const w = [0, 0, 0]; const list: number[][] = [];
  for (let i = 0; i <= 270 * FINE; i++) {
    let driver = dialAt(i / FINE);
    for (let k = 0; k < 3; k++) { const rel = driver - w[k]; if (rel < 0) w[k] = driver; else if (rel > PLAY) w[k] = driver - PLAY; driver = w[k]; }
    list.push([...w]);
  }
  return list;
})();
export const GATES = [0, 132, 60]; // where the gates of wheel 3, 2, 1 are at the start
export const SLOT = 144; // the slot of the cam
const turnOf = (k: number, t: number) => { const f = Math.min(wheels.length - 1.001, Math.max(0, t * FINE)); const i = Math.floor(f); return mix(wheels[i][k], wheels[i + 1][k], f - i); };

/* ---------------------------------------------------------------- lever and lock bolt */
export const WHEEL = 34;
export const CAM = 21.4;
export const PIVOT = -66;
export const FENCE_AT = -16; // the fence lies left of the top, the nose further left on the cam
export const NOSE_AT = -29;
export const FALL = 238;
const polar = (r: number, a: number): [number, number] => [r * Math.sin(a * RAD), -r * Math.cos(a * RAD)];
export const FENCE = polar(WHEEL + 2.4, FENCE_AT); // 0.7 of air under it while the nose rides on the cam
export const NOSE = polar(CAM, NOSE_AT);
const FENCE_ARM = Math.hypot(FENCE[0] - PIVOT, FENCE[1]);
/** The moments when the slot runs past the nose while the wheels still block: the fence only knocks on their rims. */
export const KNOCKS = (() => { const list: number[] = []; for (let f = 20 * FINE; f < 236 * FINE; f++) { const [a, b] = [wrap(dialAt(f / FINE) + SLOT), wrap(dialAt((f + 1) / FINE) + SLOT)]; if (a * b <= 0 && Math.abs(a) < 30) list.push(f / FINE); } return list; })();
/** How deep the fence has sunk, in lock units. */
export const sinkAt = (t: number) => {
  const q = t - FALL;
  if (q > 0) return q < 4 ? 7 * (q / 4) ** 2 : q < 9 ? 7 - Math.sin(((q - 4) / 5) * Math.PI) : 7 - (q < 12 ? 0.25 * Math.sin(((q - 9) / 3) * Math.PI) : 0);
  return KNOCKS.reduce((v, at) => { const k = (t - at + 1.5) / 5; return k > 0 && k < 1 ? Math.max(v, 0.7 * Math.sin(Math.PI * k)) : v; }, 0);
};
const tilt = (sink: number) => sink / FENCE_ARM; // radians, clockwise
const turned = ([x, y]: number[], a: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const LOW = turned([NOSE[0] - PIVOT, NOSE[1]], tilt(7)); // the nose in the slot, seen from the pivot
const NOSE_R = Math.hypot(PIVOT + LOW[0], LOW[1]);
const NOSE_A = Math.atan2(PIVOT + LOW[0], -LOW[1]);
const ARM = Math.hypot(LOW[0], LOW[1]);
const pull = (turn: number) => { const a = NOSE_A + turn * RAD; const [x, y] = [NOSE_R * Math.sin(a), -NOSE_R * Math.cos(a)]; const px = x - Math.sqrt(ARM * ARM - y * y); return { shift: px - PIVOT, lean: tilt(7) + Math.atan2(y, x - px) - Math.atan2(LOW[1], LOW[0]) }; };
export const PULLED = 11;
/** The hook of the cam has some air before it touches the nose: chosen so that 80 degrees pull the bolt back by 11. */
export const AIR = (() => { let [lo, hi] = [0, 80]; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (pull(80 - m).shift > PULLED) lo = m; else hi = m; } return lo; })();
/** Lever: way of its pivot to the right (it sits on the lock bolt) and its lean in degrees. */
export const leverAt = (t: number) => {
  const extra = dialAt(t) - 216;
  if (t > 243 && extra > AIR) { const p = pull(extra - AIR); return { shift: p.shift, lean: p.lean / RAD }; }
  return { shift: 0, lean: tilt(sinkAt(t)) / RAD };
};
const fenceAngle = (t: number) => { const l = leverAt(t); const [x, y] = turned([FENCE[0] - PIVOT, FENCE[1]], l.lean * RAD); return Math.atan2(PIVOT + l.shift + x, -y) / RAD; };
const DROPPED = fenceAngle(243);
/** Angle of each gate from the line of the fence, wheel 3, 2, 1; at the end the fence takes the wheels along. */
export const gateAt = (k: number, t: number) => wrap(turnOf(k, t) + GATES[k]) + (t > 243 ? fenceAngle(t) - DROPPED : 0);
export const slotAt = (t: number) => wrap(dialAt(t) + SLOT);
/** Pins: angle of the pin on the driver and of the stop on the driven wheel, for the pairs cam-3, 3-2, 2-1. */
const SEAT = [200, 80, 310];
export const pinsAt = (t: number) => [0, 1, 2].map((k) => ({ pin: SEAT[k] + (360 - PLAY) / 2 + (k ? turnOf(k - 1, t) : dialAt(t)), stop: SEAT[k] + turnOf(k, t) }));
/** Moments when a pin arrives at its stop. */
export const PICKUPS = [102, 120, 184].map((at, i) => { const k = [0, 1, 0][i]; const from = [72, 72, 154][i]; for (let f = from * FINE; f < 212 * FINE; f++) if (Math.abs(wheels[f][k] - wheels[from * FINE][k]) > 0.2) return { frame: f / FINE, wheel: k }; return { frame: at, wheel: k }; });

/* ---------------------------------------------------------------- handle, bolts, door */
export const HANDLE = 268;
const DROPS = [0, 1, 5, 12, 25, 45, 70, 90];
/** The handle with its heavy ball falls from level to hanging, comes back a little twice. */
export const handleAt = (t: number) => {
  const q = t - HANDLE;
  if (q <= 0) return 0;
  if (q < 14) { const i = Math.floor(q / 2); const k = q / 2 - i; const [a, b] = [DROPS[Math.max(0, i - 1)], DROPS[i]]; const [c, e] = [DROPS[i + 1], DROPS[Math.min(7, i + 2)]]; const [m0, m1] = [(c - a) / 2, i === 6 ? 22 : (e - b) / 2]; return b * (2 * k ** 3 - 3 * k * k + 1) + m0 * (k ** 3 - 2 * k * k + k) + c * (3 * k * k - 2 * k ** 3) + m1 * (k ** 3 - k * k); }
  return 90 - (q < 23 ? 8 * Math.sin(((q - 14) / 9) * Math.PI) : q < 29 ? 3 * Math.sin(((q - 23) / 6) * Math.PI) : 0);
};
export const THROW = 12;
export const boltsAt = (t: number) => THROW * Math.sin(handleAt(t) * RAD);
export const FREE = 284; // the bolts are out, the door may go
/** Opening angle: a heavy door, 1.2 degrees out of true, some friction in the hinges, a rubber stop at 112. */
const door = (() => {
  const pullOf = (1.5 * 9.81 * Math.sin(1.2 * RAD)) / 0.62; let [a, v] = [0, 0]; const list = [0];
  for (let i = 1; i <= 700 * 100; i++) {
    const m = pullOf * Math.cos(a * 0.6) - 0.12 - 0.18 * v; if (v > 0 || m > 0) v += m / 3000; else v = 0;
    a += v / 3000; if (a > 112 * RAD) { a = 112 * RAD; v *= -0.25; }
    if (i % 100 === 0) list.push(a / RAD);
  }
  return list;
})();
export const doorAt = (t: number) => { const f = Math.min(door.length - 1.001, Math.max(0, t - FREE)); const i = Math.floor(f); return mix(door[i], door[i + 1], f - i); };
export const lightAt = (t: number) => part(t, FREE + 2, FREE + 112);

/* ---------------------------------------------------------------- the view */
export const SPINDLE = { x: 122, y: 84 };
export const LOCK = 0.3; // one lock unit in units of the safe
/** We walk a little to the right while the door swings, so that its inner side can be seen. */
export const yawAt = (t: number) => 19 * part(t, 300, 392);
/** The door turns to glass: 0 = steel, 1 = round the dial, 2 = the whole door. */
export const glassAt = (t: number) => part(t, 32, 62) + part(t, 256, 280) - 2 * part(t, 293, 313);
const VIEWS = [[0, 100, 104, 0.86], [18, 100, 104, 0.87], [66, 113, 78.6, 4.1], [250, 113, 78.6, 4.14], [281, 98, 100, 1.12], [296, 98, 100, 1.1], [388, 67, 103, 0.78], [436, 68, 103, 0.8]];
export const viewAt = (t: number) => {
  const i = Math.max(0, VIEWS.reduce((v, k, n) => (k[0] <= t ? n : v), 0)); const a = VIEWS[i]; const b = VIEWS[Math.min(VIEWS.length - 1, i + 1)];
  if (a === b) return { x: a[1], y: a[2], zoom: a[3] };
  const k = part(t, a[0], b[0]); const zoom = Math.exp(mix(Math.log(a[3]), Math.log(b[3]), k));
  const w = Math.abs(a[3] / b[3] - 1) < 0.15 ? k : (1 / a[3] - 1 / zoom) / (1 / a[3] - 1 / b[3]);
  return { x: mix(a[1], b[1], w), y: mix(a[2], b[2], w), zoom };
};
/** Haze of a fast camera, 0 to 0.68: like the blur of a film it takes the edge off lines that rush past, so nothing flickers. The way in is calm enough without. */
export const hazeAt = (t: number) => { if (t < 150) return 0; const rush = Math.abs(Math.log(viewAt(t + 0.5).zoom / viewAt(t - 0.5).zoom)); return 0.68 * unit((rush - 0.015) / 0.045); };
