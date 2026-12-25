import { mix, pick, ramp, range } from "../vfxTools";
import { soft } from "./softMotion";

/**
 * A car in fresh snow, seen from above, in units of the object's board.
 * - The rear wheels cannot steer, so the middle of the rear axle always runs along its own heading. Fix its line and all
 *   four wheels follow from it: in a bend the front wheels run on wider circles, the rear ones cut the corner.
 * - Steering angle = atan(wheelbase x curvature). A driver turns the wheel steadily, so the bends begin and end softly.
 * - Snow holds a car with about 0.3 g only: speed in a bend <= sqrt(grip x radius); it brakes before and pulls away after it.
 * - Going back into the space the rear axle leads and the front swings out; then the front wheels print last.
 */
export const CAR = { rear: 11, base: 33, front: 11, wide: 23, track: 18.4 };
export const DRIVE = { from: 8, stop: 158, back: 172, parked: 232 };
type Spot = readonly [number, number];
export type Pose = { x: number; y: number; angle: number; steer: number; speed: number; along: number; isBack: boolean };
export type Way = { x: number; y: number; angle: number; bend: number }[]; // every STEP units, `angle` = heading of the car
export type Drive = { forward: Way; back: Way; poses: Pose[] };
export const STEP = 2;
const GRIP = 0.62; // units per frame squared

/** Straight pieces joined by arcs, then smoothed along the way, so that the bend itself grows and shrinks evenly. */
export const smoothWay = (corners: (readonly [number, number, number])[], softness: number, isBack: boolean): Way => {
  const spots: Spot[] = [];
  const walk = (x: number, y: number) => {
    const from = spots[spots.length - 1] ?? [x, y];
    const steps = Math.max(1, Math.round(Math.hypot(x - from[0], y - from[1]) / STEP));
    for (let i = spots.length ? 1 : 0; i <= steps; i++) spots.push([mix(from[0], x, i / steps), mix(from[1], y, i / steps)]);
  };
  corners.forEach(([x, y, r], i) => {
    if (i === 0 || i === corners.length - 1) return walk(x, y);
    const [a, b] = [corners[i - 1], corners[i + 1]];
    const [inAt, outAt] = [Math.atan2(y - a[1], x - a[0]), Math.atan2(b[1] - y, b[0] - x)];
    const turn = Math.atan2(Math.sin(outAt - inAt), Math.cos(outAt - inAt));
    const cut = r * Math.tan(Math.abs(turn) / 2);
    walk(x - Math.cos(inAt) * cut, y - Math.sin(inAt) * cut);
    const side = Math.sign(turn);
    const middle = [x - Math.cos(inAt) * cut - Math.sin(inAt) * r * side, y - Math.sin(inAt) * cut + Math.cos(inAt) * r * side];
    const steps = Math.max(2, Math.round((r * Math.abs(turn)) / STEP));
    range(steps).forEach((q) => { const at = inAt - (side * Math.PI) / 2 + (turn * (q + 1)) / steps; spots.push([middle[0] + Math.cos(at) * r, middle[1] + Math.sin(at) * r]); });
  });
  const n = spots.length;
  const reach = Math.round(softness / STEP) * 2;
  // past the ends the line goes on straight, so its ends stay where they are
  const spotAt = (i: number): Spot => {
    if (i < 0) return [spots[0][0] + (spots[1][0] - spots[0][0]) * i, spots[0][1] + (spots[1][1] - spots[0][1]) * i];
    if (i > n - 1) return [spots[n - 1][0] + (spots[n - 1][0] - spots[n - 2][0]) * (i - n + 1), spots[n - 1][1] + (spots[n - 1][1] - spots[n - 2][1]) * (i - n + 1)];
    return spots[i];
  };
  const smooth = spots.map((_, i) => {
    let [x, y, sum] = [0, 0, 0];
    for (let q = -reach; q <= reach; q++) { const w = Math.exp((-q * q * STEP * STEP) / (2 * softness * softness)); const s = spotAt(i + q); x += s[0] * w; y += s[1] * w; sum += w; }
    return [x / sum, y / sum] as const;
  });
  const direction = smooth.map((_, i) => { const [a, b] = [smooth[Math.max(0, i - 1)], smooth[Math.min(n - 1, i + 1)]]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
  for (let i = 1; i < n; i++) direction[i] = direction[i - 1] + Math.atan2(Math.sin(direction[i] - direction[i - 1]), Math.cos(direction[i] - direction[i - 1]));
  return smooth.map(([x, y], i) => ({ x, y, angle: direction[i] + (isBack ? Math.PI : 0), bend: (direction[Math.min(n - 1, i + 1)] - direction[Math.max(0, i - 1)]) / (2 * STEP) }));
};
/** Index on the way for every frame of `frames`: fast on the straights, slow in the bends, still at the end. */
const timeWay = (way: Way, frames: number, isMoving: boolean) => {
  const top = 9;
  const speed = way.map((w) => Math.min(top, Math.sqrt(GRIP / Math.max(1e-4, Math.abs(w.bend)))));
  if (!isMoving) speed[0] = 0.25;
  speed[speed.length - 1] = 0.25;
  // it rolls to its stand like a driver who lets the brake go at the very end, and starts as softly
  const calm = (away: number) => 0.25 + 0.075 * away * STEP;
  for (let i = 0; i < speed.length; i++) speed[i] = Math.min(speed[i], calm(speed.length - 1 - i), isMoving ? top : calm(i));
  const push = 0.26;
  for (let i = 1; i < speed.length; i++) speed[i] = Math.min(speed[i], Math.sqrt(speed[i - 1] ** 2 + 2 * push * STEP));
  for (let i = speed.length - 2; i >= 0; i--) speed[i] = Math.min(speed[i], Math.sqrt(speed[i + 1] ** 2 + 2 * push * 0.8 * STEP));
  const clock = [0];
  for (let i = 1; i < way.length; i++) clock.push(clock[i - 1] + (2 * STEP) / (speed[i] + speed[i - 1]));
  const whole = clock[clock.length - 1];
  let i = 0;
  return range(frames + 1).map((f) => {
    const now = (f / frames) * whole;
    while (i < clock.length - 2 && clock[i + 1] < now) i++;
    return Math.min(way.length - 1, i + (now - clock[i]) / (clock[i + 1] - clock[i]));
  });
};
const poseOn = (way: Way, at: number, before: number, isBack: boolean, k: number): Pose => {
  const i = Math.min(way.length - 2, Math.floor(at));
  const part = at - i;
  const [a, b] = [way[i], way[i + 1]];
  const bend = mix(a.bend, b.bend, part) * (isBack ? -1 : 1);
  return { x: mix(a.x, b.x, part), y: mix(a.y, b.y, part), angle: mix(a.angle, b.angle, part), steer: Math.atan(CAR.base * k * bend), speed: (at - before) * STEP, along: at, isBack };
};
export type Lot = { left: number; right: number; top: number; rightWay: number; lane: number; space: number; end: number; k: number };
let known: { key: string; drive: Drive } | undefined;
/** In from the left, over the object, down beside the words, past the free space and back into it. */
export const driveOf = (lot: Lot): Drive => {
  const key = Object.values(lot).map((v) => v.toFixed(2)).join();
  if (known?.key === key) return known.drive;
  const { k } = lot;
  const forward = smoothWay([[lot.left - 40, 196, 0], [-34, 172, 34], [-34, lot.top, 82], [lot.rightWay, lot.top, 82], [lot.rightWay, lot.lane, 50 * k], [lot.space - 74 * k, lot.lane, 0]], 13 * k, false);
  const back = smoothWay([[lot.space - 74 * k, lot.lane, 0], [lot.space, lot.lane, 46 * k], [lot.space, lot.end, 0]], 8 * k, true);
  const [ahead, astern] = [timeWay(forward, DRIVE.stop - DRIVE.from, true), timeWay(back, DRIVE.parked - DRIVE.back, false)];
  const poses = range(DRIVE.parked + 1).map((t) => {
    if (t < DRIVE.back) { const f = Math.min(ahead.length - 1, Math.max(0, t - DRIVE.from)); return poseOn(forward, ahead[f], ahead[Math.max(0, f - 1)], false, k); }
    const f = t - DRIVE.back;
    return poseOn(back, astern[f], astern[Math.max(0, f - 1)], true, k);
  });
  // while it stands, the wheels turn to the other lock
  const [last, next] = [poses[DRIVE.stop].steer, poses[DRIVE.back + 7].steer];
  for (let t = DRIVE.stop; t < DRIVE.back + 7; t++) poses[t].steer = mix(last, next, soft(t, DRIVE.stop, DRIVE.back + 6));
  known = { key, drive: { forward, back, poses } };
  return known.drive;
};
export const poseAt = (drive: Drive, t: number): Pose => {
  const at = Math.min(DRIVE.parked, Math.max(0, t));
  const [a, b, k] = [drive.poses[Math.floor(at)], drive.poses[Math.ceil(at)], at % 1];
  if (k === 0) return a;
  const isTurning = a.isBack !== b.isBack; // between the last pose ahead and the first one astern it stands
  return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), angle: mix(a.angle, b.angle, k), steer: mix(a.steer, b.steer, k), speed: mix(a.speed, b.speed, k), along: isTurning ? a.along : mix(a.along, b.along, k), isBack: a.isBack };
};
/** Where wheels stand: `isFront`, `side` -1 = left of the car. */
export const wheelAt = (w: { x: number; y: number; angle: number }, isFront: boolean, side: number, k: number): Spot => {
  const [c, s] = [Math.cos(w.angle), Math.sin(w.angle)];
  const [a, b] = [isFront ? CAR.base * k : 0, (side * CAR.track * k) / 2];
  return [w.x + c * a - s * b, w.y + s * a + c * b];
};
/** Left and right print of one axle, from the beginning of the way up to where the car is now. */
export const printOf = (way: Way, upTo: number, isFront: boolean, k: number) => [-1, 1].map((side) => {
  const spots: Spot[] = [];
  for (let i = 0; i <= upTo; i += Math.abs(way[Math.min(way.length - 1, i)].bend) > 0.002 ? 2 : 4) spots.push(wheelAt(way[Math.min(way.length - 1, i)], isFront, side, k));
  if (upTo > 0) { const i = Math.min(way.length - 1, upTo); const [a, b] = [way[Math.floor(i)], way[Math.ceil(i)]]; const p = i - Math.floor(i); spots.push(wheelAt({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), angle: mix(a.angle, b.angle, p) }, isFront, side, k)); }
  return `M${spots.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}`;
}).join("");
/** Snow thrown outwards in a bend: it leaves the wheel with a part of its speed, the air stops it, it sinks and is gone. */
const SPRAY = 40;
export const sprayAt = (drive: Drive, t: number, k: number) => range(SPRAY).flatMap((before) => {
  const at = Math.floor(t) - before;
  const age = t - at;
  if (at < DRIVE.from + 2 || at > DRIVE.parked || (at >= DRIVE.stop && at < DRIVE.back)) return [];
  const pose = poseAt(drive, at);
  const force = pose.speed * pose.speed * Math.abs(Math.tan(pose.steer)) / (CAR.base * k);
  if (force < 0.16 || age > SPRAY) return [];
  const out = -Math.sign(pose.steer);
  return range(2).map((q) => {
    const i = at * 2 + q;
    const [x, y] = wheelAt(pose, q === 1, out, k);
    const way = pose.angle + out * mix(0.6, 1.5, pick(i, "tsa"));
    const far = mix(10, 26, pick(i, "tsf")) * k * (1 - Math.exp(-age / 12)) * Math.min(1.2, force * 2.2);
    return { x: x + Math.cos(way) * far, y: y + Math.sin(way) * far, r: mix(0.9, 2.5, pick(i, "tsr")) * k * ramp(force, 0.16, 0.32) * soft(age, 0, 6) * (1 - soft(age, SPRAY * 0.35, SPRAY)) };
  });
});
/** Warm breath of the exhaust: it grows with the root of its age and drifts with the air. */
export const breathAt = (drive: Drive, t: number, k: number) => range(9).flatMap((i) => {
  const born = Math.floor(t / 5) * 5 - i * 5;
  const age = t - born;
  if (born < DRIVE.from || born > DRIVE.parked + 14) return [];
  const pose = poseAt(drive, born);
  const [c, s] = [Math.cos(pose.angle), Math.sin(pose.angle)];
  const [a, b] = [-(CAR.rear + 2) * k, 6 * k];
  return [{ x: pose.x + c * a - s * b - c * age * 0.18 * k + age * 0.1, y: pose.y + s * a + c * b - s * age * 0.18 * k - age * 0.07, r: (1.1 + 0.9 * Math.sqrt(age)) * k * (0.8 + 0.4 * pick(born, "tbr")), old: 1 - (1 - age / 45) * soft(age, 0, 8) }];
});
