/**
 * A radiator with its thermostat valve, one frame = 20 real seconds.
 *  - Hot water (60 degrees) enters at the top through the valve, runs along the upper channel and sinks through the ribs,
 *    giving heat to the room on the way: rib by rib, and always hotter at the top than at the bottom.
 *  - The numbers on the head are room temperatures, not power: frost mark 6, then 12, 16, 20, 24, 28 degrees.
 *  - The liquid in the head follows the room with a delay, expands and pushes the pin: the valve closes over 2 degrees.
 *  - The story: turned from the frost mark to 3, the room warms, the valve throttles; a window is opened, the head gets
 *    cold and the valve opens fully; the room recovers; the head is turned back and everything cools down.
 */
export const LOOP = 690;
export const RIBS = 8;
export const CELLS = 8;
const SECONDS = 20;
const STEPS = 10;
const SUPPLY = 60;
const WATER = 4186; // J per kg and degree
const CELL_KG = 10 / (RIBS * CELLS); // water and iron, as kg of water
const HEAD_KG = 1.5 / RIBS;
const FULL_FLOW = 0.02; // kg per second
const NOMINAL_W = 1100; // at 50 degrees over the room
const ROOM_J = 110_000; // per degree: the air and the surfaces it touches
const LOSS_W = 22; // per degree, to 0 degrees outside
const WINDOW_W = 45;
const DRAUGHT = 6; // degrees the air at the head is colder than the room while the window is open
const SENSOR_LAG = 27; // frames = 9 minutes
export const SET_DEGREES = [6, 12, 16, 20, 24, 28];

const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const wrap = (t: number) => ((Math.max(0, t) % LOOP) + LOOP) % LOOP;
/** What the head points at: 0 = frost mark, 3 = the 3. */
export const dialAt = (time: number) => { const t = wrap(time); return 3 * (part(t, 12, 34) - part(t, 540, 566)); };
/** How far the window is open. */
export const windowAt = (time: number) => { const t = wrap(time); return part(t, 290, 302) - part(t, 330, 344); };
export const setAt = (t: number) => { const p = dialAt(t); const i = Math.min(4, Math.floor(p)); return SET_DEGREES[i] + (SET_DEGREES[i + 1] - SET_DEGREES[i]) * (p - i); };
/** Heat given off, 1 = at 50 degrees over the room. */
const giveOff = (over: number) => (Math.max(0, over) / 50) ** 1.3;

export type HeatState = { room: number; sensor: number; lift: number; flow: number; phase: number; units: number; pipe: number; mean: number; top: number[]; ribs: number[][] };
const START = 16;
let frames: HeatState[] | null = null;
/** Three loops: the first starts cold, the last one repeats itself. */
const simulate = () => {
  const list: HeatState[] = [];
  let [room, sensor, phase, units, pipe] = [START, START, 0, 0, START];
  const top = Array.from({ length: RIBS }, () => START);
  const ribs = Array.from({ length: RIBS }, () => Array.from({ length: CELLS }, () => START));
  const dt = SECONDS / STEPS;
  for (let f = 0; f <= LOOP * 3; f++) {
    const lift = Math.min(1, Math.max(0, (setAt(f) + 1 - sensor) / 2));
    const flow = Math.min(1, lift * 1.6);
    const mean = ribs.flat().reduce((a, b) => a + b, 0) / (RIBS * CELLS);
    list.push({ room, sensor, lift, flow, phase, units, pipe, mean, top: [...top], ribs: ribs.map((r) => [...r]) });
    for (let s = 0; s < STEPS; s++) {
      const kg = FULL_FLOW * flow * dt;
      let watt = 0;
      let from = pipe;
      for (let i = 0; i < RIBS; i++) {
        top[i] += ((kg * (RIBS - i)) / RIBS / HEAD_KG) * (from - top[i]);
        from = top[i];
        let above = top[i];
        for (let j = 0; j < CELLS; j++) {
          const w = (NOMINAL_W / (RIBS * CELLS)) * giveOff(ribs[i][j] - room);
          const before = ribs[i][j];
          ribs[i][j] += (kg / RIBS / CELL_KG) * (above - before) - (w * dt) / (CELL_KG * WATER);
          above = before;
          watt += w;
        }
        if (flow < 0.02) top[i] += (ribs[i][0] - top[i]) * 0.02; // standing water evens out
      }
      room += ((watt - (LOSS_W + WINDOW_W * windowAt(f)) * room) * dt) / ROOM_J;
      sensor += (room - DRAUGHT * windowAt(f) - sensor) / (SENSOR_LAG * STEPS);
      pipe += ((flow > 0.02 ? SUPPLY : room) - pipe) / ((flow > 0.02 ? 5 : 60) * STEPS);
      phase += (flow * 0.55) / STEPS;
      units += (watt / NOMINAL_W) * (0.045 / STEPS);
    }
  }
  return list;
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const heatAt = (time: number): HeatState => {
  frames ??= simulate();
  const t = Math.max(0, time);
  const again = Math.max(0, Math.floor(t / LOOP) - 2); // full loops after the third
  const at = Math.min(LOOP * 3 - 0.001, t - again * LOOP);
  const i = Math.floor(at);
  const k = at - i;
  const [a, b] = [frames[i], frames[i + 1]];
  const per = (key: "phase" | "units") => again * (frames![LOOP * 3][key] - frames![LOOP * 2][key]);
  const n = (key: "room" | "sensor" | "lift" | "flow" | "phase" | "units" | "pipe" | "mean") => mix(a[key], b[key], k);
  return { room: n("room"), sensor: n("sensor"), lift: n("lift"), flow: n("flow"), phase: n("phase") + per("phase"), units: n("units") + per("units"), pipe: n("pipe"), mean: n("mean"), top: a.top.map((v, r) => mix(v, b.top[r], k)), ribs: a.ribs.map((r, x) => r.map((v, y) => mix(v, b.ribs[x][y], k))) };
};
/** Lift of the warm air over the radiator, 0..1. */
export const airAt = (t: number) => { const s = heatAt(t); return Math.min(1, giveOff((s.mean + s.top.reduce((a, b) => a + b, 0) / RIBS) / 2 - s.room) * 1.4); };

/** A ribbon of rising air: smooth over the ribs, it speeds up, draws together and starts to swing higher up. */
export const RISE = 74; // height it reaches
export const WISPS = 9;
const LIFE = 66;
export type Point = { x: number; y: number; half: number };
export const wispAt = (n: number, t: number, middle: number): { points: Point[]; power: number } | null => {
  const at = t + ((n * 0.618) % 1) * LIFE;
  const age = at % LIFE;
  const born = t - age;
  if (born < 0) return null;
  const power = airAt(born + 16);
  const lane = (n * 4) % WISPS;
  const x0 = middle - 45 + (lane * 90) / (WISPS - 1);
  const head = RISE * 1.62 * (age / LIFE) ** 1.1;
  const long = 30 + 16 * (age / LIFE);
  const points: Point[] = [];
  for (let k = 0; k <= 18; k++) {
    const h = head - long * (1 - k / 18);
    if (h < 0 || h > RISE) continue;
    const s = h / RISE;
    points.push({ x: x0 + (middle - x0) * 0.2 * s + (1.2 + 4.6 * s) * Math.sin((h / 30 - t / 46 + n * 0.37) * Math.PI * 2) + 9 * windowAt(t) * s * s, y: h, half: 2.3 * Math.sin((Math.PI * k) / 18) ** 0.4 * (1 - 0.35 * s) * Math.min(1, (RISE - h) / 16) * Math.min(1, h / 4 + 0.6) });
  }
  return points.length > 3 ? { points, power } : null;
};
