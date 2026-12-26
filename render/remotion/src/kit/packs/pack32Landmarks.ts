import type { Spot } from "./pack32Map";
import { box, n2, oval, poly } from "./pack32Tools";

/**
 * Buildings of German cities in metres: x to the right, y up is negative, the foot at 0 0. Heights and widths are the real ones (Cologne
 * Cathedral 157 m, Berlin television tower 368 m, Frauenkirche 98.6 m, Elbphilharmonie 110 m on a 37 m warehouse ...).
 * `outline` = the silhouette from the lower left corner over the roofs to the lower right one; `parts` = what is drawn into it.
 */
export type Part = { d: string; fill?: string; line?: string; width?: number };
export type Building = { outline: readonly Spot[]; fill: string; parts: Part[] };

const LINE = "#16233D";
const P = { stone: "#EBDDC2", stoneDark: "#CDB993", brick: "#C4604A", brickDark: "#9C4233", copper: "#7CC0A4", copperDark: "#539A80", roof: "#D2694F", roofDark: "#A94A36", slate: "#6E7F9E", slateDark: "#4C5C7C", glass: "#BFDAF5", glassDark: "#8EB6E3", glassLight: "#E8F4FF", white: "#FBFAF6", shade: "#D9DDE8", gold: "#F2B632", window: "#2B3E63", warm: "#FFDD8A", yellow: "#F6CF6B", yellowDark: "#D9A93E", red: "#DD3B3F" } as const;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** A row of boxes from x on, `each` metres apart. */
const row = (n: number, x: number, y: number, each: number, w: number, h: number) => range(n).map((i) => box(x + i * each, y, w, h)).join("");
/** A row of windows with a round head. */
const arches = (n: number, x: number, y: number, each: number, w: number, h: number) => range(n).map((i) => `M${n2(x + i * each)} ${n2(y)}v${n2(-h + w / 2)}a${n2(w / 2)} ${n2(w / 2)} 0 0 1 ${n2(w)} 0v${n2(h - w / 2)}Z`).join("");
/** Pointed windows. */
const lancets = (n: number, x: number, y: number, each: number, w: number, h: number) => range(n).map((i) => { const a = x + i * each; return `M${n2(a)} ${n2(y)}V${n2(y - h * 0.7)}Q${n2(a)} ${n2(y - h * 0.9)} ${n2(a + w / 2)} ${n2(y - h)}Q${n2(a + w)} ${n2(y - h * 0.9)} ${n2(a + w)} ${n2(y - h * 0.7)}V${n2(y)}Z`; }).join("");
/** Points of an arc between two angles in degrees (0 = right, 90 = up). */
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, n = 10): Spot[] => range(n + 1).map((i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + Math.cos(a) * rx, y - Math.sin(a) * ry] as const; });
const mirror = (points: readonly Spot[], x: number): Spot[] => [...points].reverse().map(([a, b]) => [2 * x - a, b] as const);
/** A silhouette with two equal halves: only the left one is given. */
const twin = (left: readonly Spot[], x = 0): Spot[] => [...left, ...mirror(left, x)];

/* ------------------------------------------------------------------ Hamburg */
/** The Elbe Philharmonic Hall: a brick warehouse, a gap, a body of glass, a roof like waves of the sea. */
const wave = (from: Spot, to: Spot, deep: number, n = 8): Spot[] => range(n).map((i) => { const u = i / n; return [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + deep * 4 * u * (1 - u)] as const; });
const PEAKS: Spot[] = [[-60, -110], [-26, -93], [14, -90], [58, -84]];
const elbphilharmonie: Building = {
  outline: [[-60, 0], [-60, -37], [-57, -37], [-57, -42], [-60, -42], ...PEAKS.slice(1).flatMap((to, i) => wave(PEAKS[i], to, 11 - i)), PEAKS[3], [58, -42], [55, -42], [55, -37], [58, -37], [58, 0]],
  fill: P.glass,
  parts: [
    { d: poly([[20, -42], ...wave([20, -87], [58, -84], 8), [58, -84], [58, -42]]), fill: P.glassDark },
    { d: range(13).map((i) => `M${-53 + i * 9} -43V${-[96, 88, 86, 87, 82, 79, 81, 86, 79, 76, 76, 78, 80][i]}`).join("") + [-52, -62, -72].map((y) => `M-59 ${y}H57`).join(""), line: "#8AAFD8", width: 1.6 },
    { d: range(22).map((i) => { const [x, y] = [-52 + ((i * 41) % 106), -47 - ((i * 17) % 34)]; return `M${x} ${y}q3 -4 6 0Z`; }).join(""), fill: P.white },
    { d: range(9).map((i) => box(-50 + ((i * 53) % 100), -50 - ((i * 23) % 28), 3.4, 4)).join(""), fill: P.warm },
    { d: box(-57, -42, 112, 5), fill: P.window },
    { d: box(-60, -37, 118, 37), fill: P.brick }, { d: box(28, -37, 30, 37), fill: P.brickDark },
    { d: [0, 1, 2, 3].map((r) => row(15, -55.5, -32 + r * 7.6, 7.7, 2.4, 3.6)).join(""), fill: P.window },
    { d: "M-60 -37H58", line: LINE, width: 3 },
  ],
};
/** St Michaelis, "the Michel": brick, a copper tower with an open ring of columns. */
const MICHEL_TOP: Spot[] = [[-14, -58], [-11, -62], [-11, -78], [-12.5, -80], [-9.5, -84], [-9.5, -99], [-11, -101], [-8.5, -108], [-4, -111], [-3.5, -117], [-1, -120], [-0.7, -132]];
const michel: Building = {
  outline: [[-14, 0], ...twin(MICHEL_TOP), [14, -30], [20, -42], [58, -42], [63, -28], [63, 0]],
  fill: P.brick,
  parts: [
    { d: poly([[14, -30], [20, -42], [58, -42], [63, -28]]), fill: P.copper }, { d: "M26 -42V-30M34 -42V-30M42 -42V-30M50 -42V-30", line: P.copperDark, width: 1.6 },
    { d: box(3, -58, 11, 58) + box(52, -28, 11, 28), fill: P.brickDark },
    { d: arches(4, 20, -6, 10.5, 5, 18), fill: P.glassLight, line: LINE, width: 1.4 },
    { d: poly(twin(MICHEL_TOP)), fill: P.copper },
    { d: poly([[4, -60], [11, -62], [11, -78], [12.5, -80], [9.5, -84], [9.5, -99], [11, -101], [8.5, -108], [4, -111], [3, -100], [4, -84]]), fill: P.copperDark },
    { d: row(4, -7.5, -98, 4.3, 2.2, 13), fill: P.window },
    { d: oval(0, -70, 6.2), fill: P.white, line: LINE, width: 2 }, { d: "M0 -70V-74.5M0 -70L3 -68.5", line: LINE, width: 1.8 },
    { d: arches(2, -9, -36, 11, 6, 15) + arches(1, -3.5, 0, 1, 7, 14), fill: P.window }, { d: "M-14 -58H14M-14 -28H14", line: P.white, width: 2.4 },
  ],
};
const hamburgRathaus: Building = {
  outline: twin([[-55, 0], [-55, -26], [-52, -30], [-48, -46], [-44, -46], [-10, -46], [-8, -48], [-8, -74], [-6, -78], [-6, -86], [-2, -92], [-1, -102], [-0.4, -112]]),
  fill: P.stone,
  parts: [
    { d: poly([[-52, -30], [-48, -46], [-8, -46], [-8, -30]]) + poly([[52, -30], [48, -46], [8, -46], [8, -30]]), fill: P.copper },
    { d: poly([[-6, -78], [-6, -86], [-2, -92], [-1, -102], [0, -112], [1, -102], [2, -92], [6, -86], [6, -78]]), fill: P.copper }, { d: poly([[1, -78], [1, -110], [2, -92], [6, -86], [6, -78]]), fill: P.copperDark },
    { d: box(3, -74, 5, 74) + box(48, -26, 7, 26), fill: P.stoneDark },
    { d: row(6, -50, -24, 6.8, 3.2, 7) + row(6, 13, -24, 6.8, 3.2, 7) + row(6, -50, -12, 6.8, 3.2, 8) + row(6, 13, -12, 6.8, 3.2, 8), fill: P.window },
    { d: [-42, -28, 18, 32].map((x) => `M${x} -30l5 -9l5 9Z`).join(""), fill: P.stone, line: LINE, width: 1.4 },
    { d: oval(0, -64, 4.5), fill: P.white, line: LINE, width: 1.6 }, { d: lancets(1, -3, -34, 1, 6, 16) + arches(1, -4, 0, 1, 8, 16), fill: P.window },
  ],
};
/** Warehouses of the Speicherstadt: stepped brick gables with a loading beam. */
const gable = (x: number, w: number, h: number): Spot[] => [[x, -h], [x + w * 0.16, -h], [x + w * 0.16, -h - 6], [x + w * 0.32, -h - 6], [x + w * 0.32, -h - 12], [x + w * 0.42, -h - 12], [x + w * 0.5, -h - 17], [x + w * 0.58, -h - 12], [x + w * 0.68, -h - 12], [x + w * 0.68, -h - 6], [x + w * 0.84, -h - 6], [x + w * 0.84, -h], [x + w, -h]];
const speicher: Building = {
  outline: [[-50, 0], ...gable(-50, 28, 30), [-22, -34], [-19, -40], [17, -40], [20, -34], ...gable(20, 30, 32), [50, 0]],
  fill: P.brick,
  parts: [
    { d: poly([[-22, -32], [-19, -40], [17, -40], [20, -32]]), fill: P.copper }, { d: box(-22, -32, 42, 32), fill: "#B4523F" }, { d: box(42, -32, 8, 32) + box(-28, -30, 6, 30), fill: P.brickDark },
    { d: [0, 1, 2, 3].map((r) => arches(2, -45, -3 - r * 7.3, 12.5, 4, 5) + arches(4, -18, -3 - r * 7.3, 9.8, 4.5, 5) + arches(3, 24, -3 - r * 7.3, 8.5, 4, 5)).join(""), fill: P.window },
    { d: "M-36 -42V-26M35 -44V-28", line: LINE, width: 1.8 }, { d: "M-22 -32H20", line: P.white, width: 2 },
  ],
};
/** What is left of St Nikolai: one black gothic spire. */
const nikolai: Building = {
  outline: twin([[-11, 0], [-11, -70], [-9, -74], [-8.5, -86], [-6, -92], [-3, -118], [-1.5, -130], [-0.5, -147]]),
  fill: "#7D859A",
  parts: [{ d: poly([[2, 0], [2, -140], [3, -118], [6, -92], [8.5, -86], [9, -74], [11, -70], [11, 0]]), fill: "#5C657D" }, { d: lancets(1, -4, -44, 1, 8, 22) + lancets(1, -4, -8, 1, 8, 24) + lancets(1, -2.5, -76, 1, 5, 12), fill: P.window }, { d: "M-11 -70H11M-8 -88H8M-4.5 -106H4.5M-11 -38H11", line: "#B7BDCC", width: 2 }],
};

/* ------------------------------------------------------------------ Berlin */
/** The television tower: the ball has a diameter of 32 m and hangs 200 m high, the mast has red and white bands. */
const tvTower: Building = {
  outline: twin([[-16, 0], [-10, -14], [-7.5, -40], [-5.5, -120], [-4.7, -199], ...arc(0, -216, 16, 16, 245, 105, 12), [-6, -238], [-5, -250], [-3, -252], [-2.2, -300], [-1, -302], [-0.7, -368]]),
  fill: P.white,
  parts: [
    { d: poly([[2, 0], [1.5, -40], [1, -200], [4.7, -199], [5.5, -120], [7.5, -40], [10, -14], [16, 0]]), fill: P.shade },
    { d: oval(0, -216, 16), fill: "#AEB9CB", line: LINE, width: 2.6 }, { d: poly(arc(3, -216, 13, 15.5, -80, 80)), fill: "#8492AC" }, { d: poly([...arc(0, -216, 16, 16, 190, 170, 3), ...arc(0, -216, 16, 16, 10, -10, 3)]), fill: P.window },
    { d: row(6, -13.5, -217.5, 4.8, 2.6, 3), fill: P.warm }, { d: "M-10 -226Q-6 -230 -1 -230.5", line: P.white, width: 2.6 }, { d: "M-7 -205L7 -227M7 -205L-7 -227", line: "#D5DCE8", width: 1.2 },
    { d: "M-6 -238H6M-5.5 -243H5.5", line: LINE, width: 1.6 }, { d: [256, 272, 288, 306, 324, 342].map((y) => box(-2.4, -y - 8, 4.8, 8)).join(""), fill: P.red },
  ],
};
/** The Brandenburg Gate, 65 m wide with its lodges and 26 m high; the chariot in green copper. */
const brandenburgerTor: Building = {
  outline: twin([[-46, 0], [-46, -9], [-38.5, -12.5], [-31, -9], [-31, -16.5], [-32, -17], [-32, -20], [-22, -20], [-22, -22.5], [-9, -22.5], [-9, -24.5], [-6, -24.5], [-6, -29], [-3, -30.5], [-0.5, -32]]),
  fill: P.stone,
  parts: [
    { d: box(-29, -15, 58, 15), fill: "#7D6B4A" }, { d: range(6).map((i) => box(-30.5 + i * 11.5, -15.5, 3.6, 15.5)).join("") + row(4, -45, -8, 4.2, 1.7, 8) + row(4, 31, -8, 4.2, 1.7, 8), fill: P.white, line: LINE, width: 1.6 },
    { d: range(6).map((i) => box(-28.2 + i * 11.5, -15, 1.3, 15)).join("") + box(22, -20, 10, 3), fill: P.stoneDark },
    { d: "M-32 -17H32M-31 -16H31", line: LINE, width: 1.8 }, { d: row(13, -29.5, -19.6, 4.7, 1.5, 2.2), fill: P.stoneDark }, { d: box(-6, -24.5, 12, 2), fill: P.stoneDark },
    { d: "M-6 -24.5V-28Q-5.5 -30 -4 -29.5L-3 -24.5ZM-3 -24.5V-29Q-2 -31 -0.5 -30L0 -24.5ZM0 -24.5L0.5 -30Q2 -31 3 -29V-24.5ZM3 -24.5L4 -29.5Q5.5 -30 6 -28V-24.5Z", fill: P.copper, line: LINE, width: 1.6 },
  ],
};
const berlinerDom: Building = {
  outline: twin([[-52, 0], [-52, -34], [-50, -36], [-49, -46], ...arc(-43, -48, 6, 8, 180, 100, 4), [-43, -60], ...arc(-43, -48, 6, 8, 80, 0, 4), [-36, -46], [-34, -36], [-20, -38], [-18, -52], ...arc(0, -56, 18, 22, 180, 102, 8), [-4, -80], [-3.5, -87], [-1.2, -90], [-0.5, -98]]),
  fill: P.stone,
  parts: [
    { d: [-43, 43].map((x) => poly(arc(x, -47, 6.5, 9, 180, 0, 8))).join("") + poly(arc(0, -55, 18.5, 23, 180, 0, 14)) + box(-3.5, -87, 7, 8), fill: P.copper },
    { d: poly([...arc(2, -55, 16.5, 23, 78, 0, 8), [6, -55]]) + poly([...arc(44, -47, 5.5, 9, 80, 0, 4), [44, -47]]), fill: P.copperDark },
    { d: [-12, -6, 0, 6, 12].map((x) => `M${x} -55Q${x * 0.9} -70 ${x * 0.3} -78`).join(""), line: P.copperDark, width: 1.4 },
    { d: box(36, -34, 16, 34) + box(12, -52, 7, 15), fill: P.stoneDark }, { d: arches(5, -14, -41, 6, 3.5, 9) + arches(3, -48, -6, 6, 3.5, 11) + arches(3, 33, -6, 6, 3.5, 11) + arches(3, -48, -22, 6, 3.5, 9) + arches(3, 33, -22, 6, 3.5, 9), fill: P.window },
    { d: "M-13 0V-20A13 13 0 0 1 13 -20V0Z", fill: "#8D7B58", line: LINE, width: 2 }, { d: row(6, -27, -31, 10.5, 2.6, 31), fill: P.white }, { d: "M-52 -34H52", line: LINE, width: 2 }, { d: "M0 -98V-90M-2 -95.5H2", line: P.gold, width: 2 },
  ],
};
/** The Reichstag: four corner towers, a portico, the glass dome with its ramps. */
const reichstag: Building = {
  outline: twin([[-68, 0], [-68, -37], [-54, -37], [-54, -27], [-20, -27], ...arc(0, -27, 19, 21, 180, 92, 8)]),
  fill: P.stone,
  parts: [
    { d: poly(arc(0, -27, 19, 21, 180, 0, 16)), fill: P.glass, line: LINE, width: 2 }, { d: "M-17.5 -35Q0 -39 17.5 -35M-13 -42Q0 -45 13 -42M-9 -27Q-8 -42 0 -48Q8 -42 9 -27", line: "#7FA8D6", width: 1.6 }, { d: "M0 -47L-4 -28H4Z", fill: P.glassLight },
    { d: box(58, -37, 10, 37) + box(-58, -27, 3, 27), fill: P.stoneDark }, { d: poly([[-15, -24], [0, -31], [15, -24]]), fill: P.stone, line: LINE, width: 1.8 }, { d: box(-14, -23, 28, 23), fill: "#8D7B58" }, { d: row(6, -14, -23, 5.2, 2.2, 23), fill: P.white },
    { d: arches(4, -50, -4, 8.5, 4.2, 14) + arches(4, 20, -4, 8.5, 4.2, 14) + arches(1, -63, -6, 1, 5, 20) + arches(1, 58.5, -6, 1, 5, 20), fill: P.window }, { d: "M-68 -31H-54M54 -31H68M-54 -23H-16M16 -23H54", line: P.stoneDark, width: 2 },
  ],
};
const rotesRathaus: Building = {
  outline: twin([[-49, 0], [-49, -30], [-46, -30], [-46, -27], [-7, -27], [-7, -56], [-8, -58], [-8, -66], [-5.5, -67], [-5.5, -74], [-0.4, -75], [-0.4, -92]]),
  fill: P.brick,
  parts: [{ d: box(2, -66, 6, 66) + box(42, -30, 7, 30), fill: P.brickDark }, { d: arches(5, -44, -14, 7.2, 4, 10) + arches(5, 11, -14, 7.2, 4, 10) + arches(5, -44, -2, 7.2, 4, 9) + arches(5, 11, -2, 7.2, 4, 9), fill: P.window }, { d: arches(1, -3.5, 0, 1, 7, 15) + arches(2, -5, -36, 5.5, 3.6, 13), fill: P.window }, { d: oval(0, -61.5, 3.6), fill: P.white, line: LINE, width: 1.6 }, { d: "M-46 -26H-7M7 -26H46M-7 -54H7", line: "#E6A491", width: 2 }],
};

/* ------------------------------------------------------------------ Cologne */
/** The cathedral from the south: both towers (157 m), the nave with its flying buttresses, the thin spire over the crossing (109 m), the choir. */
const towerOf = (x: number): Spot[] => twin([[x - 13.5, -58], [x - 13, -92], [x - 11, -103], [x - 10, -96], [x - 9, -108], [x - 6, -122], [x - 3, -140], [x - 0.7, -157]], x);
const dom: Building = {
  outline: [[-72, 0], [-72, -54], ...towerOf(-57), [-42.5, -60], ...towerOf(-28), [-13, -54], [-12, -61], [24, -61], [25.5, -70], [27.3, -109], [29, -70], [30, -61], [58, -61], [66, -46], [70, -44], [72, -30], [76, -26], [77, 0]],
  fill: "#A9AFBF",
  parts: [
    { d: poly([[-13, -44], [-12, -61], [58, -61], [66, -46], [66, -44]]), fill: "#7F8BA3" }, { d: "M-6 -61V-46M4 -61V-46M14 -61V-46M36 -61V-46M46 -61V-46", line: "#6A7690", width: 1.4 },
    { d: box(-54, -92, 11.5, 92) + box(-25, -92, 11, 92) + poly([[-55, -94], [-57, -155], [-51, -122], [-47, -98]]) + poly([[-26, -94], [-28, -155], [-22, -122], [-18, -98]]) + poly([[25.5, -61], [27.3, -106], [29, -70], [30, -61]]), fill: "#868EA5" },
    { d: [-57, -28].map((x) => lancets(2, x - 9.5, -62, 10.5, 6, 28) + lancets(2, x - 9.5, -30, 10.5, 6, 22) + lancets(1, x - 4, -4, 1, 8, 20) + `M${x - 2} -112l2 -8l2 8l-2 6ZM${x - 1.5} -128l1.5 -7l1.5 7l-1.5 5Z`).join(""), fill: "#4B556F" },
    { d: lancets(8, -8, -24, 9.3, 5, 17) + lancets(8, -8, -3, 9.3, 5, 14), fill: "#4B556F" }, { d: range(9).map((i) => `M${n2(-10.5 + i * 9.3)} 0V-34l1.2 -5l1.2 5V0`).join(""), fill: "#C9CEDA", line: LINE, width: 1.2 },
    { d: "M-72 -34H-13M-72 -58H-13M-13 -44H66M-70 -92H-44M-41 -92H-15", line: "#D5D9E3", width: 2 }, { d: "M-57 -157V-163M-59 -161H-55M-28 -157V-163M-30 -161H-26", line: LINE, width: 1.6 },
  ],
};
const grossMartin: Building = {
  outline: [[-24, 0], [-24, -16], ...arc(-15, -18, 9, 9, 180, 90, 4), [-13, -36], [-12, -58], [-10, -66], [-8, -58], [-7, -56], [0, -84], [7, -56], [8, -58], [10, -66], [12, -58], [13, -36], ...arc(15, -18, 9, 9, 90, 0, 4), [24, -16], [24, 0]],
  fill: P.stone,
  parts: [
    { d: poly([[-7, -50], [0, -84], [7, -50]]) + poly([[-12.5, -56], [-10, -66], [-7.5, -56]]) + poly([[7.5, -56], [10, -66], [12.5, -56]]) + poly(arc(-15, -17, 9, 10, 180, 0)) + poly(arc(15, -17, 9, 10, 180, 0)), fill: P.slate }, { d: poly([[1, -50], [0, -84], [7, -50]]) + poly([[10, -56], [10, -66], [12.5, -56]]), fill: P.slateDark },
    { d: box(5, -50, 8, 50) + box(18, -16, 6, 16), fill: P.stoneDark }, { d: arches(4, -7, -40, 3.8, 2.2, 8) + arches(3, -6, -24, 4.6, 2.8, 10) + arches(1, -11.5, -46, 1, 2.2, 7) + arches(1, 9.3, -46, 1, 2.2, 7) + arches(3, -22, -4, 4.8, 2.4, 9) + arches(3, 10, -4, 4.8, 2.4, 9), fill: P.window }, { d: "M-13 -36H13M-13 -20H13M-24 -16H-13M13 -16H24", line: P.white, width: 1.8 },
  ],
};
/** One of the three crane houses: a tower with a long arm, 62 m high. */
const kranhaus: Building = {
  outline: [[-14, 0], [-14, -62], [48, -62], [48, -37], [42, -37], [42, 0], [38, 0], [38, -37], [6, -37], [6, 0]],
  fill: P.glass,
  parts: [{ d: box(-2, -37, 8, 37) + box(40, -62, 8, 25) + box(-14, -41, 62, 4), fill: P.glassDark }, { d: "M-14 -56H48M-14 -50H48M-14 -44H48M-14 -32H6M-14 -26H6M-14 -20H6M-14 -14H6M-14 -8H6" + range(7).map((i) => `M${-6 + i * 8} -62V-41`).join(""), line: "#6E98CB", width: 1.5 }, { d: box(2, -55, 7, 4.5) + box(26, -49, 7, 4.5) + box(-13, -25, 6, 4.5), fill: P.warm }],
};
/** The Hohenzollern bridge: three steel arches. */
const BOWS = [[-99, 58, 18], [-38, 76, 24], [41, 58, 18]] as const;
const bow = ([x, w, h]: readonly [number, number, number]): Spot[] => arc(x + w / 2, -14, w / 2, h, 180, 0, 12);
const hohenzollern: Building = {
  outline: [[-104, 0], [-104, -20], [-100, -20], ...bow(BOWS[0]), ...bow(BOWS[1]), ...bow(BOWS[2]), [100, -20], [104, -20], [104, 0], [98, 0], [98, -9], [43, -9], [42, 0], [37, 0], [36, -9], [-36, -9], [-37, 0], [-42, 0], [-43, -9], [-98, -9], [-98, 0]],
  fill: "#DCEBE6",
  parts: [{ d: box(-100, -14, 200, 5), fill: "#4F8F7C" }, { d: BOWS.map(([x, w, h]) => range(9).map((i) => { const u = (i + 1) / 10; return `M${n2(x + w * u)} -14V${n2(-14 - h * Math.sqrt(1 - (2 * u - 1) ** 2))}`; }).join("")).join(""), line: "#4F8F7C", width: 2.6 }, { d: [-104, 100].map((x) => box(x, -20, 4, 20)).join("") + [-42, 37].map((x) => box(x, -9, 5, 9)).join(""), fill: P.stoneDark }],
};
/** Narrow old town houses in all colours. */
const altstadt: Building = {
  outline: [[-40, 0], [-40, -22], [-32, -33], [-24, -22], [-24, -26], [-15, -38], [-6, -26], [-6, -20], [2, -31], [10, -20], [10, -27], [18, -38], [26, -27], [26, -22], [33, -32], [40, -22], [40, 0]],
  fill: "#F2C6A0",
  parts: [{ d: poly([[-24, 0], [-24, -26], [-15, -38], [-6, -26], [-6, 0]]), fill: "#8FB8EC", line: LINE, width: 1.8 }, { d: poly([[-6, 0], [-6, -20], [2, -31], [10, -20], [10, 0]]), fill: "#F7E3B0", line: LINE, width: 1.8 }, { d: poly([[10, 0], [10, -27], [18, -38], [26, -27], [26, 0]]), fill: "#E98C78", line: LINE, width: 1.8 }, { d: [0, 1, 2].map((r) => row(2, -37, -20 + r * 6.5, 6, 2.8, 4) + row(2, -20.5, -24 + r * 7, 7.5, 3, 4.5) + row(2, -2.5, -18.5 + r * 6, 6, 2.8, 3.8) + row(2, 13.5, -25 + r * 7.5, 6.5, 3, 4.5) + row(2, 28.5, -20 + r * 6.5, 6, 2.8, 4)).join("") + oval(-32, -26, 1.3) + oval(-15, -30, 1.5) + oval(2, -24.5, 1.3) + oval(18, -31, 1.5) + oval(33, -26, 1.3), fill: P.window }],
};
/** A television tower: a shaft of concrete, a basket, a mast. */
const mast = (shaft: number, deck: readonly Spot[], top: number): Spot[] => twin([[-shaft * 1.5, 0], [-shaft, -30], ...deck, [-2.2, deck[deck.length - 1][1] - 6], [-1.5, -top + 30], [-0.6, -top]]);
/** The telecommunications tower Colonius, 266 m. */
const colonius: Building = {
  outline: mast(6, [[-4.5, -150], [-15, -156], [-19, -160], [-19, -168], [-13, -170], [-13, -178], [-6, -180], [-5, -192]], 266),
  fill: P.shade,
  parts: [{ d: box(0.5, -150, 4, 150) + poly([[4, -152], [15, -156], [19, -160], [19, -168], [13, -170], [13, -178], [4, -180]]), fill: "#AEB9CB" }, { d: box(-19, -166, 38, 4) + box(-13, -176.5, 26, 3.5), fill: P.window }, { d: [204, 220, 236, 252].map((y) => box(-2.2, -y - 8, 4.4, 8)).join(""), fill: P.red }],
};

/* ------------------------------------------------------------------ Munich */
/** Frauenkirche: two brick towers (98.6 m) with copper domes, one very big roof. */
const onion = (x: number): Spot[] => twin([[x - 7, -74], [x - 7.5, -76], [x - 7.5, -79], ...arc(x, -82, 7.5, 10, 190, 100, 6), [x - 1.5, -93], [x - 0.5, -98.6]], x);
const TWO = [-25, -6];
const frauenkirche: Building = {
  outline: [[-32, 0], ...onion(-25), [-18, -44], [-13, -52], ...onion(-6), [1, -56], [60, -56], [66, -44], [72, -30], [72, 0]],
  fill: P.brick,
  parts: [
    { d: poly([[1, -32], [1, -56], [60, -56], [66, -44], [73, -30], [1, -30]]), fill: P.roof }, { d: "M10 -56V-32M22 -56V-32M34 -56V-32M46 -56V-32M58 -56L62 -32", line: P.roofDark, width: 1.5 }, { d: lancets(6, 7, -4, 10.5, 5, 23), fill: P.glassLight, line: LINE, width: 1.4 }, { d: range(7).map((i) => box(2.5 + i * 10.5, -30, 2, 30)).join(""), fill: P.brickDark },
    { d: TWO.map((x) => box(x + 2, -76, 5, 76)).join(""), fill: P.brickDark }, { d: TWO.map((x) => poly([...arc(x, -81, 7.5, 11, 190, 100, 6), [x - 1.5, -93], [x, -98], [x + 1.5, -93], ...arc(x, -81, 7.5, 11, 80, -10, 6)])).join(""), fill: P.copper, line: LINE, width: 1.6 }, { d: TWO.map((x) => poly([...arc(x + 1, -81, 6, 11, 80, -10, 6), [x + 2, -79]])).join(""), fill: P.copperDark },
    { d: TWO.map((x) => lancets(1, x - 3, -62, 1, 6, 10) + lancets(1, x - 2, -36, 1, 4, 12) + lancets(1, x - 2, -16, 1, 4, 12)).join(""), fill: P.window }, { d: TWO.map((x) => oval(x, -54, 3.6)).join(""), fill: P.white, line: LINE, width: 1.4 }, { d: "M-32 -74H-18M-13 -74H1", line: P.stone, width: 2.2 }, { d: TWO.map((x) => oval(x, -99, 1.2)).join(""), fill: P.gold },
  ],
};
const munichRathaus: Building = {
  outline: twin([[-50, 0], [-50, -27], [-47, -34], [-44, -27], [-36, -36], [-28, -27], [-20, -38], [-12, -27], [-8, -30], [-8, -58], [-9, -60], [-8, -66], [-5, -66], [-3, -74], [-0.5, -85]]),
  fill: "#D9C9A8",
  parts: [{ d: box(2, -58, 6, 58) + box(43, -27, 7, 27), fill: "#B9A47C" }, { d: lancets(6, -47, -14, 6.3, 3.4, 11) + lancets(6, 11.5, -14, 6.3, 3.4, 11) + lancets(6, -47, -1, 6.3, 3.8, 9) + lancets(6, 11.5, -1, 6.3, 3.8, 9) + lancets(2, -6, -45, 7, 4, 11), fill: P.window }, { d: poly([[-5, -66], [-3, -74], [0, -85], [3, -74], [5, -66]]), fill: P.copper }, { d: oval(0, -61.5, 3.6), fill: P.white, line: LINE, width: 1.5 }, { d: "M-6 -20H6V-34Q0 -39 -6 -34Z", fill: P.copperDark, line: LINE, width: 1.5 }, { d: oval(-2.5, -25, 1.3) + oval(2.5, -25, 1.3) + oval(0, -31, 1.3), fill: P.gold }, { d: "M-50 -13H-8M8 -13H50M-50 -26H-8M8 -26H50", line: "#F3E9D2", width: 1.8 }],
};
/** The Olympic tower, 291 m, with its basket at 182 m. */
const olympiaturm: Building = {
  outline: mast(6, [[-4.8, -146], [-5, -174], [-13, -178], [-14, -182], [-14, -190], [-11, -192], [-11, -198], [-6, -200], [-5, -214]], 291),
  fill: P.shade,
  parts: [{ d: box(0.5, -174, 4.3, 174) + poly([[4, -174], [13, -178], [14, -182], [14, -190], [11, -192], [11, -198], [4, -200]]), fill: "#AEB9CB" }, { d: box(-14, -188, 28, 4) + box(-11, -197, 22, 3.2), fill: P.window }, { d: [228, 246, 264].map((y) => box(-2.2, -y - 9, 4.4, 9)).join(""), fill: P.red }],
};
/** Theatinerkirche: yellow, two towers and a dome. */
const theatiner: Building = {
  outline: twin([[-26, 0], [-26, -48], [-25, -50], [-25, -56], ...arc(-20, -58, 5, 5, 180, 100, 3), [-20, -66], ...arc(-20, -58, 5, 5, 80, 0, 3), [-15, -56], [-15, -50], [-14, -40], [-8, -44], [-7, -50], ...arc(0, -52, 9, 11, 180, 100, 5), [-1.5, -67], [-0.4, -71]]),
  fill: P.yellow,
  parts: [{ d: poly(arc(0, -51, 9.5, 12, 180, 0)) + [-20, 20].map((x) => poly(arc(x, -57, 5.5, 6, 180, 0, 6))).join(""), fill: P.copper }, { d: box(20, -50, 6, 50) + box(6, -40, 8, 40) + box(-19, -50, 5, 50), fill: P.yellowDark }, { d: poly([[-14, -30], [0, -41], [14, -30]]), fill: P.white, line: LINE, width: 1.6 }, { d: arches(3, -11, -14, 8.5, 4.5, 12) + arches(1, -3, 0, 1, 6, 11) + arches(1, -22.5, -30, 1, 4.5, 11) + arches(1, 18, -30, 1, 4.5, 11) + arches(1, -22.5, -8, 1, 4.5, 11) + arches(1, 18, -8, 1, 4.5, 11), fill: P.window }, { d: "M-26 -48H-14M14 -48H26M-26 -30H26M-26 -13H-14", line: P.white, width: 2 }],
};
/** The tent roof of the Olympic park: acrylic glass between masts. */
const tent = ([ax, ay]: Spot, [bx, by]: Spot, low: number, n = 8): Spot[] => range(n).map((i) => { const u = i / n; const v = 1 - u; return [v * v * ax + 2 * v * u * ((ax + bx) / 2) + u * u * bx, v * v * ay + 2 * v * u * low + u * u * by] as const; });
const TENT: Spot[] = [[-78, -8], [-50, -44], [-14, -54], [24, -50], [56, -38], [80, -6]];
const olympiadach: Building = {
  outline: [[-80, 0], ...TENT.slice(1).flatMap((to, i) => tent(TENT[i], to, [-10, -16, -16, -12, -6][i])), TENT[5], [82, 0]],
  fill: "#D6E9F7",
  parts: [{ d: poly([...tent([-14, -54], [24, -50], -16), [24, -50], [14, 0], [-22, 0]]), fill: "#B4D3EC" }, { d: TENT.slice(1, 5).map(([x, y]) => `M${x} ${y}L${x - 14} 0M${x} ${y}L${x + 12} 0M${x} ${y}L${x - 3} 0`).join("") + "M-68 -12Q-30 -30 0 -22T74 -8", line: "#86AECF", width: 1.5 }, { d: TENT.slice(1, 5).map(([x, y]) => `M${x} ${y - 5}L${x + 3} 0`).join(""), line: LINE, width: 3 }],
};
const alterPeter: Building = {
  outline: [[-8, 0], ...twin([[-8, -58], [-9, -60], [-9, -63], [-6, -65], [-6, -73], [-4, -76], [-1.5, -80], [-0.5, -91]]), [8, -28], [38, -28], [44, -14], [44, 0]],
  fill: P.white,
  parts: [{ d: poly([[8, -14], [8, -28], [38, -28], [44, -14]]), fill: P.roof }, { d: box(2, -58, 6, 58), fill: P.shade }, { d: poly([[-6, -65], [-6, -73], [-1.5, -80], [0, -91], [1.5, -80], [6, -73], [6, -65]]), fill: P.copper }, { d: oval(0, -50, 4.2), fill: P.white, line: LINE, width: 1.6 }, { d: arches(1, -2.5, -32, 1, 5, 10) + arches(1, -2.5, -12, 1, 5, 10) + arches(4, 13, -1, 7.5, 3.8, 10), fill: P.window }],
};

/* ------------------------------------------------------------------ Leipzig and the rest of the country (for the map and the balance) */
/** City-Hochhaus Leipzig, 142 m, like an open book. */
const cityHochhaus: Building = {
  outline: [[-17, 0], [-17, -128], [-13, -142], [-9, -132], [6, -120], [14, -128], [18, -128], [18, 0]],
  fill: P.shade,
  parts: [{ d: poly([[2, 0], [2, -122], [6, -120], [14, -128], [18, -128], [18, 0]]), fill: "#AEB9CB" }, { d: range(14).map((i) => `M-17 ${-8 - i * 8.5}H18`).join(""), line: "#8492AC", width: 1.3 }],
};
const leipzigRathaus: Building = {
  outline: twin([[-48, 0], [-48, -26], [-42, -42], [-36, -26], [-30, -30], [-12, -30], [-10, -32], [-10, -76], [-11, -78], [-11, -84], [-7, -90], [-7, -98], [-3, -104], [-0.5, -115]]),
  fill: P.stone,
  parts: [{ d: poly([[-11, -84], [-7, -90], [-7, -98], [-3, -104], [0, -115], [3, -104], [7, -98], [7, -90], [11, -84]]) + poly([[-48, -26], [-42, -42], [-36, -26]]) + poly([[48, -26], [42, -42], [36, -26]]), fill: P.slate }, { d: box(3, -84, 8, 84) + box(40, -26, 8, 26), fill: P.stoneDark }, { d: row(5, -45, -22, 7, 3, 6) + row(5, 14, -22, 7, 3, 6) + row(5, -45, -11, 7, 3, 7) + row(5, 14, -11, 7, 3, 7) + arches(2, -6, -40, 7, 4, 14), fill: P.window }, { d: oval(0, -70, 5), fill: P.white, line: LINE, width: 1.6 }],
};
/** Frauenkirche Dresden, 91 m: the stone bell. */
const dresden: Building = {
  outline: twin([[-22, 0], [-22, -34], [-21, -46], [-18, -52], [-17, -36], [-15, -38], [-15, -46], [-13, -58], [-9, -66], [-4.5, -69], [-4.5, -80], [-1.5, -84], [-0.5, -91]]),
  fill: "#F0DDB4",
  parts: [{ d: poly([[3, -40], [4, -69], [9, -66], [13, -58], [15, -46], [15, -38]]) + box(14, -36, 8, 36) + poly([[18, -36], [18, -52], [21, -46], [22, -34]]), fill: "#D2B67E" }, { d: arches(1, -4, -8, 1, 8, 24) + arches(1, -13, -8, 1, 4, 20) + arches(1, 9, -8, 1, 4, 20) + arches(2, -3.5, -70, 4.2, 2.6, 8) + arches(3, -9, -46, 7.2, 3, 7), fill: P.window }, { d: "M-22 -34H22M-15 -40H15", line: LINE, width: 1.6 }],
};
/** Frankfurt: a tower with a pyramid, one with a mast, one with a round front. The heights are right, the names are left out. */
const frankfurt: Building = {
  outline: [[-58, 0], [-58, -120], [-50, -120], [-50, -208], [-38, -257], [-26, -208], [-26, -90], [-16, -90], [-16, -200], [-10, -206], [-10, -259], [-7, -259], [-6, -300], [-5, -259], [4, -259], [10, -200], [14, -198], [14, -110], [22, -110], [22, -208], [40, -208], ...arc(40, -190, 16, 18, 90, 0, 4), [56, 0]],
  fill: P.glass,
  parts: [{ d: box(-50, -208, 24, 208), fill: "#D98A74", line: LINE, width: 1.8 }, { d: poly([[-50, -208], [-38, -257], [-26, -208]]), fill: "#B8604B", line: LINE, width: 1.8 }, { d: box(-34, -208, 8, 208), fill: "#B8604B" }, { d: box(-16, -200, 26, 200), fill: P.white, line: LINE, width: 1.8 }, { d: box(2, -200, 12, 200) + box(-58, -120, 8, 120), fill: "#9FB4D3" }, { d: box(44, -196, 12, 196), fill: P.glassDark }, { d: range(17).map((i) => `M-47 ${-14 - i * 11.5}H-37M-13 ${-14 - i * 11}H0M24 ${-14 - i * 11}H44`).join(""), line: "#5E7FB0", width: 2 }],
};
/** The Holstentor in Lübeck. */
const holstentor: Building = {
  outline: twin([[-30, 0], [-30, -24], [-31, -25], [-18, -50], [-6, -26], [-6, -30], [-4, -30], [-4, -33], [-2, -33], [-2, -36]]),
  fill: P.brick,
  parts: [{ d: poly([[-31, -25], [-18, -50], [-5, -25]]) + poly([[5, -25], [18, -50], [31, -25]]), fill: P.slate, line: LINE, width: 1.8 }, { d: box(-12, -24, 6, 24) + box(24, -24, 6, 24), fill: P.brickDark }, { d: arches(3, -27, -14, 6, 3, 7) + arches(3, 11, -14, 6, 3, 7) + arches(3, -27, -3, 6, 3, 7) + arches(3, 11, -3, 6, 3, 7), fill: P.window }, { d: arches(1, -4, 0, 1, 8, 14), fill: "#3A2A2A" }, { d: "M-30 -12.5H-6M6 -12.5H30M-6 -18H6", line: "#F0C4B4", width: 2 }],
};
const lighthouse: Building = {
  outline: twin([[-14, 0], [-14, -9], [-6, -13], [-4.5, -52], [-6.5, -54], [-6.5, -57], [-4, -57], [-4, -65], [-2, -70], [-0.5, -73]]),
  fill: P.white,
  parts: [{ d: poly([[-14, -9], [-6, -14], [6, -14], [14, -9]]) + poly([[-4, -65], [0, -73], [4, -65]]), fill: P.roof }, { d: poly([[-5.7, -20], [5.7, -20], [5.3, -30], [-5.3, -30]]) + poly([[-5, -40], [5, -40], [4.6, -50], [-4.6, -50]]), fill: P.red }, { d: box(-4, -65, 8, 8), fill: P.warm, line: LINE, width: 1.6 }, { d: "M-6.5 -57H6.5", line: LINE, width: 2 }, { d: row(3, -10, -7, 8, 3, 5), fill: P.window }],
};
/** Wartburg: a long hall and a keep on a rock with woods. */
const wartburg: Building = {
  outline: [[-46, 0], [-38, -12], [-30, -18], [-26, -20], [-26, -52], [-28, -52], [-28, -56], [-14, -56], [-14, -52], [-16, -52], [-16, -30], [-12, -38], [14, -38], [18, -30], [22, -38], [34, -30], [34, -20], [42, -10], [50, 0]],
  fill: "#A9C79B",
  parts: [{ d: box(-26, -52, 10, 34) + box(-16, -30, 34, 13) + box(18, -30, 16, 13) + box(-28, -56, 14, 4), fill: P.stone, line: LINE, width: 1.6 }, { d: poly([[-16, -30], [-12, -38], [14, -38], [18, -30]]) + poly([[18, -30], [22, -38], [34, -30]]), fill: P.roof, line: LINE, width: 1.6 }, { d: arches(5, -13, -20, 6, 3, 6) + arches(2, 22, -20, 6, 3, 6) + box(-22.5, -46, 3, 6), fill: P.window }, { d: "M-36 -4l5 -9l5 9ZM-22 0l6 -11l6 11ZM8 -1l6 -11l6 11ZM26 -3l5 -9l5 9Z", fill: "#5E9A6C" }],
};
/** Porta Nigra in Trier. */
const porta: Building = {
  outline: [[-18, 0], [-18, -29], [-6, -29], [-6, -21], [6, -21], [6, -25], [18, -25], [18, 0]],
  fill: "#A79B8B",
  parts: [{ d: box(12, -25, 6, 25) + box(-9, -29, 3, 29), fill: "#83776A" }, { d: arches(2, -5, 0, 5.5, 4.2, 8) + [0, 1, 2].map((r) => arches(3, -16.5, -9 - r * 6.5, 3.6, 2.2, 4.5)).join("") + [0, 1].map((r) => arches(3, 7.2, -9 - r * 6.5, 3.6, 2.2, 4.5) + arches(3, -5, -10 - r * 5.5, 3.5, 2.2, 4)).join(""), fill: "#3E3830" }, { d: "M-18 -8.5H18M-18 -15H18M-18 -22H-6", line: "#CFC5B6", width: 1.6 }],
};
/** A farm house of the Black Forest under its deep hipped roof. */
const blackForest: Building = {
  outline: twin([[-24, 0], [-24, -6], [-29, -8], [-12, -25]]),
  fill: "#B98455",
  parts: [{ d: poly([[-29, -8], [-12, -25], [12, -25], [29, -8], [16, -9], [8, -17], [-8, -17], [-16, -9]]), fill: "#8A5A3A", line: LINE, width: 1.8 }, { d: row(5, -20, -5.5, 8.5, 4, 4) + row(3, -9, -14, 7, 4, 3.5), fill: P.warm, line: LINE, width: 1.2 }, { d: "M-17 -7.5H17", line: P.red, width: 3 }],
};
/** Neuschwanstein on its rock. */
const neuschwanstein: Building = {
  outline: [[-40, 0], [-32, -14], [-27, -20], [-27, -44], [-23, -54], [-19, -44], [-19, -40], [-15, -48], [8, -48], [10, -44], [10, -66], [9, -68], [13, -84], [17, -68], [16, -66], [16, -40], [22, -46], [28, -38], [28, -22], [36, -12], [42, 0]],
  fill: "#B9C2B8",
  parts: [{ d: box(-27, -44, 8, 26) + box(-19, -40, 29, 23) + box(10, -66, 6, 48) + box(16, -38, 12, 21), fill: P.white, line: LINE, width: 1.6 }, { d: box(-22, -44, 3, 26) + box(4, -40, 6, 23) + box(13.5, -66, 2.5, 48) + box(24, -38, 4, 21), fill: P.shade }, { d: poly([[-28, -44], [-23, -55], [-18, -44]]) + poly([[-19, -40], [-15, -48], [8, -48], [10, -40]]) + poly([[8.5, -66], [13, -84], [17.5, -66]]) + poly([[16, -38], [22, -46], [28, -38]]), fill: "#5D7FB5", line: LINE, width: 1.6 }, { d: arches(4, -16, -28, 6.2, 3, 7) + arches(4, -16, -19.5, 6.2, 3, 6) + arches(2, 18, -24, 5, 2.6, 7), fill: P.window }, { d: "M-34 0l6 -13l6 13ZM-18 0l6 -12l6 12ZM14 0l6 -13l6 13ZM28 0l4 -9l4 9Z", fill: "#5E9A6C" }],
};
/** Mountains of the Alps with snow. */
const alps: Building = {
  outline: [[-80, 0], [-62, -26], [-54, -22], [-36, -52], [-26, -40], [-14, -50], [4, -76], [18, -52], [28, -58], [44, -34], [54, -40], [80, 0]],
  fill: "#9DB2D6",
  parts: [{ d: poly([[4, -76], [18, -52], [28, -58], [44, -34], [54, -40], [80, 0], [14, 0], [20, -30], [8, -46]]) + poly([[-36, -52], [-26, -40], [-20, -45], [-30, -18], [-32, -34]]), fill: "#7189B8" }, { d: poly([[4, -76], [18, -52], [12, -56], [8, -50], [2, -58], [-6, -54], [-8, -59]]) + poly([[-36, -52], [-26, -40], [-32, -43], [-36, -38], [-43, -41]]) + poly([[28, -58], [36, -46], [30, -48], [24, -45], [21, -53.5]]), fill: P.white }],
};
const windmill: Building = {
  outline: twin([[-9, 0], [-7, -26], [-5, -33], [-2, -37]]),
  fill: P.brick,
  parts: [{ d: poly([[-7, -26], [-5, -33], [0, -38], [5, -33], [7, -26]]), fill: P.slate }, { d: poly([[2, 0], [2, -26], [7, -26], [9, 0]]), fill: P.brickDark }, { d: arches(1, -2.5, 0, 1, 5, 9) + box(-3, -20, 3.5, 4), fill: P.window }, { d: "M-12 -14H12", line: P.white, width: 3 }],
};

const KNOWN = { elbphilharmonie, michel, hamburgRathaus, speicher, nikolai, tvTower, brandenburgerTor, berlinerDom, reichstag, rotesRathaus, dom, grossMartin, kranhaus, hohenzollern, altstadt, colonius, frauenkirche, munichRathaus, olympiaturm, theatiner, olympiadach, alterPeter, cityHochhaus, leipzigRathaus, dresden, frankfurt, holstentor, lighthouse, wartburg, porta, blackForest, neuschwanstein, alps, windmill };
export type BuildingKey = keyof typeof KNOWN;
export const BUILDINGS: Record<BuildingKey, Building> = KNOWN;
