import React from "react";
import { blend, lamp, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, INK, PAPER, PAPER_D, RED, RED_D, YELLOW } from "./objectStyle";
import { type Dot, createTurn } from "./paperShapes";
import { Line } from "./SolidParts";
import { type Space, hullOf } from "./solidShapes";

/**
 * Plane: a short-haul jet put together before our eyes. The body comes, wings, tailplane and fin grow out of it, the engines
 * settle under the wings; then it flies: the wheels fold in, the fans turn, clouds drift past. Drawn from its cross
 * sections, so windows, stripe and shades lie on the round body. x to the nose, y down, z towards us.
 */
const [WING, WING_D, WING_L] = ["#D3DBE8", "#93A0B6", "#F4F7FB"];
const NAVY = "#23355F";
const f = (n: number) => n.toFixed(2);
const RAD = Math.PI / 180;
const SIZE = 1.14;

type Section = [x: number, r: number, cy: number];
const [TAIL, NOSE, R] = [-74, 72, 12];
/** Radius and height of the middle of the body at x: the tail tapers upwards, the nose is round and hangs a little. */
const sectionAt = (x: number): Section => {
  if (x < -28) { const p = (-28 - x) / (-28 - TAIL); const r = R - (R - 2.2) * p ** 1.7; return [x, r, -(R - r) * 0.8]; }
  if (x > 46) { const p = (x - 46) / (NOSE - 46); const r = Math.max(0.6, R * Math.sqrt(1 - p ** 2.1)); return [x, r, (R - r) * 0.16]; }
  return [x, R, 0];
};
const range = (from: number, to: number, parts: number) => Array.from({ length: parts + 1 }, (_, i) => from + ((to - from) * i) / parts);
const BODY = [...range(TAIL, 44, 34), ...range(46, NOSE - 2, 14), NOSE - 0.8, NOSE].map(sectionAt);
/** A spot on the skin; `a` = degrees round the body, 0 looks at us, 90 is the top. */
const skin = (on: Space, [x, r, cy]: Section, a: number, z = 0): Dot => on(x, cy - r * Math.sin(a * RAD), z + r * Math.cos(a * RAD));
/** A band along the skin between two angles. */
const band = (on: Space, sections: Section[], a: number, b: number, z = 0): Dot[] => [...sections.map((s) => skin(on, s, a, z)), ...[...sections].reverse().map((s) => skin(on, s, b, z))];
const around = (on: Space, s: Section, z = 0): Dot[] => range(0, 350, 35).map((a) => skin(on, s, a, z));

const Fuselage = ({ on, t }: { on: Space; t: number }) => {
  const outline = hullOf(BODY.flatMap((s) => around(on, s)));
  const patch = (x0: number, x1: number, a: number, b: number) => band(on, range(x0, x1, 4).map(sectionAt), a, b);
  /** A pane that bends with the nose: its long sides follow the skin round the body. */
  const glass = (x0: number, x1: number, a: number, b: number): Dot[] => [...range(a, b, 8).map((q) => skin(on, sectionAt(x1), q)), ...range(b, a, 8).map((q) => skin(on, sectionAt(x0), q))];
  return (
    <>
      <Line dots={outline} fill={PAPER} stroke={INK} width={5} />
      <Line dots={band(on, BODY, -64, -30)} fill="#A3AFC4" /><Line dots={band(on, BODY, -40, -24)} fill="#C5CEDD" /><Line dots={band(on, BODY, -26, -12)} fill={PAPER_D} />
      <Line dots={band(on, BODY.filter(([x]) => x > -70), -9, -1.5)} fill={BLUE} /><Line dots={band(on, BODY.filter(([x]) => x > -66 && x < 66), -14.6, -11.6)} fill={YELLOW} />
      <Line dots={band(on, BODY.filter(([x]) => x > -46 && x < 52), 66, 74)} fill="#FFFFFF" />
      {/* seams of the body */}
      {[-46, -14, 24, 50].map((x) => <Line key={x} dots={range(-62, 112, 16).map((a) => skin(on, sectionAt(x), a))} isOpen stroke="#B4BFD1" width={0.8} />)}
      {/* cabin windows, two doors */}
      {range(-38, 40, 15).map((x) => <Line key={x} dots={patch(x - 1.1, x + 1.1, 8, 27)} fill={blend(0.35 * lamp(t + x * 5, 260), NAVY, "#7FA6E4")} stroke={NAVY} width={0.7} />)}
      {[-47, 45.6].map((x) => <React.Fragment key={x}><Line dots={patch(x - 2.4, x + 2.4, 3, 42)} stroke={INK} width={1.2} /><Line dots={patch(x - 0.9, x + 0.9, 18, 30)} fill={NAVY} /></React.Fragment>)}
      {/* windscreen: one dark band round the nose with four panes in it, all on the skin */}
      <Line dots={glass(56.6, 64.2, 19, 104)} fill={INK} stroke={INK} width={1.4} />
      {[[21.5, 41], [44, 63], [66, 83], [86, 101]].map(([a, b], i) => <React.Fragment key={a}><Line dots={glass(57.6, 63.2, a, b)} fill={i ? "#4C78C8" : "#3A62AE"} /><Line dots={glass(61.2, 62.4, a + 2, b - 3)} fill={BLUE_L} /></React.Fragment>)}
      <Line dots={outline} stroke={INK} width={5} />
      <circle cx={f(skin(on, sectionAt(4), 98)[0])} cy={f(skin(on, sectionAt(4), 98)[1])} r="2.2" fill={blend(lamp(t, 60), RED_D, "#FF5A60")} stroke={INK} strokeWidth="1.2" />
    </>
  );
};

type Spot = [x: number, y: number, z: number];
/** A flat part with a little thickness: upper side `dots`, lower side `thick` under it, front edge lighter. */
const Wingform: React.FC<{ on: Space; dots: Spot[]; thick: number; fill: string; edge: string; line?: number; children?: React.ReactNode }> = ({ on, dots, thick, fill, edge, line = 3.8, children }) => {
  const [upper, lower] = [dots.map((p) => on(...p)), dots.map(([x, y, z]) => on(x, y + thick, z))];
  return (
    <>
      <Line dots={hullOf([...upper, ...lower])} fill={edge} stroke={INK} width={line} />
      <Line dots={upper} fill={fill} stroke={INK} width={1.2} />
      {children}
    </>
  );
};
/** Main wing on the side `s` (1 = towards us); `out` lets it grow from the body to its tip. */
const wingSpot = (s: 1 | -1, k: number, chord: number): Spot => { const [front, back] = [21 - 36 * k, -16 - 11 * k]; return [front + (back - front) * chord, 5.4 - 7 * k, s * (9 + 64 * k)]; };
const Wing = ({ on, s, out, t }: { on: Space; s: 1 | -1; out: number; t: number }) => {
  if (out < 0.02) return null;
  const spot = (k: number, chord: number) => on(...wingSpot(s, k * out, chord));
  const tip = [wingSpot(s, out, 0), wingSpot(s, out, 1)];
  const fold = 9 * soft(out, 0.8, 1);
  const lampSpot = on(tip[0][0] - 1, tip[0][1] + 0.6, tip[0][2] + s * 0.6);
  const winglet = fold > 0.4 && <Line dots={[on(...tip[0]), on(tip[0][0] - 6.4, tip[0][1] - fold, tip[0][2] + s * 2.6), on(tip[1][0] - 1.6, tip[1][1] - fold, tip[1][2] + s * 2.6), on(...tip[1])]} fill={RED} stroke={INK} width={2.6} />;
  return (
    <>
      {s < 0 && winglet}
      <Wingform on={on} dots={[wingSpot(s, 0, 0), tip[0], tip[1], wingSpot(s, 0, 1)]} thick={2.4} fill={s > 0 ? WING : blend(0.35, WING, WING_D)} edge={WING_D}>
        <Line dots={[spot(0.04, 0.12), spot(0.96, 0.12)]} isOpen stroke={WING_L} width={2} />
        <Line dots={[spot(0.02, 0.74), spot(0.94, 0.7)]} isOpen stroke={INK} width={1} />
        {[0.34, 0.62].map((k) => <Line key={k} dots={[spot(k, 0.73), spot(k, 0.99)]} isOpen stroke={INK} width={1} />)}
        {[0.2, 0.48, 0.76].map((k) => <Line key={k} dots={[spot(k, 0.66), spot(k, 1.05)]} isOpen stroke={WING_D} width={2} />)}
        <Line dots={[spot(0.1, 0.42), spot(0.9, 0.42)]} isOpen stroke="#B4BFD1" width={0.9} />
      </Wingform>
      {s > 0 && winglet}
      {out > 0.9 && <circle cx={f(lampSpot[0])} cy={f(lampSpot[1])} r="1.9" fill={blend(0.4 + 0.6 * lamp(t + 20, 70), INK, s > 0 ? GREEN : RED)} stroke={INK} strokeWidth="0.9" />}
    </>
  );
};
/** An engine under the wing; its fan turns behind the bright lip. */
const Engine = ({ on: place, s, p, t }: { on: Space; s: 1 | -1; p: number; t: number }) => {
  if (p < 0.02) return null;
  const [z, drop] = [s * 27, 11.6 - (1 - p) * 8];
  const on: Space = (x, y, w = 0) => place(11 + (x - 11) * p, drop + (y - drop) * p, z + (w - z) * p); // grows out of one point under the wing
  const sections = [[25, 5.9], [22, 6.6], [16, 6.7], [9, 5.4], [3, 3.6]].map(([x, r]): Section => [x, r, drop]);
  const lip = around(on, sections[0], z);
  const inner = (r: number, a: number) => skin(on, [24.6, r, drop], a, z);
  const outline = hullOf(sections.flatMap((q) => around(on, q, z)));
  const cone = hullOf([...around(on, [3, 2.2, drop], z), on(-3, drop, z)]);
  return (
    <>
      <Line dots={cone} fill="#76839A" stroke={INK} width={2.6 * p} />
      <Line dots={[[17, drop - 5], [8, drop - 9.6], [-4, drop - 8], [3, drop - 3]].map(([x, y]) => on(x, y, z))} fill={WING_D} stroke={INK} width={2.4 * p} />
      <Line dots={outline} fill={BLUE} stroke={INK} width={4 * p} />
      <Line dots={band(on, sections, -64, -22, z)} fill={BLUE_D} /><Line dots={band(on, sections, 52, 68, z)} fill={BLUE_L} /><Line dots={range(-62, 112, 14).map((a) => skin(on, sections[2], a, z))} isOpen stroke={BLUE_D} width={1 * p} />
      <Line dots={outline} stroke={INK} width={4 * p} />
      <Line dots={lip} fill={WING_L} stroke={INK} width={1.6 * p} /><Line dots={range(0, 345, 23).map((a) => inner(4.7, a))} fill="#1B2440" stroke={INK} width={1 * p} />
      {range(0, 320, 8).map((a) => <Line key={a} dots={[inner(1.3, a + t * 7), inner(4.3, a + 16 + t * 7)]} isOpen stroke="#9FB0CC" width={1.2 * p} />)}
      <Line dots={range(0, 330, 11).map((a) => inner(1.5, a))} fill={YELLOW} stroke={INK} width={0.8 * p} />
    </>
  );
};
/** A leg with two wheels; `up` 0 = down, 1 = folded into the body. The main legs turn inwards, the one at the nose forwards. */
const Gear = ({ on, x, z, up, long, size }: { on: Space; x: number; z: number; up: number; long: number; size: number }) => {
  if (up > 0.99) return null;
  const angle = up * 92 * RAD;
  const spot = (down: number, side: number): Spot => (z === 0 ? [x + Math.sin(angle) * down, 7 + Math.cos(angle) * down, side] : [x, 7 + Math.cos(angle) * down - Math.sin(angle) * side * Math.sign(z), z - Math.sin(angle) * down * Math.sign(z) + side * Math.cos(angle)]);
  const wheel = (side: number, r: number) => range(0, 340, 17).map((a): Dot => { const [px, py, pz] = spot(long, side * size); return on(px + Math.cos(a * RAD) * r * size, py + Math.sin(a * RAD) * r * size * (z === 0 ? 1 : Math.max(0.16, Math.cos(angle))), pz); });
  return (
    <>
      <Line dots={hullOf([...wheel(-2.6, 4), ...wheel(-0.9, 4)])} fill="#2A3040" stroke={INK} width={2 * size} />
      <Line dots={[on(...spot(0, 0)), on(...spot(long, 0))]} isOpen stroke={INK} width={4 * size} /><Line dots={[on(...spot(0, 0)), on(...spot(long, 0))]} isOpen stroke={WING} width={1.6 * size} />
      <Line dots={hullOf([...wheel(0.9, 4), ...wheel(2.6, 4)])} fill="#2A3040" stroke={INK} width={2 * size} /><Line dots={wheel(2.6, 1.8)} fill={WING} stroke={INK} width={0.8 * size} />
    </>
  );
};
const Tail = ({ on, out }: { on: Space; out: number }) => {
  if (out < 0.02) return null;
  const side = (s: 1 | -1): Spot[] => [[-55, -7, s * 5], [-55 - 13 * out, -7 - 2 * out, s * (5 + 22 * out)], [-67 - 8 * out, -7 - 2 * out, s * (5 + 22 * out)], [-69, -7, s * 4]];
  const top = -11 - 33 * out;
  const fin = (x: number, y: number): Spot => [x, y, 0];
  const mix = (p: Spot, q: Spot, k: number): Spot => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 0];
  const [a, b, c, e] = [fin(-40, -10.6), fin(-40 - 24 * out, top), fin(-64 - 11 * out, top), fin(-70, -9)];
  const [near, far] = [1.5, -1.5].map((z) => [a, b, c, e].map(([x, y]) => on(x, y, z)));
  const face = (p: Spot) => on(p[0], p[1], 1.5);
  return (
    <>
      <Wingform on={on} dots={side(-1)} thick={1.8} fill={blend(0.35, WING, WING_D)} edge={WING_D} line={3.8} />
      <Line dots={hullOf([...near, ...far])} fill={BLUE_L} stroke={INK} width={4.6} />
      <Line dots={near} fill={BLUE} stroke={INK} width={1} />
      <Line dots={[face(mix(a, b, 0.42)), face(mix(a, b, 0.66)), face(mix(e, c, 0.82)), face(mix(e, c, 0.58))]} fill={PAPER} /><Line dots={[face(mix(a, b, 0.72)), face(mix(a, b, 0.8)), face(mix(e, c, 0.96)), face(mix(e, c, 0.88))]} fill={YELLOW} />
      <Line dots={[face(mix(a, e, 0.76)), face(mix(b, c, 0.62))]} isOpen stroke={INK} width={1.1} /><Line dots={near} stroke={INK} width={1.2} />
      <Wingform on={on} dots={side(1)} thick={1.8} fill={WING} edge={WING_D} line={3.8}>{out > 0.9 && <Line dots={[on(-65.6, -7.1, 7), on(-72.4, -8.8, 25)]} isOpen stroke={INK} width={0.9} />}</Wingform>
    </>
  );
};
/** A cloud that forms at the right, drifts to the left and melts away there. */
const Drift = ({ t, y, size, shift, pace }: { t: number; y: number; size: number; shift: number; pace: number }) => {
  const p = (t / pace + shift) % 1;
  const grown = soft(Math.min(p, 1 - p), 0, 0.17) * soft(t, 0, 18) * size;
  if (grown < 0.03) return null;
  return (
    <g transform={`translate(${f(170 - 140 * p)} ${y}) scale(${f(grown)})`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M-20 8 Q-28 8 -27 0 Q-26 -7 -18 -6 Q-15 -16 -4 -14 Q6 -20 12 -9 Q22 -11 24 -2 Q25 8 16 8 Z" fill={PAPER} stroke={INK} strokeWidth={f(2.6 / Math.max(0.5, size))} />
      <path d="M-20.4 5.4 H16 Q21.6 5.4 21.8 0 Q19 3 12 2.4 Q4 5.4 -4 2.6 Q-13 5 -22 2.4 Q-22 4.6 -20.4 5.4 Z" fill={PAPER_D} />
    </g>
  );
};

export const PlaneObject: Draw = ({ t }) => {
  const [body, wings, tail, engines] = [soft(t, 0, 18), soft(t, 10, 32), soft(t, 14, 34), soft(t, 22, 40)];
  const live = soft(t, 40, 70); // 0 while it is put together, 1 once it flies
  const gear = soft(t, 24, 36);
  const up = soft(t, 58, 86);
  const turn = createTurn({ at: [99, 100 + Math.sin(t / 25) * 2.6 * live], yaw: -34 + Math.sin(t / 61) * 3 * live, pitch: 25 + Math.sin(t / 47) * 2 * live, roll: -9 * live - 8 + Math.sin(t / 39) * 1.4 * live, far: 520 });
  const scale = SIZE * (0.2 + 0.8 * body);
  const on: Space = (x, y, z = 0) => turn(x * scale, y * scale, z * scale);
  return (
    <>
      <Drift t={t} y={34} size={0.95} shift={0.62} pace={420} /><Drift t={t} y={62} size={0.62} shift={0.12} pace={330} />
      <g opacity={soft(t, 0, 3)} strokeLinejoin="round" strokeLinecap="round">
        <Wing on={on} s={-1} out={wings} t={t} />
        <Engine on={on} s={-1} p={engines} t={t} />
        {gear > 0.02 && <><Gear on={on} x={-8} z={-7} up={up} long={18 * gear} size={gear} /><Gear on={on} x={50} z={0} up={up} long={15 * gear} size={gear} /><Gear on={on} x={-8} z={7} up={up} long={18 * gear} size={gear} /></>}
        <Fuselage on={on} t={t} />
        <Tail on={on} out={tail} />
        <Engine on={on} s={1} p={engines} t={t} />
        <Wing on={on} s={1} out={wings} t={t} />
      </g>
      <Drift t={t} y={172} size={0.72} shift={0.36} pace={290} />
    </>
  );
};
