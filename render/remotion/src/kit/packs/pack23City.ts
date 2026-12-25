import { range } from "../vfxTools";
import { between01, box, ellipse, fine, type Page, poly, type Spot } from "./pack23Stage";

/**
 * The painted German town of `searchBeam`: rows of houses worked out once as a few merged paths, so the same town can be drawn in the
 * colours of dusk and, inside the light, in the colours of the day. House types after real streets: half-timbered gable houses (sill,
 * posts, rails, braces), stepped brick gables, eaves-side houses with dormers, tenement houses of 1890 with cornices and a mansard roof.
 */
export type Tone = "wall0" | "wall1" | "wall2" | "wall3" | "roof0" | "roof1" | "timber" | "trim" | "stone" | "pane" | "green" | "gold" | "metal";
export type Pane = { x: number; y: number; w: number; h: number; isRound?: boolean; at: number; tone: number; isOff: boolean };
export type Row = { fills: Map<Tone, string[]>; ink: string[]; detail: string[]; timber: string[]; panes: Pane[]; smoke: Spot[] };
export const emptyRow = (): Row => ({ fills: new Map(), ink: [], detail: [], timber: [], panes: [], smoke: [] });
const fill = (row: Row, tone: Tone, d: string, hasInk = true) => { row.fills.set(tone, [...(row.fills.get(tone) ?? []), d]); if (hasInk) row.ink.push(d); };
const wallOf = (seed: number) => (["wall0", "wall1", "wall2", "wall3"] as const)[Math.floor(between01(seed, "wall", 0, 3.99))];
const roofOf = (seed: number) => (between01(seed, "roof") > 0.4 ? "roof0" : "roof1") as Tone;

const chimney = (row: Row, x: number, y: number, seed: number, k = 1) => {
  fill(row, "roof1", box(x, y - 34 * k, 17 * k, 46 * k));
  fill(row, "stone", box(x - 3 * k, y - 39 * k, 23 * k, 7 * k));
  if (k === 1 && between01(seed, "smoke") > 0.35) row.smoke.push([x + 8, y - 44]);
};
type WindowKind = { isRound?: boolean; hasShutters?: boolean; hasBox?: boolean; sill?: boolean };
const windowAt = (row: Row, x: number, y: number, w: number, h: number, seed: number, { isRound, hasShutters, hasBox, sill = true }: WindowKind = {}) => {
  const frame = isRound ? `M${fine(x - 3)} ${fine(y + h + 2)}V${fine(y + w / 2)}A${fine(w / 2 + 3)} ${fine(w / 2 + 3)} 0 0 1 ${fine(x + w + 3)} ${fine(y + w / 2)}V${fine(y + h + 2)}Z` : box(x - 3, y - 3, w + 6, h + 6);
  fill(row, "trim", frame, false);
  if (hasShutters) for (const px of [x - w * 0.5 - 4, x + w + 4]) { fill(row, "green", box(px, y - 2, w * 0.5, h + 4), false); row.detail.push(range(3).map((i) => `M${fine(px + 2)} ${fine(y + (h * (i + 0.7)) / 3)}h${fine(w * 0.5 - 4)}`).join("")); }
  row.panes.push({ x, y, w, h, isRound, at: seed, tone: between01(seed, "tone"), isOff: between01(seed, "off") > 0.84 });
  row.detail.push(`M${fine(x + w / 2)} ${fine(y + 1)}V${fine(y + h)}M${fine(x)} ${fine(y + h * 0.36)}h${fine(w)}`);
  if (sill) fill(row, "stone", box(x - 5, y + h + 2, w + 10, 3.6), false);
  if (hasBox) { fill(row, "green", `M${fine(x - 4)} ${fine(y + h + 3)}${range(4).map(() => `q${fine((w + 8) / 8)} -8 ${fine((w + 8) / 4)} 0`).join("")}v4h${fine(-w - 8)}Z`, false); fill(row, "roof0", range(4).map((i) => ellipse(x + ((i + 0.4) * w) / 3.6, y + h - 1.5, 2.3)).join(""), false); }
};
const windowsIn = (row: Row, x: number, w: number, y: number, count: number, ww: number, wh: number, seed: number, kind?: WindowKind) => range(count).forEach((i) => windowAt(row, x + (w * (i + 0.5)) / count - ww / 2, y, ww, wh, seed + i * 7, kind));
/** Shop front or house door in the ground floor. */
const groundFloor = (row: Row, x: number, w: number, base: number, h: number, seed: number) => {
  const door = between01(seed, "door") > 0.5 ? 0.18 : 0.74;
  const [dw, dh] = [Math.min(30, w * 0.2), h * 0.82];
  fill(row, "stone", box(x, base - 9, w, 9), false);
  fill(row, "timber", box(x + w * door - dw / 2, base - dh, dw, dh));
  row.panes.push({ x: x + w * door - dw / 2 + 5, y: base - dh + 6, w: dw - 10, h: dh * 0.24, at: seed + 90, tone: 0.3, isOff: false });
  const [sx, sw] = door < 0.5 ? [x + w * 0.38, w * 0.54] : [x + w * 0.08, w * 0.5];
  if (between01(seed, "shop") > 0.4) {
    fill(row, "trim", box(sx - 4, base - h * 0.76, sw + 8, h * 0.62), false);
    row.panes.push({ x: sx, y: base - h * 0.72, w: sw, h: h * 0.54, at: seed + 91, tone: 0.1, isOff: false });
    row.detail.push(`M${fine(sx + sw / 2)} ${fine(base - h * 0.72)}v${fine(h * 0.54)}`);
    const n = 6; // striped awning with a scalloped edge
    range(n).forEach((i) => fill(row, i % 2 ? "trim" : "roof0", `M${fine(sx - 2 + (sw * i) / n)} ${fine(base - h * 0.88)}h${fine(sw / n)}l${fine((i - n / 2 + 1) * 1.6)} ${fine(h * 0.24)}q${fine(-sw / n / 2)} 7 ${fine(-sw / n - 1.6)} 0Z`, false));
  } else windowsIn(row, sx, sw, base - h * 0.74, 2, Math.min(22, sw * 0.3), h * 0.44, seed + 50, { hasShutters: true });
};

/** Half-timbered house, its gable to the street. */
const timbered = (row: Row, x: number, w: number, base: number, high: number, seed: number) => {
  const eaves = base - high * 0.56;
  const floor = (high * 0.56) / 2;
  const mid = x + w / 2;
  const rise = high * 0.44;
  chimney(row, mid + w * 0.2, eaves - rise * 0.52, seed);
  fill(row, wallOf(seed), poly([[x, base], [x, eaves], [mid, eaves - rise], [x + w, eaves], [x + w, base]]));
  // each floor stands a little further out than the one below
  const beam: string[] = [`M${fine(x)} ${fine(eaves + floor)}h${fine(w)}M${fine(x)} ${fine(eaves)}h${fine(w)}M${fine(x + w * 0.235)} ${fine(eaves - rise * 0.47)}h${fine(w * 0.53)}`];
  const posts = [0.02, 0.27, 0.5, 0.73, 0.98];
  beam.push(posts.map((p) => `M${fine(x + w * p)} ${fine(eaves)}v${fine(floor)}`).join(""));
  beam.push(`M${fine(x + w * 0.02)} ${fine(eaves + floor)}L${fine(x + w * 0.13)} ${fine(eaves)}M${fine(x + w * 0.98)} ${fine(eaves + floor)}L${fine(x + w * 0.87)} ${fine(eaves)}`);
  beam.push(`M${fine(x + w * 0.27)} ${fine(eaves)}V${fine(eaves - rise * 0.5)}M${fine(x + w * 0.73)} ${fine(eaves)}V${fine(eaves - rise * 0.5)}M${fine(mid)} ${fine(eaves - rise * 0.47)}V${fine(eaves - rise * 0.92)}M${fine(x + w * 0.12)} ${fine(eaves)}L${fine(x + w * 0.27)} ${fine(eaves - rise * 0.34)}M${fine(x + w * 0.88)} ${fine(eaves)}L${fine(x + w * 0.73)} ${fine(eaves - rise * 0.34)}`);
  row.timber.push(beam.join(""));
  const ww = Math.min(24, w * 0.13);
  for (const p of [0.385, 0.615]) windowAt(row, x + w * p - ww / 2, eaves + floor * 0.24, ww, floor * 0.5, seed + p * 10, { hasBox: true });
  for (const p of [0.385, 0.615]) windowAt(row, x + w * p - ww / 2, eaves - rise * 0.36, ww, rise * 0.24, seed + p * 20);
  const over = 13;
  const thick = 13;
  const slope = rise / (w / 2);
  fill(row, roofOf(seed), poly([[x - over, eaves + over * slope], [mid, eaves - rise - 4], [x + w + over, eaves + over * slope], [x + w + over, eaves + over * slope - thick * 1.3], [mid, eaves - rise - 4 - thick * 1.45], [x - over, eaves + over * slope - thick * 1.3]]));
  groundFloor(row, x, w, base, floor, seed);
};
/** Brick house with a stepped gable, as in Lübeck or Münster. */
const stepped = (row: Row, x: number, w: number, base: number, high: number, seed: number) => {
  const steps = 4;
  const eaves = base - high * 0.62;
  const rise = high * 0.38;
  const outline: Spot[] = [[x, base], [x, eaves]];
  range(steps).forEach((i) => { const px = x + (w * 0.42 * i) / steps; outline.push([px, eaves - (rise * (i + 1)) / steps], [x + (w * 0.42 * (i + 1)) / steps, eaves - (rise * (i + 1)) / steps]); });
  const all = [...outline, ...outline.map(([px, py]): Spot => [2 * x + w - px, py]).reverse()];
  fill(row, "roof1", poly(all));
  fill(row, "stone", range(steps).map((i) => [x + (w * 0.42 * i) / steps - 2, x + w - (w * 0.42 * (i + 1)) / steps - 2].map((px) => box(px, eaves - (rise * (i + 1)) / steps - 4, (w * 0.42) / steps + 4, 6)).join("")).join(""), false);
  row.detail.push(range(9).map((i) => { const py = eaves + ((base - eaves) * (i + 0.3)) / 9; return `M${fine(x + 5 + between01(seed + i, "bk") * w * 0.7)} ${fine(py)}h9M${fine(x + 5 + between01(seed + i, "bl") * w * 0.7)} ${fine(py + 6)}h7`; }).join(""));
  const floor = (high * 0.62) / 3;
  const ww = Math.min(20, w * 0.14);
  windowsIn(row, x + w * 0.06, w * 0.88, eaves + floor * 0.16, 3, ww, floor * 0.6, seed, { isRound: true });
  windowsIn(row, x + w * 0.06, w * 0.88, eaves + floor * 1.14, 3, ww, floor * 0.6, seed + 30, { isRound: true });
  windowsIn(row, x + w * 0.25, w * 0.5, eaves - rise * 0.42, 2, ww * 0.9, rise * 0.32, seed + 60, { isRound: true });
  fill(row, "gold", ellipse(x + w / 2, eaves - rise * 0.7, 6), false);
  groundFloor(row, x, w, base, floor * 0.98, seed);
};
/** House with its eaves to the street: tiled roof, dormers, shutters. */
const eavesHouse = (row: Row, x: number, w: number, base: number, high: number, seed: number) => {
  const eaves = base - high * 0.6;
  const rise = high * 0.36;
  chimney(row, x + w * 0.72, eaves - rise + 4, seed, Math.min(1, high / 170));
  fill(row, wallOf(seed + 3), box(x, eaves, w, base - eaves));
  const roof = roofOf(seed + 1);
  fill(row, roof, poly([[x - 9, eaves + 5], [x + 13, eaves - rise], [x + w - 13, eaves - rise], [x + w + 9, eaves + 5]]));
  row.detail.push(range(5).map((i) => { const p = (i + 0.8) / 5.4; return `M${fine(x - 9 + 22 * p + 5)} ${fine(eaves + 5 - (rise + 5) * p)}${range(Math.floor((w - 30) / 13)).map(() => "q3.2 5 6.5 0t6.5 0").join("")}`; }).join(""));
  const n = w > 125 ? 2 : 1;
  range(n).forEach((i) => {
    const px = x + (w * (i + 0.5)) / n;
    fill(row, "wall0", poly([[px - 15, eaves - 5], [px - 15, eaves - rise * 0.5], [px, eaves - rise * 0.78], [px + 15, eaves - rise * 0.5], [px + 15, eaves - 5]]));
    fill(row, roof === "roof0" ? "roof1" : "roof0", poly([[px - 21, eaves - rise * 0.46], [px, eaves - rise * 0.9], [px + 21, eaves - rise * 0.46], [px + 15, eaves - rise * 0.44], [px, eaves - rise * 0.74], [px - 15, eaves - rise * 0.44]]));
    windowAt(row, px - 8, eaves - rise * 0.44, 16, rise * 0.3, seed + 11 * i + 5, { sill: false });
  });
  const floor = (base - eaves) / 2;
  const count = Math.max(2, Math.round(w / 52));
  windowsIn(row, x + 4, w - 8, eaves + floor * 0.24, count, 18, floor * 0.52, seed + 20, { hasShutters: w / count > 46, hasBox: between01(seed, "fb") > 0.5 });
  groundFloor(row, x, w, base, floor, seed);
};
/** Tenement house of about 1890: four floors, cornices, windows with small gables, mansard roof with zinc. */
const tenement = (row: Row, x: number, w: number, base: number, high: number, seed: number) => {
  const eaves = base - high * 0.84;
  const floor = (base - eaves) / 4;
  chimney(row, x + w * 0.2, eaves - high * 0.13, seed);
  chimney(row, x + w * 0.76, eaves - high * 0.13, seed + 2);
  fill(row, roofOf(seed + 4), poly([[x + 1, eaves], [x + 9, eaves - high * 0.14], [x + w - 9, eaves - high * 0.14], [x + w - 1, eaves]]));
  const count = Math.max(3, Math.round(w / 38));
  windowsIn(row, x + 6, w - 12, eaves - high * 0.115, Math.max(2, count - 1), 14, high * 0.075, seed + 80, { isRound: true, sill: false });
  fill(row, wallOf(seed + 5), box(x, eaves, w, base - eaves));
  fill(row, "trim", box(x - 6, eaves - 5, w + 12, 9));
  fill(row, "stone", box(x - 2, eaves + floor * 3 - 4, w + 4, 6), false);
  for (const i of [0, 1, 2]) {
    const y = eaves + floor * i + floor * 0.28;
    windowsIn(row, x + 4, w - 8, y, count, 16, floor * 0.52, seed + 100 + i * 31);
    if (i < 2) range(count).forEach((c) => { const px = x + 4 + ((w - 8) * (c + 0.5)) / count; fill(row, "trim", i ? box(px - 12, y - 8, 24, 4) : poly([[px - 13, y - 4], [px, y - 11], [px + 13, y - 4]]), false); });
  }
  groundFloor(row, x, w, base, floor, seed);
};
const church = (row: Row, x: number, base: number, high: number) => {
  // nave and tower with a bell storey, a clock and a tall slate spire
  fill(row, "wall1", box(x + 34, base - high * 0.36, 108, high * 0.36));
  fill(row, "roof1", poly([[x + 26, base - high * 0.35], [x + 44, base - high * 0.54], [x + 138, base - high * 0.54], [x + 150, base - high * 0.35]]));
  windowsIn(row, x + 56, 82, base - high * 0.31, 3, 13, high * 0.2, 700, { isRound: true, sill: false });
  fill(row, "wall1", box(x, base - high * 0.62, 56, high * 0.62));
  fill(row, "trim", box(x - 4, base - high * 0.63, 64, 6) + box(x - 3, base - high * 0.44, 62, 5));
  fill(row, "roof0", poly([[x - 7, base - high * 0.63], [x + 12, base - high * 0.72], [x + 28, base - high], [x + 44, base - high * 0.72], [x + 63, base - high * 0.63]]));
  row.ink.push(`M${fine(x + 28)} ${fine(base - high)}v-26M${fine(x + 19)} ${fine(base - high - 17)}h18`);
  fill(row, "gold", ellipse(x + 28, base - high - 2, 4), false);
  windowAt(row, x + 11, base - high * 0.6, 12, high * 0.1, 720, { isRound: true, sill: false });
  windowAt(row, x + 33, base - high * 0.6, 12, high * 0.1, 721, { isRound: true, sill: false });
  fill(row, "trim", ellipse(x + 28, base - high * 0.38, 15));
  row.ink.push(`M${fine(x + 28)} ${fine(base - high * 0.38)}v-10m0 10l7 4`);
};

/** The house that is found: half-timbered, wide door in the middle, steps, lamps; everything about its door is drawn by the effect. */
export type Hero = { x: number; w: number; h: number; base: number; door: { x: number; y: number; w: number; h: number } };
const heroHouse = (row: Row, { x, w, h, base, door }: Hero) => {
  const left = x - w / 2;
  const eaves = base - h * 0.6;
  const rise = h * 0.4;
  const floor = h * 0.3;
  chimney(row, x + w * 0.21, eaves - rise * 0.56, 1);
  row.smoke.push([x + w * 0.21 + 8, eaves - rise * 0.56 - 44]);
  fill(row, "wall0", poly([[left, base], [left, eaves], [x, eaves - rise], [left + w, eaves], [left + w, base]]));
  fill(row, "stone", box(left - 2, base - 16, w + 4, 16));
  const at = (p: number) => fine(left + w * p);
  row.timber.push([
    `M${at(0.015)} ${fine(eaves)}V${fine(base - 16)}M${at(0.985)} ${fine(eaves)}V${fine(base - 16)}M${at(0)} ${fine(eaves + floor)}H${at(1)}M${at(0)} ${fine(eaves)}H${at(1)}`,
    [0.2, 0.42, 0.58, 0.8].map((p) => `M${at(p)} ${fine(eaves)}v${fine(floor)}`).join(""),
    `M${at(0.02)} ${fine(eaves + floor)}L${at(0.18)} ${fine(eaves)}M${at(0.98)} ${fine(eaves + floor)}L${at(0.82)} ${fine(eaves)}M${at(0.42)} ${fine(eaves + floor)}L${at(0.58)} ${fine(eaves)}M${at(0.58)} ${fine(eaves + floor)}L${at(0.42)} ${fine(eaves)}`,
    `M${at(0.23)} ${fine(eaves - rise * 0.46)}H${at(0.77)}M${at(0.3)} ${fine(eaves)}V${fine(eaves - rise * 0.46)}M${at(0.7)} ${fine(eaves)}V${fine(eaves - rise * 0.46)}M${at(0.5)} ${fine(eaves - rise * 0.46)}V${fine(eaves - rise * 0.9)}M${at(0.13)} ${fine(eaves)}L${at(0.3)} ${fine(eaves - rise * 0.36)}M${at(0.87)} ${fine(eaves)}L${at(0.7)} ${fine(eaves - rise * 0.36)}`,
  ].join(""));
  const ww = w * 0.115;
  for (const p of [0.31, 0.69]) windowAt(row, left + w * p - ww / 2, eaves + floor * 0.2, ww, floor * 0.52, 800 + p * 10, { hasBox: true });
  for (const p of [0.41, 0.59]) windowAt(row, left + w * p - ww * 0.45, eaves - rise * 0.37, ww * 0.9, rise * 0.25, 810 + p * 10);
  for (const p of [0.17, 0.83]) windowAt(row, left + w * p - ww * 0.55, eaves + floor * 1.26, ww * 1.1, floor * 0.42, 820 + p * 10, { hasShutters: true, hasBox: true });
  const slope = rise / (w / 2);
  fill(row, "roof0", poly([[left - 20, eaves + 20 * slope], [x, eaves - rise - 5], [left + w + 20, eaves + 20 * slope], [left + w + 20, eaves + 20 * slope - 24], [x, eaves - rise - 33], [left - 20, eaves + 20 * slope - 24]]));
  row.detail.push([-1, 1].map((side) => range(11).map((i) => { const p = (i + 0.7) / 11.5; const [px, py] = [x + side * (w / 2 + 20) * p, eaves - rise - 5 + (rise + 5 + 20 * slope) * p]; return `M${fine(px)} ${fine(py - 2)}v${fine(-22 - (1 - p) * 4)}`; }).join("")).join(""));
  fill(row, "stone", box(door.x - 13, door.y - 15, door.w + 26, door.h + 15));
  fill(row, "stone", box(door.x - 26, base - 7, door.w + 52, 9) + box(door.x - 40, base + 2, door.w + 80, 11));
};

export type Town = { back: Row; front: Row; hero: Hero; heroRow: Row; street: number; hills: string; far: string; farDetail: string; towers: Spot[] };
/** `limit` = how high the town may be at a place, so it never comes near the words. */
export const buildTown = (page: Page): Town => {
  const { w, h, isShort, text, right } = page;
  const street = h - (isShort ? 104 : 74);
  const free = street - text.bottom;
  const isUnderWords = (x: number, wide: number) => !isShort && x + wide > page.left - 40 && x < right + 40;
  const limit = (x: number, wide: number) => (isUnderWords(x, wide) ? Math.max(40, free - 34) : isShort ? free - 30 : street - text.top + 210);
  const high = (want: number, x: number, wide: number, share = 1) => Math.min(want, limit(x, wide) * (isUnderWords(x, wide) ? 1 : share));
  const heroW = isShort ? 268 : 236;
  const heroX = isShort ? w * 0.655 : Math.min(w - 128, Math.max(right + 60 + heroW / 2, w * 0.86));
  const heroH = Math.min(isShort ? 356 : 380, limit(heroX - heroW / 2, heroW) * 0.86 - 10);
  const base = street + 16;
  const door = { w: heroW * 0.23, h: heroH * 0.255, x: heroX - heroW * 0.115, y: base - heroH * 0.255 - 7 };
  const hero: Hero = { x: heroX, w: heroW, h: heroH, base, door };

  const [back, front, heroRow] = [emptyRow(), emptyRow(), emptyRow()];
  const kinds = [timbered, tenement, eavesHouse, stepped];
  const build = (row: Row, from: number, seed: number, scale: number, ground: number) => {
    let x = from;
    for (let i = 0; x < w + 60; i++) {
      const wide = between01(seed + i, "wide", 112, 168) * scale * (isUnderWords(x, 130) ? 0.72 : 1);
      const tall = high(between01(seed + i, "tall", 236, 330) * scale * (row === back ? 1.42 : 1), x, wide, row === back ? 0.84 : between01(seed + i, "share", 0.6, 0.76));
      // under the words of a wide picture only small houses fit
      if (tall < 62) { x += wide * 0.6; continue; }
      const kind = kinds[(i * 3 + seed) % 4];
      (tall < 170 ? eavesHouse : kind)(row, x, wide, ground, tall, seed + i * 13);
      x += wide + (between01(seed + i, "gap") > 0.75 ? 16 : 2);
    }
  };
  if (!isShort) build(back, -70, 41, 0.8, street - 24); else build(back, -50, 40, 0.8, street - 24);
  const churchX = isShort ? w * 0.27 : Math.max(20, page.left * 0.32);
  church(back, churchX, street - 24, high(isShort ? 420 : 560, churchX, 60) - 26);
  build(front, -34, 12, 0.94, street);
  heroHouse(heroRow, hero);

  // far away: hills, a castle, a television tower, twin spires, onion domes
  const ridge = (x: number) => street - high(isShort ? 190 : 230, x, 10) * (0.72 + 0.2 * Math.sin(x / 170 + 1) + 0.12 * Math.sin(x / 71));
  const hills = poly([[-30, h], ...range(41).map((i): Spot => { const x = -30 + ((w + 60) * i) / 40; return [x, ridge(x)]; }), [w + 30, h]]);
  const far: string[] = [];
  const tower = (x: number, tall: number) => { const top = street - high(tall, x - 20, 40); far.push(poly([[x - 7, street], [x - 3, top + 110], [x + 3, top + 110], [x + 7, street]]) + ellipse(x, top + 100, 21, 18) + box(x - 9, top + 66, 18, 20) + poly([[x - 3, top + 68], [x, top], [x + 3, top + 68]])); return [x, top] as Spot; };
  const spires = (x: number, tall: number) => { const y = street - high(tall, x - 50, 100); for (const px of [x - 27, x + 27]) far.push(poly([[px - 17, street], [px - 17, y + 130], [px, y], [px + 17, y + 130], [px + 17, street]])); far.push(box(x - 26, y + 170, 52, street - y - 170)); };
  const domes = (x: number, tall: number) => { const y = street - high(tall, x - 50, 100); for (const px of [x - 27, x + 27]) far.push(box(px - 17, y + 60, 34, street - y - 60) + `M${fine(px - 18)} ${fine(y + 62)}C${fine(px - 30)} ${fine(y + 30)} ${fine(px - 6)} ${fine(y + 30)} ${fine(px)} ${fine(y)}C${fine(px + 6)} ${fine(y + 30)} ${fine(px + 30)} ${fine(y + 30)} ${fine(px + 18)} ${fine(y + 62)}Z`); };
  const castle = (x: number, tall: number) => { const y = street - high(tall, x - 60, 150); far.push(box(x - 50, y + 46, 100, street - y - 46) + poly([[x - 62, y + 40], [x - 45, y - 4], [x - 28, y + 40]]) + box(x - 58, y + 38, 26, 60) + poly([[x + 14, y + 26], [x + 34, y - 30], [x + 54, y + 26]]) + box(x + 18, y + 24, 32, 80) + range(4).map((i) => box(x - 26 + i * 11, y + 38, 6, 10)).join("")); };
  const towers: Spot[] = [];
  if (isShort) { towers.push(tower(w * 0.485, 500)); spires(w * 0.12, 400); domes(w * 0.9, 415); }
  else { spires(w * 0.035, 610); towers.push(tower(Math.min(page.left - 60, w * 0.16), 600)); castle(w * 0.8 > right ? w * 0.8 : w * 0.9, 480); domes(w * 0.965, 520); }
  const farDetail = range(isShort ? 44 : 60).map((i) => box(between01(i, "fx", 0, w), between01(i, "fy", ridge(between01(i, "fx", 0, w)) + 30, street - 20), 4, 6)).join("");
  return { back, front, hero, heroRow, street, hills, far: far.join(""), farDetail, towers };
};

/** A row of houses `long` wide that can be put side by side without a seam: the second plane of a street. Its foot is at 0. */
export const buildHouses = (long: number, tall: number, seed: number): Row => {
  const row = emptyRow();
  const kinds = [tenement, timbered, eavesHouse, stepped];
  const count = Math.round(long / 150);
  range(count).forEach((i) => kinds[(i * 3 + seed) % 4](row, (long * i) / count, long / count - 3, 0, tall * between01(seed + i, "bh", 0.74, 1), seed + i * 13));
  return row;
};
