/**
 * A landing and an unloading, calculated. Landing in real time at 70 m/s: in the flare the sinking dies away towards
 * 0.5 m/s, h' = -(h / tau + 0.5), then the legs give, the spoilers kill the lift, reversers and brakes slow it down.
 * From ROLL on the roll-out is shortened to three seconds, on the stand the belt runs 5 times faster than life.
 * Lengths in metres; things on the stand are placed in units (8 per metre).
 */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number, a: number, b: number) => { const p = clamp01((t - a) / (b - a)); return p * p * p * (10 - 15 * p + 6 * p * p); };

/* ------------------------------------------------------------------ landing */
export const TOUCH = 110;
export const ROLL = 182; // up to here real time
export const STOP = 274; // it stands
const SINK = 70 * Math.sin((3 * Math.PI) / 180); // on the 3 degree slope, m/s
const TAU = 10 / (SINK - 0.5); // flare from 10 m, s
/** Height of the hanging main wheels over the runway in metres, `f` frames before (negative: after) the touch. */
export const heightBefore = (f: number) => (f <= 0 ? 0 : 0.5 * TAU * (Math.exp(f / 30 / TAU) - 1));
export const heightAt = (t: number) => heightBefore(TOUCH - t);
/** Way along the runway in metres, 0 = touch, and its speed: 1.2 m/s2 for two seconds, then 2.4 with reversers and brakes. */
const rollOut = (t: number) => { const s = (t - TOUCH) / 30; if (s < 0) return 70 * s; if (s < 2) return 70 * s - 0.6 * s * s; const q = s - 2; return 137.6 + 67.6 * q - 1.2 * q * q; };
export const speedAt = (t: number) => { const s = (t - TOUCH) / 30; return s < 0 ? 70 : s < 2 ? 70 - 1.2 * s : 67.6 - 2.4 * (s - 2); };
/** The way that is shown: real until ROLL, then an even braking to the stand. */
export const wayAt = (t: number) => { if (t <= ROLL) return rollOut(t); const q = Math.min(t, STOP) - ROLL; return rollOut(ROLL) + (speedAt(ROLL) / 30) * (q - (q * q) / (2 * (STOP - ROLL))); };
export const STAND = wayAt(STOP);
export const rollAt = rollOut;
export const NOSE_DOWN = TOUCH + 60;
/** Nose up in degrees: 3 on the slope, 5.5 at the touch, lowered in 60 frames, then 0.8 below level while it brakes. */
export const pitchAt = (t: number) => {
  if (t < TOUCH) return 3 + 2.5 * smooth(t, TOUCH - 100, TOUCH - 8);
  if (t < NOSE_DOWN) { const p = (t - TOUCH) / 60; return 5.5 * (1 - p * p * (2.2 - 1.2 * p)); }
  const q = t - NOSE_DOWN;
  return -0.8 * (1 - Math.exp(-q / 9) * Math.cos((q * 2 * Math.PI) / 26));
};
/** How far the main legs hang out, m: 0.5 in the air, pressed in within 5 frames, 0.2 back, then at rest. */
export const legAt = (t: number) => { const q = t - TOUCH; return q < 0 ? 0.5 : q < 5 ? 0.5 * (1 - Math.sin((q / 5) * (Math.PI / 2))) : 0.2 * Math.sin(Math.min(Math.PI, ((q - 5) / 16) * Math.PI)) * Math.exp(-(q - 5) / 40); };
export const spoilerAt = (t: number) => 60 * smooth(t, TOUCH + 6, TOUCH + 14);
export const sleeveAt = (t: number) => smooth(t, TOUCH + 12, TOUCH + 24);
/** Lift on the wings: 1 flying, 0 standing; it goes when the spoilers come up, and the wing tips sink. */
export const liftAt = (t: number) => { const q = t - TOUCH - 7; return q < 0 ? 1 : Math.exp(-q / 7) * (0.72 + 0.28 * Math.cos(q * 0.42)); };

/* ------------------------------------------------------------------ stand */
/** The nose stays down while it brakes and nods back when it stands (spring, period 24 frames). */
export const nodAt = (t: number) => (t < STOP ? pitchAt(t) : -0.8 * Math.exp(-(t - STOP) / 13) * Math.cos(((t - STOP) * 2 * Math.PI) / 24));

const FAN_OFF = STOP + 6;
const [IDLE, RUN_DOWN, RUB] = [250, 72, 3]; // degrees per frame, e-time in frames, bearing friction
const FAN_STILL = RUN_DOWN * Math.log((IDLE + RUB) / RUB);
export const fanAt = (t: number) => {
  const q = Math.min(FAN_STILL, Math.max(0, t - FAN_OFF));
  return { speed: t < FAN_OFF ? IDLE : Math.max(0, (IDLE + RUB) * Math.exp(-q / RUN_DOWN) - RUB), turn: (t < FAN_OFF ? IDLE * (t - FAN_OFF) : (IDLE + RUB) * RUN_DOWN * (1 - Math.exp(-q / RUN_DOWN)) - RUB * q) % 360 };
};

/** Loader: waits with a flat belt, drives up, lifts it to the door. Door: hinged at the top, 100 degrees. */
export const loaderAt = (t: number) => 50 * (1 - smooth(t, STOP + 4, STOP + 30));
export const beltLift = (t: number) => smooth(t, STOP + 28, STOP + 48);
export const doorAt = (t: number) => 100 * smooth(t, STOP + 16, STOP + 44);
export const chockAt = (t: number) => smooth(t, STOP + 4, STOP + 20);

/** Tractor with a cart: waits behind the wing, passes in front; the cart runs up on it 4 frames after it stands. */
export const TRAIN_STOP = STOP + 70;
export const trainAt = (t: number) => -288 * (1 - smooth(t, STOP + 2, TRAIN_STOP));
export const cartSlack = (t: number) => { const q = t - TRAIN_STOP + 4; return q < 0 ? -1.6 : -1.6 * Math.exp(-q / 2.4) * Math.cos(q * 0.9); };

/* the belt: head at the door sill, foot over the cart; seen at an angle, so shorter than its true 8 m */
export const SLOPE = (24 * Math.PI) / 180;
export const HEAD = { x: 97, y: -23 };
export const BELT_LENGTH = 42;
export const FOOT = { x: HEAD.x + BELT_LENGTH * Math.cos(SLOPE), y: HEAD.y + BELT_LENGTH * Math.sin(SLOPE) };
export const DECK_Y = -4.8; // floor of the cart
export const CART_X = FOOT.x + 1.4;
export const CART_LENGTH = 29;
export const BELT_SPEED = (0.4 * 8 * 5) / 30;
export const BELT_ON = STOP + 50;
/** Way of the belt since it was switched on; it runs out softly after the last bag. */
const BELT_OFF = BELT_ON + 178;
export const beltWay = (t: number) => { const q = t - BELT_ON; return q <= 0 ? 0 : BELT_SPEED * (Math.min(t, BELT_OFF) - BELT_ON - 4 * (1 - Math.exp(-q / 4)) + (t > BELT_OFF ? 8 * (1 - Math.exp(-(t - BELT_OFF) / 8)) : 0)); };

export type BagKind = "guitar" | "blue" | "red" | "pram" | "pet";
/** In the order they come: length, height, where they end in the cart (from its open end), row (0 = back). */
export const BAGS: { kind: BagKind; w: number; h: number; slot: number; row: 0 | 1 }[] = [
  { kind: "guitar", w: 10.4, h: 4.2, slot: 22, row: 0 },
  { kind: "red", w: 7.4, h: 5.4, slot: 24.2, row: 1 },
  { kind: "blue", w: 6.6, h: 7, slot: 12.4, row: 0 },
  { kind: "pram", w: 7.4, h: 7, slot: 15.6, row: 1 },
  { kind: "pet", w: 7.2, h: 5.6, slot: 6.2, row: 1 },
];
const GAP = 10.2; // units between bags on the belt
const FIRST = 4; // the first one waits this far behind the sill
const ROLLERS = 26; // frames to run to a slot on the driven rollers of the cart
/** Point on the way slope -> cart floor, `s` = way from the sill. */
const wayPoint = (s: number) => (s < BELT_LENGTH ? { x: HEAD.x + s * Math.cos(SLOPE), y: HEAD.y + s * Math.sin(SLOPE) } : { x: FOOT.x + s - BELT_LENGTH, y: DECK_Y - (DECK_Y - FOOT.y) * Math.max(0, 1 - (s - BELT_LENGTH) / 1.2) });
/** When bag `i` has its middle over the foot of the belt. */
export const footTime = (i: number) => { const need = BELT_LENGTH + FIRST + i * GAP; let [a, b] = [BELT_ON, BELT_ON + 400]; for (let n = 0; n < 40; n++) { const m = (a + b) / 2; if (BELT_SPEED * (m - BELT_ON - 4 * (1 - Math.exp(-(m - BELT_ON) / 4))) < need) a = m; else b = m; } return a; };
const footTimes = BAGS.map((_, i) => footTime(i));
/** Middle of the underside of bag `i`, its tilt in degrees and whether it lies in the cart. */
export const bagAt = (i: number, t: number) => {
  const { w, slot } = BAGS[i];
  const q = t - footTimes[i];
  if (q <= 0) {
    const s = beltWay(t) - FIRST - i * GAP;
    // it stays level until its middle is over the edge, then it rocks forward around the edge
    if (s < BELT_LENGTH / 2) { const a = SLOPE * smooth(s, -0.2, 2.6); return { x: HEAD.x + s * Math.cos(a), y: HEAD.y + s * Math.sin(a), tilt: (a * 180) / Math.PI, inCart: false, s }; }
    return { ...rest(s, w), s };
  }
  // on the rollers: starts with the speed of the belt, ends softly at its slot (Hermite curve)
  const way = CART_X + slot - FOOT.x;
  const p = Math.min(1, q / ROLLERS);
  const d = BELT_SPEED * ROLLERS * (p - 2 * p * p + p * p * p) + way * (3 * p * p - 2 * p * p * p);
  return { ...rest(BELT_LENGTH + d, w), s: BELT_LENGTH + d };
};
/** Both ends of a bag lie on the way: that makes it lean over the hollow at the foot of the belt. */
const rest = (s: number, w: number) => { const a = wayPoint(s - w * 0.42); const b = wayPoint(s + w * 0.42); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, tilt: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, inCart: s > BELT_LENGTH + w * 0.3 }; };
/** The cart gives 0.3 units under every bag, with a short bounce. */
export const cartSink = (t: number) => footTimes.reduce((v, f) => { const q = t - f - 5; return q < 0 ? v : v + 0.3 * (1 - Math.exp(-q / 5) * Math.cos(q * 0.75)); }, 0);
export const LAST_BAG = footTimes[4] + ROLLERS;
