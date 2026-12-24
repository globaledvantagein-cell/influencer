import { minJerk } from "../objectStyle";
import { mix, pick, ramp, range } from "../vfxTools";
import { along, type Key } from "./pack18Bees";
import type { Page } from "./pack10Page";
import type { Dot } from "./pack18Shapes";

/**
 * Fireflies that find one common beat, in units of pack10Page.ts.
 *  - Each one is a clock of its own that flashes about every 1.7 seconds, no two at the same speed (spread 5 %).
 *  - Each sees the others and pulls its clock a little towards theirs: d phase / dt = own speed + K / N * sum of
 *    sin(other - own) (Kuramoto 1975; the way the fireflies of the Smoky Mountains and of Thailand fall into step). Below a
 *    certain K nothing happens. Here K rises while they gather, so the disorder turns into one pulse within some beats.
 *  - A flash comes up in a tenth of a second and dies away three times slower. While it shines the insect flies upwards.
 *  - In a big swarm the flash runs through the crowd as a wave; round the object it climbs from below to the top.
 */
export const COUNT = 38;
const RING = 20; // so many sit down round the object
const LAMP = 5; // and so many move into the old lantern
const FRAMES = 1200;
const PERIOD = 51;
let clocks: Float32Array[] | null = null;
const clocksOf = () => {
  if (clocks) return clocks;
  const phases = range(COUNT).map((i) => pick(i, "firefly-phase") * Math.PI * 2);
  const speeds = range(COUNT).map((i) => ((Math.PI * 2) / PERIOD) * mix(0.95, 1.05, pick(i, "firefly-speed")));
  const out = range(COUNT).map(() => new Float32Array(FRAMES));
  for (let f = 0; f < FRAMES; f++) {
    const pull = 0.075 * ramp(f, 130, 215);
    // the sum over all others follows from the mean of their directions
    const [mx, my] = [phases.reduce((sum, p) => sum + Math.cos(p), 0) / COUNT, phases.reduce((sum, p) => sum + Math.sin(p), 0) / COUNT];
    phases.forEach((p, i) => { out[i][f] = p; phases[i] = p + speeds[i] + pull * (my * Math.cos(p) - mx * Math.sin(p)); });
  }
  clocks = out;
  return out;
};
/** Light of a firefly, 0..1; `late` = frames by which the wave reaches it later. */
export const lightOf = (i: number, t: number, late = 0) => {
  const f = Math.min(FRAMES - 1, Math.max(0, t - late));
  const turn = clocksOf()[i][Math.floor(f)] / (Math.PI * 2);
  const u = turn - Math.floor(turn);
  return u < 0.07 ? minJerk(u / 0.07) : Math.exp(-(u - 0.07) / 0.17);
};
/** How well they agree, 0..1, and the light of the whole swarm. */
export const harmonyAt = (t: number) => { const f = Math.min(FRAMES - 1, Math.max(0, Math.floor(t))); const all = clocksOf(); const sum = all.reduce(([x, y], c) => [x + Math.cos(c[f]), y + Math.sin(c[f])], [0, 0]); return Math.hypot(...sum) / COUNT; };
export const swarmLightAt = (t: number) => range(RING).reduce((sum, i) => sum + lightOf(i, t, 4), 0) / RING;

export type Night = { lamp: Dot; owl: Dot; post: number; ground: number; hills: number };
export const nightOf = (isShort: boolean): Night => isShort ? { lamp: [176, 505], owl: [-34, 430], post: 512, ground: 470, hills: 392 } : { lamp: [392, 398], owl: [-268, 330], post: 402, ground: 378, hills: 334 };
/** Seats round the object: a soft square, a bit wider than its board. */
const seatOf = (i: number): { at: Dot; high: number } => {
  const a = ((i + 0.5) / RING) * Math.PI * 2 + Math.PI / 2;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const r = (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (-1 / 3.4);
  return { at: [98 + c * r * 101 + (pick(i, "seat") - 0.5) * 6, 97 + s * r * 86], high: (1 - s) / 2 };
};
export const LIT = { lamp: 150, ring: 205 };
export type Fly = { i: number; x: number; y: number; light: number; way: 1 | -1; k: number; isSitting: boolean; isAtObject: boolean };
export const firefliesAt = (page: Page, t: number): Fly[] => {
  const night = nightOf(page.isShort);
  const [left, right] = page.isShort ? [-74, 274] : [-330, 530];
  const [top, low] = page.isShort ? [372, 500] : [322, 394];
  return range(COUNT).flatMap((i): Fly[] => {
    const own = (what: string) => pick(i, `firefly-${what}`);
    const born = 14 + own("born") * 50;
    if (t < born) return [];
    const isRing = i < RING;
    const isLamp = !isRing && i < RING + LAMP;
    const late = isRing ? 9 * seatOf(i).high : 0;
    const light = lightOf(i, t, late * ramp(t, 200, 240));
    // wandering: two slow swings of different length, up and down more slowly; it rises while it shines
    const home: Dot = [mix(left, right, (i * 0.618) % 1), mix(top, low, own("home"))];
    const wander = (u: number): Dot => [home[0] + 24 * Math.sin(u / mix(27, 41, own("wx")) + i) + 9 * Math.sin(u / 11 + i * 2), home[1] + 10 * Math.sin(u / mix(19, 31, own("wy")) + i * 3) + 5 * Math.sin(u / 8.3 + i) - 5 * lightOf(i, u)];
    const up = 1 - minJerk(ramp(t, born, born + 24));
    let at = wander(t);
    let isSitting = false;
    let isAtObject = false;
    let from = (u: number) => wander(u);
    if (isRing) {
      const seat = seatOf(i).at;
      const go = 96 + i * 3.1 + own("go") * 14;
      const side = seat[0] < 98 ? -1 : 1;
      const start = wander(go);
      const land = go + (page.isShort ? 74 : 62);
      const [sx, sy] = [page.x(seat[0]), page.y(seat[1])];
      const keys: Key[] = page.isShort
        ? [[go, ...start], [go + 22, 100 + side * 171, 344], [go + 40, 100 + side * 172, 206], [go + 58, sx + side * 22, sy + 16], [land, sx, sy]]
        : [[go, ...start], [go + 24, 100 + side * 420 * mix(0.55, 0.95, own("arc")), 262], [go + 44, 100 + side * 190, page.y(120)], [land, sx, sy]];
      const calm = 1 - ramp(t, land - 16, land);
      from = (u) => { const [x, y] = along(keys, u); return [x + Math.sin(u / 6.1 + i) * 3 * calm * ramp(u, go, go + 10), y + Math.sin(u / 4.7 + i * 2) * 2.6 * calm * ramp(u, go, go + 10)]; };
      if (t > go) at = from(t);
      isSitting = t >= land;
      isAtObject = t > go + (page.isShort ? 41 : 45);
    } else if (isLamp) {
      const go = 84 + (i - RING) * 11;
      const [lx, ly] = night.lamp;
      const [hx, hy] = [lx + Math.sin(t / 13 + i * 2.1) * 5.5, ly - 25 + Math.cos(t / 10 + i * 1.7) * 7];
      const keys: Key[] = [[go, ...wander(go)], [go + 26, lx + (i % 2 ? 26 : -26), ly - 66], [go + 38, lx, ly - 46], [go + 48, lx, ly - 27]];
      if (t > go) at = along(keys, t);
      if (t > go + 48) at = [mix(lx, hx, ramp(t, go + 48, go + 62)), mix(ly - 27, hy, ramp(t, go + 48, go + 62))];
      from = () => at;
    }
    const before = isSitting ? at : from(t - 2);
    const k = isLamp && t > 84 + (i - RING) * 11 + 40 ? 0.6 : 1;
    return [{ i, x: at[0], y: at[1] + up * 26, light: light * (1 - up), way: isSitting ? (at[0] < 98 ? 1 : -1) : at[0] >= before[0] ? 1 : -1, k, isSitting, isAtObject }];
  });
};
/** The lantern: the glass is pushed up to let them in, then it burns with their light. */
export const lampAt = (t: number) => ({ up: 9 * minJerk(ramp(t, 92, 106)) * (1 - minJerk(ramp(t, 176, 192))), light: ramp(t, 112, 190) * (0.62 + 0.38 * range(LAMP).reduce((sum, i) => sum + lightOf(RING + i, t), 0) / LAMP) });
/** The owl looks after them: the head turns in quick steps and rests in between, as owls do. */
export const owlAt = (t: number) => {
  const looks: [number, number][] = [[0, 0], [58, -0.7], [96, 0.9], [150, 0.2], [196, 1], [262, -0.2], [330, 0.8], [400, 0]];
  const u = t % 440;
  const n = looks.reduce((last, [from], i) => (from <= u ? i : last), 0);
  const turn = mix(looks[Math.max(0, n - 1)][1], looks[n][1], minJerk(ramp(u, looks[n][0], looks[n][0] + 7)));
  const blink = [74, 168, 240, 306, 380].reduce((shut, at) => Math.max(shut, 1 - Math.abs(u - at) / 3.5), 0);
  return { turn, blink, puff: Math.sin(t / 17) };
};
