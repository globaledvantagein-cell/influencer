import React, { useId, useMemo } from "react";
import { INK, type ObjectFx, type SceneFx, useFx } from "../vfxTools";
import { bulbsOf, type GlyphName, GLYPHS, paintGlyph, SKINS, type Spot, widthOf } from "./pack34Glyphs";
import { Baked, blend, type Box, boxOf, type C, down, line, mix, n1, n2, oval, type P, type Page, pageOf, type Paint, plate, poly, put, range, rect, rgba, rnd, round, soft } from "./pack34Page";

/**
 * giantLetters: a workshop builds the word JOB out of sheet metal, taller than a door. J stands, a hanging roller paints the O from the top
 * down, the crane sets the B on its feet; then the bulbs come on one after the other and stay on. Two masts and a girder carry the
 * object over it all. On a wide picture the letters stand on that girder beside the object and an arrow with bulbs points at it.
 */
type Crane = { rail: number; from: number; to: number };
type Shop = { page: Page; spots: Spot[]; eye: P; u: number; foot: number; girder: number; masts: number[]; mastWide: number; floor: number; crane: Crane; arrow?: { spot: Spot; eye: P; rail: number } };
const GAP = 0.075; // between the letters, of their height
const WORD: GlyphName[] = ["J", "O", "B"];
const WIDE = WORD.reduce((sum, name) => sum + GLYPHS[name].w, 0) + 2 * GAP;

const shopOf = (page: Page): Shop => {
  const { W, H, isShort, object, text, left, hasObject } = page;
  const girder = hasObject ? object.y + object.size * 0.972 : text.top - 44;
  const edge = Math.max(26, left / 2);
  const masts = isShort ? [edge, W - edge] : [left - Math.min(left / 2, 80), W - left + Math.min(left / 2, 80)];
  const mastWide = Math.min(isShort ? 44 : 50, edge * 1.3);
  const room: Box = isShort ? { x: 50, y: text.bottom + 104, w: W - 130, h: H - 132 - text.bottom - 104 } : { x: 56, y: 96, w: (hasObject ? object.x : W / 2) - 96, h: girder - 96 };
  const h = Math.max(80, Math.min(isShort ? 440 : 400, room.h, room.w / WIDE));
  const foot = room.y + room.h;
  const sx = Math.min(1.24, Math.max(1, room.w / (WIDE * h)));
  let x = room.x + (room.w - WIDE * h * sx) / 2;
  const spots = WORD.map((name): Spot => { const spot = { name, x, y: foot - h, h, sx }; x += (GLYPHS[name].w + GAP) * h * sx; return spot; });
  const middle = room.x + room.w / 2;
  const shop: Shop = { page, spots, eye: [middle + (isShort ? 0 : WIDE * h * 0.3), foot - h * 1.2], u: h / 430, foot, girder, masts, mastWide, floor: isShort ? foot - h * 0.24 : H, crane: { rail: foot - h - (isShort ? 74 : 58), from: -30, to: isShort ? W + 30 : spots[2].x + widthOf(spots[2]) + 60 } };
  if (isShort) return shop;
  const free = { x: object.x + object.size * 0.92 + 60, right: W - 60 };
  const ah = Math.max(60, Math.min(230, (girder - 250) * 0.8, (free.right - free.x) / 1.4));
  const spot: Spot = { name: "arrow", x: free.x + (free.right - free.x - GLYPHS.arrow.w * ah) / 2, y: girder - 60 - ah * 1.06, h: ah };
  return { ...shop, arrow: { spot, eye: [spot.x + ah * 0.3, spot.y - ah * 0.5], rail: Math.max(150, spot.y - 70) } };
};
/** Where the picture of a letter goes: it reaches back towards the eye. */
const spaceOf = (spot: Spot, [ex, ey]: P, u: number) => boxOf(Math.min(spot.x, mix(spot.x, ex, 0.2)) - 16 * u, Math.min(spot.y, mix(spot.y, ey, 0.2)) - 16 * u, Math.max(spot.x + widthOf(spot), mix(spot.x + widthOf(spot), ex, 0.2)) + 16 * u, spot.y + spot.h + 14 * u);

/* ------------------------------------------------------------------ steel */
const STEEL = { yellow: "#FFC53D", dark: "#C98B0C", light: "#FFE39A" };
/** A lattice between two points: two chords, struts to and fro, `n` bays. */
const lattice = (c: C, [x0, y0]: P, [x1, y1]: P, wide: number, n: number, pen: number) => {
  const long = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / long, (y1 - y0) / long];
  const at = (a: number, b: number): P => [x0 + ux * long * a - uy * wide * b, y0 + uy * long * a + ux * wide * b];
  const chords = [-0.5, 0.5].map((b) => line(at(0, b), at(1, b))).join("");
  const struts = range(n).map((i) => line(at(i / n, i % 2 ? 0.5 : -0.5), at((i + 1) / n, i % 2 ? -0.5 : 0.5)) + line(at((i + 1) / n, -0.5), at((i + 1) / n, 0.5))).join("");
  put(c, struts, { line: INK, width: pen * 1.7 });
  put(c, struts, { line: STEEL.dark, width: pen * 0.75 });
  put(c, chords, { line: INK, width: pen * 2.6 });
  put(c, chords, { line: STEEL.yellow, width: pen * 1.5 });
  put(c, chords, { line: STEEL.light, width: pen * 0.4 });
};
const paintFrame = (c: C, { page, girder, masts, mastWide, floor, crane, arrow }: Shop) => {
  const { W, H, isShort } = page;
  const base = isShort ? floor + 30 : H + 20;
  for (const x of masts) {
    lattice(c, [x, girder + 12], [x, base], mastWide * 0.72, Math.round((base - girder) / (mastWide * 0.9)), 2.6);
    put(c, plate(x, base - 6, mastWide * 1.7, 24, 5), { fill: "#C9D1DE", line: INK, width: 3 });
  }
  // the girder under the object: two flanges, a web with holes, hazard paint at both ends
  const [x0, x1] = [-20, W + 20];
  const high = isShort ? 32 : 26;
  put(c, rect(x0, girder, x1 - x0, high), { fill: down(c, girder, girder + high, [0, "#FFD66B"], [1, STEEL.yellow]), line: INK, width: 4 });
  put(c, range((x1 - x0) / 46).map((i) => oval(x0 + 24 + i * 46, girder + high / 2, 11, high * 0.26)).join(""), { fill: "#F6EEDC", line: INK, width: 2.4 });
  put(c, rect(x0, girder - 3, x1 - x0, 7) + rect(x0, girder + high - 4, x1 - x0, 7), { fill: STEEL.light, line: INK, width: 2.4 });
  // the rail of the crane
  lattice(c, [crane.from, crane.rail], [crane.to, crane.rail], isShort ? 24 : 20, Math.round((crane.to - crane.from) / 34), 2.2);
  if (!isShort) lattice(c, [22, girder], [22, crane.rail - 20], 26, 12, 2.2);
  if (arrow) {
    lattice(c, [W - 24, girder], [W - 24, arrow.rail - 14], 26, 11, 2.2);
    lattice(c, [arrow.spot.x - 10, arrow.rail], [W + 20, arrow.rail], 20, 18, 2.2);
  }
};
/** Scaffold behind the letters: standards, ledgers, planks, one brace per bay, a ladder. */
const paintScaffold = (c: C, x0: number, x1: number, top: number, foot: number, bays: number, u: number) => {
  const step = (x1 - x0) / bays;
  const lift = (foot - top) / 3;
  const tubes = range(bays + 1).map((i) => line([x0 + i * step, top - 26 * u], [x0 + i * step, foot])).join("") + range(3).map((i) => line([x0 - 14 * u, top + i * lift - 18 * u], [x1 + 14 * u, top + i * lift - 18 * u])).join("") + range(bays).map((i) => line([x0 + i * step, top + ((i % 3) + 1) * lift], [x0 + (i + 1) * step, top + (i % 3) * lift])).join("");
  put(c, tubes, { line: "#6E7F9F", width: 7.5 * u });
  put(c, tubes, { line: "#C6D3EA", width: 4 * u });
  put(c, range(3).map((i) => rect(x0 - 16 * u, top + i * lift, x1 - x0 + 32 * u, 9 * u)).join(""), { fill: "#D9A566", line: "#7C5A34", width: 2 * u });
  const lx = x0 + step * 1.5;
  put(c, line([lx - 13 * u, foot], [lx - 7 * u, top - 30 * u]) + line([lx + 13 * u, foot], [lx + 19 * u, top - 30 * u]) + range(12).map((i) => { const y = foot - ((i + 0.6) * (foot - top)) / 12; const s = (6 * u * (foot - y)) / (foot - top); return line([lx - 13 * u + s, y], [lx + 13 * u + s, y]); }).join(""), { line: "#8A97B2", width: 3.4 * u });
};

/* ------------------------------------------------------------------ things on the floor, foot at x y */
const bucket = (c: C, x: number, y: number, s: number, color: string) => {
  put(c, oval(x, y, 27 * s, 7 * s), { fill: rgba(INK, 0.28) });
  put(c, `M${x - 23 * s} ${y - 44 * s}L${x - 19 * s} ${y}Q${x} ${y + 8 * s} ${x + 19 * s} ${y}L${x + 23 * s} ${y - 44 * s}Z`, { fill: "#D5DCE8", line: INK, width: 3.4 * s });
  put(c, `M${x + 6 * s} ${y - 40 * s}L${x + 5 * s} ${y + 4 * s}Q${x + 14 * s} ${y + 3 * s} ${x + 18.4 * s} ${y - s}L${x + 22 * s} ${y - 42 * s}Z`, { fill: "#A9B5CA" });
  put(c, rect(x - 21 * s, y - 31 * s, 41 * s, 17 * s), { fill: color, line: INK, width: 2 * s });
  put(c, oval(x, y - 44 * s, 23 * s, 7 * s), { fill: color, line: INK, width: 3.4 * s });
  put(c, `M${x - 16 * s} ${y - 41 * s}q1 ${17 * s} ${5 * s} ${17 * s}t${4 * s} ${-15 * s}Z`, { fill: color, line: INK, width: 2 * s });
  put(c, `M${x - 23 * s} ${y - 44 * s}Q${x} ${y - 88 * s} ${x + 23 * s} ${y - 44 * s}`, { line: INK, width: 2.4 * s });
};
const cone = (c: C, x: number, y: number, s: number) => {
  put(c, oval(x, y + 2 * s, 32 * s, 7 * s), { fill: rgba(INK, 0.25) });
  put(c, poly([x - 28 * s, y], [x + 28 * s, y], [x + 24 * s, y - 8 * s], [x - 24 * s, y - 8 * s]), { fill: "#E4572E", line: INK, width: 3.2 * s });
  put(c, poly([x - 18 * s, y - 8 * s], [x + 18 * s, y - 8 * s], [x + 5 * s, y - 66 * s], [x - 5 * s, y - 66 * s]), { fill: "#FF7A45", line: INK, width: 3.2 * s });
  put(c, poly([x - 14.6 * s, y - 23 * s], [x + 14.6 * s, y - 23 * s], [x + 11.4 * s, y - 37 * s], [x - 11.4 * s, y - 37 * s]) + poly([x - 9 * s, y - 48 * s], [x + 9 * s, y - 48 * s], [x + 6.8 * s, y - 57 * s], [x - 6.8 * s, y - 57 * s]), { fill: "#FFFFFF", line: INK, width: 1.8 * s });
};
/** An open crate with spare bulbs in wood wool. */
const crate = (c: C, x: number, y: number, s: number) => {
  put(c, oval(x, y + 2 * s, 68 * s, 9 * s), { fill: rgba(INK, 0.25) });
  put(c, range(9).map((i) => `M${x - 50 * s + i * 11 * s} ${y - 48 * s}q${rnd(`w${i}`, -9, 9) * s} ${-14 * s} ${9 * s} ${-13 * s}`).join(""), { line: "#E0B25E", width: 4 * s });
  for (const i of range(5)) { const [bx, by] = [x - 40 * s + i * 20 * s, y - (60 + (i % 2) * 9) * s]; put(c, oval(bx, by, 11 * s), { fill: "#FFF1BE", line: INK, width: 2.6 * s }); put(c, oval(bx - 3 * s, by - 4 * s, 2.8 * s), { fill: "#FFFFFF" }); }
  put(c, rect(x - 58 * s, y - 50 * s, 116 * s, 50 * s), { fill: "#D9A566", line: INK, width: 3.4 * s });
  put(c, range(3).map((i) => line([x - 58 * s, y - (12.5 + i * 12.5) * s], [x + 58 * s, y - (12.5 + i * 12.5) * s])).join(""), { line: "#8A5F33", width: 2 * s });
  put(c, rect(x - 58 * s, y - 50 * s, 14 * s, 50 * s) + rect(x + 44 * s, y - 50 * s, 14 * s, 50 * s), { fill: "#C08A4A", line: INK, width: 2.6 * s });
};
const toolbox = (c: C, x: number, y: number, s: number) => {
  put(c, oval(x, y + 2 * s, 54 * s, 8 * s), { fill: rgba(INK, 0.25) });
  put(c, `M${x - 20 * s} ${y - 44 * s}v${-12 * s}q0 ${-7 * s} ${7 * s} ${-7 * s}h${26 * s}q${7 * s} 0 ${7 * s} ${7 * s}v${12 * s}`, { line: INK, width: 7 * s });
  put(c, poly([x - 46 * s, y - 30 * s], [x - 34 * s, y - 46 * s], [x + 34 * s, y - 46 * s], [x + 46 * s, y - 30 * s]), { fill: "#FF5B52", line: INK, width: 3.4 * s });
  put(c, rect(x - 46 * s, y - 30 * s, 92 * s, 30 * s), { fill: "#DD1F26", line: INK, width: 3.4 * s });
  put(c, rect(x - 26 * s, y - 35 * s, 11 * s, 13 * s) + rect(x + 15 * s, y - 35 * s, 11 * s, 13 * s), { fill: "#E9EDF4", line: INK, width: 2.4 * s });
};
/** A cable reel; its cable runs along the floor to the letters. */
const reel = (c: C, x: number, y: number, s: number, to: P) => {
  const cable = `M${x + 14 * s} ${y - 8 * s}C${x + 70 * s} ${y + 16 * s} ${mix(x, to[0], 0.6)} ${y + 12 * s} ${to[0]} ${to[1]}`;
  put(c, cable, { line: INK, width: 8 * s });
  put(c, cable, { line: "#FF8A3D", width: 4 * s });
  put(c, line([x - 26 * s, y], [x - 12 * s, y - 34 * s]) + line([x + 26 * s, y], [x + 12 * s, y - 34 * s]), { line: INK, width: 6 * s });
  put(c, oval(x, y - 34 * s, 31 * s), { fill: "#1F6FEB", line: INK, width: 3.6 * s });
  put(c, range(4).map((i) => oval(x, y - 34 * s, (12 + i * 4) * s)).join(""), { line: "#FF8A3D", width: 3 * s });
  put(c, oval(x, y - 34 * s, 9 * s), { fill: "#FFC53D", line: INK, width: 2.8 * s });
};
const lampStand = (c: C, x: number, y: number, s: number, side: number) => {
  put(c, line([x - 24 * s, y], [x, y - 60 * s], [x + 24 * s, y]) + line([x, y], [x, y - 116 * s]), { line: INK, width: 6 * s });
  put(c, line([x - 24 * s, y], [x, y - 60 * s], [x + 24 * s, y]) + line([x, y], [x, y - 116 * s]), { line: "#8A97B2", width: 2.6 * s });
  c.save();
  c.translate(x, y - 122 * s);
  c.rotate(side * -0.35);
  put(c, plate(0, 0, 58 * s, 40 * s, 7 * s), { fill: STEEL.yellow, line: INK, width: 3.6 * s });
  put(c, plate(side * 5 * s, 0, 38 * s, 27 * s, 4 * s), { fill: "#FFF7DA", line: INK, width: 2.6 * s });
  c.restore();
};

const paintBack = (c: C, shop: Shop) => {
  const { page, foot, floor, u, spots, eye } = shop;
  const { W, H, isShort, text } = page;
  if (!isShort) {
    paintScaffold(c, spots[0].x + 10, spots[2].x + widthOf(spots[2]) * 0.72, spots[0].y + 26 * u, foot, 5, u);
    return;
  }
  const top = text.bottom + 10;
  c.fillStyle = down(c, top, floor, [0, "rgba(111,163,247,0)"], [0.45, "rgba(126,172,247,.42)"], [1, "rgba(74,124,214,.8)"]);
  c.fillRect(-100, top, W + 200, floor - top + 1);
  // windows of the hall far behind, out of focus
  for (const i of range(4)) put(c, plate(W * (0.14 + i * 0.24), mix(top, floor, 0.55), 150, 190, 10), { fill: "#FFFFFF", a: 0.16 });
  paintScaffold(c, 74, W - 74, spots[0].y + 20 * u, floor + 14, 6, u);
  c.fillStyle = down(c, floor, H, [0, "#5B7FBE"], [0.25, "#33528F"], [1, "#142649"]);
  c.fillRect(-100, floor, W + 200, H - floor + 100);
  put(c, line([-100, floor], [W + 100, floor]), { line: INK, width: 3 });
  // slabs of the floor run to the eye
  const joints = range(23).map((i) => { const x = W / 2 + (i - 11) * 190; const k = (floor - eye[1]) / (H + 90 - eye[1]); return line([W / 2 + (x - W / 2) * k, floor], [x, H + 90]); }).join("") + range(5).map((i) => { const y = floor + (H - floor) * (0.08 + 0.055 * i * (i + 2.2)); return line([-100, y], [W + 100, y]); }).join("");
  put(c, joints, { line: rgba("#0C1628", 0.35), width: 3 });
  // hazard stripes round the place where the letters stand
  const stripe = (y: number, high: number) => { put(c, rect(-100, y, W + 200, high), { fill: STEEL.yellow }); put(c, range(34).map((i) => poly([-90 + i * 40, y + high], [-70 + i * 40, y + high], [-58 + i * 40, y], [-78 + i * 40, y])).join(""), { fill: INK }); };
  stripe(foot + 44, 13);
  for (const spot of spots) put(c, oval(spot.x + widthOf(spot) / 2, foot + 2, widthOf(spot) * 0.6, 17), { fill: round(c, spot.x + widthOf(spot) / 2, foot, 0, widthOf(spot) * 0.6, [0, "rgba(8,14,30,.6)"], [0.7, "rgba(8,14,30,.42)"], [1, "rgba(8,14,30,0)"]) });
};
/** What stands in front of the letters, small enough that the word is read at once. */
const paintFront = (c: C, { page, foot, spots }: Shop) => {
  const { W, H, isShort, text } = page;
  if (isShort) {
    const y = H - 44;
    reel(c, 214, y - 14, 1.02, [spots[1].x + widthOf(spots[1]) * 0.34, foot + 8]);
    bucket(c, 66, y - 22, 1.16, "#22252D");
    bucket(c, 126, y + 4, 1.3, "#DD1F26");
    cone(c, 322, y + 10, 0.95);
    toolbox(c, 616, y + 8, 1.06);
    crate(c, 782, y - 2, 1.12);
    bucket(c, 908, y + 10, 1.24, "#FFC53D");
    lampStand(c, W - 62, y + 2, 1.3, 1);
    return;
  }
  // a wide picture leaves a low strip below the words and the corners beside them
  const s = Math.min(1.5, Math.max(0.5, (H - text.bottom - 24) / 70));
  const y = H - 14;
  put(c, rect(-20, H - 26, W + 40, 60), { fill: "#5B7FBE", line: INK, width: 3 });
  put(c, range(50).map((i) => poly([-20 + i * 44, H], [2 + i * 44, H], [14 + i * 44, H - 9], [-8 + i * 44, H - 9])).join(""), { fill: STEEL.yellow });
  bucket(c, 70, y, Math.max(1.2, s), "#22252D"); bucket(c, 140, y - 4, Math.max(1.2, s), "#DD1F26"); bucket(c, 208, y, Math.max(1.1, s), "#FFC53D");
  const low = Math.min(1.15, s);
  crate(c, W * 0.27, y, low); toolbox(c, W * 0.36, y, low); cone(c, W * 0.43, y, low); reel(c, W * 0.6, y, low, [W * 0.7, y - 2]); crate(c, W * 0.76, y, low);
  cone(c, W - 180, y, Math.max(1.2, s)); bucket(c, W - 90, y, Math.max(1.3, s), "#1F6FEB");
};

/* ------------------------------------------------------------------ the story */
const ROLL = [2, 88] as const; // the roller goes down over the O
const SET = [22, 82] as const; // the B comes down
const ON: Record<GlyphName, number> = { J: 12, O: 86, B: 90, arrow: 104 };
const EACH = 1.7; // ticks from bulb to bulb
/** How bright a bulb is: it comes up slowly like a warm filament and stays; later a wave of light wanders through the word. */
const litAt = (name: GlyphName, i: number, t: number, order: number) => soft(t, ON[name] + i * EACH, ON[name] + i * EACH + 20) * (1 - 0.2 * soft(t, 140, 190) * (0.5 + 0.5 * Math.sin(t * 0.045 - i * 0.22 - order * 1.6)));

const Bulbs: React.FC<{ spot: Spot; t: number; order: number; id: string }> = ({ spot, t, order, id }) => {
  const u = spot.h / 430;
  const bulbs = useMemo(() => bulbsOf(spot), [spot]);
  return <>{bulbs.map(([x, y], i) => {
    const lit = litAt(spot.name, i, t, order);
    return lit < 0.01 ? null : (
      <React.Fragment key={i}>
        <circle cx={n1(x)} cy={n1(y)} r={n1(34 * u * mix(0.7, 1, lit))} fill={`url(#${id}glow)`} fillOpacity={n2(lit)} />
        <circle cx={n1(x)} cy={n1(y - u)} r={n1(9.6 * u)} fill="#FFF6CF" stroke="#FFB52E" strokeWidth={n1(2.4 * u)} fillOpacity={n2(lit)} strokeOpacity={n2(lit)} />
      </React.Fragment>
    );
  })}</>;
};
/** The hanging roller: two ropes from hooks on the upper edge of the letter, a small motor, a wide roll that turns while it goes down. */
const Roller: React.FC<{ spot: Spot; level: number; turn: number; wet: number }> = ({ spot, level, turn, wet }) => {
  const u = spot.h / 430;
  const w = widthOf(spot);
  const [l, r, cx] = [spot.x - 16 * u, spot.x + w + 16 * u, spot.x + w / 2];
  const [top, bar, half] = [spot.y - 4 * u, level - 46 * u, 21 * u];
  const pen = 3.6 * u;
  return (
    <g stroke={INK} strokeWidth={n1(pen)} strokeLinejoin="round" strokeLinecap="round">
      <path d={line([l + 26 * u, top], [l + 26 * u, bar]) + line([r - 26 * u, top], [r - 26 * u, bar])} strokeWidth={n1(2.6 * u)} fill="none" />
      <path d={[l + 26 * u, r - 26 * u].map((x) => `M${n1(x - 9 * u)} ${n1(top + 15 * u)}v${n1(-19 * u)}h${n1(18 * u)}v${n1(11 * u)}`).join("")} fill="none" strokeWidth={n1(6 * u)} />
      <path d={line([l - 4 * u, level], [l - 4 * u, bar], [r + 4 * u, bar], [r + 4 * u, level])} fill="none" strokeWidth={n1(9 * u)} /><path d={line([l - 4 * u, level], [l - 4 * u, bar], [r + 4 * u, bar], [r + 4 * u, level])} fill="none" stroke="#C6D3EA" strokeWidth={n1(4 * u)} />
      <path d={plate(cx, bar - 6 * u, 74 * u, 34 * u, 6 * u)} fill="#FFC53D" /><path d={oval(cx - 20 * u, bar - 6 * u, 6 * u)} fill="#22A05A" strokeWidth={n1(2 * u)} /><path d={line([cx - 4 * u, bar - 11 * u], [cx + 26 * u, bar - 11 * u]) + line([cx - 4 * u, bar - 2 * u], [cx + 26 * u, bar - 2 * u])} strokeWidth={n1(2.4 * u)} />
      {wet > 0.01 && <path d={[0.09, 0.2, 0.8, 0.92].map((k, i) => { const [x, b, long] = [spot.x + w * k, (6 + (i % 2) * 3) * u, (22 + 20 * rnd(`drip${i}`) + 9 * Math.sin(turn * 0.6 + i * 2)) * u * wet]; return `M${n1(x - b)} ${n1(level)}v${n1(half + long)}a${n1(b)} ${n1(b)} 0 0 0 ${n1(2 * b)} 0V${n1(level)}Z`; }).join("")} fill="#E8323A" strokeWidth={n1(2.4 * u)} />}
      <path d={plate((l + r) / 2, level, r - l, half * 2, 10 * u)} fill="#E8323A" />
      <path d={range(5).map((i) => { const a = (((turn + (i * Math.PI) / 5) % Math.PI) + Math.PI) % Math.PI; return line([l + 8 * u, level - Math.cos(a) * half * 0.9], [r - 8 * u, level - Math.cos(a) * half * 0.9]); }).join("")} stroke="#A8141A" strokeWidth={n1(2.4 * u)} fill="none" />
      <path d={line([l + 10 * u, level - half * 0.5], [r - 10 * u, level - half * 0.5])} stroke="#FF9C97" strokeWidth={n1(5 * u)} fill="none" />
    </g>
  );
};
/** Trolley, ropes and hook over a letter that hangs or has just been set down. */
const Trolley: React.FC<{ x: number; rail: number; ends: P[]; u: number }> = ({ x, rail, ends, u }) => {
  const hook = Math.min(...ends.map(([, y]) => y)) - 26 * u;
  return (
    <g stroke={INK} strokeLinejoin="round" strokeLinecap="round">
      <path d={line([x - 7 * u, rail + 12 * u], [x - 7 * u, hook]) + line([x + 7 * u, rail + 12 * u], [x + 7 * u, hook])} strokeWidth={n1(2.4 * u)} fill="none" />
      <path d={ends.map((end) => line([x, hook + 8 * u], end)).join("")} strokeWidth={n1(3.4 * u)} fill="none" />
      <path d={plate(x, rail + 4 * u, 66 * u, 28 * u, 6 * u)} fill="#1F6FEB" strokeWidth={n1(3.6 * u)} /><path d={oval(x - 20 * u, rail - 10 * u, 8 * u) + oval(x + 20 * u, rail - 10 * u, 8 * u)} fill="#D5DCE8" strokeWidth={n1(3 * u)} />
      <path d={plate(x, hook, 30 * u, 22 * u, 6 * u)} fill="#FFC53D" strokeWidth={n1(3.4 * u)} />
    </g>
  );
};

type Plan = Shop & { back: Paint; frame: Paint; front: Paint; letters: { box: Box; paint: Paint; primer?: Paint }[]; sign?: { box: Box; paint: Paint } };
export const LetterShop: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = useId().replace(/\W/g, "");
  const { zone } = props;
  const plan = useMemo<Plan>(() => {
    const shop = shopOf(pageOf(zone, W, H));
    const { spots, eye, u, arrow } = shop;
    return {
      ...shop, back: (c) => paintBack(c, shop), frame: (c) => paintFrame(c, shop), front: (c) => paintFront(c, shop),
      letters: spots.map((spot) => ({ box: spaceOf(spot, eye, u), paint: (c) => paintGlyph(c, spot, SKINS[spot.name], eye), primer: spot.name === "O" ? (c) => paintGlyph(c, spot, SKINS.primer, eye) : undefined })),
      sign: arrow && { box: spaceOf(arrow.spot, arrow.eye, u), paint: (c) => paintGlyph(c, arrow.spot, SKINS.arrow, arrow.eye) },
    };
  }, [zone, W, H]);
  if (!isOn) return null;
  const { page, spots, u, foot, girder, floor, crane, arrow, letters, sign } = plan;
  const { isShort, text } = page;
  const [J, O, B] = spots;
  const come = soft(t, 0, 26);
  // the O: painted down to `level`; afterwards the roller goes up again and waits on the upper edge
  const down1 = 0.5 * soft(t, ROLL[0], ROLL[1]) + 0.5 * Math.min(1, Math.max(0, (t - ROLL[0]) / (ROLL[1] - ROLL[0])));
  const level = mix(O.y - 34 * u, foot + 8 * u, down1);
  const isDone = t >= ROLL[1];
  const rest = isDone ? mix(level, O.y - 6 * u, soft(t, ROLL[1] + 6, ROLL[1] + 80)) : level;
  // the B: comes in from the right on its trolley and is set down without a jolt; a slow swing dies away on the way
  const set = soft(t, SET[0], SET[1]);
  const [dx, dy] = [150 * u * (1 - soft(t, -26, 72)), -46 * u * (1 - set)];
  const lean = (1 - set) * 2.6 * Math.sin(t * 0.07 + 0.6);
  const middle = B.x + widthOf(B) * 0.42;
  const free = soft(t, SET[1] + 6, SET[1] + 60); // the hook lets go, rises and goes for the next load
  const away = free * 0.42 * widthOf(B) * Math.sin(Math.max(0, t - SET[1] - 6) * 0.012);
  const lit = [J, O, B].map((spot, order) => { const n = GLYPHS[spot.name].bulbs.length; return range(n).reduce((sum, i) => sum + litAt(spot.name, i, t, order), 0) / n; });
  const sway = arrow ? 1.1 * Math.sin(t * 0.021) : 0;
  const layer = { width: W, height: H, style: { position: "absolute", overflow: "visible" } as const };
  const lights = <defs><radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FFE9A6" stopOpacity="0.950" /><stop offset="0.350" stopColor="#FFC53D" stopOpacity="0.450" /><stop offset="1" stopColor="#FF9E2C" stopOpacity="0" /></radialGradient><radialGradient id={`${id}pool`}><stop offset="0" stopColor="#FFD98A" stopOpacity="0.750" /><stop offset="0.500" stopColor="#FFC25A" stopOpacity="0.280" /><stop offset="1" stopColor="#FFB84A" stopOpacity="0" /></radialGradient></defs>;
  const backBox = isShort ? boxOf(-90, text.bottom + 10, W + 90, H + 90) : boxOf(-20, spots[0].y - 60, spots[2].x + widthOf(B) + 60, foot + 10);
  const all = lit.reduce((a, b) => a + b, 0) / 3;
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: seen * come < 1 ? seen * come : undefined }}>
      <Baked box={backBox} paint={plan.back} />
      <svg {...layer}>{lights}
        {[J, O, B].map((spot, i) => <ellipse key={i} cx={n1(spot.x + widthOf(spot) / 2)} cy={n1(foot - spot.h * 0.5)} rx={n1(widthOf(spot) * 0.95)} ry={n1(Math.min(spot.h * 0.86, isShort ? foot - text.bottom - spot.h * 0.5 - 10 : spot.h * 0.7))} fill={`url(#${id}pool)`} fillOpacity={n2(lit[i] * 0.9)} />)}
        {isShort && <ellipse cx={W / 2} cy={n1(foot + 40)} rx="620" ry="120" fill={`url(#${id}pool)`} fillOpacity={n2(all * 0.85)} />}
        {arrow && <ellipse cx={n1(arrow.spot.x + arrow.spot.h * 0.68)} cy={n1(arrow.spot.y + arrow.spot.h * 0.5)} rx={n1(arrow.spot.h * 1.05)} ry={n1(arrow.spot.h * 0.8)} fill={`url(#${id}pool)`} fillOpacity={n2(0.8 * soft(t, ON.arrow, ON.arrow + 50))} />}
      </svg>
      <Baked box={isShort ? boxOf(-40, girder - 20, W + 40, floor + 60) : boxOf(-40, Math.min(crane.rail, arrow?.rail ?? 999) - 40, W + 40, H + 30)} paint={plan.frame} />
      <Baked {...letters[0]} />
      {!isDone && letters[1].primer && <Baked box={letters[1].box} paint={letters[1].primer} />}
      <div style={isDone ? undefined : { position: "absolute", left: 0, top: 0, width: W, height: n1(level) + "px", overflow: "hidden" }}><Baked box={letters[1].box} paint={letters[1].paint} /></div>
      <Baked box={letters[2].box} paint={letters[2].paint} style={{ transformOrigin: `${n1(middle - letters[2].box.x)}px ${n1(crane.rail - letters[2].box.y)}px`, transform: `translate(${n2(dx)}px, ${n2(dy)}px) rotate(${lean.toFixed(3)}deg)` }} />
      {sign && arrow && <Baked box={sign.box} paint={sign.paint} style={{ transformOrigin: `${n1(arrow.spot.x + arrow.spot.h * 0.7 - sign.box.x)}px ${n1(arrow.rail - sign.box.y)}px`, transform: `rotate(${sway.toFixed(3)}deg)` }} />}
      <svg {...layer}>
        <Trolley x={middle + away + dx * (1 - 0.35 * (1 - set))} rail={crane.rail} u={u} ends={free > 0 ? [[middle + away - 18 * u, mix(B.y + 4 * u, B.y - 22 * u, free)], [middle + away + 18 * u, mix(B.y + 4 * u, B.y - 22 * u, free)]] : [[middle - 80 * u + dx, B.y + 6 * u + dy], [middle + 80 * u + dx, B.y + 8 * u + dy]]} />
        <Bulbs spot={J} t={t} order={0} id={id} /><Bulbs spot={O} t={t} order={1} id={id} /><Bulbs spot={B} t={t} order={2} id={id} />
        <Roller spot={O} level={rest} turn={(rest - O.y) / (21 * u)} wet={soft(down1, 0.16, 0.3) * (1 - soft(down1, 0.7, 0.86)) * (isDone ? 0 : 1)} />
        {arrow && (
          <g transform={`rotate(${sway.toFixed(3)} ${n1(arrow.spot.x + arrow.spot.h * 0.7)} ${n1(arrow.rail)})`}>
            <path d={line([arrow.spot.x + arrow.spot.h * 0.42, arrow.rail], [arrow.spot.x + arrow.spot.h * 0.42, arrow.spot.y + arrow.spot.h * 0.1]) + line([arrow.spot.x + arrow.spot.h * 1.1, arrow.rail], [arrow.spot.x + arrow.spot.h * 1.1, arrow.spot.y + arrow.spot.h * 0.29])} stroke={INK} strokeWidth={n1(4 * u)} strokeLinecap="round" />
            <Bulbs spot={arrow.spot} t={t} order={3} id={id} />
          </g>
        )}
      </svg>
      <Baked box={isShort ? boxOf(-40, H - 230, W + 40, H + 60) : boxOf(-10, Math.min(text.bottom, H - 150), W + 10, H + 10)} paint={plan.front} />
    </div>
  );
};

/** At the object: two lamps on the girder light it from below, warmer with every letter that comes on; dust shines in their light. */
export const LetterLamps: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 22);
  const id = useId().replace(/\W/g, "");
  const { size, room = 40 } = props;
  if (!isOn) return null;
  const warm = 0.45 * soft(t, 6, 40) + 0.55 * soft(t, 80, 140) * (0.94 + 0.06 * Math.sin(t * 0.045));
  const high = Math.min(150, 60 + room);
  const board = { width: size, height: size, viewBox: "0 0 200 200" };
  return (
    <>
      <svg {...board} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: seen, zIndex: -1 }}>
        <defs>{[-6, 206].map((x, i) => <radialGradient key={x} id={`${id}l${i}`} gradientUnits="userSpaceOnUse" cx={x} cy="186" r={150 + high * 0.3}><stop offset="0" stopColor="#FFD469" stopOpacity="0.900" /><stop offset="0.500" stopColor="#FFDC8A" stopOpacity="0.380" /><stop offset="1" stopColor="#FFE7AE" stopOpacity="0" /></radialGradient>)}</defs>
        {[-6, 206].map((x, i) => { const s = i ? -1 : 1; return <path key={x} d={poly([x - 5, 182], [x + s * 26, -high * 0.2], [x + s * 170, 24], [x + 5, 188])} fill={`url(#${id}l${i})`} opacity={n2(warm)} />; })}
        <path d={range(26).map((i) => { const p = (t * rnd(`dv${i}`, 0.0022, 0.0042) + rnd(`dp${i}`)) % 1; const x = 100 + (rnd(`dx${i}`) - 0.5) * 190 + 8 * Math.sin(t * 0.02 + i); return oval(x, 180 - p * (160 + room * 0.6), 1.5 * warm * Math.sin(Math.PI * p) + 0.05); }).join("")} fill="#FFB52E" />
      </svg>
      <svg {...board} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: seen * soft(t, 0, 24) }} strokeLinejoin="round" strokeLinecap="round">
        {[-6, 206].map((x, i) => <g key={x} transform={`translate(${x} 184) rotate(${i ? -32 : 32})`}><path d="M0 4V10M-7 10H7" stroke={INK} strokeWidth="3.400" /><path d={plate(0, -1, 17, 13, 3)} fill={blend("#8A97B2", "#FFC53D", 0.8)} stroke={INK} strokeWidth="2.400" /><path d="M-7.500 -8H7.500L6 -5H-6Z" fill="#FFF7DA" stroke={INK} strokeWidth="1.800" /></g>)}
      </svg>
    </>
  );
};
