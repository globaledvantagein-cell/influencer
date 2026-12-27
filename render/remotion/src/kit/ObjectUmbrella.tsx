import React from "react";
import { blend, loop, puff, soft } from "./calm";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, RED_D, SKY, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { type Dot, createTurn, linePath, ring, roundRect } from "./paperShapes";
import { Box, Floor, Line, Slab, Tube } from "./SolidParts";
import { curveDots, floorView } from "./solidShapes";

/**
 * Umbrella (insurance): the runner slides up the shaft, its stretchers push the eight ribs out and the cloth between them
 * gets tight. Then it rains: drops burst on the cloth, run down between the ribs and fall from the tips into the puddles,
 * while the house and the insurance card below stay dry. Ribs, stretchers and cloth are points in space, so every moment
 * of the opening is a true one.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#8790A0", "#F4F6FA"];
const [WOOD, WOOD_D, WOOD_L] = ["#A9683A", "#6E3F1E", "#D9A06B"];
const [NIGHT, NIGHT_L] = ["#12306E", "#1D4694"];
const f = (n: number) => n.toFixed(2);

/* ---------------------------------------------------------------- the frame */
const TOP_Y = -106; // where the ribs meet, in space (0 = the grip)
const PARTS = 24;
const RIBS = 8;
const LONG = 101;
/** A rib from the crown to its tip, closed (0) to open (1): [distance from the shaft, height]. */
const ribAt = (open: number): Dot[] => {
  const dots: Dot[] = [[1.6, TOP_Y]];
  for (let i = 1; i <= PARTS; i++) {
    const p = (i - 0.5) / PARTS;
    const lean = ((3 + open * (74 - 3 - 50 * p ** 1.4)) * Math.PI) / 180; // away from the shaft
    const [r, y] = dots[i - 1];
    dots.push([r + (Math.sin(lean) * LONG) / PARTS, y + (Math.cos(lean) * LONG) / PARTS]);
  }
  return dots;
};
const angleOf = (k: number) => ((k + 0.5) * 2 * Math.PI) / RIBS;
const on = createTurn({ at: [100, 134], pitch: -5, far: 700 });

type Frame = { rib: (k: number, s: number) => Dot; cloth: (k: number, s: number, u: number) => Dot };
const createFrame = (open: number): Frame => {
  const dots = ribAt(open);
  const spot = (s: number): Dot => { const i = Math.min(PARTS - 1, Math.floor(s * PARTS)); const p = s * PARTS - i; return [dots[i][0] + (dots[i + 1][0] - dots[i][0]) * p, dots[i][1] + (dots[i + 1][1] - dots[i][1]) * p]; };
  const inSpace = (k: number, s: number): [number, number, number] => { const [r, y] = spot(s); const a = angleOf(k); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  return {
    rib: (k, s) => on(...inSpace(k, s)),
    // between two ribs the cloth is stretched straight; its hem is cut in a shallow bow
    cloth: (k, s, u) => { const [a, b] = [inSpace(k, s), inSpace(k + 1, s)]; return on(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u); },
  };
};
const hemAt = (u: number) => 1 - 0.115 * 4 * u * (1 - u);
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);
/** A field of the cloth between two shares of its width and two of its length (1 = the hem). */
const fieldOf = ({ cloth }: Frame, k: number, u0: number, u1: number, s0: number, s1: number): Dot[] => [
  ...steps(16).map((p) => cloth(k, (s0 + (s1 - s0) * p) * hemAt(u0), u0)), ...steps(8).slice(1).map((p) => { const u = u0 + (u1 - u0) * p; return cloth(k, s1 * hemAt(u), u); }),
  ...steps(16).reverse().slice(1).map((p) => cloth(k, (s0 + (s1 - s0) * p) * hemAt(u1), u1)), ...(s0 > 0 ? steps(8).reverse().slice(1, -1).map((p) => { const u = u0 + (u1 - u0) * p; return cloth(k, s0 * hemAt(u), u); }) : []),
];
const areaOf = (dots: Dot[]) => dots.reduce((sum, p, i) => { const q = dots[(i + 1) % dots.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);

/* ---------------------------------------------------------------- what stays dry */
const [HX, HY, HW, HD, HH] = [-70, 14, 38, 24, 23];
const House = ({ lit }: { lit: number }) => {
  const at = (x: number, y: number, z: number) => floorView(HX + x, HY + y, z);
  const wall = (u0: number, v0: number, u1: number, v1: number): Dot[] => [at(u0, 0, v1), at(u1, 0, v1), at(u1, 0, v0), at(u0, 0, v0)];
  const [eaves, ridge] = [HH - 1.4, HH + 17];
  return (
    <>
      <Line dots={[at(-3, -2, 0), at(HW + 10, -2, 0), at(HW + 12, HD, 0), at(0, HD, 0)]} fill={INK} opacity={0.2} />
      <Box on={floorView} at={[HX, HY, 0]} size={[HW, HD, HH]} fill={PAPER} dark={PAPER_D} light={PAPER} line={3.6} />
      <Line dots={wall(HW - 6, 0.6, HW - 0.8, HH)} fill={PAPER_D} />
      <Line dots={wall(0.8, 0.7, HW - 0.8, 3.4)} fill="#AEB8C8" />
      {/* chimney behind the ridge, then the roof with its rows of tiles */}
      <Box on={floorView} at={[HX + HW - 12, HY + HD / 2 + 2, HH + 8]} size={[5.4, 5, 13]} fill={RED} dark={RED_D} light="#F0797E" line={2.6} />
      <Line dots={[at(-3.6, -3, eaves), at(HW + 3.6, -3, eaves), at(HW + 1, HD / 2, ridge), at(-1, HD / 2, ridge)]} fill={RED} stroke={INK} width={3.6} />
      <Line dots={[at(HW - 7, -2.2, eaves + 0.8), at(HW + 2.4, -2.2, eaves + 0.8), at(HW + 0.4, HD / 2, ridge - 0.9), at(HW - 7, HD / 2, ridge - 0.9)]} fill={RED_D} />
      {[0.26, 0.5, 0.75].map((p) => <Line key={p} dots={[at(-3.2 + 2.4 * p, -3 + (HD / 2 + 3) * p, eaves + (ridge - eaves) * p), at(HW + 3.2 - 2.4 * p, -3 + (HD / 2 + 3) * p, eaves + (ridge - eaves) * p)]} isOpen stroke="#7E0F14" width={1} />)}
      {[0, 1, 2, 3].flatMap((row) => Array.from({ length: 7 }, (_, i) => { const [p, q] = [row * 0.25 + 0.03, row * 0.25 + 0.22]; const x = 0.4 + i * 6 + (row % 2) * 3; return x < HW + 0.5 && <Line key={`${row}${i}`} dots={[at(x, -3 + (HD / 2 + 3) * p, eaves + (ridge - eaves) * p), at(x, -3 + (HD / 2 + 3) * q, eaves + (ridge - eaves) * q)]} isOpen stroke="#7E0F14" width={0.8} />; }))}
      <Line dots={[at(-1.6, HD / 2, ridge - 0.4), at(HW + 1.6, HD / 2, ridge - 0.4)]} isOpen stroke={INK} width={4.4} /><Line dots={[at(-1.2, HD / 2, ridge - 0.2), at(HW + 1.2, HD / 2, ridge - 0.2)]} isOpen stroke="#F0797E" width={1.7} />
      {/* windows with lamps on, sill with a flower box, door with step */}
      {[4.6, 26].map((x) => <React.Fragment key={x}><Line dots={wall(x, 9.4, x + 8, 18.4)} fill={blend(lit, SKY, YELLOW_L)} stroke={INK} width={1.8} /><Line dots={[at(x + 4, 0, 18.4), at(x + 4, 0, 9.4)]} isOpen stroke={INK} width={1} /><Line dots={[at(x, 0, 14.4), at(x + 8, 0, 14.4)]} isOpen stroke={INK} width={1} /><Line dots={wall(x - 0.6, 6.6, x + 8.6, 9)} fill={WOOD} stroke={INK} width={1.2} />{[1.4, 4, 6.6].map((u, i) => { const [cx, cy] = at(x + u, 0, 10); return <circle key={u} cx={cx} cy={cy} r="1.5" fill={i === 1 ? YELLOW : RED} stroke={INK} strokeWidth="0.7" />; })}</React.Fragment>)}
      <Line dots={wall(15.4, 0.6, 23.4, 17)} fill={BLUE} stroke={INK} width={1.8} /><Line dots={wall(20.6, 1.4, 22.6, 16.2)} fill={BLUE_D} /><Line dots={wall(17.2, 10.4, 20, 14.8)} fill={SKY} stroke={INK} width={0.9} /><circle cx={at(21.8, 0, 7.6)[0]} cy={at(21.8, 0, 7.6)[1]} r="0.9" fill={YELLOW} />
      <Box on={floorView} at={[HX + 13.6, HY - 4, 0]} size={[11.6, 4, 1.8]} fill="#AEB8C8" dark="#8790A0" light={PAPER_D} line={1.8} />
    </>
  );
};

const card = createTurn({ at: [148, 162], yaw: -20, pitch: 9, roll: 3, far: 640 });
const Card = ({ tick }: { tick: number }) => {
  const flat = (dots: Dot[]) => dots.map(([x, y]) => card(x, y, 1));
  const sign: Dot[] = curveDots([[13.6, -11], [18.6, -8.8], [23.4, -8.6], [23, 0], [19.4, 6.4], [13.6, 10], [7.8, 6.4], [4.2, 0], [3.8, -8.6], [8.6, -8.8], [13.6, -11]], 4);
  return (
    <>
      <Line dots={[floorView(20, 6), floorView(82, 4), floorView(86, 18), floorView(28, 18)]} fill={INK} opacity={0.2} />
      <Slab on={card} dots={roundRect(-28, -17, 28, 17, 4, 6)} back={-1} front={1} fill={GREEN} dark={GREEN_D} light="#4CC480" line={3}>
        <Line dots={flat(roundRect(-26.6, -15.6, 26.6, -10.4, [3, 3, 0, 0], 5))} fill={GREEN_D} />
        <Line dots={flat([[-23.4, -13], [-8, -13]])} isOpen stroke={PAPER} width={1.8} />
        <Line dots={flat(roundRect(-23.4, -6.6, -13.4, 1.2, 1.6, 4))} fill={YELLOW} stroke={INK} width={1.2} /><Line dots={flat([[-23.4, -2.7], [-13.4, -2.7]])} isOpen stroke="#8A6108" width={0.7} /><Line dots={flat([[-20, -6.6], [-20, 1.2]])} isOpen stroke="#8A6108" width={0.7} /><Line dots={flat([[-16.8, -6.6], [-16.8, 1.2]])} isOpen stroke="#8A6108" width={0.7} />
        {[[5.6, 19], [9.4, 14], [13, 17]].map(([y, w]) => <Line key={y} dots={flat([[-23.4, y], [-23.4 + w, y]])} isOpen stroke={PAPER} width={1.5} opacity={0.9} />)}
        <Line dots={flat(sign)} fill={PAPER} stroke={INK} width={2} />
        <Line dots={flat(sign.map(([x, y]): Dot => [13.6 + (x - 13.6) * 0.74, y * 0.74 - 0.2]))} fill={BLUE} />
        {tick > 0.02 && <Line dots={flat([[9.6, -0.6], [9.6 + 3 * Math.min(1, tick * 2.4), -0.6 + 3 * Math.min(1, tick * 2.4)], ...(tick > 0.42 ? [[12.6 + (6 * (tick - 0.42)) / 0.58, 2.4 - (7.4 * (tick - 0.42)) / 0.58] as Dot] : [])])} isOpen stroke={PAPER} width={2.6} />}
      </Slab>
    </>
  );
};

/* ---------------------------------------------------------------- water */
/** A drop; it grows and shrinks (`grown` 0 to 1) instead of fading, so it never stands there as a ghost. */
const Drop = ({ x, y, size = 1, grown = 1 }: { x: number; y: number; size?: number; grown?: number }) => grown < 0.05 ? null : <path d="M0 -7 Q4.2 -0.6 3 1.8 A3.3 3.3 0 0 1 -3 1.8 Q-4.2 -0.6 0 -7 Z" fill={BLUE_L} stroke={INK} strokeWidth={1.5 / size} strokeLinejoin="round" transform={`translate(${f(x)} ${f(y)}) scale(${f(size * grown)})`} />;
const PUDDLES = [{ x: -79, y: 8, r: 15 }, { x: 80, y: 40, r: 12 }, { x: 4, y: 7, r: 9 }];
/** Where rain meets the cloth: panel, place along the ribs, place across. */
const HITS: [k: number, s: number, u: number, from: number][] = [[7, 0.5, 0.4, 0], [6, 0.62, 0.6, 31], [0, 0.55, 0.5, 52], [7, 0.72, 0.75, 74], [1, 0.6, 0.35, 18], [6, 0.38, 0.5, 63]];
const EVERY = 84;

export const UmbrellaObject: Draw = ({ t }) => {
  const rise = soft(t, 0, 22);
  const open = soft(t, 9, 39);
  const rain = soft(t, 26, 45);
  const homeIn = soft(t, 18, 38);
  const cardIn = soft(t, 24, 46);
  const gust = Math.sin(t / 26) * 1.5 * soft(t, 34, 70);
  const frame = createFrame(open);
  const fields = Array.from({ length: RIBS }, (_, k) => ({ k, isOutside: areaOf(fieldOf(frame, k, 0, 1, 0, 1)) < 0 }));
  const shaft = (y: number) => on(0, y, 0);
  const runner = TOP_Y + 26 + (1 - open) * 40;
  const field = (k: number) => {
    const across = Math.sin(((k + 1) * 2 * Math.PI) / RIBS); // -1 left, 1 right
    const base = k === 7 ? [YELLOW, YELLOW_D, YELLOW_L] : [BLUE, BLUE_D, BLUE_L];
    const tone = blend(Math.max(0, across) * 0.95, base[0], base[1]);
    const dots = fieldOf(frame, k, 0, 1, 0, 1);
    return (
      <React.Fragment key={k}>
        <Line dots={dots} fill={tone} />
        <Line dots={fieldOf(frame, k, 0.62, 1, 0, 1)} fill={blend(0.45, tone, base[1])} />
        <Line dots={fieldOf(frame, k, 0.86, 1, 0, 1)} fill={base[1]} />
        {across < 0.6 && <Line dots={fieldOf(frame, k, 0.1, 0.22, 0.34, 0.84)} fill={base[2]} opacity={0.85} />}
        <Line dots={fieldOf(frame, k, 0, 1, 0.9, 1)} fill={k === 7 ? BLUE : NIGHT_L} />
        <Line dots={steps(12).map((u) => frame.cloth(k, 0.875 * hemAt(u), u))} isOpen stroke={PAPER} width={0.9} dash="2 1.7" cap="butt" />
        <Line dots={dots} stroke={INK} width={0.8 + 1.6 * open} />
      </React.Fragment>
    );
  };
  const outside = fields.filter(({ isOutside }) => isOutside).sort((a, b) => Math.cos(angleOf(a.k + 0.5)) - Math.cos(angleOf(b.k + 0.5)));
  const inside = fields.filter(({ isOutside }) => !isOutside);
  return (
    <>
      <Floor fill="#C9D2E0" edge="#8790A0">
        {[14, 30, 46].map((y) => <Line key={y} dots={[floorView(-96.6 + y * 0.155, y), floorView(96.6 - y * 0.155, y)]} isOpen stroke="#A9B4C5" width={1.2} />)}
        {[[-60, 0, 14], [-22, 0, 14], [18, 0, 14], [60, 0, 14], [-42, 14, 30], [2, 14, 30], [44, 14, 30], [-64, 30, 46], [-18, 30, 46], [26, 30, 46], [66, 30, 46]].map(([x, a, b]) => <Line key={`${x}${a}`} dots={[floorView(x, a), floorView(x * 0.985, b)]} isOpen stroke="#A9B4C5" width={1.2} />)}
        {/* dry ground under the cloth, puddles with rings outside */}
        <Line dots={ring(0, 27, 74, 40).map(([x, y]) => floorView(x, 27 + (y - 27) * 0.33))} fill="#DDE4EE" opacity={open} />
        {PUDDLES.slice(0, 2).map(({ x, y, r }, i) => { const p = loop(t, 20 + i * 34, 68); const oval = (k: number) => ring(x, y, r * k, 32).map(([u, v]) => floorView(u, y + (v - y) * 0.52)); return <g key={x} opacity={rain}><Line dots={oval(1)} fill={BLUE_L} stroke={INK} width={1.8} /><Line dots={oval(0.8)} fill="#9CC2FA" /><Line dots={oval(0.1 + p * 0.74)} stroke={PAPER} width={1.4} opacity={puff(p)} /></g>; })}
      </Floor>

      {/* rain far behind */}
      {[[14, 0], [188, 57], [24, 84], [178, 24], [7, 42], [194, 98]].map(([x, from], i) => { const p = loop(t + 140, from, 126); return rain > 0 && <Drop key={i} x={x} y={4 + p * (i % 2 ? 158 : 164)} size={i % 3 ? 0.62 : 0.8} grown={rain * Math.min(1, puff(p, 0.5) * 6)} />; })}

      {homeIn > 0 && <g transform={`translate(${f((1 - homeIn) * -26)} 0)`} opacity={soft(homeIn, 0, 0.06)}><House lit={soft(t, 34, 60)} /></g>}

      <g transform={`translate(0 ${f((1 - rise) * 9)}) rotate(${f(gust)} 100 170)`} opacity={soft(t, 0, 8)}>
        {/* the far half: inside of the cloth with its ribs */}
        {inside.map(({ k }) => { const dots = fieldOf(frame, k, 0, 1, 0, 1); return <React.Fragment key={k}><Line dots={dots} fill={k % 2 ? NIGHT : NIGHT_L} stroke={INK} width={2 + 3 * open} /><Line dots={dots} fill={k % 2 ? NIGHT : "#173B80"} /><Line dots={fieldOf(frame, k, 0, 1, 0.92, 1)} fill={k === 3 ? YELLOW_D : NIGHT_L} /></React.Fragment>; })}
        {Array.from({ length: RIBS }, (_, k) => <React.Fragment key={k}><Line dots={steps(10).map((s) => frame.rib(k, 0.08 + s * 0.92))} isOpen stroke={INK} width={2.6} /><Line dots={steps(10).map((s) => frame.rib(k, 0.08 + s * 0.92))} isOpen stroke={STEEL} width={1} /></React.Fragment>)}
        {/* shaft with the spring that holds the runner, stretchers */}
        <Tube dots={[shaft(TOP_Y - 2), shaft(4)]} fill={STEEL} light={STEEL_L} width={3} line={1.9} cap="butt" />
        <Line dots={[[shaft(0)[0] + 1, shaft(TOP_Y)[1]], [shaft(0)[0] + 1, shaft(4)[1]]]} isOpen stroke={STEEL_D} width={0.9} cap="butt" />
        {Array.from({ length: RIBS }, (_, k) => <React.Fragment key={k}><Line dots={[on(0, runner, 0), frame.rib(k, 0.42)]} isOpen stroke={INK} width={2.8} /><Line dots={[on(0, runner, 0), frame.rib(k, 0.42)]} isOpen stroke={STEEL_L} width={1.1} /></React.Fragment>)}
        <path d={`M${f(shaft(runner)[0] - 4.4)} ${f(shaft(runner)[1] - 3)} h8.8 v4 l-1.6 1.6 v7 h-5.6 v-7 l-1.6 -1.6 Z`} fill="#3B414E" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d={`M${f(shaft(runner)[0] - 2.6)} ${f(shaft(runner)[1] - 1)} h3`} stroke={STEEL} strokeWidth="1" strokeLinecap="round" />
        {/* grip: collar, turned wood, the crook */}
        <g transform="translate(100 138)">
          <Tube dots={curveDots([[0, 0], [0, 12], [0, 24], [2.4, 31], [9, 34], [15.6, 31], [18, 24.6], [18, 21]], 8)} fill={WOOD} width={6.2} line={2.3} />
          <Line dots={curveDots([[-1.7, 1], [-1.7, 12], [-1.7, 24], [0.6, 30.6], [4.6, 33.4]], 8)} isOpen stroke={WOOD_L} width={1.6} /><Line dots={curveDots([[1.9, 2], [1.9, 23], [4.4, 29.4], [9, 31.6], [14, 29]], 8)} isOpen stroke={WOOD_D} width={1.3} />
          <path d="M-5 -4 H5 V2.4 Q0 4.2 -5 2.4 Z" fill={YELLOW} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" /><path d="M2.2 -3 H3.9 V1.8 L2.2 2.2 Z" fill={YELLOW_D} /><path d="M-3.4 -2 H0" stroke={YELLOW_L} strokeWidth="1.1" strokeLinecap="round" />
          <circle cx="18" cy="20.6" r="1" fill={WOOD_D} />
        </g>
        {/* the near half: outside of the cloth */}
        <path d={outside.map(({ k }) => linePath(fieldOf(frame, k, 0, 1, 0, 1))).join(" ")} fill={BLUE} stroke={INK} strokeWidth={f(2.6 + 3.8 * open)} strokeLinejoin="round" />
        {outside.map(({ k }) => field(k))}
        {/* little caps on the tips of the ribs */}
        {Array.from({ length: RIBS }, (_, k) => { const [x, y] = frame.rib(k, 1); return <circle key={k} cx={x} cy={y + 0.6} r={1.6 + 1.1 * open} fill={YELLOW} stroke={INK} strokeWidth={1 + 0.6 * open} />; })}
        {/* cap of cloth and the metal tip */}
        <path d={`M${f(shaft(0)[0] - 7)} ${f(on(0, TOP_Y, 0)[1] + 3.6)} Q100 ${f(on(0, TOP_Y, 0)[1] - 5)} ${f(shaft(0)[0] + 7)} ${f(on(0, TOP_Y, 0)[1] + 3.6)} Q100 ${f(on(0, TOP_Y, 0)[1] + 1.4)} ${f(shaft(0)[0] - 7)} ${f(on(0, TOP_Y, 0)[1] + 3.6)} Z`} fill={NIGHT_L} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <path d={`M98 ${f(on(0, TOP_Y, 0)[1] - 1.4)} L98.8 ${f(on(0, TOP_Y, 0)[1] - 13)} Q100 ${f(on(0, TOP_Y, 0)[1] - 15)} 101.2 ${f(on(0, TOP_Y, 0)[1] - 13)} L102 ${f(on(0, TOP_Y, 0)[1] - 1.4)} Z`} fill={YELLOW} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />

        {/* a drop falls, bursts on the cloth, runs down it and leaves over the hem */}
        {rain > 0 && open > 0.99 && HITS.map(([k, s, u, from], i) => {
          const p = loop(t, 40 + from, EVERY);
          if (p <= 0) return null;
          const [hx, hy] = frame.cloth(k, s, u);
          const [fall, burst, run] = [p / 0.3, (p - 0.28) / 0.3, soft(p, 0.36, 0.98)];
          const [rx, ry] = frame.cloth(k, s + (0.86 * hemAt(u) - s) * run, u);
          return (
            <React.Fragment key={i}>
              {fall < 1 && <Drop x={hx} y={hy - 2 - (1 - fall ** 1.5) * Math.min(34, hy - 9)} size={0.72} grown={soft(fall, 0, 0.35)} />}
              {burst > 0 && burst < 1 && [-1, 0, 1].map((side) => <circle key={side} cx={hx + side * (2 + burst * 7)} cy={hy - 2 - Math.sin(Math.PI * burst) * (side ? 5 : 8)} r={1.5 - burst * 0.7} fill={PAPER} stroke={INK} strokeWidth="0.8" />)}
              {run > 0.01 && run < 0.99 && <ellipse cx={rx} cy={ry} rx="1.3" ry="2.2" fill="#CFE0FB" stroke={BLUE_D} strokeWidth="0.6" />}
            </React.Fragment>
          );
        })}
      </g>

      {cardIn > 0 && <g transform={`translate(${f((1 - cardIn) * 26)} 0)`} opacity={soft(cardIn, 0, 0.06)}><Card tick={soft(t, 50, 72)} /></g>}

      {/* drops from the outer tips */}
      {rain > 0 && open > 0.99 && [5, 1].map((k, i) => { const [x, y] = frame.rib(k, 1); const p = loop(t, 52 + i * 41, 88); const fall = Math.max(0, (p - 0.4) / 0.6); return p > 0 && <Drop key={k} x={x} y={y + 4 + Math.min(1, p / 0.4) * 5 + fall ** 2 * (158 - y)} size={0.3 + 0.42 * Math.min(1, p / 0.36)} grown={1 - soft(p, 0.93, 1)} />; })}
    </>
  );
};
