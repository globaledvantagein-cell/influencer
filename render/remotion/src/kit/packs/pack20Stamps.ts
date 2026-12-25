import { EASE } from "../motion";
import { simulate, stateAt } from "../physics";
import { mix, ramp, range } from "../vfxTools";
import { type Land, wayOf } from "./pack20Board";
import { swing } from "./pack14Board";
import { hump, settle, soft } from "./packTiming";

/**
 * A chairoplane for rubber stamps (a stamp carousel is the turning rack on every German desk).
 * - A stamp of a pendulum of length L on a rim of radius R swings out until tan(a) = w² (R + L sin a) / g; it is worked out
 *   over time, so it is late and overshoots a little.
 * - Let go it flies on straight along the rim, only gravity bends its way: a parabola to the ink pad.
 * - The felt is a stiff spring: half a swing in contact, then it throws the stamp up again.
 */
/** All of it in slow motion. */
export const PACE = 0.82;
export const STAMPS = 8;
export const RIM = { r: 46, y: -146, tilt: 0.2, chain: 40 };
const GRAVITY = 1.2; // units per frame², for the ride and all flights
const TOP_SPEED = 0.128; // radians per frame: one turn in 49 frames
const SPIN_UP = [20, 74] as const;
/** Speed of the ride: up with a soft start, and slow again when everybody has gone. */
const speedAt = (t: number) => TOP_SPEED * EASE.inOut(ramp(t, SPIN_UP[0], SPIN_UP[1])) * mix(1, 0.3, EASE.inOut(ramp(t, 150, 260)));
const ride = simulate(420, [0, 0, 0], (s, time, dt) => {
  const w = speedAt(time);
  const { r, chain } = RIM;
  s[2] += (((w * w * (r + chain * Math.sin(s[1])) * Math.cos(s[1]) - GRAVITY * Math.sin(s[1])) / chain) - 0.05 * s[2]) * dt;
  s[1] += s[2] * dt;
  s[0] += w * dt;
});
export const turnAt = (t: number) => stateAt(ride, 0, t);
export const swingOutAt = (t: number) => stateAt(ride, 1, t);
/** Stamp `i` on its chain: x and y from the middle of the ride, `deep` = -1 far side to 1 near side. */
export const seatAt = (i: number, t: number) => {
  const angle = turnAt(t) + (i / STAMPS) * Math.PI * 2;
  const out = swingOutAt(t);
  const r = RIM.r + RIM.chain * Math.sin(out);
  const rim = { x: RIM.r * Math.cos(angle), y: RIM.y + RIM.r * RIM.tilt * Math.sin(angle) };
  return { rim, x: r * Math.cos(angle), y: RIM.y + RIM.chain * Math.cos(out) + r * RIM.tilt * Math.sin(angle), deep: Math.sin(angle), lean: -(out * Math.cos(angle) * 180) / Math.PI };
};
/** Behind the mast the seats move to the right: there they let go, one after the other. */
const LET_GO_AT = 4.9;
const LET_GO = (() => {
  const times = range(STAMPS).map((i) => { let t = 78; while (((turnAt(t) + (i / STAMPS) * Math.PI * 2 - LET_GO_AT) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) > TOP_SPEED * 1.05) t += 0.5; return t; });
  return times;
})();
const ORDER = range(STAMPS).sort((p, q) => LET_GO[p] - LET_GO[q]);
/** What the stamps print and where, round the object in its board units. Real words from German desks. */
export type Print = { x: number; y: number; w: number; h: number; turn: number; color: string; text: string; small: string; isRound?: boolean };
const PRINTS: Print[] = [
  { x: -35, y: 40, w: 33, h: 17, turn: -9, color: "#1F5FD0", text: "EINGEGANGEN", small: "MO · 9:00" },
  { x: 236, y: 34, w: 26, h: 26, turn: 11, color: "#D22B3A", text: "GEPRÜFT", small: "✓", isRound: true },
  { x: 236, y: 98, w: 32, h: 15, turn: -7, color: "#1C8C4E", text: "ERLEDIGT", small: "" },
  { x: -37, y: 97, w: 27, h: 27, turn: -12, color: "#7A3FB8", text: "BEZAHLT", small: "€", isRound: true },
  { x: 40, y: -14, w: 30, h: 13, turn: -5, color: "#D9661F", text: "EILT!", small: "" },
  { x: 234, y: 155, w: 27, h: 27, turn: 9, color: "#1F5FD0", text: "OK", small: "", isRound: true },
  { x: -33, y: 158, w: 32, h: 15, turn: 8, color: "#D22B3A", text: "ORIGINAL", small: "" },
  { x: 164, y: -15, w: 32, h: 13, turn: 5, color: "#1C8C4E", text: "GENEHMIGT", small: "" },
];
export const printOf = (i: number) => PRINTS[ORDER.indexOf(i)];

const TO_PAD = 23;
const ON_PAD = 9;
const TO_WALL = 36;
const AIM = 14; // it pulls back before it hits
const ON_WALL = 8;
const TO_GROUND = 44;
export const timesOf = (i: number) => {
  const go = LET_GO[i];
  const pad = go + TO_PAD;
  const wall = pad + ON_PAD + TO_WALL;
  return { go, pad, up: pad + ON_PAD, wall, hit: wall + AIM, off: wall + AIM + ON_WALL, home: wall + AIM + ON_WALL + TO_GROUND };
};
const HITS = range(STAMPS).map((i) => timesOf(i).hit).sort((p, q) => p - q);
const LAST_HIT = HITS[STAMPS - 1];
/** Glow of lamp `n` of the ride: one more goes on softly with every print. */
export const lampAt = (n: number, t: number) => soft(t, HITS[n], HITS[n] + 14);
/** Then the object itself is the last stamp: it ducks, jumps, and lands with a print. */
const JUMP = { duck: LAST_HIT + 8, up: LAST_HIT + 24, high: 27 };
const FLIGHT = 38;
export const LANDED = JUMP.up + FLIGHT;
export const objectAt = (t: number, room: number) => {
  const k = Math.min(1, (room * 0.6) / JUMP.high); // where the brand mark is close it jumps less high
  const age = t - JUMP.up;
  const duck = soft(t, JUMP.duck, JUMP.up - 2) * (1 - soft(t, JUMP.up - 2, JUMP.up + 8));
  return { y: -k * JUMP.high * hump(age, FLIGHT), squash: duck * 0.06 + 0.035 * hump(t - LANDED + 4, 26), stretch: 0.025 * hump(age, 22) };
};
/** The ink pad: its felt is pressed in by every landing, the tin rocks on its springs. */
export const PAD = { y: -31, half: 44 };
export const padAt = (t: number) => range(STAMPS).reduce((sum, i) => { const { pad, up } = timesOf(i); return sum + (t > pad && t < up ? Math.sin(((t - pad) / ON_PAD) * Math.PI) * 7 : 0) + swing(t - up, 1.5, 0.28, 0.3); }, 0);
const landingX = (i: number) => ((ORDER.indexOf(i) * 0.618) % 1) * 52 - 26;

export type Flying = { i: number; x: number; y: number; turn: number; near: number; face: "side" | "top"; flat: number; big: number; squash: number; lift: number; isFar: boolean };
/** Where stamp `i` is after it has let go, in page units: over the pad to the wall round the object and down to its place in the row. */
export const flyingAt = (land: Land, i: number, t: number): Flying | null => {
  const { go, pad, up, wall, hit, off, home } = timesOf(i);
  if (t < go) return null;
  const { a, b, ground, size, lane, words, isShort, top } = land;
  const print = printOf(i);
  const reach = print.y < 0 ? 0.1 : 0.35; // how far it swings back; close to the brand mark only a little
  const spot = { x: b + landingX(i) * size, y: ground + PAD.y * size };
  const base = { i, near: 0, face: "side" as const, flat: 1, big: size, squash: 0, lift: 0, isFar: false };
  if (t < pad) {
    const from = seatAt(i, go);
    // its rubber hangs under the seat, along the chain
    const hung = 0.86 + from.deep * 0.07;
    const tilt = (from.lean * Math.PI) / 180;
    const [x0, y0] = [a + (from.x - 35 * hung * Math.sin(tilt)) * size, ground + (from.y + 35 * hung * Math.cos(tilt)) * size];
    const age = t - go;
    const x = mix(x0, spot.x, age / TO_PAD);
    const vy = (spot.y - y0 - (GRAVITY * TO_PAD * TO_PAD) / 2) / TO_PAD;
    const start = (from.lean + 360) % 360;
    return { ...base, x, isFar: x < a + 66 * size, big: size * mix(hung, 1, soft(age, 0, TO_PAD)), y: y0 + vy * age + (GRAVITY * age * age) / 2, turn: mix(start > 180 ? start - 360 : start, 360, age / TO_PAD) };
  }
  if (t < up) { const press = Math.sin(((t - pad) / ON_PAD) * Math.PI); return { ...base, x: spot.x, y: spot.y + press * 6 * size, turn: 0, squash: press * 0.28 }; }
  if (t < wall) {
    const age = t - up;
    // height costs speed: quick off the pad, slow at the wall
    const q = soft((age / TO_WALL) ** 0.8, 0, 1);
    const points = isShort ? [[spot.x, spot.y], [lane[1] - 4, top - 4], [lane[1], (words.top + top) / 2], [lane[1] - 4, words.top - 16], [print.x, print.y]] : [[spot.x, spot.y], [mix(spot.x, print.x, 0.45), print.y - 46], [print.x, print.y]];
    const way = wayOf(points);
    const [x, y] = way.at(q * way.long);
    // it somersaults; above the words it is edge-on, and from there we look on its handle
    const steps = points.slice(1).map((p, n) => Math.hypot(p[0] - points[n][0], p[1] - points[n][1]));
    const swap = isShort ? Math.min(0.82, steps.slice(0, 3).reduce((sum, v) => sum + v, 0) / steps.reduce((sum, v) => sum + v, 0)) : 0.55;
    const isTop = q > swap;
    return { ...base, x, y, turn: print.turn * ramp(q, 0, swap) + (isTop ? mix(300, 360, soft(q, swap, 1)) : (300 * soft(q, 0, swap + 0.12)) / soft(swap, 0, swap + 0.12)), face: isTop ? "top" : "side", flat: isTop ? 0.12 + 0.88 * soft(q, swap - 0.02, swap + 0.2) : 1 - 0.88 * soft(q, swap - 0.22, swap + 0.02), big: mix(size, 1 + reach, soft(q, swap * 0.6, 1)), near: ramp(q, swap - 0.05, 1), lift: soft(age, 0, 14) };
  }
  if (t < off) {
    const pull = t < hit ? 1 + 0.3 * hump(t - wall, AIM - 2) - ramp(t, hit - 7, hit) ** 2 : 0;
    return { ...base, x: print.x, y: print.y, turn: print.turn, face: "top", big: 1 + reach * pull, near: 1, squash: 0.06 * hump(t - hit, ON_WALL), lift: Math.max(0, pull) };
  }
  // off the wall, down beside the words, into the row in front
  const place = ORDER.indexOf(i);
  const isLeft = print.x < 100;
  const inRow = rowOf(land, i);
  const age = Math.min(TO_GROUND, t - off);
  const q = soft((age / TO_GROUND) ** 1.25, 0, 1);
  const gate = isLeft ? lane[0] : lane[1];
  const points = isShort ? [[print.x, print.y], [gate, words.top - 6], [gate, (words.top + top) / 2], [gate, top + 6], [inRow.x, inRow.y]] : [[print.x, print.y], [mix(print.x, inRow.x, 0.5), print.y - 8], [inRow.x, inRow.y]];
  const way = wayOf(points);
  const [x, y] = way.at(q * way.long);
  const isTop = q < 0.2;
  const big = mix(1, size * 0.94, soft(q, 0, 0.6));
  if (t >= home) {
    const rest = t - home;
    // they applaud: when the object has landed a wave of jumps runs along the row
    const cheer = t - LANDED - 6 - place * 3;
    return { ...base, x: inRow.x, y: inRow.y - 11 * hump(cheer, 32), turn: settle(rest, 3, 36), squash: 0.05 * hump(rest, 18), big: size * 0.94, near: 1 };
  }
  return { ...base, x, y, turn: isTop ? print.turn : mix(print.turn, isLeft ? -360 : 360, soft(q, 0.2, 1)), face: isTop ? "top" : "side", flat: isTop ? 1 - 0.88 * soft(q, 0, 0.21) : 0.12 + 0.88 * soft(q, 0.18, 0.42), big, near: 1, lift: soft(age, 0, 14) * (1 - soft(q, 0.6, 1)) };
};
/** The stamps end up in a row in front, those from the left side on the left. */
const rowOf = ({ left, right, ground, isShort, a, b }: Land, i: number) => {
  const isLeft = printOf(i).x < 100;
  const same = ORDER.filter((q) => printOf(q).x < 100 === isLeft);
  const k = same.indexOf(i);
  const x = isShort ? (isLeft ? left + 16 + k * 27 : right - 16 - k * 27) : isLeft ? a + 74 + k * 24 : b - 78 - k * 24;
  return { x, y: ground + (isShort ? 13 + (k % 2) * 4 : 5) };
};
