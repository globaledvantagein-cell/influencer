import React, { useMemo } from "react";
import type { SceneFx } from "../vfxTools";
import { soft } from "./softMotion";
import { Down, Drawn, n1, oval, Plane, poly, Puffs, range, rect, rnd, scalePath, Scenery, seg, Sheet, Spot, StillPlane, TONE, useCalm, type View, windAt } from "./pack30Page";

/**
 * calmDesk: the front of a wooden desk with a laptop (a quiet landscape on its screen), a mug that steams, a Swiss-cheese plant, a
 * stack of paper with a clip, a lamp on two arms with springs, pens in a pot, a notebook, glasses. We look a little down on it:
 * every round foot is an oval, and every thing has its shadow on the wood, away from the light on the left.
 */
type Put = (sheet: Sheet, x: number, y: number, k: number) => void;
/** Draws in the units of the thing itself: `add` like on a Sheet, foot of the thing at 0 0. */
const at = (sheet: Sheet, x: number, y: number, k: number) => {
  const add = (d: string, fill: string, line?: string, width = 1.5, opacity?: number) => { sheet.add(scalePath(d, k, x, y), { fill, line, width: width * Math.max(0.75, k), opacity }); };
  return { add, shadow: (rx: number, ry: number, dx = 14, dy = 3) => { add(oval(dx, dy, rx, ry), "#B9A89C", undefined, 1, 0.16); add(oval(dx * 0.5, dy * 0.6, rx * 0.9, ry * 0.86), "#A8968C", undefined, 1, 0.17); } };
};
const LINE = TONE.line;

const putLaptop: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(196, 22, 12, 4);
  // screen: frame, camera, picture (its moving part is drawn by the scene)
  add("M-150 -36L-146 -222Q-145 -230 -137 -230H137Q145 -230 146 -222L150 -36Z", "#DDE4EF", "#95A5BF", 1.9);
  add("M-139 -46L-136 -219H136L139 -46Z", "#FBFCFE", "#B4C1D6", 1.1);
  add(oval(0, -224.5, 1.7), "#95A5BF");
  // hinge, deck with its keys, touch pad, front lip
  add("M-150 -36H150V-30H-150Z", "#BCC8DB", "#95A5BF", 1);
  add("M-150 -31H150L182 6H-182Z", "#E9EEF6", "#95A5BF", 1.7);
  const row = (i: number) => { const a = -27 + i * 5.2; const b = a + 4; const wide = (yy: number) => 134 + (yy + 31) * 0.86; const n = i === 4 ? 9 : 14; return range(n).map((q) => { const span = (yy: number, u: number) => -wide(yy) + 2 * wide(yy) * u; const [u0, u1] = i === 4 ? [q < 4 ? q / 14 : q === 4 ? 4 / 14 : (q + 5) / 14, q < 4 ? (q + 1) / 14 : q === 4 ? 10 / 14 : (q + 6) / 14] : [q / 14, (q + 1) / 14]; return poly([span(a, u0) + 0.9, a], [span(a, u1) - 0.9, a], [span(b, u1) - 0.9, b], [span(b, u0) + 0.9, b]); }).join(""); };
  add(range(5).map(row).join(""), "#CDD7E6");
  add("M-34 0L-31 -4H31L34 4H-34Z", "#DCE3EE", "#B4C1D6", 0.9);
  add("M-182 6H182L180 11Q178 13 174 13H-174Q-178 13 -180 11Z", "#C5D0E1", "#95A5BF", 1.4);
};
const putMug: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(48, 11, 16, 1);
  add(oval(0, 0, 43, 11), "#E4D3C5", TONE.woodDark, 1.2);
  add(oval(0, -2.5, 43, 11), "#EFE2D7", TONE.woodDark, 1.2);
  add("M29 -62Q55 -64 54 -42T27 -16V-24Q44 -26 44 -42T29 -52Z", "#C9D9F1", "#92A9CF", 1.6);
  add("M-31 -72V-14Q-30 -2 0 -1T31 -14V-72Z", "#D8E4F6", "#92A9CF", 1.8);
  add("M12 -2.500Q30 -4 31 -14V-72L16 -68Z", "#C0D1EC");
  add("M-23 -58V-18", "none", "#F6FAFF", 5);
  add(oval(0, -72, 31, 8.5), "#F3F7FD", "#92A9CF", 1.6);
  add(oval(0, -70.5, 26, 6.4), "#C9AE9B", "#B79C89", 1);
  add("M-20 -71Q-8 -76 8 -75", "none", "#E8D5C6", 2);
};
const putPapers: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(104, 18, 14, 0);
  // eleven sheets, none quite on the other
  range(11).forEach((i) => { const [dx, up] = [rnd(`pp${i}`, -5, 5), i * 3.2]; add(poly([-92 + dx, -3 - up], [-64 + dx, -34 - up], [84 + dx, -34 - up], [98 + dx, -3 - up]) + rect(-92 + dx, -3 - up, 190, 2.6), i % 4 === 2 ? "#EEF3FB" : "#FDFDFE", i % 2 ? "#C5CEDD" : "#B4C0D3", 0.9); });
  const up = 36;
  add(poly([-80, -8 - up], [-60, -30 - up], [-22, -30 - up], [-34, -8 - up]), "#F6E7DE");
  add(`M58 ${-32 - up}L50 ${-20 - up}Q49 ${-17 - up} 53 ${-17 - up}T59 ${-20 - up}L68 ${-37 - up}Q69 ${-41 - up} 64 ${-41 - up}T57 ${-38 - up}L47 ${-20 - up}`, "none", "#8FA6CC", 1.9);
  // a pencil lies on top
  add(`M-14 ${-12 - up}L62 ${-3 - up}L63 ${-7.5 - up}L-13 ${-17 - up}Z`, TONE.yellow, TONE.yellowDark, 1);
  add(`M-14 ${-12 - up}L-25 ${-16 - up}L-13 ${-17 - up}Z`, "#F6E8D8", TONE.yellowDark, 0.9);
  add(`M62 ${-3 - up}L69 ${-2.2 - up}L70 ${-6.7 - up}L63 ${-7.5 - up}Z`, TONE.red, "#C58B85", 0.9);
};
const putPot: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(34, 9);
  const pen = (dx: number, lean: number, high: number, fill: string, tip: string) => { add(poly([dx - 3, -60], [dx + 3, -60], [dx + 3 + lean, -high], [dx - 3 + lean, -high]), fill, LINE, 1); add(poly([dx - 3 + lean, -high], [dx + 3 + lean, -high], [dx + lean * 1.14, -high - 11]), tip, LINE, 0.9); };
  pen(-14, -13, 104, TONE.blue, "#F6E8D8");
  pen(-4, -3, 116, TONE.yellow, "#F6E8D8");
  pen(8, 8, 101, TONE.red, "#F6E8D8");
  add("M12 -60L21 -112L25 -113L30 -60ZM21 -112L13 -122M25 -113L33 -121", "#DDE4EF", "#95A5BF", 1.2);
  add("M-24 -66L-21 -5Q-20 1 0 2T21 -5L24 -66Z", "#EFE3DA", TONE.woodDark, 1.6);
  add("M8 1.500Q20 0 21 -5L24 -66L13 -63Z", "#DFCFC3");
  add("M-23 -46Q0 -39 23 -46M-22.500 -38Q0 -31 22.500 -38", "none", "#FFFFFF", 2);
  add(oval(0, -66, 24, 6), "none", TONE.woodDark, 1.5);
};
const putNotebook: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(74, 11, 8, 0);
  add(poly([-72, 0], [-50, -27], [56, -27], [70, 0]) + rect(-72, 0, 142, 5), "#FFFFFF", "#B4C0D3", 1.1);
  add(poly([-72, -4], [-50, -31], [56, -31], [70, -4]), "#C7DACF", "#9DBBA9", 1.5);
  add(poly([-56, -4], [-37, -31], [-33, -31], [-51, -4]), TONE.red);
  // glasses on the cover
  add("M-14 -18Q-14 -25 0 -25T14 -19Q14 -11 0 -11T-14 -18ZM22 -19Q22 -26 35 -26T49 -20Q49 -12 36 -12T22 -19ZM14 -20Q18 -24 22 -20", "#EEF4FB", "#7F90AC", 1.9, 0.92);
  add("M-13 -21Q-26 -34 -38 -30M49 -21Q58 -36 47 -40", "none", "#7F90AC", 1.8);
};
const putBooks: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(82, 11, 12, 0);
  const tones: [string, string][] = [["#C6D6EF", "#98AFD6"], ["#EBD0C4", "#CFA797"], ["#F6F2EA", "#CDBF9F"], ["#CFE2D6", "#9DBBA9"], ["#F3DA9B", "#D9BC78"], ["#D9DFEA", "#A3B2CB"]];
  let left = -72;
  tones.forEach(([fill, line], i) => { const [b, high] = [rnd(`bb${i}`, 15, 23), rnd(`bh${i}`, 96, 128)]; add(rect(left, -high, b, high), fill, line, 1.4); add(rect(left + 3, -high + 12, b - 6, 3) + rect(left + 3, -high + 18, b - 6, 1.5) + rect(left + 3, -16, b - 6, 3), "#FFFFFF"); left += b; });
  add(poly([left + 1, 0], [left + 20, -2], [left + 50, -103], [left + 31, -107]), "#EBD0C4", "#CFA797", 1.4);
  add("M-74 1H-92V-3H-78V-54Q-78 -60 -74 -60Z", "#DDE4EF", "#95A5BF", 1.4);
};
const putFrame: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(62, 9, 10, 0);
  add("M20 -40L46 -1L40 0L14 -34Z", "#D8C4B5", TONE.woodDark, 1.2);
  add("M-56 0L-50 -122H54L50 0Z", "#E3D2C4", TONE.woodDark, 1.6);
  add("M-47 -8L-42 -113H45L42 -8Z", "#FFFFFF", "#CBB5A6", 1);
  add("M-37 -19L-33 -102H35L32.500 -19Z", "#DCE8F6");
  add("M-35.500 -46L-14 -82L-2 -62L10 -76L34 -44L32.500 -19H-37Z", "#C3D2E6");
  add("M-14 -82L-21 -70L-14 -73L-8 -71ZM10 -76L4 -69L10 -71L16 -68Z", "#FFFFFF");
  add("M-36.300 -36Q-10 -48 33 -34L32.500 -19H-37Z", "#CFE2D6");
};
const putSucculent: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(31, 8);
  range(11).forEach((i) => { const a = -Math.PI * (0.04 + (0.92 * ((i * 4) % 11)) / 10); const long = 25 + (i % 3) * 6; const [tx, ty] = [Math.cos(a) * long, -42 + Math.sin(a) * long]; const [nx, ny] = [-Math.sin(a) * 6.5, Math.cos(a) * 6.5]; add(`M0 -40Q${n1(tx * 0.5 + nx)} ${n1((ty - 42) * 0.5 + ny)} ${n1(tx)} ${n1(ty)}Q${n1(tx * 0.5 - nx)} ${n1((ty - 42) * 0.5 - ny)} 0 -40Z`, i % 2 ? TONE.leaf : TONE.leafDark, "#94B5A2", 1.1); });
  add("M-24 -40L-19 -4Q-18 1 0 1T19 -4L24 -40Z", "#F3F1F2", "#B9BFCC", 1.6);
  add("M8 1Q18 0 19 -4L24 -40L14 -39Z", "#DDDDE4");
  add(oval(0, -40, 24, 5.5), "#D8C4B5", "#B9BFCC", 1.3);
};

/** Foot, arms and springs of the lamp; the head hangs at `head`. `low` = folded down (for the flat strip on 16:9). */
const lampAt = (isLow: boolean) => (isLow ? { elbow: [-62, -92] as const, head: [44, -142] as const, turn: 16 } : { elbow: [-74, -186] as const, head: [70, -322] as const, turn: 8 });
const putLamp = (sheet: Sheet, x: number, y: number, k: number, isLow: boolean) => {
  const { add, shadow } = at(sheet, x, y, k);
  const { elbow: [ex, ey], head: [hx, hy] } = lampAt(isLow);
  shadow(58, 13, 14, 2);
  add(oval(0, 1, 50, 12.5), "#AFBFDA", "#8496B5", 1.6);
  add(oval(0, -5, 50, 12.5), "#C9D6EA", "#8496B5", 1.6);
  add(oval(-14, -8, 20, 4), "#E6EEF9");
  add("M-6 -8V-26H6V-8Z", "#B7C5DD", "#8496B5", 1.4);
  const arm = (x1: number, y1: number, x2: number, y2: number, gap: number) => { const long = Math.hypot(x2 - x1, y2 - y1); const [nx, ny] = [(-(y2 - y1) / long) * gap, ((x2 - x1) / long) * gap]; add(seg(x1 + nx, y1 + ny, x2 + nx, y2 + ny) + seg(x1 - nx, y1 - ny, x2 - nx, y2 - ny), "none", "#8496B5", 5); add(seg(x1 + nx, y1 + ny, x2 + nx, y2 + ny) + seg(x1 - nx, y1 - ny, x2 - nx, y2 - ny), "none", "#CBD7EA", 2.6); return (from: number, to: number) => range(15).map((i) => { const p = from + ((to - from) * i) / 14; const q = i % 2 ? 3.4 : -3.4; return `${i ? "L" : "M"}${n1(x1 + (x2 - x1) * p + (nx / gap) * q)} ${n1(y1 + (y2 - y1) * p + (ny / gap) * q)}`; }).join(""); };
  const lower = arm(0, -26, ex, ey, 4.5);
  const upper = arm(ex, ey, hx, hy, 4);
  add(lower(0.1, 0.42) + upper(0.08, 0.4), "none", "#9AABC8", 1.3);
  add(oval(0, -27, 7.5) + oval(ex, ey, 8.5) + oval(hx, hy, 6.5), "#DDE6F3", "#8496B5", 1.5);
  add(oval(0, -27, 2.4) + oval(ex, ey, 2.7) + oval(hx, hy, 2.2), "#8496B5");
};
const HEAD = new Sheet()
  .add("M-9 -4L-6 -22Q0 -28 7 -22L11 -4Z", { fill: "#B7C5DD", line: "#8496B5", width: 1.5 })
  .add("M-12 -6H14Q33 6 42 40H-38Q-31 6 -12 -6Z", { fill: "#C9D6EA", line: "#8496B5", width: 1.7 })
  .add("M10 -4Q28 8 36 38H42Q33 6 14 -6Z", { fill: "#AFBFDA" })
  .add("M-22 30Q-19 10 -8 1", { line: "#F1F6FD", width: 4 })
  .add(oval(2, 40, 40, 8), { fill: "#FFF4D3", line: "#8496B5", width: 1.5 })
  .add(oval(2, 41, 14, 4), { fill: "#FFFFFF" });

/** Leaves of the plant: where they grow from, how far, how big, their turn. */
const LEAVES = [[-6, 58, 1.02, -62], [7, 74, 1.06, 52], [-3, 102, 1.16, -28], [5, 118, 1.2, 20], [0, 84, 0.9, -96], [3, 66, 0.86, 92], [0, 136, 1.02, -4]] as const;
const LEAF = "M0 0Q-34 -4 -38 -34Q-37 -58 0 -78Q37 -58 38 -34Q34 -4 0 0Z";
const CUTS = "M-37 -44L-15 -36L-38 -31ZM-31 -57L-12 -49L-36 -48ZM37 -44L15 -36L38 -31ZM31 -57L12 -49L36 -48Z";
const Plant: React.FC<{ x: number; y: number; k: number; t: number; paper: string }> = ({ x, y, k, t, paper }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${k})`}>
    {LEAVES.map(([dx, high, size, turn], i) => {
      const sway = windAt(t, i * 90 + x, i) * 1.5;
      const a = ((turn * 0.5 + sway) * Math.PI) / 180;
      const [tx, ty] = [dx + Math.sin(a) * high, -56 - Math.cos(a) * high];
      return (
        <g key={i}>
          <path d={`M${dx} -56Q${n1(dx + Math.sin(a * 0.4) * high * 0.6)} ${n1(-56 - high * 0.6)} ${tx.toFixed(2)} ${ty.toFixed(2)}`} fill="none" stroke="#A3C2AF" strokeWidth="3.200" />
          <g transform={`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) rotate(${(turn + sway * 2.2).toFixed(2)}) scale(${size * 0.86})`}>
            <path d={LEAF} fill={i % 2 ? TONE.leaf : "#C6DDCF"} stroke="#94B5A2" strokeWidth="1.600" /><path d="M0 0Q34 -4 38 -34Q37 -58 0 -78Z" fill={TONE.leafDark} opacity="0.6" />
            <path d={CUTS} fill={paper} stroke="#94B5A2" strokeWidth="1.100" /><path d="M0 0V-72M0 -16L-24 -24M0 -16L24 -24M0 -36L-13 -42M0 -36L13 -42" fill="none" stroke="#EEF6F0" strokeWidth="1.600" />
          </g>
        </g>
      );
    })}
  </g>
);
const putPlantPot: Put = (sheet, x, y, k) => {
  const { add, shadow } = at(sheet, x, y, k);
  shadow(52, 12);
  add("M-42 -60L-33 -5Q-31 2 0 3T33 -5L42 -60Z", "#EBD0C4", "#C99F8E", 1.7);
  add("M12 2.500Q32 1 33 -5L42 -60L26 -57Z", "#DDBCAE");
  add("M-46 -72H46L43 -58Q0 -48 -43 -58Z", "#F1DBD1", "#C99F8E", 1.6);
  add(oval(0, -72, 46, 9.5), "#CDB4A6", "#C99F8E", 1.5);
};

const planDesk = (view: View) => {
  const { w, R, isShort } = view;
  const [back, front, things] = [new Sheet(), new Sheet(), new Sheet()];
  const edge = isShort ? -Math.min(96, R * 0.14) : 22; // front edge of the top
  const far = isShort ? -R * 0.42 : -Math.min(120, R * 0.42); // where the top begins, out of the light
  const k = isShort ? 1 : Math.min(0.86, (R + far + 6) / 196 + 0.12);
  const y = (deep: number) => edge + (far - edge) * deep; // 0 = front edge, 1 = far end
  // wood: grain that runs along, boards that come towards us
  for (let i = 0; i < (isShort ? 34 : 22); i++) { const deep = rnd(`g${i}`, 0.03, 0.8); const x = rnd(`gx${i}`, -w / 2 - 40, w / 2 - 80); const long = rnd(`gl${i}`, 90, 260); back.add(`M${n1(x)} ${n1(y(deep))}q${n1(long / 2)} ${n1(rnd(`gb${i}`, -4, 4))} ${n1(long)} 0`, { line: "#DCCBBE", width: 1.3, opacity: Number((0.85 * (1 - deep)).toFixed(2)) }); }
  if (isShort) {
    front.add(rect(-w / 2 - 80, edge, w + 160, 15), { fill: "#EFE1D6", line: "#C4AF9F", width: 1.6 }).add(rect(-w / 2 - 80, edge + 15, w + 160, 220), { fill: "#E9DACE" }).add(rect(-w / 2 - 80, edge + 15, w + 160, 8), { fill: "#D3BFB1", opacity: 0.55 });
    // two drawers with their knobs
    for (const x of [-w * 0.27, w * 0.27]) front.add(rect(x - w * 0.2, edge + 30, w * 0.4, 160), { fill: "#F1E5DB", line: "#CDB9AA", width: 1.4 }).add(oval(x + 3, edge + 63, 11, 5), { fill: "#C9B4A5", opacity: 0.6 }).add(oval(x, edge + 58, 9.5), { fill: "#F9F2EA", line: "#C4AF9F", width: 1.5 }).add(oval(x - 2.5, edge + 55, 3), { fill: "#FFFFFF" });
  }
  type Kind = "laptop" | "mug" | "papers" | "pot" | "notebook" | "books" | "frame" | "succulent" | "lamp" | "plant";
  type Thing = { kind: Kind; x: number; y: number; k: number };
  const half = w / 2;
  const list: Thing[] = isShort
    ? [
        { kind: "lamp", x: -half + 128, y: y(0.78), k: Math.min(1.16, (R + y(0.78)) / 352) }, { kind: "plant", x: half - 134, y: y(0.72), k: 1.08 }, { kind: "pot", x: half - 216, y: y(0.78), k: 0.95 }, { kind: "laptop", x: -18, y: y(0.36), k: 1.02 },
        { kind: "papers", x: -half + 152, y: y(0.16), k: 0.9 }, { kind: "mug", x: half - 296, y: y(0.3), k: 1.02 }, { kind: "notebook", x: half - 108, y: y(0.1), k: 1.02 },
      ]
    : ([[-0.462, "books", 0.56], [-0.4, "succulent", 0.4], [-0.325, "lamp", 0.6], [-0.238, "papers", 0.4], [-0.158, "pot", 0.58], [-0.01, "laptop", 0.42], [0.1, "mug", 0.42], [0.172, "notebook", 0.34], [0.258, "plant", 0.56], [0.332, "frame", 0.6], [0.396, "succulent", 0.42], [0.462, "books", 0.58]] as const).map(([f, kind, deep]) => ({ kind, x: f * w, y: y(deep), k: kind === "books" || kind === "plant" ? k * 0.92 : k }));
  const PUT = { laptop: putLaptop, mug: putMug, papers: putPapers, pot: putPot, notebook: putNotebook, books: putBooks, frame: putFrame, succulent: putSucculent, plant: putPlantPot };
  const find = (kind: Kind) => list.find((q) => q.kind === kind) ?? list[0];
  for (const { kind, x, y: py, k: size } of list) if (kind === "lamp") putLamp(things, x, py, size, !isShort); else PUT[kind](things, x, py, size);
  return { edge, far, back, front, things, laptop: find("laptop"), lamp: find("lamp"), mug: find("mug"), plant: find("plant"), pose: lampAt(!isShort) };
};

export const CalmDesk: React.FC<SceneFx> = (props) => {
  const { t, isOn, view, id, opacity } = useCalm(props);
  const plan = useMemo(() => planDesk(view), [view]);
  const still = useMemo(() => {
    const [from, to, end] = view.isShort ? (["#F3E8DF", "#F4E9E0", 0.6] as const) : (["#EDDFD3", "#F1E4DA", 0.3] as const);
    return { top: new Sheet().fade(rect(-view.w / 2 - 80, plan.far, view.w + 160, plan.edge - plan.far + (view.isShort ? 0 : 120)), from, to, { a: 0, end }).put(plan.back), things: new Sheet().put(plan.front).put(plan.things) };
  }, [plan, view]);
  if (!isOn) return null;
  const { laptop, lamp, mug, plant, pose, far, edge } = plan;
  const on = soft(t, 24, 100) * (0.965 + 0.035 * Math.sin(t / 52));
  const [hx, hy] = pose.head;
  const nod = pose.turn + Math.sin(t / 140) * 1.2;
  const sun = 0.5 + 0.5 * Math.sin(t / 210 - 1.2);
  const cloud = (i: number) => -210 + ((t * (0.16 + i * 0.05) + i * 150 + 60) % 420);
  const head = `translate(${n1(lamp.x + hx * lamp.k)} ${n1(lamp.y + hy * lamp.k)}) scale(${lamp.k.toFixed(3)}) rotate(${nod.toFixed(3)})`;
  return (
    <Scenery opacity={opacity}>
      <StillPlane t={t} view={view} from={18} sheet={still.top} />
      <Plane t={t} view={view} from={18}>
        <defs><Spot id={`${id}g`} colour="#FFE3A3" a={0.62} /></defs>
        {/* the light of the lamp on the wood, and a soft one round its head */}
        <ellipse cx={n1(lamp.x + (hx + 24) * lamp.k)} cy={n1(edge + (far - edge) * 0.42)} rx={n1(300 * lamp.k)} ry={n1(Math.min(96, (edge - far) * 0.62))} fill={`url(#${id}g)`} opacity={on.toFixed(3)} />
        <circle cx={n1(lamp.x + hx * lamp.k)} cy={n1(lamp.y + (hy + 40) * lamp.k)} r={n1(118 * lamp.k)} fill={`url(#${id}g)`} opacity={(on * 0.7).toFixed(3)} />
      </Plane>
      <StillPlane t={t} view={view} from={30} sheet={still.things} />
      <Plane t={t} view={view} from={30}>
        <defs>
          <Spot id={`${id}s`} colour="#A7B7D0" a={0.85} /><Down id={`${id}c`} from="#FFEBB8" to="#FFF3D4" a={0.42} b={0} /><Down id={`${id}k`} from="#DCE8F8" to="#FBF3EA" />
          <clipPath id={`${id}p`}><path d="M-134 -50L-131.500 -215H131.500L134 -50Z" /></clipPath>
        </defs>
        {/* the picture on the screen: hills at a lake, clouds pass */}
        <g transform={`translate(${n1(laptop.x)} ${n1(laptop.y)}) scale(${laptop.k.toFixed(3)})`}>
          <g clipPath={`url(#${id}p)`}>
            <path d="M-140 -220H140V-45H-140Z" fill={`url(#${id}k)`} /><circle cx="62" cy={(-168 - sun * 9).toFixed(2)} r="15" fill="#FFF0C6" />
            {range(3).map((i) => <path key={i} d="M-34 0Q-36 -10 -24 -11Q-20 -22 -6 -20Q6 -28 15 -16Q30 -17 31 -6Q36 0 28 0Z" transform={`translate(${cloud(i).toFixed(2)} ${-172 + i * 17}) scale(${0.9 - i * 0.16})`} fill="#FFFFFF" opacity="0.9" />)}
            <path d="M-140 -108Q-104 -146 -70 -126T-6 -132T62 -140T140 -112V-45H-140Z" fill="#CFDDEE" /><path d="M-140 -92Q-90 -118 -34 -98T60 -106T140 -92V-45H-140Z" fill="#CFE3D8" /><path d="M-140 -80Q0 -90 140 -80V-45H-140Z" fill="#DCE9F7" />
            <path d={range(5).map((i) => `M${(-96 + i * 44 + Math.sin(t / 60 + i) * 5).toFixed(2)} ${-72 + (i % 3) * 7}h${20 + (i % 2) * 10}`).join("")} stroke="#FFFFFF" strokeWidth="2" />
          </g>
          <path d="M-131 -214H-52L-92 -51H-133.500Z" fill="#FFFFFF" opacity="0.2" />
        </g>
        {/* cone of light, then the head it comes from */}
        <g transform={head}>{[[96, 250], [70, 236], [44, 220]].map(([b, low]) => <path key={b} d={`M-36 42H40L${b + 4} ${low}Q2 ${low + 26} ${-b} ${low}Z`} fill={`url(#${id}c)`} opacity={(on * 0.62).toFixed(3)} />)}<Drawn sheet={HEAD} /></g>
        <Puffs t={t} x={mug.x} y={mug.y - 70 * mug.k} spot={`${id}s`} high={Math.min(120 * mug.k, view.R + mug.y - 72 * mug.k - 22)} size={12 * mug.k} count={7} drift={10} seed="mug" power={0.8} />
        <Plant {...plant} t={t} paper="#F1ECEE" />
      </Plane>
    </Scenery>
  );
};
