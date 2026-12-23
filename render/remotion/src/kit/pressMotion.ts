/**
 * A stop-cylinder printing press, one sheet in 108 frames. A crank moves a stepped pinion, the pinion moves the type bed
 * three times as far; the cylinder is geared to the bed only while the bed runs to the right, so paper and type have the
 * same speed where they touch. On the way back the cylinder stands and turns its flat side to the type.
 */
export const SHEET = 108;
export const LOOP = SHEET * 3;
const TAU = Math.PI * 2;
export const R = 96 / TAU; // one turn of the cylinder = the way of the bed
export const AXLE: [number, number] = [100, 128 - R];
export const CRANK = { x: 40, y: 150, r: 16, rod: 60 };
export const PINION_Y = 150;
export const LEN = 44; // length of a sheet
const GRIP = 12; // degrees: the grippers wait this far left of the top
const OPEN = 342; // degrees of turn at which the tapes take the sheet

export const mod = (v: number, n: number) => ((v % n) + n) % n;
const soft = (p: number) => { const k = Math.min(1, Math.max(0, p)); return k * k * k * (10 - 15 * k + 6 * k * k); };

export const crankAt = (f: number) => (f / SHEET) * TAU;
/** Middle of the pinion, from its middle place: a true crank with a rod, a little slower on one side. */
export const pinionAt = (f: number) => { const a = crankAt(f); const h = CRANK.y - PINION_Y + CRANK.r * Math.sin(a); const h0 = CRANK.y - PINION_Y; return -CRANK.r * Math.cos(a) + Math.sqrt(CRANK.rod ** 2 - h * h) - Math.sqrt(CRANK.rod ** 2 - h0 * h0); };
export const bedAt = (f: number) => 3 * pinionAt(f);
/** Turn of the cylinder in degrees within one sheet: rolls with the bed, then stands at 360. */
export const cylinderAt = (f: number) => { const q = mod(f, SHEET); return q < SHEET / 2 ? ((bedAt(q) + 48) / R) * (360 / TAU) : 360; };

const TAKEN = (() => { let [a, b] = [0, SHEET / 2]; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (cylinderAt(m) < OPEN) a = m; else b = m; } return (a + b) / 2; })();
const ARC = (OPEN / 360) * 96;
export const FLIP = 68; // the wooden fork starts to turn
/** How far the front edge of a sheet is on its way: 0 = at the grippers, negative on the board. `f` from -30 on. */
export const frontAt = (f: number) => (f < 0 ? -LEN * 1.12 * (1 - soft((f + 28) / 22)) : f < TAKEN ? (cylinderAt(f) / 360) * 96 : ARC + 46 * (() => { const p = Math.min(1, (f - TAKEN) / (FLIP - TAKEN)); return p * 0.42 + 0.58 * (p * p * (3 - 2 * p)) ; })());

const rad = (d: number) => (d * Math.PI) / 180;
const onCircle = (deg: number, r = R): [number, number] => [AXLE[0] - Math.sin(rad(deg)) * r, AXLE[1] - Math.cos(rad(deg)) * r]; // degrees left of the top
/** A place on the way of the paper, with the direction that points away from the machine side (the printed side). */
export const wayAt = (u: number): { p: [number, number]; n: [number, number] } => {
  if (u <= 0) { const [x, y] = onCircle(GRIP); return { p: [x - u * Math.cos(rad(GRIP)), y + u * Math.sin(rad(GRIP))], n: [-Math.sin(rad(GRIP)), -Math.cos(rad(GRIP))] }; }
  const end = GRIP + OPEN;
  if (u < ARC) { const d = GRIP + (u / 96) * 360; const [x, y] = onCircle(d); return { p: [x, y], n: [-Math.sin(rad(d)), -Math.cos(rad(d))] }; }
  const [x, y] = onCircle(end);
  const q = u - ARC;
  const up = rad(360 - end);
  return { p: [x - q * Math.cos(up), y - q * Math.sin(up)], n: [Math.sin(up), -Math.cos(up)] };
};
export const CONTACT = ((180 - GRIP) / 360) * 96; // way from the grippers to the type
/** Share of the page that has been printed, 0 to 1. */
export const printedAt = (f: number) => Math.min(1, Math.max(0, (frontAt(f) - CONTACT) / LEN));

/** The flyer: angle in degrees it has turned the sheet over, and the bend of the sheet that lags behind. */
export const flyAt = (f: number) => { const p = (f - FLIP) / 22; const turn = 172 * soft(p); const speed = p > 0 && p < 1 ? 30 * p * p * (1 - p) * (1 - p) : 0; return { turn, bend: speed * 5.2 }; };
export const flyerAt = (f: number) => (f < FLIP ? 0 : f < FLIP + 24 ? flyAt(f).turn : 172 * (1 - soft((f - FLIP - 26) / 16)));
/** Swing of the transfer roller: 0 = at the ink duct, 1 = at the drum. */
export const swingAt = (f: number) => { const q = mod(f, SHEET); return soft((q - 20) / 9) - soft((q - 70) / 9); };
export const jerkAt = (f: number) => [0, SHEET / 2].reduce((v, at) => { const q = mod(f - at, SHEET); return v + (q < 30 ? 0.3 * Math.sin(q * 0.8) * Math.exp(-q * 0.12) : 0); }, 0);

/** Ink rollers that touch each other; `dir` = which way they turn while the bed runs to the right. */
export const ROLLERS = [
  { key: "form1", x: 126, y: 123.6, r: 4.4, dir: -1, soft: true },
  { key: "form2", x: 142, y: 123.6, r: 4.4, dir: -1, soft: true },
  { key: "drum1", x: 134, y: 116.2, r: 6.5, dir: 1, soft: false },
  { key: "rider", x: 143.1, y: 110.95, r: 4, dir: -1, soft: true },
  { key: "drum2", x: 152.5, y: 109.3, r: 5.5, dir: 1, soft: false },
];
export const DUCT = { x: 169.5, y: 104, r: 4.5 };
