import { mix, pick, ramp, range } from "../vfxTools";
import { smoothWay, STEP, type Way } from "./pack13Tracks";
import { nudge, soft } from "./softMotion";

/**
 * A stunt plane loops round the object, in units of the object's board.
 * - Take-off and landing are evenly speeded up and slowed down: speed goes with the root of the way.
 * - In the air height is paid with speed: v^2 = v0^2 - 2 g h (the engine gives a part back). So it hurries at the bottom and
 *   hangs at the top, and the loop is tighter there. It always pulls: the canopy looks to the middle of the bend.
 * - Its wings leave two vortices, and they hold the smoke. Side by side they push each other: a small wave grows by the same
 *   share in every frame (Crow, 1970), five to ten times as long as the gap between them, until the two lines touch and
 *   break up into a chain of rings.
 */
export const FLIGHT = { roll: 24, stop: 262 };
export const GAP = 7.6; // between the two lines of smoke
const WAVE = GAP * 6;
const LINK = 58; // frames until the lines touch
const FADE = [140, 235] as const;
export type Field = { start: number; runway: number; left: number; right: number; ring: { left: number; right: number; top: number; bottom: number }; inner: number; end: number };
export type Flight = { way: Way; at: number[]; clock: number[]; smokeFrom: number; smokeTo: number; touch: number; lift: number };
let known: { key: string; flight: Flight } | undefined;
export const flightOf = (field: Field): Flight => {
  const { ring, runway } = field;
  const key = JSON.stringify(field, (_, v) => (typeof v === "number" ? Math.round(v * 10) : v));
  if (known?.key === key) return known.flight;
  const high = ring.bottom - ring.top;
  const [small, large] = [high * 0.45, high * 0.52];
  const pull = Math.min(62, (field.right - field.start) * 0.3);
  const way = smoothWay([[field.start, runway, 0], [field.right, runway, pull], [field.right, ring.top, small], [ring.left, ring.top, small], [ring.left, ring.bottom, large], [ring.right, ring.bottom, large], [ring.right, field.inner, small * 0.96], [field.left, field.inner, small * 0.96], [field.left, runway, pull], [field.end, runway, 0]], 11, false);
  const n = way.length;
  const lift = way.findIndex((w) => w.y < runway - 1.5);
  const touch = n - 1 - [...way].reverse().findIndex((w) => w.y < runway - 1.5);
  const [fast, slow] = [1, 0.62]; // speed at the ground and at the top of the loop
  const top = Math.min(ring.top, field.inner);
  const speed = way.map((w, i) => {
    // the first and the last piece of the runway go softer than an even force would do it
    if (i < lift) return Math.max(0.07, 0.82 * Math.sqrt(i / lift) * mix(0.4, 1, ramp(i, 0, lift * 0.3)));
    if (i > touch) { const left = (n - 1 - i) / (n - 1 - touch); return Math.max(0.05, 0.78 * Math.sqrt(left) * mix(0.4, 1, ramp(left, 0, 0.3))); }
    return Math.sqrt(mix(slow ** 2, fast ** 2, (w.y - top) / (runway - top))) * mix(0.82, 1, ramp(i, lift, lift + 60)) * mix(0.78, 1, ramp(touch - i, 0, 60));
  });
  const clock = [0];
  for (let i = 1; i < n; i++) clock.push(clock[i - 1] + STEP / ((speed[i] + speed[i - 1]) / 2));
  const scale = (FLIGHT.stop - FLIGHT.roll) / clock[n - 1];
  const times = clock.map((c) => FLIGHT.roll + c * scale);
  let i = 0;
  const at = range(FLIGHT.stop + 1).map((t) => { if (t <= FLIGHT.roll) return 0; while (i < n - 2 && times[i + 1] < t) i++; return Math.min(n - 1, i + (t - times[i]) / (times[i + 1] - times[i])); });
  const smokeFrom = way.findIndex((w, q) => q > lift && w.y < runway - pull * 0.75);
  const smokeTo = touch - 20 - [...way.slice(0, touch - 20)].reverse().findIndex((w) => w.y < runway - pull * 1.1);
  known = { key, flight: { way, at, clock: times, smokeFrom, smokeTo, touch, lift } };
  return known.flight;
};
export const planeAt = (flight: Flight, t: number) => {
  const alongAt = (when: number) => { const frame = Math.min(FLIGHT.stop, Math.max(0, when)); return mix(flight.at[Math.floor(frame)], flight.at[Math.ceil(frame)], frame % 1); };
  const at = alongAt(t);
  const i = Math.min(flight.way.length - 2, Math.floor(at));
  const [a, b] = [flight.way[i], flight.way[i + 1]];
  const speed = (alongAt(t + 1.5) - alongAt(t - 1.5)) * (STEP / 3);
  return { x: mix(a.x, b.x, at - i), y: mix(a.y, b.y, at - i), angle: mix(a.angle, b.angle, at - i), bend: mix(a.bend, b.bend, at - i), along: at, speed, isUp: at > flight.lift && at < flight.touch };
};
export type Smoke = { left: string; right: string; age: number };
/** The two lines of smoke, cut into pieces of about the same age. A cut stays where it is, only the newest piece still grows. */
export const smokeAt = (flight: Flight, t: number, k: number, pieces: number): Smoke[] => {
  const { way, clock, smokeFrom, smokeTo } = flight;
  const last = way.length - 1;
  const until = Math.min(smokeTo, planeAt(flight, t).along - 4);
  if (until <= smokeFrom) return [];
  const clockAt = (i: number) => mix(clock[Math.floor(i)], clock[Math.min(last, Math.ceil(i))], i % 1);
  const spotAt = (i: number, side: number) => {
    const [a, b, part] = [way[Math.floor(i)], way[Math.min(last, Math.ceil(i))], i % 1];
    const w = { x: mix(a.x, b.x, part), y: mix(a.y, b.y, part), angle: mix(a.angle, b.angle, part) };
    const age = Math.max(0, t - clockAt(i));
    const grown = Math.min(1, 0.045 * Math.exp((age / LINK) * Math.log(1 / 0.045)));
    const phase = (i * STEP * 2 * Math.PI) / (WAVE * k) + 0.5 * Math.sin(i * 0.031);
    // after the lines have touched, every piece draws itself together to a rounder ring
    const round = ramp(age, LINK, LINK + 50);
    const wide = (GAP * k * (0.55 + 0.45 * ramp(age, 0, 14)) * (1 + 0.45 * round)) / 2;
    const off = side * wide * (1 + grown * Math.cos(phase)) * (1 - 0.12 * round);
    const air = ramp(age, 20, 220) * 5; // the breeze carries it a little
    return `${(w.x - Math.sin(w.angle) * off + air * (0.6 + 0.4 * Math.sin(i * 0.02))).toFixed(2)} ${(w.y + Math.cos(w.angle) * off - air * 0.5).toFixed(2)}`;
  };
  const cuts = range(pieces + 1).map((q) => Math.round(mix(smokeFrom, smokeTo, q / pieces)));
  return range(pieces).flatMap((q) => {
    const [from, to] = [cuts[q], Math.min(until, cuts[q + 1])];
    if (to - from < 0.2) return [];
    const age = t - clockAt((from + to) / 2);
    if (age > FADE[1]) return [];
    const side = (s: number) => `M${range(Math.ceil((to - from) / 2) + 1).map((i) => spotAt(Math.min(to, from + i * 2), s)).join("L")}`;
    return [{ left: side(-1), right: side(1), age }];
  });
};
/** How strong a piece of smoke still is. */
export const strengthAt = (age: number) => 1 - soft(age, FADE[0], FADE[1]);
/** The wind bag: it fills with the gusts, the wash of the plane swings it round. */
export const windAt = (t: number, pass: number) => 0.55 + 0.22 * Math.sin(t * 0.047) + 0.13 * Math.sin(t * 0.113 + 1) + 0.5 * nudge(t - pass, 12);
/** Dust where the wheels touch: thrown back, it grows and thins. */
export const dustAt = (t: number, from: number) => range(12).flatMap((i) => { const age = t - from - (i % 4) * 3; return age < 0 || age > 58 ? [] : [{ x: -mix(4, 30, pick(i, "ldx")) * (1 - Math.exp(-age / 14)) + age * 0.2, y: -mix(1, 9, pick(i, "ldy")) * (1 - Math.exp(-age / 20)), r: mix(1.6, 4, pick(i, "ldr")) * Math.sqrt(age / 17 + 0.1) * soft(age, 0, 8) * (1 - soft(age, 18, 58)) }]; });
