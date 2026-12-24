/**
 * A manual typewriter with a German keyboard writes two lines. One stroke: the key goes down, the type bar speeds up
 * all the way (angle ~ time^2.6), flies the last bit free, hits, and falls back; only then the escapement lets the
 * carriage go one letter to the left, in one frame, with a hard stop and a shiver. The ribbon rises just before the hit
 * and drops again, so that the text can be read. Seven letters before the margin the bell rings. The return first turns
 * the roller by one line, then the whole carriage rides to the right. The first letter is shown ten times slower.
 */
export const LOOP = 360;
export const LINES = ["DEAR HIRING TEAM,", "I AM ON MY WAY!"];
export const RED_FROM = 11; // letters of the second line that are typed red
export const PITCH = 3.9; // width of one letter
export const FEED = 7; // one line
const jerk = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * c * (10 - 15 * c + 6 * c * c); };
export const part = (t: number, a: number, b: number) => jerk((t - a) / (b - a));
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 4.7) * 43758.5453; return v - Math.floor(v); };

/** German keyboard, four rows; column 0 = left. */
export const ROWS = ["1234567890ß", "QWERTZUIOPÜ", "ASDFGHJKLÖÄ", "YXCVBNM,.-?"];
export const keyOf = (c: string) => { const q = c === "!" ? "1" : c; for (let r = 0; r < 4; r++) { const i = ROWS[r].indexOf(q); if (i >= 0) return { row: r, col: i }; } return null; };
export type Stroke = { char: string; line: number; col: number; hit: number; rise: number; fall: number; isRed: boolean };
export const strokes: Stroke[] = (() => {
  const out: Stroke[] = [];
  let at = 54;
  LINES.forEach((text, line) => { if (line) at = 206; [...text].forEach((char, col) => { const isFirst = !line && !col; out.push({ char, line, col, hit: at, rise: isFirst ? 28 : 2.6, fall: isFirst ? 16 : 3.4, isRed: line === 1 && col >= RED_FROM }); at += isFirst ? 22 : (line ? 4.4 : 5.3) + (rnd(col + line * 40) - 0.5) * 1.8; }); });
  return out;
})();
const lastOf = (line: number) => strokes.filter((s) => s.line === line).pop()!.hit;
export const RETURN = lastOf(0) + 10;
export const PING = strokes.find((s) => !s.line && s.col === LINES[0].length - 7)!.hit;
export const OUT = 292; // the finished sheet leaves

/** How far a stroke has got: 0 = at rest, 1 = on the paper. */
export const strokeAt = (s: Stroke, t: number) => { if (t <= s.hit - s.rise || t >= s.hit + s.fall + 3) return 0; if (t <= s.hit) return ((t - s.hit + s.rise) / s.rise) ** 2.6; const k = (t - s.hit) / s.fall; return k < 1 ? 1 - k ** 1.4 : 0.035 * Math.sin((k - 1) * s.fall * 1.05); };
export const keyDownAt = (s: Stroke, t: number) => { const a = s.hit - s.rise - (s.rise > 9 ? 8 : 0.8); if (t < a || t > s.hit + s.fall) return 0; return t < s.hit ? jerk((t - a) / (s.hit - a)) : 1 - jerk((t - s.hit) / s.fall); };
/** Height of the ribbon in front of the printing point; for red it goes higher. */
export const ribbonAt = (t: number) => strokes.reduce((m, s) => { if (s.char === " ") return m; const lead = s.rise * 0.55; const k = t < s.hit ? jerk((t - s.hit + lead) / (lead * 0.8)) : 1 - jerk((t - s.hit) / (s.fall * 0.8)); return Math.max(m, k * (s.isRed ? 1.45 : 1)); }, 0);
/** One letter to the left: free after the bar has left the paper, done in one frame, then a shiver. */
const step = (s: Stroke, t: number) => { const q = t - s.hit - Math.min(4, s.fall * 0.3); return q <= 0 ? 0 : q < 1.1 ? (q / 1.1) ** 1.6 : 1 + 0.13 * Math.exp(-(q - 1.1) / 1.1) * Math.sin((q - 1.1) * 3.4); };
const WIDE = LINES[0].length;
/** Letters the carriage has moved to the left. */
export const carriageAt = (t: number) => {
  const run = (line: number) => strokes.reduce((v, s) => (s.line === line ? v + step(s, t) : v), 0);
  const bump = (a: number) => (t > a ? 0.35 * Math.exp(-(t - a) / 3) * Math.sin((t - a) * 1.5) : 0);
  const back = part(t, RETURN + 9, RETURN + 27);
  const home = part(t, OUT + 6, OUT + 28);
  return t < RETURN + 40 ? run(0) * (1 - back) + bump(RETURN + 27) : run(1) * (1 - home) + bump(OUT + 28);
};
/** Lines the roller has turned: one at the return, then the sheet is wound out. */
export const rollerAt = (t: number) => { const a = RETURN; const q = Math.min(3, Math.max(0, (t - a - 1) / 2.6)); const tick = Math.floor(q); return (tick + jerk((q - tick) * 1.6)) / 3; };
export const leverAt = (t: number) => part(t, RETURN - 3, RETURN + 8) - part(t, RETURN + 28, RETURN + 38) + part(t, OUT + 2, OUT + 9) - part(t, OUT + 28, OUT + 38);
/** The machine gives way under every hit. */
export const shakeAt = (t: number) => strokes.reduce((v, s) => { const q = t - s.hit; return q > 0 && q < 9 && s.char !== " " ? v + 0.55 * Math.exp(-q / 2) * Math.sin(q * 1.5 + 0.6) : v; }, 0);
export const pingAt = (t: number) => { const q = t - PING; return q > 0 && q < 30 ? Math.exp(-q / 9) : 0; };
export { WIDE };
