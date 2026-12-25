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
export const FALL = 236;
const SINKS = 13; // frames in which the fence sinks into the gates
const SUNK = FALL + SINKS;
const polar = (r: number, a: number): [number, number] => [r * Math.sin(a * RAD), -r * Math.cos(a * RAD)];
export const FENCE = polar(WHEEL + 2.4, FENCE_AT); // 0.7 of air under it while the nose rides on the cam
export const NOSE = polar(CAM, NOSE_AT);
const FENCE_ARM = Math.hypot(FENCE[0] - PIVOT, FENCE[1]);
/** The moments when the slot runs past the nose while the wheels still block: the fence only knocks on their rims. */
export const KNOCKS = (() => { const list: number[] = []; for (let f = 20 * FINE; f < 236 * FINE; f++) { const [a, b] = [wrap(dialAt(f / FINE) + SLOT), wrap(dialAt((f + 1) / FINE) + SLOT)]; if (a * b <= 0 && Math.abs(a) < 30) list.push(f / FINE); } return list; })();
/** How deep the fence has sunk, in lock units. */
export const sinkAt = (t: number) => {
  const q = t - FALL;
  if (q > 0) return 7 * jerk(q / SINKS);
  return KNOCKS.reduce((v, at) => { const k = (t - at + 5) / 10; return k > 0 && k < 1 ? Math.max(v, 0.6 * Math.sin(Math.PI * k) ** 2) : v; }, 0);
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
  if (t > SUNK && extra > AIR) { const p = pull(extra - AIR); return { shift: p.shift, lean: p.lean / RAD }; }
  return { shift: 0, lean: tilt(sinkAt(t)) / RAD };
};
const fenceAngle = (t: number) => { const l = leverAt(t); const [x, y] = turned([FENCE[0] - PIVOT, FENCE[1]], l.lean * RAD); return Math.atan2(PIVOT + l.shift + x, -y) / RAD; };
const DROPPED = fenceAngle(SUNK);
/** Angle of each gate from the line of the fence, wheel 3, 2, 1; at the end the fence takes the wheels along. */
export const gateAt = (k: number, t: number) => wrap(turnOf(k, t) + GATES[k]) + (t > SUNK ? fenceAngle(t) - DROPPED : 0);
export const slotAt = (t: number) => wrap(dialAt(t) + SLOT);
/** Pins: angle of the pin on the driver and of the stop on the driven wheel, for the pairs cam-3, 3-2, 2-1. */
const SEAT = [200, 80, 310];
export const pinsAt = (t: number) => [0, 1, 2].map((k) => ({ pin: SEAT[k] + (360 - PLAY) / 2 + (k ? turnOf(k - 1, t) : dialAt(t)), stop: SEAT[k] + turnOf(k, t) }));
/** Moments when a pin arrives at its stop. */
export const PICKUPS = [102, 120, 184].map((at, i) => { const k = [0, 1, 0][i]; const from = [72, 72, 154][i]; for (let f = from * FINE; f < 212 * FINE; f++) if (Math.abs(wheels[f][k] - wheels[from * FINE][k]) > 0.2) return { frame: f / FINE, wheel: k }; return { frame: at, wheel: k }; });

/* ---------------------------------------------------------------- handle, bolts, door */
export const HANDLE = 264;
/** The handle with its heavy ball sinks from level to hanging, as if in oil. */
export const handleAt = (t: number) => {
  return 90 * part(t, HANDLE, HANDLE + 24);
};
export const THROW = 12;
export const boltsAt = (t: number) => THROW * Math.sin(handleAt(t) * RAD);
export const FREE = 287; // the bolts are out, the door may go
/** Opening angle: a heavy door, 1.2 degrees out of true, some friction in the hinges; before 112 a brake holds it softly. */
const door = (() => {
  const pullOf = (1.5 * 9.81 * Math.sin(1.2 * RAD)) / 0.62; let [a, v] = [0, 0]; const list = [0];
  for (let i = 1; i <= 700 * 100; i++) {
    const m = pullOf * Math.cos(a * 0.6) - 0.12 - 0.18 * v; if (v > 0 || m > 0) v += m / 3000; else v = 0;
    a += v / 3000;
    if (i % 100 === 0) { const k = a / RAD / 112; list.push(112 * (k < 0.6 ? k : 0.6 + 0.4 * Math.tanh((k - 0.6) / 0.4))); }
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
/** The round window on the door: radius, middle, and how much it enlarges what lies under the spindle. */
export const windowAt = (t: number) => {
  const near = part(t, 32, 64) - part(t, 248, 275); // 1 = the lock fills the window
  const wide = part(t, 250, 280); // then it grows until the whole safe is glass
  const radius = 66 * part(t, 30, 62) + 46 * wide - 112 * part(t, 293, 313);
  return { radius, x: 78 - 22 * Math.max(near, wide), y: SPINDLE.y + 9 * Math.max(near, wide), zoom: Math.exp(Math.log(2.73) * near), drop: 9 * near };
};
const VIEWS = [[0, 100, 105, 0.88], [18, 100, 105, 0.88], [64, 100, 106, 0.97], [250, 100, 106, 0.97], [284, 100, 106, 0.94], [300, 100, 106, 0.94], [392, 74, 105, 0.75]];
/** The safe is always seen whole; it only steps back a little to make room for the swinging door. */
export const viewAt = (t: number) => {
  const i = Math.max(0, VIEWS.reduce((v, k, n) => (k[0] <= t ? n : v), 0)); const a = VIEWS[i]; const b = VIEWS[Math.min(VIEWS.length - 1, i + 1)];
  const k = a === b ? 0 : part(t, a[0], b[0]);
  return { x: mix(a[1], b[1], k), y: mix(a[2], b[2], k), zoom: mix(a[3], b[3], k) };
};
