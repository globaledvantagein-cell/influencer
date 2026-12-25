/**
 * A brass model of the planets. Nothing here is set by hand: the year runs, and every other planet gets its angle from
 * counted gear teeth on two side axles, so the periods come out right (Mercury 88 days, Venus 225, Mars 687, the moon
 * 29.5 from new moon to new moon). Angles in radians, anticlockwise seen from above, hence negative on the screen.
 */
const TAU = Math.PI * 2;

/** Years per frame at a few moments; between them the pace changes softly. FAST is solved so that year 8 ends at 450. */
export const START = 24;
export const END = 450;
const SLOW = 1 / 360;
const RUN = 1 / 150;
const FAST = (() => { const rest = (60 - START) * RUN * 0.5 + 162 * RUN + 7 * (RUN + SLOW) + 48 * SLOW + 14 * SLOW + 13 * SLOW; return (8 - rest) / (14 + 112 + 13); })();
const PACE: [number, number][] = [[START, 0], [60, RUN], [222, RUN], [236, SLOW], [284, SLOW], [312, FAST], [424, FAST], [END, SLOW]];

export const yearAt = (t: number) => {
  if (t <= START) return 0;
  let sum = 0;
  for (let i = 0; i < PACE.length - 1; i++) {
    const [a, u] = PACE[i];
    const [b, v] = PACE[i + 1];
    const x = Math.min(1, (t - a) / (b - a));
    sum += (b - a) * (u * x + (v - u) * (x ** 3 - x ** 4 / 2)); // integral of a smooth step
    if (t <= b) return sum;
  }
  return sum + (t - END) * SLOW;
};

/** Where the wheels sit: the middle axle and two side axles, seen from above (y towards the viewer). */
const at = (deg: number, r: number) => ({ x: Math.cos((deg * Math.PI) / 180) * r, y: Math.sin((deg * Math.PI) / 180) * r, beta: (deg * Math.PI) / 180 });
export const AXLE_A = at(148, 22);
export const AXLE_B = at(28, 21);

/** Angle of a driven wheel (n2 teeth, lying in direction beta) so that its gaps meet the teeth of the driver (n1). */
const mesh = (driver: number, n1: number, n2: number, beta: number) => beta + Math.PI - ((driver - beta) * n1 - Math.PI) / n2;

export type GearAt = { key: string; x: number; y: number; z: number; n: number; r: number; turn: number; spokes: number };

/** All wheels for one year value. Lowest first: the innermost tube belongs to Mercury and reaches down deepest. */
export const gearsAt = (year: number): GearAt[] => {
  const earth = -year * TAU;
  const a = mesh(earth, 50, 50, AXLE_A.beta);
  const b = mesh(earth, 60, 34, AXLE_B.beta);
  const back = (axle: typeof AXLE_A, turn: number, n1: number, n2: number) => mesh(turn, n1, n2, axle.beta + Math.PI);
  const wheel = (key: string, axle: { x: number; y: number }, z: number, n: number, r: number, turn: number, spokes = 5): GearAt => ({ key, x: axle.x, y: axle.y, z, n, r, turn, spokes });
  const mid = { x: 0, y: 0 };
  return [
    wheel("mercury", mid, 3, 34, 6.3, back(AXLE_B, b, 80, 34), 4), wheel("b80", AXLE_B, 3, 80, 14.7, b, 6),
    wheel("venus", mid, 7, 16, 8.4, back(AXLE_A, a, 26, 16), 4), wheel("a26", AXLE_A, 7, 26, 13.6, a),
    wheel("earth", mid, 11, 50, 11, earth), wheel("a50", AXLE_A, 11, 50, 11, a),
    wheel("earth60", mid, 14, 60, 13.4, earth), wheel("b34", AXLE_B, 14, 34, 7.6, b, 4),
    wheel("a42", AXLE_A, 18, 42, 7.6, a, 4), wheel("mars", mid, 18, 79, 14.4, back(AXLE_A, a, 42, 79), 6),
  ];
};

const still = Object.fromEntries(gearsAt(0).map((g) => [g.key, g.turn]));
const SLACK: Record<string, number> = { mercury: 0.05, venus: 0.035, earth: 0, mars: 0.02 }; // play in the teeth
/** Angle of a planet's arm: what its wheel has turned, less the play in the teeth. */
export const armAt = (key: string, year: number) => { const g = gearsAt(year).find((w) => w.key === key)!; return Math.min(0, g.turn - still[key] + SLACK[key]); };
/** The same without building all wheels: used for the long flower figure. */
const SPEED: Record<string, number> = { mercury: (60 / 34) * (80 / 34), venus: 26 / 16, earth: 1, mars: 42 / 79 };
export const angleOf = (key: string, year: number) => Math.min(0, -year * TAU * SPEED[key] + SLACK[key]);
export const moonAt = (year: number) => -year * TAU * 13.3687 + 2.2;

export const PLANETS = [
  { key: "mercury", orbit: 22, arm: 50, r: 3 },
  { key: "venus", orbit: 40, arm: 44, r: 5 },
  { key: "earth", orbit: 56, arm: 38, r: 5.6 },
  { key: "mars", orbit: 85, arm: 31, r: 4 },
];
export const SUN_Z = 62;
