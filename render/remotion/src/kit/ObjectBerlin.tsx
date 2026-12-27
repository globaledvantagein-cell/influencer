import React from "react";
import { blend, lamp, soft, toAndFro } from "./calm";
import { Bird, Cloud, PlateBase, RoundTree, frontWall, rect, sideWall, tonesOf } from "./cityParts";
import { BLUE_D, type Draw, GREEN, GREEN_D, INK, PAPER, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createView } from "./paperShapes";
import { Block, Line, Tube, Turned } from "./SolidParts";
import { type Ring, createProfile, growFrom, growUp } from "./solidShapes";

/**
 * Berlin: the Brandenburg Gate as a model. Six pairs of Doric columns grow, the beam with its frieze settles on them, the
 * chariot with four horses arrives on top; the television tower rises behind, and a red and yellow city train goes to
 * and fro on its brick viaduct for ever.
 */
const [STONE, STONE_D, STONE_L] = ["#E9D7B4", "#BFA271", "#FBF2DF"];
const [BRICK, BRICK_D, BRICK_L] = ["#C8553D", "#93382A", "#E2826C"];
const [PATINA, PATINA_D, PATINA_L] = ["#6FB59A", "#47897A", "#B5E2D1"];
const [CONCRETE, CONCRETE_D, CONCRETE_L] = ["#DFE4EC", "#A3ADBD", "#FFFFFF"];
const [STEEL, STEEL_D, STEEL_L] = ["#B9C3D2", "#76839A", "#F2F5FA"];
const GLASS = "#2A3F70";
const f = (n: number) => n.toFixed(2);
const stone = { ...tonesOf(STONE, STONE_D, STONE_L), bottom: "#8E7850" };
const brick = tonesOf(BRICK, BRICK_D, BRICK_L);

/* x right along the front, y away, z up; turned so that we see the right side too */
const at = createView({ tilt: 15, far: 900, at: [99, 172], turn: 16, zoom: 0.975 });
const MIDDLE = -12;
/** The middle passage is the widest, as in the real gate. */
const COLUMNS = [-46.5, -29, -10.5, 10.5, 29, 46.5].map((x) => MIDDLE + x);
const [FLOOR, SHAFT, BEAM, CORNICE, ATTIC, TOP] = [2.6, 55, 57.6, 72.6, 76.4, 91];
const FLAT = 0.26;

/** A Doric column on the spot (x, y): shaft with flutes, thinner at the top, with its capital. */
const Column: React.FC<{ x: number; y: number; z0: number; z1: number; r: number; line?: number; flutes?: number[] }> = ({ x, y, z0, z1, r, line = 2.4, flutes = [-62, -34, -8, 18, 44] }) => {
  const [[cx, low], [, high]] = [at(x, y, z0), at(x, y, z1)];
  const shaft: Ring[] = createProfile(high, low, (p) => r * (0.8 + 0.2 * p), 6);
  return (
    <>
      <Turned cx={cx} profile={shaft} flat={FLAT} fill={STONE} dark={STONE_D} light={STONE_L} line={line} shine={0.9} />
      {flutes.map((a) => { const k = Math.sin((a * Math.PI) / 180); const q = Math.cos((a * Math.PI) / 180) * FLAT; return <Line key={a} dots={[[cx + k * r * 0.8, high + q * r * 0.8 + 1.6], [cx + k * r, low + q * r - 0.8]]} isOpen stroke={a > 10 ? "#A78B5C" : STONE_D} width={0.8} />; })}
      <Turned cx={cx} profile={[[r * 1.2, high - 0.4], [r * 0.84, high + 1.6]]} flat={FLAT} fill={STONE_L} dark={STONE_D} light={STONE_L} line={line * 0.7} />
      <Block on={at} at={[x - r * 1.24, y - r * 1.24, z1]} size={[r * 2.48, r * 2.48, 2.6 * (r / 4.4)]} tones={stone} line={line} inner={0.9} />
    </>
  );
};

/** A gatehouse at the side: four columns, a wall behind them, a gable. */
const Lodge = ({ x }: { x: number }) => {
  const [y, wide, deep] = [-6, 23, 26];
  const front = frontWall(at, y - 1.4);
  const right = sideWall(at, x + wide + 1.4);
  const [eaves, ridge] = [35.4, 44];
  const middle = x + wide / 2;
  return (
    <>
      <Block on={at} at={[x - 1, y - 1, 0]} size={[wide + 2, deep + 2, 2]} tones={stone} line={2.6} inner={0.9} />
      <Block on={at} at={[x + 1.4, y + 5, 2]} size={[wide - 2.8, deep - 6, 28]} tones={{ ...stone, front: "#A98F63", right: "#94794C" }} line={2.4} inner={0.8} />
      <Line dots={rect(frontWall(at, y + 5), middle - 2.8, 2, middle + 2.8, 17)} fill="#5B4630" stroke={INK} width={1.2} />
      {[1.9, 8, 15, 21.1].map((u) => <Column key={u} x={x + u} y={y + 1.8} z0={2} z1={28.6} r={1.9} line={1.7} flutes={[-20, 20]} />)}
      {[8, 14.6].map((v) => <Column key={v} x={x + 21.1} y={y + v} z0={2} z1={28.6} r={1.9} line={1.7} flutes={[-20, 20]} />)}
      {/* beam, then the roof with its gable to the front */}
      <Block on={at} at={[x - 0.4, y - 0.6, 29.8]} size={[wide + 0.8, deep + 1, 4]} tones={stone} line={2.4} inner={0.8} />
      {Array.from({ length: 6 }, (_, i) => x + 2 + i * 3.8).map((u) => <Line key={u} dots={rect(frontWall(at, y - 0.7), u - 0.5, 30.8, u + 0.5, 33)} fill={STONE_D} />)}
      <Line dots={[front(middle, ridge), at(middle, y + deep, ridge), at(x + wide + 1.4, y + deep, eaves), right(y - 1.4, eaves), front(x - 1.4, eaves)]} fill={PATINA} stroke={INK} width={2.6} />
      <Line dots={[front(middle, ridge), at(middle, y + deep, ridge), at(x + wide + 1.4, y + deep, eaves), right(y - 1.4, eaves)]} fill={PATINA_D} />
      {[0.2, 0.4, 0.6, 0.8].map((k) => <Line key={k} dots={[at(middle, y + deep * k, ridge), at(x + wide + 1.4, y + deep * k, eaves)]} isOpen stroke="#2F6A5D" width={0.8} />)}
      <Line dots={[front(x - 1.4, eaves), front(middle, ridge), front(x + wide + 1.4, eaves), front(x + wide + 1.4, eaves - 1.8), front(x - 1.4, eaves - 1.8)]} fill={STONE_L} stroke={INK} width={2.2} /><Line dots={[front(x + 3, eaves + 0.6), front(middle, ridge - 2), front(x + wide - 3, eaves + 0.6)]} fill={STONE_D} />
    </>
  );
};

/** One horse of the team, seen from the front with its neck arched; (0, 0) is the ground between its hooves. */
const Horse = ({ x, nod, step }: { x: number; nod: number; step: number }) => (
  <g transform={`translate(${x} 0)`} strokeLinejoin="round" strokeLinecap="round">
    <path d={`M-2.6 -7 L-3.2 0 M2.6 -7 L${f(4.4 + step)} -4.4 L${f(3 + step)} -0.8`} fill="none" stroke={INK} strokeWidth="3.6" /><path d={`M-2.6 -7 L-3.2 -0.2 M2.6 -7 L${f(4.4 + step)} -4.4 L${f(3 + step)} -1`} fill="none" stroke={PATINA} strokeWidth="1.5" />
    <path d="M-4.6 -6.4 Q-5.8 -12 -2.6 -15.4 H2.8 Q5.8 -12 4.8 -6.4 Q0 -3.6 -4.6 -6.4 Z" fill={PATINA} stroke={INK} strokeWidth="2" /><path d="M2.4 -14.6 Q4.8 -12 4 -6.8 Q2.6 -5.9 1 -5.6 Q3.2 -10 2.4 -14.6 Z" fill={PATINA_D} />
    <g transform={`rotate(${f(nod)} 0 -14)`}>
      <path d="M-3.4 -13.6 Q-4.4 -20 -0.8 -23 L-0.6 -25.6 L1.4 -23.4 Q4.4 -21.6 6.6 -17.2 L4.8 -15.4 L2.2 -17.4 Q3 -15 3 -13 Z" fill={PATINA} stroke={INK} strokeWidth="2" /><path d="M-2.4 -14.4 Q-3 -19.4 -0.4 -21.8" fill="none" stroke={PATINA_L} strokeWidth="1.2" /><path d="M-3.9 -19 L-5.4 -18.4 M-3.8 -16.4 L-5.2 -15.6" stroke={INK} strokeWidth="1.3" /><circle cx="2" cy="-20.4" r="0.6" fill={INK} />
    </g>
  </g>
);
const Quadriga = ({ t }: { t: number }) => (
  <>
    {/* chariot with its tall pole and wreath */}
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 -12 V-37" stroke={INK} strokeWidth="3.6" /><path d="M-0.3 -12 V-37" stroke={PATINA_L} strokeWidth="1.2" />
      <circle cy="-33" r="5" fill="none" stroke={INK} strokeWidth="4.4" /><circle cy="-33" r="5" fill="none" stroke={PATINA} strokeWidth="1.9" /><circle cy="-33" r="5" fill="none" stroke={PATINA_L} strokeWidth="0.9" strokeDasharray="1.6 3" />
      <path d="M-2 -40 L0 -43.4 L2 -40 L0 -37.6 Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
      <path d="M-9 -1 L-10.6 -16.4 Q0 -20.6 10.6 -16.4 L9 -1 Z" fill={PATINA_D} stroke={INK} strokeWidth="2.4" /><path d="M-10.6 -16.4 Q0 -20.6 10.6 -16.4" fill="none" stroke={PATINA_L} strokeWidth="1.4" transform="translate(0 1.8)" />
    </g>
    {[-19, 19, -7, 7].map((x, i) => <Horse key={x} x={x} nod={Math.sin(t / 27 + i * 1.3) * 2.4} step={Math.sin(t / 27 + i * 2) * 0.4} />)}
  </>
);

const TOWER = { x: 74, y: 40, ball: 112 };
const TvTower = ({ t }: { t: number }) => {
  const [cx, foot] = at(TOWER.x, TOWER.y, 0);
  const up = (z: number) => foot - z * 0.93;
  const ball: Ring[] = createProfile(up(TOWER.ball + 13), up(TOWER.ball - 13), (p) => 12.2 * Math.sin(Math.acos(1 - 2 * Math.min(0.999, Math.max(0.001, p)))) + 0.3, 16);
  return (
    <>
      <Tube dots={[[cx, up(124)], [cx, up(158)]]} fill={PAPER} width={2.6} line={1.7} cap="butt" />{[0, 1, 2].map((i) => <Line key={i} dots={[[cx, up(128 + i * 11)], [cx, up(133.4 + i * 11)]]} isOpen stroke={RED} width={2.6} cap="butt" />)}
      <circle cx={f(cx)} cy={f(up(159))} r="2.4" fill={blend(lamp(t, 62), RED_D, "#FF5A60")} stroke={INK} strokeWidth="1.3" />
      <Turned cx={cx} profile={[[2.7, up(TOWER.ball - 10)], [3.5, up(66)], [4.6, up(28)], [6.4, up(8)], [9.4, up(0)]]} flat={0.24} fill={CONCRETE} dark={CONCRETE_D} light={CONCRETE_L} line={3.2} />
      <Turned cx={cx} profile={ball} flat={0.2} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={3.2}>
        {/* ring of windows and the facets of the steel skin */}
        <Line dots={[...Array.from({ length: 17 }, (_, i): Dot => { const a = ((-80 + i * 10) * Math.PI) / 180; return [cx + Math.sin(a) * 12.1, up(114.4) + Math.cos(a) * 12.1 * 0.2]; }), ...Array.from({ length: 17 }, (_, i): Dot => { const a = ((80 - i * 10) * Math.PI) / 180; return [cx + Math.sin(a) * 12.2, up(110.6) + Math.cos(a) * 12.2 * 0.2]; })]} fill={INK} />
        {[-64, -43, -22, 0, 22, 43, 64].map((a, i) => { const s = Math.sin((a * Math.PI) / 180); return <ellipse key={a} cx={f(cx + s * 12)} cy={f(up(112.4) + Math.cos((a * Math.PI) / 180) * 2.4)} rx={f(1.4 * Math.cos((a * Math.PI) / 180) + 0.3)} ry="1.3" fill={blend(lamp(t + i * 22, 132), "#C99A2E", YELLOW_L)} />; })}
        {[118.6, 105.6].map((z) => { const r = 12.2 * Math.sqrt(1 - ((z - 112) / 13) ** 2); return <Line key={z} dots={Array.from({ length: 15 }, (_, i): Dot => { const a = ((-84 + i * 12) * Math.PI) / 180; return [cx + Math.sin(a) * r, up(z) + Math.cos(a) * r * 0.2]; })} isOpen stroke={STEEL_D} width={0.9} />; })}
        <path d={`M${f(cx - 7.6)} ${f(up(119.4))} Q${f(cx - 5)} ${f(up(123))} ${f(cx - 1.6)} ${f(up(123.6))}`} fill="none" stroke={PAPER} strokeWidth="1.9" strokeLinecap="round" />
      </Turned>
    </>
  );
};

/* the railway behind the gate */
const RAIL = { y0: 27, y1: 38, high: 15, from: -92, to: 86 };
const CAR = 35;
const Train = ({ x }: { x: number }) => {
  const front = frontWall(at, RAIL.y0 + 1.6);
  return (
    <>
      {[0, 1].map((c) => {
        const x0 = x + c * (CAR + 1.4);
        return (
          <g key={c}>
            <Block on={at} at={[x0, RAIL.y0 + 1.6, RAIL.high + 1.4]} size={[CAR, 8, 15]} tones={{ ...tonesOf(YELLOW, YELLOW_D, "#8D97A8"), right: YELLOW_D }} line={2.8} inner={1} />
            <Line dots={rect(front, x0 + 0.4, RAIL.high + 1.8, x0 + CAR - 0.4, RAIL.high + 6.4)} fill={RED} />
            {[2, 8.4, 19, 25.4].map((u) => <Line key={u} dots={rect(front, x0 + u, RAIL.high + 8, x0 + u + 5.2, RAIL.high + 13.4)} fill={GLASS} stroke={INK} width={0.9} />)}
            <Line dots={rect(front, x0 + 14.4, RAIL.high + 2.2, x0 + 18.2, RAIL.high + 13.8)} fill={YELLOW} stroke={INK} width={0.9} /><Line dots={[front(x0 + 16.3, RAIL.high + 2.2), front(x0 + 16.3, RAIL.high + 13.8)]} isOpen stroke={INK} width={0.8} /><Line dots={rect(front, x0 + 31.6, RAIL.high + 7, x0 + 33.8, RAIL.high + 13)} fill={GLASS} stroke={INK} width={0.8} />
            <Line dots={[front(x0 + 1, RAIL.high + 15.4), front(x0 + CAR - 2, RAIL.high + 15.4)]} isOpen stroke={YELLOW_L} width={0.9} />
          </g>
        );
      })}
      <Line dots={rect(sideWall(at, x + CAR * 2 + 1.5), RAIL.y0 + 3, RAIL.high + 7, RAIL.y0 + 8.2, RAIL.high + 13.4)} fill={BLUE_D} stroke={INK} width={0.8} />
    </>
  );
};
const Viaduct = () => {
  const front = frontWall(at, RAIL.y0);
  return (
    <>
      <Block on={at} at={[RAIL.from, RAIL.y0, 0]} size={[RAIL.to - RAIL.from, RAIL.y1 - RAIL.y0, RAIL.high]} tones={{ ...brick, top: "#9AA4B4" }} line={3.2} inner={1.2} />
      {Array.from({ length: 9 }, (_, i) => RAIL.from + 9 + i * 19.4).map((x) => <Line key={x} dots={[front(x - 6.4, 0), ...Array.from({ length: 11 }, (_, k) => { const a = Math.PI - (k * Math.PI) / 10; return front(x + Math.cos(a) * 6.4, 4.4 + Math.sin(a) * 6.4); }), front(x + 6.4, 0)]} fill="#5A2219" stroke={INK} width={1.2} />)}
      <Line dots={rect(front, RAIL.from + 0.6, 12.8, RAIL.to - 0.6, 14.6)} fill={BRICK_L} /><Line dots={[front(RAIL.from, 12.6), front(RAIL.to, 12.6)]} isOpen stroke={INK} width={0.9} />
      {[29.6, 35].map((y) => <Line key={y} dots={[at(RAIL.from + 1, y, RAIL.high), at(RAIL.to - 1, y, RAIL.high)]} isOpen stroke="#4C5463" width={0.9} />)}
    </>
  );
};

export const BerlinObject: Draw = ({ t }) => {
  const [tower, line, lodges, beam, horses] = [soft(t, 0, 32), soft(t, 0, 18), soft(t, 8, 28), soft(t, 22, 44), soft(t, 38, 56)];
  const front = frontWall(at, -4);
  const [quadX, quadY] = at(MIDDLE, 9, TOP);
  const ride = -90 + toAndFro(t - 24, 170) * 103;
  const gleam = soft((t - 70) % 190, 0, 70);
  return (
    <>
      <Cloud t={t} x={34} y={34} size={0.84} /><Cloud t={t + 50} x={118} y={22} size={0.6} pace={76} />
      <Bird t={t} x={76} y={26} /><Bird t={t + 9} x={90} y={34} size={0.8} />
      <PlateBase on={at} box={[-92, -26, 86, 44]} top="#D8DCE4" front="#AEB6C4" right="#7F899A">
        {/* paving in front of the gate, lawn on both sides behind it */}
        {[-16, -6].map((y) => <Line key={y} dots={[at(-91, y, 0), at(85, y, 0)]} isOpen stroke="#B9C0CD" width={1} />)}{Array.from({ length: 11 }, (_, i) => -80 + i * 16).map((x) => <Line key={x} dots={[at(x, -25.4, 0), at(x + 3, 20, 0)]} isOpen stroke="#B9C0CD" width={1} />)}
        <Line dots={[at(-91, 21, 0), at(85, 21, 0), at(85, 43, 0), at(-91, 43, 0)]} fill="#8CCB9C" />
      </PlateBase>

      <g {...growUp(tower, at(TOWER.x, TOWER.y, 0)[1])}><TvTower t={t} /></g>
      <g {...growUp(line, at(0, RAIL.y0, 0)[1])}><Viaduct /></g>
      {line > 0.9 && <g {...growUp(soft(t, 16, 28), at(0, RAIL.y0, RAIL.high)[1])}><Train x={ride} /></g>}

      <g {...growUp(lodges, at(-80, -6, 0)[1])}><Lodge x={-91} /></g>

      {/* the gate: steps, six walls with a column before and behind, beam and frieze */}
      <Line dots={[at(-70, -8, 0), at(48, -8, 0), at(54, 26, 0), at(-64, 26, 0)]} fill={INK} opacity={0.14} />
      <g {...growUp(soft(t, 0, 12), at(MIDDLE, 0, 0)[1])}>{[0, 1].map((k) => <Block key={k} on={at} at={[-68 + k * 1.6, -6 + k * 1.6, k * 1.3]} size={[112 - k * 3.2, 32 - k * 3.2, 1.3]} tones={stone} line={2.6} inner={0.8} />)}</g>
      {COLUMNS.map((x, i) => {
        const p = soft(t, 4 + i * 2.6, 24 + i * 2.6);
        return p > 0.01 && (
          <g key={x} {...growUp(p, at(x, 0, FLOOR)[1])}>
            <Block on={at} at={[x - 2.6, 4, FLOOR]} size={[5.2, 18, BEAM - FLOOR]} tones={{ ...stone, front: "#C9AF80", right: "#B39662" }} line={2.4} inner={0.9} />
            {[14, 27, 40].map((z) => <Line key={z} dots={[at(x + 2.6, 5, z), at(x + 2.6, 21, z)]} isOpen stroke="#94794C" width={0.8} />)}
            <Column x={x} y={0} z0={FLOOR} z1={SHAFT} r={4.4} />
          </g>
        );
      })}
      {t > 20 && (
        <g {...growFrom(soft(t, 20, 34), at(MIDDLE, 9, 74)[0], at(MIDDLE, 9, 74)[1])}><g transform={`translate(0 ${f((1 - beam) * -15)})`}>
          <Block on={at} at={[-65, -4, BEAM]} size={[112 - 6, 28, CORNICE - BEAM]} tones={stone} line={3.4} inner={1.2} />
          <Line dots={[front(-65, 63.4), front(41, 63.4)]} isOpen stroke={INK} width={0.9} /><Line dots={[at(41, -4, 63.4), at(41, 24, 63.4)]} isOpen stroke={INK} width={0.9} />
          {/* frieze: blocks with grooves, a relief between them */}
          {Array.from({ length: 12 }, (_, i) => -62.6 + i * 9.1).map((x, i) => (
            <React.Fragment key={x}>
              <Line dots={rect(front, x, 64.2, x + 3.4, 71.4)} fill={STONE_L} stroke={INK} width={0.8} />{[1.1, 2.3].map((u) => <Line key={u} dots={[front(x + u, 65), front(x + u, 70.6)]} isOpen stroke={STONE_D} width={0.7} />)}
              {i < 11 && <><Line dots={rect(front, x + 4.4, 65, x + 8.1, 70.8)} fill={STONE_D} opacity={0.75} /><Line dots={[front(x + 5, 65.8), front(x + 6.2, 69.6), front(x + 7.4, 66.4)]} isOpen stroke={STONE_L} width={0.9} /></>}
              <Line dots={rect(front, x + 0.2, 62.2, x + 3.2, 63.2)} fill={STONE_D} />
            </React.Fragment>
          ))}
          {[-1.6, 6.6, 14.8].map((y) => <Line key={y} dots={rect(sideWall(at, 41), y, 64.2, y + 3.4, 71.4)} fill={STONE} stroke={INK} width={0.7} />)}
          <Block on={at} at={[-68, -7, CORNICE]} size={[112, 34, 3.8]} tones={stone} line={3} inner={1} />
          <Block on={at} at={[-54, -1, ATTIC]} size={[84, 22, 9]} tones={stone} line={3} inner={1} />
          <Line dots={rect(frontWall(at, -1), -27, ATTIC + 2, 3, ATTIC + 7.4)} fill={STONE_D} stroke={INK} width={0.9} />{[0, 1, 2, 3].map((i) => <Line key={i} dots={[at(-23 + i * 6.6, -1, ATTIC + 3), at(-20.6 + i * 6.6, -1, ATTIC + 6.4), at(-18 + i * 6.6, -1, ATTIC + 3.4)]} isOpen stroke={STONE_L} width={1.1} />)}{[-46, -36, 12, 22].map((x) => <Line key={x} dots={rect(frontWall(at, -1), x - 3, ATTIC + 2.4, x + 3, ATTIC + 7)} stroke={STONE_D} width={1.1} />)}
          <Block on={at} at={[-42, 1, ATTIC + 9]} size={[60, 18, 2.8]} tones={stone} line={2.6} inner={0.9} /><Block on={at} at={[-36, 3, ATTIC + 11.8]} size={[48, 14, TOP - ATTIC - 11.8]} tones={stone} line={2.6} inner={0.9} />
          {/* a light that passes over the beam now and then */}
          {gleam > 0.02 && gleam < 0.98 && (() => { const x = -76 + gleam * 122; const [a, b] = [Math.max(-64.4, x), Math.min(40.4, x + 9)]; return b > a && <Line dots={[front(a, 58), front(b, 58), front(Math.min(40.4, b + 3), 72.2), front(Math.min(40.4, a + 3), 72.2)]} fill={PAPER} opacity={0.42 * Math.sin(Math.PI * gleam)} />; })()}
        </g></g>
      )}
      {horses > 0 && <g {...growFrom(horses, quadX, quadY)}><g transform={`translate(${f(quadX)} ${f(quadY)}) scale(0.94)`}><Quadriga t={t} /></g></g>}
      <g {...growUp(lodges, at(56, -6, 0)[1])}><Lodge x={49} /></g>
      {[[-60, -17, 0.9], [80, -19, 0.86], [36, -20, 0.8]].map(([x, y, size], i) => <g key={x} {...growFrom(soft(t, 18 + i * 4, 34 + i * 4), ...at(x, y, 0))}><RoundTree at={at(x, y, 0)} t={t} size={size} tones={[GREEN, GREEN_D, "#7ED6A3"]} /></g>)}
    </>
  );
};
