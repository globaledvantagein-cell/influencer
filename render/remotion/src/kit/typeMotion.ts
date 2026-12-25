import { swell } from "./motion";

/**
 * A manual typewriter with a German keyboard writes two lines. Filmed slowly: the key goes down,
 * the type bar rises, touches the paper and falls back; only then the carriage glides one letter to the left. The ribbon rises just before the hit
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
  LINES.forEach((text, line) => { if (line) at = 206; [...text].forEach((char, col) => { const isFirst = !line && !col; out.push({ char, line, col, hit: at, rise: isFirst ? 28 : 4, fall: isFirst ? 16 : 5, isRed: line === 1 && col >= RED_FROM }); at += isFirst ? 22 : (line ? 4.4 : 5.3) + (rnd(col + line * 40) - 0.5) * 0.9; }); });
  return out;
})();
const lastOf = (line: number) => strokes.filter((s) => s.line === line).pop()!.hit;
export const RETURN = lastOf(0) + 10;
export const PING = strokes.find((s) => !s.line && s.col === LINES[0].length - 7)!.hit;
export const OUT = 292; // the finished sheet leaves

/** How far a stroke has got: 0 = at rest, 1 = on the paper. */
export const strokeAt = (s: Stroke, t: number) => { if (t <= s.hit - s.rise || t >= s.hit + s.fall) return 0; return t <= s.hit ? jerk((t - s.hit + s.rise) / s.rise) : 1 - jerk((t - s.hit) / s.fall); };
export const keyDownAt = (s: Stroke, t: number) => { const a = s.hit - s.rise - (s.rise > 9 ? 8 : 0.8); if (t < a || t > s.hit + s.fall) return 0; return t < s.hit ? jerk((t - a) / (s.hit - a)) : 1 - jerk((t - s.hit) / s.fall); };
/** Height of the ribbon in front of the printing point; for red it goes higher. */
export const ribbonAt = (t: number) => strokes.reduce((m, s) => { if (s.char === " ") return m; const k = t < s.hit ? jerk((t - s.hit + s.rise) / (s.rise * 0.9)) : 1 - jerk((t - s.hit) / s.fall); return Math.max(m, k * (s.isRed ? 1.45 : 1)); }, 0);
/** One letter to the left: free after the bar has left the paper. */
const step = (s: Stroke, t: number) => jerk((t - s.hit - Math.min(4, s.fall * 0.2)) / 4);
/** Letters typed so far, without steps. */
export const typedAt = (t: number) => strokes.reduce((v, s) => v + step(s, t), 0);
const WIDE = LINES[0].length;
/** Letters the carriage has moved to the left. */
export const carriageAt = (t: number) => {
  const run = (line: number) => strokes.reduce((v, s) => (s.line === line ? v + step(s, t) : v), 0);

  const back = part(t, RETURN + 9, RETURN + 27);
  const home = part(t, OUT + 6, OUT + 28);
  return t < RETURN + 40 ? run(0) * (1 - back) : run(1) * (1 - home);
};
/** Lines the roller has turned: one at the return, then the sheet is wound out. */
export const rollerAt = (t: number) => part(t, RETURN - 2, RETURN + 14);
export const leverAt = (t: number) => part(t, RETURN - 3, RETURN + 8) - part(t, RETURN + 28, RETURN + 38) + part(t, OUT + 2, OUT + 9) - part(t, OUT + 28, OUT + 38);
export const pingAt = (t: number) => swell((t - PING) / 34);
export { WIDE };
