import { blend, during, lamp, loop, puff, roll, soft } from "./calm";
import { swell } from "./motion";
import { BLUE_L, type Draw, GREEN, GREEN_D, INK, PAPER, PAPER_D, RED, YELLOW, YELLOW_D, YELLOW_L } from "./objectStyle";
import { Own } from "./ownIds";
import { type Dot, createView, linePath, ring, roundRect } from "./paperShapes";
import { Block, Disc, Line, Mark, Patch, Slab, Tube, Turned } from "./SolidParts";
import { type Space, createStand, partOf } from "./solidShapes";

/**
 * Developer: a desk at work. Code writes itself line by line and scrolls up without end, the keys go down as it types,
 * the mouse glides, the fan of the tower spins, and a green tick comes up each time the tests pass.
 */
const [NAVY, NAVY_L, NAVY_D] = ["#17264D", "#24386A", "#1C2F5A"];
const [WOOD, WOOD_D, WOOD_L] = ["#C98F55", "#8F5C2C", "#EBC08D"];
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#7C8594", "#F4F6FA"];
const [DARK, DARK_D, DARK_L] = ["#3A3F4B", "#252932", "#5D6575"];
const MINT = "#7ED6A3";
const TINTS = [BLUE_L, YELLOW, MINT, "#FF8A8F", PAPER];
const INDENTS = [0, 7, 14, 14, 7, 0];
const f = (n: number) => n.toFixed(2);

const room = createView({ tilt: 30, far: 640, at: [100, 189] });
const TOP = 43; // height of the desk
const desk: Space = (x, y, z = 0) => room(x, y, TOP + z);
const SCREEN = { left: -61, right: 61, top: -41, bottom: 36 };
const LINE = 10.4; // from one line of code to the next
const monitor = createStand(desk, { x: -17, foot: 44, high: 62, lean: 3 });
const screenPath = linePath(([[-37, SCREEN.top + 11.4], [SCREEN.right, SCREEN.top + 11.4], [SCREEN.right, SCREEN.bottom], [-37, SCREEN.bottom]] as Dot[]).map(([x, y]) => monitor(x, y)));
const partsOf = (n: number) => [11 + ((n * 7) % 12), 15 + ((n * 5) % 15), 9 + ((n * 11) % 13)];
/** Keys of the keyboard: 4 rows, the last with the space bar. */
const KEYS = [0, 1, 2, 3].flatMap((r) => (r < 3 ? Array.from({ length: 12 }, (_, k) => ({ x: -59 + k * 6.3 + r * 0.6, wide: 5.1, r })) : [[-59, 7], [-50.6, 7], [-42.2, 31], [-9.8, 7], [-1.4, 7], [7, 7]].map(([x, wide]) => ({ x, wide, r })))).map(({ x, wide, r }) => ({ x, wide, y: 22.6 - r * 6 }));

const CodeLines = ({ typed }: { typed: number }) => {
  const row = Math.floor(typed);
  const arrived = soft(typed - row, 0, 0.45);
  const up = roll(typed, 4.4, 2) * LINE;
  const at: Space = (x, y) => monitor(x, SCREEN.top + 17 + y - up);
  const lineAt = (row === 0 ? 0 : row - 1 + arrived) * LINE;
  return (
    <>
      <Mark on={at} dots={[[-37, lineAt - 5], [SCREEN.right, lineAt - 5], [SCREEN.right, lineAt + 5], [-37, lineAt + 5]]} isClosed fill={NAVY_L} />
      {Array.from({ length: 10 }, (_, k) => row - 9 + k).filter((n) => n >= 0).map((n) => {
        const p = soft(typed, n, n + 1);
        const parts = partsOf(n);
        const whole = parts.reduce((sum, part) => sum + part, 0);
        const y = n * LINE;
        let x = -25 + INDENTS[n % 6];
        let left = p * whole;
        const end = x + p * (whole + 12) + 3;
        return (
          <g key={n}>
            <Mark on={at} dots={[[-33, y], [-30.6, y]]} stroke="#5A6E9E" width={2.2} opacity={soft(typed, n, n + 0.5)} />
            {parts.map((wide, i) => { const long = Math.min(wide, Math.max(0, left)); left -= wide; const from = x; x += wide + 6; return long > 0.3 && <Mark key={i} on={at} dots={[[from, y], [from + long, y]]} stroke={TINTS[(n * 3 + i) % 5]} width={3.8} />; })}
            {n === row && <Mark on={at} dots={[[end, y - 3.4], [end, y + 3.4]]} stroke={PAPER} width={2} opacity={during(p, 0, 1, 0.2, 0.2)} />}
          </g>
        );
      })}
    </>
  );
};

export const DeveloperObject: Draw = ({ t }) => {
  const typed = Math.max(0, (t - 14) / 15);
  const row = Math.floor(typed);
  const hit = Math.max(0, (t - 14) / 8);
  const up = soft(t, 0, 22);
  /** The monitor comes up out of its stand. */
  const screen: Space = (x, y, z = 0) => { const [px, py] = monitor(x, y, z); const [cx, cy] = monitor(0, 52, 0); return [cx + (px - cx) * (0.3 + 0.7 * up), cy + (py - cy) * (0.3 + 0.7 * up)]; };
  const pass = loop(t, 60, 110) * 110;
  const [tick, stroke] = [during(pass, 0, 74, 20, 22), soft(pass, 10, 30)];
  const towerUp = soft(t, 6, 25);
  const tower: Space = (x, y, z = 0) => desk(x, y, z * towerUp);
  const front: Space = (u, v, w = 0) => tower(56 + u, 12 - w, 76 - v);
  const [mouseX, mouseY] = desk(35 + Math.sin(t / 24) * 4, 12 + Math.sin(t / 37) * 1.6, 1);
  const [mugX, mugY] = desk(-75, 12, 0);
  const tray: Space = (u, v, w = 0) => room(-92 + u, 2 - w, TOP - 6 - v);
  return (
    <>
      {/* desk: shadow, back legs, drawer, front legs, top */}
      <Line dots={[room(-88, 2), room(90, 2), room(84, 58), room(-82, 58)]} fill={INK} opacity={0.14} />
      {[-86, 79].map((x) => <Block key={x} on={room} at={[x, 50, 0]} size={[7, 7, TOP]} tones={{ top: WOOD, front: WOOD_D, left: WOOD_D, right: WOOD_D, back: WOOD_D, bottom: WOOD_D }} line={3} />)}
      <Block on={room} at={[-80, 4, 18]} size={[160, 44, 20]} tones={{ top: WOOD, front: WOOD_D, left: WOOD_D, right: "#754A21", back: WOOD_D, bottom: WOOD_D }} line={3.4} />
      {[[-73, 70], [2, 70]].map(([x, wide]) => <g key={x}><Patch on={(u, v, w = 0) => room(u, 4 - w, 36 - v)} box={[x, 1, x + wide, 15]} round={1.4} fill="#A97039" stroke={INK} width={1.7} /><Mark on={(u, v, w = 0) => room(u, 4 - w, 36 - v)} dots={[[x + 3, 3], [x + wide - 20, 3]]} stroke={WOOD} width={1.2} /><Tube dots={[room(x + wide / 2 - 8, 2, 27), room(x + wide / 2 + 8, 2, 27)]} fill={STEEL} light={STEEL_L} width={2.6} line={1.6} /></g>)}
      {[-89, 81].map((x) => <Block key={x} on={room} at={[x, 2, 0]} size={[8, 8, TOP - 5]} tones={{ top: WOOD_L, front: WOOD, left: WOOD, right: WOOD_D, back: WOOD, bottom: WOOD_D }} line={4} />)}
      <Block on={room} at={[-92, 0, TOP - 6]} size={[184, 60, 6]} tones={{ top: WOOD, front: "#B47B43", left: WOOD, right: WOOD_D, back: WOOD, bottom: WOOD_D }} line={5} />
      <Mark on={tray} dots={[[4, -4.4], [120, -4.4]]} stroke={WOOD_L} width={1.4} />
      {[[-86, 40, 52], [-30, 60, 54], [-88, 50, 30], [22, 40, 32], [-20, 70, 3]].map(([x, long, y]) => <Line key={`${x} ${y}`} dots={[desk(x, y), desk(x + long, y)]} isOpen stroke={WOOD_D} width={1} opacity={0.55} />)}

      {/* foot of the monitor and its shadow */}
      <Line dots={ring(0, 0, 36, 32).map(([u, v]) => desk(-14 + u, 40 + v * 0.42))} fill={INK} opacity={0.18} />
      <Slab on={(x, y, z = 0) => desk(-17 + x, 40 - y, z)} dots={roundRect(-27, -11, 27, 11, 8, 5)} back={0} front={3} fill={STEEL} dark={STEEL_D} light={STEEL_L} line={2.4}><Mark on={(x, y, z = 0) => desk(-17 + x, 40 - y, z)} z={3} dots={[[-22, -7], [10, -7]]} stroke={STEEL_L} width={1.6} /></Slab>
      <Line dots={[desk(-25, 41, 3), desk(-9, 41, 3), monitor(6, 26, -4), monitor(-6, 26, -4)]} fill={STEEL} stroke={INK} width={3.4} /><Line dots={[desk(-13, 41, 4), desk(-10.4, 41, 4), monitor(4.6, 28, -4), monitor(1.6, 28, -4)]} fill={STEEL_D} />

      {/* the monitor */}
      <Slab on={screen} dots={roundRect(-67, -47, 67, 48, 6, 6)} back={-7} front={0} fill={DARK} dark={DARK_D} light={DARK_L} line={3}>
        <Patch on={screen} box={[SCREEN.left - 1, SCREEN.top - 1, SCREEN.right + 1, SCREEN.bottom + 1]} round={2} fill={INK} />
        <Patch on={screen} box={[SCREEN.left, SCREEN.top, SCREEN.right, SCREEN.bottom]} round={1.4} fill={NAVY} />
        <Mark on={screen} dots={[[SCREEN.left, SCREEN.top], [SCREEN.right, SCREEN.top], [SCREEN.right, SCREEN.top + 11], [SCREEN.left, SCREEN.top + 11]]} isClosed fill={NAVY_L} />
        {[RED, YELLOW, GREEN].map((colour, i) => <Disc key={colour} on={screen} cx={-55 + i * 6.6} cy={SCREEN.top + 5.6} r={2} fill={colour} />)}
        <Patch on={screen} box={[-34, SCREEN.top + 2.6, 0, SCREEN.top + 11.2]} round={[2, 2, 0, 0]} fill={NAVY} /><Mark on={screen} dots={[[-29, SCREEN.top + 7], [-12, SCREEN.top + 7]]} stroke={BLUE_L} width={2.2} /><Mark on={screen} dots={[[-7, SCREEN.top + 5.6], [-4, SCREEN.top + 8.6]]} stroke="#7F92BF" width={1} /><Mark on={screen} dots={[[-4, SCREEN.top + 5.6], [-7, SCREEN.top + 8.6]]} stroke="#7F92BF" width={1} /><Mark on={screen} dots={[[7, SCREEN.top + 7], [22, SCREEN.top + 7]]} stroke="#5A6E9E" width={2.2} />
        {/* file tree; the open file lights up */}
        <Mark on={screen} dots={[[SCREEN.left, SCREEN.top + 11], [-37, SCREEN.top + 11], [-37, SCREEN.bottom], [SCREEN.left, SCREEN.bottom]]} isClosed fill={NAVY_D} />
        {[9, 5, 6, 8, 4, 6].map((long, i) => { const y = SCREEN.top + 17 + i * 9.6; const x = i % 3 ? -54 : -58; const lit = i === row % 6 ? soft(typed - row, 0, 0.45) : row > 0 && i === (row - 1) % 6 ? 1 - soft(typed - row, 0, 0.45) : 0; return <g key={i}><Patch on={screen} box={[x, y - 2, x + 4, y + 2]} round={0.8} fill={i % 3 ? BLUE_L : YELLOW} /><Mark on={screen} dots={[[x + 7, y], [x + 7 + long, y]]} stroke={blend(lit, "#5A6E9E", PAPER)} width={2.2} /></g>; })}
        {up > 0.96 && <><Own.clipPath id="developer-code"><path d={screenPath} /></Own.clipPath><Own.g clipPath="url(#developer-code)"><CodeLines typed={typed} /></Own.g></>}
        {/* reflection, brand-free bezel with its lamp */}
        <Mark on={screen} dots={[[-44, SCREEN.bottom], [-6, SCREEN.top], [12, SCREEN.top], [-26, SCREEN.bottom]]} isClosed fill={PAPER} opacity={0.06} />
        <Disc on={screen} cx={0} cy={42.6} r={1.7} fill={blend(lamp(t, 90), MINT, GREEN)} /><Mark on={screen} dots={[[46, 42.6], [50, 42.6]]} stroke={DARK_L} width={1.6} /><Mark on={screen} dots={[[54, 42.6], [58, 42.6]]} stroke={DARK_L} width={1.6} /><Mark on={screen} dots={[[-62, -44.4], [30, -44.4]]} stroke={DARK_L} width={1.4} />
      </Slab>
      {tick > 0.02 && (
        <>
          <Slab on={monitor} dots={ring(55, -38, 15 * tick, 40)} back={2} front={6} fill={GREEN} dark={GREEN_D} light={MINT} line={2.2 * tick}><Mark on={monitor} z={6} dots={ring(55, -38, 11.6 * tick, 32).slice(17, 25)} stroke={MINT} width={1.8} /></Slab>
          {stroke > 0.02 && ([[INK, 7.4], [PAPER, 4.2]] as const).map(([colour, width]) => <Mark key={colour} on={monitor} z={6} dots={partOf([[48.4, -37.4], [53, -32.4], [62, -43]], stroke).map(([x, y]): Dot => [55 + (x - 55) * tick, -38 + (y + 38) * tick])} stroke={colour} width={width * tick} />)}
        </>
      )}

      {/* tower with a turning fan */}
      {towerUp > 0.02 && (
        <>
          <Block on={tower} at={[56, 12, 0]} size={[31, 40, 76]} tones={{ top: DARK_L, front: DARK, left: DARK_D, right: DARK_D, back: DARK, bottom: DARK_D }} line={4.6} />
          <Mark on={front} dots={[[2.4, 50], [2.4, 2.6], [26, 2.6]]} stroke={DARK_L} width={1.5} />
          <Disc on={front} cx={15.5} cy={20} r={12} fill={INK} stroke={BLUE_L} width={1.8} />{Array.from({ length: 7 }, (_, i) => { const a = ((i * 360) / 7 + t * 6) * (Math.PI / 180); const at = (r: number, b: number): Dot => [15.5 + Math.cos(a + b) * r, 20 + Math.sin(a + b) * r]; return <Mark key={i} on={front} dots={[at(2.4, 0), at(6, -0.16), at(10, 0.12), at(10, 0.6), at(6, 0.5)]} isClosed fill={i % 2 ? BLUE_L : "#4C82E0"} />; })}<Disc on={front} cx={15.5} cy={20} r={2.8} fill={STEEL} stroke={INK} width={1.2} />{[[4.6, 9.2], [26.4, 9.2], [4.6, 30.8], [26.4, 30.8]].map(([u, v]) => <Disc key={`${u} ${v}`} on={front} cx={u} cy={v} r={1} fill={STEEL_D} />)}
          {[38, 42, 46].map((v) => <Mark key={v} on={front} dots={[[6, v], [25, v]]} stroke={INK} width={1.8} />)}
          <Patch on={front} box={[5, 51, 26, 56]} round={1} fill={DARK_D} stroke={INK} width={1.3} /><Mark on={front} dots={[[8, 53.5], [18, 53.5]]} stroke={DARK_L} width={1} />
          <Patch on={front} box={[5, 61, 9.6, 63.6]} round={0.6} fill="#4C82E0" stroke={INK} width={1} /><Patch on={front} box={[12, 61, 16.6, 63.6]} round={0.6} fill="#4C82E0" stroke={INK} width={1} /><Disc on={front} cx={7.4} cy={69} r={1.7} fill={blend(lamp(t, 60), MINT, GREEN_D)} /><Disc on={front} cx={23} cy={66} r={3.4} fill={STEEL} stroke={INK} width={1.5} /><Mark on={front} dots={[[23, 64], [23, 66]]} stroke={INK} width={1.2} />
        </>
      )}

      {/* keyboard: every key has its own beat */}
      <Tube dots={[desk(-18, 28, 2), desk(-16, 33, 0), desk(-22, 37, 0)]} fill={DARK} width={1.6} line={1.2} />
      <Block on={desk} at={[-62, 2, 0]} size={[80, 27, 4]} tones={{ top: PAPER_D, front: STEEL, left: STEEL, right: STEEL_D, back: STEEL, bottom: STEEL_D }} line={3.8} />
      {KEYS.map(({ x, y, wide }, i) => { const down = t > 14 && (Math.floor(hit) * 11) % KEYS.length === i ? swell(hit % 1) : 0; const z = 6 - down * 1.7; return <g key={`${x} ${y}`}><Line dots={[desk(x, y + 4.8, z), desk(x + wide, y + 4.8, z), desk(x + wide, y, z), desk(x + wide, y, 4), desk(x, y, 4), desk(x, y, z)]} fill={STEEL} stroke={INK} width={1.1} /><Line dots={[desk(x, y + 4.8, z), desk(x + wide, y + 4.8, z), desk(x + wide, y, z), desk(x, y, z)]} fill={blend(down, i === 11 ? YELLOW : PAPER, YELLOW)} /></g>; })}

      {/* mouse on its pad */}
      <Slab on={(x, y, z = 0) => desk(37 + x, 13 - y, z)} dots={roundRect(-15, -12, 15, 12, 3, 4)} back={0} front={1} fill="#3D63B8" dark="#22428A" light={BLUE_L} line={1.9}><Mark on={(x, y, z = 0) => desk(37 + x, 13 - y, z)} z={1} dots={roundRect(-13, -10, 13, 10, 2, 3)} isClosed stroke={BLUE_L} width={0.8} /></Slab>
      <g transform={`translate(${f(mouseX)} ${f(mouseY)})`} strokeLinejoin="round" strokeLinecap="round"><ellipse cx="0.8" cy="0.6" rx="7.4" ry="3.6" fill={INK} opacity="0.35" /><path d="M-6.4 -0.6 C-6.8 -6.4 -4 -10.6 0 -10.6 C4 -10.6 6.8 -6.4 6.4 -0.6 Q5.4 2.4 0 2.4 Q-5.4 2.4 -6.4 -0.6 Z" fill={PAPER} stroke={INK} strokeWidth="2.6" /><path d="M3 -8.6 C5 -6.4 5.4 -2.6 4.8 -0.4 Q3.4 1 1.4 1 Q4.4 -3 3 -8.6 Z" fill={PAPER_D} /><path d="M0 -10 V-5.4 M-5.6 -4.6 Q0 -6.4 5.6 -4.6" fill="none" stroke={INK} strokeWidth="1.1" /><path d="M0 -8.8 V-7" stroke={GREEN} strokeWidth="2" /></g>

      {/* mug with steam */}
      {[0, 1].map((i) => { const p = ((t + i * 36) % 72) / 72; const w = Math.sin(t / 15 + i * 2) * 2.4; return <path key={i} d={`M${f(mugX - 3 + i * 6)} ${f(mugY - 22 - p * 12)} q${f(3 + w)} -4 0 -8 t0 -8`} fill="none" stroke={STEEL_D} strokeWidth={f(2.4 * puff(p, 0.4))} strokeLinecap="round" />; })}
      <ellipse cx={f(mugX + 2)} cy={f(mugY + 0.6)} rx="12" ry="5" fill={INK} opacity="0.2" /><path d={`M${f(mugX - 9)} ${f(mugY - 14)} C${f(mugX - 19)} ${f(mugY - 16)} ${f(mugX - 17)} ${f(mugY - 1)} ${f(mugX - 8)} ${f(mugY - 3)}`} fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" /><path d={`M${f(mugX - 9)} ${f(mugY - 14)} C${f(mugX - 19)} ${f(mugY - 16)} ${f(mugX - 17)} ${f(mugY - 1)} ${f(mugX - 8)} ${f(mugY - 3)}`} fill="none" stroke={YELLOW_D} strokeWidth="2.6" strokeLinecap="round" />
      <Turned cx={mugX} profile={[[9.6, mugY - 18], [9.4, mugY - 4], [8, mugY]]} flat={0.42} fill={YELLOW} dark={YELLOW_D} light={YELLOW_L} line={3} top={YELLOW_L} /><ellipse cx={f(mugX)} cy={f(mugY - 17.4)} rx="7.4" ry="2.8" fill="#6B3F1E" /><path d={`M${f(mugX - 4.6)} ${f(mugY - 17.6)} q2 -1.6 5 -1.5`} fill="none" stroke="#B07A48" strokeWidth="1.1" strokeLinecap="round" />
    </>
  );
};
