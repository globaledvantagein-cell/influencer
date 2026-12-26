import { mix, pick, range } from "../vfxTools";
import { type Dot, hold } from "./pack31Page";

/**
 * Jigsaw pieces for `answerPuzzle`. Two neighbours share one edge line, so they fit without a gap. The knob of an edge has a neck that is
 * narrower than its head: that is what locks two pieces. Everything is worked out once per page and only read afterwards.
 */
const NECK = 0.062;
const HEAD: Dot = [0.118, 0.165]; // radius, distance of its middle from the edge
/** An edge from 0 to 1 with a knob to the side of plus. */
const KNOB: Dot[] = [[0.5 - NECK, 0], ...range(9).map((i): Dot => { const a = ((-122 - i * 37 + 0) * Math.PI) / 180; return [0.5 + Math.cos(a) * HEAD[0], HEAD[1] + Math.sin(a) * HEAD[0]]; }), [0.5 + NECK, 0]];
/** Dots of the edge a → b without its end; `knob` = +1, -1 or 0 (straight), `along` moves the knob a little. */
const edgeOf = (a: Dot, b: Dot, knob: number, along: number): Dot[] => {
  if (!knob) return [a];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return [a, ...KNOB.map(([u, v]): Dot => [a[0] + dx * (u + along) - dy * v * knob, a[1] + dy * (u + along) + dx * v * knob])];
};
const back = (a: Dot, b: Dot, knob: number, along: number): Dot[] => { const list = [...edgeOf(a, b, knob, along), b]; return list.reverse().slice(0, -1); };
const signOf = (i: number, j: number, what: string) => (pick(i * 97 + j, `jig${what}`) < 0.5 ? -1 : 1);
const shiftOf = (i: number, j: number, what: string) => (pick(i * 97 + j, `jis${what}`) - 0.5) * 0.12;

export type Piece = { mid: Dot; shape: Dot[]; col: number; row: number; last: boolean; low: boolean };
const middleOf = (shape: readonly Dot[]): Dot => { const xs = shape.map((p) => p[0]); const ys = shape.map((p) => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
const pieceOf = (dots: Dot[], col: number, row: number, low: boolean): Piece => { const mid = middleOf(dots); return { mid, shape: dots.map(([x, y]): Dot => [x - mid[0], y - mid[1]]), col, row, low, last: false }; };

export type Bridge = { left: number; right: number; cell: number; spans: number; pier: number; deck: (x: number) => number; arch: (x: number) => number; foot: number; thin: number };
/** The shape of the bridge: `deck` = upper edge, `arch` = lower edge of the masonry at x. */
export const bridgeOf = ({ left, right, top, foot, camber, thin, spans, pier, cell }: { left: number; right: number; top: number; foot: number; camber: number; thin: number; spans: number; pier: number; cell: number }): Bridge => {
  const wide = right - left;
  const deck = (x: number) => { const u = hold((x - left) / wide, 0, 1); return top + camber * (2 * u - 1) ** 2; };
  const one = (wide - pier * (spans + 1)) / spans;
  const arch = (x: number) => {
    const at = x - left - pier;
    const n = Math.floor(at / (one + pier));
    const u = at - n * (one + pier);
    if (at < 0 || n >= spans || u > one) return foot;
    const q = (2 * u) / one - 1;
    const crown = deck(left + pier + n * (one + pier) + one / 2) + thin;
    return Math.min(foot, crown + (foot - crown) * (1 - Math.sqrt(Math.max(0, 1 - q * q * 0.985))) * 1.02);
  };
  return { left, right, cell, spans, pier, deck, arch, foot, thin };
};

/** The front of the bridge cut into pieces. Rows follow the deck; what is below the arch is cut off exactly along it. */
export const piecesOf = (b: Bridge): Piece[] => {
  const cols = Math.round((b.right - b.left) / b.cell);
  const w = (b.right - b.left) / cols;
  const node = (i: number, j: number): Dot => { const x = b.left + i * w; return [x, b.deck(x) + j * b.cell]; };
  const cut = ([x, y]: Dot): Dot => { const u = hold(x, b.left, b.right); return [u, Math.min(b.arch(u), Math.max(b.deck(u), y))]; };
  const out: Piece[] = [];
  for (let i = 0; i < cols; i++) {
    const deep = range(5).map((n) => { const x = b.left + (i + n / 4) * w; return (b.arch(x) - b.deck(x)) / b.cell; });
    const rows = Math.max(1, Math.round((deep[1] + deep[2] + deep[3]) / 3));
    const lowest = Math.ceil(Math.max(...deep)) + 1; // the last piece takes what is left below it
    for (let j = 0; j < rows; j++) {
      const until = j === rows - 1 ? Math.max(rows, lowest) : j + 1;
      const isEdge = [i === 0, i === cols - 1];
      const topSide = j === 0 ? range(5).map((n): Dot => { const x = b.left + (i + n / 5) * w; return [x, b.deck(x)]; }) : edgeOf(node(i, j), node(i + 1, j), signOf(i, j, "h"), shiftOf(i, j, "h"));
      const rightSide = range(until - j).flatMap((n) => edgeOf(node(i + 1, j + n), node(i + 1, j + n + 1), isEdge[1] ? 0 : signOf(i + 1, j + n, "v"), shiftOf(i + 1, j + n, "v")));
      const lowSide = j === rows - 1 ? range(6).map((n): Dot => [b.left + (i + 1 - n / 6) * w, 1e5]) : back(node(i, j + 1), node(i + 1, j + 1), signOf(i, j + 1, "h"), shiftOf(i, j + 1, "h"));
      const leftSide = range(until - j).flatMap((n) => { const m = until - 1 - n; return back(node(i, m), node(i, m + 1), isEdge[0] ? 0 : signOf(i, m, "v"), shiftOf(i, m, "v")); });
      out.push(pieceOf([...topSide, ...rightSide, ...lowSide, ...leftSide].map(cut), i, j, j === rows - 1));
    }
  }
  // the keystone: the piece of the upper row that is nearest to the middle
  const mid = (b.left + b.right) / 2;
  out.reduce((a, q) => (q.row === 0 && Math.abs(q.mid[0] - mid) < Math.abs(a.mid[0] - mid) ? q : a), out[0]).last = true;
  return out;
};

/** A ring (an oval band) cut into pieces, for the frame round the object. Angles start at the top. */
export const ringPieces = (rx: number, ry: number, inner: number, many: number, rows: number, cx: number, cy: number): Piece[] => {
  const at = ([u, v]: Dot): Dot => { const a = (u / many) * Math.PI * 2 - Math.PI / 2; const k = mix(1, inner, v / rows); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; };
  const out: Piece[] = [];
  for (let i = 0; i < many; i++) for (let j = 0; j < rows; j++) {
    const [u0, u1] = [i - 0.5, i + 0.5];
    const flat = (v: number, isBack: boolean) => range(5).map((n): Dot => [isBack ? mix(u1, u0, n / 5) : mix(u0, u1, n / 5), v]);
    const topSide = j === 0 ? flat(0, false) : edgeOf([u0, j], [u1, j], signOf(i, j, "r"), 0);
    const lowSide = j === rows - 1 ? flat(rows, true) : back([u0, j + 1], [u1, j + 1], signOf(i, j + 1, "r"), 0);
    const side = (n: number) => signOf(n % many, j, "s");
    out.push(pieceOf([...topSide, ...edgeOf([u1, j], [u1, j + 1], side(i + 1), 0), ...lowSide, ...back([u0, j], [u0, j + 1], side(i), 0)].map(at), i, j, false));
  }
  out[0].last = true;
  return out;
};
