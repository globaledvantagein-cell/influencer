import { blend, lamp, soft } from "./calm";
import { type Draw, INK, PAPER, PAPER_D, RED, RED_D, YELLOW, YELLOW_D, YELLOW_L, beat } from "./objectStyle";
import { type Dot, cutTo, ring } from "./paperShapes";
import { Block, Disc, Floor, Line, Mark, Patch, Slab, Tube } from "./SolidParts";
import { type Space, createStand, floorView } from "./solidShapes";

/**
 * Cross (not allowed, a mistake to avoid): a red eight-sided sign rises on its post and gets its white cross, a striped
 * barrier comes down in front of it and lies in its fork. Two warning lamps glow in turn for ever.
 */
const [STEEL, STEEL_D, STEEL_L] = ["#C6CDD9", "#7C8594", "#F4F6FA"];
const [DARK, DARK_L] = ["#2B303B", "#5A6373"];
const ROSE = "#FF7A80";
const PLATE = { top: STEEL, front: STEEL_D, left: STEEL, right: STEEL_D, back: STEEL, bottom: STEEL_D };
const f = (n: number) => n.toFixed(2);
const eight = (r: number): Dot[] => Array.from({ length: 8 }, (_, i) => { const a = ((i * 45 - 112.5) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; });
const [OUTER, INNER] = [eight(49), eight(42.5)];
/** The part turned from the light, cut to the red field. */
const SHADE = cutTo([[60, -60], [60, 60], [-20, 60], [24, 0], [14, -60]], INNER);
/** One bar of the cross, growing from its upper end. */
const barOf = (m: number, p: number): Dot[] => { const [half, wide] = [28, 6.4]; const end = -half + 2 * half * p; const c = Math.SQRT1_2; return [[-half, -wide], [end, -wide], [end, wide], [-half, wide]].map(([u, v]): Dot => [m * (u - v) * c, (u + v) * c]); };

const ARM = { x: -71, y: 13, z: 49, long: 141, high: 10 };
const STRIPES = [0, 1, 2, 3, 4, 5].map((i) => 5 + i * 23);
const BAR_TIMES = [[1, 26], [-1, 38]] as const;

export const CrossObject: Draw = ({ t }) => {
  const up = soft(t, 0, 30);
  const sign = createStand(floorView, { x: 4, foot: 36, high: 105, lean: 62 * (1 - up) });
  const down = soft(t, 34, 78);
  const a = ((1 - down) * 62 * Math.PI) / 180;
  /** The arm slides out of the motor box: two thirds while it stands, or it would reach over the picture; the rest on its way down. */
  const inside = ARM.long * (1 - 0.68 * soft(t, 18, 38) - 0.32 * soft(t, 38, 74));
  const reach = ARM.long - inside;
  const [forkUp, boxUp] = [soft(t, 10, 34), soft(t, 6, 28)];
  /** `u` counts from the box; `along` counts on the arm itself, whose inner part is still in the box. */
  const arm: Space = (u, v, w = 0) => floorView(ARM.x + u * Math.cos(a) - w * Math.sin(a), ARM.y + v, ARM.z * boxUp + u * Math.sin(a) + w * Math.cos(a));
  const along = (u: number) => Math.min(reach, Math.max(0, u - inside));
  const front: Space = (u, v, w = 0) => arm(along(u), -w, ARM.high - v);
  const box: Space = (u, v, w = 0) => housing(-91 + u, 2 - w, 62 - v);
  const glow = [0, 1].map((i) => soft(t, 20, 34) * (0.12 + 0.88 * lamp(t + i * 26, 52)));
  const gleam = beat(t, 92, 90, 44);
  /** Fork and motor box grow out of the floor. */
  const fork: Space = (x, y, z = 0) => floorView(x, y, z * forkUp);
  const housing: Space = (x, y, z = 0) => floorView(x, y, z * boxUp);
  const lampOf = (m: number, i: number) => {
    const g = glow[i];
    const [x, y] = [m * 53, -42];
    const hood = Array.from({ length: 15 }, (_, k): Dot => { const b = ((-172 + k * 11.7) * Math.PI) / 180; return [x + Math.cos(b) * 12.4, y + Math.sin(b) * 12.4]; });
    const [cx, cy] = sign(x, y, 6);
    return (
      <g key={m}>
        {[23, 19].map((r) => <circle key={r} cx={cx} cy={cy} r={f(r * up)} fill={RED} opacity={0.17 * g} />)}
        <Slab on={sign} dots={ring(x, y, 13.5, 36)} back={-7} front={5} fill={DARK} dark="#171A21" light={DARK_L} line={2.6}>
          <Disc on={sign} z={5} cx={x} cy={y} r={9.8} fill={blend(g, "#74161B", "#F5333B")} stroke={INK} width={1.8} />
          {/* ribs of the lens and its light */}
          {[-5, 0, 5].map((v) => { const half = Math.sqrt(82 - v * v); return <Mark key={v} on={sign} z={5} dots={[[x - half, y + v], [x + half, y + v]]} stroke={blend(g, "#58090E", RED_D)} width={0.9} />; })}
          <Disc on={sign} z={5} cx={x} cy={y} r={4.4} fill={blend(g, "#8B2227", "#FFD2C9")} opacity={0.35 + 0.65 * g} /><Mark on={sign} z={5} dots={ring(x, y, 7.4, 32).slice(17, 23)} stroke={ROSE} width={1.6} />
        </Slab>
        {/* hood against the sun */}
        <Line dots={[...hood.map(([u, v]) => sign(u, v, 5)), ...[...hood].reverse().map(([u, v]) => sign(u, v, 15))]} fill={DARK} stroke={INK} width={2.4} /><Line dots={hood.slice(2, 9).map(([u, v]) => sign(u, v, 11))} isOpen stroke={DARK_L} width={1.5} />
      </g>
    );
  };
  return (
    <>
      <Floor fill="#8B94A3" edge="#5C6472">
        {/* pavement with its slabs, lane marks */}
        <Line dots={[floorView(-93, 27), floorView(93, 27), floorView(88.6, 57.4), floorView(-88.6, 57.4)]} fill="#D9DEE7" /><Line dots={[floorView(-93, 27), floorView(93, 27)]} isOpen stroke={INK} width={1.8} />{[-60, -28, 36, 66].map((x) => <Line key={x} dots={[floorView(x, 27.6), floorView(x * 0.95, 57)]} isOpen stroke="#A9B2C1" width={1.3} />)}
        {[-44, -2, 40].map((x) => <Line key={x} dots={[floorView(x - 13, 6), floorView(x + 13, 6), floorView(x + 13, 10.6), floorView(x - 13, 10.6)]} fill={PAPER} />)}
      </Floor>
      <Line dots={ring(4, 0, 24, 32).map(([u, v]) => floorView(u, 36 + v * 0.62))} fill={INK} opacity={0.18} />
      {/* foot, post, cross bar */}
      <Block on={floorView} at={[-15, 27, 0]} size={[38, 19, 5]} tones={PLATE} line={3.4} />
      {[[-9, 31], [17, 31], [-9, 42], [17, 42]].map(([x, y]) => { const [px, py] = floorView(x, y, 5); return <ellipse key={`${x} ${y}`} cx={f(px)} cy={f(py - 0.6)} rx="2.5" ry="1.7" fill={STEEL_L} stroke={INK} strokeWidth="1.2" />; })}
      <Tube dots={[sign(0, 100, -7), sign(0, -48, -7)]} fill={STEEL} width={8.4} line={2.4} cap="butt" /><Line dots={[sign(2.8, 99, -7), sign(2.8, 46, -7)]} isOpen stroke={STEEL_D} width={2.4} cap="butt" /><Line dots={[sign(-2.6, 98, -7), sign(-2.6, 50, -7)]} isOpen stroke={STEEL_L} width={1.6} cap="butt" />
      <Line dots={[sign(-7.4, 100.4, -7), sign(7.4, 100.4, -7), sign(5.4, 93, -7), sign(-5.4, 93, -7)]} fill={STEEL_D} stroke={INK} width={2} />
      <Tube dots={[sign(-53, -42, -7), sign(53, -42, -7)]} fill={STEEL} light={STEEL_L} width={4.6} line={2.2} />
      {[-1, 1].map(lampOf)}

      {/* the sign: aluminium with a folded edge, white rim, red field */}
      <Slab on={sign} dots={OUTER} back={-4} front={1} fill={STEEL} dark={STEEL_D} light={STEEL_L} face={PAPER} line={3.2}>
        <Mark on={sign} z={1} dots={[...OUTER.slice(2, 6), ...INNER.slice(2, 6).reverse()]} isClosed fill={PAPER_D} />
        <Mark on={sign} z={1} dots={INNER} isClosed fill={RED} /><Mark on={sign} z={1} dots={SHADE} isClosed fill={RED_D} opacity={0.75} /><Mark on={sign} z={1} dots={INNER} isClosed stroke={INK} width={2} />
        <Mark on={sign} z={1} dots={[[-36.4, 6], [-36.4, -14.6], [-15, -36.4], [2, -36.4]]} stroke={ROSE} width={2.6} />
        {gleam > 0 && <Mark on={sign} z={1} dots={cutTo([[-86 + gleam * 160, -60], [-70 + gleam * 160, -60], [-90 + gleam * 160, 60], [-106 + gleam * 160, 60]], INNER)} isClosed fill={PAPER} opacity={0.3} />}
        {BAR_TIMES.map(([m, at]) => { const p = soft(t, at, at + 18); return p > 0.02 && <Mark key={m} on={sign} z={1} dots={barOf(m, p)} isClosed fill={INK} stroke={INK} width={5} />; })}
        {BAR_TIMES.map(([m, at]) => { const p = soft(t, at, at + 18); return p > 0.02 && <Mark key={m} on={sign} z={1} dots={barOf(m, p)} isClosed fill={PAPER} />; })}
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => <Disc key={`${u} ${v}`} on={sign} z={1.4} cx={u * 29.9} cy={v * 29.9} r={1.6} fill={STEEL} stroke={INK} width={1.1} />)}
      </Slab>

      {/* fork that takes the arm */}
      {forkUp > 0.02 && (
        <>
          <Tube dots={[fork(68, 18, 0), fork(68, 18, 38)]} fill={STEEL} light={STEEL_L} width={5.4} line={2.2} cap="butt" /><Block on={fork} at={[59, 11, 0]} size={[18, 13, 4]} tones={PLATE} line={3} />
          <Tube dots={[fork(68, 22, 60), fork(68, 22, 44), fork(68, 18, 39), fork(68, 14, 40)]} fill={DARK_L} width={3.8} line={2} />
        </>
      )}
      {/* the arm; its hanging bars stay upright while it moves */}
      {reach > 1 && (
        <>
          {[22, 36, 50, 64, 78, 92, 106, 120].filter((u) => u > inside).map((u) => { const [x, y] = arm(along(u), 3, 0); const path = `M${f(x)} ${f(y)} v${f(17 * Math.max(0.1, Math.cos(a) ** 2))}`; return <g key={u} strokeLinecap="round"><path d={path} stroke={INK} strokeWidth="3.4" /><path d={path} stroke={STEEL} strokeWidth="1.2" /></g>; })}
          <Block on={arm} at={[0, 0, 0]} size={[reach, 6, ARM.high]} tones={{ top: PAPER, front: PAPER, left: PAPER_D, right: PAPER_D, back: PAPER, bottom: PAPER_D }} line={5}>
            {(sides) => (
              <>
                {STRIPES.filter((u) => u + 20.5 > inside).map((u) => <g key={u}>{sides.includes("top") && <Line dots={[arm(along(u + 9), 0, ARM.high), arm(along(u + 20.5), 0, ARM.high), arm(along(u + 20.5), 6, ARM.high), arm(along(u + 9), 6, ARM.high)]} fill={ROSE} />}<Mark on={front} dots={[[u + 9, 0], [u + 20.5, 0], [u + 11.5, ARM.high], [u, ARM.high]]} isClosed fill={RED} /></g>)}
                <Mark on={front} dots={[[inside + 1, 9], [140, 9]]} stroke={INK} width={1.4} opacity={0.35} /><Mark on={front} dots={[[inside, 0], [ARM.long, 0], [ARM.long, ARM.high], [inside, ARM.high]]} isClosed stroke={INK} width={1.6} />
              </>
            )}
          </Block>
          {reach > 34 && (() => { const [x, y] = arm(reach - 30, 3, ARM.high); return <g transform={`translate(${f(x)} ${f(y)}) rotate(${f((-a * 180) / Math.PI)})`} strokeLinejoin="round" strokeLinecap="round"><circle cy="-5" r={f(9 * glow[0])} fill={RED} opacity="0.2" /><path d="M-4.6 0 V-4.4 Q-4.6 -9 0 -9 Q4.6 -9 4.6 -4.4 V0 Z" fill={blend(glow[0], "#8B1D22", "#F5333B")} stroke={INK} strokeWidth="2.2" /><path d="M-2 -3 Q-2 -6 0 -6.4" stroke={ROSE} strokeWidth="1.3" fill="none" /></g>; })()}
        </>
      )}
      {/* front prong of the fork, in front of the arm */}
      {forkUp > 0.02 && <Tube dots={[fork(68, 11, 53), fork(68, 11, 44), fork(68, 14, 40)]} fill={DARK_L} light="#8A94A6" width={3.8} line={2} />}
      {/* motor box */}
      {boxUp > 0.02 && (
        <>
          <Block on={housing} at={[-91, 2, 0]} size={[34, 11, 62]} tones={{ top: YELLOW_L, front: YELLOW, left: YELLOW, right: YELLOW_D, back: YELLOW, bottom: YELLOW_D }} line={4.6} />
          {[0, 1, 2].map((i) => <Mark key={i} on={box} dots={cutTo([[-8 + i * 15, 57], [0 + i * 15, 57], [22 + i * 15, 35], [14 + i * 15, 35]], [[5, 36], [29, 36], [29, 57], [5, 57]])} isClosed fill={INK} />)}<Patch on={box} box={[4, 27.6, 30, 58]} round={2} stroke={INK} width={1.6} /><Mark on={box} dots={[[4, 35], [30, 35]]} stroke={INK} width={1.4} /><Mark on={box} dots={[[8, 31.4], [16, 31.4]]} stroke={INK} width={1.3} /><Disc on={box} cx={25} cy={31.4} r={1.4} fill={INK} />
          <Mark on={box} dots={[[2.4, 58], [2.4, 3.4], [22, 3.4]]} stroke={YELLOW_L} width={1.8} />
          {/* shaft of the arm */}
          <Disc on={box} cx={18} cy={15} r={9.2} fill={STEEL_D} stroke={INK} width={2.4} /><Disc on={box} z={2} cx={18} cy={15} r={6.4} fill={STEEL} stroke={INK} width={1.6} />{[0, 60, 120].map((b) => { const c = (b * Math.PI) / 180 - a; const [u, v] = [Math.cos(c) * 3.4, Math.sin(c) * 3.4]; return <Mark key={b} on={box} z={2} dots={[[18 - u, 15 - v], [18 + u, 15 + v]]} stroke={INK} width={1.6} />; })}
        </>
      )}
    </>
  );
};
