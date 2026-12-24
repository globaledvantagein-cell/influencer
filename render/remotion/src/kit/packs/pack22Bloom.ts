import { mix, ramp } from "../vfxTools";
import { n1, type Page, type Spot, springAt } from "./pack15Page";

/**
 * An automaton of wheels and cams that opens a flower of enamel round the object, petal by petal.
 *  - All wheels have the same 20 teeth, so every second one turns the other way at the same speed.
 *  - On each wheel sits a cam; a roller lies on top of it, so the height of the rod is the radius of the cam at that angle.
 *  - The two outer cams have three lobes and also move the long rods beside the words, one stroke for every petal: small
 *    strokes, and a ratchet keeps what has been reached.
 */
export const TEETH = 20;
export const PITCH = 28; // radius where two wheels touch
const ROUND = 96; // frames of one turn
const START = 26;
/** Turn of the first wheel in degrees: starts gently (even acceleration for 40 frames), then keeps its speed. */
export const crankAt = (t: number) => { const age = Math.max(0, t - START); return (360 / ROUND) * (age < 40 ? (age * age) / 80 : age - 20); };

export type Shape = "lobes" | "snail" | "pear" | "round";
const BASE = 11;
/** Radius of a cam at an angle (degrees, clockwise from its mark). */
const camRadius = (shape: Shape, angle: number) => {
  const a = ((angle % 360) + 360) % 360;
  if (shape === "lobes") return BASE + 5 * (1 - Math.cos((a * 3 * Math.PI) / 180));
  if (shape === "round") return BASE + 5.5 * (1 - Math.cos((a * Math.PI) / 180));
  if (shape === "pear") return BASE + 12 * Math.sin(Math.PI * Math.min(1, Math.max(0, (a - 70) / 220))) ** 2;
  // snail: rises evenly for a long time, then the roller falls down a short steep step
  return BASE + 12 * (a < 318 ? a / 318 : 0.5 + 0.5 * Math.cos((Math.PI * (a - 318)) / 42));
};
export const camPath = (shape: Shape) => `M${Array.from({ length: 72 }, (_, i) => { const a = (i * 5 * Math.PI) / 180; const r = camRadius(shape, -i * 5); return `${n1(r * Math.sin(a))} ${n1(-r * Math.cos(a))}`; }).join("L")}Z`;
/** Radius of the cam under its roller when the wheel has turned by `turn`; `lift` 0 ... 1. */
export const liftAt = (shape: Shape, turn: number) => { const r = camRadius(shape, turn); return { r, lift: (r - BASE) / (shape === "lobes" ? 10 : shape === "round" ? 11 : 12) }; };
export const gearPath = () => `M${Array.from({ length: TEETH * 4 }, (_, i) => { const a = ((i - 0.5) / (TEETH * 4)) * Math.PI * 2; const r = PITCH + (i % 4 === 0 || i % 4 === 1 ? 2.7 : -3); return `${n1(r * Math.sin(a))} ${n1(-r * Math.cos(a))}`; }).join("L")}Z`;

export type Topping = "tulip" | "butterfly" | "bird" | "daisy";
export type Unit = { x: number; way: number; phase: number; shape: Shape; top: Topping; tone: string; dark: string };
/** One box of wheels: `units` from left to right, `rods` = sides on which a long rod goes up (-1 left, 1 right) and where. */
export type Machine = { x: number; y: number; k: number; units: Unit[]; rods: { side: number; x: number }[]; half: number };
const PLAN: Omit<Unit, "x" | "way" | "phase">[] = [
  { shape: "lobes", top: "bird", tone: "#1F6FEB", dark: "#1554C0" },
  { shape: "snail", top: "tulip", tone: "#E2482D", dark: "#A32A1D" },
  { shape: "pear", top: "daisy", tone: "#FFC53D", dark: "#C98B12" },
  { shape: "round", top: "butterfly", tone: "#8D6BE8", dark: "#5638AE" },
  { shape: "lobes", top: "bird", tone: "#22A05A", dark: "#14703C" },
];
/** Wheels in a row, named by their place in the plan; the teeth of one stand in the gaps of the one before it. */
const unitsOf = (places: number[], first: number): Unit[] => places.map((place, i) => ({ ...PLAN[place], x: (i - (places.length - 1) / 2) * PITCH * 2, way: i % 2 ? -1 : 1, phase: i % 2 ? 180 / TEETH - first : first }));
export const machinesOf = ({ floor, isShort }: Page): Machine[] => {
  if (isShort) return [{ x: 0, y: -6, k: 1.02, units: unitsOf([0, 1, 2, 3, 4], 0), rods: [-1, 1].map((side) => ({ side, x: side * 166 })), half: 146 }];
  const free = floor.edge - floor.words;
  return [-1, 1].map((side) => {
    const units = side < 0 ? unitsOf([1, 0], 0) : unitsOf([4, 3], 60); // the lobes are next to the words, half a stroke apart
    const k = Math.min(1.12, (free - 12) / 172);
    return { x: side * (floor.edge - 66 * k), y: -10, k, units, rods: [{ side: -side, x: -side * 84 }], half: 62 };
  });
};

/* ---------------------------------------------------------------- the big flower */
export type Petal = { a: number; r: number; wide: number; ring: 0 | 1; order: number };
/** Petals in two rings, as fans that leave the side of the words free. */
export const petalsAround = (up: number): Petal[] => {
  const ring = (count: number, spread: number, r: number, wide: number, kind: 0 | 1) => Array.from({ length: count }, (_, i) => { const q = (i / (count - 1)) * 2 - 1; return { a: q * spread, r: r + 27 * Math.sin((Math.abs(q) * spread * Math.PI) / 180) ** 2, wide, ring: kind, order: 0 }; }); // wider than high, as the page allows
  const all = [...ring(8, 106, up, 28, 0), ...ring(7, 92, up - 17, 21, 1)];
  // from below to the top, right and left in turn
  const rank = [...all].sort((p, q) => Math.abs(q.a) - Math.abs(p.a) || q.a - p.a);
  return all.map((petal) => ({ ...petal, order: rank.indexOf(petal) }));
};
const STROKE = ROUND / 6; // both rods together: six strokes a turn, a petal opens at the height of each
export const PETALS = 15;
export const opensAt = (order: number) => START + 28 + order * STROKE;
/** 0 = folded behind the object, 1 = open; springs a little too far. */
export const petalOpen = (order: number, t: number) => springAt(t - opensAt(order), 0.24, 0.13);
/** The ratchet wheel goes on by one tooth with every stroke and stands still in between. */
export const ratchetAt = (t: number) => { const s = Math.max(0, (t - opensAt(0)) / STROKE); const n = Math.min(PETALS, Math.floor(s)); return 9 * (n + (n < PETALS ? ramp(s - n, 0, 0.5) ** 2 : 0)); };
/** Outline of a petal of enamel, foot at the middle of the flower. */
export const petalShape = ({ a, r, wide }: Petal, open: number, [cx, cy]: Spot, grow = 0) => {
  const turn = ((a + (1 - open) * (a < 0 ? 46 : -46)) * Math.PI) / 180;
  const far = r * mix(0.45, 1, open) + grow;
  const w = wide * mix(0.5, 1, Math.min(1.1, open)) + grow;
  const at = (along: number, side: number) => `${n1(cx + Math.sin(turn) * along + Math.cos(turn) * side)} ${n1(cy - Math.cos(turn) * along + Math.sin(turn) * side)}`;
  return { body: `M${at(far * 0.42, -w * 0.3)}C${at(far * 0.62, -w * 1.25)} ${at(far * 0.93, -w * 0.95)} ${at(far, 0)}C${at(far * 0.93, w * 0.95)} ${at(far * 0.62, w * 1.25)} ${at(far * 0.42, w * 0.3)}Z`, half: `M${at(far * 0.42, 0)}L${at(far, 0)}C${at(far * 0.93, w * 0.95)} ${at(far * 0.62, w * 1.25)} ${at(far * 0.42, w * 0.3)}Z`, shine: `M${at(far * 0.66, -w * 0.5)}Q${at(far * 0.82, -w * 0.52)} ${at(far * 0.9, -w * 0.24)}`, vein: `M${at(far * 0.5, 0)}L${at(far * 0.88, 0)}M${at(far * 0.62, 0)}L${at(far * 0.74, w * 0.42)}M${at(far * 0.62, 0)}L${at(far * 0.74, -w * 0.42)}`, rivet: [cx + Math.sin(turn) * far * 0.55, cy - Math.cos(turn) * far * 0.55] as Spot };
};
