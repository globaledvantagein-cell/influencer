import { soft } from "./calm";
import { PlateBase, rect, sideWall, tonesOf } from "./cityParts";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_L, back, d, ease, none, o, reach } from "./objectStyle";
import { layOn, ring } from "./paperShapes";
import { Block, Line } from "./SolidParts";
import { type Space, growFrom, growUp } from "./solidShapes";
import { BEGIN, CARD_BACK, CARD_GONE, CHOOSE, KEYS, LOOP, PAY, SHUTTER, TAKE, cardIn, noteSag, notesOut, shutterOpen } from "./atmMotion";
import { swell } from "./motion";
import { type Vec3, camera } from "./physics";
import { during, soften, tint } from "./softSteps";
import { Own } from "./ownIds";

/**
 * Cash machine in a free-standing housing, as they stand on German squares: canopy, side wall with a service door and
 * vents, paving with the yellow line behind which the next one waits. Built after real machines: steel front, lit sign, a screen deep in a niche under a lamp
 * with keys down both sides, the green see-through mouth for the card, a steel keypad on a sloping shelf, and the cash
 * slot with its shutter below. Card, shutter and notes are simulated (atmMotion.ts).
 * The order is the real one: card in, PIN, amount, card back, then the money: a 10, a 20 and a 50 in their true
 * proportions (127 × 67, 133 × 72, 140 × 77 mm) and colours, with the round, pointed and Renaissance windows they carry.
 */
const NAVY = "#16264A";
const STEEL = "#C3CBD8";
const STEEL_D = "#8D97A8";
const STEEL_L = "#E6EBF3";
const MINT = "#7ED6A3";

const lens = camera(98, 100, 760);
const cam = (() => {
  const [ys, yc, ps, pc] = [-22, 9].flatMap((v) => [Math.sin((v * Math.PI) / 180), Math.cos((v * Math.PI) / 180)]);
  /** The machine is turned to show its right side, seen a little from above, and made smaller to leave room for the ground. */
  const point = ([x, y, z]: Vec3) => {
    const [u, w] = [(x - 98) * yc + z * ys, z * yc - (x - 98) * ys];
    const [v, near] = [(y - 100) * pc + w * ps, w * pc - (y - 100) * ps];
    return lens.point([91.5 + u * 0.88, 98.5 + v * 0.88, near * 0.88]);
  };
  const path = (points: Vec3[], isOpen = false) => `M${points.map((p) => point(p).map((n) => n.toFixed(2)).join(" ")).join(" L")}${isOpen ? "" : " Z"}`;
  return { point, path };
})();
/** The same place with x to the right, y away from us and z up from the ground, for the solid parts. */
const at: Space = (x, y, z = 0) => cam.point([x, 186 - z, -y]);
/** Lays a flat drawing (text, a lamp) onto the front, z in front of it. */
const onFront = (x: number, y: number, z: number) => layOn((u, v) => cam.point([x + u, y + v, z]), 0, 0);
const HOUSE = tonesOf(STEEL, "#7C8799", STEEL_L);
const DEEP_HOUSE = 58; // depth of the housing

/** Ground, housing and canopy. */
const Housing = ({ t }: { t: number }) => {
  const side = sideWall(at, 176);
  return (
    <>
      <Line dots={[at(24, -4), at(172, -4), at(192, 10), at(192, DEEP_HOUSE), at(172, DEEP_HOUSE)]} fill={INK} opacity={0.18} />
      <Block on={at} at={[24, 2, 0]} size={[150, DEEP_HOUSE - 4, 12]} tones={tonesOf("#3A3F4B", "#262A34", "#5A6172")} line={4} inner={1.4} />
      <Block on={at} at={[22, 0, 9]} size={[154, DEEP_HOUSE, 171]} tones={HOUSE} line={4.8} inner={1.8} />
      {/* side: blue band, service door with hinges and lock, vents, rivets */}
      <Line dots={rect(side, 0.8, 128, DEEP_HOUSE - 0.8, 142)} fill={BLUE_D} /><Line dots={rect(side, 8, 18, DEEP_HOUSE - 7, 120)} fill="#8995A8" stroke={INK} width={1.8} /><Line dots={[side(10, 20), side(10, 118), side(DEEP_HOUSE - 9, 118)]} isOpen stroke="#B6C0CF" width={1.4} />
      {[34, 98].map((z) => <Line key={z} dots={rect(side, 5.4, z, 9.6, z + 9)} fill={STEEL_L} stroke={INK} width={1.4} />)}<Line dots={ring(...side(DEEP_HOUSE - 12, 70), 2.4, 18)} fill={YELLOW} stroke={INK} width={1.3} /><Line dots={[side(DEEP_HOUSE - 12, 71.4), side(DEEP_HOUSE - 12, 68.8)]} isOpen stroke={INK} width={1} />
      {[96, 101, 106, 111].map((z) => <Line key={z} dots={[side(16, z), side(DEEP_HOUSE - 14, z)]} isOpen stroke="#3A3F4B" width={2} />)}{[26, 31, 36].map((z) => <Line key={z} dots={[side(16, z), side(DEEP_HOUSE - 14, z)]} isOpen stroke="#3A3F4B" width={2} />)}
      {/* canopy with its lamps */}
      <Block on={at} at={[17, -15, 178]} size={[164, DEEP_HOUSE + 18, 9]} tones={tonesOf(BLUE, BLUE_D, BLUE_L)} line={4.4} inner={1.6} /><Line dots={[at(19, -15, 184.6), at(179, -15, 184.6)]} isOpen stroke={BLUE_L} width={1.6} />
      <Line dots={[at(26, -11, 178), at(172, -11, 178)]} isOpen stroke={tint(YELLOW_L, YELLOW, 0.5 + 0.5 * Math.sin(t / 30))} width={1.8} />
    </>
  );
};
/** Shrinks to nothing in one point: what is taken away gets small instead of fading. */
const shrinkTo = (k: number, [x, y]: [number, number]) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${Math.max(0, k).toFixed(4)}) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`;
/** A bollard beside the machine. */
const Street = () => {
  const [bx, by] = at(13, -28);
  return (
    <g strokeLinejoin="round" strokeLinecap="round" transform={`translate(${bx.toFixed(2)} ${by.toFixed(2)})`}>
      <ellipse cx="2" cy="0" rx="8" ry="2.6" fill={INK} opacity="0.24" /><path d="M-5 0 V-30 A5 2.4 0 0 1 5 -30 V0 A5 2 0 0 1 -5 0 Z" fill={PAPER} stroke={INK} strokeWidth="2.6" /><path d="M1.6 -31.4 Q4 -31 4 -29.6 V0.4 Q3 1 1.6 1.2 Z" fill={PAPER_D} />{[-26, -16].map((v) => <path key={v} d={`M-4 ${v} Q0 ${v + 1.6} 4 ${v} V${v + 5} Q0 ${v + 6.6} -4 ${v + 5} Z`} fill={RED} />)}<path d="M-5 -30 A5 2 0 0 0 5 -30" fill="none" stroke={INK} strokeWidth="1.2" />
    </g>
  );
};
const quad = (a: Vec3, b: Vec3, c: Vec3, e: Vec3) => cam.path([a, b, c, e]);
const roundBox = (x0: number, y0: number, x1: number, y1: number, r: number, z: number) => {
  const points: Vec3[] = [];
  ([[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const).forEach(([cx, cy, from]) => {
    for (let k = 0; k <= 5; k++) points.push([cx + Math.cos(((from + k * 18) * Math.PI) / 180) * r, cy + Math.sin(((from + k * 18) * Math.PI) / 180) * r, z]);
  });
  return cam.path(points);
};
const thin = { ...d, strokeWidth: 2.2 };

/* ---------------------------------------------------------------- layout: x, y on the front, z towards us */
const [NL, NR, NT, NB] = [38, 162, 37, 97]; // niche
const DEEP = -30;
const [SL, SR, ST, SB] = [50, 122, 43, 91]; // screen on the back wall
const SHELF_FRONT: [number, number] = [130, 12]; // y, z of the shelf's front edge
/** A point on the sloping shelf: u across, v 0 at the back … 1 at the front, h above it. */
const onShelf = (u: number, v: number, h = 0): Vec3 => [u, NB + (SHELF_FRONT[0] - NB) * v - h, DEEP + (SHELF_FRONT[1] - DEEP) * v + h * 0.3];
const SLOT_Y = 144;

/* ---------------------------------------------------------------- notes */
type NoteKind = { value: string; w: number; h: number; fill: string; shade: string; light: string; window: (at: (u: number, v: number) => Vec3) => Vec3[] };
const MM = 0.56;
const arch = (cu: number, half: number, foot: number, spring: number, top: (k: number) => number) => (at: (u: number, v: number) => Vec3) => {
  const points = [at(cu - half, foot), at(cu - half, spring)];
  for (let k = 1; k < 12; k++) points.push(at(cu - half + (2 * half * k) / 12, spring - top(k / 12)));
  return [...points, at(cu + half, spring), at(cu + half, foot)];
};
const NOTES: NoteKind[] = [
  { value: "50", w: 140 * MM, h: 77 * MM, fill: "#F2A65A", shade: "#C9702A", light: "#FBD9B0", window: arch(0.5, 0.1, 0.84, 0.36, (k) => 0.17 * Math.sin(k * Math.PI) ** 0.7) },
  { value: "20", w: 133 * MM, h: 72 * MM, fill: "#86AEEB", shade: "#2F62B8", light: "#D3E2FA", window: arch(0.5, 0.1, 0.84, 0.42, (k) => 0.28 * (1 - Math.abs(k * 2 - 1) ** 1.6)) },
  { value: "10", w: 127 * MM, h: 67 * MM, fill: "#E98D86", shade: "#B53A36", light: "#F8D3CF", window: arch(0.5, 0.1, 0.84, 0.42, (k) => 0.2 * Math.sin(k * Math.PI)) },
];
/** A note as a surface in space: `at(u, v)` with u, v from 0 to 1, v = 0 at its top edge. */
const Note = ({ kind, at, scale }: { kind: NoteKind; at: (u: number, v: number) => Vec3; scale: number }) => {
  const edge = (n: number, f: (k: number) => Vec3) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const outline = [...edge(6, (k) => at(k, 0)), ...edge(6, (k) => at(1, k)), ...edge(6, (k) => at(1 - k, 1)), ...edge(6, (k) => at(0, 1 - k))];
  const strip = (u0: number, u1: number, v0 = 0, v1 = 1) => cam.path([...edge(6, (k) => at(u0, v0 + (v1 - v0) * k)), ...edge(6, (k) => at(u1, v1 - (v1 - v0) * k))]);
  const line = (points: Vec3[]) => cam.path(points, true);
  // the numeral is laid on with the surface's own directions, so it turns and foreshortens with the note
  const place = (u: number, v: number) => {
    const p = cam.point(at(u, v));
    const px = cam.point(at(u + 0.02, v));
    const py = cam.point(at(u, v + 0.02));
    const [kx, ky] = [0.02 * kind.w, 0.02 * kind.h];
    return `matrix(${(px[0] - p[0]) / kx} ${(px[1] - p[1]) / kx} ${(py[0] - p[0]) / ky} ${(py[1] - p[1]) / ky} ${p[0]} ${p[1]})`;
  };
  const shape = kind.window(at);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={cam.path(outline)} fill={kind.fill} stroke={INK} strokeWidth={3.4 * scale} />
      <path d={strip(0.02, 0.17, 0.03, 0.97)} fill={kind.light} />
      <path d={strip(0.84, 0.93, 0.02, 0.98)} fill={STEEL_L} stroke={kind.shade} strokeWidth="0.8" />
      {[0.18, 0.4, 0.62, 0.84].map((v) => <path key={v} d={cam.path([at(0.885, v - 0.07), at(0.915, v), at(0.885, v + 0.07), at(0.855, v)])} fill={YELLOW} stroke={kind.shade} strokeWidth="0.5" />)}
      {/* wave lines behind the window */}
      {[0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((v) => <path key={v} d={line(edge(16, (k) => at(0.2 + k * 0.62, v + Math.sin(k * 12 + v * 9) * 0.03)))} fill="none" stroke={kind.light} strokeWidth="1" />)}
      {/* the window or gate, with its inner arch */}
      <path d={cam.path(shape)} fill={kind.light} stroke={kind.shade} strokeWidth="2.2" />
      <path d={cam.path([at(0.45, 0.84), at(0.45, 0.46), at(0.5, 0.36), at(0.55, 0.46), at(0.55, 0.84)])} fill={kind.shade} opacity="0.55" />
      <path d={line([at(0.36, 0.86), at(0.64, 0.86)])} stroke={kind.shade} strokeWidth="2.4" />
      <path d={line([at(0.38, 0.4), at(0.38, 0.84)])} stroke={kind.shade} strokeWidth="1.4" />
      <path d={line([at(0.62, 0.4), at(0.62, 0.84)])} stroke={kind.shade} strokeWidth="1.4" />
      {/* twelve stars in an arc to the left */}
      {Array.from({ length: 7 }, (_, i) => { const a = (100 + i * 26) * (Math.PI / 180); const [sx, sy] = cam.point(at(0.32 + Math.cos(a) * 0.09, 0.42 + Math.sin(a) * 0.2)); return <circle key={i} cx={sx} cy={sy} r="0.9" fill={YELLOW} stroke={kind.shade} strokeWidth="0.35" />; })}
      <g transform={place(0.035, 0.32)}><text fontFamily="Barlow Condensed" fontWeight="700" fontSize="12.5" fill={kind.shade}>{kind.value}</text></g>
      <g transform={place(0.665, 0.92)}><text fontFamily="Barlow Condensed" fontWeight="700" fontSize="15" fill={kind.shade}>{kind.value}</text></g>
      <g transform={place(0.2, 0.17)}><text fontFamily="Inter" fontWeight="700" fontSize="4.6" fill={kind.shade}>EURO</text></g>
      <path d={line([at(0.05, 0.9), at(0.13, 0.9)])} stroke={kind.shade} strokeWidth="1.6" />
      <path d={cam.path(outline)} fill="none" stroke={INK} strokeWidth={3.4 * scale} />
    </g>
  );
};

export const AtmObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const c = t % LOOP;
  const swallowed = cardIn(c);
  const cardAway = c > CARD_BACK ? reach(c, [CARD_GONE, CARD_GONE + 20], [0, 1]) : t >= LOOP ? 1 - reach(c, [0, 13], [0, 1]) : 0;
  const cardLit = 1 - soften(c, 16, 28) + during(c, CARD_BACK - 4, CARD_GONE + 14, 10) + soften(c, LOOP - 12, LOOP);
  const pulse = 0.5 - 0.5 * Math.cos((c / 25) * Math.PI * 2); // lamps swell and fade, they do not blink
  const icon = (c / 25) % 1; // the small card on the screen, on its way to the reader
  const out = notesOut(c);
  const sag = noteSag(c);
  const flap = shutterOpen(c);
  const belts = 720 * soften(c, CARD_GONE - 4, PAY + 22); // the screws of the note belts turn twice
  const digits = KEYS.filter((k) => c >= k - 1).length;
  const pressed = [4, 1, 8, 6];
  const press = (at: number) => swell((c - at + 4) / 10);
  const appear = soft(time, 0, 18);

  /* notes: pushed out flat, then drawn free, turned to face us and spread */
  const free = reach(c, [TAKE, TAKE + 30], [0, 1]);
  const leave = reach(c, [212, 248], [0, 1]);
  const spread = reach(c, [TAKE + 12, TAKE + 44], [0, 1]);
  const float = Math.sin(t / 13) * free;
  const noteAt = (kind: NoteKind, i: number) => (u: number, v: number): Vec3 => {
    const x = (u - 0.5) * kind.w;
    const depth = v * kind.h * 1; // v = 0 at the edge still in the machine
    // in the slot: straight out towards us, sagging more towards the free edge
    const z0 = SHELF_FRONT[1] + 1 - (1 - out) * 46 + depth;
    const past = Math.max(0, z0 - SHELF_FRONT[1]) / 44;
    const flat: Vec3 = [84 + x, SLOT_Y - i * 0.9 + past * past * sag * 6.4, z0];
    // free: standing upright, fanned round a point below, waving a little like paper does
    const turn = ((i - 1) * 17 * spread + float * 1.6 + leave * (i - 1) * 8) * (Math.PI / 180);
    const wave = Math.sin(u * 3.1 + t / 9 + i) * 1.6 * free;
    const [px, py] = [x, (v - 1) * kind.h + 34 + 0];
    const up: Vec3 = [98 + (i - 1) * 21 * spread + px * Math.cos(turn) - (py - 46) * Math.sin(turn), 106 + Math.abs(i - 1) * 7 * spread - i * 5 * spread + float * 1.6 - leave * 60 + px * Math.sin(turn) + (py - 46) * Math.cos(turn) + 46, 62 + i * 3 + wave];
    // between the two it turns up about its long side
    const k = free;
    const mid = Math.sin(k * Math.PI);
    return [flat[0] + (up[0] - flat[0]) * k, flat[1] + (up[1] - flat[1]) * k + mid * (1 - v) * -6, flat[2] + (up[2] - flat[2]) * k + mid * 14 * v];
  };
  const notes = c > PAY - 1 && leave < 1 ? NOTES.map((kind, i) => <Note key={kind.value} kind={kind} at={noteAt(kind, i)} scale={0.75 + free * 0.25} />) : null;

  /* card: drawn in along z, half of it sticks out of the mouth at rest */
  const CX = 143;
  const CY = 75;
  const card = (u: number, v: number): Vec3 => [CX + (u - 0.5) * 23 + cardAway * 26 * cardAway, CY + v * 6.4 * (1 - swallowed) + cardAway * 38 * cardAway - Math.sin(cardAway * Math.PI) * 6, DEEP + 7 + (1 - swallowed) * 28 * v + cardAway * 74 + v * cardAway * 6 + 1];
  const gone = 1 - soft(cardAway, 0.45, 1); // the card is taken: it gets small on its way
  return (
    <>
      <PlateBase on={at} box={[0, -46, 196, DEEP_HOUSE + 8]} top="#CBD2DE" front="#8A95A9" right="#6F7A8E" high={7}>
        {[28, 56, 84, 112, 140, 168].map((x) => <Line key={x} dots={[at(x, -46), at(x, DEEP_HOUSE + 8)]} isOpen stroke="#AEB8C8" width={1.2} />)}{[-22, 2, 26, 50].map((y) => <Line key={y} dots={[at(0, y), at(196, y)]} isOpen stroke="#AEB8C8" width={1.2} />)}
        <Line dots={[at(34, -41), at(170, -41), at(170, -27), at(34, -27)]} fill={YELLOW} />
      </PlateBase>
      <g {...growFrom(soft(time, 8, 24), ...at(13, -28))}><Street /></g>
      <g {...growUp(appear, at(98, 0)[1])}>
      <Housing t={time} />
      <path d={cam.path([[25, 172, 0], [25, 9, 0], [172, 9, 0]], true)} fill="none" stroke={STEEL_L} strokeWidth="2.2" strokeLinecap="round" />
      {[[27, 13], [171, 13], [27, 170], [171, 170]].map(([x, y]) => <g key={`${x}${y}`} transform={onFront(x, y, 0)}><circle r="1.8" fill={STEEL_D} stroke={INK} strokeWidth="0.9" /><path d="M-1 0.4 L1 -0.4" stroke={INK} strokeWidth="0.7" /></g>)}
      {/* lit sign, standing proud of the front */}
      <path d={quad([32, 32, 0], [166, 32, 0], [166, 32, 9], [32, 32, 9])} fill={STEEL_D} {...thin} />
      <path d={roundBox(31, 10, 167, 31, 4, 9)} fill={BLUE} {...o} strokeWidth={4} />
      <path d={roundBox(35, 13.4, 163, 27.6, 2.4, 9)} fill="#FFFDF4" stroke={INK} strokeWidth="1.8" />
      <g transform={onFront(88, 20.4, 9)}>
        <text y="5" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="14.5" letterSpacing="1.4" fill={BLUE_D}>GELDAUTOMAT</text>
      </g>
      <g transform={onFront(148, 20.5, 9)}>
        <circle r="6.2" fill={YELLOW} {...thin} />
        <path d="M2.4 -2.8 A3.5 3.5 0 1 0 2.4 2.8 M-4 -1 H1.2 M-4 1 H0.6" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* ---- niche: ceiling with lamp, walls, back plate ---- */}
      <path d={quad([NL, NT, 0], [NR, NT, 0], [NR, NB + 4, 0], [NL, NB + 4, 0])} fill={INK} {...o} strokeWidth={4} />
      <path d={quad([NL, NT, 0], [NL, NT, DEEP], [NL, NB, DEEP], [NL, SHELF_FRONT[0], 0])} fill="#5A6172" />
      <path d={quad([NR, NT, 0], [NR, NT, DEEP], [NR, NB, DEEP], [NR, SHELF_FRONT[0], 0])} fill="#5A6172" />
      <path d={quad([NL, NT, 0], [NR, NT, 0], [NR, NT, DEEP], [NL, NT, DEEP])} fill="#3A3F4B" />
      <path d={quad([NL, NT, DEEP], [NR, NT, DEEP], [NR, NB, DEEP], [NL, NB, DEEP])} fill={STEEL_D} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={quad([60, NT, -7], [140, NT, -7], [136, NT, -17], [64, NT, -17])} fill={YELLOW_L} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d={quad([62, NT, -12], [138, NT, -12], [NR - 4, NB, DEEP], [NL + 4, NB, DEEP])} fill={YELLOW_L} opacity="0.2" />

      {/* screen with keys down both sides */}
      <path d={roundBox(SL - 4, ST - 4, SR + 4, SB + 4, 4, DEEP)} fill="#3A3F4B" {...thin} strokeWidth={2.8} />
      <path d={roundBox(SL, ST, SR, SB, 2.4, DEEP + 1)} fill={NAVY} stroke={INK} strokeWidth="1.8" />
      {[0, 1, 2, 3].map((i) => [44, 128].map((x) => {
        const isHit = i === 2 && x === 128 ? press(CHOOSE) : 0;
        return (
          <g key={`${i}${x}`}>
            <path d={roundBox(x - 4, 50 + i * 11 - 3, x + 4, 50 + i * 11 + 3, 1.2, DEEP + 0.5)} fill={INK} />
            <path d={roundBox(x - 3.4, 50 + i * 11 - 2.6, x + 3.4, 50 + i * 11 + 2.4, 1, DEEP + 3 - isHit * 2.6)} fill={tint(STEEL_L, YELLOW, isHit * 1.6)} stroke={INK} strokeWidth="1.3" />
          </g>
        );
      }))}
      <g transform={onFront(86, 67, DEEP + 1)}>
        {c < 27 && (
          <g opacity={(1 - soften(c, 19, 27)) * (t < LOOP ? 1 : soften(c, 0, 8))}>
            <text y="-14" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="11" fill={PAPER}>KARTE</text>
            <g transform={`translate(${-10 + icon * 16} 5)`} opacity={Math.min(1, 2.4 * Math.sin(icon * Math.PI))}>
              <rect x="-14" y="-8" width="25" height="16" rx="2.4" fill={BLUE_L} stroke={PAPER} strokeWidth="1.4" />
              <path d="M-14 -3 H11" stroke={NAVY} strokeWidth="2.8" />
            </g>
            <path d="M16 -3 l6 8 l-6 8" fill="none" stroke={MINT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity={0.35 + 0.65 * pulse} />
          </g>
        )}
        {c > 22 && c < 48 && (
          <g opacity={during(c, 22, 48, 7)}>
            <text y="-12" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="14" letterSpacing="2" fill={PAPER}>PIN</text>
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(${-22.5 + i * 15} 7)`}>
                <rect x="-6" y="-8" width="12" height="16" rx="2" fill="#24386A" stroke={tint(BLUE_L, YELLOW, during(c, i ? KEYS[i - 1] - 2 : 20, KEYS[i] + 2, 4))} strokeWidth="1.5" />
                {i < digits && <path d="M0 -4.6 V4.6 M-4 -2.3 L4 2.3 M4 -2.3 L-4 2.3" stroke={YELLOW} strokeWidth="2.2" strokeLinecap="round" transform={`scale(${back(c, KEYS[i] - 1, KEYS[i] + 7)})`} />}
              </g>
            ))}
          </g>
        )}
        {c > 43 && c < CHOOSE + 7 && [0, 1, 2, 3].map((i) => (
          <g key={i} opacity={during(c, 43, CHOOSE + 7, 5)} transform={`translate(8 ${-17 + i * 11.8})`}>
            <rect x="-14" y="-4.6" width="38" height="9.2" rx="1.6" fill={i === 2 ? tint("#24386A", YELLOW, soften(c, CHOOSE - 3, CHOOSE + 1)) : "#24386A"} stroke={BLUE_L} strokeWidth="1.1" />
            {Array.from({ length: i + 1 }, (_, k) => <rect key={k} x={-10 + k * 8} y="-2.4" width="6" height="4.8" rx="0.8" fill={i === 2 ? tint(MINT, INK, soften(c, CHOOSE - 3, CHOOSE + 1)) : MINT} />)}
          </g>
        ))}
        {c > CHOOSE + 1 && c < CARD_GONE + 7 && (
          <g opacity={during(c, CHOOSE + 1, CARD_GONE + 7, 6)}>
            <text y="-14" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="11" fill={PAPER}>KARTE</text>
            <g transform={`translate(${-18 + icon * 14} 0)`} opacity={Math.min(1, 2.4 * Math.sin(icon * Math.PI))}><rect y="-3" width="25" height="16" rx="2.4" fill={BLUE_L} stroke={PAPER} strokeWidth="1.4" />
              <path d="M0 2 h25" stroke={NAVY} strokeWidth="2.8" /></g>
          </g>
        )}
        {c > CARD_GONE + 1 && c < PAY + 4 && (
          <g opacity={during(c, CARD_GONE + 1, PAY + 4, 5)}>
            {[0, 1, 2].map((i) => { const k = ((t * 0.045 + i / 3) % 1); return <g key={i} opacity={Math.sin(k * Math.PI)}><rect x={-30 + k * 42} y="-8" width="18" height="11" rx="1.4" fill={MINT} stroke={PAPER} strokeWidth="1.1" /></g>; })}
            <path d={`M-26 14 H26`} stroke="#24386A" strokeWidth="4" strokeLinecap="round" />
            <path d={`M-26 14 h${52 * Math.min(1, (c - CARD_GONE - 3) / (PAY - CARD_GONE - 4))}`} stroke={MINT} strokeWidth="4" strokeLinecap="round" />
          </g>
        )}
        {c >= PAY && (
          <g transform={`scale(${back(c, PAY, PAY + 16)})`} opacity={during(c, PAY, LOOP, 9)}>
            <circle r="16" fill={GREEN} {...d} />
            <path d="M-7 0.5 L-2 6.4 L8.4 -6" fill="none" stroke={PAPER} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ease(c, PAY + 7, PAY + 24)} />
          </g>
        )}
        <path d="M-33 22 L-17 -23 h9 L-24 22 Z" fill={PAPER} opacity="0.09" />
      </g>

      {/* receipt slot and the green mouth of the card reader */}
      <path d={roundBox(134, 42, 156, 51, 1.6, DEEP + 1)} fill={STEEL} {...thin} />
      <path d={cam.path([[138, 46.6, DEEP + 1.5], [152, 46.6, DEEP + 1.5]], true)} {...thin} strokeWidth={2.8} />
      <path d={roundBox(130, 56, 157, 93, 3, DEEP + 1)} fill={STEEL} {...thin} />
      <path d={roundBox(131.6, 62, 155.4, 89, 9, DEEP + 7)} fill={tint(GREEN, MINT, Math.min(1, cardLit) * pulse)} {...d} strokeWidth={2.8} />
      <path d={cam.path([[134.6, 75, DEEP + 7.5], [152.4, 75, DEEP + 7.5]], true)} stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
      {(swallowed < 0.99 && !(c > CARD_BACK && cardAway >= 0.995)) && gone > 0 && (
        <g transform={shrinkTo(gone, cam.point(card(0.5, 0.5)))} strokeLinejoin="round">
          <path d={cam.path([card(0, 0), card(1, 0), card(1, 1), card(0, 1)])} fill={RED} {...d} strokeWidth={2.6} />
          <path d={cam.path([card(0.74, 0.02), card(0.98, 0.02), card(0.98, 0.98), card(0.74, 0.98)])} fill={RED_D} />
          <path d={cam.path([card(0.16, 0.3), card(0.42, 0.3), card(0.42, 0.62), card(0.16, 0.62)])} fill={YELLOW} stroke={INK} strokeWidth="1" />
          <path d={cam.path([card(0.52, 0.3), card(0.7, 0.3)], true)} stroke={PAPER} strokeWidth="1.4" strokeLinecap="round" />
          <path d={cam.path([card(0.14, 0.82), card(0.66, 0.82)], true)} stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" />
          <path d={cam.path([card(0, 1), card(1, 1), [card(1, 1)[0], card(1, 1)[1] + 1.2, card(1, 1)[2]], [card(0, 1)[0], card(0, 1)[1] + 1.2, card(0, 1)[2]]])} fill={RED_D} stroke={INK} strokeWidth="1.2" />
        </g>
      )}
      <path d={cam.path(Array.from({ length: 9 }, (_, i): Vec3 => [134.6 + i * 2.2, 66.6 - Math.sin((i / 8) * Math.PI) * 2, DEEP + 7.6]), true)} fill="none" stroke={PAPER} strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />

      {/* ---- sloping shelf with the steel keypad ---- */}
      <path d={cam.path([onShelf(NL, 0), onShelf(NR, 0), onShelf(NR + 4, 1), onShelf(NL - 4, 1)])} fill={STEEL} {...d} />
      <path d={cam.path([onShelf(132, 0.02), onShelf(NR - 0.6, 0.02), onShelf(NR + 3, 0.98), onShelf(136, 0.98)])} fill={STEEL_D} {...none} opacity="0.5" />
      <path d={cam.path([onShelf(56, 0.08), onShelf(114, 0.08), onShelf(116, 0.94), onShelf(54, 0.94)])} fill="#3A3F4B" {...thin} />
      {Array.from({ length: 16 }, (_, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const number = row * 3 + col;
        const hit = col < 3 ? press(KEYS[pressed.indexOf(number)] ?? -99) : i === 15 ? press(46) : 0;
        const [u0, v0] = [58.4 + col * 14, 0.13 + row * 0.2];
        const h = 2.6 - hit * 2.2;
        const top = [onShelf(u0, v0, h), onShelf(u0 + 11.4, v0, h), onShelf(u0 + 11.4, v0 + 0.145, h), onShelf(u0, v0 + 0.145, h)];
        const color = tint(col < 3 ? STEEL_L : [RED, "#FFC53D", STEEL_L, GREEN][row], YELLOW, hit * 1.6);
        const label = layOn((a, b) => cam.point(onShelf(u0 + 5.7 + a, v0 + 0.1 + b / 46, h)), 0, 0);
        return (
          <g key={i} strokeLinejoin="round">
            <path d={cam.path([onShelf(u0, v0 + 0.145, 0), onShelf(u0 + 11.4, v0 + 0.145, 0), top[2], top[3]])} fill={STEEL_D} stroke={INK} strokeWidth="1.2" />
            <path d={cam.path(top)} fill={color} stroke={INK} strokeWidth="1.3" />
            {col < 3 && row < 3 && <g transform={label}><text y="0.6" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="6.4" fill={INK}>{number + 1}</text></g>}
            {col === 1 && row === 3 && <g transform={label}><text y="0.6" textAnchor="middle" fontFamily="Barlow Condensed" fontWeight="700" fontSize="6.4" fill={INK}>0</text></g>}
          </g>
        );
      })}

      {/* ---- lower front: cash slot in its frame, shutter, notes ---- */}
      <path d={quad([NL - 4, SHELF_FRONT[0], SHELF_FRONT[1]], [NR + 4, SHELF_FRONT[0], SHELF_FRONT[1]], [NR + 4, 157, SHELF_FRONT[1]], [NL - 4, 157, SHELF_FRONT[1]])} fill={STEEL_L} {...o} strokeWidth={4} />
      <path d={quad([NR - 8, SHELF_FRONT[0] + 1.6, 12], [NR + 2.4, SHELF_FRONT[0] + 1.6, 12], [NR + 2.4, 155.4, 12], [NR - 4, 155.4, 12])} fill={STEEL} {...none} />
      <path d={roundBox(38, 135.6, 130, 152.6, 4, 12.5)} fill={BLUE} {...d} />
      <path d={roundBox(42, 139, 126, 149.2, 2, 13)} fill={INK} />
      {[50, 84, 118].map((x) => <g key={x} transform={`${onFront(x, 140.2, 13)} rotate(${belts.toFixed(3)})`}><circle r="2.4" fill={GREY} stroke={INK} strokeWidth="0.9" /><path d="M-1.6 0 H1.6" stroke={INK} strokeWidth="0.9" /></g>)}
      {/* shutter: hinged at the top, thrown up and in */}
      {flap < 0.999 && (
        <g opacity={1 - soften(flap, 0.85, 0.999)}>
          <path d={quad([42, 139, 13.4], [126, 139, 13.4], [126, 139 + 10.2 * Math.cos(flap * 1.5), 13.4 - 9 * Math.sin(flap * 1.5)], [42, 139 + 10.2 * Math.cos(flap * 1.5), 13.4 - 9 * Math.sin(flap * 1.5)])} fill={STEEL} {...thin} />
          {flap < 0.4 && <path opacity={1 - soften(flap, 0.1, 0.4)} d={cam.path([[48, 142, 13.6], [96, 142, 13.6]], true)} stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />}
        </g>
      )}
      <g transform={onFront(148, 143.6, 13)}>
        <circle r="6.6" fill={tint(GREEN_D, tint(GREEN, MINT, pulse), during(c, SHUTTER, TAKE + 26))} {...thin} />
        <rect x="-3.6" y="-2.2" width="7.2" height="4.4" rx="0.8" fill={PAPER} />
        <circle r="1.1" fill={GREEN_D} />
      </g>
      <path d={`${cam.path([[34, 165, 0], [104, 165, 0]], true)} ${cam.path([[34, 170.6, 0], [88, 170.6, 0]], true)}`} stroke={STEEL_D} strokeWidth="2.4" strokeLinecap="round" />
      <g transform={onFront(154, 167, 0)}>
        <circle r="5.4" fill={STEEL_L} {...thin} />
        <path d="M0 -1.6 V3" {...thin} />
      </g>
      {/* the bundle's shadow on the front, then the notes */}
      {free > 0.05 && <ellipse cx={cam.point([98, 150, 12])[0]} cy={cam.point([98, 150, 12])[1]} rx={40 * free} ry={6 * free} fill={INK} opacity={0.16 * (1 - leave)} />}
      {c > PAY - 1 && free === 0 ? <><Own.clipPath id="atm-out"><path d={cam.path([[36, 143, 13], [132, 143, 13], [150, 190, 13], [20, 190, 13]])} /></Own.clipPath><Own.g clipPath="url(#atm-out)">{notes}</Own.g></> : <g transform={shrinkTo(1 - leave, cam.point([98, 80, 62]))}>{notes}</g>}
      </g>
    </>
  );
};
