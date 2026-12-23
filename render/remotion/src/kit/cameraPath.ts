/** A slow camera for pictures that repeat: places in time joined to one smooth closed curve. */
export type ViewKey = { f: number; x: number; y: number; zoom: number };

const mod = (v: number, n: number) => ((v % n) + n) % n;

/** The view at frame `f`: never overshoots a key and has no jerk at the seam (monotone cubic, Fritsch and Carlson 1980). */
export const viewAlong = (keys: ViewKey[], loop: number, f: number) => {
  const q = mod(f, loop);
  const n = keys.length;
  const at = (i: number) => keys[mod(i, n)].f + Math.floor(i / n) * loop;
  let i = 0;
  while (at(i + 1) <= q) i++;
  const len = at(i + 1) - at(i);
  const p = (q - at(i)) / len;
  const through = (get: (k: ViewKey) => number) => {
    const val = (j: number) => get(keys[mod(j, n)]);
    const rate = (j: number) => (val(j + 1) - val(j)) / (at(j + 1) - at(j));
    const slope = (j: number) => { const [a, b] = [rate(j - 1), rate(j)]; if (a * b <= 0) return 0; const [h, g] = [at(j) - at(j - 1), at(j + 1) - at(j)]; return (3 * (h + g)) / ((2 * g + h) / a + (g + 2 * h) / b); };
    const [p2, p3] = [p * p, p * p * p];
    return (2 * p3 - 3 * p2 + 1) * val(i) + (p3 - 2 * p2 + p) * len * slope(i) + (3 * p2 - 2 * p3) * val(i + 1) + (p3 - p2) * len * slope(i + 1);
  };
  return { x: through((k) => k.x), y: through((k) => k.y), zoom: Math.exp(through((k) => Math.log(k.zoom))) };
};
