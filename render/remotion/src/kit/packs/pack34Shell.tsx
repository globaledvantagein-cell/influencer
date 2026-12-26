import React from "react";
import { INK } from "../vfxTools";
import { blend, type Box, boxOf, down, line, n1, oval, type P, type Page, type Paint, poly, put, range, rgba, rnd, shaded, soft } from "./pack34Page";

/**
 * The outer rings of portalOpen: four sheets of thick paper round the whole page, the near ones larger and darker, as in a paper-cut
 * light box. On their lower half stands a town cut out of the same sheet; in the corners above only their scalloped edge looks in.
 */
const LAYERS = [["#C4D9FB", "#A6C5F8"], ["#7FAEF8", "#5C96F3"], ["#1F6FEB", "#1A5FCC"], ["#103F92", "#0C2F70"]] as const;
const HOLES = ["#FFFFFF", "#FFF1C4", "#FFD86B", "#FFD86B"];

/** What stands on a ring: outline, holes and scored lines, 1 = its height, foot at 0 0, up is negative; `tall` = how high it really gets. */
type Cut = { w: number; tall: number; d: string; holes?: string; lines?: string };
const CUTS: Record<string, Cut> = {
  gable: { w: 0.62, tall: 1, d: "M-.3 .2V-.56L0 -1L.3 -.56V.2Z", holes: "M-.18 -.5h.12v.15h-.12ZM.06 -.5h.12v.15h-.12ZM-.18 -.24h.12v.15h-.12ZM.06 -.24h.12v.15h-.12ZM-.05 -.76h.1v.12h-.1Z", lines: "M-.3 -.56H.3M-.3 -.3H.3M0 -.56V-.05" },
  steps: { w: 0.66, tall: 1, d: "M-.32 .2V-.6H-.24V-.72H-.16V-.84H-.08V-.96H.08V-.84H.16V-.72H.24V-.6H.32V.2Z", holes: "M-.2 -.52h.1v.17h-.1ZM-.05 -.52h.1v.17h-.1ZM.1 -.52h.1v.17h-.1ZM-.05 -.82h.1v.14h-.1ZM-.2 -.25h.1v.17h-.1ZM.1 -.25h.1v.17h-.1Z", lines: "M-.32 -.58H.32M-.32 -.3H.32" },
  church: { w: 0.8, tall: 1.75, d: "M-.3 .2V-.86L-.18 -1L-.13 -1.7L-.08 -1L.04 -.86V-.5L.4 -.5L.48 -.3V.2Z", holes: "M-.17 -.8h.09v.16h-.09ZM.1 -.26h.08v.17h-.08ZM.25 -.26h.08v.17h-.08Z", lines: "M-.3 -.86H.04M.04 -.3H.48M-.3 -.45H.04" },
  dom: { w: 0.84, tall: 1.75, d: "M-.4 .2V-.9L-.27 -1.75L-.14 -.9V-.62L0 -.8L.14 -.62V-.9L.27 -1.75L.4 -.9V.2Z", holes: "M-.3 -.8h.06v.3h-.06ZM.24 -.8h.06v.3h-.06ZM-.07 -.45a.07 .07 0 1 1 .14 0a.07 .07 0 1 1 -.14 0ZM-.06 .05v-.2q.06 -.1 .12 0v.2Z", lines: "M-.4 -.9H-.14M.14 -.9H.4M-.4 -.42H.4" },
  tele: { w: 0.4, tall: 2, d: "M-.05 .2L-.03 -1.1A.13 .13 0 1 1 .03 -1.1L.05 .2ZM-.018 -1.3L0 -2L.018 -1.3Z", holes: "M-.1 -1.22h.2v.035h-.2Z" },
  gate: { w: 1.14, tall: 0.8, d: "M-.52 .2V-.5H-.56V-.66H-.3V-.78H.3V-.66H.56V-.5H.52V.2Z", holes: "M-.42 0v-.42h.1v.42ZM-.25 0v-.42h.1v.42ZM-.08 0v-.42h.16v.42ZM.15 0v-.42h.1v.42ZM.32 0v-.42h.1v.42Z", lines: "M-.56 -.5H.56M-.3 -.66H.3" },
  tree: { w: 0.6, tall: 1, d: "M-.04 .2V-.3Q-.3 -.28 -.28 -.52Q-.3 -.74 -.12 -.78Q0 -.98 .14 -.78Q.32 -.72 .28 -.5Q.28 -.28 .04 -.3V.2Z", lines: "M0 -.1V-.6M0 -.36L.12 -.5M0 -.42L-.11 -.56" },
  fir: { w: 0.44, tall: 1, d: "M-.03 .2V-.12H-.2L-.09 -.38H-.16L-.05 -.66H-.09L0 -1L.09 -.66H.05L.16 -.38H.09L.2 -.12H.03V.2Z" },
  lamp: { w: 0.26, tall: 1.06, d: "M-.02 .2V-.72H-.07L-.1 -.96H.1L.07 -.72H.02V.2ZM-.06 -.96L0 -1.06L.06 -.96Z", holes: "M-.05 -.76L-.07 -.92H.07L.05 -.76Z" },
  mill: { w: 0.8, tall: 1.75, d: "M-.03 .2L-.018 -1.05H.018L.03 .2ZM0 -1.08L-.05 -1.24L.02 -1.72L.05 -1.2ZM.02 -1.06L.18 -1.02L.56 -.74L.1 -.94ZM-.02 -1.06L-.1 -.94L-.56 -.74L-.18 -1.02Z" },
  tram: { w: 1.56, tall: 0.7, d: "M-.72 .02V-.38Q-.7 -.52 -.56 -.52H.56Q.7 -.52 .72 -.38V.02ZM-.1 -.52L.04 -.7L.18 -.52L.14 -.52L.04 -.64L-.06 -.52Z", holes: "M-.64 -.42h.2v.2h-.2ZM-.38 -.42h.22v.2h-.22ZM-.1 -.42h.2v.2h-.2ZM.16 -.42h.22v.2h-.22ZM.44 -.42h.2v.2h-.2Z", lines: "M-.72 -.12H.72" },
};
/** The order in which things stand on each sheet: far sights, streets, a tram, trees close to us. */
const ORDER = [["dom", "gable", "tele", "tree", "church", "gate", "steps", "mill", "gable"], ["tree", "gable", "steps", "church", "fir", "gable", "lamp", "fir", "steps"], ["gable", "tree", "tram", "lamp", "steps", "fir", "gable", "church"], ["fir", "tree", "lamp", "fir", "tree", "fir"]];

type Item = { cut: string; a: number; h: number };
type Layer = { s: number; box: Box; paint: Paint; turn: number };
export type Shell = { at: (a: number, s: number) => P; layers: Layer[]; k: number };
/** Time that runs ahead while the portal opens: papers and rings hurry then and calm down again. */
export const rush = (t: number) => t + 46 * soft(t, 30, 130);

/** `y`, `R` = middle and radius of the portal inside. The rings are wide enough to keep free of the words and the site name. */
export const shellOf = (page: Page, y: number, R: number): Shell => {
  const { W, H, isShort, text, name } = page;
  const [wide, n, k] = isShort ? [1, 2.4, 1] : [1.62, 3, 0.62];
  const cy = isShort ? Math.min(y, 760) : H * 0.42;
  const reach = (px: number, py: number) => ((Math.abs(px - W / 2) / wide) ** n + Math.abs(py - cy) ** n) ** (1 / n);
  const first = Math.max(reach(W / 2 + text.half, text.bottom + 12), reach(name.x, name.y), reach(name.x + name.w, name.y), R + 40) + 14 * k;
  const at = (a: number, s: number): P => { const [c, d] = [Math.cos(a), Math.sin(a)]; const m = s / (Math.abs(c) ** n + Math.abs(d) ** n) ** (1 / n); return [W / 2 + c * m * wide, cy + d * m]; };
  const [steps, units] = isShort ? [[18, 116, 232, 372], [150, 156, 176, 170]] : [[26, 74, 128, 196], [92, 100, 112, 104]];

  /** Along the lower half from right to left, one beside the other; nothing may reach up to the words. */
  const itemsOf = (i: number, s: number) => {
    const items: Item[] = [];
    for (let a = -0.05, q = 0; a < Math.PI + 0.05 && q < 90; q++) {
      const cut = ORDER[i][(q + i) % ORDER[i].length];
      const h = units[i] * rnd(`cut${i}${q}`, 0.8, 1.06);
      const [[x0, y0], [x1, y1]] = [at(a, s), at(a + 0.01, s)];
      const step = (CUTS[cut].w * h * (i === 3 ? 1.15 : 1.02)) / (Math.hypot(x1 - x0, y1 - y0) / 0.01);
      const [px, py] = at(a + step / 2, s);
      // beside the words the sheet stays empty; from their lower edge on the town grows as high as there is room
      const free = (py - text.bottom - (Math.abs(px - W / 2) < text.half + 50 ? 26 : -90) * k) / CUTS[cut].tall;
      items.push({ cut, a: a + step / 2, h: Math.min(h, Math.max(0, free)) });
      a += step;
    }
    return items;
  };
  const layers = steps.map((step, i): Layer => {
    const s = first + step;
    const items = itemsOf(i, s);
    const inPage = items.filter(({ a, h }) => h > 22 * k && Math.abs(at(a, s)[0] - W / 2) < W / 2 + 80);
    const lowest = at(Math.PI / 2, s)[1];
    const rim = Math.min(...range(61).map((q) => at((q / 60) * Math.PI, s)).filter(([x]) => Math.abs(x - W / 2) < W / 2 + 90).map(([, y1]) => y1));
    const top = Math.min(rim, ...inPage.map(({ a, h, cut }) => at(a, s)[1] - h * CUTS[cut].tall), lowest - 60);
    const box = boxOf(-90, Math.max(top - 60, isShort ? text.top : -40), W + 90, H + 90);
    const [face, dark] = LAYERS[i];
    const paint: Paint = (c) => {
      const [whole, holes, lines] = [new Path2D(), new Path2D(), new Path2D()];
      whole.addPath(new Path2D(`${line(...range(181).map((q) => at((q / 180) * (Math.PI + 1.2) - 0.6, s)))}L-400 ${H + 400}H${W + 400}Z`));
      for (const { cut, a, h } of items) {
        if (h < 22 * k) continue;
        const [[x, y0], [ax, ay], [bx, by]] = [at(a, s), at(a - 0.02, s), at(a + 0.02, s)];
        const m = new DOMMatrix().translateSelf(x, y0).rotateSelf((Math.atan2(ay - by, ax - bx) * 180) / Math.PI).scaleSelf(h, h);
        whole.addPath(new Path2D(CUTS[cut].d), m);
        holes.addPath(new Path2D(CUTS[cut].holes ?? ""), m);
        lines.addPath(new Path2D(CUTS[cut].lines ?? ""), m);
      }
      const fill = down(c, lowest - 150 * k, lowest + 270 * k, [0, face], [1, dark]);
      shaded(c, { color: "rgba(8,22,60,.5)", blur: 34 * k, dy: -5 * k }, () => put(c, whole, { fill }));
      put(c, whole, { line: INK, width: 7 * k });
      put(c, whole, { fill });
      put(c, lines, { line: blend(face, i > 1 ? "#FFFFFF" : dark, i > 1 ? 0.28 : 0.9), width: 2.6 * k });
      put(c, holes, { fill: HOLES[i], line: INK, width: 2.2 * k });
      // the edge of the thick paper catches the light that comes out of the portal
      c.save();
      c.clip(whole);
      put(c, whole, { line: rgba("#FFFFFF", i > 1 ? 0.45 : 0.85), width: 7 * k });
      c.restore();
      // stars and dots punched into the sheet below the town
      put(c, range(26).map((q) => { const [x, y0] = at(0.12 + (q / 25) * (Math.PI - 0.24), s + (i === 3 ? 74 : 40) * k); return q % 2 ? oval(x, y0, 4.4 * k) : poly([x - 7 * k, y0], [x, y0 - 9 * k], [x + 7 * k, y0], [x, y0 + 9 * k]); }).join(""), { fill: blend(face, "#FFFFFF", 0.55), line: rgba(INK, 0.55), width: 1.6 * k });
    };
    return { s, box, paint, turn: (i % 2 ? -1 : 1) * (0.9 + i * 0.35) };
  });
  return { at, layers, k };
};

/** The upper half of a ring: its scalloped edge wanders slowly, each against its neighbour. */
export const UpperRing: React.FC<{ shell: Shell; i: number; t: number }> = ({ shell: { at, layers, k }, i, t }) => {
  const { s } = layers[i];
  const phase = t * 0.0016 * (i % 2 ? -1 : 1);
  const here = soft(t, 2 + i * 3, 30 + i * 3);
  const out = (1 - here) * 160 * k;
  const edge = line(...range(121).map((q) => { const a = Math.PI + (q / 120) * Math.PI; return at(a, s + out + Math.sin((a + phase) * 46) * 7 * k); }));
  const beads = range(24).map((q) => { const a = Math.PI + ((((q / 24) * Math.PI + phase) % Math.PI) + Math.PI) % Math.PI; const [x, y] = at(a, s + out + 34 * k); return oval(x, y, 4.6 * k); }).join("");
  const side = n1(at(0, s)[1]);
  const over = `${edge}L3000 ${side}V-900H-900V${side}Z`;
  return (
    <>
      <path d={over} fill="none" stroke="#08163C" strokeWidth={n1(26 * k)} strokeOpacity="0.090" /><path d={over} fill="none" stroke="#08163C" strokeWidth={n1(14 * k)} strokeOpacity="0.120" />
      <path d={over} fill={LAYERS[i][0]} stroke={INK} strokeWidth={n1(3.6 * k)} /><path d={beads} fill={blend(LAYERS[i][0], "#FFFFFF", 0.55)} />
    </>
  );
};
