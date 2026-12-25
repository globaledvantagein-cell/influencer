import { EASE } from "../motion";
import { mix, pick, ramp } from "../vfxTools";

/**
 * A flight at 0.8 times the speed of light, seen through the round window of the ship, in units of the object's board.
 * - The engine pushes evenly, so the rapidity w grows evenly and the speed is tanh(w): it never reaches 1.
 * - Aberration: tan(seen / 2) = sqrt((1 - v) / (1 + v)) * tan(real / 2). The stars crowd together ahead, even some from behind.
 * - Doppler: light from ahead gets bluer, light from the side and behind redder: rings of colour round the way ahead.
 * - Streaks are what a camera sees while its shutter is open.
 * - The ship brakes evenly, so the distance that is left falls with the square of the time that is left.
 */
export const PORT = { x: 100, y: 92, r: 102, rim: 118 };
export const GO = 62;
const FULL = 112;
export const BRAKE = 172;
export const STOP = 206;
const TOP_RAPIDITY = 1.1; // tanh = 0.8
const DEEP = 460; // length of the piece of sky that repeats
const LENS = 108;
const STARS = 190;
const smooth = (k: number) => k * k * (3 - 2 * k);

export const rapidityAt = (t: number) => TOP_RAPIDITY * (smooth(ramp(t, GO, FULL)) - smooth(ramp(t, BRAKE, STOP)));
export const speedAt = (t: number) => Math.tanh(rapidityAt(t));
/** Push of the engine as one feels it: 1 = pressed back into the seat, -1 = braking. */
export const pushAt = (t: number) => (rapidityAt(t + 1) - rapidityAt(t - 1)) / 0.066;
/** The iris in front of the window: 0 shut, 1 open. A motor starts it softly, the end stop halts it. */
export const irisAt = (t: number) => smooth(ramp(t, 16, 48)) ** 0.8;

const LAST = 420;
let way: Float32Array | undefined;
const wayAt = (t: number) => {
  if (!way) {
    way = new Float32Array(LAST + 1);
    for (let i = 1; i <= LAST; i++) way[i] = way[i - 1] + 0.22 + 13 * (rapidityAt(i) / TOP_RAPIDITY) ** 2;
  }
  const at = Math.max(0, Math.min(LAST - 1, t));
  const i = Math.floor(at);
  return mix(way[i], way[i + 1], at - i) + Math.max(0, t - LAST) * 0.22;
};
/** Shares of the light by colour, from ahead (blue) to behind (red). */
export const SHIFTED = ["#B9A3FF", "#7FB4FF", "#CFE4FF", "#FFFFFF", "#FFE08A", "#FF9A5C", "#FF5F6D"];
const shiftOf = (factor: number) => Math.max(0, Math.min(SHIFTED.length - 1, Math.round(3 - Math.log2(factor) * 2.1)));
type Streak = { x: number; y: number; x2: number; y2: number; color: number; near: number; angle: number };
/** Stars in the window as streaks: x, y = the newer end. */
export const streaksAt = (t: number, count = STARS): Streak[] => {
  const speed = speedAt(t);
  const squeeze = Math.sqrt((1 - speed) / (1 + speed));
  const now = wayAt(t);
  const before = Math.min(now - 0.01, wayAt(t - 1.6 - 2.2 * (speed / 0.8)));
  const seen = (rho: number, z: number) => LENS * Math.tan(Math.min(1.35, 2 * Math.atan(squeeze * Math.tan(Math.atan2(rho, z) / 2))));
  return Array.from({ length: Math.min(count, STARS) }, (_, i) => {
    const angle = pick(i, "wsa") * Math.PI * 2;
    const rho = mix(16, 330, pick(i, "wsr") ** 0.75);
    const start = pick(i, "wsz") * DEEP;
    const z = (((start - now) % DEEP) + DEEP) % DEEP - 60;
    const [r, r2] = [seen(rho, z), seen(rho, z + now - before)];
    const real = Math.atan2(r, LENS);
    const factor = Math.sqrt(1 - speed * speed) / (1 - speed * Math.cos(real));
    return { x: PORT.x + Math.cos(angle) * r, y: PORT.y + Math.sin(angle) * r, x2: PORT.x + Math.cos(angle) * r2, y2: PORT.y + Math.sin(angle) * r2, color: shiftOf(factor), near: 1 - (z + 60) / DEEP, angle };
  });
};
/** Rings of light in the tunnel: radius and strength. */
export const tunnelAt = (t: number) => Array.from({ length: 7 }, (_, i) => { const k = ((t * 0.022 + i / 7) % 1); return { r: 5 + 113 * k ** 2.2, light: Math.sin(Math.PI * k) * smooth(ramp(t, FULL - 26, FULL)) * (1 - ramp(t, BRAKE + 4, BRAKE + 22)) }; });
/** The planet at the end of the way: its radius in the window, 0 while it is too far. */
export const planetAt = (t: number) => {
  const left = Math.max(0, STOP + 10 - t);
  const r = t < BRAKE ? 0 : (6900 / (76 + 1.15 * left * left)) * EASE.inOut(ramp(t, BRAKE, BRAKE + 14));
  return { r, x: mix(PORT.x, PORT.x - 26, ramp(r, 10, 74)), y: mix(PORT.y, PORT.y + 34, ramp(r, 10, 74)) };
};
/** The ship floats: one slow sway, a little more while the engine pushes. */
export const shakeAt = (t: number) => { const power = 0.5 + 0.5 * Math.min(1, Math.abs(pushAt(t))); return { x: Math.sin(t * 0.045) * 0.7 * power, y: Math.sin(t * 0.036 + 2) * 0.8 * power }; };

/** A well damped spring that follows a jump at `from`: 0 → 1, soft at both ends, for levers and needles. */
export const springAt = (t: number, from: number, quick = 0.32) => { const k = Math.max(0, t - from) * quick * 0.55; return 1 - Math.exp(-k) * (1 + k); };
/** Coffee leaves the mug when the engine stops and hangs in the air as wobbling balls; `rise` = how high they may go. */
export const coffeeAt = (t: number, rise: number) => [{ late: 0, side: 6, up: 30, r: 5.2 }, { late: 9, side: -8, up: 20, r: 3.4 }, { late: 16, side: 15, up: 15, r: 2.4 }].map(({ late, side, up, r }, i) => {
  const age = t - STOP - 2 - late;
  const k = age <= 0 ? 0 : 1 - Math.exp(-age / 26);
  const wobble = Math.sin(age * 0.13 + i) * 0.14 * Math.exp(-Math.max(0, age) / 60);
  return { out: EASE.inOut(ramp(age, 0, 20)), x: side * k + Math.sin(age * 0.03 + i) * 1.5 * k, y: -up * rise * k + Math.cos(age * 0.026 + i * 2) * 1.6 * k, rx: r * (1 + wobble) * EASE.inOut(ramp(age, 0, 20)), ry: r * (1 - wobble) * EASE.inOut(ramp(age, 0, 20)) };
});
