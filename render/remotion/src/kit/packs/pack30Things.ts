import { n1, oval, poly, range, rect, rnd, scalePath, seg, type Sheet, TONE } from "./pack30Page";

/** Still things that stand in more than one of the calm sceneries. Foot at x y, `k` = size. */

/** A city bicycle leaning on something, 100 wide, 62 high: wheels with spokes, mudguards, chain case, rack, basket, bell, lamp. */
export const addBicycle = (sheet: Sheet, x: number, y: number, k: number, frame: string = TONE.blueDark) => {
  const p = (d: string) => scalePath(d, k, x, y);
  const thin = { line: TONE.line, width: 0.7 * k };
  const pipe = { line: frame, width: 2.8 * k };
  const [back, front, hub] = [-31, 31, -20];
  sheet.add(p(oval(0, 1.5, 54, 3.5)), { fill: "#C3CFE1", opacity: 0.55 });
  sheet.add(p([back, front].map((cx) => range(12).map((i) => seg(cx, hub, cx + Math.cos(i * 0.5236) * 17, hub + Math.sin(i * 0.5236) * 17)).join("")).join("")), thin);
  sheet.add(p(oval(back, hub, 18.5) + oval(front, hub, 18.5)), { line: "#8E9DB6", width: 2.6 * k });
  sheet.add(p(`M${back - 21} -17A21 21 0 0 1 ${back + 14} -36M${front - 12} -37.500A21 21 0 0 1 ${front + 20.5} -23`), { line: frame, width: 1.8 * k }); // mudguards
  sheet.add(p(`M${back} ${hub}L-5 -18L24 -48M-5 -18L-11 -50M${back} ${hub}L-10 -43M24 -48L${front} ${hub}M22 -55L24 -48M-9 -42L22.500 -43`), pipe);
  sheet.add(p(`M${back} ${hub - 4}L-5 -22.500V-13.500L${back} ${hub + 4}Z`), { fill: "#DCE4F0", line: TONE.line, width: k });
  sheet.add(p("M-5 -18L-1 -9M-4 -9H3M-5 -18L-9 -27M-12 -27H-6"), { line: "#8E9DB6", width: 1.6 * k });
  sheet.add(p(`M${back - 12} -42H-13M${back - 9} -42L${back} ${hub}`), { line: "#8E9DB6", width: 1.5 * k });
  sheet.add(p("M-21 -53Q-13 -57 -2 -52.500Q-6 -49 -12 -49.500Q-20 -48 -21 -53Z"), { fill: TONE.wood, line: TONE.woodDark, width: k });
  sheet.add(p("M22 -55Q21 -61 13 -60M22 -55L20 -60"), { line: "#8E9DB6", width: 2.1 * k });
  sheet.add(p(oval(13, -60, 2.6, 1.6)), { fill: TONE.wood });
  sheet.add(p("M27 -57H45L42 -43H30Z"), { fill: "#EBDDCF", line: TONE.woodDark, width: k }).add(p("M28 -53H44M29 -48H43.500M32 -57L33.500 -43M36 -57V-43M40 -57L38.500 -43"), { line: TONE.woodDark, width: 0.7 * k });
  sheet.add(p(oval(29.5, -38, 2.6)), { fill: TONE.warm, line: TONE.line, width: 0.8 * k });
  sheet.add(p(oval(back - 13, -39, 1.7)), { fill: TONE.red });
};

/** A park bench seen a little from above: cast feet, three slats to sit on, three to lean on. 130 wide, 56 high. */
export const addBench = (sheet: Sheet, x: number, y: number, k: number) => {
  const p = (d: string) => scalePath(d, k, x, y);
  const iron = { line: "#94A3BC", width: 3 * k };
  sheet.add(p(oval(4, 1, 74, 6)), { fill: "#C3CFE1", opacity: 0.5 });
  sheet.add(p([-52, 52].map((cx) => `M${cx - 5} 0Q${cx - 1} -8 ${cx - 3} -23H${cx + 9}M${cx + 11} 0Q${cx + 7} -8 ${cx + 9} -23M${cx - 3} -23L${cx - 7} -56M${cx - 4} -34H${cx + 9}V-24`).join("")), iron);
  for (const [top, wide, high] of [[-56, 128, 7], [-46.5, 129, 7], [-37, 130, 7]]) sheet.add(p(rect(-wide / 2 - 3, top, wide, high)), { fill: "#E3D2C4", line: TONE.woodDark, width: 1.1 * k });
  sheet.add(p(poly([-66, -27], [66, -27], [70, -18], [-70, -18])), { fill: "#EBDDD1", line: TONE.woodDark, width: 1.1 * k });
  sheet.add(p("M-67 -24H67M-69 -21H69"), { line: TONE.woodDark, width: 0.8 * k });
  sheet.add(p(rect(-70, -18, 140, 4)), { fill: "#D8C4B5", line: TONE.woodDark, width: 1.1 * k });
};

/** An old street lamp, 170 high; returns where its light is. */
export const addLamp = (sheet: Sheet, x: number, y: number, k: number) => {
  const p = (d: string) => scalePath(d, k, x, y);
  const iron = { fill: "#C2CDDF", line: "#94A3BC", width: 1.2 * k };
  sheet.add(p(oval(3, 1, 18, 4)), { fill: "#C3CFE1", opacity: 0.6 });
  sheet.add(p("M-9 0L-7 -8H-5L-3.500 -30H-2.200L-1.800 -128H1.800L2.200 -30H3.500L5 -8H7L9 0Z"), iron);
  sheet.add(p("M-4.500 -32H4.500M-4 -96H4M-3.500 -126H3.500M-14 -120H14"), { line: "#94A3BC", width: 2 * k });
  sheet.add(p("M-6 -129H6L10.500 -154H-10.500Z"), { fill: "#F3F6FB", line: "#94A3BC", width: 1.4 * k });
  sheet.add(p("M-13 -154Q-7 -157 -5 -165H5Q7 -157 13 -154ZM-1.500 -165H1.500V-171H-1.500Z"), iron);
  return { x, y: y - 142 * k };
};

/** Grass blades along the ground: tufts of three. `up(x)` = where the ground is there (y). */
export const tufts = (from: number, to: number, count: number, up: (x: number) => number, seed: string, high = 9) =>
  range(count).map((i) => {
    const x = rnd(`${seed}x${i}`, from, to);
    const y = up(x) + rnd(`${seed}y${i}`, 0, 1);
    const h = high * rnd(`${seed}h${i}`, 0.6, 1.2);
    const foot = `M${n1(x)} ${n1(y)}q`;
    return `${foot}${n1(-h * 0.1)} ${n1(-h * 0.6)} ${n1(-h * 0.45)} ${n1(-h * 0.9)}${foot}${n1(h * 0.1)} ${n1(-h * 0.6)} ${n1(h * 0.08)} ${n1(-h)}${foot}${n1(h * 0.2)} ${n1(-h * 0.5)} ${n1(h * 0.6)} ${n1(-h * 0.7)}`;
  }).join("");
