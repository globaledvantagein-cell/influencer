import { type Box, bulges, type C, line, type P, poly, put, range, rect, rnd } from "./pack34Page";

/**
 * Houses and towers of an old German town, painted once into a still plane. A timber house stands with its gable to the street: sill,
 * posts, rails and braces; a stepped brick gable; a house with its eaves to the street and dormers; a church with a pointed helmet, a
 * gate tower, a castle on its rock. Feet at `y`, sizes in pixels.
 */
export type Tone = { wall: string; shade: string; roof: string; roofDark: string; beam: string; line: string; glass: string; frame: string };
export type Kind = "timber" | "step" | "eaves" | "plain";
export type House = { kind: Kind; x: number; y: number; w: number; h: number; r: number; tone: Tone; pen: number; side?: number; seed: string };
export type Pane = Box & { seed: string };

const addWindow = (c: C, panes: Pane[], { x, y, w, h, seed }: Pane, tone: Tone, pen: number, shutter?: string) => {
  if (shutter) put(c, rect(x - w * 1.02, y, w * 0.46, h) + rect(x + w * 0.56, y, w * 0.46, h), { fill: shutter, line: tone.line, width: pen * 0.5 });
  put(c, rect(x - w / 2, y, w, h), { fill: tone.glass, line: tone.frame, width: pen * 1.5 });
  if (w > 7) put(c, line([x, y], [x, y + h]) + line([x - w / 2, y + h * 0.38], [x + w / 2, y + h * 0.38]), { line: tone.frame, width: pen * 0.8 });
  put(c, line([x - w * 0.62, y + h + pen], [x + w * 0.62, y + h + pen]), { line: tone.line, width: pen * 0.8 });
  panes.push({ x: x - w / 2, y, w, h, seed });
};
const addChimney = (c: C, x: number, y: number, w: number, tone: Tone, pen: number) => {
  const b = w * 0.1;
  put(c, rect(x - b / 2, y - b * 1.9, b, b * 2.6), { fill: tone.roofDark, line: tone.line, width: pen });
  put(c, rect(x - b * 0.68, y - b * 2.2, b * 1.36, b * 0.5), { fill: tone.wall, line: tone.line, width: pen });
};
/** Rows of tiles, dormers, chimneys: the roof looks at us. */
const addEavesHouse = (c: C, { x, y, w, h, r, tone, pen, seed }: House, panes: Pane[]) => {
  const [l, right, eave] = [x - w / 2, x + w / 2, y - h];
  const edge = { line: tone.line, width: pen };
  for (const k of [-0.28, 0.3]) addChimney(c, x + w * k, eave - r * 0.9, w, tone, pen);
  put(c, rect(l, eave, w, h), { fill: tone.wall, ...edge });
  put(c, rect(right - w * 0.12, eave, w * 0.12, h), { fill: tone.shade });
  put(c, poly([l - w * 0.05, eave + pen], [l + w * 0.07, eave - r], [right - w * 0.07, eave - r], [right + w * 0.05, eave + pen]), { fill: tone.roof, ...edge });
  put(c, range(5).map((i) => { const k = (i + 0.8) / 5.4; const out = w * (0.07 - 0.12 * k); return line([l + out + pen, eave - r * (1 - k)], [right - out - pen, eave - r * (1 - k)]); }).join(""), { line: tone.roofDark, width: pen * 0.7 });
  for (const k of [-0.26, 0.26]) {
    const [dx, dw] = [x + k * w, w * 0.17];
    put(c, rect(dx - dw / 2, eave - r * 0.62, dw, r * 0.5), { fill: tone.wall, ...edge });
    addWindow(c, panes, { x: dx, y: eave - r * 0.5, w: dw * 0.5, h: r * 0.3, seed: `${seed}d${k}` }, tone, pen);
    put(c, poly([dx - dw * 0.72, eave - r * 0.56], [dx, eave - r * 0.95], [dx + dw * 0.72, eave - r * 0.56]), { fill: tone.roofDark, ...edge });
  }
};
/** The frame of a timber house: rails and posts of every storey, braces outside, crosses under the windows, king post in the gable. */
const beamsOf = ({ x, y, w, h, r }: House, storeys: number, floor: number) => {
  const [l, right, eave, half] = [x - w / 2, x + w / 2, y - h, w / 2];
  const posts = range(5).map((i) => l + (i * w) / 4);
  const beams: string[] = [];
  for (const i of range(storeys)) {
    const [top, rail, low] = [eave + i * floor, eave + (i + 0.72) * floor, eave + (i + 1) * floor];
    beams.push(line([l, top], [right, top]));
    if (i === storeys - 1 && storeys > 1) break; // the ground floor is stone
    beams.push(line([l, rail], [right, rail]), ...posts.map((px) => line([px, top], [px, low])));
    beams.push(line([posts[1], top + floor * 0.08], [posts[0], low]), line([posts[3], top + floor * 0.08], [posts[4], low]));
    for (const q of [1, 2]) beams.push(line([posts[q], rail], [posts[q + 1], low]), line([posts[q + 1], rail], [posts[q], low]));
  }
  const collar = eave - r * 0.42;
  beams.push(line([x - half * 0.56, collar], [x + half * 0.56, collar]), line([x, collar], [x, eave - r * 0.96]));
  for (const q of [-1, 1]) beams.push(line([x + q * half * 0.5, eave], [x + q * half * 0.24, collar]));
  return beams.join("");
};
/** A house with its gable to us: the slope of the roof on the side that looks at the middle of the picture, then the front. */
const addGableHouse = (c: C, house: House, panes: Pane[], storeys: number, floor: number) => {
  const { kind, x, y, w, h, r, tone, pen, side = 1, seed } = house;
  const [half, eave] = [w / 2, y - h];
  const [l, right, apex] = [x - half, x + half, eave - r];
  const edge = { line: tone.line, width: pen };
  const deep = side * w * 0.34;
  const near = x + Math.sign(side) * half * 1.06;
  put(c, poly([x, apex], [x + deep, apex + r * 0.06], [near + deep, eave], [near, eave + pen]), { fill: tone.roofDark, ...edge });
  put(c, range(4).map((i) => { const k = (i + 1) / 5; const px = x + (near - x) * k; return line([px, apex + r * k], [px + deep, apex + r * (0.06 + k * 0.94)]); }).join(""), { line: tone.line, width: pen * 0.35 });
  put(c, poly([near, eave], [near + deep * 0.9, eave], [near + deep * 0.9, y], [near, y]), { fill: tone.shade, ...edge });
  addChimney(c, x + deep * 0.62, apex + r * 0.24, w, tone, pen);
  if (kind === "step") {
    const steps = 5;
    const stair = range(steps).map((i) => ({ dx: half * (1.04 - i / steps), up: eave - ((i + 0.75) * r) / (steps - 0.2) }));
    const rise = stair.flatMap(({ dx, up }): P[] => [[x + dx, up], [x + dx - half / steps, up]]);
    put(c, poly([right, y], [right, eave], ...rise, ...[...rise].reverse().map(([px, py]): P => [2 * x - px, py]), [l, eave], [l, y]), { fill: tone.wall, ...edge });
    put(c, stair.map(({ dx, up }) => line([x + dx - half / steps, up], [x + dx + pen, up]) + line([x - dx + half / steps, up], [x - dx - pen, up])).join(""), { line: tone.frame, width: pen * 2 });
  } else {
    put(c, poly([l, y], [l, eave], [x, apex], [right, eave], [right, y]), { fill: tone.wall, ...edge });
    if (kind === "timber") put(c, beamsOf(house, storeys, floor), { line: tone.beam, width: pen * 1.7 });
    const verge = line([l - w * 0.05, eave + w * 0.05], [x, apex - pen], [right + w * 0.05, eave + w * 0.05]);
    put(c, verge, { line: tone.line, width: pen * 4 });
    put(c, verge, { line: tone.roof, width: pen * 2.2 });
  }
  addWindow(c, panes, { x, y: eave - r * 0.36, w: w * 0.13, h: r * 0.24, seed: `${seed}g` }, tone, pen);
};
export const paintHouse = (c: C, house: House, panes: Pane[] = []) => {
  const { kind, x, y, w, h, tone, pen, side = 1, seed } = house;
  const storeys = Math.max(1, Math.round(h / (w * 0.42)));
  const floor = h / storeys;
  if (kind === "eaves") addEavesHouse(c, house, panes);
  else addGableHouse(c, house, panes, storeys, floor);
  const cols = kind === "timber" ? 2 : 3;
  for (const i of range(storeys)) {
    const top = y - h + i * floor;
    if (i === storeys - 1) {
      const [door, b, way] = [x - w * 0.24 * Math.sign(side), w * 0.085, Math.sign(side)];
      put(c, `M${door - b} ${y}v${-floor * 0.52}a${b} ${b} 0 0 1 ${2 * b} 0V${y}Z`, { fill: tone.beam, line: tone.line, width: pen });
      addWindow(c, panes, { x: x + w * 0.16 * way, y: y - floor * 0.66, w: w * 0.34, h: floor * 0.42, seed: `${seed}s` }, tone, pen);
      break;
    }
    for (const q of range(cols)) addWindow(c, panes, { x: x + (q - (cols - 1) / 2) * w * (cols === 2 ? 0.26 : 0.29), y: top + floor * 0.16, w: w * 0.125, h: floor * 0.5, seed: `${seed}w${i}${q}` }, tone, pen, kind === "plain" ? tone.beam : undefined);
  }
  return panes;
};

/** Tower with a pointed helmet, sound windows and a clock face (without hands); `nave` = the side the church lies on, 0 = only the tower. */
export const paintChurch = (c: C, x: number, y: number, w: number, h: number, tone: Tone, pen: number, nave = 1) => {
  const [half, top] = [w / 2, y - h];
  const edge = { line: tone.line, width: pen };
  const body = top + h * 0.42;
  if (nave) {
    const [n0, n1] = [x + nave * half * 0.6, x + nave * w * 2.5];
    const b = w * 0.1;
    put(c, rect(Math.min(n0, n1), y - h * 0.24, Math.abs(n1 - n0), h * 0.24), { fill: tone.shade, ...edge });
    put(c, poly([n0, y - h * 0.24], [n0, y - h * 0.42], [n1 - nave * w * 0.24, y - h * 0.42], [n1 + nave * w * 0.08, y - h * 0.24]), { fill: tone.roof, ...edge });
    put(c, range(3).map((i) => { const cx = n0 + (n1 - n0) * (0.28 + i * 0.26); return `M${cx - b} ${y - h * 0.04}V${y - h * 0.15}Q${cx - b} ${y - h * 0.19} ${cx} ${y - h * 0.215}Q${cx + b} ${y - h * 0.19} ${cx + b} ${y - h * 0.15}V${y - h * 0.04}Z`; }).join(""), { fill: tone.glass, line: tone.frame, width: pen });
  }
  put(c, rect(x - half, body, w, y - body), { fill: tone.wall, ...edge });
  put(c, rect(x + half * 0.45, body, half * 0.55, y - body), { fill: tone.shade });
  put(c, poly([x - half * 1.12, body], [x - half * 0.36, body - h * 0.13], [x, top], [x + half * 0.36, body - h * 0.13], [x + half * 1.12, body]), { fill: tone.roof, ...edge });
  put(c, poly([x + half * 0.05, top + h * 0.03], [x + half * 0.36, body - h * 0.13], [x + half * 1.06, body - pen], [x + half * 0.42, body - pen]), { fill: tone.roofDark });
  put(c, line([x, top], [x, top - h * 0.05]), edge);
  put(c, [-0.24, 0.24].map((k) => `M${x + (k - 0.13) * w} ${body + h * 0.3}v${-h * 0.09}q${w * 0.13} ${-h * 0.06} ${w * 0.26} 0v${h * 0.09}Z`).join(""), { fill: tone.glass, line: tone.frame, width: pen });
  const clock = { x, y: body + h * 0.105, r: w * 0.27 };
  put(c, `M${clock.x - clock.r} ${clock.y}a${clock.r} ${clock.r} 0 1 1 ${2 * clock.r} 0a${clock.r} ${clock.r} 0 1 1 ${-2 * clock.r} 0Z`, { fill: "#FFFFFF", line: "#E0A211", width: pen * 1.3 });
  return clock;
};

/** A tower with a cone or battlements. */
export const paintTower = (c: C, x: number, y: number, w: number, h: number, tone: Tone, pen: number, hat: "cone" | "merlon" = "cone") => {
  const edge = { line: tone.line, width: pen };
  put(c, rect(x - w / 2, y - h, w, h), { fill: tone.wall, ...edge });
  put(c, rect(x + w * 0.18, y - h, w * 0.32, h), { fill: tone.shade });
  if (hat === "cone") put(c, poly([x - w * 0.66, y - h], [x, y - h - w * 1.35], [x + w * 0.66, y - h]), { fill: tone.roof, ...edge });
  else put(c, `${range(4).map((i) => rect(x - w * 0.6 + i * w * 0.32, y - h - w * 0.24, w * 0.22, w * 0.26)).join("")}${rect(x - w * 0.6, y - h, w * 1.2, w * 0.18)}`, { fill: tone.wall, ...edge });
  put(c, range(Math.max(1, Math.floor(h / (w * 1.5)))).map((i) => rect(x - w * 0.07, y - h + w * (0.5 + i * 1.3), w * 0.14, w * 0.34)).join(""), { fill: tone.line });
};
/** A castle on a rock: palas with a stepped gable, keep, round towers, wall. About twice as wide as high. */
export const paintCastle = (c: C, x: number, y: number, h: number, tone: Tone, pen: number) => {
  paintTower(c, x - h * 0.95, y, h * 0.2, h * 0.42, tone, pen);
  paintTower(c, x + h * 0.28, y, h * 0.22, h * 0.92, tone, pen, "merlon");
  paintHouse(c, { kind: "step", x: x - h * 0.42, y, w: h * 0.42, h: h * 0.42, r: h * 0.34, tone, pen, side: 1, seed: "palas" });
  paintHouse(c, { kind: "eaves", x: x + h * 0.02, y, w: h * 0.6, h: h * 0.34, r: h * 0.22, tone, pen, seed: "wing" });
  paintTower(c, x + h * 0.6, y, h * 0.17, h * 0.56, tone, pen);
  put(c, `${rect(x - h * 1.12, y - h * 0.16, h * 2.05, h * 0.2)}${range(13).map((i) => rect(x - h * 1.12 + i * h * 0.165, y - h * 0.22, h * 0.09, h * 0.08)).join("")}`, { fill: tone.wall, line: tone.line, width: pen });
  paintTower(c, x + h * 0.96, y, h * 0.18, h * 0.32, tone, pen);
};
export type TreeTone = readonly [base: string, dark: string, light: string, edge: string];
/** A broad tree, light from the upper left. */
export const paintTree = (c: C, x: number, y: number, h: number, seed: string, [base, dark, light, edge]: TreeTone, pen: number) => {
  put(c, line([x, y], [x + rnd(`${seed}t`, -1, 1) * h * 0.03, y - h * 0.5]), { line: edge, width: h * 0.07 });
  put(c, bulges(x, y - h * 0.62, h * 0.34, h * 0.38, 11, seed), { fill: base, line: edge, width: pen });
  put(c, bulges(x + h * 0.08, y - h * 0.5, h * 0.22, h * 0.22, 9, `${seed}d`), { fill: dark });
  put(c, bulges(x - h * 0.09, y - h * 0.76, h * 0.17, h * 0.15, 8, `${seed}l`), { fill: light });
};
