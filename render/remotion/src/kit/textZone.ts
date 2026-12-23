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

/** Width and number of the lines, words wrapped as the browser does it. */
const wrap = (text: string, size: number, maxWidth: number) => {
  let [wide, line, lines] = [0, 0, 1];
  for (const word of text.replace(/\*/g, "").split(/\s+/).filter(Boolean)) {
    const long = widthOf(word) * size;
    const next = line ? line + 0.24 * size + long : long;
    if (next > maxWidth && line) { lines++; line = long; } else line = next;
    wide = Math.max(wide, line);
  }
  return { wide: Math.min(maxWidth, wide), lines };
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
