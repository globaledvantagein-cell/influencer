import { createContext } from "react";
/**
 * Where a scene's object and words stand, worked out before anything is drawn: a scene is one centred column (object,
 * gap, words) in the safe box of its format, scaled by FitBox. Effects behind the scene use it to stay away from the
 * words, and to know where the object is. All in pixels of the picture.
 */
export type SceneZone = {
  text: { half: number; top: number; bottom: number }; // half the width of the words round the middle, with a margin
  object: { x: number; y: number; size: number }; // upper left corner of the 200 x 200 artboard, and how big it is
};
/** The safe box of Stage: middle, height, width, and how much FitBox may enlarge a small column. */
const BOX = { short: { middle: 830, high: 1060, wide: 920, grow: 1 }, long: { middle: 530, high: 760, wide: 1600, grow: 1.5 } };
/** Widths of Barlow Condensed Bold in hundredths of the letter size, read from the font file. */
const LETTERS: [number, string][] = [
  [17, "'"],
  [19, "|’"],
  [21, ",l"],
  [22, ".`ij·"],
  [23, ";I"],
  [28, "!1:"],
  [29, "t"],
  [30, "f"],
  [31, "()"],
  [32, "r"],
  [33, "-"],
  [34, "[]{}"],
  [35, "\"“”„"],
  [36, "*"],
  [37, "z"],
  [38, "–"],
  [41, "/7Z\\s"],
  [42, "F^_y"],
  [43, "Lc"],
  [44, "$+235689<=>?ESbdegovxäö"],
  [45, "0Jahknpquü"],
  [46, "CQß"],
  [47, "BGOPRTXYÖ"],
  [48, "4ADHUÄÜ"],
  [49, "KV~"],
  [50, "€"],
  [51, "N"],
  [55, "M"],
  [59, "—"],
  [60, "&"],
  [61, "w"],
  [62, "#"],
  [68, "m"],
  [69, "W"],
  [71, "…"],
  [76, "@"],
  [77, "%"],
];
const widthOf = (word: string) => [...word].reduce((sum, c) => sum + (LETTERS.find(([, list]) => list.includes(c))?.[0] ?? 50) / 100 - 0.005, 0);
const MARGIN = 30;

/**
 * The words of a headline line by line: as few lines as fit into `maxWidth`, all about equally long, so that no word stands
 * alone at the end. Measured with the font's own widths, the same on every machine.
 */
export const breakLines = (text: string, size: number, maxWidth: number): string[][] => {
  const words = text.split(/\s+/).filter(Boolean);
  const long = words.map((word) => widthOf(word.replace(/\*/g, "")) * size);
  const widthFrom = (from: number, to: number) => { let sum = (to - from - 1) * 0.24 * size; for (let i = from; i < to; i++) sum += long[i]; return sum; };
  let [least, line] = [1, 0];
  long.forEach((w) => { const next = line ? line + 0.24 * size + w : w; if (next > maxWidth && line) { least++; line = w; } else line = next; });
  // best[n][i]: the most even way to set the first i words in n lines
  type Way = { cost: number; from: number };
  const best: Way[][] = [words.map(() => ({ cost: Infinity, from: 0 }))];
  best[0] = [{ cost: 0, from: 0 }, ...best[0]];
  for (let n = 1; n <= least; n++) {
    best[n] = range(words.length + 1).map((to) => {
      let way: Way = { cost: Infinity, from: 0 };
      for (let from = 0; from < to; from++) {
        const w = widthFrom(from, to);
        const cost = best[n - 1][from].cost + w * w + (w > maxWidth && to - from > 1 ? 1e9 : 0);
        if (cost < way.cost) way = { cost, from };
      }
      return way;
    });
  }
  const lines: string[][] = [];
  for (let [n, to] = [least, words.length]; n > 0 && to > 0; n--) { const { from } = best[n][to]; lines.unshift(words.slice(from, to)); to = from; }
  return lines;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Width and number of the lines of a headline. */
const wrap = (text: string, size: number, maxWidth: number) => {
  const lines = breakLines(text, size, maxWidth);
  const wide = Math.max(0, ...lines.map((words) => words.reduce((sum, word) => sum + widthOf(word.replace(/\*/g, "")) * size, (words.length - 1) * 0.24 * size)));
  return { wide: Math.min(maxWidth, wide), lines: Math.max(1, lines.length) };
};
/** Where the words and the object of the running scene really stand, measured from the page (FitBox). Null before that. */
export const ZoneContext = createContext<SceneZone | null>(null);
/** A column of `FitBox` as it lies on the page. `hero` = the box with the object, `words` = everything else. All in px of the unscaled column. */
type Box = { left: number; top: number; wide: number; high: number };
export const placeZone = (isLong: boolean, column: { wide: number; high: number; fit: number; gap: number; hero?: Box; words: Box[] }): SceneZone => {
  const box = BOX[isLong ? "long" : "short"];
  const [middleX, { fit, hero, words }] = [isLong ? 960 : 540, column];
  const xOf = (x: number) => middleX + (x - column.wide / 2) * fit;
  const yOf = (y: number) => box.middle + (y - column.high / 2) * fit;
  const top = Math.min(...words.map((w) => w.top));
  const bottom = Math.max(...words.map((w) => w.top + w.high));
  const half = Math.max(...words.map((w) => Math.max(column.wide / 2 - w.left, w.left + w.wide - column.wide / 2)));
  return {
    text: { half: half * fit + MARGIN, top: yOf(top) - (hero && hero.top < top ? column.gap * 0.5 * fit : MARGIN), bottom: yOf(bottom) + MARGIN * 0.6 },
    object: hero ? { x: xOf(hero.left), y: yOf(hero.top), size: hero.wide * fit } : { x: middleX - 200, y: box.middle - box.high / 2, size: 400 },
  };
};
export const deriveZone = (format: "short" | "long", column: { object: number; gap: number; text: string; size: number; maxWidth: number; below: number } | null): SceneZone => {
  const box = BOX[format];
  // a column that is not known in detail: as if it filled its box
  if (!column) return { text: { half: box.wide / 2 + 24, top: box.middle - box.high * 0.2, bottom: box.middle + box.high / 2 + 10 }, object: { x: 540 * (format === "long" ? 16 / 9 : 1) - 200, y: box.middle - box.high / 2, size: 400 } };
  const { wide, lines } = wrap(column.text, column.size, column.maxWidth);
  const words = lines * column.size * 1.02;
  const high = column.object * 1.04 + column.gap + words + column.below;
  const fit = Math.min(box.grow, box.wide / Math.max(wide, column.object), box.high / high);
  const top = box.middle - (high * fit) / 2;
  const middleX = format === "long" ? 960 : 540;
  return {
    text: { half: Math.min(box.wide / 2 + 24, (wide * fit) / 2 + MARGIN), top: top + (column.object * 1.04 + column.gap * 0.5) * fit, bottom: top + high * fit + MARGIN * 0.6 },
    object: { x: middleX - (column.object * fit) / 2, y: top, size: column.object * fit },
  };
};
