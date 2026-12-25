import React, { useId, useMemo } from "react";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { hump, soft, softStart } from "./packTiming";
import { clamp01, drawnTo, ellipse, n1, open, type P, type Page, pageOf, poly, sample, wayOf } from "./pack27Tools";
import { blend } from "./softMotion";

/**
 * cvAssemble: ten loose papers of a messy CV go to pieces. The pieces fly like a flock beside the words, part round the object
 * (one half behind it, one half in front), come down on the other side and settle, row by row, into one clean Lebenslauf.
 * `ringAt` depends on the age of a piece only, so the object part draws the near half without knowing the page.
 */
const BREAK = 4; // the first paper starts to go
const SPREAD = 2.4; // ticks from paper to paper
const LIFE = 110; // ticks a piece is under way
type Scrap = { cols: number; rows: number; tone: string; at: P; angle: number };
/** Size in pieces, colour, place in the heap (0 to 1) and how it lies. */
const SCRAPS: Scrap[] = [
  { cols: 8, rows: 10, tone: "#FDFDFB", at: [0.2, 0.42], angle: -13 }, { cols: 10, rows: 7, tone: "#FFF3D2", at: [0.76, 0.32], angle: 9 }, { cols: 8, rows: 10, tone: "#F6F8FC", at: [0.52, 0.5], angle: 5 },
  { cols: 9, rows: 6, tone: "#CFE0FB", at: [0.82, 0.72], angle: -11 }, { cols: 6, rows: 5, tone: "#8FCBE8", at: [0.4, 0.2], angle: -7 }, { cols: 5, rows: 5, tone: "#FFD766", at: [0.6, 0.24], angle: 11 },
  { cols: 8, rows: 3, tone: "#FFB3AC", at: [0.34, 0.8], angle: 14 }, { cols: 6, rows: 6, tone: "#DDBB8C", at: [0.62, 0.78], angle: -16 }, { cols: 5, rows: 5, tone: "#FFA9C6", at: [0.12, 0.76], angle: -6 }, { cols: 5, rows: 5, tone: "#9BE3B8", at: [0.93, 0.5], angle: 15 },
];
const [COLS, ROWS] = [18, 25]; // pieces of the finished sheet (A4: 18 x 25.4)
const STAY = 26; // pieces that never come down: they go on circling

type Piece = { scrap: number; col: number; row: number; launch: number; cell: number; isFront: boolean; stays: boolean };
/** Which piece leaves when, and which place of the sheet it gets: the first ones make the top rows. */
const PIECES: Piece[] = (() => {
  const all = SCRAPS.flatMap((s, scrap) => range(s.cols * s.rows).map((j) => {
    const [col, row] = [j % s.cols, Math.floor(j / s.cols)];
    return { scrap, col, row, launch: BREAK + scrap * SPREAD + 13 * (1 - col / s.cols) + 9 * (row / s.rows) + 6 * pick(j, `cvl${scrap}`), cell: -1, isFront: pick(j, `cvf${scrap}`) < 0.42, stays: false };
  }));
  const cells = range(COLS * ROWS).sort((a, b) => Math.floor(a / COLS) + 3.4 * pick(a, "cvc") - Math.floor(b / COLS) - 3.4 * pick(b, "cvc"));
  [...all].sort((a, b) => a.launch - b.launch).forEach((p, i) => { p.cell = cells[i]; });
  const extra = range(STAY).map((i) => { const from = all[Math.floor(pick(i, "cvx") * all.length)]; return { ...from, launch: from.launch + 3, cell: -1, stays: true, isFront: i % 2 === 0 }; });
  return [...all, ...extra];
})();
/** What chance gives each piece for the whole flight, drawn once: this is read for 600 pieces in every frame. */
const LOTS = PIECES.map((_, i) => ({
  wide: 1 + 0.24 * (pick(i, "cvr") - 0.5), ahead: 5.6 * pick(i, "cva"), high: 34 * (pick(i, "cvy") - 0.5), side: (pick(i, "cvm") - 0.5) * 2, loose: pick(i, "cvn") - 0.5,
  angle: pick(i, "ta") * 6.28, spins: [mix(0.06, 0.12, pick(i, "ts")), mix(0.07, 0.13, pick(i, "tb")), mix(0.05, 0.1, pick(i, "tc"))],
}));
const LAST = Math.max(...PIECES.map((p) => p.launch)) + LIFE; // the sheet is whole
const missing = COLS * ROWS - PIECES.filter((p) => p.cell >= 0).length; // one more is drawn with the sheet

/* ------------------------------------------------------------------ the ring, on the artboard of the object */
const rxOf = (size: number, W: number) => Math.min(152, (W / 2 / size) * 200 - 24);
const ringAt = (i: number, piece: Piece, age: number, rx: number) => {
  const { wide, ahead, high } = LOTS[i];
  const a = piece.stays ? Math.PI + 0.036 * softStart(age - 44, 24) + ahead * soft(age, 60, 330) : Math.PI + (piece.isFront ? -1 : 1) * Math.PI * soft(age, 42, 80);
  const z = Math.sin(a);
  // the flock breathes: it draws together and opens again while it turns
  const loose = 1 + 0.45 * Math.sin(age * 0.07 + a * 2);
  return { x: 100 + Math.cos(a) * rx * wide, y: 100 + (z > 0 ? 50 : 66) * z + high * loose + 5 * Math.sin(age * 0.09 + i), z };
};
const isInRing = (p: Piece, age: number) => age > 50 && (p.stays || age < 72);

/** A piece of paper in space: two half edges on the screen, and how much of it faces us (1 to -1, below 0 its back). */
const tilted = (i: number, spin: number, calm: number, angle: number, half: number) => {
  const { angle: first, spins } = LOTS[i];
  const [a, b, c] = [(first + spin * spins[0]) * calm + (1 - calm) * angle, spin * spins[1] * calm, spin * spins[2] * calm];
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  // seen from its edge a piece would be a scratch: it keeps a third of its width and passes that moment softly
  const wide = (v: number) => Math.sqrt(v * v + 0.12 * calm) / Math.sqrt(1 + 0.12 * calm);
  const [w, h] = [wide(cb) * half, wide(cc) * half];
  return { u: [ca * w, sa * w] as P, v: [-sa * h + ca * sb * sc * half * 0.4, ca * h + sa * sb * sc * half * 0.4] as P, face: cb * cc };
};
const quad = (x: number, y: number, u: P, v: P) => `M${n1(x - u[0] - v[0])} ${n1(y - u[1] - v[1])}L${n1(x + u[0] - v[0])} ${n1(y + u[1] - v[1])}L${n1(x + u[0] + v[0])} ${n1(y + u[1] + v[1])}L${n1(x - u[0] + v[0])} ${n1(y - u[1] + v[1])}Z`;
/** Pieces of the same colour are one path. */
class Sorter {
  paths = new Map<string, string>();
  add(fill: string, d: string) { this.paths.set(fill, (this.paths.get(fill) ?? "") + d); }
  draw(w: number) { return [...this.paths].map(([fill, d]) => <path key={fill} d={d} fill={fill} stroke={INK} strokeWidth={w} strokeLinejoin="round" />); }
}
/** In the air the front of a piece is a little stronger than on the desk, and its back has a colour of its own: the flock shimmers. */
const FRONTS = ["#E6EEFF", "#FFEDBB", "#D9E2F8", "#B9D2FB", "#7FC4E6", "#FFD04F", "#FF9D94", "#D9AF74", "#FF94B8", "#86DBA9"];
const BACKS = ["#6FA3F7", "#FFC53D", "#4C86F5", "#8FB4F2", "#2FA866", "#F2B632", "#F0564C", "#C98A4B", "#EC5B8E", "#35B36B"];
const SHADES = FRONTS.map((front, i) => [BACKS[i], blend(front, "#5C6B94", 0.14), front]);
const shadeOf = (scrap: number, face: number) => SHADES[scrap][face < 0 ? 0 : face < 0.6 ? 1 : 2];

const PALE = new Map<string, string>();
/** A colour on its way to white, in eighths. */
const paled = (tone: string, step: number) => { const key = `${tone}${step}`; const known = PALE.get(key) ?? blend(tone, "#FFFFFF", step / 8); PALE.set(key, known); return known; };

/* ------------------------------------------------------------------ the loose papers */
const LINE = { stroke: "#8D99B3", fill: "none" } as const;
const NOTE = { fontFamily: FONT.display, fontWeight: 700, stroke: "none" } as const;
/** The papers with everything on them, drawn from the upper left corner; `w`, `h` in pixels. */
const Paper: React.FC<{ i: number; w: number; h: number }> = ({ i, w, h }) => {
  const u = w / SCRAPS[i].cols / 27; // 1 = drawn as designed
  const [W, H] = [w / u, h / u];
  const row = (y: number, list: number[], x = 26, thick = 7) => { let at = x; return list.map((l) => { const d = `M${n1(at)} ${y}h${l}`; at += l + 12; return d; }).join("") + (thick ? "" : ""); };
  return (
    <g transform={`scale(${u.toFixed(4)})`}>
      <rect width={W} height={H} fill={SCRAPS[i].tone} stroke={INK} strokeWidth="5" />
      {i === 0 && <><path d={range(8).map((j) => `M8 ${48 + j * 28}H${W - 8}`).join("")} {...LINE} stroke="#A9C6F2" strokeWidth="3" /><path d={`M40 4V${H - 4}`} stroke="#F0564C" strokeWidth="3" /><path d={range(3).map((j) => ellipse(18, 40 + j * 92, 7)).join("")} fill="#C4CBDA" stroke={INK} strokeWidth="2.500" /><path d="M56 42c10 -14 16 12 26 -2s16 10 26 -2 18 8 30 0M56 72c14 -12 20 10 34 0s22 8 40 -2 20 6 34 0M56 128c10 -14 22 10 36 -2s14 10 30 0M56 184c14 -10 24 8 40 -2s22 8 44 0" stroke="#2F4FA8" strokeWidth="5" fill="none" /><path d="M52 118L132 136M54 138L130 114" stroke="#DD1F26" strokeWidth="6" /></>}
      {i === 1 && <><rect x="12" y="12" width={W - 24} height={H - 24} fill="none" stroke="#C98A12" strokeWidth="5" /><text x={W / 2} y="58" fontSize="38" textAnchor="middle" fill={INK} {...NOTE}>ZEUGNIS</text><path d={row(82, [150], 60) + row(102, [90, 60], 54) + row(122, [70], 40)} {...LINE} strokeWidth="6" /><path d={`M${W - 74} 118L${W - 84} 168L${W - 62} 154L${W - 42} 168L${W - 50} 118Z`} fill="#DD1F26" stroke={INK} strokeWidth="4" /><circle cx={W - 62} cy="112" r="27" fill="#FFC53D" stroke={INK} strokeWidth="4" /><circle cx={W - 62} cy="112" r="16" fill="#FFE79B" stroke={INK} strokeWidth="3" /></>}
      {i === 2 && <><path d={row(34, [84], 20)} stroke={INK} strokeWidth="11" /><path d={row(62, [60, 40, 44]) + row(80, [96, 30], 50) + row(98, [40, 88]) + row(130, [130], 14) + row(148, [70, 50], 40) + row(178, [50, 24, 60]) + row(196, [120], 60) + row(224, [80, 40])} {...LINE} strokeWidth="6" /><path d={ellipse(148, 190, 40, 37)} fill="none" stroke="#A8652E" strokeWidth="7" opacity="0.6" /><path d={ellipse(146, 191, 34, 31)} fill="none" stroke="#A8652E" strokeWidth="2.500" opacity="0.6" /><path d="M18 118l16 26 4 -30" fill="none" stroke="#DD1F26" strokeWidth="5" /></>}
      {i === 3 && <><path d={`M4 4L${W / 2} ${H * 0.62}L${W - 4} 4M4 ${H - 4}L${W * 0.38} ${H * 0.46}M${W - 4} ${H - 4}L${W * 0.62} ${H * 0.46}`} fill="none" stroke={INK} strokeWidth="4" /><rect x={W - 62} y={H - 62} width="42" height="46" fill="#FFFFFF" stroke={INK} strokeWidth="4" /><path d={ellipse(W - 41, H - 39, 12)} fill="#F0564C" /></>}
      {i === 4 && <><rect x="8" y="8" width={W - 16} height={H - 16} fill="#BDE4F4" /><path d={`M8 ${H - 8}L60 48L92 96L112 70L${W - 8} ${H - 8}Z`} fill="#4F9E7A" stroke={INK} strokeWidth="4" /><path d="M60 48L46 70L58 66L66 74L76 72Z" fill="#FFFFFF" /><circle cx={W - 34} cy="34" r="13" fill="#FFC53D" stroke={INK} strokeWidth="3" /></>}
      {i === 5 && <><path d={`M0 0H${W}V22H0Z`} fill="#F2B632" opacity="0.7" /><text x={W / 2} y="96" fontSize="70" textAnchor="middle" fill={INK} transform={`rotate(-6 ${W / 2} 80)`} {...NOTE}>CV?</text></>}
      {i === 6 && <><path d={`M${W - 58} 4V${H - 4}`} stroke={INK} strokeWidth="3" strokeDasharray="6 7" /><path d={range(9).map((j) => `M${W - 46 + j * 4.6} 14V${H - 14}`).join("")} stroke={INK} strokeWidth="2.600" /><path d={row(24, [70], 14)} stroke={INK} strokeWidth="9" /><path d={row(46, [44, 50], 14) + row(62, [90], 14)} {...LINE} stroke="#B85A54" strokeWidth="5" /></>}
      {i === 7 && <><path d="M22 34c18 -16 28 14 44 -2s22 12 44 2M22 66h66M22 86h40" stroke="#5E3A1A" strokeWidth="5" fill="none" /><path d="M84 124L126 96M126 96L108 96M126 96L120 114" stroke="#5E3A1A" strokeWidth="6" fill="none" /><path d={ellipse(44, 126, 16)} fill="none" stroke="#5E3A1A" strokeWidth="5" /></>}
      {i === 8 && <text x={W / 2} y="100" fontSize="88" textAnchor="middle" fill="#A8244F" {...NOTE}>!!</text>}
      {i === 9 && <path d={poly(range(10).map((j) => { const a = -Math.PI / 2 + (j * Math.PI) / 5; const r = j % 2 ? 22 : 52; return [W / 2 + Math.cos(a) * r, H / 2 + 4 + Math.sin(a) * r] as const; }))} fill="#FFC53D" stroke={INK} strokeWidth="5" />}
    </g>
  );
};

/* ------------------------------------------------------------------ the finished sheet, 210 x 297 */
const HEAD = "#1F6FEB";
/** What is written on the sheet and when (0 to 1 of the writing). Bars, not words, wherever a person would stand. */
const Cv: React.FC<{ k: number }> = ({ k }) => {
  const bar = (x: number, y: number, long: number, from: number, w: number, tone: string, key: string) => { const q = soft(k, from, from + 0.12); return q > 0 && <path key={key} d={`M${x} ${y}h${n1(long * q)}`} stroke={tone} strokeWidth={w} strokeLinecap="butt" />; };
  const title = (word: string, y: number, from: number) => { const q = soft(k, from, from + 0.12); return q > 0 && <g key={word} opacity={q.toFixed(3)}><text x="18" y={y} fontSize="12.500" fill={HEAD} letterSpacing="0.4" {...NOTE}>{word}</text><path d={`M18 ${y + 4.5}h${n1(174 * q)}`} stroke={HEAD} strokeWidth="1.600" /></g>; };
  const entry = (y: number, from: number, long: number) => [bar(18, y, 34, from, 3.4, "#9AA6BE", `d${y}`), bar(66, y, long, from + 0.02, 5, "#33405F", `t${y}`), bar(66, y + 10, 118, from + 0.05, 3, "#C2CADB", `a${y}`), bar(66, y + 17, 92, from + 0.07, 3, "#C2CADB", `b${y}`)];
  const dots = (word: string, y: number, count: number, from: number) => { const q = soft(k, from, from + 0.12); return q > 0 && <g key={word} opacity={q.toFixed(3)}><text x="18" y={y + 3.5} fontSize="10" fill="#33405F" {...NOTE}>{word}</text>{range(5).map((i) => <circle key={i} cx={74 + i * 11} cy={y} r="3.600" fill={blend("#DCE4F2", HEAD, clamp01(count * q - i))} />)}</g>; };
  const pen = drawnTo(SIGNATURE, soft(k, 0.86, 1));
  const top = soft(k, 0, 0.14);
  return (
    <g>
      <path d={`M0 0H210V${n1(9 * top)}H0Z`} fill={HEAD} />
      <text x="18" y="37" fontSize="25" fill="#22304F" opacity={top.toFixed(3)} {...NOTE}>Lebenslauf</text>
      {bar(18, 50, 72, 0.06, 5, "#33405F", "name")}
      {[0, 1, 2].map((i) => <React.Fragment key={i}>{top > 0 && <circle cx="134" cy={24 + i * 12} r="3.400" fill={["#FFC53D", "#F0564C", "#2FA866"][i]} opacity={soft(k, 0.05 + i * 0.03, 0.17 + i * 0.03)} />}{bar(143, 24 + i * 12, [48, 40, 45][i], 0.06 + i * 0.03, 3, "#9AA6BE", `c${i}`)}</React.Fragment>)}
      {title("Berufserfahrung", 74, 0.16)}{entry(91, 0.22, 84)}{entry(120, 0.3, 70)}
      {title("Ausbildung", 156, 0.42)}{entry(173, 0.48, 78)}{entry(202, 0.56, 62)}
      {title("Sprachen", 238, 0.66)}{dots("Englisch", 252, 5, 0.7)}{dots("Deutsch", 264, 3, 0.76)}
      {pen.lines.length > 0 && <path d={pen.lines.map(open).join("")} stroke="#2F4FA8" strokeWidth="2.200" fill="none" />}
    </g>
  );
};
const SIGNATURE = wayOf(sample("M140 268C146 246 154 250 148 266C145 276 152 270 158 262C162 257 162 272 168 264C173 257 174 270 182 262C186 259 190 262 194 258M138 276C156 272 176 272 196 274"));

/* ------------------------------------------------------------------ places */
type Plan = { cell: number; scraps: { x: number; y: number; angle: number }[]; sheet: { x: number; y: number; w: number; h: number; tilt: number }; left: { x: number; half: number }; right: { x: number; half: number }; high: number; low: number; loose: number };
const planOf = (page: Page): Plan => {
  const { W, H, isShort, object, text, near, wordsLeft, wordsRight } = page;
  if (isShort) {
    const free = H - near;
    const w = Math.min(486, free * 0.9);
    const half = Math.max(40, Math.min(96, wordsLeft * 0.4));
    return {
      cell: Math.min(27, free / 20), sheet: { x: W * 0.5 - w / 2 - 14, y: near + 40, w, h: w * 1.414, tilt: -2.2 },
      scraps: SCRAPS.map(({ at, angle }) => ({ x: 40 + at[0] * (W - 80), y: near + 56 + at[1] * (free - 60), angle })),
      left: { x: Math.min(wordsLeft - half - 14, wordsLeft * 0.52), half }, right: { x: Math.max(wordsRight + half + 14, W - (W - wordsRight) * 0.52), half }, high: text.top - 30, low: near + 50, loose: 46,
    };
  }
  const [top, low] = [page.ceiling + 16, Math.max(page.ceiling + 230, text.top - 34)];
  const h = low - top;
  const wide = object.x - 130;
  const cell = Math.min(24, h / 15.5);
  const mid = object.y + object.size * 0.5;
  return {
    cell, sheet: { x: W - wide * 0.52 - h * 0.3535, y: top, w: h * 0.707, h, tilt: 1.6 }, scraps: SCRAPS.map(({ at, angle }) => ({ x: 70 + at[0] * (wide - 90), y: top + 10 + at[1] * (h - 20), angle })),
    left: { x: object.x - 40, half: 50 }, right: { x: object.x + object.size + 40, half: 50 }, high: mid - 30, low: mid + 30, loose: 210,
  };
};
const rad = Math.PI / 180;

/** Where a piece is: lying on its paper, beside the words, in the ring, down again, in the sheet. Each stage melts into the next. */
const flightOf = (plan: Plan, object: { x: number; y: number; size: number }, rx: number, piece: Piece, i: number, age: number) => {
  const s = SCRAPS[piece.scrap];
  const lies = plan.scraps[piece.scrap];
  const [c, n] = [Math.cos(lies.angle * rad), Math.sin(lies.angle * rad)];
  const [lx, ly] = [(piece.col + 0.5 - s.cols / 2) * plan.cell, (piece.row + 0.5 - s.rows / 2) * plan.cell];
  const u = object.size / 200;
  const { side, loose } = LOTS[i];
  const wave = Math.sin(age * 0.11 + i * 0.02) * 0.25;
  let x = lies.x + lx * c - ly * n + 26 * soft(age, 0, 16) * side;
  let y = lies.y + lx * n + ly * c - 46 * soft(age, 0, 18);
  const [w1, w2] = [soft(age, 3, 21), soft(age, 32, 50)];
  x = mix(x, plan.left.x + (side + wave) * plan.left.half * 0.8, w1);
  y = mix(y, mix(plan.low, plan.high, soft(age, 12, 44)) + plan.loose * loose, w1);
  const ring = ringAt(i, piece, age, rx);
  x = mix(x, object.x + ring.x * u, w2);
  y = mix(y, object.y + ring.y * u, w2);
  if (!piece.stays) {
    const [w3, w4] = [soft(age, 72, 90), soft(age, 92, LIFE)];
    x = mix(x, plan.right.x + (side - wave) * plan.right.half * 0.8, w3);
    y = mix(y, mix(plan.high, plan.low, soft(age, 77, 104)) + plan.loose * loose, w3);
    if (w4 > 0) {
      const { sheet } = plan;
      const [tx, ty] = [((piece.cell % COLS) + 0.5) / COLS - 0.5, (Math.floor(piece.cell / COLS) + 0.5) / ROWS - 0.5];
      const [sc, sn] = [Math.cos(sheet.tilt * rad), Math.sin(sheet.tilt * rad)];
      x = mix(x, sheet.x + sheet.w / 2 + tx * sheet.w * sc - ty * sheet.h * sn, w4);
      y = mix(y, sheet.y + sheet.h / 2 + tx * sheet.w * sn + ty * sheet.h * sc, w4);
    }
  }
  return { x, y, z: ring.z };
};

/* ------------------------------------------------------------------ things that stay on the desk */
const Mug: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <path d={ellipse(8, 4, 66, 14)} fill={INK} opacity="0.18" /><path d="M48 -74C96 -80 96 -14 44 -20" fill="none" stroke={INK} strokeWidth="21" /><path d="M48 -74C96 -80 96 -14 44 -20" fill="none" stroke="#1F6FEB" strokeWidth="11" />
    <path d="M-54 -96L-46 -6Q-44 6 0 6T46 -6L54 -96Z" fill="#1F6FEB" stroke={INK} strokeWidth="5" /><path d="M-42 -80L-37 -14" stroke="#8FBBFF" strokeWidth="8" /><path d={ellipse(0, -96, 54, 15)} fill="#DCE7FA" stroke={INK} strokeWidth="5" /><path d={ellipse(0, -93, 42, 9.5)} fill="#6B3E1E" />
    <path d={[-14, 12].map((x, j) => { const a = t * 0.05 + j * 2; return `M${x} -112C${n1(x + 12 * Math.sin(a))} -130 ${n1(x - 12 * Math.sin(a + 0.8))} -146 ${n1(x + 8 * Math.sin(a + 1.6))} -166`; }).join("")} fill="none" stroke="#B9C6DE" strokeWidth="7" opacity="0.75" />
  </g>
);
const Pen: React.FC = () => (
  <g><path d="M-92 9H84" stroke={INK} strokeWidth="13" opacity="0.14" transform="translate(6 10)" /><path d="M-96 0L-74 -10H70Q84 -10 84 0T70 10H-74Z" fill="#22304F" stroke={INK} strokeWidth="5" /><path d="M-96 0L-74 -10V10Z" fill="#FFC53D" stroke={INK} strokeWidth="4" /><path d="M-60 -4H20" stroke="#6F83B5" strokeWidth="4" /><path d="M28 -10V10M36 -10V10" stroke="#FFC53D" strokeWidth="5" /><path d="M40 -9H74" stroke="#FFC53D" strokeWidth="5" /></g>
);
const CLIP = "M-20 8V-14a10 10 0 0 1 20 0V14a6 6 0 0 1 -12 0V-8";

/** A piece of desk with a soft, free edge. */
const matOf = (cx: number, cy: number, rx: number, ry: number, seed: number) => poly(range(80).map((i): P => { const a = (i / 80) * Math.PI * 2; const [c, n] = [Math.cos(a), Math.sin(a)]; const wave = 7 * Math.sin(a * 7 + seed) + 5 * Math.sin(a * 13 + seed * 2); return [cx + Math.sign(c) * Math.abs(c) ** 0.32 * (rx + wave), cy + Math.sign(n) * Math.abs(n) ** 0.32 * (ry + wave * 0.6)]; }));

const CvDesk: React.FC<SceneFx> = (props) => {
  const { t, W, H, isLite, isOn, seen } = useFx(props);
  const id = useId().replace(/\W/g, "");
  const page = useMemo(() => pageOf(props.zone, W, H), [props.zone, W, H]);
  const plan = useMemo(() => planOf(page), [page]);
  if (!isOn) return null;
  const { isShort, near, object } = page;
  const { sheet, cell } = plan;
  const come = Math.max(soft(t, -34, -6), soft(t, 0, 18));
  const rx = rxOf(object.size, W);

  // which pieces still belong to their paper, which are under way, which lie in the sheet
  const kept: string[] = SCRAPS.map(() => "");
  const flying = new Sorter();
  const near2 = new Sorter(); // over the sheet
  let settled = "";
  PIECES.forEach((p, i) => {
    const age = t - p.launch;
    if (age <= 0) { if (!p.stays) kept[p.scrap] += `M${n1(p.col * cell - 0.4)} ${n1(p.row * cell - 0.4)}h${n1(cell + 0.8)}v${n1(cell + 0.8)}h${n1(-cell - 0.8)}Z`; return; }
    if (!p.stays && age >= LIFE) { settled += `M${n1((p.cell % COLS) * (sheet.w / COLS) - 0.5)} ${n1(Math.floor(p.cell / COLS) * (sheet.h / ROWS) - 0.5)}h${n1(sheet.w / COLS + 1)}v${n1(sheet.h / ROWS + 1)}h${n1(-sheet.w / COLS - 1)}Z`; return; }
    if (isLite && i % 3 === 0 && !p.stays) return;
    const { x, y, z } = flightOf(plan, object, rx, p, i, age);
    if (z > 0 && isInRing(p, age)) return; // the object part draws it
    const land = p.stays ? 0 : soft(age, 88, LIFE);
    const calm = Math.min(soft(age, 0, 14), 1 - soft(age, 84, LIFE - 2) * (p.stays ? 0 : 1));
    const half = mix(cell / 2, isShort ? 12.5 : 11, soft(age, 4, 30));
    const { u, v, face } = tilted(i, age, calm, (age < 40 ? plan.scraps[p.scrap].angle : sheet.tilt) * rad, mix(half, sheet.w / COLS / 2, land));
    // on the way down it loses its colour: eight small steps
    const tone = land > 0 ? paled(shadeOf(p.scrap, face), Math.round(land * 8)) : shadeOf(p.scrap, face);
    (land > 0 ? near2 : flying).add(tone, quad(x, y, u, v));
  });
  const whole = soft(t, LAST - 14, LAST + 8);
  const start = PIECES.reduce((min, p) => Math.min(min, p.launch), 99) + LIFE;
  const ghost = soft(t, 24, 60) * (1 - whole);
  const write = clamp01((t - start - 14) / (LAST - start + 34));
  const tick = drawnTo(TICK, soft(t, LAST + 14, LAST + 40));
  const badge = soft(t, LAST + 2, LAST + 24);
  const calm = 1.1 * Math.sin(t * 0.022) * whole; // the sheet breathes
  const [bx, by] = isShort ? [sheet.x + sheet.w + 34, H - 132] : [sheet.x + sheet.w + 6, sheet.y + sheet.h - 62];
  const glint = ((t - LAST - 50) % 190) / 60;
  return (
    <Full opacity={seen}>
      <defs>{kept.map((d, i) => d && <clipPath key={i} id={`${id}k${i}`}><path d={d} /></clipPath>)}<clipPath id={`${id}s`}><rect width={sheet.w} height={sheet.h} /></clipPath></defs>
      <g opacity={come.toFixed(3)} transform={`translate(0 ${n1((1 - come) * 50)})`}>
        {isShort ? (
          <>
            {/* the desk from above, across the whole page */}
            <path d={`M-20 ${n1(near + 26)}C${W * 0.25} ${n1(near + 16)} ${W * 0.7} ${n1(near + 34)} ${W + 20} ${n1(near + 22)}V${H + 20}H-20Z`} fill="#F1DCBD" stroke={INK} strokeWidth="6" />
            <path d={range(9).map((i) => { const y = near + 70 + i * 62; const x = W * pick(i, "dg") * 0.7; return `M${n1(x)} ${n1(y)}c80 -10 160 12 ${n1(200 + 160 * pick(i, "dl"))} 0`; }).join("")} stroke="#DDBE93" strokeWidth="4" fill="none" /><path d={`M-20 ${n1(near + 40)}C${W * 0.25} ${n1(near + 30)} ${W * 0.7} ${n1(near + 48)} ${W + 20} ${n1(near + 36)}`} stroke="#FFF3DF" strokeWidth="6" fill="none" />
          </>
        ) : (
          <>{[(object.x - 130) * 0.44, W - (object.x - 130) * 0.44].map((x, j) => (
            <g key={x}>
              {[26, 13, 0].map((more, q) => <path key={more} d={matOf(x, sheet.y + sheet.h / 2, (object.x - 60) * 0.52 + more, sheet.h * 0.5 + 6 + more * 0.7, j + more * 0.05)} fill="#F1DCBD" opacity={[0.3, 0.5, 1][q]} />)}
              <path d={range(6).map((i) => `M${n1(x - 260 + 300 * pick(i, `mg${j}`))} ${n1(sheet.y + (sheet.h * (i + 0.6)) / 6)}c50 -8 90 9 ${n1(130 + 90 * pick(i, "ml"))} 0`).join("")} stroke="#DDBE93" strokeWidth="4" fill="none" />
            </g>
          ))}</>
        )}
        <g transform={isShort ? `translate(122 ${H - 66}) scale(1.12)` : `translate(${n1((object.x - 130) * 0.2)} ${n1(sheet.y + sheet.h - 26)}) scale(1.05)`}><Mug t={t} /></g>
        <g transform={isShort ? `translate(${W - 126} ${H - 330}) rotate(-62)` : `translate(${n1((object.x - 130) * 0.62)} ${n1(sheet.y + sheet.h - 60)}) rotate(-14)`}><Pen /></g>
        <path d={CLIP} transform={isShort ? `translate(190 ${n1(near + 150)}) rotate(38)` : `translate(${n1((object.x - 130) * 0.46)} ${n1(sheet.y + sheet.h * 0.4)}) rotate(38)`} fill="none" stroke="#5E88CF" strokeWidth="5" /><path d={CLIP} transform={isShort ? `translate(82 ${n1(near + 226)}) rotate(-24)` : `translate(${n1((object.x - 130) * 0.76)} ${n1(sheet.y + sheet.h * 0.24)}) rotate(-50)`} fill="none" stroke="#F0564C" strokeWidth="5" />
        {/* the messy papers, eaten away piece by piece */}
        {SCRAPS.map((s, i) => {
          if (!kept[i]) return null;
          const { x, y, angle } = plan.scraps[i];
          const [w, h] = [s.cols * cell, s.rows * cell];
          const isWhole = t <= BREAK + i * SPREAD;
          return <g key={i} transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(angle + 0.8 * Math.sin(t * 0.05 + i))}) translate(${n1(-w / 2)} ${n1(-h / 2)})`}><path d={`M8 10H${n1(w + 8)}V${n1(h + 10)}H8Z`} fill={INK} opacity={(0.13 * (1 - soft(t, BREAK + i * SPREAD, BREAK + i * SPREAD + 18))).toFixed(3)} /><g clipPath={isWhole ? undefined : `url(#${id}k${i})`}><Paper i={i} w={w} h={h} /></g></g>;
        })}
      </g>
      {/* the sheet: first its dashed outline, then cell by cell, then whole */}
      <g transform={`translate(${n1(sheet.x)} ${n1(sheet.y + calm * 2)}) rotate(${n1(sheet.tilt + calm * 0.3)} ${n1(sheet.w / 2)} ${n1(sheet.h / 2)})`}>
        <path d={`M12 16H${n1(sheet.w + 12)}V${n1(sheet.h + 16)}H12Z`} fill={INK} opacity={(0.16 * whole).toFixed(3)} />
        {ghost > 0 && <path d={`M0 0H${n1(sheet.w)}V${n1(sheet.h)}H0Z`} fill="none" stroke="#5E88CF" strokeWidth="4" strokeDasharray="14 12" strokeDashoffset={n1(-t * 0.5)} opacity={(ghost * 0.8).toFixed(3)} />}
        {ghost > 0 && <g opacity={(ghost * 0.2).toFixed(3)}><g transform={`scale(${(sheet.w / 210).toFixed(4)})`}><Cv k={1} /></g></g>}
        {settled && <><path d={settled} fill="#FFFFFF" stroke="#CBD6EC" strokeWidth={n1(2 * (1 - whole))} />{missing > 0 && whole > 0 && <rect width={sheet.w} height={sheet.h} fill="#FFFFFF" opacity={whole} />}</>}
        <path d={`M0 0H${n1(sheet.w)}V${n1(sheet.h)}H0Z`} fill="none" stroke={INK} strokeWidth="5.500" opacity={whole.toFixed(3)} />
        {write > 0 && <g transform={`scale(${(sheet.w / 210).toFixed(4)})`}><Cv k={write} /></g>}
        {glint > 0 && glint < 1 && <g clipPath={`url(#${id}s)`}><path d={`M${n1(mix(-220, sheet.w + 220, glint) - 60)} ${n1(sheet.h)}l160 ${n1(-sheet.h)}h56l-160 ${n1(sheet.h)}Z`} fill="#CFE0FB" opacity={(0.5 * hump(glint, 1)).toFixed(3)} /></g>}
      </g>
      {flying.draw(2.2)}
      {near2.draw(1.6)}
      {/* the tick */}
      {badge > 0 && <g transform={`translate(${n1(bx)} ${n1(by)}) scale(${n1((isShort ? 1.15 : 0.82) * mix(0.6, 1, badge))})`} opacity={Math.min(1, badge * 1.6).toFixed(3)}><circle cx="6" cy="8" r="66" fill={INK} opacity="0.16" /><circle r="66" fill="#22A05A" stroke={INK} strokeWidth="6" /><path d="M-48 -18A51 51 0 0 1 8 -50" stroke="#8FDDB0" strokeWidth="7" fill="none" />{tick.lines.length > 0 && <><path d={tick.lines.map(open).join("")} fill="none" stroke={INK} strokeWidth="25" opacity="0.25" transform="translate(2 5)" /><path d={tick.lines.map(open).join("")} fill="none" stroke="#FFFFFF" strokeWidth="17" /></>}</g>}
    </Full>
  );
};
const TICK = wayOf([[[-32, 2], [-9, 25], [34, -23]]]);

/** The half of the flock that passes in front of the object, and those that stay. */
const CvFlock: React.FC<ObjectFx> = (props) => {
  const { t, W, isLite, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const rx = rxOf(props.size, W);
  const flock = new Sorter();
  const u = props.size / 200;
  PIECES.forEach((p, i) => {
    const age = t - p.launch;
    if (!isInRing(p, age) || (isLite && i % 3 === 0 && !p.stays)) return;
    const { x, y, z } = ringAt(i, p, age, rx);
    if (z <= 0) return;
    const { u: a, v: b, face } = tilted(i, age, 1, 0, (W < 1200 ? 12.5 : 11) / u);
    flock.add(shadeOf(p.scrap, face), quad(x, y, a, b));
  });
  return <OnObject size={props.size} opacity={seen}>{flock.draw(2.2 / u)}</OnObject>;
};
export const cvAssemble = { scene: CvDesk, object: [CvFlock, 6] as const };
