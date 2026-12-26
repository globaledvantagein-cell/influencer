import React, { useId, useMemo } from "react";
import { INK, type SceneFx, useFx } from "../vfxTools";
import { type Kind, paintCastle, paintChurch, paintHouse, paintTree, type Pane, type Tone } from "./pack34Houses";
import { Baked, blend, type Box, boxOf, bulges, type C, cloud, curve, down, freeAt, line, mix, n1, n2, oval, type P, type Page, pageOf, type Paint, Paper, poly, put, range, rect, rgba, rnd, SILENT, soft, TAU, wipe } from "./pack34Page";

/**
 * sunriseTown: dawn over an old German town. The sun comes up behind the hills, the blue of the night goes off the roofs, windows and
 * street lamps go out one after the other; a paper plane draws a long loop, leaves a dotted line and lands on the wall below the button.
 * Clouds and birds go on for ever. Pale throughout: the words always win. On a wide picture the town climbs up beside the words.
 */
type Town = {
  page: Page; box: Box; wall: number; horizon: number; sun: { x: number; low: number; high: number }; k: number;
  ceiling: (x: number) => number; // nothing may stand higher than this
  way: P[];
};
const churchAt = ({ W, right }: Page) => Math.min(W - 120, right + (W - right) * 0.74); // on a wide picture
const townOf = (page: Page): Town => {
  const { W, H, isShort, text, left, right } = page;
  const room = H - text.bottom;
  const k = isShort ? Math.min(1, room / 640) : 0.8;
  const wall = H - (isShort ? 190 * k : Math.min(110, room * 0.42));
  const horizon = isShort ? text.bottom + room * 0.43 : H - Math.min(330, H * 0.3);
  const edge = isShort ? text.bottom + 24 : H * 0.36;
  const ceiling = (x: number) => mix(edge, text.bottom + 24, soft(text.half + 170 - Math.abs(x - W / 2), 0, 130));
  const [x0, y0, x1, y1] = isShort ? [90, text.bottom + 90, W - 90, wall - 60 * k] : [70, H * 0.3, Math.max(200, left - 70), H * 0.74];
  const [mx, my] = [mix(x0, x1, isShort ? 0.56 : 0.5), (y0 + y1) / 2];
  const [rx, ry] = [Math.min(isShort ? 190 : 130, (x1 - x0) * 0.4), (y1 - y0) * 0.42];
  // in from the left, a round loop, then a long flat glide on to the wall in the middle
  const loop = range(9).map((i): P => { const a = Math.PI * 0.5 - (i / 8) * TAU * 0.94; return [mx + Math.cos(a) * rx * (1 + i * 0.02), my + Math.sin(a) * ry]; });
  const way: P[] = isShort
    ? [[-140, my - ry * 0.3], [mix(-140, mx, 0.4), my + ry * 0.55], ...loop, [mx + rx * 0.2, my + ry * 1.02], [W * 0.84, my + ry * 0.62], [W * 0.93, mix(my, wall, 0.72)], [W * 0.8, wall - 52 * k], [W * 0.62, wall - 22 * k], [W / 2 + 6, wall - 13 * k]]
    : [[-140, my - ry * 0.2], [mix(-140, mx, 0.5), my + ry * 0.6], ...loop, [mx + rx * 0.9, my + ry * 1.1], [left + 20, Math.max(H * 0.82, text.bottom + 26)], [mix(left, W / 2, 0.45), Math.max(wall - 40, text.bottom + 30)], [W / 2 - 90, wall - 20 * k], [W / 2 - 6, wall - 13 * k]];
  return { page, box: boxOf(-90, isShort ? Math.max(0, text.bottom - 330) : H * 0.2, W + 90, H + 90), wall, horizon, sun: { x: isShort ? W * 0.75 : Math.max(right + 56, churchAt(page) - 135), // beside the spire, never behind it
    low: horizon + 70, high: isShort ? Math.max(text.bottom + 92 * k, horizon - 110 * k) : H * 0.4 }, k, ceiling, way };
};

/* ------------------------------------------------------------------ the town by day */
const LINE = "#8D7F92";
const soften = (tone: Tone): Tone => Object.fromEntries(Object.entries(tone).map(([key, color]) => [key, key === "line" ? LINE : blend(color, "#FFFFFF", 0.3)])) as Tone;
const WOOD = { beam: "#8A5236", line: LINE, glass: "#8FB1E0", frame: "#FFFFFF" };
const TONES: Tone[] = [
  { wall: "#FFF3DC", shade: "#EBD3AE", roof: "#EE7F4F", roofDark: "#D4603A", ...WOOD }, { wall: "#FFFFFF", shade: "#D9DEEA", roof: "#E56B45", roofDark: "#C24E32", ...WOOD }, { wall: "#FBD9C6", shade: "#E3B49C", roof: "#D9593B", roofDark: "#B5432C", ...WOOD },
  { wall: "#FFE3A0", shade: "#EBC26C", roof: "#E9764A", roofDark: "#C95A38", ...WOOD }, { wall: "#E3EEDC", shade: "#C3D3BA", roof: "#E56B45", roofDark: "#C24E32", ...WOOD }, { wall: "#FFF8EA", shade: "#DDD6CC", roof: "#6C86B4", roofDark: "#4F6A99", ...WOOD },
].map(soften);
const FAR_TONE: Tone = { wall: "#FBF3EA", shade: "#E9DDD6", roof: "#B7C6E2", roofDark: "#A2B4D6", beam: "#C9B7AE", line: "#AEB2C9", glass: "#BFD0EA", frame: "#FFFFFF" };
const TREES = ["#A3D3AC", "#86BF95", "#C3E5C4", "#7FA98C"] as const;
const KINDS: Kind[] = ["timber", "eaves", "step", "timber", "plain", "eaves"];

const paintHills = (c: C, { page: { W, H, isShort, left, text }, horizon, k, ceiling }: Town) => {
  const foot = `V${H + 100}H-100Z`;
  const ridge = (lift: number, seed: number) => curve(range(17).map((i): P => { const x = -110 + (i * (W + 220)) / 16; return [x, Math.max(ceiling(x) + 20, horizon - lift - 34 * k * Math.sin(i * 0.9 + seed) - 16 * k * Math.sin(i * 2.1 + seed * 2))]; }));
  put(c, ridge(66 * k, 0.6) + foot, { fill: down(c, horizon - 120 * k, horizon + 90 * k, [0, "#C9D9F2"], [1, "#E6EEFA"]), line: "#B2C3E2", width: 2 });
  put(c, ridge(14 * k, 2.4) + foot, { fill: down(c, horizon - 60 * k, horizon + 130 * k, [0, "#BFDCC6"], [1, "#DDEDD6"]), line: "#95BCA3", width: 2 });
  const [cx, high] = isShort ? [W * 0.2, 96 * k] : [Math.max(140, left * 0.5), 150 * k];
  const hill = isShort ? horizon + 4 : H * 0.62;
  if (hill - high * 1.25 > ceiling(cx)) {
    put(c, `${curve([[cx - 260 * k, hill + 130 * k], [cx - 150 * k, hill + 26 * k], [cx - 60 * k, hill - 2], [cx + 80 * k, hill], [cx + 170 * k, hill + 40 * k], [cx + 290 * k, hill + 130 * k]])}Z`, { fill: "#B4D8BD", line: "#8DB59B", width: 2 });
    paintCastle(c, cx, hill + 6, high, FAR_TONE, 1.6);
  }
  for (const i of range(isShort ? 22 : 40)) { const x = rnd(`hx${i}`) * W; const y = horizon + rnd(`hy${i}`, 10, 50) * k; const h = rnd(`hh${i}`, 34, 58) * k; if (y - h > ceiling(x) && (isShort || Math.abs(x - W / 2) > text.half + 40)) paintTree(c, x, y, h, `h${i}`, ["#BBDDC2", "#A3CBAF", "#D3EBD2", "#95BCA3"], 1.4); }
};
type Clock = { x: number; y: number; r: number };
/** Rows of houses, each nearer and larger; where the ceiling is low they stand deeper or are left out. Returns the windows and the church clock. */
const paintTown = (c: C, { page, wall, horizon, k, ceiling }: Town) => {
  const { W, H, isShort } = page;
  const panes: Pane[] = [];
  let clock: Clock | undefined;
  const rows = isShort ? 3 : 4;
  const tower = W * 0.6; // the street in front of the church stays free, so that its clock is seen
  for (const row of range(rows)) {
    const size = (isShort ? 98 + row * 34 : 96 + row * 20) * k;
    const n = Math.ceil((W + 160) / (size * 1.14));
    if (row === 1 && !isShort) clock = paintChurch(c, churchAt(page), H * 0.9, 74 * k, H * 0.48, TONES[5], 2, 1);
    if (row === 2 && isShort) { const y = wall - 34 * k; clock = paintChurch(c, tower, y, 78 * k, Math.min(y - ceiling(tower) - 14, 330 * k), TONES[5], 2.2 * k, 0); }
    for (const i of range(n)) {
      const some = (what: string, a = 0, b = 1) => rnd(`s${what}${row}-${i}`, a, b);
      const x = -60 + (i + 0.5 + some("x", -0.06, 0.06)) * size * 1.14;
      if (isShort && row === 2 && Math.abs(x - tower) < size * 0.86) continue;
      const side = isShort ? 0 : soft(Math.abs(x - W / 2), page.text.half - 30, page.text.half + 260);
      const base = isShort ? mix(horizon + 62 * k, wall + 34 * k, row / (rows - 1)) : mix(H - 22, mix(H * 0.68, H + 10, row / (rows - 1)), side);
      const [w, h, r] = [size * some("w", 0.84, 1), size * some("h", 0.72, 1.08), size * some("r", 0.58, 0.78)];
      const y = base + some("y", -0.09, 0.09) * size;
      const over = ceiling(x) + 14 * k - (y - h - r - size * 0.14);
      if (over > size * 0.9 || y - over < 0) continue;
      if (some("t") < 0.17) { paintTree(c, x, y + Math.max(0, over), size * 0.95, `st${row}${i}`, TREES, 1.8); continue; }
      const found = paintHouse(c, { kind: KINDS[Math.floor(some("k") * KINDS.length)], x, y: y + Math.max(0, over), w, h, r, tone: TONES[Math.floor(some("c") * TONES.length)], pen: 1.9 * k, side: x > W / 2 ? -1 : 1, seed: `s${row}${i}` });
      panes.push(...found.map((pane) => ({ ...pane, seed: `${row}|${pane.seed}` })));
    }
    // later rows hide the windows of the rows behind them, so only the last row and high windows count
    if (row < rows - 1) { const limit = isShort ? mix(horizon + 62 * k, wall + 34 * k, (row + 1) / (rows - 1)) - (98 + (row + 1) * 34) * k * 1.7 : 0; for (let q = panes.length - 1; q >= 0; q--) if (panes[q].seed.startsWith(`${row}|`) && (isShort ? panes[q].y + panes[q].h > limit : true)) panes.splice(q, 1); }
  }
  return { panes, clock };
};

/* ------------------------------------------------------------------ the wall in front: here the plane lands */
const geraniums = (c: C, x: number, y: number, w: number, s: number, seed: string) => {
  put(c, range(w / (15 * s)).map((i) => bulges(x - w / 2 + (i + 0.5) * 15 * s, y - (13 + rnd(`${seed}l${i}`) * 9) * s, 13 * s, 10 * s, 7, `${seed}${i}`)).join(""), { fill: "#86BF95", line: "#5F9673", width: 1.8 * s });
  for (const i of range(w / (13 * s))) { const [fx, fy] = [x - w / 2 + (i + 0.5) * 13 * s, y - (22 + rnd(`${seed}f${i}`) * 20) * s]; put(c, range(5).map((q) => oval(fx + Math.cos(q * 1.257) * 4.4 * s, fy + Math.sin(q * 1.257) * 4 * s, 3.6 * s)).join(""), { fill: i % 3 === 2 ? "#FFFFFF" : i % 3 ? "#F0757A" : "#E8525C", line: "#B8505E", width: 1.1 * s }); put(c, oval(fx, fy, 1.9 * s), { fill: "#FFD35C" }); }
  put(c, poly([x - w / 2 - 4 * s, y - 14 * s], [x + w / 2 + 4 * s, y - 14 * s], [x + w / 2 - 4 * s, y + 15 * s], [x - w / 2 + 4 * s, y + 15 * s]), { fill: "#D59A6B", line: "#6E5B66", width: 3 * s });
  put(c, line([x - w / 2, y - 7 * s], [x + w / 2, y - 7 * s]), { line: "#EBBE96", width: 3 * s });
};
const lampPost = (c: C, x: number, y: number, h: number, s: number): Clock => {
  put(c, line([x, y], [x, y - h]), { line: "#5A6484", width: 8 * s });
  put(c, rect(x - 9 * s, y - 34 * s, 18 * s, 34 * s) + rect(x - 7 * s, y - h * 0.62, 14 * s, 7 * s), { fill: "#6F7A9C", line: "#4A5372", width: 2.4 * s });
  const top = y - h;
  put(c, poly([x - 9 * s, top], [x + 9 * s, top], [x + 17 * s, top - 36 * s], [x - 17 * s, top - 36 * s]), { fill: "#F4F8FF", line: "#4A5372", width: 3 * s });
  put(c, `M${x - 21 * s} ${top - 36 * s}Q${x} ${top - 62 * s} ${x + 21 * s} ${top - 36 * s}Z${oval(x, top - 56 * s, 4 * s)}`, { fill: "#6F7A9C", line: "#4A5372", width: 2.8 * s });
  put(c, line([x, top], [x, top - 36 * s]), { line: "#4A5372", width: 1.6 * s });
  return { x, y: top - 17 * s, r: 14 * s };
};
const paintWall = (c: C, { page: { W, H, isShort }, wall, k }: Town) => {
  const s = isShort ? k : 0.72;
  put(c, rect(-100, wall + 20 * s, W + 200, H - wall + 100), { fill: down(c, wall, H, [0, "#F0DFC4"], [1, "#DDC4A2"]), line: "#8D7560", width: 3 });
  const rows = Math.ceil((H - wall) / (40 * s)) + 1;
  for (const row of range(rows)) for (const i of range((W + 200) / (96 * s) + 1)) {
    const [x, y] = [-100 + (i + (row % 2) / 2) * 96 * s, wall + (26 + row * 40) * s];
    const tint = rnd(`stone${row}${i}`);
    put(c, `M${x + 6 * s} ${y + 3 * s}h${84 * s}q${5 * s} 0 ${5 * s} ${5 * s}v${25 * s}q0 ${5 * s} ${-5 * s} ${5 * s}h${-84 * s}q${-5 * s} 0 ${-5 * s} ${-5 * s}v${-25 * s}q0 ${-5 * s} ${5 * s} ${-5 * s}Z`, { fill: tint > 0.7 ? "#F7E9D3" : tint < 0.25 ? "#E3CCAC" : "#EDDABD", line: rgba("#A98C6F", 0.6), width: 1.8 * s });
  }
  put(c, rect(-100, wall, W + 200, 24 * s), { fill: "#FAF1E1", line: "#8D7560", width: 3 * s });
  put(c, range((W + 200) / (150 * s) + 1).map((i) => line([-60 + i * 150 * s, wall + 2], [-60 + i * 150 * s, wall + 22 * s])).join(""), { line: "#B39A80", width: 2 * s });
  // ivy over the cap, flowers left and right; the middle stays free for the plane
  for (const [x, long] of isShort ? [[W * 0.04, 5], [W * 0.955, 7]] : [[W * 0.03, 3], [W * 0.97, 3], [W * 0.31, 2], [W * 0.71, 2]]) for (const i of range(long * 4)) { const [ix, iy] = [x + rnd(`iv${x}${i}`, -36, 36) * s, wall + (4 + i * 6.2) * s]; put(c, `M${ix} ${iy + 11 * s}Q${ix - 13 * s} ${iy + 2 * s} ${ix - 7 * s} ${iy - 6 * s}L${ix} ${iy - 3 * s}L${ix + 7 * s} ${iy - 6 * s}Q${ix + 13 * s} ${iy + 2 * s} ${ix} ${iy + 11 * s}Z`, { fill: i % 3 ? "#8FC79C" : "#74B086", line: "#5F9673", width: 1.6 * s }); }
  geraniums(c, W * (isShort ? 0.2 : 0.14), wall - 4 * s, (isShort ? 210 : 240) * s, s, "ga");
  geraniums(c, W * (isShort ? 0.81 : 0.86), wall - 4 * s, (isShort ? 190 : 240) * s, s, "gb");
  if (!isShort && H - wall < 60) return;
  const y = wall + (isShort ? 84 : 47) * s;
  put(c, rect(W / 2 - 122 * s, y - 25 * s, 244 * s, 50 * s), { fill: "#FFFFFF", line: "#4A5372", width: 4 * s });
  put(c, rect(W / 2 - 114 * s, y - 17 * s, 228 * s, 34 * s), { line: "#1F6FEB", width: 2.4 * s });
  c.fillStyle = "#1F4FA8";
  c.font = `700 ${31 * s}px "Barlow Condensed"`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("VIEL GLÜCK", W / 2, y + 1.5 * s);
};

/** The blue of the hour before the sun lies over everything that is painted. */
const byNight = (paint: Paint, box: Box, y0: number, y1: number): Paint => (c) => {
  paint(c);
  c.save();
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = down(c, y0, y1, [0, "rgba(122,128,214,.42)"], [0.5, "rgba(88,96,186,.46)"], [1, "rgba(70,78,160,.42)"]);
  c.fillRect(box.x, box.y, box.w, box.h);
  c.restore();
};
/** The sky starts from nothing above, so that it has no edge anywhere and stays pale behind the words. */
const paintSky = (c: C, { page: { H, isShort }, box, horizon }: Town, stops: readonly (readonly [number, string])[]) => {
  const top = box.y;
  c.fillStyle = down(c, top, isShort ? horizon + 90 : H, ...stops);
  c.fillRect(box.x, box.y, box.w, box.h);
};

/* ------------------------------------------------------------------ the plane */
const FLY = [8, 142] as const;
/** The way of the plane as evenly spaced points, so that its speed is what we say and not what the curve does. */
const evenWay = (way: P[]) => {
  const at = (i: number) => way[Math.min(way.length - 1, Math.max(0, i))];
  const fine = way.slice(1).flatMap((end, i) => range(40).map((q): P => { const u = q / 40; const [a, b, d] = [at(i - 1), at(i), at(i + 2)]; const f = (n: 0 | 1) => 0.5 * (2 * b[n] + (end[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * end[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * end[n] + d[n]) * u * u * u); return [f(0), f(1)]; }));
  fine.push(way[way.length - 1]);
  const far = [0];
  fine.slice(1).forEach(([x, y], i) => far.push(far[i] + Math.hypot(x - fine[i][0], y - fine[i][1])));
  const whole = far[far.length - 1];
  let k = 0;
  const points = range(301).map((i): P => { const want = (whole * i) / 300; while (k < far.length - 2 && far[k + 1] < want) k++; const u = Math.min(1, (want - far[k]) / (far[k + 1] - far[k] || 1)); return [mix(fine[k][0], fine[k + 1][0], u), mix(fine[k][1], fine[k + 1][1], u)]; });
  return (p: number): P => { const x = Math.min(1, Math.max(0, p)) * 300; const i = Math.min(299, Math.floor(x)); return [mix(points[i][0], points[i + 1][0], x - i), mix(points[i][1], points[i + 1][1], x - i)]; };
};
const PLANE = { kind: "plane", color: "#FFFFFF", dark: "#A9C4F5" } as const;
const Plane: React.FC<{ town: Town; at: (p: number) => P; t: number }> = ({ town: { page, wall, k }, at, t }) => {
  // it glides at an even speed and lets the air carry it to a stop
  const u = Math.min(1, Math.max(0, (t - FLY[0]) / (FLY[1] - FLY[0])));
  const p = u < 0.6 ? u * 1.25 : 1 - 0.25 * ((1 - u) / 0.4) ** 1.25;
  const [x, y] = at(p);
  const [[ax, ay], [bx, by]] = [at(p - 0.012), at(p + 0.012)];
  const landed = soft(p, 0.93, 1);
  const heading = Math.atan2(by - ay, bx - ax);
  const ends = page.isShort ? Math.PI + 0.02 : -0.02;
  const turn = mix(ends + Math.atan2(Math.sin(heading - ends), Math.cos(heading - ends)), ends, landed);
  const [[cx, cy], [dx, dy]] = [at(p - 0.05), at(p + 0.05)];
  const bend = Math.atan2(Math.sin(Math.atan2(dy - y, dx - x) - Math.atan2(y - cy, x - cx)), Math.cos(Math.atan2(dy - y, dx - x) - Math.atan2(y - cy, x - cx)));
  const bank = 0.95 + 0.55 * Math.max(-1, Math.min(1, bend)) * (1 - landed) + 0.09 * Math.sin(t * 0.05) * (1 - 0.6 * landed);
  const size = (page.isShort ? 92 : 74) * k * mix(0.62, 1, soft(p, 0, 1));
  const dots = range(56).map((i) => { const q = p - 0.035 - i * 0.0135; if (q < 0.005) return ""; const [qx, qy] = at(q); const r = 5.2 * k * (1 - i / 56) ** 0.5 * freeAt(page, qx, qy, 24, 4) * (1 - 0.65 * soft(t, FLY[1], FLY[1] + 120)); return r < 1 ? "" : `M${n2(qx - r)} ${n2(qy)}a${n2(r)} ${n2(r)} 0 1 1 ${n2(2 * r)} 0a${n2(r)} ${n2(r)} 0 1 1 ${n2(-2 * r)} 0Z`; }).join("");
  const near = Math.min(1, Math.max(0, 1 - (wall - y) / 150));
  return (
    <>
      <path d={dots} fill="#1F6FEB" stroke="#FFFFFF" strokeWidth="1.200" />
      {near > 0 && <ellipse cx={n1(x)} cy={n1(wall + 4)} rx={n1(size * 0.62)} ry={n1(6 * k)} fill={INK} fillOpacity={n2(0.26 * near * near)} />}
      {t > FLY[0] && <Paper leaf={PLANE} x={x} y={y} k={size} turn={[page.isShort ? -bank : bank, 0, turn]} seen={1} ink="#1B2A4A" />}
    </>
  );
};

/* ------------------------------------------------------------------ sky life */
const Birds: React.FC<{ page: Page; t: number }> = ({ page, t }) => {
  const { W, isShort, top, H, object, hasObject } = page;
  const y0 = isShort ? Math.max(292, Math.min(top - 120, 400)) : H * 0.2;
  const across = W + 500;
  const d = range(9).map((i) => {
    const head = ((t * 1.5 + 260 + across * 0.32) % across) - 250;
    const row = Math.ceil(i / 2);
    const [x, y] = [head - row * 40 - rnd(`bd${i}`) * 9, y0 + (i % 2 ? 1 : -1) * row * 15 + 9 * Math.sin(t * 0.02 + i * 0.4) + (isShort ? 0 : 40 * Math.sin(head / 300))];
    const s = (isShort ? 13 : 12) * freeAt(page, x, y, 50, 20) * (hasObject ? soft(Math.hypot(x - object.x - object.size / 2, y - object.y - object.size / 2), object.size * 0.55, object.size * 0.75) : 1) * (0.85 + 0.3 * rnd(`bs${i}`));
    if (s < 1) return "";
    const flap = Math.sin(t * 0.24 + i * 1.1) * 0.62 + 0.12;
    return `M${n2(x - s)} ${n2(y - s * flap)}Q${n2(x - s * 0.42)} ${n2(y - s * (0.35 + flap * 0.3))} ${n2(x)} ${n2(y)}Q${n2(x + s * 0.42)} ${n2(y - s * (0.35 + flap * 0.3))} ${n2(x + s)} ${n2(y - s * flap)}`;
  }).join("");
  return <path d={d} fill="none" stroke="#5A6484" strokeWidth="3.200" strokeLinecap="round" />;
};
const Clouds: React.FC<{ town: Town; t: number; day: number }> = ({ town: { page, horizon, k }, t, day }) => {
  const { W, H, isShort } = page;
  const list = isShort ? [[0.1, 330, 170], [0.72, 390, 150], [0.38, horizon - 96 * k, 200], [0.92, horizon - 40 * k, 230]] : [[0.05, H * 0.3, 220], [0.32, 70, 210], [0.6, 40, 170], [0.84, H * 0.34, 240]];
  return <>{list.map(([u, y, w], i) => {
    const around = W + 2 * w + 200;
    const x = ((u * around + t * (0.24 + 0.1 * (i % 3))) % around) - w - 100;
    // a cloud that would come near the words or the site name dissolves softly before it
    const seen = 0.9 * Math.min(freeAt(page, x - w * 0.5, y, 90, 0), freeAt(page, x, y, 90, w * 0.1), freeAt(page, x + w * 0.5, y, 90, 0));
    return seen < 0.02 ? null : <g key={i} fillOpacity={n2(seen)}><path d={cloud(x + 4, y + 7, w, `sc${i}`)} fill={blend("#D9A9C4", "#BFD3F2", day)} /><path d={cloud(x, y, w, `sc${i}`)} fill={blend("#FFE3D3", "#FFFFFF", day)} /></g>;
  })}</>;
};

type Plan = { town: Town; at: (p: number) => P; dawn: Paint; noon: Paint; hills: Paint; hillsBlue: Paint; roofs: Paint; roofsBlue: Paint; wall: Paint; wallBlue: Paint; panes: (Pane & { off: number })[]; clock?: Clock; lamps: Clock[] };
const planOf = (page: Page): Plan => {
  const town = townOf(page);
  const { box, wall, horizon, k } = town;
  const { W, H, isShort } = page;
  const s = isShort ? k : 0.72;
  const posts = isShort ? [[W * 0.37, 176 * k], [W * 0.945, 200 * k]] : [[W * 0.05, 230], [W * 0.945, 230]];
  const sky = (...stops: (readonly [number, string])[]): Paint => (c) => { paintSky(c, town, stops); if (!isShort) wipe(c, box, H * 0.62, box.y); };
  const hills: Paint = (c) => paintHills(c, town);
  const known = paintTown(SILENT, town);
  const lamps = posts.map(([x, h]) => lampPost(SILENT, x, wall + 4, h, s));
  const roofs: Paint = (c) => { paintTown(c, town); for (const [x, h] of posts) lampPost(c, x, wall + 4, h, s); };
  const front: Paint = (c) => paintWall(c, town);
  return {
    town, at: evenWay(town.way), hills, roofs, wall: front, clock: known.clock, lamps,
    dawn: sky([0, "rgba(214,206,255,0)"], [0.35, "rgba(206,200,250,.4)"], [0.62, "rgba(242,196,220,.78)"], [0.84, "rgba(255,206,160,.95)"], [1, "rgba(255,226,170,1)"]),
    noon: sky([0, "rgba(196,222,255,0)"], [0.35, "rgba(190,219,255,.4)"], [0.7, "rgba(212,232,255,.85)"], [1, "rgba(255,246,222,1)"]),
    hillsBlue: byNight(hills, box, horizon - 100, wall), roofsBlue: byNight(roofs, box, horizon - 60, H), wallBlue: byNight(front, box, wall - 200, H),
    panes: known.panes.filter(({ seed, x, y }) => x > -20 && x < W && y < wall - 6 && rnd(`lit${seed}`) < 0.62).map((pane) => ({ ...pane, off: 44 + rnd(`off${pane.seed}`) * 86 + (1 - pane.x / W) * 24 })),
  };
};

export const SunriseTown: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 22);
  const id = useId().replace(/\W/g, "");
  const { zone } = props;
  const { town, at, panes, clock, lamps, ...paint } = useMemo(() => planOf(pageOf(zone, W, H)), [zone, W, H]);
  if (!isOn) return null;
  const { page, box, sun, k } = town;
  const come = soft(t, 4, 34);
  const day = soft(t, 26, 158);
  const night = 1 - day;
  const y = mix(sun.low, sun.high, soft(t, -20, 190));
  const layer = { width: W, height: H, style: { position: "absolute", overflow: "visible" } as const, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  /** A plane by day with its blue version over it, which melts away. */
  const both = (dayPaint: Paint, bluePaint: Paint, from: number) => { const up = (1 - soft(t, 4, 50)) * from; const style = up > 0 ? { transform: `translateY(${n2(up)}px)` } : undefined; return <>{day > 0 && <Baked box={box} paint={dayPaint} style={style} />}{night > 0 && <Baked box={box} paint={bluePaint} style={{ ...style, opacity: night < 1 ? night : undefined }} />}</>; };
  const hand = ({ x, y: cy, r }: Clock, turn: number, long: number) => line([x, cy], [x + Math.sin(turn) * long * r, cy - Math.cos(turn) * long * r]);
  const up = (1 - soft(t, 4, 50)) * 40;
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: seen * come < 1 ? seen * come : undefined }}>
      {day > 0 && <Baked box={box} paint={paint.noon} />}
      {night > 0 && <Baked box={box} paint={paint.dawn} style={{ opacity: night < 1 ? night : undefined }} />}
      <svg {...layer}>
        <defs>
          <radialGradient id={`${id}s`}><stop offset="0" stopColor="#FFF6D2" stopOpacity="0.950" /><stop offset="0.220" stopColor="#FFDD8C" stopOpacity="0.600" /><stop offset="0.600" stopColor="#FFD08A" stopOpacity="0.180" /><stop offset="1" stopColor="#FFD08A" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}l`}><stop offset="0" stopColor="#FFDF8A" stopOpacity="0.950" /><stop offset="0.400" stopColor="#FFCB5C" stopOpacity="0.420" /><stop offset="1" stopColor="#FFC24A" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}r`} gradientUnits="userSpaceOnUse" cx={n1(sun.x)} cy={n1(y)} r={n1(300 * k)}><stop offset="0.150" stopColor="#FFF3C8" stopOpacity="0.700" /><stop offset="1" stopColor="#FFF3C8" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx={n1(sun.x)} cy={n1(y)} r={n1(300 * k)} fill={`url(#${id}s)`} />
        <path d={range(12).map((i) => { const a = (i / 12) * TAU + t * 0.0028; const b = i % 2 ? 0.05 : 0.09; const r = (i % 2 ? 230 : 300) * k; return poly([sun.x, y], [sun.x + Math.cos(a - b) * r, y + Math.sin(a - b) * r], [sun.x + Math.cos(a + b) * r, y + Math.sin(a + b) * r]); }).join("")} fill={`url(#${id}r)`} opacity={n2(0.35 + 0.45 * day)} />
        <circle cx={n1(sun.x)} cy={n1(y)} r={n1(46 * k)} fill={blend("#FF9A5C", "#FFD35C", day)} stroke={blend("#E9743C", "#E9A93A", day)} strokeWidth="3" />
        <Clouds town={town} t={t} day={day} /><Birds page={page} t={t} />
      </svg>
      {both(paint.hills, paint.hillsBlue, 14)}
      {both(paint.roofs, paint.roofsBlue, 40)}
      <svg {...layer}>
        <g transform={up > 0 ? `translate(0 ${n2(up)})` : undefined}>
          {panes.map(({ x, y: py, w, h, off, seed }) => { const on = 1 - soft(t, off, off + 34); return on < 0.01 ? null : <path key={seed} d={rect(x, py, w, h)} fill="#FFD766" fillOpacity={n2(on)} stroke="#FFF1C4" strokeWidth="1.500" strokeOpacity={n2(on)} />; })}
          {lamps.map(({ x, y: ly, r }, i) => { const on = 1 - soft(t, 70 + i * 26, 116 + i * 26); return on < 0.01 ? null : <React.Fragment key={x}><circle cx={n1(x)} cy={n1(ly)} r={n1(r * 5.4)} fill={`url(#${id}l)`} fillOpacity={n2(on)} /><circle cx={n1(x)} cy={n1(ly)} r={n1(r * 0.62)} fill="#FFF3C4" fillOpacity={n2(on)} /></React.Fragment>; })}
          {clock && <path d={hand(clock, 3.75 + t / 4600, 0.5) + hand(clock, 0.1 + t / 380, 0.8)} stroke="#4A5372" strokeWidth={n1(2.6 * k)} fill="none" />}
        </g>
      </svg>
      {both(paint.wall, paint.wallBlue, 70)}
      <svg {...layer}><Plane town={town} at={at} t={t} /></svg>
    </div>
  );
};
