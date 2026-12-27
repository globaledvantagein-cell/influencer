import { BEGIN, FLOOR, HIT, LOOP, PANE, type Pose, RELEASE, T_HIT, ballAt, debris, poseAt, rayLines, shards, stayInside, story } from "./glassMotion";
import React from "react";
import { soft } from "./calm";
import { PlateBase, frontWall, rect, tonesOf } from "./cityParts";
import { type Draw, INK, PAPER, RED, RED_D } from "./objectStyle";
import { type Dot, createView, linePath, ring } from "./paperShapes";
import { Block, Line, Tube } from "./SolidParts";
import { growFrom, growUp } from "./solidShapes";
import { soften, tint } from "./softSteps";
import { swell } from "./motion";
import { Own } from "./ownIds";

/**
 * A steel ball goes through a window: the pane stands still, cracks, hangs in pieces, falls, and then the film runs
 * backwards and it is whole again. Whole glass is hardly seen, only its tint and a slanting reflection; broken glass is
 * seen by its dark green edges, and by the reflection that falls apart into facets before anything drops. Teeth stay in
 * the putty. Which piece moves when and how comes from glassMotion.ts.
 * The window is a German casement in the wall of a room: outer frame, sash with its handle and hinges, sill with a plant,
 * the radiator below it on its two pipes, skirting board and floor boards. All of it is seen a little from the right and
 * from above without perspective, so the flat pane of the simulation is laid into it with one matrix.
 */
const WHITE = tonesOf("#F4F6FA", "#C5CEDF", "#FFFFFF");
const EDGE = "#2F7A63";
const GLASS = "#BFE0D4";
type P2 = [number, number];
const poly = (p: P2[], isOpen = false) => `M${p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L")}${isOpen ? "" : "Z"}`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 23421.631; return v - Math.floor(v); };
const { x: X, y: Y, w: PW, h: PH } = PANE;

const [TILT, TURN, ZOOM, CX, CY] = [13, 23, 0.9, 98, 171];
const at = createView({ tilt: TILT, turn: TURN, far: 1e8, zoom: ZOOM, at: [CX, CY] });
/** From the pane of the simulation (100 = middle, FLOOR = floor) into the picture. */
const LAID = (() => {
  const [st, ct, sr, cr] = [TILT, TILT, TURN, TURN].map((v, i) => (i % 2 ? Math.cos : Math.sin)((v * Math.PI) / 180));
  const [a, b, e] = [cr * ZOOM, sr * st * ZOOM, ct * ZOOM];
  return `matrix(${[a, b, 0, e, CX - 100 * a, CY - 100 * b - FLOOR * e].map((v) => v.toFixed(5)).join(" ")})`;
})();
const [LEFT, RIGHT, LOW, HIGH] = [X - 100, X + PW - 100, FLOOR - Y - PH, FLOOR - Y]; // the pane in the room: x to the right, height above the floor
const IN = 6; // the sash stands this far in front of the glass
const [WALL, WALL_D, WALL_L] = ["#F3D9B4", "#D3AE7C", "#FBEBD0"];
const BOARDS = ["#C98B52", "#BE7F47", "#D29860"];

/** The wall with its paper, skirting, the outside behind the opening. */
const Room = () => {
  const front = frontWall(at, -1);
  const [x0, x1, top] = [LEFT - 21, RIGHT + 21, HIGH + 19];
  return (
    <>
      <Block on={at} at={[x0, -1, 0]} size={[x1 - x0, 13, top]} tones={tonesOf(WALL, WALL_D, WALL_L)} line={4.8} inner={1.6} />
      {Array.from({ length: 12 }, (_, i) => x0 + 8 + i * 16.2).map((x) => <Line key={x} dots={[front(x, 1), front(x, 40)]} isOpen stroke="#E8C799" width={2.2} />)}
      {Array.from({ length: 11 }, (_, i) => x0 + 16.1 + i * 16.2).flatMap((x, i) => [14, 34, 54].map((z) => <Line key={`${x}${z}`} dots={[[0, 3], [2, 0], [0, -3], [-2, 0]].map(([u, v]) => front(x + u, z + v + (i % 2) * 10))} fill="#E8C799" />))}
      <Block on={at} at={[x0, -3, 0]} size={[x1 - x0, 2, 7]} tones={WHITE} line={2} inner={0.8} />
    </>
  );
};
/** Ribbed radiator on two pipes with its valve. */
const Radiator = () => {
  const [x0, wide, z0, z1] = [-46, 8.4, 9, 37];
  const ribs = Array.from({ length: 11 }, (_, i) => x0 + i * wide);
  return (
    <>
      {[-41, 41].map((x) => <Tube key={x} dots={[at(x, -5, 0), at(x, -5, 13)]} fill="#C98B52" light="#F0C48E" width={2.4} line={1.4} />)}
      {ribs.map((x) => <Block key={x} on={at} at={[x, -9, z0]} size={[wide - 1.2, 7, z1 - z0]} tones={WHITE} line={2.4} inner={0.8} />)}
      {ribs.map((x) => <Line key={x} dots={[at(x + 2.4, -9, z0 + 4), at(x + 2.4, -9, z1 - 4)]} isOpen stroke="#C5CEDF" width={1.4} />)}
      <Tube dots={[at(47, -6, 33), at(54, -6, 33)]} fill="#AEB8C8" light="#E6EAF1" width={3} line={1.6} /><Line dots={ring(...at(56, -7, 33), 4.4, 24)} fill={PAPER} stroke={INK} width={2} /><Line dots={[at(56, -7, 35.6), at(56, -7, 33)]} isOpen stroke={RED} width={1.6} />
    </>
  );
};
/** Frame and sash in front of the pane, with an opening through which the glass is seen. */
const Sash = () => {
  const plane = (y: number) => (x: number, z: number): Dot => at(x, y, z);
  const [f0, f1] = [plane(-IN + 2), plane(-IN)];
  const frame = (on: typeof f0, outer: number, inner: number) => `${linePath(rect(on, LEFT - outer, LOW - outer, RIGHT + outer, HIGH + outer))} ${linePath(rect(on, LEFT - inner, LOW - inner, RIGHT + inner, HIGH + inner))}`;
  const corners = [[LEFT, LOW, -1, -1], [RIGHT, LOW, 1, -1], [LEFT, HIGH, -1, 1], [RIGHT, HIGH, 1, 1]];
  const look = { stroke: INK, strokeLinejoin: "round" as const };
  return (
    <>
      {/* the sides of the opening that look at us: left and below */}
      <Line dots={[at(LEFT, -IN, LOW), at(LEFT, 0, LOW), at(LEFT, 0, HIGH), at(LEFT, -IN, HIGH)]} fill="#C5CEDF" stroke={INK} width={1.2} /><Line dots={[at(LEFT, -IN, LOW), at(LEFT, 0, LOW), at(RIGHT, 0, LOW), at(RIGHT, -IN, LOW)]} fill="#FFFFFF" stroke={INK} width={1.2} />
      <path d={frame(f0, 15, 6)} fill="#DCE3EE" fillRule="evenodd" {...look} strokeWidth="2.6" /><path d={frame(f1, 8, 0)} fill="#F4F6FA" fillRule="evenodd" {...look} strokeWidth="2.6" />
      {corners.map(([x, z, h, v]) => <Line key={`${x}${z}`} dots={[f1(x, z), f1(x + h * 8, z + v * 8)]} isOpen stroke={INK} width={1.2} />)}
      <Line dots={[f1(LEFT - 6, LOW - 4), f1(LEFT - 6, HIGH + 6), f1(RIGHT + 4, HIGH + 6)]} isOpen stroke="#FFFFFF" width={1.8} /><Line dots={[f1(RIGHT + 6, HIGH + 3), f1(RIGHT + 6, LOW - 6), f1(LEFT - 3, LOW - 6)]} isOpen stroke="#C5CEDF" width={2} />
      {/* hinges at the left, handle at the right */}
      {[LOW + 12, HIGH - 20].map((z) => <Tube key={z} dots={[at(LEFT - 11.5, -IN - 1, z), at(LEFT - 11.5, -IN - 1, z + 9)]} fill="#AEB8C8" light="#E6EAF1" width={2.6} line={1.4} />)}
      <Line dots={rect(f1, RIGHT + 1.8, 108, RIGHT + 6.2, 122)} fill="#AEB8C8" stroke={INK} width={1.6} /><Tube dots={[at(RIGHT + 4, -IN - 4, 117), at(RIGHT + 4, -IN - 5, 98)]} fill="#C9D1DE" light="#FFFFFF" width={3.2} line={1.6} /><Line dots={ring(...at(RIGHT + 4, -IN - 4, 117), 2.2, 16)} fill="#E6EAF1" stroke={INK} width={1.2} />
      <Block on={at} at={[LEFT - 18, -IN - 5, LOW - 19]} size={[PW + 36, IN + 4, 4]} tones={WHITE} line={3} inner={1} />
    </>
  );
};
/** A pot with a geranium on the sill. */
const Plant = ({ t }: { t: number }) => {
  const [x, y] = at(LEFT - 1, -IN - 2, LOW - 15);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} strokeLinejoin="round" strokeLinecap="round">
      <g transform={`rotate(${(Math.sin(t / 27) * 1.6).toFixed(2)} 0 -10)`}><path d="M0 -9 Q-1 -16 -6 -19 M0 -9 Q1 -18 5 -22" fill="none" stroke={INK} strokeWidth="2" />{[[-9, -13, -30], [8, -14, 30], [-4, -17, 10], [4, -15, -14]].map(([u, v, turn]) => <ellipse key={u} cx={u} cy={v} rx="5" ry="3.4" fill="#4FAE73" stroke={INK} strokeWidth="1.5" transform={`rotate(${turn} ${u} ${v})`} />)}{[[-7, -21], [-3.6, -23.4], [-5, -18.6], [5, -24], [8, -21.6], [3, -20.6]].map(([u, v], i) => <circle key={u} cx={u} cy={v} r="2.7" fill={i % 2 ? RED_D : RED} stroke={INK} strokeWidth="1.1" />)}</g>
      <path d="M-6.4 -9.4 H6.4 L5 -0.4 Q0 1 -5 -0.4 Z" fill="#C4643B" stroke={INK} strokeWidth="2" /><path d="M2.6 -8.4 H5.6 L4.4 -0.8 Q3.4 -0.4 2.2 -0.2 Z" fill="#934323" /><path d="M-7 -9.6 H7" stroke={INK} strokeWidth="4" /><path d="M-7 -9.6 H7" stroke="#DB8258" strokeWidth="1.6" />
    </g>
  );
};

/** What is outside: hills, a tree, a house. Seen through glass it is a little paler than through the hole. */
const Outside = ({ t }: { t: number }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <rect x={X} y={Y} width={PW} height={PH} fill="#BFDCFB" /><rect x={X} y={Y + 58} width={PW} height={PH - 58} fill="#DCEBFF" />
    {[[52, 34, 1], [138, 26, 0.8]].map(([x, y, k], i) => <path key={x} d="M-17 5 C-23 5 -23 -4 -16 -4 C-16 -11 -5 -13 -3 -7 C1 -13 12 -10 11 -3 C19 -4 20 5 14 5 Z" fill={PAPER} stroke="#9FB4DA" strokeWidth="1.6" transform={`translate(${x + Math.sin((t / LOOP) * Math.PI * 2 + i) * 5} ${y}) scale(${k})`} />)}
    <path d={`M${X} 104 Q58 78 92 98 T${X + PW} 86 V${Y + PH} H${X} Z`} fill="#8FCB9B" stroke={INK} strokeWidth="2" /><path d={`M${X} 118 Q80 102 120 114 T${X + PW} 108 V${Y + PH} H${X} Z`} fill="#6DB57E" stroke={INK} strokeWidth="2" />
    <g transform="translate(142 104)"><path d="M-13 6 V-12 H13 V6 Z" fill="#F6D9A8" stroke={INK} strokeWidth="2" /><path d="M-17 -11 L0 -25 L17 -11 Z" fill="#C4513B" stroke={INK} strokeWidth="2" /><path d="M-8 -7 h6 v6 h-6 Z M4 -8 h6 V6 H4 Z" fill="#FFE08A" stroke={INK} strokeWidth="1.4" /></g>
    <g transform="translate(50 112)"><path d="M0 8 V-12" stroke={INK} strokeWidth="5" /><path d="M0 8 V-12" stroke="#8A5A33" strokeWidth="2.4" /><path d="M-12 -10 C-19 -18 -12 -28 -7 -27 C-5 -35 8 -34 8 -26 C16 -25 17 -13 10 -11 C4 -7 -6 -7 -12 -10 Z" fill="#4FA873" stroke={INK} strokeWidth="2" /></g>
  </g>
);

export const GlassObject: Draw = ({ t: time }) => {
  const t = Math.max(0, time) + BEGIN;
  const up = soft(time, 0, 16);
  const s = story(t);
  const c = Math.max(0, t) % LOOP;
  const since = s - T_HIT;
  const isWhole = since < 2;
  const bulge = soften(since, -6, 10); // before it breaks the pane gives way by a hair
  const lines = rayLines(s);
  const ball = ballAt(t);
  const sweep = X - 60 + ((c * 0.62) % 330); // light wanders over the pane
  const glint = c % 26;

  const list = shards.map((q) => ({ q, p: poseAt(q, t) }));
  const inFrame = list.filter(({ p }) => p.y < 0.6 && Math.abs(p.x) < 0.6 && p.piece < 0 && p.tilt < 0.02);
  const inAir = list.filter(({ q, p }) => p.piece < 0 && !inFrame.some((f) => f.q === q)).sort((a, b) => a.p.near - b.p.near);
  const fallen = list.filter(({ p }) => p.piece >= 0).sort((a, b) => b.p.piece - a.p.piece);
  const isCracked = (q: (typeof shards)[number]) => s > q.cracked;

  const facet = (id: number, angle = 0) => 0.1 + 0.34 * Math.max(0, Math.sin(rnd(id, 1) * 6.3 + s / 34 + angle * 3));
  const steel = ball.isSeen && (
    <g transform={`translate(${ball.x.toFixed(2)} ${ball.y.toFixed(2)}) scale(${(ball.r / 10).toFixed(4)})`}><circle r="10" fill="#AEB8C8" stroke={INK} strokeWidth="3" /><path d="M-7 2 Q0 7.6 7 2 A7.4 7.4 0 0 1 -7 2 Z" fill="#6F7A8E" /><path d="M-5.4 -3.6 Q-3.6 -6.8 0 -7" fill="none" stroke={PAPER} strokeWidth="2.6" strokeLinecap="round" /></g>
  );
  /** 0 while a piece still sits in the pane, 1 when it has left it: until then the sash lies in front of it. */
  const leaving = (p: Pose, from = 0) => soften(Math.max(Math.abs(p.tilt) / 0.3, Math.hypot(p.x, p.y) / 5), from, from + 1);
  const passing = (p: Pose) => leaving(p, 1); // then it comes out softly in front of the sash
  /** A piece on its way; edge-on it is for a moment nothing but a bright green line. */
  const drawPiece = ({ q, p }: (typeof list)[number]) => {
        const flat = Math.cos(p.tilt);
        const k = 1 + p.near;
        const shape = q.shape.map((v): P2 => [v[0] - q.middle[0], v[1] - q.middle[1]]);
        const edge = 1 - soften(Math.abs(flat), 0.08, 0.42); // 1 = seen edge-on
        const out = leaving(p);
        return (
          <g key={q.id} transform={`translate(${(q.middle[0] + p.x + (1 - out) * (rnd(q.id, 2) - 0.5) * 0.9).toFixed(2)} ${(q.middle[1] + p.y + (1 - out) * (rnd(q.id, 3) - 0.5) * 0.9).toFixed(2)}) rotate(${p.spin.toFixed(3)}) scale(${k.toFixed(4)} ${(k * (Math.sign(flat) || 1) * Math.max(0.09, Math.abs(flat))).toFixed(4)})`} strokeLinejoin="round">
            <path d={poly(shape)} fill="none" stroke={INK} strokeWidth="2.6" vectorEffect="non-scaling-stroke" opacity={out} />
            <path d={poly(shape)} fill={tint(tint(GLASS, "#D3ECE3", out), "#7FE0B8", edge)} opacity={0.3 + (0.48 + 0.22 * edge) * out} />
            {edge < 1 && <path d={poly(shape)} fill={PAPER} opacity={(facet(q.id, p.tilt) * (1 + 0.7 * out) * (1 - edge)).toFixed(3)} />}
            <path d={poly(shape)} fill="none" stroke={EDGE} strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
            {q.area > 150 && edge < 1 && <path d={`M${shape[0].map((v) => (v * 0.7).toFixed(2)).join(" ")} L${shape[Math.floor(shape.length / 2)].map((v) => (v * 0.5).toFixed(2)).join(" ")}`} stroke={PAPER} strokeWidth="2" strokeLinecap="round" opacity={0.9 * out * (1 - edge)} />}
          </g>
        );
      };
  return (
    <>
      <PlateBase on={at} box={[LEFT - 25, -40, RIGHT + 25, 14]} top={BOARDS[0]} front="#8A5A30" right="#6F4522" high={6}>
        {[0, 1, 2, 3, 4].map((i) => <React.Fragment key={i}><Line dots={[at(LEFT - 24.4, -39.6 + i * 9), at(RIGHT + 24.4, -39.6 + i * 9), at(RIGHT + 24.4, -31 + i * 9), at(LEFT - 24.4, -31 + i * 9)]} fill={BOARDS[(i * 2) % 3]} /><Line dots={[at(LEFT - 25, -31 + i * 9), at(RIGHT + 25, -31 + i * 9)]} isOpen stroke="#8A5A30" width={1.2} />{[-50, 34].map((x) => <Line key={x} dots={[at(x + i * 13, -40 + i * 9), at(x + i * 13, -31 + i * 9)]} isOpen stroke="#8A5A30" width={1.1} />)}</React.Fragment>)}
      </PlateBase>
      <g {...growUp(up, CY)}>
        <Room />
        <g transform={LAID}>
        <Own.clipPath id="glass-pane"><rect x={X} y={Y} width={PW} height={PH} /></Own.clipPath>
        <Own.g clipPath="url(#glass-pane)">
          <Outside t={c} />
          {ball.isBehind && s > RELEASE && steel}
          {/* what still stands in the frame */}
          {isWhole ? <rect x={X} y={Y} width={PW} height={PH} fill={GLASS} opacity="0.3" /> : inFrame.map(({ q }) => {
            // the pieces shift against each other by less than a unit, and every one mirrors another bit of the sky
            const k = soften(s, q.cracked, q.cracked + 10);
            const [dx, dy] = [k * (rnd(q.id, 2) - 0.5) * 0.9, k * (rnd(q.id, 3) - 0.5) * 0.9];
            return <g key={q.id} transform={k ? `translate(${dx.toFixed(2)} ${dy.toFixed(2)})` : undefined}><path d={poly(q.shape)} fill={GLASS} opacity="0.3" />{k ? <path d={poly(q.shape)} fill={PAPER} opacity={(k * facet(q.id)).toFixed(3)} /> : null}</g>;
          })}
          {/* reflection: two slanting bands, bent round the point that is pushed in; it lives only on unbroken glass */}
          {s < RELEASE && [0, 26].map((d, i) => { const x = sweep + d; const near = Math.max(0, 1 - Math.abs(x - 10 - HIT[0]) / 40) * bulge * 5; return <path key={d} d={`M${x + 40} ${Y - 2} Q${x + 18 - near} ${HIT[1]} ${x - 14} ${Y + PH + 2} H${x - 14 + (i ? 7 : 16)} Q${x + 18 + (i ? 7 : 16) - near} ${HIT[1]} ${x + 40 + (i ? 7 : 16)} ${Y - 2} Z`} fill={PAPER} opacity={0.42 * (1 - Math.min(1, Math.max(0, (s - 42) / 32)))} />; })}
          {!isWhole && (
            <>
              {/* cross cracks appear between the rays from the inside out, each as a pair of light and dark edge */}
              {inFrame.filter(({ q }) => isCracked(q)).map(({ q }) => { const k = soften(s, q.cracked, q.cracked + 6); return <path key={q.id} d={poly(q.shape)} fill="none" stroke={EDGE} strokeWidth="1" strokeLinejoin="round" opacity={k} />; })}
              {inFrame.filter(({ q }) => isCracked(q) && rnd(q.id, 4) > 0.45).map(({ q }) => <path key={q.id} d={poly(q.shape.slice(0, Math.ceil(q.shape.length * 0.6)), true)} fill="none" stroke={PAPER} strokeWidth="0.9" transform="translate(-0.6 -0.5)" opacity={0.95 * soften(s, q.cracked, q.cracked + 8)} />)}
              {s < RELEASE && lines.map(({ line, isRunning }, i) => line.length > 1 && (
                <g key={i} fill="none" strokeLinecap="round" opacity={1 - soften(s, RELEASE - 16, RELEASE)}><path d={poly(line, true)} stroke={EDGE} strokeWidth="1.5" /><path d={poly(line, true)} stroke={PAPER} strokeWidth="0.8" transform="translate(-0.7 -0.6)" />
                  {isRunning && (() => { const [a, b] = [line[Math.max(0, line.length - 2)], line[line.length - 1]]; return <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={PAPER} strokeWidth="2.6" />; })()}
                </g>
              ))}
              {/* white crushed spot */}
              {s < RELEASE + 16 && <circle opacity={1 - soften(s, RELEASE, RELEASE + 16)} cx={HIT[0]} cy={HIT[1]} r={Math.min(3.4, 1 + since * 0.4)} fill={PAPER} stroke={EDGE} strokeWidth="0.8" />}
            </>
          )}
        </Own.g>
        {ball.isBehind && s <= RELEASE && steel}
        {inAir.filter(({ p }) => passing(p) < 1).map(drawPiece)}
        </g>
        <Sash />
        <Radiator />
      </g>
      <g {...growFrom(soft(time, 8, 24), ...at(LEFT - 1, -IN - 2, LOW - 15))}><Plant t={time} /></g>
      <g transform={LAID}>
      {/* pieces on the floor: broken again, sliding apart, lying flat */}
      {fallen.map(({ q, p }) => debris(q, p.piece).map((d, i) => (
        <g key={`${q.id}-${i}`} transform={`translate(${d.x.toFixed(2)} ${(d.y + (5.6 - rnd(q.id, 6) * 5) * d.lie).toFixed(2)}) scale(1 ${d.flat.toFixed(4)}) rotate(${d.spin.toFixed(3)}) scale(${d.grown.toFixed(4)} ${(d.face * d.grown).toFixed(4)})`} strokeLinejoin="round">{d.lie < 1 && <path d={poly(d.shape)} fill="none" stroke={INK} strokeWidth="2.6" vectorEffect="non-scaling-stroke" opacity={1 - d.lie} />}<path d={poly(d.shape)} fill="#DDF0E9" stroke={EDGE} strokeWidth={1.5} vectorEffect="non-scaling-stroke" opacity={0.8 + 0.15 * d.lie} /></g>
      )))}
      {/* pieces in the air */}
      {inAir.filter(({ p }) => passing(p) > 0).map((piece) => <g key={piece.q.id} opacity={passing(piece.p)}>{drawPiece(piece)}</g>)}
      {/* fine splinters thrown back towards us, and dust that hangs in the light */}
      {range(16).map((i) => { const k = (s - RELEASE + 6) / 130; if (k <= 0 || k >= 1) return null; const a = rnd(i, 7) * Math.PI * 2; const v = 26 + rnd(i, 8) * 70; const x = HIT[0] + stayInside(HIT[0], Math.cos(a) * v * (1 - (1 - k) ** 2)); const y = HIT[1] + Math.sin(a) * v * 0.7 * (1 - (1 - k) ** 2) + 70 * k * k; return y < FLOOR ? <path key={i} d="M-1.8 1 L0 -2.6 L1.7 0.9 Z" fill={PAPER} stroke={EDGE} strokeWidth="0.9" transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(s * (1.6 + i * 0.2)).toFixed(3)}) scale(${0.8 + rnd(i, 9) * 0.9})`} opacity={(soften(k, 0, 0.14) * (1 - soften(k, 0.6, 1)) * soften(FLOOR - y, 0, 12)).toFixed(3)} /> : null; })}
      {/* one sparkle at a time on the broken edges */}
      {s > 52 && glint < 24 && (() => { const n = Math.floor(c / 26); const q = shards[Math.floor(rnd(n, 10) * shards.length)]; const p = poseAt(q, t); if (p.piece >= 0) return null; const [x, y] = [q.shape[0][0] + p.x, q.shape[0][1] + p.y]; const k = swell(glint / 24) * 5.6; return <path d="M0 -1 L0.17 -0.17 L1 0 L0.17 0.17 L0 1 L-0.17 0.17 L-1 0 L-0.17 -0.17 Z" fill={PAPER} stroke={INK} strokeWidth="0.16" transform={`translate(${x} ${y}) scale(${k})`} />; })()}
      {!ball.isBehind && <g opacity={soften(s, 5, 14)}>{steel}</g>}
      </g>
    </>
  );
};
