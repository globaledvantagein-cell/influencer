import { EASE } from "../motion";
import { mix, pick, ramp } from "../vfxTools";

/**
 * How a ringed planet may get its rings, in units of the object's board.
 * - An icy moon on a close orbit is braked by the tides. The closer it is, the faster it sinks: a^6.5 falls evenly.
 * - Inside the Roche limit the planet pulls harder on its near side than its own gravity holds it: it stretches and breaks.
 * - Every piece keeps to Kepler: speed round the planet ~ a^-1.5. Inner pieces run ahead, outer ones fall behind, so the
 *   heap is drawn out into a ring all round, while collisions spread it inwards and outwards.
 * - A little moon in a gap draws waves on both edges: ahead of it on the inner, behind it on the outer one.
 */
export const PLANET = { x: 100, y: 96, r: 76 };
const TILT = 0.4; // sine of the angle at which we look on the rings
const ROLL = -0.2;
export const ROCHE = 148;
const OMEGA = 0.042; // radians per frame at the Roche limit
export const BREAK = 104;
const START = 6;
const FAR = 196;
export const BREAK_AT = 1.02; // angle of the break-up: 0 = right, a quarter turn = in front

export const kepler = (a: number) => OMEGA * (a / ROCHE) ** -1.5;
type Spot = { x: number; y: number; isFront: boolean };
/** A place in the ring plane on the page; `lift` = height above that plane. */
export const onRing = (a: number, phi: number, lift = 0): Spot => {
  const [u, v] = [a * Math.cos(phi), a * Math.sin(phi) * TILT - lift];
  return { x: PLANET.x + u * Math.cos(ROLL) - v * Math.sin(ROLL), y: PLANET.y + u * Math.sin(ROLL) + v * Math.cos(ROLL), isFront: Math.sin(phi) > 0 };
};
export const RING_SPACE = `translate(${PLANET.x} ${PLANET.y}) rotate(${((ROLL * 180) / Math.PI).toFixed(2)}) scale(1 ${TILT})`;

const sinkAt = (t: number) => (FAR ** 6.5 + (ROCHE ** 6.5 - FAR ** 6.5) * Math.min(1, Math.max(0, (t - START) / (BREAK - START)) ** 0.7)) ** (1 / 6.5);
let moonTurns: number[] | undefined;
/** The moon on its way down: distance, place, `pull` = how far the tides stretch it. */
export const moonAt = (t: number) => {
  if (!moonTurns) {
    moonTurns = new Array<number>(BREAK + 1);
    moonTurns[BREAK] = BREAK_AT;
    for (let i = BREAK - 1; i >= 0; i--) moonTurns[i] = moonTurns[i + 1] - kepler(sinkAt(i + 0.5));
  }
  const at = Math.min(BREAK, Math.max(0, t));
  const low = Math.floor(at);
  const phi = mix(moonTurns[low], moonTurns[Math.min(BREAK, low + 1)], at - low) + kepler(ROCHE) * Math.max(0, t - BREAK);
  const a = sinkAt(t);
  return { a, phi, ...onRing(a, phi), pull: ramp(t, 62, BREAK) ** 1.8 };
};

export type Band = { a: number; wide: number; tone: 0 | 1 | 2; strength: number; late: number };
/** The finished rings: thin inner one, broad bright one, the dark gap, outer one with a fine gap for the little moon. */
export const BANDS: Band[] = [
  { a: 97, wide: 7, tone: 2, strength: 0.5, late: 34 }, { a: 105, wide: 6, tone: 2, strength: 0.7, late: 28 },
  { a: 114, wide: 9, tone: 1, strength: 0.95, late: 20 }, { a: 122, wide: 5, tone: 0, strength: 1, late: 16 }, { a: 129, wide: 8, tone: 1, strength: 1, late: 10 }, { a: 136, wide: 5, tone: 0, strength: 1, late: 6 }, { a: 142, wide: 5, tone: 1, strength: 1, late: 0 },
  { a: 156, wide: 8, tone: 1, strength: 0.95, late: 8 }, { a: 163, wide: 5, tone: 0, strength: 0.9, late: 14 }, { a: 173, wide: 6, tone: 2, strength: 0.85, late: 24 },
];
export const GAP = { a: 168, inner: 165.5, outer: 170.2 };
/** Half of the arc (radians) that a band fills already (it goes on growing after it has closed), and the middle of it. */
export const spreadAt = ({ a, late }: Band, t: number) => {
  const age = t - BREAK - late * 0.6;
  return { half: age <= 0 ? 0 : 0.12 * EASE.inOut(ramp(age, 0, 16)) + (age / 78) ** 1.35 * Math.PI, middle: BREAK_AT + kepler((a + ROCHE) / 2) * (t - BREAK) };
};

export const PIECES = 460;
const SPREAD_FRAMES = 110;
type Piece = { a: number; size: number; tone: number; turns: Float32Array; ways: Float32Array };
let pieces: Piece[] | undefined;
const piecesOf = () => {
  if (pieces) return pieces;
  pieces = Array.from({ length: PIECES }, (_, i) => {
    // pieces belong to the bands; a few strays remain between them
    const band = BANDS[Math.floor(pick(i, "rgb") ** 0.9 * BANDS.length)];
    const end = band.a + (pick(i, "rga") - 0.5) * band.wide * 1.15;
    const hurry = mix(0.7, 1.3, pick(i, "rgh"));
    const turns = new Float32Array(SPREAD_FRAMES + 1);
    const ways = new Float32Array(SPREAD_FRAMES + 1);
    let phi = BREAK_AT + (pick(i, "rgp") - 0.5) * 0.2;
    const first = ROCHE + (pick(i, "rgq") - 0.5) * 17;
    for (let q = 0; q <= SPREAD_FRAMES; q++) {
      const k = 1 - (1 - Math.min(1, (q / SPREAD_FRAMES) * 1.15)) ** (1.6 * hurry);
      const a = mix(first, end, k);
      ways[q] = a;
      turns[q] = phi;
      phi += kepler(a) + (pick(i, "rgk") - 0.5) * 0.03 * (1 - k); // the kick of the break-up
    }
    return { a: end, size: i < 30 ? mix(3.4, 6.2, pick(i, "rgs")) : mix(0.9, 2.7, pick(i, "rgs") ** 2), tone: i % 3, turns, ways };
  });
  return pieces;
};
/** All pieces at `t`: place, size, tone, and the angle at which they tumble. */
export const piecesAt = (t: number, count = PIECES) => {
  const age = t - BREAK;
  if (age < 0) return [];
  return piecesOf().slice(0, count).map((p, i) => {
    const [q, part] = age < SPREAD_FRAMES ? [Math.floor(age), age % 1] : [SPREAD_FRAMES, 0];
    const next = Math.min(SPREAD_FRAMES, q + 1);
    const a = mix(p.ways[q], p.ways[next], part);
    const phi = mix(p.turns[q], p.turns[next], part) + Math.max(0, age - SPREAD_FRAMES) * kepler(p.a);
    const lift = Math.sin(age * 0.11 + i) * 9 * (pick(i, "rgl") - 0.2) * (1 - ramp(age, 0, 60)); // out of the plane until collisions flatten the heap
    const settle = (i < 30 ? mix(1.35, 1, ramp(age, 0, 70)) : 1) * EASE.inOut(ramp(age, 0, 16));
    return { ...onRing(a, phi, lift), size: p.size * settle, tone: p.tone, turn: i * 2.4 + age * 0.09 * (pick(i, "rgt") - 0.5), index: i };
  });
};
/** Edge of the fine gap at `phi`; `side` -1 = inner edge. The little moon stands at `moonPhi`. */
export const gapEdge = (side: -1 | 1, phi: number, moonPhi: number, strength: number) => {
  const away = (((phi - moonPhi) * -side) % 6.2832 + 6.2832) % 6.2832; // the inner edge runs ahead of the moon, the outer one falls back
  const wave = Math.sin(away * 21) * 2.1 * Math.exp(-away * 1.7) * Math.min(1, away * 9) * strength;
  return (side < 0 ? GAP.inner : GAP.outer) + wave;
};

/** Little gravity: what the geysers throw up flies high and comes down late. Height and side of drop `i`, or nothing. */
export const geyserAt = (i: number, t: number, high: number) => {
  const life = 74;
  const age = (t + pick(i, "rja") * life) % life;
  const speed = mix(0.55, 1, pick(i, "rjs")) * (4 * high) / life;
  return { side: (pick(i, "rjx") - 0.5) * 0.36 * high * (age / life) * 1.6, up: speed * age * (1 - age / life), k: age / life, size: mix(0.8, 2, pick(i, "rjz")) * (1 + age / life) };
};
/** Chips of the moon that hit the ground: when, where (0..1 from left to right), and what each one throws up. */
export const HITS = [{ at: 146, x: 0.7, deep: 0.5, size: 1 }, { at: 161, x: 0.4, deep: 0.74, size: 0.75 }, { at: 178, x: 0.88, deep: 0.8, size: 0.85 }];
