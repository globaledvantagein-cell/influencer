import { soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, beat } from "./objectStyle";
import { type Dot, roundRect } from "./paperShapes";
import { Block, Floor, Line, Mark, Patch, Slab, Tube } from "./SolidParts";
import { type Space, createStand, curveDots, floorView, partOf } from "./solidShapes";

/**
 * Teacher: a blackboard in the German lesson. The chalk writes der, die, das with a table, a lamp and a book beside them
 * (der Tisch, die Lampe, das Buch); then a pointer goes from word to word. Books, an apple and a brass bell stand in front.
 */
const [WOOD, WOOD_D, WOOD_L] = ["#C98F55", "#8F5C2C", "#EBC08D"];
const [SLATE, SLATE_D, SLATE_L] = ["#21594A", "#174237", "#3A7D68"];
const [BRASS, BRASS_D, BRASS_L] = ["#E5B84B", "#A87C18", "#FBE7A8"];
const f = (n: number) => n.toFixed(2);

/* ---------------------------------------------------------------- handwriting: strokes per letter, x to the right, y up from the line, x-height 12 */
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, parts = 14): Dot[] => Array.from({ length: parts + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / parts) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const LETTERS: Record<string, { wide: number; strokes: Dot[][] }> = {
  d: { wide: 15, strokes: [[...arc(5.4, 6, 5.2, 6, 40, 320), [10.6, 3.4]], [[10.6, 21], [10.6, 1.6], [12, 0]]] },
  e: { wide: 14.4, strokes: [[[0.8, 6.6], [10.2, 6.6], ...arc(5.5, 6, 5, 6, 6, 318, 20)]] },
  r: { wide: 11, strokes: [[[1, 12], [1, 0]], [[1, 6.6], ...arc(6, 6.6, 5, 5.2, 160, 62, 7)]] },
  i: { wide: 7.4, strokes: [[[1.6, 12], [1.6, 1.4], [3, 0]], [[1.6, 17.4], [1.8, 18]]] },
  a: { wide: 15.6, strokes: [[...arc(5.4, 6, 5.2, 6, 40, 320), [10.6, 3.4]], [[10.6, 12], [10.6, 1.6], [12, 0]]] },
  s: { wide: 11, strokes: [curveDots([[8.6, 10.4], [5.4, 12], [1.6, 10], [2.4, 7.2], [7.4, 5.2], [8.8, 2.6], [5, 0], [0.8, 1.6]], 5)] },
};
const lengthOf = (dots: Dot[]) => dots.slice(1).reduce((sum, dot, i) => sum + Math.hypot(dot[0] - dots[i][0], dot[1] - dots[i][1]), 0);
/** The strokes of a word on the board (y down), with the share of the writing at which each starts and ends. */
const wordOf = (word: string, x: number, y: number) => {
  let left = x;
  const strokes = [...word].flatMap((letter) => { const { wide, strokes: own } = LETTERS[letter]; const at = left; left += wide; return own.map((dots) => dots.map(([u, v]): Dot => [at + u, y - v])); });
  const whole = strokes.reduce((sum, dots) => sum + lengthOf(dots), 0);
  let done = 0;
  return { right: left - 2, strokes: strokes.map((dots) => { const from = done / whole; done += lengthOf(dots); return { dots, from, to: done / whole }; }) };
};
const TABLE: Dot[][] = [[[-15, -6], [15, -6], [19, 0], [-19, 0], [-15, -6]], [[-16, 0], [-16, 15]], [[16, 0], [16, 15]], [[-11, 0], [-11, 9]], [[11, 0], [11, 9]]];
const LAMP: Dot[][] = [[[-6, -12], [6, -12], [12, 0], [-12, 0], [-6, -12]], [[0, 0], [0, 12]], [[-8, 13], [8, 13]], [[6, 0], [6, 6]]];
const BOOK: Dot[][] = [[[0, -7], ...curveDots([[-6, -10], [-13, -10], [-18, -8]], 4), [-18, 9], ...curveDots([[-13, 7], [-6, 7], [0, 10]], 4), [0, -7]], [[0, -7], ...curveDots([[6, -10], [13, -10], [18, -8]], 4), [18, 9], ...curveDots([[13, 7], [6, 7], [0, 10]], 4)], [[-13, -4], [-5, -4]], [[-13, 1], [-5, 1]], [[5, -4], [13, -4]], [[5, 1], [13, 1]]];
const ROWS = [
  { ...wordOf("der", -60, -21), y: -21, at: 12, colour: "#9CC2FF", picture: TABLE },
  { ...wordOf("die", -60, 9), y: 9, at: 37, colour: "#FF9DA2", picture: LAMP },
  { ...wordOf("das", -60, 39), y: 39, at: 62, colour: "#8FE3B0", picture: BOOK },
];
/** Where the chalk stands when the share `p` of a word is written. */
const chalkAt = (row: (typeof ROWS)[number], p: number): Dot => { const stroke = row.strokes.find(({ to }) => p <= to) ?? row.strokes[row.strokes.length - 1]; const shown = partOf(stroke.dots, (p - stroke.from) / (stroke.to - stroke.from)); return shown[shown.length - 1]; };

/** A line of chalk: full in the middle, crumbly at its edges. */
const Chalk = ({ on, dots, colour, width }: { on: Space; dots: Dot[]; colour: string; width: number }) => {
  const placed = dots.map(([x, y]) => on(x, y));
  return <><Line dots={placed} isOpen stroke={colour} width={width * 1.08} opacity={0.5} dash="1.1 0.9 0.5 1.3" cap="butt" /><Line dots={placed} isOpen stroke={colour} width={width * 0.78} /></>;
};

const BOOKS: { x: number; wide: number; high: number; fill: string; dark: string; light: string; at: number }[] = [
  { x: -86, wide: 56, high: 11, fill: BLUE, dark: BLUE_D, light: BLUE_L, at: 8 }, { x: -83, wide: 50, high: 9.4, fill: RED, dark: RED_D, light: "#FF7A80", at: 11 }, { x: -85, wide: 52, high: 10, fill: YELLOW, dark: YELLOW_D, light: YELLOW_L, at: 14 },
];
const Apple = () => (
  <>
    <ellipse cx="1" cy="0.4" rx="10" ry="2.4" fill={INK} opacity="0.3" /><path d="M0 -15.6 C-5 -19.4 -13.4 -17 -13.2 -8.6 C-13 -2 -7.6 1.8 -4 0.6 Q0 -0.6 4 0.6 C7.6 1.8 13 -2 13.2 -8.6 C13.4 -17 5 -19.4 0 -15.6 Z" fill={RED} stroke={INK} strokeWidth="3" /><path d="M7.4 -15.4 C12 -12.6 11.4 -2.6 5.4 -0.8 C8.4 -5 9 -11 7.4 -15.4 Z" fill={RED_D} />
    <path d="M-9.6 -8 Q-9.4 -12.6 -6 -14" fill="none" stroke="#FF9DA2" strokeWidth="2.2" /><path d="M-4 -15 Q0 -12.4 4 -15" fill="none" stroke={INK} strokeWidth="1.8" /><path d="M0 -14 Q0 -19 2.4 -21.6" fill="none" stroke={INK} strokeWidth="3.4" /><path d="M0.2 -14.6 Q0.4 -18.8 2.2 -21" fill="none" stroke={WOOD_D} strokeWidth="1.2" />
    <path d="M1.4 -18 Q6 -24.6 13 -21.6 Q9 -15.4 1.4 -18 Z" fill={GREEN} stroke={INK} strokeWidth="1.8" /><path d="M3.6 -18.6 Q7.4 -19 10.4 -20.8" fill="none" stroke={GREEN_D} strokeWidth="1" />
  </>
);
const Bell = () => (
  <>
    <ellipse rx="15" ry="3.6" fill={INK} opacity="0.28" /><path d="M-4 -34 C-4.6 -30 -3 -27 -3.4 -24 H3.4 C3 -27 4.6 -30 4 -34 C5.6 -37 4.6 -43.6 0 -43.6 C-4.6 -43.6 -5.6 -37 -4 -34 Z" fill={WOOD} stroke={INK} strokeWidth="2.6" /><path d="M1.4 -42 Q4 -38.6 2.4 -34 Q3 -30 1.8 -25 H0.6 Q2 -34 1.4 -42 Z" fill={WOOD_D} /><path d="M-2.6 -39 Q-2 -41 -0.6 -41.4" fill="none" stroke={WOOD_L} strokeWidth="1.4" />
    <path d="M-3.6 -25 H3.6 L4.4 -21.4 C10.6 -20 9.4 -7 15.4 -3 Q15.6 0.6 0 1.4 Q-15.6 0.6 -15.4 -3 C-9.4 -7 -10.6 -20 -4.4 -21.4 Z" fill={BRASS} stroke={INK} strokeWidth="3" /><path d="M5.4 -18.6 C8.4 -16 7.6 -6 13 -2.8 Q12 -0.8 5 -0.4 C6.6 -7 6 -14 3.4 -19.4 Z" fill={BRASS_D} /><path d="M-6 -16.6 Q-7.6 -9 -10 -5.6" fill="none" stroke={BRASS_L} strokeWidth="2.4" /><path d="M-13 -4.4 Q0 -1.4 13 -4.4 M-4.6 -21 Q0 -19.6 4.6 -21" fill="none" stroke={INK} strokeWidth="1.3" />
  </>
);
/** The pointer along the x axis, its tip at 0: wood that gets thicker, a grip, a red tip. */
const Pointer = ({ long }: { long: number }) => (
  <>
    <path d={`M0 -1.6 L${f(long)} -3.4 V3.4 L0 1.6 Z`} fill={WOOD} stroke={INK} strokeWidth="2.6" /><path d={`M4 1 L${f(long)} 2.6 V1 L4 0.4 Z`} fill={WOOD_D} /><path d={`M5 -0.6 L${f(long - 32)} -1.7`} stroke={WOOD_L} strokeWidth="1.1" />
    <path d={`M${f(long - 28)} -4.4 H${f(long - 2)} Q${f(long + 2)} 0 ${f(long - 2)} 4.4 H${f(long - 28)} Z`} fill={BLUE} stroke={INK} strokeWidth="2.4" />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${f(long - 23 + i * 5)} -3.4 V3.4`} stroke={BLUE_D} strokeWidth="1.6" />)}<circle r="3.8" fill={RED} stroke={INK} strokeWidth="2.2" /><circle cx="-1" cy="-1.2" r="1" fill={PAPER} />
  </>
);

const [POINT, EVERY] = [82, 58]; // the pointer comes, and how long it stays with a word

export const TeacherObject: Draw = ({ t }) => {
  const up = soft(t, 0, 21);
  const board = createStand(floorView, { foot: 34, high: 105, lean: 7 + (1 - up) * 50 });
  const tray: Space = (u, v, w = 0) => board(u, 61 - w, 9 - v);
  const active = ROWS.findIndex(({ at }) => t < at + 16.5);
  const writing = active < 0 ? null : ROWS[active];
  // the chalk goes from the end of one word to the start of the next, and home to the tray after the last
  const last = chalkAt(ROWS[2], 1);
  const home = soft(t, 80, 92);
  const chalk = ((): Dot => {
    if (!writing) return [last[0] + (2 - last[0]) * home, last[1] + (54 - last[1]) * home];
    const [x, y] = chalkAt(writing, soft(t, writing.at, writing.at + 16));
    const from: Dot = active > 0 ? chalkAt(ROWS[active - 1], 1) : [20, 54];
    const go = soft(t, writing.at - 9, writing.at);
    return [from[0] + (x - from[0]) * go, from[1] + (y - from[1]) * go];
  })();
  const isHeld = t > 3 && t < 94;
  const [chalkX, chalkY] = board(chalk[0], chalk[1], 1);
  // the pointer: its tip goes under one word after the other
  const shown = soft(t, POINT, POINT + 24);
  const n = Math.max(0, Math.floor((t - POINT) / EVERY));
  const go = soft(t - POINT - n * EVERY, EVERY - 20, EVERY);
  const [now, next] = [n, n + 1].map((k): Dot => { const row = ROWS[k % 3]; return [row.right + 4, row.y + 1]; });
  const tip = board(now[0] + (next[0] - now[0]) * go, now[1] + (next[1] - now[1]) * go + Math.sin(t / 17) * 0.8, 5);
  const grip: Dot = [148 + (tip[0] - 80) * 0.1, 180 - (150 - tip[1]) * 0.06];
  const ringing = beat(t, 74, 120, 66);
  const swing = Math.sin(ringing * Math.PI * 7) * 7 * (1 - ringing) ** 1.4;
  const rise = (at: number) => soft(t, at, at + 13);
  const [appleX, appleY] = floorView(-58, 12, 30.4);
  const [bellX, bellY] = floorView(14, 9, 0);
  const apple = rise(16);
  return (
    <>
      <Floor fill="#E2C49B" edge="#A6763F">
        {[12, 25, 40].map((y) => <Line key={y} dots={[floorView(-95 + y * 0.12, y), floorView(95 - y * 0.12, y)]} isOpen stroke="#C39C68" width={1.2} />)}
        {[[-50, 0, 12], [30, 0, 12], [-14, 12, 25], [66, 12, 25], [-64, 25, 40], [20, 25, 40], [-10, 40, 57], [58, 40, 57]].map(([x, a, b]) => <Line key={`${x} ${a}`} dots={[floorView(x, a), floorView(x, b)]} isOpen stroke="#C39C68" width={1.2} />)}
        <Line dots={[floorView(-66, 30), floorView(70, 30), floorView(80, 54), floorView(-58, 54)]} fill={INK} opacity={0.13} />
      </Floor>
      {/* back legs, front legs, rail between them */}
      {[-1, 1].map((m) => <Tube key={m} dots={[board(m * 48, 40, -5), floorView(m * 50, 52, 0)]} fill={WOOD_D} width={5} line={2} cap="butt" />)}
      <Tube dots={[board(-57, 84, -3), board(57, 84, -3)]} fill={WOOD_D} width={4.4} line={2} cap="butt" />
      {[-1, 1].map((m) => <g key={m}><Tube dots={[board(m * 54, 44, -2), board(m * 62, 105, -2)]} fill={WOOD} light={WOOD_L} width={7.4} line={2.3} cap="butt" /><Line dots={[board(m * 62 - 5.4, 106, -2), board(m * 62 + 5.4, 106, -2), board(m * 62 + 5, 101.6, -2), board(m * 62 - 5.4, 101.6, -2)]} fill={INK} /></g>)}

      <Slab on={board} dots={roundRect(-84, -58, 84, 60, 5, 5)} back={-6} front={0} fill={WOOD} dark={WOOD_D} light={WOOD_L} line={3}>
        {/* frame: mitred corners, grain */}
        <Mark on={board} dots={[[-81.6, 58], [-75, 51], [75, 51], [81.6, 58]]} isClosed fill={WOOD_D} /><Mark on={board} dots={[[82, -56], [75, -49], [75, 51], [82, 58]]} isClosed fill="#AE7640" />
        {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => <Mark key={`${u} ${v}`} on={board} dots={[[u * 75, v < 0 ? -49 : 51], [u * 82.6, v < 0 ? -56.6 : 58.6]]} stroke={INK} width={1.3} />)}
        <Mark on={board} dots={[[-76, -54.6], [30, -54.6]]} stroke={WOOD_L} width={1.8} /><Mark on={board} dots={[[-80, -44], [-80, 20]]} stroke={WOOD_L} width={1.6} /><Mark on={board} dots={[[-40, -52], [10, -52]]} stroke={WOOD_D} width={0.9} /><Mark on={board} dots={[[79, -30], [79, 24]]} stroke={WOOD_D} width={0.9} />
        <Patch on={board} box={[-75, -49, 75, 51]} round={2} fill={SLATE} stroke={INK} width={2.6} /><Mark on={board} dots={[[-73.4, 40], [-73.4, -47.4], [73.4, -47.4]]} stroke={SLATE_D} width={2.4} />
        {/* wiped places */}
        {([[[20, -40], [40, -36], [66, -41]], [[-68, 46], [-44, 42], [-18, 46]], [[46, 34], [58, 30], [68, 33]]] as Dot[][]).map((dots) => <Mark key={dots[0][0]} on={board} dots={curveDots(dots, 6)} stroke={SLATE_L} width={6} opacity={0.35} />)}
        {ROWS.map((row, i) => {
          const p = soft(t, row.at, row.at + 16);
          const drawn = soft(t, row.at + 9, row.at + 25);
          const told = soft(t, POINT + 14, POINT + 26) * (n % 3 === i ? 1 - go : (n + 1) % 3 === i ? go : 0);
          return (
            <g key={row.y}>
              {p > 0.01 && row.strokes.map(({ dots, from, to }) => p > from && <Chalk key={from} on={board} dots={partOf(dots, (p - from) / (to - from))} colour={row.colour} width={4.6} />)}
              {told > 0.02 && <Mark on={board} dots={[[-61, row.y + 5.4], [-61 + (row.right + 62) * told, row.y + 4.6]]} stroke={PAPER} width={2.4} />}
              {row.picture.map((dots, k) => { const share = Math.min(1, Math.max(0, drawn * row.picture.length - k)); return share > 0.02 && <Chalk key={k} on={board} dots={partOf(dots.map(([u, v]): Dot => [44 + u, row.y - 8 + v]), share)} colour={row.colour} width={2.5} />; })}
              {told > 0.02 && i === 1 && [-1, 0, 1].map((m) => <Mark key={m} on={board} dots={[[44 + m * 7, row.y - 4], [44 + m * 10, row.y - 4 + 5 * told]]} stroke="#FFE9A8" width={1.6} opacity={told} />)}
            </g>
          );
        })}
      </Slab>
      {/* tray with chalk and sponge */}
      <Block on={tray} at={[-62, 0, 0]} size={[124, 8, 4]} tones={{ top: WOOD_L, front: WOOD, left: WOOD, right: WOOD_D, back: WOOD, bottom: WOOD_D }} line={3.4} />
      <Tube dots={[tray(-20, 4, 6), tray(-9, 4, 6)]} fill={PAPER} width={2.6} line={1.3} />{!isHeld && <Tube dots={[tray(-3, 4, 6), tray(9, 4, 6)]} fill={PAPER} width={2.6} line={1.3} />}
      <Block on={tray} at={[20, 1.4, 4]} size={[23, 5, 7]} tones={{ top: YELLOW_L, front: YELLOW, left: YELLOW, right: YELLOW_D, back: YELLOW, bottom: YELLOW_D }} line={2.8} />{[[24, 8], [30, 7], [36, 9], [33, 10], [27, 6]].map(([u, w]) => { const [x, y] = tray(u, 1.4, w); return <circle key={u} cx={f(x)} cy={f(y)} r="0.8" fill={YELLOW_D} />; })}
      {/* the writing chalk and its dust */}
      {isHeld && (
        <>
          {writing && t > writing.at && [0, 1, 2, 3, 4].map((i) => { const life = ((t + i * 4.4) % 22) / 22; return <circle key={i} cx={f(chalkX + ((i * 7) % 5) - 2)} cy={f(chalkY + 2 + life * 12)} r={f(1.1 * swell(life))} fill={PAPER} opacity="0.8" />; })}
          <g transform={`translate(${f(chalkX)} ${f(chalkY)}) rotate(${f(90 - 52 * soft(t, 3, 12) * (1 - home))})`} strokeLinejoin="round"><path d="M-2.4 0 V-16 H2.4 V1 Z" fill={PAPER} stroke={INK} strokeWidth="2.2" /><path d="M0.9 -15 V-0.6" stroke={PAPER_D} strokeWidth="1.8" /></g>
        </>
      )}

      {/* books, apple, hand bell */}
      {BOOKS.map(({ x, wide, high, fill, dark, light, at }, i) => {
        const p = rise(at);
        const from = BOOKS.slice(0, i).reduce((sum, book) => sum + book.high, 0) + (1 - p) * 26;
        const spine: Space = (u, v, w = 0) => floorView(x + u, 5 - w, from + high - v);
        return p > 0.02 && (
          <g key={x} opacity={soft(t, at, at + 2)}>
            <Block on={floorView} at={[x, 5, from]} size={[wide, 18, high]} tones={{ top: light, front: fill, left: PAPER, right: dark, back: fill, bottom: dark }} line={3.8} />
            {i !== 1 ? <><Mark on={spine} dots={[[4, 1.4], [4, high - 1.4]]} stroke={light} width={1.6} /><Mark on={spine} dots={[[8, 1.4], [8, high - 1.4]]} stroke={dark} width={1.4} /><Mark on={spine} dots={[[wide - 5, 1.4], [wide - 5, high - 1.4]]} stroke={dark} width={2} /><Patch on={spine} box={[14, high * 0.27, 36, high * 0.73]} round={1} fill={PAPER} stroke={INK} width={1} /></>
              : <><Mark on={spine} dots={[[1.4, 2.4], [wide - 5, 2.4], [wide - 5, high - 2.4], [1.4, high - 2.4]]} isClosed fill="#F6EBD2" stroke={INK} width={1.2} />{[4, 5.6].map((v) => <Mark key={v} on={spine} dots={[[3, v], [wide - 7, v]]} stroke="#CDB98E" width={0.7} />)}</>}
          </g>
        );
      })}
      {apple > 0.02 && <g transform={`translate(${f(appleX)} ${f(appleY - (1 - apple) * 14)}) scale(${f(0.2 + 0.8 * apple)})`} strokeLinejoin="round" strokeLinecap="round"><Apple /></g>}
      {rise(12) > 0.02 && <g transform={`translate(${f(bellX)} ${f(bellY)}) scale(${f(0.2 + 0.8 * rise(12))}) rotate(${f(swing)} 0 -1)`} strokeLinejoin="round" strokeLinecap="round"><Bell /></g>}
      {ringing > 0 && [0, 1].map((i) => { const p = Math.min(1, Math.max(0, ringing * 1.5 - i * 0.3)); return p > 0 && p < 1 && [-1, 1].map((m) => <path key={`${i} ${m}`} d={`M${f(bellX + m * (18 + p * 9))} ${f(bellY - 24 - p * 2)} q${m * 4} 8 0 16`} fill="none" stroke={YELLOW_D} strokeWidth={f(2.6 * swell(p))} strokeLinecap="round" />); })}
      {/* the pointer grows out of its grip */}
      {shown > 0.01 && <g transform={`translate(${f(grip[0])} ${f(grip[1])}) scale(${f(0.2 + 0.8 * shown)}) translate(${f(-grip[0])} ${f(-grip[1])}) translate(${f(tip[0])} ${f(tip[1])}) rotate(${f((Math.atan2(grip[1] - tip[1], grip[0] - tip[0]) * 180) / Math.PI)})`} strokeLinejoin="round"><Pointer long={Math.hypot(grip[0] - tip[0], grip[1] - tip[1])} /></g>}
    </>
  );
};
