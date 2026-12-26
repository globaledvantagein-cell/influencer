import React, { useId, useMemo } from "react";
import { RIVERS } from "../germanyMap";
import { FONT } from "../theme";
import { Full, INK, mix, type ObjectFx, OnObject, range, type SceneFx, useFx } from "../vfxTools";
import { BuildingView } from "./pack32Building";
import { BUILDINGS } from "./pack32Landmarks";
import { type Spot, STATES, type StateKey } from "./pack32Map";
import { BUILT, EVERY, FIRS, flashOf, growthOf, isFlying, type Mark, MARKS, NAMES, type Piece, type PieceShape, PIECES, type Route, poseAt, shapeOf, showAt, THICK } from "./pack32Puzzle";
import { box, type Camera, fitCamera, hump, lookOf, n1, n2, oval, type Page, pageOf, type Seen, soft, TAU } from "./pack32Tools";

const LETTERS = { fontFamily: FONT.display, fontWeight: 700, stroke: "none" } as const;
const PIECE = Object.fromEntries(PIECES.map((p) => [p.key, p])) as Record<StateKey, Piece>;
const heightOf = (mark: Mark) => -Math.min(...BUILDINGS[mark.name].outline.map(([, y]) => y));

/* ------------------------------------------------------------------ where the map lies */
type Plan = { camera: Camera; inset: { x: number; y: number; wide: number; high: number } | null; route?: Route };
const planOf = ({ W, H, isShort, near, sides, object }: Page): Plan => {
  if (isShort) return { camera: fitCamera({ x: W / 2, y: near + 300, s: 9, turn: 0, tilt: 1, far: 330 }, near + 82, H - 44, W - 190, { thick: 8, high: THICK }), inset: null };
  const [left, right] = sides;
  const wide = left.right - left.left - 24;
  const middle = left.left + 16 + wide / 2;
  const camera = fitCamera({ x: middle, y: 560, s: 6, turn: 0, tilt: 0.62, far: 420 }, 150, Math.min(left.bottom - 20, 980), wide, { thick: 6, high: THICK });
  const { x, y, s } = camera;
  const route = { dx: ((right.left + right.right) / 2 - x) / s, wide: wide / s, high: Math.min(right.bottom - right.top, 900) / s, lane: (object.y + object.size * 0.42 - y) / s };
  return { route, camera, inset: { x: (right.left + right.right) / 2, y: Math.min((right.top + right.bottom) / 2 + 60, 600), wide: right.right - right.left - 30, high: right.bottom - right.top } };
};

/* ------------------------------------------------------------------ one piece */
const PieceView: React.FC<{ shape: PieceShape; piece: Piece; line: number; flash?: number; lift?: number }> = ({ shape: { top, walls, rim }, piece: { tone }, line, flash = 0, lift = 0 }) => (
  <g>
    <path d={walls.join("")} fill={INK} stroke={INK} strokeWidth={line * 1.7} />
    {walls.map((d, i) => d && <path key={i} d={d} fill={tone[2]} stroke={tone[2]} strokeWidth="0.8" />)}
    {walls[0] && <path d={walls[0]} fill="#FFFFFF" opacity="0.26" />}{walls[2] && <path d={walls[2]} fill={INK} opacity="0.24" />}
    <path d={top} fill={tone[0]} stroke={INK} strokeWidth={line} fillRule="evenodd" />
    {lift > 0.01 && <path d={top} fill={tone[1]} opacity={n2(lift * 0.8)} fillRule="evenodd" />}
    <path d={rim} fill="none" stroke="#FFFFFF" strokeWidth={n1(line * 0.8)} opacity="0.75" />
    {flash > 0.01 && <path d={top} fill="#FFFFFF" stroke="#FFF3C4" strokeWidth={n1(line + 7 * flash)} opacity={n2(flash * 0.34)} fillRule="evenodd" />}
  </g>
);

/* ------------------------------------------------------------------ what stands on the map */
const treePath = (x: number, y: number, h: number) => `M${n1(x)} ${n1(y - h)}L${n1(x + h * 0.36)} ${n1(y - h * 0.42)}H${n1(x + h * 0.2)}L${n1(x + h * 0.44)} ${n1(y)}H${n1(x - h * 0.44)}L${n1(x - h * 0.2)} ${n1(y - h * 0.42)}H${n1(x - h * 0.36)}Z`;
const Sails: React.FC<{ x: number; y: number; r: number; t: number; line: number }> = ({ x, y, r, t, line }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n2(t * 1.5)}) scale(${n2(r / 20)})`} stroke={INK} strokeWidth={n2((line * 20) / r * 0.7)}>
    {[0, 90, 180, 270].map((a) => <path key={a} d="M0 0V-20M0 -19H5V-5H0" transform={`rotate(${a})`} fill="#FFFFFF" />)}<circle r="2" fill={INK} />
  </g>
);
const Landmark: React.FC<{ mark: Mark; look: Seen; s: number; t: number; lift: number; line: number; up: number }> = ({ mark, look, s, t, lift, line, up }) => {
  const [x, y, k] = look(mark.at[0], mark.at[1], THICK + lift * 3.4);
  const tall = heightOf(mark);
  const scale = (mark.high / tall) * s * k;
  if (up <= 0.004) return null;
  const xs = BUILDINGS[mark.name].outline.map((p) => p[0]);
  const wide = Math.max(...xs) * scale;
  return (
    <g>
      <path d={`M${n1(x - wide * 0.8)} ${n1(y)}L${n1(x + wide * 0.9)} ${n1(y)}l${n1(tall * scale * 0.34 * up)} ${n1(tall * scale * 0.2 * up)}h${n1(-wide * 1.2)}Z`} fill={INK} opacity="0.18" />
      <BuildingView name={mark.name} s={scale} x={x} y={y} line={line} up={up} />
      {mark.name === "windmill" && up > 0.7 && <Sails x={x} y={y - 36 * scale * up} r={24 * scale * soft(up, 0.7, 1)} t={t} line={line} />}
      {mark.name === "lighthouse" && up > 0.9 && <circle cx={n1(x)} cy={n1(y - 61 * scale)} r={n1(13 * scale)} fill="#FFE9A0" opacity={n2(0.25 + 0.5 * hump((t % 110) - 10, 90))} />}
      {mark.name === "tvTower" && up > 0.9 && <circle cx={n1(x)} cy={n1(y - tall * scale)} r={n1(3.2 + 2 * hump(t % 80, 80))} fill="#FF5A4D" opacity={n2(0.35 + 0.65 * hump(t % 80, 80))} />}
    </g>
  );
};
/** A small sailing boat on the sea. */
const Boat: React.FC<{ x: number; y: number; k: number; t: number }> = ({ x, y, k, t }) => (
  <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${n2(3 * Math.sin(t * 0.045))}) scale(${n2(k)})`} stroke={INK} strokeWidth="2.6"><path d="M2 -7V-36L20 -9Z" fill="#FFFFFF" /><path d="M-1 -7V-30L-13 -9Z" fill="#F2614F" /><path d="M-18 -6H20L13 4H-12Z" fill="#1F6FEB" /></g>
);
/** A cloud over the Alps. */
const Cloud: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (
  <path transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(k)})`} d="M-34 10C-46 10 -46 -5 -33 -6C-31 -20 -12 -23 -6 -13C2 -26 25 -20 24 -5C38 -6 40 10 28 10Z" fill="#FFFFFF" stroke="#9FB2D0" strokeWidth="2.6" />
);
const NamePill: React.FC<{ x: number; y: number; name: string; size: number; on: number }> = ({ x, y, name, size, on }) => {
  const wide = name.length * size * 0.475 + size * 1.1;
  return (
    <g transform={`translate(${n1(x)} ${n1(y)}) scale(${n2(0.6 + 0.4 * on)})`} opacity={n2(on)}>
      <rect x={n1(-wide / 2)} y={n1(-size * 0.72)} width={n1(wide)} height={n1(size * 1.44)} rx={n1(size * 0.72)} fill="#FFFFFF" stroke={INK} strokeWidth="4" />
      <text y={n1(size * 0.35)} fontSize={size} textAnchor="middle" fill={INK} letterSpacing="0.6" {...LETTERS}>{name}</text>
    </g>
  );
};

/* ------------------------------------------------------------------ the still table: seas, neighbours, lines */
const COAST = PIECES.map((p) => p.rings[0].points);
const table = (look: Seen) => {
  const line = (points: readonly Spot[]) => points.map(([x, y]) => look(x, y, 0)).map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L");
  return {
    net: [...range(9).map((i) => -80 + i * 20).map((x) => range(8).map((j): Spot => [x, -48 + j * 16])), ...range(8).map((i) => -48 + i * 16).map((y) => range(9).map((j): Spot => [-80 + j * 20, y]))].map((q) => `M${line(q)}`).join(""),
    sea: COAST.map((ring) => `M${line(ring)}Z`).join(""),
  };
};
/** The rivers, cut where they pass from one state into the next, so that each piece keeps its own part. */
const isIn = ([x, y]: Spot, ring: readonly Spot[]) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [[a, b], [c, d]] = [ring[i], ring[j]]; if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; } return on; };
const STREAMS: { state: StateKey; points: Spot[] }[] = RIVERS.flatMap((river) => {
  const fine = river.slice(1).flatMap(([x, y], i) => { const [a, b] = river[i]; const n = Math.ceil(Math.hypot(x - a, y - b)); return range(n).map((j): Spot => [mix(a, x, j / n), mix(b, y, j / n)]); });
  const parts: { state: StateKey; points: Spot[] }[] = [];
  let last: StateKey | null = null;
  for (const p of fine) {
    const state = STATES.find((s) => isIn(p, s.rings[0].points) && !s.rings.some((r) => r.isHole && isIn(p, r.points)))?.key ?? null;
    if (state && state === last) parts[parts.length - 1].points.push(p); else if (state) parts.push({ state, points: [p] });
    last = state;
  }
  return parts.filter((q) => q.points.length > 2);
});

const centreOf = ({ middle }: Piece, look: Seen): Spot => { const [x, y] = look(middle[0], middle[1], THICK * 2); return [x, y]; };

export const StatesPuzzle: React.FC<SceneFx> = (props) => {
  const { t, W, H, isOn, seen } = useFx(props, 24);
  const id = `p${useId().replace(/\W/g, "")}`;
  const { zone } = props;
  const page = useMemo(() => pageOf(zone, W, H), [zone, W, H]);
  const plan = useMemo(() => planOf(page), [page]);
  const isShort = page.isShort;
  const base = plan.camera;
  // the camera starts low and close and goes up while the country comes together, then it only breathes
  const rise = soft(t, 0, BUILT + 6);
  const camera: Camera = { ...base, turn: (isShort ? 0.2 : 0) * (1 - rise) + 0.045 * Math.sin(Math.max(0, t - BUILT) * 0.016), tilt: base.tilt + (isShort ? 0.1 : 0) * (1 - rise), s: base.s * mix(isShort ? 1.1 : 1, 1, rise) };
  const look = lookOf(camera);
  const still = useMemo(() => table(lookOf(base)), [base]);
  const show = showAt(t);
  if (!isOn) return null;
  const come = soft(t, 2, 30);
  const line = isShort ? 3.6 : 3;
  const s = camera.s;
  const liftOf = (key: StateKey) => (show.key === key ? show.lift : 0);
  const states = PIECES.flatMap((piece) => { const pose = poseAt(piece, t, liftOf(piece.key), plan.route); return pose ? [{ piece, pose, shape: shapeOf(piece, pose, look, { hasShadow: isShort || pose.z < 5 }) }] : []; });
  // on the table from the back to the front; what flies or is lifted lies over all the others
  const rank = ({ piece, pose }: (typeof states)[number]) => (pose.z > 0.01 ? 100 + pose.z : 0) + piece.order;
  states.sort((a, b) => rank(a) - rank(b));
  const water = soft(t, 88, 130);
  const stream = (state: StateKey) => STREAMS.filter((q) => q.state === state).map((q) => `M${q.points.map(([x, y]) => { const [a, b] = look(x, y, THICK + liftOf(state) * 3.4); return `${n1(a)} ${n1(b)}`; }).join("L")}`).join("");
  const things = [
    ...MARKS.map((mark) => ({ y: mark.at[1], view: <Landmark key={mark.name} mark={mark} look={look} s={s} t={t} lift={liftOf(mark.state)} line={isShort ? 2.5 : 2} up={growthOf(PIECE[mark.state], t, mark.late)} /> })),
    ...FIRS.map(({ state, at }, i) => {
      const [x, y] = look(at[0], at[1], THICK + liftOf(state) * 3.4);
      const h = s * 2.7 * growthOf(PIECE[state], t, (i % 6) * 3) * (1 + 0.02 * Math.sin(t * 0.05 + i));
      return { y: at[1], view: h > 0.4 ? <path key={`f${i}`} d={treePath(x, y, h)} fill={i % 3 ? "#3F9466" : "#57AC7C"} stroke={INK} strokeWidth={isShort ? 1.8 : 1.5} /> : null };
    }),
  ].sort((a, b) => a.y - b.y);
  const name = show.key ? NAMES[show.key] : undefined;
  const shown = show.key ? PIECE[show.key] : null;
  const boats = [[-24, -39, 0.8], [10, -41, 0.62], [21, -39.5, 0.5]] as const;
  // the name stands beside the map, a thin line leads to its state
  const side = shown && shown.middle[0] < 0 ? -1 : 1;
  const [, py] = shown ? centreOf(shown, look) : [0, 0];
  const size = isShort ? 30 : 24;
  const half = name ? (name.length * size * 0.475 + size * 1.1) / 2 : 0;
  const label: Spot = shown ? [side < 0 ? 34 + half : W - 34 - half, Math.min(H - 60, Math.max(page.near + 90, py + (Math.abs(shown.middle[0]) < 14 && shown.middle[1] > 20 ? 60 : -4)))] : [0, 0];
  const edge = shown ? look(side < 0 ? shown.middle[0] - shown.wide * 0.38 : shown.middle[0] + shown.wide * 0.38, shown.middle[1], THICK) : [0, 0];
  return (
    <Full opacity={seen}>
      <defs>
        <radialGradient id={`${id}sea`}><stop offset="0" stopColor="#9CC4FA" stopOpacity="0.75" /><stop offset="0.62" stopColor="#B9D5FB" stopOpacity="0.42" /><stop offset="1" stopColor="#CFE0FB" stopOpacity="0" /></radialGradient>
      </defs>
      <g opacity={n2(come)}>
        <ellipse cx={n1(base.x)} cy={n1(base.y + s * 4)} rx={n1(isShort ? W * 0.66 : s * 50)} ry={n1(s * 62 * Math.cos(base.tilt))} fill={`url(#${id}sea)`} />
        <g transform={`translate(0 ${n1(20 * (1 - come))})`}>
          {isShort && <path d={still.net} fill="none" stroke="#7FA6DB" strokeWidth="1.6" opacity="0.2" />}
          <path d={still.sea} fill="none" stroke="#FFFFFF" strokeWidth={n1(s * 3.4)} opacity="0.24" /><path d={still.sea} fill="#7FB0EE" stroke="#FFFFFF" strokeWidth={n1(s * 1.4)} opacity="0.34" />
          <path d={still.sea} fill="none" stroke={INK} strokeWidth="2.4" strokeDasharray="7 8" opacity={n2(0.4 * (1 - soft(t, BUILT - 20, BUILT)))} />
        </g>
      </g>
      {boats.map(([x, y, k], i) => { const [a, b] = look(x + 1.6 * Math.sin(t * 0.008 + i * 2), y, 0); return <g key={i} opacity={n2(soft(t, 30 + i * 12, 60 + i * 12))}><path d={`M${n1(a - 30 * k)} ${n1(b + 7)}q8 -4 16 0t16 0t16 0`} fill="none" stroke="#FFFFFF" strokeWidth="2.6" /><Boat x={a} y={b} k={k * (s / 10)} t={t + i * 30} /></g>; })}
      <path d={states.map((q) => q.shape.shadow).join("")} fill={INK} opacity="0.17" />
      {states.map(({ piece, shape }) => (
        <g key={piece.key}>
          <PieceView shape={shape} piece={piece} line={line} flash={flashOf(piece, t)} lift={liftOf(piece.key)} />
          {water > 0 && !isFlying(piece, t) && <path d={stream(piece.key)} fill="none" stroke="#3E86F0" strokeWidth={n1(s * 0.34)} opacity={n2(water)} />}
        </g>
      ))}
      {things.map((q) => q.view)}
      {[[-47, 10, 1.05], [47, -24, 0.85], [44, 30, 1.15]].map(([x, y, k], i) => { const [a, b] = look(x + 5 * Math.sin(t * 0.011 + i * 2.1), y, 9); return <g key={i} opacity={n2(soft(t, 96 + i * 8, 136 + i * 8))}><path d={oval(a, b + 11 * s, 34 * k * (s / 11), 6 * k)} fill={INK} opacity="0.07" /><Cloud x={a} y={b} k={k * (s / 11)} /></g>; })}
      {name && shown && isShort && show.lift > 0.02 && (
        <g>
          <path d={`M${n1(edge[0])} ${n1(edge[1] - 4)}Q${n1(mix(edge[0], label[0], 0.5))} ${n1(label[1])} ${n1(label[0] - side * half * 0.9)} ${n1(label[1])}`} fill="none" stroke={INK} strokeWidth="3.4" strokeDasharray="0.1 8" opacity={n2(show.lift)} />
          <NamePill x={label[0]} y={label[1]} name={name} size={size} on={show.lift} />
        </g>
      )}
      {plan.inset && [show.before, show.key].map((key, i) => key && <Inset key={key} piece={PIECE[key]} age={show.age + (i ? 0 : EVERY)} from={centreOf(PIECE[key], look)} spot={plan.inset!} t={t} s={s} line={line + 1} name={NAMES[key] ?? ""} object={page.object} />)}
    </Full>
  );
};

/** On 16:9: the state that is lifted flies over to the other side, large, with its landmark. */
const Inset: React.FC<{ piece: Piece; age: number; from: Spot; spot: { x: number; y: number; wide: number; high: number }; t: number; s: number; line: number; name: string; object: { x: number; y: number; size: number } }> = ({ piece, age, from, spot, t, s, line, name, object }) => {
  const go = soft(age, 0, 42);
  const leave = soft(age, EVERY + 2, EVERY + 28);
  const tilt = 0.86;
  const full = Math.min((spot.wide * 0.86) / piece.wide, (spot.high * 0.34) / (piece.high * Math.cos(tilt)), 26);
  const size = mix(s, full, go) * (1 - leave);
  if (age < 0.5 || size < 0.4) return null;
  const top = object.y + object.size * 0.3;
  const v = 1 - go;
  const [x, y] = [v * v * from[0] + 2 * v * go * mix(from[0], spot.x, 0.5) + go * go * spot.x, v * v * from[1] + 2 * v * go * Math.min(top, from[1]) + go * go * spot.y + 6 * Math.sin(t * 0.04) * go];
  const camera: Camera = { x, y: y + 60 * leave, s: size, turn: 0, tilt, far: 400 };
  const look = lookOf(camera);
  const pose = { x: 0, y: 0, z: 0, rx: 0.5 * go * v * 4 + 0.05 * Math.sin(t * 0.03), ry: -0.7 * go * v * 4 + 0.05 * Math.sin(t * 0.023), rz: 0.1 * Math.sin(t * 0.017) + 0.6 * leave };
  const shape = shapeOf(piece, pose, look, { hasShadow: false, thick: THICK * mix(1, 0.62, go) });
  const marks = MARKS.filter((m) => m.state === piece.key && m.name !== "alps");
  const up = soft(age, 32, 60);
  return (
    <g>
      <path d={oval(x, y + piece.high * size * 0.36 + 46, piece.wide * size * 0.44, 16)} fill={INK} opacity={n2(0.14 * go ** 8 * (1 - leave))} />
      <PieceView shape={shape} piece={piece} line={line} />
      {marks.map((mark, i) => {
        const scale = Math.min((spot.high * 0.34) / heightOf(mark), (spot.wide * (marks.length > 1 ? 0.42 : 0.6)) / (2 * Math.max(...BUILDINGS[mark.name].outline.map((q) => q[0])))) * (1 - leave);
        const [a, b] = look((marks.length > 1 ? (i ? 0.24 : -0.2) * piece.wide : 0), piece.high * 0.12, THICK * 0.62);
        return <BuildingView key={mark.name} name={mark.name} s={Math.max(0.01, scale)} x={a} y={b} up={Math.max(0.001, up)} line={3.6} />;
      })}
      <NamePill x={spot.x} y={Math.min(spot.y + piece.high * full * 0.4 + 96, spot.y + spot.high * 0.5 - 20)} name={name} size={name.length > 16 ? 25 : 32} on={soft(age, 38, 58) * (1 - soft(age, EVERY - 16, EVERY + 4))} />
    </g>
  );
};

/** Round the object: states that float by themselves, like pieces in the hand before they are laid down. */
const ROUND: { key: StateKey; x: number; y: number; big: number }[] = [{ key: "by", x: 196, y: 128, big: 1.02 }, { key: "nw", x: 0, y: 116, big: 1.2 }, { key: "sh", x: 12, y: 44, big: 1.4 }, { key: "sn", x: 190, y: 52, big: 1.2 }, { key: "sl", x: 30, y: 172, big: 2.1 }, { key: "he", x: 172, y: 178, big: 1 }];
export const StatesFloat: React.FC<ObjectFx> = (props) => {
  const { t, isOn, seen } = useFx(props, 24);
  const { size, room = 40 } = props;
  if (!isOn) return null;
  return (
    <OnObject size={size} opacity={seen} isBehind>
      {ROUND.map(({ key, x, y, big }, i) => {
        const piece = PIECE[key];
        const p = soft(t, i * 5, 40 + i * 5);
        if (p <= 0) return null;
        const side = x > 100 ? 1 : -1;
        const swing = (speed: number, n: number) => Math.sin(t * speed + i * 1.9 + n);
        const look = lookOf({ x: x + side * 190 * (1 - p) + 2 * swing(0.021, 0), y: Math.max(26 - room, y) + 30 * (1 - p) + 3.4 * swing(0.034, 1), s: big, turn: 0, tilt: 0.7, far: 300 });
        const shape = shapeOf(piece, { x: 0, y: 0, z: 0, rx: 0.16 * swing(0.026, 2) + 0.7 * (1 - p), ry: 0.22 * swing(0.019, 3) + side * 0.8 * (1 - p), rz: 0.14 * swing(0.015, 4) + side * 1.4 * (1 - p) }, look, { hasShadow: false });
        return <PieceView key={key} shape={shape} piece={piece} line={1.15} />;
      })}
      {range(5).map((i) => { const a = (i / 5) * TAU + t * 0.008; return <path key={i} d={box(-1.6, -1.6, 3.2, 3.2)} transform={`translate(${n1(100 + 98 * Math.cos(a))} ${n1(104 + 62 * Math.sin(a))}) rotate(${n1(t * 0.9 + i * 40)})`} fill={["#FFC53D", "#1F6FEB", "#F3907F", "#22A05A", "#FFC53D"][i]} opacity={n2(0.8 * soft(t, 30 + i * 5, 56 + i * 5))} />; })}
    </OnObject>
  );
};
