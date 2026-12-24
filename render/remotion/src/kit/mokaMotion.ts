/**
 * A stove-top coffee maker, calculated second by second: the flame warms water and trapped air, warm air and water
 * vapour press the liquid water up through the tube and the coffee. The flow gets faster by itself; when the water falls
 * to the end of the tube, steam gets in and it gurgles. 330 W, 150 ml water, 40 ml air, 18 ml stay below.
 */
type Row = { temp: number; over: number; flow: number; out: number };
const vapour = (c: number) => 10 ** (8.07131 - 1730.63 / (233.426 + c)) / 750.06; // bar (Antoine)
const build = (): Row[] => {
  const rows: Row[] = [];
  const dt = 0.05;
  const [heat, start, air, rest, open] = [330, 150, 40, 18, 5.5];
  const n = ((1.013 - vapour(20)) * air) / 293.15;
  let [temp, water, out] = [20, start, 0];
  for (let i = 0; rows.length <= 262; i++) {
    const p = (n * (temp + 273.15 - 8)) / (air + start - water) + vapour(Math.min(temp, 125) - 6);
    const flow = water > rest ? Math.max(0, open * (p - 1.013 - 0.0098)) : 0;
    if (i % 20 === 0) rows.push({ temp, over: p - 1.013, flow, out });
    temp += ((heat - 1.2 * (temp - 20)) / (water * 4.18 + 225)) * dt;
    water -= flow * dt;
    out += flow * dt;
  }
  return rows;
};
let table: Row[] | null = null;

export const FIRST = 130; // first drop in the jug
export const DRY = 320; // water is down at the end of the tube
export const OFF = 344; // the timer closes the gas
export const LIT = 14;
/** Real seconds shown at a frame: heating one to one, the flow a little slower. */
export const secondAt = (t: number) => (t < 24 ? 0 : t < FIRST ? t - 24 : t < DRY ? 106 + ((t - FIRST) * 147) / (DRY - FIRST) : 253 + Math.min(9, (t - DRY) / 6));

export const brewAt = (t: number): Row => {
  table ??= build();
  const s = secondAt(t);
  const i = Math.min(table.length - 2, Math.floor(s));
  const k = Math.min(1, s - i);
  const a = table[i];
  const b = table[i + 1];
  const mix = (key: keyof Row) => a[key] + (b[key] - a[key]) * k;
  return { temp: mix("temp"), over: mix("over"), flow: mix("flow"), out: mix("out") };
};

/** Height of a liquid in a round vessel that widens from w0 to w1 over the height h, filled to `share` of its volume. */
export const levelOf = (share: number, w0: number, w1: number, h: number) => {
  const vol = (y: number) => { const w = w0 + ((w1 - w0) * y) / h; return ((w0 * w0 + w0 * w + w * w) * y) / 3; };
  let [lo, hi] = [0, h];
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (vol(m) < share * vol(h)) lo = m; else hi = m; }
  return (lo + hi) / 2;
};

/** Frames at which single drops leave the outlets: one for each millilitre while the flow is still slow. */
export const DROPS: { from: number; side: number }[] = (() => {
  const list: { from: number; side: number }[] = [];
  let next = 8;
  for (let t = FIRST - 4; t < DRY; t += 0.25) { const b = brewAt(t); if (b.flow > 0.62) break; if (b.out >= next) { list.push({ from: t, side: list.length % 2 ? 1 : -1 }); next += 1; } }
  return list;
})();

/** The gurgle: four bursts of steam throw drops out of the column; the lid keeps them in. */
export const BURSTS = [320, 327, 334, 340];
export const SPRAY = BURSTS.flatMap((from, b) => Array.from({ length: 7 }, (_, i) => { const a = ((38 + ((i * 53 + b * 29) % 34)) * Math.PI) / 180; const v = 1.5 + ((i * 37 + b * 17) % 10) / 9; const side = i % 2 ? 1 : -1; return { from: from + (i % 3), vx: Math.cos(a) * v * side, vy: -Math.sin(a) * v, r: 0.7 + ((i * 7 + b) % 5) * 0.16 }; }));
export const shakeAt = (t: number) => BURSTS.reduce((v, b) => { const q = t - b; return q >= 0 && q < 16 ? v + 0.45 * Math.sin(q * 2.4) * Math.exp(-q / 4) : v; }, 0);
export const lidAt = (t: number) => BURSTS.reduce((v, b) => { const q = t - b - 2; return q >= 0 && q < 5 ? Math.max(v, 3.2 * Math.sin((q / 5) * Math.PI)) : v; }, 0);
