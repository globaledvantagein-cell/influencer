import { mix, ramp } from "../vfxTools";

/**
 * A square of paper is folded to a crane, step by step as in the book (preliminary base, two petal folds, narrow legs, reverse folds, head,
 * wings) and flies off. Units: half the side of the sheet = 1; x right, y up, z towards us.
 *
 *  - Paper does not stretch, so every fold is a rigid turn round its crease. The two folds in which several creases move together are solved
 *    exactly. Collapse: the back quarter turns by θ round the horizontal line through the middle; the side corner C must stay 1 away from the
 *    two edge middles and √2 from the middle of the sheet, which gives y = −2√2 / (2 + cot²(θ/2)), x = √2 + y, z = y·cot(θ/2).
 *    Petal fold: the tip turns by φ round the hinge; the edge middle M lies in the plane at φ/2, at x = 0.828 / (1 + k²) with
 *    k = tan(22.5°) / cos(φ/2). All lengths of the sheet stay the same to the last digit.
 *  - In the air a wing beats once in 24 frames. The outer half follows a quarter beat later (it is pushed by the air), the body rises while the
 *    wings go down. Between the beats it glides.
 */
type Vec = readonly [number, number, number];
export type Spot = readonly [number, number];
/** A flat piece of the folded paper: corners in space, the same corners on the open sheet, `lift` = order among pieces that touch, `isDouble` = two layers, so no white side shows, `part` = pieces that belong together. */
export type Facet = { at: Vec[]; sheet: Spot[]; lift: number; isDouble?: boolean; part?: string };
export const FOLD = { fall: 0, collapse: 20, petal: 46, petalBack: 53, narrow: 72, legs: 88, head: 104, wings: 110, fly: 128 };
const soft = (k: number) => k * k * k * (10 - 15 * k + 6 * k * k);
export const during = (t: number, from: number, long: number) => soft(ramp(t, from, from + long));

const R2 = Math.SQRT2;
const A = Math.SQRT1_2;
const T = Math.tan(Math.PI / 8); // tan 22.5°, also the distance of the hinge below the middle
const [O, C1, C3, C4]: Spot[] = [[0, 0], [0, -R2], [0, R2], [R2, 0]]; // middle and corners; C1 comes to the front
const [M1, M2, M3, M4]: Spot[] = [[A, -A], [-A, -A], [-A, A], [A, A]]; // middles of the edges
const [P1, P2]: Spot[] = [[T, -T], [-T, -T]]; // ends of the front hinge
const flat = ([x, y]: Spot, z = 0): Vec => [x, y, z];
const mirror = (facet: Facet): Facet => ({ ...facet, at: facet.at.map(([x, y, z]) => [-x, y, z] as const), sheet: facet.sheet.map(([x, y]) => [-x, y] as const) });
const both = (facet: Facet) => [facet, mirror(facet)];
/** Turn round the back: the sheet's upper half is the back of the model. */
const behind = (facet: Facet): Facet => ({ at: facet.at.map(([x, y, z]) => [x, y, -z] as const), sheet: facet.sheet.map(([x, y]) => [x, -y] as const), lift: -facet.lift, isDouble: facet.isDouble, part: facet.part && `${facet.part} behind` });

/** Flat sheet → preliminary base, `turn` = 0 … π. */
const collapsed = (turn: number): Facet[] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const cot = 1 / Math.tan(Math.max(1e-6, turn) / 2);
  const y = (-2 * R2) / (2 + cot * cot);
  const side: Vec = [R2 + y, y, y * cot];
  const back = ([px, py]: Spot): Vec => [px, py * c, -Math.abs(py) * s];
  return [
    { at: [O, M1, C1, M2].map((p) => flat(p)), sheet: [O, M1, C1, M2], lift: 3 },
    { at: [O, M4, C3, M3].map(back), sheet: [O, M4, C3, M3], lift: -3 },
    ...both({ at: [flat(O), flat(M1), side], sheet: [O, M1, C4], lift: 1 }),
    ...both({ at: [flat(O), side, back(M4)], sheet: [O, C4, M4], lift: -1 }),
  ];
};
/** One side of the petal fold, `turn` = 0 … π: flap with its two strips, the triangle it leaves, the front layers of both legs. */
const petal = (turn: number): Facet[] => {
  const k = T / Math.max(1e-6, Math.cos(turn / 2));
  const x = (2 * T) / (1 + k * k);
  const middle: Vec = [x, -T - x * k * Math.cos(turn / 2), x * k * Math.sin(turn / 2)];
  const tip: Vec = [0, -T - Math.cos(turn), Math.sin(turn)];
  const leg: Vec = [0, -R2, 0];
  return [
    { at: [flat(O), flat(P1), flat(P2)], sheet: [O, P1, P2], lift: 3 },
    { at: [tip, flat(P1), flat(P2)], sheet: [C1, P1, P2], lift: 4 },
    ...both({ at: [tip, flat(P1), middle], sheet: [C1, P1, M1], lift: 5 }),
    ...both({ at: [flat(O), flat(P1), leg], sheet: [O, P1, C4], lift: 1 }),
    ...both({ at: [leg, flat(P1), middle], sheet: [C4, P1, M1], lift: 2 }),
  ];
};

/* the bird base with its corners folded to the middle line: the crease runs from the lower tip at 11.25° */
const LEAN = Math.tan(Math.PI / 16);
const on = (y: number): Spot => [LEAN * (y + R2), y];
const K = on(((T - T * T) - LEAN * R2) / (LEAN + T)); // where the crease leaves the edge of the wing
const HINGE = on(-T);
const ROOT = on(-0.27); // wing folds down here
const TIP: Spot = [0, 1 - T];
const FOOT: Spot = [0, -R2];
const BELLY: Spot = [0, -0.64];
/** Where a point of the folded model lies on the open sheet, for the wing strips and the legs. */
const onSheet = (corners: readonly [Spot, Spot, Spot], sheet: readonly [Spot, Spot, Spot]) => ([x, y]: Spot): Spot => {
  const [[ax, ay], [bx, by], [cx, cy]] = corners;
  const all = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / all;
  const v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / all;
  return [sheet[0][0] + u * (sheet[1][0] - sheet[0][0]) + v * (sheet[2][0] - sheet[0][0]), sheet[0][1] + u * (sheet[1][1] - sheet[0][1]) + v * (sheet[2][1] - sheet[0][1])];
};
const wingSheet = onSheet([TIP, P1, [0, -T]], [C1, P1, M1]);
const legSheet = onSheet([FOOT, P1, [0, -T]], [C4, P1, M1]);
/** Turn a point round the crease foot → K by `turn`, towards us. */
const roundCrease = ([x, y]: Spot, turn: number): Vec => {
  const long = Math.hypot(LEAN, 1);
  const [dx, dy] = [LEAN / long, 1 / long];
  const along = (x - FOOT[0]) * dx + (y - FOOT[1]) * dy;
  const [fx, fy] = [FOOT[0] + dx * along, FOOT[1] + dy * along];
  return [fx + (x - fx) * Math.cos(turn), fy + (y - fy) * Math.cos(turn), Math.hypot(x - fx, y - fy) * Math.sin(turn)];
};

type Pose = { corner: number; legs: number; head: number; wing: number; bend: number; puff: number; sway: number };
/** Everything from the bird base on; all angles 0 … their end. `wing` = turn of the wing from upright (90° = level), `bend` = its outer half more. */
const crane = ({ corner, legs, head, wing, bend, puff, sway }: Pose): Facet[] => {
  const front: Facet[] = [];
  const p1 = roundCrease(P1, corner);
  front.push(...both({ at: [flat(K), p1, flat(HINGE)], sheet: [K, P1, HINGE].map(wingSheet), lift: 7 }));
  front.push(...both({ at: [flat(HINGE), p1, flat(FOOT)], sheet: [HINGE, P1, FOOT].map(legSheet), lift: 7 }).filter(() => legs === 0));
  // body: hump, breast and belly, blown up a little at the end
  const heart: Vec = [0, -0.4, 0.17 * puff];
  const bodyLift = 5;
  front.push(...both({ at: [flat(ROOT), flat(HINGE), heart], sheet: [ROOT, HINGE, [0, -0.4] as const].map(wingSheet), lift: bodyLift, part: "body" }));
  front.push({ at: [flat([-ROOT[0], ROOT[1]]), flat(ROOT), heart], sheet: [M2, M1, P1], lift: bodyLift, part: "body" });
  if (legs > 0) front.push(...both({ at: [flat(HINGE), flat(BELLY), heart], sheet: [HINGE, BELLY, [0, -0.4] as const].map(legSheet), lift: bodyLift, part: "body" }));
  // wing: inner and outer half
  const half = 0.52;
  const turned = ([x, y]: Spot): Vec => {
    const way = y - ROOT[1];
    const knee = (TIP[1] - ROOT[1]) * half;
    const inner = Math.min(way, knee);
    const outer = Math.max(0, way - knee);
    return [x, ROOT[1] + inner * Math.cos(wing) + outer * Math.cos(wing + bend), inner * Math.sin(wing) + outer * Math.sin(wing + bend)];
  };
  const kneeY = mix(ROOT[1], TIP[1], half);
  const edgeAt = (y: number): Spot => [mix(K[0], 0, (y - K[1]) / (TIP[1] - K[1])), y];
  const wingPieces: Spot[][] = [[[0, ROOT[1]], ROOT, K, edgeAt(kneeY), [0, kneeY]], [[0, kneeY], edgeAt(kneeY), TIP]];
  wingPieces.forEach((corners) => front.push(...both({ at: corners.map(turned), sheet: corners.map(wingSheet), lift: 9, part: "wing" })));
  const model = [...front, ...front.map(behind)];
  // hump between the wings
  model.push({ at: [flat([-0.235, -0.235]), flat([0, 0.02 + 0.03 * puff]), flat([0.235, -0.235])], sheet: [P2, O, P1], lift: 0 });
  // legs: turned up inside the body, the left one is the neck
  const limb = (side: 1 | -1, angle: number) => {
    const pivot: Spot = [0.1 * side, -0.31];
    const [c, s] = [Math.cos(angle * side), Math.sin(angle * side)];
    const turn = ([x, y]: Spot): Spot => [pivot[0] + (x - pivot[0]) * c - (y - pivot[1]) * s, pivot[1] + (x - pivot[0]) * s + (y - pivot[1]) * c];
    const upper: Spot = [0, mix(-T, -0.3, Math.min(1, legs * 2))];
    const outer: Spot = [mix(HINGE[0], 0.2, Math.min(1, legs * 2)) * side, HINGE[1]];
    const sheetOf = (p: Spot) => legSheet([Math.abs(p[0]), p[1]]);
    const spine: Spot = [mix(upper[0], outer[0], 0.5), mix(upper[1], outer[1], 0.5)];
    const cut = side < 0 && head > 0 ? 0.76 : 1;
    const toFoot = (p: Spot, k: number): Spot => [mix(p[0], FOOT[0], k), mix(p[1], FOOT[1], k)];
    const parts: Facet[] = [];
    const lift = 2;
    const thick = 0.045; // the middle line stands out to both sides, so the leg is a slim body and no sheet seen on edge
    const narrow = thick * (1 - cut);
    const add = (corners: Spot[], place: (p: Spot) => Spot, deep: number[], order: number) => {
      for (const face of [1, -1]) parts.push({ at: corners.map((p, i) => flat(place(p), deep[i] * face)), sheet: corners.map(sheetOf), lift: order * face, part: side > 0 ? "tail" : "neck" });
    };
    for (const edge of [upper, outer]) {
      if (cut === 1) { add([edge, spine, FOOT], turn, [0, thick, 0], lift); continue; }
      add([edge, spine, toFoot(spine, cut), toFoot(edge, cut)], turn, [0, thick, narrow, 0], lift);
      // the tip is pushed in and points forward: the head with its beak
      const neck = turn(toFoot(spine, cut));
      const [bc, bs] = [Math.cos(1.95 * head), Math.sin(1.95 * head)];
      const bow = (p: Spot): Spot => { const [x, y] = turn(p); return [neck[0] + (x - neck[0]) * bc - (y - neck[1]) * bs, neck[1] + (x - neck[0]) * bs + (y - neck[1]) * bc]; };
      add([toFoot(edge, cut), toFoot(spine, cut), FOOT], bow, [0, narrow * 1.8, 0], lift + 1);
    }
    return parts;
  };
  model.push(...limb(1, legs * (2.18 + sway)), ...limb(-1, legs * (2.42 - sway)));
  return model.map((facet) => ({ ...facet, isDouble: true }));
};

export type View = { yaw: number; pitch: number; roll: number };
/** The paper at frame `t` of the folding. */
export const paperAt = (t: number): Facet[] => {
  if (t <= FOLD.collapse) return collapsed(0).map((facet) => ({ ...facet, part: "sheet" })); // still one flat sheet
  if (t < FOLD.petal) return collapsed(Math.PI * during(t, FOLD.collapse, 24));
  if (t < FOLD.narrow) return [...petal(Math.PI * during(t, FOLD.petal, 18)), ...petal(Math.PI * during(t, FOLD.petalBack, 18)).map(behind)];
  const beat = beatAt(t - FOLD.fly);
  const spread = during(t, FOLD.wings, 16);
  return crane({
    corner: Math.PI * during(t, FOLD.narrow, 14),
    legs: during(t, FOLD.legs, 16),
    head: during(t, FOLD.head, 16),
    wing: t < FOLD.fly ? spread * 1.25 : beat.wing,
    bend: t < FOLD.fly ? spread * 0.2 : beat.bend,
    puff: during(t, FOLD.wings + 2, 14),
    sway: t < FOLD.fly ? 0 : beat.sway,
  });
};
/** Wings, tail and lift of a flying crane, `age` = frames in the air: beats, then two beats' time of gliding, starts at the pose of `paperAt`. */
export const beatAt = (age: number) => {
  const wave = (age / 24) * Math.PI * 2;
  const strong = Math.min(1, Math.max(0, age) / 10) * (0.62 + 0.38 * Math.cos(age * 0.035));
  return { wing: 1.25 + 0.55 * strong * Math.sin(wave), bend: 0.2 + 0.42 * strong * Math.sin(wave - Math.PI / 2) + 0.42 * strong, sway: 0.05 * strong * Math.sin(wave), rise: -0.09 * strong * Math.sin(wave) };
};
/** Model for a finished crane in the air. */
export const flyingCrane = (age: number): Facet[] => {
  const { wing, bend, sway } = beatAt(age);
  return crane({ corner: Math.PI, legs: 1, head: 1, wing, bend, puff: 1, sway });
};
/** Keeps the folding model in the middle of its place: how far it is moved up. */
export const centreAt = (t: number) => mix(mix(0, 0.72, during(t, FOLD.collapse, 24)), 0.42, during(t, FOLD.petal, 20)) - 0.36 * during(t, FOLD.legs, 18);

/** Turn into the picture: yaw round the upright axis, pitch = seen from above, roll in the picture. */
export const turnInto = ({ yaw, pitch, roll }: View) => {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return ([x, y, z]: Vec): Vec => {
    const [x1, z1] = [x * cy + z * sy, z * cy - x * sy];
    const [y2, z2] = [y * cp - z1 * sp, z1 * cp + y * sp];
    return [x1 * cr - y2 * sr, x1 * sr + y2 * cr, z2];
  };
};
/** What is drawn later. Pieces of one flat layer differ in depth only by their place in it, so depth is taken from the layer (z, lift) first. */
export const orderOf = ({ at, lift }: Facet, { yaw, pitch }: View) => {
  const mean = (axis: 0 | 2) => at.reduce((sum, p) => sum + p[axis], 0) / at.length;
  return (mean(2) * Math.cos(pitch) + lift * 0.04) * Math.cos(yaw) - mean(0) * Math.sin(yaw) * 0.25;
};
/** Cut a shape on the sheet with the piece it lies on, then carry it to the piece's place in the picture. */
export const printOn = (shape: Spot[], sheet: Spot[], place: Spot[]): Spot[] => {
  let left = shape;
  const area = sheet.reduce((sum, [x, y], i) => { const [nx, ny] = sheet[(i + 1) % sheet.length]; return sum + x * ny - nx * y; }, 0);
  const way = Math.sign(area) || 1;
  for (let i = 0; i < sheet.length && left.length; i++) {
    const [ax, ay] = sheet[i];
    const [bx, by] = sheet[(i + 1) % sheet.length];
    const side = ([x, y]: Spot) => way * ((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    const next: Spot[] = [];
    left.forEach((p, q) => {
      const n = left[(q + 1) % left.length];
      const [dp, dn] = [side(p), side(n)];
      if (dp >= 0) next.push(p);
      if (dp >= 0 !== dn >= 0) { const k = dp / (dp - dn); next.push([mix(p[0], n[0], k), mix(p[1], n[1], k)]); }
    });
    left = next;
  }
  if (left.length < 3) return [];
  const map = onSheet([sheet[0], sheet[1], sheet[2]], [place[0], place[1], place[2]]);
  return left.map(map);
};

/** Way of a crane: off its place, out along the edge of the page and up, then round and round the object. */
const ORBIT = { x: 100, y: 108, wide: 122, deep: 48, every: 170 };
export const wayAt = (age: number, start: Spot, edge: number, from: number) => {
  const climb = 62;
  const enter = Math.PI; // joins the round at its left end, going behind the object
  if (age < climb) {
    const k = ramp(age, 0, climb);
    const e = k * k * (1.6 - 0.6 * k); // speeds up from rest, joins at the speed of the round
    const low = Math.max(0, (start[1] - 330) * 0.55); // under the text of a Short it stays low until it is outside
    const spots: Spot[] = [start, [mix(start[0], edge, 1.05), start[1] + low], [edge - 12, mix(start[1] + low, ORBIT.y, 0.42)], [ORBIT.x - ORBIT.wide, ORBIT.y + 24], [ORBIT.x - ORBIT.wide, ORBIT.y]];
    const n = spots.length - 1;
    const binomial = [1, 4, 6, 4, 1];
    let [x, y] = [0, 0];
    spots.forEach(([px, py], i) => { const w = binomial[i] * e ** i * (1 - e) ** (n - i); x += px * w; y += py * w; });
    return { x, y, z: 0, yaw: mix(from, -Math.PI / 2, soft(ramp(age, 20, climb))), size: mix(1, 0.62, soft(ramp(age, 0, 44))), isFront: false };
  }
  const angle = enter - ((age - climb) / ORBIT.every) * Math.PI * 2;
  const z = -Math.sin(angle);
  return { x: ORBIT.x + ORBIT.wide * Math.cos(angle), y: ORBIT.y + ORBIT.deep * z, z, yaw: -Math.PI / 2 - ((age - climb) / ORBIT.every) * Math.PI * 2, size: 0.62 * (1 + 0.16 * z), isFront: z > 0 };
};
