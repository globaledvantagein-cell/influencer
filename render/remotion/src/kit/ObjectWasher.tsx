import { blend, puff, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L, d, none, o } from "./objectStyle";
import { DOOR_OPEN, DOOR_SHUT, LOOP, PIECES, doorAngle, drumAngle, drumSpeed, piece, spinRpm, tubShake } from "./washerMotion";
import { type Vec3, camera } from "./physics";
import { PlateBase, frontWall, rect as area, tonesOf } from "./cityParts";
import { Own } from "./ownIds";
import { Block, Line, Tube } from "./SolidParts";
import { type Space, growFrom, growUp } from "./solidShapes";

/**
 * Washing machine: the 60 cm front loader of German kitchens and bathrooms, in its measured proportions (848 × 598 mm).
 * Drawer top left, one dial, a black display with temperature, spin speed and time; the big door with its white and dark
 * ring and a glass bowl that bulges into the drum; behind it the grey rubber seal, and the steel drum with its holes,
 * its three-armed back and three lifters. Only a little water: modern machines wash with a few litres.
 * It stands in the corner of a German bathroom: tiled wall with the tap, the drain and the socket, chequered floor, a towel
 * on its rail and a wicker basket with what comes next.
 * Everything that turns, falls or shakes comes from the simulation in washerMotion.ts.
 */
const CASE = "#F4F6FA";
const CASE_D = "#D3DAE5";
const CASE_S = "#B9C3D2";
const DARK = "#33363D";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const STEEL_DD = "#5F6878";
const SEAL = "#7C8A92";
const SEAL_D = "#5A666D";

const cam = camera(96, -52, 720);
const YAW = (15 * Math.PI) / 180;
const [CO, SI] = [Math.cos(YAW), Math.sin(YAW)];
const [W, H, D] = [108, 150, 104];
const NEAR: [number, number] = [144, 16]; // x, z of the front right edge
const TOP = 29;
/** On the front: u from its left edge, y down from the top, n standing out of it (negative = into the machine). */
const F = (u: number, y: number, n = 0): Vec3 => [NEAR[0] - (W - u) * CO - n * SI, TOP + y, NEAR[1] - (W - u) * SI + n * CO];
/** On the right side: s from the front edge backwards. On top: u and s. */
const S = (s: number, y: number, n = 0): Vec3 => [NEAR[0] + s * SI + n * CO, TOP + y, NEAR[1] - s * CO + n * SI];
const U = (u: number, s: number, up = 0): Vec3 => { const [x, , z] = F(u, 0, -s); return [x, TOP - up, z]; };
type On = (a: number, b: number, n?: number) => Vec3;
const rect = (at: On, a0: number, b0: number, a1: number, b1: number, r: number, n = 0) => {
  const points: Vec3[] = [];
  ([[a1 - r, b0 + r, -90], [a1 - r, b1 - r, 0], [a0 + r, b1 - r, 90], [a0 + r, b0 + r, 180]] as const).forEach(([ca, cb, from]) => {
    for (let k = 0; k <= 5; k++) { const g = ((from + k * 18) * Math.PI) / 180; points.push(at(ca + Math.cos(g) * r, cb + Math.sin(g) * r, n)); }
  });
  return cam.path(points);
};
const line = (points: Vec3[]) => cam.path(points, true);
const thin = { ...d, strokeWidth: 2.3 };
const C: [number, number] = [0.486 * W, 0.478 * H]; // middle of the door
const [RING, BLACK, GLASS, HOLE] = [0.405 * W, 0.348 * W, 0.285 * W, 0.305 * W];
const DRUM = 39.5;
const DEEP = -46;

/** A circle on any plane, as a path; `at` places (dx, dy) measured from its middle. */
const circle = (at: (dx: number, dy: number) => Vec3, r: number, from = 0, to = 360) => {
  const n = 44;
  return cam.path(Array.from({ length: n + 1 }, (_, i) => { const g = ((from + ((to - from) * i) / n) * Math.PI) / 180; return at(Math.cos(g) * r, Math.sin(g) * r); }), to - from < 360);
};
const inDrum = (n: number, sx = 0, sy = 0) => (dx: number, dy: number) => F(C[0] + dx + sx, C[1] + dy + sy, n);

/** The room: x along the front of the machine, y backwards, z up from the floor. */
const at: Space = (x, y, z = 0) => cam.point(F(x, H + 4 - z, -y));
const SMALL = "translate(11 14) scale(0.8)"; // leaves room for the floor and the wall
const [X0, X1, Y0, Y1] = [-44, W + 54, -34, D + 14];
const Bathroom = () => {
  const wall = frontWall(at, Y1);
  const [high, tiled] = [176, 112];
  return (
    <>
      <PlateBase on={at} box={[X0, Y0, X1, Y1 + 4]} top="#E6EBF3" front="#8A95A9" right="#6F7A8E" high={8}>
        {Array.from({ length: 48 }, (_, i) => [i % 8, Math.floor(i / 8)]).filter(([i, k]) => (i + k) % 2).map(([i, k]) => { const [w, l] = [(X1 - X0) / 8, (Y1 - Y0) / 6]; return <Line key={`${i}${k}`} dots={[at(X0 + i * w, Y0 + k * l), at(X0 + i * w + w, Y0 + k * l), at(X0 + i * w + w, Y0 + k * l + l), at(X0 + i * w, Y0 + k * l + l)]} fill="#9FB7D6" />; })}
        <Line dots={[at(-6, -10), at(W + 2, -10), at(W + 14, D), at(4, D)]} fill={INK} opacity={0.22} />
      </PlateBase>
      <Block on={at} at={[X0, Y1, 0]} size={[X1 - X0, 5, high]} tones={tonesOf("#FBEBD0", "#D9BE92", "#FFF6E4")} line={4.8} inner={1.6} />
      <Line dots={area(wall, X0 + 1, 1, X1 - 1, tiled)} fill="#CFE4F2" />
      {Array.from({ length: 11 }, (_, i) => X0 + (i + 1) * 15.5).map((x) => <Line key={x} dots={[wall(x, 1), wall(x, tiled)]} isOpen stroke="#A3C3DA" width={1.4} />)}{[16, 32, 48, 64, 80, 96].map((z) => <Line key={z} dots={[wall(X0 + 1, z), wall(X1 - 1, z)]} isOpen stroke="#A3C3DA" width={1.4} />)}
      {[[-26, 82], [-10.6, 34], [143, 50], [112.4, 34]].map(([x, z]) => <Line key={x} dots={[wall(x, z), wall(x + 6, z + 9)]} isOpen stroke={PAPER} width={2} />)}
      <Line dots={area(wall, X0 + 1, tiled, X1 - 1, tiled + 5)} fill={BLUE} stroke={INK} width={1.8} />
      {/* socket with its plug, water tap with the hose that runs behind the machine */}
      <Line dots={area(wall, W + 32, 122, W + 47, 137)} fill={PAPER} stroke={INK} width={2} /><path d={cam.path(Array.from({ length: 20 }, (_, i) => { const g = (i / 10) * Math.PI; return F(W + 39.5 + Math.cos(g) * 5, H + 4 - 129.5 + Math.sin(g) * 5, -Y1); }))} fill={PAPER_D} stroke={INK} strokeWidth="1.4" />{[-1.8, 1.8].map((x) => <Line key={x} dots={[wall(W + 39.5 + x, 129.5), wall(W + 39.5 + x, 129.6)]} isOpen stroke={INK} width={1.8} />)}
      <Tube dots={[at(W + 41, Y1 - 9, 72), at(W + 40, Y1 - 10, 40), at(W + 34, Y1 - 12, 26), at(W + 20, Y1 - 12, 22), at(W - 6, Y1 - 10, 26)]} fill={GREY} light={PAPER} width={3.8} line={1.8} />
      <Tube dots={[at(W + 41, Y1, 80), at(W + 41, Y1 - 9, 80), at(W + 41, Y1 - 9, 71)]} fill={STEEL} light={PAPER} width={5.4} line={1.8} /><Line dots={[at(W + 36, Y1 - 8, 86), at(W + 46, Y1 - 8, 86)]} isOpen stroke={INK} width={6} /><Line dots={[at(W + 36, Y1 - 8, 86), at(W + 46, Y1 - 8, 86)]} isOpen stroke={RED} width={3} />
      {/* towel on its rail, right of the machine */}
      <Tube dots={[at(W + 2, Y1 - 4, 104), at(W + 30, Y1 - 4, 104)]} fill={STEEL} light={PAPER} width={3.4} line={1.8} /><Line dots={[at(W + 6, Y1 - 6, 106), at(W + 26, Y1 - 6, 106), at(W + 26, Y1 - 6, 58), at(W + 6, Y1 - 6, 58)]} fill={YELLOW} stroke={INK} width={2.6} /><Line dots={[at(W + 21, Y1 - 6, 104), at(W + 25, Y1 - 6, 104), at(W + 25, Y1 - 6, 59.6), at(W + 21, Y1 - 6, 59.6)]} fill={YELLOW_D} />{[66, 71].map((z) => <Line key={z} dots={[at(W + 7.4, Y1 - 6, z), at(W + 24.6, Y1 - 6, z)]} isOpen stroke={PAPER} width={2} />)}
    </>
  );
};
/** Wicker basket with the next load. */
const Basket = () => {
  const [x0, x1, y0, y1, high] = [-41, -9, -28, 6, 34];
  const front = (k: number, z: number) => at(x0 + 2 + (x1 - x0 - 4) * k + (k - 0.5) * (z / high) * 4, y0 + 2 - (z / high) * 2, z);
  const side = (k: number, z: number) => at(x1 - 2 + (z / high) * 2, y0 + 2 + (y1 - y0 - 4) * k + (k - 0.5) * (z / high) * 4, z);
  return (
    <>
      <Line dots={[at(x0, y0 - 2), at(x1 + 6, y0 - 2), at(x1 + 6, y1), at(x0, y1)]} fill={INK} opacity={0.22} />
      <Line dots={[at(x0, y0, high), at(x1, y0, high), at(x1, y1, high), at(x0, y1, high)]} fill="#7A4E22" stroke={INK} width={3} />
      {[[RED, RED_D, -31, -8, 9], [PAPER, PAPER_D, -18, -4, 8], [BLUE_L, BLUE, -26, -18, 8]].map(([fill, shade, x, y, size]) => { const [u, v] = at(Number(x), Number(y), high + 1); const q = Number(size); return <g key={String(fill)} transform={`translate(${u} ${v})`} strokeLinejoin="round" strokeLinecap="round"><path d={`M${-q} 3 C${-q - 1} ${-q * 0.6} ${-q * 0.4} ${-q} 0 ${-q * 0.8} C${q * 0.6} ${-q * 1.1} ${q + 1} ${-q * 0.4} ${q} 3 Z`} fill={String(fill)} stroke={INK} strokeWidth="2.2" /><path d={`M${-q * 0.3} ${-q * 0.6} Q0 -1 ${-q * 0.3} 2 M${q * 0.4} ${-q * 0.6} Q${q * 0.2} -1 ${q * 0.5} 1.6`} fill="none" stroke={String(shade)} strokeWidth="1.6" /></g>; })}
      <Line dots={[front(0, 0), front(1, 0), front(1, high), front(0, high)]} fill="#D9A25A" stroke={INK} width={3} /><Line dots={[side(0, 0), side(1, 0), side(1, high), side(0, high)]} fill="#A9702F" stroke={INK} width={3} />
      {[6, 12, 18, 24].map((z, k) => <g key={z}><Line dots={Array.from({ length: 13 }, (_, i) => front(0.04 + (i / 12) * 0.92, z + ((i + k) % 2 ? 1.2 : -1.2)))} isOpen stroke="#8F5C22" width={1.6} /><Line dots={Array.from({ length: 13 }, (_, i) => side(0.04 + (i / 12) * 0.92, z + ((i + k) % 2 ? 1.2 : -1.2)))} isOpen stroke="#6E4417" width={1.5} /></g>)}
      <Line dots={[front(0, high), front(1, high), side(1, high)]} isOpen stroke={INK} width={6.4} /><Line dots={[front(0, high), front(1, high), side(1, high)]} isOpen stroke="#EFC58A" width={2.8} />
    </>
  );
};

/* ---------------------------------------------------------------- wet laundry: crumpled, but you know what it is */
const CLOTH: { fill: string; shade: string; light: string; shape: string; folds: string; mark?: string }[] = [
  { fill: RED, shade: RED_D, light: "#FF7A80", shape: "M-12 -5 C-9 -12 -3 -10 1 -11 C6 -13 12 -9 12 -3 C14 3 9 6 7 9 C2 12 -4 9 -8 9 C-13 6 -13 0 -12 -5 Z", folds: "M-7 -5 C-3 -2 -3 3 -5 7 M1 -9 C3 -4 1 1 4 7 M7 -6 C8 -2 7 1 9 3" },
  { fill: BLUE, shade: BLUE_D, light: BLUE_L, shape: "M-13 -3 C-12 -10 -5 -9 -1 -9 C5 -11 11 -8 13 -3 C14 2 10 7 5 8 C0 10 -6 9 -10 7 C-14 4 -14 0 -13 -3 Z", folds: "M-9 -4 C-4 -6 1 -1 7 -5 M-8 2 C-3 0 2 5 9 1", mark: "M-6 -8 L-5 8 M5 -9 L7 7" },
  { fill: PAPER, shade: PAPER_D, light: PAPER, shape: "M-11 -7 C-6 -12 0 -9 5 -10 C11 -9 13 -3 11 2 C11 8 5 9 0 9 C-6 11 -12 8 -12 2 C-13 -2 -13 -5 -11 -7 Z", folds: "M-6 -8 C-7 -2 -2 1 -4 7 M3 -9 C1 -3 6 0 4 7" },
  { fill: YELLOW, shade: YELLOW_D, light: YELLOW_L, shape: "M-5 -12 C0 -13 5 -12 5 -7 C5 -2 7 0 11 3 C15 7 11 11 6 10 C0 10 -6 7 -7 1 C-8 -4 -9 -10 -5 -12 Z", folds: "M-6 -7 C-2 -6 2 -6 5 -7 M-5 0 C-1 0 2 2 4 6", mark: "M-6.4 -9 C-2 -8 2 -8 5 -9" },
  { fill: GREEN, shade: GREEN_D, light: "#7ED6A3", shape: "M-12 -4 C-10 -11 -4 -9 0 -11 C6 -12 12 -8 11 -2 C14 3 10 9 4 8 C0 11 -7 10 -10 6 C-13 3 -13 -1 -12 -4 Z", folds: "M-8 -3 C-2 -5 0 2 7 -3 M-6 4 C-1 2 3 6 7 3" },
  { fill: "#B79BE0", shade: "#8566B8", light: "#DACBF2", shape: "M-10 -8 C-5 -11 1 -12 6 -9 C12 -7 12 -1 11 4 C8 10 2 9 -3 10 C-9 10 -13 5 -12 0 C-12 -4 -12 -6 -10 -8 Z", folds: "M-7 -6 C-3 -1 -7 2 -4 8 M2 -9 C5 -4 1 0 5 7" },
  { fill: "#8FB8F4", shade: "#5E8FDB", light: "#D3E2FA", shape: "M-5 -11 C0 -13 6 -11 5 -6 C5 -1 8 1 11 4 C14 8 9 11 4 10 C-2 10 -7 6 -7 0 C-8 -5 -9 -9 -5 -11 Z", folds: "M-6 -5 C-2 -4 2 -4 5 -6 M-4 2 C0 2 2 4 4 7", mark: "M-6.6 -8 C-2 -7 2 -7 5 -8" },
];
const Cloth = ({ i, t, sx, sy }: { i: number; t: number; sx: number; sy: number }) => {
  const p = piece(i, t);
  const c = CLOTH[i];
  const z = -13 - ((i * 5) % 4) * 3;
  const [x, y] = cam.point(inDrum(z, sx, sy)(p.x * DRUM, p.y * DRUM));
  // it is pressed flat against the wall when it lands, along the line to the middle of the drum
  const out = (Math.atan2(p.y, p.x) * 180) / Math.PI;
  const s = cam.scaleAt(z) * 1.02;
  return (
    <g transform={`translate(${x} ${y}) rotate(${out}) scale(${s * (1 - p.flat * 0.8)} ${s * (1 + p.flat * 0.5)}) rotate(${(p.angle * 180) / Math.PI - out})`} strokeLinecap="round" strokeLinejoin="round">
      <path d={c.shape} fill={c.fill} {...d} strokeWidth={2.7} />
      {c.mark && <path d={c.mark} fill="none" stroke={c.light} strokeWidth="2.4" />}
      <path d={c.folds} fill="none" stroke={c.shade} strokeWidth="2.1" />
      <path d="M-8 -6 C-6 -8 -4 -8.6 -2 -8.6" fill="none" stroke={c.light} strokeWidth="1.8" />
    </g>
  );
};

export const WasherObject: Draw = ({ t: time }) => {
  const t = time * 0.75; // the whole wash in slow motion
  const c = t % LOOP;
  const spin = drumAngle(t);
  const speed = Math.abs(drumSpeed(t));
  const blur = Math.min(1, Math.max(0, (speed - 24) / 14)); // fast turning melts holes and lifters into rings
  const mm = tubShake(t) * (W / 598);
  const swing = (spin * Math.PI) / 180;
  const [sx, sy] = [Math.cos(swing) * mm, Math.sin(swing) * mm * 0.8];
  const tremble = Math.min(0.4, mm * 0.15) * Math.sin(t * 0.42); // the case sways a little, it does not shake
  const theta = (doorAngle(t) * Math.PI) / 180;
  const back = soft(doorAngle(t), 0, 30); // the inner side of the door fades away before the glass, so the wash shows softly
  const on = soft(c, DOOR_SHUT + 6, DOOR_SHUT + 18) * (1 - soft(c, DOOR_OPEN - 8, DOOR_OPEN + 2));
  const ready = soft(c, 238, 250);
  const rpm = spinRpm(t);
  const water = Math.min(1, Math.max(0, (c - 24) / 26)) * (1 - Math.min(1, Math.max(0, (c - 160) / 14)));
  const appear = soft(time, 0, 24);
  const wet = inDrum(DEEP * 0.4, sx, sy);
  const wall = (n: number) => inDrum(n, sx, sy);

  /* door: hinge on the left, dx measured from its middle, n outwards */
  const HINGE = RING + 1;
  const G = (dx: number, dy: number, n = 0): Vec3 => F(C[0] - HINGE + (dx + HINGE) * Math.cos(theta) - n * Math.sin(theta), C[1] + dy, 1 + (dx + HINGE) * Math.sin(theta) + n * Math.cos(theta));
  const seesFront = cam.point(G(20, 0, 3))[0] - cam.point(G(-20, 0, 3))[0] > 0;
  const plane = (n: number) => (dx: number, dy: number) => G(dx, dy, n);
  const minutes = Math.round(79 * Math.min(1, Math.max(0, 1 - (c - 24) / 212)));
  const left = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

  const drum = (
    <>
      {/* drum wall seen from the front: a steel tube, its far end smaller */}
      <path d={circle(wall(-6), DRUM)} fill={STEEL_D} />
      {[-14, -22, -30, -38].map((n, i) => <path key={n} d={circle(wall(n), DRUM)} fill={["#96A0B0", "#9FA9B9", "#A9B2C1", "#B2BBC9"][i]} />)}
      {/* rows of holes run round with the drum */}
      {[-12, -18, -24, -30, -36, -42].map((n, r) =>
        Array.from({ length: 30 }, (_, k) => {
          const g = ((k * 12 + spin + (r % 2) * 6) * Math.PI) / 180;
          const [x, y] = cam.point(wall(n)(Math.cos(g) * DRUM, Math.sin(g) * DRUM));
          return <circle key={`${n}${k}`} cx={x} cy={y} r={0.75} fill={STEEL_DD} opacity={0.85 * (1 - blur)} />;
        }),
      )}
      {[-16, -26, -36].map((n) => <path key={n} d={circle(wall(n), DRUM)} fill="none" stroke={STEEL_DD} strokeWidth="1.4" opacity={0.6 * blur} />)}
      {/* back wall with the raised three-armed star */}
      <path d={circle(wall(DEEP), DRUM)} fill={STEEL} stroke={STEEL_DD} strokeWidth="1.6" />
      <path d={circle(wall(DEEP), DRUM * 0.9)} fill="none" stroke={STEEL_D} strokeWidth="1.2" />
      {[0, 120, 240].map((a) => {
        const at = (r: number, g: number): Vec3 => { const q = ((a + spin + g) * Math.PI) / 180; return wall(DEEP + 1)(Math.cos(q) * r * DRUM, Math.sin(q) * r * DRUM); };
        const lens = [...Array.from({ length: 9 }, (_, i) => at(0.8, 14 + i * 11.5)), ...Array.from({ length: 9 }, (_, i) => at(0.8 - 0.38 * Math.sin(((8 - i) / 8) * Math.PI) - 0.02, 106 - i * 11.5))];
        return (
          <g key={a} opacity={1 - blur * 0.75}>
            <path d={cam.path(lens)} fill={STEEL_D} stroke={STEEL_DD} strokeWidth="1.3" strokeLinejoin="round" />
            {[30, 45, 60, 75, 90].map((g, i) => <path key={g} d={line([at(0.72, g), at(0.72 - 0.03, g)])} stroke={STEEL_DD} strokeWidth="1.9" strokeLinecap="round" opacity={i % 2 ? 1 : 0.8} />)}
            {[45, 60, 75].map((g) => <path key={g} d={line([at(0.6, g), at(0.58, g)])} stroke={STEEL_DD} strokeWidth="1.8" strokeLinecap="round" />)}
            <path d={line([at(0.24, 0), at(0.86, 0)])} stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
          </g>
        );
      })}
      <path d={circle(wall(DEEP + 2), DRUM * 0.2)} fill={STEEL} stroke={STEEL_DD} strokeWidth="1.4" />
      {/* three lifters: hollow ribs along the wall */}
      {[60, 180, 300].map((a) => {
        const at = (r: number, g: number, n: number): Vec3 => { const q = ((a + spin + g) * Math.PI) / 180; return wall(n)(Math.cos(q) * r * DRUM, Math.sin(q) * r * DRUM); };
        return (
          <g key={a} opacity={1 - blur * 0.85} strokeLinejoin="round">
            <path d={cam.path([at(1, -9, -8), at(0.86, -3.5, -8), at(0.86, -3.5, DEEP + 2), at(1, -9, DEEP + 2)])} fill={STEEL_D} stroke={INK} strokeWidth="1.5" />
            <path d={cam.path([at(1, 9, -8), at(0.86, 3.5, -8), at(0.86, 3.5, DEEP + 2), at(1, 9, DEEP + 2)])} fill={STEEL_DD} stroke={INK} strokeWidth="1.5" />
            <path d={cam.path([at(1, -9, -7), at(0.86, -4, -7), at(0.84, 0, -7), at(0.86, 4, -7), at(1, 9, -7)])} fill={STEEL} stroke={INK} strokeWidth="1.8" />
          </g>
        );
      })}
    </>
  );
  const level = DRUM * 0.86; // a shallow pool, no more
  const glassFill = blend(soft(c, 4, 20), SKY, "#A9C4E8");
  return (
    <g transform={SMALL}>
      <g {...growUp(appear, at(0, 0)[1])}><Bathroom /></g>
      <g {...growUp(soft(time, 5, 26), at(W, 0)[1])}><g transform={`translate(${tremble} 0)`}>
        {[[8, 4], [W - 8, 4]].map(([u]) => { const [x, y] = cam.point(F(u, H, -4)); return <path key={u} d={`M${x} ${y - 1} V${y + 4}`} {...o} strokeWidth={8} />; })}
        {(() => { const [x, y] = cam.point(S(D - 10, H, -4)); return <path d={`M${x} ${y - 1} V${y + 3}`} {...o} strokeWidth={7} />; })()}
        {/* side with its pressed ovals, front, worktop */}
        <path d={cam.path([S(0, 0), S(D, 0), S(D, H), S(0, H)])} fill={CASE_D} {...o} />
        {[0, 5].map((k) => <path key={k} d={rect((a, b) => S(a, b), 18 + k * 2.4, 36 + k, D - 24 - k * 2.4, H - 28 - k, 22 - k, 0)} fill="none" stroke={CASE_S} strokeWidth="2" />)}
        <path d={rect(F, 0, 0, W, H, 3)} fill={CASE} {...o} />
        <path d={cam.path([F(W - 9, 30), F(W - 1.6, 30), F(W - 1.6, H - 2), F(W - 13, H - 2)])} fill={CASE_D} {...none} opacity="0.75" />
        <path d={cam.path([F(0, H - 3), F(W, H - 3), F(W, H), F(0, H)])} fill={INK} />
        <path d={cam.path([F(-1.4, 0, 2), F(W + 0.8, 0, 2), S(D, 0, 1), U(-1.4, D)])} fill={PAPER} {...o} strokeWidth={3.4} />
        <path d={cam.path([F(-1.4, 0, 2), F(W + 0.8, 0, 2), F(W + 0.8, 3.4, 2), F(-1.4, 3.4, 2)])} fill={CASE_D} {...thin} />
        <path d={line([U(8, 20), U(60, 20)])} stroke={CASE_D} strokeWidth="2" strokeLinecap="round" />

        {/* on top: folded towels and a detergent bottle; they only rattle when the shake passes through the case */}
        {(() => {
          const [x, y] = cam.point(U(28, 40));
          const [bx, by] = cam.point(U(82, 46));
          return (
            <>
              {[[YELLOW, YELLOW_D], [BLUE_L, BLUE], [RED, RED_D]].map(([fill, shade], i) => (
                <g key={fill} transform={`translate(${x + (i - 1) * 1.4 + tremble * i} ${y - 5 - i * 7.2})`}>
                  <path d="M-21 4 Q-24 0 -21 -4 H20 Q24 0 20 4 Z" fill={fill} {...thin} />
                  <path d="M-17 1.4 H8" stroke={shade} strokeWidth="1.6" strokeLinecap="round" />
                </g>
              ))}
              <g transform={`translate(${bx} ${by}) rotate(${tremble * 3})`}>
                <path d="M-10 1 V-14 Q-10 -19 -6 -20 V-24 H3 V-20 Q11 -19 11 -10 V1 Z" fill="#8566B8" {...thin} />
                <path d="M4 -16 Q8 -15 8 -10 V-5 Q5 -5 4 -8 Z" fill={PAPER} stroke={INK} strokeWidth="1.6" />
                <rect x="-7.6" y="-29.4" width="12" height="6.4" rx="1.6" fill={PAPER} {...thin} />
                <rect x="-7.6" y="-13" width="9.4" height="9.4" rx="1.4" fill={PAPER} stroke={INK} strokeWidth="1.5" />
                <path d="M-5.4 -7.4 q1.2 -1.6 2.4 0 t2.4 0" fill="none" stroke={BLUE} strokeWidth="1.5" strokeLinecap="round" />
              </g>
            </>
          );
        })()}

        {/* ---- panel ---- */}
        <path d={line([F(1.6, 0.172 * H), F(W - 1.6, 0.172 * H)])} stroke={INK} strokeWidth="2.6" />
        <path d={line([F(0.36 * W, 4.6), F(0.36 * W, 0.172 * H)])} stroke={INK} strokeWidth="1.8" />
        <path d={rect(F, 0.075 * W, 0.05 * H, 0.3 * W, 0.128 * H, 2.4)} fill={STEEL} {...thin} />
        <path d={rect(F, 0.075 * W, 0.05 * H, 0.3 * W, 0.092 * H, 2)} fill={STEEL_D} {...none} />
        <path d={line([F(0.1 * W, 0.115 * H), F(0.24 * W, 0.115 * H)])} stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />
        {(() => {
          const at = (dx: number, dy: number) => F(0.485 * W + dx, 0.09 * H + dy, 3);
          const g = ((-90 + soft(t, 14, 28) * 120) * Math.PI) / 180;
          return (
            <>
              {Array.from({ length: 11 }, (_, i) => { const q = ((-210 + i * 24) * Math.PI) / 180; const [x, y] = cam.point(at(Math.cos(q) * 9.4, Math.sin(q) * 9.4)); return <circle key={i} cx={x} cy={y} r="0.75" fill={i === 6 ? blend(on, GREY, RED) : GREY} />; })}
              <path d={circle(at, 6.8)} fill={STEEL} {...thin} />
              <path d={circle(at, 4.6)} fill={PAPER} stroke={INK} strokeWidth="1.3" />
              <path d={line([at(Math.cos(g) * 2, Math.sin(g) * 2), at(Math.cos(g) * 6, Math.sin(g) * 6)])} stroke={RED} strokeWidth="2.2" strokeLinecap="round" />
            </>
          );
        })()}
        <path d={rect(F, 0.61 * W, 0.045 * H, 0.89 * W, 0.135 * H, 1.8)} fill="#15161A" {...thin} />
        {on > 0 && (() => {
          const [x, y] = cam.point(F(0.75 * W, 0.112 * H));
          const text = rpm > 40 ? String(Math.min(1400, Math.round(rpm / 100) * 100) || 100) : c > 242 ? "0:00" : left;
          return <text x={x} y={y} textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="12.4" letterSpacing="0.8" opacity={on} fill={blend(ready, "#FF6A5E", "#7ED6A3")}>{text}</text>;
        })()}
        {(() => { const [x, y] = cam.point(F(0.945 * W, 0.09 * H, 1)); return <g transform={`translate(${x} ${y})`}><circle r="3.4" fill={PAPER_D} /><circle r="3.4" fill={blend(0.5 - 0.5 * Math.cos(t * 0.12), RED, RED_D)} opacity={on} /><circle r="3.4" fill={GREEN} opacity={on * ready} /><circle r="3.4" fill="none" stroke={INK} strokeWidth="1.6" /></g>; })()}

        {/* filter flap, bottom right */}
        <path d={rect(F, 0.72 * W, 0.845 * H, 0.94 * W, 0.965 * H, 3)} fill={CASE} stroke={CASE_S} strokeWidth="2" />
        <path d={line([F(0.8 * W, 0.865 * H), F(0.86 * W, 0.865 * H)])} stroke={STEEL_D} strokeWidth="2.4" strokeLinecap="round" />

        {/* ---- the hole: tub, drum, laundry, water, rubber seal ---- */}
        <path d={circle((x, y) => F(C[0] + x, C[1] + y, 0.4), HOLE + 5)} fill={CASE_D} stroke={INK} strokeWidth="2.6" />
        <Own.clipPath id="washer-hole"><path d={circle((x, y) => F(C[0] + x, C[1] + y, 0.4), HOLE + 1)} /></Own.clipPath>
        <Own.g clipPath="url(#washer-hole)">
          <path d={circle((x, y) => F(C[0] + x, C[1] + y, 0.4), HOLE + 2)} fill={INK} />
          {drum}
          {water > 0 && <path d={cam.path([...Array.from({ length: 13 }, (_, i) => wet(-DRUM + (i * DRUM) / 6, DRUM + 1.4 - water * (DRUM - level) + Math.sin(i * 1.3 + t / 3) * Math.min(1, speed / 8) * 1.3)), wet(DRUM, DRUM + 12), wet(-DRUM, DRUM + 12)])} fill={BLUE_L} opacity="0.7" />}
          {Array.from({ length: PIECES }, (_, i) => i).sort((a, b) => ((b * 5) % 4) - ((a * 5) % 4)).map((i) => <Cloth key={i} i={i} t={t} sx={sx} sy={sy} />)}
          {/* in the spin the ring of cloth smears */}
          {blur > 0 && [0.62, 0.76, 0.9].map((r, i) => <path key={r} d={circle(wall(-12), DRUM * r, spin + i * 90, spin + i * 90 + 200)} fill="none" stroke={[RED, BLUE_L, YELLOW][i]} strokeWidth="4" strokeLinecap="round" opacity={0.38 * blur} />)}
          {water > 0.3 && speed > 4 && [0, 1, 2, 3, 4].map((i) => { const k = ((t * 0.0225 + i * 0.21) % 1); const [x, y] = cam.point(wet((i - 2) * 11 + Math.sin(i * 9) * 4, DRUM * (0.72 - Math.sin(k * Math.PI) * (0.22 + (i % 3) * 0.12)))); return <circle key={i} cx={x} cy={y} r={1.5 + (i % 2) * 0.6} fill={SKY} stroke={INK} strokeWidth="0.9" opacity={Math.sin(k * Math.PI)} />; })}
          {/* rubber seal: folds that stand still; its inner lip follows the tub */}
          <path d={circle((x, y) => F(C[0] + x, C[1] + y, -1), HOLE - 0.4)} fill="none" stroke={SEAL} strokeWidth="6.4" />
          <path d={circle((x, y) => F(C[0] + x + sx * 0.5, C[1] + y + sy * 0.5, -5), HOLE - 1.4)} fill="none" stroke={SEAL_D} strokeWidth="3" />
          <path d={circle((x, y) => F(C[0] + x, C[1] + y, -1), HOLE - 0.2, 190, 300)} fill="none" stroke="#A9B5BC" strokeWidth="1.8" strokeLinecap="round" />
        </Own.g>
        <path d={circle((x, y) => F(C[0] + x, C[1] + y, 0.4), HOLE + 2.6)} fill="none" stroke={INK} strokeWidth="2.4" />
        {/* water running down inside the glass while it fills */}
        {c > 24 && c < 72 && [0, 1, 2].map((i) => { const k = Math.min(1, Math.max(0, (c - 24 - i * 6) / 34)); const [x0, y0] = cam.point(F(C[0] - 10 + i * 9, C[1] - GLASS + 5, -2)); return k > 0 && k < 1 ? <path key={i} d={`M${x0} ${y0} q${2 - i} ${k * 14} 0 ${k * 26} t0 ${k * 16}`} fill="none" stroke={SKY} strokeWidth="2.4" strokeLinecap="round" opacity={0.9 * puff(k)} /> : null; })}

        {/* ---- door ---- */}
        {seesFront ? (
          <g strokeLinejoin="round">
            {back > 0 && <path d={circle(plane(-2), RING)} fill={CASE_S} {...o} strokeWidth={4} opacity={back} />}
            <path d={`${circle(plane(4), RING)} ${circle(plane(4), GLASS)}`} fillRule="evenodd" fill={PAPER} {...o} strokeWidth={4} />
            <path d={circle(plane(4), RING - 2.6, -60, 40)} fill="none" stroke={CASE_D} strokeWidth="3.4" strokeLinecap="round" />
            <path d={`${circle(plane(4.6), BLACK)} ${circle(plane(4.6), GLASS)}`} fillRule="evenodd" fill={DARK} stroke={INK} strokeWidth="2.2" />
            <path d={circle(plane(4.8), (BLACK + GLASS) / 2, 200, 262)} fill="none" stroke="#6A7282" strokeWidth="2.6" strokeLinecap="round" />
            {/* glass bowl: a light tint, thick curved light at its lower edge, reflections */}
            <path d={circle(plane(4), GLASS)} fill={glassFill} opacity="0.2" />
            <path d={circle(plane(-6), GLASS * 0.84)} fill="none" stroke={PAPER} strokeWidth="1.5" opacity="0.5" />
            <path d={circle(plane(3), GLASS * 0.9, 50, 118)} fill="none" stroke={PAPER} strokeWidth="3" strokeLinecap="round" opacity="0.65" />
            <path d={circle(plane(3), GLASS * 0.84, 196, 246)} fill="none" stroke={PAPER} strokeWidth="4.4" strokeLinecap="round" opacity="0.9" />
            <path d={circle(plane(3), GLASS * 0.84, 256, 264)} fill="none" stroke={PAPER} strokeWidth="4.4" strokeLinecap="round" opacity="0.9" />
            {/* grip on the right */}
            <path d={cam.path([G(RING - 8, -9, 5), G(RING - 1.4, -9, 5), G(RING - 0.4, 0, 5), G(RING - 1.4, 9, 5), G(RING - 8, 9, 5)])} fill={STEEL} {...thin} />
            <path d={line([G(RING - 5.4, -5, 5.2), G(RING - 5.4, 5, 5.2)])} stroke={STEEL_DD} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ) : (
          <g strokeLinejoin="round">
            {/* seen from inside: rim, dark frame, the glass bowl standing out towards us */}
            <path d={circle(plane(4), RING)} fill={CASE_S} {...o} strokeWidth={4} />
            <path d={circle(plane(-2), RING)} fill={PAPER} {...o} strokeWidth={4} />
            <path d={circle(plane(-2.2), BLACK)} fill={PAPER_D} stroke={INK} strokeWidth="1.8" />
            {[-2, -6, -10, -14].map((n, i) => <path key={n} d={circle(plane(n), GLASS * (1 - i * 0.045))} fill={i === 3 ? SKY : "#B9D0F0"} stroke={i === 0 || i === 3 ? INK : "none"} strokeWidth="2" opacity={i === 0 ? 1 : 0.85} />)}
            <path d={circle(plane(-14.4), GLASS * 0.66, 150, 250)} fill="none" stroke={PAPER} strokeWidth="3.4" strokeLinecap="round" />
            <path d={cam.path([G(RING - 5, -4, -2.4), G(RING - 1, -4, -2.4), G(RING - 1, 4, -2.4), G(RING - 5, 4, -2.4)])} fill={STEEL} {...thin} strokeWidth={1.8} />
          </g>
        )}
        {/* hinge */}
        <path d={cam.path([F(C[0] - HINGE - 2, C[1] - 11, 1), F(C[0] - HINGE + 3, C[1] - 11, 1), F(C[0] - HINGE + 3, C[1] + 11, 1), F(C[0] - HINGE - 2, C[1] + 11, 1)])} fill={STEEL} {...thin} />
        {/* the click of the latch */}
        {(() => { const k = (c - DOOR_SHUT - 5) / 20; if (k <= 0 || k >= 1) return null; const [x, y] = cam.point(F(C[0] + RING + 3, C[1], 4)); return [-32, 0, 32].map((g) => <path key={g} d={`M${3 + k * 4} 0 H${8 + k * 7}`} {...d} strokeWidth={2.8} opacity={puff(k)} transform={`translate(${x} ${y}) rotate(${g})`} />); })()}
      </g></g>
      <g {...growFrom(soft(time, 10, 28), ...at(-25, -11))}><Basket /></g>
    </g>
  );
};
