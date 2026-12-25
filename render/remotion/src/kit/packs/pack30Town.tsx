import React, { useMemo } from "react";
import type { SceneFx } from "../vfxTools";
import { soft } from "./softMotion";
import { addTree, curve, land, n1, oval, Plane, poly, Puffs, range, rect, rnd, Scenery, seg, Sheet, Spot, StillPlane, TONE, TreeInWind, useCalm, type View, waves } from "./pack30Page";
import { addBicycle, addLamp } from "./pack30Things";

/**
 * calmTown: the market square of an old German town. Half-timbered houses (sill, posts, rails, braces, St Andrew's crosses under
 * the windows, every storey a little further out than the one below), a stepped brick gable, a curved plaster gable, a house with
 * its eaves to the street and dormers; the church tower behind them. Seen from the middle of the square: roofs further out show
 * the side that looks at us.
 */
type Pane = { x: number; y: number; w: number; h: number; seed: string };
type House = { kind: "timber" | "step" | "curved" | "eaves"; w: number; storeys: number; wall: string; roof: "tile" | "slate"; shop?: "bakery" | "arch" | "awning"; accent?: string };
const RIGHT: House[] = [
  { kind: "timber", w: 128, storeys: 3, wall: "#FAF5EE", roof: "tile", shop: "bakery" },
  { kind: "eaves", w: 146, storeys: 2, wall: "#EFF4F1", roof: "tile", shop: "awning", accent: TONE.blue },
  { kind: "step", w: 116, storeys: 2, wall: "#F3DFD7", roof: "tile", shop: "arch" },
  { kind: "timber", w: 112, storeys: 2, wall: "#F4F6FA", roof: "slate", shop: "arch" },
  { kind: "curved", w: 122, storeys: 2, wall: "#F9F0DE", roof: "tile", shop: "awning", accent: TONE.roof },
];
const LEFT: House[] = [
  { kind: "curved", w: 124, storeys: 2, wall: "#EEF3FB", roof: "slate", shop: "arch", accent: TONE.blue },
  { kind: "timber", w: 118, storeys: 2, wall: "#FBF3EA", roof: "tile", shop: "awning", accent: TONE.roof },
  { kind: "timber", w: 132, storeys: 3, wall: "#F7F7F4", roof: "tile", shop: "arch" },
  { kind: "eaves", w: 150, storeys: 2, wall: "#F9EFE6", roof: "slate", shop: "bakery", accent: TONE.leafDark },
  { kind: "step", w: 112, storeys: 3, wall: "#F0E3DC", roof: "tile", shop: "arch" },
];
const [GROUND, STOREY] = [58, 47];
const ROOF = { tile: { face: TONE.roof, side: TONE.roofDark, line: "#CFA797" }, slate: { face: TONE.slate, side: TONE.slateDark, line: "#A9B7CD" } };
const outline = { line: TONE.line, width: 1.7 };
const beam = { line: TONE.wood, width: 4 };
/** How far the back of a house at `x` moves towards the middle of the picture. */
const leanAt = (x: number) => -30 * Math.tanh(x / 420);

const addPane = (sheet: Sheet, panes: Pane[], x: number, y: number, w: number, h: number, seed: string, { shutters, box }: { shutters?: string; box?: boolean } = {}) => {
  const left = x - w / 2;
  if (shutters) {
    const sides = [left - w * 0.52, left + w * 1.06];
    sheet.add(sides.map((sx) => rect(sx, y, w * 0.46, h)).join(""), { fill: shutters, line: TONE.line, width: 0.9 });
    sheet.add(sides.map((sx) => range(4).map((i) => seg(sx + w * 0.07, y + (h * (i + 1)) / 5, sx + w * 0.39, y + (h * (i + 1)) / 5)).join("")).join(""), { line: TONE.line, width: 0.6 });
  }
  sheet.add(rect(left - 1.5, y - 1.5, w + 3, h + 3), { fill: "#FFFFFF", line: TONE.line, width: 1 });
  sheet.add(rect(left, y, w, h), { fill: TONE.glass });
  sheet.add(poly([left, y], [left + w * 0.62, y], [left, y + h * 0.62]), { fill: "#EDF3FB" }); // the sky in the glass
  sheet.add(seg(x, y, x, y + h) + seg(left, y + h * 0.36, left + w, y + h * 0.36), { line: "#FFFFFF", width: 1.7 });
  sheet.add(rect(left - 3.5, y + h + 1, w + 7, 2.4), { fill: "#FFFFFF", line: TONE.line, width: 0.8 });
  if (box) {
    sheet.add(range(6).map((i) => oval(left + (w * (i + 0.5)) / 6, y + h - 1 - rnd(`${seed}b${i}`) * 2, 2.6)).join(""), { fill: TONE.leafDark });
    sheet.add(range(5).map((i) => oval(left + (w * (i + 0.8)) / 6, y + h - 2.6 - rnd(`${seed}f${i}`) * 2, 1.5)).join(""), { fill: TONE.red });
    sheet.add(rect(left - 1, y + h + 0.5, w + 2, 4.6), { fill: TONE.wood });
  }
  panes.push({ x: left, y, w, h, seed });
};

/** Ground floor: door, shop window, what hangs over them. */
const addShop = (sheet: Sheet, panes: Pane[], { shop, accent = TONE.roof }: House, x: number, w: number, g: number, seed: string, isMirrored: boolean) => {
  const side = isMirrored ? -1 : 1;
  const door = x - side * w * 0.24;
  const show = x + side * w * 0.18;
  sheet.add(rect(x - w / 2, g - 7, w, 7), { fill: TONE.shade, line: TONE.line, width: 0.9 });
  sheet.add(`M${n1(door - 13)} ${n1(g)}V${n1(g - 30)}A13 13 0 0 1 ${n1(door + 13)} ${n1(g - 30)}V${n1(g)}Z`, { fill: "#FFFFFF", line: TONE.line, width: 1.2 });
  sheet.add(`M${n1(door - 10)} ${n1(g)}V${n1(g - 29)}A10 10 0 0 1 ${n1(door + 10)} ${n1(g - 29)}V${n1(g)}Z`, { fill: accent === TONE.roof ? TONE.wood : accent });
  sheet.add(seg(door, g, door, g - 38) + [-7.5, 2.5].map((dx) => rect(door + dx, g - 26, 5, 9) + rect(door + dx, g - 13, 5, 9)).join(""), { line: "#FFFFFF", width: 0.9 });
  sheet.add(rect(door - 16, g - 2.5, 32, 3.5), { fill: "#FFFFFF", line: TONE.line, width: 0.9 });
  if (shop === "arch") {
    for (const dx of [-13, 13]) addPane(sheet, panes, show + dx, g - 40, 17, 26, `${seed}s${dx}`);
    return;
  }
  addPane(sheet, panes, show, g - 38, w * 0.38, 28, `${seed}s`);
  if (shop === "awning") {
    const [l, r] = [show - w * 0.24, show + w * 0.24];
    const step = (r - l) / 8;
    const [up, low] = [step - 0.75, step + 0.75];
    sheet.add(poly([l + 3, g - 50], [r - 3, g - 50], [r + 3, g - 36], [l - 3, g - 36]), { fill: "#FFFFFF", line: TONE.line, width: 1 });
    sheet.add(range(4).map((i) => poly([l + 3 + i * 2 * up, g - 50], [l + 3 + (i * 2 + 1) * up, g - 50], [l - 3 + (i * 2 + 1) * low, g - 36], [l - 3 + i * 2 * low, g - 36])).join(""), { fill: accent });
    sheet.add(range(8).map((i) => `M${n1(l - 3 + i * low)} ${n1(g - 36)}a${n1(low / 2)} 4 0 0 0 ${n1(low)} 0`).join(""), { fill: "#FFFFFF", line: TONE.line, width: 0.8 });
    return;
  }
  // the sign of a baker: a pretzel on an iron arm
  const px = x + side * (w / 2 - 14);
  const at = (dx: number, dy: number) => `${n1(px + dx)} ${n1(g - 58 + dy)}`;
  sheet.add(`M${at(-side * 14, 0)}L${at(side * 9, 0)}M${at(-side * 14, 9)}Q${at(-side * 5, 8)} ${at(0, 0)}L${at(0, 5)}`, { line: "#94A3BC", width: 1.4 });
  sheet.add(`M${at(-5, 18)}Q${at(8, 12)} ${at(6, 7)}Q${at(2, 3)} ${at(0, 9)}Q${at(-2, 3)} ${at(-6, 7)}Q${at(-8, 12)} ${at(5, 18)}`, { line: "#D9B38C", width: 2.6 });
};

/** The timber frame of one storey between the heights `top` and `low`; bays with windows in the middle, braces outside. */
const addFrame = (sheet: Sheet, panes: Pane[], x: number, w: number, top: number, low: number, bays: number, seed: string) => {
  const [left, bay] = [x - w / 2, w / bays];
  const rail = low - 16;
  const posts = range(bays + 1).map((i) => left + i * bay);
  sheet.add(seg(left, rail, left + w, rail) + posts.map((px) => seg(px, top, px, low)).join(""), { ...beam, width: 3.4 });
  range(bays).forEach((i) => {
    const [l, r] = [posts[i], posts[i + 1]];
    if (i === 0 || i === bays - 1) {
      const [out, into] = i === 0 ? [l, r] : [r, l];
      sheet.add(`M${n1(into)} ${n1(top + 6)}Q${n1((into * 2 + out) / 3)} ${n1((top + low) / 2 + 4)} ${n1(out)} ${n1(low - 2)}`, { ...beam, width: 3 });
    } else {
      sheet.add(seg(l, rail, r, low) + seg(r, rail, l, low), { ...beam, width: 2.4 });
      addPane(sheet, panes, (l + r) / 2, top + 5, Math.min(22, bay * 0.62), rail - top - 9, `${seed}w${i}`, { box: rnd(`${seed}box${i}`) > 0.55 });
    }
  });
  sheet.add(rect(left - 2, top - 3, w + 4, 5.4) + rect(left - 1, low - 3.4, w + 2, 4), { fill: TONE.wood });
  sheet.add(range(w / 9).map((i) => rect(left + 3 + i * 9, low + 0.6, 4.4, 3.4)).join(""), { fill: TONE.woodDark }); // ends of the joists
};

const roofHigh = ({ kind, w }: House) => (kind === "eaves" ? 62 : w * (kind === "step" ? 0.86 : 0.8));
const addHouse = (under: Sheet, sheet: Sheet, panes: Pane[], house: House, x: number, g: number, seed: string, isMirrored: boolean) => {
  const { kind, w, storeys, wall } = house;
  const roof = ROOF[house.roof];
  const eave = g - GROUND - STOREY * storeys;
  const half = w / 2;
  const lean = leanAt(x);
  const high = roofHigh(house);
  const apex = eave - high;
  const near = (Math.sign(lean) || 1) * (half + 5);
  if (kind !== "eaves") {
    // the slope of the roof that we can see, and its chimney
    under.add(poly([x, apex - 3], [x + near, eave + 4], [x + near + lean, eave + 1], [x + lean, apex + 5]), { fill: roof.side, line: TONE.line, width: 1.4 });
    under.add(range(5).map((i) => { const k = (i + 0.8) / 5.4; return seg(x + near * k, apex - 3 + (eave - apex + 7) * k, x + near * k + lean, apex + 5 + (eave - apex - 4) * k); }).join(""), { line: roof.line, width: 0.8 });
    const [cx, cy] = [x + lean * 0.6 + near * 0.35, apex + high * 0.3];
    under.add(rect(cx - 6, cy - 30, 12, 34), { fill: "#EAD9D0", line: TONE.line, width: 1.2 }).add(rect(cx - 8, cy - 33, 16, 5), { fill: TONE.white, line: TONE.line, width: 1 });
  }
  if (kind === "timber") {
    sheet.add(poly([x - half, eave], [x, apex], [x + half, eave]), { fill: wall });
    range(storeys).forEach((i) => {
      const [top, b] = [eave + i * STOREY, w - 4 - i * 5];
      sheet.add(rect(x - b / 2, top, b, STOREY), { fill: wall, line: TONE.line, width: 1.2 });
      addFrame(sheet, panes, x, b, top, top + STOREY - 4, w > 120 ? 5 : 4, `${seed}f${i}`);
    });
    const b = w - 4 - storeys * 5;
    sheet.add(rect(x - b / 2, g - GROUND, b, GROUND), { fill: TONE.stone, ...outline });
    sheet.add(range(9).map((i) => `M${n1(x - b / 2 + rnd(`${seed}sx${i}`, 4, b - 16))} ${n1(g - GROUND + 6 + rnd(`${seed}sy${i}`, 0, 40))}h9`).join(""), { line: TONE.stoneDark, width: 1.1 });
    // gable: collar beam, king post, struts and a small window
    const collar = eave - high * 0.5;
    const roofAt = (k: number) => eave - high * (1 - Math.abs(k));
    sheet.add([seg(x - half * 0.5, collar, x + half * 0.5, collar), seg(x, collar, x, apex + 6), ...[-1, 1].flatMap((q) => [
      seg(x + q * half * 0.62, eave, x + q * half * 0.62, roofAt(0.62)), seg(x + q * half * 0.28, eave, x + q * half * 0.28, collar),
      seg(x + q * half * 0.28, collar, x, collar - high * 0.28), seg(x + q * half * 0.62, eave - 2, x + q * half * 0.3, collar + 3), seg(x + q * half * 0.92, eave - 1, x + q * half * 0.62, roofAt(0.66)),
    ])].join(""), { ...beam, width: 3 });
    addPane(sheet, panes, x, collar + 9, 17, high * 0.5 - 20, `${seed}g`);
    const edge = (dx: number, y: number) => `${n1(x + dx)} ${n1(y)}`;
    sheet.add(`M${edge(-half - 6, eave + 5)}L${edge(0, apex - 5)}L${edge(half + 6, eave + 5)}L${edge(half - 1, eave + 5)}L${edge(0, apex + 5)}L${edge(1 - half, eave + 5)}Z`, { fill: roof.face, line: TONE.line, width: 1.3 });
  } else if (kind === "step") {
    const steps = 6;
    const stair = range(steps).map((i) => ({ dx: half - (i * (half - 9)) / (steps - 1), y: eave - ((i + 0.6) * high) / steps }));
    const right = stair.map(({ dx, y }) => `H${n1(x + dx)}V${n1(y)}`).join("");
    const left = [...stair].reverse().map(({ dx, y }) => `V${n1(y)}H${n1(x - dx)}`).join("");
    sheet.add(`M${n1(x + half)} ${n1(g)}${right}${left}V${n1(g)}Z`, { fill: wall, ...outline });
    sheet.add(range((g - apex) / 9).map((i) => {
      const y = g - 5 - i * 9;
      const b = y > eave ? half - 3 : ((y - apex) / high) * (half - 10);
      return b > 6 ? range(4).map((q) => `M${n1(x + rnd(`${seed}q${i}${q}`, -b, b - 10))} ${n1(y)}h${n1(rnd(`${seed}l${i}${q}`, 5, 10))}`).join("") : "";
    }).join(""), { line: "#DDB9AC", width: 0.9 });
    sheet.add(stair.map(({ dx, y }) => rect(x + dx - 13, y - 3, 16, 4.5) + rect(x - dx - 3, y - 3, 16, 4.5)).join(""), { fill: TONE.white, line: TONE.line, width: 0.8 });
    // tall pointed niches in the gable with the windows in them
    for (const [k, tall] of [[-0.44, 0.34], [0, 0.66], [0.44, 0.34]]) {
      const [nx, top] = [x + k * half, eave - high * tall];
      sheet.add(`M${n1(nx - 9)} ${n1(eave - 6)}V${n1(top + 9)}Q${n1(nx - 8)} ${n1(top)} ${n1(nx)} ${n1(top - 4)}Q${n1(nx + 8)} ${n1(top)} ${n1(nx + 9)} ${n1(top + 9)}V${n1(eave - 6)}Z`, { fill: TONE.wall, line: "#CFB0A4", width: 1.1 });
      addPane(sheet, panes, nx, eave - 30, 11, 20, `${seed}n${k}`);
    }
    range(storeys).forEach((i) => range(3).forEach((q) => addPane(sheet, panes, x + (q - 1) * w * 0.29, eave + 9 + i * STOREY, 18, 27, `${seed}${i}${q}`, { box: q === 1 && i === storeys - 1 })));
    sheet.add(rect(x - half + 1, eave - 2, w - 2, 3.4) + range(storeys).map((i) => rect(x - half + 1, eave + (i + 1) * STOREY - 1, w - 2, 3)).join(""), { fill: "#FFFFFF" });
  } else if (kind === "curved") {
    const [a, y] = [(k: number) => n1(x + half * k), (k: number) => n1(eave - high * k)];
    sheet.add(`M${a(-1)} ${n1(g)}V${y(0.05)}Q${a(-0.98)} ${y(0.26)} ${a(-0.74)} ${y(0.3)}Q${a(-0.54)} ${y(0.36)} ${a(-0.53)} ${y(0.62)}L${a(-0.58)} ${y(0.67)}H${a(-0.5)}Q${a(-0.44)} ${y(0.86)} ${a(-0.2)} ${y(0.88)}Q${a(0)} ${y(1.1)} ${a(0.2)} ${y(0.88)}Q${a(0.44)} ${y(0.86)} ${a(0.5)} ${y(0.67)}H${a(0.58)}L${a(0.53)} ${y(0.62)}Q${a(0.54)} ${y(0.36)} ${a(0.74)} ${y(0.3)}Q${a(0.98)} ${y(0.26)} ${a(1)} ${y(0.05)}V${n1(g)}Z`, { fill: wall, ...outline });
    sheet.add(rect(x - half + 1, eave - 3, w - 2, 4) + rect(x - half * 0.52, eave - high * 0.64, half * 1.04, 4) + range(storeys).map((i) => rect(x - half + 1, eave + (i + 1) * STOREY - 2, w - 2, 3)).join("") + rect(x - half + 1, eave, 5, g - eave) + rect(x + half - 6, eave, 5, g - eave), { fill: "#FFFFFF" });
    sheet.add(oval(x, eave - high * 0.8, 5.5), { fill: TONE.glass, line: TONE.line, width: 1 });
    for (const k of [-0.27, 0.27]) addPane(sheet, panes, x + half * k, eave - high * 0.5, 14, 24, `${seed}g${k}`);
    range(storeys).forEach((i) => range(3).forEach((q) => {
      const wx = x + (q - 1) * w * 0.3;
      addPane(sheet, panes, wx, eave + 11 + i * STOREY, 15, 27, `${seed}${i}${q}`, { shutters: house.accent, box: i === storeys - 1 });
      sheet.add(`M${n1(wx - 10)} ${n1(eave + 7 + i * STOREY)}q10 -6 20 0`, { line: "#FFFFFF", width: 2.4 });
    }));
  } else {
    sheet.add(rect(x - half, eave, w, g - eave), { fill: wall, ...outline });
    range(storeys).forEach((i) => range(4).forEach((q) => addPane(sheet, panes, x + (q - 1.5) * w * 0.235, eave + 10 + i * STOREY, 14, 26, `${seed}${i}${q}`, { shutters: house.accent, box: q % 2 === i % 2 })));
    // the roof looks at us: rows of tiles, dormers, chimneys
    const chimneys = [x - w * 0.3, x + w * 0.28];
    for (const cx of chimneys) sheet.add(rect(cx, apex - 20, 13, 26), { fill: "#EAD9D0", line: TONE.line, width: 1.2 }).add(rect(cx - 2, apex - 23, 17, 4.5), { fill: TONE.white, line: TONE.line, width: 1 });
    sheet.add(poly([x - half - 7, eave + 3], [x - half + 4 + lean * 0.3, apex], [x + half - 4 + lean * 0.3, apex], [x + half + 7, eave + 3]), { fill: roof.face, ...outline });
    sheet.add(range(8).map((i) => { const k = (i + 0.7) / 8; return `M${n1(x - half + 5 - 9 * k)} ${n1(apex + high * k)}H${n1(x + half - 5 + 9 * k)}`; }).join(""), { line: roof.line, width: 0.8 });
    for (const k of [-0.27, 0.27]) {
      const [dx, dy] = [x + k * w, eave - 40];
      sheet.add(rect(dx - 13, dy, 26, 30), { fill: wall, line: TONE.line, width: 1.2 });
      addPane(sheet, panes, dx, dy + 6, 14, 19, `${seed}d${k}`);
      sheet.add(poly([dx - 18, dy + 3], [dx, dy - 15], [dx + 18, dy + 3]), { fill: roof.side, line: TONE.line, width: 1.2 });
    }
    sheet.add(rect(x - half - 7, eave + 2, w + 14, 4), { fill: TONE.white, line: TONE.line, width: 1 });
  }
  addShop(sheet, panes, house, x, kind === "timber" ? w - 4 - storeys * 5 : w, g, seed, isMirrored);
};

/** The church: nave, tower with corner stones, sound windows and a clock, pointed helmet with a gable on each side. */
const addChurch = (sheet: Sheet, cx: number, g: number, tall: number) => {
  const tip = g - tall + 4;
  const body = g - tall + 142;
  sheet.add(poly([cx + 20, g - 250], [cx + 46, body + 48], [cx + 166, body + 48], [cx + 196, g - 250]), { fill: TONE.slate, line: TONE.mid, width: 1.4 });
  sheet.add(range(5).map((i) => seg(cx + 40 - i * 4, body + 58 + i * 9, cx + 172 + i * 5, body + 58 + i * 9)).join(""), { line: "#BCC9DC", width: 0.8 });
  sheet.add(rect(cx - 32, body, 64, g - body), { fill: "#F6F1EC", line: TONE.mid, width: 1.6 }).add(rect(cx + 12, body, 20, g - body), { fill: "#E9E6E8" });
  sheet.add(range(9).map((i) => { const b = i % 2 ? 8 : 5; return rect(cx - 32, body + 6 + i * 13, b, 6) + rect(cx + 32 - b, body + 6 + i * 13, b, 6); }).join(""), { fill: "#DDD6D6" });
  sheet.add([-14, 6].map((dx) => `M${n1(cx + dx)} ${n1(body + 84)}V${n1(body + 58)}q4 -9 8 0V${n1(body + 84)}Z`).join(""), { fill: "#CBD5E5", line: TONE.mid, width: 1 });
  sheet.add(range(5).map((i) => seg(cx - 13, body + 62 + i * 5, cx - 7, body + 60 + i * 5) + seg(cx + 7, body + 62 + i * 5, cx + 13, body + 60 + i * 5)).join(""), { line: "#FFFFFF", width: 1 });
  sheet.add(poly([cx - 36, body + 2], [cx - 12, body - 40], [cx, tip + 16], [cx + 12, body - 40], [cx + 36, body + 2]), { fill: TONE.slate, line: TONE.mid, width: 1.6 });
  sheet.add(poly([cx + 3, tip + 22], [cx + 12, body - 40], [cx + 36, body + 2], [cx + 14, body + 2]), { fill: TONE.slateDark });
  sheet.add(poly([cx - 20, body + 2], [cx, body - 32], [cx + 20, body + 2]), { fill: "#F6F1EC", line: TONE.mid, width: 1.3 }).add(rect(cx - 37, body, 74, 5), { fill: "#FFFFFF", line: TONE.mid, width: 1 });
  sheet.add(oval(cx, tip + 13, 3.2), { fill: TONE.yellow, line: TONE.yellowDark, width: 0.9 }).add(seg(cx, tip + 10, cx, tip), { line: TONE.yellowDark, width: 1.6 });
  const clock = { x: cx, y: body + 34 };
  sheet.add(oval(clock.x, clock.y, 14.5), { fill: "#FFFFFF", line: TONE.yellowDark, width: 2 });
  sheet.add(range(12).map((i) => { const [c, s] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]; return seg(clock.x + c * 10.6, clock.y + s * 10.6, clock.x + c * 12.6, clock.y + s * 12.6); }).join(""), { line: TONE.line, width: 1.3 });
  return clock;
};

const planTown = (view: View) => {
  const { w, R, isShort } = view;
  const tall = isShort ? 400 : 338 + Math.max(0, R - 180) * 0.16;
  const g = -(R - tall);
  const [far, back, under, houses, square, cobbles] = range(6).map(() => new Sheet());
  const panes: Pane[] = [];
  const list: { house: House; x: number; seed: string; isMirrored: boolean }[] = [];
  const place = (row: House[], side: 1 | -1) => {
    for (let edge = side > 0 ? -18 : -23, i = 0; Math.abs(edge) < w / 2 + 60; i++) {
      const house = isShort ? row[i % row.length] : { ...row[i % row.length], storeys: 1 + (i % 3 === 1 ? 0 : 1) };
      list.push({ house, x: edge + (side * house.w) / 2, seed: `${side}h${i}`, isMirrored: (i % 2 === 1) === side > 0 });
      edge += side * (house.w + (house.kind === "eaves" ? 9 : 5));
    }
  };
  place(RIGHT, 1);
  place(LEFT, -1);
  for (const { house, x, seed, isMirrored } of [...list].sort((a, b) => Math.abs(b.x) - Math.abs(a.x))) addHouse(under, houses, panes, house, x, g, seed, isMirrored);
  // far roofs between the hill and the row
  const rows = Math.ceil(w / 74) + 2;
  range(rows).forEach((i) => {
    const [x, b, top] = [(i - rows / 2) * 74 + rnd(`fr${i}`, -14, 14), rnd(`fb${i}`, 34, 46), g - 236 - rnd(`fh${i}`, -14, 34)];
    back.add(poly([x - b, g], [x - b, top + b], [x, top - b * 0.3], [x + b, top + b], [x + b, g]), { fill: i % 3 ? "#F0E2DC" : "#E3E9F3", line: TONE.far, width: 1.1 });
    back.add(rect(x + b * 0.3, top - 8, 7, 18), { fill: "#EFE4DE", line: TONE.far, width: 0.9 }).add(rect(x - 5, top + b * 0.45, 10, 12), { fill: "#F9FBFE", line: TONE.far, width: 0.8 });
  });
  const clock = addChurch(back, isShort ? -128 : -w * 0.16, g, tall);
  range(w / 38 + 1).forEach((i) => { const x = (i - w / 76) * 38 + rnd(`ft${i}`, -14, 14); addTree(far, x, g - (isShort ? 246 : 208) - 16 * waves(x, 1.2, 230), 44 + rnd(`fq${i}`) * 40, `far${i % 5}`); });
  const hill = land(view, (x) => -g + (isShort ? 300 : 262) + 34 * waves(x, 1.2, 230));
  // the square: paving stones in rows that get bigger towards us, their joints run to the vanishing point
  if (-g > 20) for (let y = g + 15, step = 6, row = 0; y < 40; y += step, step *= 1.17, row++) {
    const deep = (y - g) / 60 + 1;
    const wide = 15 * deep;
    const n = Math.ceil(w / wide / 2) + 1;
    const lean = step / 60;
    const joints = range(2 * n).map((i) => { const x = (i - n + (row % 2) / 2 + rnd(`j${row}${i}`, -0.12, 0.12)) * wide; return seg(x, y + 1, x * (1 + lean / deep), y + step - 1); }).join("");
    cobbles.add(`M${n1(-w / 2 - 60)} ${n1(y)}H${n1(w / 2 + 60)}${joints}`, { line: "#D6D6DE", width: 0.7 + step * 0.03, opacity: Number((0.95 + ((y - g) / g) * 0.4).toFixed(2)) });
    cobbles.add(range(n / 2).map((i) => { const x = (Math.round(rnd(`c${row}${i}`, -n, n)) + (row % 2) / 2) * wide; return poly([x + 1, y + 1], [x + wide - 1, y + 1], [(x + wide) * (1 + lean / deep) - 1, y + step - 1], [x * (1 + lean / deep) + 1, y + step - 1]); }).join(""), { fill: row % 3 ? "#E9E6E8" : "#E6EAF1", opacity: 0.7 });
  }
  const lamps: { x: number; y: number }[] = [];
  if (isShort) {
    lamps.push(addLamp(square, 92, g + 46, 1.02));
    addBicycle(square, 178, g + 52, 0.92);
    // tubs with box trees beside a door
    for (const x of [-8, 34]) {
      square.add(oval(x, g + 9, 13, 3), { fill: "#C3CFE1", opacity: 0.6 }).add(oval(x, g - 22, 12, 13), { fill: TONE.leaf, line: "#A5C0B1", width: 1.2 }).add(oval(x + 4, g - 18, 7, 8), { fill: TONE.leafDark });
      square.add(poly([x - 10, g - 10], [x + 10, g - 10], [x + 8, g + 9], [x - 8, g + 9]), { fill: TONE.roof, line: "#CFA797", width: 1.1 });
    }
  }
  const eaveOf = (house: House) => g - GROUND - STOREY * house.storeys;
  const chimneys = list.filter((_, i) => i % 3 === 0).slice(0, isShort ? 2 : 4).map(({ house, x }) => (house.kind === "eaves" ? { x: x - house.w * 0.25, y: eaveOf(house) - 88 } : { x: x + leanAt(x) * 0.6 + (Math.sign(leanAt(x)) || 1) * (house.w / 2 + 5) * 0.35, y: eaveOf(house) - roofHigh(house) * 0.7 - 34 }));
  // what the shadow of the cloud can fall on
  const top = curve([...list].sort((a, b) => a.x - b.x).flatMap(({ house, x }) => [[x - house.w / 2, eaveOf(house)] as const, [x, eaveOf(house) - roofHigh(house) * 0.95] as const, [x + house.w / 2 - 2, eaveOf(house)] as const]));
  const lit = panes.filter(({ seed, x }) => Math.abs(x) < w / 2 && rnd(`${seed}lit`) < (isShort ? 0.4 : 0.32)).map((pane) => ({ ...pane, at: 26 + rnd(`${pane.seed}at`) * 330 }));
  return { g, far, back, under, houses, square, cobbles, clock, hill, lamps, chimneys, lit, shade: `${top}V60H${n1(-w / 2 - 200)}Z`, fountain: isShort ? { x: -232, y: g + 118 } : undefined, tree: isShort ? { x: 372, y: g + 92 } : undefined };
};

/** The market fountain: an eight-sided basin, a column with a ball, four spouts. Foot at 0 0, 190 wide. */
const FOUNTAIN = new Sheet()
  .add(oval(4, 2, 104, 17), { fill: "#BFCBDF", opacity: 0.5 })
  .add("M-96 -6L-60 9H60L96 -6V2L62 17H-62L-96 2Z", { fill: "#E3E3E8", line: TONE.line, width: 1.5 })
  .add("M-86 -40L-54 -27H54L86 -40V-4L56 10H-56L-86 -4Z", { fill: TONE.stone, line: TONE.line, width: 1.7 })
  .add("M54 -27L86 -40V-4L56 10Z", { fill: TONE.stoneDark })
  .add("M-54 -27V10M54 -27V10M-86 -14L-55 0H55L86 -14", { line: "#C3C8D4", width: 1.2 })
  .add([-34, 0, 34].map((x) => oval(x, -11, 9, 8)).join(""), { line: "#C9CEDA", width: 1.6 })
  .add("M-90 -42L-56 -56H56L90 -42L56 -27H-56Z", { fill: "#F8F7F6", line: TONE.line, width: 1.6 })
  .add("M-76 -42L-48 -52H48L76 -42L48 -32H-48Z", { fill: "#D3E2F5", line: TONE.mid, width: 1.2 })
  .add("M-15 -40L-11 -56H11L15 -40Q0 -34 -15 -40Z", { fill: TONE.stone, line: TONE.line, width: 1.4 })
  .add("M-9 -56L-7 -110H7L9 -56Z", { fill: "#F6F4F2", line: TONE.line, width: 1.5 })
  .add("M2 -57L3 -109H7L9 -57Z", { fill: TONE.stoneDark })
  .add("M-15 -110Q-13 -122 0 -122T15 -110Q12 -104 0 -104T-15 -110Z", { fill: TONE.stone, line: TONE.line, width: 1.4 })
  .add("M-4 -122V-130H4V-122Z", { fill: TONE.stoneDark, line: TONE.line, width: 1.1 })
  .add(oval(0, -138, 9), { fill: TONE.yellow, line: TONE.yellowDark, width: 1.2 })
  .add(oval(-3, -141, 3), { fill: "#FFF6DC" })
  .add("M-15 -108L-22 -105M15 -108L22 -105M-6 -105L-8 -99M6 -105L8 -99", { line: "#94A3BC", width: 2.4 });
const JETS = "M-22 -105Q-42 -100 -47 -44M22 -105Q42 -100 47 -44M-8 -99Q-15 -88 -17 -42M8 -99Q15 -88 17 -42";
const Water: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <g transform={`translate(${x} ${n1(y)})`} fill="none">
    {range(3).map((i) => { const p = ((t + i * 40) % 120) / 120; return <g key={i} stroke="#FFFFFF" strokeWidth="1.300" opacity={(0.9 * Math.sin(Math.PI * p)).toFixed(3)}>{[-47, 47].map((cx) => <ellipse key={cx} cx={cx} cy="-43" rx={(5 + 17 * p).toFixed(2)} ry={(1.6 + 5 * p).toFixed(2)} />)}</g>; })}
    <path d={JETS} stroke="#C4D8F1" strokeWidth="3" /><path d={JETS} stroke="#FFFFFF" strokeWidth="1.500" strokeDasharray="9 6 3 6" strokeDashoffset={(-t * 0.9).toFixed(2)} />
  </g>
);

export const CalmTown: React.FC<SceneFx> = (props) => {
  const { t, isOn, view, id, opacity } = useCalm(props);
  const plan = useMemo(() => planTown(view), [view]);
  const still = useMemo(() => {
    const { g, fountain, tree } = plan;
    const [left, wide] = [-view.w / 2 - 100, view.w + 200];
    const front = new Sheet().put(plan.under).fade(rect(left, g, wide, Math.max(10, -g) + 160), "#EDECF0", "#F8F8FB").put(plan.houses);
    if (g < -20) front.add(rect(left, g, wide, 9), { fill: "#F4F6FA", line: TONE.mid, width: 1 });
    front.put(plan.cobbles).put(plan.square);
    if (fountain) front.put(FOUNTAIN, fountain.x, fountain.y);
    if (tree) front.add(oval(tree.x - 8, tree.y + 2, 92, 13), { fill: "#BFCBDF", opacity: 0.45 });
    return { back: new Sheet().fade(plan.hill, "#DDEAE6", "#F7FAFB", { end: 0.5 }).put(plan.far).put(plan.back), front };
  }, [plan, view]);
  if (!isOn) return null;
  const { clock, lit, lamps, chimneys, fountain, tree } = plan;
  const lampOn = soft(t, 90, 170);
  const around = view.w + 900;
  const cloud = -view.w / 2 - 330 + ((t * 0.95 + (view.isShort ? 240 : around * 0.3)) % around);
  const hand = (turn: number, long: number) => seg(clock.x, clock.y, clock.x + Math.sin(turn) * long, clock.y - Math.cos(turn) * long);
  return (
    <Scenery opacity={opacity}>
      <StillPlane t={t} view={view} from={14} sheet={still.back} />
      <Plane t={t} view={view} from={14}>
        <defs><Spot id={`${id}s`} colour="#D9E1EE" a={0.85} /></defs>
        <path d={hand(2.2 + t / 5200, 6.5) + hand(5.3 + t / 430, 10)} stroke="#8292AD" strokeWidth="1.700" />
        {chimneys.map(({ x, y }, i) => <Puffs key={i} t={t} x={x} y={y} spot={`${id}s`} high={Math.min(74, y + view.R - 20)} size={11} count={5} seed={`ch${i}`} />)}
      </Plane>
      <StillPlane t={t} view={view} from={30} sheet={still.front} />
      <Plane t={t} view={view} from={30}>
        <defs><Spot id={`${id}w`} colour="#FFDF94" a={0.55} /><Spot id={`${id}c`} colour="#8C9DC4" a={0.3} /><clipPath id={`${id}k`}><path d={plan.shade} /></clipPath></defs>
        {lit.map(({ x, y, w, h, at, seed }) => {
          const on = soft(t, at, at + 75);
          return on > 0 ? (
            <g key={seed} opacity={(on * (0.93 + 0.07 * Math.sin(t / 45 + at))).toFixed(3)}>
              <circle cx={n1(x + w / 2)} cy={n1(y + h / 2)} r={n1(h * 1.15)} fill={`url(#${id}w)`} /><path d={rect(x, y, w, h)} fill={TONE.warm} /><path d={rect(x, y + h * 0.36, w, h * 0.34)} fill="#FFEFC4" />
              <path d={seg(x + w / 2, y, x + w / 2, y + h) + seg(x, y + h * 0.36, x + w, y + h * 0.36)} stroke="#FFFFFF" strokeWidth="1.700" />
            </g>
          ) : null;
        })}
        <g clipPath={`url(#${id}k)`}><ellipse cx={cloud.toFixed(2)} cy={n1(plan.g - 120)} rx="330" ry="260" fill={`url(#${id}c)`} /></g>
        {lamps.map((lamp) => <g key={lamp.x} opacity={lampOn.toFixed(3)}><circle cx={lamp.x} cy={n1(lamp.y)} r="46" fill={`url(#${id}w)`} /><path d={`M${lamp.x - 5} ${n1(lamp.y + 11)}h10l3.500 -20h-17Z`} fill="#FFE7AE" /></g>)}
        {fountain && <Water {...fountain} t={t} />}
        {tree && <TreeInWind {...tree} high={272} seed="lime" t={t} />}
      </Plane>
    </Scenery>
  );
};
