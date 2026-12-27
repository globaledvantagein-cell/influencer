import React from "react";
import { blend, roll, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D } from "./objectStyle";
import { type Dot, createTurn, createView, cutTo, ring, roundRect } from "./paperShapes";
import { Line } from "./SolidParts";
import { hullOf } from "./solidShapes";

/**
 * Suitcase: a cabin trolley with a hard shell. Two shells meet at the zip, the combination lock sits across it, twin wheels
 * under every corner. It is set down, the guards and stickers come, the handle slides out in two stages (the thick tube
 * first gives way to the thin one), then it rolls along the platform with the tag swinging.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F4F6FA"];
const [RUBBER, RUBBER_L] = ["#2B2F38", "#5B6272"];
const [LEATHER, LEATHER_D] = ["#B5713A", "#7E4A20"];
const f = (n: number) => n.toFixed(2);

const [WIDE, HIGH, DEEP] = [38, 49, 19]; // half of 40 x 55 x 20 cm, wheels apart
const LIP = 4; // how far the front bulges out
const on = createTurn({ at: [98, 111], yaw: -31, pitch: 13, far: 660 });
const EDGE = roundRect(-WIDE, -HIGH, WIDE, HIGH, 10, 8);
const FACE = roundRect(-WIDE + 4.4, -HIGH + 4.4, WIDE - 4.4, HIGH - 4.4, 7.6, 8);
const front = (x: number, y: number): Dot => on(x, y, DEEP + LIP);
const side = (z: number, y: number): Dot => on(WIDE, y, z);
const OUTLINE = hullOf([...EDGE.map(([x, y]) => on(x, y, -DEEP)), ...EDGE.map(([x, y]) => on(x, y, DEEP)), ...FACE.map(([x, y]) => front(x, y))]);

/** What we see of a strip that runs round the case between two depths; the shade follows the way each bit faces. */
const createBand = (dots: Dot[], back: number, near: number, isClosed = true) => dots.slice(0, isClosed ? undefined : -1).flatMap((dot, i) => {
  const next = dots[(i + 1) % dots.length];
  const quad = [on(dot[0], dot[1], near), on(next[0], next[1], near), on(next[0], next[1], back), on(dot[0], dot[1], back)];
  const turn = quad.reduce((sum, p, j) => { const q = quad[(j + 1) % 4]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);
  const long = Math.hypot(next[0] - dot[0], next[1] - dot[1]) || 1;
  return turn < 0 ? [{ quad, up: (next[0] - dot[0]) / long, right: (next[1] - dot[1]) / long }] : [];
});
const toneOf = (up: number, right: number, [fill, dark, light]: string[]) => blend(Math.max(0, right) * 0.75, up > 0 ? blend(up, fill, light) : blend(-up, fill, dark), dark);
const Band = ({ quads, tones }: { quads: ReturnType<typeof createBand>; tones: string[] }) => <>{quads.map(({ quad, up, right }, i) => { const tone = toneOf(up, right, tones); return <Line key={i} dots={quad} fill={tone} stroke={tone} width={0.5} />; })}</>;

const SHELL = createBand(EDGE, -DEEP, DEEP);
const ZIP = createBand(EDGE, -2.6, 2.6);
const SEAMS = [createBand(EDGE, -DEEP + 3.4, -DEEP + 4.2), createBand(EDGE, DEEP - 4.6, DEEP - 3.8)];
const BEVEL = EDGE.map((dot, i) => {
  const k = (i + 1) % EDGE.length;
  const long = Math.hypot(EDGE[k][0] - dot[0], EDGE[k][1] - dot[1]) || 1;
  return { quad: [on(dot[0], dot[1], DEEP), on(EDGE[k][0], EDGE[k][1], DEEP), front(...FACE[k]), front(...FACE[i])], up: (EDGE[k][0] - dot[0]) / long, right: (EDGE[k][1] - dot[1]) / long };
});
const ZIP_LINE = EDGE.filter(([x, y]) => (y < -HIGH + 9 && x > -WIDE + 2) || x > WIDE - 9).filter(([, y]) => y < HIGH - 2).sort((a, b) => a[0] - a[1] * -1 - (b[0] - b[1] * -1)).map(([x, y]) => on(x, y, 0));
/* guards: a cap over each corner, on the front, the bulge and the sides that we see */
const CORNERS = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Dot[]).map(([sx, sy]) => {
  const box = (r: number): Dot[] => { const [x0, x1] = sx < 0 ? [-60, -WIDE + r] : [WIDE - r, 60]; const [y0, y1] = sy < 0 ? [-60, -HIGH + r] : [HIGH - r, 60]; return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; };
  const inBox = ([x, y]: Dot) => x * sx > WIDE - 17.2 && y * sy > HIGH - 17.2;
  const arc = roundRect(-WIDE, -HIGH, WIDE, HIGH, 10, 8).filter(inBox);
  const from: Dot = [sx * WIDE, sy * (HIGH - 17)];
  const to: Dot = [sx * (WIDE - 17), sy * HIGH];
  const run = sx * sy > 0 ? [from, ...arc, to] : [to, ...arc, from];
  return { key: `${sx}${sy}`, face: cutTo(FACE, box(17)).map((p) => front(...p)), edge: cutTo(EDGE, box(17)).map(([x, y]) => on(x, y, DEEP)), band: createBand(run, 9, DEEP, false), rivets: [[sx * (WIDE - 8.6), sy * (HIGH - 14)], [sx * (WIDE - 14), sy * (HIGH - 8.6)]].map(([x, y]) => front(x, y)) };
});
const RIBS = [-25, -15, -5, 5, 15, 25];

/** A pair of wheels in its fork under a corner. */
const Wheels = ({ x, z, spin, size }: { x: number; z: number; spin: number; size: number }) => {
  const disc = (r: number, at: number, parts = 22) => ring(0, 0, r, parts).map(([u, v]) => on(x + u, HIGH + 9.4 + v, z + at));
  const [cx, cy] = on(x, HIGH + 2, z);
  return (
    <g transform={`translate(${f(cx)} ${f(cy)}) scale(${f(size)}) translate(${f(-cx)} ${f(-cy)})`}>
      <Line dots={hullOf([...disc(6.6, -4.4), ...disc(6.6, -1.4)])} fill={RUBBER} stroke={INK} width={2.4} />
      <Line dots={hullOf([[-7.4, -3], [7.4, -3], [4.4, 7], [-4.4, 7]].flatMap(([u, v]) => [on(x + u, HIGH + v, z - 5), on(x + u, HIGH + v, z + 5)]))} fill={RUBBER_L} stroke={INK} width={2.4} />
      <Line dots={hullOf([...disc(6.6, 1.2), ...disc(6.6, 5)])} fill={INK} stroke={INK} width={2.4} />
      <Line dots={disc(6.2, 5)} fill={RUBBER} /><Line dots={disc(6.4, 5).slice(11, 18)} isOpen stroke={RUBBER_L} width={1} />
      <Line dots={disc(3.8, 5.1)} fill={STEEL} stroke={INK} width={0.9} />
      {[0, 1, 2].map((k) => { const a = spin + (k * Math.PI) / 3; return <Line key={k} dots={[on(x + Math.cos(a) * 3.6, HIGH + 9.4 + Math.sin(a) * 3.6, z + 5.2), on(x - Math.cos(a) * 3.6, HIGH + 9.4 - Math.sin(a) * 3.6, z + 5.2)]} isOpen stroke={STEEL_D} width={1.1} />; })}
      <Line dots={disc(1.3, 5.3, 12)} fill={INK} />
    </g>
  );
};

/** A tube of the handle, standing upright at (x, z). */
const Pole = ({ x, from, to, width }: { x: number; from: number; to: number; width: number }) => {
  const dots = [on(x, from, -11), on(x, to, -11)];
  return <><Line dots={dots} isOpen stroke={INK} width={width + 3.4} cap="butt" /><Line dots={dots} isOpen stroke={STEEL} width={width} cap="butt" /><g transform={`translate(${f(width * 0.28)} 0)`}><Line dots={dots} isOpen stroke={STEEL_D} width={width * 0.36} cap="butt" /></g><g transform={`translate(${f(-width * 0.28)} 0)`}><Line dots={dots} isOpen stroke={STEEL_L} width={width * 0.2} cap="butt" /></g></>;
};

const floor = createView({ tilt: 24, far: 640, at: [100, 184] });
const wrap = (v: number, m: number) => ((v % m) + m) % m;
const Platform = ({ gone }: { gone: number }) => (
  <>
    <Line dots={[floor(-97, 0), floor(97, 0), floor(88, 58), floor(-88, 58)]} fill="#D5DAE3" />
    <Line dots={[floor(-93.8, 20), floor(93.8, 20), floor(91.8, 33), floor(-91.8, 33)]} fill={PAPER} />
    {[23, 26.5, 30].map((y) => <Line key={y} dots={[floor(-93.4 + (y - 20) * 0.15, y), floor(93.4 - (y - 20) * 0.15, y)]} isOpen stroke="#B4BCCB" width={1.4} />)}
    {/* joints of the slabs run past */}
    {Array.from({ length: 6 }, (_, i) => { const x = wrap(i * 33 - gone, 198) - 99; const seen = soft(94 - Math.abs(x), 0, 12); return seen > 0 && <Line key={i} dots={[floor(x, 1), floor(x * 0.94, 57)]} isOpen stroke="#9AA4B6" width={1.3} opacity={seen} />; })}
    {[18.4, 34.6].map((y) => <Line key={y} dots={[floor(-96 + y * 0.15, y), floor(96 - y * 0.15, y)]} isOpen stroke="#9AA4B6" width={1.2} />)}
    <path d="M3 184 H197 V187.6 Q197 190.6 194 190.6 H6 Q3 190.6 3 187.6 Z" fill="#9AA4B6" />
    <Line dots={[floor(-97, 0), [3, 187.6], [6, 190.6], [194, 190.6], [197, 187.6], floor(97, 0), floor(88, 58), floor(-88, 58)]} stroke={INK} width={4} />
    <path d="M3.6 184 H196.4" stroke={INK} strokeWidth="1.8" />
  </>
);

/** A sticker lies on the shell: every point of it is a point of the front. */
const sticker = (cx: number, cy: number, size: number, turn: number) => (dots: Dot[]): Dot[] => dots.map(([u, v]) => { const a = (turn * Math.PI) / 180; return front(cx + (u * Math.cos(a) - v * Math.sin(a)) * size, cy + (u * Math.sin(a) + v * Math.cos(a)) * size); });

export const SuitcaseObject: Draw = ({ t }) => {
  const land = soft(t, 0, 22);
  const guards = soft(t, 10, 29);
  const live = soft(t, 42, 61);
  const gone = roll(t, 40, 30) * 0.72;
  const up = 41 * soft(t, 26, 55);
  const spin = -gone / 6.6;
  const bob = Math.sin(t / 13) * 0.35 * live;
  const swing = Math.sin(t / 17) * (3 + 5 * live) - 2 * live;
  const size = soft(t, 6, 28);
  const gripY = -HIGH - 4 - up;
  const [tagX, tagY] = on(17, -HIGH - 5.4, 5);
  const hill = sticker(-11, -12, soft(t, 16, 35), -11);
  const card = sticker(10, 22, soft(t, 20, 39), 8);
  const heart = sticker(-20, 22, soft(t, 24, 43), -12);
  return (
    <>
      <Platform gone={gone} />
      <Line dots={hullOf([on(-WIDE - 1, HIGH + 15.6, -DEEP), on(WIDE + 12, HIGH + 15.6, -DEEP), on(WIDE + 9, HIGH + 15.6, DEEP), on(-WIDE, HIGH + 15.6, DEEP + 2)])} fill={INK} opacity={0.24 * land} />
      <g transform={`translate(0 ${f((1 - land) * -36)})`} opacity={soft(t, 0, 10)}>
        {[[-WIDE + 9, -DEEP + 6], [WIDE - 9, -DEEP + 6], [-WIDE + 9, DEEP - 6], [WIDE - 9, DEEP - 6]].map(([x, z]) => <Wheels key={`${x}${z}`} x={x} z={z} spin={spin} size={size} />)}
        <g transform={`translate(0 ${f(bob)})`}>
          {/* handle: thick tubes, thin tubes, grip with its button */}
          {[-15, 15].map((x) => <React.Fragment key={x}><Pole x={x} from={-HIGH + 2} to={gripY + 2} width={3} /><Pole x={x} from={-HIGH + 2} to={-HIGH - 1 - up * 0.48} width={5} /><Line dots={[on(x - 3.4, -HIGH - 1 - up * 0.48, -11), on(x + 3.4, -HIGH - 1 - up * 0.48, -11)]} isOpen stroke={INK} width={3.4} /></React.Fragment>)}
          <Line dots={[on(-19, gripY, -11), on(19, gripY, -11)]} isOpen stroke={INK} width={12.6} /><Line dots={[on(-19, gripY, -11), on(19, gripY, -11)]} isOpen stroke={RUBBER} width={8} />
          <Line dots={[on(-18, gripY - 2, -11), on(13, gripY - 2, -11)]} isOpen stroke={RUBBER_L} width={1.6} />
          {[-14, -10, 10, 14].map((x) => <Line key={x} dots={[on(x, gripY + 0.4, -11), on(x, gripY + 2.6, -11)]} isOpen stroke={INK} width={1.2} />)}
          <Line dots={[on(-3.6, gripY - 3.4, -11), on(3.6, gripY - 3.4, -11)]} isOpen stroke={INK} width={4.4} /><Line dots={[on(-3.4, gripY - 3.6, -11), on(3.4, gripY - 3.6, -11)]} isOpen stroke={RED} width={2} />

          {/* two shells, seams, zip */}
          <Line dots={OUTLINE} fill={BLUE} stroke={INK} width={6} />
          <Band quads={SHELL} tones={[BLUE, "#123F8E", BLUE_L]} />
          {SEAMS.map((quads, i) => <Band key={i} quads={quads} tones={[BLUE_D, "#0C2E6B", BLUE_D]} />)}
          <Band quads={ZIP} tones={[RUBBER, INK, RUBBER_L]} />
          <Line dots={ZIP_LINE} isOpen stroke={STEEL} width={1.3} dash="1.1 1.3" cap="butt" />
          {/* plate the tubes come out of */}
          <Line dots={[[-21, -14.6], [21, -14.6], [21, -7.6], [-21, -7.6]].map(([x, z]) => on(x, -HIGH - 0.2, z))} fill={RUBBER} stroke={INK} width={1.2} />
          {up > 1 && [-15, 15].map((x) => <React.Fragment key={x}><Pole x={x} from={-HIGH - 0.4} to={-HIGH - Math.min(6, up * 0.4)} width={5} /></React.Fragment>)}
          {/* carrying strap on top */}
          <Line dots={[on(-15, -HIGH, 8), on(-12, -HIGH - 5, 8), on(12, -HIGH - 5, 8), on(15, -HIGH, 8)]} isOpen stroke={INK} width={6.6} /><Line dots={[on(-15, -HIGH, 8), on(-12, -HIGH - 5, 8), on(12, -HIGH - 5, 8), on(15, -HIGH, 8)]} isOpen stroke={RUBBER_L} width={3} /><Line dots={[on(-11, -HIGH - 5.8, 8), on(10, -HIGH - 5.8, 8)]} isOpen stroke={STEEL_D} width={0.9} />
          {/* combination lock across the zip, two pullers clicked into it */}
          <Line dots={roundRect(-9, -17, 9, 9, 3).map(([z, y]) => side(z, y))} fill={STEEL} stroke={INK} width={1.8} />
          <Line dots={roundRect(-6.6, -14, 6.6, -4.6, 1).map(([z, y]) => side(z, y))} fill={INK} />
          {[-4.4, 0, 4.4].map((z) => <React.Fragment key={z}><Line dots={[[-1.6, -13.4], [1.6, -13.4], [1.6, -5.2], [-1.6, -5.2]].map(([u, y]) => side(z + u, y))} fill={PAPER} /><Line dots={[side(z - 1, -9.4), side(z + 1, -9.4)]} isOpen stroke={INK} width={0.9} /></React.Fragment>)}
          <Line dots={ring(0, 1.6, 3.4, 14).map(([z, y]) => side(z, y))} fill={RED} stroke={INK} width={1} /><Line dots={[side(0, -0.2), side(0, 3.4)]} isOpen stroke={INK} width={0.9} />
          {[-3, 3].map((z) => <React.Fragment key={z}><Line dots={[side(z, 6.4), side(z, 17)]} isOpen stroke={INK} width={3.6} /><Line dots={[side(z, 7), side(z, 16.4)]} isOpen stroke={STEEL_L} width={1.4} /></React.Fragment>)}
          {/* foot studs on the side, for laying it down */}
          {[-HIGH + 20, HIGH - 20].map((y) => <React.Fragment key={y}><Line dots={ring(11.6, y, 2.8, 14).map(([z, v]) => side(z, v))} fill={RUBBER} stroke={INK} width={1} /></React.Fragment>)}

          {/* bulging front with its ribs */}
          {BEVEL.map(({ quad, up: u, right }, i) => { const tone = toneOf(u, right * 0.8, [BLUE, BLUE_D, BLUE_L]); return <Line key={i} dots={quad} fill={tone} stroke={tone} width={0.5} />; })}
          <Line dots={EDGE.map(([x, y]) => on(x, y, DEEP))} stroke={INK} width={1.3} />
          <Line dots={FACE.map((p) => front(...p))} fill={BLUE} />
          <Line dots={cutTo([[21, -60], [60, -60], [60, 60], [21, 60]], FACE).map((p) => front(...p))} fill={BLUE_D} opacity={0.45} />
          {RIBS.map((x) => { const end = HIGH - (Math.abs(x) > 20 ? 10 : 8); return <React.Fragment key={x}><Line dots={[front(x, -end), front(x, end)]} isOpen stroke={BLUE_D} width={3.6} /><Line dots={[front(x - 2.3, -end + 0.6), front(x - 2.3, end - 0.6)]} isOpen stroke={BLUE_L} width={1.1} /><Line dots={[front(x + 1.1, -end + 1), front(x + 1.1, end - 1)]} isOpen stroke="#123F8E" width={0.9} /></React.Fragment>; })}
          <Line dots={FACE.map((p) => front(...p))} stroke="#123F8E" width={1.1} />

          {/* corner guards with their rivets */}
          {guards > 0 && <g opacity={guards}>{CORNERS.map(({ key, face, edge, band, rivets }) => (
            <React.Fragment key={key}>
              <Line dots={hullOf([...band.flatMap(({ quad }) => quad), ...edge])} stroke={INK} width={0} />
              <Band quads={band} tones={[STEEL, STEEL_D, STEEL_L]} />
              {band.length > 0 && <><Line dots={[band[0].quad[0], ...band.map(({ quad }) => quad[1])]} isOpen stroke={INK} width={1} /><Line dots={[band[0].quad[3], ...band.map(({ quad }) => quad[2])]} isOpen stroke={INK} width={1.5} /></>}
              <Line dots={edge} fill={STEEL_D} stroke={INK} width={1.5} /><Line dots={face} fill={STEEL} stroke={INK} width={1} />
              {rivets.map(([x, y], i) => <React.Fragment key={i}><circle cx={x} cy={y} r="1.5" fill={STEEL_L} stroke={INK} strokeWidth="0.9" /></React.Fragment>)}
            </React.Fragment>
          ))}</g>}

          {/* stickers from the way */}
          {t > 17 && <>
          <Line dots={hill(ring(0, 0, 13.4))} fill={PAPER} stroke={INK} width={1.8} /><Line dots={hill(ring(0, 0, 10.8))} fill={SKY} stroke={INK} width={1} />
          <Line dots={hill(ring(4.4, -4.6, 2.4, 14))} fill={YELLOW} stroke={YELLOW_D} width={0.8} />
          <Line dots={hill([[-9.8, 4.4], [-3.4, -5.4], [0.4, 0], [3, -2.6], [9.8, 4.4], [6.6, 8.4], [0, 10.8], [-6.6, 8.4]])} fill={GREEN} stroke={INK} width={1.1} />
          <Line dots={hill([[-5.4, -2.4], [-3.4, -5.4], [-1.2, -2.4], [-2.6, -1.2], [-3.6, -2.4], [-4.4, -1.2]])} fill={PAPER} stroke={INK} width={0.7} />
          <Line dots={hill([[-8.4, 6.4], [8.4, 6.4]])} isOpen stroke={PAPER} width={1.2} />
          </>}
          {t > 21 && <>
          <Line dots={card(roundRect(-15, -10, 15, 10, 2.4))} fill={PAPER} stroke={INK} width={1.8} /><Line dots={card(roundRect(-13, -8, 13, -2.6, [1.4, 1.4, 0, 0]))} fill={RED} /><Line dots={card([[-13, -2.6], [13, -2.6]])} isOpen stroke={RED_D} width={1} />
          {[[-11, 1, 1], [-11, 4.2, 4], [-11, 7.2, -3]].map(([x, y, to]) => <Line key={y} dots={card([[x, y], [to, y]])} isOpen stroke="#8E98A8" width={1.2} />)}
          <Line dots={card([[4.6, 4.4], [12, 1.4], [12.6, 2.6], [9.4, 4.4], [9.6, 7.6], [8.6, 7.8], [7.4, 5.2], [5.6, 5.8]])} fill={BLUE} />
          </>}
          {t > 25 && <>
          <Line dots={heart([[0, 6.4], [-6, 0.6], [-6.6, -2.6], [-4.4, -5], [-1.6, -4.6], [0, -2.4], [1.6, -4.6], [4.4, -5], [6.6, -2.6], [6, 0.6]])} fill={YELLOW} stroke={INK} width={1.6} /><Line dots={heart([[-4.6, -1.8], [-3.6, -3.4]])} isOpen stroke={PAPER} width={1.2} />
          </>}

          {/* leather tag on its strap */}
          <g transform={`translate(${f(tagX)} ${f(tagY)}) rotate(${f(swing)})`} opacity={guards}>
            <path d="M-2.4 -3 Q-4.4 6 0 12 Q3.6 5 2.4 -3" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" /><path d="M-2.4 -3 Q-4.4 6 0 12 Q3.6 5 2.4 -3" fill="none" stroke={LEATHER} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M-4 11 H4 L8 16 V36 Q8 38.6 5.4 38.6 H-5.4 Q-8 38.6 -8 36 V16 Z" fill={LEATHER} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /><path d="M4.4 12.6 L6.6 16 V36 Q6.6 37.2 5.4 37.2 H4 V12.6 Z" fill={LEATHER_D} />
            <path d="M-6 16.6 L-3.4 13 H3.4 L6 16.6 V35 Q6 36.6 4.4 36.6 H-4.4 Q-6 36.6 -6 35 Z" fill="none" stroke="#F1C79B" strokeWidth="0.8" strokeDasharray="1.6 1.4" />
            <circle cy="14.4" r="1.7" fill={STEEL_L} stroke={INK} strokeWidth="1" />
            <rect x="-4.6" y="19" width="9.2" height="14.6" rx="1" fill={PAPER} stroke={INK} strokeWidth="1.2" /><path d="M2.4 19.8 H3.8 V32.8 H2.4 Z" fill={PAPER_D} /><path d="M-2.8 22.6 H1.4 M-2.8 25.8 H2.4 M-2.8 29 H0.4" stroke="#8E98A8" strokeWidth="1" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </>
  );
};
