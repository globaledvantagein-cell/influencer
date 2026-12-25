/**
 * A soap bubble, four times slower than life. Its colours are light that meets itself: the part mirrored by the front of
 * the film and the part mirrored by its back cancel or add up, depending on the thickness and the colour (computed here
 * from all wavelengths). The liquid runs down, so the bands sink and widen; at the top the film becomes golden, grey and
 * at last black, thinner than 30 millionths of a millimetre: then it is ready to burst. Shape: part of a ball while it
 * is blown (slow until half a ball, then fast), then a ball that swings in three tones, each dying at its own speed.
 */
export const LOOP = 370;
export const RING = { x: 50, y: 90, r: 19 };
export const BLOW = 32;
export const SNAP = 80;
export const BIG = 47;
export const SMALL = 14;
export const MEET = 206;
export const BURST = 300;
export const TEAR = 34; // frames the hole needs to run round the bubble
type P2 = [number, number];
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

/* ------------------------------------------------------------------ colours of the film */
const bell = (x: number, m: number, a: number, b: number) => Math.exp(-0.5 * ((x - m) * (x < m ? a : b)) ** 2);
const LIGHT = Array.from({ length: 86 }, (_, i) => { const l = 390 + i * 4; return { l, x: 1.056 * bell(l, 599.8, 0.0264, 0.0323) + 0.362 * bell(l, 442, 0.0624, 0.0374) - 0.065 * bell(l, 501.1, 0.049, 0.0382), y: 0.821 * bell(l, 568.8, 0.0213, 0.0247) + 0.286 * bell(l, 530.9, 0.0613, 0.0322), z: 1.217 * bell(l, 437, 0.0845, 0.0278) + 0.681 * bell(l, 459, 0.0385, 0.0725) }; });
const WHITE = LIGHT.reduce((s, q) => [s[0] + q.x, s[1] + q.y, s[2] + q.z], [0, 0, 0]);
/** Colour of a water film of the given thickness in nanometres. */
export const filmColour = (h: number) => {
  let [X, Y, Z] = [0, 0, 0];
  for (const q of LIGHT) { const s = Math.sin((2 * Math.PI * 1.33 * h) / q.l) ** 2; X += q.x * s; Y += q.y * s; Z += q.z * s; }
  [X, Y, Z] = [(X / WHITE[0]) * 0.9505, Y / WHITE[1], (Z / WHITE[2]) * 1.089];
  const rgb = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
  return `#${rgb.map((v) => { const c = Math.min(1, Math.max(0, v)); return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, "0"); }).join("")}`;
};
const LEVELS = [0, 24, 42, 62, 86, 108, 128, 146, 164, 182, 198, 214, 232, 252, 274, 296, 318, 342, 368, 394, 418, 442, 468, 496, 526, 560, 600, 650, 710, 780, 870, 980, 1200];
export const BANDS = LEVELS.slice(0, -1).map((from, i) => ({ from, colour: filmColour((from + LEVELS[i + 1]) / 2) }));
/** Thickness at the share s of the way down. */
const thickness = (s: number, t: number) => 950 * Math.exp(-(Math.max(t, SNAP - 14) - SNAP) / 150) * (0.12 + s);
/**
 * Borders of the bands on a ball: for each band the line, from left to right, below which the film is at least that
 * thick. The liquid swirls a little, more after every knock; near the edge the light goes slanting through the film.
 */
export const bandLines = (cx: number, cy: number, r: number, t: number, knock: number): P2[][] => {
  const columns = 27;
  const rows = 46;
  const lines: P2[][] = BANDS.map(() => []);
  for (let c = 0; c < columns; c++) {
    const u = (c / (columns - 1)) * 2.12 - 1.06;
    let k = 1;
    lines[0].push([cx + u * r, cy - r * 1.1]);
    let before = 0;
    for (let q = 0; q <= rows; q++) {
      const v = (q / rows) * 2.1 - 1.05;
      const stir = (0.035 + 0.05 * knock) * (Math.sin(u * 3.1 + t / 18 + v * 2) + 0.6 * Math.sin(u * 5.3 - t / 26 + v * 4.1 + 1)) + 0.02 * Math.sin(u * 9 + t / 13);
      const slant = Math.sqrt(1 - Math.min(1, u * u + v * v) / 1.769);
      const h = Math.max(before, thickness(Math.min(1.05, Math.max(0, (v + 1) / 2 + stir)), t) * (0.55 + 0.45 * slant));
      while (k < BANDS.length && h >= BANDS[k].from) { const f = (BANDS[k].from - before) / Math.max(1e-6, h - before); lines[k].push([cx + u * r, cy + (v - (1 - f) * (2.1 / rows)) * r]); k++; }
      before = h;
    }
    while (k < BANDS.length) lines[k++].push([cx + u * r, cy + r * 1.1]);
  }
  return lines;
};

/* ------------------------------------------------------------------ shape */
const FULL = (4 / 3) * Math.PI * BIG ** 3;
/** The film that bulges out of the ring: a part of a ball through the ring, hard to start, because a small ball has the
 * highest pressure, then fast, and softly to its full size. */
export const bulgeAt = (t: number) => {
  const k = Math.min(1, Math.max(0, (t - BLOW) / (SNAP - BLOW))) ** 1.35;
  const V = FULL * k * k * (3 - 2 * k); // full and at rest when it lets go of the ring
  let [lo, hi] = [0, 2 * BIG + 2];
  for (let i = 0; i < 40; i++) { const h = (lo + hi) / 2; if ((Math.PI * h * (3 * RING.r ** 2 + h * h)) / 6 < V) lo = h; else hi = h; }
  const h = (lo + hi) / 2;
  const R = h > 0.01 ? (RING.r ** 2 + h * h) / (2 * h) : 1e6;
  return { h, R };
};
/** Radius of the free bubble in the direction b from its axis: pulled long once, then round again. */
export const radiusAt = (b: number, t: number) => {
  const q = t - SNAP;
  const c = Math.cos(b);
  const [p2, p3] = [(3 * c * c - 1) / 2, (5 * c ** 3 - 3 * c) / 2];
  const pull = (tau: number) => (q / tau) * Math.exp(1 - q / tau); // the tug of letting go: comes and dies away without ringing
  const air = 0.01 * Math.sin(q * 0.11) * part(q, 0, 60);
  const knock = Math.max(0, t - MEET);
  const bump = 0.03 * (knock / 12) * Math.exp(1 - knock / 12);
  return BIG * (1 + p2 * (0.09 * pull(13) + air + bump) + p3 * 0.03 * pull(9));
};
/** Way of the free bubble: carried off by the breath of the fan, then hovering on a slow S. */
export const centreAt = (t: number): P2 => { const q = Math.max(0, t - SNAP); const free = 1 - (1 + q / 22) * Math.exp(-q / 22); const { h, R } = bulgeAt(SNAP); const from: P2 = [RING.x + h - R, RING.y]; return [from[0] + (126 - from[0]) * free + 5 * Math.sin(q / 46) * free, from[1] + (84 - from[1]) * free + 5 * Math.sin(q / 33 + 0.4) * free]; };
/** The dandelion behind the jar: middle of its head. One seed lets go and is carried up and over to the top of the bubble. */
export const HEAD: P2 = [68, 124];
export const LET_GO = 226;
export const seedAt = (t: number) => { const k = Math.min(1, Math.max(0, (t - LET_GO) / (BURST - LET_GO))); const [bx, by] = centreAt(BURST); const [ex, ey] = [bx - 8, by - BIG - 13]; const u = part(k, 0, 1) * 0.6 + k * 0.4; const v = 1 - u; const q = Math.max(0, t - BURST); return { x: v * v * HEAD[0] + 2 * u * v * 58 + u * u * ex + 4 * Math.sin(t / 11) * k * (1 - k) * 2 + q * 0.35 * part(q, 0, 30), y: v * v * HEAD[1] + 2 * u * v * -8 + u * u * ey + q * 0.7 * part(q, 0, 30), turn: 9 * Math.sin(t / 13) * k }; };
/** How lively the liquid is stirred. */
export const knockAt = (t: number) => Math.exp(-Math.max(0, t - SNAP) / 40) + (t > MEET ? 0.8 * part(t, MEET, MEET + 20) * Math.exp(-(t - MEET) / 40) : 0);
/** Two joined bubbles meet at 120 degrees; the small one has more pressure and pushes the wall into the big one. */
export const APART = Math.sqrt(BIG ** 2 + SMALL ** 2 - BIG * SMALL);
export const WALL = 1 / (1 / SMALL - 1 / BIG);
export const SEAT = 0.72; // direction of the small bubble, from the upright, to the right
export const smallAt = (t: number): P2 => {
  const [cx, cy] = centreAt(Math.min(t, BURST));
  const seat: P2 = [cx + Math.sin(SEAT) * APART, cy - Math.cos(SEAT) * APART];
  if (t < MEET) { const k = 1 - part(t, 130, MEET); return [seat[0] + 22 * k + 5 * k * Math.sin(t / 9), seat[1] - 22 * k + 5 * k * Math.sin(t / 13)]; }
  if (t < BURST + 10) return seat;
  const q = t - BURST - 10;
  return [seat[0] + 0.008 * q * q + 3 * Math.sin(q / 14) * part(q, 0, 40), seat[1] + 9 * part(q, 0, 40) - 0.012 * q * q];
};
/** The hole starts at the top and its edge runs down evenly; what it has not reached stands still. */
export const tearAt = (t: number) => { const k = Math.min(1, Math.max(0, (t - BURST) / TEAR)); return k * k * (3 - 2 * k) * Math.PI; };
/** When the edge of the hole reaches the share y of the way down (the way back through the curve of tearAt). */
const tornAt = (y: number) => BURST + TEAR * (0.5 - Math.sin(Math.asin(1 - 2 * y) / 3));
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 2.3) * 43758.5453; return v - Math.floor(v); };
export const SPRAY = Array.from({ length: 64 }, (_, i) => { const b = (i / 64) * Math.PI * 0.96 + rnd(i, 1) * 0.05; return { b, side: rnd(i, 2) * 2 - 1, born: tornAt(Math.min(1, b / Math.PI)), size: 0.6 + rnd(i, 3) * 1.1, v: 0.9 + rnd(i, 4) * 1.3 }; });
/** Droplets thrown off the edge along the skin; air stops them soon, then they sink as mist. */
export const sprayAt = (i: number, t: number) => { const p = SPRAY[i]; const q = t - p.born; if (q < 0 || q > 60) return null; const [cx, cy] = centreAt(BURST); const go = 1 - Math.exp(-q / 13); const [x, y] = [Math.sin(p.b) * p.side, -Math.cos(p.b)]; const [dx, dy] = [Math.cos(p.b) * p.side * 0.8 + x * 0.5, Math.sin(p.b) * 0.8 + y * 0.5]; return { x: cx + x * BIG + dx * p.v * 9 * go, y: cy + y * BIG + dy * p.v * 9 * go + 0.012 * q * q, size: p.size * (1 - q / 80), fade: part(q, 0, 8) * (1 - part(q, 14, 60)) }; };
/** The ring dips into the jar and comes up with a film. */
export const ringAt = (t: number) => { const s = t < 180 ? part(t, 10, 30) : 1 - part(t, 340, 360); return RING.y + 61 * (1 - s); };
