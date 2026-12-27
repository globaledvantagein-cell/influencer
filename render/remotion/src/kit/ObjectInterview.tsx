import React from "react";
import { blend, during, soft } from "./calm";
import { swell } from "./motion";
import { BLUE, BLUE_D, BLUE_L, type Draw, GREEN, GREEN_D, GREY, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, reach } from "./objectStyle";
import { type Dot, createTurn, ring } from "./paperShapes";
import { Block, Disc, Floor, Line, Mark, Patch, Slab, Tube, Turned } from "./SolidParts";
import { type Ring, type Space, arcDots, curveDots, floorView, turnedDots } from "./solidShapes";
import { Bubble, bubbleDots } from "./SpeechBubble";

/**
 * Interview: two chairs at a table. The CV slides across on its clipboard, a pen checks its lines one by one, the speech
 * bubbles over the two chairs answer each other, and in the end comes a big green tick.
 */
const [STEEL, STEEL_L] = ["#C6CDD9", "#F4F6FA"];
const [WOOD, WOOD_D, WOOD_L] = ["#C98F55", "#8F5C2C", "#EBC08D"];
const f = (n: number) => n.toFixed(2);

/* ---------------------------------------------------------------- cantilever chair: u = forwards, v = across, z = up */
const FRAME: [u: number, z: number][] = [[-15, 1.4], [13, 1.4], [16, 4], [16, 26], [13, 29.4], [-11, 29.4], [-15, 32], [-19, 74]];
const HALF = 13.5;
type ChairColours = { fill: string; dark: string; light: string };
/** The chair stands at (x, y); `side` 1 looks to the right and a little to us, -1 to the left. `lean` moves the back, which springs on its steel tube. */
const Chair: React.FC<ChairColours & { x: number; y: number; side: 1 | -1; lean: number }> = ({ x, y, side, lean, fill, dark, light }) => {
  const [c, s] = [Math.cos(0.62), Math.sin(0.62)];
  const spring = (u: number, z: number) => u - lean * (Math.max(0, z - 26) / 48) ** 1.3;
  const on: Space = (u, v, z = 0) => { const w = spring(u, z); return floorView(x + side * w * c + v * s, y - w * s + side * v * c, z); };
  const tube = (v: number) => <Tube dots={curveDots(FRAME.map(([u, z]) => on(u, v, z)), 5)} fill={STEEL} light={STEEL_L} width={2.1} line={1.5} />;
  const back: Space = (u, v, z = 0) => on(u - (z - 40) * 0.09, v, z);
  const tones = { top: light, bottom: dark, front: fill, back: dark, left: fill, right: dark };
  const seam = (z: number) => <Line dots={[back(-12.6, -HALF + 1.5, z), back(-12.6, HALF - 1.5, z)]} isOpen stroke={dark} width={1.2} />;
  const [near, far] = side > 0 ? [-HALF, HALF] : [HALF, -HALF];
  return (
    <>
      <Line dots={[on(-15, near, 0), on(15, near, 0), on(17, far, 0), on(-15, far, 0)]} fill={INK} opacity={0.2} />
      {tube(far)}
      <Line dots={[on(-15, -HALF, 1.4), on(-15, HALF, 1.4)]} isOpen stroke={INK} width={5} /><Line dots={[on(-15, -HALF, 1.4), on(-15, HALF, 1.4)]} isOpen stroke={STEEL} width={2.1} />
      <Block on={on} at={[-14, -HALF, 29]} size={[31, HALF * 2, 5]} tones={{ ...tones, front: fill, right: side > 0 ? fill : dark, left: dark }} line={3.8} inner={1.4} />
      <Line dots={[on(-9, -HALF + 3, 34), on(13, -HALF + 3, 34), on(13, HALF - 3, 34), on(-9, HALF - 3, 34)]} stroke={fill} width={1.3} />
      <Block on={back} at={[-17, -HALF, 40]} size={[4.4, HALF * 2, 34]} tones={{ ...tones, right: fill, front: dark, back: dark, left: dark, top: light }} line={3.8} inner={1.4}>
        {() => <>{seam(51.5)}{seam(63)}<Line dots={[back(-12.6, -HALF + 3, 70), back(-12.6, HALF - 3, 70)]} isOpen stroke={light} width={1.6} />{[57, 68].flatMap((z) => [-5, 5].map((v) => { const [px, py] = back(-12.6, v, z - 11.4); return <circle key={`${z}${v}`} cx={px} cy={py} r="0.9" fill={INK} />; }))}</>}
      </Block>
      {tube(near)}
      {/* arm rest on the near side */}
      <Tube dots={curveDots([on(-16, near, 48), on(-6, near, 50), on(8, near, 49), on(11, near, 45), on(11, near, 32)], 6)} fill="#3B414E" width={2.6} line={1.6} />
    </>
  );
};

/* ---------------------------------------------------------------- table with its glasses */
const TUMBLER: Ring[] = [[5.6, -15], [4.7, 0]];
const Glass = ({ t, x, y }: { t: number; x: number; y: number }) => {
  const [gx, gy] = floorView(x, y, 42);
  const level = -9.4 + Math.sin(t / 26 + x) * 0.25;
  const at = (z: number): Ring => [5.6 - ((z + 15) / 15) * 0.9 - 0.8, z];
  return (
    <g transform={`translate(${f(gx)} ${f(gy)})`}>
      <Line dots={arcDots(1.4, [6.4, 0.6], 0.36)} fill={INK} opacity={0.2} /><Line dots={turnedDots(0, TUMBLER, 0.36)} fill="#E6F0FA" /><Line dots={arcDots(0, TUMBLER[0], 0.36)} fill="#F6FAFE" />
      <Line dots={turnedDots(0, [at(level), at(-0.6)], 0.36)} fill="#8DBFF2" /><Line dots={arcDots(0, at(level), 0.36)} fill="#C4E0FA" stroke={INK} width={0.8} />
      <Line dots={turnedDots(0, [[5, -13], [4.4, -1.4]], 0.36, -58, -36)} fill={PAPER} opacity={0.8} />
      <Line dots={turnedDots(0, TUMBLER, 0.36)} stroke={INK} width={2.2} /><Line dots={arcDots(0, TUMBLER[0], 0.36)} stroke={INK} width={1.5} />
    </g>
  );
};
const TABLE_TOP: Dot[] = Array.from({ length: 56 }, (_, i) => { const a = (i * Math.PI) / 28; const [c, s] = [Math.cos(a), Math.sin(a)]; return [Math.sign(c) * Math.abs(c) ** 0.6 * 43, 27 + Math.sign(s) * Math.abs(s) ** 0.6 * 19]; });
const Table = () => {
  const [px, py] = floorView(0, 27, 0);
  const level = (z: number) => TABLE_TOP.map(([x, y]) => floorView(x, y, z));
  return (
    <>
      <Line dots={TABLE_TOP.map(([x, y]) => floorView(x * 0.9 + 6, y * 0.9 + 2, 0))} fill={INK} opacity={0.16} />
      <g transform={`translate(${f(px)} ${f(py)})`}><Turned cx={0} profile={[[4.4, -34], [4.4, -5], [6, -3], [20, -0.6], [21, 1.2]]} flat={0.4} fill={STEEL} dark="#8790A0" light={STEEL_L} line={3.2} /></g>
      <Line dots={level(38)} fill={WOOD_D} stroke={INK} width={4.6} /><Line dots={level(42)} fill={WOOD_D} stroke={INK} width={4.6} />
      {[38.6, 39.4, 40.4].map((z) => <Line key={z} dots={level(z)} fill={WOOD_D} />)}
      <Line dots={level(42)} fill={WOOD} stroke={INK} width={1.6} />
      {[[14, -30, 6], [20, -38, -14], [27, 8, 38], [35, -36, 2], [41, -10, 30]].map(([y, x0, x1]) => <Line key={y} dots={[floorView(x0, y, 42), floorView(x1, y + 0.6, 42)]} isOpen stroke={WOOD_L} width={1.4} />)}
    </>
  );
};

const ASK = bubbleDots(28, 15, 1, 9);
const ANSWER = bubbleDots(28, 15, -1, 9);
const SHEET: Dot[] = [[-26, -33], [16, -33], [26, -23], [26, 36], [-26, 36]];
const TICK: Dot[] = [[-10, 0.6], [-3, 8], [11, -8.4]];

export const InterviewObject: Draw = ({ t }) => {
  const cv = reach(t, [14, 34], [0, 1]);
  const LOOP = 176;
  const c = t < 36 ? -1 : (t - 36) % LOOP;
  const done = Math.floor(Math.max(0, t - 36) / LOOP) > 0;
  const check = (i: number) => (done ? 1 : c < 0 ? 0 : reach(c, [8 + i * 18, 20 + i * 18], [0, 1]));
  const hop = (i: number) => reach(c, [18 + i * 18, 28 + i * 18], [0, 1]);
  const TURN = 44;
  const yes = during(c, 80, 170, 24, 24);
  const local = Math.max(0, c) % TURN;
  const isTalking = c >= 0 && c < TURN * 2;
  const isLeft = c < TURN;
  const come = reach(t, [22, 42], [0, 1]);
  const hops = hop(0) + hop(1) + hop(2);
  const ticked = check(0) + check(1) + check(2) + check(3);
  const board = createTurn({ at: [100 - (1 - cv) * 34, 97.5 - Math.sin(cv * Math.PI) * 6], yaw: -9 + (1 - cv) * -26 + Math.sin(t / 34) * 1.6, pitch: 7, far: 520 });
  const row = (i: number) => -7 + i * 10.6;
  const pen = board(-21 + (ticked - hops) * 7 + (1 - come) * 44, row(0) + 1 + hops * 10.6 + (1 - come) * 26, 4 + (1 - come) * 10);
  const penShown = (done ? 0 : 1) * soft(t, 20, 30) * (1 - soft(c, 78, 92));
  const talk = (x: number, isAsking: boolean) => {
    const p = isAsking === isLeft && isTalking ? during(local, 0, TURN, 15, 15) : 0;
    if (p < 0.02) return null;
    const side = isAsking ? 1 : -1;
    const on = createTurn({ at: [x, 44], yaw: side * -12, pitch: 6, far: 420 });
    const tip = on(side * -34, 21);
    return (
      <g transform={`translate(${f(tip[0])} ${f(tip[1])}) scale(${f(0.15 + 0.85 * p)}) translate(${f(-tip[0])} ${f(-tip[1])})`} opacity={soft(p, 0, 0.14)}>
        <Bubble on={on} dots={isAsking ? ASK : ANSWER} fill={isAsking ? BLUE : YELLOW} dark={isAsking ? BLUE_D : YELLOW_D} light={isAsking ? BLUE_L : YELLOW_L} deep={6} line={3.8}>
          {[0, 1, 2].map((i) => <Disc key={i} on={on} cx={-13 + i * 13} cy={-Math.sin(t / 6 - i * 0.9) * 2} r={3.9} fill={PAPER} stroke={INK} width={1.7} />)}
        </Bubble>
      </g>
    );
  };
  const lean = (isAsking: boolean) => (isTalking && isAsking === isLeft ? swell(local / TURN) : 0) * -2.6;
  const [left, right] = [soft(t, 0, 21), soft(t, 4, 25)];
  const stamp = createTurn({ at: [100, 29], yaw: Math.sin(t / 24) * 9, pitch: 6, far: 420 });
  const [bx, by] = floorView(0, 27, 42);
  return (
    <>
      <Floor fill="#BFD0EA" edge="#7F93B4">
        <Line dots={[floorView(-92, 4), floorView(92, 4), floorView(85, 54), floorView(-85, 54)]} stroke="#93AACC" width={1.6} /><Line dots={[floorView(-89, 7), floorView(89, 7), floorView(83, 51), floorView(-83, 51)]} stroke="#DCE6F5" width={1.1} />
      </Floor>
      <g transform={`translate(${f((1 - left) * -16)} 0)`} opacity={soft(t, 0, 7)}><Chair x={-68} y={33} side={1} lean={lean(true)} fill={BLUE} dark={BLUE_D} light={BLUE_L} /></g>
      <g transform={`translate(${f((1 - right) * 16)} 0)`} opacity={soft(t, 4, 11)}><Chair x={68} y={33} side={-1} lean={lean(false)} fill={RED} dark={RED_D} light="#F0797E" /></g>
      <g opacity={soft(t, 0, 7)}><Table /><Glass t={t} x={-33} y={26} /><Glass t={t} x={33} y={26} /></g>

      {/* clipboard on its little stand */}
      <g opacity={soft(t, 12, 18)}>
        <Slab on={board} dots={[[-30, -38], [30, -38], [30, 40], [-30, 40]]} back={-4} front={0} fill={WOOD} dark={WOOD_D} light={WOOD_L} line={2.9}>
          <Mark on={board} dots={[[-24, -31], [28, -31], [28, 38], [-24, 38]]} isClosed fill={WOOD_D} />
          <Mark on={board} dots={[[-25, -32], [27, -31], [26, 37], [-26, 36]]} isClosed fill={PAPER_D} stroke={INK} width={1.4} />
          <Mark on={board} z={0.8} dots={SHEET} isClosed fill={PAPER} stroke={INK} width={2} /><Mark on={board} z={0.8} dots={[[16, -33], [16, -23], [26, -23]]} isClosed fill={PAPER_D} stroke={INK} width={1.5} />
          {/* head of the CV: a sign instead of a portrait, the name, two lines */}
          <Patch on={board} z={0.8} box={[-22, -28, -8, -13]} round={1.6} fill="#CFE0F8" stroke={INK} width={1.6} /><Patch on={board} z={0.8} box={[-19.6, -21.8, -10.4, -15.6]} round={1} fill={BLUE} stroke={INK} width={1.1} /><Mark on={board} z={0.8} dots={[[-17, -22], [-17, -24.4], [-13, -24.4], [-13, -22]]} stroke={INK} width={1.2} /><Mark on={board} z={0.8} dots={[[-19.6, -18.8], [-10.4, -18.8]]} stroke={INK} width={0.9} />
          <Mark on={board} z={0.8} dots={[[-3, -26], [11, -26]]} stroke={INK} width={3} /><Mark on={board} z={0.8} dots={[[-3, -20], [20, -20]]} stroke={GREY} width={2} /><Mark on={board} z={0.8} dots={[[-3, -15], [14, -15]]} stroke={GREY} width={2} />
          {[0, 1, 2, 3].map((i) => {
            const p = check(i);
            return (
              <g key={i}>
                <Patch on={board} z={0.8} box={[-22, row(i) - 3.6, -14.8, row(i) + 3.6]} round={1.4} fill={blend(p, PAPER, GREEN)} stroke={INK} width={1.5} />
                {p > 0.05 && <Mark on={board} z={0.8} dots={[[-20.6, row(i)], [-18.8, row(i) + 1.9], [-18.8 + 3 * p, row(i) + 1.9 - 4 * p]]} stroke={PAPER} width={1.6} />}
                <Mark on={board} z={0.8} dots={[[-9.4, row(i) - 1.4], [[20, 13, 18, 8][i], row(i) - 1.4]]} stroke={blend(p, GREY, INK)} width={2.6} />
                {i < 3 && <Mark on={board} z={0.8} dots={[[-9.4, row(i) + 3.2], [[8, 16, 4][i], row(i) + 3.2]]} stroke={PAPER_D} width={1.7} />}
              </g>
            );
          })}
          {/* clip of spring steel */}
          <Patch on={board} z={3} box={[-11, -40.6, 11, -34]} round={1.6} fill={STEEL} stroke={INK} width={2} /><Mark on={board} z={3} dots={[[-6, -40.4], [-4.6, -45], [4.6, -45], [6, -40.4]]} isClosed fill={STEEL} stroke={INK} width={2} /><Disc on={board} z={3} cx={0} cy={-42.4} r={1.5} fill={INK} /><Mark on={board} z={3} dots={[[-9, -38.8], [5, -38.8]]} stroke={STEEL_L} width={1.3} />
        </Slab>
        {/* the lip of the stand holds it in front */}
        <g transform={`translate(${f((1 - cv) * -34)} 0)`}><path d={`M${f(bx - 27)} ${f(by - 0.6)} H${f(bx + 27)} L${f(bx + 29)} ${f(by + 5)} H${f(bx - 29)} Z`} fill="#3B414E" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" /><path d={`M${f(bx - 24)} ${f(by + 1)} H${f(bx + 12)}`} stroke="#8790A0" strokeWidth="1.2" strokeLinecap="round" /></g>
      </g>
      {penShown > 0.01 && (
        <g transform={`translate(${f(pen[0])} ${f(pen[1])}) rotate(34)`} opacity={penShown} strokeLinejoin="round">
          <path d="M0 0 L-1.4 -3.6 H1.4 Z" fill={STEEL} stroke={INK} strokeWidth="1.6" /><path d="M-1.4 -3.4 L-3.4 -10 H3.4 L1.4 -3.4 Z" fill={STEEL} stroke={INK} strokeWidth="2" /><path d="M-3.4 -10 H3.4 V-36 H-3.4 Z" fill={YELLOW} stroke={INK} strokeWidth="2.6" /><path d="M1 -11.2 H2.4 V-35 H1 Z" fill={YELLOW_D} /><path d="M-1.6 -12 V-24" stroke={YELLOW_L} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M-3.4 -24 H3.4" stroke={INK} strokeWidth="1.4" /><path d="M-2 -36 V-39.4 H2 V-36 Z" fill={STEEL} stroke={INK} strokeWidth="1.8" /><path d="M3.4 -34.6 H6 V-22" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
      {talk(48, true)}{talk(152, false)}
      {yes > 0.02 && (
        <g transform={`translate(100 29) scale(${f(0.15 + 0.85 * yes)}) translate(-100 -29)`} opacity={soft(yes, 0, 0.14)}>
          {[0, 1, 2, 6, 7].map((i) => <path key={i} d={`M0 -27 V${f(-31 - Math.sin(t / 14 + i) * 1.4)}`} stroke={YELLOW} strokeWidth="4" strokeLinecap="round" transform={`translate(100 32) rotate(${i * 45})`} />)}
          <Slab on={stamp} dots={ring(0, 0, 21.5, 44)} back={-6} front={0} fill={GREEN} dark={GREEN_D} light="#8EDBAF" face={GREEN} line={2.9}>
            <Mark on={stamp} dots={ring(0, 0, 19.4, 40)} isClosed stroke={PAPER} width={1.5} /><Mark on={stamp} dots={ring(0, 0, 16, 40).slice(22, 31)} stroke="#8EDBAF" width={2} />
            {(() => { const p = soft(c, 90, 112); const end: Dot = p < 0.4 ? [TICK[0][0] + (TICK[1][0] - TICK[0][0]) * (p / 0.4), TICK[0][1] + (TICK[1][1] - TICK[0][1]) * (p / 0.4)] : [TICK[1][0] + (TICK[2][0] - TICK[1][0]) * ((p - 0.4) / 0.6), TICK[1][1] + (TICK[2][1] - TICK[1][1]) * ((p - 0.4) / 0.6)]; const dots = p < 0.4 ? [TICK[0], end] : [TICK[0], TICK[1], end]; return p > 0.02 && <><Mark on={stamp} dots={dots} stroke={INK} width={8.4} /><Mark on={stamp} dots={dots} stroke={PAPER} width={5} /></>; })()}
          </Slab>
        </g>
      )}
    </>
  );
};
