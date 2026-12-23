/**
 * An automatic record player, calculated: 33 1/3 turns a minute are 6.667 degrees a frame. The belt pulls the platter up
 * softly, friction stops it evenly, and the sum of all steps is exactly seven turns, so the story is a loop. Lengths in
 * drawing units, 0.45 for a millimetre; `t` in frames.
 */
export const LOOP = 470;
const FULL = 20 / 3;
export const ON = 20; // the timer pulls the start lever
export const OFF = 380; // the cam wheel opens the switch
const STOP = 89;
export const TRIP = 350; // the cam wheel is pushed into the teeth of the platter
const TAU = Math.PI * 2;
export const wrap = (t: number) => ((t % LOOP) + LOOP) % LOOP;
const minJerk = (p: number) => { const k = Math.min(1, Math.max(0, p)); return k * k * k * (10 - 15 * k + 6 * k * k); };

/** Speed of the platter as a share of full speed. */
export const speedAt = (t: number) => (t < ON ? 0 : t < OFF ? 1 - Math.exp(-(t - ON) / 26) : Math.max(0, 1 - (t - OFF) / STOP));
/** Turn of the platter in degrees since frame 0. */
export const turnAt = (() => {
  const steps = Array.from({ length: LOOP }, (_, f) => FULL * (f < OFF ? speedAt(f) : Math.max(0, 1 - (f - OFF + 0.5) / STOP)));
  const sums = steps.reduce<number[]>((list, v) => [...list, list[list.length - 1] + v], [0]);
  const exact = 2520 / sums[LOOP]; // seven turns
  return (t: number) => { const n = Math.min(LOOP - 1, Math.floor(t)); return (sums[n] + (sums[n + 1] - sums[n]) * (t - n)) * exact; };
})();

/** The 180 marks under lamp light that goes on and off 100 times a second: they seem to creep back until the speed is right. */
export const DOTS = 180;
export const dotsAt = (t: number) => (t < ON ? { turn: 0, seen: 1 } : { turn: t < OFF ? FULL * 26 * Math.exp(-(t - ON) / 26) : t < 420 ? (-FULL * (t - OFF) ** 2) / 2 / STOP : 0, seen: t < OFF ? Math.max(Math.min(1, Math.max(0, (speedAt(t) - 0.88) / 0.07)), 1 - (t - ON) / 3) : Math.max(Math.min(1, Math.max(0, (speedAt(t) - 0.86) / 0.08)), 1 - (LOOP - t) / 4) });

// ------------------------------------------------------------------ the arm
export const SPINDLE: [number, number] = [78, 100];
export const PIVOT: [number, number] = [158, 53];
/** Angle at the pivot between the spindle and a needle that stands `r` millimetres from the middle. */
export const armOf = (r: number) => (Math.acos((222 * 222 + 205 * 205 - r * r) / (2 * 222 * 205)) * 180) / Math.PI;
export const REST = armOf(190);
const LEAD_IN = armOf(146);
const LAST = armOf(60);
const END = armOf(53);

/** One turn of the cam wheel: 34 teeth, driven by 28 teeth on the platter; a gap in its teeth lets it stand at the end. */
export const HUB_TEETH = 28;
export const CAM_TEETH = 34;
export const camAt = (t: number) => (t < TRIP ? 0 : Math.min(360, ((turnAt(t) - turnAt(TRIP)) * HUB_TEETH) / CAM_TEETH));
export const [UP, OVER] = [66, 309]; // cam angles: arm is up, arm is back over its rest
/** Arm angle that the track of the cam wheel gives for a cam angle. */
export const trackArm = (cam: number) => END + (REST - END) * minJerk((cam - UP) / (OVER - UP));

export const armAt = (t: number) => {
  if (t < 98) return REST + (LEAD_IN - REST) * minJerk((t - 52) / 46);
  if (t < 180) return LEAD_IN - 0.35 * Math.max(0, (t - 136) / 44); // the lead-in groove
  if (t < 300) return LEAD_IN - 0.35 + (LAST - LEAD_IN + 0.35) * minJerk((t - 180) / 120); // twenty minutes pass behind the magnifier
  if (t < TRIP) return armOf(60 - 7 * Math.min(1, (t - 300) / 47)); // the end groove runs in 8 mm with every turn
  return trackArm(camAt(t));
};
/** Height of the needle over the record: lifted fast, let down slowly by a piston in thick oil. */
export const liftAt = (t: number) => {
  if (t < 104) return 4 * minJerk((t - 40) / 12);
  if (t < 140) { const q = t - 104; const oil = Math.max(0, 4 * Math.exp(-q / 12) - 0.25); const k = Math.min(1, q / 3); return 4 * (1 - k) + oil * k; }
  if (t < TRIP) return 0;
  const cam = camAt(t);
  const down = t > 420 ? 0.3 * Math.max(0, Math.sin((t - 429) * 0.9)) * Math.exp(-(t - 429) / 3) * (t > 429 ? 1 : 0) : 0; // the clip clacks
  return 4 * minJerk(cam / UP) * (1 - minJerk((cam - OVER) / (360 - OVER))) + down;
};
export const TOUCH = 137;
/** No record is flat: a wave of one millimetre lifts the arm once in every turn. Only while the needle stands on it. */
export const waveAt = (t: number) => (t > TOUCH - 8 && t < TRIP + 6 ? 0.225 * (1 + Math.sin((turnAt(t) * Math.PI) / 180)) * Math.min(1, (t - TOUCH + 8) / 10) * Math.min(1, (TRIP + 6 - t) / 8) : 0);

// ------------------------------------------------------------------ cam wheel, track and rod (a true slider crank)
const RADII: [number, number] = [14, 17];
const toPivot = (() => { const [dx, dy] = [PIVOT[0] - SPINDLE[0], PIVOT[1] - SPINDLE[1]]; const l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
export const CAM: [number, number] = [SPINDLE[0] + toPivot[0] * (RADII[0] + RADII[1]), SPINDLE[1] + toPivot[1] * (RADII[0] + RADII[1])];
export const WAY = (Math.atan2(toPivot[1], toPivot[0]) * 180) / Math.PI; // direction from the spindle to the pivot, degrees
const CRANK = 9;
const GAP = Math.hypot(PIVOT[0] - CAM[0], PIVOT[1] - CAM[1]);
const ROD = Math.hypot(CRANK, GAP - 9.5);
/** Distance of the pin from the middle of the cam wheel for an arm angle, and the place of the crank pin at the arm. */
export const linkOf = (arm: number) => {
  const swing = (((REST + END) / 2 - arm) * Math.PI) / 180;
  const along = GAP - CRANK * Math.sin(swing);
  const across = CRANK * Math.cos(swing);
  return { pin: along - Math.sqrt(ROD * ROD - across * across), crank: [CAM[0] + toPivot[0] * along - toPivot[1] * across, CAM[1] + toPivot[1] * along + toPivot[0] * across] as [number, number] };
};
/** The track cut into the wheel: narrow where it leads the pin, wide open where the wheel rests, so the arm is free to play. */
export const TRACK = (() => {
  const point = (cam: number, r: number) => { const a = ((WAY + cam) * Math.PI) / 180; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; };
  const [near, far] = [linkOf(REST).pin, linkOf(END).pin].sort((a, b) => a - b);
  const wide = (cam: number) => { const k = minJerk(1 - Math.min(cam, 360 - cam) / 40); const p = linkOf(trackArm(cam)).pin; return [(p - 1.5) * (1 - k) + (near - 1.6) * k, (p + 1.5) * (1 - k) + (far + 1.6) * k]; };
  const cams = Array.from({ length: 91 }, (_, i) => i * 4);
  return `M${cams.map((c) => point(c, wide(c)[1])).join("L")}Z M${cams.map((c) => point(c, wide(c)[0])).join("L")}Z`;
})();
/** Outline of a wheel with straight-sided teeth; `gap` = teeth left out around the direction `at` (degrees). */
export const gearPath = (n: number, r: number, h: number, from = 0, at = 0, gap = 0) => {
  const s = TAU / n;
  return `M${Array.from({ length: n }, (_, i) => {
    const mid = from + i * s;
    const off = Math.abs(Math.atan2(Math.sin(mid - (at * Math.PI) / 180), Math.cos(mid - (at * Math.PI) / 180)));
    const top = off < (gap * s) / 2 ? -h : h;
    return [[-0.3, -h], [-0.14, top], [0.14, top], [0.3, -h]].map(([a, k]) => `${(Math.cos(mid + a * s) * (r + k)).toFixed(2)} ${(Math.sin(mid + a * s) * (r + k)).toFixed(2)}`).join("L");
  }).join("L")}Z`;
};
/** Turn of the cam wheel's teeth at rest, so that they meet the gaps of the platter wheel when it is pushed in. */
export const CAM_FROM = (() => { const [p1, p2] = [360 / HUB_TEETH, 360 / CAM_TEETH]; const a = (((turnAt(TRIP) - WAY) % p1) + p1) % p1; return ((WAY + 180 - (a / p1 + 0.5) * p2) * Math.PI) / 180; })();

// ------------------------------------------------------------------ the groove, 0.7 units for a thousandth of a millimetre
export const TIP = 12.6; // radius of the needle's ball end
export const RIDE = TIP * Math.SQRT2; // its middle over the bottom of the groove: it never touches the bottom
export const HALF = 19; // half width at the top, and depth
/** Movement of the groove under the needle, slowed 1000 times: each wall carries one channel at 45 degrees. */
export const grooveAt = (t: number) => { const left = 6 * Math.sin((TAU * t) / 30); const right = 4 * Math.sin((TAU * t) / 20); return { left, right, x: (left + right) * Math.SQRT1_2, y: (left - right) * Math.SQRT1_2 }; };
export const GRAIN = 236;
/** The needle jumps over a grain of dust: a hop of 5 units, then a small one. */
export const hopAt = (t: number) => { const q = t - GRAIN; const hop = (from: number, len: number, h: number) => { const p = (q - from) / len; return p > 0 && p < 1 ? 4 * h * p * (1 - p) : 0; }; return hop(0, 9, 5) + hop(9, 6, 1.7); };
