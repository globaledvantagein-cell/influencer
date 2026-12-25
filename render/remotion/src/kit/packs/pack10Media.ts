import { EASE } from "../motion";
import { mix, pick, range } from "../vfxTools";
import type { Page } from "./pack10Page";
import { soft } from "./softMotion";

/**
 * Seventy years of data rain down, in the units of pack10Page.ts (0.35 per millimetre: every medium has its real size next
 * to the others, only the small cards and the stick of today are drawn bigger).
 * - With drag that grows with v² a fall is vt² / g * ln cosh(g t / vt): a punched card soon floats down at its slow final
 *   speed, a hard disk keeps getting faster.
 *   All of it is seen in slow motion, and the last stretch is slowed down once more, so that nothing hits the heap.
 * - Light sheets flutter: they swing to and fro and turn over while they fall. Heavy things only turn slowly.
 * - The heap is laid piece by piece: each one comes to rest on what is under it and leans as its ground slopes.
 */
export type Kind = "card" | "reel" | "floppy" | "disk" | "cassette" | "disc" | "video" | "drive" | "chip" | "stick";
type Body = { wide: number; tall: number; final: number; light: number }; // final speed at true speed; how much it flutters
export const BODIES: Record<Kind, Body> = {
  card: { wide: 65, tall: 29, final: 8, light: 1 }, reel: { wide: 74, tall: 74, final: 17, light: 0 }, floppy: { wide: 46, tall: 46, final: 10, light: 0.7 },
  disk: { wide: 32, tall: 33, final: 13, light: 0.3 }, cassette: { wide: 38, tall: 25, final: 14, light: 0.15 }, disc: { wide: 42, tall: 42, final: 10, light: 0.8 },
  video: { wide: 64, tall: 35, final: 16, light: 0 }, drive: { wide: 51, tall: 36, final: 18, light: 0 }, chip: { wide: 18, tall: 23, final: 11, light: 0.4 }, stick: { wide: 44, tall: 15, final: 13, light: 0 },
};
const SLOWED = 0.55; // share of the true speed
const GRAVITY = 1.1 * SLOWED * SLOWED;
const LANDING = 26; // ticks in which a piece loses its speed over the heap
export type Piece = { kind: Kind; x: number; y: number; lean: number; lands: number; lasts: number; way: [x: number, y: number][]; spin: number; flips: number; tone: number };
const fallen = (t: number, final: number) => ((final * final) / GRAVITY) * Math.log(Math.cosh((GRAVITY * t) / final));
const timeFor = (way: number, final: number) => (final / GRAVITY) * Math.acosh(Math.exp((way * GRAVITY) / (final * final)));

export const FROM = 190; // the first bits leave the heap
export const SAVED = 262;

type Lot = { kinds: Kind[]; from: number; to: number; floor: number; first: number; every: number; isLow: boolean; dish: number };
type Heap = { pieces: Piece[]; streams: [x: number, y: number][][]; stick: Piece };
const heaps: Record<string, Heap> = {};
export const heapOf = (page: Page): Heap => (heaps[`${page.isShort}${page.k}${page.top}`] ??= build(page));

const ERAS: Kind[] = ["card", "reel", "card", "floppy", "card", "video", "card", "cassette", "floppy", "disk", "card", "cassette", "drive", "disk", "floppy", "disc", "cassette", "disk", "video", "disc", "disk", "drive", "disc", "cassette", "chip", "disc", "chip"];
const build = (page: Page): Heap => {
  const { isShort } = page;
  const ceiling = isShort ? -150 : -120;
  // the words keep the middle free: what has to go further down passes at the edge of the page
  const edge = isShort ? 160 : 372;
  const words = isShort ? [page.y(196), 330] : [200, 322];
  const foot = page.y(190);
  const lots: Lot[] = isShort
    ? [{ kinds: ERAS, from: -58, to: 258, floor: 492, first: 58, every: 4.3, isLow: true, dish: 0.95 }, { kinds: ["card", "disk", "cassette", "disc", "chip", "chip"], from: -46, to: 246, floor: foot, first: 62, every: 15, isLow: false, dish: 1 }]
    : [{ kinds: ERAS.slice(0, 15), from: -250, to: 450, floor: 386, first: 60, every: 7, isLow: true, dish: 0.8 }, { kinds: [...ERAS.slice(2, 24), "chip", "chip"], from: -290, to: 490, floor: foot, first: 54, every: 4.6, isLow: false, dish: 1 }];
  const pieces = lots.flatMap(({ kinds, from, to, floor, first, every, isLow, dish }, l) => {
    const ground = new Float64Array(200); // height of the heap over the floor, one cell = (to - from + 80) / 200
    const cell = (to - from + 80) / 200;
    const at = (x: number) => Math.max(0, Math.min(199, Math.round((x - from + 40) / cell)));
    return kinds.map((kind, i): Piece => {
      const seed = l * 40 + i;
      const body = BODIES[kind];
      const side = i % 2 ? 1 : -1;
      // even spread by the golden ratio, kept off the object where the heap is at its foot
      const spread = (i * 0.618 + 0.21) % 1;
      const half = (to - from) / 2;
      const inner = isLow ? 0 : (isShort ? 72 : 112) * page.k + body.wide * 0.5;
      const middle = (from + to) / 2;
      const x = middle + side * mix(inner, Math.max(inner + 2, half - (isLow ? 0 : body.wide * 0.3)), spread ** dish);
      const reach = body.wide * 0.36;
      const [a, b] = [at(x - reach), at(x + reach)];
      const [left, right] = [ground[a], ground[b]];
      const slope = (Math.atan2(left - right, 2 * reach) * 180) / Math.PI;
      const lean = Math.max(-24, Math.min(24, slope * 0.7)) + (pick(seed, "mdLean") - 0.5) * 22;
      const rad = (Math.abs(lean) * Math.PI) / 180;
      const tall = body.tall * Math.cos(rad) + body.wide * Math.sin(rad);
      const under = (left + right + 2 * ground[at(x)]) / 4;
      const y = floor - under * 0.86 - tall / 2;
      const raised = isLow ? 0.46 : 0.5;
      for (let c = a; c <= b; c++) ground[c] = Math.max(ground[c], under * 0.86 + tall * raised);
      const span = body.wide * 0.42 + body.tall * 0.16;
      const lane = 100 + side * (edge + span);
      const start = isLow ? mix(100 + side * 116, lane, pick(seed, "mdStart")) : mix(x, 100 + side * (isShort ? 140 : 300), 0.35);
      // on a wide page the brand mark is in the upper right corner: there they come in from the side, below it
      const top = isShort || side < 0 ? ceiling : -34;
      const enters = top === ceiling ? start : Math.max(start, 560);
      const way: [number, number][] = isLow ? [[enters, top], [lane, words[0] - 30], [lane, words[1]], [x, y]] : [[enters, top], [x, y]];
      return { kind, x, y, lean, lands: first + i * every + pick(seed, "mdLand") * 2, lasts: timeFor(y - top, body.final * SLOWED) + LANDING / 2, way, spin: (pick(seed, "mdSpin") - 0.5) * mix(9, 4, body.light), flips: body.light * mix(0.07, 0.11, pick(seed, "mdFlip")), tone: seed };
    });
  });
  const top = isShort ? 330 : 322;
  const highest = Math.min(...pieces.filter((p) => p.way.length > 2 && Math.abs(p.x - 100) < 46).map((p) => p.y - BODIES[p.kind].tall * 0.3), isShort ? 440 : 360);
  const stick: Piece = { kind: "stick", x: 100, y: Math.max(top + 14, highest - 4), lean: -7, lands: 184, lasts: 40, way: [[100, top - 6], [100, Math.max(top + 14, highest - 4)]], spin: 0, flips: 0, tone: 0 };
  const streams = [-1, 1].map((side) => {
    const out = 100 + side * (isShort ? 166 : 402);
    const corners: [number, number][] = [[100 + side * 16, stick.y], [100 + side * (isShort ? 90 : 250), stick.y - 6], [out, stick.y - 26], [out, words[0] - 10], [100 + side * 104 * page.k, page.y(104)], [100 + side * 20, page.y(100)]];
    return smooth(corners, 60);
  });
  return { pieces, streams, stick };
};
/** A round way through the corners (Catmull-Rom), its points as far apart as the way is even. */
const smooth = (corners: [number, number][], count: number): [number, number][] => {
  const p = [corners[0], ...corners, corners[corners.length - 1]];
  const fine = range((corners.length - 1) * 24 + 1).map((i): [number, number] => {
    const at = Math.min(corners.length - 2, Math.floor(i / 24));
    const k = i / 24 - at;
    const mixed = (q: 0 | 1) => { const [a, b, c, d] = [p[at][q], p[at + 1][q], p[at + 2][q], p[at + 3][q]]; return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3); };
    return [mixed(0), mixed(1)];
  });
  const ways = [0];
  for (let i = 1; i < fine.length; i++) ways.push(ways[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  return range(count + 1).map((i) => { const want = (i / count) * ways[ways.length - 1]; const j = Math.max(1, ways.findIndex((w) => w >= want - 1e-6)); const k = (want - ways[j - 1]) / (ways[j] - ways[j - 1] || 1); return [mix(fine[j - 1][0], fine[j][0], k), mix(fine[j - 1][1], fine[j][1], k)]; });
};

/** Where a piece is while it falls and when it lies. `flip` = how it stands to the eye, -1..1. */
export const pieceAt = (piece: Piece, t: number) => {
  const { kind, way, lands, lasts, lean, spin, flips, tone } = piece;
  const body = BODIES[kind];
  // the last ticks last longer and longer: the piece settles instead of stopping dead
  const until = lands - t;
  const left = until > LANDING ? until - LANDING / 2 : (until * until) / (2 * LANDING);
  if (until > 0) {
    if (kind === "stick") { const k = soft(t, lands - lasts, lands); return { x: piece.x, y: mix(way[0][1], piece.y, k), turn: lean, flip: 1 }; }
    const y = way[0][1] + fallen(Math.max(0, lasts - LANDING / 2 - left), body.final * SLOWED);
    let i = 1;
    while (i < way.length - 1 && way[i][1] < y) i++;
    const [a, b] = [way[i - 1], way[i]];
    const k = Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1])));
    // on its last stretch it glides in: sideways first fast, then slower
    const x = mix(a[0], b[0], way.length > 2 && i === way.length - 1 ? 1 - (1 - k) ** 1.7 : k * k * (3 - 2 * k));
    // beside the words it keeps to its narrow lane
    const inLane = way.length > 2 ? soft(y, way[1][1] - 60, way[1][1]) * (1 - soft(y, way[2][1], way[2][1] + 60)) : 0;
    const swing = body.light * soft(left, 0, 34) * Math.sin(left * 0.1 + tone) * mix(15, 3, inLane);
    return { x: x + swing, y, turn: lean + spin * 24 * (1 - Math.exp(-left / 44)) + swing * 1.2, flip: Math.cos(left * flips * SLOWED * Math.PI) };
  }
  return { x: piece.x, y: piece.y, turn: lean, flip: 1 };
};

/** The bits: zeros and ones that leave the heap, run along both edges of the page and into the object. */
export const BITS = 34;
export const bitAt = (stream: [x: number, y: number][], i: number, t: number) => {
  const LASTS = 104;
  const age = t - FROM - i * (LASTS / BITS);
  if (age < 0) return null;
  const k = (age % LASTS) / LASTS;
  const at = EASE.inOut(k) * 0.55 + k * 0.45; // slow away from the heap, slow into the object
  const f = at * (stream.length - 1);
  const j = Math.min(stream.length - 2, Math.floor(f));
  const [a, b] = [stream[j], stream[j + 1]];
  const wide = Math.sin(Math.PI * k) * 5;
  const off = Math.sin(i * 2.4 + t * 0.05) * wide;
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: mix(a[0], b[0], f - j) - ((b[1] - a[1]) / far) * off, y: mix(a[1], b[1], f - j) + ((b[0] - a[0]) / far) * off, size: soft(k, 0, 0.14) * (1 - soft(k, 0.84, 1)), isOne: (i * 7 + (i >> 2)) % 3 === 0 };
};

/** Holes of a real card code: a letter is one hole in the zone (rows 12, 11, 0) and one in the digits 1 to 9. */
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const punchesOf = (words: string): [column: number, row: number][] => [...words].flatMap((letter, column): [number, number][] => {
  const n = LETTERS.indexOf(letter);
  if (n < 0) return [];
  const [zone, digit] = n < 9 ? [0, n + 1] : n < 18 ? [1, n - 8] : [2, n - 16];
  return [[column, zone], [column, digit + 2]];
});
