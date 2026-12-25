import React, { useId } from "react";
import { EASE } from "../motion";
import { grow, soft, useSlowFx } from "../slowMotion";
import { INK, mix, type ObjectFx, OnObject, pick, ramp, range } from "../vfxTools";
import type { SceneZone } from "../textZone";
import { COLORS } from "../theme";
import type { Pack } from "./pack";
import { type Drop, dropsOf, FLAT, fallTime, type Finger, fingersOf, flightOf, GRAVITY, jetAt, type Point, RING_SPEED, ringsAt, tipAt, wallAt } from "./pack01Crown";
import { bigAt, type Bubble, bubblesAt, openAt, wayOf } from "./pack01Bubbles";
import { ageAt, type Fall, foamOf, LEAP, leapAt, LEAVES, LIP, type Lump, outlineOfFall, RUNS, SHELF, sprayOf, threadsOf } from "./pack01Fall";
import { BANK_AT, BUBBLES, chipsAt, CRACKS, FREEZE, GROUND, grownAt, iceAt, partingAt, pieceAt, runnersAt, SNOWDROPS, type Spot } from "./pack01Ice";
import { type Bead, edgeAt, type Glass, partOf, rainOn, strokeAt, strokesOf } from "./pack01Window";

/**
 * Rain and water. The laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const WATER = { deep: "#1C56C4", dark: "#2F72DE", mid: "#5B9DF3", light: "#A6CCFB", pale: "#E3EFFF" };
const n1 = (v: number) => v.toFixed(2);
const ellipse = (x: number, y: number, rx: number, ry: number) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;

/**
 * Where the page and the words end, in units of the object's board. A scene centres object and words in a box of the page; on a
 * Short a smaller object means a longer text (two lines at 600 px, four at 360 px).
 */
const roomOf = (size: number, W: number, H: number, zone?: SceneZone) => {
  if (zone) { // the scene has measured it
    const [unit, top] = [zone.object.size / 200, zone.object.y];
    return { isShort: H > W, unit, half: W / 2 / unit, foot: (H - top) / unit, wordsEnd: (zone.text.bottom - top) / unit };
  }
  const isShort = H > W;
  const unit = (size * (isShort ? 1 : 1.48)) / 200;
  const tall = size * 1.04 + 36 + mix(572, 286, ramp(size, 360, 600));
  const top = isShort ? 830 - tall / 2 : 195;
  const wordsEnd = isShort ? Math.min(1368, 890 + tall / 2) : 915;
  return { isShort, unit, half: W / 2 / unit, foot: (H - top) / unit, wordsEnd: (wordsEnd - top) / unit };
};

/* ------------------------------------------------------------------ SplashCrown */
const FLOOR = 184; // where most objects stand on their board
type Mark = { body: string; shade: string; shine: string };
/** Drops as three shared paths: body, shaded side below right, glint above left. They swing between long and flat. */
const dropMarks = (drops: { x: number; y: number; r: number; age: number; speed: number }[]): Mark => {
  const marks = { body: "", shade: "", shine: "" };
  for (const { x, y, r, age, speed } of drops) {
    const swing = 0.12 * Math.sin(age * 0.5) * Math.exp(-age / 26) + Math.min(0.3, Math.abs(speed) * 0.02);
    const [rx, ry] = [r * (1 - swing * 0.6), r * (1 + swing)];
    marks.body += ellipse(x, y, rx, ry);
    marks.shade += `M${n1(x + rx * 0.62)} ${n1(y - ry * 0.1)}A${n1(rx * 0.64)} ${n1(ry * 0.64)} 0 0 1 ${n1(x - rx * 0.1)} ${n1(y + ry * 0.62)}`;
    marks.shine += ellipse(x - rx * 0.32, y - ry * 0.36, rx * 0.25, ry * 0.21);
  }
  return marks;
};
const Drops: React.FC<{ marks: Mark; line?: number }> = ({ marks, line = 1.7 }) => marks.body ? (
  <g>
    <path d={marks.body} fill={WATER.mid} stroke={INK} strokeWidth={line} />
    <path d={marks.shade} fill="none" stroke={WATER.deep} strokeWidth={line * 0.9} opacity="0.75" />
    <path d={marks.shine} fill="#fff" />
  </g>
) : null;

/** Half a crown as paths: `isFront` = the half towards the eye. All points are relative to the middle of its foot. */
const crownPaths = (fingers: Finger[], age: number, k: number, flat: number, isFront: boolean) => {
  const rings = wallAt(age);
  if (!rings) return null;
  const at = (angle: number, [r, up]: Point): [number, number] => [r * Math.cos(angle) * k, (r * Math.sin(angle) * flat - up) * k];
  const xy = ([x, y]: readonly number[]) => `${n1(x)} ${n1(y)}`;
  const rim = rings[rings.length - 1];
  const [from, to] = isFront ? [0, Math.PI] : [Math.PI, Math.PI * 2];
  const mine = fingers.filter(({ angle }) => angle > from && angle < to).sort((a, b) => a.angle - b.angle);
  let edge = `M${xy(at(from, rim))}`;
  let bead = edge;
  let ribs = "";
  let grooves = "";
  let glints = "";
  let before = from;
  // the rim hangs between two fingers like a cloth between two hooks
  const hang = (next: number) => `Q${xy(at((before + next) / 2, [rim[0] * 0.985, rim[1] * 0.76]))} ${xy(at(next, rim))}`;
  for (const finger of mine) {
    const turn = finger.wide / rim[0];
    const [a, b, mid, tip] = [at(finger.angle - turn, rim), at(finger.angle + turn, rim), at(finger.angle, rim), at(finger.angle, tipAt(finger, age))];
    const long = Math.hypot(tip[0] - mid[0], tip[1] - mid[1]);
    const [dx, dy] = [(tip[0] - mid[0]) / (long || 1), (tip[1] - mid[1]) / (long || 1)];
    const ball = (age < finger.leaves ? mix(finger.wide * 0.5, finger.ball, ramp(age, 5, finger.leaves)) : finger.wide * 0.55) * Math.max(0.55, k ** 0.6);
    const way = (a[0] - mid[0]) * -dy + (a[1] - mid[1]) * dx >= 0 ? 1 : -1;
    edge += hang(finger.angle - turn);
    if (long < ball * 1.3) edge += `Q${xy(tip)} ${xy(b)}`;
    else {
      const neck = (side: number) => [tip[0] - dx * ball * 0.8 - dy * ball * 0.6 * side, tip[1] - dy * ball * 0.8 + dx * ball * 0.6 * side];
      const waist = (side: number) => [mid[0] + dx * long * 0.3 - dy * ball * 0.5 * side, mid[1] + dy * long * 0.3 + dx * ball * 0.5 * side];
      edge += `Q${xy(waist(way))} ${xy(neck(way))}A${n1(ball)} ${n1(ball)} 0 1 ${way > 0 ? 0 : 1} ${xy(neck(-way))}Q${xy(waist(-way))} ${xy(b)}`;
      glints += ellipse(tip[0] - ball * 0.3, tip[1] - ball * 0.35, ball * 0.28, ball * 0.24);
    }
    bead += hang(finger.angle);
    // liquid gathers below each finger: a rib up the wall, lit on one side
    const line = (shift: number) => `M${rings.filter((_, i) => i % 3 === 0 && (shift === 0 || i < rings.length * 0.72)).map((ring) => xy(at(finger.angle + shift, ring))).join("L")}`;
    ribs += line(0);
    grooves += line(0.075);
    before = finger.angle + turn;
  }
  edge += hang(to);
  bead += hang(to);
  const foot = rings[0];
  const wall = `${edge}${[...rings].reverse().slice(1).map((ring) => `L${xy(at(to, ring))}`).join("")}A${n1(foot[0] * k)} ${n1(foot[0] * k * flat)} 0 0 0 ${xy(at(from, foot))}${rings.slice(1).map((ring) => `L${xy(at(from, ring))}`).join("")}Z`;
  return { wall, bead, ribs, grooves, glints };
};
const CrownHalf: React.FC<{ id: string; fingers: Finger[]; age: number; k: number; flat: number; isFront?: boolean }> = ({ id, fingers, age, k, flat, isFront = false }) => {
  const paths = crownPaths(fingers, age / Math.sqrt(k), k, flat, isFront);
  if (!paths) return null;
  const line = Math.max(1.3, 2.4 * Math.sqrt(k));
  return (
    <g fill="none">
      <path d={paths.wall} fill={`url(#${id}${isFront ? "front" : "back"})`} />
      <path d={paths.wall} fill={`url(#${id}side)`} opacity={isFront ? 1 : 0.7} />
      <path d={paths.grooves} stroke={WATER.deep} strokeWidth={line * 1.15} opacity={isFront ? 0.3 : 0.5} />
      <path d={paths.ribs} stroke="#fff" strokeWidth={line * 0.95} opacity={isFront ? 0.75 : 0.5} />
      <path d={paths.bead} stroke={WATER.deep} strokeWidth={line} opacity="0.4" transform={`translate(0 ${n1(5.4 * k)})`} />
      <path d={paths.bead} stroke={WATER.pale} strokeWidth={line * 1.35} transform={`translate(0 ${n1(2.9 * k)})`} />
      <path d={paths.wall} stroke={INK} strokeWidth={line} />
      <path d={paths.glints} fill="#fff" />
    </g>
  );
};

type Blob = { x: number; y: number; wide: number; deep: number; born: number };
/** The outline of puddles: where they touch, their half widths flow into each other softly instead of meeting in a corner. */
const poolPath = (blobs: Blob[]) => {
  const groups: Blob[][] = [];
  let reach = -Infinity;
  for (const b of [...blobs].sort((p, q) => p.x - p.wide - q.x + q.wide)) {
    if (b.x - b.wide < reach) groups[groups.length - 1].push(b);
    else groups.push([b]);
    reach = Math.max(reach, b.x + b.wide);
  }
  return groups.map((group) => {
    const [from, to] = [group[0].x - group[0].wide, Math.max(...group.map(({ x, wide }) => x + wide))];
    const columns = 20 + group.length * 24;
    const far: string[] = [];
    const shore: string[] = [];
    for (let i = 1; i < columns; i++) {
      const x = from + ((1 - Math.cos((i / columns) * Math.PI)) / 2) * (to - from);
      let [sum, middle, weight] = [0, 0, 1e-6];
      for (const b of group) {
        const h = b.deep * Math.sqrt(Math.max(0, 1 - ((x - b.x) / b.wide) ** 2));
        sum += h ** 2.4;
        middle += b.y * h;
        weight += h;
      }
      const h = sum ** (1 / 2.4);
      far.push(`${n1(x)} ${n1(middle / weight - h)}`);
      shore.unshift(`${n1(x)} ${n1(middle / weight + h)}`);
    }
    return `M${far.join("L")}L${shore.join("L")}Z`;
  }).join("");
};
/** A pool: round puddles that spread and flow into each other, with a thick edge, a clip for its rings and streaks of light. */
const Pool: React.FC<{ id: string; t: number; blobs: Blob[]; thick: number; children?: React.ReactNode }> = ({ id, t, blobs, thick, children }) => {
  const now = blobs.filter(({ born }) => t > born).map((b) => { const grown = 1 - Math.exp(-(t - b.born) / 9); return { ...b, wide: b.wide * grown, deep: b.deep * grown }; }).filter(({ wide }) => wide > 0.1);
  if (!now.length) return null;
  const top = poolPath(now);
  const glints = now.filter(({ wide }) => wide > 16).map((b) => `M${n1(b.x - b.wide * 0.82)} ${n1(b.y - b.deep * 0.12)}A${n1(b.wide * 0.86)} ${n1(b.deep * 0.82)} 0 0 1 ${n1(b.x - b.wide * 0.36)} ${n1(b.y - b.deep * 0.74)}`).join("");
  return (
    <g>
      <clipPath id={id}><path d={top} /></clipPath>
      <path d={top} transform={`translate(0 ${thick})`} fill={WATER.deep} stroke={INK} strokeWidth="4.6" />
      <path d={top} fill="none" stroke={INK} strokeWidth="4.6" />
      <path d={top} transform={`translate(0 ${thick})`} fill={WATER.deep} />
      <path d={top} fill={WATER.light} />
      <g clipPath={`url(#${id})`}>
        <path d={top} transform={`translate(0 ${-thick * 1.1})`} fill={WATER.mid} opacity="0.55" />
        {children}
        <path d={glints} fill="none" stroke="#fff" strokeWidth="2.4" opacity="0.85" />
      </g>
    </g>
  );
};
/** Rings on a pool, sorted by strength into a few shared paths: a bright crest and the shaded trough behind it. */
const Rings: React.FC<{ rings: { x: number; y: number; r: number; strength: number }[]; flat: number }> = ({ rings, flat }) => (
  <g fill="none">
    {[0.75, 0.45, 0.2].map((level, i) => {
      const mine = rings.filter(({ strength }) => strength >= level - 0.12 && (i === 0 || strength < [0.75, 0.45][i - 1] - 0.12));
      return mine.length > 0 && (
        <g key={level} opacity={level}>
          <path d={mine.map(({ x, y, r }) => ellipse(x, y + 1.6, r * 0.96, r * flat * 0.96)).join("")} stroke={WATER.deep} strokeWidth="2.4" />
          <path d={mine.map(({ x, y, r }) => ellipse(x, y, r, r * flat)).join("")} stroke="#fff" strokeWidth="2.6" />
        </g>
      );
    })}
  </g>
);
/** The jet of a closing crater: a column with a ball that breaks off and falls back. */
const Jet: React.FC<{ x: number; y: number; age: number; high: number }> = ({ x, y, age, high }) => {
  const jet = jetAt(age, high);
  if (!jet) return null;
  const [w, r] = [high * 0.16, high * 0.105];
  const { tip, column } = jet;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`}>
      {column > 3 && (
        <>
          <path d={`M${n1(-w)} 0Q${n1(-w * 0.3)} ${n1(-column * 0.12)} ${n1(-w * 0.26)} ${n1(-column * 0.82)}Q0 ${n1(-column * 1.14)} ${n1(w * 0.26)} ${n1(-column * 0.82)}Q${n1(w * 0.3)} ${n1(-column * 0.12)} ${n1(w)} 0Z`} fill={WATER.mid} stroke={INK} strokeWidth="1.9" />
          <path d={`M${n1(-w * 0.42)} -2Q${n1(-w * 0.13)} ${n1(-column * 0.2)} ${n1(-w * 0.08)} ${n1(-column * 0.8)}`} fill="none" stroke="#fff" strokeWidth="1.7" />
          <path d={`M${n1(w * 0.5)} -1.5Q${n1(w * 0.17)} ${n1(-column * 0.2)} ${n1(w * 0.13)} ${n1(-column * 0.7)}`} fill="none" stroke={WATER.deep} strokeWidth="1.5" opacity="0.7" />
        </>
      )}
      <Drops marks={dropMarks([{ x: 0, y: -tip, r, age, speed: jet.isFree ? 0 : 6 }])} />
    </g>
  );
};

type Hit = { at: number; x: number; y: number; k: number; flat: number; seed: number; jet: number; fingers: Finger[]; drops: Drop[] };
const hitOf = (at: number, x: number, y: number, k: number, flat: number, seed: number, jet = 0, count = 11): Hit => {
  const fingers = fingersOf(count, seed);
  return { at, x, y, k, flat, seed, jet, fingers, drops: dropsOf(fingers, k, at, 0, 0, seed) };
};
const CROWN_AT = 2;
type Drip = { leaves: number; x: number; lands: number; from: number; drift: number };
/**
 * Height of the jet where the rings from both sides meet; on a wide picture: how far away and from how high drops fall, and
 * how far to the side on their way (they pass between the object and the logo in the corner).
 */
const MEET_HIGH = 86;
const WIDE = { away: 292, high: 290, drift: 122 };
const DRIP = { first: 72, every: 104, grows: 36, size: 8.5 };
/**
 * Everything that hits a pool, in order. The object's own crown throws drops; those that fly over the edge of its pool fall
 * past the words into the lower page. Then the pool drips from both ends at once: two crowns, and where their rings meet in
 * the middle a jet stands up.
 */
const planOf = (t: number, edge: number, low: number, isShort: boolean) => {
  const main = hitOf(CROWN_AT, 100, FLOOR, 1, FLAT, 1, 0, 23);
  const down = low - FLOOR;
  const flat = isShort ? 0.3 : FLAT;
  const flown = main.drops.map((drop) => {
    const isOver = isShort && Math.abs(flightOf(drop, drop.lands).side) > edge + 2;
    return { drop, isOver, end: isOver ? drop.born + fallTime(drop.vUp, drop.up + down) : drop.lands };
  });
  const hits: Hit[] = flown.filter(({ isOver }) => isOver).map(({ drop, end }) => hitOf(end, 100 + flightOf(drop, end).side, low + drop.near * 0.12, drop.size * 0.045, flat, drop.seed, 0, 7));
  // on a wide picture there is no page below the words: two big drops fly out to puddles of their own beside the object
  if (!isShort) [-1, 1].forEach((way) => {
    const drop: Drop = { born: 16, side: way * 86, near: 0, up: 66, vSide: 0, vNear: 0, vUp: 5 + way * 0.3, size: 7.5, seed: 50 + way, lands: 0 };
    drop.lands = drop.born + fallTime(drop.vUp, drop.up);
    drop.vSide = (way * (WIDE.away - 86)) / (drop.lands - drop.born);
    flown.push({ drop, isOver: true, end: drop.lands });
    hits.push(hitOf(drop.lands, 100 + way * WIDE.away, low, 0.5, flat, 50 + way, 46, 13));
  });
  const drips: Drip[] = [];
  const falls = fallTime(0, isShort ? down - 14 : WIDE.high);
  for (let n = Math.max(0, Math.floor((t - DRIP.first - 260) / DRIP.every)); DRIP.first + n * DRIP.every - DRIP.grows < t; n++) {
    for (const way of [-1, 1]) {
      const leaves = DRIP.first + n * DRIP.every + (isShort || way < 0 ? 0 : 46);
      const x = 100 + way * (isShort ? edge : WIDE.away);
      drips.push({ leaves, x, lands: leaves + falls, from: isShort ? FLOOR + 14 : FLOOR - WIDE.high, drift: isShort ? 0 : way * WIDE.drift });
      hits.push(hitOf(leaves + falls, x, low, isShort ? 0.42 : 0.5, flat, 60 + (n % 5) * 2 + way, isShort ? 38 : 46, 12));
    }
    if (!isShort) continue;
    const meet = DRIP.first + n * DRIP.every + falls + edge / RING_SPEED + 2;
    hits.push({ ...hitOf(meet, 100, low, 0.01, flat, 80, MEET_HIGH), drops: [], fingers: [] });
    hits.push(hitOf(meet + 2 * Math.sqrt((2 * MEET_HIGH) / GRAVITY), 100, low, 0.36, flat, 90 + (n % 5), 26));
  }
  return { main, flown, hits: hits.filter(({ at }) => t - at < 90), drips, flat };
};

/** The object lands in water: a crown rises round it, throws drops past the words into the lower page, and the pool drips on. */
export const SplashCrown: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.62, { wake: 10 });
  if (!isOn) return null;
  const room = roomOf(size, W, H, fx.zone);
  const edge = room.isShort ? room.half - 23 : 150;
  const low = room.isShort ? room.foot - 80 : FLOOR;
  const { main, flown, hits, drips, flat } = planOf(t, edge, low, room.isShort);
  const age = t - CROWN_AT;
  const started = hits.filter(({ at }) => t >= at);
  const inAir = (isFront: boolean) => flown.filter(({ drop, end }) => t >= drop.born && t < end && drop.near >= 0 === isFront).map(({ drop }) => { const p = flightOf(drop, t); return { x: 100 + p.side, y: FLOOR + p.near * FLAT - p.up, r: drop.size, age: t - drop.born, speed: p.speedUp }; });
  const upperRings = [
    ...ringsAt(age - 8, 1).map((ring) => ({ ...ring, x: 100, y: FLOOR, r: ring.r * 0.7 + 50 })),
    ...ringsAt(age - 50, 0.9).map((ring) => ({ ...ring, x: 100, y: FLOOR, r: ring.r * 0.7 + 40 })),
    ...flown.filter(({ isOver }) => !isOver).flatMap(({ drop, end }) => { const p = flightOf(drop, end); return ringsAt((t - end) * 1.4, drop.size / 7).slice(0, 2).map((ring) => ({ ...ring, r: ring.r * 0.4, x: 100 + p.side, y: FLOOR + p.near * FLAT })); }),
    ...(room.isShort ? drips : []).flatMap(({ leaves, x }) => ringsAt((t - leaves) * 0.8, 0.8).map((ring) => ({ ...ring, x, y: FLOOR }))),
  ];
  const lowerRings = started.flatMap((hit) => ringsAt(t - hit.at, hit.k < 0.02 ? 0.4 : hit.k * 2.4).map((ring) => ({ ...ring, x: hit.x, y: hit.y })));
  const upper: Blob[] = [
    { x: 100, y: FLOOR, wide: 118, deep: 22, born: 0 }, { x: 100 - edge * 0.62, y: FLOOR + 3, wide: 52, deep: 12, born: 12 }, { x: 100 + edge * 0.64, y: FLOOR - 1, wide: 50, deep: 13, born: 14 },
    { x: 100 - edge + 18, y: FLOOR, wide: 24, deep: 7, born: 24 }, { x: 100 + edge - 18, y: FLOOR, wide: 24, deep: 7, born: 26 },
  ];
  const firstLow = Math.min(...hits.map(({ at }) => at), 999);
  const lowBorn = Math.max(58, Math.min(firstLow, 72));
  const spread = room.half - 10;
  const lower: Blob[] = !room.isShort ? [-1, 1].flatMap((way) => [
    { x: 100 + way * WIDE.away, y: low, wide: 74, deep: 13, born: 66 }, { x: 100 + way * (WIDE.away - 58), y: low + 2, wide: 40, deep: 9, born: 76 }, { x: 100 + way * (WIDE.away + 50), y: low - 1, wide: 46, deep: 9, born: 74 },
  ]) : [
    { x: 100 - spread * 0.8, y: low, wide: 52, deep: 19, born: lowBorn }, { x: 100 + spread * 0.8, y: low, wide: 52, deep: 19, born: lowBorn + 2 },
    { x: 100 - spread * 0.34, y: low + 4, wide: 96, deep: 30, born: lowBorn + 12 }, { x: 100 + spread * 0.36, y: low - 2, wide: 92, deep: 29, born: lowBorn + 15 },
  ];
  const falling = drips.flatMap(({ leaves, x, lands, from, drift }) => t < leaves || t >= lands ? [] : [0, 5, 9].map((late, i) => { const a = Math.max(0, t - leaves - late * 0.4); return { x: x - drift * (1 - a / (lands - leaves)), y: from + (GRAVITY / 2) * a * a - late * 1.5, r: DRIP.size * [1, 0.32, 0.22][i], age: a, speed: 0.25 * a }; }));
  const little = started.flatMap(({ drops, x, y, flat }) => drops.filter((drop) => t >= drop.born && t < drop.lands).map((drop) => { const p = flightOf(drop, t); return { x: x + p.side, y: y + p.near * flat - p.up, r: drop.size, age: t - drop.born, speed: p.speedUp }; }));
  const near = 108 * EASE.out(ramp(t, 2, 24));
  const crownMain = { id, fingers: main.fingers, age, k: 1, flat: FLAT };
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <linearGradient id={`${id}back`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WATER.light} /><stop offset="0.45" stopColor={WATER.mid} /><stop offset="1" stopColor={WATER.dark} /></linearGradient>
          <linearGradient id={`${id}front`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WATER.light} stopOpacity="0.7" /><stop offset="0.5" stopColor="#82B6FA" stopOpacity="0.72" /><stop offset="1" stopColor={WATER.mid} stopOpacity="0.86" /></linearGradient>
          <linearGradient id={`${id}side`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.35" stopColor="#fff" stopOpacity="0" /><stop offset="0.65" stopColor={WATER.deep} stopOpacity="0" /><stop offset="1" stopColor={WATER.deep} stopOpacity="0.5" /></linearGradient>
        </defs>
        <Pool id={`${id}u`} t={t} blobs={upper} thick={5}>
          {!isLite && <Rings rings={upperRings} flat={FLAT} />}
          <ellipse cx="104" cy={FLOOR + 3} rx="76" ry="11" fill={WATER.deep} opacity="0.5" />
        </Pool>
        <g transform={`translate(100 ${FLOOR})`}><CrownHalf {...crownMain} /></g>
        <Drops marks={dropMarks(inAir(false))} />
        {room.isShort && drips.map(({ leaves, x }) => {
          // a drop hangs from the edge, gets heavy, stretches its neck and lets go
          const grown = ramp(t, leaves - DRIP.grows, leaves);
          const pulled = t < leaves ? 1 : Math.max(0, 1 - (t - leaves) / 9);
          if (grown <= 0 || pulled <= 0) return null;
          const r = DRIP.size * Math.cbrt(grown) * (t < leaves ? 1 : 0.4 * pulled);
          const long = (t < leaves ? 3 + 11 * grown ** 3 : 11 * pulled) + r * 0.4;
          return (
            <g key={`${leaves}${x}`} transform={`translate(${n1(x)} ${FLOOR + 6})`}>
              <path d={`M-11 -2Q${n1(-r * 0.45)} 0 ${n1(-r * 0.8)} ${n1(long - r * 0.6)}A${n1(r)} ${n1(r)} 0 1 0 ${n1(r * 0.8)} ${n1(long - r * 0.6)}Q${n1(r * 0.45)} 0 11 -2Z`} fill={WATER.mid} stroke={INK} strokeWidth="1.9" />
              <ellipse cx={n1(-r * 0.35)} cy={n1(long - r * 0.35)} rx={n1(r * 0.24)} ry={n1(r * 0.3)} fill="#fff" />
            </g>
          );
        })}
        <Pool id={`${id}l`} t={t} blobs={lower} thick={7}><Rings rings={lowerRings} flat={flat} /></Pool>
        {started.filter(({ fingers }) => fingers.length).map((hit) => <g key={`${hit.at}${hit.x}`} transform={`translate(${n1(hit.x)} ${n1(hit.y)})`}><CrownHalf id={id} fingers={hit.fingers} age={t - hit.at} k={hit.k} flat={hit.flat} /></g>)}
        {started.filter(({ jet }) => jet > 0).map((hit) => <Jet key={`${hit.at}${hit.x}`} x={hit.x} y={hit.y} age={t - hit.at - (hit.k > 0.02 ? 24 * Math.sqrt(hit.k) : 0)} high={hit.jet} />)}
        {started.filter(({ fingers }) => fingers.length).map((hit) => <g key={`${hit.at}${hit.x}`} transform={`translate(${n1(hit.x)} ${n1(hit.y)})`}><CrownHalf id={id} fingers={hit.fingers} age={t - hit.at} k={hit.k} flat={hit.flat} isFront /></g>)}
        <Drops marks={dropMarks(little)} line={1.3} />
        <Drops marks={dropMarks(falling)} line={1.9} />
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {/* the foot stands in the water: a strip of the pool lies before it, with the waterline and a broken reflection */}
        <path d={`M${n1(100 - near)} ${FLOOR + 3}Q100 ${FLOOR + 5.5} ${n1(100 + near)} ${FLOOR + 3}Q${n1(100 + near * 0.8)} ${FLOOR + 21} 100 ${FLOOR + 21}T${n1(100 - near)} ${FLOOR + 3}Z`} fill={WATER.light} />
        <path d={[[62, 7.4], [48, 11], [30, 14.6], [14, 17.6]].map(([half, y], i) => `M${n1(100 - half * (near / 108) + Math.sin(t / 15 + i * 1.9) * 4)} ${FLOOR + y}h${n1(half * 2 * (near / 108))}`).join("")} stroke={WATER.dark} strokeWidth="2.2" opacity="0.5" />
        <path d={`M${n1(100 - near)} ${FLOOR + 3}Q100 ${FLOOR + 5.5} ${n1(100 + near)} ${FLOOR + 3}`} fill="none" stroke="#fff" strokeWidth="2" />
        <g transform={`translate(100 ${FLOOR})`}><CrownHalf {...crownMain} isFront /></g>
        <Drops marks={dropMarks(inAir(true))} />
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ MeltingIce */
const ICE = { deep: "#3E8FC4", mid: "#83C6E6", light: "#C2E8F6", pale: "#ECFAFF" };
const closed = (o: Spot[]) => `M${o.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Z`;
/** How the edge of the ice looks for each direction it faces, from towards the light (above left) to away from it. */
const FACES = [[0.62, "#fff", 0.9], [0.05, ICE.pale, 0.7], [-0.55, ICE.mid, 0.6], [-1.1, ICE.deep, 0.72]] as const;
/** A lump of clear ice: a bevelled edge, lit by the way each part of it faces, the line of the front face, and an outline. */
const Ice: React.FC<{ id: string; outline: Spot[]; bevel: number; line: number; children?: React.ReactNode }> = ({ id, outline, bevel, line, children }) => {
  const bands = FACES.map(() => "");
  const inner = outline.map(([x, y], i): Spot => {
    const [[ax, ay], [bx, by]] = [outline[(i + outline.length - 1) % outline.length], outline[(i + 1) % outline.length]];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const [nx, ny] = [(by - ay) / long, (ax - bx) / long];
    bands[FACES.findIndex(([from]) => nx * -0.55 + ny * -0.84 >= from)] += `M${n1(ax)} ${n1(ay)}L${n1(x)} ${n1(y)}L${n1(bx)} ${n1(by)}`;
    return [x - nx * bevel, y - ny * bevel];
  });
  const body = closed(outline);
  return (
    <g>
      <clipPath id={id}><path d={body} /></clipPath>
      <path d={body} fill={ICE.light} fillOpacity="0.5" />
      <g clipPath={`url(#${id})`}>
        {children}
        {bands.map((d, i) => d && <path key={i} d={d} fill="none" stroke={FACES[i][1]} strokeOpacity={FACES[i][2]} strokeWidth={n1(bevel * 2)} strokeLinecap="butt" />)}
        <path d={closed(inner)} fill="none" stroke="#fff" strokeWidth={n1(line * 0.6)} opacity="0.9" />
      </g>
      <path d={body} fill="none" stroke={INK} strokeWidth={line} />
    </g>
  );
};
/** The thickness of a lump of ice: its outline swept to the back, for an eye a little above it and to its right. */
const IceDepth: React.FC<{ outline: Spot[]; depth: number; line: number }> = ({ outline, depth, line }) => {
  const swept = range(5).map((i) => closed(outline.map(([x, y]) => [x + (depth * i) / 4, y - (depth * 0.8 * i) / 4]))).join("");
  return <g><path d={swept} fill="none" stroke={INK} strokeWidth={line * 1.9} /><path d={swept} fill={ICE.pale} /><path d={swept} fill="#fff" opacity="0.4" /></g>;
};
const PETAL = "M0 0C7 4 7.5 14 0 19C-7.5 14 -7 4 0 0Z";
/** One snowdrop: the leaves come first, then the stem with the bud, then the bell bends over and opens. */
const Snowdrop: React.FC<{ x: number; y: number; high: number; lean: number; age: number; t: number }> = ({ x, y, high, lean, age, t }) => {
  const grown = grownAt(age);
  if (grown <= 0.01) return null;
  const h = high * grown;
  const nods = ramp(grown, 0.45, 0.95);
  const opens = grow(age, 40, 32);
  const sway = Math.sin(t / 19 + x) * 2.4 * grown;
  const leaf = (way: number, tall: number) => `M${way * 1.5} 0C${n1(way * 3)} ${n1(-h * tall * 0.5)} ${n1(way * h * 0.1)} ${n1(-h * tall * 0.85)} ${n1(way * h * 0.24)} ${n1(-h * tall)}C${n1(way * h * 0.26)} ${n1(-h * tall * 0.6)} ${way * 9} ${n1(-h * 0.2)} ${way * 5} 0Z`;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n1(sway)})`} stroke={INK} strokeWidth="2">
      <path d={leaf(-lean, 0.78)} fill="#2FA866" />
      <path d={`M0 0Q0 ${n1(-h * 0.6)} ${n1(lean * h * 0.1)} ${n1(-h)}q${n1(lean * 5)} ${n1(-7 * nods)} ${n1(lean * 12 * nods)} ${n1(3 * nods)}`} fill="none" strokeWidth="5" />
      <path d={`M0 0Q0 ${n1(-h * 0.6)} ${n1(lean * h * 0.1)} ${n1(-h)}q${n1(lean * 5)} ${n1(-7 * nods)} ${n1(lean * 12 * nods)} ${n1(3 * nods)}`} fill="none" stroke="#43BF7C" strokeWidth="2.2" />
      <g transform={`translate(${n1(lean * (h * 0.1 + 12 * nods))} ${n1(-h + 3 * nods)}) rotate(${n1((1 - nods) * 180 * lean - sway * 1.8)}) scale(${(0.35 + 0.65 * grown).toFixed(3)})`}>
        <path d={PETAL} fill="#D9E6F2" transform={`translate(0 3) rotate(${n1(-32 * opens)})`} />
        <path d={PETAL} fill="#D9E6F2" transform={`translate(0 3) rotate(${n1(32 * opens)})`} />
        {opens > 0.4 && <path d="M-4 7L-3.4 14L0 12.4L3.4 14L4 7Z" fill="#8FD6A8" strokeWidth="1.4" />}
        <path d={PETAL} fill="#fff" transform={`translate(0 3) scale(${(1 - 0.1 * opens).toFixed(3)} 1)`} />
        <path d="M-1.6 9Q-2.4 14 -0.6 18" fill="none" stroke="#B9CADD" strokeWidth="1.3" />
        <ellipse cy="1.5" rx="4.2" ry="4.8" fill={COLORS.green} />
      </g>
      <path d={leaf(lean, 0.6)} fill="#43BF7C" />
      <path d={`M${lean * 3.2} -2Q${n1(lean * h * 0.08)} ${n1(-h * 0.36)} ${n1(lean * h * 0.2)} ${n1(-h * 0.52)}`} fill="none" stroke="#A5E3BF" strokeWidth="1.4" />
    </g>
  );
};
const BLADES = range(15).map((i) => ({ x: (i - 7) * 10.5 + (pick(i, "blade-x") - 0.5) * 8, high: mix(8, 17, pick(i, "blade-high")), lean: mix(-6, 6, pick(i, "blade-lean")) }));
/** A bank of grass with snowdrops: it rises out of the ground where the thaw has come. */
const Bank: React.FC<{ t: number }> = ({ t }) => {
  const up = grow(t, BANK_AT, 40);
  if (up <= 0) return null;
  const top = (x: number) => -15 * up * Math.sqrt(Math.max(0, 1 - (x / 92) ** 2));
  const blades = BLADES.map(({ x, high, lean }) => { const h = high * up; const l = lean + Math.sin(t / 15 + x / 20) * 1.8; const y = top(x) + 3; return `M${n1(x - 2.6)} ${n1(y)}Q${n1(x + l * 0.2 - 1)} ${n1(y - h * 0.6)} ${n1(x + l)} ${n1(y - h)}Q${n1(x + l * 0.4 + 2)} ${n1(y - h * 0.5)} ${n1(x + 2.6)} ${n1(y)}Z`; }).join("");
  const hill = `M${n1(-92 * up)} 0C${n1(-80 * up)} ${n1(-14 * up)} ${n1(-46 * up)} ${n1(-17 * up)} 0 ${n1(-17 * up)}S${n1(80 * up)} ${n1(-14 * up)} ${n1(92 * up)} 0Z`;
  return (
    <g>
      <path d={blades} fill="#2FA866" stroke={INK} strokeWidth="1.8" />
      {SNOWDROPS.map((flower) => <Snowdrop key={flower.x} {...flower} t={t} age={t - flower.at} y={top(flower.x) + 2} />)}
      <path d={hill} fill="#43BF7C" stroke={INK} strokeWidth="3" />
      <path d={`M${n1(-70 * up)} ${n1(-7 * up)}Q${n1(-40 * up)} ${n1(-14 * up)} 0 ${n1(-14 * up)}`} fill="none" stroke="#A5E3BF" strokeWidth="2.4" />
      <path d={`M${n1(-60 * up)} -2.4H${n1(70 * up)}`} stroke="#1F7F4B" strokeWidth="2.4" opacity="0.6" />
    </g>
  );
};
/** Small drops from the ends of the pool under the ice: when they let go, and on which side. */
const THAW_DRIPS = range(9).map((i) => ({ at: 104 + i * 17, way: i % 2 ? 1 : -1 }));

/** The object is frozen into a block of ice: it cracks, corners break off and slide away, it melts, and snowdrops come up. */
export const MeltingIce: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.88);
  if (!isOn) return null;
  const room = roomOf(size, W, H, fx.zone);
  const { outline, water, pieces } = iceAt(t);
  const isThere = outline.length > 0;
  // a crack goes through softly: the whole block melts over into the block and its loose corner
  const parting = partingAt(t);
  const whole = parting ? (1 - parting.apart) ** 0.6 : 0;
  const apart = parting ? parting.apart ** 0.6 : 1;
  const stands = grow(t, 0, FREEZE);
  const shrinks = Math.sqrt(Math.max(0, 1 - water));
  const rise = `translate(100 ${GROUND}) scale(${(0.7 + 0.3 * stands).toFixed(3)} ${(0.05 + 0.95 * stands).toFixed(3)}) translate(-100 ${-GROUND})`;
  const frost = 1 - ramp(t, 34, 78);
  const topAt = (x: number) => outline.reduce((top, [px, py]) => (Math.abs(px - x) < 5 ? Math.min(top, py) : top), GROUND);
  const runners = isThere ? runnersAt(t, topAt) : [];
  const low = room.isShort ? room.foot - 74 : GROUND;
  const edge = room.isShort ? room.half - 23 : 150;
  const wet = Math.sqrt(Math.max(0, water)); // a rounding error may leave it just below zero
  const upper: Blob[] = [
    { x: 100, y: FLOOR + 2, wide: 122 * wet, deep: 21 * wet, born: 0 },
    { x: 100 - edge * 0.6 * wet, y: FLOOR + 3, wide: (edge * 0.4 - 2) * wet, deep: 11 * wet, born: 50 }, { x: 100 + edge * 0.6 * wet, y: FLOOR + 1, wide: (edge * 0.4 - 2) * wet, deep: 12 * wet, born: 56 },
  ];
  // on a Short they fall just outside the page, clear of the words, and slide back in on the wet floor
  const side = (way: number) => 100 + way * (room.isShort ? room.half + 78 : 150);
  const broken = pieces.filter(({ at }) => t >= at).map((piece) => ({ piece, ...pieceAt(piece, t - piece.at, low, side(piece.way), room.isShort ? 1 : -1) }));
  const chips = pieces.map((piece) => ({ at: piece.at, d: chipsAt(piece, t - piece.at).map(closed).join("") })).filter(({ d }) => d);
  // every piece leaves a wet track on the floor and slowly turns into a pool of its own
  const lower: Blob[] = broken.filter(({ down }) => down > 0).flatMap(({ piece, x, down }) => {
    const [from, to] = [Math.min(x, side(piece.way)), Math.max(x, side(piece.way))];
    const grown = Math.min(1, down / 90);
    return [{ x: (from + to) / 2, y: low, wide: (to - from) / 2 + piece.size * (0.5 + 0.35 * grown), deep: 8 + 13 * grown, born: -99 }];
  });
  const flat = room.isShort ? 0.3 : FLAT;
  const falls = fallTime(0, low - FLOOR - 14);
  const drips = room.isShort && !isLite ? THAW_DRIPS.filter(({ at }) => t >= at && t < at + falls + 70) : [];
  const drops = drips.filter(({ at }) => t < at + falls).map(({ at, way }) => ({ x: 100 + way * edge, y: FLOOR + 10 + (GRAVITY / 2) * (t - at) ** 2, r: 4.4, age: t - at, speed: GRAVITY * (t - at) }));
  const rings = [
    ...drips.flatMap(({ at, way }) => ringsAt(t - at - falls, 0.7).map((ring) => ({ ...ring, x: 100 + way * edge, y: low }))),
    ...broken.flatMap(({ piece, down }) => ringsAt(down, 1).map((ring) => ({ ...ring, x: side(piece.way), y: low }))),
  ];
  const [left, top] = isThere ? [Math.min(...outline.map(([x]) => x)), Math.min(...outline.map(([, y]) => y))] : [0, 0];
  const [wide, high] = [(100 - left) * 2, GROUND - top];
  const inside = isThere && (
    <>
    <path d={BUBBLES.map(({ x, y, dx, dy, long }) => `M${n1(x)} ${n1(y)}l${n1(dx * long)} ${n1(dy * long)}`).join("")} stroke="#fff" strokeWidth="2.6" opacity="0.85" />
    <path d={BUBBLES.filter(({ long }) => long < 3).map(({ x, y, r }) => ellipse(x, y, r + 1, r + 1)).join("")} fill="none" stroke={ICE.deep} strokeWidth="0.9" opacity="0.6" />
    {CRACKS.filter(({ at }) => t > at).map(({ at, line }) => { // two cracks may start together
      const far = (line.length - 1) * soft(t, at, 18);
      const n = Math.min(line.length - 2, Math.floor(far));
      const shown: Spot[] = [...line.slice(0, n + 1), [mix(line[n][0], line[n + 1][0], far - n), mix(line[n][1], line[n + 1][1], far - n)]];
      const d = `M${shown.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`;
      return (
        <g key={`${at}-${line[0][0]}`} fill="none">
          <path d={`${d}L${[...shown].reverse().map(([x, y]) => `${n1(x + 7)} ${n1(y + 5)}`).join("L")}Z`} fill="#fff" opacity="0.32" />
          <path d={d} stroke={ICE.deep} strokeWidth="2.6" transform="translate(1 1.2)" opacity="0.8" /><path d={d} stroke="#fff" strokeWidth="1.8" />
        </g>
      );
    })}
    {frost > 0 && <rect x={n1(left)} y={n1(top)} width={n1(wide)} height={n1(high)} fill={`url(#${id}f)`} opacity={(0.8 * frost).toFixed(2)} />}
    {/* two streaks of the sky on the smooth front */}
    <path d={`M${n1(left + wide * 0.14)} ${n1(top + high * 0.44)}L${n1(left + wide * 0.36)} ${n1(top + high * 0.1)}h${n1(wide * 0.09)}L${n1(left + wide * 0.17)} ${n1(top + high * 0.53)}ZM${n1(left + wide * 0.18)} ${n1(top + high * 0.6)}L${n1(left + wide * 0.5)} ${n1(top + high * 0.1)}h${n1(wide * 0.03)}L${n1(left + wide * 0.19)} ${n1(top + high * 0.64)}Z`} fill="#fff" opacity={(0.62 * (1 - 0.5 * frost)).toFixed(2)} />
    <path d={runners.map(({ path }) => `M${path.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}`).join("")} fill="none" stroke="#fff" strokeWidth="2.8" opacity="0.7" />
    <Drops marks={dropMarks(runners.filter(({ isDown }) => !isDown).map(({ x, y, r, age }) => ({ x, y, r, age: 60, speed: 5 + age * 0.05 })))} line={1.3} />
    </>
  );
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <g transform={room.isShort ? `translate(100 ${n1(low + 26)}) scale(1.15)` : `translate(100 ${n1(room.foot - 9)}) scale(0.9)`}><Bank t={t} /></g>
        <Pool id={`${id}u`} t={t} blobs={upper} thick={4.5}><ellipse cx="104" cy={FLOOR + 4} rx={n1(74 * wet + 20)} ry="10" fill={WATER.deep} opacity="0.4" /></Pool>
        {isThere && (
          <g transform={rise} opacity={soft(t, 0, 14)}>
            {parting && <g opacity={whole.toFixed(3)}><IceDepth outline={parting.before} depth={13 * shrinks} line={3.4} /><path d={closed(parting.before)} fill={ICE.light} /></g>}
            <g opacity={apart.toFixed(3)}><IceDepth outline={outline} depth={13 * shrinks} line={3.4} /><path d={closed(outline)} fill={ICE.light} /></g>
          </g>
        )}
        {lower.length > 0 && <Pool id={`${id}l`} t={t} blobs={lower} thick={room.isShort ? 5.5 : 4}><Rings rings={rings} flat={flat} /></Pool>}
        <Drops marks={dropMarks(drops)} line={1.7} />
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <defs><radialGradient id={`${id}f`}><stop offset="0.35" stopColor="#fff" stopOpacity="0.3" /><stop offset="1" stopColor="#fff" stopOpacity="0.95" /></radialGradient></defs>
        {isThere && (
          <g transform={rise} opacity={soft(t, 0, 14)}>
            {parting && <g opacity={whole.toFixed(3)}><Ice id={`${id}w`} outline={parting.before} bevel={mix(3, 12, shrinks)} line={3.4}>{inside}</Ice></g>}
            <g opacity={apart.toFixed(3)}><Ice id={`${id}b`} outline={outline} bevel={mix(3, 12, shrinks)} line={3.4}>{inside}</Ice></g>
            {range(4).map((i) => {
              const on = Math.max(0, Math.sin(t / 26 + i * 1.7)) ** 2 * stands;
              const [x, y] = outline[Math.floor(pick(i, "ice-glint") * outline.length)];
              const r = 9 * on * (0.4 + 0.6 * shrinks);
              return r > 0.6 && <path key={i} d={`M${n1(x)} ${n1(y - r)}Q${n1(x)} ${n1(y)} ${n1(x + r)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y + r)}Q${n1(x)} ${n1(y)} ${n1(x - r)} ${n1(y)}Q${n1(x)} ${n1(y)} ${n1(x)} ${n1(y - r)}Z`} fill="#fff" stroke={INK} strokeWidth="1.1" />;
            })}
          </g>
        )}
        {chips.map(({ at, d }) => <path key={at} d={d} fill={ICE.pale} stroke={INK} strokeWidth="1.6" opacity={parting?.at === at ? apart.toFixed(3) : 1} />)}
        {broken.map(({ piece, x, y, shape }, i) => {
          const outline = shape.map(([px, py]): Spot => [x + px, y + py]);
          return (
            <g key={i} opacity={parting?.at === piece.at ? apart.toFixed(3) : 1}>
              <IceDepth outline={outline} depth={piece.size * 0.2} line={2.8} />
              <path d={closed(outline)} fill={ICE.mid} />
              <Ice id={`${id}p${i}`} outline={outline} bevel={piece.size * 0.14} line={2.8}><path d={`M${n1(x - piece.size * 0.32)} ${n1(y + piece.size * 0.12)}l${n1(piece.size * 0.34)} ${n1(-piece.size * 0.4)}`} stroke="#fff" strokeWidth="3.6" opacity="0.8" /></Ice>
            </g>
          );
        })}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ RainWindow */
const MIST = { deep: "#7E9BC4", pale: "#B4C6DF" };
/** Tiny drops the mist is made of: place on the page (0 to 1) and size. */
const DEW = range(420).map((i) => ({ x: pick(i, "dew-x"), y: pick(i, "dew-y"), r: mix(0.3, 0.85, pick(i, "dew-r")) }));
/** Running drops are drawn out behind, resting ones hang a little: heavier below than above. */
const beadPath = ({ x, y, r, speed }: Bead) => {
  const tail = r * (1.12 + Math.min(1.1, speed * 0.17));
  const wide = r * (1 - Math.min(0.14, speed * 0.02));
  return `M${n1(x)} ${n1(y - tail)}C${n1(x + wide * 0.7)} ${n1(y - tail * 0.92)} ${n1(x + wide)} ${n1(y - r * 0.4)} ${n1(x + wide)} ${n1(y + r * 0.12)}A${n1(wide)} ${n1(r * 0.88)} 0 0 1 ${n1(x - wide)} ${n1(y + r * 0.12)}C${n1(x - wide)} ${n1(y - r * 0.4)} ${n1(x - wide * 0.7)} ${n1(y - tail * 0.92)} ${n1(x)} ${n1(y - tail)}Z`;
};
/** Drops on glass are lenses: they show the world upside down, dark above and the bright sky below. */
const SMALL = 2;
const BigBeads: React.FC<{ beads: Bead[]; line: number }> = ({ beads, line }) => {
  const body = beads.map(beadPath).join("");
  return (
    <g>
      <path d={body} transform="translate(0.9 1.9)" fill={INK} opacity="0.2" />
      <path d={body} fill={WATER.light} stroke={INK} strokeWidth={line} />
      <path d={beads.map(({ x, y, r }) => `M${n1(x - r * 0.62)} ${n1(y - r * 0.1)}Q${n1(x)} ${n1(y - r * 1.25)} ${n1(x + r * 0.62)} ${n1(y - r * 0.1)}Q${n1(x)} ${n1(y - r * 0.42)} ${n1(x - r * 0.62)} ${n1(y - r * 0.1)}Z`).join("")} fill={WATER.dark} opacity="0.8" />
      <path d={beads.map(({ x, y, r }) => `M${n1(x - r * 0.6)} ${n1(y + r * 0.3)}Q${n1(x)} ${n1(y + r * 1.15)} ${n1(x + r * 0.6)} ${n1(y + r * 0.3)}Q${n1(x)} ${n1(y + r * 0.66)} ${n1(x - r * 0.6)} ${n1(y + r * 0.3)}Z`).join("")} fill="#fff" />
      <path d={beads.map(({ x, y, r }) => ellipse(x - r * 0.36, y - r * 0.42, r * 0.17, r * 0.23)).join("")} fill="#fff" />
    </g>
  );
};
const TRACK_AGES = [[0, 34, 1], [34, 78, 0.62], [78, 130, 0.28]] as const;
const strokeOf = (points: (readonly [number, number])[]) => (points.length > 1 ? `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}` : "");

/** Rain on a misted window in front of the object: the glass clears round it, drops run down in crooked ways, a finger draws. */
export const RainWindow: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.72, { wake: 8 });
  if (!isOn) return null;
  const { isShort, half, foot, wordsEnd } = roomOf(size, W, H, fx.zone);
  const glass: Glass = { left: Math.round(100 - half), right: Math.round(100 + half), top: -30, bottom: Math.round(foot), words: [208, Math.round(wordsEnd)], reach: isShort ? half - 26 : half - 62 };
  const { beads, tracks } = rainOn(glass, isShort, t);
  const strokes = strokesOf(glass, isShort).map((stroke) => ({ ...stroke, d: strokeOf(strokeAt(stroke, t)) })).filter(({ d }) => d);
  const small = beads.filter(({ r }) => r <= SMALL);
  const drawn = strokes.filter(({ isWipe }) => !isWipe);
  const ways = TRACK_AGES.map(([from, to]) => [0, 1].map((big) => tracks.filter((track) => (track[0].r > 4.4 ? 1 : 0) === big).map((track) => (track.length > 1 ? strokeOf(partOf(track, t, from, to)) : "")).join("")));
  const page = { x: glass.left - 4, y: glass.top - 4, width: glass.right - glass.left + 8, height: glass.bottom - glass.top + 8 };
  const dew = isLite ? "" : DEW.map(({ x, y, r }) => `M${n1(page.x + x * page.width)} ${n1(page.y + y * page.height)}h${n1(r)}`).join("");
  const warm = 156 * Math.sqrt(ramp(t, 14, 92)); // warmth spreads as the root of the time
  return (
    <OnObject size={size} opacity={seen}>
      <defs>
        <linearGradient id={`${id}t`} gradientUnits="userSpaceOnUse" x1="0" y1="-28" x2="0" y2="22"><stop offset="0" stopColor="#000" /><stop offset="1" stopColor="#fff" /></linearGradient>
        <radialGradient id={`${id}w`}><stop offset="0.6" stopColor="#000" /><stop offset="0.8" stopColor="#000" stopOpacity="0.62" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={MIST.pale} /><stop offset="1" stopColor={MIST.deep} /></linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" {...page}>
          <rect {...page} fill={`url(#${id}t)`} />
          {warm > 0 && <ellipse cx="100" cy="98" rx={n1(warm)} ry={n1(warm * 0.98)} fill={`url(#${id}w)`} />}
          {ways.map((pair, i) => pair.map((d, big) => d && <path key={`${i}${big}`} d={d} fill="none" stroke="#000" strokeWidth={big ? 10.5 : 7.8} opacity={TRACK_AGES[i][2]} />))}
          {strokes.map(({ d, wide, from }) => <path key={`${from}${d.slice(0, 9)}`} d={d} fill="none" stroke="#000" strokeWidth={n1(wide)} />)}
        </mask>
      </defs>
      <g mask={`url(#${id}m)`} opacity={(0.86 * soft(t, 0, 30)).toFixed(3)}><rect {...page} fill={`url(#${id}c)`} />{dew && <path d={dew} stroke="#fff" strokeWidth="1.1" opacity="0.6" />}</g>
      {/* each stroke of the finger is a shallow groove: its shaded rim, and the wet glass */}
      {drawn.length > 0 && <path d={drawn.map(({ d }) => d).join("")} transform="translate(-0.7 -1.3)" fill="none" stroke="#5F80B4" strokeWidth="9.4" />}
      {drawn.length > 0 && <path d={drawn.map(({ d }) => d).join("")} fill="none" stroke="#F6F9FF" strokeWidth="8.4" />}
      {/* threads the cloth left at the rim of the wiped place */}
      <path d={range(6).map((i) => { const y = i < 3 ? glass.words[0] + 1 + i * 2.6 : glass.words[1] + 4 - (i - 3) * 2.8; const x = glass.left + pick(i, "thread-x") * 120; return `M${n1(x)} ${n1(y + 2)}Q100 ${n1(y - 3)} ${n1(x + (glass.right - glass.left) * mix(0.4, 0.75, pick(i, "thread-long")))} ${n1(y + 2)}`; }).join("")} fill="none" stroke={MIST.pale} strokeWidth="1.1" opacity={soft(t, 18, 20).toFixed(3)} />
      <path d={small.map(({ x, y, r }) => ellipse(x, y, r, r)).join("")} fill={WATER.pale} stroke={WATER.dark} strokeWidth="0.7" />
      <path d={small.filter(({ r }) => r > 1.2).map(({ x, y, r }) => ellipse(x, y - r * 0.4, r * 0.55, r * 0.34)).join("")} fill={WATER.dark} opacity="0.7" />
      <BigBeads beads={beads.filter(({ r }) => r > SMALL && r <= 3.4)} line={0.95} />
      <BigBeads beads={beads.filter(({ r }) => r > 3.4)} line={1.7} />
      <path d={[-1, 1].map((way) => { const xs = range(9).map((i) => 100 + (way * glass.reach * i) / 8); return `M${xs.map((x) => `${n1(x)} ${n1(edgeAt(glass, x) + 2)}`).join("L")}`; }).join("")} fill="none" stroke="#fff" strokeWidth="2.2" opacity={(0.9 * ramp(t, 30, 44)).toFixed(2)} />
    </OnObject>
  );
};

/* ------------------------------------------------------------------ Waterfall */
const ROCK = { deep: "#56658A", mid: "#8593B3", light: "#B3BED4", moss: "#43A86B", mossLight: "#8AD3A2" };
const lineOf = (points: readonly (readonly [number, number])[]) => points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L");
/** A line through the middles between points, bent at the points: rounds off corners. */
const smoothOf = (points: readonly (readonly [number, number])[]) => points.slice(1, -1).map(([x, y], i) => `Q${n1(x)} ${n1(y)} ${n1((x + points[i + 2][0]) / 2)} ${n1((y + points[i + 2][1]) / 2)}`).join("");
const THREAD_TONES = [["#fff", 0.95], [WATER.mid, 0.75], ["#fff", 0.8], [WATER.dark, 0.6]] as const;
/** Falling water: the sheet with its crooked rims, and the bright and dark threads that travel down in it. */
const FallingWater: React.FC<{ fall: Fall; t: number; share?: number; line: number }> = ({ fall, t, share = 1, line }) => {
  const outline = outlineOfFall(fall, t);
  if (!outline) return null;
  const { left, right, front, isDown } = outline;
  const [end, back] = [left[left.length - 1], [...right].reverse()];
  const down = `M${lineOf(left.slice(0, 1))}${smoothOf(left)}L${lineOf([end])}`;
  const up = `L${lineOf(back.slice(0, 1))}${smoothOf(back)}L${lineOf(right.slice(0, 1))}`;
  const lasts = ageAt(fall.high, fall.v0);
  const threads = threadsOf(fall, t, THREAD_TONES.length, share).map((mine) => mine.filter(([, y]) => isDown || y < fall.y + fall.high * ((t - fall.from - 9) / lasts) ** 1.6));
  return (
    <g>
      <path d={`${down}${smoothOf([left[left.length - 1], ...front, right[right.length - 1]])}${up}Z`} fill={WATER.light} />
      {threads.map((mine, i) => mine.length > 0 && <path key={i} d={mine.map(([x, y, long, w]) => `M${n1(x)} ${n1(y - long)}Q${n1(x + w)} ${n1(y - long * 0.3)} ${n1(x)} ${n1(y)}Q${n1(x - w)} ${n1(y - long * 0.3)} ${n1(x)} ${n1(y - long)}Z`).join("")} fill={THREAD_TONES[i][0]} opacity={THREAD_TONES[i][1]} />)}
      <path d={`M${n1(left[0][0] + line * 1.4)} ${n1(left[0][1])}${smoothOf(left.map(([x, y]) => [x + line * 1.4, y] as const))}M${n1(right[0][0] - line * 1.4)} ${n1(right[0][1])}${smoothOf(right.map(([x, y]) => [x - line * 1.4, y] as const))}`} fill="none" stroke={WATER.mid} strokeWidth={line * 1.2} opacity="0.7" />
      <path d={isDown ? `${down}M${up.slice(1)}` : `${down}${smoothOf([left[left.length - 1], ...front, right[right.length - 1]])}${up}`} fill="none" stroke={INK} strokeWidth={line} />
    </g>
  );
};
/** Boiling foam: lumps that melt into one cloud with one outline, each shaded below right. */
const Foam: React.FC<{ lumps: Lump[]; line: number }> = ({ lumps, line }) => {
  const d = lumps.map(({ x, y, r }) => ellipse(x, y, r, r * 0.92)).join("");
  return (
    <g>
      <path d={d} fill={INK} stroke={INK} strokeWidth={line * 2} />
      <path d={d} fill="#fff" />
      <path d={lumps.map(({ x, y, r }) => `M${n1(x + r * 0.78)} ${n1(y - r * 0.16)}A${n1(r * 0.8)} ${n1(r * 0.74)} 0 0 1 ${n1(x - r * 0.26)} ${n1(y + r * 0.7)}`).join("")} fill="none" stroke={WATER.light} strokeWidth={line * 1.25} />
    </g>
  );
};
/** A boulder: a lit top, a shaded side, cracks and a cap of moss. `k` = its size. */
const Boulder: React.FC<{ x: number; y: number; k: number; isTurned?: boolean; hasMoss?: boolean }> = ({ x, y, k, isTurned, hasMoss }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) scale(${(isTurned ? -k : k).toFixed(3)} ${k.toFixed(3)})`} stroke={INK} strokeWidth="2.8">
    <path d="M-31 12L-28 -5L-15 -16L6 -19L23 -10L31 3L29 13Q0 17 -31 12Z" fill={ROCK.mid} />
    <path d="M-28 -5L-15 -16L6 -19L23 -10L8 -5L-10 -3Z" fill={ROCK.light} stroke="none" />
    <path d="M23 -10L31 3L29 13Q18 15 9 15L13 3L8 -5Z" fill={ROCK.deep} stroke="none" opacity="0.7" />
    <path d="M8 -5L13 3L9 15M-10 -3L-15 6M13 3L21 5" fill="none" strokeWidth="1.5" />
    {hasMoss && <path d="M-26 -7L-15 -16L6 -19L20 -12Q17 -5 12 -10Q8 -3 3 -11Q-2 -4 -7 -11Q-12 -2 -16 -9Q-21 -1 -26 -7Z" fill={ROCK.moss} strokeWidth="1.8" />}
    {hasMoss && <path d="M-14 -13.4L5 -16" stroke={ROCK.mossLight} strokeWidth="1.8" />}
    <path d="M-31 12L-28 -5L-15 -16L6 -19L23 -10L31 3L29 13Q0 17 -31 12Z" fill="none" />
  </g>
);
/** The shelf of rock the object stands on, from `half` left to `half` right of it; it is laid from the middle outwards. */
const Shelf: React.FC<{ half: number }> = ({ half }) => {
  const steps = Math.round(half / 14);
  const under = range(steps * 2 + 1).map((i) => { const k = i / steps - 1; return [100 + k * (half - 3), SHELF + 9 + (1 - Math.abs(k) ** 3) * 5 + (i % 2 ? 4 : 0) * pick(i, "shelf")] as const; }).reverse();
  const body = `M${n1(100 - half)} ${SHELF}H${n1(100 + half)}L${lineOf(under)}Z`;
  return (
    <g>
      <path d={body} fill={ROCK.mid} stroke={INK} strokeWidth="3.6" />
      <path d={`M${n1(102 - half)} ${SHELF + 3.4}H${n1(98 + half)}`} stroke={ROCK.light} strokeWidth="4" />
      <path d={range(steps).map((i) => { const x = 100 - half + (i + 0.3 + 0.5 * pick(i, "shelf-crack")) * ((half * 2) / steps); return `M${n1(x)} ${SHELF + 5}l${n1(mix(-4, 4, pick(i, "shelf-lean")))} ${n1(mix(4, 9, pick(i, "shelf-deep")))}`; }).join("")} stroke={INK} strokeWidth="1.5" />
      <path d={range(steps).map((i) => { const x = 100 - half + (i + pick(i, "shelf-moss")) * ((half * 2) / steps); const w = mix(5, 12, pick(i, "moss-wide")); return pick(i, "moss") < 0.6 ? `M${n1(x)} ${SHELF + 6}q${n1(w * 0.2)} 8 ${n1(w * 0.35)} 1q${n1(w * 0.15)} 11 ${n1(w * 0.35)} 1q${n1(w * 0.15)} 5 ${n1(w * 0.3)} -2Z` : ""; }).join("")} fill={ROCK.moss} stroke={INK} strokeWidth="1.3" />
    </g>
  );
};
/** A salmon that leaps up the water; its tail beats and it always points the way it flies. */
const Salmon: React.FC<{ t: number; low: number }> = ({ t, low }) => {
  const leap = leapAt(t);
  if (!leap || leap.a > leap.lasts) return null;
  const beat = Math.sin(leap.a * 0.46) * 15;
  return (
    <g transform={`translate(${n1(leap.x)} ${n1(low - leap.up)}) scale(${leap.way} 1) rotate(${n1(leap.turn)}) scale(1.15)`} stroke={INK} strokeWidth="2">
      <g transform={`rotate(${n1(beat)} -13 0)`}><path d="M-12 -2.6L-27 -10Q-23 0 -27 10L-12 2.6Z" fill="#D8675C" /><path d="M-15 0L-24 -5M-15 0L-24 5" strokeWidth="1" /></g>
      <path d="M-2 -8L4 -14L11 -7Z" fill="#D8675C" />
      <path d="M22 0C15 -8 -4 -10 -16 -2.6L-16 2.6C-4 10 15 8 22 0Z" fill="#F2A093" />
      <path d="M22 0C15 -8 -4 -10 -16 -2.6Q2 -3 22 0Z" fill="#6E83AB" stroke="none" />
      <path d="M-14 1.8C-3 7.4 10 7 19 1.8Q4 4.6 -14 1.8Z" fill="#FFE3DB" stroke="none" />
      <path d="M12 -5.4Q8 0 12 5.2" fill="none" strokeWidth="1.4" />
      <path d="M-6 -5.4h.1M0 -6h.1M5 -4.6h.1M-10 -3.6h.1M-1 -3.8h.1" stroke={INK} strokeWidth="1.8" />
      <path d="M5 4.6L1 10L9 6Z" fill="#D8675C" strokeWidth="1.5" />
      <circle cx="16.4" cy="-1.7" r="1.9" fill="#fff" strokeWidth="1.2" /><circle cx="16.8" cy="-1.7" r="0.6" fill={INK} strokeWidth="0.6" />
      <path d="M22 0C15 -8 -4 -10 -16 -2.6M22 0C15 8 -4 10 -16 2.6" fill="none" />
    </g>
  );
};

/** Water falls behind the object on its shelf of rock, runs off at both ends past the words, and a salmon leaps in the pool. */
export const Waterfall: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.86);
  if (!isOn) return null;
  const { isShort, half, foot } = roomOf(size, W, H, fx.zone);
  const low = foot - (isShort ? 66 : 20);
  const lane = isShort ? { away: half - 13, wide: 21 } : { away: half - 36, wide: 46 };
  const ledge = lane.away - lane.wide * 0.32;
  const curtain: Fall = { x: 100, y: LIP, wide: 232, high: SHELF - 4 - LIP, v0: LEAVES.curtain, from: 14, push: 0, isNarrowing: false, seed: 1 };
  const lands = curtain.from + ageAt(curtain.high, curtain.v0) + 4;
  const runs = RUNS * (isShort ? 1 : 1.9); // a wide shelf slopes more
  const over = lands + (ledge - 100) / runs;
  const sides = [-1, 1].map((way): Fall => ({ x: 100 + way * lane.away, y: SHELF + 4, wide: lane.wide, high: low - SHELF - 6, v0: LEAVES.side, from: over + (way > 0 ? 3 : 0), push: way * 0.06, isNarrowing: true, seed: 3 + way }));
  const hits = over + ageAt(low - SHELF, LEAVES.side) + 3;
  const laid = grow(t, 0, 28);
  const swells = ramp(t, lands, lands + 16);
  const wets = Math.min(lane.away + lane.wide / 2 - 0.6, Math.max(0, (t - lands) * runs + 70 * ramp(t, lands - 1, lands + 2)));
  const boils = ramp(t, hits - 2, hits + 14);
  const spread = isShort ? half + 12 : half + 20;
  const pool: Blob[] = [-1, 1].flatMap((way) => [
    { x: 100 + way * lane.away, y: low, wide: isShort ? 62 : 130, deep: isShort ? 24 : 13, born: hits }, { x: 100 + way * spread * 0.42, y: low + way * 3, wide: spread * 0.52, deep: isShort ? 32 : 13, born: hits + 12 },
  ]).concat({ x: 100, y: low, wide: spread * 0.4, deep: isShort ? 30 : 12, born: hits + 16 });
  const leap = leapAt(t);
  const splashes = leap ? [hitOf(leap.start, 100 - (leap.way * LEAP.far) / 2, low, 0.2, 0.3, leap.n + 20, 0, 9), hitOf(leap.start + leap.lasts, 100 + (leap.way * LEAP.far) / 2, low, 0.3, 0.3, leap.n + 40, 34, 11)].filter(({ at }) => t >= at) : [];
  const rings = [
    ...splashes.flatMap((hit) => ringsAt(t - hit.at, 1).map((ring) => ({ ...ring, x: hit.x, y: hit.y }))),
    ...(t > hits ? sides.flatMap((side, i) => range(3).flatMap((n) => { const age = (t - hits + n * 17 + i * 8) % 51; return t - hits < age ? [] : ringsAt(age, 0.62).slice(0, 1).map((ring) => ({ ...ring, r: ring.r * 0.8 + 14, x: side.x, y: low })); })) : []),
  ];
  const streaks = (y: number, long: number) => (wets > 20 ? [-1, 1].flatMap((way) => range(9).map((i) => { const l = long * mix(0.5, 1, pick(i, "run-long")); const way0 = (t * runs * mix(0.75, 1, pick(i, "run")) + i * 47) % (lane.away + lane.wide / 2 + l); const [a, b] = [Math.max(0, way0 - l), Math.min(wets - 1, way0)]; return b > a ? `M${n1(100 + way * a)} ${n1(y + pick(i, "run-y") * 4)}H${n1(100 + way * b)}` : ""; })).join("") : "");
  const knee = 2 + 7 * ramp(wets, ledge - 2, ledge + 5);
  const round = Math.min(13, wets * 0.5);
  const bend = `Q${n1(100 - wets)} ${SHELF - 5} ${n1(100 - wets + round)} ${SHELF - 5}H${n1(100 + wets - round)}Q${n1(100 + wets)} ${SHELF - 5} ${n1(100 + wets)} ${SHELF + knee}`;
  const share = isLite ? 0.5 : 1;
  const splashDrops = splashes.flatMap(({ drops, x, y }) => drops.filter((drop) => t >= drop.born && t < drop.lands).map((drop) => { const p = flightOf(drop, t); return { x: x + p.side, y: y + p.near * 0.3 - p.up, r: drop.size, age: t - drop.born, speed: p.speedUp }; }));
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <linearGradient id={`${id}back`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WATER.light} /><stop offset="1" stopColor={WATER.dark} /></linearGradient>
          <linearGradient id={`${id}front`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WATER.pale} stopOpacity="0.8" /><stop offset="1" stopColor={WATER.mid} stopOpacity="0.8" /></linearGradient>
          <linearGradient id={`${id}side`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.3" /><stop offset="1" stopColor={WATER.deep} stopOpacity="0.4" /></linearGradient>
        </defs>
        {/* the lower page: the pool, two free falls into it, foam, the salmon */}
        {t > hits && <Pool id={`${id}l`} t={t} blobs={pool} thick={isShort ? 6 : 4}><Rings rings={rings} flat={isShort ? 0.3 : 0.12} /></Pool>}
        {sides.map((side) => <FallingWater key={side.seed} fall={side} t={t} line={2.4} share={1.4 * share} />)}
        {isShort && splashes.map((hit) => <g key={hit.at} transform={`translate(${n1(hit.x)} ${n1(hit.y)})`}><CrownHalf id={id} fingers={hit.fingers} age={t - hit.at} k={hit.k} flat={0.3} /></g>)}
        {isShort && <Salmon t={t} low={low} />}
        {isShort && splashes.map((hit) => <g key={hit.at} transform={`translate(${n1(hit.x)} ${n1(hit.y)})`}><CrownHalf id={id} fingers={hit.fingers} age={t - hit.at} k={hit.k} flat={0.3} isFront /></g>)}
        {isShort && splashes.filter(({ jet }) => jet > 0).map((hit) => <Jet key={hit.at} x={hit.x} y={hit.y} age={t - hit.at - 13} high={hit.jet} />)}
        {isShort && <Drops marks={dropMarks(splashDrops)} line={1.3} />}
        {boils > 0 && sides.map((side) => <Foam key={side.seed} lumps={foamOf(side.x - lane.wide * 1.1, side.x + lane.wide * 1.1, low + 4, (isShort ? 11 : 9) * boils, 8, t, side.seed)} line={1.9} />)}
        {t > hits && <Drops marks={dropMarks(sides.flatMap((side) => sprayOf(side.x - lane.wide * 0.7, side.x + lane.wide * 0.7, low, isShort ? 4.6 : 3, 8, t - hits, side.seed)))} line={1.3} />}
        {/* the river comes over the edge between two boulders and falls behind the object */}
        <g opacity={soft(t, 0, 14)}>
          <FallingWater fall={curtain} t={t} line={2.8} share={share} />
          <path d={`M-22 ${LIP - 1}Q-18 ${LIP - 12} 4 ${LIP - 13}H196Q218 ${LIP - 12} 222 ${LIP - 1}Q100 ${LIP + 5} -22 ${LIP - 1}Z`} fill={WATER.mid} stroke={INK} strokeWidth="2.8" transform={`translate(100 0) scale(${laid.toFixed(3)} 1) translate(-100 0)`} />
          <path d={range(8).map((i) => { const l = 10 + (i % 4) * 4; const x = -8 - l + ((i * 53 + t * 0.9) % (216 + l)); const [a, b] = [Math.max(-8, x), Math.min(208, x + l)]; return `M${n1(a)} ${n1(LIP - 4 - (i % 3) * 2.6)}H${n1(b)}`; }).join("")} stroke="#fff" strokeWidth="1.8" opacity={ramp(t, 10, 20).toFixed(2)} />
          <path d={`M-12 ${LIP + 2.4}Q100 ${LIP + 7} 212 ${LIP + 2.4}`} fill="none" stroke="#fff" strokeWidth="2.4" opacity={ramp(t, 14, 20).toFixed(2)} />
        </g>
        <Boulder x={-32} y={LIP + 2} k={1.02 * grow(t, 0, 24)} hasMoss /><Boulder x={233} y={LIP + 1} k={1.08 * grow(t, 4, 24)} isTurned hasMoss />
        <g transform={`translate(100 0) scale(${laid.toFixed(3)} 1) translate(-100 0)`}><Shelf half={ledge} /></g>
        {wets > 0 && (
          <g>
            {/* at both ends the sheet bends over the edge into the free fall */}
            <path d={`M${n1(100 - wets)} ${SHELF + knee}${bend}V${SHELF + 2}H${n1(100 - ledge)}Z`} fill={WATER.light} />
            <path d={`M${n1(100 - wets)} ${SHELF + knee}${bend}`} fill="none" stroke={INK} strokeWidth="2.4" />
            <path d={`M${n1(100 - Math.min(wets, ledge))} ${SHELF + 2}H${n1(100 + Math.min(wets, ledge))}`} stroke={INK} strokeWidth="2" />
            <path d={streaks(SHELF - 3.4, 26)} stroke="#fff" strokeWidth="1.8" /><path d={streaks(SHELF - 1.6, 17)} stroke={WATER.dark} strokeWidth="1.5" opacity="0.7" />
          </g>
        )}
        {swells > 0 && <Foam lumps={foamOf(-22, 222, SHELF - 3, 12.5 * swells, isLite ? 12 : 22, t, 7)} line={2.1} />}
        {t > lands && <Drops marks={dropMarks(sprayOf(-20, 220, SHELF - 6, 4.4, isLite ? 8 : 18, t - lands, 9))} line={1.4} />}
      </OnObject>
      <OnObject size={size} opacity={seen}>
        {swells > 0 && <Foam lumps={[...foamOf(-16, 34, SHELF + 2, 7.5 * swells, 6, t, 11), ...foamOf(166, 216, SHELF + 2, 7.5 * swells, 6, t, 12)]} line={1.8} />}
        {t > lands && <Drops marks={dropMarks(sprayOf(0, 200, SHELF, 3.6, isLite ? 3 : 7, t - lands, 13))} line={1.4} />}
      </OnObject>
    </>
  );
};

/* ------------------------------------------------------------------ BubbleColumn */
const SEA = { top: "#CFE6FD", mid: "#DCECFE", low: "#7FB4F3" };
const SURFACE = -13;
/** Bubbles as shared paths: a clear ball with an outline, a bright rim where the light comes in, a glint, a shaded side. */
const Bubbles: React.FC<{ bubbles: Bubble[]; line: number }> = ({ bubbles, line }) => {
  if (!bubbles.length) return null;
  const marks = { body: "", rim: "", shade: "", glint: "" };
  for (const { x, y, r, flat, lean } of bubbles) {
    const [c, s] = [Math.cos((lean * Math.PI) / 180), Math.sin((lean * Math.PI) / 180)];
    const wide = r / Math.sqrt(flat); // as much air whether flat or round
    const tall = wide * flat;
    const at = (a: number, k: number) => { const [px, py] = [Math.cos(a) * wide * k, Math.sin(a) * tall * k]; return `${n1(x + px * c - py * s)} ${n1(y + px * s + py * c)}`; };
    const arc = (from: number, to: number, k: number) => `M${at(from, k)}A${n1(wide * k)} ${n1(tall * k)} ${n1(lean)} 0 1 ${at(to, k)}`;
    marks.body += `M${at(Math.PI, 1)}A${n1(wide)} ${n1(tall)} ${n1(lean)} 1 1 ${at(0, 1)}A${n1(wide)} ${n1(tall)} ${n1(lean)} 1 1 ${at(Math.PI, 1)}Z`;
    marks.rim += arc(3.3, 4.6, 0.7);
    if (r > 2.4) marks.shade += arc(0.15, 1.5, 0.72);
    if (r > 3.4) marks.glint += ellipse(x + wide * 0.36, y - tall * 0.38, r * 0.12, r * 0.12);
  }
  return (
    <g fill="none">
      <path d={marks.body} fill="#F3F9FF" fillOpacity="0.62" stroke={INK} strokeWidth={line} />
      <path d={marks.shade} stroke={WATER.mid} strokeWidth={line * 1.2} />
      <path d={marks.rim} stroke="#fff" strokeWidth={line * 1.5} />
      <path d={marks.glint} fill="#fff" />
    </g>
  );
};
const SHELL = { deep: "#D98A6A", mid: "#F2B592", light: "#FFDCC4", inside: "#FFEDE6" };
/** A scallop on the ground: its upper half swings up round the hinge at the back and shows a pearl. */
const Shell: React.FC<{ open: number; k: number }> = ({ open, k }) => {
  const fan = (tall: number, wave: number) => `M-9 0C-20 ${n1(-tall * 0.1)} -33 ${n1(-tall * 0.4)} -34 ${n1(-tall * 0.68)}${range(6).map((i) => { const [a, b] = [-34 + i * 11.33, -34 + (i + 1) * 11.33]; const high = (x: number) => -tall * (0.68 + 0.32 * Math.sqrt(1 - (x / 40) ** 2) - 0.17); return `Q${n1((a + b) / 2)} ${n1(high((a + b) / 2) - wave)} ${n1(b)} ${n1(i === 5 ? -tall * 0.68 : high(b))}`; }).join("")}C33 ${n1(-tall * 0.4)} 20 ${n1(-tall * 0.1)} 9 0Z`;
  const tall = mix(17, 47, open);
  const ribs = (high: number) => [-23, -12, 0, 12, 23].map((x) => `M${n1(x * 0.28)} ${n1(-high * 0.12)}Q${n1(x * 0.8)} ${n1(-high * 0.45)} ${x} ${n1(-high * 0.84)}`).join("");
  return (
    <g transform={`scale(${k})`} stroke={INK} strokeWidth="2.6">
      <ellipse cy="3" rx="40" ry="6" fill="#B98F4E" stroke="none" opacity="0.5" />
      {/* the lid stands behind; open, it shows its pale inside, shut, its ribbed outside */}
      <path d={fan(tall, 5)} fill={open > 0.3 ? SHELL.inside : SHELL.mid} />
      <path d={ribs(tall)} fill="none" stroke={open > 0.3 ? SHELL.mid : SHELL.deep} strokeWidth="1.8" />
      {open > 0.12 && (
        <g>
          <ellipse cy="-7" rx="28" ry={n1(3 + 5 * open)} fill={SHELL.deep} strokeWidth="1.6" />
          <circle cy="-11" r="7" fill="#FBF7FF" strokeWidth="2" /><path d="M-3.8 -12.6A4.6 4.6 0 0 1 0 -15.4" fill="none" stroke="#fff" strokeWidth="2" /><path d="M4.6 -10A5 5 0 0 1 -1 -6" fill="none" stroke="#C9BEE0" strokeWidth="1.8" />
        </g>
      )}
      <path d="M-34 -9Q-30 6 -9 7H9Q30 6 34 -9Q28 -4 22.6 -8Q17 -2 11.3 -6.4Q6 -1 0 -5.6Q-6 -1 -11.3 -6.4Q-17 -2 -22.6 -8Q-28 -4 -34 -9Z" fill={SHELL.mid} />
      <path d="M-20 -3.4L-9 5M-10 -2L-4 6M0 -1.4V6M10 -2L4 6M20 -3.4L9 5" fill="none" stroke={SHELL.deep} strokeWidth="1.8" />
      <path d="M-30.6 -5Q-26 3 -14 5" fill="none" stroke={SHELL.light} strokeWidth="2" />
    </g>
  );
};
/** Eelgrass that leans with the slow swell: the tip follows later than the foot. */
const Eelgrass: React.FC<{ x: number; y: number; k: number; t: number; seed: number }> = ({ x, y, k, t, seed }) => {
  const blades = range(4).map((i) => {
    const [high, foot] = [mix(42, 78, pick(i + seed * 9, "eel-high")) * k, (i - 1.5) * 6.5 * k];
    const bend = (up: number) => Math.sin(t / 21 - up * 1.5 + seed + i * 0.5) * 11 * up ** 1.5 * k + (i - 1.5) * 5 * up * k;
    const spine = range(6).map((n) => [foot + bend(n / 5), (-high * n) / 5] as const);
    const wide = (n: number) => (3.4 - n * 0.5) * k;
    return `M${lineOf(spine.map(([px, py], n) => [px - wide(n), py] as const))}L${lineOf(spine.map(([px, py], n) => [px + wide(n), py] as const).reverse())}Z`;
  });
  return <g transform={`translate(${n1(x)} ${n1(y)})`} stroke={INK} strokeWidth="2">{blades.map((d, i) => <path key={i} d={d} fill={i % 2 ? "#3FAE7C" : "#2B8E68"} />)}</g>;
};

/** The page fills with water; a shell sends up bubbles, which part before the words, meet round the object and break up. */
export const BubbleColumn: React.FC<ObjectFx> = ({ size, duration, ...fx }) => {
  const id = useId().replace(/:/g, "");
  const { t, W, H, isLite, isOn, seen } = useSlowFx({ ...fx, duration }, 0.94);
  if (!isOn) return null;
  const { isShort, half, foot, wordsEnd } = roomOf(size, W, H, fx.zone);
  const ground = foot - (isShort ? 26 : 12);
  const shells = isShort ? [100] : [100 - half + 62, 100 + half - 62];
  const ways = [-1, 1].map((side, i) => wayOf(shells[i % shells.length], ground - 10, isShort ? half - 14 : half - 34, [208, wordsEnd], SURFACE, side));
  const { rising, popped } = bubblesAt(t, ways, isLite ? 0.5 : 1);
  const big = bigAt(t);
  // it fills fast at first and slower and slower, and sloshes until the water is quiet
  const level = SURFACE + (foot + 20 - SURFACE) * (1 - soft(t, 0, 62)) ** 1.6;
  const slosh = 1 + 4 * Math.exp(-t / 30);
  const waterAt = (x: number) => level + slosh * (1.1 * Math.sin(x / 31 - t / 14) + 0.8 * Math.sin(x / 17 + t / 17) + (Math.exp(-t / 30) * 2 * (x - 100)) / half * Math.cos(t / 15));
  const [left, right] = [94 - half, 106 + half];
  const surface = `M${range(61).map((i) => { const x = mix(left, right, i / 60); return `${n1(x)} ${n1(waterAt(x))}`; }).join("L")}`;
  const sand = ramp(t, 4, 26);
  const sandAt = (x: number) => ground + 3 * Math.sin(x / 38 + 1) + 2 * Math.sin(x / 15) + (1 - EASE.out(sand)) * 60;
  const [front, back] = [rising.filter((b) => b.isFront && b.y < 192), rising.filter((b) => !b.isFront || b.y >= 192)];
  const swarm = (big?.swarm ?? []).filter(({ y, r }) => y > SURFACE + r);
  const isWhole = big !== null && big.isWhole && big.r > 4;
  const bigLine = isWhole ? `M${lineOf(big.outline)}Z` : "";
  const film = (from: number, to: number, k: number) => (isWhole ? `M${lineOf(big.outline.slice(from, to).map(([x, y]) => [100 + (x - 100) * k, big.y + (y - big.y) * k] as const))}` : "");
  return (
    <>
      <OnObject size={size} opacity={seen} isBehind>
        <defs>
          <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" y1={SURFACE} x2="0" y2={n1(foot)}><stop offset="0" stopColor="#8FC1F8" /><stop offset="0.14" stopColor={SEA.top} /><stop offset="0.42" stopColor={SEA.mid} /><stop offset="0.64" stopColor={SEA.mid} /><stop offset="1" stopColor={SEA.low} /></linearGradient>
          <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1="0" y1={SURFACE} x2="0" y2="190"><stop offset="0" stopColor="#fff" stopOpacity="0.75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        <path d={`${surface}V${n1(foot + 30)}H${n1(left)}Z`} fill={`url(#${id}s)`} opacity="0.93" />
        {/* light falls in through the waves, in slowly wandering beams */}
        {!isLite && <path d={range(6).map((i) => { const x = left + ((i + 0.5) / 6) * (right - left) + 13 * Math.sin(t / 47 + i * 2.1); const w = half * (0.05 + 0.03 * Math.sin(t / 31 + i)); return `M${n1(x)} ${n1(level + 5)}h${n1(w)}L${n1(x + w * 2.1 - 42)} 190H${n1(x - 42)}Z`; }).join("")} fill={`url(#${id}r)`} opacity={ramp(t, 40, 60).toFixed(2)} />}
        <path d={surface} transform="translate(0 4.6)" fill="none" stroke="#fff" strokeWidth="3.4" />
        <path d={surface} fill="none" stroke={INK} strokeWidth="3.2" />
        {/* the ground: sand, stones, eelgrass and the shell */}
        {(isShort ? [[-0.82, 1.1], [-0.6, 0.72], [0.66, 0.8], [0.86, 1.15]] : [[-0.66, 0.62], [-0.3, 0.5], [0.34, 0.55], [0.68, 0.66]]).map(([k, tall], i) => <Eelgrass key={k} x={100 + k * half} y={sandAt(100 + k * half) + 6} k={tall * grow(t, 14 + i * 6, 40)} t={t} seed={i + 1} />)}
        <path d={`M${range(41).map((i) => { const x = mix(left, right, i / 40); return `${n1(x)} ${n1(sandAt(x))}`; }).join("L")}V${n1(foot + 40)}H${n1(left)}Z`} fill="#F0D7A0" stroke={INK} strokeWidth="3" />
        <path d={range(26).map((i) => { const x = mix(left, right, pick(i, "sand-x")); return `M${n1(x)} ${n1(sandAt(x) + mix(6, 20, pick(i, "sand-y")))}h${n1(mix(0.1, 7, pick(i, "sand-long") ** 2))}`; }).join("")} stroke="#C99F55" strokeWidth="2" />
        {[[-0.4, 0.42], [0.36, 0.5], [0.5, 0.3]].map(([k, large]) => <g key={k} opacity={soft(t, 4, 14)}><Boulder x={100 + k * half} y={sandAt(100 + k * half) + 1} k={large} /></g>)}
        {shells.map((x) => <g key={x} transform={`translate(${n1(x)} ${n1(sandAt(x) + 1)})`}><Shell open={openAt(t)} k={isShort ? 1.12 : 0.72} /></g>)}
        <Bubbles bubbles={back.filter(({ r }) => r <= 3)} line={0.9} />
        <Bubbles bubbles={back.filter(({ r }) => r > 3)} line={1.6} />
        <Bubbles bubbles={swarm.filter(({ isFront }) => !isFront)} line={1.8} />
        {isWhole && <path d={bigLine} fill="#fff" opacity={(0.5 * big.film).toFixed(3)} />}
        {/* at the surface they float a moment as small domes, then burst */}
        <path d={popped.map(({ age, id: n, x, r }) => ({ x, r: r > 1.6 ? r * soft(age, 0, 5) * (1 - soft(age, 8 + 30 * pick(n, "dome"), 8)) : 0 })).filter(({ r }) => r > 0.4).map(({ x, r }) => `M${n1(x - r)} ${n1(waterAt(x) + 0.5)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(x + r)} ${n1(waterAt(x) + 0.5)}Z`).join("")} fill="#F7FBFF" stroke={INK} strokeWidth="1.5" />
      </OnObject>
      <OnObject size={size} opacity={seen}>
        <Bubbles bubbles={front.filter(({ r }) => r <= 3)} line={0.9} />
        <Bubbles bubbles={front.filter(({ r }) => r > 3)} line={1.6} />
        <Bubbles bubbles={swarm.filter(({ isFront }) => isFront)} line={1.8} />
        {isWhole && (
          <g fill="none" opacity={big.film}>
            <path d={bigLine} fill={WATER.light} fillOpacity="0.16" stroke={INK} strokeWidth="3.4" />
            <path d={film(0, 60, 0.965)} stroke="#fff" strokeWidth="2.4" opacity="0.8" />
            <path d={film(32, 42, 0.86)} stroke="#fff" strokeWidth="7" /><path d={film(43, 45, 0.86)} stroke="#fff" strokeWidth="7" />
            <path d={film(3, 13, 0.9)} stroke={WATER.mid} strokeWidth="4" opacity="0.75" />
            {/* the thin film shows colours, as oil on water does */}
            <path d={film(46, 56, 0.91)} stroke="#F2A8D8" strokeWidth="3" opacity="0.7" /><path d={film(47, 55, 0.87)} stroke="#8FE0C4" strokeWidth="3" opacity="0.75" />
          </g>
        )}
      </OnObject>
    </>
  );
};

/** Effects of pack 01: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack01 = { scene: {}, object: { splashCrown: [SplashCrown, 6], meltingIce: [MeltingIce, 8], rainWindow: [RainWindow, 6], waterfall: [Waterfall, 6], bubbleColumn: [BubbleColumn, 6] } } satisfies Pack;
