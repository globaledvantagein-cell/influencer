import type { ReactNode } from "react";
import { type Draw, INK, back as appearing, ease } from "./objectStyle";
import { blend } from "./calm";
import { Box, Cast, Loft, type Pt, Rod, type Tones, Turned3, type V, type View, Wire, add, createView, hull, mixV, range, ringOf, smooth, softTone } from "./officeSpace";
import { AT_LEFT, AT_RIGHT, FOOT, FREE, MODULE, STORE, TEETH, greenAt, jawAt, turnsAt, wheelAt, wristAt } from "./robotarmMotion";

/**
 * Robot arm in a factory: it puts the missing cog wheel between two others, then the machine runs. The arm is a chain of real bodies; its elbow
 * follows from the place of the wrist. Sources: briefs/robotarm.md. x to the right, y away from us, z up from the platform.
 */
const line = (w: number, colour: string = INK) => ({ stroke: colour, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
const FLOOR: Tones = { fill: "#D3DBE6", shade: "#9AA8BB", light: "#E9EEF5" };
const TEAL: Tones = { fill: "#1FA08C", shade: "#12705F", light: "#5ACDB8" };
const CREAM: Tones = { fill: "#F3EDE0", shade: "#C4B89F", light: "#FFFDF7" };
const DARK: Tones = { fill: "#4A5364", shade: "#2C323E", light: "#737F94" };
const STEEL: Tones = { fill: "#C3CCD8", shade: "#8B97A9", light: "#F1F5FA" };
const BLUE: Tones = { fill: "#33528F", shade: "#20365F", light: "#5478BD" };
const YELLOW: Tones = { fill: "#F4B92E", shade: "#BC8511", light: "#FFD975" };
const CORAL: Tones = { fill: "#EE6A41", shade: "#B24420", light: "#FF9C78" };
const SKY: Tones = { fill: "#4C8DF0", shade: "#2A5FB4", light: "#8AB8FA" };
const HALF = 85;
const [FRONT, BACK] = [-53, 46];

/* ---------------------------------------------------------------- cog wheels */
const THICK = 5;
const HUB = { r: 3.9, h: 4.5 };
const Wheel = ({ view, at: [x, y, z], teeth, turn, tones }: { view: View; at: V; teeth: number; turn: number; tones: Tones }) => {
  const r = (MODULE * teeth) / 2;
  const pitch = (2 * Math.PI) / teeth;
  const spin = (turn * Math.PI) / 180;
  const on = (q: number, far: number, up: number): V => [x + Math.cos(q + spin) * far, y + Math.sin(q + spin) * far, z + up];
  const edge = range(teeth).flatMap((i) => [[-0.27, r - 1.15 * MODULE], [-0.13, r + 0.85 * MODULE], [0.13, r + 0.85 * MODULE], [0.27, r - 1.15 * MODULE]].map(([q, far]): Pt => [(i + q) * pitch, far]));
  const side = (up: number) => edge.map(([q, far]) => on(q, far, up));
  const [low, high] = [side(0), side(THICK)];
  const walls = low.map((a, i) => {
    const j = (i + 1) % low.length;
    const [dx, dy] = [low[j][0] - a[0], low[j][1] - a[1]];
    const normal: V = [dy / Math.hypot(dx, dy), -dx / Math.hypot(dx, dy), 0];
    return { points: [a, low[j], high[j], high[i]], normal, middle: mixV(a, high[j], 0.5) };
  }).filter((q) => view.sees(q.middle, q.normal)).sort((a, b) => view.depth(b.middle) - view.depth(a.middle));
  const ring = (far: number) => view.d(range(48).map((i) => on((i / 48) * 2 * Math.PI, far, THICK)));
  const holes = teeth > 9 ? 5 : 0;
  const between = (HUB.r + r - 1.75 * MODULE) / 2 + 0.3;
  return (
    <>
      <path d={[...walls.map((q) => view.d(q.points)), view.d(high)].join(" ")} fill={INK} {...line(2.9)} />
      {walls.map((q, i) => <path key={i} d={view.d(q.points)} fill={softTone(q.normal, tones)} {...line(0.9)} />)}
      <path d={view.d(high)} fill={tones.light} {...line(1)} />
      <path d={ring(r - 1.75 * MODULE)} fill={tones.fill} />
      <path d={range(holes).map((i) => view.d(ringOf(on((i / holes) * 2 * Math.PI, between, THICK), [0, 0, 1], 1.5, 32))).join(" ")} fill={tones.shade} {...line(0.9)} />
      <Turned3 view={view} foot={[x, y, z + THICK]} shape={[[0, HUB.r], [HUB.h, HUB.r]]} tones={STEEL} n={44} outer={2.2} inner={0.8} />
      <path d={view.d(ringOf([x, y, z + THICK + HUB.h], [0, 0, 1], 1.7, 32))} fill={DARK.shade} />
    </>
  );
};

/* ---------------------------------------------------------------- the arm */
const SHOULDER: Pt = [5, 35];
const [UPPER, FORE] = [68, 64];
const Foot = ({ view }: { view: View }) => (
  <>
    {/* foot with bolts, turntable */}
    <Turned3 view={view} foot={[FOOT.x, FOOT.y, 0]} shape={[[0, 17], [4, 17], [4.1, 12.6], [15, 12.6]]} tones={DARK} n={64} outer={4.2} inner={1.2} />
    {range(10).map((i): V => [FOOT.x + Math.cos(i * 0.628 + 0.2) * 14.8, FOOT.y + Math.sin(i * 0.628 + 0.2) * 14.8, 4]).filter((q) => q[1] < FOOT.y + 5).map((q, i) => <path key={i} d={view.d(ringOf(q, [0, 0, 1], 1.1, 24))} fill={STEEL.light} {...line(0.7)} />)}
    <Turned3 view={view} foot={[FOOT.x, FOOT.y, 15]} shape={[[0, 14], [8, 14]]} tones={TEAL} n={64} outer={4} inner={1.3} />
    <path d={view.d(range(40).map((i): V => { const q = Math.PI + (i / 39) * Math.PI; return [FOOT.x + Math.cos(q) * 14, FOOT.y + Math.sin(q) * 14, 17.4]; }), true)} fill="none" {...line(1, TEAL.shade)} />
  </>
);
/** `held` is the wheel in the gripper: nearer to us than the links, behind the jaws. */
const Arm = ({ view, t, held }: { view: View; t: number; held: ReactNode }) => {
  const { angle, reach, height } = wristAt(t);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  /** u forwards from the foot, z up, w to the side of the arm */
  const at = ([u, z]: Pt, w = 0): V => [FOOT.x + c * u - s * w, FOOT.y + s * u + c * w, z];
  const across: V = [-s, c, 0];
  // sides that stand nearly edge-on to us are too narrow for lines and screws
  const facing = Math.abs(across[0] * view.ahead[0] + across[1] * view.ahead[1]);
  const fine = Math.min(1, Math.max(0, (facing - 0.08) / 0.2));
  const wrist: Pt = [reach, height];
  // elbow above the line from shoulder to wrist
  const [du, dz] = [wrist[0] - SHOULDER[0], wrist[1] - SHOULDER[1]];
  const far = Math.min(UPPER + FORE - 0.5, Math.hypot(du, dz));
  const along = (UPPER ** 2 - FORE ** 2 + far ** 2) / (2 * far);
  const above = Math.sqrt(UPPER ** 2 - along ** 2);
  const elbow: Pt = [SHOULDER[0] + (du * along - dz * above) / far, SHOULDER[1] + (dz * along + du * above) / far];
  const link = (a: Pt, ra: number, b: Pt, rb: number, w: number, tones: Tones) => {
    const shape = hull([[a, ra], [b, rb]].flatMap(([q, r]) => range(48).map((i): Pt => { const k = (i / 48) * 2 * Math.PI; return [(q as Pt)[0] + Math.cos(k) * (r as number), (q as Pt)[1] + Math.sin(k) * (r as number)]; })));
    return <Loft view={view} rings={[-w, w].map((side) => shape.map((q) => at(q, side)))} tones={tones} outer={3.6} inner={1.3 * fine} isSoft />;
  };
  const joint = (q: Pt, r: number, w: number, tones: Tones) => (
    <>
      <Turned3 view={view} foot={at(q, -w)} axis={across} shape={[[0, r], [2 * w, r]]} tones={tones} n={56} outer={3.2} inner={1.1 * fine} />
      {[-1, 1].filter((k) => fine > 0.5 && view.sees(at(q, k * w), [across[0] * k, across[1] * k, 0])).map((k) => (
        <g key={k}>
          <path d={view.d(ringOf(at(q, k * w), across, r * 0.42, 32))} fill={tones.shade} {...line(0.8)} />
          <path d={range(6).map((i) => view.d(ringOf(at([q[0] + Math.cos(i * 1.047 + 0.4) * r * 0.72, q[1] + Math.sin(i * 1.047 + 0.4) * r * 0.72], k * w), across, 0.55, 14))).join(" ")} fill={INK} />
        </g>
      ))}
    </>
  );
  const near = (a: Pt, b: Pt, k: number, up: number): Pt => { const [x, y] = [b[0] - a[0], b[1] - a[1]]; const n = Math.hypot(x, y); return [a[0] + x * k - (y / n) * up, a[1] + y * k + (x / n) * up]; };
  const [mu, mz] = [elbow[0] - (SHOULDER[0] + wrist[0]) / 2, elbow[1] - (SHOULDER[1] + wrist[1]) / 2];
  const over: Pt = [elbow[0] + (mu / Math.hypot(mu, mz)) * 13.5, elbow[1] + (mz / Math.hypot(mu, mz)) * 13.5];
  const hose = (
    <>
      <Turned3 view={view} foot={at([-9, 23], 8)} shape={[[0, 2.7], [3.6, 2.7]]} tones={STEEL} n={36} outer={2.2} inner={0.7} />
      <Wire view={view} points={smooth([at([-9, 26], 8), at([-9.4, 31], 8.2), at([-12, 42], 10), at(near(SHOULDER, elbow, 0.48, 10), 9.8), at(over, 9.6), at(near(elbow, wrist, 0.42, 9.5), 8), at(near(elbow, wrist, 0.76, 7.4), 6.8), at([wrist[0] + 1, wrist[1] - 6], 5.4)], 16)} r={1.35} tones={DARK} outer={2.4} />
    </>
  );
  const isHoseBehind = across[1] > 0; // on the side that looks away from us
  const jaw = jawAt(t);
  const tool = at(wrist);
  const down = (k: number): V => [tool[0], tool[1], tool[2] - k];
  return (
    <>
      {isHoseBehind && hose}
      {link([0, 24], 9, SHOULDER, 9.4, 7.8, TEAL)}
      {link(SHOULDER, 8, elbow, 6.4, 6.6, TEAL)}
      {joint(SHOULDER, 8, 9.6, CREAM)}
      {link(elbow, 6.4, wrist, 4.2, 3.8, TEAL)}
      {joint(elbow, 7, 8.2, CREAM)}
      {!isHoseBehind && hose}
      {held}
      {/* wrist, flange, gripper with two jaws */}
      <Turned3 view={view} foot={down(3)} axis={[0, 0, -1]} shape={[[0, 3.4], [5.4, 3.4], [5.5, 4.8], [8, 4.8]]} tones={STEEL} n={48} outer={3} inner={1} />
      {joint(wrist, 4.8, 5.4, CREAM)}
      {[-1, 1].map((k) => <Box key={k} view={view} from={[tool[0] + k * (HUB.r + jaw + 1.5) - 1.5, tool[1] - 2.4, tool[2] - 22]} to={[tool[0] + k * (HUB.r + jaw + 1.5) + 1.5, tool[1] + 2.4, tool[2] - 15]} tones={STEEL} outer={2.4} inner={0.8} />)}
      <Box view={view} from={[tool[0] - 9.6, tool[1] - 4, tool[2] - 16.4]} to={[tool[0] + 9.6, tool[1] + 4, tool[2] - 10.6]} tones={DARK} outer={3} inner={1} />
      <path d={view.d([[tool[0] - 6.6, tool[1] - 4.05, tool[2] - 13.6], [tool[0] + 6.6, tool[1] - 4.05, tool[2] - 13.6]], true)} fill="none" {...line(1.3, YELLOW.fill)} />
    </>
  );
};

/* ---------------------------------------------------------------- platform and control box */
const Platform = ({ view }: { view: View }) => (
  <>
    <Box view={view} from={[-HALF, FRONT, -10]} to={[HALF, BACK, 0]} tones={FLOOR} faces={{ b0: YELLOW.fill }} outer={5} inner={1.7} />
    <path d={range(12).map((i) => { const x = -HALF + 3.4 + i * 13.7; return view.d([[x, FRONT, -9.1], [x + 7, FRONT, -9.1], [x + 12.4, FRONT, -0.9], [x + 5.4, FRONT, -0.9]]); }).join(" ")} fill={DARK.shade} />
    <path d={view.d(range(56).map((i): V => { const q = Math.PI * (0.8 + (1.4 * i) / 55); return [FOOT.x + Math.cos(q) * 25, FOOT.y + Math.sin(q) * 25, 0]; }), true)} fill="none" {...line(1.8, YELLOW.fill)} strokeDasharray="6 4.4" />
  </>
);
const ControlBox = ({ view, t }: { view: View; t: number }) => {
  const [x0, x1, y0, y1, h] = [47, 73, 23, 39, 34];
  const green = greenAt(t);
  const lamp = (i: number, tones: Tones, glow: number) => <Turned3 key={i} view={view} foot={[60, 31, h + 4 + i * 6.4]} shape={[[0, 3.6], [6.4, 3.6]]} tones={{ fill: blend(glow, tones.shade, tones.fill), shade: blend(glow, blend(0.35, tones.shade, "#1C222C"), tones.shade), light: blend(glow, tones.fill, tones.light) }} n={40} outer={2.6} inner={0.9} />;
  const front = y0 - 0.05;
  return (
    <>
      <Cast view={view} points={[[x0, y0, 0], [x1, y0, 0], [x1, y1, h], [x1, y0, h]]} />
      <Box view={view} from={[x0, y0, 0]} to={[x1, y1, h]} tones={CREAM} outer={4} inner={1.3} />
      <Turned3 view={view} foot={[60, 31, h]} shape={[[0, 1.6], [4.2, 1.6]]} tones={DARK} n={28} outer={2.4} inner={0} />
      {lamp(0, { fill: "#3FCB78", shade: "#1F7A45", light: "#A6F5C4" }, green)}
      {lamp(1, YELLOW, 1 - green)}
      {lamp(2, { fill: "#E5484D", shade: "#8E2327", light: "#FF9A9D" }, 0)}
      <Turned3 view={view} foot={[60, 31, h + 23.2]} shape={[[0, 3.6], [1, 3]]} tones={DARK} n={40} outer={2.4} inner={0} />
      <path d={view.d([[x0 + 3, front, 21], [x1 - 3, front, 21], [x1 - 3, front, 31], [x0 + 3, front, 31]])} fill="#17324A" {...line(1.1)} />
      {/* screen: how far the work is */}
      <path d={view.d([[x0 + 5.4, front, 24], [x1 - 5.4, front, 24]], true)} fill="none" {...line(1.6, "#35597A")} />
      <path d={view.d([[x0 + 5.4, front, 24], [x0 + 5.6 + 14 * Math.min(1, Math.max(0, (t - 8) / 126)), front, 24]], true)} fill="none" {...line(1.6, "#5CE0A0")} />
      <path d={view.d([[x0 + 5.4, front, 28], [x0 + 13, front, 28]], true)} fill="none" {...line(1.2, "#9CC4E6")} />
      <path d={view.d(ringOf([x0 + 7.4, front, 15], [0, 1, 0], 3.8, 36))} fill={YELLOW.fill} {...line(1.1)} />
      <Turned3 view={view} foot={[x0 + 7.4, y0, 15]} axis={[0, -1, 0]} shape={[[0, 1.4], [1.4, 2.4], [2.6, 2.2]]} tones={{ fill: "#E5484D", shade: "#A12A2E", light: "#FF8D90" }} n={36} outer={1.4} inner={0} />
      <path d={view.d(ringOf([x0 + 16.6, front, 15], [0, 1, 0], 2, 32))} fill={blend(green, "#2C6B45", "#3FCB78")} {...line(1.1)} />
      <path d={[4, 7].map((z) => view.d([[x0 + 12, front, z], [x1 - 4.4, front, z]], true)).join(" ")} fill="none" {...line(1, CREAM.shade)} />
    </>
  );
};

export const RobotarmObject: Draw = ({ t }) => {
  const appear = appearing(t, 0, 13);
  const view = createView({ turn: 8, pitch: 30, far: 850, look: [0, 0, 34], at: [98.5, 100], zoom: 1 });
  const ground = 189 - Math.max(view.p([-HALF, FRONT, -10])[1], view.p([HALF, FRONT, -10])[1]);
  const turns = turnsAt(t);
  const loose = wheelAt(t);
  const shaft = (x: number, y: number) => <Rod view={view} from={[x, y, 4]} to={[x, y, 12]} r={1.6} tones={STEEL} outer={2.2} inner={0.7} />;
  const plate: V[] = [[1, -47, 0], [81, -47, 0], [81, 5, 4], [81, -47, 4], [1, 5, 4]];
  const isHeld = loose !== STORE && loose !== FREE;
  const free = <Wheel view={view} at={[loose.x, loose.y, loose.z]} teeth={TEETH.middle} turn={turns.middle} tones={CORAL} />;
  return (
    <g transform={`translate(0 ${(ground + (1 - appear) * 26).toFixed(2)})`} opacity={ease(t, 0, 6)}>
      <Platform view={view} />
      <ControlBox view={view} t={t} />
      <Foot view={view} />
      {/* cable from socket to socket */}
      <Turned3 view={view} foot={[16.2, 21, 2.6]} axis={[1, -0.3, 0]} shape={[[0, 2.3], [3, 2.3]]} tones={STEEL} n={36} outer={2} inner={0.7} />
      <Turned3 view={view} foot={[52.4, 23, 4]} axis={[0, -1, 0]} shape={[[0, 2.6], [2.6, 2.6]]} tones={STEEL} n={36} outer={2} inner={0.7} />
      <Wire view={view} points={smooth([[52.4, 20.6, 4], [52, 16.4, 3], [46, 13.6, 1.2], [36, 17.6, 1], [27, 18.6, 1.4], [19, 20.2, 2.6]], 12)} r={1.1} tones={DARK} outer={2.2} />
      {/* machine: plate with the two wheels that wait */}
      <Cast view={view} points={plate} />
      <Box view={view} from={[1, -47, 0]} to={[81, 5, 4]} tones={BLUE} outer={3.6} inner={1.2} />
      {[[5, -43], [77, -43]].map(([x, y]) => <path key={`${x}${y}`} d={view.d(ringOf([x, y, 4], [0, 0, 1], 1.5, 28))} fill={STEEL.light} {...line(0.8)} />)}
      <Wheel view={view} at={[AT_LEFT.x, AT_LEFT.y, 4]} teeth={TEETH.left} turn={turns.left} tones={SKY} />
      <Wheel view={view} at={[AT_RIGHT.x, AT_RIGHT.y, 4]} teeth={TEETH.right} turn={turns.right} tones={YELLOW} />
      {loose !== FREE && shaft(FREE.x, FREE.y)}
      {/* store */}
      <Cast view={view} points={[[-74, -37, 0], [-36, -37, 0], [-36, 1, 3], [-36, -37, 3], [-74, 1, 3]]} />
      <Box view={view} from={[-74, -37, 0]} to={[-36, 1, 2]} tones={BLUE} outer={3.6} inner={1.2} />
      <Wheel view={view} at={[STORE.x, STORE.y, 2]} teeth={TEETH.middle} turn={turnsAt(0).middle} tones={CORAL} />
      {/* shadow of the wheel under way */}
      {isHeld && <path d={view.d(ringOf(add([loose.x, loose.y, 0], [loose.z * 0.32, loose.z * 0.12, 0]), [0, 0, 1], 12, 40))} fill={INK} opacity={0.12} />}
      {!isHeld && free}
      <Arm view={view} t={t} held={isHeld && free} />
    </g>
  );
};
