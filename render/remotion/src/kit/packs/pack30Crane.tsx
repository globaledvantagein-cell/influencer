import React, { useMemo } from "react";
import type { SceneFx } from "../vfxTools";
import { soft } from "./softMotion";
import { addTree, land, n1, oval, Plane, poly, range, rect, rnd, Scenery, seg, Sheet, StillPlane, TONE, useCalm, type View, waves } from "./pack30Page";

/**
 * calmCrane: a building site at the edge of a town. Two tower cranes (lattice mast, slewing ring, cab, jib with a trolley, counter-jib
 * with its concrete blocks, tie bars over the tower top) turn slowly; their jibs are true three-dimensional lattices, seen from the
 * ground. A house in the shell gets one more storey: block by block, course by course, then the slab comes down on it.
 */
const EYE = 46; // height of our eyes above the ground: below it lines rise with the distance, above it they fall
type Corner = { x: number; g: number; front: number; side: number; storey: number };
/** A point on the house: `u` 0..1 along the front (to the left) or the side (to the right) from the near corner, `z` = height. */
const onFace = ({ x, g, front, side }: Corner, face: "front" | "side", u: number, z: number) => {
  const [long, deep] = face === "front" ? [-front, 0.26] : [side, 0.4];
  const k = 1 / (1 + deep * u);
  return [x + long * u * (1 + deep) * k, g - EYE - (z - EYE) * k] as const;
};
const BRICK = { fill: "#FBFAF8", side: "#E6E5EA", line: "#C3C8D3" };
const SLAB = { fill: "#E9EBF0", side: "#D3D8E2", line: "#AEB8C9" };
const patch = (c: Corner, face: "front" | "side", u0: number, u1: number, z0: number, z1: number) => poly(onFace(c, face, u0, z0), onFace(c, face, u1, z0), onFace(c, face, u1, z1), onFace(c, face, u0, z1));
const OPEN = { front: [[0.1, 0.24], [0.32, 0.46], [0.56, 0.7], [0.78, 0.92]], side: [[0.16, 0.38], [0.6, 0.82]] } as const;
const COURSES = 6;
/** Blocks of one storey that stands on `z`: [face, u0, u1, z0, z1], in the order they are laid. The openings stay free. */
const blocksOf = (storey: number) => {
  const high = (storey - 8) / COURSES;
  return range(COURSES).flatMap((row) => (["side", "front"] as const).flatMap((face) => {
    const n = face === "front" ? 14 : 8;
    const isWindow = row >= 2 && row < COURSES - 1;
    return range(n + (row % 2)).flatMap((i) => {
      let [a, b] = [Math.max(0, (i - (row % 2) / 2) / n), Math.min(1, (i + 1 - (row % 2) / 2) / n)];
      if (isWindow) for (const [l, r] of OPEN[face]) { if (a >= l && b <= r) return []; if (a < l && b > l) b = l; else if (a < r && b > r) a = r; }
      return b - a < 0.012 ? [] : [{ face, a, b, low: row * high, top: (row + 1) * high, row }];
    });
  }));
};
const addShell = (sheet: Sheet, c: Corner, storeys: number, { withRoof = false }: { withRoof?: boolean } = {}) => {
  const { storey, x, g } = c;
  sheet.add(poly([x - c.front * 1.04, g - 3], [x, g + 9], [x + c.side * 1.06, g - 4], [x + 10, g - 26]), { fill: "#BFC8D8", opacity: 0.4 });
  range(storeys).forEach((i) => {
    const z = i * storey;
    for (const face of ["front", "side"] as const) {
      sheet.add(patch(c, face, 0, 1, z, z + storey - 8), { fill: face === "front" ? BRICK.fill : BRICK.side, line: BRICK.line, width: 1.2 });
      sheet.add(range(COURSES - 1).map((r) => { const h = z + ((r + 1) * (storey - 8)) / COURSES; return `M${onFace(c, face, 0, h).map(n1).join(" ")}L${onFace(c, face, 1, h).map(n1).join(" ")}`; }).join("") + blocksOf(storey).filter((b) => b.face === face && b.a > 0).map((b) => `M${onFace(c, face, b.a, z + b.low).map(n1).join(" ")}L${onFace(c, face, b.a, z + b.top).map(n1).join(" ")}`).join(""), { line: "#E1E0E4", width: 0.8 });
      const [low, top] = [z + ((storey - 8) * 2) / COURSES, z + ((storey - 8) * (COURSES - 1)) / COURSES];
      for (const [k, [l, r]] of OPEN[face].entries()) {
        const isDoor = i === 0 && face === "front" && k === 1;
        // the room behind: its far wall is seen, and the reveal on the side away from us
        sheet.add(patch(c, face, l, r, isDoor ? z : low, top), { fill: "#CDD6E4", line: "#AEB8C9", width: 1.1 });
        sheet.add(patch(c, face, face === "front" ? r - 0.022 : r - 0.035, r, isDoor ? z : low, top), { fill: "#F2F3F6" }).add(patch(c, face, l, r, top, top + 4), { fill: SLAB.fill, line: SLAB.line, width: 0.8 });
        if (i < storeys - 1 && !isDoor && (k + i) % 3 !== 1) sheet.add(patch(c, face, l + 0.012, r - 0.012, low + 2, top - 1), { fill: "#DDE8F6", line: "#FFFFFF", width: 2 }).add(`M${onFace(c, face, (l + r) / 2, low + 2).map(n1).join(" ")}L${onFace(c, face, (l + r) / 2, top - 1).map(n1).join(" ")}`, { line: "#FFFFFF", width: 1.7 });
      }
      sheet.add(patch(c, face, -0.012, 1.012, z + storey - 8, z + storey), { fill: face === "front" ? SLAB.fill : SLAB.side, line: SLAB.line, width: 1.2 });
    }
  });
  if (withRoof) {
    const z = storeys * storey;
    const [a, b, e] = [onFace(c, "front", 1.03, z), onFace(c, "front", -0.03, z), onFace(c, "side", 1.03, z)];
    const ridge = [(b[0] + e[0]) / 2, b[1] - storey * 1.05] as const;
    const end = [a[0] + (ridge[0] - b[0]) * 0.72, a[1] - storey * 0.86] as const;
    sheet.add(poly(b, ridge, e), { fill: "#F3E9E3", line: "#CFA797", width: 1.3 }).add(poly(a, end, ridge, b), { fill: TONE.roof, line: "#CFA797", width: 1.4 });
    sheet.add(range(6).map((i) => { const k = (i + 0.8) / 6.6; return seg(end[0] + (a[0] - end[0]) * k, end[1] + (a[1] - end[1]) * k, ridge[0] + (b[0] - ridge[0]) * k, ridge[1] + (b[1] - ridge[1]) * k); }).join(""), { line: "#D9B6A8", width: 0.9 });
  }
};
/** Scaffold in front of the front face: poles, ledgers, planks, braces, toe boards. */
const addScaffold = (sheet: Sheet, c: Corner, top: number) => {
  const out = { ...c, x: c.x - 4, g: c.g + 8 };
  const p = (u: number, z: number) => { const [x, y] = onFace(out, "front", u, z); return `${n1(x)} ${n1(y)}`; };
  const us = range(8).map((i) => 0.02 + i * 0.145);
  const levels = range(Math.round(top / (c.storey / 2)) + 1).map((i) => (i * c.storey) / 2);
  sheet.add(levels.filter((_, i) => i % 2 === 1).map((z) => `M${p(-0.02, z - 6)}L${p(1.06, z - 6)}`).join(""), { line: "#CDB9AA", width: 4 });
  sheet.add(us.map((u) => `M${p(u, 0)}L${p(u, top + 14)}`).join("") + levels.slice(1).map((z) => `M${p(-0.02, z + 6)}L${p(1.06, z + 6)}`).join(""), { line: "#A9B6CB", width: 1.7 });
  sheet.add(us.slice(0, -1).filter((_, i) => i % 3 === 0).flatMap((u) => levels.slice(0, -2).filter((_, k) => k % 2 === 0).map((z) => `M${p(u, z)}L${p(u + 0.145, z + c.storey)}`)).join(""), { line: "#BAC5D6", width: 1.3 });
};

/* ------------------------------------------------------------------ the cranes */
type Crane = { x: number; g: number; high: number; k: number; from: number; to: number; pace: number; tone: string; toneDark: string; reach: number };
const addMast = (sheet: Sheet, { x, g, high, k, tone, toneDark }: Crane) => {
  const b = 8.5 * k;
  const step = 17 * k;
  sheet.add(poly([x - 30 * k, g + 5 * k], [x - 24 * k, g - 7 * k], [x + 24 * k, g - 7 * k], [x + 30 * k, g + 5 * k]), { fill: "#E3E6EC", line: "#B4BDCC", width: 1.2 });
  sheet.add(range((high / step) - 0.5).map((i) => { const y = g - 7 * k - i * step; const q = i % 2 ? 1 : -1; return `${seg(x + q * b, y, x - q * b, y - step)}${seg(x - b, y - step, x + b, y - step)}`; }).join(""), { line: tone, width: 1.6 * k });
  sheet.add(seg(x - b, g - 7 * k, x - b, g - high) + seg(x + b, g - 7 * k, x + b, g - high), { line: toneDark, width: 2.8 * k });
  sheet.add(seg(x + b * 0.35, g - 7 * k, x + b * 0.35, g - high), { line: tone, width: 1.3 * k });
};
/** What turns, for one moment. `turn` = angle of the jib seen from above; 0 = to the right, 90 = towards us. */
const craneAt = ({ x, g, high, k, reach }: Crane, turn: number, trolley: number, rope: number) => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const far = 1500;
  /** `r` along the jib, `q` across it, `z` above the slewing ring; all in units of the crane. */
  const p = (r: number, q: number, z: number) => { const [px, pz] = [(r * c - q * s) * k, (r * s + q * c) * k]; const near = far / (far - pz); return [x + px * near, g - EYE - (high - EYE + z * k) * near] as const; };
  const line = (...points: (readonly [number, number])[]) => `M${points.map(([a, b]) => `${a.toFixed(2)} ${b.toFixed(2)}`).join("L")}`;
  const bays = Math.round(reach / 15);
  const step = reach / bays;
  const chord = [line(p(6, -5, 6), p(reach, -5, 6)), line(p(6, 5, 6), p(reach, 5, 6)), line(p(6, 0, 18), p(reach - step, 0, 17), p(reach, 0, 6)), line(p(-6, -5, 6), p(-66, -5, 6)), line(p(-6, 5, 6), p(-66, 5, 6))].join("");
  const lattice = range(bays).map((i) => { const [a, m, b] = [6 + i * step * ((reach - 6) / reach), 6 + (i + 0.5) * step * ((reach - 6) / reach), 6 + (i + 1) * step * ((reach - 6) / reach)]; return i === bays - 1 ? "" : line(p(a, -5, 6), p(m, 0, 18), p(b, -5, 6)) + line(p(a, 5, 6), p(m, 0, 18), p(b, 5, 6)) + line(p(a, -5, 6), p(b, 5, 6)); }).join("") + range(4).map((i) => line(p(-6 - i * 15, i % 2 ? -5 : 5, 6), p(-21 - i * 15, i % 2 ? 5 : -5, 6))).join("");
  const top = p(0, 0, 58);
  const head = line(p(-6, -5, 6), top, p(6, -5, 6)) + line(p(-6, 5, 6), top, p(6, 5, 6)) + line(p(-3.4, 0, 28), p(3.4, 0, 28)) + line(p(-1.9, 0, 42), p(1.9, 0, 42));
  const ties = line(p(reach * 0.36, 0, 18), top, p(reach * 0.74, 0, 17.5)) + line(top, p(-62, -4, 7)) + line(top, p(-62, 4, 7)) + line(p(-8, 5, 15), p(-66, 5, 15)) + line(p(-8, -5, 15), p(-66, -5, 15)) + range(4).map((i) => line(p(-20 - i * 15, 5, 6), p(-20 - i * 15, 5, 15))).join("");
  const box = (r0: number, r1: number, q0: number, q1: number, z0: number, z1: number) => {
    // the two upright sides that look at us
    const [q, r] = [c > 0 ? q1 : q0, s > 0 ? r1 : r0];
    return { long: `${line(p(r0, q, z0), p(r1, q, z0), p(r1, q, z1), p(r0, q, z1))}Z`, end: `${line(p(r, q0, z0), p(r, q1, z0), p(r, q1, z1), p(r, q0, z1))}Z` };
  };
  const blocks = [0, 1, 2].map((i) => box(-66 + i * 8.6, -58.4 + i * 8.6, -5.5, 5.5, -13, 5));
  const winch = box(-36, -24, -4, 4, 6, 14);
  const cab = box(4, 17, 6, 16, -14, 4);
  const glass = box(8, 17, 6.4, 15.6, -9, 1.5);
  const at = p(trolley, 0, 4);
  return { chord, lattice, head, ties, blocks, winch, cab, glass, top, cart: `${line(p(trolley - 5, -5, 5), p(trolley + 5, -5, 5), p(trolley + 5, 5, 5), p(trolley - 5, 5, 5))}Z`, at, hook: [at[0], at[1] + rope] as const };
};
const CraneTop: React.FC<{ crane: Crane; t: number; load: "blocks" | "bucket" }> = ({ crane, t, load }) => {
  const { from, to, pace, k, tone, toneDark, x, g, high, reach } = crane;
  const swing = 0.5 - 0.5 * Math.cos((t + 60) / pace);
  const turn = from + (to - from) * swing;
  const trolley = reach * (0.52 + 0.24 * Math.sin(t / 170 + from));
  const rope = high * 0.2 + high * 0.09 * Math.sin(t / 130 + from * 2);
  const { chord, lattice, head, ties, blocks, winch, cab, glass, top, cart, at, hook } = craneAt(crane, turn, trolley, rope);
  const sway = Math.sin(t / 24 + from) * 0.8;
  return (
    <g>
      <path d={rect(x - 11 * k, g - high - 5 * k, 22 * k, 8 * k)} fill="#D5DCE8" stroke="#9FAEC6" strokeWidth={n1(1.3 * k)} />
      <path d={ties} fill="none" stroke="#AAB6CA" strokeWidth={n1(1.15 * k)} />
      <path d={lattice} fill="none" stroke={tone} strokeWidth={n1(1.25 * k)} /><path d={head} fill="none" stroke={toneDark} strokeWidth={n1(2 * k)} /><path d={chord} fill="none" stroke={toneDark} strokeWidth={n1(2 * k)} />
      {[winch, ...blocks].map(({ long, end }, i) => <React.Fragment key={i}><path d={end} fill="#D3D8E2" stroke="#A6B1C4" strokeWidth="0.900" /><path d={long} fill={i ? "#E6E9EF" : "#CBD6E8"} stroke="#A6B1C4" strokeWidth="0.900" /></React.Fragment>)}
      <path d={cab.end} fill="#F4F6FA" stroke="#9FAEC6" strokeWidth="1" /><path d={cab.long} fill="#FBFCFE" stroke="#9FAEC6" strokeWidth="1" /><path d={glass.end + glass.long} fill="#CFDDF0" />
      <circle cx={top[0].toFixed(2)} cy={top[1].toFixed(2)} r={n1(2.2 * k)} fill={TONE.red} opacity={(0.55 + 0.45 * Math.sin(t / 21)).toFixed(3)} />
      <path d={cart} fill="#C3CEDF" stroke="#9FAEC6" strokeWidth="1" />
      <path d={`M${(at[0] - 1.6 * k).toFixed(2)} ${at[1].toFixed(2)}L${(hook[0] + sway - 1.6 * k).toFixed(2)} ${hook[1].toFixed(2)}M${(at[0] + 1.6 * k).toFixed(2)} ${at[1].toFixed(2)}L${(hook[0] + sway + 1.6 * k).toFixed(2)} ${hook[1].toFixed(2)}`} stroke="#9FAEC6" strokeWidth="0.900" />
      <g transform={`translate(${(hook[0] + sway).toFixed(2)} ${hook[1].toFixed(2)}) scale(${k})`}>
        <path d="M-4 -2H4L3 7H-3Z" fill={tone} stroke={toneDark} strokeWidth="1" /><path d="M0 7V10Q4 11 3 14T-3 14" fill="none" stroke="#8E9DB6" strokeWidth="1.700" />
        {load === "blocks"
          ? <><path d="M0 14L-15 27M0 14L15 27" stroke="#9FAEC6" strokeWidth="1" /><path d="M-16 27H16V47H-16Z" fill="#FBFAF8" stroke="#B4BDCC" strokeWidth="1.200" /><path d="M-16 33.700H16M-16 40.300H16M-5 27V33.700M6 27V33.700M-10 33.700V40.300M1 33.700V40.300M11 33.700V40.300M-5 40.300V47M6 40.300V47" stroke="#CDD2DC" strokeWidth="0.900" /><path d="M-18 47H18V50H-18Z" fill={TONE.wood} /></>
          : <><path d="M0 14L-9 24M0 14L9 24" stroke="#9FAEC6" strokeWidth="1" /><path d="M-11 24H11L5 44H-5Z" fill="#D5DCE8" stroke="#9FAEC6" strokeWidth="1.300" /><path d="M-3.500 44H3.500V50H-3.500Z" fill="#B9C4D6" stroke="#9FAEC6" strokeWidth="1" /></>}
      </g>
    </g>
  );
};

/** Things on the ground of the site, foot at 0 0 each. */
const addGround = (s: Sheet, g: number, w: number) => {
  // office containers, one on the other, with stairs
  const cx = w / 2 - 196;
  const by = g + 34;
  s.add(oval(cx + 74, by + 2, 96, 7), { fill: "#BFC8D8", opacity: 0.45 });
  [0, 1].forEach((i) => { const y = by - 41 * (i + 1); const x = cx + i * 7; s.add(rect(x, y, 140, 40), { fill: i ? "#D6E2F4" : "#E6ECF6", line: "#9FB0CC", width: 1.5 }).add(range(22).map((q) => seg(x + 5 + q * 6.2, y + 4, x + 5 + q * 6.2, y + 36)).join(""), { line: "#C2CFE4", width: 0.8 }).add(rect(x + 14, y + 9, 26, 16) + rect(x + 100, y + 9, 26, 16), { fill: "#F6F9FD", line: "#9FB0CC", width: 1.2 }).add(rect(x + 16, y + 11, 10, 12) + rect(x + 102, y + 11, 10, 12), { fill: i ? "#FBE9BD" : "#D3E0F1" }).add(rect(x + 58, y + 6, 18, 33), { fill: "#F6F9FD", line: "#9FB0CC", width: 1.2 }).add(oval(x + 72, y + 24, 1.2), { fill: "#9FB0CC" }); });
  s.add(`M${n1(cx + 65)} ${n1(by - 41)}h-66M${n1(cx - 1)} ${n1(by - 41)}L${n1(cx - 34)} ${n1(by)}M${n1(cx + 65)} ${n1(by - 57)}h-66L${n1(cx - 34)} ${n1(by - 16)}V${n1(by)}M${n1(cx - 1)} ${n1(by - 57)}v16M${n1(cx + 32)} ${n1(by - 57)}v16`, { line: "#9FB0CC", width: 1.7 }).add(range(6).map((i) => `M${n1(cx - 7 - i * 5.6)} ${n1(by - 34 + i * 6.9)}h7`).join(""), { line: "#9FB0CC", width: 1.2 });
  // a heap of sand with a shovel, a mixer, pallets with blocks, pipes
  const hx = -w / 2 + 92;
  s.add(`M${n1(hx - 74)} ${n1(g + 62)}Q${n1(hx - 30)} ${n1(g + 50)} ${n1(hx - 6)} ${n1(g + 22)}Q${n1(hx + 4)} ${n1(g + 14)} ${n1(hx + 16)} ${n1(g + 26)}Q${n1(hx + 40)} ${n1(g + 54)} ${n1(hx + 82)} ${n1(g + 62)}Q${n1(hx)} ${n1(g + 70)} ${n1(hx - 74)} ${n1(g + 62)}Z`, { fill: "#F3E9D6", line: "#DACBAC", width: 1.4 }).add(`M${n1(hx + 12)} ${n1(g + 24)}Q${n1(hx + 34)} ${n1(g + 54)} ${n1(hx + 80)} ${n1(g + 62)}Q${n1(hx + 30)} ${n1(g + 66)} ${n1(hx + 8)} ${n1(g + 60)}Z`, { fill: "#E9DCC2" }).add(range(16).map((i) => oval(hx + rnd(`sa${i}`, -44, 50), g + rnd(`sb${i}`, 48, 62), 1)).join(""), { fill: "#D3C3A2" });
  s.add(`M${n1(hx + 26)} ${n1(g + 42)}L${n1(hx + 52)} ${n1(g - 6)}M${n1(hx + 46)} ${n1(g - 8)}l12 5`, { line: TONE.woodDark, width: 2.4 });
  const px = -w / 2 + 236;
  [[0, 78], [58, 90]].forEach(([dx, down], i) => { const [x, y] = [px + dx, g + down]; s.add(oval(x + 4, y + 2, 30, 4.5), { fill: "#BFC8D8", opacity: 0.5 }).add(rect(x - 25, y - 4, 50, 3) + rect(x - 23, y - 1.5, 7, 3.5) + rect(x - 3.5, y - 1.5, 7, 3.5) + rect(x + 16, y - 1.5, 7, 3.5), { fill: TONE.wood }).add(rect(x - 24, y - 36 + i * 8, 48, 32 - i * 8), { fill: "#FBFAF8", line: "#B4BDCC", width: 1.3 }).add(range(3 - i).map((r) => seg(x - 24, y - 12 - r * 8, x + 24, y - 12 - r * 8)).join("") + range(4 - i).map((r) => [-12, 0, 12].map((q) => seg(x + q + (r % 2) * 6, y - 4 - r * 8, x + q + (r % 2) * 6, y - 12 - r * 8)).join("")).join(""), { line: "#CDD2DC", width: 0.9 }); });
  const mx = w / 2 - 296;
  const my = g + 84;
  s.add(oval(mx + 4, my + 1, 36, 5), { fill: "#BFC8D8", opacity: 0.5 }).add(`M${n1(mx - 22)} ${n1(my)}L${n1(mx - 6)} ${n1(my - 30)}L${n1(mx + 20)} ${n1(my)}M${n1(mx - 16)} ${n1(my - 11)}H${n1(mx + 11)}`, { line: "#9FAEC6", width: 3 }).add(oval(mx + 22, my - 6, 7), { fill: "#C3CEDF", line: "#8E9DB6", width: 1.6 });
  s.add(poly([mx - 26, my - 38], [mx - 14, my - 62], [mx + 16, my - 52], [mx + 14, my - 28], [mx - 6, my - 20]), { fill: TONE.yellow, line: TONE.yellowDark, width: 1.6 }).add(poly([mx - 26, my - 38], [mx - 14, my - 62], [mx - 20, my - 63], [mx - 31, my - 41]), { fill: "#CFC4A6", line: TONE.yellowDark, width: 1.2 }).add(seg(mx - 17, my - 29, mx + 1, my - 57), { line: TONE.yellowDark, width: 2.4 });
  range(6).forEach((i) => { const [dx, dy] = i < 3 ? [i * 17, 0] : i < 5 ? [(i - 3) * 17 + 8.5, -14] : [17, -28]; s.add(rect(-34 + dx, g + 86 + dy, 60, 0.1), { fill: "none" }).add(oval(-4 + dx, g + 90 + dy, 8.4), { fill: "#EBD0C4", line: "#C99F8E", width: 1.4 }).add(oval(-4 + dx, g + 90 + dy, 5), { fill: "#CBB0A5" }); });
};
/** The fence of a site: wire panels in concrete feet, tilted a little in the row. */
const addFence = (s: Sheet, w: number, y: number) => {
  const wide = 124;
  range(w / wide + 2).forEach((i) => {
    const x = (i - w / wide / 2 - 1) * wide + 22;
    const down = 3 * Math.sin(i * 2.1);
    s.add(rect(x + 4, y - 74 + down, wide - 8, 66), { fill: "#F4F7FB", opacity: 0.32 });
    s.add(range(14).map((q) => seg(x + 10 + q * 8, y - 74 + down, x + 10 + q * 8, y - 8 + down)).join("") + [-56, -40, -24].map((h) => seg(x + 4, y + h + down, x + wide - 4, y + h + down)).join(""), { line: "#CBD5E4", width: 0.8 });
    s.add(rect(x + 4, y - 74 + down, wide - 8, 66), { line: "#A9B6CB", width: 2.2 }).add(poly([x - 14, y + 2], [x - 11, y - 8], [x + 13, y - 8], [x + 16, y + 2]), { fill: "#E3E6EC", line: "#B4BDCC", width: 1.2 });
  });
};

const planCrane = (view: View) => {
  const { w, R, isShort } = view;
  const tall = isShort ? Math.min(438, R - 176) : Math.min(330, 262 + (R - 180) * 0.3);
  const g = -(R - tall);
  const [far, shell, scaffold, masts, ground, fence] = range(6).map(() => new Sheet());
  const storey = isShort ? 66 : 52;
  const main: Corner = isShort ? { x: 46, g: g + 12, front: 262, side: 150, storey } : { x: -w * 0.1, g, front: 270, side: 160, storey };
  const cranes: Crane[] = isShort
    ? [
        { x: main.x - 318, g: g + 4, high: tall - 66, k: 1, reach: 226, from: -0.62, to: 0.32, pace: 330, tone: TONE.yellow, toneDark: TONE.yellowDark },
        { x: w / 2 - 118, g: g - 16, high: tall - 148, k: 0.74, reach: 220, from: 3.75, to: 2.75, pace: 390, tone: "#C3D2EC", toneDark: "#A3B8DC" },
      ]
    : [
        { x: main.x - 330, g, high: tall - 60, k: 0.9, reach: 250, from: -0.55, to: 0.3, pace: 330, tone: TONE.yellow, toneDark: TONE.yellowDark },
        { x: w * 0.27, g, high: tall - 74, k: 0.8, reach: 250, from: 3.7, to: 2.8, pace: 390, tone: "#C3D2EC", toneDark: "#A3B8DC" },
      ];
  // the town behind: pale blocks of flats, gables, trees
  range(w / 62 + 2).forEach((i) => {
    const x = (i - w / 124 - 1) * 62 + rnd(`cx${i}`, -12, 12);
    const [b, high] = [rnd(`cb${i}`, 22, 34), (isShort ? 92 : 128) + rnd(`ch${i}`, 0, 62)];
    const isFlat = i % 3 !== 1;
    far.add(isFlat ? rect(x - b, g - high, 2 * b, high) : poly([x - b, g], [x - b, g - high], [x, g - high - 24], [x + b, g - high], [x + b, g]), { fill: isFlat ? "#EAEFF7" : "#F3E8E3", line: TONE.far, width: 1.2 });
    far.add(range(5).map((r) => range(4).map((q) => rect(x - b + 6 + q * ((2 * b - 9) / 4), g - high + 10 + r * 16, 5.5, 8)).join("")).join(""), { fill: i % 2 ? "#DCE5F2" : "#E1E7F1" });
    if (isFlat) far.add(rect(x - 6, g - high - 6, 12, 6) + seg(x + b * 0.5, g - high, x + b * 0.5, g - high - 13), { fill: "#EAEFF7", line: TONE.far, width: 1 });
  });
  range(w / 44).forEach((i) => addTree(far, (i - w / 88) * 44 + rnd(`ct${i}`, -14, 14), g + 4, 44 + rnd(`cq${i}`) * 38, `ct${i % 5}`));
  if (!isShort) { addShell(shell, { x: w * 0.17, g, front: 250, side: 150, storey }, 3, { withRoof: true }); addShell(shell, { x: w * 0.42, g, front: 230, side: 150, storey }, 4); addShell(shell, { x: -w * 0.36, g, front: 240, side: 140, storey }, 3, { withRoof: true }); }
  cranes.forEach((crane) => addMast(masts, crane));
  addShell(shell, main, 2);
  // reinforcing bars and props wait on the slab until the wall reaches them
  addScaffold(scaffold, main, 3 * storey);
  if (isShort) { addGround(ground, g, w); addFence(fence, w, Math.min(-18, g + 190)); }
  const blocks = blocksOf(storey).map((b, i, all) => ({ ...b, at: 34 + (i / all.length) * 270 }));
  const hill = land(view, (x) => -g + (isShort ? 150 : 168) + 24 * waves(x, 1.8, 240));
  return { g, far, shell, scaffold, masts, ground, fence, cranes, main, blocks, hill, storey };
};
const SLAB_AT = 326;

export const CalmCrane: React.FC<SceneFx> = (props) => {
  const { t, isOn, view, opacity } = useCalm(props);
  const plan = useMemo(() => planCrane(view), [view]);
  const still = useMemo(() => {
    const { g } = plan;
    const [left, right] = [n1(-view.w / 2 - 20), n1(view.w / 2 + 20)];
    const site = new Sheet().fade(land(view, (x) => -g + 5 * waves(x, 3.3, 170)), "#EFEBE6", "#F9F8F6", { end: 0.85, line: "#DAD3CB", width: 1.2 });
    // tracks of the lorries
    if (view.isShort) site.add(`M${left} ${n1(g + 128)}Q-60 ${n1(g + 96)} ${right} ${n1(g + 142)}M${left} ${n1(g + 144)}Q-60 ${n1(g + 109)} ${right} ${n1(g + 162)}`, { line: "#E9E3DB", width: 5 });
    return { far: new Sheet().fade(plan.hill, "#E0EAF2", "#F5F9FB", { end: 0.6 }).put(plan.far), site: site.put(plan.masts).put(plan.shell), front: new Sheet().put(plan.scaffold).put(plan.ground).put(plan.fence) };
  }, [plan, view]);
  if (!isOn) return null;
  const { main, blocks, storey, cranes } = plan;
  const z = 2 * storey;
  const done: Record<"front" | "side", string> = { front: "", side: "" };
  const fresh = blocks.flatMap((b, i) => {
    const p = soft(t, b.at, b.at + 34);
    if (p <= 0) return [];
    if (p >= 1) { done[b.face] += patch(main, b.face, b.a, b.b, z + b.low, z + b.top); return []; }
    const up = (1 - p) * 9;
    return [<path key={i} d={patch(main, b.face, b.a, b.b, z + b.low + up, z + b.top + up)} fill={b.face === "front" ? BRICK.fill : BRICK.side} stroke={BRICK.line} strokeWidth="0.900" opacity={p.toFixed(3)} />];
  });
  const slab = soft(t, SLAB_AT, SLAB_AT + 80);
  const slabZ = z + storey - 8 + (1 - slab) * 26;
  const inner = soft(t, 110, 260); // the far walls behind the openings
  return (
    <Scenery opacity={opacity}>
      <StillPlane t={t} view={view} from={12} sheet={still.far} />
      <StillPlane t={t} view={view} from={26} sheet={still.site} />
      <Plane t={t} view={view} from={26}>
        <CraneTop crane={cranes[1]} t={t} load="bucket" />
        {(["side", "front"] as const).map((face) => <path key={face} d={OPEN[face].map(([l, r]) => patch(main, face, l, r, z + ((storey - 8) * 2) / COURSES, z + ((storey - 8) * (COURSES - 1)) / COURSES)).join("")} fill="#CDD6E4" opacity={inner.toFixed(3)} />)}
        {(["side", "front"] as const).map((face) => <path key={face} d={done[face]} fill={face === "front" ? BRICK.fill : BRICK.side} stroke={BRICK.line} strokeWidth="0.900" />)}
        {fresh}
        {slab > 0 && (["side", "front"] as const).map((face) => <path key={face} d={patch(main, face, -0.012, 1.012, slabZ, slabZ + 8)} fill={face === "front" ? SLAB.fill : SLAB.side} stroke={SLAB.line} strokeWidth="1.200" opacity={Math.min(1, slab * 1.6).toFixed(3)} />)}
      </Plane>
      <StillPlane t={t} view={view} from={26} sheet={still.front} />
      <Plane t={t} view={view} from={26}><CraneTop crane={cranes[0]} t={t} load="blocks" /></Plane>
    </Scenery>
  );
};
