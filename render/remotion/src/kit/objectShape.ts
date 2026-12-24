import codes from "./objectShapes.json";

/**
 * The shape and the colours of an object as a grid of 50 × 50 cells, for effects that touch it: a cloth lies on its
 * outline, grains fly to its colours. Measured from the drawings two seconds after they appear by
 * tools/buildObjectShapes.mjs; run that again after adding objects. An object it does not know yet counts as a disc.
 */
export const GRID = 50;
export const CELL = 200 / GRID; // artboard units
export const TONES = ["none", "#141414", "#FFFFFF", "#DDE3EE", "#9AA3B2", "#1F6FEB", "#1554C0", "#6FA3F7", "#CFE0FB", "#FFC53D", "#E0A211", "#FFE08A", "#DD1F26", "#A8141A", "#22A05A", "#17804A"];
const RUN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const CODES: Record<string, string> = codes;

export type ObjectShape = {
  tones: Uint8Array; // colour number per cell, row by row, 0 = nothing there
  top: Float64Array; // per column: height of its highest point, 200 = empty column
};
const known: Record<string, ObjectShape> = {};
const read = (name: string): ObjectShape => {
  const said = CODES[name];
  const code = said?.startsWith("=") ? CODES[said.slice(1)] : said;
  const tones = new Uint8Array(GRID * GRID);
  if (code) {
    for (let i = 0, at = 0; i < code.length; i += 2) { const run = RUN.indexOf(code[i + 1]) + 1; tones.fill(parseInt(code[i], 16), at, at + run); at += run; }
  } else for (let i = 0; i < tones.length; i++) if (Math.hypot((i % GRID) - 24.5, Math.floor(i / GRID) - 25) < 20) tones[i] = 5;
  const top = new Float64Array(GRID).fill(200);
  for (let i = tones.length - 1; i >= 0; i--) if (tones[i]) top[i % GRID] = Math.floor(i / GRID) * CELL;
  return { tones, top };
};
export const shapeOf = (name: string) => (known[name] ??= read(name));
