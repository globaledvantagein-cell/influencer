import React, { useId } from "react";
import { EASE } from "../motion";
import { INK, mix, type ObjectFx, OnObject, ramp, useFx } from "../vfxTools";
import type { Pack } from "./pack";
import { type Drop, dropsOf, FLAT, fallTime, type Finger, fingersOf, flightOf, GRAVITY, jetAt, type Point, RING_SPEED, ringsAt, tipAt, wallAt } from "./pack01Crown";

/**
 * Rain and water. The laws and numbers are in the motion file of each effect; here they are only drawn.
 */
const WATER = { deep: "#1C56C4", dark: "#2F72DE", mid: "#5B9DF3", light: "#A6CCFB", pale: "#E3EFFF" };
const n1 = (v: number) => v.toFixed(1);
const ellipse = (x: number, y: number, rx: number, ry: number) => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`;

/** Where the page ends, in units of the object's board: a scene centres object and text in a box of the page. */
const roomOf = (size: number, W: number, H: number) => {
  const isShort = H > W;
  const unit = (size * (isShort ? 1 : 1.48)) / 200;
  const top = isShort ? 812 - (size * 1.04 + mix(400, 250, ramp(size, 360, 600))) / 2 : 195;
  return { isShort, unit, half: W / 2 / unit, foot: (H - top) / unit };
};

/* ------------------------------------------------------------------ SplashCrown */
const FLOOR = 184; // where most objects stand on their board
type Mark = { body: string; shade: string; shine: string };
/** Drops as three shared paths: body, shaded side below right, glint above left. They swing between long and flat. */
const dropMarks = (drops: { x: number; y: number; r: number; age: number; speed: number }[]): Mark => {
  const marks = { body: "", shade: "", shine: "" };
  for (const { x, y, r, age, speed } of drops) {
    const swing = 0.17 * Math.sin(age * 0.95) * Math.exp(-age / 26) + Math.min(0.3, Math.abs(speed) * 0.02);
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
    const columns = 16 + group.length * 14;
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
  const now = blobs.filter(({ born }) => t > born).map((b) => { const grown = 1 - Math.exp(-(t - b.born) / 9); return { ...b, wide: b.wide * grown, deep: b.deep * grown }; });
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
  const { t, W, H, isLite, isOn, seen } = useFx({ ...fx, duration });
  if (!isOn) return null;
  const room = roomOf(size, W, H);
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
        <path d={[[62, 7.4], [48, 11], [30, 14.6], [14, 17.6]].map(([half, y], i) => `M${n1(100 - half * (near / 108) + Math.sin(t / 9 + i * 1.9) * 4)} ${FLOOR + y}h${n1(half * 2 * (near / 108))}`).join("")} stroke={WATER.dark} strokeWidth="2.2" opacity="0.5" />
        <path d={`M${n1(100 - near)} ${FLOOR + 3}Q100 ${FLOOR + 5.5} ${n1(100 + near)} ${FLOOR + 3}`} fill="none" stroke="#fff" strokeWidth="2" />
        <g transform={`translate(100 ${FLOOR})`}><CrownHalf {...crownMain} isFront /></g>
        <Drops marks={dropMarks(inAir(true))} />
      </OnObject>
    </>
  );
};

/** Effects of pack 01: `scene` = behind a whole scene, `object` = round the hero object [effect, frames after it appears]. */
export const pack01 = { scene: {}, object: { splashCrown: [SplashCrown, 6] } } satisfies Pack;
