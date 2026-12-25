import React, { useMemo } from "react";
import { Full, INK, mix, type ObjectFx, OnObject, pick, range, type SceneFx, useFx } from "../vfxTools";
import { hump, slide, soft, softStart } from "./packTiming";
import { circle, clamp01, drawnTo, ellipse, n1, open, type P, type Page, pageOf, poly, sample, turn, type V, wayOf } from "./pack27Tools";
import { blend } from "./softMotion";

/**
 * chalkAlive: chalk draws a formula, a gear, a bridge and a molecule on a school board. Each drawing is the flat view of a model
 * made of lines in space: it comes off the board, gets its depth, passes beside the words and circles round the object.
 * Both parts share `ringAt`, so a model passes from one to the other without a step.
 */
const SIDE = 50; // a model lies within -50 to 50
type Ball = { at: V; r: number; tone: string };
type Model = { chalk: P[][]; lines: V[][]; back?: V[][]; balls: Ball[]; tone: string; soft: string; pose: (age: number) => V };

const flat = (lines: readonly (readonly P[])[], z: number): V[][] => lines.map((l) => l.map(([x, y]) => [x, y, z] as const));
const shift = (lines: P[][], dx: number, dy: number, k = 1): P[][] => lines.map((l) => l.map(([x, y]) => [dx + x * k, dy + y * k] as const));

/** E = mc²: a front and a back of every letter, joined at the ends. */
const buildFormula = (): Model => {
  const letters = [
    ...sample("M-26 -19L-46 -19L-46 19L-26 19M-46 0L-30 0"),
    ...sample("M-18 -6L-4 -6M-18 6L-4 6"),
    ...sample("M4 -5L4 19M4 3C6 -7 15 -7 15 2L15 19M15 3C17 -7 26 -7 26 2L26 19"),
    ...sample("M44 0C40 -8 31 -7 30 6C30 20 40 21 44 14"),
    ...sample("M41 -22C42 -30 52 -29 50 -21C49 -17 44 -13 41 -10L51 -10"),
  ];
  const joints = letters.flatMap((l) => (l.length < 6 ? l : [l[0], l[l.length - 1]])).map(([x, y]): V[] => [[x, y, -5], [x, y, 5]]);
  return { chalk: letters, lines: flat(letters, 5), back: [...flat(letters, -5), ...flat(letters, -1.6), ...flat(letters, 1.8), ...joints], balls: [], tone: "#FFC53D", soft: "#FFE9A8", pose: (age) => [0.16 * Math.sin(age * 0.021), 0.75 * Math.sin(age * 0.032), 0] };
};
/** A gear with nine teeth, a hub with its key way and three holes. */
const buildGear = (): Model => {
  const TEETH = 9;
  const rim: P[] = range(TEETH * 4 + 1).map((i) => { const a = ((Math.floor(i / 4) + [0.06, 0.2, 0.42, 0.56][i % 4]) / TEETH) * Math.PI * 2; const r = i % 4 === 1 || i % 4 === 2 ? 47 : 34; return [Math.cos(a) * r, Math.sin(a) * r] as const; });
  const hub: P[] = [...circle(0, 0, 9, 9, 24, -Math.PI / 2 + 0.36).slice(0, 23), [-3.2, -13], [3.2, -13], [3.2, -8.4]];
  const holes = range(3).map((i) => { const a = (i / 3) * Math.PI * 2 + Math.PI / 2; return circle(Math.cos(a) * 22, Math.sin(a) * 22, 6.8, 6.8, 16); });
  const joints = rim.slice(0, -1).filter((_, i) => i % 4 === 1 || i % 4 === 2).map(([x, y]): V[] => [[x, y, -8], [x, y, 8]]);
  return { chalk: [rim, hub, ...holes], lines: [...flat([rim, hub, ...holes], 8), ...flat([rim], -8), ...joints], balls: [], tone: "#3F8CFF", soft: "#BBD6FF", pose: (age) => [0.5 * soft(age, 0, 60), 0.7 * Math.sin(age * 0.024), age * 0.03] };
};
/** A tied arch bridge like the one over the Fehmarnsund: two arches lean against each other, the hangers cross like a net. */
const buildBridge = (): Model => {
  const high = (u: number) => 36 * (1 - (2 * u - 1) ** 2);
  const at = (u: number, side: number, h = high(u)): V => [mix(-50, 50, u), 12 - h, side * mix(13, 3, h / 36)];
  const arch = (side: number) => range(21).map((i) => at(i / 20, side));
  const deck = (side: number): V[][] => [[[-50, 12, side * 13], [50, 12, side * 13]], [[-50, 17, side * 13], [50, 17, side * 13]]];
  const nets = (side: number): V[][] => range(9).flatMap((i) => { const foot = 0.1 + i * 0.1; return [-1, 1].map((s) => { const u = foot + s * 0.09; return u > 0.04 && u < 0.96 ? [at(foot, side, 0), at(u, side)] : []; }); }).filter((l) => l.length);
  const piers: V[][] = [-46, 46].flatMap((x) => [-1, 1].map((s): V[] => [[x, 17, 9 * s], [x, 30, 9 * s]]));
  const cross: V[][] = [...range(11).map((i): V[] => [[-50 + i * 10, 12, -13], [-50 + i * 10, 12, 13]]), ...[0.25, 0.4, 0.6, 0.75].map((u) => [at(u, -1), at(u, 1)])];
  const front = (l: V[][]): P[][] => l.map((q) => q.map(([x, y]) => [x, y] as const));
  const water = sample("M-56 33C-50 29 -44 29 -38 33C-32 37 -26 37 -20 33C-14 29 -8 29 -2 33C4 37 10 37 16 33C22 29 28 29 34 33C40 37 46 37 54 32");
  return { chalk: [...front([arch(1)]), ...front(deck(1)), ...front(nets(1)), ...front([piers[0], piers[2]]), ...water], lines: [arch(1), arch(-1), ...deck(1), ...deck(-1), ...nets(1), ...nets(-1), ...piers, ...cross], balls: [], tone: "#F0564C", soft: "#FFC4BE", pose: (age) => [0.36 * soft(age, 0, 60), softStart(age, 40) * 0.02, 0] };
};
/** Caffeine, which every student knows: two rings, two oxygens, four nitrogens, three methyl groups. */
const buildMolecule = (): Model => {
  const q: Record<string, P> = { n1: [-17.3, -10], c6: [0, -20], c5: [17.3, -10], c4: [17.3, 10], n3: [0, 20], c2: [-17.3, 10], n7: [36.3, -16.2], c8: [48.1, 0], n9: [36.3, 16.2], o6: [0, -41], o2: [-36, 21], m1: [-36, -21], m3: [0, 41], m7: [43, -36] };
  const place = (name: string): P => [q[name][0] - 6, q[name][1]];
  const single = ["n1 c6", "c6 c5", "c5 c4", "c4 n3", "n3 c2", "c2 n1", "c5 n7", "n7 c8", "c8 n9", "n9 c4", "c6 o6", "c2 o2", "n1 m1", "n3 m3", "n7 m7"].map((s) => s.split(" ").map(place));
  const double = ["c5 c4 -4 0", "c8 n9 -3 -2.500", "c6 o6 4 0", "c2 o2 2 3.500"].map((s) => { const [a, b, dx, dy] = s.split(" "); return [a, b].map(place).map(([x, y], i, [f, g]): P => [mix(x, i ? f[0] : g[0], 0.16) + Number(dx), mix(y, i ? f[1] : g[1], 0.16) + Number(dy)]); });
  const kind = (name: string) => (name.startsWith("n") ? ["#4C86F5", 5.4] : name.startsWith("o") ? ["#F0564C", 5.8] : name.startsWith("m") ? ["#F3F6FC", 6.4] : ["#54607C", 4.4]) as [string, number];
  const names = Object.keys(q);
  return {
    chalk: [...single, ...double, ...names.filter((name) => !name.startsWith("c")).map((name) => circle(...place(name), kind(name)[1] + 1, kind(name)[1] + 1, 14))],
    lines: [...flat(single, 0), ...flat(double, 0)],
    balls: names.map((name) => ({ at: [...place(name), name === "m1" || name === "m7" ? 5 : name === "m3" ? -5 : 0] as V, r: kind(name)[1], tone: kind(name)[0] })),
    tone: "#35B36B", soft: "#BDEBD0", pose: (age) => [0.55 * Math.sin(age * 0.019), softStart(age, 40) * 0.024, 0.3 * Math.sin(age * 0.013)],
  };
};
const MODELS = [buildFormula(), buildGear(), buildBridge(), buildMolecule()];
const WAYS = MODELS.map((m) => wayOf(m.chalk));

/** When each drawing starts, and when it leaves the board. The formula goes first. */
const drawFrom = (i: number) => [0, 8, 15, 22][i];
const DRAW_LONG = 46;
const LIFT = [54, 68, 82, 96];
const ARRIVE = 84; // ticks from the board to the ring
const WRITE = 142;
const WRITE_LONG = 70;

/* ------------------------------------------------------------------ the ring round the object, on its artboard of 200 */
/** `u` = pixels per unit: a small object leaves more room beside it, so its ring is wider and the models are larger. */
const ringOf = (size: number, W: number) => { const u = size / 200; const k = Math.min(0.88, Math.max(0.6, 2.05 / u)); return { rx: Math.min(168, W / 2 / u - 46 * k - 8), k }; };
type Ring = ReturnType<typeof ringOf>;
const ringAt = (i: number, t: number, ring: Ring) => {
  const a = Math.PI + (t - 134) * 0.0235 + [0, -1, -2, -3][i] * (Math.PI / 2);
  const z = Math.sin(a);
  return { x: 100 + ring.rx * Math.cos(a), y: 104 + (z > 0 ? 60 : 66) * z, z, size: ring.k * (1 + 0.14 * z) };
};
/** 1 = the front half of the ring, drawn by the object part. */
const frontOf = (i: number, t: number, z: number) => soft(z, -0.12, 0.12) * soft(t - LIFT[i], ARRIVE - 8, ARRIVE);

/** A model as lines of light with an ink edge, so that it is seen on the board and on the page. `lit` = 0 chalk, 1 light. */
const LineModel: React.FC<{ i: number; x: number; y: number; k: number; age: number; lit: number; opacity: number; w: number }> = ({ i, x, y, k, age, lit, opacity, w }) => {
  if (opacity <= 0.004) return null;
  const m = MODELS[i];
  const [ax, ay, az] = m.pose(age);
  const depth = soft(age, 0, 34);
  const place = (v: V): V => { const [px, py, pz] = turn([v[0], v[1], v[2] * depth], ax, ay, az); const near = 260 / (260 - pz); return [x + px * near * k, y + py * near * k, pz]; };
  const lines = m.lines.map((l) => l.map(place));
  const path = (list: V[][]) => list.map((l) => open(l.map(([a, b]) => [a, b] as const))).join("");
  const all = path(lines);
  const back = m.back ? path(m.back.map((l) => l.map(place))) : "";
  const glow = hump(age, 60);
  const balls = m.balls.map((b) => ({ ...b, p: place(b.at) })).sort((a, b) => a.p[2] - b.p[2]);
  return (
    <g opacity={opacity.toFixed(3)} fill="none">
      {glow > 0 && [66, 48, 32].map((r) => <circle key={r} cx={n1(x)} cy={n1(y)} r={n1(r * k)} fill={m.soft} opacity={(0.13 * glow).toFixed(3)} />)}
      <path d={back + all} stroke={m.soft} strokeWidth={n1(w * 5.4)} opacity={(0.5 * lit).toFixed(3)} />
      {back && <path d={back} stroke={INK} strokeWidth={n1(w * 2.1)} opacity={lit.toFixed(3)} />}
      <path d={all} stroke={INK} strokeWidth={n1(w * 2.3)} opacity={lit.toFixed(3)} />
      <path d={all} stroke={blend("#F4F7EE", m.tone, lit)} strokeWidth={n1(w)} />
      {balls.map((b, j) => { const r = b.r * k * (260 / (260 - b.p[2])); return <g key={j} opacity={lit.toFixed(3)}><circle cx={n1(b.p[0])} cy={n1(b.p[1])} r={n1(r)} fill={b.tone} stroke={INK} strokeWidth={n1(w * 0.9)} /><circle cx={n1(b.p[0] - r * 0.32)} cy={n1(b.p[1] - r * 0.34)} r={n1(r * 0.26)} fill="#FFFFFF" opacity="0.85" /></g>; })}
    </g>
  );
};

/* ------------------------------------------------------------------ the board */
type Board = { x: number; y: number; w: number; h: number; tray: number; isOpen: boolean };
type Plan = { boards: Board[]; cells: { x: number; y: number; k: number }[]; words: { lines: P[][]; board: number }[]; w: number };
const WORDS: Record<string, [string, number]> = {
  S: ["M36 -68C28 -84 4 -82 4 -64C4 -46 36 -46 36 -23C36 -1 6 3 -1 -14", 46], t: ["M15 -78L15 -14C15 1 25 2 31 -5M2 -50L30 -50", 36], u: ["M4 -46L4 -16C4 5 28 5 32 -14L32 -46M32 -14L33 0", 44], d: ["M32 -32C28 -51 2 -50 2 -22C2 5 28 5 32 -14M32 -82L33 0", 44],
  i: ["M6 -46L6 0M6 -65L7 -62", 17], m: ["M4 -46L4 0M4 -30C8 -51 26 -51 26 -32L26 0M26 -30C30 -51 48 -51 48 -32L48 0", 58], "+": ["M2 -28L38 -28M20 -46L20 -10", 58], J: ["M12 -80L44 -80M32 -80L32 -20C32 4 6 5 2 -14", 48], o: ["M20 -47C-4 -47 -4 1 20 1C44 1 44 -47 20 -47", 44], b: ["M4 -82L4 0M4 -14C8 5 37 5 37 -23C37 -51 8 -50 4 -31", 42],
};
const write = (text: string): { lines: P[][]; wide: number } => {
  let x = 0;
  const lines = [...text].flatMap((c) => { const [d, wide] = WORDS[c]; const here = shift(sample(d, 9), x, 0); x += wide; return here; });
  return { lines, wide: x };
};
const buildPlan = (page: Page): Plan => {
  const { W, H, isShort, object, text, near } = page;
  const word = (what: string, cx: number, base: number, k: number, isLast: boolean) => {
    const { lines, wide } = write(what);
    const tail = isLast ? sample(`M${-6} 24C${wide * 0.3} 14 ${wide * 0.6} 15 ${wide + 10} 20C${wide * 0.7} 22 ${wide * 0.5} 28 ${wide * 0.4} 33`) : [];
    return shift([...lines, ...tail], cx - (wide * k) / 2, base, k);
  };
  if (isShort) {
    const top = near + 26;
    const tray = H - 66;
    const h = tray - top;
    const k = Math.min(2.5, h / 210);
    const [y0, y1] = [top + h * 0.27, top + h * 0.74];
    const kw = Math.min(2.6, h / 230);
    return {
      boards: [{ x: -80, y: top, w: W + 160, h: H - top + 80, tray, isOpen: true }],
      cells: [{ x: W * 0.265, y: y0 - 4, k: k * 1.62 }, { x: W * 0.755, y: y0, k: k * 1.04 }, { x: W * 0.27, y: y1 - 12, k: k * 1.5 }, { x: W * 0.755, y: y1 + 10, k: k * 1.02 }],
      words: [{ lines: word("Studium", W * 0.46, top + h * 0.47, kw, false), board: 0 }, { lines: word("+Job", W * 0.56, top + h * 0.83, kw * 0.96, true), board: 0 }], w: 7.5,
    };
  }
  // 16:9: a board on both sides of the object, above the line of the words
  const [y, low] = [page.ceiling + 18, Math.max(page.ceiling + 250, text.top - 26)];
  const h = low - y;
  const wide = object.x - 92;
  const k = Math.min(2.7, h / 128, wide / 236);
  const mid = y + h * 0.46;
  const kw = Math.min(2.2, h / 175, wide / 320);
  return {
    boards: [{ x: -80, y, w: wide + 80, h, tray: low, isOpen: false }, { x: W - wide, y, w: wide + 80, h, tray: low, isOpen: false }],
    cells: [{ x: wide * 0.27, y: mid, k: k * 1.02 }, { x: wide * 0.74, y: mid, k: k * 0.98 }, { x: W - wide * 0.72, y: mid, k: k * 1.04 }, { x: W - wide * 0.25, y: mid, k: k * 0.92 }],
    words: [{ lines: word("Studium", wide * 0.48, y + h * 0.62, kw, false), board: 0 }, { lines: word("+Job", W - wide * 0.5, y + h * 0.62, kw, true), board: 1 }], w: 6.5,
  };
};

/** The painted slate: its edge runs out like a wiped board, in three steps. */
const edgeOf = (b: Board, grow: number, seed: string): string => {
  const wave = (s: number, i: number) => 9 * Math.sin(s * 0.013 + i) + 6 * Math.sin(s * 0.031 + 2 * i) + 5 * (pick(Math.round(s / 34), seed) - 0.5);
  if (b.isOpen) { const top = range(Math.ceil(b.w / 34) + 1).map((i): P => { const x = b.x + i * 34; return [x, b.y - grow + wave(x, 1 + grow * 0.05) + 16 * ((x - b.x - b.w / 2) / (b.w / 2)) ** 2]; }); return poly([...top, [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]); }
  const [cx, cy, rx, ry] = [b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + grow, b.h / 2 + grow * 0.7];
  return poly(range(96).map((i): P => { const a = (i / 96) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const p = 0.28; return [cx + Math.sign(c) * Math.abs(c) ** p * rx + wave(i * 40, 2 + grow * 0.05) * 0.6, cy + Math.sign(s) * Math.abs(s) ** p * ry + wave(i * 40 + 300, 3) * 0.5]; }));
};

const Chalk: React.FC<{ x: number; y: number; angle: number; tone: string; k: number; long?: number }> = ({ x, y, angle, tone, k, long = 62 }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(angle)}) scale(${k.toFixed(3)})`}>
    <path d={`M2 -4L10 -9H${long}V9H10L2 5Q-1 0 2 -4Z`} fill="#FFFFFF" stroke={INK} strokeWidth="5" /><path d={`M${long * 0.34} -6.500H${long - 3}V6.500H${long * 0.34}Z`} fill={tone} /><path d={`M${long * 0.36} 4H${long - 4}`} stroke={INK} strokeWidth="4" opacity="0.18" /><path d={`M12 -4H${long - 8}`} stroke="#FFFFFF" strokeWidth="3" opacity="0.8" />
  </g>
);
const TONES = ["#FFD766", "#8FBBFF", "#FF9C94", "#9BE3B8"];

/** Dust that falls from the tip: each grain knows when and where it was rubbed off. */
const GRAINS = 44;
const dustOf = (plan: Plan, i: number) => {
  const { x, y, k } = plan.cells[i];
  return range(GRAINS).map((j) => {
    const u = (j + pick(j, `cu${i}`)) / GRAINS;
    const { tip } = drawnTo(WAYS[i], u);
    return { born: drawFrom(i) + u * DRAW_LONG, x: x + tip[0] * k, y: y + tip[1] * k, r: mix(1.6, 4.4, pick(j, `cr${i}`) ** 2), speed: mix(1.8, 4.2, pick(j, `cs${i}`)), drift: mix(-0.35, 0.35, pick(j, `cd${i}`)), sway: pick(j, `cw${i}`) * 6 };
  });
};

/** The lines of a drawing in their place on the board. */
const chalkedOn = (cell: Plan["cells"][number], lines: readonly (readonly P[])[]) => lines.map((l) => open(l.map(([x, y]) => [cell.x + x * cell.k, cell.y + y * cell.k] as const))).join("");

const ChalkBoard: React.FC<SceneFx> = (props) => {
  const { t, W, H, isLite, isOn, seen } = useFx(props);
  const page = useMemo(() => pageOf(props.zone, W, H), [props.zone, W, H]);
  const plan = useMemo(() => buildPlan(page), [page]);
  const still = useMemo(() => {
    const slate = plan.boards.map((b, i) => [30, 15, 0].map((g) => edgeOf(b, g, `edge${i}`)));
    const smears = plan.boards.map((b, i) => range(5).map((j) => { const [x, y] = [b.x + b.w * (0.12 + 0.19 * j), b.y + b.h * mix(0.24, 0.66, pick(j, `sm${i}`))]; return `M${n1(x - 90)} ${n1(y + 40)}C${n1(x - 40)} ${n1(y - 60)} ${n1(x + 60)} ${n1(y - 40)} ${n1(x + 130)} ${n1(y + 20)}`; }).join(""));
    const grain = plan.boards.map((b, i) => range(70).map((j) => ellipse(b.x + b.w * pick(j, `gx${i}`), b.y + 20 + (b.tray - b.y - 30) * pick(j, `gy${i}`), mix(1, 2.6, pick(j, `gr${i}`)))).join(""));
    return { slate, smears, grain, dust: range(4).map((i) => dustOf(plan, i)), done: range(4).map((i) => chalkedOn(plan.cells[i], WAYS[i].lines)), words: plan.words.map((w) => wayOf(w.lines)) };
  }, [plan]);
  if (!isOn) return null;
  const { isShort } = page;
  const come = soft(t, -34, -6); // in an opening scene the board is there at once
  const wet = Math.max(come, soft(t, 0, 16));

  // one chalk per drawing, then one that writes both words
  const drawings = range(4).map((i) => {
    const cell = plan.cells[i];
    const k = soft(t, drawFrom(i), drawFrom(i) + DRAW_LONG);
    const drawn = drawnTo(WAYS[i], k);
    return { i, cell, k, drawn, d: k >= 1 ? still.done[i] : chalkedOn(cell, drawn.lines) };
  });
  const whole = still.words[0].whole + still.words[1].whole;
  const pen = soft(t, WRITE, WRITE + WRITE_LONG) * whole;
  const written = still.words.map((way, i) => drawnTo(way, clamp01((pen - (i ? still.words[0].whole : 0)) / way.whole)));
  const isSecond = pen > still.words[0].whole;
  const ghost = mix(0.42, 0.13, soft(t, WRITE - 24, WRITE + 24));

  /** Chalk lying in the tray, on its way to the drawing, drawing, and back. */
  const trayOf = (i: number) => { const b = plan.boards[isShort ? 0 : Math.floor(i / 2)]; return { x: isShort ? W * (0.2 + 0.2 * i) : b.x + (i % 2 ? 0.72 : 0.4) * (b.w - 80) + (b.x < 0 ? 80 : 0), y: b.tray - 11 }; };
  const sticks = drawings.map(({ i, cell, k, drawn }) => {
    const rest = trayOf(i);
    const go = soft(t, drawFrom(i) - 16, drawFrom(i) + 2) * (1 - soft(t, drawFrom(i) + DRAW_LONG - 4, drawFrom(i) + DRAW_LONG + 26));
    const lift = (drawn.isDown || k >= 1 ? 0 : 5) + 40 * hump(go, 1);
    return { x: mix(rest.x, cell.x + drawn.tip[0] * cell.k, go), y: mix(rest.y, cell.y + drawn.tip[1] * cell.k - lift * 0.4, go), angle: mix(-3 + i * 2, -52 + 7 * Math.sin(k * 26), go), tone: TONES[i] };
  });
  { // the first stick is taken again for the words
    const go = soft(t, WRITE - 20, WRITE + 2) * (1 - soft(t, WRITE + WRITE_LONG, WRITE + WRITE_LONG + 34));
    const rest = trayOf(isShort || !isSecond ? 0 : 2);
    const hand = written[isSecond ? 1 : 0].tip;
    // on 16:9 the way from board to board goes behind the object
    if (go > 0) Object.assign(sticks[isShort || !isSecond ? 0 : 2], { x: mix(rest.x, hand[0], go), y: mix(rest.y, hand[1], go) - 60 * hump(go, 1) * 0.4, angle: mix(-3, -52 + 7 * Math.sin(pen * 0.03), go) });
  }

  // the models on their way: off the board, up beside the words, into the ring
  const u = page.object.size / 200;
  const round = ringOf(page.object.size, W);
  const models = range(4).map((i) => {
    const age = t - LIFT[i];
    if (age <= 0) return null;
    const { x, y, k } = plan.cells[i];
    const isLeft = x < W / 2;
    const ring = ringAt(i, t, round);
    const goal = { x: page.object.x + ring.x * u, y: page.object.y + ring.y * u, k: ring.size * u };
    const free = Math.max(92, isLeft ? page.wordsLeft : W - page.wordsRight);
    const small = Math.min(k, Math.max(0.95, (free / 2 - 8) / SIDE));
    const edge = isLeft ? page.wordsLeft - free / 2 : page.wordsRight + free / 2;
    const [p, q] = [soft(age, 0, 54), soft(age, 34, ARRIVE)];
    // the way beside the words is a curve with one bend, so nothing turns at a corner
    const via = isShort ? { x: mix(x, edge, soft(p, 0.05, 0.62)), y: mix(y - 26 * soft(p, 0, 0.2), page.text.top - 40, soft(p, 0.12, 1)), k: mix(k * (1 + 0.12 * hump(p, 0.5)), small, soft(p, 0.1, 0.55)) } : { x, y: y - 34 * p, k: k * (1 + 0.1 * p) };
    return { i, age, x: mix(via.x, goal.x, q), y: mix(via.y, goal.y, q), k: mix(via.k, goal.k, q), lit: soft(age, 4, 34), opacity: 1 - frontOf(i, t, ring.z), z: ring.z * q };
  }).filter((m) => m !== null).sort((a, b) => a.z - b.z);

  // dust: every grain sails down to the tray and stays there as a little heap; a puff when a drawing comes off
  const grains = isLite ? [] : still.dust.flatMap((list, i) => list.map((g, j) => {
    const { tray } = plan.boards[isShort ? 0 : Math.floor(i / 2)];
    const age = t - g.born;
    if (age <= 0) return "";
    const whole = tray - 12 - g.y;
    const fall = Math.min(whole, g.speed * softStart(age, 14));
    const [x, y] = [g.x + g.drift * age * (1 - 0.4 * soft(fall / whole, 0.6, 1)) * (fall < whole ? 1 : 0) + (fall < whole ? 0 : g.drift * (whole / g.speed + 7) * 0.6) + 3 * Math.sin(age * 0.09 + g.sway) * (1 - fall / whole), g.y + fall - (fall >= whole ? 3 * pick(j, "heap") : 0)];
    return ellipse(x, y, g.r * soft(age, 0, 6));
  }));
  const puff = isLite ? "" : range(4).flatMap((i) => { const age = t - LIFT[i]; if (age <= 0 || age > 60) return []; const c = plan.cells[i]; return range(26).map((j) => { const a = pick(j, `pa${i}`) * Math.PI * 2; const r = mix(10, 50, pick(j, `pr${i}`)) * c.k; const out = 1 + 0.35 * soft(age, 0, 60); return ellipse(c.x + Math.cos(a) * r * out, c.y + Math.sin(a) * r * 0.7 * out + age * age * 0.012, mix(2, 5.5, pick(j, `ps${i}`)) * hump(age, 60)); }); }).join("");
  // motes that float in the light, for ever
  const motes = range(isLite ? 10 : 30).map((j) => { const b = plan.boards[j % plan.boards.length]; const life = 150 + 60 * pick(j, "ml"); const age = (t + 400 * pick(j, "mt")) % life; const p = age / life; const [left, right] = [Math.max(0, b.x), Math.min(W, b.x + b.w)]; return ellipse(mix(left + 20, right - 40, pick(j, "mx")) + 26 * Math.sin(age * 0.02 + j), mix(b.tray - 24, b.y + 26, p * mix(0.5, 1, pick(j, "my"))), mix(1.8, 3.8, pick(j, "ms")) * hump(p, 1)); }).join("");
  const w = plan.w;
  const rough = (d: string, key: React.Key, tone = "#F4F7EE", opacity = 1, grit = 1) => (
    <g key={key} fill="none" opacity={opacity.toFixed(3)}><path d={d} stroke={tone} strokeWidth={w} opacity="0.88" />{grit > 0 && <><path d={d} stroke="#27614A" strokeWidth={w * 0.92} strokeLinecap="butt" strokeDasharray="2 7 1.500 11 3 6 1 13" opacity={n1(0.5 * grit)} /><path d={d} stroke="#FFFFFF" strokeWidth={w * 0.34} strokeDasharray="9 7 4 12" opacity={n1(0.8 * grit)} /></>}</g>
  );
  return (
    <Full opacity={seen}>
      <g opacity={wet.toFixed(3)} transform={`translate(0 ${n1((1 - wet) * 60)})`}>
        {plan.boards.map((b, i) => (
          <g key={i}>
            <path d={still.slate[i][0]} fill="#2C6A51" opacity="0.2" /><path d={still.slate[i][1]} fill="#2C6A51" opacity="0.45" /><path d={still.slate[i][2]} fill="#235A45" />
            <path d={still.smears[i]} fill="none" stroke="#DCEFE3" strokeWidth="46" opacity="0.06" /><path d={still.smears[i]} fill="none" stroke="#DCEFE3" strokeWidth="17" opacity="0.05" transform="translate(24 26)" /><path d={still.grain[i]} fill="#DCEFE3" opacity="0.22" />
          </g>
        ))}
        {drawings.map(({ i, d }) => { const off = soft(t, LIFT[i], LIFT[i] + 20); return d && rough(d, i, i === 0 ? "#FFF6DC" : "#F4F7EE", mix(1, ghost, off), 1 - off); })}
        {written.map((q, i) => q.lines.length > 0 && rough(q.lines.map((l) => open(l)).join(""), `w${i}`, i ? "#FFE08A" : "#FFFFFF"))}
        <path d={puff + motes} fill="#F1F7EC" opacity="0.7" />
        {/* the tray with sponge, cloth and the dust that fell */}
        {plan.boards.map((b, i) => {
          const [x, wide] = [b.x + (b.x < 0 ? 0 : 10), b.w - 10];
          return (
            <g key={i}>
              <path d={`M${n1(x)} ${n1(b.tray - 4)}h${n1(wide)}`} stroke={INK} strokeWidth="11" opacity="0.28" />
              <rect x={x} y={b.tray} width={wide} height={isShort ? 90 : 30} rx="10" fill="#B9743A" stroke={INK} strokeWidth="5" /><path d={`M${n1(x + 14)} ${n1(b.tray + 8)}H${n1(x + wide - 14)}`} stroke="#EDBE84" strokeWidth="5" />
              <path d={`M${n1(x + 14)} ${n1(b.tray + 22)}H${n1(x + wide - 14)}`} stroke="#8A5226" strokeWidth="5" /><path d={range(5).map((j) => `M${n1(x + wide * (0.12 + j * 0.19))} ${n1(b.tray + 15)}h${n1(60 + 40 * pick(j, "vein"))}`).join("")} stroke="#8A5226" strokeWidth="2.600" opacity="0.7" />
            </g>
          );
        })}
        <path d={grains.join("")} fill="#F4F7EE" opacity="0.92" />
        {(() => { const b = plan.boards[plan.boards.length - 1]; const x = isShort ? W - 104 : W - 96; return (
          <g transform={`translate(${n1(x)} ${n1(b.tray - 2)})`}><path d="M-50 0C-56 -20 -52 -40 -40 -44C-10 -48 20 -47 40 -43C52 -38 54 -16 48 0Z" fill="#FFC53D" stroke={INK} strokeWidth="5" /><path d="M-46 -5C-20 0 30 0 46 -6V0H-48Z" fill="#E0A211" /><path d={ellipse(-26, -28, 5, 4) + ellipse(-4, -18, 6, 4.5) + ellipse(20, -31, 4.5, 3.6) + ellipse(34, -16, 4, 3) + ellipse(-34, -13, 3.500, 3)} fill="#C98A12" /><path d="M-38 -38C-14 -42 14 -42 34 -38" stroke="#FFE9A8" strokeWidth="4" fill="none" /></g>
        ); })()}
        {sticks.map((s, i) => <Chalk key={i} {...s} k={isShort ? 1.05 : 0.85} />)}
      </g>
      {models.map((m) => <LineModel key={m.i} {...m} w={mix(w * 0.72, 4.4, soft(m.age, 0, 40))} />)}
    </Full>
  );
};

/** The front half of the ring, over the foot of the object. */
const ChalkRing: React.FC<ObjectFx> = (props) => {
  const { t, W, isOn, seen } = useFx(props);
  if (!isOn) return null;
  const round = ringOf(props.size, W);
  const front = range(4).map((i) => ({ i, ...ringAt(i, t, round) })).map((m) => ({ ...m, opacity: frontOf(m.i, t, m.z) })).filter((m) => m.opacity > 0);
  const track = slide(t, LIFT[0] + 40, LIFT[3] + ARRIVE, 0, 1);
  return (
    <>
      {track > 0 && <OnObject size={props.size} opacity={seen * track} isBehind><path d={ellipse(100, 104, round.rx, 62)} fill="none" stroke="#9FB2D6" strokeWidth="1.600" strokeDasharray="1 7" strokeDashoffset={n1(-t * 0.6)} /></OnObject>}
      {front.length > 0 && <OnObject size={props.size} opacity={seen}>{front.map((m) => <LineModel key={m.i} i={m.i} x={m.x} y={m.y} k={m.size} age={t - LIFT[m.i]} lit={1} opacity={m.opacity} w={4.4 / (props.size / 200)} />)}</OnObject>}
    </>
  );
};
export const chalkAlive = { scene: ChalkBoard, object: [ChalkRing, 6] as const };
