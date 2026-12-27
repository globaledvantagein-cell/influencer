import { Solid, Words, edge, line } from "./homeDrawing";
import { type Put, plateFor } from "./homePlate";
import { type Spot, add, look, roundedPoints, softened, trace } from "./homeSpace";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, ease } from "./objectStyle";
import type { Vec3 } from "./physics";
import { GIFTS, type Gift, LYING, MIDDLE, RIM, bowSize, gathered, giftAt, millTurn, sway, tulleTurn } from "./schoolconeMotion";
import { soften } from "./softSteps";

/**
 * Schultüte for the first day of school: a six-sided cone of card with its tip down in a ring stand, tulle with a ribbon at its rim. Beside
 * it a satchel with reflecting strips, a small slate and a paper windmill. Heights are real proportions (85 cm to 22 cm).
 * The movement is in schoolconeMotion.ts.
 */
const YAW = -20;
const cam = look({ yaw: YAW, pitch: 15, distance: 700, zoom: 0.94, target: [0, 70, 0], place: [98, 94] });
const Plate = plateFor(cam);
const { sin, cos, PI, max } = Math;
const rad = (a: number) => (a * PI) / 180;
const STEEL = "#B9C2CF";
const STEEL_D = "#7C8797";
const STEEL_L = "#E9EEF4";
const WOOD = "#D9A45F";
const WOOD_D = "#A8713A";
const TULLE = "#FFF0B8";
const TULLE_D = "#E3C56E";
const SLATE = "#33403F";

/** A body with its whole outline outside, so that small things keep their colour. */
const Body = ({ d, fill, w = 2.8 }: { d: string; fill: string; w?: number }) => (
  <>
    <path d={d} fill={INK} {...edge(w)} />
    <path d={d} fill={fill} />
  </>
);
const RIGHT: Vec3 = [cos(rad(YAW)), 0, -sin(rad(YAW))];
const TOWARDS: Vec3 = [sin(rad(YAW)), 0, cos(rad(YAW))];
/** A point round the axis of the cone; angle as we see it: 0 = right, 90 = towards us, 180 = left. */
const round = (angle: number, r: number, y: number): Vec3 => add(add([MIDDLE[0], y, MIDDLE[1]], RIGHT, cos(rad(angle)) * r), TOWARDS, sin(rad(angle)) * r);
const floor = cam.sheet([0, 0, 0], [1, 0, 0], [0, 0, 1]);

/* ---------------------------------------------------------------- floor and stand */
const Floor = () => {
  const b = cam.box([-70, -8, -34], [82, 0, 54]);
  return (
    <>
      <Solid outer={5} inner={1.6} sides={[{ d: b.left, fill: "#C08A4C" }, { d: b.front, fill: WOOD_D }, { d: b.top, fill: WOOD }]} />
      {[-12, 10, 32].map((z) => <path key={z} d={floor.line([[-68.6, z], [80.6, z]])} {...line(1.1, WOOD_D)} />)}
      {[[-30, -33, -12], [40, -33, -12], [-52, -12, 10], [24, -12, 10], [-6, 10, 32], [58, 10, 32], [-40, 32, 53], [30, 32, 53]].map(([x, z0, z1]) => <path key={`${x}${z0}`} d={floor.line([[x, z0 + 1], [x, z1 - 1]])} {...line(1.1, WOOD_D)} />)}
      {[[-24, 21, 18], [36, 43, 24], [-64, 24, 14], [6, -1, 14], [60, 2, 14], [-24, 43, 12]].map(([x, z, long]) => <path key={`${x}${z}`} d={floor.draw(`M${x} ${z} C${x + long * 0.3} ${z - 1.6} ${x + long * 0.6} ${z + 1.4} ${x + long} ${z - 0.4}`)} {...line(0.9, "#C08A4C")} />)}
    </>
  );
};
const [HOLD, WIDE] = [62, 12.2]; // ring of the stand: height and radius
const LEGS = [28, 152, 268];
const ringPart = (from: number, till: number, r = WIDE, y = HOLD) => cam.path(Array.from({ length: 33 }, (_, i) => round(from + ((till - from) * i) / 32, r, y)), true);
const Wire = ({ d, w = 2.6 }: { d: string; w?: number }) => (
  <>
    <path d={d} {...line(w + 2.8)} strokeLinecap="butt" />
    <path d={d} {...line(w, STEEL)} />
    <path d={d} {...line(w * 0.34, STEEL_L)} transform="translate(-0.4 -0.5)" />
  </>
);
const leg = (angle: number) => cam.path([round(angle, WIDE, HOLD), round(angle, 23, 1.6)], true);
const StandBack = () => (
  <>
    <path d={floor.disc(MIDDLE[0] + 4, MIDDLE[1] + 2, 27, 25, 56)} fill={INK} opacity="0.14" />
    <Wire d={`${ringPart(180, 360, 23, 1.6)} ${leg(268)} ${ringPart(180, 360)}`} />
  </>
);
const StandFront = () => (
  <>
    <Wire d={`${ringPart(-5, 185, 23, 1.6)} ${LEGS.slice(0, 2).map(leg).join(" ")} ${ringPart(-5, 185)}`} />
    {LEGS.slice(0, 2).map((angle) => { const [x, y] = cam.at(round(angle, WIDE, HOLD)); return <circle key={angle} cx={x} cy={y} r="2.1" fill={STEEL_D} {...edge(1.2)} />; })}
  </>
);

/* ---------------------------------------------------------------- the cone: six faces, three of them towards us */
const [ROUND, TIP] = [22, 3];
const CORNERS = [15, 75, 135, 195, 255, 315];
const at = (angle: number, y: number, k = 1): Vec3 => round(angle, (ROUND * k * (y - TIP)) / (RIM - TIP), y);
/** A face as a sheet: u along its rim from its middle, v down towards the tip, both in real lengths. */
const faceOf = (a: number) => {
  const [p, q] = [at(a + 60, RIM), at(a, RIM)]; // left and right end of its rim as we see it
  const middle: Vec3 = [(p[0] + q[0]) / 2, RIM, (p[2] + q[2]) / 2];
  const [along, down] = [[q[0] - p[0], 0, q[2] - p[2]] as Vec3, [MIDDLE[0] - middle[0], TIP - RIM, MIDDLE[1] - middle[2]] as Vec3];
  const [wide, long] = [Math.hypot(...along), Math.hypot(...down)];
  return { sheet: cam.sheet(middle, along.map((v) => v / wide) as Vec3, down.map((v) => v / long) as Vec3), half: (v: number) => (wide / 2) * (1 - v / long), long };
};
const [RIGHT_FACE, FRONT_FACE, LEFT_FACE] = [15, 75, 135].map(faceOf);
const FACES = [{ ...LEFT_FACE, fill: "#4B8DF6", a: 135 }, { ...FRONT_FACE, fill: BLUE, a: 75 }, { ...RIGHT_FACE, fill: BLUE_D, a: 15 }];
const strip = (face: (typeof FACES)[number], v0: number, v1: number, inside = 0.7) => face.sheet.line([[-face.half(v0) + inside, v0], [face.half(v0) - inside, v0], [face.half(v1) - inside, v1], [-face.half(v1) + inside, v1]], false);
const starSpots = (u: number, v: number, r: number, turn = 0): Spot[] => Array.from({ length: 10 }, (_, i) => { const w = -PI / 2 + (i * PI) / 5 + turn; const k = i % 2 ? r * 0.46 : r; return [u + cos(w) * k, v + sin(w) * k]; });
const ConeInside = () => (
  <>
    {/* one outline round the whole cone, so rim and wall share their corners */}
    <path d={cam.path([at(195, RIM), [MIDDLE[0], TIP, MIDDLE[1]], at(15, RIM), at(315, RIM), at(255, RIM)])} fill={INK} {...edge(5)} />
    <path d={cam.path(CORNERS.map((a) => at(a, RIM)))} fill="#C9D9F5" />
    {/* the far faces from inside: the farther left, the darker, because the light comes from there */}
    {[195, 255, 315].map((a, i) => <path key={a} d={cam.path([at(a, RIM), at(a + 60, RIM), at(a + 60, RIM - 42), at(a, RIM - 42)])} fill={["#9DB8E6", "#B4CAF0", "#C9D9F5"][i]} stroke={["#9DB8E6", "#B4CAF0", "#C9D9F5"][i]} strokeWidth="0.3" />)}
    {[255, 315].map((a) => <path key={a} d={cam.path([at(a, RIM), at(a, RIM - 30)], true)} {...line(1, "#7E9CD0")} />)}
  </>
);
const Glitter = ({ x, y, t, k }: { x: number; y: number; t: number; k: number }) => {
  const r = 1.2 + 1.7 * (0.5 + 0.5 * sin(t / 15 + k * 2.1));
  return <path d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`} fill={PAPER} />;
};
const ConeFront = ({ t }: { t: number }) => {
  const [front, left, right] = [FRONT_FACE.sheet, LEFT_FACE.sheet, RIGHT_FACE.sheet];
  const cap = FACES.map((face) => strip(face, face.long * 0.84, face.long * 0.995, 0));
  return (
    <>
      {FACES.map((face) => <path key={face.a} d={cam.path([at(face.a, RIM), at(face.a + 60, RIM), [MIDDLE[0], TIP, MIDDLE[1]]])} fill={face.fill} stroke={face.fill} strokeWidth="0.3" />)}
      {/* trim at the rim: yellow band with a zigzag, cut to every face */}
      {FACES.map((face, i) => (
        <g key={face.a}>
          <path d={strip(face, 0.6, 8.6, 0)} fill={[YELLOW_L, YELLOW, YELLOW_D][i]} stroke={[YELLOW_L, YELLOW, YELLOW_D][i]} strokeWidth="0.6" />
          <path d={face.sheet.line(Array.from({ length: i ? 9 : 5 }, (_, k): Spot => { const v = k % 2 ? 2.6 : 6.4; return [(-1 + k / (i ? 4 : 2)) * (face.half(v) - (i ? 0.9 : 3)), v]; }))} {...line(i ? 1.3 : 0.8, RED)} />
          <path d={face.sheet.line([[-face.half(8.6), 8.6], [face.half(8.6), 8.6]])} {...line(1.1)} strokeLinecap="butt" />
        </g>
      ))}
      {/* rocket of felt with its own shadow */}
      <path d={front.draw("M1 27.6 C5.6 33 5.4 41 4.2 46 L6.4 50.6 V54.8 L3.4 52.6 H-1.6 C-4 41 -3.6 33 1 27.6 Z")} fill={INK} opacity="0.2" />
      {["M-3 43.6 L-6 49 V53.6 L-2.6 51 Z", "M3 43.6 L6 49 V53.6 L2.6 51 Z"].map((d) => <Body key={d} d={front.draw(d)} fill={YELLOW} w={1.8} />)}
      <Body d={front.draw("M-2 51 C-2.6 55 -0.8 57 0 60.4 C0.8 57 2.6 55 2 51 Z")} fill="#F58A2C" w={1.8} />
      <Body d={front.draw("M0 26 C4.6 31.6 4.4 40 3 51.6 H-3 C-4.4 40 -4.6 31.6 0 26 Z")} fill={PAPER} w={2.2} />
      <path d={front.draw("M0 26 C2.4 28.8 3.5 31.6 3.9 34 H-3.9 C-3.5 31.6 -2.4 28.8 0 26 Z")} fill={RED} />
      <Body d={front.disc(0, 39.6, 2)} fill={BLUE_L} w={1.6} />
      <g transform={front.lay(0, 22.8)}><Words size={9.4} fill={PAPER} spacing={0.5}>ABC</Words></g>
      <Body d={right.line(starSpots(0.6, 22, 4.8), false)} fill={YELLOW} w={2} />
      <Body d={right.line(starSpots(-0.8, 44, 3.6, 0.4), false)} fill={PAPER} w={1.8} />
      <path d={left.line(starSpots(0, 25, 4), false)} fill={YELLOW_L} />
      <path d={left.line(starSpots(0.4, 46, 3), false)} fill={PAPER} />
      <Body d={front.line(starSpots(0.2, 79, 2.6, 0.3), false)} fill={YELLOW_L} w={1.6} />
      {/* cap on the tip, edges of the card with a light line */}
      {cap.map((d, i) => <path key={d} d={d} fill={["#FF7A74", RED, RED_D][i]} />)}
      {FACES.map((face) => <path key={face.a} d={face.sheet.line([[-face.half(face.long * 0.84), face.long * 0.84], [face.half(face.long * 0.84), face.long * 0.84]])} {...line(1.1)} strokeLinecap="butt" />)}
      {[135, 75].map((a) => <path key={a} d={cam.path([at(a, RIM - 9), at(a, TIP + 20.4)], true)} {...line(1)} />)}
      <path d={cam.path([at(195, RIM), at(135, RIM), at(75, RIM), at(15, RIM)], true)} {...line(1.6)} />
      {([[front, -6.4, 30], [front, 6, 37], [front, -5, 63], [right, 4.6, 32], [right, -3.6, 33], [left, 1.6, 37], [front, 2.6, 74]] as [typeof front, number, number][]).map(([sheet, u, v], k) => { const [x, y] = sheet.on(u, v); return <Glitter key={k} x={x} y={y} t={t} k={k} />; })}
    </>
  );
};

/* ---------------------------------------------------------------- tulle, ribbon and bow */
const [LONG, NECK, HEM] = [31, 0.56, 20.4];
/** While it hangs down it is pushed together to a short frill, so that the letters under it stay free. */
const lengthOf = (turn: number) => 12 + (LONG - 12) * soften(turn, -80, 30);
/** A spot on the tulle: angle round the cone, s from its seam at the rim (0) to its free edge (1). */
const tulleSpot = (angle: number, s: number, t: number): Vec3 => {
  const [turn, g] = [tulleTurn(t), gathered(t)];
  const standing = [HEM + lengthOf(turn) * s * cos(rad(turn)), RIM - 0.6 + lengthOf(turn) * s * sin(rad(turn))];
  // drawn together: a tent up to the ribbon, above it the free edge fans out
  const p = s / NECK;
  const q = (s - NECK) / (1 - NECK);
  const closed = s < NECK ? [HEM + (2.8 - HEM) * p ** 2.6, RIM + 19 * p ** 0.86] : [2.8 + 13.6 * q ** 0.8, RIM + 19 + 19 * q - 3 * q * q];
  // no folds at the left and right end of the ring, so that front and back meet in one clean corner
  const free = Math.min(1, 1.5 * sin(rad(angle)) ** 2);
  const fold = free * (sin(rad(angle * 9)) * s * (0.9 + 0.7 * g * max(0, q)) + sin(rad(angle * 5 + 40)) * s * 0.7);
  const [x, y, z] = round(angle, standing[0] + (closed[0] - standing[0]) * g + fold, standing[1] + (closed[1] - standing[1]) * g + fold * 0.45 * g * max(0, q));
  const move = sway(t) * s * s * (0.6 + 0.9 * g);
  return [x + move * RIGHT[0], y, z + move * RIGHT[2]];
};
const STEPS = 120;
/** Half of the ring at s, from its leftmost to its rightmost point in the picture: front and back meet in exactly these two points. */
const halfRing = (s: number, t: number, isFront: boolean): Spot[] => {
  const all = Array.from({ length: STEPS }, (_, i) => cam.at(tulleSpot((i * 360) / STEPS, s, t)));
  let [left, right] = [0, 0];
  all.forEach(([x], i) => { if (x < all[left][0]) left = i; if (x > all[right][0]) right = i; });
  // the angle grows from the right (0) over the front (90) to the left (180)
  const walk = (a: number, b: number) => Array.from({ length: ((b - a + STEPS) % STEPS) + 1 }, (_, i) => all[(a + i) % STEPS]);
  return isFront ? walk(right, left).reverse() : walk(left, right);
};
const HEIGHTS = Array.from({ length: 19 }, (_, i) => i / 18);
const Tulle = ({ t, isFront }: { t: number; isFront: boolean }) => {
  const rows = HEIGHTS.map((s) => halfRing(s, t, isFront));
  const [lefts, rights] = [rows.map((row) => row[0]), rows.map((row) => row[row.length - 1])];
  const [seam, hem] = [rows[0], rows[rows.length - 1]];
  const rim = [...lefts, ...hem.slice(1, -1), ...[...rights].reverse()];
  const upright = Math.min(1, Math.abs(sin(rad(tulleTurn(t)))) * 1.7); // level tulle has no sides, only a hem
  const column = (angle: number) => Array.from({ length: 15 }, (_, i) => cam.at(tulleSpot(angle, 0.05 + (0.85 * i) / 14, t)));
  const count = isFront ? 8 : 6;
  const folds = Array.from({ length: count }, (_, i) => (isFront ? 38 : 218) + (104 * i) / (count - 1));
  const inner = halfRing(0.9, t, isFront);
  return (
    <>
      <path d={trace([...rim, ...[...seam].reverse().slice(1, -1)])} fill={isFront ? TULLE : "#F2DC94"} fillOpacity={isFront ? 0.36 + 0.26 * soften(tulleTurn(t), -60, 40) : 0.9} />
      {folds.map((angle, i) => <path key={angle} d={trace(column(angle), true)} {...line(i % 2 ? 0.8 : 1.2, i % 3 === 1 ? PAPER : TULLE_D)} opacity="0.85" />)}
      <path d={trace(inner.slice(Math.round(inner.length * 0.16), Math.round(inner.length * 0.84)), true)} {...line(0.9, PAPER)} opacity={isFront ? 0.9 : 0.4} />
      {/* its seam lies on the rim of the card and needs no thick line; the sides belong to the front */}
      {isFront && upright > 0.4 && [lefts, rights].map((side, i) => <path key={i} d={trace(side, true)} {...line(1.6 * soften(upright, 0.4, 0.9))} />)}
      <path d={trace(hem, true)} {...line(1.6)} />
    </>
  );
};
/** A flat band round the tulle; it ends exactly at the outline. */
const Ribbon = ({ t, isFront }: { t: number; isFront: boolean }) => {
  const half = 1.8 / lengthOf(tulleTurn(t));
  const d = trace([...halfRing(NECK - half, t, isFront), ...halfRing(NECK + half, t, isFront).reverse()]);
  // the flatter we see the band, the thinner its line, so that it always keeps its red
  const tall = Math.abs(cam.at(tulleSpot(90, NECK - half, t))[1] - cam.at(tulleSpot(90, NECK + half, t))[1]);
  return <path d={d} fill={isFront ? RED : RED_D} stroke={INK} strokeWidth={Math.max(0.3, Math.min(1.5, tall * 0.5))} strokeLinejoin="round" />;
};
/** The bow: its two ends hang from the beginning, the loops grow out of the knot when the ribbon is pulled. */
const Bow = ({ t }: { t: number }) => {
  const [x, y] = cam.at(tulleSpot(90, NECK, t));
  const k = bowSize(t);
  const wave = sway(t) * 3;
  const end = 0.14 + 0.36 * soften(tulleTurn(t), -30, 70) + 0.45 * k; // short while it hangs, so that the letters stay free
  const loop = (side: 1 | -1) => <g key={side} transform={`rotate(${(side * (8 - wave * 0.5)).toFixed(2)}) scale(${(side * (0.12 + 0.88 * k)).toFixed(3)} ${(0.2 + 0.8 * k).toFixed(3)})`}>
    <path d="M0 0 C4 -10 18 -13 20 -4 C21 5 8 6 0 0 Z" fill={INK} {...edge(3)} />
    <path d="M0 0 C4 -10 18 -13 20 -4 C21 5 8 6 0 0 Z" fill={RED} />
    <path d="M5 -1 C9 -6 15 -7 16.4 -3.6 C16 0.6 9 1.6 5 -1 Z" fill={RED_D} {...edge(1)} />
    <path d="M4 -5 C7 -8.6 11 -9.8 14 -9.2" {...line(1.1, "#FF8D8A")} />
  </g>;
  const tail = (side: 1 | -1) => { const d = `M0 0 C${2 * side} ${6 * end} ${9 * side + wave} ${9 * end} ${8 * side + wave} ${18 * end} L${4.6 * side + wave} ${15.4 * end} L${2 * side + wave} ${17.6 * end} C${3 * side + wave} ${11 * end} ${-1 * side} ${6 * end} 0 0 Z`; return <g key={side}><path d={d} fill={INK} {...edge(3)} /><path d={d} fill={side > 0 ? RED_D : RED} /></g>; };
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(0.84)`}>
      {([-1, 1] as const).map(tail)}
      {k > 0.01 && ([-1, 1] as const).map(loop)}
      <rect x="-3.4" y="-3" width="6.8" height="6" rx="2.2" fill={RED} {...edge(2)} />
      <path d="M-1.6 -1.2 H0.8" {...line(1, "#FF8D8A")} />
    </g>
  );
};

/* ---------------------------------------------------------------- gifts, each drawn round its middle on a sheet that faces us */
const Thing = ({ kind, place, tip }: { kind: Gift; place: Vec3; tip: number }) => {
  const [c, s] = [cos(rad(tip)), sin(rad(tip))];
  const on = cam.sheet(place, [RIGHT[0] * c, -s, RIGHT[2] * c], [-RIGHT[0] * s, -c, -RIGHT[2] * s]);
  if (kind === "ball") return (
    <>
      <Body d={on.disc(0, 0, 9, 9, 56)} fill={RED} w={3} />
      <path d={on.draw("M-8.8 -1.4 C-4 2.4 4 2.4 8.8 -1.4 L8 -3.9 C4 -0.8 -4 -0.8 -8 -3.9 Z")} fill={PAPER} />
      <path d={on.draw("M5 -7.5 C9.6 -4 9.8 4 5 7.5 C6.6 3 6.6 -3 5 -7.5 Z")} fill={INK} opacity="0.16" />
      <path d={on.line(starSpots(0, 4.8, 2.4), false)} fill={YELLOW} />
      <path d={on.arc(0, 0, 6.8, 205, 250)} {...line(1.4, "#FF9C98")} />
    </>
  );
  if (kind === "chocolate") return (
    <>
      <Body d={on.round(-6.4, -11, 6.4, 11, 1)} fill="#8A4F2A" />
      {[-7.6, -3.6].map((v) => [-3.2, 0.4].map((u) => <path key={`${u}${v}`} d={on.round(u - 2.2, v - 1.6, u + 1.2, v + 1.4, 0.4)} fill="#B87547" {...edge(0.5)} />))}
      <path d={on.draw("M-6.4 -0.6 L-3 -2 L0 -0.4 L3 -2 L6.4 -0.6 V10 H-6.4 Z")} fill={GREEN} {...edge(1.1)} />
      <path d={on.rect(-4.4, 3, 4.4, 6.4)} fill={PAPER} />
      <path d={on.line([[-3, 4.7], [3, 4.7]])} {...line(1, GREEN_D)} />
    </>
  );
  if (kind === "pencils") return (
    <>
      {([[-3.6, 2, YELLOW, YELLOW_D], [3.4, 1, GREEN, GREEN_D], [0, -2, "#F58A2C", "#C4651A"]] as [number, number, string, string][]).map(([u, v, fill, dark]) => (
        <g key={u}>
          <path d={on.line([[u - 1.9, v + 17], [u - 1.9, v - 11], [u, v - 17], [u + 1.9, v - 11], [u + 1.9, v + 17]], false)} fill={INK} {...edge(2.4)} />
          <path d={on.rect(u - 1.9, v - 11, u + 1.9, v + 17)} fill={fill} />
          <path d={on.rect(u + 0.7, v - 11, u + 1.9, v + 17)} fill={dark} />
          <path d={on.line([[u - 1.9, v - 11], [u, v - 17], [u + 1.9, v - 11]], false)} fill="#F3D3A0" />
          <path d={on.line([[u - 0.7, v - 14.8], [u, v - 17], [u + 0.7, v - 14.8]], false)} fill={INK} />
          <path d={on.rect(u - 1.9, v + 13.4, u + 1.9, v + 15)} fill={STEEL} />
          <path d={on.rect(u - 1.9, v + 15, u + 1.9, v + 17)} fill="#F2A0A0" />
        </g>
      ))}
    </>
  );
  if (kind === "lolly") return (
    <>
      <path d={on.line([[0, 4], [0, 18]])} {...line(3.6)} />
      <path d={on.line([[0, 4], [0, 18]])} {...line(1.5, PAPER)} />
      <Body d={on.disc(0, -2.6, 7.2, 7.2, 48)} fill={PAPER} />
      <path d={on.line(Array.from({ length: 46 }, (_, i): Spot => { const w = i * 0.32; const r = 0.4 + i * 0.128; return [cos(w) * r, -2.6 + sin(w) * r]; }))} {...line(1.7, "#E8559A")} />
    </>
  );
  const [fill, dark] = kind === "sweet" ? ["#F58A2C", "#C4651A"] : ["#8E5BD0", "#6A3EA6"];
  return (
    <>
      {[-1, 1].map((k) => <Body key={k} d={on.line([[4.4 * k, 0], [10 * k, -4.4], [8.8 * k, -0.4], [10.2 * k, 4]], false)} fill={fill} w={2.4} />)}
      <Body d={on.disc(0, 0, 5.4, 4.3, 48)} fill={fill} w={2.4} />
      <path d={on.draw("M1.4 -4 C4 -2 4 2 1.4 4 L3 3.4 C6 2 6 -2 3 -3.4 Z")} fill={dark} />
      <path d={on.draw("M-1.4 -3.2 C0.2 -1.6 0.2 1.6 -1.4 3.2")} {...line(1.4, PAPER)} />
    </>
  );
};

/* ---------------------------------------------------------------- satchel, slate, windmill */
const Satchel = ({ t }: { t: number }) => {
  const [x, y] = [55, 20.4];
  const put: Put = (u, v, w) => [x + u, y - v, w - 10];
  const on = cam.sheet(put(0, 0, 8.4), [1, 0, 0], [0, -1, 0]);
  const left = cam.sheet(put(-18, 0, 0), [0, 0, 1], [0, -1, 0]);
  const mill = cam.at([33, 73, -6]);
  const [px, py] = mill;
  return (
    <>
      <path d={floor.disc(x + 3, -8, 24, 13, 48)} fill={INK} opacity="0.2" />
      {/* handle on top */}
      <path d={cam.path(softenedIn([put(-6, -19, 0), put(-6, -25, 0), put(6, -25, 0), put(6, -19, 0)]), true)} {...line(5.4)} />
      <path d={cam.path(softenedIn([put(-6, -19, 0), put(-6, -25, 0), put(6, -25, 0), put(6, -19, 0)]), true)} {...line(2.8, "#4B5563")} />
      {/* windmill of paper; its stick stands in the side pocket */}
      <path d={cam.path([[33, 14, -8], [33, 73, -7]], true)} {...line(4)} />
      <path d={cam.path([[33, 14, -8], [33, 73, -7]], true)} {...line(1.8, PAPER)} />
      <Plate put={put} outline={roundedPoints(-18, -20, 18, 20, 6)} thick={[-8, 8]} fill={GREEN} side={GREEN_D} sideTone={(u, v) => (v < -0.5 ? "#4DB97A" : u < 0 ? "#2FAE66" : GREEN_D)} outer={4.6} inner={1.4} />
      {/* side pocket with a reflecting strip */}
      <path d={left.round(-6, 0, 6, 17, 2)} fill={GREEN_D} {...edge(1.3)} />
      <path d={left.rect(-5.4, 4, 5.4, 7)} fill={YELLOW_L} />
      {/* front pocket, lid with its edge, two buckles */}
      <path d={on.round(-14, 3, 14, 17.4, 3)} fill="#1F8F4F" {...edge(1.3)} />
      <path d={on.draw("M-17.2 -13 C-17.2 -17.6 -15.6 -19.2 -12 -19.2 H12 C15.6 -19.2 17.2 -17.6 17.2 -13 V2 C17.2 6 15 7.6 12 7.6 H-12 C-15 7.6 -17.2 6 -17.2 2 Z")} fill={INK} opacity="0.25" />
      <path d={on.draw("M-17.2 -13 C-17.2 -17.6 -15.6 -19.2 -12 -19.2 H12 C15.6 -19.2 17.2 -17.6 17.2 -13 V0 C17.2 4 15 5.6 12 5.6 H-12 C-15 5.6 -17.2 4 -17.2 0 Z")} fill="#2FAE66" {...edge(1.4)} />
      <path d={on.rect(-16.4, -4.4, 16.4, 0)} fill={YELLOW_L} />
      <path d={on.line([[-16.4, -4.4], [16.4, -4.4]])} {...line(0.9, YELLOW_D)} strokeLinecap="butt" />
      <path d={on.line([[-16.4, 0], [16.4, 0]])} {...line(0.9, YELLOW_D)} strokeLinecap="butt" />
      <path d={on.line([[-14.6, -14], [-12.6, -16.8], [-6, -16.8]])} {...line(1.2, "#7ED3A0")} />
      <Body d={on.line(starSpots(0, -10.6, 4.4), false)} fill={PAPER} w={2} />
      {[-9.6, 9.6].map((u) => <g key={u}><path d={on.round(u - 2.4, 2, u + 2.4, 10, 1)} fill={STEEL} {...edge(1.3)} /><path d={on.disc(u, 6, 0.9, 0.9, 32)} fill={INK} /></g>)}
      <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${millTurn(t).toFixed(2)})`}>
        {[RED, YELLOW, BLUE, "#F58A2C"].map((fill, i) => (
          <g key={fill} transform={`rotate(${i * 90})`}>
            <Body d="M0 0 V-11 L8.4 -8.4 Z" fill={fill} w={2.4} />
            <path d="M0 -1.4 V-11 L3.6 -9.9 Z" fill={PAPER} opacity="0.4" />
          </g>
        ))}
        <circle r="1.7" fill={PAPER} {...edge(1.1)} />
      </g>
    </>
  );
};
/** Soft bend through points in space. */
const softenedIn = (spots: Vec3[]): Vec3[] => { const [xy, zy] = [softened(spots.map(([x, y]): Spot => [x, y]), 3), softened(spots.map(([, y, z]): Spot => [z, y]), 3)]; return xy.map(([x, y], i): Vec3 => [x, y, zy[i][0]]); };
/** Small slate that leans against the satchel. */
const Slate = () => {
  const [low, high] = [9.5, 0.6]; // depth of its foot and of its upper edge
  const put: Put = (u, v, w) => { const k = (10.6 - v) / 21.2; return [58 + u, 0.6 + 20.6 * k + w * 0.4, low + (high - low) * k + w]; };
  const [o, a, b] = [put(0, 0, 1.4), put(1, 0, 1.4), put(0, 1, 1.4)];
  const on = cam.sheet(o, [a[0] - o[0], a[1] - o[1], a[2] - o[2]], [b[0] - o[0], b[1] - o[1], b[2] - o[2]]);
  return (
    <>
      <path d={floor.line([[42, 12], [77, 12], [77, 4], [42, 4]], false)} fill={INK} opacity="0.2" />
      <Plate put={put} outline={roundedPoints(-17, -10.6, 17, 10.6, 1.6)} thick={[0, 1.4]} fill="#E2B877" side={WOOD_D} outer={3.6} inner={1.2} />
      <path d={on.round(-14.4, -8, 14.4, 8, 0.6)} fill={SLATE} {...edge(1.2)} />
      <g transform={on.lay(0, 1.4)}><Words size={5.7} fill={PAPER} spacing={0.1}>1. Schultag</Words></g>
      <path d={on.draw("M-11 4.6 C-6 3.6 5 3.8 11 4.4")} {...line(1, YELLOW_L)} />
      <path d={on.line([[-15.6, -9.2], [-8, -9.2]])} {...line(0.9, "#F6DDB0")} />
      {[[-15.6, 9.2], [15.6, 9.2], [15.6, -9.2]].map(([u, v]) => <path key={`${u}${v}`} d={on.disc(u, v, 0.6, 0.6, 32)} fill={WOOD_D} />)}
    </>
  );
};
const WIDTH: Record<Gift, number> = { ball: 9, chocolate: 12, pencils: 19, sweet: 9, lolly: 14, sweetB: 9 };

export const SchoolconeObject: Draw = ({ t }) => {
  const gifts = GIFTS.map((kind, k) => ({ kind, ...giftAt(k, t) }));
  const outside = gifts.filter((gift) => !gift.isInside).sort((a, b) => a.at[2] - b.at[2]);
  const inside = gifts.filter((gift) => gift.isInside).sort((a, b) => a.at[2] - b.at[2]);
  const isUp = tulleTurn(t) > 0;
  return (
    <g opacity={ease(t, 0, 5)}>
      <Floor />
      <Satchel t={t} />
      <Slate />
      <StandBack />
      {isUp && <Tulle t={t} isFront={false} />}
      {isUp && <Ribbon t={t} isFront={false} />}
      <ConeInside />
      {inside.map(({ kind, at: place, tip }) => <Thing key={kind} kind={kind} place={place} tip={tip} />)}
      <ConeFront t={t} />
      <StandFront />
      <Tulle t={t} isFront />
      <Ribbon t={t} isFront />
      <Bow t={t} />
      {outside.map(({ kind, at: place, high }) => <path key={kind} d={floor.disc(place[0] + 2, LYING[kind].at[2] + 1, WIDTH[kind], 4, 40)} fill={INK} opacity={0.26 * soften(high, 40, 0)} />)}
      {outside.map(({ kind, at: place, tip }) => <Thing key={kind} kind={kind} place={place} tip={tip} />)}
    </g>
  );
};
