import { mix, pick, ramp, range } from "../vfxTools";

/**
 * Rain on a misted window. Lengths in units of the object's board (1 unit = about 3 px on a Short), time in frames.
 *  - A drop sticks to the glass until its weight, which grows as r^3, beats the grip of its edge, which grows as r. Here
 *    that is at r = HOLDS. Above it the drop runs, the faster the bigger: speed = PULL * (r^2 - HOLDS^2).
 *  - A running drop swallows every bead it touches (volumes add up: r^3) and leaves small beads behind, so it gets lighter,
 *    slows down and sticks again until the next one hits it. It is drawn towards beads below it: that makes its way crooked.
 *  - It wipes the mist off its way. The mist comes back slowly, in about three seconds.
 *  - A finger that writes moves with the least jerk: s = 10 u^3 - 15 u^4 + 6 u^5 of each stroke. The water it pushes along
 *    gathers at the lower end of a stroke and runs down from there.
 */
const HOLDS = 4.7;
const PULL = 0.15;
const FASTEST = 7.5;
export type Glass = { left: number; right: number; top: number; bottom: number; words: readonly [number, number]; reach: number };
export type Bead = { id: number; x: number; y: number; r: number; speed: number };
export type Track = { at: number; x: number; y: number; r: number }[];
type Line = readonly (readonly [number, number])[];
type Stroke = { from: number; to: number; line: Line; wide: number; isWipe?: boolean };

const minimumJerk = (u: number) => u * u * u * (10 + u * (6 * u - 15));
/** The part of a stroke that is there at time `t`, and where the finger is. */
export const strokeAt = ({ from, to, line }: Stroke, t: number): (readonly [number, number])[] => {
  if (t <= from) return [];
  const long = line.slice(1).map(([x, y], i) => Math.hypot(x - line[i][0], y - line[i][1]));
  let left = minimumJerk(ramp(t, from, to)) * long.reduce((a, b) => a + b, 0);
  const out: (readonly [number, number])[] = [line[0]];
  for (let i = 0; i < long.length && left > 0; i++) {
    const k = Math.min(1, left / long[i]);
    out.push([mix(line[i][0], line[i + 1][0], k), mix(line[i][1], line[i + 1][1], k)]);
    left -= long[i];
  }
  return out;
};
/** A sun and a rising arrow, drawn with a finger: middle, size, first frame. */
const sunOf = (x: number, y: number, k: number, at: number): Stroke[] => [
  { from: at, to: at + 30, wide: 8.4 * k, line: range(33).map((i) => { const a = -1.7 + (i / 32) * 6.5; return [x + Math.cos(a) * 21 * k * (1 + i * 0.0018), y + Math.sin(a) * 20 * k] as const; }) },
  ...range(9).map((i) => { const a = -1.5 + (i / 9) * Math.PI * 2; const far = 46 + (i % 2) * 5; return { from: at + 31 + i * 6, to: at + 41 + i * 6, wide: 7.6 * k, line: [[x + Math.cos(a) * 31 * k, y + Math.sin(a) * 31 * k], [x + Math.cos(a + 0.05) * far * k, y + Math.sin(a + 0.05) * far * k]] as const }; }),
];
const arrowOf = (x: number, y: number, k: number, at: number): Stroke[] => [
  { from: at, to: at + 26, wide: 8.4 * k, line: [[-46, 34], [-22, 8], [-6, 22], [40, -34]].map(([a, b]) => [x + a * k, y + b * k] as const) },
  { from: at + 30, to: at + 46, wide: 8.4 * k, line: [[15, -35], [41, -36], [42, -9]].map(([a, b]) => [x + a * k, y + b * k] as const) },
];
/** Everything that is wiped or drawn on the glass: first the place for the words is wiped free, then the finger draws. */
export const strokesOf = (glass: Glass, isShort: boolean): Stroke[] => {
  const [top, end] = glass.words;
  const ROWS = 2;
  const wide = (end - top) / ROWS + 9;
  const [l, r] = [glass.left - 34, glass.right + 34];
  const wipes = range(ROWS).map((i): Stroke => { const y = top + ((i + 0.5) * (end - top)) / ROWS; return { from: 1 + i * 6, to: 21 + i * 7, wide, isWipe: true, line: i % 2 ? [[r, y - 2], [100, y + 2], [l, y]] : [[l, y + 1], [100, y - 2], [r, y + 1]] }; });
  const y = isShort ? (end + glass.bottom) / 2 + 2 : 92;
  const k = isShort ? Math.min(1.25, (glass.bottom - end) / 130) : 1.25;
  const away = isShort ? (glass.right - glass.left) * 0.25 : 232;
  return [...wipes, ...sunOf(100 - away, y, k, 62), ...arrowOf(100 + away, y, k, 152)];
};
/** The part of a way that a drop went between `from` and `to` ticks ago, with both ends exactly there. */
export const partOf = (track: Track, t: number, from: number, to: number) => {
  const [a, b] = [Math.max(track[0].at, t - to), Math.min(track[track.length - 1].at, t - from)];
  if (b <= a) return [];
  const at = (when: number) => { const i = Math.min(track.length - 2, Math.max(0, track.filter((p) => p.at <= when).length - 1)); const [p, q] = [track[i], track[i + 1]]; const k = Math.min(1, (when - p.at) / (q.at - p.at || 1)); return [mix(p.x, q.x, k), mix(p.y, q.y, k)] as const; };
  return [at(a), ...track.filter((p) => p.at > a && p.at < b).map(({ x, y }) => [x, y] as const), at(b)];
};
/** The upper edge of the wiped place is lower at its ends, so water that reaches it runs along it to the sides. */
export const edgeAt = (glass: Glass, x: number) => glass.words[0] - 5 + 11 * Math.min(1.2, Math.abs(x - 100) / glass.reach) ** 2;

type Rain = { frames: Bead[][]; tracks: Track[]; beads: (Omit<Bead, "id"> & { id?: number; born?: number; isRunning: boolean; way: number; next: number; track?: Track })[]; hits: number; count: number };
const windows = new Map<string, Rain>();
/** All beads in frame `t`, and the ways of the drops that ran. Worked out frame by frame from the first one and kept. */
export const rainOn = (glass: Glass, isShort: boolean, t: number) => {
  const key = Object.values(glass).join();
  if (!windows.has(key)) windows.set(key, { frames: [], tracks: [], beads: [], hits: 0, count: 0 });
  const rain = windows.get(key) as Rain;
  const strokes = strokesOf(glass, isShort);
  const [wide, high] = [glass.right - glass.left, glass.bottom - glass.top];
  const isWords = (x: number, y: number) => Math.abs(x - 100) < glass.reach && y > edgeAt(glass, x) - 2 && y < glass.words[1] + 4;
  while (rain.frames.length <= Math.ceil(t)) {
    const f = rain.frames.length;
    // new drops hit the glass: many small ones, few that are big enough to run soon
    const often = (wide * high * mix(0.15, 1, ramp(f, 4, 60))) / 56000;
    for (let n = pick(f, "rain-more") < often % 1 ? -1 : 0; n < Math.floor(often); n++) {
      const seed = rain.hits++;
      const [x, y] = [glass.left + pick(seed, "rain-x") * wide, glass.top + pick(seed, "rain-y") * high];
      if (isWords(x, y)) continue;
      const r = pick(seed, "rain-big") > 0.94 ? mix(3.8, 6.6, pick(seed, "rain-r")) : 0.9 + 2.6 * pick(seed, "rain-r") ** 2.2;
      const hit = rain.beads.find((b) => Math.hypot(b.x - x, b.y - y) < (b.r + r) * 1.1);
      if (hit) hit.r = Math.cbrt(hit.r ** 3 + r ** 3); // two drops that touch are one drop
      else rain.beads.push({ x, y, r, speed: 0, isRunning: false, way: seed, next: 0 });
    }
    // the finger pushes beads away; at the end of a stroke its water gathers in one drop at the lowest point
    for (const stroke of strokes) {
      if (f < stroke.from || f > stroke.to + 1) continue;
      const path = strokeAt(stroke, f);
      const [x, y] = path[path.length - 1] ?? stroke.line[0];
      rain.beads = rain.beads.filter((b) => Math.hypot(b.x - x, b.y - y) > stroke.wide * (stroke.isWipe ? 0.62 : 0.55));
      if (f === stroke.to + 1 && !stroke.isWipe) {
        const low = stroke.line.reduce((a, b) => (b[1] > a[1] ? b : a));
        rain.beads.push({ x: low[0], y: low[1] + stroke.wide * 0.4, r: 3 + 2.6 * pick(f, "finger-drop"), speed: 0, isRunning: false, way: f, next: 0 });
      }
    }
    const eaten = new Set<Rain["beads"][number]>();
    const left: Rain["beads"] = [];
    for (const drop of rain.beads) {
      if (eaten.has(drop)) continue;
      if (!drop.isRunning && drop.r > HOLDS) { drop.isRunning = true; drop.track = [{ at: f, x: drop.x, y: drop.y, r: drop.r }]; rain.tracks.push(drop.track); drop.next = drop.y + 8; }
      if (!drop.isRunning) continue;
      drop.speed += (Math.min(FASTEST, PULL * Math.max(0, drop.r ** 2 - (HOLDS * 0.9) ** 2) + 0.25) - drop.speed) * 0.14;
      const bait = rain.beads.find((b) => b !== drop && !b.isRunning && !eaten.has(b) && b.y > drop.y && b.y < drop.y + 16 && Math.abs(b.x - drop.x) < 8);
      const drawn = bait ? Math.sign(bait.x - drop.x) * Math.min(0.5, Math.abs(bait.x - drop.x) * 0.12) : 0;
      drop.x += drop.speed * (0.32 * Math.sin(drop.y / 15 + drop.way) * Math.sin(drop.y / 37 + drop.way * 2.3) + drawn);
      const isAbove = Math.abs(drop.x - 100) < glass.reach && drop.y < glass.words[1];
      const y = drop.y + drop.speed;
      if (isAbove && y > edgeAt(glass, drop.x) - drop.r) {
        // along the edge of the wiped place, downhill to the side
        const side = Math.sign(drop.x - 100) || 1;
        drop.x += side * Math.max(1.5, drop.speed * 0.8);
        drop.y = edgeAt(glass, drop.x) - drop.r;
      } else drop.y = y;
      drop.x = Math.max(glass.left + 3, Math.min(glass.right - 3, drop.x));
      for (const b of rain.beads) {
        if (b === drop || eaten.has(b) || Math.abs(b.y - drop.y) > 12 || Math.hypot(b.x - drop.x, b.y - drop.y) > drop.r * 0.95 + b.r) continue;
        if (b.isRunning && b.r > drop.r) continue;
        eaten.add(b);
        drop.r = Math.min(9.4, Math.cbrt(drop.r ** 3 + b.r ** 3));
      }
      if (drop.y > drop.next) {
        const r = mix(0.7, 1.9, pick(f + drop.way * 7, "left-r"));
        left.push({ x: drop.x + (pick(f + drop.way * 7, "left-x") - 0.5) * 2.4, y: drop.y - drop.r * 2.2, r, speed: 0, isRunning: false, way: f, next: 0 });
        drop.r = Math.cbrt(Math.max(1, drop.r ** 3 - r ** 3 * 1.6)); // the bead, and the thin film on the way
        drop.next = drop.y + mix(5, 15, pick(f + drop.way * 3, "left-gap"));
      }
      drop.track?.push({ at: f, x: drop.x, y: drop.y, r: drop.r });
      if (drop.r < HOLDS * 0.86) { drop.isRunning = false; drop.speed = 0; }
    }
    rain.beads = [...rain.beads, ...left].filter((b) => !eaten.has(b) && b.y < glass.bottom + 12);
    const spare = rain.beads.length - (wide * high) / 680; // the oldest small beads dry up
    if (spare > 0) { let n = spare; rain.beads = rain.beads.filter((b) => b.r > 2 || n-- <= 0); }
    // a drop that has just come swells up on the glass, it is not there at once
    rain.frames.push(rain.beads.map((b) => { b.id ??= rain.count++; b.born ??= f; const k = ramp(f, b.born - 1, b.born + 7); return { id: b.id, x: b.x, y: b.y, r: b.r * k * (2 - k), speed: b.speed }; }));
  }
  const [now, next, k] = [rain.frames[Math.floor(t)], rain.frames[Math.ceil(t)], t % 1];
  if (k === 0) return { beads: now, tracks: rain.tracks };
  const later = new Map(next.map((b) => [b.id, b]));
  return { beads: now.map((a) => { const b = later.get(a.id); return b ? { id: a.id, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), r: mix(a.r, b.r, k), speed: mix(a.speed, b.speed, k) } : a; }), tracks: rain.tracks };
};
