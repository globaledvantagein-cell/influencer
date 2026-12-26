import { between } from "../clock";
import { mix, range } from "../vfxTools";
import { clamp01, type P2, type Page, type Way, wayOf } from "./pack33Page";
import { rollOn, soft, soften } from "./softMotion";

/**
 * How the paper machine works, in pixels and ticks. Every start time comes out of the step before it:
 *   cart rolls over a switch -> gate opens -> marble runs down the track (a = 5/7 g sin(slope) - air) -> its weight tips a bell crank
 *   -> hammer hits the first domino -> the wave runs (each leans on the next, one freedom, impulse shared) -> the last one falls on a
 *   pedal -> a cord draws a pin -> the stamp drops and its rack turns the wheels -> the cart's bed tips, the form slides into the
 *   press -> a card comes out, slides down and its weight in the tray lifts the green arm.
 * All of it runs at about 0.7 of the true speed.
 */
const GRAVITY = 10; // px per tick², for a machine of this size
const [ROLLING, AIR] = [5 / 7, 0.0011];
type Table = { every: number; list: Float32Array };
const read = ({ every, list }: Table, t: number) => between(list, t * every);

/** Way of a marble along a track; `end` = when it is through. */
const rollDown = (track: Way): { run: Table; end: number } => {
  const [every, parts, out] = [4, 6, [0]];
  let [s, v, end] = [0, 0, 0];
  const dt = 1 / every / parts;
  for (let n = 0; n < 1600 && !end; n++) {
    for (let k = 0; k < parts; k++) {
      let i = Math.min(track.at.length - 2, Math.max(0, Math.floor((s / track.long) * (track.at.length - 1))));
      while (i > 0 && track.at[i] > s) i--;
      while (i < track.at.length - 2 && track.at[i + 1] < s) i++;
      const slope = (track.spots[i + 1][1] - track.spots[i][1]) / Math.max(1e-6, track.at[i + 1] - track.at[i]);
      v = Math.max(1.2, v + (GRAVITY * ROLLING * slope - AIR * v * v - 0.012 * v) * dt);
      s += v * dt;
    }
    if (s >= track.long) end = (n + 1) / every;
    out.push(Math.min(s, track.long));
  }
  return { run: { every, list: Float32Array.from(out) }, end };
};

export type Tile = { x: number; h: number; d: number }; // lower right edge, height, thickness
/** The wave of falling dominoes: h sin(a - b) = e cos b - d for each that leans on the next. */
const fallOf = (tiles: readonly Tile[], push: number) => {
  const all = (n: number, front: number) => {
    const out = new Float64Array(tiles.length);
    out[n] = front;
    for (let i = n - 1; i >= 0; i--) out[i] = out[i + 1] + Math.asin(Math.min(1, ((tiles[i + 1].x - tiles[i].x) * Math.cos(out[i + 1]) - tiles[i + 1].d) / tiles[i].h));
    return out;
  };
  const mass = tiles.map((q) => q.h * q.d);
  const heavy = tiles.map((q, i) => (mass[i] * (q.h ** 2 + q.d ** 2)) / 3);
  const lift = (n: number, a: Float64Array) => { let sum = 0; for (let i = Math.max(0, n - 8); i <= n; i++) sum += mass[i] * GRAVITY * 0.9 * ((tiles[i].h / 2) * Math.cos(a[i]) + (tiles[i].d / 2) * Math.sin(a[i])); return sum; };
  const [small, every, parts] = [1e-4, 4, 6];
  const shared = (n: number, a: Float64Array, b: Float64Array) => { let sum = 0; for (let i = Math.max(0, n - 8); i <= n; i++) sum += heavy[i] * ((b[i] - a[i]) / small) ** 2; return sum; };
  const frames: Float32Array[] = [];
  let [n, front, speed, end] = [0, 0, push, 0];
  for (let f = 0; f < 1200 && !end; f++) {
    frames.push(Float32Array.from(all(n, front)));
    for (let k = 0; k < parts && !end; k++) {
      const [a, b] = [all(n, front), all(n, front + small)];
      const force = -(lift(n, b) - lift(n, a)) / small;
      const together = shared(n, a, b);
      speed = Math.max(0.006, speed + (force * (force > 0 ? 0.85 : 1)) / together / every / parts);
      front += speed / every / parts;
      const next = tiles[n + 1];
      if (next && front >= Math.asin((next.x - tiles[n].x - next.d) / tiles[n].h)) { n++; front = 0; speed *= together / (together + heavy[n]); }
      else if (!next && front >= Math.PI / 2) { front = Math.PI / 2; end = (f + 1) / every; }
    }
  }
  frames.push(Float32Array.from(all(n, front)));
  return { frames, end, every };
};

export type Works = ReturnType<typeof worksOf>;
export const [ARM, HAMMER, SWING] = [60, 64, 0.66];
export const worksOf = (page: Page) => {
  const { isShort, H, low, words } = page;
  const floor = H - (isShort ? 62 : 34);
  const q = isShort ? Math.min(1.08, (floor - low) / 560) : Math.min(0.94, (floor - words.bottom) / 124);
  const left = Math.max(160, words.left);
  const Y = (v: number) => low + v * q;
  const dock: P2 = isShort ? [742, Y(250)] : [1424, 368];
  const rail: P2[] = isShort ? [[-90, Y(146)], dock] : [[-90, 218], dock];
  const railAt = (x: number) => mix(rail[0][1], dock[1], (x - rail[0][0]) / (dock[0] - rail[0][0]));
  const crank: P2 = isShort ? [150, floor - 118 * q] : [Math.min(150, left - 66), floor - 112 * q];
  const cup: P2 = [crank[0] - ARM * q, crank[1] - 12 * q];
  const gate: P2 = isShort ? [186, railAt(186) + 46 * q] : [216, railAt(216) + 44];
  const right = Math.min(690, page.x - 60);
  const deep = Math.min(490, words.top - 42);
  const track = wayOf(isShort
    ? [gate, [560, Y(290), 30], [668, Y(312), 44], [640, Y(364), 40], [300, Y(388), 30], [cup[0] + 6, Y(412), 30], cup]
    : [gate, [right - 80, 340, 30], [right + 30, 362, 48], [right, deep - 44, 40], [300, deep - 16, 60], [60, deep + 6, 60], [64, deep + 120, 60], [left - 40, deep + 190, 60], [left - 44, deep + 280, 60], [cup[0] - 2, deep + 330, 60], cup]);
  // dominoes: each a little higher than the last
  const start = crank[0] + (HAMMER * Math.sin(SWING * 0.8) + 15) * q;
  const last = isShort ? 588 : Math.max(1590, words.right - 84);
  const [h0, h1] = [80 * q, (isShort ? 118 : 100) * q];
  const count = isShort ? 10 : 27;
  const tiles: Tile[] = range(count).map((i) => { const h = h0 + ((h1 - h0) * i) / (count - 1); return { h, d: 17 * q, x: start + 17 * q + ((last - start - 17 * q) * (i + 0.004 * i * i)) / (count - 1 + 0.004 * (count - 1) ** 2) }; });
  const pedal: P2 = [Math.max(last + h1 + 26 * q, isShort ? 0 : words.right + 22 + 46 * q), floor];
  const press: P2 = isShort ? [936, Y(350)] : [1652, 438];
  const chute = wayOf(isShort ? [[dock[0] + 6, dock[1] - 30 * q], [dock[0] + 84 * q, dock[1] - 6 * q, 40], [press[0] - 20, press[1] - 14 * q]] : [[dock[0] + 6, dock[1] - 30 * q], [dock[0] + 84 * q, dock[1] - 8, 30], [press[0] - 16, press[1] - 14 * q]]);
  const tray: P2 = isShort ? [926, floor - 16 * q] : [1800, floor - 16 * q];
  const slideWay = wayOf(isShort
    ? [[press[0] + 26 * q, press[1] + 10 * q], [press[0] + 92 * q, press[1] + 62 * q, 50], [press[0] + 40 * q, press[1] + 112 * q, 36], [tray[0], tray[1] - 12 * q]]
    : [[press[0] + 26, press[1] + 10], [1816, press[1] + 100, 70], [1852, 600, 80], [1756, 760, 90], [1850, 910, 90], [tray[0], tray[1] - 12 * q]]);
  const latch: P2 = [dock[0] - 60 * q, dock[1] - 210 * q];
  const cord: P2[] = isShort
    ? [[pedal[0] - 46 * q, 0], [pedal[0] - 46 * q, dock[1] + 40 * q], [dock[0] - 96 * q, dock[1] - 30 * q], [dock[0] - 96 * q, latch[1]], latch]
    : [[pedal[0] - 46 * q, 0], [pedal[0] - 46 * q, dock[1] + 70], [dock[0] - 96 * q, dock[1] + 10], [dock[0] - 96 * q, latch[1]], latch];

  // the chain of causes
  const speed = isShort ? 6.4 : 12.4;
  const [from, long] = [isShort ? 10 : 24, dock[0]];
  const trip = isShort ? 130 : 236; // where the front wheel meets the switch
  const switched = Math.max(2, (trip - from) / speed);
  const marble = rollDown(track);
  const tipped = switched + 4 + marble.end;
  const hit = tipped + 9;
  const wave = fallOf(tiles, 0.24);
  const pressed = hit + wave.end - 4;
  const drops = pressed + 1;
  const stamped = drops + 12;
  const tips = stamped + 20;
  // the cart runs evenly and comes to rest against a soft buffer just before the stamp falls
  const docked = drops - 1;
  const slowing = Math.max(6, docked - (long - from) / speed); // ticks lost while braking
  const even = (long - from) / Math.max(1, docked - 13);
  const cartAt = (t: number) => long - even * rollOn(docked - Math.min(docked, Math.max(-12, t)), 13);
  const enters = tips + 17;
  const leaves = enters + 13;
  const lands = leaves + (isShort ? 27 : 40);
  const times = { switched, tipped, hit, drops, stamped, tips, enters, leaves, lands, docked };
  void slowing;
  return {
    q, floor, rail, railAt, dock, crank, cup, gate, track, tiles, pedal, press, chute, tray, slideWay, cord, latch, trip, times, cartAt,
    marbleAt: (t: number) => read(marble.run, t - switched - 4),
    crankAt: (t: number) => SWING * soften((t - tipped) / 15) ,
    tileAt: (t: number, i: number) => { const at = Math.min(wave.frames.length - 1, Math.max(0, (t - hit) * wave.every)); const a = Math.floor(at); const b = Math.min(wave.frames.length - 1, a + 1); return mix(wave.frames[a][i], wave.frames[b][i], at - a); },
    /** The stamp: 0 = up, 1 = on the paper. */
    stampAt: (t: number) => { const down = clamp01((t - drops) / 12); return Math.min(1, down * down * (2.2 - 1.2 * down)) * (1 - soft(t, stamped + 7, stamped + 36)); },
    /** How far the wheels have turned (radians of the smallest): a kick from the rack, then they run on slowly for ever. */
    wheelAt: (t: number) => { const age = rollOn(t - drops - 2, 7); return 0.03 * age + 3.4 * (1 - Math.exp(-age / 52)); },
    bedAt: (t: number) => soft(t, tips - 5, tips + 11) * (1 - soft(t, enters + 6, enters + 44)),
    formAt: (t: number) => { const p = clamp01((t - tips - 1) / (enters - tips)); return p * p * (1.35 - 0.35 * p); },
    cardAt: (t: number) => { const p = clamp01((t - leaves) / (lands - leaves)); return p * p * (3 - 2 * p) * 0.55 + (1 - (1 - p) ** 2.4) * 0.45 * soften(p * 2.5) ; },
  };
};
