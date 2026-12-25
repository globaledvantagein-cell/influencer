/**
 * A parcel sorter. Sixteen tilting trays run round an oval rail, one passes every 30 frames. Parcels are pulled apart
 * on three belts of rising speed, read at a gate and handed to a free tray at the tray's own speed. A tray starts to
 * tilt before its chute: the parcel sticks until the slope beats friction, slides, flies on with the speed of the tray,
 * lands in the chute and is carried against its far wall. The slide off the tray is integrated, not drawn by hand.
 * Units: 26 = one metre. x, y on the floor, z up. The whole picture repeats after 360 frames.
 */
export const LOOP = 360;
export const SPEED = 0.6;
export const PITCH = 18;
export const TRAYS = 16;
export const R0 = 54 / Math.PI; // three trays in each half circle
export const HALF = 45; // half length of the straights
export const RAIL = 2 * (2 * HALF) + 2 * Math.PI * R0; // 288
export const HAND = 56; // place on the rail where a parcel arrives
export const CHUTES = [30, 10, -10, -30]; // x of chutes 1 to 4, in the order the trays reach them
export const LEAD = 12.8; // a tray starts to tilt this far before the middle of its chute
export const TRAY_Z = 10;
export const FLOOR = -10;
export const FEED_Y = -R0 - 21;

export const mod = (v: number, n: number) => ((v % n) + n) % n;
const soft = (p: number) => { const k = Math.min(1, Math.max(0, p)); return k * k * (3 - 2 * k); };
const RAD = Math.PI / 180;

/** Place and heading on the rail: far straight to the right, right curve, near straight to the left, left curve. */
export const trackAt = (way: number) => {
  const s = mod(way, RAIL);
  if (s < 90) return { x: -HALF + s, y: -R0, h: 0 };
  if (s < 144) { const a = (s - 90) / R0; return { x: HALF + R0 * Math.sin(a), y: -R0 * Math.cos(a), h: a }; }
  if (s < 234) return { x: HALF - (s - 144), y: R0, h: Math.PI };
  const a = (s - 234) / R0;
  return { x: -HALF - R0 * Math.sin(a), y: R0 * Math.cos(a), h: Math.PI + a };
};
export const trayWay = (i: number, t: number) => mod(17 + SPEED * t + PITCH * i, RAIL);

/** Twelve places per loop; chute 0 = this tray stays empty. Kinds: see the drawing. Slot 4 is the yellow parcel. */
export const SLOTS = [
  { chute: 2, kind: 0, side: 1, yaw: 16, mu: 0.32 }, { chute: 3, kind: 1, side: -1, yaw: -24, mu: 0.27 }, { chute: 0, kind: 0, side: 1, yaw: 0, mu: 0.32 },
  { chute: 4, kind: 4, side: 1, yaw: -14, mu: 0.4 }, { chute: 1, kind: 3, side: -1, yaw: 21, mu: 0.32 }, { chute: 2, kind: 5, side: 1, yaw: -9, mu: 0.32 },
  { chute: 1, kind: 2, side: -1, yaw: 26, mu: 0.27 }, { chute: 0, kind: 0, side: 1, yaw: 0, mu: 0.32 }, { chute: 1, kind: 0, side: 1, yaw: -18, mu: 0.36 },
  { chute: 3, kind: 6, side: -1, yaw: 12, mu: 0.4 }, { chute: 4, kind: 0, side: 1, yaw: -22, mu: 0.32 }, { chute: 0, kind: 0, side: 1, yaw: 0, mu: 0.32 },
];
export const HERO = 4;
export const handTime = (j: number) => 30 * j + 5;

/* ---------------------------------------------------------------- the feed line */
const MERGE = 21 * Math.SQRT2; // length of the 45 degree belt
/** Belt speed along the way; `q` = distance before the hand-over, negative. The gaps between parcels grow with it. */
const speedAt = (q: number) => {
  if (q > -MERGE) return SPEED * Math.SQRT2; // sideways belt: its part along the rail equals the tray speed
  if (q > -MERGE - 21) return SPEED;
  if (q > -MERGE - 56) return 0.45 + (SPEED - 0.45) * soft((q + MERGE + 46) / 8);
  return 0.34 + (0.45 - 0.34) * soft((q + MERGE + 74) / 8);
};
export const BELTS = [{ from: -130, to: -80, speed: 0.34 }, { from: -80, to: -52, speed: 0.45 }, { from: -52, to: -10, speed: SPEED }];
let feed: number[] | null = null;
const feedWay = (before: number) => {
  if (!feed) { feed = [0]; while (feed[feed.length - 1] > -MERGE - 124) feed.push(feed[feed.length - 1] - speedAt(feed[feed.length - 1])); }
  const i = Math.min(feed.length - 2, Math.floor(before));
  return feed[i] + (feed[i + 1] - feed[i]) * Math.min(1, before - i);
};
export const FEED_FRAMES = 330;
const feedPose = (before: number, side: number, yaw: number) => {
  const q = feedWay(before);
  if (q > -MERGE) return { x: 11 + q / Math.SQRT2, y: -R0 + q / Math.SQRT2, psi: yaw * 0.35 };
  const loose = 1 - soft((q + MERGE + 76) / 22); // the middle belt straightens the parcels
  const kick = 5 * soft((q + MERGE + 78) / 14) * (1 - soft((q + MERGE + 62) / 18)); // pulled round at the joint
  return { x: -10 + q + MERGE, y: FEED_Y + side * 2.8 * loose, psi: yaw * (0.35 + 0.65 * loose) + kick * Math.sign(yaw) };
};
export const GATE_X = -32;
/** Frames before the hand-over at which a parcel is under the gate. */
export const SCAN = (() => { let k = 0; while (feedPose(k, 0, 0).x > GATE_X || feedWay(k) > -MERGE) k += 0.25; return k; })();

/* ---------------------------------------------------------------- tilting, sliding, flying, the chute */
const G = (9.81 * 26) / 900; // per frame squared
export const TILT = 38;
export const TILT_BACK = 22; // frames in which a tray turns level again
export const SLOPE = 32;
export const MOUTH = 6.5; // the chute begins this far outside the rail
export const FOOT = 28.5;
export const chuteZ = (eta: number) => 4.6 - (eta - MOUTH) * Math.tan(SLOPE * RAD);
export const trayTilt = (f: number) => (f < 0 ? 0 : f < 30 ? TILT * soft(f / 13.5) : TILT * (1 - soft((f - 30) / TILT_BACK)));

export type Drop = { xi: number; eta: number; z: number; tilt: number; yaw: number; free: boolean }[];
const drops = new Map<number, { rows: Drop; leave: number }>();
/** One parcel from the start of the tilt to the foot of the chute, frame by frame. `xi` = way along the rail. */
export const dropOf = (mu: number) => {
  const known = drops.get(mu);
  if (known) return known;
  const rows: Drop = [];
  const dt = 1 / 8;
  let [sigma, u, xi, eta, z, vxi, veta, vz, w, yaw, tilt] = [0, 0, 0, 0, 0, SPEED, 0, 0, 0, 0, 0];
  let phase = 0;
  let leave = 0;
  for (let step = 0; step < 8 * 90 && eta < FOOT; step++) {
    const f = step * dt;
    if (phase === 0) {
      const a = trayTilt(f) * RAD;
      tilt = a / RAD;
      const pull = G * (Math.sin(a) - mu * Math.cos(a)); // it sticks until the slope beats friction
      if (u > 0 || pull > 0) u = Math.max(0, u + pull * dt);
      sigma += u * dt;
      xi += SPEED * dt;
      eta = sigma * Math.cos(a) + 1.3 * Math.sin(a);
      z = TRAY_Z - sigma * Math.sin(a) + 1.3 * Math.cos(a);
      if (sigma > 8) { phase = 1; leave = f; veta = u * Math.cos(a); vz = -u * Math.sin(a); }
    } else if (phase === 1) {
      vz -= G * dt; eta += veta * dt; z += vz * dt; xi += vxi * dt; // it keeps the speed of the tray
      tilt += (SLOPE - tilt) * 0.06;
      if (z <= chuteZ(eta)) { phase = 2; w = veta * Math.cos(SLOPE * RAD) - vz * Math.sin(SLOPE * RAD) * 0.6; }
    } else {
      w += G * (Math.sin(SLOPE * RAD) - 0.3 * Math.cos(SLOPE * RAD)) * dt;
      eta += w * Math.cos(SLOPE * RAD) * dt;
      z = chuteZ(eta);
      tilt += (SLOPE - tilt) * 0.2;
      vxi = Math.max(0, vxi - 0.27 * G * Math.cos(SLOPE * RAD) * dt);
      xi += vxi * dt;
      if (xi > LEAD + 4) { xi = LEAD + 4; vxi = 0; yaw += (20 - yaw) * 0.05; } // the far wall of the chute turns it
    }
    if (step % 8 === 0) rows.push({ xi, eta, z, tilt, yaw, free: phase > 0 });
  }
  const made = { rows, leave };
  drops.set(mu, made);
  return made;
};

/* ---------------------------------------------------------------- where every parcel is */
export const rideFrames = (chute: number) => (144 + HALF - CHUTES[chute - 1] - LEAD - HAND) / SPEED;
const SETTLE = 18;
const restTime = (j: number) => handTime(j) + rideFrames(SLOTS[j].chute) + dropOf(SLOTS[j].mu).rows.length - 1 + SETTLE;
/** For each chute: its parcels in the order they arrive after the cage was changed, and when the cage is changed. */
const plans = new Map<number, { order: number[]; swap: number }>();
const planOf = (chute: number) => {
  const known = plans.get(chute);
  if (known) return known;
  const mine = SLOTS.map((s, j) => j).filter((j) => SLOTS[j].chute === chute).sort((a, b) => mod(restTime(a), LOOP) - mod(restTime(b), LOOP));
  let last = 0; // the parcel after which the longest pause follows
  let pause = -1;
  mine.forEach((j, i) => { const next = mine[(i + 1) % mine.length]; const gap = mod(restTime(next) - restTime(j) - 1, LOOP) + 1; if (gap > pause) { pause = gap; last = i; } });
  const order = mine.map((_, i) => mine[(last + 1 + i) % mine.length]);
  const made = { order, swap: mod(restTime(mine[last]) + 22, LOOP) };
  plans.set(chute, made);
  return made;
};
export const CAGE_AWAY = 24; // rolls less than a metre while it fades: it must not leave its piece of floor
/** How far the cage of a chute has rolled out: a full one leaves, an empty one comes back. */
export const cageAt = (chute: number, t: number) => { const q = mod(t - planOf(chute).swap, LOOP); return q < 28 ? CAGE_AWAY * (q / 28) ** 2 : q < 36 ? CAGE_AWAY : q < 64 ? CAGE_AWAY * (1 - soft((q - 36) / 28)) : 0; };
/** Rest places in a cage: two on the floor, the third on top. */
const PLACES = [[-2.6, 39, 0], [3.2, 35.6, 0], [-1, 37.4, 1]];

export type Pose = { stage: "feed" | "ride" | "tilt" | "chute" | "cage"; x: number; y: number; z: number; h: number; alpha: number; psi: number; hop: number };
/** One parcel, `tau` frames after its hand-over (negative on the feed line). `under` = height of the parcel below it. */
export const poseOf = (j: number, tau: number, t: number, under: number): Pose | null => {
  const slot = SLOTS[j];
  if (!slot.chute || tau < -FEED_FRAMES) return null;
  if (tau < 0) { const p = feedPose(-tau, slot.side, slot.yaw); return { stage: "feed", x: p.x, y: p.y, z: TRAY_Z, h: 0, alpha: 0, psi: p.psi, hop: 0 }; }
  const psi = slot.yaw * 0.35;
  const ride = rideFrames(slot.chute);
  if (tau < ride) { const p = trackAt(HAND + SPEED * tau); return { stage: "ride", x: p.x, y: p.y, z: TRAY_Z + 1.3, h: p.h, alpha: 0, psi, hop: tau < 18 ? 1.1 * Math.sin((tau / 18) * Math.PI) ** 2 : 0 }; }
  const { rows, leave } = dropOf(slot.mu);
  const f = tau - ride;
  const x0 = CHUTES[slot.chute - 1] + LEAD;
  const at = (i: number) => rows[Math.min(rows.length - 1, i)];
  if (f < rows.length - 1) { const i = Math.floor(f); const k = f - i; const a = at(i); const b = at(i + 1); const m = (key: "xi" | "eta" | "z" | "tilt" | "yaw") => a[key] + (b[key] - a[key]) * k; return { stage: f < leave ? "tilt" : "chute", x: x0 - m("xi"), y: R0 + m("eta"), z: m("z"), h: Math.PI, alpha: m("tilt"), psi: psi + m("yaw"), hop: 0 }; }
  const plan = planOf(slot.chute);
  const stay = mod(plan.swap + 28 - restTime(j) - 1, LOOP) + 1;
  const g = f - (rows.length - 1);
  if (g > SETTLE + stay) return null;
  const end = at(rows.length - 1);
  const place = PLACES[plan.order.indexOf(j)];
  const k = Math.min(1, g / SETTLE);
  const e = 1 - (1 - k) ** 2;

  return { stage: "cage", x: x0 - end.xi + (CHUTES[slot.chute - 1] + place[0] - (x0 - end.xi)) * e, y: R0 + end.eta + (place[1] - end.eta) * e + (g > SETTLE ? cageAt(slot.chute, t) : 0), z: end.z + (FLOOR + place[2] * under - end.z) * e, h: Math.PI, alpha: SLOPE * (1 - e), psi: psi + end.yaw * (1 - e * 0.5), hop: 0 };
};
/** Lamp of a chute: it glows while a parcel tilts towards it and slides down. */
export const lampAt = (chute: number, t: number) => SLOTS.reduce((v, slot, j) => { if (slot.chute !== chute) return v; const f = mod(t - handTime(j) - rideFrames(chute) + 12, LOOP); return Math.max(v, soft(f / 16) * (1 - soft((f - 40) / 26))); }, 0);
/** The rubber flaps move while a parcel passes, 0 to 1. */
export const flapAt = (chute: number, t: number) => SLOTS.reduce((v, slot, j) => { if (slot.chute !== chute) return v; const f = mod(t - handTime(j) - rideFrames(chute), LOOP); return Math.max(v, soft((f - 8) / 14) * (1 - soft((f - 28) / 34))); }, 0);
/** The parcel that lies under the third one in a cage (to stand on it). */
export const lowerOf = (j: number) => { const plan = planOf(SLOTS[j].chute); return plan.order.indexOf(j) === 2 ? plan.order[0] : -1; };
