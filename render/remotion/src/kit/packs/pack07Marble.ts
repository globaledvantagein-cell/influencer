import { mix, pick, ramp, range } from "../vfxTools";
import { soft } from "./softMotion";

/**
 * Marbled paint: drops of paint float on a bath of thick size, seen from above, and are drawn into patterns with a stylus and a
 * comb (Ebru). One unit = 3 pixels of a 1080 picture, time in frames.
 *  - Paint can not be squeezed together. A drop of radius r that falls at C makes room for itself: a point at the distance d
 *    moves out to sqrt(d^2 + r^2), so every ring keeps its area (Jaffer, "Mathematical Marbling", 2012).
 *  - A stylus drags the bath along: next to it as far as it moves, less and less to both sides, exp(-d / width).
 *  - The words stand in a drop of clear gall, which the marblers use to push the paint open. It is the last map, so no paint
 *    can ever run into them; a second one keeps the brand line free.
 */
export type Point = readonly [number, number];
export type Drop = { x: number; y: number; r: number; born: number; color: number };
type Oval = { x: number; y: number; a: number; b: number };
export type Comb = { x: number; y: number; half: number; high: number; from: number };
export type Bath = {
  flower: { x: number; y: number; r: number; up: number; down: number }; // up, down: how far it may reach towards the brand line and the words
  drops: Drop[]; // in the order of the maps, not of the time
  flowerFrom: number; // index of the first drop of the flower
  combs: Comb[];
  clear: Oval[];
};
export const PALETTE = ["#1F6FEB", "#FFC53D", "#FFF9EC", "#E23B32", "#17305E", "#8CC4FF", "#FFF9EC", "#22A06B"];

/** How far a drop has spread: it opens softly, then runs, then slower and slower. */
const spread = (drop: Drop, t: number) => { const age = t - drop.born; return age <= 0 ? 0 : drop.r * Math.sqrt(1 - Math.exp(-(age * age) / (age + 9) / 12)); };
export const FALLS = 24; // ticks a drop is seen before it touches the bath
export const LANDS = 6; // and fades into the spot it makes

const PETALS = 9;
const PULL = { first: 104, every: 9.5, lasts: 20, out: 30, wide: 9 };
export const COMBING = { first: 150, lasts: 58, rest: 16, tooth: 23, drags: 27 };
const smooth = (k: number) => { const u = Math.min(1, Math.max(0, k)); return u * u * (3 - 2 * u); };
/** Way of the stylus: `n` counts its strokes. It goes round once and swings out and in, one soft line that never stops. */
const wayOf = (n: number, { r, up, down }: Bath["flower"]) => {
  const angle = (n / (PETALS * 2)) * Math.PI * 2 - Math.PI / 2;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const most = Math.min(r * 1.3, (s < 0 ? up : down) / Math.max(0.05, Math.abs(s)));
  return { c, s, most, at: mix(r * 0.44, most, 0.5 - 0.5 * Math.cos(Math.max(0, n) * Math.PI)) };
};
/** The stylus draws lines from the middle out and, between them, from the rim in: a flower. Petals towards the words stay short. */
const strokeOf = (n: number, t: number, flower: Bath["flower"]) => {
  const k = ramp(t, PULL.first + n * PULL.every - 2, PULL.first + n * PULL.every + PULL.lasts - 2);
  const isOut = n % 2 === 0;
  const { c, s, most } = wayOf(n + 0.5, flower);
  const { r } = flower;
  return { k, isOut, c, s, drags: isOut ? Math.min(PULL.out, most - r) : -PULL.out * 0.85, at: isOut ? mix(r * 0.42, most, smooth(k)) : mix(most, r * 0.52, smooth(k)) };
};
export const stylusAt = ({ flower }: Bath, t: number) => {
  const n = (t - PULL.first) / PULL.every;
  const last = PETALS * 2;
  if (n < -2.5 || n > last + 2.5) return null;
  const { c, s, at } = wayOf(Math.min(last, Math.max(0, n)), flower);
  return { x: flower.x + c * at, y: flower.y + s * at, above: 1 - smooth((s + 0.75) / 0.7), lift: Math.max(1 - soft(n, -2.5, 0), soft(n, last, last + 2.5)) };
};
/** Where the comb is: there and back once; `lift` = 1 out of the bath. */
export const combAt = (comb: Comb, t: number) => {
  const age = t - comb.from;
  const { lasts, rest } = COMBING;
  const [go, back] = [smooth(ramp(age, 0, lasts)), smooth(ramp(age, lasts + rest, lasts * 2 + rest))];
  const isBack = age > lasts + rest * 0.5;
  const reach = comb.half + 26;
  return { go: comb.x - reach + go * reach * 2, back: comb.x + reach - back * reach * 2, isBack, isThere: age > -20 && age < lasts * 2 + rest + 24, x: isBack ? comb.x + reach - back * reach * 2 : comb.x - reach + go * reach * 2, lift: Math.max(soft(-age, 0, 20), soft(age, lasts * 2 + rest, lasts * 2 + rest + 24)) };
};

const pushed = (x: number, y: number, { x: cx, y: cy, a, b }: Oval): Point => {
  const [dx, dy] = [(x - cx) / a, (y - cy) / b];
  const k = Math.sqrt(1 + 1 / (dx * dx + dy * dy || 1e-9));
  return [cx + dx * a * k, cy + dy * b * k];
};
/** The rim of every drop at frame `t`, after all that happened to it. */
export const paintAt = (bath: Bath, t: number): { color: number; points: Point[] }[] => {
  const radii = bath.drops.map((drop) => spread(drop, t));
  const { flower, combs, clear } = bath;
  const strokes = range(PETALS * 2).map((n) => strokeOf(n, t, flower)).filter(({ k }) => k > 0);
  const combings = combs.map((comb) => ({ comb, ...combAt(comb, t) })).filter(({ comb }) => t > comb.from);
  return bath.drops.flatMap((drop, i) => {
    const r = radii[i];
    if (r <= 0.4) return [];
    const isFlower = i >= bath.flowerFrom;
    const count = Math.round(Math.min(220, 46 + drop.r * 1.1 + (isFlower ? 74 : 110) * (drop.r > 20 ? 1 : 0)));
    const points = range(count).map((n): Point => {
      const turn = (n / count) * Math.PI * 2;
      let [x, y] = [drop.x + r * Math.cos(turn), drop.y + r * Math.sin(turn)];
      for (let j = i + 1; j < radii.length; j++) {
        if (radii[j] <= 0) continue;
        const [dx, dy] = [x - bath.drops[j].x, y - bath.drops[j].y];
        const k = Math.sqrt(1 + (radii[j] * radii[j]) / (dx * dx + dy * dy || 1e-9));
        x = bath.drops[j].x + dx * k;
        y = bath.drops[j].y + dy * k;
      }
      if (isFlower) for (const { c, s, at, isOut, drags } of strokes) {
        const [dx, dy] = [x - flower.x, y - flower.y];
        const along = dx * c + dy * s;
        if (along <= 0) continue;
        const drag = drags * Math.exp(-Math.abs(dy * c - dx * s) / PULL.wide) * smooth((along - flower.r * 0.36) / 30) * smooth((flower.r * 1.42 - along) / 34) * smooth(((isOut ? at - along : along - at) + 14) / 46);
        x += c * drag;
        y += s * drag;
      }
      else for (const { comb, go, back } of combings) {
        const row = (y - comb.y + comb.high) / COMBING.tooth;
        const within = smooth((comb.high + 12 - Math.abs(y - comb.y)) / 16) * smooth((comb.half + 40 - Math.abs(x - comb.x)) / 30);
        // on the way back the teeth run between the lines they drew before
        const near = (shift: number) => (0.5 + 0.5 * Math.cos((row - shift) * Math.PI * 2)) ** 1.6;
        const x0 = x;
        x += within * COMBING.drags * near(0) * smooth((go - x0 + 8) / 48);
        x -= within * COMBING.drags * near(0.5) * smooth((x0 - back + 8) / 48) * (back < comb.x + comb.half + 25 ? 1 : 0);
      }
      // the bath is never quite still
      x += 1.3 * Math.sin(y / 31 + t / 24);
      y += 1.1 * Math.sin(x / 37 - t / 29);
      for (const oval of clear) [x, y] = pushed(x, y, oval);
      return [x, y];
    });
    return [{ color: drop.color, points }];
  });
};
/** Where a drop will touch the bath, seen after all maps that already happened: only the clear ovals can move it. */
export const landingOf = (bath: Bath, drop: Drop): Point => bath.clear.reduce<Point>(([x, y], oval) => pushed(x, y, oval), [drop.x, drop.y]);

/** Rings of `count` drops on one spot; together they reach out to `reach`. */
const ringsOn = (x: number, y: number, reach: number, count: number, from: number, every: number, colors: number): Drop[] => range(count).map((i) => ({ x, y, r: (reach / Math.sqrt(count)) * (i === count - 1 ? 1.15 : 1), born: from + i * every, color: (i + colors) % PALETTE.length }));
const sprinkle = (x: number, y: number, a: number, b: number, count: number, from: number, seed: number): Drop[] => range(count).map((i) => {
  const [turn, out] = [i * 2.39996 + seed, Math.sqrt((i + 0.6) / count)];
  return { x: x + Math.cos(turn) * out * a, y: y + Math.sin(turn) * out * b, r: mix(6, 13, pick(i + seed, "stone-r")), born: from + i * 3 + 4 * pick(i + seed, "stone-born"), color: [0, 1, 3, 5, 2, 7][i % 6] };
});
export const bathOf = (wide: number, high: number, object: { x: number; y: number; size: number }, words: { half: number; top: number; bottom: number }): Bath => {
  const isShort = high > wide;
  const text: Oval = { x: wide / 2, y: (words.top + words.bottom) / 2, a: words.half * 1.42, b: ((words.bottom - words.top) / 2) * 1.42 };
  const [x, y] = [object.x + object.size / 2, object.y + object.size * 0.5];
  const down = text.y - text.b * 0.4 - y;
  // the words push the flower up as well: this height comes to stand just below the brand line (or the top of a wide picture)
  const highest = text.y - Math.sqrt((text.y - (isShort ? 85 : 10)) ** 2 - text.b * text.b);
  const up = y - highest;
  const flower = { x, y, r: Math.min(isShort ? 118 : 86, down - 12, up - 12), up, down };
  if (isShort) {
    const low = text.y + 128;
    const base = [...ringsOn(wide / 2 - 62, low - 8, 104, 7, 44, 11, 3), ...ringsOn(wide / 2 + 66, low + 14, 100, 7, 49, 11, 0), ...sprinkle(wide / 2, low, 134, 92, 14, 112, 3)];
    return { flower, flowerFrom: base.length, drops: [...base, ...ringsOn(x, y, flower.r, 9, 4, 8, 4)], combs: [{ x: wide / 2, y: low + 58, half: wide / 2 - 10, high: 92, from: COMBING.first }], clear: [text, { x: wide / 2, y: 73, a: 118, b: 19 }] };
  }
  const base = [-1, 1].flatMap((way, i) => [...ringsOn(wide / 2 + way * 222, 158, 90, 8, 34 + i * 4, 8, 3 + i * 5), ...sprinkle(wide / 2 + way * 222, 158, 78, 66, 9, 98, 3 + i * 9)]);
  const comb = { half: 66, top: 62, end: words.top - 14 };
  return { flower, flowerFrom: base.length, drops: [...base, ...ringsOn(x, y, flower.r, 9, 4, 8, 4)], combs: [-1, 1].map((way, i) => ({ x: wide / 2 + way * 238, y: (comb.top + comb.end) / 2, half: comb.half, high: (comb.end - comb.top) / 2, from: COMBING.first + i * 10 })), clear: [text, { x: 553, y: 28, a: 96, b: 20 }] };
};
