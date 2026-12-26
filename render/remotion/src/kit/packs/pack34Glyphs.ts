import { INK } from "../vfxTools";
import { blend, type C, down, line, mix, oval, type P, poly, put, range, rgba, shaded } from "./pack34Page";

/**
 * Huge sheet-metal letters as sign makers build them: a deep body, a bright rim, a sunk face, sockets with bulbs along the middle of the
 * strokes. J, O, B and an arrow, in units of their height (0 = top, 1 = foot), pulled into depth towards one vanishing point.
 */
export type GlyphName = "J" | "O" | "B" | "arrow";
type Glyph = { w: number; loops: P[][]; bulbs: P[] };
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 22, round = 2): P[] => range(n + 1).map((i) => {
  const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const m = 1 / (Math.abs(c) ** round + Math.abs(s) ** round) ** (1 / round);
  return [cx + c * rx * m, cy + s * ry * m];
});
/** Points at even distances along a line. */
const along = (points: P[], n: number, isClosed = false): P[] => {
  const all = isClosed ? [...points, points[0]] : points;
  const far = all.slice(1).map(([x, y], i) => Math.hypot(x - all[i][0], y - all[i][1]));
  const whole = far.reduce((a, b) => a + b, 0);
  return range(n).map((i) => {
    let left = (whole * i) / (isClosed ? n : n - 1);
    let k = 0;
    while (k < far.length - 1 && left > far[k]) left -= far[k++];
    const p = Math.min(1, left / far[k]);
    return [mix(all[k][0], all[k + 1][0], p), mix(all[k][1], all[k + 1][1], p)];
  });
};
export const GLYPHS: Record<GlyphName, Glyph> = {
  J: {
    w: 0.62,
    loops: [[[0.35, 0], [0.62, 0], [0.62, 0.69], ...arc(0.31, 0.69, 0.31, 0.31, 0, 180, 30, 2.3), [0, 0.6], [0.26, 0.6], [0.26, 0.69], ...arc(0.305, 0.69, 0.045, 0.06, 180, 0, 10), [0.35, 0.69]]],
    bulbs: along([[0.485, 0.09], [0.485, 0.69], ...arc(0.31, 0.69, 0.175, 0.185, 0, 180, 20), [0.13, 0.68]], 13),
  },
  O: {
    w: 0.72,
    loops: [arc(0.36, 0.5, 0.36, 0.5, -90, 270, 60, 2.6).slice(0, -1), arc(0.36, 0.5, 0.105, 0.25, -90, 270, 40, 2.6).slice(0, -1)],
    bulbs: along(arc(0.36, 0.5, 0.232, 0.375, -90, 270, 60, 2.6).slice(0, -1), 18, true),
  },
  B: {
    w: 0.68,
    loops: [
      [[0, 0], [0.34, 0], ...arc(0.34, 0.25, 0.3, 0.25, -90, 62, 20, 2.3), ...arc(0.34, 0.735, 0.34, 0.265, -58, 90, 20, 2.3), [0, 1]],
      [[0.26, 0.185], [0.33, 0.185], ...arc(0.33, 0.265, 0.055, 0.08, -90, 90, 10), [0.26, 0.345]],
      [[0.26, 0.625], [0.34, 0.625], ...arc(0.34, 0.72, 0.07, 0.095, -90, 90, 10), [0.26, 0.815]],
    ],
    bulbs: [...along([[0.13, 0.09], [0.13, 0.91]], 8), ...along([[0.24, 0.092], [0.34, 0.092], ...arc(0.34, 0.27, 0.178, 0.178, -90, 90, 14), [0.26, 0.485]], 6), ...along([...arc(0.35, 0.71, 0.21, 0.2, -52, 90, 14), [0.25, 0.91]], 6)],
  },
  arrow: {
    w: 1.36,
    loops: [[[0, 0.5], [0.5, 0], [0.5, 0.27], [1.36, 0.27], [1.2, 0.5], [1.36, 0.73], [0.5, 0.73], [0.5, 1]]],
    bulbs: [...along([[0.4, 0.22], [0.13, 0.5], [0.4, 0.78]], 7), ...along([[0.5, 0.39], [1.18, 0.39]], 6), ...along([[0.5, 0.61], [1.18, 0.61]], 6)],
  },
};

export type Spot = { name: GlyphName; x: number; y: number; h: number; sx?: number }; // upper left corner and height in pixels; `sx` = how much wider than drawn
export type Skin = { face: string; low: string; rim: string; side: string; sideDark: string; glass: string };
/** Primer and the three finished coats. Black, red and gold, as in the flag. */
export const SKINS: Record<"primer" | "J" | "O" | "B" | "arrow", Skin> = {
  primer: { face: "#D5DBE6", low: "#B9C2D2", rim: "#F2F5FA", side: "#A4AFC2", sideDark: "#7D8AA2", glass: "#EEF2F8" },
  J: { face: "#2A2D36", low: "#14161C", rim: "#5C6372", side: "#3A3F4B", sideDark: "#14161C", glass: "#8F8A7A" },
  O: { face: "#E8323A", low: "#B8141D", rim: "#FF8A84", side: "#B8141D", sideDark: "#7A0B12", glass: "#F2B9A6" },
  B: { face: "#FFCE2E", low: "#F0AC10", rim: "#FFF0B0", side: "#D8940A", sideDark: "#9A6404", glass: "#FFF3CC" },
  arrow: { face: "#2F7DF3", low: "#1554C0", rim: "#9CC3FF", side: "#1554C0", sideDark: "#0C2F70", glass: "#BFD6F8" },
};
const loopsAt = ({ name, x, y, h, sx = 1 }: Spot) => GLYPHS[name].loops.map((loop) => loop.map(([u, v]): P => [x + u * h * sx, y + v * h]));
export const bulbsOf = ({ name, x, y, h, sx = 1 }: Spot): P[] => GLYPHS[name].bulbs.map(([u, v]) => [x + u * h * sx, y + v * h]);
export const widthOf = ({ name, h, sx = 1 }: Spot) => GLYPHS[name].w * h * sx;

/** How far the back of a letter lies behind its front: its size there. */
const BACK = 0.8;
const STEPS = 46;
/** Paints a whole letter. `eye` = the point everything in depth runs to. */
export const paintGlyph = (c: C, spot: Spot, { face, low, rim, side, sideDark, glass }: Skin, [ex, ey]: P) => {
  const loops = loopsAt(spot);
  const u = spot.h / 430;
  const deep = ([x, y]: P, d: number): P => { const k = mix(1, BACK, d); return [ex + (x - ex) * k, ey + (y - ey) * k]; };
  // four kinds of walls, by where they look: up into the light, left, right, down
  const walls = [0, 1, 2, 3].map((): [P, P][] => []);
  const corners: P[] = [];
  loops.forEach((loop, n) => loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length];
    const next = loop[(i + 2) % loop.length];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = Math.hypot(dx, dy);
    if (long < 0.01) return;
    const [nx, ny] = [(dy / long) * (n ? -1 : 1), (-dx / long) * (n ? -1 : 1)];
    walls[ny < -0.55 ? 0 : ny > 0.55 ? 3 : nx < 0 ? 1 : 2].push([a, b]);
    const turn = Math.abs(Math.atan2(dx * (next[1] - b[1]) - dy * (next[0] - b[0]), dx * (next[0] - b[0]) + dy * (next[1] - b[1])));
    if (turn > 0.7) corners.push(b);
  }));
  const tones = [blend(side, "#FFFFFF", 0.3), side, blend(side, sideDark, 0.45), sideDark];
  const outline = loops.map((loop) => poly(...loop)).join("");
  put(c, loops.map((loop) => poly(...loop.map((p) => deep(p, 1)))).join(""), { line: INK, width: 9 * u });
  for (let s = STEPS; s >= 0; s--) {
    const d = s / STEPS;
    walls.forEach((list, i) => put(c, list.map(([a, b]) => line(deep(a, d), deep(b, d))).join(""), { line: s % 23 === 11 ? blend(tones[i], INK, 0.35) : blend(tones[i], sideDark, d * 0.5), width: 4.4 * u }));
    c.fillStyle = INK;
    for (const p of corners) { const [x, y] = deep(p, d); c.beginPath(); c.arc(x, y, 2 * u, 0, 7); c.fill(); }
  }
  // the front: bright rim, face sunk behind it with a shadow under the upper edge, a soft gloss
  const { y, h } = spot;
  put(c, outline, { fill: down(c, y, y + h, [0, blend(rim, "#FFFFFF", 0.35)], [1, rim]), line: INK, width: 7 * u, hasHoles: true });
  c.save();
  c.clip(new Path2D(outline), "evenodd");
  const inner = new Path2D(outline);
  c.save();
  // the face = the letter without a band along its edge
  const plateOf = document.createElement("canvas");
  [plateOf.width, plateOf.height] = [c.canvas.width, c.canvas.height];
  const p = plateOf.getContext("2d");
  if (p) {
    p.setTransform(c.getTransform());
    p.lineJoin = "round";
    put(p, inner, { fill: down(p, y, y + h, [0, face], [1, low]), hasHoles: true });
    p.globalCompositeOperation = "source-atop";
    p.save();
    p.translate(2 * u, 7 * u);
    for (const more of [22, 12]) put(p, inner, { line: rgba(INK, 0.24), width: (26 + more) * u });
    p.restore();
    p.globalCompositeOperation = "destination-out";
    put(p, inner, { line: "#000000", width: 26 * u });
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(plateOf, 0, 0);
  }
  c.restore();
  put(c, inner, { line: rgba(INK, 0.75), width: 2 * u });
  c.restore();
  const w = widthOf(spot);
  c.save();
  c.clip(new Path2D(outline), "evenodd");
  put(c, poly([spot.x - w * 0.1, y + h * 0.5], [spot.x + w * 0.75, y - h * 0.05], [spot.x + w * 1.02, y - h * 0.05], [spot.x - w * 0.1, y + h * 0.68]), { fill: "#FFFFFF", a: 0.1 });
  c.restore();
  put(c, outline, { line: INK, width: 5 * u });
  // rivets on the rim and the sockets
  for (const loop of loops) put(c, along(loop, Math.round(loop.length * 0.7) + 8, true).map(([x, y1]) => oval(x, y1, 0.1)).join(""), { line: rgba(INK, 0.28), width: 3 * u });
  shaded(c, { color: rgba(INK, 0.5), blur: 6 * u, dy: 3 * u }, () => put(c, bulbsOf(spot).map(([x, y1]) => oval(x, y1, 12 * u)).join(""), { fill: blend(low, INK, 0.35) }));
  put(c, bulbsOf(spot).map(([x, y1]) => oval(x, y1, 12 * u)).join(""), { line: INK, width: 2.4 * u });
  put(c, bulbsOf(spot).map(([x, y1]) => oval(x, y1 - u, 8.4 * u)).join(""), { fill: glass });
  put(c, bulbsOf(spot).map(([x, y1]) => oval(x - 2.6 * u, y1 - 3.6 * u, 2.2 * u)).join(""), { fill: "#FFFFFF", a: 0.8 });
};
